import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Printer,
  Building2,
  Calendar,
  DollarSign,
  User,
  Plus,
  RefreshCw,
  FileCheck2,
  AlertCircle,
  Sliders,
  CheckCircle2,
  ShieldCheck,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { amountToPakistaniWords } from '../utils/pakistaniNumberToWords.js';
import { formatPKR, rupeesToPaisa } from '../utils/currency.js';
import AddBankModal from '../components/modals/AddBankModal.jsx';
import AddSupplierModal from '../components/modals/AddSupplierModal.jsx';

// Frontend validation schema
const chequeFormSchema = z.object({
  accountId: z.coerce.number().min(1, 'Please select a Bank Account'),
  chequeNumber: z.string().trim().optional(),
  chequeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid date in YYYY-MM-DD required'),
  paymentType: z.enum(['Cash', 'Self', 'Party']),
  payeeName: z.string().trim().min(1, 'Payee name is required'),
  supplierId: z.coerce.number().nullable().optional(),
  amount: z.coerce.number().positive('Cheque amount must be greater than zero'),
  description: z.string().optional(),
  remarks: z.string().optional()
});

export default function NewChequePage() {
  const navigate = useNavigate();

  // Data collections
  const [banks, setBanks] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [accountTemplate, setAccountTemplate] = useState(null);

  // Form State
  const [selectedBankId, setSelectedBankId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [chequeNumber, setChequeNumber] = useState('');
  const [chequeDate, setChequeDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentType, setPaymentType] = useState('Party'); // 'Party' | 'Cash' | 'Self'
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');

  // Modals
  const [isAddBankOpen, setIsAddBankOpen] = useState(false);
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);

  // Status & Validation states
  const [isDuplicateNumber, setIsDuplicateNumber] = useState(false);
  const [checkingNumber, setCheckingNumber] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [testPrinting, setTestPrinting] = useState(false);

  // Load Banks, Accounts, Suppliers, Templates
  const loadInitialData = async () => {
    try {
      if (!window.api) return;

      const [bRes, aRes, sRes, tRes] = await Promise.all([
        window.api.banks.getBanks(),
        window.api.banks.getAllAccounts(),
        window.api.suppliers.getSuppliers(false),
        window.api.templates.getTemplates()
      ]);

      if (bRes.success) setBanks(bRes.data || []);
      if (aRes.success) {
        setAccounts(aRes.data || []);
        if (aRes.data && aRes.data.length > 0 && !selectedAccountId) {
          const first = aRes.data[0];
          setSelectedBankId(String(first.bank_id));
          setSelectedAccountId(String(first.id));
        }
      }
      if (sRes.success) setSuppliers(sRes.data || []);
      if (tRes.success) setTemplates(tRes.data || []);
    } catch (err) {
      console.error('Error loading initial data:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Filtered accounts for current bank
  const currentBankAccounts = accounts.filter(
    (a) => !selectedBankId || a.bank_id === parseInt(selectedBankId, 10)
  );

  const activeAccount = accounts.find((a) => a.id === parseInt(selectedAccountId, 10));
  const activeBank = banks.find((b) => b.id === (activeAccount?.bank_id || parseInt(selectedBankId, 10)));
  const activeTemplate = accountTemplate || templates.find((t) => t.account_id === parseInt(selectedAccountId, 10));

  // Fetch updated template with background image when account changes
  useEffect(() => {
    if (!selectedAccountId) {
      setAccountTemplate(null);
      return;
    }
    const loadAccountTpl = async () => {
      try {
        if (window.api && window.api.templates) {
          const res = await window.api.templates.getTemplateByAccount(selectedAccountId);
          if (res.success && res.data) {
            setAccountTemplate(res.data);
            return;
          }
        }
      } catch (err) {
        console.warn('Error fetching account template:', err);
      }
      const found = templates.find((t) => t.account_id === parseInt(selectedAccountId, 10));
      setAccountTemplate(found || null);
    };
    loadAccountTpl();
  }, [selectedAccountId, templates]);

  // Sync bank dropdown when account changes
  useEffect(() => {
    if (activeAccount && String(activeAccount.bank_id) !== String(selectedBankId)) {
      setSelectedBankId(String(activeAccount.bank_id));
    }
  }, [activeAccount]);

  // Handle Payee text according to payment type
  useEffect(() => {
    if (paymentType === 'Cash') {
      setPayeeName('Cash');
    } else if (paymentType === 'Self') {
      setPayeeName(activeAccount?.self_payee_text || activeAccount?.account_title || 'Self');
    } else if (paymentType === 'Party') {
      if (selectedSupplierId) {
        const found = suppliers.find((s) => s.id === parseInt(selectedSupplierId, 10));
        if (found) {
          setPayeeName(found.name);
        }
      }
    }
  }, [paymentType, selectedSupplierId, activeAccount, suppliers]);

  // Check duplicate cheque number
  useEffect(() => {
    if (!chequeNumber.trim() || !selectedAccountId) {
      setIsDuplicateNumber(false);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingNumber(true);
      try {
        if (window.api) {
          const res = await window.api.cheques.validateNumber(selectedAccountId, chequeNumber.trim());
          if (res.success) {
            setIsDuplicateNumber(res.data.isDuplicate);
          }
        }
      } catch (err) {
        console.error('Duplicate validation error:', err);
      } finally {
        setCheckingNumber(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [chequeNumber, selectedAccountId]);

  // Amount in Words calculation (Pakistani Numbering System: Thousand, Lakh, Crore)
  const numericAmount = parseFloat(amountStr) || 0;
  const amountWords = numericAmount > 0 ? amountToPakistaniWords(numericAmount) : '';

  // Parse date into 8 discrete digits for physical cheque boxes: DDMMYYYY
  const getDateDigits = () => {
    if (!chequeDate) return ['', '', '', '', '', '', '', ''];
    const parts = chequeDate.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1];
      const day = parts[2];
      const str = `${day}${month}${year}`;
      return str.split('').slice(0, 8);
    }
    return ['', '', '', '', '', '', '', ''];
  };

  const dateDigits = getDateDigits();

  // Print Submit Handler
  const handlePrintSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const parseResult = chequeFormSchema.safeParse({
      accountId: selectedAccountId,
      chequeNumber: chequeNumber || '',
      chequeDate,
      paymentType,
      payeeName,
      supplierId: paymentType === 'Party' ? selectedSupplierId : null,
      amount: numericAmount,
      description,
      remarks
    });

    if (!parseResult.success) {
      toast.error(parseResult.error.errors[0]?.message || 'Validation error');
      return;
    }

    const paisa = rupeesToPaisa(numericAmount);
    if (paisa <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }

    setSubmitting(true);
    try {
      const chequePayload = {
        account_id: parseInt(selectedAccountId, 10),
        cheque_number: chequeNumber.trim(),
        cheque_date: chequeDate,
        payment_type: paymentType,
        payee_name: payeeName.trim(),
        supplier_id: paymentType === 'Party' ? parseInt(selectedSupplierId, 10) || null : null,
        amount_paisa: paisa,
        amount_in_words: amountWords,
        description: description.trim() || null,
        remarks: remarks.trim() || null
      };

      toast.info('Sending cheque data to physical printer...');
      const res = await window.api.cheques.createAndPrint(chequePayload);

      if (!res.success) {
        throw new Error(res.error || 'Failed to issue and print cheque');
      }

      if (res.data.printResult && !res.data.printResult.success) {
        toast.warning(`Cheque recorded but printer reported: ${res.data.printResult.error}`);
      } else {
        toast.success(`Cheque #${chequeNumber.trim()} issued and sent to physical printer!`);
      }

      // Reset form fields
      setChequeNumber('');
      setAmountStr('');
      setDescription('');
      setRemarks('');
    } catch (err) {
      toast.error(err.message || 'Error printing cheque');
    } finally {
      setSubmitting(false);
    }
  };

  // Plain Paper Calibration Test Print
  const handleTestPrint = async () => {
    setTestPrinting(true);
    try {
      const tpl = activeTemplate || {
        account_id: activeAccount?.id || 1,
        width_mm: 195,
        height_mm: 90,
        date_x: 144,
        date_y: 11.5,
        payee_x: 32,
        payee_y: 24.5,
        amount_words_x: 40,
        amount_words_y: 35,
        amount_digits_x: 144,
        amount_digits_y: 42
      };

      const res = await window.api.templates.testPrint(tpl);
      if (res.success) {
        toast.success('Alignment test pattern sent to printer! Place plain A4 paper in tray.');
      } else {
        toast.error(res.error || 'Test print failed');
      }
    } catch (err) {
      toast.error('Test print failed: ' + err.message);
    } finally {
      setTestPrinting(false);
    }
  };

  const handleResetForm = () => {
    setChequeNumber('');
    setAmountStr('');
    setDescription('');
    setRemarks('');
    toast.info('Form cleared');
  };

  return (
    <div className="space-y-6 select-none max-w-7xl mx-auto pb-12">
      {/* Top Header Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2342] flex items-center space-x-2.5">
            <FileCheck2 className="w-6 h-6 text-blue-700" />
            <span>Issue New Cheque</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Fill cheque payment details and inspect the real-time physical cheque leaf alignment before printing.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <Link
            to="/settings"
            className="flex items-center space-x-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            <Sliders className="w-4 h-4 text-slate-500" />
            <span>Cheque Templates</span>
          </Link>

          <button
            type="button"
            onClick={handleResetForm}
            className="px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
          >
            Clear Form
          </button>
        </div>
      </div>

      {/* 1. TOP SECTION: CHEQUE INFORMATION FORM */}
      <form onSubmit={handlePrintSubmit} className="space-y-5">
        {/* Section A: Bank Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Section A: Bank & Account Details</span>
            </h3>
            <button
              type="button"
              onClick={() => setIsAddBankOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200 transition flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Bank Account</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Select Bank */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Bank Institution <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedBankId}
                onChange={(e) => {
                  const bId = e.target.value;
                  setSelectedBankId(bId);
                  const matchingAccs = accounts.filter((a) => a.bank_id === parseInt(bId, 10));
                  if (matchingAccs.length > 0) {
                    setSelectedAccountId(String(matchingAccs[0].id));
                  } else {
                    setSelectedAccountId('');
                  }
                }}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              >
                <option value="">-- Choose Bank --</option>
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} {b.code ? `(${b.code})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Select Account */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Bank Account <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              >
                <option value="">-- Choose Account --</option>
                {currentBankAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.account_title} ({a.account_number})
                  </option>
                ))}
              </select>
            </div>

            {/* Cheque Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cheque Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={chequeDate}
                onChange={(e) => setChequeDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>

          {/* Account Readout Pill */}
          {activeAccount && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-600">
              <div>
                <span className="text-slate-400">Account Title:</span>{' '}
                <span className="font-semibold text-slate-800 block truncate">{activeAccount.account_title}</span>
              </div>
              <div>
                <span className="text-slate-400">Account / IBAN:</span>{' '}
                <span className="font-mono text-slate-700 block truncate">{activeAccount.account_number}</span>
              </div>
              <div>
                <span className="text-slate-400">Branch Name:</span>{' '}
                <span className="block truncate">{activeAccount.branch_name || 'Main Branch'}</span>
              </div>
              <div>
                <span className="text-slate-400">Branch Code:</span>{' '}
                <span className="font-mono block">{activeAccount.branch_code || '—'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Section B: Payment Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-2">
              <User className="w-4 h-4 text-indigo-600" />
              <span>Section B: Payment Details & Payee</span>
            </h3>
            {paymentType === 'Party' && (
              <button
                type="button"
                onClick={() => setIsAddSupplierOpen(true)}
                className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-200 transition flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Supplier</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Type <span className="text-red-500">*</span>
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              >
                <option value="Party">Party</option>
                <option value="Self">Self</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            {/* Supplier Selector when Party */}
            {paymentType === 'Party' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Supplier / Party <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
                >
                  <option value="">-- Choose Wholesale Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.contact_person ? `(${s.contact_person})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Mode
                </label>
                <div className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-600">
                  {paymentType === 'Cash' ? 'Cash Bearer Cheque' : 'Self Account Withdrawal'}
                </div>
              </div>
            )}

            {/* Payee Name Text printed on cheque */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exact Payee Name (Printed on Leaf) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. M/S DALDA FOODS LIMITED"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>
        </div>

        {/* Section C: Amount Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3 flex items-center space-x-2">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Section C: Amount & Pakistani Numbering System</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount in Digits (PKR) <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-xs font-bold text-slate-500">
                  Rs.
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="e.g. 1250000"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-base font-black text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
                />
              </div>
            </div>

            {/* Instant Pakistani Words Banner */}
            <div className="md:col-span-2 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 border border-blue-200/80 p-3.5 rounded-xl flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Amount in Words (Thousand, Lakh, Crore)
              </span>
              <p className="text-sm font-bold text-[#0f2342] mt-1 italic leading-relaxed">
                {amountWords ? (
                  amountWords
                ) : (
                  <span className="text-slate-400 font-normal not-italic text-xs">
                    Type numeric amount to generate official Pakistani cheque words...
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Description & Remarks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description / Invoice Ref
              </label>
              <input
                type="text"
                placeholder="e.g. Cooking Oil consignment inv #DF-9921"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Optional Remarks
              </label>
              <input
                type="text"
                placeholder="e.g. Handed to representative"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>
        </div>
      </form>

      {/* 2. BOTTOM SECTION: PHYSICAL CHEQUE PRE-PRINT VIEW (Spans full width at bottom) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
          <div>
            <h3 className="font-bold text-slate-800 text-sm flex items-center space-x-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Physical Cheque Leaf Live Pre-Print View</span>
              {activeTemplate?.background_image ? (
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold">
                  Custom Leaf Photo Loaded
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-semibold">
                  Dynamic Bank Alignment
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Live automated layout for: <strong>{activeBank?.name || activeAccount?.bank_name || 'Selected Bank'}</strong> ({activeAccount?.account_title || 'Account Title'})
            </p>
          </div>

          <div className="flex items-center space-x-2">
            {!activeTemplate?.background_image && (
              <Link
                to="/settings"
                className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100 transition"
              >
                Upload Real Leaf Photo in Settings
              </Link>
            )}
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
              Pre-Print Ready
            </span>
          </div>
        </div>

        {/* PHYSICAL CHEQUE LEAF DISPLAY */}
        {activeTemplate?.background_image ? (
          /* User Uploaded Cheque Leaf with dynamic fields overlaid */
          <div
            className="relative w-full max-w-4xl mx-auto aspect-[2.35/1] rounded-2xl border border-slate-300 shadow-md overflow-hidden select-none bg-cover bg-center"
            style={{
              backgroundImage: `url(${activeTemplate.background_image})`,
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat'
            }}
          >
            {/* Account Payee crossing (if enabled) */}
            {activeTemplate.is_ac_payee_enabled === 1 && (
              <div
                className="absolute text-[11px] font-mono font-black text-slate-800 border-b-2 border-t-2 border-slate-800 py-0.5 px-3 rotate-[-20deg]"
                style={{
                  left: `${(activeTemplate.ac_payee_x / (activeTemplate.width_mm || 195)) * 100}%`,
                  top: `${(activeTemplate.ac_payee_y / (activeTemplate.height_mm || 90)) * 100}%`
                }}
              >
                // A/C PAYEE ONLY //
              </div>
            )}

            {/* 1. Date Digits aligned into 8 contiguous date boxes: [D][D] [M][M] [Y][Y][Y][Y] */}
            <div
              className="absolute flex items-center"
              style={{
                left: `${(activeTemplate.date_x ? (activeTemplate.date_x / (activeTemplate.width_mm || 195)) * 100 : 68)}%`,
                top: `${(activeTemplate.date_y ? (activeTemplate.date_y / (activeTemplate.height_mm || 90)) * 100 : 16)}%`,
                width: `${(((activeTemplate.date_box_width || 5.15) * 8) / (activeTemplate.width_mm || 195)) * 100}%`
              }}
            >
              {dateDigits.map((digit, idx) => (
                <span
                  key={idx}
                  style={{ width: `${100 / 8}%` }}
                  className="inline-block font-mono font-bold text-xs sm:text-sm text-blue-950 text-center leading-none"
                >
                  {digit || '•'}
                </span>
              ))}
            </div>

            {/* 2. Payee Name on the Pay line */}
            <div
              className="absolute font-bold text-xs sm:text-base text-blue-950 uppercase tracking-wide truncate max-w-[65%]"
              style={{
                left: `${(activeTemplate.payee_x ? (activeTemplate.payee_x / (activeTemplate.width_mm || 195)) * 100 : 18)}%`,
                top: `${(activeTemplate.payee_y ? (activeTemplate.payee_y / (activeTemplate.height_mm || 90)) * 100 : 27)}%`
              }}
            >
              {payeeName || 'Select Payee / Party'}
            </div>

            {/* 3. Amount in Words on the Rupees line */}
            <div
              className="absolute font-serif font-bold text-xs sm:text-sm text-blue-950 leading-tight max-w-[70%]"
              style={{
                left: `${(activeTemplate.amount_words_x ? (activeTemplate.amount_words_x / (activeTemplate.width_mm || 195)) * 100 : 21)}%`,
                top: `${(activeTemplate.amount_words_y ? (activeTemplate.amount_words_y / (activeTemplate.height_mm || 90)) * 100 : 39)}%`
              }}
            >
              {amountWords ? amountWords : 'Enter amount above'}
            </div>

            {/* 4. PKR Amount in Digits inside the PKR box */}
            <div
              className="absolute font-mono font-black text-xs sm:text-base text-blue-950 tracking-wider"
              style={{
                left: `${(activeTemplate.amount_digits_x ? (activeTemplate.amount_digits_x / (activeTemplate.width_mm || 195)) * 100 : 74)}%`,
                top: `${(activeTemplate.amount_digits_y ? (activeTemplate.amount_digits_y / (activeTemplate.height_mm || 90)) * 100 : 47)}%`
              }}
            >
              {numericAmount > 0 ? `= ${numericAmount.toLocaleString('en-PK')} /-` : '= 0 /-'}
            </div>
          </div>
        ) : (
          /* Clean Empty Placeholder when no template is uploaded */
          <div className="relative w-full max-w-4xl mx-auto rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-12 text-center select-none flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 border border-blue-100 shadow-xs">
              <FileText className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-slate-800">
              No Cheque Leaf Template Uploaded
            </h4>
            <p className="text-xs text-slate-500 max-w-md mt-1 mb-4">
              Upload a physical cheque leaf picture for {activeBank?.name || 'this bank'} in Settings to view the exact pre-print alignment.
            </p>
            <Link
              to="/settings"
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"
            >
              <span>Upload Leaf Picture in Settings</span>
            </Link>
          </div>
        )}

        {/* BOTTOM ACTION BUTTON */}
        <div className="max-w-4xl mx-auto pt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={handlePrintSubmit}
            disabled={submitting || isDuplicateNumber || !numericAmount || !chequeNumber.trim()}
            className="w-full sm:w-80 py-3.5 px-6 rounded-xl bg-[#0f2342] hover:bg-[#162f54] text-white font-bold text-sm shadow-md shadow-[#0f2342]/30 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-5 h-5 text-blue-300" />
            <span>{submitting ? 'Printing Leaf...' : 'Print Physical Cheque'}</span>
          </button>
        </div>
      </div>

      {/* MODAL: ADD BANK ACCOUNT */}
      <AddBankModal
        isOpen={isAddBankOpen}
        onClose={() => setIsAddBankOpen(false)}
        existingBanks={banks}
        onBankAdded={(newAcc) => {
          loadInitialData();
          if (newAcc) {
            setSelectedBankId(String(newAcc.bank_id));
            setSelectedAccountId(String(newAcc.id));
          }
        }}
      />

      {/* MODAL: ADD SUPPLIER */}
      <AddSupplierModal
        isOpen={isAddSupplierOpen}
        onClose={() => setIsAddSupplierOpen(false)}
        onSupplierAdded={(newSup) => {
          loadInitialData();
          if (newSup) {
            setSelectedSupplierId(String(newSup.id));
            setPayeeName(newSup.name);
          }
        }}
      />
    </div>
  );
}
