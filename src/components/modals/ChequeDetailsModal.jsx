import React from 'react';
import { X, Calendar, Building2, User, FileText, CheckCircle2, AlertTriangle, XCircle, Printer, Clock } from 'lucide-react';
import { formatPKR, formatPaisa } from '../../utils/currency.js';

export default function ChequeDetailsModal({ isOpen, onClose, cheque, onReprintClick, onStatusUpdateClick, onCancelClick }) {
  if (!isOpen || !cheque) return null;

  const statusColors = {
    Issued: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    Cleared: 'bg-blue-100 text-blue-800 border-blue-300',
    Cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
    Bounced: 'bg-amber-100 text-amber-800 border-amber-300',
    'Print Failed': 'bg-slate-100 text-slate-800 border-slate-300',
    Pending: 'bg-purple-100 text-purple-800 border-purple-300'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs select-none">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 text-slate-900 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold shrink-0 shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base text-[#0f2342] leading-tight">
                  Cheque Leaf #{cheque.cheque_number}
                </h3>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusColors[cheque.status] || 'bg-slate-100 text-slate-800'}`}>
                  {cheque.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {cheque.bank_name} • {cheque.account_title}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Main Financial Highlights */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Cheque Amount
              </p>
              <p className="text-2xl font-black text-[#0f2342] mt-0.5">
                Rs. {formatPaisa(cheque.amount_paisa)}
              </p>
              <p className="text-xs font-medium text-slate-600 mt-1 italic">
                "{cheque.amount_in_words}"
              </p>
            </div>

            <div className="space-y-1.5 border-l border-slate-200 pl-4">
              <div>
                <span className="text-[11px] font-medium text-slate-500">Payee / Beneficiary:</span>
                <p className="text-sm font-bold text-slate-800">{cheque.payee_name}</p>
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500">Payment Type:</span>
                <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                  {cheque.payment_type}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500">Cheque Date:</span>
                <span className="ml-2 text-xs font-semibold text-slate-700">{cheque.cheque_date}</span>
              </div>
            </div>
          </div>

          {/* Bank & Account Info */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <p className="font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Bank Account Details</span>
              </p>
              <p className="text-slate-600">A/C: <span className="font-mono font-semibold">{cheque.account_number}</span></p>
              <p className="text-slate-600">Branch: {cheque.branch_name || 'N/A'} {cheque.branch_code ? `(${cheque.branch_code})` : ''}</p>
            </div>

            <div className="p-3 bg-white rounded-lg border border-slate-200">
              <p className="font-bold text-slate-700 mb-1 flex items-center space-x-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Description & Remarks</span>
              </p>
              <p className="text-slate-600">Description: {cheque.description || 'None'}</p>
              <p className="text-slate-600">Remarks: {cheque.remarks || 'None'}</p>
            </div>
          </div>

          {/* Print Attempts History */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center space-x-1.5">
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Physical Print Audit Trail ({cheque.printAttempts?.length || 0})</span>
            </h4>
            <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="py-2 px-3">Attempt</th>
                    <th className="py-2 px-3">Printer</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">Reason / Details</th>
                    <th className="py-2 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {cheque.printAttempts && cheque.printAttempts.length > 0 ? (
                    cheque.printAttempts.map((att, i) => (
                      <tr key={att.id} className="hover:bg-slate-100/50">
                        <td className="py-2 px-3 font-semibold">#{att.attempt_number} {att.is_reprint === 1 ? '(Reprint)' : '(Original)'}</td>
                        <td className="py-2 px-3 text-slate-600">{att.printer_name || 'Default Printer'}</td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${att.status === 'Success' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                            {att.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 truncate max-w-[150px]">
                          {att.error_message || att.reprint_reason || 'Standard execution'}
                        </td>
                        <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                          {new Date(att.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-3 px-3 text-center text-slate-400">
                        No print attempts recorded yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Status Timeline History */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>Status Lifecycle History</span>
            </h4>
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2 text-xs">
              {cheque.statusHistory && cheque.statusHistory.length > 0 ? (
                cheque.statusHistory.map((sh) => (
                  <div key={sh.id} className="flex items-start justify-between border-b border-slate-200 pb-2 last:border-0 last:pb-0">
                    <div>
                      <span className="font-semibold text-slate-800">{sh.from_status} → {sh.to_status}</span>
                      <p className="text-slate-500 text-[11px] mt-0.5">{sh.reason || 'Status update'}</p>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(sh.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400">No status changes recorded</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            {cheque.status !== 'Cancelled' && (
              <>
                <button
                  type="button"
                  onClick={() => { onClose(); onReprintClick(cheque); }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition flex items-center space-x-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Reprint</span>
                </button>

                <button
                  type="button"
                  onClick={() => { onClose(); onStatusUpdateClick(cheque); }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition flex items-center space-x-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Update Status</span>
                </button>

                <button
                  type="button"
                  onClick={() => { onClose(); onCancelClick(cheque); }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition flex items-center space-x-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Cheque</span>
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
