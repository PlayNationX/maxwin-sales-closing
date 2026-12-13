import React from 'react';
import { formatAED } from '../../services/calculationEngine';
import { StatusBadge } from './StatusBadge';
import { DailyClosing } from '../../types';
import { ShieldCheck, Scale, ArrowRight, Coins } from 'lucide-react';
import { NumberTicker } from '../common/NumberTicker';

interface ReconciliationCardProps {
  closing: DailyClosing;
  onNavigateToCashCount?: () => void;
  className?: string;
}

export const ReconciliationCard: React.FC<ReconciliationCardProps> = ({
  closing,
  onNavigateToCashCount,
  className = ''
}) => {
  const variation = closing.variation;
  const isBalanced = closing.financial_status === 'BALANCED';
  const isShort = closing.financial_status === 'SHORT';
  const isExcess = closing.financial_status === 'EXCESS';

  // Variation format with sign (+AED X or -AED X)
  const formatVariationDisplay = (val: number) => {
    if (Math.abs(val) < 0.005) return 'AED 0.00';
    if (val < 0) return `-AED ${Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return `+AED ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const expectedCash = closing.sub_total_2 - closing.purchases - closing.other_expenses;

  return (
    <div
      className={`rounded-[24px] bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino p-6 sm:p-7 space-y-5 transition-all ${className}`}
    >
      {/* Top Header Row */}
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-apple-blue/10 text-apple-blue flex items-center justify-center">
            <Scale size={16} strokeWidth={2.2} />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block leading-tight">
              Reconciliation
            </span>
            <span className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Cash Drawer vs Expected
            </span>
          </div>
        </div>

        <StatusBadge status={closing.financial_status} size="md" />
      </div>

      {/* Side-by-side Dual Cards: Expected vs Physical */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Expected Cash */}
        <div className="p-4 rounded-[18px] bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.04] space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-500 block">
            Expected Cash (Sales - Expenses)
          </span>
          <div className="text-2xl sm:text-3xl font-black font-sans tracking-tight text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
            <NumberTicker value={expectedCash} format={formatAED} />
          </div>
          <span className="text-[10px] text-apple-gray-400 block">
            Automatic from Net Sales, Receipts & Inflows
          </span>
        </div>

        {/* Physical Cash */}
        <div className="p-4 rounded-[18px] bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.04] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-500">
              Physical Drawer Cash
            </span>
            {onNavigateToCashCount && (
              <button
                type="button"
                onClick={onNavigateToCashCount}
                className="text-[11px] font-bold text-apple-blue hover:underline flex items-center gap-1 btn-tactile"
              >
                <Coins size={12} />
                <span>Count</span>
              </button>
            )}
          </div>
          <div className="text-2xl sm:text-3xl font-black font-sans tracking-tight text-apple-blue tabular-nums">
            <NumberTicker value={closing.drawer_cash_total} format={formatAED} />
          </div>
          <span className="text-[10px] text-apple-gray-400 block">
            Banknotes ({formatAED(closing.notes_total || 0)}) + Coins ({formatAED(closing.coins_total || 0)})
          </span>
        </div>
      </div>

      {/* Variation Row with Smooth Color Morph & Balance Animation */}
      <div
        className={`p-4 rounded-[18px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-500 ease-out ${
          isBalanced
            ? 'bg-emerald-50/70 border-emerald-200/80 dark:bg-emerald-950/20 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-300 animate-balance-morph'
            : isShort
            ? 'bg-rose-50/70 border-rose-200/80 dark:bg-rose-950/20 dark:border-rose-900/40 text-rose-900 dark:text-rose-300'
            : 'bg-emerald-50/70 border-emerald-200/80 dark:bg-emerald-950/20 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-300'
        }`}
      >
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-75 block">
            Net Cash Variation
          </span>
          <div className={`text-2xl sm:text-3xl font-black font-sans tabular-nums tracking-tight ${
            isShort
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-emerald-600 dark:text-emerald-400'
          }`}>
            {formatVariationDisplay(variation)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isBalanced && (
            <div className="text-xs font-semibold flex items-center gap-1.5 opacity-90">
              <ShieldCheck size={16} />
              <span>Cash is perfectly balanced</span>
            </div>
          )}
          {isShort && (
            <div className="text-xs font-semibold opacity-90">
              Drawer is short by {formatAED(Math.abs(variation))}
            </div>
          )}
          {isExcess && (
            <div className="text-xs font-semibold opacity-90">
              Drawer has excess cash by {formatAED(Math.abs(variation))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
