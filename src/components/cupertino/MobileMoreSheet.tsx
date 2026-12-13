import React from 'react';
import { PageId } from '../Navigation';
import {
  UsersRound,
  TableProperties,
  History,
  FileBarChart2,
  FileSpreadsheet,
  Settings,
  DatabaseBackup,
  Lock,
  X,
  ChevronRight
} from 'lucide-react';

interface MobileMoreSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPage: (page: PageId) => void;
  onLockTerminal: () => void;
}

export const MobileMoreSheet: React.FC<MobileMoreSheetProps> = ({
  isOpen,
  onClose,
  onSelectPage,
  onLockTerminal
}) => {
  if (!isOpen) return null;

  const handleSelect = (pageId: PageId) => {
    onSelectPage(pageId);
    onClose();
  };

  const handleLock = () => {
    onClose();
    onLockTerminal();
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="bg-white dark:bg-[#1C1C1E] rounded-t-[28px] border-t border-black/[0.08] dark:border-white/[0.12] shadow-2xl max-h-[85vh] overflow-y-auto p-5 space-y-5 safe-area-bottom animate-in slide-in-from-bottom duration-300"
      >
        {/* Top Handle & Header */}
        <div className="flex flex-col items-center">
          <div className="w-10 h-1 rounded-full bg-apple-gray-300 dark:bg-apple-gray-700 mb-3" />
          <div className="w-full flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                MAXWIN Financial Menu
              </span>
              <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
                More Features
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-apple-gray-100 dark:bg-apple-gray-800 text-apple-gray-500"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Group 1: Financial Sections */}
        <div className="space-y-1.5">
          <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-apple-gray-400">
            Financial Modules
          </div>
          <div className="rounded-[18px] bg-apple-gray-50 dark:bg-apple-gray-900 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden divide-y divide-black/[0.04] dark:divide-white/[0.06]">
            <button
              type="button"
              onClick={() => handleSelect('pending-customers')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-apple-blue/10 text-apple-blue flex items-center justify-center">
                  <UsersRound size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Pending Customers & Balances
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    Customer pending invoices & settlements
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>

            <button
              type="button"
              onClick={() => handleSelect('statement-tables')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <TableProperties size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Statement Data Tables
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    Advances, purchases, expenses & receipts
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>
          </div>
        </div>

        {/* Group 2: Reports & Statements */}
        <div className="space-y-1.5">
          <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-apple-gray-400">
            Reports & Statements
          </div>
          <div className="rounded-[18px] bg-apple-gray-50 dark:bg-apple-gray-900 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden divide-y divide-black/[0.04] dark:divide-white/[0.06]">
            <button
              type="button"
              onClick={() => handleSelect('closing-history')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <History size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Daily Statements History
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    Browse past closings & edit with PIN
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>

            <button
              type="button"
              onClick={() => handleSelect('reports')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <FileBarChart2 size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Reports & Analytics
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    Day, week & month financial summaries
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>

            <button
              type="button"
              onClick={() => handleSelect('export')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <FileSpreadsheet size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Print Center & Excel Export
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    Download spreadsheets & print statements
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>
          </div>
        </div>

        {/* Group 3: System & Security */}
        <div className="space-y-1.5">
          <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-apple-gray-400">
            System & Security
          </div>
          <div className="rounded-[18px] bg-apple-gray-50 dark:bg-apple-gray-900 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden divide-y divide-black/[0.04] dark:divide-white/[0.06]">
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-apple-gray-500/10 text-apple-gray-700 dark:text-apple-gray-300 flex items-center justify-center">
                  <Settings size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Settings & Cloud Sync
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    User accounts, Firebase cloud & business profile
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>

            <button
              type="button"
              onClick={() => handleSelect('backup-restore')}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <DatabaseBackup size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100">
                    Backup & Restore
                  </div>
                  <div className="text-[10px] text-apple-gray-400">
                    Save JSON backup & restore data
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-apple-gray-400" />
            </button>

            <button
              type="button"
              onClick={handleLock}
              className="w-full flex items-center justify-between p-3.5 text-left active:bg-apple-gray-100 dark:active:bg-apple-gray-800 transition-colors text-rose-600 dark:text-rose-400"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Lock size={17} />
                </div>
                <div>
                  <div className="text-xs font-bold">
                    Sign Out
                  </div>
                  <div className="text-[10px] text-rose-500/70">
                    End current session
                  </div>
                </div>
              </div>
              <ChevronRight size={15} className="text-rose-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
