import React, { useState, useMemo } from 'react';
import { formatAED } from '../services/calculationEngine';
import { PendingInvoiceItem } from './PendingInvoiceTiles';
import { storageService } from '../services/storage';
import { UserCheck, Search, RotateCcw, AlertCircle, Users, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';

export interface CustomerPendingPickerProps {
  allPendingInvoices: PendingInvoiceItem[];
  selectedCustomer: string;
  onSelectCustomer: (customerName: string) => void;
  onClearCustomer: () => void;
  placeholder?: string;
  label?: string;
  savedCustomers?: string[];
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement>;
  autoFocus?: boolean;
}

export const CustomerPendingPicker: React.FC<CustomerPendingPickerProps> = ({
  allPendingInvoices,
  selectedCustomer,
  onSelectCustomer,
  onClearCustomer,
  placeholder = 'Search customer name (e.g. TIMOOR, LULU)...',
  label = 'Select Customer First',
  savedCustomers = [],
  disabled = false,
  inputRef,
  autoFocus = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerIndex, setSelectedCustomerIndex] = useState(0);
  const [showAllCustomersList, setShowAllCustomersList] = useState(false);

  // Group pending invoices by customer name to get distinct customer summaries
  // Feature 1: Pending Customer Inactive Sync Guard - suppresses inactive/blocked customers
  // Feature 3: Debtor Ageing Analysis - tracks maxAgeDays and flags 60+ days overdue
  const customerSummaries = useMemo(() => {
    const map = new Map<
      string,
      { count: number; totalRemaining: number; maxAgeDays: number; overdue60Plus: boolean; overdue90Plus: boolean }
    >();
    const now = new Date().getTime();
    allPendingInvoices.forEach(inv => {
      const name = String(inv.customer || '').trim();
      if (!name || inv.remainingAmount <= 0.001) return;
      if (!storageService.isCustomerActive(name)) return; // Suppress inactive customer

      const invTime = new Date(inv.date).getTime();
      const ageDays = isNaN(invTime) ? 0 : Math.max(0, Math.floor((now - invTime) / (1000 * 60 * 60 * 24)));

      const existing = map.get(name) || {
        count: 0,
        totalRemaining: 0,
        maxAgeDays: 0,
        overdue60Plus: false,
        overdue90Plus: false
      };
      const maxAge = Math.max(existing.maxAgeDays, ageDays);
      map.set(name, {
        count: existing.count + 1,
        totalRemaining: existing.totalRemaining + inv.remainingAmount,
        maxAgeDays: maxAge,
        overdue60Plus: existing.overdue60Plus || ageDays > 60,
        overdue90Plus: existing.overdue90Plus || ageDays > 90
      });
    });

    return Array.from(map.entries())
      .map(([name, stats]) => ({
        name,
        count: stats.count,
        totalRemaining: stats.totalRemaining,
        maxAgeDays: stats.maxAgeDays,
        overdue60Plus: stats.overdue60Plus,
        overdue90Plus: stats.overdue90Plus
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allPendingInvoices]);

  // Check if typed customer is flagged as inactive
  const inactiveCustomerMatch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const inactives = storageService.getInactiveCustomers();
    return inactives.find(n => n.toLowerCase().includes(q)) || null;
  }, [searchQuery]);

  // Matching customer candidates based on current search input
  const matchingCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customerSummaries;
    return customerSummaries.filter(c => c.name.toLowerCase().includes(q));
  }, [searchQuery, customerSummaries]);

  // Selected customer summary if available
  const selectedSummary = useMemo(() => {
    if (!selectedCustomer) return null;
    return customerSummaries.find(
      c => c.name.toLowerCase() === selectedCustomer.trim().toLowerCase()
    );
  }, [selectedCustomer, customerSummaries]);

  // If a customer is actively selected, show selected banner with Change Customer button
  if (selectedCustomer.trim()) {
    return (
      <div className="space-y-2 animate-in fade-in">
        <div className="p-3 sm:p-3.5 rounded-2xl bg-apple-blue/10 dark:bg-apple-blue/15 border border-apple-blue/30 text-xs shadow-cupertino-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-apple-blue text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
              <UserCheck size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase font-bold text-apple-gray-400">
                Active Selected Customer
              </div>
              <div className="font-bold text-sm text-apple-gray-900 dark:text-white truncate flex items-center gap-2">
                <span className="text-rose-500 dark:text-rose-400 font-black">{selectedCustomer}</span>
                {selectedSummary && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-apple-blue/20 text-apple-blue font-bold">
                    {selectedSummary.count} open invoice{selectedSummary.count > 1 ? 's' : ''} • {formatAED(selectedSummary.totalRemaining)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {!disabled && (
            <button
              type="button"
              onClick={() => {
                onClearCustomer();
                setSearchQuery('');
              }}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#252528] border border-black/10 dark:border-white/10 text-xs font-bold text-apple-gray-700 dark:text-apple-300 hover:text-rose-500 hover:border-rose-300 transition-all shadow-sm flex items-center gap-1.5 shrink-0 active:scale-95"
              title="Click to select a different customer"
            >
              <RotateCcw size={13} />
              <span>Change Customer</span>
            </button>
          )}
        </div>

        {/* Feature 3: Overdue Credit Risk Warning Banner */}
        {selectedSummary && selectedSummary.overdue60Plus && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2 animate-in fade-in">
            <AlertCircle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0 flex-1 leading-tight text-[11px]">
              <span className="font-bold text-amber-900 dark:text-amber-100">
                {selectedSummary.overdue90Plus ? '⚠️ Critical Overdue Risk (90+ Days):' : '⚠️ Overdue Credit Risk (60+ Days):'}
              </span>{' '}
              Customer has unpaid invoices up to <strong className="font-mono">{selectedSummary.maxAgeDays} days old</strong> (Balance: {formatAED(selectedSummary.totalRemaining)}). Immediate collection or advance clearance recommended.
            </div>
          </div>
        )}
      </div>
    );
  }

  // If no customer selected yet: By default just search bar + user toggle button at the end
  return (
    <div className="space-y-2.5 relative">
      <div>
        <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
          {label}
        </label>
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-apple-gray-400" />
          <input
            ref={inputRef}
            autoFocus={autoFocus}
            type="text"
            value={searchQuery}
            onChange={e => {
              setSearchQuery(e.target.value);
              setSelectedCustomerIndex(0);
            }}
            onKeyDown={e => {
              if (matchingCustomers.length > 0) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSelectedCustomerIndex(prev => (prev < matchingCustomers.length - 1 ? prev + 1 : 0));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSelectedCustomerIndex(prev => (prev > 0 ? prev - 1 : matchingCustomers.length - 1));
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  const target = matchingCustomers[selectedCustomerIndex] || matchingCustomers[0];
                  if (target) {
                    onSelectCustomer(target.name);
                    setSearchQuery('');
                    setSelectedCustomerIndex(0);
                  }
                }
              }
            }}
            disabled={disabled}
            placeholder={placeholder}
            className="w-full h-11 pl-9 pr-24 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
          />

          {/* User button at end of search bar to toggle customer list (as in user drawing) */}
          <button
            type="button"
            onClick={() => setShowAllCustomersList(prev => !prev)}
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-2.5 rounded-lg border transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold ${
              showAllCustomersList
                ? 'bg-apple-blue text-white border-apple-blue shadow-sm'
                : 'bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-600 dark:text-apple-gray-300 border-black/10 dark:border-white/10 hover:border-apple-blue hover:text-apple-blue'
            }`}
            title={showAllCustomersList ? 'Hide customer list' : 'View all customers with open pending invoices'}
          >
            <Users size={14} />
            <span className="text-[11px] font-mono">{customerSummaries.length}</span>
            {showAllCustomersList ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </div>

      {/* When typing in search: Dropdown menu showing matching customers without header, first selected by default */}
      {searchQuery.trim() && (
        <div className="p-2 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-cupertino-lg border border-black/10 dark:border-white/10 space-y-1 animate-dropdown-spring animate-filter-fade z-30 max-h-56 overflow-y-auto">
          {matchingCustomers.length > 0 ? (
            matchingCustomers.map((cust, idx) => (
              <button
                key={cust.name}
                type="button"
                onClick={() => {
                  onSelectCustomer(cust.name);
                  setSearchQuery('');
                  setSelectedCustomerIndex(0);
                }}
                style={{ animationDelay: `${idx * 20}ms` }}
                className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-all group active:scale-[0.99] animate-menu-cascade ${
                  idx === selectedCustomerIndex
                    ? 'bg-apple-blue/15 dark:bg-apple-blue/25 ring-1 ring-apple-blue'
                    : 'hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                }`}
              >
                <span className="font-black text-xs text-rose-500 dark:text-rose-400 group-hover:text-rose-600">
                  {cust.name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {cust.overdue60Plus && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                        cust.overdue90Plus
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                          : 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30'
                      }`}
                    >
                      {cust.maxAgeDays}d Risk
                    </span>
                  )}
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-apple-blue/10 text-apple-blue font-mono font-bold">
                    {cust.count} inv • {formatAED(cust.totalRemaining)}
                  </span>
                </div>
              </button>
            ))
          ) : inactiveCustomerMatch ? (
            <div className="p-3 text-left text-xs bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-1">
              <div className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <ShieldAlert size={14} />
                <span>Account Suspended / Inactive</span>
              </div>
              <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                Customer <strong>"{inactiveCustomerMatch}"</strong> is deactivated or archived in Customer Directory and cannot receive new settlements or advances.
              </p>
            </div>
          ) : (
            <div className="p-3 text-center text-xs text-apple-gray-400">
              No pending invoices for "{searchQuery}".
            </div>
          )}
        </div>
      )}

      {/* Full Customer List (Only shown if user explicitly clicked the button at the end of the search bar) */}
      {!searchQuery.trim() && showAllCustomersList && (
        <div className="space-y-1.5 p-3 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.06] dark:border-white/[0.08] animate-dropdown-spring">
          <div className="text-[11px] font-bold text-apple-gray-500 flex items-center justify-between">
            <span>Customers with Open Pending Invoices ({customerSummaries.length}):</span>
            <span className="text-[10px] text-apple-gray-400">Click customer to view invoices</span>
          </div>

          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
            {customerSummaries.map(cust => (
              <button
                key={cust.name}
                type="button"
                onClick={() => {
                  onSelectCustomer(cust.name);
                  setShowAllCustomersList(false);
                }}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1f1f22] border border-black/10 dark:border-white/10 hover:border-apple-blue hover:bg-apple-blue/5 text-left transition-all shadow-sm group flex items-center gap-2 active:scale-95"
              >
                <span className="font-black text-xs text-rose-500 dark:text-rose-400 group-hover:text-rose-600">
                  {cust.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {cust.overdue60Plus && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                        cust.overdue90Plus
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                          : 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30'
                      }`}
                    >
                      {cust.maxAgeDays}d
                    </span>
                  )}
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-apple-blue/10 text-apple-blue font-mono font-bold">
                    {cust.count} inv • {formatAED(cust.totalRemaining)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
