import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { DailyClosing } from '../types';
import { formatAED, getVariationDisplay } from '../services/calculationEngine';
import {
  formatReadableDate,
  formatDateTime,
  getTodayUAEDateString,
  getYesterdayUAEDateString
} from '../utils/date';
import { ExcelExportService } from '../services/excelExport';
import { PrintService } from '../services/printService';
import { PageId } from '../components/Navigation';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import { StatusBadge } from '../components/cupertino/StatusBadge';
import {
  History,
  Search,
  Filter,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  Eye,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  X,
  Lock,
  Trash2,
  Palmtree
} from 'lucide-react';
import { PasswordPromptModal } from '../components/PasswordPromptModal';
import { DeleteClosingModal } from '../components/DeleteClosingModal';

interface ClosingHistoryPageProps {
  onNavigate: (page: PageId) => void;
}

export const ClosingHistoryPage: React.FC<ClosingHistoryPageProps> = ({ onNavigate }) => {
  const { closings, branches, settings, setCurrentDate, setSelectedBranchId, unlockDayForEditing, isAdmin } = useApp();

  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'YESTERDAY' | 'THIS_MONTH' | 'CUSTOM'>('ALL');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'BALANCED' | 'SHORT' | 'EXCESS' | 'CLOSED' | 'OPEN'>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected closing modal for full detail view
  const [selectedClosing, setSelectedClosing] = useState<DailyClosing | null>(null);

  // Password confirmation modal for editing closed days
  const [targetClosingToEdit, setTargetClosingToEdit] = useState<DailyClosing | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // High security modal for deleting a day with all data
  const [closingToDelete, setClosingToDelete] = useState<DailyClosing | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Filtered closings list
  const filteredClosings = useMemo(() => {
    let result = [...closings];

    // Branch filter
    if (branchFilter !== 'ALL') {
      result = result.filter(c => c.branch_id === branchFilter);
    }

    // Status filter
    if (statusFilter === 'CLOSED') {
      result = result.filter(c => c.status === 'CLOSED');
    } else if (statusFilter === 'OPEN') {
      result = result.filter(c => c.status !== 'CLOSED');
    } else if (statusFilter !== 'ALL') {
      result = result.filter(c => c.financial_status === statusFilter);
    }

    // Date presets
    const today = getTodayUAEDateString();
    if (dateFilter === 'TODAY') {
      result = result.filter(c => c.date === today);
    } else if (dateFilter === 'YESTERDAY') {
      const yest = getYesterdayUAEDateString();
      result = result.filter(c => c.date === yest);
    } else if (dateFilter === 'THIS_MONTH') {
      const monthPrefix = today.slice(0, 7);
      result = result.filter(c => c.date.startsWith(monthPrefix));
    } else if (dateFilter === 'CUSTOM') {
      if (customStart) {
        result = result.filter(c => c.date >= customStart);
      }
      if (customEnd) {
        result = result.filter(c => c.date <= customEnd);
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(c => {
        return (
          c.date.includes(q) ||
          c.status.toLowerCase().includes(q) ||
          (c.closed_by && c.closed_by.toLowerCase().includes(q))
        );
      });
    }

    // Sort descending by date
    return result.sort((a, b) => b.date.localeCompare(a.date));
  }, [closings, branchFilter, statusFilter, dateFilter, customStart, customEnd, searchQuery]);

  const branchMap = useMemo(() => new Map(branches.map(b => [b.id, b.name])), [branches]);

  // Aggregate metrics
  const summary = useMemo(() => {
    let netSalesTotal = 0;
    let subTotal2Total = 0;
    let subTotal1Total = 0;
    let closingCashTotal = 0;
    let drawerCashTotal = 0;
    let shortCount = 0;
    let balancedCount = 0;
    let excessCount = 0;

    filteredClosings.forEach(c => {
      netSalesTotal += c.net_sales || 0;
      subTotal2Total += c.sub_total_2 || 0;
      subTotal1Total += c.sub_total_1 || 0;
      closingCashTotal += c.closing_cash || 0;
      drawerCashTotal += c.drawer_cash_total || 0;
      if (c.financial_status === 'SHORT') shortCount++;
      else if (c.financial_status === 'BALANCED') balancedCount++;
      else if (c.financial_status === 'EXCESS') excessCount++;
    });

    return {
      count: filteredClosings.length,
      netSalesTotal,
      subTotal2Total,
      subTotal1Total,
      closingCashTotal,
      drawerCashTotal,
      shortCount,
      balancedCount,
      excessCount
    };
  }, [filteredClosings]);

  const handleOpenClosing = (closing: DailyClosing) => {
    if (closing.status === 'CLOSED') {
      setTargetClosingToEdit(closing);
      setShowPasswordModal(true);
    } else {
      setCurrentDate(closing.date);
      setSelectedBranchId(closing.branch_id);
      onNavigate('daily-closing');
    }
  };

  const handleExportFiltered = () => {
    ExcelExportService.exportClosingHistory(
      filteredClosings,
      branches,
      settings,
      `${dateFilter} (${filteredClosings.length} records)`
    );
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Header */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
            Audit Archive & Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
            <History className="text-apple-blue" />
            <span>Closing History</span>
          </h1>
          <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
            Historical daily statements, reconciliation statuses, and variance records
          </p>
        </div>

        <button
          onClick={handleExportFiltered}
          disabled={filteredClosings.length === 0}
          className="h-10 px-4 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98] disabled:opacity-40 self-start sm:self-auto"
        >
          <FileSpreadsheet size={15} />
          <span>Export Excel</span>
        </button>
      </GlassSurface>

      {/* Aggregate KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-cupertino-card bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
          <span className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">
            Total Statements
          </span>
          <div className="text-xl font-bold font-mono text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
            {summary.count}
          </div>
          <span className="text-[10px] text-apple-gray-400 mt-0.5 block">
            {summary.balancedCount} balanced
          </span>
        </div>

        <div className="p-4 rounded-cupertino-card bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
          <span className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">
            Total Net Sales
          </span>
          <div className="text-xl font-bold font-mono text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
            {formatAED(summary.netSalesTotal)}
          </div>
          <span className="text-[10px] text-apple-gray-400 mt-0.5 block">From ERP manual entries</span>
        </div>

        <div className="p-4 rounded-cupertino-card bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
          <span className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">
            Sub Total 2 (Receipts)
          </span>
          <div className="text-xl font-bold font-mono text-apple-blue tabular-nums">
            {formatAED(summary.subTotal2Total)}
          </div>
          <span className="text-[10px] text-apple-gray-400 mt-0.5 block">Total Inflows</span>
        </div>

        <div className="p-4 rounded-cupertino-card bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
          <span className="text-[10px] uppercase font-bold text-apple-gray-400 block mb-1">
            Total Closing Cash
          </span>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatAED(summary.closingCashTotal)}
          </div>
          <span className="text-[10px] text-apple-gray-400 mt-0.5 block">
            Drawer Cash: {formatAED(summary.drawerCashTotal)}
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#161618] rounded-[24px] p-5 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-apple-gray-400">
          <Filter size={14} />
          <span>Filters & Range</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Date Filter */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block mb-1">
              Date Period
            </label>
            <select
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value as any)}
              className="w-full h-10 px-3 text-xs rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-800 dark:text-apple-gray-200 font-bold"
            >
              <option value="ALL">All Recorded Dates</option>
              <option value="TODAY">Today</option>
              <option value="YESTERDAY">Yesterday</option>
              <option value="THIS_MONTH">This Month</option>
              <option value="CUSTOM">Custom Range</option>
            </select>
          </div>

          {/* Branch Filter */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block mb-1">
              Branch Scope
            </label>
            <select
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
              className="w-full h-10 px-3 text-xs rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-800 dark:text-apple-gray-200 font-bold"
            >
              <option value="ALL">All Branches</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="w-full h-10 px-3 text-xs rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 text-apple-gray-800 dark:text-apple-gray-200 font-bold"
            >
              <option value="ALL">All Statuses</option>
              <option value="BALANCED">Balanced Only</option>
              <option value="SHORT">Short Only</option>
              <option value="EXCESS">Excess Only</option>
              <option value="CLOSED">Closed Only</option>
              <option value="OPEN">Draft / Open Only</option>
            </select>
          </div>

          {/* Search Box */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-apple-gray-400 block mb-1">
              Search
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-gray-400" />
              <input
                type="text"
                placeholder="Search date, status..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-3 text-xs rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 bg-apple-gray-50 dark:bg-apple-gray-950 text-apple-gray-800 dark:text-apple-gray-200 font-bold"
              />
            </div>
          </div>
        </div>

        {dateFilter === 'CUSTOM' && (
          <div className="flex items-center gap-3 pt-2">
            <input
              type="date"
              value={customStart}
              max={getTodayUAEDateString()}
              onChange={e => setCustomStart(e.target.value)}
              className="h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 text-xs font-mono"
            />
            <span className="text-xs text-apple-gray-400">to</span>
            <input
              type="date"
              value={customEnd}
              max={getTodayUAEDateString()}
              onChange={e => setCustomEnd(e.target.value)}
              className="h-9 px-3 rounded-xl border border-apple-gray-300 dark:border-apple-gray-700 text-xs font-mono"
            />
          </div>
        )}
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-[#161618] rounded-[24px] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino overflow-hidden">
        {filteredClosings.length === 0 ? (
          <div className="p-12 text-center text-apple-gray-400">
            <History size={36} className="mx-auto mb-2 opacity-40" />
            <h3 className="text-base font-bold text-apple-gray-600 dark:text-apple-300">
              No closing statements match your filter
            </h3>
            <p className="text-xs text-apple-gray-400 mt-1">
              Create today's statement or adjust your date/branch filters above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border-b border-black/[0.04] dark:border-white/[0.06] text-apple-gray-500 uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-3">Branch</th>
                  <th className="py-3.5 px-3 text-right">Net Sales</th>
                  <th className="py-3.5 px-3 text-right">Sub Total 2 (Receipts)</th>
                  <th className="py-3.5 px-3 text-right">Sub Total 1 (Payments)</th>
                  <th className="py-3.5 px-3 text-right">Closing Cash</th>
                  <th className="py-3.5 px-3 text-right">Drawer Cash</th>
                  <th className="py-3.5 px-3 text-right">Variation</th>
                  <th className="py-3.5 px-3 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06] font-medium">
                {filteredClosings.map(c => {
                  const varDisp = getVariationDisplay(c.variation, c.financial_status);
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100 whitespace-nowrap">
                        <div>{formatReadableDate(c.date)}</div>
                        <span className="text-[10px] block text-apple-gray-400 font-normal">
                          {c.status}
                        </span>
                        {c.is_holiday && (
                          <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                            <Palmtree size={10} className="shrink-0" />
                            <span>Official UAE Holiday — Zero Transactions</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="font-semibold text-apple-gray-800 dark:text-apple-gray-200">
                          {branchMap.get(c.branch_id) || c.branch_id}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100 whitespace-nowrap tabular-nums">
                        {formatAED(c.net_sales)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-apple-blue whitespace-nowrap tabular-nums">
                        {formatAED(c.sub_total_2)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100 whitespace-nowrap tabular-nums">
                        {formatAED(c.sub_total_1)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                        {formatAED(c.closing_cash)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-apple-gray-600 dark:text-apple-gray-400 whitespace-nowrap tabular-nums">
                        {formatAED(c.drawer_cash_total)}
                      </td>
                      <td className={`py-3.5 px-3 text-right font-mono font-bold whitespace-nowrap tabular-nums ${varDisp.textColor}`}>
                        {c.financial_status === 'BALANCED'
                          ? 'AED 0.00'
                          : c.financial_status === 'SHORT'
                          ? `-AED ${Math.abs(c.variation).toFixed(2)}`
                          : `+AED ${c.variation.toFixed(2)}`}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          {c.is_holiday ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                              <Palmtree size={10} />
                              <span>HOLIDAY</span>
                            </span>
                          ) : c.status === 'CLOSED' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                              <Lock size={10} />
                              <span>CLOSED</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              <span>DRAFT</span>
                            </span>
                          )}
                          <StatusBadge status={c.financial_status} size="sm" />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedClosing(c)}
                            title="View Statement Summary"
                            className="p-1.5 rounded-cupertino-btn hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-apple-gray-500 transition-colors"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenClosing(c)}
                            className={`px-2.5 py-1.5 rounded-cupertino-btn font-bold text-[11px] flex items-center gap-1 transition-all ${
                              c.status === 'CLOSED'
                                ? 'bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-300 hover:bg-apple-blue hover:text-white'
                                : 'bg-apple-blue/10 hover:bg-apple-blue text-apple-blue hover:text-white'
                            }`}
                          >
                            {c.status === 'CLOSED' && <Lock size={11} className="shrink-0" />}
                            <span>{c.status === 'CLOSED' ? 'Edit' : 'Open'}</span>
                            <ChevronRight size={13} />
                          </button>

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setClosingToDelete(c);
                                setShowDeleteModal(true);
                              }}
                              title="Delete Day & All Data (Admin Only)"
                              className="p-1.5 rounded-cupertino-btn hover:bg-rose-500/10 text-apple-gray-400 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details View Modal */}
      {selectedClosing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#161618] rounded-cupertino-modal shadow-cupertino-lg border border-black/[0.08] dark:border-white/[0.1] w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
                  Daily Closing Statement Summary
                </h3>
                <p className="text-xs text-apple-gray-500">
                  {formatReadableDate(selectedClosing.date)} • {branchMap.get(selectedClosing.branch_id)}
                </p>
              </div>
              <button
                onClick={() => setSelectedClosing(null)}
                className="p-2 rounded-full hover:bg-apple-gray-100 dark:hover:bg-apple-gray-800 text-apple-gray-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs font-mono">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 p-4 rounded-cupertino-card border border-black/[0.04] dark:border-white/[0.04] space-y-2 font-sans">
                  <div className="font-bold text-apple-blue border-b border-black/[0.04] dark:border-white/[0.06] pb-1 uppercase tracking-wider text-[11px]">
                    Sub Total 2 (Receipts)
                  </div>
                  <div className="flex justify-between">
                    <span>Opening Cash:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.opening_cash)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Net Sales (ERP):</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.net_sales)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-apple-gray-500">
                    <span>Cash Sales:</span>
                    <span className="tabular-nums">{formatAED(selectedClosing.cash_sales)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-apple-gray-500">
                    <span>VAT (5%):</span>
                    <span className="tabular-nums">{formatAED(selectedClosing.vat_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cash Advance Received:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.cash_advance_received)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cash Receipts:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.cash_receipts)}</span>
                  </div>
                  <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-between font-black text-apple-blue tabular-nums">
                    <span>SUB TOTAL 2:</span>
                    <span>{formatAED(selectedClosing.sub_total_2)}</span>
                  </div>
                </div>

                <div className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 p-4 rounded-cupertino-card border border-black/[0.04] dark:border-white/[0.04] space-y-2 font-sans">
                  <div className="font-bold text-apple-gray-700 dark:text-apple-gray-300 border-b border-black/[0.04] dark:border-white/[0.06] pb-1 uppercase tracking-wider text-[11px]">
                    Sub Total 1 (Payments)
                  </div>
                  <div className="flex justify-between">
                    <span>Cash Advance Settled:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.cash_advance_settled)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cash Transfer:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.cash_transfer)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Purchases by Cash:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.purchases)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Other Expenses:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.other_expenses)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bank Transfer:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.bank_transfer)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Card Payments:</span>
                    <span className="font-bold tabular-nums">{formatAED(selectedClosing.card_payments_total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Closing Cash:</span>
                    <span className="font-bold text-emerald-600 tabular-nums">{formatAED(selectedClosing.closing_cash)}</span>
                  </div>
                  <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-between font-black text-apple-gray-900 dark:text-apple-gray-100 tabular-nums">
                    <span>SUB TOTAL 1:</span>
                    <span>{formatAED(selectedClosing.sub_total_1)}</span>
                  </div>
                </div>
              </div>

              {/* Physical Drawer Count */}
              <div className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 p-4 rounded-cupertino-card border border-black/[0.04] dark:border-white/[0.04] space-y-1.5">
                <div className="font-sans font-bold text-apple-gray-500 mb-2 flex justify-between">
                  <span>Physical Drawer Count Breakdown:</span>
                  <span className="text-emerald-600 font-bold">Locker Petty Cash</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
                  <div className="flex justify-between"><span>AED 1000:</span><span>{selectedClosing.aed_1000_qty} ({formatAED(selectedClosing.aed_1000_qty * 1000)})</span></div>
                  <div className="flex justify-between"><span>AED 500:</span><span>{selectedClosing.aed_500_qty} ({formatAED(selectedClosing.aed_500_qty * 500)})</span></div>
                  <div className="flex justify-between"><span>AED 200:</span><span>{selectedClosing.aed_200_qty} ({formatAED(selectedClosing.aed_200_qty * 200)})</span></div>
                  <div className="flex justify-between"><span>AED 100:</span><span>{selectedClosing.aed_100_qty} ({formatAED(selectedClosing.aed_100_qty * 100)})</span></div>
                  <div className="flex justify-between"><span>AED 50:</span><span>{selectedClosing.aed_50_qty} ({formatAED(selectedClosing.aed_50_qty * 50)})</span></div>
                  <div className="flex justify-between"><span>AED 20:</span><span>{selectedClosing.aed_20_qty} ({formatAED(selectedClosing.aed_20_qty * 20)})</span></div>
                  <div className="flex justify-between"><span>AED 10:</span><span>{selectedClosing.aed_10_qty} ({formatAED(selectedClosing.aed_10_qty * 10)})</span></div>
                  <div className="flex justify-between"><span>AED 5:</span><span>{selectedClosing.aed_5_qty} ({formatAED(selectedClosing.aed_5_qty * 5)})</span></div>
                </div>
                <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-between font-bold tabular-nums">
                  <span>NOTES TOTAL:</span>
                  <span>{formatAED(selectedClosing.notes_total)}</span>
                </div>
                <div className="flex justify-between font-bold tabular-nums">
                  <span>COINS TOTAL:</span>
                  <span>{formatAED(selectedClosing.coins_total)}</span>
                </div>
                <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-between font-black text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                  <span>ACTUAL DRAWER CASH (PETTY CASH):</span>
                  <span>{formatAED(selectedClosing.drawer_cash_total)}</span>
                </div>
              </div>

              {/* Reconciliation Status */}
              <div className="bg-apple-gray-50/80 dark:bg-apple-gray-900/60 p-4 rounded-cupertino-card border border-black/[0.04] dark:border-white/[0.04] space-y-1 font-sans">
                <div className="flex justify-between font-bold">
                  <span>Variation (Sub 1 - Sub 2):</span>
                  <span className="tabular-nums font-mono">{formatAED(selectedClosing.variation, true)}</span>
                </div>
                <div className="flex justify-between items-center font-bold">
                  <span>Financial Status:</span>
                  <StatusBadge status={selectedClosing.financial_status} size="sm" />
                </div>
                <div className="flex justify-between font-bold">
                  <span>Grand Total:</span>
                  <span className="tabular-nums font-mono">{formatAED(selectedClosing.grand_total)}</span>
                </div>
                {selectedClosing.closed_at && (
                  <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] flex justify-between text-apple-gray-500 text-[11px]">
                    <span>Closed At:</span>
                    <span>{formatDateTime(selectedClosing.closed_at)}</span>
                  </div>
                )}
                {selectedClosing.reopen_reason && (
                  <div className="pt-2 border-t border-black/[0.04] dark:border-white/[0.06] text-amber-800 dark:text-amber-300 text-[11px]">
                    <span className="font-bold">Reopen Audit Note:</span> {selectedClosing.reopen_reason} (by {selectedClosing.reopened_by})
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    PrintService.printDailyClosing(
                      selectedClosing,
                      branches.find(b => b.id === selectedClosing.branch_id) || branches[0],
                      settings
                    );
                  }}
                  className="px-4 py-2 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] text-apple-gray-800 dark:text-apple-gray-200 font-bold text-xs flex items-center gap-1.5"
                >
                  <Printer size={14} />
                  <span>Print Statement</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setClosingToDelete(selectedClosing);
                      setShowDeleteModal(true);
                    }}
                    className="px-3.5 py-2 rounded-cupertino-btn bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center gap-1.5 transition-colors border border-rose-500/20"
                    title="Permanently Delete Day & All Data"
                  >
                    <Trash2 size={14} />
                    <span>Delete Day</span>
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  handleOpenClosing(selectedClosing);
                  setSelectedClosing(null);
                }}
                className="px-4 py-2 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-xs shadow-cupertino-sm"
              >
                Open in Closing Workflow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Prompt to Edit Closed Statement */}
      <PasswordPromptModal
        isOpen={showPasswordModal}
        title="Unlock Closed Day for Editing"
        description={`The daily statement for ${targetClosingToEdit?.date || ''} is officially CLOSED. Enter your password to unlock and make corrections.`}
        requiredRole="any"
        confirmButtonText="Unlock & Edit"
        onSuccess={async (password: string) => {
          if (targetClosingToEdit) {
            setCurrentDate(targetClosingToEdit.date);
            setSelectedBranchId(targetClosingToEdit.branch_id);
            unlockDayForEditing(password);
            onNavigate('daily-closing');
          }
          setShowPasswordModal(false);
          setTargetClosingToEdit(null);
        }}
        onCancel={() => {
          setShowPasswordModal(false);
          setTargetClosingToEdit(null);
        }}
      />

      {/* High Security Delete Closing Modal */}
      <DeleteClosingModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setClosingToDelete(null);
        }}
        closing={closingToDelete}
        branch={branches.find(b => b.id === closingToDelete?.branch_id)}
        onDeleted={() => {
          if (selectedClosing && closingToDelete && selectedClosing.id === closingToDelete.id) {
            setSelectedClosing(null);
          }
        }}
      />
    </div>
  );
};
