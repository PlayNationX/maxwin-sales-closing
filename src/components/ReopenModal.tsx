import React, { useState } from 'react';
import { DailyClosing } from '../types';
import { Unlock, AlertCircle, X, Shield } from 'lucide-react';

interface ReopenModalProps {
  closing: DailyClosing;
  onReopen: (reason: string, pin: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onCancel: () => void;
}

export const ReopenModal: React.FC<ReopenModalProps> = ({
  closing,
  onReopen,
  onCancel
}) => {
  const [reason, setReason] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a specific reason for reopening this closed day.');
      return;
    }
    if (!pin) {
      setError('Please enter your branch PIN.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await onReopen(reason, pin);
      setLoading(false);

      if (!result.success) {
        setError(result.message);
      }
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Error reopening statement.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl shadow-apple-lg border border-apple-gray-200 dark:border-apple-gray-800 w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-apple-gray-100 dark:border-apple-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-apple-amber flex items-center justify-center">
              <Unlock size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-apple-gray-900 dark:text-apple-gray-100">Reopen Closed Day</h2>
              <p className="text-xs text-apple-gray-500 font-medium">{closing.date}</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-2 rounded-full hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 text-apple-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
            Reopening unlocks financial records and logs the reason. Enter the branch PIN to authorize.
          </div>

          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl text-xs text-apple-red flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-apple-gray-500 mb-1.5">
              Reason for Reopening <span className="text-apple-red">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. ERP net sales was adjusted; physical banknote recount required..."
              className="w-full p-3 rounded-2xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 text-apple-gray-900 dark:text-apple-gray-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-apple-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-apple-gray-500 mb-1.5">
              Branch Security PIN <span className="text-apple-red">*</span>
            </label>
            <input
              type="password"
              required
              maxLength={8}
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder="Enter PIN"
              className="w-full h-11 text-center text-lg font-mono tracking-widest rounded-2xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 rounded-2xl bg-apple-gray-100 dark:bg-apple-gray-800 hover:bg-apple-gray-200 text-apple-gray-700 dark:text-apple-gray-300 text-xs font-semibold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-bold shadow-apple transition-all disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Authorize & Reopen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
