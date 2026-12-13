import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatAED } from '../../services/calculationEngine';
import { formatDisplayDate } from '../../utils/date';
import { StatusBadge } from './StatusBadge';
import { PageId } from '../Navigation';
import {
  Coins,
  FileText,
  Printer,
  Scale,
  UsersRound,
  X,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

interface DesktopInspectorProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
}

export const DesktopInspector: React.FC<DesktopInspectorProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const { currentClosing, selectedBranch, currentDate } = useApp();

  if (!isOpen) return null;

  return (
    <aside className="w-80 bg-white/70 dark:bg-[#161618]/70 backdrop-blur-[24px] border-l border-black/[0.06] dark:border-white/[0.08] p-5 hidden xl:flex flex-col gap-5 shrink-0 h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
      {/* Inspector Header */}
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-apple-blue" />
          <span className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
            Inspector
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-gray-700 dark:hover:text-apple-gray-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          title="Close Inspector"
        >
          <X size={15} />
        </button>
      </div>

      {/* Terminal State Glance Card */}
      <div className="p-4 rounded-[18px] bg-apple-gray-50/80 dark:bg-white/[0.03] border border-black/[0.04] dark:border-white/[0.04] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400">
            Session Context
          </span>
          <StatusBadge status={currentClosing.status} size="sm" />
        </div>

        <div className="space-y-1">
          <div className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
            {selectedBranch.name}
          </div>
          <div className="text-xs font-mono text-apple-gray-500">
            {formatDisplayDate(currentDate)}
          </div>
        </div>
      </div>

      {/* Financial Health Mini-Card */}
      <div className="p-4 rounded-[18px] bg-white dark:bg-[#1E1E22] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400">
            Reconciliation Glance
          </span>
          <StatusBadge status={currentClosing.financial_status} size="sm" />
        </div>

        <div className="space-y-2 text-xs font-sans">
          <div className="flex justify-between items-center">
            <span className="text-apple-gray-500">Net ERP Sales:</span>
            <span className="font-bold tabular-nums text-apple-gray-800 dark:text-apple-gray-200">
              {formatAED(currentClosing.net_sales)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-apple-gray-500">Opening Cash:</span>
            <span className="font-bold tabular-nums text-apple-gray-800 dark:text-apple-gray-200">
              {formatAED(currentClosing.opening_cash)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-apple-gray-500">Physical Drawer:</span>
            <span className="font-bold tabular-nums text-apple-blue">
              {formatAED(currentClosing.drawer_cash_total)}
            </span>
          </div>

          <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-between items-center">
            <span className="font-bold text-apple-gray-700 dark:text-apple-gray-300">Variation:</span>
            <span
              className={`font-black font-sans tabular-nums text-sm ${
                currentClosing.financial_status === 'BALANCED'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : currentClosing.financial_status === 'SHORT'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {currentClosing.variation >= 0 ? `+${formatAED(currentClosing.variation)}` : formatAED(currentClosing.variation)}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Jump Shortcuts */}
      <div className="space-y-1.5 pt-1">
        <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 px-1">
          Quick Access
        </span>

        <button
          type="button"
          onClick={() => onNavigate('daily-closing')}
          className="w-full flex items-center justify-between p-2.5 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] text-xs font-semibold text-apple-gray-700 dark:text-apple-gray-300 transition-all text-left"
        >
          <div className="flex items-center gap-2.5">
            <FileText size={15} className="text-apple-blue" />
            <span>Daily Statement</span>
          </div>
          <ChevronRight size={13} className="text-apple-gray-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cash-count')}
          className="w-full flex items-center justify-between p-2.5 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] text-xs font-semibold text-apple-gray-700 dark:text-apple-gray-300 transition-all text-left"
        >
          <div className="flex items-center gap-2.5">
            <Coins size={15} className="text-apple-blue" />
            <span>Cash Drawer Count</span>
          </div>
          <ChevronRight size={13} className="text-apple-gray-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pending-customers')}
          className="w-full flex items-center justify-between p-2.5 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] text-xs font-semibold text-apple-gray-700 dark:text-apple-gray-300 transition-all text-left"
        >
          <div className="flex items-center gap-2.5">
            <UsersRound size={15} className="text-apple-blue" />
            <span>Pending Invoices</span>
          </div>
          <ChevronRight size={13} className="text-apple-gray-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('export')}
          className="w-full flex items-center justify-between p-2.5 rounded-[14px] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] text-xs font-semibold text-apple-gray-700 dark:text-apple-gray-300 transition-all text-left"
        >
          <div className="flex items-center gap-2.5">
            <Printer size={15} className="text-apple-blue" />
            <span>Print Center</span>
          </div>
          <ChevronRight size={13} className="text-apple-gray-400" />
        </button>
      </div>

      {/* Footer Info */}
      <div className="mt-auto p-3 rounded-[16px] bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.04] dark:border-white/[0.04] text-[10px] text-apple-gray-400 space-y-0.5">
        <div className="font-bold text-apple-gray-600 dark:text-apple-gray-300 flex items-center gap-1">
          <ShieldCheck size={12} className="text-emerald-500" />
          <span>Real-time Financial Engine</span>
        </div>
        <div>Audited against UAE VAT & Currency Rules</div>
      </div>
    </aside>
  );
};
