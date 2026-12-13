import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DenominationRow } from '../components/DenominationRow';
import { ClearCountModal } from '../components/ClearCountModal';
import { formatAED, AED_DENOMINATIONS } from '../services/calculationEngine';
import { formatFullDate } from '../utils/date';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import {
  Coins,
  RotateCcw,
  Printer,
  ArrowRight,
  UsersRound,
  FileText
} from 'lucide-react';
import { PageId } from '../components/Navigation';

interface CashCountPageProps {
  onNavigate: (page: PageId) => void;
}

export const CashCountPage: React.FC<CashCountPageProps> = ({ onNavigate }) => {
  const {
    currentDate,
    selectedBranch,
    settings,
    currentClosing,
    setNoteQuantity,
    adjustNoteQuantity,
    setCoinsTotal,
    clearCashCount
  } = useApp();

  const [showClearModal, setShowClearModal] = useState(false);
  const isClosed = currentClosing.status === 'CLOSED';

  const handlePrintCountSheet = () => {
    const printWindow = window.open('', '_blank', 'width=650,height=800');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cash Count Sheet - ${currentClosing.date}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 25px; color: #111; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
            th, td { padding: 8px 12px; border-bottom: 1px solid #ddd; text-align: left; }
            th { background: #f5f5f7; font-weight: bold; }
            .text-right { text-align: right; }
            .total-row { font-weight: bold; background: #fafafa; font-size: 14px; }
            .grand-row { font-weight: 900; background: #eefbf2; font-size: 15px; border-top: 2px solid #000; }
            .footer { margin-top: 30px; font-size: 11px; color: #666; text-align: center; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin: 0 0 5px 0;">${settings.business.name}</h2>
            <h3 style="margin: 0 0 5px 0;">CASH COUNTING TABLE</h3>
            <p style="margin: 0; font-size: 12px;">Branch: <strong>${selectedBranch.name}</strong> | Date: <strong>${currentClosing.date}</strong></p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Denomination</th>
                <th class="text-right">Quantity</th>
                <th class="text-right">Multiplier</th>
                <th class="text-right">Total (AED)</th>
              </tr>
            </thead>
            <tbody>
              ${AED_DENOMINATIONS.map(d => {
                const qKey = `aed_${d}_qty` as keyof typeof currentClosing;
                const q = (currentClosing[qKey] as number) || 0;
                return `
                  <tr>
                    <td>AED ${d} Note</td>
                    <td class="text-right">${q}</td>
                    <td class="text-right">× ${d}</td>
                    <td class="text-right">${formatAED(q * d)}</td>
                  </tr>
                `;
              }).join('')}
              <tr class="total-row">
                <td colspan="3">TOTAL BANK NOTES AMOUNT</td>
                <td class="text-right">${formatAED(currentClosing.notes_total)}</td>
              </tr>
              <tr>
                <td colspan="3">TOTAL COINS</td>
                <td class="text-right">${formatAED(currentClosing.coins_total)}</td>
              </tr>
              <tr class="grand-row">
                <td colspan="3">CASH DRAWER AMOUNT (PETTY CASH)</td>
                <td class="text-right">${formatAED(currentClosing.drawer_cash_total)}</td>
              </tr>
            </tbody>
          </table>
          <div class="footer">
            <p>This Cash Drawer Amount is automatically linked as Petty Cash into Pending Customers to formulate Closing Cash.</p>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `;
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300">
      {/* Header */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
            Physical Drawer Count
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
            <Coins className="text-apple-blue" />
            <span>Cash Counting Table</span>
          </h1>
          <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
            {formatFullDate(currentDate)} • {selectedBranch.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrintCountSheet}
            className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-2 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06]"
          >
            <Printer size={15} />
            <span>Print Count Sheet</span>
          </button>

          {!isClosed && (
            <button
              onClick={() => setShowClearModal(true)}
              className="h-10 px-4 rounded-cupertino-btn bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 text-apple-red text-xs font-bold flex items-center gap-2 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all active:scale-[0.98]"
            >
              <RotateCcw size={15} />
              <span>Clear Count</span>
            </button>
          )}
        </div>
      </GlassSurface>

      {/* Integration Notice Banner */}
      <div className="p-4 rounded-cupertino-card bg-apple-blue/5 dark:bg-apple-blue/10 border border-apple-blue/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center shrink-0">
            <Coins size={16} />
          </div>
          <div>
            <div className="font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Automatic Integration with Pending Customers
            </div>
            <div className="text-apple-gray-500 dark:text-apple-gray-400 text-[11px] mt-0.5">
              The Cash Drawer Amount calculated below is automatically added as <strong>Petty Cash</strong> in Pending Customers, which formulates <strong>Closing Cash</strong> on your Daily Statement.
            </div>
          </div>
        </div>

        <button
          onClick={() => onNavigate('pending-customers')}
          className="self-end sm:self-center h-8 px-3.5 rounded-cupertino-btn bg-apple-blue text-white font-bold text-[11px] flex items-center gap-1.5 hover:bg-apple-blue-hover shadow-cupertino-sm transition-all"
        >
          <UsersRound size={13} />
          <span>View Pending Customers</span>
        </button>
      </div>

      {/* Denominations List */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-3.5">
        <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.06]">
          <span className="text-xs uppercase font-bold tracking-wider text-apple-gray-500 dark:text-apple-gray-400">
            UAE Banknotes (AED)
          </span>
          <span className="text-xs text-apple-gray-400">Tap +/- or input field to count</span>
        </div>

        <div className="space-y-2.5">
          {AED_DENOMINATIONS.map(denom => {
            const qtyKey = `aed_${denom}_qty` as keyof typeof currentClosing;
            const qty = (currentClosing[qtyKey] as number) || 0;
            return (
              <DenominationRow
                key={denom}
                denomination={denom}
                quantity={qty}
                onQuantityChange={val => setNoteQuantity(qtyKey as any, val)}
                onAdjust={delta => adjustNoteQuantity(qtyKey as any, delta)}
                disabled={isClosed}
              />
            );
          })}
        </div>

        {/* Coins Input Card */}
        <div className="p-4 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black text-xs font-mono border border-amber-500/20 shrink-0">
              COINS
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-700 dark:text-apple-gray-300 block">
                Total Coins Amount
              </label>
              <span className="text-[11px] text-apple-gray-400">UAE Dirham & Fils coins (1 AED, 50 fils, 25 fils) in cash drawer</span>
            </div>
          </div>
          <div className="relative w-full sm:w-64">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-apple-gray-400">
              AED
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={isClosed}
              value={currentClosing.coins_total === 0 ? '' : currentClosing.coins_total}
              onChange={e => {
                const val = parseFloat(e.target.value);
                setCoinsTotal(isNaN(val) ? 0 : val);
              }}
              placeholder="0.00"
              className="w-full h-12 pl-16 pr-4 font-mono font-bold text-lg rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#161618] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue disabled:opacity-60 transition-all tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Cash Count Breakdown Summary */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
        <h3 className="text-xs uppercase font-bold tracking-wider text-apple-gray-500 dark:text-apple-gray-400 pb-2 border-b border-black/[0.04] dark:border-white/[0.06]">
          Cash Counting Summary
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          {AED_DENOMINATIONS.map(d => {
            const qKey = `aed_${d}_qty` as keyof typeof currentClosing;
            const q = (currentClosing[qKey] as number) || 0;
            return (
              <div
                key={d}
                className="p-2.5 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.04] flex justify-between items-center tabular-nums"
              >
                <span className="text-apple-gray-500">AED {d} × {q}</span>
                <span className="font-bold text-apple-gray-900 dark:text-apple-gray-100">
                  {formatAED(q * d)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-black/[0.04] dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.04]">
            <span className="text-xs uppercase font-bold text-apple-gray-400 block mb-1">
              Total Bank Notes Amount
            </span>
            <div className="text-xl font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
              {formatAED(currentClosing.notes_total)}
            </div>
          </div>

          <div className="p-4 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.04]">
            <span className="text-xs uppercase font-bold text-apple-gray-400 block mb-1">
              Total Coins
            </span>
            <div className="text-xl font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
              {formatAED(currentClosing.coins_total)}
            </div>
          </div>

          <div className="p-4 rounded-cupertino-card bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
            <span className="text-xs uppercase font-bold text-emerald-700 dark:text-emerald-300 block mb-1">
              Cash Drawer Amount (Petty Cash)
            </span>
            <div className="text-xl font-mono font-black text-emerald-800 dark:text-emerald-200 tabular-nums">
              {formatAED(currentClosing.drawer_cash_total)}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="pt-2 flex flex-col sm:flex-row justify-between gap-3">
          <button
            onClick={() => onNavigate('pending-customers')}
            className="h-11 px-5 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-apple-gray-800 dark:text-apple-gray-200 text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <UsersRound size={16} />
            <span>Go to Pending Customers</span>
          </button>

          <button
            onClick={() => onNavigate('daily-closing')}
            className="h-11 px-6 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <FileText size={16} />
            <span>Go to Daily Statement</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {showClearModal && (
        <ClearCountModal
          onConfirm={() => {
            clearCashCount();
            setShowClearModal(false);
          }}
          onCancel={() => setShowClearModal(false)}
        />
      )}
    </div>
  );
};
