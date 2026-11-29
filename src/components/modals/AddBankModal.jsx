import React, { useState } from 'react';
import { X, Building2, Plus, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function AddBankModal({ isOpen, onClose, onBankAdded, existingBanks = [] }) {
  const [bankMode, setBankMode] = useState('existing'); // 'existing' | 'new'
  const [selectedBankId, setSelectedBankId] = useState('');
  const [newBankName, setNewBankName] = useState('');
  const [newBankCode, setNewBankCode] = useState('');

  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [selfPayeeText, setSelfPayeeText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!accountTitle.trim()) {
      toast.error('Account title is required');
      return;
    }

    if (!accountNumber.trim()) {
      toast.error('Account number is required');
      return;
    }

    setSubmitting(true);
    try {
      let bankId = selectedBankId;

      // If user wants to create a brand new bank first
      if (bankMode === 'new') {
        if (!newBankName.trim()) {
          toast.error('Bank name is required');
          setSubmitting(false);
          return;
        }

        const addBankRes = await window.api.banks.addBank({
          name: newBankName.trim(),
          code: newBankCode.trim() || null
        });

        if (!addBankRes.success) {
          throw new Error(addBankRes.error || 'Failed to add bank');
        }

        bankId = addBankRes.data.id;
      } else {
        if (!bankId) {
          toast.error('Please select an existing bank or choose "Create New Bank"');
          setSubmitting(false);
          return;
        }
      }

      // Add account
      const addAccRes = await window.api.banks.addAccount({
        bank_id: parseInt(bankId, 10),
        account_title: accountTitle.trim(),
        account_number: accountNumber.trim(),
        branch_name: branchName.trim() || null,
        branch_code: branchCode.trim() || null,
        self_payee_text: selfPayeeText.trim() || accountTitle.trim()
      });

      if (!addAccRes.success) {
        throw new Error(addAccRes.error || 'Failed to create bank account');
      }

      toast.success('Bank Account created and selected successfully!');
      onBankAdded(addAccRes.data);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs select-none">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#0f2342] leading-tight">Add Bank Account</h3>
              <p className="text-xs text-slate-500 font-normal">Add a new bank or account leaf directly</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Bank Selection Mode Toggle */}
          <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setBankMode('existing')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                bankMode === 'existing'
                  ? 'bg-white text-[#0f2342] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Select Existing Bank
            </button>
            <button
              type="button"
              onClick={() => setBankMode('new')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                bankMode === 'new'
                  ? 'bg-white text-[#0f2342] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + Create New Bank
            </button>
          </div>

          {bankMode === 'existing' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bank Institution *
              </label>
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              >
                <option value="">-- Choose Bank --</option>
                {existingBanks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} {b.code ? `(${b.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Habib Bank Limited"
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. HBL"
                  value={newBankCode}
                  onChange={(e) => setNewBankCode(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
                />
              </div>
            </div>
          )}

          {/* Account Details */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Al-Madina Traders Operations"
              value={accountTitle}
              onChange={(e) => {
                setAccountTitle(e.target.value);
                if (!selfPayeeText) setSelfPayeeText(e.target.value);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Account Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 0101-209384758"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Branch Code
              </label>
              <input
                type="text"
                placeholder="e.g. 0441"
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Branch Name
              </label>
              <input
                type="text"
                placeholder="e.g. Wholesale Market Branch"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Self Payee Text (for Self cheques)
              </label>
              <input
                type="text"
                placeholder="e.g. Al-Madina Traders"
                value={selfPayeeText}
                onChange={(e) => setSelfPayeeText(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342]"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2342] hover:bg-[#1b3a6b] rounded-lg shadow-sm transition flex items-center space-x-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{submitting ? 'Saving...' : 'Save & Select Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
