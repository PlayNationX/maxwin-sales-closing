import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatAED, getVariationDisplay, normalizeCurrency } from '../services/calculationEngine';
import { formatFullDate, getTodayUAEDateString, getYesterdayUAEDateString } from '../utils/date';
import { PrintService } from '../services/printService';
import { ExcelExportService } from '../services/excelExport';
import { WhatsAppService } from '../services/whatsappService';
import { WhatsAppShareModal } from './WhatsAppShareModal';
import { DeleteClosingModal } from './DeleteClosingModal';
import { StatusBadge } from './cupertino/StatusBadge';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Lock,
  Printer,
  FileSpreadsheet,
  MessageSquare,
  Mail,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Plus,
  Trash2,
  CreditCard,
  RotateCcw,
  Hash,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Coins,
  Landmark,
  DollarSign,
  AlertTriangle,
  Fuel,
  Coffee,
  Package,
  Wrench,
  Sparkles,
  Truck,
  FileText,
  Receipt
} from 'lucide-react';
import { NoteQuantities, PendingCustomerEntry, CashAdvanceReceivedEntry, QuickExpenseTile } from '../types';
import { EditEntryModal, EditingEntryState } from './EditEntryModal';
import { EditPendingCustomerModal } from './EditPendingCustomerModal';
import { TableTab } from '../pages/StatementTablesPage';
import { PendingInvoiceTiles, PendingInvoiceItem } from './PendingInvoiceTiles';
import { CustomerPendingPicker } from './CustomerPendingPicker';
import { WarehouseKeypad } from './WarehouseKeypad';
import { AllPendingInvoicesModal } from './AllPendingInvoicesModal';
import { AllAdvanceReceivedModal } from './AllAdvanceReceivedModal';
import { ClearCountModal } from './ClearCountModal';
import { PasswordPromptModal } from './PasswordPromptModal';
import { authService } from '../services/authService';
import { NumberTicker } from './common/NumberTicker';
import { DigitFlip } from './common/DigitFlip';
import { AnimatedLockIcon } from './common/AnimatedLockIcon';
import { AnimatedTrashCan } from './common/AnimatedTrashCan';
import { ProgressRing } from './common/ProgressRing';
import { PositiveVarianceSparkles } from './common/PositiveVarianceSparkles';
import { AnimatedEyeToggle } from './common/AnimatedEyeToggle';

interface SalesClosingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToDashboard?: () => void;
}

const EXPENSE_CATEGORIES = [
  'Vehicle Expense',
  'Staff Refreshments',
  'Courier & Delivery',
  'Maintenance & Repairs',
  'Cleaning & Supplies',
  'Stationery & Office Supplies',
  'Petrol / Fuel',
  'Delivery & Transport',
  'Refreshment / Tea / Coffee',
  'Government & Municipality Fees',
  'Utilities & Bills',
  'Miscellaneous / Other'
];

// Physical cash counting in 3 rows x 3 columns:
// Row 1: 1000 | 100 | 10
// Row 2: 500  | 50  | 5
// Row 3: 200  | 20  | coins
const CASH_DRAWER_MATRIX: Array<
  | { type: 'note'; key: keyof NoteQuantities; value: number; label: string }
  | { type: 'coins' }
> = [
  // Row 1: 1000, 100, 10
  { type: 'note', key: 'aed_1000_qty', value: 1000, label: '1,000 AED' },
  { type: 'note', key: 'aed_100_qty', value: 100, label: '100 AED' },
  { type: 'note', key: 'aed_10_qty', value: 10, label: '10 AED' },
  // Row 2: 500, 50, 5
  { type: 'note', key: 'aed_500_qty', value: 500, label: '500 AED' },
  { type: 'note', key: 'aed_50_qty', value: 50, label: '50 AED' },
  { type: 'note', key: 'aed_5_qty', value: 5, label: '5 AED' },
  // Row 3: 200, 20, coins
  { type: 'note', key: 'aed_200_qty', value: 200, label: '200 AED' },
  { type: 'note', key: 'aed_20_qty', value: 20, label: '20 AED' },
  { type: 'coins' }
];

const NOTE_DENOMINATIONS: Array<{ key: keyof NoteQuantities; value: number; label: string }> = [
  { key: 'aed_1000_qty', value: 1000, label: '1,000 AED' },
  { key: 'aed_500_qty', value: 500, label: '500 AED' },
  { key: 'aed_200_qty', value: 200, label: '200 AED' },
  { key: 'aed_100_qty', value: 100, label: '100 AED' },
  { key: 'aed_50_qty', value: 50, label: '50 AED' },
  { key: 'aed_20_qty', value: 20, label: '20 AED' },
  { key: 'aed_10_qty', value: 10, label: '10 AED' },
  { key: 'aed_5_qty', value: 5, label: '5 AED' }
];

const getDenomColorStyle = (denom: number) => {
  switch (denom) {
    case 1000:
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 500:
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
    case 200:
      return 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border-yellow-500/30';
    case 100:
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
    case 50:
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30';
    case 20:
      return 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30';
    case 10:
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 5:
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30';
    default:
      return 'bg-apple-gray-100 text-apple-gray-700 border-apple-gray-200 dark:bg-white/10 dark:text-white dark:border-white/10';
  }
};

export const SalesClosingWizardModal: React.FC<SalesClosingWizardModalProps> = ({
  isOpen,
  onClose,
  onNavigateToDashboard
}) => {
  const {
    currentDate,
    setCurrentDate,
    branches,
    selectedBranch,
    selectedBranchId,
    setSelectedBranchId,
    currentClosing,
    closings,
    settings,
    isAdmin,
    setOpeningCash,
    setNetSales,
    setCashTransfer,
    closeDay,
    unlockDayForEditing,
    refreshData,
    addCashPurchase,
    updateCashPurchase,
    removeCashPurchase,
    addOtherExpense,
    updateOtherExpense,
    removeOtherExpense,
    addCashAdvanceReceived,
    updateCashAdvanceReceived,
    removeCashAdvanceReceived,
    addCashAdvanceSettled,
    updateCashAdvanceSettled,
    removeCashAdvanceSettled,
    addCashReceipt,
    updateCashReceipt,
    removeCashReceipt,
    addDiscount,
    updateDiscount,
    removeDiscount,
    addBankTransfer,
    updateBankTransfer,
    removeBankTransfer,
    addNetworkCard,
    updateNetworkCard,
    removeNetworkCard,
    addAdcb1Card,
    updateAdcb1Card,
    removeAdcb1Card,
    addAdcb2Card,
    updateAdcb2Card,
    removeAdcb2Card,
    setNoteQuantity,
    adjustNoteQuantity,
    setCoinsTotal,
    clearCashCount,
    addPendingSettled,
    addMultiplePendingSettled,
    updatePendingSettled,
    removePendingSettled,
    addPendingCustomer,
    updatePendingCustomer,
    removePendingCustomer,
    setWizardStep,
    lockDayTemporarily,
    savedCustomers,
    savedSuppliers,
    savedSalesmen,
    saveCustomer,
    saveSupplier,
    sessionConflict,
    takeOverSession,
    quickExpenseTiles
  } = useApp();

  const renderExpenseIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case 'fuel':
        return <Fuel size={16} className="text-amber-500" />;
      case 'coffee':
        return <Coffee size={16} className="text-orange-500" />;
      case 'package':
        return <Package size={16} className="text-blue-500" />;
      case 'wrench':
        return <Wrench size={16} className="text-purple-500" />;
      case 'sparkles':
        return <Sparkles size={16} className="text-emerald-500" />;
      case 'filetext':
        return <FileText size={16} className="text-teal-500" />;
      case 'truck':
        return <Truck size={16} className="text-indigo-500" />;
      default:
        return <Receipt size={16} className="text-apple-blue" />;
    }
  };

  // Wizard step state: 1 to 16, and 17 for Day Closed Overview (resumes at last step)
  const [currentStep, setCurrentStep] = useState<number>(() => {
    if (currentClosing?.status === 'CLOSED') return 17;
    return currentClosing?.wizard_step && currentClosing.wizard_step >= 1 && currentClosing.wizard_step <= 16
      ? currentClosing.wizard_step
      : 1;
  });

  const prevIsOpenRef = useRef(isOpen);

  // Keep currentStep aligned ONLY when reopening or resuming
  useEffect(() => {
    const wasJustOpened = isOpen && !prevIsOpenRef.current;
    prevIsOpenRef.current = isOpen;

    if (wasJustOpened) {
      if (currentClosing?.status === 'CLOSED') {
        setCurrentStep(17);
      } else if (currentClosing?.wizard_step && currentClosing.wizard_step >= 1 && currentClosing.wizard_step <= 16) {
        setCurrentStep(currentClosing.wizard_step);
      } else {
        setCurrentStep(1);
      }
    } else if (isOpen && currentClosing?.status === 'CLOSED') {
      setCurrentStep(17);
    }
  }, [isOpen, currentClosing?.status]);

  const [navDirection, setNavDirection] = useState<'next' | 'prev'>('next');

  const goToStep = (step: number) => {
    const s = Math.max(1, Math.min(17, step));
    if (s > currentStep) {
      setNavDirection('next');
    } else if (s < currentStep) {
      setNavDirection('prev');
    }
    setCurrentStep(s);
    if (currentClosing?.status !== 'CLOSED' && s <= 16) {
      setWizardStep(s);
    }
  };

  const [shortcutPressed, setShortcutPressed] = useState<'NEXT' | 'PREV' | null>(null);

  // Keyboard Shortcut Navigation with Badge Press Highlight (Animation #10)
  useEffect(() => {
    if (!isOpen) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'Right')) {
        e.preventDefault();
        setShortcutPressed('NEXT');
        setTimeout(() => setShortcutPressed(null), 280);
        if (currentStep < 16) {
          goToStep(currentStep + 1);
        } else if (currentStep === 16) {
          handleFinishClosing();
        }
      } else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'Left')) {
        e.preventDefault();
        setShortcutPressed('PREV');
        setTimeout(() => setShortcutPressed(null), 280);
        if (currentStep > 1) {
          goToStep(currentStep - 1);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen, currentStep]);

  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showOpeningCashEdit, setShowOpeningCashEdit] = useState(false);
  const [openingCashInput, setOpeningCashInput] = useState(() => (currentClosing?.opening_cash || 0).toString());
  const [openingCashPassword, setOpeningCashPassword] = useState('');
  // Modals for Closed Day in Overview step
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [openingCashError, setOpeningCashError] = useState<string | null>(null);

  // Quick Table & Protection Modals
  const [showAllPendingModal, setShowAllPendingModal] = useState(false);
  const [showAllAdvanceModal, setShowAllAdvanceModal] = useState(false);
  const [showClearCountModal, setShowClearCountModal] = useState(false);
  const [showFinishPasswordModal, setShowFinishPasswordModal] = useState(false);
  const [showErpRequiredModal, setShowErpRequiredModal] = useState(false);

  // Universal Cupertino Delete Confirmation Dialog State
  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmButtonText?: string;
    onConfirm: () => void;
  } | null>(null);

  // Confirmation helper for delete actions
  const confirmDelete = (
    message: string,
    onConfirm: () => void,
    title = 'Delete This Entry?',
    confirmButtonText = 'Delete'
  ) => {
    setDeleteConfirmState({
      isOpen: true,
      title,
      message,
      confirmButtonText,
      onConfirm: () => {
        onConfirm();
        setDeleteConfirmState(null);
      }
    });
  };

  const handleSaveOpeningCash = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setOpeningCashError(null);
    if (!authService.verifyPassword(openingCashPassword)) {
      setOpeningCashError('Incorrect administrator password. Please try again.');
      return;
    }
    const val = parseFloat(openingCashInput);
    if (isNaN(val) || val < 0) {
      setOpeningCashError('Please enter a valid amount.');
      return;
    }
    setOpeningCash(val);
    setShowOpeningCashEdit(false);
    setOpeningCashPassword('');
  };

  // Edit entry modal state for all steps
  const [editingEntry, setEditingEntry] = useState<EditingEntryState | null>(null);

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

  // --- Step 2 Local State: Add Customer Pending (Credit Sales Invoices) ---
  const [pendDate, setPendDate] = useState(() => currentClosing?.date || currentDate);
  const [pendInv, setPendInv] = useState('');
  const [pendCust, setPendCust] = useState('');
  const [pendSalesman, setPendSalesman] = useState(savedSalesmen[0] || 'JOHN');
  const [pendAmt, setPendAmt] = useState('');
  const [pendNotes, setPendNotes] = useState('');
  const [editingPendingCustomer, setEditingPendingCustomer] = useState<PendingCustomerEntry | null>(null);
  const [showCustDropdown, setShowCustDropdown] = useState(false);
  const [selectedCustIndex, setSelectedCustIndex] = useState(-1);

  // Field refs for Enter key bounce in Step 3
  const pendInvRef = useRef<HTMLInputElement>(null);
  const pendCustRef = useRef<HTMLInputElement>(null);
  const pendSalesmanRef = useRef<HTMLSelectElement>(null);
  const pendAmtRef = useRef<HTMLInputElement>(null);
  const pendNotesRef = useRef<HTMLInputElement>(null);
  const custDropdownRef = useRef<HTMLDivElement>(null);
  const custItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Auto-scroll highlighted customer into view during arrow key navigation
  useEffect(() => {
    if (selectedCustIndex >= 0 && custItemRefs.current[selectedCustIndex]) {
      custItemRefs.current[selectedCustIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth'
      });
    }
  }, [selectedCustIndex]);

  // Keypad denomination state for Step 13
  const [keypadDenom, setKeypadDenom] = useState<number | null>(null);

  React.useEffect(() => {
    if (currentClosing?.date) {
      setPendDate(currentClosing.date);
    }
  }, [currentClosing?.date]);

  // Helper to query all open pending invoices across closings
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

        const settledPast = closings
          .filter(c => c.id !== currentClosing?.id)
          .reduce((acc, c) => {
            const pastCash = (c.pending_settled_entries || [])
              .filter(
                s =>
                  String(s.invoice_no || '') === String(p.invoice_no || '') &&
                  String(s.customer || '').toLowerCase() === cust.toLowerCase()
              )
              .reduce((sum, s) => sum + Number(s.amount || 0), 0);
            const pastAdv = (c.cash_advance_settled_entries || [])
              .filter(
                s =>
                  String(s.invoice_no || '') === String(p.invoice_no || '') &&
                  String(s.customer || '').toLowerCase() === cust.toLowerCase()
              )
              .reduce((sum, s) => sum + Number(s.amount || 0), 0);
            return acc + pastCash + pastAdv;
          }, 0);

        const totalSettled = settledCash + settledAdv + settledPast;

        results.push({
          id: p.id,
          date: p.date || currentDate,
          invoice_no: p.invoice_no || 'N/A',
          customer: cust,
          salesman: p.salesman || '',
          notes: p.notes,
          amount: pAmt + settledCash + settledAdv,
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

          const settledPast = closings
            .filter(otherC => otherC.id !== currentClosing?.id && otherC.id !== c.id)
            .reduce((acc, otherC) => {
              const pastCash = (otherC.pending_settled_entries || [])
                .filter(
                  s =>
                    String(s.invoice_no || '') === String(p.invoice_no || '') &&
                    String(s.customer || '').toLowerCase() === cust.toLowerCase()
                )
                .reduce((sum, s) => sum + Number(s.amount || 0), 0);
              const pastAdv = (otherC.cash_advance_settled_entries || [])
                .filter(
                  s =>
                    String(s.invoice_no || '') === String(p.invoice_no || '') &&
                    String(s.customer || '').toLowerCase() === cust.toLowerCase()
                )
                .reduce((sum, s) => sum + Number(s.amount || 0), 0);
              return acc + pastCash + pastAdv;
            }, 0);

          const totalSettled = settledCash + settledAdv + settledPast;
          const rem = Math.max(0, pAmt - (settledCash + settledAdv));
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

  // Matching customers pool for Step 2 auto-suggestions
  const matchingStep2Customers = useMemo(() => {
    const q = pendCust.trim().toLowerCase();
    if (!q) return [];
    const pool = Array.from(new Set([
      ...savedCustomers,
      ...allOpenPendingInvoices.map(i => i.customer),
      ...(currentClosing?.pending_customer_entries || []).map(p => p.customer)
    ])).filter(Boolean);
    return pool.filter(c => c.toLowerCase().includes(q));
  }, [pendCust, savedCustomers, allOpenPendingInvoices, currentClosing?.pending_customer_entries]);

  // Handle keyboard navigation in Customer Name input (ArrowDown, ArrowUp, Enter)
  const handleCustKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingStep2Customers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowCustDropdown(false);
        pendSalesmanRef.current?.focus();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowCustDropdown(true);
      setSelectedCustIndex(prev => {
        const next = (prev < matchingStep2Customers.length - 1 ? prev + 1 : 0);
        setTimeout(() => custItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowCustDropdown(true);
      setSelectedCustIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingStep2Customers.length - 1);
        setTimeout(() => custItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedCustIndex >= 0 && selectedCustIndex < matchingStep2Customers.length)
        ? selectedCustIndex
        : 0;
      if (matchingStep2Customers[targetIdx]) {
        e.preventDefault();
        setPendCust(matchingStep2Customers[targetIdx]);
        setShowCustDropdown(false);
        setSelectedCustIndex(0);
        pendSalesmanRef.current?.focus();
      } else if (pendCust.trim()) {
        e.preventDefault();
        setShowCustDropdown(false);
        pendSalesmanRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowCustDropdown(false);
    }
  };

  const handleAddPendingCustomer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const amt = parseFloat(pendAmt);
    if (isNaN(amt) || amt <= 0 || !pendCust.trim()) return;
    const invNo = pendInv.trim() || 'N/A';
    addPendingCustomer(
      pendDate || currentClosing?.date || currentDate,
      invNo,
      pendCust.trim(),
      pendSalesman.trim() || undefined,
      amt,
      pendNotes.trim() || undefined
    );

    // Keep Invoice #, Customer Name, and Salesman blank for next entry after submit (no auto-increment)
    setPendInv('');
    setPendCust('');
    setPendSalesman('');
    setPendAmt('');
    setPendNotes('');
    setShowCustDropdown(false);
    setSelectedCustIndex(-1);

    // Cursor automatically focuses back to Invoice Number field for next entry
    setTimeout(() => {
      pendInvRef.current?.focus();
    }, 50);
  };

  // Feature 15: Credit Sales Invoice Number Duplicate Warning Check
  const isDuplicatePendingInvoice = useMemo(() => {
    const clean = pendInv.trim().toLowerCase();
    if (!clean) return false;
    return (currentClosing?.pending_customer_entries || []).some(
      p => String(p.invoice_no || '').trim().toLowerCase() === clean
    );
  }, [pendInv, currentClosing?.pending_customer_entries]);

  // --- Step 3 Local State: Cash Settled against Pending Invoices ---
  const [settleCust, setSettleCust] = useState('');
  const [selectedPendingIds, setSelectedPendingIds] = useState<string[]>([]);
  // Single invoice selection / partial settlement
  const [selectedPendingInvoice, setSelectedPendingInvoice] = useState<PendingInvoiceItem | null>(null);
  const [settlePartialAmt, setSettlePartialAmt] = useState('');
  const [settleSalesman, setSettleSalesman] = useState('');
  const [settleDate, setSettleDate] = useState(() => currentDate);
  const [settleNotes, setSettleNotes] = useState('');

  // --- Step 3 Local State: Cash Purchases & Returns ---
  const [purType, setPurType] = useState<'PURCHASE' | 'RETURN'>('PURCHASE');
  const [purSupplier, setPurSupplier] = useState('');
  const [purInv, setPurInv] = useState('');
  const [purAmt, setPurAmt] = useState('');
  const [purNotes, setPurNotes] = useState('');
  const [showSupplierDropdown, setShowSupplierDropdown] = useState(false);
  const [selectedSupplierIndex, setSelectedSupplierIndex] = useState(0);
  const supplierDropdownRef = useRef<HTMLDivElement>(null);
  const supplierItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Matching suppliers for Step 5
  const matchingSuppliers = useMemo(() => {
    const q = purSupplier.trim().toLowerCase();
    const pool = Array.from(new Set(savedSuppliers)).filter(Boolean);
    if (!q) return pool.slice(0, 15);
    return pool.filter(s => s.toLowerCase().includes(q));
  }, [purSupplier, savedSuppliers]);

  const handleSupplierKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingSuppliers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowSupplierDropdown(false);
        purInvRef.current?.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowSupplierDropdown(true);
      setSelectedSupplierIndex(prev => {
        const next = (prev < matchingSuppliers.length - 1 ? prev + 1 : 0);
        setTimeout(() => supplierItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowSupplierDropdown(true);
      setSelectedSupplierIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingSuppliers.length - 1);
        setTimeout(() => supplierItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedSupplierIndex >= 0 && selectedSupplierIndex < matchingSuppliers.length)
        ? selectedSupplierIndex
        : 0;
      if (matchingSuppliers[targetIdx]) {
        e.preventDefault();
        setPurSupplier(matchingSuppliers[targetIdx]);
        setShowSupplierDropdown(false);
        setSelectedSupplierIndex(0);
        purInvRef.current?.focus();
      } else if (purSupplier.trim()) {
        e.preventDefault();
        setShowSupplierDropdown(false);
        purInvRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowSupplierDropdown(false);
    }
  };

  // --- Step 4 Local State: Other Expenses ---
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDesc, setExpDesc] = useState('');
  const [expCar, setExpCar] = useState('');
  const [expAmt, setExpAmt] = useState('');

  // --- Step 5 Local State: Cash Advance Received ---
  const [advRecCust, setAdvRecCust] = useState('');
  const [advRecSerial, setAdvRecSerial] = useState('');
  const [advRecAmt, setAdvRecAmt] = useState('');
  const [showAdvCustDropdown, setShowAdvCustDropdown] = useState(false);
  const [selectedAdvCustIndex, setSelectedAdvCustIndex] = useState(0);
  const advCustDropdownRef = useRef<HTMLDivElement>(null);
  const advCustItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const matchingAdvCustomers = useMemo(() => {
    const q = advRecCust.trim().toLowerCase();
    const pool = Array.from(new Set([
      ...savedCustomers,
      ...allOpenPendingInvoices.map(i => i.customer),
      ...(currentClosing?.cash_advance_received_entries || []).map((e: any) => e.customer)
    ])).filter(Boolean);
    if (!q) return pool.slice(0, 15);
    return pool.filter(c => c.toLowerCase().includes(q));
  }, [advRecCust, savedCustomers, allOpenPendingInvoices, currentClosing?.cash_advance_received_entries]);

  const handleAdvCustKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingAdvCustomers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowAdvCustDropdown(false);
        advRecSerialRef.current?.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowAdvCustDropdown(true);
      setSelectedAdvCustIndex(prev => {
        const next = (prev < matchingAdvCustomers.length - 1 ? prev + 1 : 0);
        setTimeout(() => advCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowAdvCustDropdown(true);
      setSelectedAdvCustIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingAdvCustomers.length - 1);
        setTimeout(() => advCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedAdvCustIndex >= 0 && selectedAdvCustIndex < matchingAdvCustomers.length)
        ? selectedAdvCustIndex
        : 0;
      if (matchingAdvCustomers[targetIdx]) {
        e.preventDefault();
        setAdvRecCust(matchingAdvCustomers[targetIdx]);
        setShowAdvCustDropdown(false);
        setSelectedAdvCustIndex(0);
        advRecSerialRef.current?.focus();
      } else if (advRecCust.trim()) {
        e.preventDefault();
        setShowAdvCustDropdown(false);
        advRecSerialRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowAdvCustDropdown(false);
    }
  };

  // --- Step 6 Local State: Discounts & Customer Tips ---
  const [discCust, setDiscCust] = useState('CASH');
  const [discSalesman, setDiscSalesman] = useState('');
  const [discInv, setDiscInv] = useState('');
  const [discTotal, setDiscTotal] = useState('');
  const [discAmt, setDiscAmt] = useState('');
  const [showDiscCustDropdown, setShowDiscCustDropdown] = useState(false);
  const [selectedDiscCustIndex, setSelectedDiscCustIndex] = useState(0);
  const discCustDropdownRef = useRef<HTMLDivElement>(null);
  const discCustItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const matchingDiscCustomers = useMemo(() => {
    const q = discCust.trim().toLowerCase();
    const pool = Array.from(new Set([
      'CASH',
      ...savedCustomers,
      ...allOpenPendingInvoices.map(i => i.customer),
      ...(currentClosing?.discount_entries || []).map((e: any) => e.customer)
    ])).filter(Boolean);
    if (!q) return pool.slice(0, 15);
    return pool.filter(c => c.toLowerCase().includes(q));
  }, [discCust, savedCustomers, allOpenPendingInvoices, currentClosing?.discount_entries]);

  const handleDiscCustKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingDiscCustomers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowDiscCustDropdown(false);
        discInvRef.current?.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowDiscCustDropdown(true);
      setSelectedDiscCustIndex(prev => {
        const next = (prev < matchingDiscCustomers.length - 1 ? prev + 1 : 0);
        setTimeout(() => discCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowDiscCustDropdown(true);
      setSelectedDiscCustIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingDiscCustomers.length - 1);
        setTimeout(() => discCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedDiscCustIndex >= 0 && selectedDiscCustIndex < matchingDiscCustomers.length)
        ? selectedDiscCustIndex
        : 0;
      if (matchingDiscCustomers[targetIdx]) {
        e.preventDefault();
        setDiscCust(matchingDiscCustomers[targetIdx]);
        setShowDiscCustDropdown(false);
        setSelectedDiscCustIndex(0);
        discInvRef.current?.focus();
      } else if (discCust.trim()) {
        e.preventDefault();
        setShowDiscCustDropdown(false);
        discInvRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowDiscCustDropdown(false);
    }
  };

  // --- Step 7 Local State: Cash Receipts ---
  const [recCust, setRecCust] = useState('');
  const [recInv, setRecInv] = useState('');
  const [recAmt, setRecAmt] = useState('');
  const [recNotes, setRecNotes] = useState('');
  const [showRecCustDropdown, setShowRecCustDropdown] = useState(false);
  const [selectedRecCustIndex, setSelectedRecCustIndex] = useState(0);
  const recCustDropdownRef = useRef<HTMLDivElement>(null);
  const recCustItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const matchingRecCustomers = useMemo(() => {
    const q = recCust.trim().toLowerCase();
    const pool = Array.from(new Set([
      ...savedCustomers,
      ...allOpenPendingInvoices.map(i => i.customer),
      ...(currentClosing?.cash_receipt_entries || []).map((e: any) => e.customer)
    ])).filter(Boolean);
    if (!q) return pool.slice(0, 15);
    return pool.filter(c => c.toLowerCase().includes(q));
  }, [recCust, savedCustomers, allOpenPendingInvoices, currentClosing?.cash_receipt_entries]);

  const handleRecCustKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingRecCustomers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowRecCustDropdown(false);
        recInvRef.current?.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowRecCustDropdown(true);
      setSelectedRecCustIndex(prev => {
        const next = (prev < matchingRecCustomers.length - 1 ? prev + 1 : 0);
        setTimeout(() => recCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowRecCustDropdown(true);
      setSelectedRecCustIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingRecCustomers.length - 1);
        setTimeout(() => recCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedRecCustIndex >= 0 && selectedRecCustIndex < matchingRecCustomers.length)
        ? selectedRecCustIndex
        : 0;
      if (matchingRecCustomers[targetIdx]) {
        e.preventDefault();
        setRecCust(matchingRecCustomers[targetIdx]);
        setShowRecCustDropdown(false);
        setSelectedRecCustIndex(0);
        recInvRef.current?.focus();
      } else if (recCust.trim()) {
        e.preventDefault();
        setShowRecCustDropdown(false);
        recInvRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowRecCustDropdown(false);
    }
  };

  // --- Step 8 Local State: Cash Advance Settled ---
  const [advSetCust, setAdvSetCust] = useState('');
  const [advSetInv, setAdvSetInv] = useState('');
  const [advSetAmt, setAdvSetAmt] = useState('');
  const [advSetPendingId, setAdvSetPendingId] = useState<string | undefined>(undefined);
  const [advSetMode, setAdvSetMode] = useState<'PENDING' | 'NEW'>('PENDING');
  const [selectedAdvPendingInvoice, setSelectedAdvPendingInvoice] = useState<PendingInvoiceItem | null>(null);
  const [selectedAdvPendingIds, setSelectedAdvPendingIds] = useState<string[]>([]);
  const [showAdvSetCustDropdown, setShowAdvSetCustDropdown] = useState(false);
  const [selectedAdvSetCustIndex, setSelectedAdvSetCustIndex] = useState(0);
  const advSetCustDropdownRef = useRef<HTMLDivElement>(null);
  const advSetCustItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const matchingAdvSetCustomers = useMemo(() => {
    const q = advSetCust.trim().toLowerCase();
    const pool = Array.from(new Set([
      ...savedCustomers,
      ...allOpenPendingInvoices.map(i => i.customer),
      ...(currentClosing?.cash_advance_settled_entries || []).map((e: any) => e.customer)
    ])).filter(Boolean);
    if (!q) return pool.slice(0, 15);
    return pool.filter(c => c.toLowerCase().includes(q));
  }, [advSetCust, savedCustomers, allOpenPendingInvoices, currentClosing?.cash_advance_settled_entries]);

  const handleAdvSetCustKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingAdvSetCustomers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowAdvSetCustDropdown(false);
        advSetInvRef.current?.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowAdvSetCustDropdown(true);
      setSelectedAdvSetCustIndex(prev => {
        const next = (prev < matchingAdvSetCustomers.length - 1 ? prev + 1 : 0);
        setTimeout(() => advSetCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowAdvSetCustDropdown(true);
      setSelectedAdvSetCustIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingAdvSetCustomers.length - 1);
        setTimeout(() => advSetCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedAdvSetCustIndex >= 0 && selectedAdvSetCustIndex < matchingAdvSetCustomers.length)
        ? selectedAdvSetCustIndex
        : 0;
      if (matchingAdvSetCustomers[targetIdx]) {
        e.preventDefault();
        setAdvSetCust(matchingAdvSetCustomers[targetIdx]);
        setShowAdvSetCustDropdown(false);
        setSelectedAdvSetCustIndex(0);
        advSetInvRef.current?.focus();
      } else if (advSetCust.trim()) {
        e.preventDefault();
        setShowAdvSetCustDropdown(false);
        advSetInvRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowAdvSetCustDropdown(false);
    }
  };

  // --- Step 9 Local State: Bank Transfer Received ---
  const [btCust, setBtCust] = useState('');
  const [btInv, setBtInv] = useState('');
  const [btAmt, setBtAmt] = useState('');
  const [btPendingId, setBtPendingId] = useState<string | undefined>(undefined);
  const [btMode, setBtMode] = useState<'PENDING' | 'NEW'>('PENDING');
  const [selectedBtPendingInvoice, setSelectedBtPendingInvoice] = useState<PendingInvoiceItem | null>(null);
  const [selectedBtPendingIds, setSelectedBtPendingIds] = useState<string[]>([]);
  const [showBtCustDropdown, setShowBtCustDropdown] = useState(false);
  const [selectedBtCustIndex, setSelectedBtCustIndex] = useState(0);
  const btCustDropdownRef = useRef<HTMLDivElement>(null);
  const btCustItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const matchingBtCustomers = useMemo(() => {
    const q = btCust.trim().toLowerCase();
    const pool = Array.from(new Set([
      ...savedCustomers,
      ...allOpenPendingInvoices.map(i => i.customer),
      ...(currentClosing?.bank_transfer_entries || []).map((e: any) => e.customer)
    ])).filter(Boolean);
    if (!q) return pool.slice(0, 15);
    return pool.filter(c => c.toLowerCase().includes(q));
  }, [btCust, savedCustomers, allOpenPendingInvoices, currentClosing?.bank_transfer_entries]);

  const handleBtCustKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (matchingBtCustomers.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        setShowBtCustDropdown(false);
        btInvRef.current?.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowBtCustDropdown(true);
      setSelectedBtCustIndex(prev => {
        const next = (prev < matchingBtCustomers.length - 1 ? prev + 1 : 0);
        setTimeout(() => btCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setShowBtCustDropdown(true);
      setSelectedBtCustIndex(prev => {
        const next = (prev > 0 ? prev - 1 : matchingBtCustomers.length - 1);
        setTimeout(() => btCustItemRefs.current[next]?.scrollIntoView({ block: 'nearest' }), 10);
        return next;
      });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      const targetIdx = (selectedBtCustIndex >= 0 && selectedBtCustIndex < matchingBtCustomers.length)
        ? selectedBtCustIndex
        : 0;
      if (matchingBtCustomers[targetIdx]) {
        e.preventDefault();
        setBtCust(matchingBtCustomers[targetIdx]);
        setShowBtCustDropdown(false);
        setSelectedBtCustIndex(0);
        btInvRef.current?.focus();
      } else if (btCust.trim()) {
        e.preventDefault();
        setShowBtCustDropdown(false);
        btInvRef.current?.focus();
      }
    } else if (e.key === 'Escape') {
      setShowBtCustDropdown(false);
    }
  };

  // --- Step 10 Local State: Card Payments ---
  const [cardMachine, setCardMachine] = useState<'NETWORK' | 'ADCB1' | 'ADCB2'>('NETWORK');
  const [cardApproval, setCardApproval] = useState('');
  const [cardAmt, setCardAmt] = useState('');

  // Input refs for cursor refocus and Enter key bouncing across all steps
  const purSupplierRef = useRef<HTMLInputElement>(null);
  const purInvRef = useRef<HTMLInputElement>(null);
  const purAmtRef = useRef<HTMLInputElement>(null);

  const expCategoryRef = useRef<HTMLSelectElement>(null);
  const expDescRef = useRef<HTMLInputElement>(null);
  const expCarRef = useRef<HTMLInputElement>(null);
  const expAmtRef = useRef<HTMLInputElement>(null);

  const advRecCustRef = useRef<HTMLInputElement>(null);
  const advRecSerialRef = useRef<HTMLInputElement>(null);
  const advRecAmtRef = useRef<HTMLInputElement>(null);

  const discCustRef = useRef<HTMLInputElement>(null);
  const discInvRef = useRef<HTMLInputElement>(null);
  const discTotalRef = useRef<HTMLInputElement>(null);
  const discAmtRef = useRef<HTMLInputElement>(null);

  const recCustRef = useRef<HTMLInputElement>(null);
  const recInvRef = useRef<HTMLInputElement>(null);
  const recAmtRef = useRef<HTMLInputElement>(null);

  const advSetCustRef = useRef<HTMLInputElement>(null);
  const advSetInvRef = useRef<HTMLInputElement>(null);
  const advSetAmtRef = useRef<HTMLInputElement>(null);

  const btCustRef = useRef<HTMLInputElement>(null);
  const btInvRef = useRef<HTMLInputElement>(null);
  const btAmtRef = useRef<HTMLInputElement>(null);

  const cardAmtRef = useRef<HTMLInputElement>(null);
  const cardApprovalRef = useRef<HTMLInputElement>(null);

  // Bank Transfer Extra State
  const [btCustomerBank, setBtCustomerBank] = useState('');
  const [btShopBank, setBtShopBank] = useState('');
  const [btIsAdvance, setBtIsAdvance] = useState(false);

  // Focus and Navigation Refs for All Steps
  const step1BranchRef = useRef<HTMLSelectElement>(null);
  const step2OpeningCashRef = useRef<HTMLInputElement>(null);
  const step4SearchRef = useRef<HTMLInputElement>(null);
  const step10SearchRef = useRef<HTMLInputElement>(null);
  const step11SearchRef = useRef<HTMLInputElement>(null);
  const btCustBankRef = useRef<HTMLInputElement>(null);
  const btShopBankRef = useRef<HTMLInputElement>(null);
  const denom_1000_Ref = useRef<HTMLInputElement>(null);
  const denomInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const coinsInputRef = useRef<HTMLInputElement>(null);
  const [focusedDenom, setFocusedDenom] = useState<string | null>(null);
  const cashTransferAmtRef = useRef<HTMLInputElement>(null);
  const netSalesAmtRef = useRef<HTMLInputElement>(null);

  // Customer Available Cash Advance across all closings + current session
  const getCustomerAvailableAdvance = (customerName: string): number => {
    if (!customerName || !customerName.trim()) return 0;
    const target = customerName.trim().toLowerCase();
    let totalRec = 0;
    let totalSet = 0;
    closings.forEach(c => {
      (c.cash_advance_received_entries || []).forEach(e => {
        if ((e.customer || '').trim().toLowerCase() === target) {
          totalRec += e.amount || 0;
        }
      });
      (c.cash_advance_settled_entries || []).forEach(e => {
        if ((e.customer || '').trim().toLowerCase() === target) {
          totalSet += e.amount || 0;
        }
      });
    });
    // Add current session entries
    (currentClosing?.cash_advance_received_entries || []).forEach(e => {
      if ((e.customer || '').trim().toLowerCase() === target) {
        totalRec += e.amount || 0;
      }
    });
    (currentClosing?.cash_advance_settled_entries || []).forEach(e => {
      if ((e.customer || '').trim().toLowerCase() === target) {
        totalSet += e.amount || 0;
      }
    });
    return Math.max(0, normalizeCurrency(totalRec - totalSet));
  };

  const customerAvailableAdvance = useMemo(() => {
    return getCustomerAvailableAdvance(settleCust);
  }, [settleCust, closings, currentClosing]);

  const advCustAvailableAdvance = useMemo(() => {
    return getCustomerAvailableAdvance(advSetCust);
  }, [advSetCust, closings, currentClosing]);

  // Cash Advance Received History across all sessions
  const allAdvanceReceivedHistory = useMemo(() => {
    const list: Array<CashAdvanceReceivedEntry & { closingDate?: string; branchName?: string }> = [];
    closings.forEach(c => {
      const bName = branches.find(b => b.id === c.branch_id)?.name || c.branch_id;
      (c.cash_advance_received_entries || []).forEach(e => {
        list.push({ ...e, closingDate: c.date, branchName: bName });
      });
    });
    (currentClosing?.cash_advance_received_entries || []).forEach(e => {
      if (!list.some(item => item.id === e.id)) {
        list.push({ ...e, closingDate: currentClosing.date, branchName: selectedBranch?.name });
      }
    });
    return list.sort((a, b) => (b.date || b.closingDate || '').localeCompare(a.date || a.closingDate || ''));
  }, [closings, currentClosing, branches, selectedBranch]);

  // Global Step Transition Auto-Focus (Skipping date, focusing search or primary input)
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      switch (currentStep) {
        case 1:
          step1BranchRef.current?.focus();
          break;
        case 2:
          step2OpeningCashRef.current?.focus();
          break;
        case 3:
          pendInvRef.current?.focus();
          break;
        case 4:
          step4SearchRef.current?.focus();
          break;
        case 5:
          purSupplierRef.current?.focus();
          break;
        case 6:
          expCategoryRef.current?.focus();
          break;
        case 7:
          advRecCustRef.current?.focus();
          break;
        case 8:
          discCustRef.current?.focus();
          discCustRef.current?.select();
          break;
        case 9:
          recCustRef.current?.focus();
          break;
        case 10:
          step10SearchRef.current?.focus();
          break;
        case 11:
          btCustRef.current?.focus();
          break;
        case 12:
          cardAmtRef.current?.focus();
          break;
        case 13:
          denom_1000_Ref.current?.focus();
          break;
        case 14:
          cashTransferAmtRef.current?.focus();
          break;
        case 15:
          netSalesAmtRef.current?.focus();
          break;
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [currentStep, isOpen]);

  // Global Keyboard Shortcuts: Shift + ArrowRight (Next / Finish), Shift + ArrowLeft (Previous)
  useEffect(() => {
    if (!isOpen) return;
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (
        showFinishPasswordModal ||
        showClearCountModal ||
        showAllPendingModal ||
        showAllAdvanceModal ||
        showWhatsAppModal ||
        showUnlockModal ||
        showDeleteModal ||
        showErpRequiredModal ||
        deleteConfirmState?.isOpen ||
        editingEntry ||
        editingPendingCustomer
      ) {
        return;
      }

      if (e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentStep < 16) {
          goToStep(currentStep + 1);
        } else if (currentStep === 16) {
          handleFinishClosing();
        }
      } else if (e.shiftKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentStep > 1 && currentStep <= 16) {
          goToStep(currentStep - 1);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, [
    isOpen,
    currentStep,
    showFinishPasswordModal,
    showClearCountModal,
    showAllPendingModal,
    showAllAdvanceModal,
    showWhatsAppModal,
    showUnlockModal,
    showDeleteModal,
    showErpRequiredModal,
    deleteConfirmState,
    editingEntry,
    editingPendingCustomer
  ]);

  // Exact matching for specific chosen customer name (prevents mixing e.g. Timoor-01 and Timoor-02)
  const openPendingInvoicesForCustomer = useMemo(() => {
    if (!settleCust.trim()) return [];
    const target = settleCust.trim().toLowerCase();
    return allOpenPendingInvoices.filter(i => i.customer.trim().toLowerCase() === target);
  }, [settleCust, allOpenPendingInvoices]);

  const openPendingInvoicesForAdvCustomer = useMemo(() => {
    if (!advSetCust.trim()) return [];
    const target = advSetCust.trim().toLowerCase();
    return allOpenPendingInvoices.filter(i => i.customer.trim().toLowerCase() === target);
  }, [advSetCust, allOpenPendingInvoices]);

  const openPendingInvoicesForBtCustomer = useMemo(() => {
    if (!btCust.trim()) return [];
    const target = btCust.trim().toLowerCase();
    return allOpenPendingInvoices.filter(i => i.customer.trim().toLowerCase() === target);
  }, [btCust, allOpenPendingInvoices]);

  // Settle multi-selected pending invoices
  const handleSettleMultiPending = () => {
    const toSettle = openPendingInvoicesForCustomer.filter(i => selectedPendingIds.includes(i.id));
    if (toSettle.length === 0) return;

    addMultiplePendingSettled(
      toSettle.map(item => ({
        customer: item.customer,
        invoice_no: item.invoice_no,
        salesman: item.salesman,
        amount: item.remainingAmount,
        date: currentClosing?.date || currentDate,
        pending_entry_id: item.id,
        original_pending_amount: item.amount,
        notes: `Multi-invoice settlement during guided sales closing`
      }))
    );

    setSelectedPendingIds([]);
  };

  // Select a single pending invoice to settle with partial or full amount
  const handleSelectPendingInvoiceToSettle = (inv: PendingInvoiceItem) => {
    setSelectedPendingInvoice(inv);
    setSettleCust(inv.customer);
    setSettlePartialAmt(inv.remainingAmount.toString());
    setSettleSalesman(inv.salesman || '');
    setSettleDate(inv.date || currentDate);
    setSettleNotes(`Partial/settlement for Inv #${inv.invoice_no}`);
  };

  // Submit single partial or full settlement
  const handleSettleSinglePartial = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedPendingInvoice) return;
    const amt = parseFloat(settlePartialAmt);
    if (isNaN(amt) || amt <= 0) return;

    addPendingSettled(
      selectedPendingInvoice.customer,
      selectedPendingInvoice.invoice_no,
      settleSalesman,
      amt,
      settleDate,
      selectedPendingInvoice.id,
      selectedPendingInvoice.amount,
      settleNotes
    );

    setSelectedPendingInvoice(null);
    setSettlePartialAmt('');
    setSettleNotes('');
  };

  // Add Step 3: Cash Purchase / Return
  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(purAmt);
    if (!purSupplier.trim() || isNaN(amt) || amt <= 0) return;
    addCashPurchase(purSupplier.trim(), purInv.trim(), amt, purType, purNotes.trim() || undefined);
    saveSupplier(purSupplier.trim());
    setPurSupplier('');
    setPurInv('');
    setPurAmt('');
    setPurNotes('');
    setShowSupplierDropdown(false);
    setSelectedSupplierIndex(0);
    purSupplierRef.current?.focus();
  };

  // Add Step 4: Expense
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmt);
    if (!expDesc.trim() || isNaN(amt) || amt <= 0) return;
    addOtherExpense(expCategory, expDesc.trim(), amt, expCar.trim() || undefined);
    setExpDesc('');
    setExpCar('');
    setExpAmt('');
    expCategoryRef.current?.focus();
  };

  // Add Step 5: Advance Received
  const handleAddAdvanceReceived = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(advRecAmt);
    if (!advRecCust.trim() || isNaN(amt) || amt <= 0) return;
    addCashAdvanceReceived(advRecCust.trim(), amt, advRecSerial.trim());
    saveCustomer(advRecCust.trim());
    setAdvRecCust('');
    setAdvRecSerial('');
    setAdvRecAmt('');
    setShowAdvCustDropdown(false);
    setSelectedAdvCustIndex(0);
    advRecCustRef.current?.focus();
  };

  // Add Step 6: Discount & Customer Tip
  const handleAddDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    const disc = parseFloat(discAmt);
    const tot = parseFloat(discTotal) || 0;
    if (isNaN(disc) || disc === 0) return;
    addDiscount(
      discInv.trim() || `DISC-${Date.now().toString().slice(-4)}`,
      discCust.trim() || 'CASH',
      discSalesman.trim() || undefined,
      tot,
      disc
    );
    setDiscInv('');
    setDiscTotal('');
    setDiscAmt('');
    setShowDiscCustDropdown(false);
    setSelectedDiscCustIndex(0);
    discCustRef.current?.focus();
    discCustRef.current?.select();
  };

  // Add Step 7: Cash Receipt
  const handleAddReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(recAmt);
    if (!recCust.trim() || isNaN(amt) || amt <= 0) return;
    addCashReceipt(recCust.trim(), recInv.trim(), amt, recNotes.trim() || undefined);
    setRecCust('');
    setRecInv('');
    setRecAmt('');
    setRecNotes('');
    setShowRecCustDropdown(false);
    setSelectedRecCustIndex(0);
    recCustRef.current?.focus();
  };

  // Add Step 8: Advance Settled (supports settling against pending invoices or new invoices)
  const handleAddAdvanceSettled = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(advSetAmt);
    if (!advSetCust.trim() || isNaN(amt) || amt <= 0) return;
    addCashAdvanceSettled(advSetCust.trim(), amt, advSetInv.trim() || undefined, advSetPendingId);
    setAdvSetCust('');
    setAdvSetInv('');
    setAdvSetAmt('');
    setAdvSetPendingId(undefined);
    setSelectedAdvPendingInvoice(null);
    setSelectedAdvPendingIds([]);
    setShowAdvSetCustDropdown(false);
    setSelectedAdvSetCustIndex(0);
    advSetCustRef.current?.focus();
  };

  // Add Step 9: Bank Transfer (supports settling against pending invoices or new invoices)
  const handleAddBankTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(btAmt);
    if (!btCust.trim() || isNaN(amt) || amt <= 0) return;
    addBankTransfer(
      btCust.trim(),
      btInv.trim() || 'N/A',
      amt,
      btPendingId,
      btCustomerBank.trim() || undefined,
      btShopBank.trim() || undefined,
      btIsAdvance
    );
    setBtCust('');
    setBtInv('');
    setBtAmt('');
    setBtCustomerBank('');
    setBtShopBank('');
    setBtIsAdvance(false);
    setBtPendingId(undefined);
    setSelectedBtPendingInvoice(null);
    setSelectedBtPendingIds([]);
    setShowBtCustDropdown(false);
    setSelectedBtCustIndex(0);
    btCustRef.current?.focus();
  };

  // Add Step 10: Card Payment (Amount first and mandatory, approval code optional, no invoice no)
  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(cardAmt);
    if (isNaN(amt) || amt <= 0) return;
    const approval = cardApproval.trim() || undefined;
    if (cardMachine === 'ADCB1') {
      addAdcb1Card(amt, approval);
    } else if (cardMachine === 'ADCB2') {
      addAdcb2Card(amt, approval);
    } else {
      addNetworkCard(amt, approval);
    }
    setCardApproval('');
    setCardAmt('');
    cardAmtRef.current?.focus();
  };

  // Final Step 16: Finish and Close Day
  const handleFinishClosing = () => {
    if (currentClosing?.status !== 'CLOSED') {
      const erpSales = currentClosing?.net_sales;
      if (!erpSales || isNaN(erpSales) || erpSales <= 0) {
        setShowErpRequiredModal(true);
        return;
      }
      setShowFinishPasswordModal(true);
    } else {
      goToStep(17);
    }
  };

  // Handler for Temporary Closing Day Lock
  const handleTemporaryLock = () => {
    lockDayTemporarily(currentStep);
    onClose();
  };

  // Step Titles Definition (Steps 1 to 16)
  const stepTitles = [
    'Session Details & Branch Selection',
    'Opening Cash Balance',
    'Pending Credit Sales Invoices',
    'Cash Settled against Pending Invoices',
    'Purchases by Cash / Bill Settlements',
    'Other Daily Expenses',
    'Cash Advance Received (Inflow)',
    'Discounts & Customer Tips',
    'Cash Receipts (Credit Invoices)',
    'Cash Advance Settled (Outflow)',
    'Bank Transfer Received',
    'Card Payments Received (POS)',
    'Cash Drawer Physical Count',
    'Cash Transfer to Safe / HO',
    'Total Net Sales (ERP Entry)',
    'Review Closing & Reconciliation'
  ];

  // ALL HOOKS FINISHED: Early return if not open
  if (!isOpen) return null;

  const isClosed = currentClosing?.status === 'CLOSED';
  const variationDisplay = getVariationDisplay(
    currentClosing?.variation ?? 0,
    currentClosing?.financial_status || 'BALANCED'
  ) || {
    label: 'BALANCED',
    amount: '0.00',
    textColor: 'text-emerald-600 dark:text-emerald-400',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
  };

  const currentStepTitle =
    currentStep >= 1 && currentStep <= 16 ? stepTitles[currentStep - 1] : 'Overview / Day Closed';

  // Comprehensive 2-Column Inflow vs Outflow Statement Breakdown
  const renderReconciliationBreakdown = (isReview: boolean) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
      {/* Left Column: Receipts / Inflows (Sub Total 2) */}
      <div className="rounded-2xl border border-sky-500/20 dark:border-sky-400/20 bg-white dark:bg-[#18181b] overflow-hidden shadow-sm flex flex-col justify-between ring-1 ring-sky-500/10">
        <div>
          <div className="p-3.5 bg-sky-500/10 dark:bg-sky-500/20 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse" />
              <span className="font-black text-apple-gray-900 dark:text-white uppercase tracking-wider text-[11px]">
                Receipts / Inflows
              </span>
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-sky-500 text-white shadow-sm">
              Sub Total 2
            </span>
          </div>

          <div className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
            {/* Branch & Date */}
            <div className="p-2.5 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-500 font-medium">Session Branch & Date</span>
                <div className="font-bold text-apple-gray-900 dark:text-white text-[11px]">
                  {selectedBranch?.name} • {formatFullDate(currentDate)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 1</span>
                </button>
              )}
            </div>

            {/* Opening Cash */}
            <div className="p-2.5 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Opening Cash Balance</span>
                <div className="font-mono font-black text-sm text-sky-600 dark:text-sky-400">
                  {formatAED(currentClosing?.opening_cash || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 2</span>
                </button>
              )}
            </div>

            {/* Net Sales */}
            <div className="p-2.5 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div className="space-y-0.5">
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Total Net Sales (Manual ERP Entry)</span>
                <div className="font-mono font-black text-base text-blue-600 dark:text-sky-400">
                  {formatAED(currentClosing?.net_sales || 0)}
                </div>
                <div className="text-[10px] text-apple-gray-400 pl-2 border-l-2 border-sky-500/30 space-y-0.5 mt-0.5">
                  <div>• Cash Sales [Net - VAT]: <span className="font-mono font-bold text-sky-600 dark:text-sky-300">{formatAED(currentClosing?.cash_sales || 0)}</span></div>
                  <div>• 5% UAE VAT: <span className="font-mono font-bold text-teal-600 dark:text-teal-300">{formatAED(currentClosing?.vat_amount || 0)}</span></div>
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(15)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 transition-all flex items-center gap-1 shrink-0 self-start mt-1"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 15</span>
                </button>
              )}
            </div>

            {/* Cash Advance Received */}
            <div className="p-2.5 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Cash Advance Received</span>
                <div className="font-mono font-black text-sm text-sky-600 dark:text-sky-400">
                  {formatAED(currentClosing?.cash_advance_received || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(7)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 7</span>
                </button>
              )}
            </div>

            {/* Cash Receipts */}
            <div className="p-2.5 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Cash Receipts (Credit Invoices)</span>
                <div className="font-mono font-black text-sm text-sky-600 dark:text-sky-400">
                  {formatAED(currentClosing?.cash_receipts || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(9)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 9</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sub Total 2, Variation & Grand Total Footer */}
        <div className="p-3.5 bg-sky-500/[0.03] dark:bg-sky-500/[0.06] border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between font-black text-sm p-2 rounded-xl bg-sky-500/10 dark:bg-sky-500/20 border border-sky-500/20">
            <span className="text-sky-700 dark:text-sky-300 font-extrabold uppercase tracking-wide text-xs">SUB TOTAL 2 (COLLECTIONS)</span>
            <span className="font-mono font-black text-base text-sky-600 dark:text-sky-300">{formatAED(currentClosing?.sub_total_2 || 0)}</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-black/[0.04] dark:border-white/[0.06]">
            <span className="text-apple-gray-500 font-semibold">VARIATION (Sub 1 - Sub 2)</span>
            <span className={`font-mono font-bold px-2 py-0.5 rounded-lg ${
              (currentClosing?.variation || 0) < -0.005 || currentClosing?.financial_status === 'SHORT'
                ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20'
                : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
            }`}>
              {variationDisplay.label} ({variationDisplay.amount})
            </span>
          </div>
          <div className="flex items-center justify-between font-black text-sm pt-1 border-t border-black/[0.04] dark:border-white/[0.06]">
            <span className="text-apple-gray-900 dark:text-white font-extrabold uppercase tracking-wide text-xs">GRAND TOTAL</span>
            <span className="font-mono font-black text-base text-apple-gray-900 dark:text-white">{formatAED(currentClosing?.grand_total || 0)}</span>
          </div>
        </div>
      </div>

      {/* Right Column: Payments & Settlements (Sub Total 1) */}
      <div className="rounded-2xl border border-purple-500/20 dark:border-purple-400/20 bg-white dark:bg-[#18181b] overflow-hidden shadow-sm flex flex-col justify-between ring-1 ring-purple-500/10">
        <div>
          <div className="p-3.5 bg-purple-500/10 dark:bg-purple-500/20 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse" />
              <span className="font-black text-apple-gray-900 dark:text-white uppercase tracking-wider text-[11px]">
                Payments & Settlements
              </span>
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-purple-600 text-white shadow-sm">
              Sub Total 1
            </span>
          </div>

          <div className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
            {/* Cash Advance Settled */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Cash Advance Settled</span>
                <div className="font-mono font-black text-sm text-purple-600 dark:text-purple-400">
                  {formatAED(currentClosing?.cash_advance_settled || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(10)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 10</span>
                </button>
              )}
            </div>

            {/* Cash Transfer */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Cash Transfer to Safe / HO</span>
                <div className="font-mono font-black text-sm text-violet-600 dark:text-violet-400">
                  {formatAED(currentClosing?.cash_transfer || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(14)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 14</span>
                </button>
              )}
            </div>

            {/* Purchases */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Purchases by Cash (Net)</span>
                <div className="font-mono font-black text-sm text-rose-600 dark:text-rose-400">
                  {formatAED(currentClosing?.purchases || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(5)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 5</span>
                </button>
              )}
            </div>

            {/* Other Expenses */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Other Daily Expenses</span>
                <div className="font-mono font-black text-sm text-amber-600 dark:text-amber-400">
                  {formatAED(currentClosing?.other_expenses || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 6</span>
                </button>
              )}
            </div>

            {/* Discounts & Tips */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Discounts & Customer Tips</span>
                <div className="font-mono font-black text-sm text-indigo-600 dark:text-indigo-400">
                  {formatAED(currentClosing?.discount_total || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(8)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 8</span>
                </button>
              )}
            </div>

            {/* Bank Transfer Received */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Bank Transfer Received</span>
                <div className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                  {formatAED(currentClosing?.bank_transfer || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(11)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 11</span>
                </button>
              )}
            </div>

            {/* Cards */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div className="space-y-0.5">
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Total Card Payments (POS)</span>
                <div className="font-mono font-black text-sm text-cyan-600 dark:text-cyan-400">
                  {formatAED(currentClosing?.card_payments_total || 0)}
                </div>
                <div className="text-[10px] text-apple-gray-400 pl-2 border-l-2 border-purple-500/30 space-y-0.5 mt-0.5">
                  <div>• Network POS: <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{formatAED(currentClosing?.card_network_total || 0)}</span></div>
                  <div>• ADCB Machine 1: <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{formatAED(currentClosing?.card_adcb1_total || 0)}</span></div>
                  <div>• ADCB Machine 2: <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{formatAED(currentClosing?.card_adcb2_total || 0)}</span></div>
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(12)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0 self-start mt-1"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 12</span>
                </button>
              )}
            </div>

            {/* Cash Settled vs Pending (Info) */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Cash Settled vs Pending (Info)</span>
                <div className="font-mono font-bold text-xs text-apple-gray-500 dark:text-apple-gray-400">
                  {formatAED(currentClosing?.cash_settled_pending || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 4</span>
                </button>
              )}
            </div>

            {/* Pending Credit Sales Invoices Today */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Pending Credit Sales Today</span>
                <div className="font-mono font-black text-sm text-rose-500 dark:text-rose-400">
                  {formatAED((currentClosing?.pending_customer_entries || []).reduce((s, p) => s + Number(p.amount || 0), 0))}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 3</span>
                </button>
              )}
            </div>

            {/* Cash Drawer Count */}
            <div className="p-2 px-3 flex items-center justify-between hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
              <div>
                <span className="text-apple-gray-600 dark:text-apple-gray-400 font-medium">Drawer Cash Physical Count</span>
                <div className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                  {formatAED(currentClosing?.drawer_cash_total || 0)}
                </div>
              </div>
              {isReview && (
                <button
                  type="button"
                  onClick={() => goToStep(13)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center gap-1 shrink-0"
                >
                  <ArrowUpRight size={11} className="shrink-0" />
                  <span>Step 13</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sub Total 1, Closing Cash & Status Footer */}
        <div className="p-3.5 bg-purple-500/[0.03] dark:bg-purple-500/[0.06] border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-apple-gray-500 font-semibold">Expected Closing Cash (Sub 2 - Sub 1)</span>
            <span className="font-mono font-black text-sm text-purple-600 dark:text-purple-400">{formatAED(currentClosing?.closing_cash || 0)}</span>
          </div>
          <div className="flex items-center justify-between font-black text-sm p-2 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 border border-purple-500/20">
            <span className="text-purple-700 dark:text-purple-300 font-extrabold uppercase tracking-wide text-xs">SUB TOTAL 1 (PAYMENTS)</span>
            <span className="font-mono font-black text-base text-purple-600 dark:text-purple-300">{formatAED(currentClosing?.sub_total_1 || 0)}</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-black/[0.04] dark:border-white/[0.06]">
            <span className="text-apple-gray-500 font-bold uppercase tracking-wide text-[10px]">Financial Status</span>
            <div className="flex items-center gap-1.5">
              <StatusBadge status={currentClosing?.financial_status || 'BALANCED'} size="sm" />
              {currentClosing?.variation !== 0 && (
                <span className={`font-mono font-bold text-xs ${
                  (currentClosing?.variation || 0) < -0.005 || currentClosing?.financial_status === 'SHORT'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}>
                  ({variationDisplay.amount})
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-xl animate-backdrop-blur">
        <div className="w-full max-w-5xl h-[94vh] max-h-[950px] flex flex-col bg-white dark:bg-[#161618] rounded-[24px] sm:rounded-[30px] shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden animate-spring-modal">
          {/* TOP BAR: Brand, Step Indicator, Mini-Ticker & Actions */}
          <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] bg-apple-gray-50/70 dark:bg-black/20 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              {/* Brand, Progress Ring and Step title */}
              <div className="flex items-center gap-3 min-w-0">
                {/* Stepper Progress Ring Radial Fill (Animation #12) */}
                <ProgressRing
                  currentStep={currentStep}
                  totalSteps={16}
                  size={38}
                  strokeWidth={3.5}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-apple-blue">
                      {currentStep <= 16 ? `Step ${currentStep} of 16` : 'Closing Completed'}
                    </span>
                    <span className="text-apple-gray-400">•</span>
                    <span className="text-xs font-semibold text-apple-gray-500 dark:text-apple-gray-400 truncate">
                      {selectedBranch?.name || 'Branch'} ({formatFullDate(currentDate)})
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight truncate">
                    {currentStepTitle}
                  </h2>
                </div>
              </div>

              {/* Action Buttons: Temporary Lock Closing Day & Save & Exit */}
              <div className="flex items-center gap-2 shrink-0">
                {!isClosed && (
                  <button
                    type="button"
                    onClick={handleTemporaryLock}
                    className="h-9 px-3 rounded-cupertino-btn bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-xs font-bold flex items-center gap-1.5 transition-all btn-tactile"
                    title="Temporarily lock closing day and preserve all entered data"
                  >
                    <Lock size={13} />
                    <span>Lock Day</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3 rounded-cupertino-btn bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-apple-gray-700 dark:text-apple-gray-300 text-xs font-bold flex items-center gap-1.5 transition-all btn-tactile"
                  title="Save & return to Daily Closing page"
                >
                  <X size={15} />
                  <span className="hidden sm:inline">Save & Exit</span>
                </button>
              </div>
            </div>

            {/* Visual Step Progress Bar with Laser Pulse Flow (Animation #12) */}
            {currentStep <= 16 && (
              <div className="w-full bg-black/[0.04] dark:bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-apple-blue via-cyan-400 to-apple-blue animate-laser-flow bg-[length:200%_100%] rounded-full shadow-[0_0_10px_rgba(6,182,212,0.5)] transition-all duration-300"
                  style={{ width: `${(currentStep / 16) * 100}%` }}
                />
              </div>
            )}

            {/* Live Financial Mini-Ticker */}
            <div className="flex items-center justify-between text-xs py-1 px-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.03] dark:border-white/[0.04] overflow-x-auto gap-4">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-apple-gray-400 font-medium">Sub Total 2 (Receipts):</span>
                <span className="font-mono font-bold text-apple-blue">
                  <NumberTicker value={currentClosing?.sub_total_2 || 0} format={formatAED} />
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-apple-gray-400 font-medium">Sub Total 1 (Payments):</span>
                <span className="font-mono font-bold text-apple-gray-800 dark:text-apple-gray-200">
                  <NumberTicker value={currentClosing?.sub_total_1 || 0} format={formatAED} />
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-apple-gray-400 font-medium">Drawer Cash:</span>
                <span className="font-mono font-bold text-apple-gray-800 dark:text-apple-gray-200">
                  <NumberTicker value={currentClosing?.drawer_cash_total || 0} format={formatAED} />
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-apple-gray-400 font-medium">Reconciliation:</span>
                <StatusBadge status={currentClosing?.financial_status || 'BALANCED'} size="sm" />
                {currentClosing?.variation !== 0 && (
                  <span className={`font-mono font-bold text-xs ${
                    (currentClosing?.variation || 0) < -0.005 || currentClosing?.financial_status === 'SHORT'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    ({variationDisplay.amount})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* MAIN WORK AREA: Individual Step Forms & Tables */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {/* Feature 2: Concurrent Session Conflict Lockout Alert Banner */}
            {sessionConflict?.hasConflict && (
              <div className="max-w-5xl mx-auto mb-4 p-4 rounded-2xl bg-amber-500/15 border-2 border-amber-500/40 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md animate-in fade-in">
                <div className="flex items-start sm:items-center gap-3">
                  <AlertTriangle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" size={20} />
                  <div>
                    <div className="font-black text-xs uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      Concurrent Session Conflict Lockout
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 leading-relaxed">
                      <strong>{sessionConflict.username}</strong> is actively editing this branch closing session (last activity: {new Date(sessionConflict.timestamp).toLocaleTimeString()}).
                      Simultaneous edits will cause race conditions or overwrite data.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={takeOverSession}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 shadow-sm transition-all active:scale-95"
                >
                  Take Over Session Lock
                </button>
              </div>
            )}
            {/* STEP 1: SESSION DETAILS & BRANCH SELECTION */}
            <div key={currentStep} className={navDirection === 'next' ? 'animate-slide-left' : 'animate-slide-right'}>
            {currentStep === 1 && (
              <div className="max-w-3xl mx-auto py-4 sm:py-6 space-y-6 animate-in fade-in">
                <div className="p-6 sm:p-7 rounded-[28px] bg-apple-gray-50/80 dark:bg-black/30 border border-black/[0.08] dark:border-white/[0.08] space-y-6 shadow-sm">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-apple-blue">
                      Step 1 of 16 • Session Setup
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight mt-0.5">
                      Session Details & Branch Selection
                    </h3>
                    <p className="text-xs text-apple-gray-500 mt-1">
                      Select store branch and closing statement date to launch or resume daily reconciliation.
                    </p>
                  </div>

                  {/* 1. Branch Selector */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block uppercase tracking-wider">
                      Store Branch *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {branches.map(b => {
                        const isSelected = (selectedBranch?.id || selectedBranchId) === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBranchId(b.id)}
                            className={`p-4 rounded-2xl text-left border transition-all flex items-center justify-between ${
                              isSelected
                                ? 'bg-apple-blue/10 border-apple-blue text-apple-blue shadow-cupertino-sm'
                                : 'bg-white dark:bg-[#1f1f22] border-black/[0.06] dark:border-white/[0.08] text-apple-gray-800 dark:text-apple-gray-200 hover:border-apple-blue/50'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-black text-sm">{b.name}</span>
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-500">
                                  {b.code}
                                </span>
                              </div>
                              <p className="text-[11px] text-apple-gray-400 mt-0.5">{b.address || 'Store Location'}</p>
                            </div>
                            {isSelected ? (
                              <div className="w-6 h-6 rounded-full bg-apple-blue text-white flex items-center justify-center shrink-0">
                                <CheckCircle2 size={16} />
                              </div>
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-black/20 dark:border-white/20 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Statement Date Selection */}
                  <div className="space-y-3 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                    <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-gray-300 block uppercase tracking-wider">
                      Statement Date *
                    </label>

                    {/* Quick Date Toggles: Today & Yesterday */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setCurrentDate(getTodayUAEDateString())}
                        className={`py-3.5 px-4 rounded-2xl border text-center transition-all font-bold text-xs flex items-center justify-center gap-2 ${
                          currentDate === getTodayUAEDateString()
                            ? 'bg-apple-blue text-white border-apple-blue shadow-cupertino-sm'
                            : 'bg-white dark:bg-[#1f1f22] border-black/[0.06] dark:border-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 hover:border-apple-blue/40'
                        }`}
                      >
                        <Calendar size={15} />
                        <span>Today ({formatFullDate(getTodayUAEDateString())})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCurrentDate(getYesterdayUAEDateString())}
                        className={`py-3.5 px-4 rounded-2xl border text-center transition-all font-bold text-xs flex items-center justify-center gap-2 ${
                          currentDate === getYesterdayUAEDateString()
                            ? 'bg-apple-blue text-white border-apple-blue shadow-cupertino-sm'
                            : 'bg-white dark:bg-[#1f1f22] border-black/[0.06] dark:border-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 hover:border-apple-blue/40'
                        }`}
                      >
                        <Calendar size={15} />
                        <span>Yesterday ({formatFullDate(getYesterdayUAEDateString())})</span>
                      </button>
                    </div>

                    {/* Custom Date Input with Calendar Icon */}
                    <div className="relative pt-1">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-apple-gray-400">
                        <Calendar size={16} />
                      </div>
                      <input
                        type="date"
                        value={currentDate}
                        max={getTodayUAEDateString()}
                        onChange={e => e.target.value && setCurrentDate(e.target.value)}
                        className="w-full h-12 pl-10 pr-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>
                  </div>

                  {/* Summary & Proceed Button */}
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#1f1f22] border border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-apple-gray-400 block">Current Selection</span>
                      <div className="text-sm font-black text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2 mt-0.5">
                        <span>{selectedBranch?.name}</span>
                        <span>•</span>
                        <span className="font-mono text-apple-blue">{formatFullDate(currentDate)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="h-11 px-6 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-black shadow-cupertino-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                    >
                      <span>Proceed to Opening Cash</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: OPENING CASH */}
            {currentStep === 2 && (
              <div className="max-w-2xl mx-auto py-6 space-y-6 animate-in fade-in">
                <div className="p-6 rounded-[24px] bg-apple-blue/[0.04] dark:bg-apple-blue/[0.08] border border-apple-blue/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-apple-blue">
                        Inflow Balance Brought Forward
                      </span>
                      <h3 className="text-xl font-black text-apple-gray-900 dark:text-apple-gray-100">
                        Opening Cash Balance
                      </h3>
                      <p className="text-xs text-apple-gray-500 mt-0.5">
                        Automatic from Yesterday's Closing Cash balance.
                      </p>
                    </div>

                    {!isClosed && (
                      <button
                        type="button"
                        onClick={() => setShowOpeningCashEdit(!showOpeningCashEdit)}
                        className="p-2 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue transition-colors flex items-center gap-1 text-xs font-bold"
                      >
                        <Pencil size={14} />
                        <span>{showOpeningCashEdit ? 'Cancel' : 'Edit Amount'}</span>
                      </button>
                    )}
                  </div>

                  <div className="p-5 rounded-2xl bg-white dark:bg-[#1f1f22] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                    <span className="text-sm font-semibold text-apple-gray-600 dark:text-apple-gray-300">
                      Opening Cash Amount
                    </span>
                    <span className="text-3xl font-black font-mono text-apple-blue tabular-nums">
                      {formatAED(currentClosing?.opening_cash || 0)}
                    </span>
                  </div>

                  {showOpeningCashEdit && (
                    <form onSubmit={handleSaveOpeningCash} className="p-4 rounded-2xl bg-white dark:bg-[#1f1f22] border border-apple-blue/30 space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200">
                        <Lock size={14} className="text-amber-500" />
                        <span>Security Authorization: Update Opening Cash</span>
                      </div>

                      {openingCashError && (
                        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                          {openingCashError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            New Opening Cash (AED) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={openingCashInput}
                            onChange={e => setOpeningCashInput(e.target.value)}
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] font-mono font-bold text-base focus:outline-none focus:ring-2 focus:ring-apple-blue"
                            placeholder="0.00"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Administrator Password *
                          </label>
                          <input
                            type="password"
                            required
                            autoFocus
                            value={openingCashPassword}
                            onChange={e => setOpeningCashPassword(e.target.value)}
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                            placeholder="Enter password to authorize"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowOpeningCashEdit(false);
                            setOpeningCashError(null);
                            setOpeningCashPassword('');
                          }}
                          className="px-4 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-apple-gray-700 dark:text-apple-gray-300 font-bold text-xs hover:bg-black/[0.1]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 h-10 rounded-xl bg-apple-blue text-white font-bold text-xs hover:bg-apple-blue-hover shadow-cupertino-sm flex items-center gap-1.5"
                        >
                          <Lock size={13} />
                          <span>Authorize & Update</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.04] dark:border-white/[0.06] flex items-start gap-2.5 text-xs text-apple-gray-600 dark:text-apple-gray-400">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>
                      This amount is automatically included in <strong>Sub Total 2 (Receipts DHS)</strong> for financial reconciliation.
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: PENDING CREDIT SALES INVOICES */}
            {currentStep === 3 && (
              <div className="space-y-5 max-w-5xl mx-auto animate-in fade-in">
                {/* Single Row Form to Add New Customer Pending Entry */}
                <form
                  onSubmit={handleAddPendingCustomer}
                  className="p-4 sm:p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        <span>Pending Credit Sales Invoices</span>
                      </h3>
                      <p className="text-[11px] text-apple-gray-500">
                        Record credit sales issued today. Press <strong>Enter</strong> to bounce between fields without mouse.
                      </p>
                    </div>
                  </div>

                  {/* Straight Single Horizontal Row */}
                  <div className="flex flex-col lg:flex-row items-stretch lg:items-end gap-2 text-xs">
                    {/* 1. Invoice Date (compact, read-only/fixed for today) */}
                    <div className="w-full lg:w-28 shrink-0">
                      <label className="text-[10px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        value={pendDate}
                        max={getTodayUAEDateString()}
                        onChange={e => setPendDate(e.target.value)}
                        className="w-full h-10 px-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    {/* 2. Invoice Number */}
                    <div className="w-full lg:w-28 shrink-0">
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold text-apple-gray-500 uppercase">
                          Invoice #
                        </label>
                        {isDuplicatePendingInvoice && (
                          <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1 py-0.5 rounded">
                            Duplicate #
                          </span>
                        )}
                      </div>
                      <input
                        ref={pendInvRef}
                        type="text"
                        autoFocus
                        placeholder="e.g. 10928"
                        value={pendInv}
                        onChange={e => setPendInv(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            pendCustRef.current?.focus();
                          }
                        }}
                        className={`w-full h-10 px-3 rounded-xl border bg-white dark:bg-[#1f1f22] text-xs font-mono font-bold focus:outline-none focus:ring-2 ${
                          isDuplicatePendingInvoice
                            ? 'border-amber-500 ring-2 ring-amber-500/30 text-amber-900 dark:text-amber-200'
                            : 'border-black/10 dark:border-white/10 focus:ring-apple-blue'
                        }`}
                      />
                      {isDuplicatePendingInvoice && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1 mt-1 animate-in fade-in">
                          <AlertCircle size={11} className="shrink-0" />
                          <span>Warning: Invoice #{pendInv} is already registered today</span>
                        </div>
                      )}
                    </div>

                    {/* 3. Customer Name with Dropdown Menu & Keyboard Navigation */}
                    <div className="relative flex-1 min-w-[150px]">
                      <label className="text-[10px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Customer Name *
                      </label>
                      <input
                        ref={pendCustRef}
                        type="text"
                        required
                        placeholder="Type customer name..."
                        value={pendCust}
                        onChange={e => {
                          setPendCust(e.target.value);
                          setShowCustDropdown(true);
                          setSelectedCustIndex(0);
                        }}
                        onFocus={() => {
                          if (pendCust.trim()) {
                            setShowCustDropdown(true);
                            setSelectedCustIndex(0);
                          }
                        }}
                        onKeyDown={handleCustKeyDown}
                        className="w-full h-10 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-black text-rose-500 dark:text-rose-400 focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />

                      {/* Dropdown Menu below Customer Name without header, first item selected by default */}
                      {showCustDropdown && matchingStep2Customers.length > 0 && (
                        <div
                          ref={custDropdownRef}
                          className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring animate-filter-fade scrollbar-thin"
                        >
                          {matchingStep2Customers.map((c, idx) => (
                            <button
                              key={c}
                              ref={el => { custItemRefs.current[idx] = el; }}
                              type="button"
                              onClick={() => {
                                setPendCust(c);
                                setShowCustDropdown(false);
                                setSelectedCustIndex(0);
                                pendSalesmanRef.current?.focus();
                              }}
                              style={{ animationDelay: `${idx * 20}ms` }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-black transition-colors flex items-center justify-between animate-menu-cascade ${
                                idx === selectedCustIndex
                                  ? 'bg-apple-blue text-white shadow-sm'
                                  : 'text-rose-500 dark:text-rose-400 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                              }`}
                            >
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 4. Salesman */}
                    <div className="w-full lg:w-28 shrink-0">
                      <label className="text-[10px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Salesman
                      </label>
                      <select
                        ref={pendSalesmanRef}
                        value={pendSalesman}
                        onChange={e => setPendSalesman(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            pendAmtRef.current?.focus();
                          }
                        }}
                        className="w-full h-10 px-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      >
                        {savedSalesmen.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* 5. Pending Amount */}
                    <div className="w-full lg:w-28 shrink-0">
                      <label className="text-[10px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Amount (AED) *
                      </label>
                      <input
                        ref={pendAmtRef}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        placeholder="0.00"
                        value={pendAmt}
                        onChange={e => setPendAmt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            pendNotesRef.current?.focus();
                          }
                        }}
                        className="w-full h-10 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    {/* 6. Notes (Optional) */}
                    <div className="flex-1 min-w-[110px]">
                      <label className="text-[10px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Notes (Optional)
                      </label>
                      <input
                        ref={pendNotesRef}
                        type="text"
                        placeholder="Notes..."
                        value={pendNotes}
                        onChange={e => setPendNotes(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddPendingCustomer(e);
                          }
                        }}
                        className="w-full h-10 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    {/* 7. Add Button */}
                    <div className="shrink-0">
                      <button
                        type="submit"
                        disabled={isClosed || !pendCust.trim() || !pendAmt}
                        className="h-10 px-4 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-cupertino-sm transition-all active:scale-95 disabled:opacity-40"
                      >
                        <Plus size={15} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Table of Today's Entered Pending Invoices (Strictly Today's by Invoice Date) */}
                {(() => {
                  const todayDate = currentClosing?.date || currentDate;
                  const todaysInvoices = (currentClosing?.pending_customer_entries || []).filter(
                    p => p.date === todayDate
                  );
                  const totalTodayAmt = todaysInvoices.reduce((s, p) => s + (p.amount || 0), 0);

                  return (
                    <div className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-700 dark:text-apple-gray-300">
                            Today's Entered Pending Invoices ({todaysInvoices.length})
                          </h4>
                          <p className="text-[11px] text-apple-gray-400">
                            Credit sales recorded specifically for {formatFullDate(currentDate)}
                          </p>
                        </div>
                        <div className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          Total Today: {formatAED(totalTodayAmt)}
                        </div>
                      </div>

                      {todaysInvoices.length === 0 ? (
                        <div className="p-8 text-center text-xs text-apple-gray-400 bg-white dark:bg-[#1f1f22] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                          No customer pending entries recorded for today yet. Use the single-row form above to add credit invoices issued today.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1f1f22]">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-black/[0.02] dark:bg-white/[0.03] text-apple-gray-400 uppercase font-bold text-[10px] border-b border-black/[0.04] dark:border-white/[0.06]">
                              <tr>
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Invoice #</th>
                                <th className="py-2.5 px-3">Customer</th>
                                <th className="py-2.5 px-3">Salesman</th>
                                <th className="py-2.5 px-3">Notes</th>
                                <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                                {!isClosed && <th className="py-2.5 px-3 text-right">Actions</th>}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                              {todaysInvoices.map(p => (
                                <tr key={p.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.01]">
                                  <td className="py-2.5 px-3 font-mono text-[11px] text-apple-gray-500">{p.date}</td>
                                  <td className="py-2.5 px-3 font-mono font-bold">#{p.invoice_no}</td>
                                  <td className="py-2.5 px-3 font-black text-rose-500 dark:text-rose-400">{p.customer}</td>
                                  <td className="py-2.5 px-3 text-apple-gray-600 dark:text-apple-gray-300">{p.salesman || '—'}</td>
                                  <td className="py-2.5 px-3 text-apple-gray-500 max-w-[150px] truncate">{p.notes || '—'}</td>
                                  <td className="py-2.5 px-3 text-right font-mono font-bold text-apple-gray-900 dark:text-white">
                                    {formatAED(p.amount)}
                                  </td>
                                  {!isClosed && (
                                    <td className="py-2.5 px-3 text-right">
                                      <div className="flex items-center justify-end gap-1">
                                        <button
                                          type="button"
                                          onClick={() => setEditingPendingCustomer(p)}
                                          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-apple-gray-500 hover:text-apple-blue"
                                          title="Edit entry"
                                        >
                                          <Pencil size={13} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => removePendingCustomer(p.id)}
                                          className="p-1 rounded-lg hover:bg-rose-500/10 text-apple-gray-400 hover:text-rose-500"
                                          title="Delete entry"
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
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* STEP 4: CASH SETTLED AGAINST PENDING INVOICES */}
            {currentStep === 4 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                {/* Search & Multi-Select Settlement */}
                <div className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                        Settle Open Pending Invoices
                      </h3>
                      <p className="text-xs text-apple-gray-500">
                        Select customer to view all outstanding invoices and settle partial or full amounts directly inside each tile.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAllPendingModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
                      title="View all open pending credit invoices across all sessions"
                    >
                      <History size={14} />
                      <span>All Pending Invoices</span>
                    </button>
                  </div>

                  <CustomerPendingPicker
                    inputRef={step4SearchRef}
                    autoFocus={currentStep === 4}
                    allPendingInvoices={allOpenPendingInvoices}
                    selectedCustomer={settleCust}
                    onSelectCustomer={cust => {
                      setSettleCust(cust);
                      setSelectedPendingIds([]);
                    }}
                    onClearCustomer={() => {
                      setSettleCust('');
                      setSelectedPendingIds([]);
                    }}
                    savedCustomers={savedCustomers}
                    disabled={isClosed}
                    label="Customer Selection"
                    placeholder="Search customer (e.g. TIMOOR)..."
                  />

                  {/* Customer Available Advance Credit Banner & Settle Action */}
                  {settleCust.trim() && customerAvailableAdvance > 0 && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                          <Coins size={16} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            Available Advance Credit: <span className="font-mono font-black text-sm">{formatAED(customerAvailableAdvance)}</span>
                          </div>
                          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                            Customer has unused advance cash that can settle these pending invoices directly.
                          </p>
                        </div>
                      </div>

                      {selectedPendingIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const selectedInvoices = openPendingInvoicesForCustomer.filter(i => selectedPendingIds.includes(i.id));
                            let remainingCredit = customerAvailableAdvance;
                            selectedInvoices.forEach(inv => {
                              if (remainingCredit <= 0) return;
                              const amtToSettle = Math.min(remainingCredit, inv.remainingAmount);
                              const isFull = amtToSettle >= inv.remainingAmount - 0.001;
                              addCashAdvanceSettled(inv.customer, amtToSettle, inv.invoice_no, inv.id, {
                                invoice_date: inv.date,
                                salesman: inv.salesman,
                                settlement_type: isFull ? 'full' : 'partial',
                                original_amount: inv.amount,
                                remaining_amount: Math.max(0, normalizeCurrency(inv.remainingAmount - amtToSettle)),
                                notes: isFull ? 'Fully settled using advance credit' : `Partially settled (${formatAED(amtToSettle)} of ${formatAED(inv.remainingAmount)})`
                              });
                              remainingCredit = normalizeCurrency(remainingCredit - amtToSettle);
                            });
                            setSettleCust('');
                            setSelectedPendingIds([]);
                            setTimeout(() => step4SearchRef.current?.focus(), 50);
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-cupertino-sm flex items-center gap-1.5 shrink-0 transition-all active:scale-95"
                        >
                          <CheckCircle2 size={14} />
                          <span>
                            Settle Selected via Advance Credit
                            {(() => {
                              const selectedInvoices = openPendingInvoicesForCustomer.filter(i => selectedPendingIds.includes(i.id));
                              const totalSelected = selectedInvoices.reduce((sum, inv) => sum + inv.remainingAmount, 0);
                              return totalSelected > customerAvailableAdvance ? ` (Max ${formatAED(customerAvailableAdvance)})` : '';
                            })()}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Exceeds Advance Warning Banner (Same as Step 10) */}
                  {settleCust.trim() && (() => {
                    const selectedInvoices = openPendingInvoicesForCustomer.filter(i => selectedPendingIds.includes(i.id));
                    const totalSelected = selectedInvoices.reduce((sum, inv) => sum + inv.remainingAmount, 0);
                    if (totalSelected > customerAvailableAdvance && customerAvailableAdvance > 0) {
                      return (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2 animate-in fade-in animate-warning-tilt">
                          <AlertCircle size={15} className="shrink-0 text-amber-500" />
                          <span>
                            <strong>Advance Warning:</strong> Selected invoices ({formatAED(totalSelected)}) exceed available advance ({formatAED(customerAvailableAdvance)}). Settle will allocate up to {formatAED(customerAvailableAdvance)} across invoices, and the rest remains open in pending.
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* If customer selected, show their open invoices as compact tiles */}
                  {settleCust.trim() && (
                    <div className="space-y-3 pt-2">
                      <PendingInvoiceTiles
                        customerName={settleCust}
                        invoices={openPendingInvoicesForCustomer}
                        selectedIds={selectedPendingIds}
                        onToggleSelect={id => {
                          setSelectedPendingIds(prev =>
                            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
                          );
                        }}
                        onSelectAll={() => setSelectedPendingIds(openPendingInvoicesForCustomer.map(i => i.id))}
                        onDeselectAll={() => setSelectedPendingIds([])}
                        onSettleSingle={(inv, amount) => {
                          addPendingSettled(
                            inv.customer,
                            inv.invoice_no,
                            inv.salesman,
                            amount,
                            currentDate,
                            inv.id,
                            inv.amount,
                            amount < inv.remainingAmount ? `Partial (${amount} of ${inv.remainingAmount})` : 'Settled from pending list'
                          );
                          setSettleCust('');
                          setSelectedPendingIds([]);
                          setTimeout(() => step4SearchRef.current?.focus(), 50);
                        }}
                        onBulkSettle={items => {
                          addMultiplePendingSettled(
                            items.map(({ inv, amount }) => ({
                              customer: inv.customer,
                              invoice_no: inv.invoice_no,
                              salesman: inv.salesman,
                              amount,
                              date: currentDate,
                              pending_entry_id: inv.id,
                              original_pending_amount: inv.amount,
                              notes: amount < inv.remainingAmount ? `Partial (${amount} of ${inv.remainingAmount})` : 'Settled from pending list'
                            }))
                          );
                          setSettleCust('');
                          setSelectedPendingIds([]);
                          setTimeout(() => step4SearchRef.current?.focus(), 50);
                        }}
                        actionTitle="Settle"
                        isClosed={isClosed}
                      />
                    </div>
                  )}
                </div>

                {/* Table of Invoices Settled Today (Cash + Advance) */}
                {(() => {
                  const combinedSettled: Array<{
                    id: string;
                    source: 'CASH' | 'ADVANCE';
                    customer: string;
                    invoice_no: string;
                    salesman?: string;
                    notes?: string;
                    amount: number;
                    rawEntry: any;
                  }> = [];

                  (currentClosing?.pending_settled_entries || []).forEach(e => {
                    combinedSettled.push({
                      id: e.id,
                      source: 'CASH',
                      customer: e.customer,
                      invoice_no: e.invoice_no,
                      salesman: e.salesman,
                      notes: e.notes,
                      amount: e.amount,
                      rawEntry: e
                    });
                  });

                  (currentClosing?.cash_advance_settled_entries || []).forEach(e => {
                    combinedSettled.push({
                      id: e.id,
                      source: 'ADVANCE',
                      customer: e.customer,
                      invoice_no: e.invoice_no || 'N/A',
                      salesman: e.salesman,
                      notes: e.notes || (e.settlement_type === 'partial' ? 'Advance settled (partial)' : 'Advance settled'),
                      amount: e.amount,
                      rawEntry: e
                    });
                  });

                  const totalCombined = combinedSettled.reduce((sum, item) => sum + item.amount, 0);
                  const cashTotal = (currentClosing?.pending_settled_entries || []).reduce((s, e) => s + e.amount, 0);
                  const advTotal = (currentClosing?.cash_advance_settled_entries || []).reduce((s, e) => s + e.amount, 0);

                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                            Settled Invoices Recorded Today ({combinedSettled.length})
                          </h4>
                          {advTotal > 0 && cashTotal > 0 && (
                            <span className="text-[11px] text-apple-gray-400">
                              (Cash: {formatAED(cashTotal)} • Advance: {formatAED(advTotal)})
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-xs text-apple-blue">
                          Total: {formatAED(totalCombined)}
                        </span>
                      </div>

                      {combinedSettled.length > 0 ? (
                        <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                              <tr>
                                <th className="py-2.5 px-3">Customer</th>
                                <th className="py-2.5 px-3">Invoice No</th>
                                <th className="py-2.5 px-3 text-center">Method</th>
                                <th className="py-2.5 px-3">Salesman</th>
                                <th className="py-2.5 px-3">Notes</th>
                                <th className="py-2.5 px-3 text-right">Settled Amount</th>
                                <th className="py-2.5 px-3 text-center">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                              {combinedSettled.map(item => (
                                <tr key={`${item.source}-${item.id}`} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                                  <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">
                                    {item.customer}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono">{item.invoice_no}</td>
                                  <td className="py-2.5 px-3 text-center">
                                    {item.source === 'ADVANCE' ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                        Advance
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-apple-blue/10 text-apple-blue border border-apple-blue/20">
                                        Cash
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-apple-gray-500">{item.salesman || '—'}</td>
                                  <td className="py-2.5 px-3 text-apple-gray-400 text-[11px]">{item.notes || '—'}</td>
                                  <td className="py-2.5 px-3 text-right font-mono font-bold text-apple-blue">
                                    {formatAED(item.amount)}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    {!isClosed && (
                                      <div className="flex items-center justify-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (item.source === 'ADVANCE') {
                                              setEditingEntry({ table: 'ADV_SET', id: item.id, data: { ...item.rawEntry } });
                                            } else {
                                              setEditingEntry({ table: 'PENDING_SETTLED', id: item.id, data: { ...item.rawEntry } });
                                            }
                                          }}
                                          className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                          title={`Edit ${item.source === 'ADVANCE' ? 'Advance' : 'Cash'} Settled Amount`}
                                        >
                                          <Pencil size={13} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (item.source === 'ADVANCE') {
                                              confirmDelete('Are you sure you want to delete this settled advance entry? Any linked pending invoice balance will be restored.', () => removeCashAdvanceSettled(item.id));
                                            } else {
                                              confirmDelete('Are you sure you want to delete this settled pending invoice? The customer balance will be restored.', () => removePendingSettled(item.id));
                                            }
                                          }}
                                          className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                          title="Delete & restore balance"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                          No settled pending invoices recorded today yet.
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* STEP 5: PURCHASES BY CASH / BILL SETTLEMENTS */}
            {currentStep === 5 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                <form onSubmit={handleAddPurchase} className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                      Add Cash Purchase / Return
                    </h3>
                    <p className="text-xs text-apple-gray-500">
                      Record cash paid to suppliers or refunds returned from suppliers.
                    </p>
                  </div>

                  {/* Highly Visible Purchase vs Return Toggle Cards with Elastic Glide */}
                  <div className="relative grid grid-cols-2 p-1.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] pt-1.5">
                    {/* Elastic gliding pill indicator */}
                    <div
                      className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] rounded-xl elastic-glider pointer-events-none ${
                        purType === 'PURCHASE'
                          ? 'left-1.5 bg-rose-500/15 border border-rose-500/40 shadow-sm ring-1 ring-rose-500/20'
                          : 'left-[calc(50%+3px)] bg-emerald-500/15 border border-emerald-500/40 shadow-sm ring-1 ring-emerald-500/20'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setPurType('PURCHASE')}
                      className={`relative z-10 p-3 sm:p-3.5 rounded-xl text-left transition-all flex items-center gap-2.5 sm:gap-3 ${
                        purType === 'PURCHASE'
                          ? 'text-rose-600 dark:text-rose-400 font-semibold'
                          : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-rose-500'
                      }`}
                    >
                      <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        purType === 'PURCHASE' ? 'bg-rose-500 text-white shadow-sm' : 'bg-black/[0.05] dark:bg-white/[0.08]'
                      }`}>
                        <ArrowDownLeft size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black uppercase tracking-wider truncate">Purchase (Outflow)</div>
                        <div className="text-[11px] opacity-80 hidden sm:block truncate">Cash paid out to supplier</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPurType('RETURN')}
                      className={`relative z-10 p-3 sm:p-3.5 rounded-xl text-left transition-all flex items-center gap-2.5 sm:gap-3 ${
                        purType === 'RETURN'
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-emerald-500'
                      }`}
                    >
                      <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        purType === 'RETURN' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-black/[0.05] dark:bg-white/[0.08]'
                      }`}>
                        <ArrowUpRight size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black uppercase tracking-wider truncate">Return (Refund Inflow)</div>
                        <div className="text-[11px] opacity-80 hidden sm:block truncate">Refund cash received back</div>
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-black/[0.04] dark:border-white/[0.06]">
                    <div className="relative">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Supplier *
                      </label>
                      <input
                        ref={purSupplierRef}
                        type="text"
                        required
                        value={purSupplier}
                        onChange={e => {
                          setPurSupplier(e.target.value);
                          setShowSupplierDropdown(true);
                          setSelectedSupplierIndex(0);
                        }}
                        onFocus={() => {
                          if (matchingSuppliers.length > 0) {
                            setShowSupplierDropdown(true);
                            setSelectedSupplierIndex(0);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowSupplierDropdown(false), 200);
                        }}
                        onKeyDown={handleSupplierKeyDown}
                        placeholder="Supplier name"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                      {showSupplierDropdown && matchingSuppliers.length > 0 && (
                        <div
                          ref={supplierDropdownRef}
                          onMouseDown={e => e.preventDefault()}
                          className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring scrollbar-thin"
                        >
                          {matchingSuppliers.map((s, idx) => (
                            <button
                              key={s}
                              ref={el => { supplierItemRefs.current[idx] = el; }}
                              type="button"
                              onClick={() => {
                                setPurSupplier(s);
                                setShowSupplierDropdown(false);
                                setSelectedSupplierIndex(0);
                                purInvRef.current?.focus();
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                                idx === selectedSupplierIndex
                                  ? 'bg-apple-blue text-white shadow-sm'
                                  : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                              }`}
                            >
                              <span>{s}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Invoice No
                      </label>
                      <input
                        ref={purInvRef}
                        type="text"
                        value={purInv}
                        onChange={e => setPurInv(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            purAmtRef.current?.focus();
                          }
                        }}
                        placeholder="Inv #"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Amount (AED) *
                      </label>
                      <input
                        ref={purAmtRef}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={purAmt}
                        onChange={e => setPurAmt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddPurchase(e);
                          }
                        }}
                        placeholder="0.00"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full h-11 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Plus size={15} />
                        <span>Add Entry</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Table of purchases */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Cash Purchases & Returns Today ({currentClosing?.purchases_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-gray-800 dark:text-apple-gray-200">
                      Net Total: {formatAED(currentClosing?.purchases || 0)}
                    </span>
                  </div>

                  {(currentClosing?.purchases_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Type</th>
                            <th className="py-2.5 px-3">Supplier</th>
                            <th className="py-2.5 px-3">Invoice No</th>
                            <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.purchases_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02] animate-row-highlight">
                              <td className="py-2.5 px-3">
                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md ${
                                  entry.type === 'RETURN'
                                    ? 'bg-emerald-500/10 text-emerald-600'
                                    : 'bg-rose-500/10 text-rose-600'
                                }`}>
                                  {entry.type === 'RETURN' ? 'Return' : 'Purchase'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">
                                {entry.supplier}
                              </td>
                              <td className="py-2.5 px-3 font-mono">{entry.invoice_no || '—'}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold">
                                {entry.type === 'RETURN' ? `+${formatAED(entry.amount)}` : formatAED(entry.amount)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'PURCHASES', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Purchase"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this purchase entry?', () => removeCashPurchase(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Purchase"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No purchases or returns recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6: OTHER DAILY EXPENSES */}
            {currentStep === 6 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                {/* Dynamic Quick-Expense Tile Grid (Feature 2) */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#161618] border border-black/[0.06] dark:border-white/[0.08] shadow-cupertino-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase font-bold tracking-wider text-apple-gray-500 dark:text-apple-gray-400">
                      ⚡ Quick-Expense One-Tap Shortcuts
                    </span>
                    <span className="text-[10px] text-apple-gray-400">
                      Click tile to auto-fill category & description
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {quickExpenseTiles.map(tile => (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => {
                          setExpCategory(tile.category);
                          setExpDesc(tile.defaultDescription);
                          setTimeout(() => {
                            expCarRef.current?.focus();
                          }, 50);
                        }}
                        className="p-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] hover:border-apple-blue hover:bg-apple-blue/5 dark:hover:bg-apple-blue/10 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 text-center group cursor-pointer"
                        title={`Click to fill ${tile.category}: ${tile.defaultDescription}`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#202023] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                          {renderExpenseIcon(tile.icon)}
                        </div>
                        <span className="text-[11px] font-bold text-apple-gray-800 dark:text-apple-gray-200 truncate w-full">
                          {tile.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleAddExpense} className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                      Record Other Daily Expenses
                    </h3>
                    <p className="text-xs text-apple-gray-500">
                      Enter petty cash expenses, petrol/fuel, transport, or stationery.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                    <div className="sm:col-span-1 lg:col-span-3">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Category *
                      </label>
                      <select
                        ref={expCategoryRef}
                        value={expCategory}
                        onChange={e => setExpCategory(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            expCategoryRef.current?.blur();
                          } else if (e.key === 'Enter') {
                            e.preventDefault();
                            expDescRef.current?.focus();
                          }
                        }}
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      >
                        {EXPENSE_CATEGORIES.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-1 lg:col-span-3">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Description *
                      </label>
                      <input
                        ref={expDescRef}
                        type="text"
                        required
                        value={expDesc}
                        onChange={e => setExpDesc(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            expCarRef.current?.focus();
                          }
                        }}
                        placeholder="e.g. Office water cans"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="sm:col-span-1 lg:col-span-2">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Note
                      </label>
                      <input
                        ref={expCarRef}
                        type="text"
                        value={expCar}
                        onChange={e => setExpCar(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            expAmtRef.current?.focus();
                          }
                        }}
                        placeholder="e.g. Vehicle # or note"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="sm:col-span-1 lg:col-span-2">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Amount (AED) *
                      </label>
                      <input
                        ref={expAmtRef}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={expAmt}
                        onChange={e => setExpAmt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddExpense(e);
                          }
                        }}
                        placeholder="0.00"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-2 flex items-end">
                      <button
                        type="submit"
                        className="w-full h-11 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Plus size={15} />
                        <span>Add Expense</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Table of expenses */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Expenses Recorded Today ({currentClosing?.other_expenses_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-gray-800 dark:text-apple-gray-200">
                      Total: {formatAED(currentClosing?.other_expenses || 0)}
                    </span>
                  </div>

                  {(currentClosing?.other_expenses_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Category</th>
                            <th className="py-2.5 px-3">Description</th>
                            <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.other_expenses_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02] animate-row-highlight">
                              <td className="py-2.5 px-3 font-semibold text-apple-blue">
                                {entry.category}
                              </td>
                              <td className="py-2.5 px-3 text-apple-gray-800 dark:text-apple-gray-200">
                                {entry.description} {entry.car_details && <span className="text-apple-gray-400">({entry.car_details})</span>}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold">
                                {formatAED(entry.amount)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'EXPENSES', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Expense"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this expense entry?', () => removeOtherExpense(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Expense"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No other expenses recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 7: CASH ADVANCE RECEIVED (INFLOW) */}
            {currentStep === 7 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                <form onSubmit={handleAddAdvanceReceived} className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                        Cash Advance Received (Inflow)
                      </h3>
                      <p className="text-xs text-apple-gray-500">
                        Cash advance collected from customers against orders (Cash Receipt book serial number).
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAllAdvanceModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
                      title="View all cash advances received history across all sessions"
                    >
                      <History size={14} />
                      <span>Advance History</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="relative">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Customer *
                      </label>
                      <input
                        ref={advRecCustRef}
                        type="text"
                        required
                        value={advRecCust}
                        onChange={e => {
                          setAdvRecCust(e.target.value);
                          setShowAdvCustDropdown(true);
                          setSelectedAdvCustIndex(0);
                        }}
                        onFocus={() => {
                          if (matchingAdvCustomers.length > 0) {
                            setShowAdvCustDropdown(true);
                            setSelectedAdvCustIndex(0);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowAdvCustDropdown(false), 200);
                        }}
                        onKeyDown={handleAdvCustKeyDown}
                        placeholder="Customer name"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                      {showAdvCustDropdown && matchingAdvCustomers.length > 0 && (
                        <div
                          ref={advCustDropdownRef}
                          onMouseDown={e => e.preventDefault()}
                          className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring scrollbar-thin"
                        >
                          {matchingAdvCustomers.map((c, idx) => (
                            <button
                              key={c}
                              ref={el => { advCustItemRefs.current[idx] = el; }}
                              type="button"
                              onClick={() => {
                                setAdvRecCust(c);
                                setShowAdvCustDropdown(false);
                                setSelectedAdvCustIndex(0);
                                advRecSerialRef.current?.focus();
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                                idx === selectedAdvCustIndex
                                  ? 'bg-apple-blue text-white shadow-sm'
                                  : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                              }`}
                            >
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Receipt Serial No *
                      </label>
                      <input
                        ref={advRecSerialRef}
                        type="text"
                        required
                        value={advRecSerial}
                        onChange={e => setAdvRecSerial(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            advRecAmtRef.current?.focus();
                          }
                        }}
                        placeholder="Receipt book S/N"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                        Amount (AED) *
                      </label>
                      <input
                        ref={advRecAmtRef}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={advRecAmt}
                        onChange={e => setAdvRecAmt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddAdvanceReceived(e);
                          }
                        }}
                        placeholder="0.00"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full h-11 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Plus size={15} />
                        <span>Add Advance</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Cash Advances Received Today ({currentClosing?.cash_advance_received_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-blue">
                      Total: {formatAED(currentClosing?.cash_advance_received || 0)}
                    </span>
                  </div>

                  {(currentClosing?.cash_advance_received_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Receipt Serial No</th>
                            <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.cash_advance_received_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                              <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                              <td className="py-2.5 px-3 font-mono">{entry.serial_no}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-apple-blue">{formatAED(entry.amount)}</td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'ADV_REC', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Advance Received"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this cash advance received entry?', () => removeCashAdvanceReceived(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Entry"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No cash advance received entries recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 8: DISCOUNTS & CUSTOMER TIPS */}
            {currentStep === 8 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                <form onSubmit={handleAddDiscount} className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                      Discounts & Customer Tips
                    </h3>
                    <p className="text-xs text-apple-gray-500">
                      Customer defaults to 'CASH'. Enter positive for discount given, or negative for customer extra tip.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    <div className="relative">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Customer</label>
                      <input
                        ref={discCustRef}
                        type="text"
                        value={discCust}
                        onChange={e => {
                          setDiscCust(e.target.value);
                          setShowDiscCustDropdown(true);
                          setSelectedDiscCustIndex(0);
                        }}
                        onFocus={e => {
                          e.target.select();
                          if (matchingDiscCustomers.length > 0) {
                            setShowDiscCustDropdown(true);
                            setSelectedDiscCustIndex(0);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowDiscCustDropdown(false), 200);
                        }}
                        onKeyDown={handleDiscCustKeyDown}
                        placeholder="CASH"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                      {showDiscCustDropdown && matchingDiscCustomers.length > 0 && (
                        <div
                          ref={discCustDropdownRef}
                          onMouseDown={e => e.preventDefault()}
                          className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring scrollbar-thin"
                        >
                          {matchingDiscCustomers.map((c, idx) => (
                            <button
                              key={c}
                              ref={el => { discCustItemRefs.current[idx] = el; }}
                              type="button"
                              onClick={() => {
                                setDiscCust(c);
                                setShowDiscCustDropdown(false);
                                setSelectedDiscCustIndex(0);
                                discInvRef.current?.focus();
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                                idx === selectedDiscCustIndex
                                  ? 'bg-apple-blue text-white shadow-sm'
                                  : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                              }`}
                            >
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Invoice No</label>
                      <input
                        ref={discInvRef}
                        type="text"
                        value={discInv}
                        onChange={e => setDiscInv(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            discTotalRef.current?.focus();
                          }
                        }}
                        placeholder="Optional"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Total Bill (AED)</label>
                      <input
                        ref={discTotalRef}
                        type="number"
                        step="0.01"
                        value={discTotal}
                        onChange={e => setDiscTotal(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            discAmtRef.current?.focus();
                          }
                        }}
                        placeholder="0.00"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Discount (AED) *</label>
                      <input
                        ref={discAmtRef}
                        type="number"
                        step="0.01"
                        required
                        value={discAmt}
                        onChange={e => setDiscAmt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddDiscount(e);
                          }
                        }}
                        placeholder="0.00 (- for tip)"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full h-11 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Plus size={15} />
                        <span>Add Discount</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Discounts & Tips Recorded Today ({currentClosing?.discount_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-gray-800 dark:text-apple-gray-200">
                      Total: {formatAED(currentClosing?.discount_total || 0)}
                    </span>
                  </div>

                  {(currentClosing?.discount_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Invoice No</th>
                            <th className="py-2.5 px-3 text-right">Bill Total</th>
                            <th className="py-2.5 px-3 text-right">Discount</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.discount_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                              <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                              <td className="py-2.5 px-3 font-mono">{entry.invoice_no || '—'}</td>
                              <td className="py-2.5 px-3 text-right font-mono">{formatAED(entry.total_amount)}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold">
                                {entry.discount_amount < 0 ? (
                                  <span className="text-emerald-600">Tip: +{formatAED(Math.abs(entry.discount_amount))}</span>
                                ) : (
                                  <span className="text-rose-600">{formatAED(entry.discount_amount)}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'DISCOUNT', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Discount"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this discount/tip entry?', () => removeDiscount(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Discount"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No discounts or customer tips recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 9: CASH RECEIPTS (CREDIT INVOICES) */}
            {currentStep === 9 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                <form onSubmit={handleAddReceipt} className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                      Cash Receipts (Credit Invoices)
                    </h3>
                    <p className="text-xs text-apple-gray-500">
                      Cash received directly from credit customers for previous invoices.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="relative">
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Customer *</label>
                      <input
                        ref={recCustRef}
                        type="text"
                        required
                        value={recCust}
                        onChange={e => {
                          setRecCust(e.target.value);
                          setShowRecCustDropdown(true);
                          setSelectedRecCustIndex(0);
                        }}
                        onFocus={() => {
                          if (matchingRecCustomers.length > 0) {
                            setShowRecCustDropdown(true);
                            setSelectedRecCustIndex(0);
                          }
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowRecCustDropdown(false), 200);
                        }}
                        onKeyDown={handleRecCustKeyDown}
                        placeholder="Customer name"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                      {showRecCustDropdown && matchingRecCustomers.length > 0 && (
                        <div
                          ref={recCustDropdownRef}
                          onMouseDown={e => e.preventDefault()}
                          className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring scrollbar-thin"
                        >
                          {matchingRecCustomers.map((c, idx) => (
                            <button
                              key={c}
                              ref={el => { recCustItemRefs.current[idx] = el; }}
                              type="button"
                              onClick={() => {
                                setRecCust(c);
                                setShowRecCustDropdown(false);
                                setSelectedRecCustIndex(0);
                                recInvRef.current?.focus();
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                                idx === selectedRecCustIndex
                                  ? 'bg-apple-blue text-white shadow-sm'
                                  : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                              }`}
                            >
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Invoice No *</label>
                      <input
                        ref={recInvRef}
                        type="text"
                        required
                        value={recInv}
                        onChange={e => setRecInv(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            recAmtRef.current?.focus();
                          }
                        }}
                        placeholder="Inv #"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">Amount (AED) *</label>
                      <input
                        ref={recAmtRef}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={recAmt}
                        onChange={e => setRecAmt(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddReceipt(e);
                          }
                        }}
                        placeholder="0.00"
                        className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full h-11 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Plus size={15} />
                        <span>Add Receipt</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Cash Receipts Recorded Today ({currentClosing?.cash_receipt_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-blue">
                      Total: {formatAED(currentClosing?.cash_receipts || 0)}
                    </span>
                  </div>

                  {(currentClosing?.cash_receipt_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Invoice No</th>
                            <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.cash_receipt_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02]">
                              <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                              <td className="py-2.5 px-3 font-mono">{entry.invoice_no}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-apple-blue">{formatAED(entry.amount)}</td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'CASH_REC', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Cash Receipt"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this cash receipt entry?', () => removeCashReceipt(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Receipt"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No cash receipts recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 10: CASH ADVANCE SETTLED */}
            {currentStep === 10 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                <div className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                        Cash Advance Settled (Payments Outflow)
                      </h3>
                      <p className="text-xs text-apple-gray-500">
                        Settle advances against customer open pending invoices or record against a new invoice.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Top-Right Quick History Modals */}
                      <button
                        type="button"
                        onClick={() => setShowAllPendingModal(true)}
                        className="px-2.5 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-bold transition-all flex items-center gap-1.5"
                        title="View all open pending credit invoices"
                      >
                        <History size={13} />
                        <span>Pending Invoices</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAllAdvanceModal(true)}
                        className="px-2.5 py-1.5 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue text-xs font-bold transition-all flex items-center gap-1.5"
                        title="View all cash advances received history"
                      >
                        <Coins size={13} />
                        <span>Advance History</span>
                      </button>

                      {/* Mode switcher */}
                      <div className="flex items-center gap-1 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-xl">
                        <button
                          type="button"
                          onClick={() => setAdvSetMode('PENDING')}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                            advSetMode === 'PENDING'
                              ? 'bg-apple-blue text-white shadow-cupertino-sm'
                              : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-blue'
                          }`}
                        >
                          Settle Pending
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdvSetMode('NEW')}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                            advSetMode === 'NEW'
                              ? 'bg-apple-blue text-white shadow-cupertino-sm'
                              : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-blue'
                          }`}
                        >
                          New Invoice
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Mode 1: Settle against Open Pending Invoices */}
                  {advSetMode === 'PENDING' && (
                    <div className="space-y-4 pt-1">
                      <CustomerPendingPicker
                        inputRef={step10SearchRef}
                        autoFocus={currentStep === 10}
                        allPendingInvoices={allOpenPendingInvoices}
                        selectedCustomer={advSetCust}
                        onSelectCustomer={cust => {
                          setAdvSetCust(cust);
                          setSelectedAdvPendingIds([]);
                        }}
                        onClearCustomer={() => {
                          setAdvSetCust('');
                          setSelectedAdvPendingIds([]);
                        }}
                        savedCustomers={savedCustomers}
                        disabled={isClosed}
                        label="Select Customer First"
                        placeholder="Search customer (e.g. TIMOOR)..."
                      />

                      {advSetCust.trim() && (
                        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-apple-blue text-white flex items-center justify-center shrink-0">
                              <Coins size={20} />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-apple-gray-800 dark:text-apple-gray-200">
                                Available Advance Balance: <span className="font-mono font-black text-sm text-apple-blue">{formatAED(advCustAvailableAdvance)}</span>
                              </div>
                              <p className="text-[11px] text-apple-gray-500">
                                {advCustAvailableAdvance > 0
                                  ? `You can allocate up to ${formatAED(advCustAvailableAdvance)} to settle ${advSetCust}'s pending invoices.`
                                  : `Customer has no available advance balance currently. Record cash advance received in Step 7 or record against a new invoice.`}
                              </p>
                            </div>
                          </div>

                          {selectedAdvPendingIds.length > 0 && (
                            <button
                              type="button"
                              disabled={advCustAvailableAdvance <= 0}
                              onClick={() => {
                                if (advCustAvailableAdvance <= 0) return;
                                const selectedInvoices = openPendingInvoicesForAdvCustomer.filter(i => selectedAdvPendingIds.includes(i.id));
                                let remainingAdv = advCustAvailableAdvance;
                                selectedInvoices.forEach(inv => {
                                  if (remainingAdv <= 0) return;
                                  const amtToSettle = Math.min(remainingAdv, inv.remainingAmount);
                                  const isFull = amtToSettle >= inv.remainingAmount - 0.001;
                                  addCashAdvanceSettled(inv.customer, amtToSettle, inv.invoice_no, inv.id, {
                                    invoice_date: inv.date,
                                    salesman: inv.salesman,
                                    settlement_type: isFull ? 'full' : 'partial',
                                    original_amount: inv.amount,
                                    remaining_amount: Math.max(0, normalizeCurrency(inv.remainingAmount - amtToSettle)),
                                    notes: isFull ? 'Fully settled against advance' : `Partially settled (${formatAED(amtToSettle)} of ${formatAED(inv.remainingAmount)})`
                                  });
                                  remainingAdv = normalizeCurrency(remainingAdv - amtToSettle);
                                });
                                setAdvSetCust('');
                                setSelectedAdvPendingIds([]);
                                setTimeout(() => step10SearchRef.current?.focus(), 50);
                              }}
                              className="px-4 py-2 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center gap-1.5 shrink-0 transition-all active:scale-95 disabled:opacity-40"
                            >
                              <CheckCircle2 size={14} />
                              <span>Settle Selected (Max {formatAED(advCustAvailableAdvance)})</span>
                            </button>
                          )}
                        </div>
                      )}

                      {advSetCust.trim() && (
                        <div className="space-y-3">
                          {/* Exceeds Advance Warning Banner */}
                          {(() => {
                            const selectedInvoices = openPendingInvoicesForAdvCustomer.filter(i => selectedAdvPendingIds.includes(i.id));
                            const totalSelected = selectedInvoices.reduce((sum, inv) => sum + inv.remainingAmount, 0);
                            if (totalSelected > advCustAvailableAdvance && advCustAvailableAdvance > 0) {
                              return (
                                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2 animate-warning-tilt">
                                  <AlertCircle size={15} className="shrink-0 text-amber-500" />
                                  <span>
                                    <strong>Advance Warning:</strong> Selected invoices ({formatAED(totalSelected)}) exceed available advance ({formatAED(advCustAvailableAdvance)}). Settle will allocate up to {formatAED(advCustAvailableAdvance)} across invoices, and the rest remains open in pending.
                                  </span>
                                </div>
                              );
                            }
                            return null;
                          })()}

                          <PendingInvoiceTiles
                            customerName={advSetCust}
                            invoices={openPendingInvoicesForAdvCustomer}
                            selectedIds={selectedAdvPendingIds}
                            onToggleSelect={id => {
                              setSelectedAdvPendingIds(prev =>
                                prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
                              );
                            }}
                            onSelectAll={() => setSelectedAdvPendingIds(openPendingInvoicesForAdvCustomer.map(i => i.id))}
                            onDeselectAll={() => setSelectedAdvPendingIds([])}
                            onSettleSingle={(inv, amount) => {
                              if (advCustAvailableAdvance <= 0) {
                                alert(`Customer ${inv.customer} has no available cash advance balance.`);
                                return;
                              }
                              const amtToSettle = Math.min(amount, advCustAvailableAdvance);
                              const isFull = amtToSettle >= inv.remainingAmount - 0.001;
                              addCashAdvanceSettled(inv.customer, amtToSettle, inv.invoice_no, inv.id, {
                                invoice_date: inv.date,
                                salesman: inv.salesman,
                                settlement_type: isFull ? 'full' : 'partial',
                                original_amount: inv.amount,
                                remaining_amount: Math.max(0, normalizeCurrency(inv.remainingAmount - amtToSettle)),
                                notes: isFull ? 'Fully settled against advance' : `Partially settled (${formatAED(amtToSettle)} of ${formatAED(inv.remainingAmount)})`
                              });
                              setAdvSetCust('');
                              setSelectedAdvPendingIds([]);
                              setTimeout(() => step10SearchRef.current?.focus(), 50);
                            }}
                            onBulkSettle={items => {
                              if (advCustAvailableAdvance <= 0) {
                                alert(`Customer has no available cash advance balance.`);
                                return;
                              }
                              let remainingAdv = advCustAvailableAdvance;
                              items.forEach(({ inv, amount }) => {
                                if (remainingAdv <= 0) return;
                                const amtToSettle = Math.min(amount, remainingAdv);
                                const isFull = amtToSettle >= inv.remainingAmount - 0.001;
                                addCashAdvanceSettled(inv.customer, amtToSettle, inv.invoice_no, inv.id, {
                                  invoice_date: inv.date,
                                  salesman: inv.salesman,
                                  settlement_type: isFull ? 'full' : 'partial',
                                  original_amount: inv.amount,
                                  remaining_amount: Math.max(0, normalizeCurrency(inv.remainingAmount - amtToSettle)),
                                  notes: isFull ? 'Fully settled against advance' : `Partially settled (${formatAED(amtToSettle)} of ${formatAED(inv.remainingAmount)})`
                                });
                                remainingAdv = normalizeCurrency(remainingAdv - amtToSettle);
                              });
                              setAdvSetCust('');
                              setSelectedAdvPendingIds([]);
                              setTimeout(() => step10SearchRef.current?.focus(), 50);
                            }}
                            actionTitle="Settle Adv"
                            isClosed={isClosed}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mode 2: New Invoice Settlement Form */}
                  {advSetMode === 'NEW' && (
                    <form onSubmit={handleAddAdvanceSettled} className="pt-1 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="relative">
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Customer Name *
                          </label>
                          <input
                            ref={advSetCustRef}
                            type="text"
                            required
                            value={advSetCust}
                            onChange={e => {
                              setAdvSetCust(e.target.value);
                              setShowAdvSetCustDropdown(true);
                              setSelectedAdvSetCustIndex(0);
                            }}
                            onFocus={() => {
                              if (matchingAdvSetCustomers.length > 0) {
                                setShowAdvSetCustDropdown(true);
                                setSelectedAdvSetCustIndex(0);
                              }
                            }}
                            onBlur={() => {
                              setTimeout(() => setShowAdvSetCustDropdown(false), 200);
                            }}
                            onKeyDown={handleAdvSetCustKeyDown}
                            placeholder="Customer name"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                          />
                          {showAdvSetCustDropdown && matchingAdvSetCustomers.length > 0 && (
                            <div
                              ref={advSetCustDropdownRef}
                              onMouseDown={e => e.preventDefault()}
                              className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring scrollbar-thin"
                            >
                              {matchingAdvSetCustomers.map((c, idx) => (
                                <button
                                  key={c}
                                  ref={el => { advSetCustItemRefs.current[idx] = el; }}
                                  type="button"
                                  onClick={() => {
                                    setAdvSetCust(c);
                                    setShowAdvSetCustDropdown(false);
                                    setSelectedAdvSetCustIndex(0);
                                    advSetInvRef.current?.focus();
                                  }}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                                    idx === selectedAdvSetCustIndex
                                      ? 'bg-apple-blue text-white shadow-sm'
                                      : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                                  }`}
                                >
                                  <span>{c}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Invoice No *
                          </label>
                          <input
                            ref={advSetInvRef}
                            type="text"
                            required
                            value={advSetInv}
                            onChange={e => setAdvSetInv(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                advSetAmtRef.current?.focus();
                              }
                            }}
                            placeholder="Inv #"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue font-mono"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Amount (AED) *
                          </label>
                          <div className="flex gap-2">
                            <input
                              ref={advSetAmtRef}
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={advSetAmt}
                              onChange={e => setAdvSetAmt(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddAdvanceSettled(e);
                                }
                              }}
                              placeholder="0.00"
                              className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                            />
                            <button
                              type="submit"
                              disabled={!advSetCust.trim()}
                              className="h-11 px-5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover disabled:opacity-40 text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all shrink-0"
                            >
                              <Plus size={15} />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </form>
                  )}
                </div>

                {/* Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Advances Settled Today ({currentClosing?.cash_advance_settled_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-gray-800 dark:text-apple-gray-200">
                      Total: {formatAED(currentClosing?.cash_advance_settled || 0)}
                    </span>
                  </div>

                  {(currentClosing?.cash_advance_settled_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Invoice Date</th>
                            <th className="py-2.5 px-3">Invoice No</th>
                            <th className="py-2.5 px-3">Salesman</th>
                            <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.cash_advance_settled_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02] animate-row-highlight">
                              <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                              <td className="py-2.5 px-3 text-apple-gray-500 whitespace-nowrap">
                                {entry.invoice_date ? formatFullDate(entry.invoice_date) : (currentClosing?.date ? formatFullDate(currentClosing.date) : '—')}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-medium">{entry.invoice_no}</td>
                              <td className="py-2.5 px-3 text-apple-gray-500">{entry.salesman || '—'}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-apple-gray-900 dark:text-apple-gray-100">
                                {formatAED(entry.amount)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {entry.settlement_type === 'partial' ? (
                                  <div className="flex flex-col items-center">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                      Partially Settled
                                    </span>
                                    {(() => {
                                      const totalAmt = entry.original_amount || (entry.amount + (entry.remaining_amount || 0));
                                      return totalAmt > 0 ? (
                                        <span className="text-[10px] text-apple-gray-600 dark:text-apple-gray-300 font-mono font-semibold mt-0.5">
                                          Total: {formatAED(totalAmt)}
                                        </span>
                                      ) : null;
                                    })()}
                                    {entry.remaining_amount !== undefined && entry.remaining_amount > 0 && (
                                      <span className="text-[10px] text-apple-gray-400 font-mono">
                                        Bal: {formatAED(entry.remaining_amount)}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                      Fully Settled
                                    </span>
                                    {(() => {
                                      const totalAmt = entry.original_amount || entry.amount;
                                      return totalAmt > 0 && totalAmt !== entry.amount ? (
                                        <span className="text-[10px] text-apple-gray-600 dark:text-apple-gray-300 font-mono font-semibold mt-0.5">
                                          Total: {formatAED(totalAmt)}
                                        </span>
                                      ) : null;
                                    })()}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'ADV_SET', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Advance Settled"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this settled advance entry? Any linked pending invoice balance will be restored.', () => removeCashAdvanceSettled(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Settled"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No cash advances settled recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 11: BANK TRANSFER RECEIVED */}
            {currentStep === 11 && (
              <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in">
                <div className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                        Bank Transfer Received
                      </h3>
                      <p className="text-xs text-apple-gray-500">
                        Record customer payments wired to company bank accounts against open pending invoices or new invoices.
                      </p>
                    </div>

                    {/* Mode switcher with Tab Indicator Sliding Underline */}
                    <div className="relative flex items-center p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-xl self-start sm:self-auto">
                      <div
                        className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-apple-blue shadow-cupertino-sm elastic-glider pointer-events-none ${
                          btMode === 'PENDING' ? 'left-1' : 'left-[calc(50%+2px)]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setBtMode('PENDING')}
                        className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          btMode === 'PENDING'
                            ? 'text-white'
                            : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-blue'
                        }`}
                      >
                        Settle Pending Invoices
                      </button>
                      <button
                        type="button"
                        onClick={() => setBtMode('NEW')}
                        className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          btMode === 'NEW'
                            ? 'text-white'
                            : 'text-apple-gray-600 dark:text-apple-gray-400 hover:text-apple-blue'
                        }`}
                      >
                        New Invoice / Ref No
                      </button>
                    </div>
                  </div>

                  {/* Mode 1: Settle against Open Pending Invoices */}
                  {btMode === 'PENDING' && (
                    <div className="space-y-4 pt-1">
                      <CustomerPendingPicker
                        inputRef={step11SearchRef}
                        autoFocus={currentStep === 11}
                        allPendingInvoices={allOpenPendingInvoices}
                        selectedCustomer={btCust}
                        onSelectCustomer={cust => {
                          setBtCust(cust);
                          setSelectedBtPendingIds([]);
                        }}
                        onClearCustomer={() => {
                          setBtCust('');
                          setSelectedBtPendingIds([]);
                        }}
                        savedCustomers={savedCustomers}
                        disabled={isClosed}
                        label="Select Customer First"
                        placeholder="Search customer (e.g. TIMOOR)..."
                      />

                      {btCust.trim() && (
                        <PendingInvoiceTiles
                          customerName={btCust}
                          invoices={openPendingInvoicesForBtCustomer}
                          selectedIds={selectedBtPendingIds}
                          onToggleSelect={id => {
                            setSelectedBtPendingIds(prev =>
                              prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
                            );
                          }}
                          onSelectAll={() => setSelectedBtPendingIds(openPendingInvoicesForBtCustomer.map(i => i.id))}
                          onDeselectAll={() => setSelectedBtPendingIds([])}
                          onSettleSingle={(inv, amount) => {
                            addBankTransfer(inv.customer, inv.invoice_no, amount, inv.id, btCustomerBank || undefined, btShopBank || undefined, btIsAdvance);
                          }}
                          onBulkSettle={items => {
                            items.forEach(({ inv, amount }) => {
                              addBankTransfer(inv.customer, inv.invoice_no, amount, inv.id, btCustomerBank || undefined, btShopBank || undefined, btIsAdvance);
                            });
                            setSelectedBtPendingIds([]);
                          }}
                          actionTitle="Transfer"
                          isClosed={isClosed}
                        />
                      )}
                    </div>
                  )}

                  {/* Mode 2: New Invoice Settlement Form */}
                  {btMode === 'NEW' && (
                    <form onSubmit={handleAddBankTransfer} className="pt-1 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="relative">
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Customer Name *
                          </label>
                          <input
                            ref={btCustRef}
                            type="text"
                            required
                            value={btCust}
                            onChange={e => {
                              setBtCust(e.target.value);
                              setShowBtCustDropdown(true);
                              setSelectedBtCustIndex(0);
                            }}
                            onFocus={() => {
                              if (matchingBtCustomers.length > 0) {
                                setShowBtCustDropdown(true);
                                setSelectedBtCustIndex(0);
                              }
                            }}
                            onBlur={() => {
                              setTimeout(() => setShowBtCustDropdown(false), 200);
                            }}
                            onKeyDown={handleBtCustKeyDown}
                            placeholder="Customer name"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                          />
                          {showBtCustDropdown && matchingBtCustomers.length > 0 && (
                            <div
                              ref={btCustDropdownRef}
                              onMouseDown={e => e.preventDefault()}
                              className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-[#1c1c1f] rounded-xl shadow-cupertino-lg border border-black/10 dark:border-white/10 p-1 z-50 max-h-48 overflow-y-auto space-y-0.5 animate-dropdown-spring scrollbar-thin"
                            >
                              {matchingBtCustomers.map((c, idx) => (
                                <button
                                  key={c}
                                  ref={el => { btCustItemRefs.current[idx] = el; }}
                                  type="button"
                                  onClick={() => {
                                    setBtCust(c);
                                    setShowBtCustDropdown(false);
                                    setSelectedBtCustIndex(0);
                                    btInvRef.current?.focus();
                                  }}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                                    idx === selectedBtCustIndex
                                      ? 'bg-apple-blue text-white shadow-sm'
                                      : 'text-apple-gray-800 dark:text-apple-gray-200 hover:bg-apple-blue/10 dark:hover:bg-apple-blue/20'
                                  }`}
                                >
                                  <span>{c}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Invoice / Ref No *
                          </label>
                          <input
                            ref={btInvRef}
                            type="text"
                            required
                            value={btInv}
                            onChange={e => setBtInv(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                btCustBankRef.current?.focus();
                              }
                            }}
                            placeholder="Inv or Ref #"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue font-mono"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Amount (AED) *
                          </label>
                          <input
                            ref={btAmtRef}
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={btAmt}
                            onChange={e => setBtAmt(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddBankTransfer(e);
                              }
                            }}
                            placeholder="0.00"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-apple-blue"
                          />
                        </div>
                      </div>

                      {/* Bank Details: Customer Bank & Shop Bank & Advance Toggle */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                        <div className="sm:col-span-4">
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Customer Bank (Optional)
                          </label>
                          <input
                            ref={btCustBankRef}
                            type="text"
                            value={btCustomerBank}
                            onChange={e => setBtCustomerBank(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                btShopBankRef.current?.focus();
                              }
                            }}
                            placeholder="e.g. ADCB, ENBD, DIB"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                            Shop Bank (Account)
                          </label>
                          <input
                            ref={btShopBankRef}
                            type="text"
                            value={btShopBank}
                            onChange={e => setBtShopBank(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddBankTransfer(e);
                              }
                            }}
                            placeholder="e.g. Company Main ADCB"
                            className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue"
                          />
                        </div>

                        <div className="sm:col-span-4 flex items-center gap-2">
                          <label className="flex items-center gap-2 p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 cursor-pointer flex-1 h-11 select-none">
                            <input
                              type="checkbox"
                              checked={btIsAdvance}
                              onChange={e => setBtIsAdvance(e.target.checked)}
                              className="w-4 h-4 rounded text-apple-blue focus:ring-apple-blue"
                            />
                            <span className="text-[11px] font-bold text-apple-gray-700 dark:text-apple-300">
                              Advance Received
                            </span>
                          </label>

                          <button
                            type="submit"
                            disabled={!btCust.trim() || !btAmt}
                            className="h-11 px-5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover disabled:opacity-40 text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all shrink-0"
                          >
                            <Plus size={15} />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
                </div>

                {/* Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                      Bank Transfers Recorded Today ({currentClosing?.bank_transfer_entries?.length || 0})
                    </h4>
                    <span className="font-mono font-bold text-xs text-apple-gray-800 dark:text-apple-gray-200">
                      Total: {formatAED(currentClosing?.bank_transfer || 0)}
                    </span>
                  </div>

                  {(currentClosing?.bank_transfer_entries || []).length > 0 ? (
                    <div className="border border-black/[0.06] dark:border-white/[0.08] rounded-2xl overflow-hidden bg-white dark:bg-[#161618]">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] font-bold text-apple-gray-500">
                          <tr>
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Invoice No</th>
                            <th className="py-2.5 px-3">Bank Details</th>
                            <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                          {(currentClosing?.bank_transfer_entries || []).map(entry => (
                            <tr key={entry.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.02] animate-row-highlight">
                              <td className="py-2.5 px-3 font-semibold text-apple-gray-900 dark:text-apple-gray-100">{entry.customer}</td>
                              <td className="py-2.5 px-3 font-mono">{entry.invoice_no}</td>
                              <td className="py-2.5 px-3">
                                <div className="flex flex-col">
                                  <span className="text-[11px] text-apple-gray-600 dark:text-apple-gray-300">
                                    {entry.customer_bank ? `Cust: ${entry.customer_bank}` : ''}
                                    {entry.customer_bank && entry.shop_bank ? ' • ' : ''}
                                    {entry.shop_bank ? `Shop: ${entry.shop_bank}` : ''}
                                    {!entry.customer_bank && !entry.shop_bank && '—'}
                                  </span>
                                  {entry.is_advance && (
                                    <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded w-max mt-0.5">
                                      Advance
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold">{formatAED(entry.amount)}</td>
                              <td className="py-2.5 px-3 text-center">
                                {!isClosed && (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingEntry({ table: 'BANK_TRANSFER', id: entry.id, data: { ...entry } })}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                      title="Edit Bank Transfer"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => confirmDelete('Are you sure you want to delete this bank transfer entry?', () => removeBankTransfer(entry.id))}
                                      className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                      title="Delete Transfer"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-apple-gray-400 bg-black/[0.01] dark:bg-white/[0.01] rounded-2xl border border-dashed border-black/10 dark:border-white/10">
                      No bank transfers recorded today.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 12: CARD PAYMENTS RECEIVED */}
            {/* STEP 12: CARD PAYMENTS RECEIVED */}
            {currentStep === 12 && (() => {
              const cardDevices = [
                {
                  id: 'NETWORK' as const,
                  name: 'Network POS',
                  deviceId: '13240311',
                  colorTheme: 'apple-blue',
                  total: currentClosing?.card_network_total || 0,
                  count: currentClosing?.card_network_entries?.length || 0,
                  entries: currentClosing?.card_network_entries || [],
                  onEdit: (entry: any) => setEditingEntry({ table: 'CARDS', cardMachine: 'NETWORK', id: entry.id, data: { ...entry } }),
                  onDelete: (id: string) => confirmDelete('Are you sure you want to delete this Network POS card transaction?', () => removeNetworkCard(id))
                },
                {
                  id: 'ADCB1' as const,
                  name: 'ADCB White',
                  deviceId: 'AD512556',
                  colorTheme: 'purple-500',
                  total: currentClosing?.card_adcb1_total || 0,
                  count: currentClosing?.card_adcb1_entries?.length || 0,
                  entries: currentClosing?.card_adcb1_entries || [],
                  onEdit: (entry: any) => setEditingEntry({ table: 'CARDS', cardMachine: 'ADCB1', id: entry.id, data: { ...entry } }),
                  onDelete: (id: string) => confirmDelete('Are you sure you want to delete this ADCB White card transaction?', () => removeAdcb1Card(id))
                },
                {
                  id: 'ADCB2' as const,
                  name: 'ADCB Black',
                  deviceId: 'AD512555',
                  colorTheme: 'indigo-500',
                  total: currentClosing?.card_adcb2_total || 0,
                  count: currentClosing?.card_adcb2_entries?.length || 0,
                  entries: currentClosing?.card_adcb2_entries || [],
                  onEdit: (entry: any) => setEditingEntry({ table: 'CARDS', cardMachine: 'ADCB2', id: entry.id, data: { ...entry } }),
                  onDelete: (id: string) => confirmDelete('Are you sure you want to delete this ADCB Black card transaction?', () => removeAdcb2Card(id))
                }
              ];

              return (
                <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in">
                  <form onSubmit={handleAddCard} className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-apple-gray-900 dark:text-apple-gray-100">
                          Card Payments Received (POS)
                        </h3>
                        <p className="text-xs text-apple-gray-500">
                          Select POS card machine, enter amount charged, and optional approval code from POS slip.
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-apple-gray-400">Total Cards</span>
                        <div className="text-xl font-black font-mono text-apple-blue">
                          {formatAED(currentClosing?.card_payments_total || 0)}
                        </div>
                      </div>
                    </div>

                    {/* Prominent POS Card Machine Terminal Selectors */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      {cardDevices.map(m => {
                        const isSelected = cardMachine === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setCardMachine(m.id)}
                            className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 btn-tactile ${
                              isSelected
                                ? 'border-apple-blue bg-apple-blue/10 dark:bg-apple-blue/20 ring-2 ring-apple-blue shadow-cupertino-sm animate-pos-pulse'
                                : 'border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#1f1f22] hover:border-apple-blue/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                  isSelected ? 'bg-apple-blue text-white' : 'bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-500'
                                }`}>
                                  <CreditCard size={17} />
                                </div>
                                <div>
                                  <div className="text-xs font-black text-apple-gray-900 dark:text-apple-gray-100">{m.name}</div>
                                  <div className="text-[10px] text-apple-gray-400 font-mono">ID: {m.deviceId}</div>
                                </div>
                              </div>
                              {isSelected && (
                                <span className="w-2.5 h-2.5 rounded-full bg-apple-blue ring-4 ring-apple-blue/20" />
                              )}
                            </div>

                            <div className="flex items-baseline justify-between pt-1 border-t border-black/[0.04] dark:border-white/[0.06]">
                              <span className="text-[10px] font-bold uppercase text-apple-gray-400">{m.count} charges</span>
                              <span className="font-mono font-black text-sm text-apple-blue">{formatAED(m.total)}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Form fields: Amount first (mandatory), Approval Code (optional), No Invoice No */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-black/[0.04] dark:border-white/[0.06]">
                      <div>
                        <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                          Amount (AED) * <span className="text-apple-blue text-[10px] font-bold">({cardDevices.find(d => d.id === cardMachine)?.name})</span>
                        </label>
                        <input
                          ref={cardAmtRef}
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          autoFocus
                          value={cardAmt}
                          onChange={e => setCardAmt(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              cardApprovalRef.current?.focus();
                            }
                          }}
                          placeholder="0.00"
                          className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-bold text-base focus:outline-none focus:ring-2 focus:ring-apple-blue"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-apple-gray-500 uppercase block mb-1">
                          Approval Code <span className="text-apple-gray-400 text-[10px] font-normal">(Optional from slip)</span>
                        </label>
                        <input
                          ref={cardApprovalRef}
                          type="text"
                          value={cardApproval}
                          onChange={e => setCardApproval(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCard(e);
                            }
                          }}
                          placeholder="e.g. 054812 (Optional)"
                          className="w-full h-11 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-apple-blue font-mono"
                        />
                      </div>

                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full h-11 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Plus size={15} />
                          <span>Add to {cardDevices.find(d => d.id === cardMachine)?.name}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* 3-Column Dedicated Layout Directly under each Device */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-apple-gray-500">
                        Card Transactions by Device ({
                          cardDevices.reduce((sum, d) => sum + d.count, 0)
                        })
                      </h4>
                      <span className="font-mono font-bold text-xs text-apple-blue">
                        Total POS Cards: {formatAED(currentClosing?.card_payments_total || 0)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {cardDevices.map(dev => (
                        <div
                          key={dev.id}
                          className={`rounded-2xl border bg-white dark:bg-[#161618] overflow-hidden flex flex-col shadow-sm ${
                            cardMachine === dev.id ? 'border-apple-blue/50 ring-1 ring-apple-blue/30' : 'border-black/[0.06] dark:border-white/[0.08]'
                          }`}
                        >
                          {/* Column Header */}
                          <div className="p-3 bg-black/[0.02] dark:bg-white/[0.02] border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-xs text-apple-gray-900 dark:text-apple-gray-100">{dev.name}</span>
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-500 font-bold">
                                  {dev.deviceId}
                                </span>
                              </div>
                              <span className="text-[10px] text-apple-gray-400 font-medium">
                                {dev.count} {dev.count === 1 ? 'charge' : 'charges'}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] uppercase font-bold text-apple-gray-400 block">Total</span>
                              <span className="font-mono font-black text-xs text-apple-blue">{formatAED(dev.total)}</span>
                            </div>
                          </div>

                          {/* Transaction Items */}
                          <div className="p-2 space-y-1.5 flex-1 max-h-64 overflow-y-auto">
                            {dev.entries.length === 0 ? (
                              <div className="py-8 text-center text-[11px] text-apple-gray-400">
                                No payments recorded
                              </div>
                            ) : (
                              dev.entries.map((item: any, entryIdx: number) => (
                                <div
                                  key={item.id}
                                  style={{ animationDelay: `${Math.min(entryIdx * 45, 450)}ms` }}
                                  className="animate-card-fly-in p-2.5 rounded-xl bg-black/[0.01] dark:bg-white/[0.02] hover:bg-black/[0.03] dark:hover:bg-white/[0.05] border border-black/[0.04] dark:border-white/[0.04] flex items-center justify-between gap-2 transition-colors"
                                >
                                  <div className="min-w-0">
                                    <div className="font-mono font-black text-xs text-apple-gray-900 dark:text-apple-gray-100">
                                      {formatAED(item.amount)}
                                    </div>
                                    <div className="text-[10px] text-apple-gray-400 font-mono">
                                      Appr: {item.approval_code || '—'}
                                    </div>
                                  </div>

                                  {!isClosed && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => dev.onEdit(item)}
                                        className="p-1 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition-colors"
                                        title="Edit card payment"
                                      >
                                        <Pencil size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => dev.onDelete(item.id)}
                                        className="p-1 rounded-lg text-apple-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                        title="Delete card payment"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* STEP 13: CASH DRAWER PHYSICAL COUNT (Vertical List Layout) */}
            {currentStep === 13 && (() => {
              const noteList: Array<{ key: keyof NoteQuantities; value: number; label: string }> = [
                { key: 'aed_1000_qty', value: 1000, label: '1,000 AED' },
                { key: 'aed_500_qty', value: 500, label: '500 AED' },
                { key: 'aed_200_qty', value: 200, label: '200 AED' },
                { key: 'aed_100_qty', value: 100, label: '100 AED' },
                { key: 'aed_50_qty', value: 50, label: '50 AED' },
                { key: 'aed_20_qty', value: 20, label: '20 AED' },
                { key: 'aed_10_qty', value: 10, label: '10 AED' },
                { key: 'aed_5_qty', value: 5, label: '5 AED' }
              ];

              return (
                <div className="space-y-4 w-full max-w-3xl mx-auto animate-in fade-in pb-4">
                  {/* Header with Title, Clear Button, and Total Counted */}
                  <div className="p-4 sm:p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-apple-gray-900 dark:text-apple-gray-100">
                        Physical Cash Drawer Counting
                      </h3>
                      <p className="text-xs text-apple-gray-500">
                        Enter banknote quantities and coins. Press Enter to advance sequentially.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {!isClosed && (
                        <button
                          type="button"
                          onClick={() => setShowClearCountModal(true)}
                          className="group trash-can-btn px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
                          title="Reset all physical cash counts to zero"
                        >
                          <AnimatedTrashCan size={14} className="shrink-0" />
                          <span className="hidden sm:inline">Clear Count</span>
                        </button>
                      )}

                      <div className="text-right pl-3 border-l border-black/[0.06] dark:border-white/[0.08]">
                        <div className="text-[10px] uppercase font-bold text-apple-gray-400">Total Counted</div>
                        <div className="text-xl sm:text-2xl font-black font-mono text-apple-blue">
                          <NumberTicker value={currentClosing?.drawer_cash_total || 0} format={formatAED} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Vertical List of Denominations (1000 down to 5, then Coins) */}
                  <div className="space-y-2">
                    {noteList.map((item, idx) => {
                      const count = (currentClosing?.[item.key] as number) || 0;
                      const subtotal = count * item.value;
                      const isFocused = focusedDenom === String(item.value);

                      return (
                        <div
                          key={item.key}
                          className={`p-3 sm:p-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 active-row-zoom ${
                            isFocused
                              ? 'scale-[1.02] border-cyan-500 bg-cyan-500/[0.04] dark:bg-cyan-500/[0.08] ring-2 ring-cyan-400/50 shadow-[0_0_18px_rgba(6,182,212,0.35)] z-10'
                              : 'border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#18181b] hover:border-black/20 dark:hover:border-white/20 shadow-sm'
                          }`}
                        >
                          {/* Left: Denomination badge & calculation label */}
                          <div className="min-w-0 w-36 sm:w-44 flex items-center gap-2.5">
                            <span
                              className={`px-3 py-1 rounded-xl text-xs sm:text-sm font-black font-mono tracking-tight border ${getDenomColorStyle(
                                item.value
                              )}`}
                            >
                              {item.value.toLocaleString()} AED
                            </span>
                            <span className="text-[11px] font-bold text-apple-gray-400 dark:text-apple-gray-500 hidden sm:inline">
                              × {item.value}
                            </span>
                          </div>

                          {/* Middle: Clean Direct Quantity Input */}
                          <div className="flex-1 max-w-[200px] flex items-center gap-2">
                            <span className="text-[11px] font-bold text-apple-gray-400 uppercase tracking-wider hidden sm:inline">
                              Qty:
                            </span>
                            <input
                              ref={el => {
                                denomInputRefs.current[String(item.value)] = el;
                                if (item.value === 1000) {
                                  (denom_1000_Ref as any).current = el;
                                }
                              }}
                              type="number"
                              min="0"
                              step="1"
                              disabled={isClosed}
                              value={count || ''}
                              onChange={e => setNoteQuantity(item.key, Math.max(0, parseInt(e.target.value) || 0))}
                              onFocus={e => {
                                setFocusedDenom(String(item.value));
                                e.target.select();
                              }}
                              onBlur={() => setFocusedDenom(null)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  if (idx < noteList.length - 1) {
                                    const nextVal = String(noteList[idx + 1].value);
                                    denomInputRefs.current[nextVal]?.focus();
                                    denomInputRefs.current[nextVal]?.select();
                                  } else {
                                    coinsInputRef.current?.focus();
                                    coinsInputRef.current?.select();
                                  }
                                }
                              }}
                              placeholder="0"
                              className="w-full h-11 text-center font-mono font-black text-base rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-apple-blue tabular-nums"
                            />
                          </div>

                          {/* Right: Subtotal */}
                          <div className="text-right w-28 sm:w-36 shrink-0">
                            <span className="text-[10px] font-bold uppercase text-apple-gray-400 block sm:hidden">Total</span>
                            <span className="text-xs sm:text-sm font-mono font-black text-apple-blue dark:text-sky-400">
                              <NumberTicker value={subtotal} format={formatAED} />
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {/* 9th Entry: Coins / Loose Fils */}
                    {(() => {
                      const isCoinsFocused = focusedDenom === 'coins';
                      const coinsTotal = currentClosing?.coins_total || 0;

                      return (
                        <div
                          className={`p-3 sm:p-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 active-row-zoom ${
                            isCoinsFocused
                              ? 'scale-[1.02] border-amber-500 bg-amber-500/[0.04] dark:bg-amber-500/[0.08] ring-2 ring-amber-500/50 shadow-[0_0_18px_rgba(245,158,11,0.35)] z-10'
                              : 'border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#18181b] hover:border-black/20 dark:hover:border-white/20 shadow-sm'
                          }`}
                        >
                          {/* Left: Coins badge */}
                          <div className="min-w-0 w-36 sm:w-44 flex items-center gap-2.5">
                            <span className="px-3 py-1 rounded-xl text-xs sm:text-sm font-black uppercase font-mono tracking-tight bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              Coins
                            </span>
                            <span className="text-[11px] font-bold text-apple-gray-400 dark:text-apple-gray-500 hidden sm:inline">
                              Direct AED
                            </span>
                          </div>

                          {/* Middle: Direct AED Amount Input */}
                          <div className="flex-1 max-w-[200px] flex items-center gap-2">
                            <span className="text-[11px] font-bold text-apple-gray-400 uppercase tracking-wider hidden sm:inline">
                              AED:
                            </span>
                            <input
                              ref={coinsInputRef}
                              type="number"
                              step="0.01"
                              min="0"
                              disabled={isClosed}
                              value={coinsTotal || ''}
                              onChange={e => setCoinsTotal(parseFloat(e.target.value) || 0)}
                              onFocus={e => {
                                setFocusedDenom('coins');
                                e.target.select();
                              }}
                              onBlur={() => setFocusedDenom(null)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  goToStep(14);
                                }
                              }}
                              placeholder="0.00"
                              className="w-full h-11 text-center font-mono font-black text-base rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.04] text-apple-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                            />
                          </div>

                          {/* Right: Subtotal */}
                          <div className="text-right w-28 sm:w-36 shrink-0">
                            <span className="text-[10px] font-bold uppercase text-apple-gray-400 block sm:hidden">Total</span>
                            <span className="text-xs sm:text-sm font-mono font-black text-amber-600 dark:text-amber-400">
                              <NumberTicker value={coinsTotal} format={formatAED} />
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })()}

            {/* STEP 14: CASH TRANSFER */}
            {currentStep === 14 && (
              <div className="max-w-2xl mx-auto py-6 space-y-6 animate-in fade-in">
                <div className="p-6 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/20 border border-black/[0.06] dark:border-white/[0.08] space-y-5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-apple-gray-400">Payments Outflow</span>
                    <h3 className="text-lg font-black text-apple-gray-900 dark:text-apple-gray-100">
                      Cash Transfer to Safe / Head Office
                    </h3>
                    <p className="text-xs text-apple-gray-500 mt-0.5">
                      Enter the amount of cash physically transferred from the drawer to the main safe or head office.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-300 block">
                      Transfer Amount (AED)
                    </label>
                    <input
                      ref={cashTransferAmtRef}
                      type="number"
                      step="0.01"
                      min="0"
                      value={currentClosing?.cash_transfer || ''}
                      onChange={e => setCashTransfer(parseFloat(e.target.value) || 0)}
                      onFocus={e => e.target.select()}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          goToStep(15);
                        }
                      }}
                      placeholder="0.00"
                      className="w-full h-14 px-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-black text-xl text-apple-gray-900 dark:text-apple-gray-100 focus:outline-none focus:ring-2 focus:ring-apple-blue"
                    />

                    {/* Quick Transfer Presets */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setCashTransfer(currentClosing?.drawer_cash_total || 0)}
                        className="px-3 py-1.5 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue text-xs font-bold transition-colors"
                      >
                        Transfer All Drawer Cash ({formatAED(currentClosing?.drawer_cash_total || 0)})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCashTransfer(0)}
                        className="px-3 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] text-apple-gray-600 dark:text-apple-gray-400 text-xs font-bold transition-colors"
                      >
                        Keep All in Drawer (0.00)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 15: NET SALES (ERP ENTRY) */}
            {currentStep === 15 && (
              <div className="max-w-2xl mx-auto py-6 space-y-6 animate-in fade-in">
                <div className="p-6 rounded-[24px] bg-apple-blue/[0.03] dark:bg-apple-blue/[0.06] border border-apple-blue/20 space-y-5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-apple-blue">Mandatory ERP Entry</span>
                    <h3 className="text-xl font-black text-apple-gray-900 dark:text-apple-gray-100">
                      Total Net Sales from ERP System
                    </h3>
                    <p className="text-xs text-apple-gray-500 mt-0.5">
                      Enter the total daily Net Sales figure from the POS / ERP software. The system automatically computes Cash Sales and 5% UAE VAT.
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-apple-gray-700 dark:text-apple-300 block mb-1.5">
                      Net Sales (AED) *
                    </label>
                    <input
                      ref={netSalesAmtRef}
                      type="number"
                      step="0.01"
                      min="0"
                      value={currentClosing?.net_sales || ''}
                      onChange={e => setNetSales(parseFloat(e.target.value) || 0)}
                      onFocus={e => e.target.select()}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          goToStep(16);
                        }
                      }}
                      placeholder="0.00"
                      className="w-full h-14 px-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1f1f22] font-mono font-black text-2xl text-apple-blue focus:outline-none focus:ring-2 focus:ring-apple-blue"
                    />
                  </div>

                  {/* Computed VAT breakdown */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#1f1f22] border border-black/[0.06] dark:border-white/[0.08]">
                      <div className="text-[10px] font-bold uppercase text-apple-gray-400">Cash Sales (Excl. VAT)</div>
                      <div className="text-lg font-black font-mono text-apple-gray-800 dark:text-apple-gray-200 mt-0.5">
                        <DigitFlip value={currentClosing?.cash_sales || 0} format={formatAED} />
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white dark:bg-[#1f1f22] border border-black/[0.06] dark:border-white/[0.08]">
                      <div className="text-[10px] font-bold uppercase text-apple-gray-400">5% UAE VAT Amount</div>
                      <div className="text-lg font-black font-mono text-apple-gray-800 dark:text-apple-gray-200 mt-0.5">
                        <DigitFlip value={currentClosing?.vat_amount || 0} format={formatAED} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 16: REVIEW CLOSING / RECONCILIATION */}
            {currentStep === 16 && (
              <div className="max-w-4xl mx-auto space-y-4 animate-in fade-in pb-4">
                <div className="p-5 rounded-[24px] bg-apple-gray-50/80 dark:bg-black/30 border border-black/[0.08] dark:border-white/[0.08] space-y-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-apple-blue">
                        Final Review & Reconciliation
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight mt-0.5">
                        Daily Closing Reconciliation
                      </h3>
                      <p className="text-xs text-apple-gray-500">
                        Detailed 2-column breakdown of all inflows and outflows with 1-click step navigation.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <PositiveVarianceSparkles active={(currentClosing?.variation ?? 0) === 0 && currentClosing?.financial_status === 'BALANCED'}>
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
                          (currentClosing?.variation || 0) < -0.005 || currentClosing?.financial_status === 'SHORT'
                            ? 'border-rose-500/50 bg-rose-500/10 animate-red-ambient-glow'
                            : 'border-emerald-500/30 bg-emerald-500/10'
                        }`}>
                          <StatusBadge status={currentClosing?.financial_status || 'BALANCED'} size="md" />
                          <span className={`font-mono font-black text-sm ${
                            (currentClosing?.variation || 0) < -0.005 || currentClosing?.financial_status === 'SHORT'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {variationDisplay.label} ({variationDisplay.amount})
                          </span>
                        </div>
                      </PositiveVarianceSparkles>
                    </div>
                  </div>

                  {/* 2-Column Inflow vs Outflow Statement */}
                  {renderReconciliationBreakdown(true)}

                  {/* ERP Net Sales Warning if missing */}
                  {(!currentClosing?.net_sales || currentClosing.net_sales <= 0) && (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
                      <div className="flex items-center gap-2.5">
                        <AlertCircle size={20} className="text-amber-500 shrink-0" />
                        <div>
                          <strong>Total Net Sales (ERP Entry) Required:</strong> You cannot officially close the day without entering the Net Sales figure from your ERP.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToStep(15)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shrink-0 flex items-center justify-center gap-1 transition-all"
                      >
                        <span>Enter in Step 15</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  )}

                  {/* Final Close Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleFinishClosing}
                      className="w-full h-14 rounded-2xl bg-apple-blue hover:bg-apple-blue-hover text-white text-base font-black flex items-center justify-center gap-2.5 shadow-cupertino-md transition-all active:scale-[0.99]"
                    >
                      <Lock size={18} />
                      <span>FINISH & CLOSE DAY OFFICIALLY</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 17: OVERVIEW / DAY CLOSED (COMPLETION SCREEN) */}
            {currentStep === 17 && (
              <div className="max-w-4xl mx-auto py-3 space-y-5 animate-in fade-in pb-4">
                <div className="p-6 sm:p-7 rounded-[28px] bg-white dark:bg-[#1c1c1e] border border-black/10 dark:border-white/10 shadow-xl space-y-5">
                  {/* Top Header with small Edit and Delete password icons in top right */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={26} className="stroke-[2.5]" />
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 dark:text-emerald-400">
                          Statement Successfully Closed
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-apple-gray-900 dark:text-apple-gray-100 tracking-tight">
                          Day Closed & Reconciled
                        </h2>
                        <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-0.5">
                          {selectedBranch?.name} • {formatFullDate(currentDate)}
                        </p>
                      </div>
                    </div>

                    {/* Small Edit & Delete icons with password security */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setUnlockError(null);
                          setUnlockPassword('');
                          setShowUnlockModal(true);
                        }}
                        className="p-2 rounded-xl bg-apple-blue/10 hover:bg-apple-blue/20 text-apple-blue transition-all"
                        title="Unlock statement for editing (Password Required)"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDeleteModal(true)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-all"
                        title="Delete closing statement (High Security)"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* 2-Column Inflow vs Outflow Statement Overview */}
                  {renderReconciliationBreakdown(false)}

                  {/* Primary 4 Actions: WhatsApp, Mail, Print, Export */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                    {/* 1. WhatsApp Button */}
                    <button
                      type="button"
                      onClick={() => setShowWhatsAppModal(true)}
                      className="h-11 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-cupertino-sm transition-all active:scale-[0.98]"
                    >
                      <MessageSquare size={15} />
                      <span>WhatsApp</span>
                    </button>

                    {/* 2. Mail Button */}
                    <button
                      type="button"
                      onClick={() => currentClosing && WhatsAppService.shareViaEmail(currentClosing, selectedBranch, settings)}
                      className="h-11 px-3 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-cupertino-sm transition-all active:scale-[0.98]"
                    >
                      <Mail size={15} />
                      <span>Email</span>
                    </button>

                    {/* 3. Print Statement */}
                    <button
                      type="button"
                      onClick={() => currentClosing && PrintService.printDailyClosing(currentClosing, selectedBranch, settings)}
                      className="h-11 px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-apple-gray-800 dark:text-apple-gray-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-black/[0.04] dark:border-white/[0.06] transition-all active:scale-[0.98]"
                    >
                      <Printer size={15} />
                      <span>Print</span>
                    </button>

                    {/* 4. Export Excel */}
                    <button
                      type="button"
                      onClick={() => currentClosing && ExcelExportService.exportDailyClosing(currentClosing, selectedBranch, settings)}
                      className="h-11 px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-apple-gray-800 dark:text-apple-gray-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-black/[0.04] dark:border-white/[0.06] transition-all active:scale-[0.98]"
                    >
                      <FileSpreadsheet size={15} />
                      <span>Excel</span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-xs font-bold text-apple-blue hover:underline"
                    >
                      View Daily Closing Page
                    </button>
                    {onNavigateToDashboard && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateToDashboard();
                        }}
                        className="text-xs font-bold text-apple-gray-500 hover:text-apple-gray-800 dark:hover:text-apple-gray-200 btn-tactile"
                      >
                        Return to Dashboard
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>

          {/* BOTTOM STEPPER CONTROLS (Steps 1 to 16) */}
          {currentStep <= 16 && (
            <div className="px-5 py-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-apple-gray-50/70 dark:bg-black/20 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentStep === 1}
                onClick={() => goToStep(currentStep - 1)}
                className="h-11 px-4 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] disabled:opacity-30 disabled:pointer-events-none text-apple-gray-700 dark:text-apple-gray-300 text-xs font-bold flex items-center gap-1.5 transition-all btn-tactile"
                title="Shortcut: Shift + Left Arrow"
              >
                <ChevronLeft size={16} />
                <span>Previous Step</span>
                <kbd className={`hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium rounded border transition-all ${
                  shortcutPressed === 'PREV'
                    ? 'animate-shortcut-press bg-cyan-500 text-white border-cyan-400 font-bold scale-110 shadow-sm'
                    : 'bg-black/5 dark:bg-white/10 text-apple-gray-500 border-black/5 dark:border-white/10'
                }`}>
                  Shift+←
                </kbd>
              </button>

              <div className="flex items-center gap-2">
                {currentStep < 16 && (
                  <button
                    type="button"
                    onClick={() => goToStep(16)}
                    className="h-11 px-4 rounded-xl text-apple-gray-500 hover:text-apple-gray-800 dark:hover:text-apple-gray-200 text-xs font-bold transition-all hidden sm:flex items-center gap-1 btn-tactile"
                  >
                    <span>Skip to Review</span>
                  </button>
                )}

                {currentStep < 16 ? (
                  <button
                    type="button"
                    onClick={() => goToStep(currentStep + 1)}
                    className="h-11 px-6 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center gap-1.5 transition-all btn-tactile"
                    title="Shortcut: Shift + Right Arrow"
                  >
                    <span>Next: {stepTitles[currentStep]}</span>
                    <kbd className={`hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium rounded border transition-all ${
                      shortcutPressed === 'NEXT'
                        ? 'animate-shortcut-press bg-white text-apple-blue border-white font-black scale-110 shadow-lg'
                        : 'bg-white/20 text-white border-white/20'
                    }`}>
                      Shift+→
                    </kbd>
                    <ChevronRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishClosing}
                    className="h-11 px-6 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold shadow-cupertino-sm flex items-center gap-1.5 transition-all btn-tactile"
                    title="Shortcut: Shift + Right Arrow"
                  >
                    <span>Finish / Close Day</span>
                    <kbd className={`hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium rounded border transition-all ${
                      shortcutPressed === 'NEXT'
                        ? 'animate-shortcut-press bg-white text-apple-blue border-white font-black scale-110 shadow-lg'
                        : 'bg-white/20 text-white border-white/20'
                    }`}>
                      Shift+→
                    </kbd>
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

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

      {/* Edit Entry Modal for Wizard Tables */}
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

      {/* Edit Pending Customer Modal */}
      {editingPendingCustomer && (
        <EditPendingCustomerModal
          entry={editingPendingCustomer}
          onClose={() => setEditingPendingCustomer(null)}
          savedCustomers={savedCustomers}
          savedSalesmen={savedSalesmen}
          onSave={(id, date, inv, cust, sales, amt, notes) => {
            updatePendingCustomer(id, date, inv, cust, sales, amt, notes);
            setEditingPendingCustomer(null);
          }}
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
              Enter password to unlock and edit the closed statement for <strong>{formatFullDate(currentDate)}</strong> ({selectedBranch?.name}).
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
                  goToStep(16);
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
            onClose();
          }}
        />
      )}

      {/* Official Finish & Close Day Password Prompt Modal */}
      <PasswordPromptModal
        isOpen={showFinishPasswordModal}
        title="Finish & Close Day Officially"
        description="Enter your administrator or cashier password to officially finalize and lock today's sales closing statement."
        requiredRole="any"
        confirmButtonText="Finish & Close Day Officially"
        confirmButtonVariant="primary"
        onSuccess={() => {
          closeDay();
          setShowFinishPasswordModal(false);
          goToStep(17);
        }}
        onCancel={() => setShowFinishPasswordModal(false)}
      />

      {/* Clear Cash Drawer Count Modal */}
      {showClearCountModal && (
        <ClearCountModal
          onConfirm={() => {
            clearCashCount();
            setShowClearCountModal(false);
          }}
          onCancel={() => setShowClearCountModal(false)}
        />
      )}

      {/* All Pending Invoices Quick Table Modal */}
      <AllPendingInvoicesModal
        isOpen={showAllPendingModal}
        onClose={() => setShowAllPendingModal(false)}
        invoices={allOpenPendingInvoices}
        onSelectCustomer={(cust) => {
          if (currentStep === 4) {
            setSettleCust(cust);
          } else if (currentStep === 10) {
            setAdvSetCust(cust);
          }
          setShowAllPendingModal(false);
        }}
      />

      {/* All Advance Received History Quick Table Modal */}
      <AllAdvanceReceivedModal
        isOpen={showAllAdvanceModal}
        onClose={() => setShowAllAdvanceModal(false)}
        entries={allAdvanceReceivedHistory}
      />

      {/* Universal Cupertino Delete Confirmation Dialog (matching Clear Current Cash Count style) */}
      {deleteConfirmState?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1c1c1f] rounded-3xl shadow-apple-lg border border-black/10 dark:border-white/10 w-full max-w-sm overflow-hidden p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-apple-red flex items-center justify-center mx-auto mb-2 border border-rose-200 dark:border-rose-900 animate-danger-pulse">
              <Trash2 size={24} className="animate-danger-pulse" />
            </div>
            <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
              {deleteConfirmState.title}
            </h3>
            <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mb-6 leading-relaxed">
              {deleteConfirmState.message}
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmState(null)}
                className="flex-1 py-3 rounded-2xl bg-apple-gray-100 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 text-apple-gray-700 dark:text-apple-gray-300 font-semibold text-xs transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteConfirmState.onConfirm}
                className="flex-1 py-3 rounded-2xl bg-apple-red hover:bg-red-600 text-white font-bold text-xs shadow-apple transition-all active:scale-95"
              >
                {deleteConfirmState.confirmButtonText || 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory ERP Net Sales Missing Warning Modal */}
      {showErpRequiredModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1c1c1f] rounded-3xl shadow-apple-lg border border-black/10 dark:border-white/10 w-full max-w-md overflow-hidden p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
              <AlertCircle size={28} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-apple-gray-900 dark:text-apple-gray-100">
                Total Net Sales (ERP Entry) Required
              </h3>
              <p className="text-xs text-apple-gray-500 dark:text-apple-gray-400 mt-2 leading-relaxed">
                You cannot officially finalize or lock the day closing without entering the <strong>Total Net Sales from ERP System</strong>. Please enter the net sales figure from your ERP first.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowErpRequiredModal(false)}
                className="flex-1 py-3 rounded-2xl bg-apple-gray-100 dark:bg-apple-gray-800 hover:bg-apple-gray-200 dark:hover:bg-apple-gray-700 text-apple-gray-700 dark:text-apple-gray-300 font-semibold text-xs transition-all"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowErpRequiredModal(false);
                  goToStep(15);
                }}
                className="flex-1 py-3 rounded-2xl bg-apple-blue hover:bg-apple-blue-hover text-white font-bold text-xs shadow-apple transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <span>Go to Step 15 (ERP Entry)</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
export default SalesClosingWizardModal;
