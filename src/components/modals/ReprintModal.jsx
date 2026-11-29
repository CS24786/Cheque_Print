import React, { useState } from 'react';
import { X, Printer, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export default function ReprintModal({ isOpen, onClose, cheque, onReprintComplete }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !cheque) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast.error('Please enter a reason for reprinting (e.g., paper misfeed, torn leaf)');
      return;
    }

    setSubmitting(true);
    try {
      const res = await window.api.cheques.reprint(cheque.id, reason.trim());
      if (!res.success) {
        throw new Error(res.error || 'Reprint failed');
      }

      if (res.data.printResult && !res.data.printResult.success) {
        toast.error(`Printer reported error: ${res.data.printResult.error}`);
      } else {
        toast.success(`Cheque #${cheque.cheque_number} reprinted successfully!`);
      }

      onReprintComplete(res.data.cheque);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Reprint failed');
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
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">Reprint Physical Cheque</h3>
              <p className="text-xs text-blue-200/70 font-normal">Cheque #{cheque.cheque_number}</p>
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
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Audit Notice:</p>
              <p>Every reprint attempt is permanently recorded in the physical print audit history along with this reason.</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reprint Reason *
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0f2342] mb-2"
            >
              <option value="">-- Select Common Reason --</option>
              <option value="Printer paper jam during feed">Printer paper jam during feed</option>
              <option value="Ink smudged or uneven print">Ink smudged or uneven print</option>
              <option value="Physical cheque leaf loaded backwards">Physical cheque leaf loaded backwards</option>
              <option value="Damaged or torn cheque leaf">Damaged or torn cheque leaf</option>
              <option value="Alignment test calibration issue">Alignment test calibration issue</option>
              <option value="Other">Other Reason</option>
            </select>

            <textarea
              rows={2}
              required
              placeholder="Or type a specific reason..."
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
              <Printer className="w-3.5 h-3.5" />
              <span>{submitting ? 'Printing...' : 'Confirm & Print Cheque'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
