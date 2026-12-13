import React, { useState, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import { formatAED } from '../services/calculationEngine';
import { formatDisplayDate, normalizeDateToISO, getTodayUAEDateString } from '../utils/date';
import { PageId } from '../components/Navigation';
import { EditPendingCustomerModal } from '../components/EditPendingCustomerModal';
import { PendingCustomerEntry } from '../types';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import {
  UsersRound,
  Coins,
  Plus,
  Trash2,
  Pencil,
  Search,
  ArrowRight,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Calendar,
  Clock,
  ArrowUpDown,
  Grid,
  Filter,
  X
} from 'lucide-react';

interface PendingCustomersPageProps {
  onNavigate?: (page: PageId) => void;
}

// Feature 3: Standard Accounting Ageing Calculation (0-30, 31-60, 61-90, 90+ Days)
export function getInvoiceAgeInDays(invoiceDateStr: string): number {
  try {
    const inv = new Date(invoiceDateStr);
    if (isNaN(inv.getTime())) return 0;
    const today = new Date();
    const diff = Math.floor((today.getTime() - inv.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  } catch {
    return 0;
  }
}

export function getAgeingBucketInfo(days: number) {
  if (days <= 30) {
    return {
      bucket: '0_30' as const,
      label: '0–30 Days',
      statusLabel: 'Current',
      badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
      dotClass: 'bg-emerald-500',
      description: 'Normal Trading Terms'
    };
  }
  if (days <= 60) {
    return {
      bucket: '31_60' as const,
      label: '31–60 Days',
      statusLabel: 'Overdue',
      badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
      dotClass: 'bg-amber-500',
      description: 'Follow-Up Required'
    };
  }
  if (days <= 90) {
    return {
      bucket: '61_90' as const,
      label: '61–90 Days',
      statusLabel: 'High Risk',
      badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20',
      dotClass: 'bg-orange-500',
      description: 'Credit Hold Warning'
    };
  }
  return {
    bucket: '90_PLUS' as const,
    label: '90+ Days',
    statusLabel: 'Critical Risk',
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
    dotClass: 'bg-rose-500',
    description: 'Strict Escalation / Collection'
  };
}

// Calculate Due Date based on 30-day standard credit terms from Invoice Date
function calculateDueDate(invoiceDateStr: string, termDays = 30) {
  try {
    const inv = new Date(invoiceDateStr);
    if (isNaN(inv.getTime())) {
      return {
        dueDateISO: invoiceDateStr,
        dueDateDisplay: invoiceDateStr,
        daysOverdue: 0,
        status: 'current' as const,
        label: 'Current'
      };
    }
    const due = new Date(inv.getTime() + termDays * 24 * 60 * 60 * 1000);
    const today = new Date();
    const diffTime = today.getTime() - due.getTime();
    const daysOverdue = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const dueDateISO = due.toISOString().split('T')[0];
    const dueDateDisplay = formatDisplayDate(dueDateISO);

    let status: 'critical' | 'overdue' | 'due-soon' | 'current' = 'current';
    let label = '';
    if (daysOverdue > 90) {
      status = 'critical';
      label = `>90d Overdue (${daysOverdue}d)`;
    } else if (daysOverdue > 60) {
      status = 'critical';
      label = `60-90d Overdue (${daysOverdue}d)`;
    } else if (daysOverdue > 30) {
      status = 'overdue';
      label = `30-60d Overdue (${daysOverdue}d)`;
    } else if (daysOverdue > 15) {
      status = 'overdue';
      label = `15-30d Overdue (${daysOverdue}d)`;
    } else if (daysOverdue > 7) {
      status = 'overdue';
      label = `7-15d Overdue (${daysOverdue}d)`;
    } else if (daysOverdue > 0) {
      status = 'overdue';
      label = `1-7d Overdue (${daysOverdue}d)`;
    } else if (daysOverdue >= -7) {
      status = 'due-soon';
      label = `Due in ${Math.abs(daysOverdue)}d`;
    } else {
      status = 'current';
      label = `Due in ${Math.abs(daysOverdue)}d`;
    }

    return { dueDateISO, dueDateDisplay, daysOverdue, status, label };
  } catch {
    return {
      dueDateISO: invoiceDateStr,
      dueDateDisplay: invoiceDateStr,
      daysOverdue: 0,
      status: 'current' as const,
      label: 'Current'
    };
  }
}

export const PendingCustomersPage: React.FC<PendingCustomersPageProps> = ({ onNavigate }) => {
  const {
    currentDate,
    currentClosing,
    savedCustomers,
    savedSalesmen,
    addPendingCustomer,
    updatePendingCustomer,
    removePendingCustomer,
    importPendingCustomers
  } = useApp();

  const [editingPending, setEditingPending] = useState<PendingCustomerEntry | null>(null);

  const [date, setDate] = useState(currentDate);
  const [invoiceNo, setInvoiceNo] = useState('');
  const [customer, setCustomer] = useState('');
  const [salesman, setSalesman] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // 1-Click Filters & Due Date Sorting
  const [salesmanFilter, setSalesmanFilter] = useState<string>('ALL');
  const [isTodayOnly, setIsTodayOnly] = useState<boolean>(false);
  const [customerFilter, setCustomerFilter] = useState<string>('ALL');
  const [agingFilter, setAgingFilter] = useState<string>('ALL');
  const [sortOption, setSortOption] = useState<string>('DEFAULT');

  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(null);
  const [importErrorMessage, setImportErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const isClosed = currentClosing.status === 'CLOSED';

  // Calculate customer pending sum
  const pendingInvoicesTotal = useMemo(() => {
    return (currentClosing.pending_customer_entries || []).reduce(
      (sum, e) => sum + e.amount,
      0
    );
  }, [currentClosing.pending_customer_entries]);

  // Feature 3: Dynamic Debtor Ageing Summary Matrix (0-30, 31-60, 61-90, 90+ Days)
  const ageingSummary = useMemo(() => {
    const res = {
      bucket_0_30: { count: 0, amount: 0 },
      bucket_31_60: { count: 0, amount: 0 },
      bucket_61_90: { count: 0, amount: 0 },
      bucket_90_plus: { count: 0, amount: 0 },
      totalReceivables: 0,
      totalInvoices: 0
    };
    (currentClosing.pending_customer_entries || []).forEach(e => {
      const days = getInvoiceAgeInDays(e.date);
      const amt = Number(e.amount || 0);
      res.totalReceivables += amt;
      res.totalInvoices += 1;
      if (days <= 30) {
        res.bucket_0_30.count += 1;
        res.bucket_0_30.amount += amt;
      } else if (days <= 60) {
        res.bucket_31_60.count += 1;
        res.bucket_31_60.amount += amt;
      } else if (days <= 90) {
        res.bucket_61_90.count += 1;
        res.bucket_61_90.amount += amt;
      } else {
        res.bucket_90_plus.count += 1;
        res.bucket_90_plus.amount += amt;
      }
    });
    return res;
  }, [currentClosing.pending_customer_entries]);

  // Compute Top 5 Customers by total pending volume
  const top5Customers = useMemo(() => {
    const map = new Map<string, number>();
    (currentClosing.pending_customer_entries || []).forEach(e => {
      const c = e.customer?.trim();
      if (!c) return;
      map.set(c, (map.get(c) || 0) + e.amount);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
  }, [currentClosing.pending_customer_entries]);

  // Global search + 1-click filters + Due date sorting
  const filteredEntries = useMemo(() => {
    let list = [...(currentClosing.pending_customer_entries || [])];

    // Filter 1: Today only
    if (isTodayOnly) {
      list = list.filter(e => e.date === (currentClosing.date || currentDate));
    }

    // Filter 2: Salesman
    if (salesmanFilter !== 'ALL') {
      list = list.filter(e => e.salesman && e.salesman.trim().toLowerCase() === salesmanFilter.toLowerCase());
    }

    // Filter 3: Customer
    if (customerFilter !== 'ALL') {
      list = list.filter(e => e.customer && e.customer.trim().toLowerCase() === customerFilter.toLowerCase());
    }

    // Filter 4: Due Date Aging Buckets (Standard 30/60/90 Days)
    if (agingFilter !== 'ALL') {
      list = list.filter(e => {
        const days = getInvoiceAgeInDays(e.date);
        switch (agingFilter) {
          case '0_30':
            return days <= 30;
          case '31_60':
            return days > 30 && days <= 60;
          case '61_90':
            return days > 60 && days <= 90;
          case '90_PLUS':
          case 'GT90':
            return days > 90;
          case '90':
            return days > 60 && days <= 90;
          case '60':
            return days > 30 && days <= 60;
          case '30':
            return days > 15 && days <= 30;
          case '15':
            return days > 7 && days <= 15;
          case '7':
            return days > 0 && days <= 7;
          case 'CURRENT':
            return days <= 30;
          default:
            return true;
        }
      });
    }

    // Global Search across: invoice number, amount, customer, note, salesman, date, due date
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(e => {
        const dueInfo = calculateDueDate(e.date);
        return (
          e.customer.toLowerCase().includes(q) ||
          e.invoice_no.toLowerCase().includes(q) ||
          (e.salesman && e.salesman.toLowerCase().includes(q)) ||
          (e.notes && e.notes.toLowerCase().includes(q)) ||
          e.date.toLowerCase().includes(q) ||
          formatDisplayDate(e.date).toLowerCase().includes(q) ||
          e.amount.toString().includes(q) ||
          dueInfo.dueDateDisplay.toLowerCase().includes(q) ||
          dueInfo.label.toLowerCase().includes(q)
        );
      });
    }

    // Sorting
    if (sortOption === 'OLDEST_DUE') {
      list.sort((a, b) => {
        const dueA = calculateDueDate(a.date).daysOverdue;
        const dueB = calculateDueDate(b.date).daysOverdue;
        return dueB - dueA; // most overdue first
      });
    } else if (sortOption === 'NEWEST_DUE') {
      list.sort((a, b) => {
        const dueA = calculateDueDate(a.date).daysOverdue;
        const dueB = calculateDueDate(b.date).daysOverdue;
        return dueA - dueB;
      });
    } else if (sortOption === 'AMOUNT_DESC') {
      list.sort((a, b) => b.amount - a.amount);
    } else if (sortOption === 'AMOUNT_ASC') {
      list.sort((a, b) => a.amount - b.amount);
    }

    return list;
  }, [
    currentClosing.pending_customer_entries,
    currentClosing.date,
    currentDate,
    searchQuery,
    isTodayOnly,
    salesmanFilter,
    customerFilter,
    agingFilter,
    sortOption
  ]);

  // Search Results Export as XLSX
  const handleExportSearchXLSX = () => {
    if (filteredEntries.length === 0) return;
    const exportData = filteredEntries.map((e, index) => {
      const dueInfo = calculateDueDate(e.date);
      return {
        'SL': index + 1,
        'Invoice Date': formatDisplayDate(e.date),
        'Invoice #': e.invoice_no,
        'Customer Name': e.customer,
        'Salesman': e.salesman || 'N/A',
        'Amount (AED)': e.amount,
        'Due Date (30d)': dueInfo.dueDateDisplay,
        'Aging / Overdue Status': dueInfo.label,
        'Days Overdue': dueInfo.daysOverdue > 0 ? dueInfo.daysOverdue : 0,
        'Notes': e.notes || ''
      };
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, 'Filtered Pending Invoices');
    XLSX.writeFile(wb, `Pending_Invoices_Search_${currentClosing.date || currentDate}.xlsx`);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!isNaN(amt) && amt > 0 && customer.trim()) {
      addPendingCustomer(normalizeDateToISO(date, currentDate), invoiceNo, customer, salesman, amt, notes);
      setInvoiceNo('');
      setAmount('');
      setNotes('');
      setSalesman('');
      firstInputRef.current?.focus();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportSuccessMessage(null);
    setImportErrorMessage(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rows: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        const importedEntries: Array<{
          date: string;
          invoice_no: string;
          customer: string;
          salesman: string;
          amount: number;
          notes?: string;
        }> = [];

        for (const row of rows) {
          const keys = Object.keys(row);
          const findVal = (possibleKeys: string[]) => {
            for (const pk of possibleKeys) {
              const matched = keys.find(k => k.trim().toLowerCase() === pk.toLowerCase());
              if (matched && row[matched] !== undefined) return row[matched];
            }
            return '';
          };

          const rawCustomer = String(findVal(['customer', 'customer name', 'party', 'client', 'name'])).trim();
          const rawInv = String(findVal(['invoice no', 'invoice', 'inv no', 'bill no', 'inv', 'invoice number'])).trim();
          const rawSalesman = String(findVal(['salesman', 'sales person', 'user', 'rep'])).trim();
          const rawDateVal = findVal(['date', 'inv date', 'invoice date']);
          const parsedDate = normalizeDateToISO(rawDateVal, currentDate);
          const rawAmt = parseFloat(String(findVal(['amount', 'pending amount', 'balance', 'total', 'amt'])).replace(/[^0-9.-]/g, ''));
          const rawNotes = String(findVal(['notes', 'remarks', 'note', 'description'])).trim();

          if (rawCustomer && !isNaN(rawAmt) && rawAmt > 0) {
            importedEntries.push({
              customer: rawCustomer,
              invoice_no: rawInv || 'N/A',
              salesman: rawSalesman || 'JOHN',
              date: parsedDate || currentDate,
              amount: rawAmt,
              notes: rawNotes || undefined
            });
          }
        }

        if (importedEntries.length > 0) {
          const count = importPendingCustomers(importedEntries);
          setImportSuccessMessage(`Successfully imported ${count} pending customer records from Excel.`);
          setTimeout(() => setImportSuccessMessage(null), 6000);
        } else {
          setImportErrorMessage('No valid records found in file. Ensure columns include Customer and Amount.');
          setTimeout(() => setImportErrorMessage(null), 6000);
        }
      } catch (err: any) {
        setImportErrorMessage(`Failed to read file: ${err.message}`);
        setTimeout(() => setImportErrorMessage(null), 6000);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300">
      {/* Hidden File Input for Excel Import */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".xlsx, .xls, .csv"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Header */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
            Customer Balances & Closing Cash
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
            <UsersRound className="text-apple-blue" />
            <span>Customer Pending & Closing Cash</span>
          </h1>
          <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
            Tracks customer pending credit amounts and automatically adds cash drawer count to formulate Closing Cash
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-black flex items-center gap-2 shadow-cupertino transition-all active:scale-[0.98] ring-2 ring-apple-blue/30"
              title="Return to Full-Screen POS Dashboard"
            >
              <Grid size={16} />
              <span>POS DASHBOARD</span>
            </button>
          )}

          {!isClosed && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-2 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06]"
            >
              <Upload size={15} />
              <span>Import Excel / CSV</span>
            </button>
          )}

          {onNavigate && (
            <button
              onClick={() => onNavigate('daily-closing')}
              className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] text-apple-gray-800 dark:text-apple-gray-200 text-xs font-bold flex items-center gap-2 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06]"
            >
              <span>Daily Statement</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </GlassSurface>

      {/* Notification Banners */}
      {importSuccessMessage && (
        <div className="p-4 rounded-cupertino-card bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 size={16} />
          <span>{importSuccessMessage}</span>
        </div>
      )}
      {importErrorMessage && (
        <div className="p-4 rounded-cupertino-card bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-apple-red text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <AlertCircle size={16} />
          <span>{importErrorMessage}</span>
        </div>
      )}

      {/* Top Aggregation Cards: Pending Invoices + Cash Drawer Petty Cash = Total Closing Cash */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Customer Pending Invoices Total */}
        <div className="bg-white dark:bg-[#161618] rounded-cupertino-card p-5 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block">
            Customer Pending Total
          </span>
          <div className="text-2xl font-mono font-black text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
            {formatAED(pendingInvoicesTotal)}
          </div>
          <div className="text-[11px] text-apple-gray-500 dark:text-apple-gray-400">
            {currentClosing.pending_customer_entries?.length || 0} customer pending invoices
          </div>
        </div>

        {/* Card 2: Physical Cash Drawer Count */}
        <div className="bg-white dark:bg-[#161618] rounded-cupertino-card p-5 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block">
              Cash Drawer Amount (Petty Cash)
            </span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('cash-count')}
                className="text-xs font-bold text-apple-blue hover:underline flex items-center gap-1"
              >
                <span>Recount</span>
              </button>
            )}
          </div>
          <div className="text-2xl font-mono font-black text-apple-blue tabular-nums">
            {formatAED(currentClosing.drawer_cash_total)}
          </div>
          <div className="text-[11px] text-apple-gray-500 dark:text-apple-gray-400 tabular-nums">
            Notes ({formatAED(currentClosing.notes_total)}) + Coins ({formatAED(currentClosing.coins_total)})
          </div>
        </div>

        {/* Card 3: Total Closing Cash */}
        <div className="bg-emerald-50/80 dark:bg-emerald-950/30 rounded-cupertino-card p-5 border-2 border-emerald-300 dark:border-emerald-800/80 shadow-cupertino space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
            Total Closing Cash
          </span>
          <div className="text-2xl sm:text-3xl font-mono font-black text-emerald-900 dark:text-emerald-100 tabular-nums">
            {formatAED(currentClosing.closing_cash)}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            Pending Invoices + Drawer Petty Cash
          </div>
        </div>
      </div>

      {/* Debtor Ageing Analysis Matrix (30 / 60 / 90+ Days) (Feature 3) */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] p-5 sm:p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.04] dark:border-white/[0.06] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center font-bold">
              <Clock size={18} />
            </div>
            <div>
              <h3 className="text-sm font-black text-apple-gray-900 dark:text-white uppercase tracking-wider">
                Debtor Ageing Analysis Matrix (30 / 60 / 90+ Days)
              </h3>
              <p className="text-[11px] text-apple-gray-400">
                Standard accounting receivables risk classification • Click any bucket to filter open debtors
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {agingFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setAgingFilter('ALL')}
                className="px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] text-xs font-bold text-apple-gray-600 dark:text-apple-gray-300 flex items-center gap-1 transition-all"
              >
                <X size={12} />
                <span>Clear Bucket Filter</span>
              </button>
            )}
            <span className="text-xs font-mono font-bold text-apple-gray-500">
              Total Open: {formatAED(ageingSummary.totalReceivables)}
            </span>
          </div>
        </div>

        {/* 4 Interactive Ageing Bucket Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Bucket 1: 0–30 Days (Current) */}
          <div
            onClick={() => setAgingFilter(agingFilter === '0_30' ? 'ALL' : '0_30')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer select-none active:scale-[0.99] ${
              agingFilter === '0_30'
                ? 'bg-emerald-500/15 border-emerald-500 ring-2 ring-emerald-500/30 shadow-cupertino-md'
                : 'bg-emerald-500/5 hover:bg-emerald-500/10 border-emerald-500/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>0–30 Days • Current</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {ageingSummary.bucket_0_30.count} inv
              </span>
            </div>
            <div className="text-2xl font-black font-mono mt-2.5 text-emerald-900 dark:text-emerald-200">
              {formatAED(ageingSummary.bucket_0_30.amount)}
            </div>
            <div className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80 mt-1">
              Normal trading terms (Low risk)
            </div>
          </div>

          {/* Bucket 2: 31–60 Days (Overdue) */}
          <div
            onClick={() => setAgingFilter(agingFilter === '31_60' ? 'ALL' : '31_60')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer select-none active:scale-[0.99] ${
              agingFilter === '31_60'
                ? 'bg-amber-500/15 border-amber-500 ring-2 ring-amber-500/30 shadow-cupertino-md'
                : 'bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>31–60 Days • Overdue</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                {ageingSummary.bucket_31_60.count} inv
              </span>
            </div>
            <div className="text-2xl font-black font-mono mt-2.5 text-amber-900 dark:text-amber-200">
              {formatAED(ageingSummary.bucket_31_60.amount)}
            </div>
            <div className="text-[10px] text-amber-700/80 dark:text-amber-300/80 mt-1">
              Follow-up collection required
            </div>
          </div>

          {/* Bucket 3: 61–90 Days (High Risk) */}
          <div
            onClick={() => setAgingFilter(agingFilter === '61_90' ? 'ALL' : '61_90')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer select-none active:scale-[0.99] ${
              agingFilter === '61_90'
                ? 'bg-orange-500/15 border-orange-500 ring-2 ring-orange-500/30 shadow-cupertino-md'
                : 'bg-orange-500/5 hover:bg-orange-500/10 border-orange-500/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-orange-500/20 text-orange-700 dark:text-orange-300">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                <span>61–90 Days • High Risk</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-orange-600 dark:text-orange-400">
                {ageingSummary.bucket_61_90.count} inv
              </span>
            </div>
            <div className="text-2xl font-black font-mono mt-2.5 text-orange-900 dark:text-orange-200">
              {formatAED(ageingSummary.bucket_61_90.amount)}
            </div>
            <div className="text-[10px] text-orange-700/80 dark:text-orange-300/80 mt-1">
              Credit hold warning threshold
            </div>
          </div>

          {/* Bucket 4: 90+ Days (Critical Default Risk) */}
          <div
            onClick={() => setAgingFilter(agingFilter === '90_PLUS' ? 'ALL' : '90_PLUS')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer select-none active:scale-[0.99] ${
              agingFilter === '90_PLUS'
                ? 'bg-rose-500/15 border-rose-500 ring-2 ring-rose-500/30 shadow-cupertino-md'
                : 'bg-rose-500/5 hover:bg-rose-500/10 border-rose-500/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-700 dark:text-rose-300">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <span>90+ Days • Critical</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400">
                {ageingSummary.bucket_90_plus.count} inv
              </span>
            </div>
            <div className="text-2xl font-black font-mono mt-2.5 text-rose-900 dark:text-rose-200">
              {formatAED(ageingSummary.bucket_90_plus.amount)}
            </div>
            <div className="text-[10px] text-rose-700/80 dark:text-rose-300/80 mt-1">
              Strict escalation / legal recovery
            </div>
          </div>
        </div>
      </div>

      {/* Add New Customer Pending Entry Form */}
      {!isClosed && (
        <form
          onSubmit={handleAdd}
          className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-black/[0.04] dark:border-white/[0.06]">
            <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Add Customer Pending Amount
            </h3>
            <span className="text-[11px] text-apple-gray-400">Records credit balance under today's closing</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            {/* Date */}
            <div>
              <label className="font-bold text-apple-gray-500 dark:text-apple-gray-400 block mb-1">Date</label>
              <input
                type="date"
                required
                max={getTodayUAEDateString()}
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 font-semibold"
              />
            </div>

            {/* Invoice No */}
            <div>
              <label className="font-bold text-apple-gray-500 dark:text-apple-gray-400 block mb-1">Invoice No</label>
              <input
                type="text"
                placeholder="e.g. 41739"
                value={invoiceNo}
                onChange={e => setInvoiceNo(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100"
              />
            </div>

            {/* Customer Name */}
            <div className="lg:col-span-2">
              <label className="font-bold text-apple-gray-500 dark:text-apple-gray-400 block mb-1">Customer Name *</label>
              <div className="relative">
                <input
                  ref={firstInputRef}
                  type="text"
                  required
                  list="customers-list-pending"
                  placeholder="Select or type customer name"
                  value={customer}
                  onChange={e => setCustomer(e.target.value)}
                  className="w-full h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 font-semibold"
                />
                <datalist id="customers-list-pending">
                  {savedCustomers.map((c, i) => (
                    <option key={i} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Salesman */}
            <div>
              <label className="font-bold text-apple-gray-500 dark:text-apple-gray-400 block mb-1">Salesman</label>
              <select
                value={salesman}
                onChange={e => setSalesman(e.target.value)}
                className="w-full h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 font-bold"
              >
                <option value="">-- No Salesman (None) --</option>
                {savedSalesmen.map((s, i) => (
                  <option key={i} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label className="font-bold text-apple-gray-500 dark:text-apple-gray-400 block mb-1">Amount (AED) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full h-10 px-3 font-mono font-bold rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <input
              type="text"
              placeholder="Optional notes / aging / car description..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full sm:max-w-md h-9 px-3 text-xs rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100"
            />

            <button
              type="submit"
              className="w-full sm:w-auto h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-cupertino-sm transition-all active:scale-[0.98]"
            >
              <Plus size={16} />
              <span>Add Pending Entry</span>
            </button>
          </div>
        </form>
      )}

      {/* Customer Pending Entries Table with Global Search & 1-Click Filters */}
      <div className="rounded-[24px] bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino overflow-hidden space-y-3">
        {/* Search, Sort & Export Bar */}
        <div className="p-4 sm:p-5 border-b border-black/[0.04] dark:border-white/[0.06] space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-apple-gray-800 dark:text-apple-200">
                Pending Invoices Table
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue font-mono font-black">
                {filteredEntries.length} items
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 font-mono font-bold">
                {formatAED(filteredEntries.reduce((s, e) => s + e.amount, 0))}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Global Search Bar */}
              <div className="relative flex-1 sm:w-80">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray-400" />
                <input
                  type="text"
                  placeholder="Global search (Inv #, Customer, Salesman, Amount, Date, Due Date, Notes)..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-8 text-xs rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-apple-gray-400 hover:text-apple-gray-600 dark:hover:text-apple-gray-200"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Sort by Due Date / Amount */}
              <div className="flex items-center gap-1.5">
                <ArrowUpDown size={14} className="text-apple-gray-400 shrink-0" />
                <select
                  value={sortOption}
                  onChange={e => setSortOption(e.target.value)}
                  className="h-10 px-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1f1f22] text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 focus:outline-none focus:ring-2 focus:ring-apple-blue"
                  title="Sort records"
                >
                  <option value="DEFAULT">Sort: Default</option>
                  <option value="OLDEST_DUE">Sort: Oldest Due (High Risk)</option>
                  <option value="NEWEST_DUE">Sort: Due Soonest</option>
                  <option value="AMOUNT_DESC">Sort: Amount (High to Low)</option>
                  <option value="AMOUNT_ASC">Sort: Amount (Low to High)</option>
                </select>
              </div>

              {/* Export Search Results as XLSX Button */}
              <button
                type="button"
                onClick={handleExportSearchXLSX}
                disabled={filteredEntries.length === 0}
                className="h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                title="Download current filtered search results as Excel spreadsheet"
              >
                <FileSpreadsheet size={15} />
                <span>Export XLSX</span>
              </button>
            </div>
          </div>

          {/* 1-Click Small Filter Pills */}
          <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] space-y-2">
            {/* Row A: Quick Presets & Aging Buckets */}
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 shrink-0 mr-1 flex items-center gap-1">
                <Filter size={11} />
                <span>Due Aging:</span>
              </span>

              {/* All */}
              <button
                type="button"
                onClick={() => {
                  setAgingFilter('ALL');
                  setCustomerFilter('ALL');
                  setSalesmanFilter('ALL');
                  setIsTodayOnly(false);
                  setSearchQuery('');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  agingFilter === 'ALL' && customerFilter === 'ALL' && salesmanFilter === 'ALL' && !isTodayOnly
                    ? 'bg-apple-blue text-white shadow-sm'
                    : 'bg-black/[0.03] dark:bg-white/[0.05] text-apple-gray-600 dark:text-apple-gray-400 hover:bg-black/[0.06]'
                }`}
              >
                All ({currentClosing.pending_customer_entries?.length || 0})
              </button>

              {/* Today */}
              <button
                type="button"
                onClick={() => setIsTodayOnly(prev => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
                  isTodayOnly
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20'
                }`}
              >
                <Calendar size={11} />
                <span>Today Only</span>
              </button>

              {/* Aging Buckets: Standard 0-30, 31-60, 61-90, 90+ */}
              {[
                { id: '0_30', label: '0–30d Current', color: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-400' },
                { id: '31_60', label: '31–60d Overdue', color: 'text-amber-600 bg-amber-500/10 dark:text-amber-400' },
                { id: '61_90', label: '61–90d High Risk', color: 'text-orange-600 bg-orange-500/10 dark:text-orange-400' },
                { id: '90_PLUS', label: '90+d Critical', color: 'text-rose-600 bg-rose-500/10 dark:text-rose-400' }
              ].map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setAgingFilter(agingFilter === b.id ? 'ALL' : b.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    agingFilter === b.id
                      ? 'bg-apple-gray-900 dark:bg-white text-white dark:text-black shadow-sm font-black'
                      : b.color
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Row B: Salesman Filters & Top 5 Customers */}
            <div className="flex items-center gap-1.5 flex-wrap text-xs pt-0.5">
              <span className="text-[10px] uppercase font-bold text-apple-gray-400 shrink-0 mr-1">
                Salesman:
              </span>
              {Array.from(new Set(
                (currentClosing.pending_customer_entries || [])
                  .map(e => e.salesman?.trim())
                  .filter(Boolean)
              )).slice(0, 4).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSalesmanFilter(salesmanFilter === s ? 'ALL' : (s as string))}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                    salesmanFilter === s
                      ? 'bg-apple-blue text-white'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.08]'
                  }`}
                >
                  {s}
                </button>
              ))}

              <span className="text-[10px] uppercase font-bold text-apple-gray-400 shrink-0 ml-2 mr-1">
                Top 5 Customers:
              </span>
              {top5Customers.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCustomerFilter(customerFilter === c ? 'ALL' : c)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all truncate max-w-[120px] ${
                    customerFilter === c
                      ? 'bg-rose-500 text-white'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                  }`}
                  title={c}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-apple-gray-400 text-xs">
            No customer pending entries found matching current search and filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border-b border-black/[0.04] dark:border-white/[0.06] font-sans uppercase font-bold text-apple-gray-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Inv No</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Salesman</th>
                  <th className="p-3">Debtor Ageing & Due Date</th>
                  <th className="p-3">Notes</th>
                  <th className="p-3 text-right">Amount (AED)</th>
                  {!isClosed && <th className="p-3 text-center">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                {filteredEntries.map(e => {
                  const dueInfo = calculateDueDate(e.date);
                  const daysOld = getInvoiceAgeInDays(e.date);
                  const bucketInfo = getAgeingBucketInfo(daysOld);
                  return (
                    <tr key={e.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors">
                      <td className="p-3 font-sans text-apple-gray-700 dark:text-apple-gray-300">{formatDisplayDate(e.date)}</td>
                      <td className="p-3 font-bold text-apple-gray-900 dark:text-apple-gray-100">#{e.invoice_no}</td>
                      <td className="p-3 font-sans font-black text-rose-500 dark:text-rose-400">
                        {e.customer}
                      </td>
                      <td className="p-3 font-sans font-semibold text-apple-gray-700 dark:text-apple-gray-300">
                        {e.salesman || '-'}
                      </td>
                      {/* Due Date & Debtor Ageing Risk Column */}
                      <td className="p-3 font-sans">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${bucketInfo.badgeClass}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${bucketInfo.dotClass}`} />
                              <span>{bucketInfo.label} ({daysOld}d)</span>
                            </span>
                            <span className="text-[10px] text-apple-gray-500 font-bold">{bucketInfo.statusLabel}</span>
                          </div>
                          <span className="text-[10px] text-apple-gray-400 font-mono">
                            Due: {dueInfo.dueDateDisplay}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 font-sans text-apple-gray-500 dark:text-apple-gray-400 text-[11px] max-w-[140px] truncate">{e.notes || '-'}</td>
                      <td className="p-3 text-right font-bold text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
                        {formatAED(e.amount)}
                      </td>
                      {!isClosed && (
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingPending(e)}
                              className="p-1.5 text-apple-gray-400 hover:text-apple-blue transition-colors rounded-lg"
                              title="Edit Entry"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removePendingCustomer(e.id)}
                              className="p-1.5 text-apple-gray-400 hover:text-apple-red transition-colors rounded-lg"
                              title="Remove Entry"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border-t border-black/[0.04] dark:border-white/[0.06] font-sans font-bold">
                <tr>
                  <td colSpan={6} className="p-3 text-right uppercase text-apple-gray-500 dark:text-apple-gray-400">
                    Filtered Customer Pending Subtotal:
                  </td>
                  <td className="p-3 text-right font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
                    {formatAED(filteredEntries.reduce((s, e) => s + e.amount, 0))}
                  </td>
                  {!isClosed && <td />}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Edit Pending Customer Modal */}
      {editingPending && (
        <EditPendingCustomerModal
          entry={editingPending}
          onClose={() => setEditingPending(null)}
          savedCustomers={savedCustomers}
          savedSalesmen={savedSalesmen}
          onSave={(id, editDate, editInv, editCust, editSalesman, editAmt, editNotes) => {
            updatePendingCustomer(id, editDate, editInv, editCust, editSalesman, editAmt, editNotes);
            setEditingPending(null);
          }}
        />
      )}
    </div>
  );
};
