import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { PageId } from './Navigation';
import { formatAED } from '../services/calculationEngine';
import { formatDisplayDate } from '../utils/date';
import {
  Search,
  Receipt,
  UsersRound,
  Truck,
  Calendar,
  Layers,
  ArrowRight,
  X,
  CreditCard,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Lock,
  Sparkles
} from 'lucide-react';

interface SpotlightResultItem {
  id: string;
  category: 'INVOICE' | 'CUSTOMER' | 'SUPPLIER' | 'STATEMENT' | 'NAVIGATION';
  title: string;
  subtitle: string;
  badge?: string;
  badgeClass?: string;
  amount?: number;
  date?: string;
  branchName?: string;
  onSelect: () => void;
}

interface SpotlightSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: PageId, tab?: string) => void;
}

export const SpotlightSearchModal: React.FC<SpotlightSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const {
    closings,
    branches,
    savedCustomers,
    savedSuppliers,
    setCurrentDate,
    setSelectedBranchId
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const results = useMemo<SpotlightResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Default suggestions when no query entered
      return [
        {
          id: 'nav-dashboard',
          category: 'NAVIGATION',
          title: 'Daily Dashboard',
          subtitle: 'Go to main sales closing dashboard',
          badge: 'Page',
          badgeClass: 'bg-apple-blue/10 text-apple-blue',
          onSelect: () => {
            onNavigate('dashboard');
            onClose();
          }
        },
        {
          id: 'nav-pending',
          category: 'NAVIGATION',
          title: 'Customer Pending Receivables',
          subtitle: 'Track customer debts and credit invoices',
          badge: 'Receivables',
          badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
          onSelect: () => {
            onNavigate('pending-customers');
            onClose();
          }
        },
        {
          id: 'nav-tables',
          category: 'NAVIGATION',
          title: 'Daily Statement Tables',
          subtitle: 'Inspect all 12 line-item statement breakdown tables',
          badge: 'Tables',
          badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
          onSelect: () => {
            onNavigate('statement-tables');
            onClose();
          }
        },
        {
          id: 'nav-history',
          category: 'NAVIGATION',
          title: 'Closing History & Audit Logs',
          subtitle: 'View historical branch statements and prints',
          badge: 'Audit',
          badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          onSelect: () => {
            onNavigate('closing-history');
            onClose();
          }
        }
      ];
    }

    const matched: SpotlightResultItem[] = [];
    const branchMap = new Map<string, string>();
    branches.forEach(b => branchMap.set(b.id, b.name));

    // 1. Invoices Search across all closings
    for (const c of closings) {
      const bName = branchMap.get(c.branch_id) || 'Branch';

      // Pending Customer Entries
      (c.pending_customer_entries || []).forEach(p => {
        if (
          p.invoice_no?.toLowerCase().includes(q) ||
          p.customer?.toLowerCase().includes(q) ||
          p.amount.toString().includes(q)
        ) {
          matched.push({
            id: `inv-pend-${p.id}`,
            category: 'INVOICE',
            title: `Invoice #${p.invoice_no}`,
            subtitle: `${p.customer} • ${bName} (${formatDisplayDate(p.date)})`,
            badge: 'Pending Credit',
            badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
            amount: p.amount,
            date: p.date,
            branchName: bName,
            onSelect: () => {
              setCurrentDate(p.date || c.date);
              setSelectedBranchId(c.branch_id);
              onNavigate('pending-customers');
              onClose();
            }
          });
        }
      });

      // Pending Settled Entries
      (c.pending_settled_entries || []).forEach(s => {
        if (
          s.invoice_no?.toLowerCase().includes(q) ||
          s.customer?.toLowerCase().includes(q) ||
          s.amount.toString().includes(q)
        ) {
          matched.push({
            id: `inv-settle-${s.id}`,
            category: 'INVOICE',
            title: `Invoice #${s.invoice_no}`,
            subtitle: `${s.customer} • Settled in ${bName} (${formatDisplayDate(s.date)})`,
            badge: 'Settled Debt',
            badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            amount: s.amount,
            date: s.date,
            branchName: bName,
            onSelect: () => {
              setCurrentDate(s.date || c.date);
              setSelectedBranchId(c.branch_id);
              onNavigate('statement-tables', 'PENDING_SETTLED');
              onClose();
            }
          });
        }
      });

      // Purchases
      (c.purchases_entries || []).forEach(pu => {
        if (
          pu.invoice_no?.toLowerCase().includes(q) ||
          pu.supplier?.toLowerCase().includes(q)
        ) {
          matched.push({
            id: `inv-pur-${pu.id}`,
            category: 'INVOICE',
            title: `Bill #${pu.invoice_no}`,
            subtitle: `${pu.supplier} • ${pu.type === 'RETURN' ? 'Supplier Return' : 'Purchase'} in ${bName}`,
            badge: pu.type === 'RETURN' ? 'Return Credit' : 'Purchase Bill',
            badgeClass: pu.type === 'RETURN' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600',
            amount: pu.amount,
            date: c.date,
            branchName: bName,
            onSelect: () => {
              setCurrentDate(c.date);
              setSelectedBranchId(c.branch_id);
              onNavigate('statement-tables', 'PURCHASE');
              onClose();
            }
          });
        }
      });
    }

    // 2. Customers Search
    savedCustomers.forEach(cust => {
      if (cust.toLowerCase().includes(q)) {
        // Calculate open balance for this customer
        let totalDebt = 0;
        closings.forEach(c => {
          (c.pending_customer_entries || []).forEach(p => {
            if (p.customer.toLowerCase() === cust.toLowerCase()) {
              totalDebt += p.amount;
            }
          });
          (c.pending_settled_entries || []).forEach(s => {
            if (s.customer.toLowerCase() === cust.toLowerCase()) {
              totalDebt -= s.amount;
            }
          });
        });

        matched.push({
          id: `cust-${cust}`,
          category: 'CUSTOMER',
          title: cust,
          subtitle: totalDebt > 0 ? `Outstanding Debt: ${formatAED(totalDebt)}` : 'Account in good standing (0 Debt)',
          badge: 'Customer',
          badgeClass: 'bg-apple-blue/10 text-apple-blue',
          amount: totalDebt > 0 ? totalDebt : undefined,
          onSelect: () => {
            onNavigate('pending-customers');
            onClose();
          }
        });
      }
    });

    // 3. Suppliers Search
    savedSuppliers.forEach(supp => {
      if (supp.toLowerCase().includes(q)) {
        matched.push({
          id: `supp-${supp}`,
          category: 'SUPPLIER',
          title: supp,
          subtitle: 'Registered Parts / Material Supplier',
          badge: 'Supplier',
          badgeClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
          onSelect: () => {
            onNavigate('statement-tables', 'PURCHASE');
            onClose();
          }
        });
      }
    });

    // 4. Statements / Dates Search
    closings.forEach(c => {
      if (
        c.date.includes(q) ||
        formatDisplayDate(c.date).toLowerCase().includes(q)
      ) {
        const bName = branchMap.get(c.branch_id) || 'Branch';
        matched.push({
          id: `stmt-${c.id}`,
          category: 'STATEMENT',
          title: `${bName} Closing — ${formatDisplayDate(c.date)}`,
          subtitle: `Net Sales: ${formatAED(c.net_sales || 0)} • Status: ${c.financial_status} (${c.variation >= 0 ? '+' : ''}${c.variation.toFixed(2)} AED)`,
          badge: c.status === 'CLOSED' ? 'Closed Statement' : 'Open Draft',
          badgeClass: c.status === 'CLOSED' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600',
          amount: c.net_sales,
          date: c.date,
          branchName: bName,
          onSelect: () => {
            setCurrentDate(c.date);
            setSelectedBranchId(c.branch_id);
            onNavigate('dashboard');
            onClose();
          }
        });
      }
    });

    // Limit to 30 most relevant items
    return matched.slice(0, 30);
  }, [query, closings, branches, savedCustomers, savedSuppliers, onNavigate, onClose, setCurrentDate, setSelectedBranchId]);

  // Keyboard Navigation inside spotlight
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        results[selectedIndex].onSelect();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeEl = resultsContainerRef.current.querySelector(`[data-index="${selectedIndex}"]`) as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/50 backdrop-blur-md animate-backdrop-blur"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#1c1c1f] rounded-[24px] shadow-cupertino-xl border border-black/10 dark:border-white/10 overflow-hidden flex flex-col max-h-[80vh] animate-spring-modal"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] bg-apple-gray-50/50 dark:bg-black/20">
          <Search size={20} className="text-apple-blue shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search invoices (#41739), customers, suppliers, dates..."
            className="flex-1 bg-transparent text-sm sm:text-base font-semibold text-apple-gray-900 dark:text-apple-gray-100 placeholder:text-apple-gray-400 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-apple-gray-400"
            >
              <X size={16} />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono font-medium rounded bg-black/5 dark:bg-white/10 text-apple-gray-500 border border-black/5 dark:border-white/10">
              Esc to close
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div
          ref={resultsContainerRef}
          className="flex-1 overflow-y-auto p-2 divide-y divide-black/[0.03] dark:divide-white/[0.03]"
        >
          {results.length === 0 ? (
            <div className="py-12 text-center text-apple-gray-400 space-y-2">
              <Search size={32} className="mx-auto opacity-30" />
              <p className="text-sm font-semibold">No records found matching "{query}"</p>
              <p className="text-xs">Try searching by invoice number, customer name, supplier, or date (YYYY-MM-DD).</p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  data-index={idx}
                  onClick={item.onSelect}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3 rounded-2xl cursor-pointer flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-apple-blue text-white shadow-sm'
                      : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : item.category === 'INVOICE'
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : item.category === 'CUSTOMER'
                          ? 'bg-apple-blue/10 text-apple-blue'
                          : item.category === 'SUPPLIER'
                          ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                          : item.category === 'STATEMENT'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-black/5 dark:bg-white/10 text-apple-gray-500'
                      }`}
                    >
                      {item.category === 'INVOICE' && <Receipt size={17} />}
                      {item.category === 'CUSTOMER' && <UsersRound size={17} />}
                      {item.category === 'SUPPLIER' && <Truck size={17} />}
                      {item.category === 'STATEMENT' && <Calendar size={17} />}
                      {item.category === 'NAVIGATION' && <Layers size={17} />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm truncate">
                          {item.title}
                        </span>
                        {item.badge && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              isSelected ? 'bg-white/20 text-white' : item.badgeClass
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? 'text-white/80' : 'text-apple-gray-500 dark:text-apple-gray-400'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.amount !== undefined && (
                      <span
                        className={`font-mono font-bold text-xs sm:text-sm ${
                          isSelected ? 'text-white' : 'text-apple-gray-900 dark:text-apple-gray-100'
                        }`}
                      >
                        {formatAED(item.amount)}
                      </span>
                    )}
                    <ArrowRight
                      size={15}
                      className={isSelected ? 'text-white' : 'text-apple-gray-400'}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="px-5 py-2.5 bg-black/[0.02] dark:bg-white/[0.02] border-t border-black/[0.04] dark:border-white/[0.06] text-[10px] font-bold text-apple-gray-400 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↑</kbd> <kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↓</kbd> Navigate</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">↵</kbd> Select</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 font-mono">Esc</kbd> Close</span>
          </div>
          <span className="hidden sm:inline">Universal Search • MaxWin Sales Closing Pro</span>
        </div>
      </div>
    </div>
  );
};
