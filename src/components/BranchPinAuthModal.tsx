import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Building2, Lock, KeyRound, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

interface BranchPinAuthModalProps {
  isOpen: boolean;
  onSuccess: (branchId: string) => void;
}

export const BranchPinAuthModal: React.FC<BranchPinAuthModalProps> = ({ isOpen, onSuccess }) => {
  const { branches, selectedBranchId, settings, verifyBranchPin } = useApp();
  const [selectedBranch, setSelectedBranch] = useState<string>(selectedBranchId || (branches[0] ? branches[0].id : 'branch-m7'));
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedBranchId) {
      setSelectedBranch(selectedBranchId);
    }
  }, [selectedBranchId]);

  if (!isOpen) return null;

  const handleVerify = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    if (verifyBranchPin(selectedBranch, pin)) {
      sessionStorage.setItem('maxwin_authenticated_branch', selectedBranch);
      onSuccess(selectedBranch);
    } else {
      setError('Invalid PIN code. Please enter the correct PIN.');
      setPin('');
    }
  };

  const handleKeypadDigit = (digit: string) => {
    if (pin.length < 8) {
      setPin(prev => prev + digit);
      setError(null);
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-[#161618] rounded-cupertino-modal shadow-cupertino-lg border border-black/[0.08] dark:border-white/[0.1] w-full max-w-md overflow-hidden p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue mx-auto flex items-center justify-center mb-2 shadow-cupertino-sm">
            <Lock size={24} />
          </div>
          <span className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
            {settings.business.name}
          </span>
          <h2 className="text-2xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight">
            Branch Terminal Login
          </h2>
          <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
            Select your assigned branch and enter security PIN to unlock the closing system.
          </p>
        </div>

        {/* Branch Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-400 uppercase tracking-wider flex items-center gap-1.5">
            <Building2 size={14} className="text-apple-blue" />
            <span>Select Operating Branch</span>
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {branches.map(b => {
              const isSelected = selectedBranch === b.id;
              return (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => {
                    setSelectedBranch(b.id);
                    setError(null);
                  }}
                  className={`p-3.5 rounded-cupertino-card border text-left transition-all active:scale-[0.98] ${
                    isSelected
                      ? 'border-apple-blue bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue font-bold shadow-cupertino-sm'
                      : 'border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-700 dark:text-apple-300 hover:border-black/[0.12] dark:hover:border-white/[0.14]'
                  }`}
                >
                  <div className="text-xs font-bold">{b.name}</div>
                  <div className="text-[10px] text-apple-gray-400 mt-0.5">{b.code}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PIN Input & Keypad */}
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
              <KeyRound size={14} className="text-apple-blue" />
              <span>Security PIN Code</span>
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              placeholder="••••"
              value={pin}
              onChange={e => setPin(e.target.value)}
              className="w-full h-12 text-center text-2xl font-mono tracking-widest rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 focus:border-apple-blue focus:ring-2 focus:ring-apple-blue/20 outline-none transition-all font-bold"
              autoFocus
            />
          </div>

          {error && (
            <div className="p-3 rounded-cupertino-card bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-apple-red text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Keypad */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
              <button
                type="button"
                key={d}
                onClick={() => handleKeypadDigit(d)}
                className="h-10 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-sm font-bold text-apple-gray-800 dark:text-apple-gray-200 active:scale-95 transition-all"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              className="h-10 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-500 active:scale-95 transition-all"
            >
              DEL
            </button>
            <button
              type="button"
              onClick={() => handleKeypadDigit('0')}
              className="h-10 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-sm font-bold text-apple-gray-800 dark:text-apple-gray-200 active:scale-95 transition-all"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin('')}
              className="h-10 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-500 active:scale-95 transition-all"
            >
              CLR
            </button>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98] mt-2"
          >
            <ShieldCheck size={18} />
            <span>Unlock Terminal</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="text-center text-[10px] text-apple-gray-400">
          Branch PIN Secured (Changeable under Settings)
        </div>
      </div>
    </div>
  );
};
