import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Settings,
  X,
  Upload,
  Save,
  Cloud,
  RefreshCw,
  Building2,
  Lock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface POSSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const POSSettingsModal: React.FC<POSSettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    saveSettings,
    selectedBranch,
    cloudStatus,
    syncWithCloud,
    isAdmin
  } = useApp();

  const [businessName, setBusinessName] = useState(settings.business.name);
  const [vatRate, setVatRate] = useState(settings.business.vat_rate || 5);
  const [companyLogo, setCompanyLogo] = useState<string | undefined>(
    settings.company_logo || settings.business.logo
  );
  const [monthlyTarget, setMonthlyTarget] = useState<number>(
    settings.business.monthly_target || 100000
  );
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings({
      ...settings,
      company_logo: companyLogo,
      business: {
        ...settings.business,
        name: businessName.trim() || 'MAXWIN AUTO SPARE PARTS',
        vat_rate: Number(vatRate) || 5,
        logo: companyLogo,
        monthly_target: Number(monthlyTarget) || 100000
      }
    });
    setFeedback({ type: 'success', message: 'Settings & logo saved successfully!' });
    setTimeout(() => {
      setFeedback(null);
      onClose();
    }, 1200);
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    setFeedback(null);
    try {
      const res = await syncWithCloud();
      setFeedback({ type: res.success ? 'success' : 'error', message: res.message });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Sync failed.' });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#161618] rounded-[28px] shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center">
              <Settings size={18} />
            </div>
            <div>
              <h2 className="text-base font-black text-apple-gray-900 dark:text-apple-gray-100">
                POS Dashboard Settings
              </h2>
              <span className="text-[11px] text-apple-gray-400">
                Business Logo, Monthly Targets & System Options
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 flex items-center justify-center text-apple-gray-500 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4">
          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
              }`}
            >
              {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Business Logo Upload */}
          <div className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] space-y-3">
            <label className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-500 block">
              Business Logo (POS Header & Prints)
            </label>

            <div className="flex items-center gap-4">
              {companyLogo ? (
                <div className="relative w-20 h-20 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-black/40 p-1 flex items-center justify-center shadow-sm shrink-0">
                  <img
                    src={companyLogo}
                    alt="Business Logo"
                    className="max-w-full max-h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setCompanyLogo(undefined)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow"
                    title="Remove Logo"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-black/15 dark:border-white/15 flex flex-col items-center justify-center text-apple-gray-400 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
                  <Upload size={20} />
                  <span className="text-[9px] font-bold mt-1">No Logo</span>
                </div>
              )}

              <div className="flex-1 space-y-1.5">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold transition-all shadow-cupertino-sm active:scale-95">
                  <Upload size={13} />
                  <span>{companyLogo ? 'Replace Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = ev => {
                          setCompanyLogo(ev.target?.result as string);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
                <p className="text-[10px] text-apple-gray-400">
                  Recommended: PNG or SVG with transparent background (persisted safely in system memory).
                </p>
              </div>
            </div>
          </div>

          {/* Company Name */}
          <div>
            <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
              Company Name
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={e => setBusinessName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-apple-blue"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* VAT Rate */}
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                VAT Rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={vatRate}
                onChange={e => setVatRate(parseFloat(e.target.value) || 0)}
                className="w-full h-11 px-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-apple-blue"
              />
            </div>

            {/* Monthly Target */}
            <div>
              <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                Monthly Target (AED)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={monthlyTarget}
                onChange={e => setMonthlyTarget(parseFloat(e.target.value) || 0)}
                className="w-full h-11 px-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-apple-blue"
              />
            </div>
          </div>

          {/* Cloud Sync Quick Action */}
          <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cloud size={16} className="text-apple-blue" />
              <div>
                <span className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 block">
                  Cloud Synchronization
                </span>
                <span className="text-[10px] text-apple-gray-400 capitalize">
                  Status: {cloudStatus}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 text-apple-gray-700 dark:text-apple-gray-300 font-bold text-xs hover:bg-black/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-xs shadow-cupertino-sm flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Save size={14} />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
