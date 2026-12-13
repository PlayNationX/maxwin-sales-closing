import React, { useState, useMemo } from 'react';
import { DailyClosing, Branch } from '../types';
import { useApp } from '../context/AppContext';
import { formatAED } from '../services/calculationEngine';
import { formatFullDate } from '../utils/date';
import {
  AlertTriangle,
  Lock,
  Trash2,
  X,
  Eye,
  EyeOff,
  ShieldAlert,
  CheckCircle2,
  Calendar,
  Building2
} from 'lucide-react';
import { AnimatedEyeToggle } from './common/AnimatedEyeToggle';

interface DeleteClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  closing: DailyClosing | null;
  branch?: Branch;
  onDeleted?: () => void;
}

export const DeleteClosingModal: React.FC<DeleteClosingModalProps> = ({
  isOpen,
  onClose,
  closing,
  branch,
  onDeleted
}) => {
  const { deleteClosingDay, isAdmin, currentUser } = useApp();
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmationPhrase, setConfirmationPhrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !closing) return null;

  const targetPhrase = `DELETE ${closing.date}`;
  const isPhraseMatching = confirmationPhrase.trim().toUpperCase() === targetPhrase || confirmationPhrase.trim().toUpperCase() === 'DELETE';
  const canSubmit = isPhraseMatching && adminPassword.trim().length >= 4 && !isDeleting;

  // Calculate total itemized entries count for audit display
  const totalItemizedEntries =
    (closing.cash_advance_received_entries?.length || 0) +
    (closing.cash_advance_settled_entries?.length || 0) +
    (closing.cash_receipt_entries?.length || 0) +
    (closing.purchases_entries?.length || 0) +
    (closing.other_expenses_entries?.length || 0) +
    (closing.discount_entries?.length || 0) +
    (closing.bank_transfer_entries?.length || 0) +
    (closing.card_network_entries?.length || 0) +
    (closing.card_adcb1_entries?.length || 0) +
    (closing.card_adcb2_entries?.length || 0) +
    (closing.pending_customer_entries?.length || 0) +
    (closing.pending_settled_entries?.length || 0);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAdmin) {
      setError('Only an Administrator account can permanently delete historical statements.');
      return;
    }

    if (!canSubmit) {
      setError(`Please type "${targetPhrase}" and enter your Administrator password.`);
      return;
    }

    setIsDeleting(true);

    try {
      const res = await deleteClosingDay(closing.id, adminPassword, confirmationPhrase);
      if (res.success) {
        setAdminPassword('');
        setConfirmationPhrase('');
        onDeleted?.();
        onClose();
      } else {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred while deleting the statement.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    setAdminPassword('');
    setConfirmationPhrase('');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#1c1c1e] rounded-[28px] shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header with High-Security Destructive Styling */}
        <div className="p-5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between bg-rose-500/[0.04] dark:bg-rose-500/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 animate-danger-pulse">
              <Trash2 size={22} className="stroke-[2.2] text-rose-600 dark:text-rose-400" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">
                High Security Action • Admin Only
              </div>
              <h2 className="text-base sm:text-lg font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight">
                Delete Day from History
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-apple-gray-400 hover:text-apple-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
          {/* Target Statement Metadata Badge */}
          <div className="p-4 rounded-2xl bg-apple-gray-50 dark:bg-black/30 border border-black/[0.06] dark:border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-apple-gray-500 font-semibold flex items-center gap-1.5">
                <Calendar size={13} className="text-apple-blue" />
                Closing Date:
              </span>
              <span className="font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100">
                {formatFullDate(closing.date)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-apple-gray-500 font-semibold flex items-center gap-1.5">
                <Building2 size={13} className="text-apple-blue" />
                Branch:
              </span>
              <span className="font-semibold text-apple-gray-900 dark:text-apple-gray-100">
                {branch?.name || closing.branch_id}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/[0.04] dark:border-white/[0.06] text-center">
              <div>
                <div className="text-[10px] uppercase font-bold text-apple-gray-400">Net Sales</div>
                <div className="font-mono font-bold text-apple-gray-800 dark:text-apple-gray-200 mt-0.5">
                  {formatAED(closing.net_sales)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-apple-gray-400">Closing Cash</div>
                <div className="font-mono font-bold text-apple-blue mt-0.5">
                  {formatAED(closing.closing_cash)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-apple-gray-400">Status</div>
                <div className="font-black uppercase text-[10px] mt-1 text-apple-gray-600 dark:text-apple-gray-300">
                  {closing.status}
                </div>
              </div>
            </div>
          </div>

          {/* Destructive Warning Box */}
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 space-y-2">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-bold">
              <AlertTriangle size={15} className="shrink-0" />
              <span>Permanent Deletion Warning</span>
            </div>
            <p className="text-[11px] text-rose-800/90 dark:text-rose-300/90 leading-relaxed">
              This action will permanently delete the closing statement along with all <strong>{totalItemizedEntries} associated itemized records</strong> (purchases, expenses, card payments, advances, and drawer counts) from both local storage and Cloud Firestore.
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-rose-700/80 dark:text-rose-300/80 pt-1">
              <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
              <span>An automated safety backup snapshot will be created prior to deletion.</span>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2 border border-rose-200/60 dark:border-rose-900/60">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleDelete} className="space-y-3.5 pt-1">
            {/* 1. Admin Password Input */}
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                Administrator Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={adminPassword}
                  onChange={e => setAdminPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-xs font-semibold text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  <AnimatedEyeToggle
                    isVisible={showPassword}
                    onToggle={() => setShowPassword(!showPassword)}
                    size={15}
                  />
                </div>
              </div>
            </div>

            {/* 2. Confirmation Phrase Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-apple-gray-500 uppercase">
                  Type Confirmation Phrase *
                </label>
                <span className="text-[10px] font-mono font-bold text-rose-600 dark:text-rose-400">
                  {targetPhrase}
                </span>
              </div>
              <input
                type="text"
                required
                value={confirmationPhrase}
                onChange={e => setConfirmationPhrase(e.target.value)}
                placeholder={`Type "${targetPhrase}" to confirm`}
                className="w-full h-11 px-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] font-mono text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                disabled={isDeleting}
                className="h-11 px-4 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] text-apple-gray-700 dark:text-apple-gray-300 font-bold text-xs transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={!canSubmit}
                className="h-11 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:pointer-events-none text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all active:scale-[0.98] btn-tactile"
              >
                <Trash2 size={15} className="animate-danger-pulse" />
                <span>{isDeleting ? 'Deleting Statement...' : 'Permanently Delete Day'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
