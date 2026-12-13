import React, { useState } from 'react';
import { authService } from '../services/authService';
import { Lock, Eye, EyeOff, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { GlassSurface } from './cupertino/GlassSurface';
import { AnimatedEyeToggle } from './common/AnimatedEyeToggle';

interface PasswordPromptModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  requiredRole?: 'admin' | 'any';
  confirmButtonText?: string;
  confirmButtonVariant?: 'primary' | 'danger' | 'warning';
  onSuccess: (password: string) => void | Promise<void>;
  onCancel: () => void;
}

export const PasswordPromptModal: React.FC<PasswordPromptModalProps> = ({
  isOpen,
  title,
  description,
  requiredRole = 'any',
  confirmButtonText = 'Confirm',
  confirmButtonVariant = 'primary',
  onSuccess,
  onCancel
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  if (!isOpen) return null;

  const triggerShake = (msg: string) => {
    setError(msg);
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password.trim()) {
      triggerShake('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      let isValid = false;
      if (requiredRole === 'admin') {
        isValid = authService.verifyAdminPassword(password);
        if (!isValid) {
          triggerShake('Incorrect Administrator password.');
          setIsSubmitting(false);
          return;
        }
      } else {
        isValid = authService.verifyPassword(password);
        if (!isValid) {
          triggerShake('Incorrect password. Please enter your account or admin password.');
          setIsSubmitting(false);
          return;
        }
      }

      await onSuccess(password);
      setPassword('');
      setError(null);
    } catch (err: any) {
      triggerShake(err?.message || 'Authorization failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setPassword('');
    setError(null);
    setIsShaking(false);
    onCancel();
  };

  const buttonStyle =
    confirmButtonVariant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : confirmButtonVariant === 'warning'
      ? 'bg-amber-600 hover:bg-amber-700 text-white'
      : 'bg-apple-blue hover:bg-apple-blue-hover text-white';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-backdrop-blur">
      <div className={`w-full max-w-md bg-white dark:bg-[#1c1c1e] rounded-cupertino-modal shadow-cupertino-lg border border-black/[0.08] dark:border-white/[0.1] overflow-hidden animate-spring-modal ${isShaking ? 'animate-haptic-shake ring-2 ring-rose-500' : ''}`}>
        {/* Header */}
        <div className="p-6 border-b border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-apple-blue/10 text-apple-blue flex items-center justify-center shrink-0">
              <Lock size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                {title}
              </h2>
              <p className="text-xs text-apple-gray-500 mt-0.5">
                {requiredRole === 'admin' ? 'Administrator Password Required' : 'Security Verification'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-apple-gray-400 hover:text-apple-gray-600 transition-colors btn-tactile"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {description && (
            <p className="text-xs text-apple-gray-600 dark:text-apple-gray-300 leading-relaxed">
              {description}
            </p>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 text-apple-red text-xs font-semibold flex items-center gap-2 animate-toast-slide-bounce">
              <ShieldAlert size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-apple-gray-500 uppercase tracking-wider block">
              {requiredRole === 'admin' ? 'Admin Password' : 'Password'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password..."
                className="w-full h-11 px-3.5 pr-11 text-sm rounded-cupertino-input border border-black/[0.1] dark:border-white/[0.15] bg-apple-gray-50 dark:bg-apple-gray-900 text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue font-medium"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2">
                <AnimatedEyeToggle
                  isVisible={showPassword}
                  onToggle={() => setShowPassword(!showPassword)}
                  size={18}
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 transition-all btn-tactile"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`h-10 px-5 rounded-cupertino-btn font-bold text-xs shadow-cupertino-sm transition-all btn-tactile flex items-center gap-1.5 ${buttonStyle}`}
            >
              <Lock size={13} />
              <span>{isSubmitting ? 'Verifying...' : confirmButtonText}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
