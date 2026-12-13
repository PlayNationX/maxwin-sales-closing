import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { authService } from '../services/authService';
import { Lock, Eye, EyeOff, LogOut, ArrowRight, Building2, Calendar, Shield } from 'lucide-react';
import { formatFullDate } from '../utils/date';
import { AnimatedEyeToggle } from './common/AnimatedEyeToggle';

interface SessionLockModalProps {
  isOpen: boolean;
  onResume: () => void;
}

export const SessionLockModal: React.FC<SessionLockModalProps> = ({ isOpen, onResume }) => {
  const { currentUser, selectedBranch, currentDate, settings, logout } = useApp();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password.trim()) {
      setError('Please enter your password to resume.');
      return;
    }

    setIsLoading(true);

    try {
      const isValid = authService.verifyPassword(password, currentUser?.username);
      if (isValid) {
        setPassword('');
        setError(null);
        onResume();
      } else {
        setError('Incorrect password. Please try again.');
      }
    } catch {
      setError('Authentication failed. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    logout();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-2xl p-4 animate-lock-blur-fade">
      <div className="w-full max-w-md bg-white/95 dark:bg-[#1c1c1e]/95 backdrop-blur-2xl rounded-[28px] shadow-2xl border border-black/10 dark:border-white/10 p-7 space-y-6 text-center animate-spring-modal">
        {/* Brand & Padlock */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center shadow-inner">
            <Lock size={32} className="stroke-[2.5]" />
          </div>

          <div>
            <div className="text-[10px] uppercase font-bold tracking-widest text-apple-gray-400">
              {settings.business.name}
            </div>
            <h2 className="text-xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight mt-0.5">
              Session Locked
            </h2>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1">
              Sales closing session is locked for security. Enter your password to resume.
            </p>
          </div>
        </div>

        {/* User & Session Details Badge */}
        <div className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06] text-xs space-y-1.5 text-left">
          <div className="flex items-center justify-between">
            <span className="text-apple-gray-500 font-medium">Logged in as:</span>
            <span className="font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              {currentUser?.name || currentUser?.username}
              <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-apple-blue/10 text-apple-blue font-black">
                {currentUser?.role}
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-apple-gray-500 font-medium flex items-center gap-1">
              <Building2 size={12} />
              Branch:
            </span>
            <span className="font-semibold text-apple-gray-800 dark:text-apple-gray-200">
              {selectedBranch.name} ({selectedBranch.code})
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-apple-gray-500 font-medium flex items-center gap-1">
              <Calendar size={12} />
              Closing Date:
            </span>
            <span className="font-semibold text-apple-gray-800 dark:text-apple-gray-200">
              {formatFullDate(currentDate)}
            </span>
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold text-left flex items-center gap-2 border border-rose-200/60 dark:border-rose-900/60 animate-haptic-shake">
            <Shield size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Password Entry Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              autoFocus
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter your account password"
              className="w-full h-12 pl-4 pr-11 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-apple-gray-900 dark:text-apple-gray-100 placeholder:text-apple-gray-400 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue transition-all"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
              <AnimatedEyeToggle
                isVisible={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                size={16}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !password.trim()}
            className="w-full h-12 rounded-2xl bg-apple-blue hover:bg-apple-blue-hover disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-cupertino-md transition-all active:scale-[0.99] btn-tactile"
          >
            <span>{isLoading ? 'Verifying...' : 'Resume Session'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Sign Out Option */}
        <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between text-xs">
          <span className="text-apple-gray-400">Not {currentUser?.name}?</span>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-apple-gray-500 hover:text-rose-600 dark:text-apple-gray-400 dark:hover:text-rose-400 font-bold flex items-center gap-1.5 transition-colors"
          >
            <LogOut size={13} />
            <span>Sign Out / Switch User</span>
          </button>
        </div>
      </div>
    </div>
  );
};
