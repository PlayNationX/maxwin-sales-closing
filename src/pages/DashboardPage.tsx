import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { PageId } from '../components/Navigation';
import { formatAED } from '../services/calculationEngine';
import { formatDisplayDate, formatFullDate, getTodayUAEDateString, getYesterdayUAEDateString } from '../utils/date';
import { PrintService } from '../services/printService';
import { ExcelExportService } from '../services/excelExport';
import { WhatsAppShareModal } from '../components/WhatsAppShareModal';
import { POSSettingsModal } from '../components/POSSettingsModal';
import { PendingInvoiceItem } from '../components/PendingInvoiceTiles';
import { DeleteClosingModal } from '../components/DeleteClosingModal';
import { PasswordPromptModal } from '../components/PasswordPromptModal';
import { DigitFlip } from '../components/common/DigitFlip';
import { NumberTicker } from '../components/common/NumberTicker';
import { AnimatedLockIcon } from '../components/common/AnimatedLockIcon';
import { TiltCard } from '../components/common/TiltCard';
import { PositiveVarianceSparkles } from '../components/common/PositiveVarianceSparkles';
import {
  Settings,
  Lock,
  Cloud,
  Calendar,
  Building2,
  User,
  Sun,
  Moon,
  LogOut,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Share2,
  FileSpreadsheet,
  History,
  BarChart3,
  CreditCard,
  PlusCircle,
  CheckSquare,
  ListOrdered,
  ArrowDownLeft,
  Percent,
  Coins,
  ShoppingBag,
  Receipt,
  Smartphone,
  ChevronDown,
  X,
  ShieldCheck,
  Edit3,
  Pencil,
  Trash2,
  Columns,
  Layers,
  Palmtree,
  CalendarOff,
  Sparkles,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import { storageService } from '../services/storage';
import { Branch } from '../types';

interface DashboardPageProps {
  onNavigate: (page: PageId, tab?: string) => void;
  onExitPOS?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onLockSession?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  onExitPOS,
  darkMode = false,
  onToggleDarkMode,
  onLockSession
}) => {
  const {
    currentClosing,
    selectedBranch,
    settings,
    closings,
    currentDate,
    setCurrentDate,
    currentUser,
    users,
    login,
    logout,
    cloudStatus,
    syncWithCloud,
    isCloudActive,
    isStatementStarted,
    isDayTemporarilyLocked,
    handleStartClosingClick,
    openClosingWizard,
    openResumeClosingModal,
    lockDayTemporarily,
    setWizardStep,
    branches,
    selectedBranchId,
    setSelectedBranchId,
    unlockDayForEditing,
    refreshData,
    isCurrentDateHoliday,
    markDateAsHoliday,
    unmarkHoliday,
    uaeHolidays
  } = useApp();

  // View Mode: Single Branch vs Multi-Branch (M7 vs M6)
  const [viewMode, setViewMode] = useState<'SINGLE' | 'MULTI_BRANCH'>('SINGLE');

  // Modals state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [switchUsername, setSwitchUsername] = useState('');
  const [switchPassword, setSwitchPassword] = useState('');
  const [switchError, setSwitchError] = useState<string | null>(null);

  // Holiday Modal State
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [customHolidayName, setCustomHolidayName] = useState(
    isCurrentDateHoliday?.holiday?.name || 'UAE Public Holiday'
  );
  const [customHolidayType, setCustomHolidayType] = useState<'PUBLIC_HOLIDAY' | 'MAINTENANCE' | 'OFF_DAY'>('PUBLIC_HOLIDAY');
  const [showHolidayPasswordModal, setShowHolidayPasswordModal] = useState(false);

  // Closed Day Edit & Delete Modals State
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Sync state
  const [isSyncing, setIsSyncing] = useState(false);
  const handleQuickSync = async () => {
    setIsSyncing(true);
    try {
      await syncWithCloud();
    } finally {
      setIsSyncing(false);
    }
  };

  // Print Spooling & Excel Eject Animation States
  const [isPrinting, setIsPrinting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handlePrintStatement = () => {
    if (!currentClosing) return;
    setIsPrinting(true);
    setTimeout(() => {
      PrintService.printDailyClosing(currentClosing, selectedBranch, settings);
      setIsPrinting(false);
    }, 850);
  };

  const handleExportExcel = async () => {
    if (!currentClosing) return;
    setIsExporting(true);
    try {
      await ExcelExportService.exportDailyClosing(currentClosing, selectedBranch, settings);
    } finally {
      setTimeout(() => {
        setIsExporting(false);
      }, 1600);
    }
  };

  // Helper to query all open pending invoices across statements
  const allOpenPendingInvoices = useMemo((): PendingInvoiceItem[] => {
    const results: PendingInvoiceItem[] = [];

    (currentClosing?.pending_customer_entries || []).forEach(p => {
      const cust = String(p.customer || '').trim();
      const pAmt = Number(p.amount || 0);
      if (pAmt > 0.001) {
        const settledCash = (currentClosing?.pending_settled_entries || [])
          .filter(
            s =>
              s.pending_entry_id === p.id ||
              (String(s.invoice_no || '') === String(p.invoice_no || '') &&
                String(s.customer || '').toLowerCase() === cust.toLowerCase())
          )
          .reduce((sum, s) => sum + Number(s.amount || 0), 0);

        const settledAdv = (currentClosing?.cash_advance_settled_entries || [])
          .filter(
            s =>
              String(s.invoice_no || '') === String(p.invoice_no || '') &&
              String(s.customer || '').toLowerCase() === cust.toLowerCase()
          )
          .reduce((sum, s) => sum + Number(s.amount || 0), 0);

        const totalSettled = settledCash + settledAdv;

        results.push({
          id: p.id,
          date: p.date || currentDate,
          invoice_no: p.invoice_no || 'N/A',
          customer: cust,
          salesman: p.salesman || '',
          notes: p.notes,
          amount: pAmt + totalSettled,
          settledSoFar: totalSettled,
          remainingAmount: pAmt
        });
      }
    });

    closings.forEach(c => {
      if (c.id === currentClosing?.id) return;
      (c.pending_customer_entries || []).forEach(p => {
        const cust = String(p.customer || '').trim();
        const pAmt = Number(p.amount || 0);
        if (pAmt > 0.001 && !results.some(r => String(r.invoice_no) === String(p.invoice_no))) {
          const settledCash = (currentClosing?.pending_settled_entries || [])
            .filter(
              s =>
                String(s.invoice_no || '') === String(p.invoice_no || '') &&
                String(s.customer || '').toLowerCase() === cust.toLowerCase()
            )
            .reduce((sum, s) => sum + Number(s.amount || 0), 0);

          const settledAdv = (currentClosing?.cash_advance_settled_entries || [])
            .filter(
              s =>
                String(s.invoice_no || '') === String(p.invoice_no || '') &&
                String(s.customer || '').toLowerCase() === cust.toLowerCase()
            )
            .reduce((sum, s) => sum + Number(s.amount || 0), 0);

          const totalSettled = settledCash + settledAdv;
          const rem = Math.max(0, pAmt - totalSettled);
          if (rem > 0.001) {
            results.push({
              id: p.id,
              date: p.date || c.date,
              invoice_no: p.invoice_no || 'N/A',
              customer: cust,
              salesman: p.salesman || '',
              notes: p.notes,
              amount: pAmt,
              settledSoFar: totalSettled,
              remainingAmount: rem
            });
          }
        }
      });
    });

    return results;
  }, [currentClosing, closings, currentDate]);

  // --- 8 REPORT KPI TILES METRICS ---

  // Tile 1: Today Cash Sale
  const todayCashSale = currentClosing?.cash_sales || 0;

  // Tile 2: Yesterday Cash Sale
  const yesterdayClosing = useMemo(() => {
    return closings
      .filter(c => c.branch_id === selectedBranch.id && c.date < currentDate)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [closings, selectedBranch.id, currentDate]);
  const yesterdayCashSale = yesterdayClosing?.cash_sales || 0;

  // Tile 3: This Month Cash Sale
  const thisMonthCashSale = useMemo(() => {
    const monthPrefix = currentDate.substring(0, 7);
    let sum = 0;
    closings.forEach(c => {
      if (c.branch_id === selectedBranch.id && c.date.startsWith(monthPrefix) && c.id !== currentClosing?.id) {
        sum += c.cash_sales || 0;
      }
    });
    if (currentClosing?.date?.startsWith(monthPrefix)) {
      sum += currentClosing.cash_sales || 0;
    }
    return sum;
  }, [closings, currentClosing, selectedBranch.id, currentDate]);

  // Tile 4: % Cash Sales Achieved from Target
  const monthlyTarget = settings.business.monthly_target || 100000;
  const targetAchievedPct = useMemo(() => {
    if (monthlyTarget <= 0) return '0%';
    const pct = (thisMonthCashSale / monthlyTarget) * 100;
    return `${pct.toFixed(1)}%`;
  }, [thisMonthCashSale, monthlyTarget]);

  // Tile 5: Pending Amount (Total outstanding customer credit)
  const totalPendingAmount = useMemo(() => {
    return allOpenPendingInvoices.reduce((sum, inv) => sum + inv.remainingAmount, 0);
  }, [allOpenPendingInvoices]);

  // Tile 6: Top Pending Customer
  const topPendingCustomer = useMemo(() => {
    const custMap = new Map<string, number>();
    allOpenPendingInvoices.forEach(inv => {
      const c = inv.customer.trim();
      if (!c) return;
      custMap.set(c, (custMap.get(c) || 0) + inv.remainingAmount);
    });
    let topName = 'None';
    let topAmt = 0;
    custMap.forEach((amt, name) => {
      if (amt > topAmt) {
        topAmt = amt;
        topName = name;
      }
    });
    return { name: topName, amount: topAmt };
  }, [allOpenPendingInvoices]);

  // Tile 7: Top Pending Salesman
  const topPendingSalesman = useMemo(() => {
    const salesMap = new Map<string, number>();
    allOpenPendingInvoices.forEach(inv => {
      const s = (inv.salesman || '').trim();
      if (!s) return;
      salesMap.set(s, (salesMap.get(s) || 0) + inv.remainingAmount);
    });
    let topName = 'None';
    let topAmt = 0;
    salesMap.forEach((amt, name) => {
      if (amt > topAmt) {
        topAmt = amt;
        topName = name;
      }
    });
    return { name: topName, amount: topAmt };
  }, [allOpenPendingInvoices]);

  // Tile 8: Today Short / Excess Variance
  const todayVariance = currentClosing?.variation || 0;
  const isShort = (currentClosing?.financial_status === 'SHORT') || todayVariance < -0.005;
  const isExcess = (currentClosing?.financial_status === 'EXCESS') || todayVariance > 0.005;

  // Jump to specific step in wizard
  const handleJumpToStep = (stepNumber: number) => {
    setWizardStep(stepNumber);
    openClosingWizard();
  };

  // Big Button Handler
  const handlePrimaryBigClick = () => {
    if (currentClosing?.status === 'CLOSED') {
      setWizardStep(16);
      openClosingWizard();
    } else if (isDayTemporarilyLocked) {
      openResumeClosingModal();
    } else if (isStatementStarted) {
      openClosingWizard();
    } else {
      handleStartClosingClick();
    }
  };

  // Small Lock/Resume Button inside Big Button
  const handleSmallLockResumeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDayTemporarilyLocked) {
      openResumeClosingModal();
    } else if (isStatementStarted && currentClosing?.status !== 'CLOSED') {
      lockDayTemporarily(currentClosing.wizard_step || 1);
    } else {
      handleStartClosingClick();
    }
  };

  const isClosed = currentClosing?.status === 'CLOSED';
  const logoUrl = settings.company_logo || settings.business.logo;

  // Identify Branch M7 and Branch M6 for Multi-Branch Live Comparison
  const branchM7 = useMemo(() => {
    return branches.find(b => b.code?.toUpperCase() === 'M7' || b.id.includes('m7')) || branches[0];
  }, [branches]);

  const branchM6 = useMemo(() => {
    return branches.find(b => b.code?.toUpperCase() === 'M6' || b.id.includes('m6')) || branches[1] || branches[0];
  }, [branches]);

  const getBranchClosing = (b?: Branch) => {
    if (!b) return null;
    if (b.id === selectedBranchId && currentClosing) return currentClosing;
    const existing = closings.find(c => c.branch_id === b.id && c.date === currentDate);
    if (existing) return existing;
    return storageService.getOrCreateDraftClosing(currentDate, b.id);
  };

  const closingM7 = useMemo(() => getBranchClosing(branchM7), [branchM7, selectedBranchId, currentClosing, closings, currentDate]);
  const closingM6 = useMemo(() => getBranchClosing(branchM6), [branchM6, selectedBranchId, currentClosing, closings, currentDate]);

  // Consolidated Company Totals
  const companyTotals = useMemo(() => {
    const netM7 = closingM7?.net_sales || 0;
    const netM6 = closingM6?.net_sales || 0;
    const vatM7 = closingM7?.vat_amount || 0;
    const vatM6 = closingM6?.vat_amount || 0;
    const outflowsM7 = closingM7?.sub_total_1 || 0;
    const outflowsM6 = closingM6?.sub_total_1 || 0;
    const drawerM7 = closingM7?.drawer_cash_total || 0;
    const drawerM6 = closingM6?.drawer_cash_total || 0;
    const varM7 = closingM7?.variation || 0;
    const varM6 = closingM6?.variation || 0;

    return {
      combinedNetSales: netM7 + netM6,
      combinedVAT: vatM7 + vatM6,
      combinedOutflows: outflowsM7 + outflowsM6,
      combinedDrawerCash: drawerM7 + drawerM6,
      combinedVariation: varM7 + varM6
    };
  }, [closingM7, closingM6]);

  const getBranchLifecycleStatus = (closing: any) => {
    if (closing?.is_holiday) {
      return {
        label: 'Official Holiday (Zero Sales)',
        color: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
        dot: 'bg-sky-500',
        detail: closing.holiday_name || 'Public Holiday'
      };
    }
    if (closing?.status === 'CLOSED') {
      return {
        label: 'Closed & Verified',
        color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        dot: 'bg-emerald-500',
        detail: `Verified by ${closing.closed_by || 'Supervisor'}`
      };
    }
    if (closing?.is_temporarily_locked) {
      return {
        label: 'Temporarily Locked',
        color: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        dot: 'bg-amber-500',
        detail: 'Idle / Waiting for supervisor'
      };
    }
    if (closing?.is_started) {
      return {
        label: `In Progress (Step ${closing.wizard_step || 1} of 16)`,
        color: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
        dot: 'bg-blue-500 animate-pulse',
        detail: `Cashier: ${closing.started_by || 'Cashier'}`
      };
    }
    return {
      label: 'Not Started',
      color: 'bg-black/5 dark:bg-white/5 text-apple-gray-600 dark:text-apple-gray-400 border-black/10 dark:border-white/10',
      dot: 'bg-apple-gray-400',
      detail: 'Draft ready to begin'
    };
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f7f9] dark:bg-[#000000] text-apple-gray-900 dark:text-apple-gray-100 flex flex-col font-sans transition-colors duration-200 select-none pb-6">
      {/* ================= POS TOP BAR ================= */}
      <header className="w-full bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-2xl border-b border-black/[0.06] dark:border-white/[0.08] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 sticky top-0 z-40 shadow-sm">
        {/* Left: Brand Logo & Title */}
        <div className="flex items-center gap-3 min-w-0">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Logo"
              className="w-10 h-10 rounded-xl object-contain bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 p-0.5 shadow-sm shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-apple-blue flex items-center justify-center text-white font-black text-base shadow-sm shrink-0">
              M
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-apple-gray-900 dark:text-white truncate">
                SALES CLOSING PRO
              </h1>
              <span className="hidden md:inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue">
                POS TERMINAL
              </span>
            </div>
            <div className="text-[11px] text-apple-gray-500 font-semibold truncate flex items-center gap-2">
              <span>{settings.business.name}</span>
              <span>•</span>
              <span className="font-bold text-apple-blue">{selectedBranch.name}</span>
            </div>
          </div>
        </div>

        {/* Center: Opening Cash Display Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
            Opening Cash:
          </span>
          <span className="font-mono font-black text-sm text-apple-blue">
            {formatAED(currentClosing?.opening_cash || 0)}
          </span>
          <button
            type="button"
            onClick={() => handleJumpToStep(2)}
            className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue transition-colors"
            title="Edit Opening Cash in Step 2"
          >
            <Edit3 size={12} />
          </button>
        </div>

        {/* Right: 8 Clean Symbol Icons as requested */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* 1. Settings Symbol (Gear) */}
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="w-9 h-9 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 flex items-center justify-center transition-all active:scale-95 shadow-sm"
            title="Settings (Logo upload, monthly targets, business profile)"
          >
            <Settings size={17} />
          </button>

          {/* 2. Lock Symbol (Logout / Lock Session) */}
          <button
            type="button"
            onClick={() => {
              if (onLockSession) {
                onLockSession();
              } else {
                logout();
              }
            }}
            className="w-9 h-9 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-rose-500/10 text-apple-gray-700 dark:text-apple-gray-300 hover:text-rose-500 flex items-center justify-center transition-all active:scale-95 shadow-sm"
            title="Lock Session / Logout"
          >
            <Lock size={16} />
          </button>

          {/* 3. Sync Symbol (Cloud with live dot) */}
          <button
            type="button"
            onClick={handleQuickSync}
            disabled={isSyncing}
            className="relative w-9 h-9 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 flex items-center justify-center transition-all active:scale-95 shadow-sm disabled:opacity-50"
            title={`Cloud Sync (${cloudStatus}) — Click to sync now`}
          >
            <Cloud size={17} className={isSyncing ? 'animate-spin text-apple-blue' : ''} />
            <span
              className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                cloudStatus === 'connected'
                  ? 'bg-emerald-500 ring-2 ring-emerald-400/40 animate-pulse'
                  : cloudStatus === 'syncing'
                  ? 'bg-amber-500 animate-ping'
                  : 'bg-apple-gray-400'
              }`}
            />
          </button>

          {/* 4. Date Symbol (Calendar + Change Option) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="h-9 px-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 shadow-sm font-mono"
              title="Change Date"
            >
              <Calendar size={15} className="text-apple-blue shrink-0" />
              <span className="hidden sm:inline">{formatDisplayDate(currentDate)}</span>
              <ChevronDown size={11} className="text-apple-gray-400" />
            </button>

            {showDatePicker && (
              <div className="absolute right-0 mt-2 p-3 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-cupertino-lg border border-black/10 dark:border-white/10 z-50 space-y-2 animate-in fade-in zoom-in-95">
                <div className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
                  Select Statement Date
                </div>
                <input
                  type="date"
                  max={getTodayUAEDateString()}
                  value={currentDate}
                  onChange={e => {
                    if (e.target.value) {
                      setCurrentDate(e.target.value);
                      setShowDatePicker(false);
                    }
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-xs font-bold"
                />
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentDate(getTodayUAEDateString());
                      setShowDatePicker(false);
                    }}
                    className="flex-1 py-1 rounded-lg bg-apple-blue text-white text-[10px] font-bold"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentDate(getYesterdayUAEDateString());
                      setShowDatePicker(false);
                    }}
                    className="flex-1 py-1 rounded-lg bg-black/5 dark:bg-white/10 text-apple-gray-700 dark:text-apple-gray-300 text-[10px] font-bold"
                  >
                    Yesterday
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 5. Branch Selector Symbol (M7 / M6) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowBranchMenu(!showBranchMenu)}
              className="h-9 px-2.5 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 hover:bg-apple-blue/20 text-apple-blue flex items-center gap-1.5 text-xs font-black transition-all active:scale-95 shadow-sm"
              title="Switch Operating Branch"
            >
              <Building2 size={15} />
              <span>{selectedBranch.code || 'M'}</span>
              <ChevronDown size={11} />
            </button>

            {showBranchMenu && (
              <div className="absolute right-0 mt-2 w-48 p-2 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-cupertino-lg border border-black/10 dark:border-white/10 z-50 space-y-1 animate-in fade-in zoom-in-95">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
                  Select Branch
                </div>
                {branches.map(b => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBranchId(b.id);
                      setShowBranchMenu(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left text-xs font-bold transition-colors ${
                      b.id === selectedBranchId
                        ? 'bg-apple-blue text-white'
                        : 'hover:bg-black/5 dark:hover:bg-white/5 text-apple-gray-800 dark:text-apple-gray-200'
                    }`}
                  >
                    <span>{b.name}</span>
                    <span className="font-mono text-[10px] opacity-80">{b.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 6. User Name Badge (Account Switch Option) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="h-9 px-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 shadow-sm"
              title="User Account & Switch User"
            >
              <User size={15} className="text-apple-gray-500" />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {currentUser?.name || currentUser?.username || 'User'}
              </span>
              <ChevronDown size={11} className="text-apple-gray-400" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-64 p-3 bg-white dark:bg-[#1c1c1f] rounded-2xl shadow-cupertino-lg border border-black/10 dark:border-white/10 z-50 space-y-3 animate-in fade-in zoom-in-95">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
                    Logged In User
                  </div>
                  <div className="font-bold text-sm text-apple-gray-900 dark:text-white mt-0.5">
                    {currentUser?.name}
                  </div>
                  <div className="text-[11px] text-apple-gray-500 font-mono">
                    @{currentUser?.username} • Role: {currentUser?.role}
                  </div>
                </div>

                <div className="pt-2 border-t border-black/5 dark:border-white/5 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
                    Quick Switch Account
                  </div>
                  {switchError && (
                    <div className="text-[10px] font-bold text-rose-500 bg-rose-500/10 p-1.5 rounded-lg">
                      {switchError}
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="Username"
                    value={switchUsername}
                    onChange={e => setSwitchUsername(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-xs"
                  />
                  <input
                    type="password"
                    placeholder="Password"
                    value={switchPassword}
                    onChange={e => setSwitchPassword(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-xs"
                  />
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setSwitchError(null);
                        const res = await login(switchUsername, switchPassword);
                        if (res.success) {
                          setShowUserMenu(false);
                          setSwitchUsername('');
                          setSwitchPassword('');
                        } else {
                          setSwitchError(res.error || 'Failed to switch user');
                        }
                      }}
                      className="flex-1 h-8 rounded-lg bg-apple-blue text-white text-xs font-bold transition-all active:scale-95"
                    >
                      Switch
                    </button>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="px-2.5 h-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-500/20"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 7. Sun / Moon Symbol (Theme Toggle) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="w-9 h-9 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 flex items-center justify-center transition-all active:scale-95 shadow-sm"
            title="Toggle Light / OLED Dark Mode"
          >
            {darkMode ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
          </button>

          {/* 8. Exit Door Symbol (View Other Tables & Views) */}
          <button
            type="button"
            onClick={() => {
              if (onExitPOS) {
                onExitPOS();
              } else {
                onNavigate('daily-closing');
              }
            }}
            className="h-9 px-3 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 hover:bg-apple-blue text-apple-blue hover:text-white flex items-center gap-1.5 text-xs font-black transition-all active:scale-95 shadow-sm"
            title="Exit POS Dashboard to standard tables & pages"
          >
            <LogOut size={15} />
            <span className="hidden md:inline">Exit POS</span>
          </button>
        </div>
      </header>

      {/* ================= MAIN CONTENT LAYOUT ================= */}
      <div className="flex-1 w-full max-w-[1700px] mx-auto p-3 sm:p-5 flex flex-col lg:flex-row gap-4 sm:gap-5">
        {/* Left & Center: Shortcut Buttons & 8 Report KPI Tiles OR Multi-Branch Comparison */}
        <div className="flex-1 flex flex-col gap-4 sm:gap-5 min-w-0">
          {/* OFFICIAL HOLIDAY BANNER */}
          {currentClosing?.is_holiday ? (
            <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-cupertino-sm animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center font-bold shrink-0 shadow-sm">
                  <Palmtree size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm uppercase tracking-wide">
                      Official UAE Holiday — Zero Transactions
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-700 dark:text-sky-300 font-mono">
                      {currentClosing.holiday_name || 'Public Holiday'}
                    </span>
                  </div>
                  <p className="text-xs text-sky-700 dark:text-sky-300/80 mt-0.5">
                    Cash carry-forward continuity preserved: Opening cash ({formatAED(currentClosing.opening_cash)}) carried directly to closing cash without missing closing alerts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHolidayPasswordModal(true)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-black/30 border border-sky-300 dark:border-sky-700 text-xs font-bold hover:bg-sky-100 dark:hover:bg-black/50 transition-all text-sky-800 dark:text-sky-200 shrink-0 self-start sm:self-auto"
              >
                Unmark / Edit Holiday
              </button>
            </div>
          ) : isCurrentDateHoliday.isHoliday ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-cupertino-sm animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0 shadow-sm">
                  <CalendarOff size={20} />
                </div>
                <div>
                  <div className="font-bold text-sm flex items-center gap-2">
                    <span>UAE Public Holiday Detected:</span>
                    <span className="font-black text-amber-700 dark:text-amber-300">{isCurrentDateHoliday.holiday?.name}</span>
                  </div>
                  <p className="text-xs text-amber-700 dark:text-amber-300/80 mt-0.5">
                    Is this branch closed today? Click to officially record zero transactions with seamless cash carry-forward.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHolidayPasswordModal(true)}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-sm shrink-0 self-start sm:self-auto active:scale-95 transition-all"
              >
                Mark as Official Holiday
              </button>
            </div>
          ) : null}

          {/* CONDITIONAL CONTENT: MULTI-BRANCH COMPARISON OR SINGLE BRANCH */}
          {viewMode === 'MULTI_BRANCH' ? (
            <div className="space-y-4 animate-in fade-in">
              {/* TOP CONSOLIDATED COMPANY KPI HEADER */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-apple-gray-900 via-slate-900 to-black text-white shadow-cupertino border border-black/20 dark:border-white/10 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <div className="text-[10px] uppercase font-bold tracking-widest text-apple-gray-400">
                      Consolidated Corporate Performance
                    </div>
                    <h3 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                      <span>{settings.business.name}</span>
                      <span className="text-white/40">•</span>
                      <span>Combined Closing ({formatDisplayDate(currentDate)})</span>
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      M7 + M6 Dual Active Consolidation
                    </span>
                  </div>
                </div>

                {/* 4 Consolidated Company Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] uppercase font-bold text-white/60">Combined Net Sales</div>
                    <div className="text-xl sm:text-2xl font-black font-mono mt-0.5 text-white">
                      {formatAED(companyTotals.combinedNetSales)}
                    </div>
                    <div className="text-[10px] text-white/50">M7 + M6 Invoiced Net</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] uppercase font-bold text-white/60">Total 5% Output VAT</div>
                    <div className="text-xl sm:text-2xl font-black font-mono mt-0.5 text-cyan-300">
                      {formatAED(companyTotals.combinedVAT)}
                    </div>
                    <div className="text-[10px] text-white/50">FTA Tax Liability</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] uppercase font-bold text-white/60">Combined Outflows</div>
                    <div className="text-xl sm:text-2xl font-black font-mono mt-0.5 text-rose-300">
                      {formatAED(companyTotals.combinedOutflows)}
                    </div>
                    <div className="text-[10px] text-white/50">Purchases & Expenses</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] uppercase font-bold text-white/60">Combined Drawer Cash</div>
                    <div className="text-xl sm:text-2xl font-black font-mono mt-0.5 text-emerald-300">
                      {formatAED(companyTotals.combinedDrawerCash)}
                    </div>
                    <div className="text-[10px] text-white/50">Physical Cash Count</div>
                  </div>
                </div>
              </div>

              {/* DUAL-COLUMN LIVE VIEW: M7 (LEFT) VS M6 (RIGHT) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* COLUMN 1: BRANCH M7 */}
                {(() => {
                  const b = branchM7;
                  const c = closingM7;
                  const isSel = b.id === selectedBranchId;
                  const st = getBranchLifecycleStatus(c);
                  const isBrShort = c?.financial_status === 'SHORT' || (c?.variation || 0) < -0.005;
                  const isBrExcess = c?.financial_status === 'EXCESS' || (c?.variation || 0) > 0.005;

                  return (
                    <div className={`rounded-[24px] p-5 border transition-all flex flex-col justify-between gap-4 ${
                      isSel
                        ? 'bg-white dark:bg-[#161618] border-apple-blue shadow-cupertino-md ring-2 ring-apple-blue/20'
                        : 'bg-white/80 dark:bg-[#141416] border-black/[0.08] dark:border-white/[0.08] shadow-cupertino'
                    }`}>
                      <div>
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-2xl bg-[#5b36c2] text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">
                              {b.code || 'M7'}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h3 className="font-black text-base text-apple-gray-900 dark:text-white">
                                  {b.name}
                                </h3>
                                {isSel && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-apple-blue/15 text-apple-blue">
                                    Current
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-apple-gray-500 font-medium">
                                {b.address || 'Industrial Area, Sharjah'}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border ${st.color}`}>
                              <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                              <span>{st.label}</span>
                            </span>
                            <div className="text-[10px] text-apple-gray-400 mt-0.5 font-semibold">
                              {st.detail}
                            </div>
                          </div>
                        </div>

                        {/* KPIs */}
                        <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              Opening Cash
                            </span>
                            <div className="text-lg font-black font-mono text-apple-gray-900 dark:text-white mt-0.5">
                              {formatAED(c?.opening_cash || 0)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              Cash Sales Inflow
                            </span>
                            <div className="text-lg font-black font-mono text-apple-blue mt-0.5">
                              {formatAED(c?.cash_sales || 0)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              Net Sales
                            </span>
                            <div className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {formatAED(c?.net_sales || 0)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              5% VAT Output
                            </span>
                            <div className="text-lg font-black font-mono text-cyan-600 dark:text-cyan-400 mt-0.5">
                              {formatAED(c?.vat_amount || 0)}
                            </div>
                          </div>
                        </div>

                        {/* Outflows Breakdown */}
                        <div className="mt-3 p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06] space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold uppercase tracking-wider text-apple-gray-400 text-[10px]">
                              Total Outflows
                            </span>
                            <span className="font-mono font-bold text-rose-500">
                              {formatAED(c?.sub_total_1 || 0)}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] pt-1 border-t border-black/[0.04] dark:border-white/[0.04]">
                            <div>
                              <span className="text-apple-gray-400 block">Purchases</span>
                              <span className="font-mono font-bold">{formatAED(c?.purchases || 0)}</span>
                            </div>
                            <div>
                              <span className="text-apple-gray-400 block">Shop Exp</span>
                              <span className="font-mono font-bold">{formatAED(c?.other_expenses || 0)}</span>
                            </div>
                            <div>
                              <span className="text-apple-gray-400 block">Bank Trans</span>
                              <span className="font-mono font-bold">{formatAED(c?.bank_transfer || 0)}</span>
                            </div>
                            <div>
                              <span className="text-apple-gray-400 block">Card POS</span>
                              <span className="font-mono font-bold">{formatAED(c?.card_payments_total || 0)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Drawer Cash & Variance */}
                        <div className={`mt-3 p-3.5 rounded-xl border ${
                          isBrShort
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
                            : isBrExcess
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                        }`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-[10px] uppercase font-bold tracking-wider opacity-70 block">
                                Drawer Cash Count
                              </span>
                              <div className="text-xl font-black font-mono">
                                {formatAED(c?.drawer_cash_total || 0)}
                              </div>
                            </div>
                            <div className="text-right">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isBrShort ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                              }`}>
                                {isBrShort ? 'SHORT' : isBrExcess ? 'EXCESS' : 'BALANCED'}
                              </span>
                              <div className="text-xs font-mono font-bold mt-1">
                                Variance: {(c?.variation ?? 0) >= 0 ? '+' : '-'}{formatAED(Math.abs(c?.variation ?? 0))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 pt-2 border-t border-black/[0.04] dark:border-white/[0.06]">
                        {!isSel && (
                          <button
                            type="button"
                            onClick={() => setSelectedBranchId(b.id)}
                            className="flex-1 h-9 px-3 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                          >
                            <Building2 size={13} />
                            <span>Switch to M7</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSel) setSelectedBranchId(b.id);
                            if (c?.status === 'CLOSED') {
                              setWizardStep(16);
                              openClosingWizard();
                            } else if (c?.is_temporarily_locked) {
                              openResumeClosingModal();
                            } else if (c?.is_started) {
                              openClosingWizard();
                            } else {
                              handleStartClosingClick();
                            }
                          }}
                          className={`h-9 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 ${
                            isSel
                              ? 'flex-1 bg-apple-blue text-white hover:bg-apple-blue-hover'
                              : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-apple-gray-800 dark:text-apple-200'
                          }`}
                        >
                          <Play size={12} className="fill-current" />
                          <span>
                            {c?.status === 'CLOSED'
                              ? 'View Closed'
                              : c?.is_temporarily_locked
                              ? 'Resume'
                              : c?.is_started
                              ? `Step ${c?.wizard_step || 1}`
                              : 'Start M7'}
                          </span>
                        </button>
                        {c && (
                          <button
                            type="button"
                            onClick={() => PrintService.printDailyClosing(c, b, settings)}
                            className="h-9 px-3 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 text-apple-gray-700 dark:text-apple-300 flex items-center justify-center transition-all active:scale-95"
                            title={`Print ${b.name} Statement`}
                          >
                            <Printer size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* COLUMN 2: BRANCH M6 */}
                {(() => {
                  const b = branchM6;
                  const c = closingM6;
                  const isSel = b.id === selectedBranchId;
                  const st = getBranchLifecycleStatus(c);
                  const isBrShort = c?.financial_status === 'SHORT' || (c?.variation || 0) < -0.005;
                  const isBrExcess = c?.financial_status === 'EXCESS' || (c?.variation || 0) > 0.005;

                  return (
                    <div className={`rounded-[24px] p-5 border transition-all flex flex-col justify-between gap-4 ${
                      isSel
                        ? 'bg-white dark:bg-[#161618] border-apple-blue shadow-cupertino-md ring-2 ring-apple-blue/20'
                        : 'bg-white/80 dark:bg-[#141416] border-black/[0.08] dark:border-white/[0.08] shadow-cupertino'
                    }`}>
                      <div>
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-2xl bg-[#0071e3] text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">
                              {b.code || 'M6'}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h3 className="font-black text-base text-apple-gray-900 dark:text-white">
                                  {b.name}
                                </h3>
                                {isSel && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-apple-blue/15 text-apple-blue">
                                    Current
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-apple-gray-500 font-medium">
                                {b.address || 'Industrial Area, Sharjah'}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border ${st.color}`}>
                              <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                              <span>{st.label}</span>
                            </span>
                            <div className="text-[10px] text-apple-gray-400 mt-0.5 font-semibold">
                              {st.detail}
                            </div>
                          </div>
                        </div>

                        {/* KPIs */}
                        <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              Opening Cash
                            </span>
                            <div className="text-lg font-black font-mono text-apple-gray-900 dark:text-white mt-0.5">
                              {formatAED(c?.opening_cash || 0)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              Cash Sales Inflow
                            </span>
                            <div className="text-lg font-black font-mono text-apple-blue mt-0.5">
                              {formatAED(c?.cash_sales || 0)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              Net Sales
                            </span>
                            <div className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {formatAED(c?.net_sales || 0)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-apple-gray-400 block">
                              5% VAT Output
                            </span>
                            <div className="text-lg font-black font-mono text-cyan-600 dark:text-cyan-400 mt-0.5">
                              {formatAED(c?.vat_amount || 0)}
                            </div>
                          </div>
                        </div>

                        {/* Outflows Breakdown */}
                        <div className="mt-3 p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06] space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold uppercase tracking-wider text-apple-gray-400 text-[10px]">
                              Total Outflows
                            </span>
                            <span className="font-mono font-bold text-rose-500">
                              {formatAED(c?.sub_total_1 || 0)}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] pt-1 border-t border-black/[0.04] dark:border-white/[0.04]">
                            <div>
                              <span className="text-apple-gray-400 block">Purchases</span>
                              <span className="font-mono font-bold">{formatAED(c?.purchases || 0)}</span>
                            </div>
                            <div>
                              <span className="text-apple-gray-400 block">Shop Exp</span>
                              <span className="font-mono font-bold">{formatAED(c?.other_expenses || 0)}</span>
                            </div>
                            <div>
                              <span className="text-apple-gray-400 block">Bank Trans</span>
                              <span className="font-mono font-bold">{formatAED(c?.bank_transfer || 0)}</span>
                            </div>
                            <div>
                              <span className="text-apple-gray-400 block">POS Cards</span>
                              <span className="font-mono font-bold">{formatAED(c?.card_payments_total || 0)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Drawer Cash & Variance */}
                        <div className={`mt-3 p-3.5 rounded-xl border ${
                          isBrShort
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
                            : isBrExcess
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                        }`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-[10px] uppercase font-bold tracking-wider opacity-70 block">
                                Drawer Cash Count
                              </span>
                              <div className="text-xl font-black font-mono">
                                {formatAED(c?.drawer_cash_total || 0)}
                              </div>
                            </div>
                            <div className="text-right">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                isBrShort ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                              }`}>
                                {isBrShort ? 'SHORT' : isBrExcess ? 'EXCESS' : 'BALANCED'}
                              </span>
                              <div className="text-xs font-mono font-bold mt-1">
                                Variance: {(c?.variation ?? 0) >= 0 ? '+' : '-'}{formatAED(Math.abs(c?.variation ?? 0))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 pt-2 border-t border-black/[0.04] dark:border-white/[0.06]">
                        {!isSel && (
                          <button
                            type="button"
                            onClick={() => setSelectedBranchId(b.id)}
                            className="flex-1 h-9 px-3 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                          >
                            <Building2 size={13} />
                            <span>Switch to M6</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSel) setSelectedBranchId(b.id);
                            if (c?.status === 'CLOSED') {
                              setWizardStep(16);
                              openClosingWizard();
                            } else if (c?.is_temporarily_locked) {
                              openResumeClosingModal();
                            } else if (c?.is_started) {
                              openClosingWizard();
                            } else {
                              handleStartClosingClick();
                            }
                          }}
                          className={`h-9 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 ${
                            isSel
                              ? 'flex-1 bg-apple-blue text-white hover:bg-apple-blue-hover'
                              : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-apple-gray-800 dark:text-apple-200'
                          }`}
                        >
                          <Play size={12} className="fill-current" />
                          <span>
                            {c?.status === 'CLOSED'
                              ? 'View Closed'
                              : c?.is_temporarily_locked
                              ? 'Resume'
                              : c?.is_started
                              ? `Step ${c?.wizard_step || 1}`
                              : 'Start M6'}
                          </span>
                        </button>
                        {c && (
                          <button
                            type="button"
                            onClick={() => PrintService.printDailyClosing(c, b, settings)}
                            className="h-9 px-3 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 text-apple-gray-700 dark:text-apple-300 flex items-center justify-center transition-all active:scale-95"
                            title={`Print ${b.name} Statement`}
                          >
                            <Printer size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* DETAILED SIDE-BY-SIDE COMPARISON MATRIX TABLE */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#161618] border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-xs uppercase tracking-wider text-apple-gray-600 dark:text-apple-300">
                    M7 vs M6 Side-by-Side Accounting Breakdown
                  </h4>
                  <span className="text-[11px] text-apple-gray-400 font-semibold font-mono">
                    Date: {formatDisplayDate(currentDate)}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                      <tr>
                        <th className="py-2.5 px-3">Metric / Account</th>
                        <th className="py-2.5 px-3 text-right font-mono text-purple-600 dark:text-purple-400">
                          {branchM7.name} ({branchM7.code || 'M7'})
                        </th>
                        <th className="py-2.5 px-3 text-right font-mono text-apple-blue">
                          {branchM6.name} ({branchM6.code || 'M6'})
                        </th>
                        <th className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          Combined Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06] font-mono">
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">Opening Float</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.opening_cash || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.opening_cash || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold text-apple-gray-900 dark:text-white">
                          {formatAED((closingM7?.opening_cash || 0) + (closingM6?.opening_cash || 0))}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">Cash Sales</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.cash_sales || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.cash_sales || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold text-apple-blue">
                          {formatAED((closingM7?.cash_sales || 0) + (closingM6?.cash_sales || 0))}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">Net Sales (Excl. VAT)</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.net_sales || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.net_sales || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {formatAED(companyTotals.combinedNetSales)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">5% Output VAT</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.vat_amount || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.vat_amount || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold text-cyan-600 dark:text-cyan-400">
                          {formatAED(companyTotals.combinedVAT)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">Supplier Purchases</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.purchases || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.purchases || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold text-rose-500">
                          {formatAED((closingM7?.purchases || 0) + (closingM6?.purchases || 0))}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">Petty & Shop Expenses</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.other_expenses || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.other_expenses || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold text-rose-500">
                          {formatAED((closingM7?.other_expenses || 0) + (closingM6?.other_expenses || 0))}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-sans font-semibold">Card POS Receipts</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM7?.card_payments_total || 0)}</td>
                        <td className="py-2 px-3 text-right">{formatAED(closingM6?.card_payments_total || 0)}</td>
                        <td className="py-2 px-3 text-right font-bold">
                          {formatAED((closingM7?.card_payments_total || 0) + (closingM6?.card_payments_total || 0))}
                        </td>
                      </tr>
                      <tr className="bg-black/[0.02] dark:bg-white/[0.02] font-black">
                        <td className="py-2.5 px-3 font-sans">Physical Drawer Count</td>
                        <td className="py-2.5 px-3 text-right">{formatAED(closingM7?.drawer_cash_total || 0)}</td>
                        <td className="py-2.5 px-3 text-right">{formatAED(closingM6?.drawer_cash_total || 0)}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400">
                          {formatAED(companyTotals.combinedDrawerCash)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* SECTION 1: PRIMARY ACTION GRID (ORDERED SHORTCUT BUTTONS) */}
              <div className="space-y-3">
            {/* ROW 1: 1 BIG BUTTON ["Start Sales Closing"] (WITH NESTED [LOCK / RESUME]) */}
            <div
              onClick={handlePrimaryBigClick}
              className={`w-full h-16 sm:h-20 rounded-[22px] px-5 sm:px-6 flex items-center justify-between cursor-pointer transition-all shadow-cupertino-md hover:shadow-cupertino-lg active:scale-[0.99] border select-none group ${
                isClosed
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white border-emerald-500/30'
                  : isDayTemporarilyLocked
                  ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white border-amber-500/30'
                  : isStatementStarted
                  ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white border-blue-500/30'
                  : 'bg-gradient-to-r from-[#0071e3] to-[#005bb5] text-white border-blue-400/30'
              }`}
            >
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                  {isClosed ? (
                    <AnimatedLockIcon size={26} isLocked={true} triggerSnap={true} className="text-white" />
                  ) : isDayTemporarilyLocked ? (
                    <RotateCcw size={24} className="text-white animate-spin-slow" />
                  ) : (
                    <Play size={24} className="text-white fill-current translate-x-0.5" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-[11px] sm:text-xs uppercase font-extrabold tracking-wider opacity-85">
                    {isClosed
                      ? 'OFFICIALLY CLOSED & RECONCILED'
                      : isDayTemporarilyLocked
                      ? 'SESSION TEMPORARILY LOCKED'
                      : isStatementStarted
                      ? 'WORKFLOW IN PROGRESS'
                      : 'DAILY RECONCILIATION WORKFLOW'}
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black tracking-tight truncate">
                    {isClosed
                      ? 'View Day Closing Statement (Closed)'
                      : isDayTemporarilyLocked
                      ? 'Resume Sales Closing'
                      : isStatementStarted
                      ? `Continue Sales Closing (Step ${currentClosing?.wizard_step || 1} of 16)`
                      : 'Start Sales Closing'}
                  </h2>
                </div>
              </div>

              {/* Nested Small Action Buttons (Edit & Delete on Closed, or Lock / Resume) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {isClosed && (
                  <div className="flex items-center gap-1 sm:gap-1.5" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockError(null);
                        setUnlockPassword('');
                        setShowUnlockModal(true);
                      }}
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 hover:bg-white/35 backdrop-blur-md text-white flex items-center justify-center transition-all shadow-sm active:scale-95 border border-white/20"
                      title="Unlock statement for editing (Password required)"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-500/40 hover:bg-rose-600/70 backdrop-blur-md text-white flex items-center justify-center transition-all shadow-sm active:scale-95 border border-white/20"
                      title="Permanently Delete statement (High Security Admin Only)"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSmallLockResumeClick}
                  className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs sm:text-sm font-black flex items-center gap-1.5 transition-all shadow-sm active:scale-95 border border-white/20"
                  title={
                    isDayTemporarilyLocked
                      ? 'Click to Resume Session'
                      : isStatementStarted
                      ? 'Click to Temporarily Lock Session'
                      : 'Start Closing Workflow'
                  }
                >
                  {isDayTemporarilyLocked ? (
                    <>
                      <RotateCcw size={14} />
                      <span>Resume</span>
                    </>
                  ) : isStatementStarted && !isClosed ? (
                    <>
                      <Lock size={14} />
                      <span>Lock Day</span>
                    </>
                  ) : isClosed ? (
                    <>
                      <AnimatedLockIcon size={14} isLocked={true} className="text-white" />
                      <span>Closed</span>
                    </>
                  ) : (
                    <>
                      <Play size={14} className="fill-current" />
                      <span>Start</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ROW 2: 3 MEDIUM BUTTONS: [Add Pending Entry] [Settle Pending Invoices] [Pending List] */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {/* Button 1: Add Pending Entry */}
              <button
                type="button"
                onClick={() => handleJumpToStep(3)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-rose-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 group-hover:bg-rose-500 group-hover:text-white transition-all shadow-sm">
                  <PlusCircle size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
                    Step 3 • Credit Sale
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Pending Credit Sales Invoices
                  </div>
                </div>
              </button>

              {/* Button 2: Settle Pending Invoices */}
              <button
                type="button"
                onClick={() => handleJumpToStep(4)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-apple-blue/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-apple-blue/10 text-apple-blue flex items-center justify-center shrink-0 group-hover:bg-apple-blue group-hover:text-white transition-all shadow-sm">
                  <CheckSquare size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-apple-blue">
                    Step 4 • Customer Settlement
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Settle Pending Invoices
                  </div>
                </div>
              </button>

              {/* Button 3: Pending List */}
              <button
                type="button"
                onClick={() => onNavigate('pending-customers')}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-indigo-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0 group-hover:bg-indigo-500 group-hover:text-white transition-all shadow-sm">
                  <ListOrdered size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                    Master Register
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Pending List
                  </div>
                </div>
              </button>
            </div>

            {/* ROW 3: 3 MEDIUM BUTTONS: [Advance Received] [Discounts] [Cash Drawer] */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {/* Button 4: Advance Received */}
              <button
                type="button"
                onClick={() => handleJumpToStep(7)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-emerald-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-sm">
                  <ArrowDownLeft size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                    Step 7 • Inflow
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Advance Received
                  </div>
                </div>
              </button>

              {/* Button 5: Discounts */}
              <button
                type="button"
                onClick={() => handleJumpToStep(8)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-amber-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-all shadow-sm">
                  <Percent size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                    Step 8 • Adjustments
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Discounts & Tips
                  </div>
                </div>
              </button>

              {/* Button 6: Cash Drawer */}
              <button
                type="button"
                onClick={() => handleJumpToStep(13)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-teal-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center shrink-0 group-hover:bg-teal-500 group-hover:text-white transition-all shadow-sm">
                  <Coins size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-teal-500">
                    Step 13 • Cash Drawer Count
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Cash Drawer Count
                  </div>
                </div>
              </button>
            </div>

            {/* ROW 4: 3 MEDIUM BUTTONS: [Cash Purchase] [Shop Expense] [Card Payments] */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {/* Button 7: Cash Purchase */}
              <button
                type="button"
                onClick={() => handleJumpToStep(5)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-purple-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0 group-hover:bg-purple-500 group-hover:text-white transition-all shadow-sm">
                  <ShoppingBag size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-500">
                    Step 5 • Supplier Bills
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Cash Purchase
                  </div>
                </div>
              </button>

              {/* Button 8: Shop Expense */}
              <button
                type="button"
                onClick={() => handleJumpToStep(6)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-orange-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-all shadow-sm">
                  <Receipt size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-500">
                    Step 6 • Petty Cash
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Shop Expenses
                  </div>
                </div>
              </button>

              {/* Button 9: Card Payments */}
              <button
                type="button"
                onClick={() => handleJumpToStep(12)}
                className="h-16 sm:h-20 rounded-2xl p-4 bg-white dark:bg-[#161618] hover:border-cyan-500/50 border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all flex items-center gap-3.5 text-left active:scale-[0.98] group"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0 group-hover:bg-cyan-500 group-hover:text-white transition-all shadow-sm">
                  <CreditCard size={20} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-500">
                    Step 12 • Network/ADCB
                  </div>
                  <div className="font-black text-sm sm:text-base text-apple-gray-900 dark:text-white truncate">
                    Card Payments
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* SECTION 2: 8 REPORT KPI TILES (MODELED ON media_1790880338292.png) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black uppercase tracking-wider text-apple-gray-500">
                Key Performance Indicators & Daily Summary
              </span>
              <span className="text-[11px] text-apple-gray-400 font-semibold">
                Updated in real-time
              </span>
            </div>

            {/* 8 Tiles Grid: 2 Rows x 4 Columns with TiltCard 3D Perspective Physics */}
            <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 perspective-1000 ${isSyncing ? 'skeleton-shimmer' : ''}`}>
              {/* Tile 1: Today Cash Sale (Purple #5b36c2) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#5b36c2] to-[#45249f] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  Today Cash Sale
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
                  <DigitFlip value={todayCashSale} format={formatAED} />
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  Cash Inflow Today
                </div>
              </TiltCard>

              {/* Tile 2: Yesterday Cash Sale (Royal Blue #0260c2) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#0260c2] to-[#014896] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  Yesterday Cash Sale
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
                  <NumberTicker value={yesterdayCashSale} format={formatAED} />
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  {yesterdayClosing ? formatDisplayDate(yesterdayClosing.date) : 'Previous Statement'}
                </div>
              </TiltCard>

              {/* Tile 3: This Month Cash Sale (Sky/Cyan Blue #0082c8) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#0082c8] to-[#00669e] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  This Month Cash Sale
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
                  <NumberTicker value={thisMonthCashSale} format={formatAED} />
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  Month of {currentDate.substring(0, 7)}
                </div>
              </TiltCard>

              {/* Tile 4: % Cash Sales Achieved from Target (Emerald Green #00a86b) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#00a86b] to-[#008754] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  Target Achieved
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
                  {targetAchievedPct}
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  Target: {formatAED(monthlyTarget)}
                </div>
              </TiltCard>

              {/* Tile 5: Pending Amount (Total Outstanding Credit) (Purple #5b36c2) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#5b36c2] to-[#45249f] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  Pending Amount
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono text-rose-200">
                  <NumberTicker value={totalPendingAmount} format={formatAED} />
                </div>
                <div className="text-[10px] text-white/60 truncate">
                  {allOpenPendingInvoices.length} Open Credit Invoices
                </div>
              </TiltCard>

              {/* Tile 6: Top Pending Customer (Royal Blue #0260c2) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#0260c2] to-[#014896] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  Top Pending Customer
                </div>
                <div className="text-lg sm:text-xl font-extrabold tracking-tight truncate" title={topPendingCustomer.name}>
                  {topPendingCustomer.name}
                </div>
                <div className="text-[10px] font-mono text-white/80 font-bold truncate">
                  {topPendingCustomer.amount > 0 ? formatAED(topPendingCustomer.amount) : 'No pending balances'}
                </div>
              </TiltCard>

              {/* Tile 7: Top Pending Salesman (Sky/Cyan Blue #0082c8) */}
              <TiltCard className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#0082c8] to-[#00669e] text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px]">
                <div className="text-xs font-semibold text-white/80">
                  Top Pending Salesman
                </div>
                <div className="text-lg sm:text-xl font-extrabold tracking-tight truncate" title={topPendingSalesman.name}>
                  {topPendingSalesman.name}
                </div>
                <div className="text-[10px] font-mono text-white/80 font-bold truncate">
                  {topPendingSalesman.amount > 0 ? formatAED(topPendingSalesman.amount) : 'No pending balances'}
                </div>
              </TiltCard>

              {/* Tile 8: Today Short / Excess Variance (with Red Ambient Glow #1 & Green Sparkle #2) */}
              <PositiveVarianceSparkles active={!isShort && !isExcess && Boolean(currentClosing)} className="w-full">
                <TiltCard
                  className={`p-4 sm:p-5 rounded-2xl text-white shadow-cupertino-sm flex flex-col justify-between min-h-[105px] border ${
                    isShort
                      ? 'bg-gradient-to-br from-[#e11d48] to-[#be123c] border-rose-500 animate-red-ambient-glow'
                      : isExcess
                      ? 'bg-gradient-to-br from-[#00a86b] to-[#008754] border-emerald-400'
                      : 'bg-gradient-to-br from-[#00a86b] to-[#008754] border-emerald-300'
                  }`}
                >
                  <div className="text-xs font-semibold text-white/80">
                    Today Cash Variance
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
                    <NumberTicker
                      value={Math.abs(todayVariance)}
                      format={val => `${todayVariance >= 0 ? '+' : '-'}${formatAED(val)}`}
                    />
                  </div>
                  <div className="text-[10px] text-white/80 font-bold truncate flex items-center justify-between">
                    <span>{isShort ? 'Drawer Cash Shortage' : isExcess ? 'Drawer Cash Surplus' : 'Cash Perfectly Balanced'}</span>
                    {!isShort && !isExcess && Boolean(currentClosing) && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-white/20 text-white">0.00 Exact</span>
                    )}
                  </div>
                </TiltCard>
              </PositiveVarianceSparkles>
            </div>
          </div>
        </>
      )}
    </div>

    {/* Right: Vertical Action Strip [PRINT, SHARE, EXPORT, HISTORY, REPORTS] */}
        <div className="w-full lg:w-28 flex flex-row lg:flex-col gap-2 shrink-0 justify-between lg:justify-start">
          {/* Action 1: PRINT (Printer Spooling Icon Spin Animation #4) */}
          <button
            type="button"
            onClick={handlePrintStatement}
            disabled={isPrinting}
            className="flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl bg-white dark:bg-[#0d0d10] hover:bg-apple-blue hover:text-white border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-apple-gray-800 dark:text-apple-gray-200 btn-tactile"
            title="Print Official Closing Statement"
          >
            <Printer size={18} className={`text-apple-blue transition-colors ${isPrinting ? 'animate-printer-spin text-apple-blue' : 'group-hover:text-white'}`} />
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase">
              {isPrinting ? 'PRINTING' : 'PRINT'}
            </span>
          </button>

          {/* Action 2: SHARE */}
          <button
            type="button"
            onClick={() => setShowWhatsAppModal(true)}
            className="flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl bg-white dark:bg-[#0d0d10] hover:bg-emerald-600 hover:text-white border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-apple-gray-800 dark:text-apple-gray-200 btn-tactile"
            title="Share Statement via WhatsApp"
          >
            <Share2 size={18} className="text-emerald-500 group-hover:text-white transition-colors" />
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase">SHARE</span>
          </button>

          {/* Action 3: EXPORT (Excel Export Sheet Eject Animation #14) */}
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExporting}
            className="flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl bg-white dark:bg-[#0d0d10] hover:bg-teal-600 hover:text-white border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-apple-gray-800 dark:text-apple-gray-200 btn-tactile overflow-hidden"
            title="Download Excel Spreadsheet Report"
          >
            {isExporting ? (
              <div className="flex items-center justify-center animate-sheet-eject text-emerald-500">
                <CheckCircle2 size={18} className="text-emerald-500" />
              </div>
            ) : (
              <FileSpreadsheet size={18} className="text-teal-500 group-hover:text-white transition-colors" />
            )}
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase">
              {isExporting ? 'EXPORTED' : 'EXPORT'}
            </span>
          </button>

          {/* Action 4: HISTORY */}
          <button
            type="button"
            onClick={() => onNavigate('closing-history')}
            className="flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl bg-white dark:bg-[#0d0d10] hover:bg-indigo-600 hover:text-white border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-apple-gray-800 dark:text-apple-gray-200 btn-tactile"
            title="View Past Closing Statements History"
          >
            <History size={18} className="text-indigo-500 group-hover:text-white transition-colors" />
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase">HISTORY</span>
          </button>

          {/* Action 5: REPORTS */}
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl bg-white dark:bg-[#0d0d10] hover:bg-purple-600 hover:text-white border border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-apple-gray-800 dark:text-apple-gray-200 btn-tactile"
            title="Open Analytics & Financial Reports"
          >
            <BarChart3 size={18} className="text-purple-500 group-hover:text-white transition-colors" />
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase">REPORTS</span>
          </button>

          {/* Action 6: MULTI-BRANCH COMPARISON TOGGLE */}
          <button
            type="button"
            onClick={() => setViewMode(prev => prev === 'SINGLE' ? 'MULTI_BRANCH' : 'SINGLE')}
            className={`flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-center btn-tactile ${
              viewMode === 'MULTI_BRANCH'
                ? 'bg-cyan-600 text-white border-cyan-500 shadow-cupertino ring-2 ring-cyan-400'
                : 'bg-white dark:bg-[#0d0d10] hover:bg-cyan-600 hover:text-white border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino text-apple-gray-800 dark:text-apple-gray-200'
            }`}
            title={viewMode === 'MULTI_BRANCH' ? 'Return to Single Branch POS Dashboard' : 'View M7 vs M6 Multi-Branch Live Comparison'}
          >
            <Columns size={18} className={viewMode === 'MULTI_BRANCH' ? 'text-white' : 'text-cyan-500 group-hover:text-white transition-colors'} />
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase leading-tight">
              {viewMode === 'MULTI_BRANCH' ? 'SINGLE' : 'M7 vs M6'}
            </span>
          </button>

          {/* Action 7: MARK HOLIDAY / CLOSED (PASSWORD PROTECTED) */}
          <button
            type="button"
            onClick={() => setShowHolidayPasswordModal(true)}
            className={`flex-1 lg:flex-initial h-14 sm:h-16 lg:h-16 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center gap-1 active:scale-95 group text-center btn-tactile ${
              currentClosing?.is_holiday
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40 shadow-cupertino-sm'
                : 'bg-white dark:bg-[#0d0d10] hover:bg-amber-500 hover:text-white border-black/[0.08] dark:border-white/[0.08] shadow-cupertino-sm hover:shadow-cupertino text-apple-gray-800 dark:text-apple-gray-200'
            }`}
            title={currentClosing?.is_holiday ? 'Holiday Marked (Click with Password to Unmark/Edit)' : 'Mark Official UAE Public Holiday or Shop Closure'}
          >
            <Palmtree size={18} className={currentClosing?.is_holiday ? 'text-amber-500' : 'text-amber-500 group-hover:text-white transition-colors'} />
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase leading-tight">
              {currentClosing?.is_holiday ? 'HOLIDAY' : 'HOLIDAY'}
            </span>
          </button>
        </div>
      </div>

      {/* Holiday Action Password Verification Modal */}
      <PasswordPromptModal
        isOpen={showHolidayPasswordModal}
        title={currentClosing?.is_holiday ? "Manage UAE Holiday / Closure" : "Mark UAE Holiday / Shop Closure"}
        description="Enter your account or supervisor password to authorize marking or modifying holiday closure."
        requiredRole="any"
        confirmButtonText="Verify Password"
        confirmButtonVariant="warning"
        onSuccess={async () => {
          setShowHolidayPasswordModal(false);
          setShowHolidayModal(true);
        }}
        onCancel={() => setShowHolidayPasswordModal(false)}
      />

      {/* POS Quick Settings Modal (with Business Logo upload option) */}
      <POSSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />

      {/* WhatsApp Share Modal */}
      {currentClosing && (
        <WhatsAppShareModal
          isOpen={showWhatsAppModal}
          onClose={() => setShowWhatsAppModal(false)}
          closing={currentClosing}
          branch={selectedBranch}
          settings={settings}
        />
      )}

      {/* Unlock Closed Statement for Editing Modal */}
      {showUnlockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#1c1c1f] rounded-[24px] shadow-2xl border border-black/10 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Pencil size={18} className="text-apple-blue" />
                <h3 className="font-bold text-base text-apple-gray-900 dark:text-white">
                  Unlock Statement for Editing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUnlockModal(false)}
                className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-apple-gray-600 dark:text-apple-gray-400">
              Enter password to unlock and edit the closed statement for <strong>{formatFullDate(currentDate)}</strong> ({selectedBranch.name}).
            </p>

            {unlockError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle size={15} />
                <span>{unlockError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setUnlockError(null);
                const res = unlockDayForEditing(unlockPassword);
                if (res.success) {
                  setShowUnlockModal(false);
                  setUnlockPassword('');
                  openClosingWizard();
                } else {
                  setUnlockError(res.message);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  autoFocus
                  required
                  placeholder="Enter administrator / user password"
                  value={unlockPassword}
                  onChange={e => setUnlockPassword(e.target.value)}
                  className="w-full h-11 px-3 text-xs rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowUnlockModal(false)}
                  className="px-4 h-9 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-9 rounded-xl bg-apple-blue text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  <Pencil size={13} />
                  <span>Unlock & Edit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* High Security Delete Closing Modal */}
      {currentClosing && (
        <DeleteClosingModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          closing={currentClosing}
          branch={selectedBranch}
          onDeleted={() => {
            setShowDeleteModal(false);
            refreshData();
          }}
        />
      )}

      {/* Official UAE Holiday & Shop Closure Modal */}
      {showHolidayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#1c1c1f] rounded-[24px] shadow-2xl border border-black/10 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Palmtree size={18} className="text-sky-500" />
                <h3 className="font-bold text-base text-apple-gray-900 dark:text-white">
                  Mark Official UAE Holiday / Closure
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHolidayModal(false)}
                className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-apple-gray-600 dark:text-apple-gray-400">
              Marking <strong>{formatFullDate(currentDate)}</strong> as an official holiday will reconcile zero transactions and carry forward opening cash ({formatAED(currentClosing?.opening_cash || 0)}) directly to closing cash without raising missing closing alarms.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                markDateAsHoliday(customHolidayName.trim() || 'Official UAE Holiday', customHolidayType);
                setShowHolidayModal(false);
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                  Holiday / Reason *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UAE National Day, Eid Al Fitr, Store Renovation"
                  value={customHolidayName}
                  onChange={e => setCustomHolidayName(e.target.value)}
                  className="w-full h-11 px-3 text-xs rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10 font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block mb-1">
                  Closure Type *
                </label>
                <select
                  value={customHolidayType}
                  onChange={e => setCustomHolidayType(e.target.value as any)}
                  className="w-full h-11 px-3 text-xs rounded-cupertino-input bg-apple-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10 font-bold"
                >
                  <option value="PUBLIC_HOLIDAY">Official UAE Public Holiday</option>
                  <option value="MAINTENANCE">Scheduled Store Maintenance / Renovation</option>
                  <option value="OFF_DAY">Weekly Off / Scheduled Shop Closure</option>
                </select>
              </div>

              {/* UAE Upcoming Holidays Quick Selection */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">
                  Quick Select UAE Public Holiday:
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {uaeHolidays.map((h, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setCustomHolidayName(h.name);
                        setCustomHolidayType(h.type || 'PUBLIC_HOLIDAY');
                      }}
                      className="px-2 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] hover:bg-sky-500/10 hover:text-sky-600 text-[10px] font-bold transition-colors text-left"
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowHolidayModal(false)}
                  className="px-4 h-9 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-9 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  <Palmtree size={14} />
                  <span>Confirm Zero-Sale Holiday</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
