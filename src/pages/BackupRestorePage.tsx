import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { storageService } from '../services/storage';
import {
  DatabaseBackup,
  Download,
  Upload,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  History,
  FileJson,
  Lock
} from 'lucide-react';
import { formatDateTime } from '../utils/date';
import { PasswordPromptModal } from '../components/PasswordPromptModal';
import { authService } from '../services/authService';

export const BackupRestorePage: React.FC = () => {
  const { closings, branches, settings, restoreFromBackup } = useApp();

  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'success' | 'error';
    message: string;
    safetyKey?: string;
  } | null>(null);

  const [confirmingFile, setConfirmingFile] = useState<any | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [showDownloadPasswordModal, setShowDownloadPasswordModal] = useState(false);

  const triggerDownloadBackup = () => {
    const backup = storageService.createBackup();
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Maxwin_Sales_Closing_Pro_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setPasswordError(null);
    setPasswordInput('');
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        setConfirmingFile(parsed);
      } catch (err: any) {
        alert('Invalid JSON file. Please select a valid Sales Closing Pro backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExecuteRestore = () => {
    if (!confirmingFile) return;

    if (!passwordInput.trim() || !authService.verifyPassword(passwordInput)) {
      setPasswordError('Incorrect password. Please enter your account or administrator password.');
      return;
    }

    const res = restoreFromBackup(confirmingFile);
    if (res.success) {
      setRestoreStatus({
        type: 'success',
        message: res.message,
        safetyKey: (res as any).safetyBackupKey
      });
    } else {
      setRestoreStatus({
        type: 'error',
        message: res.message
      });
    }
    setConfirmingFile(null);
    setPasswordInput('');
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Header */}
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl p-6 sm:p-8 border border-apple-gray-200/80 dark:border-apple-gray-800 shadow-apple-sm">
        <div className="text-xs uppercase font-bold tracking-widest text-apple-gray-400">
          Disaster Recovery & Data Safety
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2">
          <DatabaseBackup className="text-apple-blue" />
          <span>Backup & Restore</span>
        </h1>
        <p className="text-xs sm:text-sm text-apple-gray-500 mt-1">
          Export full JSON archives containing 21-point daily statements, pending customers, itemized tables, and system PIN settings.
        </p>

        {restoreStatus && (
          <div
            className={`mt-4 p-4 rounded-2xl border text-xs font-medium flex items-start gap-3 ${
              restoreStatus.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-apple-red'
            }`}
          >
            {restoreStatus.type === 'success' ? (
              <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold text-sm mb-0.5">
                {restoreStatus.type === 'success' ? 'Backup Restored Successfully' : 'Restore Operation Failed'}
              </div>
              <div>{restoreStatus.message}</div>
              {restoreStatus.safetyKey && (
                <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-1 font-mono">
                  Safety backup preserved at key: {restoreStatus.safetyKey}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Backup Confirmation Modal */}
      {confirmingFile && (
        <div className="p-6 bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800 rounded-3xl space-y-4">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
            <ShieldAlert size={20} />
            <span>Confirm Data Restore from File: {fileName}</span>
          </div>

          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            Restoring this file will import daily closing statements and settings. A safety snapshot of your existing data will be created automatically before importing.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
            <div className="p-3 bg-white dark:bg-apple-gray-900 rounded-xl border">
              <span className="text-[10px] text-apple-gray-400 block">Statements to Import</span>
              <span className="text-base font-bold text-apple-blue">
                {confirmingFile.dailyClosings?.length || 0}
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-apple-gray-900 rounded-xl border">
              <span className="text-[10px] text-apple-gray-400 block">Branches</span>
              <span className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                {confirmingFile.branches?.length || 0}
              </span>
            </div>
            <div className="p-3 bg-white dark:bg-apple-gray-900 rounded-xl border">
              <span className="text-[10px] text-apple-gray-400 block">Backup Version</span>
              <span className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                {confirmingFile.version || '2.0.0'}
              </span>
            </div>
          </div>

          {passwordError && (
            <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950 border border-rose-300 text-apple-red text-xs font-bold">
              {passwordError}
            </div>
          )}

          <div className="p-3 bg-white dark:bg-apple-gray-900 rounded-2xl border space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-700 dark:text-apple-300 block">
              Authorization Password Required
            </label>
            <div className="relative max-w-sm">
              <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray-400" />
              <input
                type="password"
                value={passwordInput}
                onChange={e => setPasswordInput(e.target.value)}
                placeholder="Enter Account or Admin Password"
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 text-xs font-medium bg-apple-gray-50 dark:bg-apple-gray-950 text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setConfirmingFile(null)}
              className="px-4 py-2 bg-apple-gray-200 dark:bg-apple-gray-800 rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleExecuteRestore}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-apple"
            >
              Confirm & Restore Safely
            </button>
          </div>
        </div>
      )}

      {/* Main Operations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Create Backup */}
        <div className="bg-white dark:bg-apple-gray-900 rounded-3xl p-6 border border-apple-gray-200/80 dark:border-apple-gray-800 shadow-apple-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-apple-blue/10 text-apple-blue flex items-center justify-center mb-3">
              <Download size={24} />
            </div>
            <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Create Complete System Backup
            </h3>
            <p className="text-xs text-apple-gray-500 mt-1 leading-relaxed">
              Downloads a single, portable JSON archive with all daily statements, cash counts, pending customer ledgers, and branches.
            </p>

            <div className="mt-4 p-3 bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl border text-xs text-apple-gray-600 dark:text-apple-300 font-mono space-y-1">
              <div>• {closings.length} Daily Closing Records</div>
              <div>• {branches.length} Branches (A Branch M7 & B Branch M6)</div>
              <div>• Business: {settings.business.name}</div>
            </div>
          </div>

          <button
            onClick={() => setShowDownloadPasswordModal(true)}
            className="w-full py-3.5 rounded-2xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-apple transition-all active:scale-95"
          >
            <Download size={16} />
            <span>Generate & Download Backup (.json)</span>
          </button>
        </div>

        {/* Card 2: Restore Backup */}
        <div className="bg-white dark:bg-apple-gray-900 rounded-3xl p-6 border border-apple-gray-200/80 dark:border-apple-gray-800 shadow-apple-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-apple-amber flex items-center justify-center mb-3">
              <Upload size={24} />
            </div>
            <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Restore from Backup Archive
            </h3>
            <p className="text-xs text-apple-gray-500 mt-1 leading-relaxed">
              Select a valid SALES CLOSING PRO JSON backup. The system validates database structure, creates a safety backup of your current database first, and restores your statements.
            </p>

            <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300">
              <strong>Pre-Restore Safety Guarantee:</strong> Existing data is never silently lost. A timestamped safety backup key is generated automatically.
            </div>
          </div>

          <div>
            <label className="w-full py-3.5 rounded-2xl bg-apple-gray-900 dark:bg-apple-gray-800 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 shadow-apple transition-all active:scale-95 cursor-pointer">
              <Upload size={16} />
              <span>Select Backup JSON File</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileSelected}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Password Prompt to Download System Backup */}
      <PasswordPromptModal
        isOpen={showDownloadPasswordModal}
        title="Authorize Backup Export"
        description="Enter your account or administrator password to generate and download the complete system backup file."
        requiredRole="any"
        confirmButtonText="Download Backup"
        onSuccess={async () => {
          triggerDownloadBackup();
          setShowDownloadPasswordModal(false);
        }}
        onCancel={() => setShowDownloadPasswordModal(false)}
      />
    </div>
  );
};
