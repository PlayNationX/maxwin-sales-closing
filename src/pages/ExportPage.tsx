import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ExcelExportService } from '../services/excelExport';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Building2,
  CheckCircle2,
  UsersRound,
  TableProperties,
  Coins,
  History,
  FileBarChart2
} from 'lucide-react';
import { getTodayUAEDateString } from '../utils/date';

export const ExportPage: React.FC = () => {
  const { closings, branches, settings, currentClosing, selectedBranch } = useApp();

  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'THIS_MONTH'>('ALL');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const getFilteredClosings = () => {
    let list = [...closings];
    if (selectedBranchId !== 'ALL') {
      list = list.filter(c => c.branch_id === selectedBranchId);
    }
    const today = getTodayUAEDateString();
    const currentMonth = today.slice(0, 7);
    if (dateFilter === 'THIS_MONTH') {
      list = list.filter(c => c.date.startsWith(currentMonth));
    }
    return list;
  };

  const handleExport = (type: 'DAILY' | 'PENDING' | 'TABLES' | 'COUNT' | 'HISTORY' | 'VARIANCE' | 'MONTHLY') => {
    const list = getFilteredClosings();
    setSuccessMessage(null);

    try {
      if (type === 'DAILY') {
        ExcelExportService.exportDailyClosing(currentClosing, selectedBranch, settings);
        setSuccessMessage(`Exported Daily Closing Statement for ${currentClosing.date}.`);
      } else if (type === 'PENDING') {
        ExcelExportService.exportPendingCustomers(currentClosing, selectedBranch, settings);
        setSuccessMessage(`Exported Cash Pending Statement for ${currentClosing.date}.`);
      } else if (type === 'TABLES') {
        ExcelExportService.exportItemizedTables(currentClosing, selectedBranch, settings);
        setSuccessMessage(`Exported Itemized Statement Tables Workbook.`);
      } else if (type === 'COUNT') {
        ExcelExportService.exportCashCount(currentClosing, selectedBranch, settings);
        setSuccessMessage(`Exported Cash Drawer Count Sheet.`);
      } else if (type === 'HISTORY') {
        ExcelExportService.exportClosingHistory(list, branches, settings, dateFilter);
        setSuccessMessage(`Exported Closing History (${list.length} records).`);
      } else if (type === 'VARIANCE') {
        ExcelExportService.exportVarianceReport(list, branches, settings, dateFilter);
        setSuccessMessage(`Exported Cash Variance & Reconciliation Report.`);
      } else if (type === 'MONTHLY') {
        const month = getTodayUAEDateString().slice(0, 7);
        ExcelExportService.exportMonthlySummary(list, branches, settings, month);
        setSuccessMessage(`Exported Monthly Closing Summary.`);
      }
    } catch (err: any) {
      alert(`Export error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-300">
      {/* Header */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 space-y-2"
      >
        <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
          Spreadsheet Generation
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
          <FileSpreadsheet className="text-apple-blue" />
          <span>Excel Export Center</span>
        </h1>
        <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
          Export verified, formatted XLSX workbooks for MAXWIN AUTO SPARE PARTS Daily Statements, Pending Customers, and Itemized Tables
        </p>

        {successMessage && (
          <div className="mt-4 p-3 rounded-cupertino-card bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{successMessage}</span>
          </div>
        )}
      </GlassSurface>

      {/* Global Filter Bar for Bulk Exports */}
      <div className="bg-white/80 dark:bg-[#161618]/80 backdrop-blur-md rounded-[20px] p-4 sm:p-5 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm flex flex-wrap items-center gap-4 text-xs font-bold">
        <div className="flex items-center gap-2">
          <Building2 size={16} className="text-apple-gray-400" />
          <span className="text-apple-gray-500 uppercase">Branch Scope:</span>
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
          <span className="text-apple-gray-500 uppercase">Period:</span>
          <select
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value as any)}
            className="h-10 px-3 rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-800 dark:text-apple-gray-200 font-bold"
          >
            <option value="ALL">All Available Dates</option>
            <option value="THIS_MONTH">This Current Month</option>
          </select>
        </div>
      </div>

      {/* Export Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Export 1: Daily Statement Excel */}
        <div className="bg-white dark:bg-[#161618] rounded-[24px] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino hover:shadow-cupertino-lg transition-all flex flex-col justify-between space-y-4">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center mb-3">
              <FileSpreadsheet size={20} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Daily Statement Excel
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1 leading-relaxed">
              Export the canonical 2-column statement (Receipts vs Payments, Variation, Grand Total, and Cash Count sheet).
            </p>
          </div>
          <button
            onClick={() => handleExport('DAILY')}
            className="w-full h-11 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download Daily Statement (.xlsx)</span>
          </button>
        </div>

        {/* Export 2: Pending Customers Page 4.9 */}
        <div className="bg-white dark:bg-[#161618] rounded-[24px] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino hover:shadow-cupertino-lg transition-all flex flex-col justify-between space-y-4">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
              <UsersRound size={20} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Cash Pending Customers
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1 leading-relaxed">
              Customer pending invoices sheet matching credit ledgers, adding Drawer Petty Cash to formulate Closing Cash.
            </p>
          </div>
          <button
            onClick={() => handleExport('PENDING')}
            className="w-full h-11 rounded-cupertino-btn bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download Pending Sheet (.xlsx)</span>
          </button>
        </div>

        {/* Export 3: Itemized Tables Workbook */}
        <div className="bg-white dark:bg-[#161618] rounded-[24px] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino hover:shadow-cupertino-lg transition-all flex flex-col justify-between space-y-4">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <TableProperties size={20} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Itemized Statement Tables
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1 leading-relaxed">
              Complete multi-sheet workbook containing Cash Advance Received, Settled, Receipts, Discounts, Cards, Purchases, Expenses, and Pending Settled.
            </p>
          </div>
          <button
            onClick={() => handleExport('TABLES')}
            className="w-full h-11 rounded-cupertino-btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download All Tables (.xlsx)</span>
          </button>
        </div>

        {/* Export 4: Cash Drawer Count */}
        <div className="bg-white dark:bg-[#161618] rounded-[24px] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino hover:shadow-cupertino-lg transition-all flex flex-col justify-between space-y-4">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-apple-amber flex items-center justify-center mb-3">
              <Coins size={20} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Cash Drawer Count Sheet
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1 leading-relaxed">
              Physical count breakdown of AED 1000, 500, 200, 100, 50, 20, 10, 5 banknotes, total coins, and actual drawer cash total.
            </p>
          </div>
          <button
            onClick={() => handleExport('COUNT')}
            className="w-full h-11 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-apple-gray-800 dark:text-apple-gray-200 text-xs font-bold flex items-center justify-center gap-2 border border-black/[0.04] dark:border-white/[0.06] transition-all active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download Count Sheet (.xlsx)</span>
          </button>
        </div>

        {/* Export 5: Closing History Master Excel */}
        <div className="bg-white dark:bg-[#161618] rounded-[24px] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino hover:shadow-cupertino-lg transition-all flex flex-col justify-between space-y-4">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20 text-apple-blue flex items-center justify-center mb-3">
              <History size={20} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Closing History Master Excel
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1 leading-relaxed">
              Full chronological record of daily closings with branch, Net Sales, Sub Total 2, Sub Total 1, Closing Cash, Drawer Cash, Variation, and Status.
            </p>
          </div>
          <button
            onClick={() => handleExport('HISTORY')}
            className="w-full h-11 rounded-cupertino-btn bg-apple-gray-900 dark:bg-apple-gray-800 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download History (.xlsx)</span>
          </button>
        </div>

        {/* Export 6: Monthly Closing Summary */}
        <div className="bg-white dark:bg-[#161618] rounded-[24px] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino hover:shadow-cupertino-lg transition-all flex flex-col justify-between space-y-4">
          <div>
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-3">
              <FileBarChart2 size={20} />
            </div>
            <h3 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Monthly Closing Summary Excel
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-1 leading-relaxed">
              Monthly aggregated summary: Total Net Sales, Total Receipts, Total Payments, Total Closing Cash, Net Variance, and Balanced vs Short days count.
            </p>
          </div>
          <button
            onClick={() => handleExport('MONTHLY')}
            className="w-full h-11 rounded-cupertino-btn bg-apple-gray-900 dark:bg-apple-gray-800 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
          >
            <Download size={15} />
            <span>Download Monthly (.xlsx)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
