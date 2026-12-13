import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatAED, getVariationDisplay } from '../services/calculationEngine';
import { formatFullDate, getTodayUAEDateString } from '../utils/date';
import { PrintService } from '../services/printService';
import { PageId } from '../components/Navigation';
import { StatusBadge } from '../components/cupertino/StatusBadge';
import { GlassSurface } from '../components/cupertino/GlassSurface';
import {
  Lock,
  Unlock,
  Printer,
  Calendar,
  Building2,
  AlertCircle,
  Coins,
  UsersRound,
  ExternalLink,
  Edit3,
  Receipt,
  Scale,
  Pencil,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Info
} from 'lucide-react';

import { PasswordPromptModal } from '../components/PasswordPromptModal';
import { WhatsAppShareModal } from '../components/WhatsAppShareModal';
import { SessionLockModal } from '../components/SessionLockModal';
import { EditEntryModal, EditingEntryState } from '../components/EditEntryModal';
import { TableTab } from './StatementTablesPage';
import { MessageSquare, Sparkles, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface DailyClosingPageProps {
  onNavigate?: (page: PageId, tab?: string) => void;
}

export const DailyClosingPage: React.FC<DailyClosingPageProps> = ({ onNavigate }) => {
  const {
    currentDate,
    setCurrentDate,
    selectedBranchId,
    setSelectedBranchId,
    selectedBranch,
    branches,
    currentClosing,
    settings,
    setOpeningCash,
    setNetSales,
    setCashSales,
    setVatAmount,
    setCashTransfer,
    closeDay,
    reopenDay,
    unlockDayForEditing,
    isStatementStarted,
    startSalesClosing,
    isDayTemporarilyLocked,
    lockDayTemporarily,
    resumeSalesClosing,
    isAdmin,
    currentUser,
    openClosingWizard,
    openStartClosingModal,
    openResumeClosingModal,
    handleStartClosingClick,
    updateCashPurchase,
    removeCashPurchase,
    updateOtherExpense,
    removeOtherExpense,
    updateCashAdvanceReceived,
    removeCashAdvanceReceived,
    updateCashAdvanceSettled,
    removeCashAdvanceSettled,
    updateCashReceipt,
    removeCashReceipt,
    updateDiscount,
    removeDiscount,
    updateBankTransfer,
    removeBankTransfer,
    updateNetworkCard,
    removeNetworkCard,
    updateAdcb1Card,
    removeAdcb1Card,
    updateAdcb2Card,
    removeAdcb2Card,
    updatePendingSettled,
    removePendingSettled,
    savedCustomers,
    savedSuppliers,
    savedSalesmen
  } = useApp();

  const [editingEntry, setEditingEntry] = useState<EditingEntryState | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    PENDING_SETTLED: true
  });

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const handleSaveEdit = (table: TableTab, id: string, updatedData: any, cardMachine?: 'NETWORK' | 'ADCB1' | 'ADCB2') => {
    switch (table) {
      case 'ADV_REC':
        updateCashAdvanceReceived(id, updatedData.customer, updatedData.amount, updatedData.serial_no);
        break;
      case 'ADV_SET':
        updateCashAdvanceSettled(id, updatedData.customer, updatedData.amount, updatedData.invoice_no);
        break;
      case 'CASH_REC':
        updateCashReceipt(id, updatedData.customer, updatedData.invoice_no, updatedData.amount, updatedData.notes);
        break;
      case 'BANK_TRANSFER':
        updateBankTransfer(id, updatedData.customer, updatedData.invoice_no, updatedData.amount);
        break;
      case 'DISCOUNT':
        updateDiscount(id, updatedData.invoice_no, updatedData.customer, updatedData.salesman, updatedData.total_amount, updatedData.discount_amount);
        break;
      case 'CARDS':
        if (cardMachine === 'ADCB1') {
          updateAdcb1Card(id, updatedData.invoice_no, updatedData.approval_code, updatedData.amount);
        } else if (cardMachine === 'ADCB2') {
          updateAdcb2Card(id, updatedData.invoice_no, updatedData.approval_code, updatedData.amount);
        } else {
          updateNetworkCard(id, updatedData.invoice_no, updatedData.approval_code, updatedData.amount);
        }
        break;
      case 'PURCHASES':
        updateCashPurchase(id, updatedData.supplier, updatedData.invoice_no, updatedData.amount, updatedData.type, updatedData.notes);
        break;
      case 'EXPENSES':
        updateOtherExpense(id, updatedData.category, updatedData.description, updatedData.amount, updatedData.car_details);
        break;
      case 'PENDING_SETTLED':
        updatePendingSettled(
          id,
          updatedData.customer,
          updatedData.invoice_no,
          updatedData.salesman,
          updatedData.amount,
          updatedData.date,
          updatedData.pending_entry_id,
          updatedData.original_pending_amount,
          updatedData.notes
        );
        break;
    }
    setEditingEntry(null);
  };

  const [showEditPasswordModal, setShowEditPasswordModal] = useState(false);

  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopenError, setReopenError] = useState<string | null>(null);

  // Opening Cash locked & Admin approval
  const [showOpeningCashModal, setShowOpeningCashModal] = useState(false);
  const [openingCashAmountInput, setOpeningCashAmountInput] = useState('');
  const [openingCashError, setOpeningCashError] = useState<string | null>(null);
  const [isOpeningCashUnlocked, setIsOpeningCashUnlocked] = useState(false);

  const [showCloseConfirmModal, setShowCloseConfirmModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const isClosed = currentClosing.status === 'CLOSED';
  const variationDisplay = getVariationDisplay(currentClosing.variation, currentClosing.financial_status);

  const handlePrint = () => {
    PrintService.printDailyClosing(currentClosing, selectedBranch, settings);
  };

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReopenError(null);
    if (!isAdmin) {
      setReopenError('Administrator privileges are required to reopen a closed day.');
      return;
    }
    const res = reopenDay(reopenReason);
    if (res.success) {
      setShowReopenModal(false);
      setReopenReason('');
    } else {
      setReopenError(res.message);
    }
  };

  const handleEditStatement = () => {
    if (!isAdmin) {
      alert('Only an Administrator can unlock and edit a closed daily statement.');
      return;
    }
    unlockDayForEditing();
  };

  const handleOpenOpeningCashModal = () => {
    setOpeningCashAmountInput(currentClosing.opening_cash === 0 ? '' : currentClosing.opening_cash.toString());
    setOpeningCashError(null);
    setShowOpeningCashModal(true);
  };

  const handleSaveOpeningCash = (e: React.FormEvent) => {
    e.preventDefault();
    setOpeningCashError(null);
    if (!isAdmin) {
      setOpeningCashError('Administrator authorization is required to modify opening cash.');
      return;
    }
    const amt = parseFloat(openingCashAmountInput);
    if (isNaN(amt) || amt < 0) {
      setOpeningCashError('Please enter a valid amount.');
      return;
    }
    setOpeningCash(amt);
    setIsOpeningCashUnlocked(true);
    setShowOpeningCashModal(false);
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Top Statement Header Card */}
      <GlassSurface
        variant="card"
        className="p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase font-bold tracking-widest text-apple-gray-400">
              {settings.business.name}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight flex items-center gap-2.5">
              <span>Daily Cash / Cheque Statement</span>
            </h1>
            <div className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1 flex flex-wrap items-center gap-2">
              <span className="font-bold text-apple-blue">{selectedBranch.name}</span>
              <span>•</span>
              <span>{formatFullDate(currentDate)}</span>
              <span>•</span>
              <StatusBadge status={currentClosing.financial_status} size="sm" />
              {isDayTemporarilyLocked && (
                <span className="inline-flex items-center font-bold tracking-tight rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[10px] px-2 py-0.5 gap-1">
                  <Lock size={11} strokeWidth={2.5} />
                  <span>TEMPORARILY LOCKED</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowWhatsAppModal(true)}
              className="h-10 px-4 rounded-cupertino-btn bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-2 transition-all active:scale-[0.98]"
              title="Share Statement via WhatsApp"
            >
              <MessageSquare size={15} />
              <span>Share WhatsApp</span>
            </button>

            <button
              onClick={handlePrint}
              className="h-10 px-4 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-2 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06]"
            >
              <Printer size={15} />
              <span>Print Statement</span>
            </button>

            {/* Temporary Closing Day Lock / Resume Button */}
            {isStatementStarted && !isClosed && (
              isDayTemporarilyLocked ? (
                <button
                  type="button"
                  onClick={openResumeClosingModal}
                  className="h-10 px-4 rounded-cupertino-btn bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-cupertino-sm transition-all active:scale-[0.98]"
                  title="Resume Sales Closing with password"
                >
                  <Unlock size={14} />
                  <span>Resume Closing</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => lockDayTemporarily()}
                  className="h-10 px-3.5 rounded-cupertino-btn bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 flex items-center gap-1.5 transition-all active:scale-[0.98] border border-black/[0.04] dark:border-white/[0.06]"
                  title="Temporarily lock closing day while stepping away"
                >
                  <Lock size={13} />
                  <span>Lock Day</span>
                </button>
              )
            )}

            {!isStatementStarted ? (
              <button
                onClick={handleStartClosingClick}
                className="h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
              >
                <Lock size={15} />
                <span>Start Sales Closing</span>
              </button>
            ) : isClosed ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={openClosingWizard}
                  className="h-10 px-4 rounded-cupertino-btn bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue border border-apple-blue/30 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98]"
                >
                  <Sparkles size={14} />
                  <span>Closing Overview</span>
                </button>

                <button
                  onClick={() => setShowEditPasswordModal(true)}
                  className="h-10 px-4 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
                >
                  <Edit3 size={14} />
                  <span>Edit Statement</span>
                </button>

                <button
                  onClick={() => setShowReopenModal(true)}
                  className="h-10 px-4 rounded-cupertino-btn bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-300/60 dark:border-amber-700/60 hover:bg-amber-500/20 text-xs font-bold flex items-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Unlock size={14} />
                  <span>Reopen Day</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleStartClosingClick}
                  className="h-10 px-4 rounded-cupertino-btn bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue border border-apple-blue/30 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98]"
                >
                  <Sparkles size={14} />
                  <span>Closing Wizard</span>
                </button>

                <button
                  onClick={() => {
                    if (isDayTemporarilyLocked) {
                      openResumeClosingModal();
                    } else {
                      setShowCloseConfirmModal(true);
                    }
                  }}
                  className="h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98]"
                >
                  <Lock size={15} />
                  <span>Close Day Officially</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Temporary Closing Day Lock Active Banner */}
        {isDayTemporarilyLocked && (
          <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-cupertino-xs animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Lock size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                    Temporary Closing Day Lock Active
                  </span>
                  {currentClosing.temporarily_locked_at && (
                    <span className="text-[11px] text-amber-700/70 dark:text-amber-400/70">
                      Paused at {new Date(currentClosing.temporarily_locked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-amber-800 dark:text-amber-200/90 mt-0.5">
                  Daily sales closing is temporarily paused. All entered data (totals, purchases, drawer count) is securely preserved. Click <strong>Resume Closing</strong> and enter your password to continue.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openResumeClosingModal}
              className="h-10 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 flex items-center justify-center gap-1.5 shadow-cupertino-sm transition-all active:scale-[0.98]"
            >
              <Unlock size={15} />
              <span>Resume Closing</span>
            </button>
          </div>
        )}

        {/* Date & Branch Selectors */}
        <div className="pt-4 border-t border-black/[0.04] dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-2.5 bg-apple-gray-50/80 dark:bg-apple-gray-900/60 p-2.5 px-3.5 rounded-cupertino-input border border-black/[0.04] dark:border-white/[0.06]">
            <Calendar size={15} className="text-apple-blue shrink-0" />
            <span className="text-[11px] font-bold text-apple-gray-500 uppercase">Closing Date:</span>
            <input
              type="date"
              value={currentDate}
              max={getTodayUAEDateString()}
              onChange={e => e.target.value && setCurrentDate(e.target.value)}
              className="bg-transparent text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none cursor-pointer flex-1"
            />
          </div>

          <div className="flex items-center gap-2.5 bg-apple-gray-50/80 dark:bg-apple-gray-900/60 p-2.5 px-3.5 rounded-cupertino-input border border-black/[0.04] dark:border-white/[0.06]">
            <Building2 size={15} className="text-apple-blue shrink-0" />
            <span className="text-[11px] font-bold text-apple-gray-500 uppercase">Branch:</span>
            <select
              value={selectedBranchId}
              onChange={e => setSelectedBranchId(e.target.value)}
              className="bg-transparent text-xs font-bold text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none cursor-pointer flex-1"
            >
              {branches.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassSurface>

      {/* Safe Read-Only Mode Banner */}
      {!isStatementStarted && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Lock size={20} />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Safe Read-Only View • Browsing Mode
              </div>
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                No sales closing has been started for {formatFullDate(currentDate)}. Historical values are displayed in safe preview mode without altering any records.
              </p>
            </div>
          </div>
          <button
            onClick={handleStartClosingClick}
            className="h-10 px-5 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-cupertino-sm transition-all active:scale-[0.98] shrink-0"
          >
            <Lock size={14} />
            <span>Start Sales Closing</span>
          </button>
        </div>
      )}

      {/* Two-Column Financial Statement Layout: Receipts DHS vs Payment DHS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: RECEIPTS / INFLOWS (Sub Total 2) */}
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-apple-blue">Inflow Collections</span>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Receipts DHS
              </h2>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue">
              Sub Total 2
            </span>
          </div>

          {/* Opening Cash */}
          <div className="p-4 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300">
                  Opening Cash <span className="text-apple-gray-400 font-normal">[Automatic from Yesterday's Closing]</span>
                </label>
                {!isClosed && isStatementStarted && (
                  <button
                    type="button"
                    onClick={handleOpenOpeningCashModal}
                    className="p-1 rounded-lg text-apple-blue hover:bg-apple-blue/10 transition-colors flex items-center gap-1 text-[11px] font-bold"
                    title="Edit Opening Cash (Admin Authorized)"
                  >
                    <Pencil size={12} />
                    <span>Edit</span>
                  </button>
                )}
                {isOpeningCashUnlocked && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 text-[10px] font-bold">
                    Unlocked
                  </span>
                )}
              </div>
              <span className="text-[10px] text-apple-gray-400 font-mono">Previous Closing</span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-apple-gray-400">
                AED
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={isClosed || !isStatementStarted || !isOpeningCashUnlocked}
                value={currentClosing.opening_cash === 0 ? '' : currentClosing.opening_cash}
                onChange={e => setOpeningCash(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className={`w-full h-11 pl-12 pr-3 font-mono font-bold text-sm rounded-cupertino-input border ${
                  isOpeningCashUnlocked
                    ? 'border-apple-blue bg-white dark:bg-[#161618] focus:outline-none focus:ring-2 focus:ring-apple-blue'
                    : 'border-black/[0.08] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] cursor-not-allowed text-apple-gray-600 dark:text-apple-gray-400'
                }`}
              />
            </div>
          </div>

          {/* Net Sales: Mandatory ERP Entry */}
          <div className="p-4 rounded-cupertino-card bg-apple-blue/5 dark:bg-apple-blue/10 border-2 border-apple-blue/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-apple-blue">
                Net Sales (Manual Entry From ERP) *
              </label>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-apple-blue text-white">
                Mandatory
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-apple-blue">
                AED
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={isClosed || !isStatementStarted}
                value={currentClosing.net_sales === 0 ? '' : currentClosing.net_sales}
                onChange={e => setNetSales(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full h-12 pl-12 pr-3 font-mono font-black text-xl rounded-cupertino-input border-2 border-apple-blue/40 bg-white dark:bg-[#161618] text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue tabular-nums"
              />
            </div>

            {/* Cash Sales & VAT (5%) (Automatic, Editable) */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-apple-blue/20">
              <div>
                <label className="text-[11px] font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  Cash Sales <span className="font-normal text-[10px] text-apple-gray-400">[Net Sales - VAT]</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  disabled={isClosed || !isStatementStarted}
                  value={currentClosing.cash_sales === 0 ? '' : currentClosing.cash_sales}
                  onChange={e => setCashSales(parseFloat(e.target.value) || 0)}
                  className="w-full h-9 px-3 text-xs font-mono font-bold rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#161618] tabular-nums"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-apple-gray-600 dark:text-apple-gray-400 block mb-1">
                  VAT (5%) <span className="font-normal text-[10px] text-apple-gray-400">[5% of Net Sales]</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  disabled={isClosed || !isStatementStarted}
                  value={currentClosing.vat_amount === 0 ? '' : currentClosing.vat_amount}
                  onChange={e => setVatAmount(parseFloat(e.target.value) || 0)}
                  className="w-full h-9 px-3 text-xs font-mono font-bold rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#161618] tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Cash Advance Received */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Cash Advance Received</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue font-mono font-semibold">
                    {currentClosing.cash_advance_received_entries.length} entries
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400 mt-0.5">
                  From Cash Advance Received Table (Customer name, amount & serial no)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-apple-blue tabular-nums">
                  +{formatAED(currentClosing.cash_advance_received)}
                </span>
                {(currentClosing.cash_advance_received_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('ADV_REC')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle advance received table"
                  >
                    <span>{expandedSections['ADV_REC'] ? 'Hide' : 'View'}</span>
                    {expandedSections['ADV_REC'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'ADV_REC')}
                    className="p-1.5 text-apple-blue hover:bg-apple-blue/10 rounded-xl transition-all"
                    title="Open Cash Advance Received Table"
                  >
                    <ExternalLink size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Cash Advance Received Table */}
            {expandedSections['ADV_REC'] && (currentClosing.cash_advance_received_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Customer</th>
                        <th className="py-2 px-2.5">Receipt Serial #</th>
                        <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.cash_advance_received_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                          <td className="py-2 px-2.5">{entry.serial_no}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-apple-blue">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'ADV_REC', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                  title="Edit Advance Received"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCashAdvanceReceived(entry.id)}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete Entry"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Cash Receipts (Credit Invoices Received) */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3.5 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Cash Receipts</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue font-mono font-semibold">
                    {currentClosing.cash_receipt_entries.length} entries
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400 mt-0.5">
                  Customer cash received against credit invoices
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-apple-blue tabular-nums">
                  +{formatAED(currentClosing.cash_receipts)}
                </span>
                {(currentClosing.cash_receipt_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('CASH_REC')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle cash receipts table"
                  >
                    <span>{expandedSections['CASH_REC'] ? 'Hide' : 'View'}</span>
                    {expandedSections['CASH_REC'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'CASH_REC')}
                    className="p-1.5 text-apple-blue hover:bg-apple-blue/10 rounded-xl transition-all"
                    title="Open Cash Receipts Table"
                  >
                    <ExternalLink size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Cash Receipts Table */}
            {expandedSections['CASH_REC'] && (currentClosing.cash_receipt_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Customer</th>
                        <th className="py-2 px-2.5">Invoice #</th>
                        <th className="py-2 px-2.5">Notes</th>
                        <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.cash_receipt_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                          <td className="py-2 px-2.5">{entry.invoice_no}</td>
                          <td className="py-2 px-2.5 font-sans text-apple-gray-400 text-[11px]">{entry.notes || '—'}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-apple-blue">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'CASH_REC', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                  title="Edit Cash Receipt"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCashReceipt(entry.id)}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete Entry"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Sub Total 2 Summary */}
          <div className="pt-3 border-t-2 border-apple-blue/30 p-4 rounded-cupertino-card bg-apple-blue/5 dark:bg-apple-blue/10 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-black text-apple-blue block">
                Total Collections (Sub Total 2)
              </span>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
                Opening Cash + Net Sales + Cash Advance Received + Cash Receipts
              </span>
            </div>
            <div className="text-xl font-mono font-black text-apple-blue tabular-nums">
              {formatAED(currentClosing.sub_total_2)}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PAYMENTS / OUTFLOWS & SETTLEMENTS (Sub Total 1) */}
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.04] dark:border-white/[0.06]">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-500">Outflows & Settlements</span>
              <h2 className="text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Payment DHS
              </h2>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-300">
              Sub Total 1
            </span>
          </div>

          {/* Cash Advance Settled */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Cash Advance Settled</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300 font-mono font-semibold">
                    {currentClosing.cash_advance_settled_entries.length} entries
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400">
                  From Cash Advance Settled Table
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-apple-gray-900 dark:text-apple-100 tabular-nums">
                  {formatAED(currentClosing.cash_advance_settled)}
                </span>
                {(currentClosing.cash_advance_settled_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('ADV_SET')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle cash advance settled table"
                  >
                    <span>{expandedSections['ADV_SET'] ? 'Hide' : 'View'}</span>
                    {expandedSections['ADV_SET'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'ADV_SET')}
                    className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                    title="Open Cash Advance Settled Table"
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Cash Advance Settled Table */}
            {expandedSections['ADV_SET'] && (currentClosing.cash_advance_settled_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Customer</th>
                        <th className="py-2 px-2.5">Invoice #</th>
                        <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.cash_advance_settled_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                          <td className="py-2 px-2.5">{entry.invoice_no}</td>
                          <td className="py-2 px-2.5 text-right font-bold">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'ADV_SET', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                  title="Edit Advance Settled"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCashAdvanceSettled(entry.id)}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete Entry"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Cash Transfer (Manual Entry) */}
          <div className="p-3 rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06]">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300">
                Cash Transfer <span className="font-normal text-[10px] text-apple-gray-400">[Manual Entry]</span>
              </label>
              <span className="text-[10px] text-apple-gray-400 font-mono">Transfer Amount</span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-apple-gray-400">
                AED
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={isClosed || !isStatementStarted}
                value={currentClosing.cash_transfer === 0 ? '' : currentClosing.cash_transfer}
                onChange={e => setCashTransfer(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full h-9 pl-12 pr-3 font-mono font-bold text-xs rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#161618] tabular-nums"
              />
            </div>
          </div>

          {/* Purchases by Cash / Bill Settlements (Net of Returns) */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Purchases by Cash / Bill Settlements</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300 font-mono font-semibold">
                    {currentClosing.purchases_entries.length} items
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400 mt-0.5">
                  From Purchases Table (Purchases minus Purchase Returns)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-apple-gray-900 dark:text-apple-100 tabular-nums">
                  {formatAED(currentClosing.purchases)}
                </span>
                {(currentClosing.purchases_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('PURCHASES')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle purchases list"
                  >
                    <span>{expandedSections['PURCHASES'] ? 'Hide' : 'View'}</span>
                    {expandedSections['PURCHASES'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'PURCHASES')}
                    className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                    title="Open Purchases Table"
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Purchases List with Edit & Delete */}
            {expandedSections['PURCHASES'] && (currentClosing.purchases_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Type</th>
                        <th className="py-2 px-2.5">Supplier</th>
                        <th className="py-2 px-2.5">Invoice #</th>
                        <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.purchases_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5">
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              entry.type === 'RETURN' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
                            }`}>
                              {entry.type === 'RETURN' ? 'Return' : 'Purchase'}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 font-sans font-semibold">{entry.supplier}</td>
                          <td className="py-2 px-2.5">{entry.invoice_no}</td>
                          <td className="py-2 px-2.5 text-right font-bold">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'PURCHASES', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10"
                                  title="Edit Purchase"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCashPurchase(entry.id)}
                                  className="p-1 rounded text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50"
                                  title="Delete Purchase"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Other Expenses */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Other Expenses</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300 font-mono font-semibold">
                    {currentClosing.other_expenses_entries.length} items
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400 mt-0.5">
                  Petrol bike/car, courier charges, tea & refreshments
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-apple-gray-900 dark:text-apple-100 tabular-nums">
                  {formatAED(currentClosing.other_expenses)}
                </span>
                {(currentClosing.other_expenses_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('EXPENSES')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle expenses list"
                  >
                    <span>{expandedSections['EXPENSES'] ? 'Hide' : 'View'}</span>
                    {expandedSections['EXPENSES'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'EXPENSES')}
                    className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                    title="Open Other Expenses Table"
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Expenses List with Edit & Delete */}
            {expandedSections['EXPENSES'] && (currentClosing.other_expenses_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Category</th>
                        <th className="py-2 px-2.5">Description</th>
                        <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.other_expenses_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold">{entry.category}</td>
                          <td className="py-2 px-2.5 font-sans text-apple-gray-600 dark:text-apple-gray-300">
                            {entry.description} {entry.car_details ? `(${entry.car_details})` : ''}
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'EXPENSES', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10"
                                  title="Edit Expense"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeOtherExpense(entry.id)}
                                  className="p-1 rounded text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50"
                                  title="Delete Expense"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Discounts & Tips */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Discounts & Customer Tips</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300 font-mono font-semibold">
                    {currentClosing.discount_entries.length} invoices
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400">
                  From Discounts Table (Net bill discounts and customer tips)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-apple-amber tabular-nums">
                  {formatAED(currentClosing.discount_total)}
                </span>
                {(currentClosing.discount_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('DISCOUNT')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle discounts table"
                  >
                    <span>{expandedSections['DISCOUNT'] ? 'Hide' : 'View'}</span>
                    {expandedSections['DISCOUNT'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'DISCOUNT')}
                    className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                    title="Open Discounts Table"
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Discounts Table */}
            {expandedSections['DISCOUNT'] && (currentClosing.discount_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Customer</th>
                        <th className="py-2 px-2.5">Invoice #</th>
                        <th className="py-2 px-2.5">Salesman</th>
                        <th className="py-2 px-2.5 text-right">Bill Amt</th>
                        <th className="py-2 px-2.5 text-right">Discount</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.discount_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                          <td className="py-2 px-2.5">{entry.invoice_no}</td>
                          <td className="py-2 px-2.5 font-sans text-apple-gray-500">{entry.salesman || '—'}</td>
                          <td className="py-2 px-2.5 text-right font-medium">{formatAED(entry.total_amount)}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-apple-amber">{formatAED(entry.discount_amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'DISCOUNT', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                  title="Edit Discount"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeDiscount(entry.id)}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete Entry"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Bank Transfer Received */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Bank Transfer</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300 font-mono font-semibold">
                    {currentClosing.bank_transfer_entries.length} entries
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400">
                  From Bank Transfer Table (Customer Name, Invoice Number & Amount)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-apple-gray-900 dark:text-apple-100 tabular-nums">
                  {formatAED(currentClosing.bank_transfer)}
                </span>
                {(currentClosing.bank_transfer_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('BANK_TRANSFER')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle bank transfers table"
                  >
                    <span>{expandedSections['BANK_TRANSFER'] ? 'Hide' : 'View'}</span>
                    {expandedSections['BANK_TRANSFER'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'BANK_TRANSFER')}
                    className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                    title="Open Bank Transfers Table"
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Bank Transfer Table */}
            {expandedSections['BANK_TRANSFER'] && (currentClosing.bank_transfer_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Customer</th>
                        <th className="py-2 px-2.5">Invoice #</th>
                        <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.bank_transfer_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                          <td className="py-2 px-2.5">{entry.invoice_no}</td>
                          <td className="py-2 px-2.5 text-right font-bold">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'BANK_TRANSFER', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                  title="Edit Bank Transfer"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeBankTransfer(entry.id)}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete Entry"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Card Payments Received (Network & ADCB) */}
          {(() => {
            const totalCardsCount =
              (currentClosing.card_network_entries?.length || 0) +
              (currentClosing.card_adcb1_entries?.length || 0) +
              (currentClosing.card_adcb2_entries?.length || 0);

            return (
              <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                      <span>Card Payments Received (Network & ADCB)</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-600 dark:text-apple-300 font-mono font-semibold">
                        {totalCardsCount} payments
                      </span>
                    </div>
                    <div className="text-[10px] text-apple-gray-400">
                      Network ({formatAED(currentClosing.card_network_total)}) + ADCB 1 ({formatAED(currentClosing.card_adcb1_total)}) + ADCB 2 ({formatAED(currentClosing.card_adcb2_total)})
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-apple-gray-900 dark:text-apple-100 tabular-nums">
                      {formatAED(currentClosing.card_payments_total)}
                    </span>
                    {totalCardsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleSection('CARDS')}
                        className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                        title="Toggle card payments table"
                      >
                        <span>{expandedSections['CARDS'] ? 'Hide' : 'View'}</span>
                        {expandedSections['CARDS'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    )}
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('statement-tables', 'CARDS')}
                        className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                        title="Open Card Payments Table"
                      >
                        <ExternalLink size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Card Payments Table */}
                {expandedSections['CARDS'] && totalCardsCount > 0 && (
                  <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                          <tr>
                            <th className="py-2 px-2.5">POS Machine</th>
                            <th className="py-2 px-2.5">Approval Code</th>
                            <th className="py-2 px-2.5 text-right">Amount (AED)</th>
                            {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                          {/* Network Cards */}
                          {(currentClosing.card_network_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                              <td className="py-2 px-2.5 font-sans">
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                  Network
                                </span>
                              </td>
                              <td className="py-2 px-2.5 text-apple-gray-500 font-mono">{entry.approval_code || '—'}</td>
                              <td className="py-2 px-2.5 text-right font-bold text-apple-blue">{formatAED(entry.amount)}</td>
                              {!isClosed && (
                                <td className="py-2 px-2.5 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'CARDS', id: entry.id, data: { ...entry }, cardMachine: 'NETWORK' })}
                                      className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Network Card Entry"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeNetworkCard(entry.id)}
                                      className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                      title="Delete Entry"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}

                          {/* ADCB 1 Cards */}
                          {(currentClosing.card_adcb1_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                              <td className="py-2 px-2.5 font-sans">
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                  ADCB 1
                                </span>
                              </td>
                              <td className="py-2 px-2.5 text-apple-gray-500 font-mono">{entry.approval_code || '—'}</td>
                              <td className="py-2 px-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400">{formatAED(entry.amount)}</td>
                              {!isClosed && (
                                <td className="py-2 px-2.5 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'CARDS', id: entry.id, data: { ...entry }, cardMachine: 'ADCB1' })}
                                      className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit ADCB 1 Entry"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeAdcb1Card(entry.id)}
                                      className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                      title="Delete Entry"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}

                          {/* ADCB 2 Cards */}
                          {(currentClosing.card_adcb2_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                              <td className="py-2 px-2.5 font-sans">
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                  ADCB 2
                                </span>
                              </td>
                              <td className="py-2 px-2.5 text-apple-gray-500 font-mono">{entry.approval_code || '—'}</td>
                              <td className="py-2 px-2.5 text-right font-bold text-purple-600 dark:text-purple-400">{formatAED(entry.amount)}</td>
                              {!isClosed && (
                                <td className="py-2 px-2.5 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'CARDS', id: entry.id, data: { ...entry }, cardMachine: 'ADCB2' })}
                                      className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit ADCB 2 Entry"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeAdcb2Card(entry.id)}
                                      className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                      title="Delete Entry"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Cash Settled against Pending Invoices */}
          <div className="rounded-cupertino-card bg-apple-gray-50/80 dark:bg-apple-gray-900/60 border border-black/[0.04] dark:border-white/[0.06] overflow-hidden">
            <div className="p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200 flex items-center gap-1.5">
                  <span>Cash Settled against Pending Invoices</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue font-mono font-semibold">
                    {currentClosing.pending_settled_entries?.length || 0} settled
                  </span>
                </div>
                <div className="text-[10px] text-apple-gray-400 mt-0.5">
                  Customer cash settled against credit/pending invoices (Informational • already reduces Closing Cash)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-apple-gray-900 dark:text-apple-100 tabular-nums">
                  {formatAED(currentClosing.cash_settled_pending || 0)}
                </span>
                {(currentClosing.pending_settled_entries || []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleSection('PENDING_SETTLED')}
                    className="p-1 px-2 text-apple-gray-600 dark:text-apple-gray-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-lg transition-colors flex items-center gap-1 text-[11px] font-semibold"
                    title="Toggle settled invoices table"
                  >
                    <span>{expandedSections['PENDING_SETTLED'] ? 'Hide' : 'View'}</span>
                    {expandedSections['PENDING_SETTLED'] ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('statement-tables', 'PENDING_SETTLED')}
                    className="p-1 text-apple-gray-500 hover:text-apple-blue rounded-lg transition-colors"
                    title="Open Pending Invoices Settled Table"
                  >
                    <ExternalLink size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Expandable Settled Invoices Table with Edit & Delete */}
            {expandedSections['PENDING_SETTLED'] && (currentClosing.pending_settled_entries || []).length > 0 && (
              <div className="border-t border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#161618] p-3 space-y-2">
                <div className="text-[10px] font-bold text-apple-gray-500 uppercase tracking-wider flex items-center justify-between">
                  <span>Settled Invoices Recorded Today ({currentClosing.pending_settled_entries?.length})</span>
                  <span className="text-apple-blue font-mono">{formatAED(currentClosing.cash_settled_pending || 0)}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-black/[0.02] dark:bg-white/[0.03] font-sans font-bold text-apple-gray-500 border-b border-black/[0.04] dark:border-white/[0.06]">
                      <tr>
                        <th className="py-2 px-2.5">Customer</th>
                        <th className="py-2 px-2.5">Invoice #</th>
                        <th className="py-2 px-2.5">Salesman</th>
                        <th className="py-2 px-2.5">Notes</th>
                        <th className="py-2 px-2.5 text-right">Settled (AED)</th>
                        {!isClosed && <th className="py-2 px-2.5 text-center">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                      {(currentClosing.pending_settled_entries || []).map(entry => (
                        <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-2.5 font-sans font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                          <td className="py-2 px-2.5">{entry.invoice_no}</td>
                          <td className="py-2 px-2.5 font-sans text-apple-gray-500">{entry.salesman || '—'}</td>
                          <td className="py-2 px-2.5 font-sans text-apple-gray-400 text-[11px]">{entry.notes || '—'}</td>
                          <td className="py-2 px-2.5 text-right font-bold text-apple-blue">{formatAED(entry.amount)}</td>
                          {!isClosed && (
                            <td className="py-2 px-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingEntry({ table: 'PENDING_SETTLED', id: entry.id, data: { ...entry } })}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                  title="Edit Settled Amount"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removePendingSettled(entry.id)}
                                  className="p-1 rounded-md text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete & restore balance"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Closing Cash (Pending Customers + Cash Drawer Petty Cash) */}
          <div className="p-3.5 rounded-cupertino-card bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between">
            <div>
              <div className="text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <span>Closing Cash</span>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-200/80 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 font-bold">
                  Pending + Cash Drawer Count
                </span>
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                Pending Invoices Total + Drawer Cash ({formatAED(currentClosing.drawer_cash_total)})
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-base text-emerald-900 dark:text-emerald-100 tabular-nums">
                {formatAED(currentClosing.closing_cash)}
              </span>
              <div className="flex items-center gap-1">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('pending-customers')}
                    className="p-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50 rounded-lg text-xs transition-colors"
                    title="Open Pending Customers Page"
                  >
                    <UsersRound size={14} />
                  </button>
                )}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('cash-count')}
                    className="p-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50 rounded-lg text-xs transition-colors"
                    title="Open Cash Drawer Count Page"
                  >
                    <Coins size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sub Total 1: Total Payments & Settlements */}
          <div className="pt-3 border-t-2 border-black/[0.08] dark:border-white/[0.08] p-4 rounded-cupertino-card bg-black/[0.02] dark:bg-white/[0.02] flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-black text-apple-gray-600 dark:text-apple-300 block">
                Total Payments & Settlements (Sub Total 1)
              </span>
              <span className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
                Advance Settled + Transfer + Purchases + Expenses + Bank + Cards + Closing Cash + Discounts
              </span>
            </div>
            <div className="text-xl font-mono font-black text-apple-gray-900 dark:text-apple-100 tabular-nums">
              {formatAED(currentClosing.sub_total_1)}
            </div>
          </div>
        </div>
      </div>

      {/* FINAL RECONCILIATION & VARIATION CARD */}
      <div
        className={`p-6 sm:p-7 rounded-[24px] border-2 shadow-cupertino flex flex-col md:flex-row items-center justify-between gap-6 transition-all ${variationDisplay.bgColor} ${variationDisplay.borderColor}`}
      >
        <div className="space-y-1.5 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-2.5">
            <span className="text-xs uppercase font-black tracking-wider">
              Statement Balance Status:
            </span>
            <StatusBadge status={currentClosing.financial_status} size="md" />
          </div>
          <div className="text-xs text-apple-gray-600 dark:text-apple-400">
            Variation = Sub Total 1 ({formatAED(currentClosing.sub_total_1)}) - Sub Total 2 ({formatAED(currentClosing.sub_total_2)})
          </div>
          <div className="text-[11px] text-apple-gray-500 font-sans">
            Grand Total = Sub Total 2 + Variation = <strong className="text-apple-gray-900 dark:text-apple-100 font-mono">{formatAED(currentClosing.grand_total)}</strong>
          </div>
        </div>

        <div className="text-center md:text-right">
          <span className="text-xs uppercase font-bold text-apple-gray-500 block">
            Net Variation Amount
          </span>
          <div className={`text-3xl sm:text-4xl font-sans font-black tabular-nums tracking-tight ${variationDisplay.textColor}`}>
            {currentClosing.financial_status === 'BALANCED'
              ? 'AED 0.00'
              : currentClosing.financial_status === 'SHORT'
              ? `-AED ${Math.abs(currentClosing.variation).toFixed(2)}`
              : `+AED ${currentClosing.variation.toFixed(2)}`}
          </div>
        </div>
      </div>

      {/* Close Day Action Card */}
      {!isClosed && (
        <div className="rounded-[24px] bg-white dark:bg-[#161618] p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Ready to officially close today's statement?
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
              All entered table totals, customer pending balances, and cash count will be finalized.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCloseConfirmModal(true)}
            className="w-full sm:w-auto px-6 py-3 rounded-cupertino-btn bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Lock size={15} />
            <span>Lock & Close Day</span>
          </button>
        </div>
      )}

      {/* Confirm Close Modal */}
      {showCloseConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#161618] rounded-cupertino-modal p-6 sm:p-7 max-w-md w-full border border-black/[0.08] dark:border-white/[0.1] shadow-cupertino-lg space-y-4">
            <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
              Confirm Closing for {selectedBranch.name}
            </h3>
            <div className="text-xs text-apple-gray-500 dark:text-apple-gray-400 space-y-2">
              <div className="flex justify-between font-mono">
                <span>Receipts (Sub Total 2):</span>
                <span className="font-bold text-apple-blue">{formatAED(currentClosing.sub_total_2)}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>Payments & Settlements (Sub Total 1):</span>
                <span className="font-bold text-apple-gray-900 dark:text-apple-100">{formatAED(currentClosing.sub_total_1)}</span>
              </div>
              <div className="flex justify-between font-mono font-bold text-sm pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                <span>Variation:</span>
                <span className={variationDisplay.textColor}>{formatAED(currentClosing.variation, true)} ({currentClosing.financial_status})</span>
              </div>
            </div>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
              Once closed, statements can be edited or reopened at any time with branch PIN authorization.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowCloseConfirmModal(false)}
                className="px-4 py-2 bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-800 dark:text-apple-gray-200 rounded-cupertino-btn text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  closeDay();
                  setShowCloseConfirmModal(false);
                  openClosingWizard();
                }}
                className="px-5 py-2 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-cupertino-btn text-xs font-bold shadow-cupertino-sm"
              >
                Confirm & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reopen Day Modal (Admin Authorized - PIN removed) */}
      {showReopenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#161618] rounded-cupertino-modal p-6 sm:p-7 max-w-md w-full border border-black/[0.08] dark:border-white/[0.1] shadow-cupertino-lg space-y-4">
            <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
              <Unlock className="text-amber-500" size={20} />
              <span>Authorize Reopening Day</span>
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400">
              Admin {currentUser?.name}: Please provide an explanation for reopening this finalized statement for audit logging.
            </p>

            {reopenError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-apple-red text-xs flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{reopenError}</span>
              </div>
            )}

            <form onSubmit={handleReopenSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                  Reason for Reopening *
                </label>
                <textarea
                  required
                  rows={3}
                  autoFocus
                  value={reopenReason}
                  onChange={e => setReopenReason(e.target.value)}
                  placeholder="e.g. ERP sales was revised; pending balance adjustment"
                  className="w-full p-3 text-xs rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] focus:outline-none focus:ring-2 focus:ring-apple-blue"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReopenModal(false)}
                  className="px-4 py-2 bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-800 dark:text-apple-gray-200 rounded-cupertino-btn text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-cupertino-btn text-xs font-bold shadow-cupertino-sm"
                >
                  Confirm & Reopen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Opening Cash Modal (Admin Authorized - PIN removed) */}
      {showOpeningCashModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#161618] rounded-cupertino-modal p-6 sm:p-7 max-w-md w-full border border-black/[0.08] dark:border-white/[0.1] shadow-cupertino-lg space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-apple-blue/10 dark:bg-apple-blue/20 text-apple-blue flex items-center justify-center">
                <Pencil size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
                  Edit Opening Cash
                </h3>
                <p className="text-xs text-apple-gray-500">{selectedBranch.name}</p>
              </div>
            </div>

            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 leading-relaxed">
              Opening cash is inherited automatically from yesterday's closing cash.
              {isAdmin
                ? ' As an Administrator, you can update this value directly below.'
                : ' Administrator authorization is required to modify this value.'}
            </p>

            {openingCashError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-apple-red text-xs flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{openingCashError}</span>
              </div>
            )}

            {isAdmin ? (
              <form onSubmit={handleSaveOpeningCash} className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-apple-gray-500 block mb-1">
                    New Opening Cash Amount (AED) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    autoFocus
                    value={openingCashAmountInput}
                    onChange={e => setOpeningCashAmountInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-11 px-3 font-mono font-bold text-lg rounded-cupertino-input border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.02] dark:bg-white/[0.04] focus:outline-none focus:ring-2 focus:ring-apple-blue tabular-nums"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowOpeningCashModal(false)}
                    className="px-4 py-2 bg-black/[0.05] dark:bg-white/[0.08] rounded-cupertino-btn text-xs font-bold text-apple-gray-700 dark:text-apple-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-apple-blue hover:bg-apple-blue-hover text-white rounded-cupertino-btn text-xs font-bold shadow-cupertino-sm transition-all"
                  >
                    Save Opening Cash
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowOpeningCashModal(false)}
                  className="px-4 py-2 bg-apple-blue text-white rounded-cupertino-btn text-xs font-bold"
                >
                  Understood
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Password Prompt to Unlock Closed Statement for Editing */}
      <PasswordPromptModal
        isOpen={showEditPasswordModal}
        title="Unlock Statement for Editing"
        description={`This statement for ${formatFullDate(currentDate)} is officially CLOSED. Enter your password to unlock it for editing.`}
        requiredRole="any"
        confirmButtonText="Unlock for Editing"
        confirmButtonVariant="primary"
        onSuccess={async (password: string) => {
          const res = unlockDayForEditing(password);
          if (!res.success) {
            throw new Error(res.message);
          }
          setShowEditPasswordModal(false);
        }}
        onCancel={() => setShowEditPasswordModal(false)}
      />

      {/* WhatsApp Share Modal */}
      <WhatsAppShareModal
        isOpen={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
        closing={currentClosing}
        branch={selectedBranch}
        settings={settings}
      />

      {/* Session Lock Modal (Global Screen Lock) */}
      <SessionLockModal
        isOpen={isLocked}
        onResume={() => setIsLocked(false)}
      />

      {/* Edit Entry Modal for itemized editing */}
      {editingEntry && (
        <EditEntryModal
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
          onSave={handleSaveEdit}
          savedCustomers={savedCustomers}
          savedSuppliers={savedSuppliers}
          savedSalesmen={savedSalesmen}
        />
      )}
    </div>
  );
};
