import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DailyClosing } from '../types';

vi.mock('./firebase', () => ({
  saveClosingToCloud: vi.fn().mockResolvedValue({ success: true }),
  getClosingsFromCloud: vi.fn().mockResolvedValue([]),
  saveSettingsToCloud: vi.fn().mockResolvedValue(undefined),
  getSettingsFromCloud: vi.fn().mockResolvedValue(null),
  saveBranchesToCloud: vi.fn().mockResolvedValue(undefined),
  getBranchesFromCloud: vi.fn().mockResolvedValue([]),
  saveSalesmenToCloud: vi.fn().mockResolvedValue(undefined),
  getSalesmenFromCloud: vi.fn().mockResolvedValue([]),
  saveQuickExpensesToCloud: vi.fn().mockResolvedValue(undefined),
  getQuickExpensesFromCloud: vi.fn().mockResolvedValue([]),
  saveCustomersToCloud: vi.fn().mockResolvedValue(undefined),
  getCustomersFromCloud: vi.fn().mockResolvedValue({ savedCustomers: [], inactiveCustomers: [] }),
  saveSuppliersToCloud: vi.fn().mockResolvedValue(undefined),
  getSuppliersFromCloud: vi.fn().mockResolvedValue([]),
  saveUsersToCloud: vi.fn().mockResolvedValue(undefined),
  clearAllCloudData: vi.fn().mockResolvedValue({ success: true, deletedCount: 0, message: 'Mock cleared' }),
  deleteClosingFromCloud: vi.fn().mockResolvedValue(undefined),
  isCloudConfigured: vi.fn().mockReturnValue(true)
}));

import { storageService, DEFAULT_BRANCHES, DEFAULT_SETTINGS } from './storage';

// In-memory mock localStorage for test environment
class MockLocalStorage {
  private store: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.store[key] || null;
  }

  setItem(key: string, value: string): void {
    this.store[key] = String(value);
  }

  removeItem(key: string): void {
    delete this.store[key];
  }

  clear(): void {
    this.store = {};
  }

  get length(): number {
    return Object.keys(this.store).length;
  }

  key(index: number): string | null {
    const keys = Object.keys(this.store);
    return keys[index] || null;
  }
}

const mockStorage = new MockLocalStorage();
Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  writable: true,
  configurable: true
});

describe('Storage & Business Rules Engine', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('provides default branches A Branch M7 and B Branch M6 and default PIN 1234', () => {
    const branches = storageService.getBranches();
    expect(branches.length).toBe(2);
    expect(branches[0].name).toBe('A Branch M7');
    expect(branches[0].code).toBe('M7');
    expect(branches[1].name).toBe('B Branch M6');
    expect(branches[1].code).toBe('M6');

    expect(storageService.verifyPin('1234')).toBe(true);
    expect(storageService.verifyPin('0000')).toBe(false);
  });

  it('allows changing the universal security PIN', () => {
    expect(storageService.verifyPin('1234')).toBe(true);
    storageService.setPin('5678');
    expect(storageService.verifyPin('1234')).toBe(false);
    expect(storageService.verifyPin('5678')).toBe(true);
  });

  it('supports independent PINs for each branch (Requirement 7)', () => {
    const branchM7Id = DEFAULT_BRANCHES[0].id;
    const branchM6Id = DEFAULT_BRANCHES[1].id;

    // Initial default PINs
    expect(storageService.getBranchPin(branchM7Id)).toBe('1234');
    expect(storageService.getBranchPin(branchM6Id)).toBe('1234');

    // Change Branch M7 PIN to 7777
    storageService.setBranchPin(branchM7Id, '7777');
    expect(storageService.getBranchPin(branchM7Id)).toBe('7777');
    expect(storageService.verifyBranchPin(branchM7Id, '7777')).toBe(true);
    expect(storageService.verifyBranchPin(branchM7Id, '0000')).toBe(false);

    // Branch M6 PIN remains 1234
    expect(storageService.getBranchPin(branchM6Id)).toBe('1234');
    expect(storageService.verifyBranchPin(branchM6Id, '1234')).toBe(true);

    // Change Branch M6 PIN to 6666
    storageService.setBranchPin(branchM6Id, '6666');
    expect(storageService.getBranchPin(branchM6Id)).toBe('6666');
    expect(storageService.verifyBranchPin(branchM6Id, '6666')).toBe(true);
    expect(storageService.getBranchPin(branchM7Id)).toBe('7777');
  });

  it('carries forward yesterday closing cash into today suggested opening cash (Rule 3.3)', () => {
    // Yesterday (2026-09-25) closed with Closing Cash = 4,500.00 AED
    const yesterday: DailyClosing = {
      id: 'closing-m7-2026-09-25',
      date: '2026-09-25',
      branch_id: DEFAULT_BRANCHES[0].id,
      opening_cash: 1000,
      net_sales: 5000,
      cash_sales: 4761.90,
      vat_amount: 238.10,
      cash_advance_received: 0,
      cash_receipts: 0,
      sub_total_2: 6000,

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
      closing_cash: 4500, // 3.16 Closing Cash
      cash_settled_pending: 0,
      sub_total_1: 4500,

      variation: -1500,
      financial_status: 'SHORT',
      grand_total: 4500,
      status: 'CLOSED',

      aed_1000_qty: 4,
      aed_500_qty: 1,
      aed_200_qty: 0,
      aed_100_qty: 0,
      aed_50_qty: 0,
      aed_20_qty: 0,
      aed_10_qty: 0,
      aed_5_qty: 0,
      notes_total: 4500,
      coins_total: 0,
      drawer_cash_total: 4500,

      cash_advance_received_entries: [],
      cash_receipt_entries: [],
      cash_advance_settled_entries: [],
      purchases_entries: [],
      other_expenses_entries: [],
      discount_entries: [],
      bank_transfer_entries: [],
      card_network_entries: [],
      card_adcb1_entries: [],
      card_adcb2_entries: [],
      pending_customer_entries: [],
      pending_settled_entries: [],

      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: new Date().toISOString(),
      closed_by: 'M7 Cashier',
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null
    };

    storageService.saveClosings([yesterday]);

    // Query for today (2026-09-26)
    const suggested = storageService.getSuggestedOpeningCash(DEFAULT_BRANCHES[0].id, '2026-09-26');
    expect(suggested).toBe(4500);

    // Draft closing initialization
    const draftToday = storageService.getOrCreateDraftClosing('2026-09-26', DEFAULT_BRANCHES[0].id);
    expect(draftToday.opening_cash).toBe(4500);
    expect(draftToday.status).toBe('OPEN');
  });

  it('creates backup and restores data safely with snapshot creation', () => {
    const backup = storageService.createBackup();
    expect(backup.appName).toBe('SALES CLOSING PRO');
    expect(backup.branches.length).toBe(2);

    const restoreResult = storageService.restoreBackup(backup);
    expect(restoreResult.success).toBe(true);
    expect(restoreResult.safetyBackupKey).toBeDefined();
  });

  it('does not save draft to storage merely by browsing to an unstarted date (Safe View Mode)', () => {
    // Browsing to 2026-10-15 should return a preview without creating a stored closing
    const preview = storageService.getOrCreateDraftClosing('2026-10-15', DEFAULT_BRANCHES[0].id);
    expect(preview.date).toBe('2026-10-15');
    expect(preview.is_started).toBe(false);

    // Stored closings count should NOT increase
    const closings = storageService.getClosings();
    expect(closings.some(c => c.date === '2026-10-15')).toBe(false);
    expect(storageService.hasExistingClosing('2026-10-15', DEFAULT_BRANCHES[0].id)).toBe(false);
  });

  it('officially starts sales closing when startClosingForDate is called', () => {
    const started = storageService.startClosingForDate('2026-10-16', DEFAULT_BRANCHES[0].id, 'Senior Cashier');
    expect(started.date).toBe('2026-10-16');
    expect(started.is_started).toBe(true);
    expect(started.started_by).toBe('Senior Cashier');

    // Stored closings should now include it
    const closings = storageService.getClosings();
    expect(closings.some(c => c.date === '2026-10-16')).toBe(true);
    expect(storageService.hasExistingClosing('2026-10-16', DEFAULT_BRANCHES[0].id)).toBe(true);
  });

  it('clears all system data safely with clearAllData', async () => {
    // Add dummy closings and customers
    storageService.addSavedCustomer('Test Customer 123');
    storageService.startClosingForDate('2026-10-17', DEFAULT_BRANCHES[0].id);
    expect(storageService.getClosings().length).toBeGreaterThan(0);

    const clearRes = await storageService.clearAllData(true);
    expect(clearRes.success).toBe(true);
    expect(storageService.getClosings().length).toBe(0);
  });

  it('deletes a single day closing permanently and creates a safety snapshot with deleteClosing', () => {
    const c1 = storageService.startClosingForDate('2026-10-18', DEFAULT_BRANCHES[0].id);
    const c2 = storageService.startClosingForDate('2026-10-19', DEFAULT_BRANCHES[0].id);

    expect(storageService.getClosings().length).toBe(2);

    const deleteRes = storageService.deleteClosing(c1.id);
    expect(deleteRes.success).toBe(true);
    expect(deleteRes.safetyBackupKey).toBeDefined();

    // Verify c1 was removed while c2 was retained
    const remaining = storageService.getClosings();
    expect(remaining.length).toBe(1);
    expect(remaining[0].id).toBe(c2.id);
    expect(remaining.some(c => c.id === c1.id)).toBe(false);

    // Verify non-existent closing fails gracefully
    const notFoundRes = storageService.deleteClosing('invalid-id-xyz');
    expect(notFoundRes.success).toBe(false);
  });

  it('deduplicates supplier names case-insensitively with whitespace normalization (Feature 4)', () => {
    storageService.addSavedSupplier('Bosch');
    storageService.addSavedSupplier('BOSCH');
    storageService.addSavedSupplier('  bosch  ');
    storageService.addSavedSupplier('Denso');

    const suppliers = storageService.getSavedSuppliers();
    expect(suppliers.filter(s => s.toLowerCase() === 'bosch').length).toBe(1);
    expect(suppliers).toContain('Bosch');
    expect(suppliers).toContain('Denso');
  });

  it('manages customer active and inactive guard status (Feature 1)', () => {
    const customerName = 'AL SHAMS AUTO REPAIR';
    storageService.addSavedCustomer(customerName);

    // Default should be active
    expect(storageService.isCustomerActive(customerName)).toBe(true);

    // Mark as inactive
    storageService.setCustomerInactive(customerName, true);
    expect(storageService.isCustomerActive(customerName)).toBe(false);
    expect(storageService.getInactiveCustomers()).toContain(customerName);

    // Mark back as active
    storageService.setCustomerInactive(customerName, false);
    expect(storageService.isCustomerActive(customerName)).toBe(true);
    expect(storageService.getInactiveCustomers()).not.toContain(customerName);

    // Verify getCustomersWithStatus
    storageService.setCustomerInactive(customerName, true);
    const withStatus = storageService.getCustomersWithStatus();
    const found = withStatus.find(c => c.name.toLowerCase() === customerName.toLowerCase());
    expect(found).toBeDefined();
    expect(found?.is_active).toBe(false);
  });

  it('calculates local storage quota usage safely (Feature 20)', () => {
    const usage = storageService.getStorageQuotaUsage();
    expect(usage).toBeDefined();
    expect(usage.usedBytes).toBeGreaterThanOrEqual(0);
    expect(usage.totalBytes).toBe(100 * 1024 * 1024);
    expect(usage.usedPercent).toBeGreaterThanOrEqual(0);
    expect(usage.usedPercent).toBeLessThanOrEqual(100);
    expect(typeof usage.formattedUsed).toBe('string');
  });

  it('starts with empty dummy registries (no hardcoded salesmen or suppliers)', () => {
    expect(storageService.getSalesmen()).toEqual([]);
    expect(storageService.getSavedSuppliers()).toEqual([]);
    expect(storageService.getSavedCustomers()).toEqual([]);
  });
});

