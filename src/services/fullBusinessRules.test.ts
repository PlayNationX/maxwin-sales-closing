import { describe, it, expect, beforeEach, vi } from 'vitest';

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
  isCloudConfigured: vi.fn().mockReturnValue(false)
}));

import { storageService, DEFAULT_BRANCHES } from './storage';
import { recalculateDailyStatement, calculateVatAndCashSales, toFils, fromFils } from './calculationEngine';
import { DailyClosing } from '../types';

// Polyfill localStorage for Node test runner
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
}

const mockStorage = new MockLocalStorage();
Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  writable: true,
  configurable: true
});

describe('Full Business Rules & Financial Integrity Verification', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('Verifies Requirement 1 & 2: Branch Selection (A Branch M7 & B Branch M6) and Changeable System PIN', () => {
    const branches = storageService.getBranches();
    expect(branches.length).toBe(2);
    expect(branches[0].code).toBe('M7');
    expect(branches[0].name).toBe('A Branch M7');
    expect(branches[1].code).toBe('M6');
    expect(branches[1].name).toBe('B Branch M6');

    // Default PIN: 1234
    expect(storageService.verifyPin('1234')).toBe(true);

    // Change PIN
    storageService.setPin('9876');
    expect(storageService.verifyPin('1234')).toBe(false);
    expect(storageService.verifyPin('9876')).toBe(true);
  });

  it('Verifies Requirement 3: Canonical 21-Point Closing Statement Formula Flow', () => {
    // Branch M7, Date: 2026-09-26
    const branchId = DEFAULT_BRANCHES[0].id;
    const date = '2026-09-26';

    const draft = storageService.getOrCreateDraftClosing(date, branchId);
    
    // 3.3 Opening Cash: 2,000.00 AED
    draft.opening_cash = 2000.00;

    // 3.6 Net Sales: 10,500.00 AED (Manual ERP entry)
    draft.net_sales = 10500.00;

    // 3.4 & 3.5 VAT & Cash Sales automatic split
    const { cashSales, vatAmount } = calculateVatAndCashSales(10500.00);
    draft.cash_sales = cashSales; // 10,000.00
    draft.vat_amount = vatAmount; // 500.00

    // 3.7 Cash Advance Received (Table 4.1): 500.00 AED
    draft.cash_advance_received_entries = [
      { id: 'adv-1', customer: 'AL AMEEN MOTORS', amount: 500.00, serial_no: 'CR-101' }
    ];

    // Cash Receipts: 300.00 AED
    draft.cash_receipt_entries = [
      { id: 'rec-1', customer: 'GULF PARTS', amount: 300.00, invoice_no: 'INV-101', notes: 'Part payment' }
    ];

    // Sub Total 2 (Receipts / Inflows 3.18) = 2000 + 10500 + 500 + 300 = 13,300.00 AED

    // 3.8 Cash Advance Settled (Table 4.2): 500.00 AED
    draft.cash_advance_settled_entries = [
      { id: 'set-1', customer: 'AL AMEEN MOTORS', amount: 500.00, invoice_no: 'INV-401' }
    ];

    // 3.10 Cash Transfer: 1,000.00 AED
    draft.cash_transfer = 1000.00;

    // 3.11 Purchases by Cash (Table 3.11): 1,500.00 AED
    draft.purchases_entries = [
      { id: 'pur-1', supplier: 'AL FALAH TRADING', invoice_no: 'PI-202', amount: 1500.00 }
    ];

    // 3.12 Other Expenses (Table 3.12): 100.00 AED
    draft.other_expenses_entries = [
      { id: 'exp-1', category: 'PETROL', description: 'Van Fuel', amount: 100.00, car_details: 'Toyota Van 4213' }
    ];

    // 3.14 Bank Transfer (Table 3.14): 2,000.00 AED
    draft.bank_transfer_entries = [
      { id: 'bnk-1', customer: 'VIP AUTO', invoice_no: 'INV-888', amount: 2000.00 }
    ];

    // 3.15 Card Payments Total: Network (1200) + ADCB 1 (800) = 2,000.00 AED
    draft.card_network_entries = [
      { id: 'net-1', invoice_no: 'INV-11', approval_code: 'NET123', amount: 1200.00 }
    ];
    draft.card_adcb1_entries = [
      { id: 'adc-1', invoice_no: 'INV-12', approval_code: 'ADCB456', amount: 800.00 }
    ];

    // 4.8 Cash Counting Table: Banknotes + Coins -> Drawer Cash Total
    draft.aed_1000_qty = 2; // 2000 AED
    draft.coins_total = 0;

    // 4.9 Pending Amount Customers Table: 4,200.00 AED
    // Closing Cash (3.16) = Pending Amount (4200) + Drawer Cash (2000) = 6,200.00 AED
    draft.pending_customer_entries = [
      { id: 'pnd-1', date: '2026-09-26', invoice_no: 'INV-555', customer: 'DESERT SPEED', salesman: 'BIJU', amount: 4200.00 }
    ];

    // Save and run through canonical statement calculator
    const saved = storageService.saveDailyClosing(draft);

    // Verify Inflows (3.18 Sub total 2)
    expect(saved.cash_advance_received).toBe(500.00);
    expect(saved.cash_receipts).toBe(300.00);
    expect(saved.sub_total_2).toBe(13300.00);

    // Verify Outflows (3.17 Sub total 1)
    expect(saved.cash_advance_settled).toBe(500.00);
    expect(saved.cash_transfer).toBe(1000.00);
    expect(saved.purchases).toBe(1500.00);
    expect(saved.other_expenses).toBe(100.00);
    expect(saved.bank_transfer).toBe(2000.00);
    expect(saved.card_network_total).toBe(1200.00);
    expect(saved.card_adcb1_total).toBe(800.00);
    expect(saved.card_payments_total).toBe(2000.00);
    expect(saved.drawer_cash_total).toBe(2000.00);
    expect(saved.closing_cash).toBe(6200.00);
    expect(saved.sub_total_1).toBe(13300.00);

    // 3.19 Variation = Sub total 1 - Sub total 2 = 0
    expect(saved.variation).toBe(0.00);

    // 3.20 Financial Status = BALANCED
    expect(saved.financial_status).toBe('BALANCED');

    // 3.21 Grand Total = Sub total 2 + Variation = 13,300.00 AED
    expect(saved.grand_total).toBe(13300.00);
    expect(saved.grand_total).toBe(saved.sub_total_1);
  });

  it('Verifies Carry-Forward Rule: Yesterday Closing Cash (3.16) becomes Today Opening Cash (3.3)', () => {
    const branchId = DEFAULT_BRANCHES[0].id;

    // Day 1: 2026-09-26 closes with Closing Cash = 6,200.00 AED
    const day1 = storageService.getOrCreateDraftClosing('2026-09-26', branchId);
    day1.opening_cash = 2000.00;
    day1.net_sales = 10500.00;
    day1.aed_1000_qty = 2; // 2000 drawer cash
    day1.pending_customer_entries = [
      { id: 'p1', date: '2026-09-26', invoice_no: 'INV-1', customer: 'CUST 1', salesman: 'SABITH', amount: 4200.00 }
    ];
    day1.status = 'CLOSED';
    storageService.saveDailyClosing(day1);

    // Day 2: 2026-09-27 opening cash should automatically be suggested as 6,200.00 AED
    const suggested = storageService.getSuggestedOpeningCash(branchId, '2026-09-27');
    expect(suggested).toBe(6200.00);

    const day2Draft = storageService.getOrCreateDraftClosing('2026-09-27', branchId);
    expect(day2Draft.opening_cash).toBe(6200.00);
  });
});
