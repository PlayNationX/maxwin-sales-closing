import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AppSettings,
  Branch,
  DailyClosing,
  NoteQuantities,
  CashAdvanceReceivedEntry,
  CashAdvanceSettledEntry,
  CashReceiptEntry,
  DiscountEntry,
  NetworkCardEntry,
  Adcb1CardEntry,
  Adcb2CardEntry,
  CashPurchaseEntry,
  OtherExpenseEntry,
  BankTransferEntry,
  PendingCustomerEntry,
  PendingSettledEntry,
  UserAccount,
  UserRole,
  CloudSyncStatus,
  Salesman,
  SessionHeartbeat,
  QuickExpenseTile,
  UAEHoliday
} from '../types';
import { storageService, DEFAULT_SETTINGS } from '../services/storage';
import { authService } from '../services/authService';
import {
  isCloudConfigured,
  subscribeToCloudClosings,
  subscribeToCloudUsers,
  subscribeToCloudBranches,
  subscribeToCloudSalesmen,
  subscribeToCloudQuickExpenses,
  subscribeToCloudCustomers,
  subscribeToCloudSuppliers,
  subscribeToCloudSettings
} from '../services/firebase';
import {
  calculateVatAndCashSales,
  normalizeCurrency
} from '../services/calculationEngine';
import { getTodayUAEDateString, normalizeDateToISO } from '../utils/date';


interface AppContextType {
  // State
  currentDate: string;
  selectedBranchId: string;
  selectedBranch: Branch;
  branches: Branch[];
  currentClosing: DailyClosing;
  closings: DailyClosing[];
  settings: AppSettings;
  lastSaved: string | null;
  savedCustomers: string[];
  savedSuppliers: string[];
  savedSalesmen: string[];
  salesmen: Salesman[];

  // Navigation / Setters
  setCurrentDate: (date: string) => void;
  setSelectedBranchId: (branchId: string) => void;

  // 3. Closing Sales Entries (Manual & Auto)
  setOpeningCash: (amount: number) => void;
  setNetSales: (amount: number) => void;
  setCashSales: (amount: number) => void;
  setVatAmount: (amount: number) => void;
  setCashTransfer: (amount: number) => void;

  // Tables Handlers
  addCashAdvanceReceived: (customer: string, amount: number, serial_no?: string, customer_bank?: string, shop_bank?: string, date?: string) => void;
  updateCashAdvanceReceived: (id: string, customer: string, amount: number, serial_no: string) => void;
  removeCashAdvanceReceived: (id: string) => void;

  addCashAdvanceSettled: (
    customer: string,
    amount: number,
    invoice_no?: string,
    pending_entry_id?: string,
    metadata?: {
      invoice_date?: string;
      salesman?: string;
      settlement_type?: 'full' | 'partial';
      original_amount?: number;
      remaining_amount?: number;
      notes?: string;
    }
  ) => void;
  updateCashAdvanceSettled: (
    id: string,
    customer: string,
    amount: number,
    invoice_no: string,
    metadata?: {
      invoice_date?: string;
      salesman?: string;
      settlement_type?: 'full' | 'partial';
    }
  ) => void;
  removeCashAdvanceSettled: (id: string) => void;

  addCashReceipt: (customer: string, invoice_no: string, amount: number, notes?: string) => void;
  updateCashReceipt: (id: string, customer: string, invoice_no: string, amount: number, notes?: string) => void;
  removeCashReceipt: (id: string) => void;

  addDiscount: (invoice_no: string, customer: string, salesman: string | undefined, total_amount: number, discount_amount: number) => void;
  updateDiscount: (id: string, invoice_no: string, customer: string, salesman: string | undefined, total_amount: number, discount_amount: number) => void;
  removeDiscount: (id: string) => void;

  addNetworkCard: (amountOrInv: number | string, approvalOrAmt?: string | number, amountOptional?: number) => void;
  updateNetworkCard: (id: string, invoice_no: string, approval_code: string, amount: number) => void;
  removeNetworkCard: (id: string) => void;

  addAdcb1Card: (amountOrInv: number | string, approvalOrAmt?: string | number, amountOptional?: number) => void;
  updateAdcb1Card: (id: string, invoice_no: string, approval_code: string, amount: number) => void;
  removeAdcb1Card: (id: string) => void;

  addAdcb2Card: (amountOrInv: number | string, approvalOrAmt?: string | number, amountOptional?: number) => void;
  updateAdcb2Card: (id: string, invoice_no: string, approval_code: string, amount: number) => void;
  removeAdcb2Card: (id: string) => void;

  addCashPurchase: (supplier: string, invoice_no: string, amount: number, type?: 'PURCHASE' | 'RETURN', notes?: string) => void;
  updateCashPurchase: (id: string, supplier: string, invoice_no: string, amount: number, type?: 'PURCHASE' | 'RETURN', notes?: string) => void;
  removeCashPurchase: (id: string) => void;

  addOtherExpense: (category: string, description: string, amount: number, car_details?: string) => void;
  updateOtherExpense: (id: string, category: string, description: string, amount: number, car_details?: string) => void;
  removeOtherExpense: (id: string) => void;

  addBankTransfer: (customer: string, invoice_no: string, amount: number, pending_entry_id?: string, customer_bank?: string, shop_bank?: string, is_advance?: boolean) => void;
  updateBankTransfer: (id: string, customer: string, invoice_no: string, amount: number) => void;
  removeBankTransfer: (id: string) => void;

  // Branch & Global Entity Management
  updateBranch: (id: string, updates: Partial<Branch>) => void;
  addBranch: (branch: Omit<Branch, 'id'> & { id?: string }) => void;
  saveCustomer: (name: string) => void;
  saveSupplier: (name: string) => void;

  // Pending Invoices Settled Table
  addPendingSettled: (
    customer: string,
    invoice_no: string,
    salesman?: string,
    amount?: number,
    date?: string,
    pending_entry_id?: string,
    original_pending_amount?: number,
    notes?: string
  ) => void;
  addMultiplePendingSettled: (
    items: Array<{
      customer: string;
      invoice_no: string;
      salesman?: string;
      amount: number;
      date?: string;
      pending_entry_id?: string;
      original_pending_amount?: number;
      notes?: string;
    }>
  ) => void;
  updatePendingSettled: (
    id: string,
    customer: string,
    invoice_no: string,
    salesman?: string,
    amount?: number,
    date?: string,
    pending_entry_id?: string,
    original_pending_amount?: number,
    notes?: string
  ) => void;
  removePendingSettled: (id: string) => void;

  // Cash Counting Table
  setNoteQuantity: (denomKey: keyof NoteQuantities, qty: number) => void;
  adjustNoteQuantity: (denomKey: keyof NoteQuantities, delta: number) => void;
  setCoinsTotal: (amount: number) => void;
  clearCashCount: () => void;

  // Pending Amount Customers Table
  addPendingCustomer: (date: string, invoice_no: string, customer: string, salesman?: string, amount?: number, notes?: string) => void;
  updatePendingCustomer: (id: string, date: string, invoice_no: string, customer: string, salesman?: string, amount?: number, notes?: string) => void;
  removePendingCustomer: (id: string) => void;
  importPendingCustomers: (entries: Array<{ date: string; invoice_no: string; customer: string; salesman?: string; amount: number; notes?: string }>) => number;

  // User Authentication & Roles
  currentUser: UserAccount | null;
  users: UserAccount[];
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  addUser: (params: { username: string; name: string; password: string; role: UserRole; branch_id?: string }) => Promise<{ success: boolean; message?: string }>;
  updateUser: (id: string, updates: Partial<UserAccount>) => Promise<{ success: boolean; message?: string }>;
  deleteUser: (id: string) => Promise<{ success: boolean; message?: string }>;

  // Salesmen Management
  addSalesman: (name: string, branchId?: string) => Promise<{ success: boolean; message?: string }>;
  updateSalesman: (id: string, updates: Partial<Salesman>) => Promise<{ success: boolean; message?: string }>;
  deleteSalesman: (id: string) => Promise<{ success: boolean; message?: string }>;

  // Cloud Sync
  cloudStatus: CloudSyncStatus;
  isCloudActive: boolean;
  syncWithCloud: () => Promise<{ success: boolean; message: string }>;

  // Statement Lifecycle & Actions
  isStatementStarted: boolean;
  isDayTemporarilyLocked: boolean;
  isClosingWizardOpen: boolean;
  openClosingWizard: () => void;
  closeClosingWizard: () => void;
  isStartClosingModalOpen: boolean;
  openStartClosingModal: () => void;
  closeStartClosingModal: () => void;
  isResumeClosingModalOpen: boolean;
  openResumeClosingModal: () => void;
  closeResumeClosingModal: () => void;
  handleStartClosingClick: () => void;
  startSalesClosing: (password: string) => Promise<{ success: boolean; message?: string }>;
  setWizardStep: (step: number) => void;
  lockDayTemporarily: (step?: number) => { success: boolean; message: string };
  resumeSalesClosing: (password: string) => { success: boolean; message: string };
  clearAllSystemData: (password: string, confirmationText: string) => Promise<{ success: boolean; message: string }>;
  deleteClosingDay: (closingId: string, password: string, confirmationText: string) => Promise<{ success: boolean; message: string; safetyBackupKey?: string }>;
  closeDay: () => { success: boolean; message: string };
  reopenDay: (reasonOrPin?: string, reason?: string) => { success: boolean; message: string };
  unlockDayForEditing: (passwordOrPin?: string) => { success: boolean; message: string };
  setOpeningCashWithAuthorization: (amount: number, reason?: string) => { success: boolean; message: string };

  verifyPin: (inputPin: string) => boolean;
  changePin: (oldPin: string, newPin: string) => { success: boolean; message: string };
  verifyBranchPin: (branchId: string, inputPin: string) => boolean;
  changeBranchPin: (branchId: string, oldPin: string, newPin: string) => { success: boolean; message: string };
  saveSettings: (settings: AppSettings) => void;
  restoreFromBackup: (backupData: any) => { success: boolean; message: string; safetyBackupKey?: string };
  refreshData: () => void;

  // Feature 1: Customer Inactive Sync Guard
  setCustomerInactive: (customerName: string, inactive: boolean) => void;
  isCustomerActive: (customerName: string) => boolean;
  getCustomersWithStatus: () => Array<{ name: string; is_active: boolean }>;

  // Feature 2: Concurrent Session Conflict Lockout
  sessionConflict: { hasConflict: boolean; username: string; timestamp: string; tabId: string } | null;
  takeOverSession: () => void;

  // Feature 2: Dynamic Quick-Expense Tile Grid
  quickExpenseTiles: QuickExpenseTile[];
  addQuickExpenseTile: (tile: Omit<QuickExpenseTile, 'id'>) => QuickExpenseTile;
  deleteQuickExpenseTile: (id: string) => void;

  // Feature 4: Automated Zero-Sale Holiday Marking
  uaeHolidays: UAEHoliday[];
  isCurrentDateHoliday: { isHoliday: boolean; holiday?: UAEHoliday };
  markDateAsHoliday: (name: string, type?: 'PUBLIC_HOLIDAY' | 'MAINTENANCE' | 'OFF_DAY') => void;
  unmarkHoliday: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentDate, setCurrentDateState] = useState<string>(getTodayUAEDateString());
  const [selectedBranchId, setSelectedBranchIdState] = useState<string>(storageService.getActiveBranchId());
  const [settings, setSettingsState] = useState<AppSettings>(storageService.getSettings());
  const [branches, setBranchesState] = useState<Branch[]>(storageService.getBranches());
  const [closings, setClosingsState] = useState<DailyClosing[]>(storageService.getClosings());
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  // User Authentication & Cloud Sync
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => authService.getCurrentUser());
  const [users, setUsers] = useState<UserAccount[]>(() => authService.getUsers());
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>(
    isCloudConfigured() ? 'connected' : 'unconfigured'
  );
  const isCloudActive = isCloudConfigured();
  const isAdmin = currentUser?.role === 'admin';

  const [savedCustomers, setSavedCustomers] = useState<string[]>(storageService.getSavedCustomers());
  const [savedSuppliers, setSavedSuppliers] = useState<string[]>(storageService.getSavedSuppliers());
  const [salesmen, setSalesmen] = useState<Salesman[]>(() => storageService.getSalesmen());

  const savedSalesmen = useMemo(() => {
    return storageService.getSavedSalesmen(selectedBranchId);
  }, [salesmen, selectedBranchId]);

  const selectedBranch = useMemo(() => {
    return branches.find(b => b.id === selectedBranchId) || branches[0];
  }, [branches, selectedBranchId]);

  const [currentClosing, setCurrentClosing] = useState<DailyClosing>(() => {
    return storageService.getOrCreateDraftClosing(getTodayUAEDateString(), selectedBranchId);
  });

  const currentClosingRef = useRef<DailyClosing>(currentClosing);
  useEffect(() => {
    currentClosingRef.current = currentClosing;
  }, [currentClosing]);

  // Reload current closing whenever date or branch changes
  useEffect(() => {
    const closing = storageService.getOrCreateDraftClosing(currentDate, selectedBranchId);
    currentClosingRef.current = closing;
    setCurrentClosing(closing);
  }, [currentDate, selectedBranchId]);

  const refreshData = useCallback(() => {
    setSettingsState(storageService.getSettings());
    setBranchesState(storageService.getBranches());
    const all = storageService.getClosings();
    setClosingsState(all);
    const closing = storageService.getOrCreateDraftClosing(currentDate, selectedBranchId);
    currentClosingRef.current = closing;
    setCurrentClosing(closing);
    setSavedCustomers(storageService.getSavedCustomers());
    setSavedSuppliers(storageService.getSavedSuppliers());
    setSalesmen(storageService.getSalesmen());
    setQuickExpenseTiles(storageService.getQuickExpenseTiles());
    setUaeHolidays(storageService.getUAEHolidays());
  }, [currentDate, selectedBranchId]);

  const [quickExpenseTiles, setQuickExpenseTiles] = useState<QuickExpenseTile[]>(() => storageService.getQuickExpenseTiles());
  const [uaeHolidays, setUaeHolidays] = useState<UAEHoliday[]>(() => storageService.getUAEHolidays());

  const isCurrentDateHoliday = useMemo(() => {
    return storageService.isUAEHoliday(currentDate);
  }, [currentDate, uaeHolidays]);

  const addQuickExpenseTile = useCallback((tile: Omit<QuickExpenseTile, 'id'>) => {
    const created = storageService.addQuickExpenseTile(tile);
    setQuickExpenseTiles(storageService.getQuickExpenseTiles());
    return created;
  }, []);

  const deleteQuickExpenseTile = useCallback((id: string) => {
    storageService.deleteQuickExpenseTile(id);
    setQuickExpenseTiles(storageService.getQuickExpenseTiles());
  }, []);

  const markDateAsHoliday = useCallback((name: string, type: 'PUBLIC_HOLIDAY' | 'MAINTENANCE' | 'OFF_DAY' = 'PUBLIC_HOLIDAY') => {
    const holidayClosing = storageService.markDateAsHoliday(currentDate, selectedBranchId, name, type);
    currentClosingRef.current = holidayClosing;
    setCurrentClosing(holidayClosing);
    setClosingsState(storageService.getClosings());
    setUaeHolidays(storageService.getUAEHolidays());
  }, [currentDate, selectedBranchId]);

  const unmarkHoliday = useCallback(() => {
    const reopened = storageService.unmarkHoliday(currentDate, selectedBranchId);
    if (reopened) {
      currentClosingRef.current = reopened;
      setCurrentClosing(reopened);
      setClosingsState(storageService.getClosings());
    }
  }, [currentDate, selectedBranchId]);

  const isStatementStarted = useMemo(() => {
    return currentClosing.is_started !== false && storageService.hasExistingClosing(currentDate, selectedBranchId);
  }, [currentClosing, currentDate, selectedBranchId, closings]);

  const startSalesClosing = async (password: string): Promise<{ success: boolean; message?: string }> => {
    if (!authService.verifyPassword(password)) {
      return { success: false, message: 'Incorrect password. Enter your password to start.' };
    }
    const started = storageService.startClosingForDate(
      currentDate,
      selectedBranchId,
      currentUser ? `${currentUser.name} (${currentUser.role})` : 'Cashier'
    );
    setCurrentClosing(started);
    setClosingsState(storageService.getClosings());
    return { success: true, message: `Sales closing officially started for ${started.date}.` };
  };

  const isDayTemporarilyLocked = currentClosing.is_temporarily_locked === true;

  const setWizardStep = (step: number) => {
    const latest = currentClosingRef.current;
    if (latest.wizard_step === step) return;
    persistClosing({
      ...latest,
      wizard_step: step
    });
  };

  const lockDayTemporarily = (step?: number): { success: boolean; message: string } => {
    const latest = currentClosingRef.current;
    if (latest.status === 'CLOSED') {
      return { success: false, message: 'This statement is already closed.' };
    }
    const locked: DailyClosing = {
      ...latest,
      wizard_step: step || latest.wizard_step || 1,
      is_temporarily_locked: true,
      temporarily_locked_at: new Date().toISOString(),
      temporarily_locked_by: currentUser ? `${currentUser.name} (${currentUser.role})` : selectedBranch.name
    };
    persistClosing(locked);
    return { success: true, message: 'Daily sales closing is temporarily locked. All entered data is securely preserved.' };
  };

  const resumeSalesClosing = (password: string): { success: boolean; message: string } => {
    if (!authService.verifyPassword(password, currentUser?.username)) {
      return { success: false, message: 'Incorrect password. Enter your password to resume sales closing.' };
    }
    const latest = currentClosingRef.current;
    const resumed: DailyClosing = {
      ...latest,
      is_temporarily_locked: false,
      temporarily_locked_at: null,
      temporarily_locked_by: null
    };
    persistClosing(resumed);
    return { success: true, message: 'Daily sales closing resumed successfully.' };
  };

  // Guided Closing Wizard & Start/Resume Modal State
  const [isClosingWizardOpen, setIsClosingWizardOpen] = useState(false);
  const [isStartClosingModalOpen, setIsStartClosingModalOpen] = useState(false);
  const [isResumeClosingModalOpen, setIsResumeClosingModalOpen] = useState(false);

  const openClosingWizard = () => setIsClosingWizardOpen(true);
  const closeClosingWizard = () => setIsClosingWizardOpen(false);

  const openStartClosingModal = () => setIsStartClosingModalOpen(true);
  const closeStartClosingModal = () => setIsStartClosingModalOpen(false);

  const openResumeClosingModal = () => setIsResumeClosingModalOpen(true);
  const closeResumeClosingModal = () => setIsResumeClosingModalOpen(false);

  const handleStartClosingClick = () => {
    if (!isStatementStarted) {
      setIsStartClosingModalOpen(true);
    } else if (currentClosing.is_temporarily_locked) {
      setIsResumeClosingModalOpen(true);
    } else {
      setIsClosingWizardOpen(true);
    }
  };

  const persistClosing = useCallback((updated: DailyClosing) => {
    const saved = storageService.saveDailyClosing(updated);
    currentClosingRef.current = saved;
    setCurrentClosing(saved);
    setClosingsState(storageService.getClosings());
    const now = new Date();
    setLastSaved(now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }));
  }, []);

  // Feature 3: Multi-Tab State Desynchronization Resolver
  // Listens to storage events across open tabs and re-hydrates React state in real time
  useEffect(() => {
    const handleStorageEvent = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith('maxwin_')) {
        refreshData();
      }
    };
    window.addEventListener('storage', handleStorageEvent);
    return () => window.removeEventListener('storage', handleStorageEvent);
  }, [refreshData]);

  // Feature 2: Concurrent Session Conflict Lockout
  const currentTabId = useMemo(() => {
    return 'tab-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
  }, []);

  const [sessionConflict, setSessionConflict] = useState<{
    hasConflict: boolean;
    username: string;
    timestamp: string;
    tabId: string;
  } | null>(null);

  // Check for concurrent conflict whenever currentClosing updates
  useEffect(() => {
    const hb = currentClosing?.session_heartbeat;
    if (hb && hb.tab_id && hb.tab_id !== currentTabId) {
      const hbTime = new Date(hb.timestamp).getTime();
      const now = Date.now();
      if (!isNaN(hbTime) && now - hbTime < 45000) {
        setSessionConflict({
          hasConflict: true,
          username: hb.username || 'Another workstation',
          timestamp: hb.timestamp,
          tabId: hb.tab_id
        });
        return;
      }
    }
    setSessionConflict(null);
  }, [currentClosing?.session_heartbeat, currentTabId]);

  // Heartbeat emitter when closing wizard modal is active
  useEffect(() => {
    if (!isClosingWizardOpen || currentClosing?.status === 'CLOSED') return;

    const emitHeartbeat = () => {
      const hb: SessionHeartbeat = {
        user_id: currentUser?.id || 'cashier',
        username: currentUser?.name || 'Active Cashier',
        timestamp: new Date().toISOString(),
        tab_id: currentTabId
      };
      const activeClosing = currentClosingRef.current;
      if (!sessionConflict?.hasConflict && activeClosing && activeClosing.status !== 'CLOSED') {
        storageService.updateSessionHeartbeat(
          activeClosing.id,
          hb,
          currentUser?.name || 'Cashier'
        );
        setCurrentClosing(prev => ({
          ...prev,
          session_heartbeat: hb,
          last_modified_by: currentUser?.name || 'Cashier'
        }));
      }
    };

    emitHeartbeat();
    const interval = setInterval(emitHeartbeat, 20000);
    return () => clearInterval(interval);
  }, [isClosingWizardOpen, currentClosing?.status, currentUser, currentTabId, sessionConflict?.hasConflict]);

  const takeOverSession = useCallback(() => {
    const hb: SessionHeartbeat = {
      user_id: currentUser?.id || 'cashier',
      username: currentUser?.name || 'Active Cashier',
      timestamp: new Date().toISOString(),
      tab_id: currentTabId
    };
    const activeClosing = currentClosingRef.current;
    if (activeClosing) {
      storageService.updateSessionHeartbeat(
        activeClosing.id,
        hb,
        currentUser?.name || 'Cashier'
      );
      setCurrentClosing(prev => ({
        ...prev,
        session_heartbeat: hb,
        last_modified_by: currentUser?.name || 'Cashier'
      }));
    }
    setSessionConflict(null);
  }, [currentUser, currentTabId]);

  // Feature 1: Customer Inactive Sync Guard
  const setCustomerInactive = useCallback((customerName: string, inactive: boolean) => {
    storageService.setCustomerInactive(customerName, inactive);
    setSavedCustomers(storageService.getSavedCustomers());
  }, []);

  const isCustomerActive = useCallback((customerName: string) => {
    return storageService.isCustomerActive(customerName);
  }, []);

  const getCustomersWithStatus = useCallback(() => {
    return storageService.getCustomersWithStatus();
  }, []);

  const setCurrentDate = (d: string) => setCurrentDateState(d);

  const setSelectedBranchId = (bId: string) => {
    setSelectedBranchIdState(bId);
    storageService.setActiveBranchId(bId);
  };

  // 3.3 Opening Cash
  const setOpeningCash = (amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    persistClosing({ ...currentClosing, opening_cash: val });
  };

  // 3.6 Net Sales: Mandatory entry from ERP -> automatically sets 3.4 Cash Sales and 3.5 VAT (5%)
  const setNetSales = (amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const { cashSales, vatAmount } = calculateVatAndCashSales(val);
    persistClosing({
      ...currentClosing,
      net_sales: val,
      cash_sales: cashSales,
      vat_amount: vatAmount
    });
  };

  // 3.4 Cash Sales override
  const setCashSales = (amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    persistClosing({ ...currentClosing, cash_sales: val });
  };

  // 3.5 VAT override
  const setVatAmount = (amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    persistClosing({ ...currentClosing, vat_amount: val });
  };

  // 3.10 Cash Transfer
  const setCashTransfer = (amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    persistClosing({ ...currentClosing, cash_transfer: val });
  };

  // 4.1 Cash Advance Received Table
  const addCashAdvanceReceived = (
    customer: string,
    amount: number,
    serial_no?: string,
    customer_bank?: string,
    shop_bank?: string,
    date?: string
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const entry: CashAdvanceReceivedEntry = {
      id: `adv-rec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      customer: customer.trim() || 'Cash Customer',
      amount: val,
      serial_no: (serial_no || '').trim() || 'N/A',
      customer_bank: customer_bank?.trim(),
      shop_bank: shop_bank?.trim(),
      date: date || currentDate
    };
    storageService.addSavedCustomer(entry.customer);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      cash_advance_received_entries: [...currentClosing.cash_advance_received_entries, entry]
    });
  };

  const updateCashAdvanceReceived = (id: string, customer: string, amount: number, serial_no: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const cust = customer.trim() || 'Cash Customer';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      cash_advance_received_entries: currentClosing.cash_advance_received_entries.map(e =>
        e.id === id ? { ...e, customer: cust, amount: val, serial_no: serial_no.trim() || 'N/A' } : e
      )
    });
  };

  const removeCashAdvanceReceived = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      cash_advance_received_entries: currentClosing.cash_advance_received_entries.filter(e => e.id !== id)
    });
  };

  // Cash Advance Settled Table (settles against open pending invoices or new invoices)
  const addCashAdvanceSettled = (
    customer: string,
    amount: number,
    invoice_no?: string,
    pending_entry_id?: string,
    metadata?: {
      invoice_date?: string;
      salesman?: string;
      settlement_type?: 'full' | 'partial';
      original_amount?: number;
      remaining_amount?: number;
      notes?: string;
    }
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const custName = customer.trim() || 'Cash Customer';
    const invNo = (invoice_no || '').trim() || 'N/A';

    const entry: CashAdvanceSettledEntry = {
      id: `adv-set-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      customer: custName,
      amount: val,
      invoice_no: invNo,
      invoice_date: metadata?.invoice_date,
      salesman: metadata?.salesman,
      settlement_type: metadata?.settlement_type || (metadata?.original_amount && val < metadata.original_amount - 0.001 ? 'partial' : 'full'),
      original_amount: metadata?.original_amount,
      remaining_amount: metadata?.remaining_amount,
      notes: metadata?.notes
    };
    storageService.addSavedCustomer(entry.customer);
    setSavedCustomers(storageService.getSavedCustomers());

    // If linked to an open pending invoice, deduct the settled amount from pending customer entries
    let updatedPending = [...(currentClosing.pending_customer_entries || [])];
    if (pending_entry_id || (invNo !== 'N/A' && invNo.length > 0)) {
      let matchIdx = -1;
      if (pending_entry_id) {
        matchIdx = updatedPending.findIndex(p => p.id === pending_entry_id);
      }
      if (matchIdx === -1 && invNo !== 'N/A') {
        matchIdx = updatedPending.findIndex(
          p => (p.invoice_no || '').toLowerCase() === invNo.toLowerCase() &&
               (p.customer || '').toLowerCase() === custName.toLowerCase()
        );
      }
      if (matchIdx !== -1) {
        const item = updatedPending[matchIdx];
        if (!entry.invoice_date && item.date) entry.invoice_date = item.date;
        if (!entry.salesman && item.salesman) entry.salesman = item.salesman;
        if (!entry.original_amount) entry.original_amount = item.amount;
        if (val >= item.amount - 0.001) {
          entry.settlement_type = 'full';
          entry.remaining_amount = 0;
          updatedPending.splice(matchIdx, 1);
        } else {
          entry.settlement_type = 'partial';
          entry.remaining_amount = normalizeCurrency(item.amount - val);
          updatedPending[matchIdx] = {
            ...item,
            amount: normalizeCurrency(item.amount - val)
          };
        }
      }
    }

    persistClosing({
      ...currentClosing,
      cash_advance_settled_entries: [...currentClosing.cash_advance_settled_entries, entry],
      pending_customer_entries: updatedPending
    });
  };

  const updateCashAdvanceSettled = (
    id: string,
    customer: string,
    amount: number,
    invoice_no: string,
    metadata?: {
      invoice_date?: string;
      salesman?: string;
      settlement_type?: 'full' | 'partial';
    }
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const cust = customer.trim() || 'Cash Customer';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      cash_advance_settled_entries: currentClosing.cash_advance_settled_entries.map(e =>
        e.id === id ? {
          ...e,
          customer: cust,
          amount: val,
          invoice_no: invoice_no.trim() || 'N/A',
          ...(metadata?.invoice_date ? { invoice_date: metadata.invoice_date } : {}),
          ...(metadata?.salesman ? { salesman: metadata.salesman } : {}),
          ...(metadata?.settlement_type ? { settlement_type: metadata.settlement_type } : {})
        } : e
      )
    });
  };

  const removeCashAdvanceSettled = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const entry = currentClosing.cash_advance_settled_entries.find(e => e.id === id);
    let updatedPending = [...(currentClosing.pending_customer_entries || [])];
    if (entry && entry.invoice_no && entry.invoice_no !== 'N/A') {
      const matchIdx = updatedPending.findIndex(
        p => (p.invoice_no || '').toLowerCase() === entry.invoice_no.toLowerCase() &&
             (p.customer || '').toLowerCase() === entry.customer.toLowerCase()
      );
      if (matchIdx !== -1) {
        updatedPending[matchIdx] = {
          ...updatedPending[matchIdx],
          amount: normalizeCurrency(updatedPending[matchIdx].amount + entry.amount)
        };
      } else {
        // If it was fully settled and removed from pending, restore it
        updatedPending.push({
          id: `restored-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          date: entry.invoice_date || currentClosing.date,
          invoice_no: entry.invoice_no,
          customer: entry.customer,
          salesman: entry.salesman,
          amount: entry.original_amount || entry.amount,
          notes: 'Restored from deleted advance settlement'
        });
      }
    }
    persistClosing({
      ...currentClosing,
      cash_advance_settled_entries: currentClosing.cash_advance_settled_entries.filter(e => e.id !== id),
      pending_customer_entries: updatedPending
    });
  };

  // Cash Receipt Table (Customer cash received against credit invoices)
  const addCashReceipt = (customer: string, invoice_no: string, amount: number, notes?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const entry: CashReceiptEntry = {
      id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      customer: customer.trim() || 'Debtor / GD',
      invoice_no: invoice_no.trim() || 'N/A',
      amount: val,
      notes: notes?.trim()
    };
    storageService.addSavedCustomer(entry.customer);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      cash_receipt_entries: [...currentClosing.cash_receipt_entries, entry]
    });
  };

  const updateCashReceipt = (id: string, customer: string, invoice_no: string, amount: number, notes?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const cust = customer.trim() || 'Debtor / GD';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      cash_receipt_entries: currentClosing.cash_receipt_entries.map(e =>
        e.id === id ? { ...e, customer: cust, invoice_no: invoice_no.trim() || 'N/A', amount: val, notes: notes?.trim() } : e
      )
    });
  };

  const removeCashReceipt = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      cash_receipt_entries: currentClosing.cash_receipt_entries.filter(e => e.id !== id)
    });
  };

  // Discount Table (supports negative discount if customer tipped extra)
  const addDiscount = (invoice_no: string, customer: string, salesman: string | undefined, total_amount: number, discount_amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const disc = normalizeCurrency(isNaN(discount_amount) ? 0 : discount_amount);
    const tot = normalizeCurrency(Math.max(0, isNaN(total_amount) ? 0 : total_amount));
    const entry: DiscountEntry = {
      id: `disc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      invoice_no: invoice_no.trim() || 'N/A',
      customer: customer.trim() || 'CASH',
      salesman: (salesman || '').trim(),
      total_amount: tot,
      discount_amount: disc
    };
    storageService.addSavedCustomer(entry.customer);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      discount_entries: [...currentClosing.discount_entries, entry]
    });
  };

  const updateDiscount = (id: string, invoice_no: string, customer: string, salesman: string | undefined, total_amount: number, discount_amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const disc = normalizeCurrency(isNaN(discount_amount) ? 0 : discount_amount);
    const tot = normalizeCurrency(Math.max(0, isNaN(total_amount) ? 0 : total_amount));
    const cust = customer.trim() || 'CASH';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      discount_entries: currentClosing.discount_entries.map(e =>
        e.id === id ? {
          ...e,
          invoice_no: invoice_no.trim() || 'N/A',
          customer: cust,
          salesman: (salesman || '').trim(),
          total_amount: tot,
          discount_amount: disc
        } : e
      )
    });
  };

  const removeDiscount = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      discount_entries: currentClosing.discount_entries.filter(e => e.id !== id)
    });
  };

  // 4.5 Network Card Table (amount first and mandatory, approval_code optional, invoice_no optional)
  const addNetworkCard = (amountOrInv: number | string, approvalOrAmt?: string | number, amountOptional?: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    let amt = 0;
    let approval = '';
    let inv = '';
    if (typeof amountOrInv === 'number') {
      amt = amountOrInv;
      approval = typeof approvalOrAmt === 'string' ? approvalOrAmt : '';
    } else {
      inv = amountOrInv;
      approval = typeof approvalOrAmt === 'string' ? approvalOrAmt : '';
      amt = typeof amountOptional === 'number' ? amountOptional : 0;
    }
    const val = normalizeCurrency(Math.max(0, isNaN(amt) ? 0 : amt));
    const entry: NetworkCardEntry = {
      id: `netcard-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      invoice_no: inv.trim() || undefined,
      approval_code: approval.trim() || undefined,
      amount: val
    };
    persistClosing({
      ...currentClosing,
      card_network_entries: [...currentClosing.card_network_entries, entry]
    });
  };

  const updateNetworkCard = (id: string, invoice_noOrAmount: string | number, approval_code?: string | number, amount?: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    let inv = '';
    let approval = '';
    let amt = 0;
    if (typeof invoice_noOrAmount === 'number') {
      amt = invoice_noOrAmount;
      approval = typeof approval_code === 'string' ? approval_code : '';
    } else {
      inv = invoice_noOrAmount;
      approval = typeof approval_code === 'string' ? approval_code : '';
      amt = typeof amount === 'number' ? amount : 0;
    }
    const val = normalizeCurrency(Math.max(0, isNaN(amt) ? 0 : amt));
    persistClosing({
      ...currentClosing,
      card_network_entries: currentClosing.card_network_entries.map(e =>
        e.id === id ? { ...e, invoice_no: inv.trim() || e.invoice_no, approval_code: approval.trim() || undefined, amount: val } : e
      )
    });
  };

  const removeNetworkCard = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      card_network_entries: currentClosing.card_network_entries.filter(e => e.id !== id)
    });
  };

  // 4.6 ADCB 1 Card Table
  const addAdcb1Card = (amountOrInv: number | string, approvalOrAmt?: string | number, amountOptional?: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    let amt = 0;
    let approval = '';
    let inv = '';
    if (typeof amountOrInv === 'number') {
      amt = amountOrInv;
      approval = typeof approvalOrAmt === 'string' ? approvalOrAmt : '';
    } else {
      inv = amountOrInv;
      approval = typeof approvalOrAmt === 'string' ? approvalOrAmt : '';
      amt = typeof amountOptional === 'number' ? amountOptional : 0;
    }
    const val = normalizeCurrency(Math.max(0, isNaN(amt) ? 0 : amt));
    const entry: Adcb1CardEntry = {
      id: `adcb1-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      invoice_no: inv.trim() || undefined,
      approval_code: approval.trim() || undefined,
      amount: val
    };
    persistClosing({
      ...currentClosing,
      card_adcb1_entries: [...currentClosing.card_adcb1_entries, entry]
    });
  };

  const updateAdcb1Card = (id: string, invoice_noOrAmount: string | number, approval_code?: string | number, amount?: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    let inv = '';
    let approval = '';
    let amt = 0;
    if (typeof invoice_noOrAmount === 'number') {
      amt = invoice_noOrAmount;
      approval = typeof approval_code === 'string' ? approval_code : '';
    } else {
      inv = invoice_noOrAmount;
      approval = typeof approval_code === 'string' ? approval_code : '';
      amt = typeof amount === 'number' ? amount : 0;
    }
    const val = normalizeCurrency(Math.max(0, isNaN(amt) ? 0 : amt));
    persistClosing({
      ...currentClosing,
      card_adcb1_entries: currentClosing.card_adcb1_entries.map(e =>
        e.id === id ? { ...e, invoice_no: inv.trim() || e.invoice_no, approval_code: approval.trim() || undefined, amount: val } : e
      )
    });
  };

  const removeAdcb1Card = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      card_adcb1_entries: currentClosing.card_adcb1_entries.filter(e => e.id !== id)
    });
  };

  // 4.7 ADCB 2 Card Table
  const addAdcb2Card = (amountOrInv: number | string, approvalOrAmt?: string | number, amountOptional?: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    let amt = 0;
    let approval = '';
    let inv = '';
    if (typeof amountOrInv === 'number') {
      amt = amountOrInv;
      approval = typeof approvalOrAmt === 'string' ? approvalOrAmt : '';
    } else {
      inv = amountOrInv;
      approval = typeof approvalOrAmt === 'string' ? approvalOrAmt : '';
      amt = typeof amountOptional === 'number' ? amountOptional : 0;
    }
    const val = normalizeCurrency(Math.max(0, isNaN(amt) ? 0 : amt));
    const entry: Adcb2CardEntry = {
      id: `adcb2-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      invoice_no: inv.trim() || undefined,
      approval_code: approval.trim() || undefined,
      amount: val
    };
    persistClosing({
      ...currentClosing,
      card_adcb2_entries: [...currentClosing.card_adcb2_entries, entry]
    });
  };

  const updateAdcb2Card = (id: string, invoice_noOrAmount: string | number, approval_code?: string | number, amount?: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    let inv = '';
    let approval = '';
    let amt = 0;
    if (typeof invoice_noOrAmount === 'number') {
      amt = invoice_noOrAmount;
      approval = typeof approval_code === 'string' ? approval_code : '';
    } else {
      inv = invoice_noOrAmount;
      approval = typeof approval_code === 'string' ? approval_code : '';
      amt = typeof amount === 'number' ? amount : 0;
    }
    const val = normalizeCurrency(Math.max(0, isNaN(amt) ? 0 : amt));
    persistClosing({
      ...currentClosing,
      card_adcb2_entries: currentClosing.card_adcb2_entries.map(e =>
        e.id === id ? { ...e, invoice_no: inv.trim() || e.invoice_no, approval_code: approval.trim() || undefined, amount: val } : e
      )
    });
  };

  const removeAdcb2Card = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      card_adcb2_entries: currentClosing.card_adcb2_entries.filter(e => e.id !== id)
    });
  };

  // Cash Purchases by Cash / Bill Settlements (supports PURCHASE or RETURN)
  const addCashPurchase = (supplier: string, invoice_no: string, amount: number, type: 'PURCHASE' | 'RETURN' = 'PURCHASE', notes?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const entry: CashPurchaseEntry = {
      id: `pur-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: type || 'PURCHASE',
      supplier: supplier.trim() || 'Cash Purchase',
      invoice_no: invoice_no.trim() || 'N/A',
      amount: val,
      notes: notes?.trim()
    };
    storageService.addSavedSupplier(entry.supplier);
    setSavedSuppliers(storageService.getSavedSuppliers());
    persistClosing({
      ...currentClosing,
      purchases_entries: [...currentClosing.purchases_entries, entry]
    });
  };

  const updateCashPurchase = (id: string, supplier: string, invoice_no: string, amount: number, type: 'PURCHASE' | 'RETURN' = 'PURCHASE', notes?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const supp = supplier.trim() || 'Cash Purchase';
    storageService.addSavedSupplier(supp);
    setSavedSuppliers(storageService.getSavedSuppliers());
    persistClosing({
      ...currentClosing,
      purchases_entries: currentClosing.purchases_entries.map(e =>
        e.id === id ? { ...e, type: type || 'PURCHASE', supplier: supp, invoice_no: invoice_no.trim() || 'N/A', amount: val, notes: notes?.trim() } : e
      )
    });
  };

  const removeCashPurchase = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      purchases_entries: currentClosing.purchases_entries.filter(e => e.id !== id)
    });
  };

  // Other Expenses
  const addOtherExpense = (category: string, description: string, amount: number, car_details?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const entry: OtherExpenseEntry = {
      id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      category: category.trim() || 'Other Expense',
      description: description.trim() || 'Expense',
      amount: val,
      car_details: car_details?.trim()
    };
    persistClosing({
      ...currentClosing,
      other_expenses_entries: [...currentClosing.other_expenses_entries, entry]
    });
  };

  const updateOtherExpense = (id: string, category: string, description: string, amount: number, car_details?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    persistClosing({
      ...currentClosing,
      other_expenses_entries: currentClosing.other_expenses_entries.map(e =>
        e.id === id ? { ...e, category: category.trim() || 'Other Expense', description: description.trim() || 'Expense', amount: val, car_details: car_details?.trim() } : e
      )
    });
  };

  const removeOtherExpense = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      other_expenses_entries: currentClosing.other_expenses_entries.filter(e => e.id !== id)
    });
  };

  // Bank Transfer (Customer name, invoice number, amount, pending_entry_id, customer_bank, shop_bank, is_advance)
  const addBankTransfer = (
    customer: string,
    invoice_no: string,
    amount: number,
    pending_entry_id?: string,
    customer_bank?: string,
    shop_bank?: string,
    is_advance?: boolean
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const custName = customer.trim() || 'Customer';
    const invNo = (invoice_no || '').trim() || 'N/A';

    const entry: BankTransferEntry = {
      id: `bt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      customer: custName,
      invoice_no: invNo,
      amount: val,
      customer_bank: customer_bank?.trim(),
      shop_bank: shop_bank?.trim(),
      is_advance: !!is_advance
    };
    storageService.addSavedCustomer(entry.customer);
    setSavedCustomers(storageService.getSavedCustomers());

    // If linked to an open pending invoice, deduct the settled amount from pending customer entries
    let updatedPending = [...(currentClosing.pending_customer_entries || [])];
    if (pending_entry_id || (invNo !== 'N/A' && invNo.length > 0)) {
      let matchIdx = -1;
      if (pending_entry_id) {
        matchIdx = updatedPending.findIndex(p => p.id === pending_entry_id);
      }
      if (matchIdx === -1 && invNo !== 'N/A') {
        matchIdx = updatedPending.findIndex(
          p => (p.invoice_no || '').toLowerCase() === invNo.toLowerCase() &&
               (p.customer || '').toLowerCase() === custName.toLowerCase()
        );
      }
      if (matchIdx !== -1) {
        const item = updatedPending[matchIdx];
        if (val >= item.amount - 0.001) {
          updatedPending.splice(matchIdx, 1);
        } else {
          updatedPending[matchIdx] = {
            ...item,
            amount: normalizeCurrency(item.amount - val)
          };
        }
      }
    }

    // If is_advance is true, also record into Cash Advance Received entries
    let updatedAdvReceived = [...(currentClosing.cash_advance_received_entries || [])];
    if (is_advance) {
      const advEntry: CashAdvanceReceivedEntry = {
        id: `adv-rec-bt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        customer: custName,
        amount: val,
        serial_no: invNo !== 'N/A' ? `BT-${invNo}` : 'BT-Advance',
        customer_bank: customer_bank?.trim(),
        shop_bank: shop_bank?.trim(),
        date: currentDate
      };
      updatedAdvReceived.push(advEntry);
    }

    persistClosing({
      ...currentClosing,
      bank_transfer_entries: [...currentClosing.bank_transfer_entries, entry],
      cash_advance_received_entries: updatedAdvReceived,
      pending_customer_entries: updatedPending
    });
  };

  const updateBankTransfer = (id: string, customer: string, invoice_no: string, amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    const cust = customer.trim() || 'Customer';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      bank_transfer_entries: currentClosing.bank_transfer_entries.map(e =>
        e.id === id ? { ...e, customer: cust, invoice_no: invoice_no.trim() || 'N/A', amount: val } : e
      )
    });
  };

  const removeBankTransfer = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      bank_transfer_entries: currentClosing.bank_transfer_entries.filter(e => e.id !== id)
    });
  };

  // Pending Invoices Settled Table (Customer cash received against pending invoices)
  const addMultiplePendingSettled = (
    items: Array<{
      customer: string;
      invoice_no: string;
      salesman?: string;
      amount?: number;
      date?: string;
      pending_entry_id?: string;
      original_pending_amount?: number;
      notes?: string;
    }>
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked || !items.length) return;

    let updatedPendingCustomers = [...(currentClosing.pending_customer_entries || [])];
    const newSettledEntries: PendingSettledEntry[] = [];

    items.forEach(item => {
      const val = normalizeCurrency(Math.max(0, isNaN(item.amount || 0) ? 0 : (item.amount || 0)));
      if (val <= 0) return;

      const custName = item.customer.trim() || 'Customer';
      const invNo = item.invoice_no.trim() || 'N/A';

      const entry: PendingSettledEntry = {
        id: `set-pend-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        customer: custName,
        invoice_no: invNo,
        salesman: (item.salesman || '').trim(),
        amount: val,
        date: normalizeDateToISO(item.date, currentDate),
        pending_entry_id: item.pending_entry_id,
        original_pending_amount: item.original_pending_amount !== undefined ? normalizeCurrency(item.original_pending_amount) : val,
        notes: item.notes?.trim()
      };

      newSettledEntries.push(entry);
      storageService.addSavedCustomer(custName);

      // Deduct / cut settled invoice from updatedPendingCustomers
      let matchIdx = -1;
      if (item.pending_entry_id) {
        matchIdx = updatedPendingCustomers.findIndex(p => p.id === item.pending_entry_id);
      }
      if (matchIdx === -1 && invNo !== 'N/A' && invNo.length > 0) {
        matchIdx = updatedPendingCustomers.findIndex(
          p => (p.invoice_no || '').toLowerCase() === invNo.toLowerCase() &&
               (p.customer || '').toLowerCase() === custName.toLowerCase()
        );
        if (matchIdx === -1) {
          matchIdx = updatedPendingCustomers.findIndex(
            p => (p.invoice_no || '').toLowerCase() === invNo.toLowerCase()
          );
        }
      }
      if (matchIdx === -1 && custName !== 'Customer') {
        matchIdx = updatedPendingCustomers.findIndex(
          p => (p.customer || '').toLowerCase() === custName.toLowerCase()
        );
      }

      if (matchIdx !== -1) {
        const pendingItem = updatedPendingCustomers[matchIdx];
        const pendingAmt = pendingItem.amount;
        if (val >= pendingAmt - 0.001) {
          // Fully settled: cut / remove this invoice from pending customer table
          updatedPendingCustomers.splice(matchIdx, 1);
        } else {
          // Partially settled: reduce amount
          const remaining = normalizeCurrency(pendingAmt - val);
          updatedPendingCustomers[matchIdx] = {
            ...pendingItem,
            amount: remaining
          };
        }
      } else {
        // If invoice was from previous closing and not in today's pending list yet,
        // and was partially settled, add the remaining due balance to today's pending customers
        const origAmt = item.original_pending_amount !== undefined ? normalizeCurrency(item.original_pending_amount) : val;
        if (val < origAmt - 0.001) {
          const remaining = normalizeCurrency(origAmt - val);
          updatedPendingCustomers.push({
            id: item.pending_entry_id || `pending-${currentDate}-${Math.random().toString(36).substr(2, 6)}`,
            date: normalizeDateToISO(item.date, currentDate),
            invoice_no: invNo,
            customer: custName,
            salesman: (item.salesman || '').trim(),
            amount: remaining,
            notes: item.notes?.trim()
          });
        }
      }
    });

    if (newSettledEntries.length === 0) return;

    setSavedCustomers(storageService.getSavedCustomers());

    persistClosing({
      ...currentClosing,
      pending_settled_entries: [...(currentClosing.pending_settled_entries || []), ...newSettledEntries],
      pending_customer_entries: updatedPendingCustomers
    });
  };

  const addPendingSettled = (
    customer: string,
    invoice_no: string,
    salesman?: string,
    amount?: number,
    date?: string,
    pending_entry_id?: string,
    original_pending_amount?: number,
    notes?: string
  ) => {
    addMultiplePendingSettled([{
      customer,
      invoice_no,
      salesman,
      amount,
      date,
      pending_entry_id,
      original_pending_amount,
      notes
    }]);
  };

  const updatePendingSettled = (
    id: string,
    customer: string,
    invoice_no: string,
    salesman?: string,
    amount?: number,
    date?: string,
    pending_entry_id?: string,
    original_pending_amount?: number,
    notes?: string
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const oldEntry = (currentClosing.pending_settled_entries || []).find(e => e.id === id);
    if (!oldEntry) return;

    const val = normalizeCurrency(Math.max(0, isNaN(amount || 0) ? 0 : (amount || 0)));
    const cust = customer.trim() || 'Customer';
    const invNo = invoice_no.trim() || 'N/A';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());

    const delta = normalizeCurrency(val - oldEntry.amount); // positive if paid more, negative if paid less
    let updatedPendingCustomers = [...(currentClosing.pending_customer_entries || [])];

    if (delta !== 0) {
      let matchIdx = -1;
      const pid = pending_entry_id || oldEntry.pending_entry_id;
      if (pid) {
        matchIdx = updatedPendingCustomers.findIndex(p => p.id === pid);
      }
      if (matchIdx === -1 && invNo !== 'N/A') {
        matchIdx = updatedPendingCustomers.findIndex(
          p => (p.invoice_no || '').toLowerCase() === invNo.toLowerCase() &&
               (p.customer || '').toLowerCase() === cust.toLowerCase()
        );
      }

      if (matchIdx !== -1) {
        const item = updatedPendingCustomers[matchIdx];
        const newBalance = normalizeCurrency(item.amount - delta);
        if (newBalance <= 0.001) {
          updatedPendingCustomers.splice(matchIdx, 1);
        } else {
          updatedPendingCustomers[matchIdx] = {
            ...item,
            amount: newBalance
          };
        }
      } else if (delta < 0) {
        // Amount reduced, restore remainder to pending customers
        updatedPendingCustomers.push({
          id: pid || `pending-restored-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          date: normalizeDateToISO(date || oldEntry.date, currentDate),
          invoice_no: invNo,
          customer: cust,
          salesman: (salesman || '').trim(),
          amount: Math.abs(delta),
          notes: notes?.trim()
        });
      }
    }

    persistClosing({
      ...currentClosing,
      pending_settled_entries: (currentClosing.pending_settled_entries || []).map(e =>
        e.id === id ? {
          ...e,
          customer: cust,
          invoice_no: invNo,
          salesman: (salesman || '').trim(),
          amount: val,
          date: normalizeDateToISO(date || e.date, currentDate),
          pending_entry_id: pending_entry_id !== undefined ? pending_entry_id : e.pending_entry_id,
          original_pending_amount: original_pending_amount !== undefined ? normalizeCurrency(original_pending_amount) : e.original_pending_amount,
          notes: notes !== undefined ? notes?.trim() : e.notes
        } : e
      ),
      pending_customer_entries: updatedPendingCustomers
    });
  };

  const removePendingSettled = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const target = (currentClosing.pending_settled_entries || []).find(e => e.id === id);
    if (!target) return;

    let updatedPendingCustomers = [...(currentClosing.pending_customer_entries || [])];

    // Find if the pending invoice still exists in pending_customer_entries (e.g. was partially settled)
    let matchIdx = -1;
    if (target.pending_entry_id) {
      matchIdx = updatedPendingCustomers.findIndex(p => p.id === target.pending_entry_id);
    }
    if (matchIdx === -1 && target.invoice_no && target.invoice_no !== 'N/A') {
      matchIdx = updatedPendingCustomers.findIndex(
        p => (p.invoice_no || '').toLowerCase() === (target.invoice_no || '').toLowerCase() &&
             (p.customer || '').toLowerCase() === (target.customer || '').toLowerCase()
      );
      if (matchIdx === -1) {
        matchIdx = updatedPendingCustomers.findIndex(
          p => (p.invoice_no || '').toLowerCase() === (target.invoice_no || '').toLowerCase()
        );
      }
    }
    if (matchIdx === -1 && target.customer && target.customer !== 'Customer') {
      matchIdx = updatedPendingCustomers.findIndex(
        p => (p.customer || '').toLowerCase() === (target.customer || '').toLowerCase()
      );
    }

    if (matchIdx !== -1) {
      // It exists (was partially settled): add back the deleted settlement amount to the pending balance
      const item = updatedPendingCustomers[matchIdx];
      updatedPendingCustomers[matchIdx] = {
        ...item,
        amount: normalizeCurrency(item.amount + target.amount)
      };
    } else {
      // It was fully settled and cut: restore the invoice back as an open pending customer entry!
      let originalDate = normalizeDateToISO(target.date, currentDate);
      let originalSalesman = target.salesman || '';
      let originalNotes = target.notes;

      for (const c of closings) {
        const found = (c.pending_customer_entries || []).find(
          p => p.id === target.pending_entry_id || (p.invoice_no === target.invoice_no && (p.customer || '').toLowerCase() === (target.customer || '').toLowerCase())
        );
        if (found) {
          originalDate = normalizeDateToISO(found.date, originalDate);
          originalSalesman = found.salesman || originalSalesman;
          originalNotes = found.notes || originalNotes;
          break;
        }
      }

      const restoredEntry: PendingCustomerEntry = {
        id: target.pending_entry_id || `pending-restored-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        date: originalDate,
        invoice_no: target.invoice_no || 'N/A',
        customer: target.customer,
        salesman: originalSalesman,
        amount: normalizeCurrency(target.original_pending_amount || target.amount),
        notes: originalNotes || undefined
      };
      updatedPendingCustomers.push(restoredEntry);
    }

    persistClosing({
      ...currentClosing,
      pending_settled_entries: (currentClosing.pending_settled_entries || []).filter(e => e.id !== id),
      pending_customer_entries: updatedPendingCustomers
    });
  };

  // 4.8 Cash Counting
  const setNoteQuantity = (denomKey: keyof NoteQuantities, qty: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const safeQty = Math.max(0, Math.floor(isNaN(qty) ? 0 : qty));
    persistClosing({
      ...currentClosing,
      [denomKey]: safeQty
    });
  };

  const adjustNoteQuantity = (denomKey: keyof NoteQuantities, delta: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const curr = (currentClosing[denomKey] as number) || 0;
    setNoteQuantity(denomKey, Math.max(0, curr + delta));
  };

  const setCoinsTotal = (amount: number) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount) ? 0 : amount));
    persistClosing({
      ...currentClosing,
      coins_total: val
    });
  };

  const clearCashCount = () => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      aed_1000_qty: 0,
      aed_500_qty: 0,
      aed_200_qty: 0,
      aed_100_qty: 0,
      aed_50_qty: 0,
      aed_20_qty: 0,
      aed_10_qty: 0,
      aed_5_qty: 0,
      coins_total: 0
    });
  };

  // Pending Amount Customers Table
  const addPendingCustomer = (date: string, invoice_no: string, customer: string, salesman?: string, amount?: number, notes?: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount || 0) ? 0 : (amount || 0)));
    const entry: PendingCustomerEntry = {
      id: `pending-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      date: normalizeDateToISO(date, currentDate),
      invoice_no: invoice_no.trim() || 'N/A',
      customer: customer.trim() || 'Customer',
      salesman: (salesman || '').trim(),
      amount: val,
      notes: notes?.trim()
    };
    storageService.addSavedCustomer(entry.customer);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      pending_customer_entries: [...currentClosing.pending_customer_entries, entry]
    });
  };

  const removePendingCustomer = (id: string) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    persistClosing({
      ...currentClosing,
      pending_customer_entries: currentClosing.pending_customer_entries.filter(e => e.id !== id)
    });
  };

  const updatePendingCustomer = (
    id: string,
    date: string,
    invoice_no: string,
    customer: string,
    salesman?: string,
    amount?: number,
    notes?: string
  ) => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked) return;
    const val = normalizeCurrency(Math.max(0, isNaN(amount || 0) ? 0 : (amount || 0)));
    const cust = customer.trim() || 'Customer';
    storageService.addSavedCustomer(cust);
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      pending_customer_entries: currentClosing.pending_customer_entries.map(e =>
        e.id === id ? {
          ...e,
          date: normalizeDateToISO(date || e.date, currentDate),
          invoice_no: invoice_no.trim() || 'N/A',
          customer: cust,
          salesman: (salesman || '').trim(),
          amount: val,
          notes: notes?.trim()
        } : e
      )
    });
  };

  const importPendingCustomers = (entries: Array<{ date: string; invoice_no: string; customer: string; salesman?: string; amount: number; notes?: string }>): number => {
    if (currentClosing.status === 'CLOSED' || currentClosing.is_temporarily_locked || !entries.length) return 0;
    const newItems: PendingCustomerEntry[] = entries.map(item => {
      const cust = item.customer.trim() || 'Customer';
      storageService.addSavedCustomer(cust);
      return {
        id: `pending-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        date: normalizeDateToISO(item.date, currentDate),
        invoice_no: item.invoice_no.trim() || 'N/A',
        customer: cust,
        salesman: (item.salesman || '').trim(),
        amount: normalizeCurrency(Math.max(0, isNaN(item.amount) ? 0 : item.amount)),
        notes: item.notes?.trim()
      };
    });
    setSavedCustomers(storageService.getSavedCustomers());
    persistClosing({
      ...currentClosing,
      pending_customer_entries: [...currentClosing.pending_customer_entries, ...newItems]
    });
    return newItems.length;
  };

  // Close Day
  const closeDay = (): { success: boolean; message: string } => {
    if (currentClosing.status === 'CLOSED') {
      return { success: false, message: 'This day is already closed.' };
    }
    const closed = {
      ...currentClosing,
      status: 'CLOSED' as const,
      closed_at: new Date().toISOString(),
      closed_by: selectedBranch.name
    };
    persistClosing(closed);
    return {
      success: true,
      message: `Day ${closed.date} closed successfully. Status: ${closed.financial_status} (${closed.variation >= 0 ? '+' : ''}${closed.variation.toFixed(2)} AED).`
    };
  };

  // User Authentication Handlers
  const login = async (username: string, password: string) => {
    const res = await authService.login(username, password);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      setUsers(authService.getUsers());
      return { success: true };
    }
    return { success: false, error: res.error || 'Invalid credentials' };
  };

  const logout = () => {
    authService.logout();
    setCurrentUser(null);
  };

  const addUser = async (params: {
    username: string;
    name: string;
    password: string;
    role: UserRole;
    branch_id?: string;
  }) => {
    const res = await authService.addUser(params);
    if (res.success) {
      setUsers(authService.getUsers());
    }
    return res;
  };

  const updateUser = async (id: string, updates: Partial<UserAccount>) => {
    const res = await authService.updateUser(id, updates);
    if (res.success) {
      setUsers(authService.getUsers());
      const cur = authService.getCurrentUser();
      setCurrentUser(cur);
    }
    return res;
  };

  const deleteUser = async (id: string) => {
    const res = await authService.deleteUser(id);
    if (res.success) {
      setUsers(authService.getUsers());
      setCurrentUser(authService.getCurrentUser());
    }
    return res;
  };

  // Salesmen Management
  const addSalesman = async (name: string, branchId?: string) => {
    if (!name || !name.trim()) return { success: false, message: 'Salesman name is required.' };
    storageService.addSalesman(name.trim(), branchId);
    setSalesmen(storageService.getSalesmen());
    return { success: true, message: `Salesman "${name.trim()}" added successfully.` };
  };

  const updateSalesman = async (id: string, updates: Partial<Salesman>) => {
    storageService.updateSalesman(id, updates);
    setSalesmen(storageService.getSalesmen());
    return { success: true, message: 'Salesman updated successfully.' };
  };

  const deleteSalesman = async (id: string) => {
    storageService.deleteSalesman(id);
    setSalesmen(storageService.getSalesmen());
    return { success: true, message: 'Salesman removed successfully.' };
  };

  // Branch & Entity Management
  const updateBranch = (id: string, updates: Partial<Branch>) => {
    storageService.updateBranch(id, updates);
    setBranchesState(storageService.getBranches());
  };

  const addBranch = (branch: Omit<Branch, 'id'> & { id?: string }) => {
    storageService.addBranch(branch);
    setBranchesState(storageService.getBranches());
  };

  const saveCustomer = (name: string) => {
    storageService.addSavedCustomer(name);
    setSavedCustomers(storageService.getSavedCustomers());
  };

  const saveSupplier = (name: string) => {
    storageService.addSavedSupplier(name);
    setSavedSuppliers(storageService.getSavedSuppliers());
  };

  // Cloud Sync Handler
  const syncWithCloud = async () => {
    setCloudStatus('syncing');
    try {
      const storageRes = await storageService.syncAllWithCloud();
      const updatedUsers = await authService.syncUsersWithCloud();
      setUsers(updatedUsers);
      refreshData();
      setCloudStatus('connected');
      return {
        success: true,
        message: storageRes.message || 'Synced successfully with Cloud Firestore!'
      };
    } catch (e: any) {
      setCloudStatus('error');
      return {
        success: false,
        message: e?.message || 'Failed to sync with Cloud Firestore.'
      };
    }
  };

  // Real-time Cloud Live Sync & 100 MB IndexedDB Hydration (Automatic across all devices)
  useEffect(() => {
    // 0. Hydrate offline 100 MB IndexedDB vault into memory/localStorage
    storageService.hydrateFromIndexedDB().then(() => {
      refreshData();
    }).catch(() => {});

    // 1. Initial sync: pull existing cloud data and upload any pending local closings
    syncWithCloud().catch(err => console.warn('Initial cloud sync error:', err));

    // 2. Real-time Live Listener for Daily Statements
    const unsubClosings = subscribeToCloudClosings(
      cloudClosings => {
        if (cloudClosings && cloudClosings.length > 0) {
          const localClosings = storageService.getClosings();
          const mergedMap = new Map<string, DailyClosing>();

          localClosings.forEach(c => mergedMap.set(`${c.date}_${c.branch_id}`, c));
          cloudClosings.forEach(c => {
            const key = `${c.date}_${c.branch_id}`;
            const local = mergedMap.get(key);
            if (!local || (c.updated_at && c.updated_at >= (local.updated_at || ''))) {
              mergedMap.set(key, c);
            }
          });

          const merged = Array.from(mergedMap.values());
          storageService.saveClosings(merged);
          setClosingsState(merged);

          // Live update current closing draft
          const current = storageService.getOrCreateDraftClosing(currentDate, selectedBranchId);
          setCurrentClosing(current);
          setCloudStatus('connected');
        }
      },
      error => {
        console.warn('Real-time listener notice:', error);
        if (error?.message?.includes('permission')) {
          setCloudStatus('error');
        }
      }
    );

    // 3. Real-time Live Listener for User Accounts
    const unsubUsers = subscribeToCloudUsers(cloudUsers => {
      if (cloudUsers && cloudUsers.length > 0) {
        setUsers(cloudUsers);
      }
    });

    // 4. Real-time Live Listener for Branches
    const unsubBranches = subscribeToCloudBranches(cloudBranches => {
      if (cloudBranches && cloudBranches.length > 0) {
        storageService.saveBranchesLocally(cloudBranches);
        setBranchesState(cloudBranches);
      }
    });

    // 5. Real-time Live Listener for Salesmen
    const unsubSalesmen = subscribeToCloudSalesmen(cloudSalesmen => {
      if (cloudSalesmen && cloudSalesmen.length > 0) {
        storageService.saveSalesmenLocally(cloudSalesmen);
        setSalesmen(cloudSalesmen);
      }
    });

    // 6. Real-time Live Listener for Quick Expenses
    const unsubQuickExpenses = subscribeToCloudQuickExpenses(cloudTiles => {
      if (cloudTiles && cloudTiles.length > 0) {
        storageService.saveQuickExpenseTilesLocally(cloudTiles);
        setQuickExpenseTiles(cloudTiles);
      }
    });

    // 7. Real-time Live Listener for Customer Directory & Inactive Status Guard
    const unsubCustomers = subscribeToCloudCustomers(cloudData => {
      if (cloudData) {
        storageService.saveCustomersLocally(cloudData.savedCustomers, cloudData.inactiveCustomers);
        setSavedCustomers(cloudData.savedCustomers);
      }
    });

    // 8. Real-time Live Listener for Suppliers
    const unsubSuppliers = subscribeToCloudSuppliers(cloudSuppliers => {
      if (cloudSuppliers && cloudSuppliers.length > 0) {
        storageService.saveSuppliersLocally(cloudSuppliers);
        setSavedSuppliers(cloudSuppliers);
      }
    });

    // 9. Real-time Live Listener for Settings
    const unsubSettings = subscribeToCloudSettings(cloudSettings => {
      if (cloudSettings) {
        storageService.saveSettingsLocally(cloudSettings);
        setSettingsState(cloudSettings);
      }
    });

    return () => {
      unsubClosings();
      unsubUsers();
      unsubBranches();
      unsubSalesmen();
      unsubQuickExpenses();
      unsubCustomers();
      unsubSuppliers();
      unsubSettings();
    };
  }, [currentDate, selectedBranchId]);

  // Reopen Day (Admin authorized, reason required - PIN removed)
  const reopenDay = (reasonOrPin?: string, reasonArg?: string): { success: boolean; message: string } => {
    const reason = reasonArg || reasonOrPin || 'Reopened by Administrator';
    if (!isAdmin) {
      return { success: false, message: 'Administrator privileges are required to reopen a closed day.' };
    }
    if (!reason || reason.trim().length < 3) {
      return { success: false, message: 'A reason of at least 3 characters is required to reopen.' };
    }
    const reopened = {
      ...currentClosing,
      status: 'OPEN' as const,
      reopened_at: new Date().toISOString(),
      reopened_by: currentUser ? `${currentUser.name} (${currentUser.role})` : selectedBranch.name,
      reopen_reason: reason.trim()
    };
    persistClosing(reopened);
    return { success: true, message: `Day ${currentClosing.date} reopened successfully.` };
  };

  // Unlock Day For Editing (Password authorized)
  const unlockDayForEditing = (passwordOrPin?: string): { success: boolean; message: string } => {
    if (passwordOrPin && !authService.verifyPassword(passwordOrPin)) {
      return { success: false, message: 'Incorrect password.' };
    }
    if (!isAdmin && (!passwordOrPin || !authService.verifyAdminPassword(passwordOrPin))) {
      return { success: false, message: 'Administrator privileges are required to unlock statements for editing.' };
    }
    const unlocked = {
      ...currentClosing,
      status: 'OPEN' as const,
      reopened_at: new Date().toISOString(),
      reopened_by: currentUser ? `${currentUser.name} (${currentUser.role})` : selectedBranch.name,
      reopen_reason: 'Unlocked for editing by Administrator'
    };
    persistClosing(unlocked);
    return { success: true, message: `Day ${currentClosing.date} unlocked for editing.` };
  };

  // High Security: Clear all system data (Admin only)
  const clearAllSystemData = async (password: string, confirmationText: string): Promise<{ success: boolean; message: string }> => {
    if (!isAdmin) {
      return { success: false, message: 'Only an Administrator can clear all system data.' };
    }
    if (!authService.verifyAdminPassword(password)) {
      return { success: false, message: 'Incorrect Administrator password.' };
    }
    if (confirmationText.trim() !== 'CLEAR ALL MAXWIN DATA') {
      return { success: false, message: 'Confirmation phrase does not match. Please type "CLEAR ALL MAXWIN DATA" exactly.' };
    }

    // Auto-create safety backup download first
    try {
      const backup = storageService.createBackup();
      const jsonStr = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Maxwin_SAFETY_BACKUP_BEFORE_CLEAR_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.warn('Safety backup auto-download before clear failed:', e);
    }

    const res = await storageService.clearAllData(true);
    setUsers(authService.getUsers());
    setCurrentUser(authService.getCurrentUser());
    setSessionConflict(null);
    setIsClosingWizardOpen(false);
    setSelectedBranchIdState(storageService.getActiveBranchId());
    refreshData();
    return res;
  };

  // High Security: Delete a single day closing from history with all data (Admin only)
  const deleteClosingDay = async (
    closingId: string,
    password: string,
    confirmationText: string
  ): Promise<{ success: boolean; message: string; safetyBackupKey?: string }> => {
    if (!isAdmin) {
      return { success: false, message: 'Administrator privileges are required to permanently delete a closing record.' };
    }
    if (!authService.verifyAdminPassword(password)) {
      return { success: false, message: 'Incorrect Administrator password.' };
    }

    const targetClosing = closings.find(c => c.id === closingId);
    if (!targetClosing) {
      return { success: false, message: 'Closing statement record not found.' };
    }

    const expectedPhrase = `DELETE ${targetClosing.date}`;
    const cleanConfirm = confirmationText.trim().toUpperCase();
    if (cleanConfirm !== expectedPhrase && cleanConfirm !== 'DELETE') {
      return {
        success: false,
        message: `Confirmation phrase does not match. Please type "${expectedPhrase}" exactly.`
      };
    }

    // Call storage service deletion with safety backup
    const res = storageService.deleteClosing(closingId);
    if (!res.success) {
      return res;
    }

    // Update in-memory closings list immediately
    setClosingsState(prev => prev.filter(c => c.id !== closingId));

    // If currently active statement in view is the deleted one, refresh statement
    if (
      currentClosing.id === closingId ||
      (currentClosing.date === targetClosing.date && currentClosing.branch_id === targetClosing.branch_id)
    ) {
      refreshData();
    }

    return res;
  };

  // Authorized Opening Cash Modification
  const setOpeningCashWithAuthorization = (amount: number, reason?: string): { success: boolean; message: string } => {
    if (!isAdmin) {
      return { success: false, message: 'Administrator authorization required to modify opening cash.' };
    }
    setOpeningCash(amount);
    return { success: true, message: 'Opening cash updated successfully.' };
  };

  // PIN
  const verifyPin = (inputPin: string): boolean => {
    return storageService.verifyPin(inputPin) || storageService.verifyBranchPin(selectedBranchId, inputPin);
  };

  const changePin = (oldPin: string, newPin: string): { success: boolean; message: string } => {
    if (!verifyPin(oldPin)) {
      return { success: false, message: 'Current PIN is incorrect.' };
    }
    if (!newPin || newPin.length < 4) {
      return { success: false, message: 'New PIN must be at least 4 digits.' };
    }
    storageService.setPin(newPin);
    setSettingsState(storageService.getSettings());
    return { success: true, message: 'PIN updated successfully.' };
  };

  const verifyBranchPin = (branchId: string, inputPin: string): boolean => {
    return storageService.verifyBranchPin(branchId, inputPin);
  };

  const changeBranchPin = (branchId: string, oldPin: string, newPin: string): { success: boolean; message: string } => {
    if (!verifyBranchPin(branchId, oldPin)) {
      return { success: false, message: 'Current PIN is incorrect.' };
    }
    if (!newPin || newPin.trim().length < 4) {
      return { success: false, message: 'New PIN must be at least 4 digits.' };
    }
    storageService.setBranchPin(branchId, newPin.trim());
    setBranchesState(storageService.getBranches());
    return { success: true, message: 'Branch PIN updated successfully.' };
  };

  const saveSettings = (newSettings: AppSettings) => {
    storageService.saveSettings(newSettings);
    setSettingsState(newSettings);
  };

  const restoreFromBackup = (backupData: any) => {
    const res = storageService.restoreBackup(backupData);
    if (res.success) {
      refreshData();
    }
    return res;
  };

  return (
    <AppContext.Provider
      value={{
        currentDate,
        selectedBranchId,
        selectedBranch,
        branches,
        currentClosing,
        closings,
        settings,
        lastSaved,
        savedCustomers,
        savedSuppliers,
        savedSalesmen,
        setCurrentDate,
        setSelectedBranchId,
        setOpeningCash,
        setNetSales,
        setCashSales,
        setVatAmount,
        setCashTransfer,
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
        addNetworkCard,
        updateNetworkCard,
        removeNetworkCard,
        addAdcb1Card,
        updateAdcb1Card,
        removeAdcb1Card,
        addAdcb2Card,
        updateAdcb2Card,
        removeAdcb2Card,
        addCashPurchase,
        updateCashPurchase,
        removeCashPurchase,
        addOtherExpense,
        updateOtherExpense,
        removeOtherExpense,
        addBankTransfer,
        updateBankTransfer,
        removeBankTransfer,
        addPendingSettled,
        addMultiplePendingSettled,
        updatePendingSettled,
        removePendingSettled,
        setNoteQuantity,
        adjustNoteQuantity,
        setCoinsTotal,
        clearCashCount,
        addPendingCustomer,
        updatePendingCustomer,
        removePendingCustomer,
        importPendingCustomers,
        isStatementStarted,
        isDayTemporarilyLocked,
        isClosingWizardOpen,
        openClosingWizard,
        closeClosingWizard,
        isStartClosingModalOpen,
        openStartClosingModal,
        closeStartClosingModal,
        isResumeClosingModalOpen,
        openResumeClosingModal,
        closeResumeClosingModal,
        handleStartClosingClick,
        startSalesClosing,
        setWizardStep,
        lockDayTemporarily,
        resumeSalesClosing,
        clearAllSystemData,
        deleteClosingDay,
        closeDay,
        reopenDay,
        unlockDayForEditing,
        setOpeningCashWithAuthorization,
        currentUser,
        users,
        isAdmin,
        login,
        logout,
        addUser,
        updateUser,
        deleteUser,
        salesmen,
        addSalesman,
        updateSalesman,
        deleteSalesman,
        updateBranch,
        addBranch,
        saveCustomer,
        saveSupplier,
        cloudStatus,
        isCloudActive,
        syncWithCloud,
        verifyPin,
        changePin,
        verifyBranchPin,
        changeBranchPin,
        saveSettings,
        restoreFromBackup,
        refreshData,
        setCustomerInactive,
        isCustomerActive,
        getCustomersWithStatus,
        sessionConflict,
        takeOverSession,
        quickExpenseTiles,
        addQuickExpenseTile,
        deleteQuickExpenseTile,
        uaeHolidays,
        isCurrentDateHoliday,
        markDateAsHoliday,
        unmarkHoliday
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
