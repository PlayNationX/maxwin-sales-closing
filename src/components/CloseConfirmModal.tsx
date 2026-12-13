import React from 'react';
import { DailyClosing, Branch } from '../types';
import { formatAED, getVariationDisplay } from '../services/calculationEngine';
import { formatFullDate } from '../utils/date';
import { CheckCircle2, X, FileText } from 'lucide-react';
import { AnimatedLockIcon } from './common/AnimatedLockIcon';

interface CloseConfirmModalProps {
  closing: DailyClosing;
  branch: Branch;
  businessName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const CloseConfirmModal: React.FC<CloseConfirmModalProps> = ({
  closing,
  branch,
  businessName,
  onConfirm,
  onCancel
}) => {
  const variationDisplay = getVariationDisplay(closing.variation, closing.financial_status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-backdrop-blur">
      <div className="bg-white dark:bg-apple-gray-900 rounded-3xl shadow-apple-lg border border-apple-gray-200 dark:border-apple-gray-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-spring-modal">
        {/* Header */}
        <div className="p-6 border-b border-apple-gray-100 dark:border-apple-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center">
              <AnimatedLockIcon size={20} isLocked={true} triggerSnap={true} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-apple-gray-900 dark:text-apple-gray-100">Confirm Daily Closing</h2>
              <p className="text-xs text-apple-gray-500 font-medium">
                {businessName} • {branch.name}
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-2 rounded-full hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 text-apple-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="text-center pb-2">
            <span className="text-xs uppercase tracking-wider font-bold text-apple-gray-400 block">Closing Statement Date</span>
            <span className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
              {formatFullDate(closing.date)}
            </span>
          </div>

          {/* 2-Column Statement Summary */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl p-4 border border-apple-gray-200/80 dark:border-apple-gray-800 space-y-2">
              <div className="font-bold text-apple-blue uppercase tracking-wider text-[10px] border-b pb-1">
                Receipts (Sub 2)
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Opening:</span>
                <span className="font-mono font-bold">{formatAED(closing.opening_cash)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Net Sales:</span>
                <span className="font-mono font-bold text-apple-blue">{formatAED(closing.net_sales)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Cash Adv Rec:</span>
                <span className="font-mono font-bold">{formatAED(closing.cash_advance_received)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Cash Receipts:</span>
                <span className="font-mono font-bold">{formatAED(closing.cash_receipts)}</span>
              </div>
              <div className="pt-2 border-t flex justify-between font-black text-apple-blue">
                <span>SUB TOTAL 2:</span>
                <span className="font-mono">{formatAED(closing.sub_total_2)}</span>
              </div>
            </div>

            <div className="bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl p-4 border border-apple-gray-200/80 dark:border-apple-gray-800 space-y-2">
              <div className="font-bold text-apple-gray-700 dark:text-apple-gray-300 uppercase tracking-wider text-[10px] border-b pb-1">
                Payments (Sub 1)
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Purchases:</span>
                <span className="font-mono font-bold">{formatAED(closing.purchases)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Expenses:</span>
                <span className="font-mono font-bold">{formatAED(closing.other_expenses)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Cards:</span>
                <span className="font-mono font-bold">{formatAED(closing.card_payments_total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-apple-gray-500">Closing Cash:</span>
                <span className="font-mono font-bold text-emerald-600">{formatAED(closing.closing_cash)}</span>
              </div>
              <div className="pt-2 border-t flex justify-between font-black text-apple-gray-900 dark:text-apple-gray-100">
                <span>SUB TOTAL 1:</span>
                <span className="font-mono">{formatAED(closing.sub_total_1)}</span>
              </div>
            </div>
          </div>

          {/* Physical Cash Drawer */}
          <div className="bg-apple-gray-50 dark:bg-apple-gray-950 rounded-2xl p-4 border border-apple-gray-200/80 dark:border-apple-gray-800 flex justify-between items-center text-xs">
            <div>
              <span className="text-apple-gray-500 block">Cash Counting Drawer Total (Petty Cash):</span>
              <span className="text-[10px] text-apple-gray-400">Notes: {formatAED(closing.notes_total)} | Coins: {formatAED(closing.coins_total)}</span>
            </div>
            <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
              {formatAED(closing.drawer_cash_total)}
            </span>
          </div>

          {/* Variation Result Card */}
          <div className={`rounded-2xl p-4 border text-center ${variationDisplay.bgColor} ${variationDisplay.borderColor}`}>
            <span className="text-xs uppercase tracking-wider font-bold block mb-1">
              Reconciliation Variation
            </span>
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className={`text-2xl font-black ${variationDisplay.textColor}`}>
                {variationDisplay.label}
              </span>
              <span className="text-lg font-mono font-bold text-apple-gray-800 dark:text-apple-gray-200">
                {formatAED(Math.abs(closing.variation))}
              </span>
            </div>
            <p className="text-xs text-apple-gray-600 dark:text-apple-gray-400">
              {closing.financial_status === 'BALANCED'
                ? 'Sub Total 1 (Payments) matches Sub Total 2 (Receipts) exactly.'
                : closing.financial_status === 'SHORT'
                ? 'Payments/Outflows are less than Receipts/Inflows.'
                : 'Payments/Outflows exceed Receipts/Inflows.'}
            </p>
          </div>

          <p className="text-xs text-apple-gray-500 text-center leading-relaxed">
            Once officially closed, this statement is locked. Reopening requires entering the branch PIN and documenting an audit reason.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-apple-gray-100 dark:border-apple-gray-800 flex items-center justify-end gap-3 bg-apple-gray-50/50 dark:bg-apple-gray-900/50">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-3 rounded-2xl bg-apple-gray-100 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 font-semibold text-apple-gray-700 dark:text-apple-gray-300 transition-all text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-6 py-3 rounded-2xl bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-xs flex items-center gap-2 shadow-apple transition-all active:scale-95 btn-tactile"
          >
            <AnimatedLockIcon size={15} isLocked={true} triggerSnap={true} className="text-white" />
            <span>Close Day Officially</span>
          </button>
        </div>
      </div>
    </div>
  );
};
