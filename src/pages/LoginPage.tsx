import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import { AnimatedEyeToggle } from '../components/common/AnimatedEyeToggle';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  Building2,
  ArrowRight,
  AlertCircle,
  Cloud,
  CheckCircle2,
  KeyRound,
  ShieldCheck
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, isCloudActive, cloudStatus, settings, syncWithCloud } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isCloudActive) {
      syncWithCloud().catch(() => {});
    }
  }, [isCloudActive, syncWithCloud]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter your username');
      return;
    }
    if (!password) {
      setError('Please enter your password');
      return;
    }

    setLoading(true);
    setError(null);

    const result = await login(username, password);
    setLoading(false);

    if (!result.success) {
      setError(result.error || 'Invalid username or password');
    }
  };

  const handleFillDemoAdmin = () => {
    setUsername('admin');
    setPassword('admin123');
    setError(null);
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-[#F5F5F7] dark:bg-[#0B0B0D] relative overflow-hidden">
      {/* Ambient background glowing spots */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-apple-blue/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Glass Login Card */}
      <div className="w-full max-w-md z-10">
        <GlassSurface
          variant="modal"
          className="rounded-[28px] p-7 sm:p-9 shadow-cupertino-lg border border-black/[0.08] dark:border-white/[0.12] space-y-6"
        >
          {/* Logo & Company Title */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-[20px] bg-apple-blue text-white shadow-cupertino flex items-center justify-center">
              <Building2 size={26} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-apple-gray-400 block">
                Financial Management System
              </span>
              <h1 className="text-xl sm:text-2xl font-black font-sans tracking-tight text-apple-gray-900 dark:text-apple-gray-100">
                {settings.business.name}
              </h1>
              <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
                Sales Closing Pro • Abu Dhabi & Sharjah
              </p>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3.5 rounded-[14px] bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 flex items-center gap-2.5 text-xs text-rose-800 dark:text-rose-300 animate-in fade-in zoom-in-95 duration-150">
              <AlertCircle size={16} className="shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block">
                Username
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-apple-gray-400">
                  <User size={16} />
                </div>
                <input
                  type="text"
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                  placeholder="Enter username (e.g. admin)"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full h-11 pl-10 pr-3.5 rounded-cupertino-input bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.12] text-sm font-medium text-apple-gray-900 dark:text-apple-gray-100 placeholder:text-apple-gray-400 focus:outline-none focus:ring-2 focus:ring-apple-blue/30 focus:border-apple-blue transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block">
                  Password
                </label>
              </div>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-apple-gray-400">
                  <Lock size={16} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-10 rounded-cupertino-input bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.12] text-sm font-medium text-apple-gray-900 dark:text-apple-gray-100 placeholder:text-apple-gray-400 focus:outline-none focus:ring-2 focus:ring-apple-blue/30 focus:border-apple-blue transition-all"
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

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-sm font-bold flex items-center justify-center gap-2 shadow-cupertino transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* Default Admin Quick Auto-Fill helper */}
          <div className="p-3.5 rounded-[16px] bg-apple-gray-100/70 dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.06] text-xs text-apple-gray-600 dark:text-apple-gray-400 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-apple-gray-800 dark:text-apple-gray-200">
                <KeyRound size={13} className="text-apple-blue" />
                <span>Default Admin Login:</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemoAdmin}
                className="text-[11px] font-bold text-apple-blue hover:underline"
              >
                Auto Fill
              </button>
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] text-apple-gray-500 dark:text-apple-gray-400 bg-white/70 dark:bg-black/40 px-2.5 py-1 rounded-lg">
              <span>user: <strong className="text-apple-gray-800 dark:text-apple-gray-200">admin</strong></span>
              <span>•</span>
              <span>pass: <strong className="text-apple-gray-800 dark:text-apple-gray-200">admin123</strong></span>
            </div>
          </div>

          {/* Cloud Storage Status */}
          <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between text-[11px] text-apple-gray-400">
            <div className="flex items-center gap-1.5">
              <Cloud size={13} className={isCloudActive ? 'text-apple-blue' : 'text-apple-gray-400'} />
              <span>
                {isCloudActive ? 'Connected to Cloud Firestore' : 'Offline / Local Database'}
              </span>
            </div>
            <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={12} />
              <span>Secure RBAC</span>
            </span>
          </div>
        </GlassSurface>
      </div>

      {/* Footer copyright */}
      <div className="mt-8 text-center text-xs text-apple-gray-400 font-sans">
        &copy; {new Date().getFullYear()} {settings.business.name}. All rights reserved.
      </div>
    </div>
  );
};
