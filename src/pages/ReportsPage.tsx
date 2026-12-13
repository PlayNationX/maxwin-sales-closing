import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatAED, getVariationDisplay } from '../services/calculationEngine';
import { formatReadableDate, formatDisplayDate, formatDateTime } from '../utils/date';
import { ExcelExportService } from '../services/excelExport';
import { PrintService } from '../services/printService';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import { StatusBadge } from '../components/cupertino/StatusBadge';
import {
  FileBarChart2,
  Calendar,
  Building2,
  Printer,
  FileSpreadsheet,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Receipt
} from 'lucide-react';

type ReportType = 'DAILY_CLOSING' | 'SALES_INFLOWS' | 'CASH_VARIANCE' | 'MONTHLY_SUMMARY' | 'CASH_COUNT';

export const ReportsPage: React.FC = () => {
  const { closings, branches, settings, currentClosing, selectedBranch } = useApp();

  const [activeReport, setActiveReport] = useState<ReportType>('DAILY_CLOSING');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');

  // Month selector for monthly summary (default current month)
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    const yr = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    return `${yr}-${mo}`;
  });

  const branchMap = useMemo(() => new Map(branches.map(b => [b.id, b.name])), [branches]);

  const displayedBranch = useMemo(() => {
    if (selectedBranchId === 'ALL') return selectedBranch;
    return branches.find(b => b.id === selectedBranchId) || selectedBranch;
  }, [selectedBranchId, selectedBranch, branches]);

  const displayedClosing = useMemo(() => {
    if (selectedBranchId === 'ALL' || selectedBranchId === currentClosing.branch_id) {
      return currentClosing;
    }
    const found = closings.find(c => c.branch_id === selectedBranchId && c.date === currentClosing.date);
    return found || currentClosing;
  }, [selectedBranchId, currentClosing, closings]);

  // Closings filtered by branch
  const branchFilteredClosings = useMemo(() => {
    if (selectedBranchId === 'ALL') return closings;
    return closings.filter(c => c.branch_id === selectedBranchId);
  }, [closings, selectedBranchId]);

  // Monthly aggregated data
  const monthlyData = useMemo(() => {
    const list = branchFilteredClosings.filter(c => c.date.startsWith(selectedMonth));
    const closedList = list.filter(c => c.status === 'CLOSED');

    let totalNetSales = 0;
    let totalCashSales = 0;
    let totalVat = 0;
    let totalSubTotal2 = 0;
    let totalSubTotal1 = 0;
    let totalClosingCash = 0;
    let totalDrawerCash = 0;
    let totalShort = 0;
    let totalExcess = 0;
    let balancedDays = 0;
    let shortDays = 0;
    let excessDays = 0;

    closedList.forEach(c => {
      totalNetSales += c.net_sales || 0;
      totalCashSales += c.cash_sales || 0;
      totalVat += c.vat_amount || 0;
      totalSubTotal2 += c.sub_total_2 || 0;
      totalSubTotal1 += c.sub_total_1 || 0;
      totalClosingCash += c.closing_cash || 0;
      totalDrawerCash += c.drawer_cash_total || 0;

      if (c.financial_status === 'BALANCED') {
        balancedDays++;
      } else if (c.financial_status === 'SHORT') {
        shortDays++;
        totalShort += Math.abs(c.variation || 0);
      } else if (c.financial_status === 'EXCESS') {
        excessDays++;
        totalExcess += (c.variation || 0);
      }
    });

    return {
      totalDays: list.length,
      closedDays: closedList.length,
      draftDays: list.length - closedList.length,
      totalNetSales,
      totalCashSales,
      totalVat,
      totalSubTotal2,
      totalSubTotal1,
      totalClosingCash,
      totalDrawerCash,
      totalShort,
      totalExcess,
      netVariance: totalSubTotal1 - totalSubTotal2,
      balancedDays,
      shortDays,
      excessDays,
      records: list.sort((a, b) => a.date.localeCompare(b.date))
    };
  }, [branchFilteredClosings, selectedMonth]);

  const handleExport = () => {
    if (activeReport === 'DAILY_CLOSING') {
      ExcelExportService.exportDailyClosing(displayedClosing, displayedBranch, settings);
    } else if (activeReport === 'CASH_VARIANCE') {
      ExcelExportService.exportVarianceReport(branchFilteredClosings, branches, settings, selectedMonth);
    } else if (activeReport === 'MONTHLY_SUMMARY') {
      ExcelExportService.exportMonthlySummary(branchFilteredClosings, branches, settings, selectedMonth);
    } else if (activeReport === 'CASH_COUNT') {
      ExcelExportService.exportCashCount(displayedClosing, displayedBranch, settings);
    } else {
      ExcelExportService.exportClosingHistory(branchFilteredClosings, branches, settings, selectedMonth);
    }
  };

  const handlePrint = () => {
    if (activeReport === 'DAILY_CLOSING') {
      PrintService.printDailyClosing(displayedClosing, displayedBranch, settings);
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Top Header */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
            Financial Reconciliation
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
            <FileBarChart2 className="text-apple-blue" />
            <span>Reports & Variance</span>
          </h1>
          <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
            Daily statement reconciliations, monthly summaries, and audit variance metrics
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handlePrint}
            className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-2 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06]"
          >
            <Printer size={15} />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExport}
            className="h-10 px-4 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <FileSpreadsheet size={15} />
            <span>Export Excel</span>
          </button>
        </div>
      </GlassSurface>

      {/* Report Selector Tabs */}
      <div className="bg-white/80 dark:bg-[#161618]/80 backdrop-blur-md rounded-[20px] p-2 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm flex flex-wrap gap-1.5 text-xs font-bold">
        {(
          [
            { id: 'DAILY_CLOSING', label: '1. Daily Statement Summary' },
            { id: 'SALES_INFLOWS', label: '2. Net Sales & Inflows' },
            { id: 'CASH_VARIANCE', label: '3. Variance & Reconciliation' },
            { id: 'MONTHLY_SUMMARY', label: '4. Monthly Closing Summary' },
            { id: 'CASH_COUNT', label: '5. Cash Counting Audit' }
          ] as const
        ).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id)}
            className={`px-3.5 py-2.5 rounded-cupertino-btn transition-all active:scale-[0.98] ${
              activeReport === tab.id
                ? 'bg-apple-blue text-white shadow-cupertino-sm font-bold'
                : 'bg-transparent text-apple-gray-700 dark:text-apple-gray-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar: Branch + Month */}
      <div className="bg-white dark:bg-[#161618] rounded-[20px] p-4 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm flex flex-wrap items-center gap-4 text-xs font-bold">
        <div className="flex items-center gap-2">
          <Building2 size={16} className="text-apple-gray-400" />
          <span className="text-apple-gray-500 uppercase">Branch:</span>
          <select
            value={selectedBranchId}
            onChange={e => setSelectedBranchId(e.target.value)}
            className="h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-800 dark:text-apple-gray-200 font-bold"
          >
            <option value="ALL">All Branches</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Calendar size={16} className="text-apple-gray-400" />
          <span className="text-apple-gray-500 uppercase">Month:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-800 dark:text-apple-gray-200 font-bold"
          />
        </div>
      </div>

      {/* Report 1: Daily Statement Summary */}
      {activeReport === 'DAILY_CLOSING' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 sm:p-8 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-6">
          <div className="text-center pb-4 border-b border-apple-gray-100 dark:border-apple-gray-800">
            <h2 className="text-xl font-bold text-apple-gray-900 dark:text-apple-gray-100">
              {settings.business.name}
            </h2>
            <p className="text-xs uppercase tracking-wider font-bold text-apple-blue mt-1">
              Daily Cash & Cheque Statement
            </p>
            <p className="text-xs text-apple-gray-500 mt-1">
              Date: {formatDisplayDate(displayedClosing.date)} • Branch: {displayedBranch.name}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-sans">
            <div className="space-y-3 bg-apple-gray-50 dark:bg-apple-gray-950 p-5 rounded-2xl border">
              <h3 className="text-xs uppercase font-bold text-apple-blue tracking-wider border-b pb-1">
                Receipts / Inflows (Sub Total 2)
              </h3>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Opening Cash:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.opening_cash)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Net Sales (ERP Manual):</span>
                <span className="font-mono font-bold text-apple-blue">+{formatAED(displayedClosing.net_sales)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b text-apple-gray-500">
                <span>Cash Sales [Net - VAT]:</span>
                <span className="font-mono">{formatAED(displayedClosing.cash_sales)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b text-apple-gray-500">
                <span>VAT (5%):</span>
                <span className="font-mono">{formatAED(displayedClosing.vat_amount)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Cash Advance Received:</span>
                <span className="font-mono font-bold">+{formatAED(displayedClosing.cash_advance_received)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Cash Receipts:</span>
                <span className="font-mono font-bold">+{formatAED(displayedClosing.cash_receipts)}</span>
              </div>
              <div className="flex justify-between text-sm py-2 font-black text-apple-blue">
                <span>SUB TOTAL 2:</span>
                <span className="font-mono">{formatAED(displayedClosing.sub_total_2)}</span>
              </div>
            </div>

            <div className="space-y-3 bg-apple-gray-50 dark:bg-apple-gray-950 p-5 rounded-2xl border">
              <h3 className="text-xs uppercase font-bold text-apple-gray-700 dark:text-apple-gray-300 tracking-wider border-b pb-1">
                Payments / Outflows (Sub Total 1)
              </h3>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Cash Advance Settled:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.cash_advance_settled)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Cash Transfer Amount:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.cash_transfer)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Purchases by Cash:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.purchases)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Other Expenses:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.other_expenses)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Bank Transfer:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.bank_transfer)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Card Payments Total:</span>
                <span className="font-mono font-bold">{formatAED(displayedClosing.card_payments_total)}</span>
              </div>
              <div className="flex justify-between text-xs py-1 border-b">
                <span>Closing Cash Total:</span>
                <span className="font-mono font-bold text-emerald-600">{formatAED(displayedClosing.closing_cash)}</span>
              </div>
              <div className="flex justify-between text-sm py-2 font-black text-apple-gray-900 dark:text-apple-gray-100">
                <span>SUB TOTAL 1:</span>
                <span className="font-mono">{formatAED(displayedClosing.sub_total_1)}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-4 font-mono">
            <div>
              <span className="text-xs font-sans text-apple-gray-500 uppercase font-bold block">
                Variation (Sub 1 - Sub 2)
              </span>
              <span className="text-xl font-black text-apple-gray-900 dark:text-apple-gray-100">
                {formatAED(displayedClosing.variation, true)}
              </span>
            </div>
            <div>
              <span className="text-xs font-sans text-apple-gray-500 uppercase font-bold block">
                Financial Status
              </span>
              <span className="text-lg font-black text-emerald-800 dark:text-emerald-300">
                {displayedClosing.financial_status}
              </span>
            </div>
            <div>
              <span className="text-xs font-sans text-apple-gray-500 uppercase font-bold block">
                Grand Total
              </span>
              <span className="text-xl font-black text-apple-blue">
                {formatAED(displayedClosing.grand_total)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Report 2: Sales & Inflows Summary */}
      {activeReport === 'SALES_INFLOWS' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Daily Sales & Inflows Breakdown (ERP Net Sales, Cash Sales & VAT)
            </h3>
            <span className="text-xs text-apple-gray-400">Records: {monthlyData.records.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 border-b font-sans uppercase font-bold text-apple-gray-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Branch</th>
                  <th className="p-3 text-right">Net Sales</th>
                  <th className="p-3 text-right">Cash Sales</th>
                  <th className="p-3 text-right">VAT (5%)</th>
                  <th className="p-3 text-right">Sub Total 2 (Receipts)</th>
                  <th className="p-3 text-center font-sans">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {monthlyData.records.map(c => (
                  <tr key={c.id}>
                    <td className="p-3 font-sans font-bold">{formatDisplayDate(c.date)}</td>
                    <td className="p-3 font-sans">{branchMap.get(c.branch_id) || c.branch_id}</td>
                    <td className="p-3 text-right font-bold text-apple-blue">{formatAED(c.net_sales)}</td>
                    <td className="p-3 text-right">{formatAED(c.cash_sales)}</td>
                    <td className="p-3 text-right text-apple-gray-500">{formatAED(c.vat_amount)}</td>
                    <td className="p-3 text-right font-bold">{formatAED(c.sub_total_2)}</td>
                    <td className="p-3 text-center font-sans">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-apple-gray-100 dark:bg-apple-gray-800 font-bold">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report 3: Variance & Reconciliation */}
      {activeReport === 'CASH_VARIANCE' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
            Cash Variance & Reconciliation Report (Sub 1 Payments vs Sub 2 Receipts)
          </h3>
          <p className="text-xs text-apple-gray-500">
            Tracks mathematical variances (Sub Total 1 - Sub Total 2) and drawer statuses.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 border-b font-sans uppercase font-bold text-apple-gray-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Branch</th>
                  <th className="p-3 text-right">Sub Total 2 (Receipts)</th>
                  <th className="p-3 text-right">Sub Total 1 (Payments)</th>
                  <th className="p-3 text-right">Variation</th>
                  <th className="p-3 text-center font-sans">Financial Status</th>
                  <th className="p-3 text-right font-sans">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {branchFilteredClosings.map(c => {
                  const varDisp = getVariationDisplay(c.variation, c.financial_status);
                  return (
                    <tr key={c.id}>
                      <td className="p-3 font-sans font-bold">{formatDisplayDate(c.date)}</td>
                      <td className="p-3 font-sans">{branchMap.get(c.branch_id)}</td>
                      <td className="p-3 text-right font-bold text-apple-blue">{formatAED(c.sub_total_2)}</td>
                      <td className="p-3 text-right font-bold text-apple-gray-900 dark:text-apple-gray-100">{formatAED(c.sub_total_1)}</td>
                      <td className={`p-3 text-right font-black ${varDisp.textColor}`}>
                        {formatAED(c.variation, true)}
                      </td>
                      <td className="p-3 text-center font-sans">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${varDisp.badgeColor}`}>
                          {c.financial_status}
                        </span>
                      </td>
                      <td className="p-3 text-right font-sans text-apple-gray-500">{c.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Report 4: Monthly Summary */}
      {activeReport === 'MONTHLY_SUMMARY' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Days Closed
              </span>
              <div className="text-2xl font-bold font-mono text-apple-gray-900 dark:text-apple-gray-100">
                {monthlyData.closedDays} / {monthlyData.totalDays}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">Month {selectedMonth}</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Total Net Sales
              </span>
              <div className="text-2xl font-bold font-mono text-apple-blue">
                {formatAED(monthlyData.totalNetSales)}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">ERP Net Sales Total</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Total Sub 2 (Receipts)
              </span>
              <div className="text-2xl font-bold font-mono text-apple-gray-900 dark:text-apple-gray-100">
                {formatAED(monthlyData.totalSubTotal2)}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">Inflows Total</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Total Sub 1 (Payments)
              </span>
              <div className="text-2xl font-bold font-mono text-apple-gray-900 dark:text-apple-gray-100">
                {formatAED(monthlyData.totalSubTotal1)}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">Outflows Total</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Total Closing Cash
              </span>
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatAED(monthlyData.totalClosingCash)}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">Pending + Drawer Total</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Balanced Days
              </span>
              <div className="text-2xl font-bold font-mono text-apple-green">
                {monthlyData.balancedDays}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">Zero variance closings</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Total Short
              </span>
              <div className="text-2xl font-bold font-mono text-apple-red">
                {formatAED(monthlyData.totalShort)}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">{monthlyData.shortDays} days short</span>
            </div>

            <div className="bg-white dark:bg-[#161618] p-5 rounded-cupertino-card border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino">
              <span className="text-[11px] font-bold uppercase text-apple-gray-400 block mb-1">
                Net Variance
              </span>
              <div className={`text-2xl font-bold font-mono ${monthlyData.netVariance < 0 ? 'text-apple-red' : monthlyData.netVariance > 0 ? 'text-apple-amber' : 'text-apple-green'}`}>
                {formatAED(monthlyData.netVariance, true)}
              </div>
              <span className="text-[10px] text-apple-gray-400 mt-1 block">Sub 1 minus Sub 2</span>
            </div>
          </div>
        </div>
      )}

      {/* Report 5: Cash Counting Audit */}
      {activeReport === 'CASH_COUNT' && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
            Physical Cash Denominations Audit
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apple-gray-50 dark:bg-apple-gray-950 border-b font-sans uppercase font-bold text-apple-gray-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-2 text-right">1000</th>
                  <th className="p-2 text-right">500</th>
                  <th className="p-2 text-right">200</th>
                  <th className="p-2 text-right">100</th>
                  <th className="p-2 text-right">50</th>
                  <th className="p-2 text-right">20</th>
                  <th className="p-2 text-right">10</th>
                  <th className="p-2 text-right">5</th>
                  <th className="p-3 text-right">Notes (AED)</th>
                  <th className="p-3 text-right">Coins (AED)</th>
                  <th className="p-3 text-right">Drawer Total (AED)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-100 dark:divide-apple-gray-800">
                {branchFilteredClosings.map(c => (
                  <tr key={c.id}>
                    <td className="p-3 font-sans font-bold">{formatDisplayDate(c.date)}</td>
                    <td className="p-2 text-right">{c.aed_1000_qty}</td>
                    <td className="p-2 text-right">{c.aed_500_qty}</td>
                    <td className="p-2 text-right">{c.aed_200_qty}</td>
                    <td className="p-2 text-right">{c.aed_100_qty}</td>
                    <td className="p-2 text-right">{c.aed_50_qty}</td>
                    <td className="p-2 text-right">{c.aed_20_qty}</td>
                    <td className="p-2 text-right">{c.aed_10_qty}</td>
                    <td className="p-2 text-right">{c.aed_5_qty}</td>
                    <td className="p-3 text-right font-bold">{formatAED(c.notes_total)}</td>
                    <td className="p-3 text-right">{formatAED(c.coins_total)}</td>
                    <td className="p-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                      {formatAED(c.drawer_cash_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
