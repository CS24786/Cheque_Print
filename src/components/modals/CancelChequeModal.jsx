import React, { useState } from 'react';
import { X, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export default function CancelChequeModal({ isOpen, onClose, cheque, onCancelled }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !cheque) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast.error('Please enter a cancellation / void reason');
      return;
    }

    setSubmitting(true);
    try {
      const res = await window.api.cheques.cancel(cheque.id, reason.trim());
      if (!res.success) {
        throw new Error(res.error || 'Cancellation failed');
      }

      toast.success(`Cheque #${cheque.cheque_number} has been cancelled / voided.`);
      onCancelled(res.data);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel cheque');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs select-none">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="bg-rose-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-rose-800 rounded-lg text-rose-200">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">Cancel / Void Cheque Leaf</h3>
              <p className="text-xs text-rose-200 font-normal">Cheque #{cheque.cheque_number}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-rose-200 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Irreversible Action:</p>
              <p>Cancelled cheques cannot be reprinted or cleared. This status is permanently preserved for audit records.</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cancellation / Void Reason *
            </label>
            <textarea
              rows={3}
              required
              autoFocus
              placeholder="e.g. Payment cancelled by supplier / Cheque leaf damaged / Duplicate entry"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-700 resize-none"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
            >
              Keep Cheque Active
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg shadow-sm transition flex items-center space-x-1.5 disabled:opacity-60 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{submitting ? 'Cancelling...' : 'Confirm Void Cheque'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
