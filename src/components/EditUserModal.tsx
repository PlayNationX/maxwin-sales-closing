import React, { useState, useEffect } from 'react';
import { UserAccount, UserRole, Branch } from '../types';
import { X, Shield, User, KeyRound, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import { AnimatedEyeToggle } from './common/AnimatedEyeToggle';

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserAccount | null;
  onSave: (id: string, updates: Partial<UserAccount>) => Promise<{ success: boolean; message?: string }>;
  branches: Branch[];
  isCurrentUser?: boolean;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
  branches,
  isCurrentUser = false
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('cashier');
  const [branchId, setBranchId] = useState('all');
  const [isActive, setIsActive] = useState(true);

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setName(user.name || '');
      setUsername(user.username || '');
      setRole(user.role || 'cashier');
      setBranchId(user.branch_id || 'all');
      setIsActive(user.is_active ?? true);
      setNewPassword('');
      setConfirmPassword('');
      setError(null);
      setSuccessMessage(null);
    }
  }, [user, isOpen]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanName) {
      setError('Please enter a display full name.');
      return;
    }
    if (!cleanUsername || cleanUsername.length < 3) {
      setError('Username must be at least 3 characters long.');
      return;
    }

    // Password validation (if provided)
    if (newPassword) {
      if (newPassword.length < 4) {
        setError('New password must be at least 4 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New password and confirmation password do not match.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const updates: Partial<UserAccount> = {
        name: cleanName,
        username: cleanUsername,
        role,
        branch_id: branchId,
        is_active: isActive
      };

      if (newPassword) {
        updates.password = newPassword.trim();
      }

      const res = await onSave(user.id, updates);

      if (res.success) {
        setSuccessMessage(res.message || 'User credentials updated successfully!');
        setTimeout(() => {
          onClose();
        }, 800);
      } else {
        setError(res.message || 'Failed to update user.');
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAdminUser = user.role === 'admin';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#1c1c1f] rounded-3xl shadow-apple-lg border border-black/10 dark:border-white/10 w-full max-w-lg overflow-hidden animate-spring-modal flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between bg-apple-gray-50/60 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
              isAdminUser ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400' : 'bg-apple-blue/15 text-apple-blue'
            }`}>
              {isAdminUser ? <Shield size={20} /> : <User size={20} />}
            </div>
            <div>
              <h3 className="text-base font-black text-apple-gray-900 dark:text-white">
                {isAdminUser ? 'Administrator Management & Profile' : `Edit Account: ${user.name}`}
              </h3>
              <p className="text-xs text-apple-gray-500">
                {isAdminUser ? 'Change admin username, full name, and system password.' : 'Update user profile, credentials, and access role.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] text-apple-gray-500 flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2 animate-haptic-shake">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
              Display Full Name *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Sabith or System Administrator"
                className="w-full h-11 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-apple-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-apple-blue"
              />
            </div>
            <p className="text-[10px] text-apple-gray-400 mt-1">Displayed in top bar, closing reports, and WhatsApp shares.</p>
          </div>

          {/* Username */}
          <div>
            <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
              Login Username *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="e.g. sabith or admin"
                className="w-full h-11 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono font-bold text-apple-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-apple-blue"
              />
            </div>
            <p className="text-[10px] text-apple-gray-400 mt-1">Lowercase characters used to sign in to the application.</p>
          </div>

          {/* Password Section */}
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] space-y-3">
            <div className="flex items-center gap-1.5 text-apple-gray-800 dark:text-apple-gray-200">
              <KeyRound size={14} className="text-apple-blue" />
              <span className="text-xs font-black uppercase tracking-wider">Change Password</span>
              <span className="text-[10px] font-normal text-apple-gray-400">(Leave blank to keep existing password)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs font-medium text-apple-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-apple-blue font-mono"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                    <AnimatedEyeToggle
                      isVisible={showNewPassword}
                      onToggle={() => setShowNewPassword(!showNewPassword)}
                      size={15}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs font-medium text-apple-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-apple-blue font-mono"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                    <AnimatedEyeToggle
                      isVisible={showConfirmPassword}
                      onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                      size={15}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Role & Branch Section */}
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                Access Role
              </label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as UserRole)}
                className="w-full h-11 px-3 text-xs font-bold rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-apple-gray-900 dark:text-white"
              >
                <option value="admin">Administrator (Full Control)</option>
                <option value="cashier">Cashier (Daily Closing Only)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                Assigned Branch
              </label>
              <select
                value={branchId}
                onChange={e => setBranchId(e.target.value)}
                className="w-full h-11 px-3 text-xs font-bold rounded-xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-apple-gray-900 dark:text-white"
              >
                <option value="all">All Branches (Universal)</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Status */}
          <div className="pt-2 flex items-center justify-between p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.06]">
            <div>
              <span className="text-xs font-bold text-apple-gray-900 dark:text-white block">Account Status</span>
              <span className="text-[10px] text-apple-gray-400">Disabled accounts cannot log in or resume sessions.</span>
            </div>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
              }`}
            >
              {isActive ? 'Active' : 'Disabled'}
            </button>
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 transition-all btn-tactile"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm transition-all btn-tactile flex items-center gap-1.5"
            >
              {isSubmitting ? 'Saving...' : 'Save & Update Credentials'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
