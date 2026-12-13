import React, { useState, useRef, useEffect, useMemo } from 'react';
import { formatAED } from '../services/calculationEngine';
import { formatDisplayDate } from '../utils/date';
import { CheckCircle2, Clock, Check, Search, X } from 'lucide-react';
import { DrawCheckmark } from './common/DrawCheckmark';

export interface PendingInvoiceItem {
  id: string;
  date: string;
  invoice_no: string;
  customer: string;
  salesman?: string;
  notes?: string;
  amount: number; // Full amount
  settledSoFar: number; // Paid amount
  remainingAmount: number; // Balance amount
}

export interface PendingInvoiceTilesProps {
  customerName: string;
  invoices: PendingInvoiceItem[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSettleSingle?: (inv: PendingInvoiceItem, amount: number) => void;
  onBulkSettle?: (items: Array<{ inv: PendingInvoiceItem; amount: number }>) => void;
  selectedSingleInvoice?: PendingInvoiceItem | null;
  onSelectSingle?: (inv: PendingInvoiceItem) => void;
  actionTitle?: string;
  isClosed?: boolean;
}

export const PendingInvoiceTiles: React.FC<PendingInvoiceTilesProps> = ({
  customerName,
  invoices,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onSettleSingle,
  onBulkSettle,
  selectedSingleInvoice,
  onSelectSingle,
  actionTitle = 'Settle',
  isClosed = false
}) => {
  // Search query inside open customer invoices
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Store typed partial amounts per invoice id: defaults to inv.remainingAmount
  const [settleAmounts, setSettleAmounts] = useState<Record<string, string>>({});
  const [isBulkRippling, setIsBulkRippling] = useState(false);

  // Auto-focus search input when customer invoices are opened
  useEffect(() => {
    searchInputRef.current?.focus();
  }, [customerName]);

  const handleSelectAllWithRipple = (filteredList: PendingInvoiceItem[]) => {
    setIsBulkRippling(true);
    // If filtering, select all filtered; otherwise select all
    if (filteredList.length < invoices.length) {
      filteredList.forEach(inv => {
        if (!selectedIds.includes(inv.id)) {
          onToggleSelect(inv.id);
        }
      });
    } else {
      onSelectAll();
    }
    setTimeout(() => {
      setIsBulkRippling(false);
    }, 600);
  };

  const handleAmountChange = (id: string, value: string) => {
    setSettleAmounts(prev => ({ ...prev, [id]: value }));
  };

  // Helper to get effective numeric amount for an invoice
  const getInvoiceAmount = (inv: PendingInvoiceItem): number => {
    const custom = settleAmounts[inv.id];
    if (custom !== undefined && custom !== '') {
      const parsed = parseFloat(custom);
      if (!isNaN(parsed) && parsed > 0) {
        return Math.min(parsed, inv.remainingAmount);
      }
    }
    return inv.remainingAmount;
  };

  // Filter invoices based on user search
  const filteredInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(inv =>
      inv.invoice_no.toLowerCase().includes(q) ||
      inv.date.toLowerCase().includes(q) ||
      (inv.salesman && inv.salesman.toLowerCase().includes(q)) ||
      (inv.notes && inv.notes.toLowerCase().includes(q)) ||
      inv.remainingAmount.toString().includes(q) ||
      inv.amount.toString().includes(q)
    );
  }, [invoices, invoiceSearch]);

  const selectedInvoices = invoices.filter(inv => selectedIds.includes(inv.id));
  const totalSelectedRemaining = selectedInvoices.reduce((sum, inv) => sum + getInvoiceAmount(inv), 0);

  const handleTriggerBulkSettle = () => {
    if (!onBulkSettle || selectedInvoices.length === 0) return;
    const items = selectedInvoices.map(inv => ({
      inv,
      amount: getInvoiceAmount(inv)
    }));
    onBulkSettle(items);
  };

  const handleTriggerSingleSettle = (inv: PendingInvoiceItem) => {
    const amt = getInvoiceAmount(inv);
    if (amt <= 0) return;
    if (onSettleSingle) {
      onSettleSingle(inv, amt);
    } else if (onSelectSingle) {
      onSelectSingle(inv);
    }
  };

  if (invoices.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-apple-gray-400 bg-white dark:bg-[#1f1f22] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
        No open pending invoices found for "{customerName}".
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pt-1">
      {/* Header bar: Count, Search Bar & Bulk Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-bold">
        <div className="flex items-center gap-1.5 text-apple-gray-800 dark:text-apple-gray-200">
          <Clock size={15} className="text-apple-blue shrink-0" />
          <span>
            {invoices.length} Open Invoice{invoices.length > 1 ? 's' : ''} for{' '}
            <span className="text-rose-500 dark:text-rose-400 font-black">"{customerName}"</span>
          </span>
        </div>

        {/* Invoice Search Bar */}
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={invoiceSearch}
            onChange={e => setInvoiceSearch(e.target.value)}
            placeholder="Search invoice #, date, salesman, amount..."
            className="w-full h-8 pl-8 pr-7 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue shadow-inner"
          />
          {invoiceSearch && (
            <button
              type="button"
              onClick={() => setInvoiceSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-apple-gray-400 hover:text-apple-gray-600 rounded"
              title="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Selection buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectedIds.length === invoices.length ? onDeselectAll : () => handleSelectAllWithRipple(filteredInvoices)}
            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white dark:bg-[#252528] border border-black/10 dark:border-white/10 text-apple-blue hover:bg-apple-blue/10 transition-colors shadow-sm btn-tactile"
          >
            {selectedIds.length === invoices.length ? 'Deselect All' : `Select All (${invoices.length})`}
          </button>

          {selectedIds.length > 0 && onBulkSettle && !isClosed && (
            <button
              type="button"
              onClick={handleTriggerBulkSettle}
              className="px-3 py-1 rounded-lg text-xs font-bold bg-apple-blue hover:bg-apple-blue-hover text-white shadow-cupertino-sm flex items-center gap-1.5 transition-all btn-tactile animate-badge-pop"
            >
              <CheckCircle2 size={13} />
              <span>Settle {selectedIds.length} Selected ({formatAED(totalSelectedRemaining)})</span>
            </button>
          )}
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div key={selectedIds.length} className="text-[11px] text-apple-blue font-semibold px-1 flex items-center justify-between animate-badge-pop">
          <span>✓ {selectedIds.length} invoice(s) selected for settlement</span>
          <span className="font-mono font-bold">Selected Amount: {formatAED(totalSelectedRemaining)}</span>
        </div>
      )}

      {/* High-Density Compact List: Fits maximum invoices without large bulky tiles */}
      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] overflow-hidden bg-white dark:bg-[#18181b] shadow-cupertino-sm">
        <div className="max-h-[420px] overflow-y-auto divide-y divide-black/[0.04] dark:divide-white/[0.06] pr-0.5">
          {filteredInvoices.length === 0 ? (
            <div className="p-6 text-center text-xs text-apple-gray-400">
              No invoices match "{invoiceSearch}".
            </div>
          ) : (
            filteredInvoices.map((inv, idx) => {
              const isMultiSelected = selectedIds.includes(inv.id);
              const isSingleActive = selectedSingleInvoice?.id === inv.id;
              const paidAmount = inv.settledSoFar > 0.001
                ? inv.settledSoFar
                : (inv.amount > inv.remainingAmount + 0.001 ? inv.amount - inv.remainingAmount : 0);
              const isPartiallyPaid = paidAmount > 0.001 || (Boolean(inv.notes) && inv.notes!.toLowerCase().includes('partial'));
              const typedAmount = settleAmounts[inv.id] !== undefined ? settleAmounts[inv.id] : inv.remainingAmount.toString();

              // Debtor Ageing Analysis
              const now = new Date().getTime();
              const invTime = new Date(inv.date).getTime();
              const invoiceAgeInDays = isNaN(invTime) ? 0 : Math.max(0, Math.floor((now - invTime) / (1000 * 60 * 60 * 24)));

              let ageingBadge = {
                label: `${invoiceAgeInDays}d`,
                className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
              };
              if (invoiceAgeInDays > 90) {
                ageingBadge = {
                  label: `${invoiceAgeInDays}d (90+)`,
                  className: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 font-black'
                };
              } else if (invoiceAgeInDays > 60) {
                ageingBadge = {
                  label: `${invoiceAgeInDays}d (60+)`,
                  className: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30 font-bold'
                };
              } else if (invoiceAgeInDays > 30) {
                ageingBadge = {
                  label: `${invoiceAgeInDays}d (30+)`,
                  className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 font-bold'
                };
              }

              return (
                <div
                  key={inv.id}
                  onClick={() => onToggleSelect(inv.id)}
                  className={`p-2.5 px-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 transition-colors cursor-pointer select-none ${
                    isSingleActive
                      ? 'bg-apple-blue/15 dark:bg-apple-blue/20 ring-1 ring-apple-blue'
                      : isMultiSelected
                      ? 'bg-apple-blue/[0.08] dark:bg-apple-blue/[0.12]'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  {/* Left Column: Checkbox, Invoice #, Date, Salesman, Notes, Ageing & Due Badges (NO customer name) */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      onClick={e => {
                        e.stopPropagation();
                        onToggleSelect(inv.id);
                      }}
                      style={isBulkRippling ? { animationDelay: `${idx * 25}ms` } : undefined}
                      className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                        isBulkRippling ? 'animate-checkbox-ripple' : ''
                      } ${
                        isMultiSelected
                          ? 'bg-apple-blue border-apple-blue text-white shadow-sm ring-2 ring-apple-blue/30 scale-105'
                          : 'border-black/25 dark:border-white/25 bg-white dark:bg-[#252528]'
                      }`}
                    >
                      {isMultiSelected && <DrawCheckmark size={12} strokeWidth={3.5} className="text-white" />}
                    </div>

                    <div className="min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-xs text-apple-gray-900 dark:text-white">
                        #{inv.invoice_no}
                      </span>
                      <span className="text-[11px] text-apple-gray-400 font-medium">
                        {formatDisplayDate(inv.date)}
                      </span>
                      {inv.salesman && (
                        <span className="text-[11px] text-apple-gray-500 font-semibold truncate max-w-[100px]" title={inv.salesman}>
                          ({inv.salesman})
                        </span>
                      )}
                      {inv.notes && (
                        <span className="text-[10px] text-apple-gray-400 italic truncate max-w-[140px]" title={inv.notes}>
                          — {inv.notes}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-auto md:ml-0">
                      <span
                        className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${ageingBadge.className}`}
                        title={`Invoice age: ${invoiceAgeInDays} days`}
                      >
                        {ageingBadge.label}
                      </span>
                      <span
                        className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded shrink-0 ${
                          isPartiallyPaid
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {isPartiallyPaid ? 'Part Due' : 'Full Due'}
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Balance Due + Inline Partial Payment Input & Settle Button */}
                  <div
                    className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-1.5 md:pt-0 border-t md:border-t-0 border-black/[0.04] dark:border-white/[0.04]"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="text-right leading-tight">
                      <div className="text-[10px] text-apple-gray-400">Balance Due</div>
                      <div className="font-mono font-black text-xs text-apple-blue flex items-center gap-1 justify-end">
                        <span>{formatAED(inv.remainingAmount)}</span>
                        {isPartiallyPaid && paidAmount > 0.001 && (
                          <span className="text-[9px] font-normal text-emerald-600 dark:text-emerald-400">
                            (Pd: {formatAED(paidAmount)})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Inline Pay Amount Input + Settle Button */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="relative">
                        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-apple-gray-400 pointer-events-none">
                          AED
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={inv.remainingAmount}
                          disabled={isClosed}
                          value={typedAmount}
                          onChange={e => handleAmountChange(inv.id, e.target.value)}
                          placeholder="0.00"
                          title="Type partial amount to settle"
                          className="w-20 h-7 pl-7 pr-1.5 text-right font-mono font-bold text-xs rounded-lg border border-black/15 dark:border-white/15 bg-black/[0.02] dark:bg-white/[0.04] focus:outline-none focus:ring-1 focus:ring-apple-blue"
                        />
                      </div>

                      {!isClosed && (onSettleSingle || onSelectSingle) && (
                        <button
                          type="button"
                          onClick={() => handleTriggerSingleSettle(inv)}
                          className="h-7 px-2.5 rounded-lg bg-apple-blue hover:bg-apple-blue-hover text-white text-[11px] font-bold flex items-center gap-1 shadow-sm active:scale-95 transition-all btn-tactile shrink-0"
                          title={`Settle ${actionTitle}`}
                        >
                          <Check size={12} strokeWidth={3} />
                          <span>{actionTitle}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
