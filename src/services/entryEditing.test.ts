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
import { recalculateDailyStatement } from './calculationEngine';
import {
  CashAdvanceReceivedEntry,
  CashAdvanceSettledEntry,
  CashReceiptEntry,
  DiscountEntry,
  CashPurchaseEntry,
  PendingCustomerEntry
} from '../types';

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

describe('Editable Entries Across All Tables', () => {
  beforeEach(() => {
    (global as any).localStorage = new MockLocalStorage();
  });

  const branchId = DEFAULT_BRANCHES[0].id;
  const date = '2026-09-29';

  it('updates Cash Advance Received entry correctly and recalculates Sub Total 2', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    const initialEntry: CashAdvanceReceivedEntry = {
      id: 'adv-rec-1',
      customer: 'Old Customer',
      serial_no: 'SER-001',
      amount: 200
    };
    closing.cash_advance_received_entries = [initialEntry];
    closing = recalculateDailyStatement(closing);
    expect(closing.cash_advance_received).toBe(200);

    // Edit entry
    closing.cash_advance_received_entries = closing.cash_advance_received_entries.map(e =>
      e.id === 'adv-rec-1' ? { ...e, customer: 'New Customer', serial_no: 'SER-999', amount: 500 } : e
    );
    closing = recalculateDailyStatement(closing);

    expect(closing.cash_advance_received_entries[0].customer).toBe('New Customer');
    expect(closing.cash_advance_received_entries[0].serial_no).toBe('SER-999');
    expect(closing.cash_advance_received).toBe(500);
  });

  it('updates Cash Advance Settled entry correctly and recalculates Sub Total 1', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    const initialEntry: CashAdvanceSettledEntry = {
      id: 'adv-set-1',
      customer: 'Cust A',
      invoice_no: 'INV-101',
      amount: 150
    };
    closing.cash_advance_settled_entries = [initialEntry];
    closing = recalculateDailyStatement(closing);
    expect(closing.cash_advance_settled).toBe(150);

    // Edit entry
    closing.cash_advance_settled_entries = closing.cash_advance_settled_entries.map(e =>
      e.id === 'adv-set-1' ? { ...e, customer: 'Cust B', invoice_no: 'INV-202', amount: 300 } : e
    );
    closing = recalculateDailyStatement(closing);

    expect(closing.cash_advance_settled_entries[0].customer).toBe('Cust B');
    expect(closing.cash_advance_settled_entries[0].invoice_no).toBe('INV-202');
    expect(closing.cash_advance_settled).toBe(300);
  });

  it('updates Cash Receipt entry and recalculates Cash Receipts & Sub Total 2', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    const initialEntry: CashReceiptEntry = {
      id: 'rec-1',
      customer: 'Debtor Alpha',
      invoice_no: '41800',
      amount: 400,
      notes: 'Initial'
    };
    closing.cash_receipt_entries = [initialEntry];
    closing = recalculateDailyStatement(closing);
    expect(closing.cash_receipts).toBe(400);

    // Edit entry
    closing.cash_receipt_entries = closing.cash_receipt_entries.map(e =>
      e.id === 'rec-1' ? { ...e, customer: 'Debtor Beta', invoice_no: '41850', amount: 850, notes: 'Updated' } : e
    );
    closing = recalculateDailyStatement(closing);

    expect(closing.cash_receipt_entries[0].customer).toBe('Debtor Beta');
    expect(closing.cash_receipt_entries[0].invoice_no).toBe('41850');
    expect(closing.cash_receipt_entries[0].notes).toBe('Updated');
    expect(closing.cash_receipts).toBe(850);
  });

  it('updates Discount & Tip entry (supports negative tip) and updates Sub Total 1', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    const initialEntry: DiscountEntry = {
      id: 'disc-1',
      invoice_no: 'INV-555',
      customer: 'Client 1',
      salesman: 'SABITH',
      total_amount: 500,
      discount_amount: 25
    };
    closing.discount_entries = [initialEntry];
    closing = recalculateDailyStatement(closing);
    expect(closing.discount_total).toBe(25);

    // Edit to tip (negative discount)
    closing.discount_entries = closing.discount_entries.map(e =>
      e.id === 'disc-1' ? { ...e, total_amount: 600, discount_amount: -10 } : e
    );
    closing = recalculateDailyStatement(closing);

    expect(closing.discount_entries[0].discount_amount).toBe(-10);
    expect(closing.discount_total).toBe(-10);
  });

  it('updates Card entries across Network, ADCB1, ADCB2 and recalculates card totals', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    closing.card_network_entries = [{ id: 'net-1', invoice_no: '100', approval_code: 'A1', amount: 100 }];
    closing.card_adcb1_entries = [{ id: 'adcb1-1', invoice_no: '101', approval_code: 'B1', amount: 200 }];
    closing.card_adcb2_entries = [{ id: 'adcb2-1', invoice_no: '102', approval_code: 'C1', amount: 300 }];
    closing = recalculateDailyStatement(closing);
    expect(closing.card_payments_total).toBe(600);

    // Edit Network card
    closing.card_network_entries = closing.card_network_entries.map(e =>
      e.id === 'net-1' ? { ...e, approval_code: 'A2-EDITED', amount: 250 } : e
    );
    closing = recalculateDailyStatement(closing);
    expect(closing.card_network_entries[0].approval_code).toBe('A2-EDITED');
    expect(closing.card_network_total).toBe(250);
    expect(closing.card_payments_total).toBe(750);
  });

  it('updates Cash Purchase / Return and verifies proper sign in Sub Total 1', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    const purchaseEntry: CashPurchaseEntry = {
      id: 'pur-1',
      supplier: 'Parts Supplier',
      invoice_no: 'P-11',
      amount: 500,
      type: 'PURCHASE'
    };
    closing.purchases_entries = [purchaseEntry];
    closing = recalculateDailyStatement(closing);
    expect(closing.purchases).toBe(500);

    // Edit to Return (refund)
    closing.purchases_entries = closing.purchases_entries.map(e =>
      e.id === 'pur-1' ? { ...e, type: 'RETURN', amount: 300 } : e
    );
    closing = recalculateDailyStatement(closing);
    // When it is a return, it reduces purchases by 300
    expect(closing.purchases).toBe(-300);
  });

  it('updates Other Expense entry and recalculates Other Expenses total', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    closing.other_expenses_entries = [{
      id: 'exp-1',
      category: 'Fuel',
      description: 'Petrol for delivery bike',
      amount: 50
    }];
    closing = recalculateDailyStatement(closing);
    expect(closing.other_expenses).toBe(50);

    // Edit expense
    closing.other_expenses_entries = closing.other_expenses_entries.map(e =>
      e.id === 'exp-1' ? { ...e, category: 'Vehicle Repair', description: 'Tyre change', amount: 120, car_details: 'Bike 04' } : e
    );
    closing = recalculateDailyStatement(closing);
    expect(closing.other_expenses).toBe(120);
    expect(closing.other_expenses_entries[0].car_details).toBe('Bike 04');
  });

  it('updates Bank Transfer and recalculates Bank Transfer total', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    closing.bank_transfer_entries = [{ id: 'bt-1', customer: 'VIP Auto', invoice_no: 'INV-88', amount: 1200 }];
    closing = recalculateDailyStatement(closing);
    expect(closing.bank_transfer).toBe(1200);

    // Edit
    closing.bank_transfer_entries = closing.bank_transfer_entries.map(e =>
      e.id === 'bt-1' ? { ...e, customer: 'VIP Auto LLC', invoice_no: 'INV-88-B', amount: 1500 } : e
    );
    closing = recalculateDailyStatement(closing);
    expect(closing.bank_transfer_entries[0].customer).toBe('VIP Auto LLC');
    expect(closing.bank_transfer).toBe(1500);
  });

  it('updates Pending Invoices Settled entry and recalculates Sub Total 1', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    closing.pending_settled_entries = [{
      id: 'set-1',
      customer: 'Garage 77',
      invoice_no: 'INV-900',
      salesman: 'SABITH',
      amount: 450,
      date: '2026-09-29'
    }];
    closing = recalculateDailyStatement(closing);
    expect(closing.cash_settled_pending).toBe(450);

    // Edit amount and customer
    closing.pending_settled_entries = closing.pending_settled_entries.map(e =>
      e.id === 'set-1' ? { ...e, customer: 'Garage 77 Pro', amount: 650 } : e
    );
    closing = recalculateDailyStatement(closing);
    expect(closing.pending_settled_entries[0].customer).toBe('Garage 77 Pro');
    expect(closing.cash_settled_pending).toBe(650);
  });

  it('updates Pending Customer ledger entry and recalculates Closing Cash & Sub Total 1', () => {
    let closing = storageService.getOrCreateDraftClosing(date, branchId);
    // Set petty cash drawer to 500
    closing.aed_500_qty = 1;
    closing = recalculateDailyStatement(closing);
    expect(closing.drawer_cash_total).toBe(500);

    const pendingEntry: PendingCustomerEntry = {
      id: 'p-1',
      date: '2026-09-29',
      invoice_no: 'INV-301',
      customer: 'Al Futtaim',
      salesman: 'SABITH',
      amount: 1000
    };
    closing.pending_customer_entries = [pendingEntry];
    closing = recalculateDailyStatement(closing);

    // Closing Cash = Customer Pending (1000) + Drawer Petty Cash (500) = 1500
    expect(closing.closing_cash).toBe(1500);

    // Edit pending customer amount from 1000 to 1800
    closing.pending_customer_entries = closing.pending_customer_entries.map(e =>
      e.id === 'p-1' ? { ...e, amount: 1800 } : e
    );
    closing = recalculateDailyStatement(closing);

    // Closing Cash = 1800 + 500 = 2300
    expect(closing.closing_cash).toBe(2300);
    expect(closing.pending_customer_entries[0].amount).toBe(1800);
  });
});
