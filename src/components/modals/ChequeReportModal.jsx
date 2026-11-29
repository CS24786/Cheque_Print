import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  FileDown,
  Building2,
  Calendar,
  CheckCircle,
  FileText,
  DollarSign,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { formatPaisa } from '../../utils/currency.js';

export default function ChequeReportModal({
  isOpen,
  onClose,
  cheques = [],
  filters = {},
  businessName = 'Al-Madina Traders Wholesale Distribution'
}) {
  const reportRef = useRef(null);
  const [savingPdf, setSavingPdf] = useState(false);

  if (!isOpen) return null;

  // Compute Grand Totals
  const totalCheques = cheques.length;
  const grandTotalPaisa = cheques.reduce((acc, c) => acc + (c.amount_paisa || 0), 0);
  const clearedPaisa = cheques
    .filter((c) => c.status === 'Cleared')
    .reduce((acc, c) => acc + (c.amount_paisa || 0), 0);
  const issuedPaisa = cheques
    .filter((c) => c.status === 'Issued')
    .reduce((acc, c) => acc + (c.amount_paisa || 0), 0);

  const handlePrint = () => {
    window.print();
  };

  const handleSavePdf = async () => {
    if (window.api && window.api.reports && window.api.reports.savePdf) {
      setSavingPdf(true);
      try {
        const res = await window.api.reports.savePdf();
        if (res?.success) {
          toast.success(`Report saved as PDF: ${res.fileName || 'Cheque Statement'}`);
        } else if (res?.canceled) {
          // user canceled dialog
        } else {
          toast.error(res?.error || 'Could not export PDF');
        }
      } catch (err) {
        console.error('PDF export error:', err);
        toast.error('Failed to export PDF');
      } finally {
        setSavingPdf(false);
      }
    } else {
      window.print();
    }
  };

  const todayStr = new Date().toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const nowTime = new Date().toLocaleTimeString('en-PK', {
    hour: '2-digit',
    minute: '2-digit'
  });

  return createPortal(
    <div className="cheque-report-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs select-none">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 0 !important; /* SUPPRESS BROWSER URL, DATE, AND TITLE HEADERS/FOOTERS */
          }
          html, body {
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
          }
          /* HIDE ENTIRE APP LAYOUT (Sidebar, Topbar, Main Pages) */
          #root {
            display: none !important;
            visibility: hidden !important;
          }
          .cheque-report-modal-overlay {
            position: static !important;
            display: block !important;
            padding: 0 !important;
            margin: 0 !important;
            background: transparent !important;
            backdrop-filter: none !important;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            overflow: visible !important;
          }
          .cheque-report-modal-card {
            position: static !important;
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          .cheque-report-body {
            padding: 14mm 16mm !important; /* Accurate A4 report page padding */
            margin: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            overflow: visible !important;
          }
          .modal-control-bar {
            display: none !important;
          }
        }
      ` }} />
      <div className="cheque-report-modal-card bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Top Control Bar (Hidden on print) */}
        <div className="modal-control-bar p-4 bg-white border-b border-slate-200 text-slate-800 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0f2342] tracking-tight">Formal Cheque Report Generator</h2>
              <p className="text-[11px] text-slate-500">
                Official statement formatted for A4 printing, audit & PDF export
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleSavePdf}
              disabled={savingPdf}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition cursor-pointer"
              title="Save report as clean PDF file"
            >
              {savingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-300" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-3.5 h-3.5 text-blue-300" />
                  <span>Save PDF</span>
                </>
              )}
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print A4 Report</span>
            </button>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Report Document Body */}
        <div
          ref={reportRef}
          className="cheque-report-body p-8 overflow-y-auto flex-1 bg-white text-slate-800 space-y-6 print:p-0 print:m-0 print:overflow-visible print:w-full"
        >
          {/* 1. Official Letterhead */}
          <div className="border-b-2 border-slate-800 pb-4 flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                Official Statement
              </span>
              <h1 className="text-xl font-black text-slate-900 mt-1 uppercase tracking-tight">
                {businessName}
              </h1>
              <p className="text-xs text-slate-600 font-medium">
                Wholesale Distribution & Commercial Banking Division
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pakistan Commercial & Islamic Banking Cheque Disbursements
              </p>
            </div>

            <div className="text-right text-xs space-y-1">
              <div className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Statement Summary
              </div>
              <div className="text-slate-600">
                Date: <span className="font-bold font-mono text-slate-900">{todayStr}</span>
              </div>
              <div className="text-slate-600">
                Time: <span className="font-mono text-slate-900">{nowTime}</span>
              </div>
              <div className="text-[10px] text-slate-400">Currency: Pakistani Rupee (PKR)</div>
            </div>
          </div>

          {/* 2. Filter Criteria Pill Bar */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Date Range</span>
              <span className="font-semibold text-slate-800">
                {filters.start_date || filters.end_date
                  ? `${filters.start_date || 'Start'} to ${filters.end_date || 'Present'}`
                  : 'All Historical Dates'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Bank Filter</span>
              <span className="font-semibold text-slate-800">
                {filters.bank_name || 'All Banks & Accounts'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Payment Type</span>
              <span className="font-semibold text-slate-800">
                {filters.payment_type || 'All Payment Types'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Status Filter</span>
              <span className="font-semibold text-slate-800">
                {filters.status || 'All Statuses'}
              </span>
            </div>
          </div>

          {/* 3. Grand Totals Metric Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Total Cheques
              </span>
              <p className="text-lg font-black text-slate-900 mt-0.5">{totalCheques}</p>
            </div>

            <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">
                Grand Total Amount
              </span>
              <p className="text-lg font-black text-blue-900 mt-0.5 font-mono">
                Rs. {formatPaisa(grandTotalPaisa)}
              </p>
            </div>

            <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Cleared Payments
              </span>
              <p className="text-lg font-black text-emerald-900 mt-0.5 font-mono">
                Rs. {formatPaisa(clearedPaisa)}
              </p>
            </div>

            <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Issued / In-Transit
              </span>
              <p className="text-lg font-black text-amber-900 mt-0.5 font-mono">
                Rs. {formatPaisa(issuedPaisa)}
              </p>
            </div>
          </div>

          {/* 4. Tabular List of Cheques */}
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3">Cheque #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Bank & Account</th>
                  <th className="py-2.5 px-3">Payee / Supplier</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 text-right">Amount (PKR)</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {cheques.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-slate-400 italic">
                      No cheque records matching current report parameters.
                    </td>
                  </tr>
                ) : (
                  cheques.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {c.cheque_number}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                        {c.cheque_date}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{c.bank_name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{c.account_number}</div>
                      </td>
                      <td className="py-2.5 px-3 font-medium">
                        {c.payee_name}
                      </td>
                      <td className="py-2.5 px-3 text-[11px]">
                        {c.payment_type}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        Rs. {formatPaisa(c.amount_paisa)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="font-bold text-[10px] px-2 py-0.5 rounded-full border border-slate-300">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100/80 font-bold border-t-2 border-slate-300 text-slate-900">
                  <td colSpan="6" className="py-3 px-3 text-right uppercase text-[11px]">
                    Grand Total Disbursed:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-sm text-blue-900">
                    Rs. {formatPaisa(grandTotalPaisa)}
                  </td>
                  <td className="py-3 px-3 text-center text-[10px] text-slate-500">
                    {totalCheques} Cheques
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* 5. Official Signature & Verification Block */}
          <div className="pt-12 grid grid-cols-3 gap-8 text-center text-xs">
            <div>
              <div className="border-t border-slate-400 mx-auto w-36 mb-1" />
              <p className="font-bold text-slate-800">Prepared By</p>
              <p className="text-[10px] text-slate-500">Accounts & Cheque Operator</p>
            </div>

            <div>
              <div className="border-t border-slate-400 mx-auto w-36 mb-1" />
              <p className="font-bold text-slate-800">Verified By</p>
              <p className="text-[10px] text-slate-500">Finance & Audit Manager</p>
            </div>

            <div>
              <div className="border-t border-slate-400 mx-auto w-36 mb-1" />
              <p className="font-bold text-slate-800">Authorized Signature</p>
              <p className="text-[10px] text-slate-500">Managing Director / Partner</p>
            </div>
          </div>

          {/* Document Verification Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
            <span>Cheque Management Desktop System • Ver 1.1.0 (Windows Native)</span>
            <span>Generated offline securely from local SQLite database</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
