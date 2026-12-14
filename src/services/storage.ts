import {
  AppSettings,
  AppBackup,
  Branch,
  DailyClosing,
  NoteQuantities,
  Salesman,
  SessionHeartbeat,
  QuickExpenseTile,
  UAEHoliday
} from '../types';
import {
  recalculateDailyStatement,
  calculateVatAndCashSales,
  normalizeCurrency,
  toFils
} from './calculationEngine';
import { normalizeDateToISO } from '../utils/date';
import {
  saveClosingToCloud,
  getClosingsFromCloud,
  saveSettingsToCloud,
  getSettingsFromCloud,
  saveBranchesToCloud,
  getBranchesFromCloud,
  saveSalesmenToCloud,
  getSalesmenFromCloud,
  saveQuickExpensesToCloud,
  getQuickExpensesFromCloud,
  saveCustomersToCloud,
  getCustomersFromCloud,
  saveSuppliersToCloud,
  getSuppliersFromCloud,
  saveUsersToCloud,
  clearAllCloudData,
  deleteClosingFromCloud,
  isCloudConfigured
} from './firebase';
import { authService } from './authService';
import {
  STORAGE_QUOTA_LIMIT_BYTES,
  idbSetItem,
  idbRemoveItem,
  idbGetAllEntries,
  idbClearAll,
  getIndexedDbUsedBytes
} from './indexedDbStorage';

const STORAGE_KEYS = {
  CLOSINGS: 'maxwin_sales_closings_v2',
  SETTINGS: 'maxwin_sales_settings_v2',
  BRANCHES: 'maxwin_sales_branches_v2',
  ACTIVE_BRANCH: 'maxwin_active_branch_v2',
  SAVED_CUSTOMERS: 'maxwin_saved_customers',
  INACTIVE_CUSTOMERS: 'maxwin_inactive_customers',
  SAVED_SUPPLIERS: 'maxwin_saved_suppliers',
  SAVED_SALESMEN: 'maxwin_saved_salesmen',
  QUICK_EXPENSES: 'maxwin_quick_expenses_v1',
  UAE_HOLIDAYS: 'maxwin_uae_holidays_v1',
  SAFETY_BACKUP_PREFIX: 'maxwin_safety_backup_'
};

export const DEFAULT_QUICK_EXPENSES: QuickExpenseTile[] = [
  { id: 'petrol', icon: 'Fuel', label: 'Petrol / Fuel', category: 'Vehicle Expense', defaultDescription: 'Petrol / Fuel' },
  { id: 'tea', icon: 'Coffee', label: 'Tea & Refreshments', category: 'Staff Refreshments', defaultDescription: 'Tea & Drinking Water' },
  { id: 'courier', icon: 'Package', label: 'Courier / Delivery', category: 'Courier & Delivery', defaultDescription: 'Courier / Cargo Charges' },
  { id: 'maintenance', icon: 'Wrench', label: 'Maintenance & Repairs', category: 'Maintenance & Repairs', defaultDescription: 'Equipment / Store Maintenance' },
  { id: 'cleaning', icon: 'Sparkles', label: 'Cleaning & Supplies', category: 'Cleaning & Supplies', defaultDescription: 'Cleaning Supplies & Consumables' },
  { id: 'stationery', icon: 'FileText', label: 'Stationery & Printing', category: 'Stationery & Office Supplies', defaultDescription: 'Office Stationery & Printing' }
];

export const DEFAULT_UAE_HOLIDAYS: UAEHoliday[] = [
  { date: '2026-01-01', name: "New Year's Day", type: 'PUBLIC_HOLIDAY' },
  { date: '2026-03-20', name: 'Eid Al Fitr (Day 1)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-03-21', name: 'Eid Al Fitr (Day 2)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-03-22', name: 'Eid Al Fitr (Day 3)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-05-26', name: 'Arafat Day', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-05-27', name: 'Eid Al Adha (Day 1)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-05-28', name: 'Eid Al Adha (Day 2)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-05-29', name: 'Eid Al Adha (Day 3)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-06-16', name: 'Islamic New Year', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-08-25', name: "Prophet's Birthday", type: 'PUBLIC_HOLIDAY' },
  { date: '2026-12-01', name: 'Commemoration Day', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-12-02', name: 'UAE National Day (Day 1)', type: 'PUBLIC_HOLIDAY' },
  { date: '2026-12-03', name: 'UAE National Day (Day 2)', type: 'PUBLIC_HOLIDAY' }
];

export const DEFAULT_BRANCHES: Branch[] = [
  {
    id: 'branch-a-m7',
    code: 'M7',
    name: 'A Branch M7',
    address: 'Industrial Area, Sharjah',
    phone: '+971 6 533 1234',
    is_default: true,
    is_active: true,
    pin: '1234'
  },
  {
    id: 'branch-b-m6',
    code: 'M6',
    name: 'B Branch M6',
    address: 'Industrial Area, Sharjah',
    phone: '+971 6 533 5678',
    is_default: false,
    is_active: true,
    pin: '1234'
  }
];

export const DEFAULT_SETTINGS: AppSettings = {
  business: {
    name: 'MAXWIN AUTO SPARE PARTS',
    pin: '1234', // System fallback PIN
    currency: 'AED',
    vat_rate: 5
  },
  appearance: 'system'
};

export const DEFAULT_SALESMEN: string[] = [];

export const DEFAULT_SALESMEN_OBJECTS: Salesman[] = [];

export const DEFAULT_CUSTOMERS: string[] = [];

export const DEFAULT_SUPPLIERS: string[] = [];

export const EXPENSE_CATEGORIES = [
  'Petrol Bike/Car',
  'Courier Charge',
  'Tea / Refreshment',
  'Discount',
  'Branch Transfer',
  'Workshop Balance',
  'Other Expense'
];

class StorageService {
  private memoryMirror = new Map<string, string>();
  private localStorageOverflowedKeys = new Set<string>();

  private isStorageAvailable(): boolean {
    return typeof localStorage !== 'undefined';
  }

  private safeGetItem(key: string): string | null {
    if (this.isStorageAvailable()) {
      try {
        const direct = localStorage.getItem(key);
        if (direct !== null) return direct;
      } catch {
        // Fallback to memoryMirror if localStorage fails
      }
    }
    if (this.localStorageOverflowedKeys.has(key)) {
      return this.memoryMirror.get(key) ?? null;
    }
    return null;
  }

  private safeSetItem(key: string, value: string): void {
    this.memoryMirror.set(key, value);
    // Mirror persistently to IndexedDB (100 MB+ browser capacity)
    idbSetItem(key, value).catch(() => {});

    if (this.isStorageAvailable()) {
      try {
        localStorage.setItem(key, value);
        this.localStorageOverflowedKeys.delete(key);
      } catch (err) {
        // Beyond ~5MB localStorage browser cap: keep safely in memoryMirror + IndexedDB
        this.localStorageOverflowedKeys.add(key);
        console.warn(`localStorage cap reached for ${key}; stored in 100 MB IndexedDB vault instead.`, err);
      }
    }
  }

  private safeRemoveItem(key: string): void {
    this.memoryMirror.delete(key);
    this.localStorageOverflowedKeys.delete(key);
    idbRemoveItem(key).catch(() => {});
    if (this.isStorageAvailable()) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Hydrates memoryMirror and localStorage from the 100 MB IndexedDB vault on startup.
   */
  async hydrateFromIndexedDB(): Promise<void> {
    const entries = await idbGetAllEntries();
    for (const [key, val] of Object.entries(entries)) {
      if (!key.startsWith('maxwin_')) continue;
      this.memoryMirror.set(key, val);
      if (this.isStorageAvailable()) {
        try {
          const existing = localStorage.getItem(key);
          if (existing === null) {
            localStorage.setItem(key, val);
          }
        } catch {
          this.localStorageOverflowedKeys.add(key);
        }
      }
    }
  }

  // --- Settings & PIN ---
  getSettings(): AppSettings {
    if (!this.isStorageAvailable()) return DEFAULT_SETTINGS;
    try {
      const data = this.safeGetItem(STORAGE_KEYS.SETTINGS);
      if (!data) {
        return DEFAULT_SETTINGS;
      }
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  saveSettingsLocally(settings: AppSettings): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  saveSettings(settings: AppSettings): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    if (isCloudConfigured()) {
      saveSettingsToCloud(settings).catch(e => console.warn('Cloud settings save failed:', e));
    }
  }

  getPin(): string {
    return this.getSettings().business.pin || '1234';
  }

  setPin(newPin: string): void {
    const settings = this.getSettings();
    settings.business.pin = newPin.trim();
    this.saveSettings(settings);
  }

  verifyPin(inputPin: string): boolean {
    return this.getPin() === (inputPin || '').trim();
  }

  getBranchPin(branchId: string): string {
    const branch = this.getBranches().find(b => b.id === branchId);
    if (branch && branch.pin) {
      return branch.pin;
    }
    return this.getPin();
  }

  setBranchPin(branchId: string, newPin: string): void {
    const branches = this.getBranches();
    const idx = branches.findIndex(b => b.id === branchId);
    if (idx !== -1) {
      branches[idx].pin = newPin.trim();
      this.saveBranches(branches);
    }
  }

  verifyBranchPin(branchId: string, inputPin: string): boolean {
    const clean = (inputPin || '').trim();
    if (!clean) return false;
    const branchPin = this.getBranchPin(branchId);
    return clean === branchPin || clean === this.getPin();
  }

  // --- Branches ---
  getBranches(): Branch[] {
    if (!this.isStorageAvailable()) return DEFAULT_BRANCHES;
    try {
      const data = this.safeGetItem(STORAGE_KEYS.BRANCHES);
      if (!data) {
        return DEFAULT_BRANCHES;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BRANCHES;
    } catch {
      return DEFAULT_BRANCHES;
    }
  }

  saveBranchesLocally(branches: Branch[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
  }

  saveBranches(branches: Branch[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));
    if (isCloudConfigured()) {
      saveBranchesToCloud(branches).catch(e => console.warn('Cloud branches save failed:', e));
    }
  }

  getActiveBranchId(): string {
    if (!this.isStorageAvailable()) return DEFAULT_BRANCHES[0].id;
    const stored = this.safeGetItem(STORAGE_KEYS.ACTIVE_BRANCH);
    const branches = this.getBranches();
    if (stored && branches.some(b => b.id === stored && b.is_active)) {
      return stored;
    }
    const def = branches.find(b => b.is_default && b.is_active) || branches[0];
    const id = def ? def.id : 'branch-a-m7';
    this.safeSetItem(STORAGE_KEYS.ACTIVE_BRANCH, id);
    return id;
  }

  setActiveBranchId(branchId: string): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.ACTIVE_BRANCH, branchId);
  }

  updateBranch(id: string, updates: Partial<Branch>): void {
    const branches = this.getBranches();
    const idx = branches.findIndex(b => b.id === id);
    if (idx !== -1) {
      branches[idx] = { ...branches[idx], ...updates };
      this.saveBranches(branches);
    }
  }

  addBranch(branch: Omit<Branch, 'id'> & { id?: string }): Branch {
    const branches = this.getBranches();
    const newBranch: Branch = {
      ...branch,
      id: branch.id || `branch-${Date.now()}`
    };
    branches.push(newBranch);
    this.saveBranches(branches);
    return newBranch;
  }

  sanitizeClosing(closing: DailyClosing): { sanitized: DailyClosing; changed: boolean } {
    let changed = false;
    const normDate = normalizeDateToISO(closing.date);
    let closingDate = closing.date;
    if (normDate && normDate !== closing.date) {
      closingDate = normDate;
      changed = true;
    }

    const sanitizedPendingCustomers = (closing.pending_customer_entries || []).map(p => {
      const npDate = normalizeDateToISO(p.date, closingDate);
      if (npDate && npDate !== p.date) {
        changed = true;
        return { ...p, date: npDate };
      }
      return p;
    });

    const sanitizedPendingSettled = (closing.pending_settled_entries || []).map(s => {
      const nsDate = normalizeDateToISO(s.date, closingDate);
      if (nsDate && nsDate !== s.date) {
        changed = true;
        return { ...s, date: nsDate };
      }
      return s;
    });

    return {
      sanitized: {
        ...closing,
        date: closingDate,
        pending_customer_entries: sanitizedPendingCustomers,
        pending_settled_entries: sanitizedPendingSettled
      },
      changed
    };
  }

  // --- Daily Closings ---
  getClosings(): DailyClosing[] {
    if (!this.isStorageAvailable()) return [];
    try {
      const data = this.safeGetItem(STORAGE_KEYS.CLOSINGS);
      if (!data) return [];
      const closings: DailyClosing[] = JSON.parse(data);
      if (!Array.isArray(closings)) return [];

      let anyChanged = false;
      const sanitizedClosings = closings.map(c => {
        const { sanitized, changed } = this.sanitizeClosing(c);
        if (changed) anyChanged = true;
        return sanitized;
      });

      if (anyChanged) {
        this.safeSetItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(sanitizedClosings));
      }

      return sanitizedClosings;
    } catch {
      return [];
    }
  }

  saveClosings(closings: DailyClosing[]): void {
    if (!this.isStorageAvailable()) return;
    const sanitized = closings.map(c => this.sanitizeClosing(c).sanitized);
    this.safeSetItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(sanitized));
  }

  getClosingByDateAndBranch(date: string, branchId: string): DailyClosing | undefined {
    return this.getClosings().find(c => c.date === date && c.branch_id === branchId);
  }

  hasExistingClosing(date: string, branchId: string): boolean {
    return !!this.getClosingByDateAndBranch(date, branchId);
  }

  /**
   * Opening Cash: Automatic [yesterday's closing cash]
   * Inherits previous day's closing_cash for the selected branch.
   * Prioritizes closed days, but falls back to latest previous recorded day so that
   * opening cash reflects yesterday even if yesterday was saved as draft.
   */
  getSuggestedOpeningCash(branchId: string, forDate: string): number {
    const closings = this.getClosings().filter(
      c => c.branch_id === branchId && c.date < forDate
    );

    if (closings.length === 0) {
      return 0;
    }

    // Sort descending by date
    closings.sort((a, b) => b.date.localeCompare(a.date));

    // Look for latest closed day
    const closed = closings.filter(c => c.status === 'CLOSED');
    if (closed.length > 0) {
      return closed[0].closing_cash;
    }

    // Fall back to the most recent previous day's closing cash or drawer total
    const latest = closings[0];
    return latest.closing_cash > 0 ? latest.closing_cash : (latest.drawer_cash_total || 0);
  }

  /**
   * Saves a daily closing record after running through the canonical statement calculator
   */
  saveDailyClosing(closing: DailyClosing): DailyClosing {
    const { sanitized } = this.sanitizeClosing(closing);
    const closings = this.getClosings();
    const updated = recalculateDailyStatement({
      ...sanitized,
      updated_at: new Date().toISOString()
    });

    const idx = closings.findIndex(
      c => c.id === updated.id || (c.date === updated.date && c.branch_id === updated.branch_id)
    );

    if (idx >= 0) {
      closings[idx] = updated;
    } else {
      closings.push(updated);
    }

    this.saveClosings(closings);
    if (isCloudConfigured()) {
      saveClosingToCloud(updated).catch(e => console.warn('Cloud closing save failed:', e));
    }
    return updated;
  }

  /**
   * Deletes a daily closing record permanently with automated safety backup snapshot
   * and Cloud Firestore deletion.
   */
  deleteClosing(closingId: string): { success: boolean; message: string; safetyBackupKey?: string } {
    if (!this.isStorageAvailable()) {
      return { success: false, message: 'Storage not available.' };
    }

    const closings = this.getClosings();
    const target = closings.find(c => c.id === closingId);
    if (!target) {
      return { success: false, message: 'Closing statement not found.' };
    }

    // Automated safety backup snapshot prior to deletion
    const safetyKey = this.createSafetyBackup();

    // Remove from local closings
    const updated = closings.filter(c => c.id !== closingId);
    this.saveClosings(updated);

    // Delete from Cloud Firestore
    if (isCloudConfigured()) {
      deleteClosingFromCloud(closingId).catch(err =>
        console.warn('Cloud closing deletion warning:', err)
      );
    }

    return {
      success: true,
      message: `Statement for ${target.date} deleted successfully. Safety snapshot preserved in ${safetyKey}.`,
      safetyBackupKey: safetyKey
    };
  }

  /**
   * Syncs all daily statements, settings, branches, salesmen, quick expenses, customers, and suppliers with Cloud Firestore.
   */
  async syncAllWithCloud(): Promise<{ closingsCount: number; success: boolean; message: string }> {
    if (!isCloudConfigured()) {
      return { success: false, closingsCount: 0, message: 'Cloud storage is not configured yet.' };
    }

    try {
      // 1. Closings
      const cloudClosings = await getClosingsFromCloud();
      const localClosings = this.getClosings();
      const mergedMap = new Map<string, DailyClosing>();

      localClosings.forEach(c => mergedMap.set(`${c.date}_${c.branch_id}`, c));
      cloudClosings.forEach(c => {
        const key = `${c.date}_${c.branch_id}`;
        const local = mergedMap.get(key);
        if (!local || (c.updated_at && c.updated_at > (local.updated_at || ''))) {
          mergedMap.set(key, c);
        }
      });

      const merged = Array.from(mergedMap.values());
      this.saveClosings(merged);

      // Ensure all local closings are uploaded to Cloud Firestore
      for (const local of localClosings) {
        const cloudMatch = cloudClosings.find(
          c => c.id === local.id || (c.date === local.date && c.branch_id === local.branch_id)
        );
        if (!cloudMatch || !cloudMatch.updated_at || (local.updated_at && local.updated_at > cloudMatch.updated_at)) {
          await saveClosingToCloud(local).catch(err => console.warn('Upload closing to cloud warning:', err));
        }
      }

      // 2. Settings (Cloud takes precedence on empty local)
      const cloudSettings = await getSettingsFromCloud();
      if (cloudSettings) {
        this.saveSettingsLocally(cloudSettings);
      } else {
        await saveSettingsToCloud(this.getSettings()).catch(() => {});
      }

      // 3. Branches (Cloud takes precedence on empty local)
      const cloudBranches = await getBranchesFromCloud();
      if (cloudBranches && cloudBranches.length > 0) {
        this.saveBranchesLocally(cloudBranches);
      } else {
        const localBranches = this.getBranches();
        if (localBranches.length > 0) {
          await saveBranchesToCloud(localBranches).catch(() => {});
        }
      }

      // 4. Salesmen (Sync and Auto-Seed from Real Closings ONLY if empty)
      const cloudSalesmen = await getSalesmenFromCloud();
      const localSalesmen = this.getSalesmen();

      if (cloudSalesmen && cloudSalesmen.length > 0) {
        this.saveSalesmenLocally(cloudSalesmen);
      } else if (localSalesmen.length > 0) {
        await saveSalesmenToCloud(localSalesmen).catch(() => {});
      } else {
        // Auto-seed salesmen from actual merged closings if both cloud and local are empty
        const salesmenNames = new Set<string>();
        merged.forEach(c => {
          (c.pending_customer_entries || []).forEach(p => p.salesman && salesmenNames.add(p.salesman.trim()));
          (c.pending_settled_entries || []).forEach(p => p.salesman && salesmenNames.add(p.salesman.trim()));
        });
        if (salesmenNames.size > 0) {
          const seeded: Salesman[] = Array.from(salesmenNames).filter(n => n && n !== 'NONE').map((name, i) => ({
            id: `salesman-seed-${i + 1}`,
            name,
            branch_id: 'all',
            is_active: true
          }));
          this.saveSalesmenLocally(seeded);
          await saveSalesmenToCloud(seeded).catch(() => {});
        }
      }

      // 5. Quick-Expense Tiles
      const cloudQuickExpenses = await getQuickExpensesFromCloud();
      const localQuickExpenses = this.getQuickExpenseTiles();
      const localHasOnlyDefaultQuickExpenses = JSON.stringify(localQuickExpenses) === JSON.stringify(DEFAULT_QUICK_EXPENSES);

      if (cloudQuickExpenses && cloudQuickExpenses.length > 0) {
        this.saveQuickExpenseTilesLocally(cloudQuickExpenses);
      } else if (!localHasOnlyDefaultQuickExpenses && localQuickExpenses.length > 0) {
        await saveQuickExpensesToCloud(localQuickExpenses).catch(() => {});
      } else {
        await saveQuickExpensesToCloud(DEFAULT_QUICK_EXPENSES).catch(() => {});
      }

      // 6. Customers & Active Status Guard
      const cloudCustomers = await getCustomersFromCloud();
      const localSavedCustomers = this.getSavedCustomers();
      const localInactiveCustomers = this.getInactiveCustomers();

      if (cloudCustomers && (cloudCustomers.savedCustomers.length > 0 || cloudCustomers.inactiveCustomers.length > 0)) {
        const mergedCustomers = Array.from(new Set([...cloudCustomers.savedCustomers, ...localSavedCustomers]));
        const mergedInactives = Array.from(new Set([...cloudCustomers.inactiveCustomers, ...localInactiveCustomers]));
        this.saveCustomersLocally(mergedCustomers, mergedInactives);
        if (mergedCustomers.length > cloudCustomers.savedCustomers.length || mergedInactives.length > cloudCustomers.inactiveCustomers.length) {
          await saveCustomersToCloud(mergedCustomers, mergedInactives).catch(() => {});
        }
      } else if (localSavedCustomers.length > 0 || localInactiveCustomers.length > 0) {
        await saveCustomersToCloud(localSavedCustomers, localInactiveCustomers).catch(() => {});
      } else {
        // Auto-seed customers from merged closings
        const custSet = new Set<string>();
        merged.forEach(c => {
          (c.pending_customer_entries || []).forEach(p => p.customer && custSet.add(p.customer.trim()));
          (c.pending_settled_entries || []).forEach(p => p.customer && custSet.add(p.customer.trim()));
          (c.cash_advance_received_entries || []).forEach(p => p.customer && custSet.add(p.customer.trim()));
          (c.cash_receipt_entries || []).forEach(p => p.customer && custSet.add(p.customer.trim()));
        });
        if (custSet.size > 0) {
          const seededCust = Array.from(custSet).filter(Boolean);
          this.saveCustomersLocally(seededCust, []);
          await saveCustomersToCloud(seededCust, []).catch(() => {});
        }
      }

      // 7. Suppliers (Sync and Auto-Seed from Real Closings ONLY if empty)
      const cloudSuppliers = await getSuppliersFromCloud();
      const localSuppliers = this.getSavedSuppliers();

      if (cloudSuppliers && cloudSuppliers.length > 0) {
        this.saveSuppliersLocally(cloudSuppliers);
      } else if (localSuppliers.length > 0) {
        await saveSuppliersToCloud(localSuppliers).catch(() => {});
      } else {
        const supSet = new Set<string>();
        merged.forEach(c => {
          (c.purchases_entries || []).forEach(p => p.supplier && supSet.add(p.supplier.trim()));
        });
        const seededSuppliers = Array.from(supSet).filter(Boolean);
        if (seededSuppliers.length > 0) {
          this.saveSuppliersLocally(seededSuppliers);
          await saveSuppliersToCloud(seededSuppliers).catch(() => {});
        }
      }

      return {
        success: true,
        closingsCount: merged.length,
        message: `Synced ${merged.length} daily statements and all business data with Cloud Firestore.`
      };
    } catch (e: any) {
      return {
        success: false,
        closingsCount: 0,
        message: e?.message || 'Error syncing with Cloud Firestore'
      };
    }
  }

  /**
   * Safe non-mutating preview or retrieval of closing for a given date and branch.
   * If a record already exists, returns it directly without mutating storage.
   * If NO record exists, returns a preview object with `is_started: false` WITHOUT saving to localStorage or Firestore.
   * This prevents ghost drafts and unintentional data mutation while browsing dates.
   */
  getOrCreateDraftClosing(date: string, branchId: string): DailyClosing {
    const existing = this.getClosingByDateAndBranch(date, branchId);
    if (existing) {
      return {
        ...existing,
        is_started: existing.is_started !== false
      };
    }

    // Previous day closings for previewing carry-forward logic
    const prevClosings = this.getClosings().filter(
      c => c.branch_id === branchId && c.date < date
    );
    prevClosings.sort((a, b) => b.date.localeCompare(a.date));
    const latestPrev = prevClosings[0];

    const suggestedOpeningCash = this.getSuggestedOpeningCash(branchId, date);

    // Forward pending customer entries from previous closing if any (preview only)
    const forwardedPendingCustomers = (latestPrev?.pending_customer_entries || []).map(p => ({
      ...p,
      id: `pending-${date}-${p.id.split('-').pop() || Math.random().toString(36).substr(2, 6)}`
    }));

    const emptyQuantities: NoteQuantities = {
      aed_1000_qty: 0,
      aed_500_qty: 0,
      aed_200_qty: 0,
      aed_100_qty: 0,
      aed_50_qty: 0,
      aed_20_qty: 0,
      aed_10_qty: 0,
      aed_5_qty: 0
    };

    const previewClosing: DailyClosing = {
      id: `closing-${branchId}-${date}`,
      date,
      branch_id: branchId,
      opening_cash: suggestedOpeningCash,
      cash_sales: 0,
      vat_amount: 0,
      net_sales: 0,
      cash_advance_received: 0,
      cash_receipts: 0,
      sub_total_2: suggestedOpeningCash,
      cash_advance_settled: 0,
      cash_transfer: 0,
      purchases: 0,
      other_expenses: 0,
      discount_total: 0,
      bank_transfer: 0,
      card_network_total: 0,
      card_adcb1_total: 0,
      card_adcb2_total: 0,
      card_payments_total: 0,
      closing_cash: 0,
      cash_settled_pending: 0,
      sub_total_1: 0,
      variation: -suggestedOpeningCash,
      financial_status: suggestedOpeningCash > 0 ? 'SHORT' : 'BALANCED',
      grand_total: 0,
      status: 'OPEN',
      ...emptyQuantities,
      notes_total: 0,
      coins_total: 0,
      drawer_cash_total: 0,
      cash_advance_received_entries: [],
      cash_advance_settled_entries: [],
      cash_receipt_entries: [],
      purchases_entries: [],
      other_expenses_entries: [],
      discount_entries: [],
      bank_transfer_entries: [],
      card_network_entries: [],
      card_adcb1_entries: [],
      card_adcb2_entries: [],
      pending_customer_entries: forwardedPendingCustomers,
      pending_settled_entries: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: null,
      closed_by: null,
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null,
      is_started: false,
      is_temporarily_locked: false
    };

    // Return preview without saving to localStorage or Cloud!
    return previewClosing;
  }

  /**
   * Officially starts sales closing for a date and branch.
   * Computes opening cash, forwards unsettled pending customers, sets is_started = true,
   * and saves the statement to localStorage and Cloud Firestore.
   */
  startClosingForDate(date: string, branchId: string, startedBy?: string): DailyClosing {
    const existing = this.getClosingByDateAndBranch(date, branchId);
    if (existing) {
      if (existing.is_started === false) {
        const updated = {
          ...existing,
          is_started: true,
          started_by: startedBy || 'Cashier',
          started_at: new Date().toISOString()
        };
        return this.saveDailyClosing(updated);
      }
      return existing;
    }

    const prevClosings = this.getClosings().filter(
      c => c.branch_id === branchId && c.date < date
    );
    prevClosings.sort((a, b) => b.date.localeCompare(a.date));
    const latestPrev = prevClosings[0];

    const suggestedOpeningCash = this.getSuggestedOpeningCash(branchId, date);

    const forwardedPendingCustomers = (latestPrev?.pending_customer_entries || []).map(p => ({
      ...p,
      id: `pending-${date}-${p.id.split('-').pop() || Math.random().toString(36).substr(2, 6)}`
    }));

    const emptyQuantities: NoteQuantities = {
      aed_1000_qty: 0,
      aed_500_qty: 0,
      aed_200_qty: 0,
      aed_100_qty: 0,
      aed_50_qty: 0,
      aed_20_qty: 0,
      aed_10_qty: 0,
      aed_5_qty: 0
    };

    const initialClosing: DailyClosing = {
      id: `closing-${branchId}-${date}`,
      date,
      branch_id: branchId,
      opening_cash: suggestedOpeningCash,
      cash_sales: 0,
      vat_amount: 0,
      net_sales: 0,
      cash_advance_received: 0,
      cash_receipts: 0,
      sub_total_2: suggestedOpeningCash,
      cash_advance_settled: 0,
      cash_transfer: 0,
      purchases: 0,
      other_expenses: 0,
      discount_total: 0,
      bank_transfer: 0,
      card_network_total: 0,
      card_adcb1_total: 0,
      card_adcb2_total: 0,
      card_payments_total: 0,
      closing_cash: 0,
      cash_settled_pending: 0,
      sub_total_1: 0,
      variation: -suggestedOpeningCash,
      financial_status: suggestedOpeningCash > 0 ? 'SHORT' : 'BALANCED',
      grand_total: 0,
      status: 'OPEN',
      ...emptyQuantities,
      notes_total: 0,
      coins_total: 0,
      drawer_cash_total: 0,
      cash_advance_received_entries: [],
      cash_advance_settled_entries: [],
      cash_receipt_entries: [],
      purchases_entries: [],
      other_expenses_entries: [],
      discount_entries: [],
      bank_transfer_entries: [],
      card_network_entries: [],
      card_adcb1_entries: [],
      card_adcb2_entries: [],
      pending_customer_entries: forwardedPendingCustomers,
      pending_settled_entries: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: null,
      closed_by: null,
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null,
      is_started: true,
      started_by: startedBy || 'Cashier',
      started_at: new Date().toISOString()
    };

    return this.saveDailyClosing(initialClosing);
  }


  // --- Saved Dropdowns (Customers, Suppliers, Salesmen) ---
  getSavedCustomers(): string[] {
    if (!this.isStorageAvailable()) return DEFAULT_CUSTOMERS;
    try {
      const data = this.safeGetItem(STORAGE_KEYS.SAVED_CUSTOMERS);
      const list = data ? JSON.parse(data) : DEFAULT_CUSTOMERS;
      // Deduplicate case-insensitively on read
      const seen = new Set<string>();
      const deduped: string[] = [];
      for (const c of list) {
        const clean = String(c || '').trim().replace(/\s+/g, ' ');
        const lower = clean.toLowerCase();
        if (clean && !seen.has(lower)) {
          seen.add(lower);
          deduped.push(clean);
        }
      }
      return deduped;
    } catch {
      return DEFAULT_CUSTOMERS;
    }
  }

  saveCustomersLocally(savedCustomers: string[], inactiveCustomers: string[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.SAVED_CUSTOMERS, JSON.stringify(savedCustomers));
    this.safeSetItem(STORAGE_KEYS.INACTIVE_CUSTOMERS, JSON.stringify(inactiveCustomers));
  }

  addSavedCustomer(name: string): void {
    if (!this.isStorageAvailable() || !name || !name.trim()) return;
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const list = this.getSavedCustomers();
    const exists = list.some(c => c.toLowerCase() === cleanName.toLowerCase());
    if (!exists) {
      list.push(cleanName);
      this.safeSetItem(STORAGE_KEYS.SAVED_CUSTOMERS, JSON.stringify(list));
      if (isCloudConfigured()) {
        saveCustomersToCloud(list, this.getInactiveCustomers()).catch(e => console.warn('Cloud customer save failed:', e));
      }
    }
  }

  // Feature 1: Customer Inactive Sync Guard
  getInactiveCustomers(): string[] {
    if (!this.isStorageAvailable()) return [];
    try {
      const data = this.safeGetItem(STORAGE_KEYS.INACTIVE_CUSTOMERS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  isCustomerActive(name: string): boolean {
    if (!name || !name.trim()) return true;
    const clean = name.trim().toLowerCase();
    const inactives = this.getInactiveCustomers();
    return !inactives.some(inName => inName.trim().toLowerCase() === clean);
  }

  setCustomerInactive(customerName: string, inactive: boolean): void {
    if (!this.isStorageAvailable() || !customerName) return;
    const clean = customerName.trim();
    const lower = clean.toLowerCase();
    const inactives = this.getInactiveCustomers().filter(n => n.trim().toLowerCase() !== lower);
    if (inactive) {
      inactives.push(clean);
    }
    this.safeSetItem(STORAGE_KEYS.INACTIVE_CUSTOMERS, JSON.stringify(inactives));
    if (isCloudConfigured()) {
      saveCustomersToCloud(this.getSavedCustomers(), inactives).catch(e => console.warn('Cloud customer status save failed:', e));
    }
  }

  getCustomersWithStatus(): Array<{ name: string; is_active: boolean }> {
    const customers = this.getSavedCustomers();
    const inactives = new Set(this.getInactiveCustomers().map(n => n.trim().toLowerCase()));
    return customers.map(name => ({
      name,
      is_active: !inactives.has(name.trim().toLowerCase())
    }));
  }

  // Feature 4: Deduplicated Supplier Name Registry
  getSavedSuppliers(): string[] {
    if (!this.isStorageAvailable()) return DEFAULT_SUPPLIERS;
    try {
      const data = this.safeGetItem(STORAGE_KEYS.SAVED_SUPPLIERS);
      const list = data ? JSON.parse(data) : DEFAULT_SUPPLIERS;
      const seen = new Set<string>();
      const deduped: string[] = [];
      for (const s of list) {
        const clean = String(s || '').trim().replace(/\s+/g, ' ');
        const lower = clean.toLowerCase();
        if (clean && !seen.has(lower)) {
          seen.add(lower);
          deduped.push(clean);
        }
      }
      return deduped;
    } catch {
      return DEFAULT_SUPPLIERS;
    }
  }

  saveSuppliersLocally(suppliers: string[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.SAVED_SUPPLIERS, JSON.stringify(suppliers));
  }

  addSavedSupplier(name: string): void {
    if (!this.isStorageAvailable() || !name || !name.trim()) return;
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const list = this.getSavedSuppliers();
    const exists = list.some(s => s.toLowerCase() === cleanName.toLowerCase());
    if (!exists) {
      list.push(cleanName);
      this.safeSetItem(STORAGE_KEYS.SAVED_SUPPLIERS, JSON.stringify(list));
      if (isCloudConfigured()) {
        saveSuppliersToCloud(list).catch(e => console.warn('Cloud supplier save failed:', e));
      }
    }
  }

  getSalesmen(): Salesman[] {
    if (!this.isStorageAvailable()) return [];
    try {
      const data = this.safeGetItem(STORAGE_KEYS.SAVED_SALESMEN);
      if (!data) {
        return [];
      }
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        if (parsed.length === 0) return [];
        if (typeof parsed[0] === 'string') {
          // Migrate legacy string array to Salesman[]
          const migrated: Salesman[] = parsed.map((name: string, idx: number) => ({
            id: `salesman-${idx + 1}`,
            name: name.trim(),
            branch_id: 'all',
            is_active: true
          }));
          this.saveSalesmenLocally(migrated);
          return migrated;
        }
        return parsed.map((item: any, idx: number) => ({
          id: item.id || `salesman-${idx + 1}`,
          name: String(item.name || '').trim(),
          branch_id: item.branch_id || 'all',
          is_active: item.is_active !== false,
          created_at: item.created_at
        }));
      }
      return [];
    } catch {
      return [];
    }
  }

  saveSalesmenLocally(salesmen: Salesman[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.SAVED_SALESMEN, JSON.stringify(salesmen));
  }

  saveSalesmen(salesmen: Salesman[]): void {
    this.saveSalesmenLocally(salesmen);
    if (isCloudConfigured()) {
      saveSalesmenToCloud(salesmen).catch(e => console.warn('Cloud salesmen save failed:', e));
    }
  }

  addSalesman(name: string, branchId?: string): Salesman {
    const list = this.getSalesmen();
    const cleanName = name.trim();
    const newSalesman: Salesman = {
      id: `salesman-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: cleanName,
      branch_id: branchId || 'all',
      is_active: true,
      created_at: new Date().toISOString()
    };
    list.push(newSalesman);
    this.saveSalesmen(list);
    return newSalesman;
  }

  updateSalesman(id: string, updates: Partial<Salesman>): void {
    const list = this.getSalesmen();
    const idx = list.findIndex(s => s.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...updates };
      this.saveSalesmen(list);
    }
  }

  deleteSalesman(id: string): void {
    const list = this.getSalesmen().filter(s => s.id !== id);
    this.saveSalesmen(list);
  }

  getSavedSalesmen(branchId?: string): string[] {
    const salesmen = this.getSalesmen();
    const active = salesmen.filter(s => s.is_active);
    if (branchId && branchId !== 'all') {
      const filtered = active.filter(s => !s.branch_id || s.branch_id === 'all' || s.branch_id === branchId);
      return filtered.length > 0 ? filtered.map(s => s.name) : active.map(s => s.name);
    }
    return active.map(s => s.name);
  }

  // --- Backup & Restore ---
  createBackup(): AppBackup {
    return {
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      appName: 'SALES CLOSING PRO',
      businessName: this.getSettings().business.name,
      settings: this.getSettings(),
      branches: this.getBranches(),
      dailyClosings: this.getClosings(),
      salesmen: this.getSalesmen()
    };
  }

  createSafetyBackup(): string {
    const backup = this.createBackup();
    const key = `${STORAGE_KEYS.SAFETY_BACKUP_PREFIX}${Date.now()}`;
    if (this.isStorageAvailable()) {
      localStorage.setItem(key, JSON.stringify(backup));
    }
    return key;
  }

  restoreBackup(backupData: any): { success: boolean; message: string; safetyBackupKey?: string } {
    if (!backupData || typeof backupData !== 'object') {
      return { success: false, message: 'Invalid backup file: corrupted content.' };
    }
    const safetyKey = this.createSafetyBackup();
    try {
      const closings = Array.isArray(backupData.dailyClosings) ? backupData.dailyClosings : [];
      const branches = Array.isArray(backupData.branches) ? backupData.branches : DEFAULT_BRANCHES;
      const settings = backupData.settings ? { ...DEFAULT_SETTINGS, ...backupData.settings } : this.getSettings();

      this.saveSettings(settings);
      this.saveBranches(branches);
      this.saveClosings(closings);
      if (Array.isArray(backupData.salesmen)) {
        this.saveSalesmen(backupData.salesmen);
      }

      // Permanently sync all restored closings to Cloud Firestore
      if (isCloudConfigured() && closings.length > 0) {
        for (const c of closings) {
          saveClosingToCloud(c).catch(e => console.warn('Cloud restore sync failed for closing:', c.id, e));
        }
      }

      return {
        success: true,
        message: `Restored ${closings.length} daily closings and settings successfully. Restored data saved permanently to Cloud Firestore.`,
        safetyBackupKey: safetyKey
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Restore failed: ${err.message}. Data preserved in ${safetyKey}.`,
        safetyBackupKey: safetyKey
      };
    }
  }

  /**
   * High Security: Clear all system data (Admin only).
   * Wipes local closings, saved dropdowns, settings, branches,
   * wipes Cloud Firestore closings and non-root users,
   * and resets auth users to default root admin.
   */
  async clearAllData(keepRootAdmin: boolean = true): Promise<{ success: boolean; message: string }> {
    if (!this.isStorageAvailable()) {
      return { success: false, message: 'Storage is not available.' };
    }

    try {
      // 1. Wipe local closings & IndexedDB mirror
      this.safeRemoveItem(STORAGE_KEYS.CLOSINGS);

      // 2. Wipe all custom registries, inactive guards, quick-expense tiles, holidays, and active branch
      this.safeRemoveItem(STORAGE_KEYS.SAVED_CUSTOMERS);
      this.safeRemoveItem(STORAGE_KEYS.INACTIVE_CUSTOMERS);
      this.safeRemoveItem(STORAGE_KEYS.SAVED_SUPPLIERS);
      this.safeRemoveItem(STORAGE_KEYS.SAVED_SALESMEN);
      this.safeRemoveItem(STORAGE_KEYS.QUICK_EXPENSES);
      this.safeRemoveItem(STORAGE_KEYS.UAE_HOLIDAYS);
      this.safeRemoveItem(STORAGE_KEYS.ACTIVE_BRANCH);
      this.memoryMirror.clear();
      this.localStorageOverflowedKeys.clear();
      await idbClearAll();

      // 3. Reset settings & branches to defaults locally
      this.safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      this.safeSetItem(STORAGE_KEYS.BRANCHES, JSON.stringify(DEFAULT_BRANCHES));

      // 4. Wipe all cloud Firestore collections
      let cloudResultMsg = '';
      if (isCloudConfigured()) {
        const cloudRes = await clearAllCloudData(keepRootAdmin);
        cloudResultMsg = ` Cloud Firestore: ${cloudRes.message}`;
      }

      // 5. Reset users locally to default root admin (and push clean default admin to cloud)
      authService.resetToDefaultAdmin();
      if (keepRootAdmin && isCloudConfigured()) {
        await saveUsersToCloud(authService.getUsers()).catch(() => {});
      }

      return {
        success: true,
        message: `All system data successfully cleared for a fresh start.${cloudResultMsg}`
      };
    } catch (err: any) {
      console.error('Clear all data failed:', err);
      return {
        success: false,
        message: `Failed to clear all data: ${err?.message || 'Unknown error'}`
      };
    }
  }

  /**
   * Feature 20: Browser Local Storage & IndexedDB Quota Usage & Monitoring (100 MB Capacity)
   */
  getStorageQuotaUsage(): {
    usedBytes: number;
    totalBytes: number;
    usedPercent: number;
    isHighUsage: boolean;
    formattedUsed: string;
  } {
    const totalBytes = STORAGE_QUOTA_LIMIT_BYTES; // 100 MB offline browser storage capacity
    if (!this.isStorageAvailable()) {
      return { usedBytes: 0, totalBytes, usedPercent: 0, isHighUsage: false, formattedUsed: '0 KB' };
    }
    let usedBytes = 0;
    const countedKeys = new Set<string>();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          countedKeys.add(key);
          const val = localStorage.getItem(key) || '';
          usedBytes += (key.length + val.length) * 2; // UTF-16 characters = 2 bytes
        }
      }
      // Also include any overflow keys stored only in the IndexedDB / memory vault
      for (const key of this.localStorageOverflowedKeys) {
        if (!countedKeys.has(key)) {
          const val = this.memoryMirror.get(key) || '';
          usedBytes += (key.length + val.length) * 2;
        }
      }
    } catch {
      // Ignore if quota check errors
    }
    const usedPercent = Math.min(100, Math.round((usedBytes / totalBytes) * 100));
    const formattedUsed = usedBytes > 1024 * 1024
      ? `${(usedBytes / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.round(usedBytes / 1024)} KB`;

    return {
      usedBytes,
      totalBytes,
      usedPercent,
      isHighUsage: usedPercent >= 80,
      formattedUsed
    };
  }

  async getDetailedStorageQuotaUsage(): Promise<{
    usedBytes: number;
    totalBytes: number;
    usedPercent: number;
    isHighUsage: boolean;
    formattedUsed: string;
  }> {
    const syncQuota = this.getStorageQuotaUsage();
    const idbBytes = await getIndexedDbUsedBytes();
    const usedBytes = Math.max(syncQuota.usedBytes, idbBytes);
    const totalBytes = STORAGE_QUOTA_LIMIT_BYTES;
    const usedPercent = Math.min(100, Math.round((usedBytes / totalBytes) * 100));
    const formattedUsed = usedBytes > 1024 * 1024
      ? `${(usedBytes / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.round(usedBytes / 1024)} KB`;
    return {
      usedBytes,
      totalBytes,
      usedPercent,
      isHighUsage: usedPercent >= 80,
      formattedUsed
    };
  }

  updateSessionHeartbeat(
    closingId: string,
    heartbeat: SessionHeartbeat,
    lastModifiedBy: string
  ): void {
    if (!this.isStorageAvailable()) return;
    try {
      const closings = this.getClosings();
      const idx = closings.findIndex(c => c.id === closingId);
      if (idx >= 0) {
        closings[idx] = {
          ...closings[idx],
          session_heartbeat: heartbeat,
          last_modified_by: lastModifiedBy
        };
        this.safeSetItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(closings));
      }
    } catch {
      // Ignore heartbeat update errors
    }
  }

  // --- Quick Expense Tiles (Feature 2) ---
  getQuickExpenseTiles(): QuickExpenseTile[] {
    if (!this.isStorageAvailable()) return DEFAULT_QUICK_EXPENSES;
    try {
      const data = this.safeGetItem(STORAGE_KEYS.QUICK_EXPENSES);
      return data ? JSON.parse(data) : DEFAULT_QUICK_EXPENSES;
    } catch {
      return DEFAULT_QUICK_EXPENSES;
    }
  }

  saveQuickExpenseTilesLocally(tiles: QuickExpenseTile[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.QUICK_EXPENSES, JSON.stringify(tiles));
  }

  saveQuickExpenseTiles(tiles: QuickExpenseTile[]): void {
    this.saveQuickExpenseTilesLocally(tiles);
    if (isCloudConfigured()) {
      saveQuickExpensesToCloud(tiles).catch(e => console.warn('Cloud quick expenses save failed:', e));
    }
  }

  addQuickExpenseTile(tile: Omit<QuickExpenseTile, 'id'>): QuickExpenseTile {
    const tiles = this.getQuickExpenseTiles();
    const newTile: QuickExpenseTile = {
      ...tile,
      id: `tile-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };
    tiles.push(newTile);
    this.saveQuickExpenseTiles(tiles);
    return newTile;
  }

  deleteQuickExpenseTile(id: string): void {
    const tiles = this.getQuickExpenseTiles().filter(t => t.id !== id);
    this.saveQuickExpenseTiles(tiles);
  }

  // --- UAE Statutory Holidays & Shop Closure (Feature 4) ---
  getUAEHolidays(): UAEHoliday[] {
    if (!this.isStorageAvailable()) return DEFAULT_UAE_HOLIDAYS;
    try {
      const data = this.safeGetItem(STORAGE_KEYS.UAE_HOLIDAYS);
      return data ? JSON.parse(data) : DEFAULT_UAE_HOLIDAYS;
    } catch {
      return DEFAULT_UAE_HOLIDAYS;
    }
  }

  saveUAEHolidays(holidays: UAEHoliday[]): void {
    if (!this.isStorageAvailable()) return;
    this.safeSetItem(STORAGE_KEYS.UAE_HOLIDAYS, JSON.stringify(holidays));
  }

  isUAEHoliday(date: string): { isHoliday: boolean; holiday?: UAEHoliday } {
    const holidays = this.getUAEHolidays();
    const holiday = holidays.find(h => h.date === date);
    return {
      isHoliday: !!holiday,
      holiday
    };
  }

  markDateAsHoliday(
    date: string,
    branchId: string,
    name: string,
    type: 'PUBLIC_HOLIDAY' | 'MAINTENANCE' | 'OFF_DAY' = 'PUBLIC_HOLIDAY'
  ): DailyClosing {
    const existing = this.getClosingByDateAndBranch(date, branchId);
    const suggestedCash = this.getSuggestedOpeningCash(branchId, date);
    
    // Also ensure this holiday is registered in the holidays directory
    const holidays = this.getUAEHolidays();
    if (!holidays.some(h => h.date === date)) {
      holidays.push({ date, name, type });
      this.saveUAEHolidays(holidays);
    }

    if (existing) {
      const updated: DailyClosing = {
        ...existing,
        is_holiday: true,
        holiday_name: name,
        closure_type: type,
        status: 'CLOSED',
        closed_by: 'System (Holiday)',
        closed_at: existing.closed_at || new Date().toISOString()
      };
      return this.saveDailyClosing(updated);
    }

    // Start a clean zero-sale closing record with exact cash carry-forward
    const initial = this.startClosingForDate(date, branchId, 'System (Holiday)');
    const holidayClosing: DailyClosing = {
      ...initial,
      is_holiday: true,
      holiday_name: name,
      closure_type: type,
      status: 'CLOSED',
      opening_cash: suggestedCash,
      closing_cash: suggestedCash,
      closed_by: 'System (Holiday)',
      closed_at: new Date().toISOString()
    };
    return this.saveDailyClosing(holidayClosing);
  }

  unmarkHoliday(date: string, branchId: string): DailyClosing | undefined {
    const existing = this.getClosingByDateAndBranch(date, branchId);
    if (!existing) return undefined;
    const updated: DailyClosing = {
      ...existing,
      is_holiday: false,
      holiday_name: null,
      closure_type: null,
      status: 'OPEN',
      closed_at: null,
      closed_by: null
    };
    return this.saveDailyClosing(updated);
  }
}

export const storageService = new StorageService();
