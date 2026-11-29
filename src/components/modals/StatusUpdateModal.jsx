import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function StatusUpdateModal({ isOpen, onClose, cheque, onStatusUpdated }) {
  const [newStatus, setNewStatus] = useState('Cleared');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !cheque) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast.error('Please enter notes/reason for this status change');
      return;
    }

    setSubmitting(true);
    try {
      const res = await window.api.cheques.updateStatus(cheque.id, newStatus, reason.trim());
      if (!res.success) {
        throw new Error(res.error || 'Status update failed');
      }

      toast.success(`Cheque #${cheque.cheque_number} status updated to ${newStatus}`);
      onStatusUpdated(res.data);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs select-none">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="bg-[#0f2342] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-600/30 rounded-lg text-blue-200">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">Update Cheque Status</h3>
              <p className="text-xs text-blue-200/70 font-normal">Cheque #{cheque.cheque_number} • Current: {cheque.status}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800">
            Rule: Cheques are never automatically marked as Cleared. Manual Admin confirmation ensures accurate bank statement reconciliation.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select New Status *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNewStatus('Cleared')}
                className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                  newStatus === 'Cleared'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ✓ Mark as Cleared
              </button>
              <button
                type="button"
                onClick={() => setNewStatus('Bounced')}
                className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                  newStatus === 'Bounced'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ⚠ Mark as Bounced
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reconciliation Notes / Bank Advice Memo *
            </label>
            <textarea
              rows={3}
              required
              placeholder={newStatus === 'Cleared' ? 'e.g. Cleared in bank statement on 20-Nov-2026' : 'e.g. Return memo #402: Signature difference / Insufficient funds'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342] resize-none"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end space-x-3">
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
              <span>{submitting ? 'Updating...' : 'Save Status Update'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
