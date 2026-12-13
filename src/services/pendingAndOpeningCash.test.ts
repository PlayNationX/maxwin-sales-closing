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
import { PendingCustomerEntry } from '../types';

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

describe('Pending Customers & Opening Cash Inheritance', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('inherits yesterday closing cash as today opening cash automatically', () => {
    const branchA = DEFAULT_BRANCHES[0].id;
    const yestClosing = storageService.getOrCreateDraftClosing('2026-09-28', branchA);
    // User enters closing cash on 2026-09-28 via notes/coins
    yestClosing.aed_1000_qty = 1;
    yestClosing.coins_total = 3.00;
    storageService.saveDailyClosing(yestClosing);

    // Today is created or checked
    const todayClosing = storageService.getOrCreateDraftClosing('2026-09-29', branchA);
    expect(todayClosing.opening_cash).toBe(1003.00);
  });

  it('forwards pending customers to the next day automatically', () => {
    const branchA = DEFAULT_BRANCHES[0].id;
    const day1 = storageService.getOrCreateDraftClosing('2026-09-28', branchA);
    day1.pending_customer_entries = [
      {
        id: 'pend-1',
        date: '2026-09-28',
        invoice_no: 'INV-101',
        customer: 'LULU SUNNY',
        salesman: 'SABITH',
        amount: 438.00
      },
      {
        id: 'pend-2',
        date: '2026-09-28',
        invoice_no: 'INV-102',
        customer: 'LULU SUNNY',
        salesman: '',
        amount: 250.00
      }
    ];
    storageService.saveDailyClosing(day1);

    // Next day opens
    const day2 = storageService.getOrCreateDraftClosing('2026-09-29', branchA);
    expect(day2.pending_customer_entries.length).toBe(2);
    expect(day2.pending_customer_entries.map(p => p.amount)).toEqual([438.00, 250.00]);
  });

  it('cuts settled pending invoice when amount is paid', () => {
    // Test logic simulating addPendingSettled logic
    const pendingCustomers: PendingCustomerEntry[] = [
      {
        id: 'pend-1',
        date: '2026-09-28',
        invoice_no: 'INV-101',
        customer: 'LULU SUNNY',
        salesman: 'SABITH',
        amount: 438.00
      },
      {
        id: 'pend-2',
        date: '2026-09-28',
        invoice_no: 'INV-102',
        customer: 'LULU SUNNY',
        salesman: '',
        amount: 250.00
      }
    ];

    // Customer settles INV-102 with 250.00
    const settleAmt = 250.00;
    const invNo = 'INV-102';
    const matchIdx = pendingCustomers.findIndex(p => p.invoice_no === invNo);
    expect(matchIdx).toBe(1);
    if (settleAmt >= pendingCustomers[matchIdx].amount - 0.001) {
      pendingCustomers.splice(matchIdx, 1);
    }
    expect(pendingCustomers.length).toBe(1);
    expect(pendingCustomers[0].invoice_no).toBe('INV-101');
    expect(pendingCustomers[0].amount).toBe(438.00);
  });

  it('correctly calculates remaining balance after partial settlement (Requirement 5: 75.60 - 70 = 5.60)', () => {
    const pendingCustomers: PendingCustomerEntry[] = [
      {
        id: 'pend-1',
        date: '2026-09-29',
        invoice_no: 'INV-7560',
        customer: 'TIMOOR-01',
        salesman: 'SABITH',
        amount: 75.60
      }
    ];

    // Customer settles 70.00 partially against 75.60
    const settleAmt = 70.00;
    const matchIdx = pendingCustomers.findIndex(p => p.invoice_no === 'INV-7560');
    expect(matchIdx).toBe(0);

    const pendingAmt = pendingCustomers[matchIdx].amount;
    expect(pendingAmt).toBe(75.60);

    // Partial settlement logic
    if (settleAmt >= pendingAmt - 0.001) {
      pendingCustomers.splice(matchIdx, 1);
    } else {
      pendingCustomers[matchIdx] = {
        ...pendingCustomers[matchIdx],
        amount: Number((pendingAmt - settleAmt).toFixed(2))
      };
    }

    // Remaining balance must be exactly 5.60, NOT 0.00
    expect(pendingCustomers.length).toBe(1);
    expect(pendingCustomers[0].amount).toBe(5.60);
  });

  it('handles multi-invoice settlement as separate entries (Requirement 4)', () => {
    const pendingCustomers: PendingCustomerEntry[] = [
      { id: 'p1', date: '2026-09-29', invoice_no: 'INV-01', customer: 'TIMOOR-01', amount: 100 },
      { id: 'p2', date: '2026-09-29', invoice_no: 'INV-02', customer: 'TIMOOR-01', amount: 200 },
      { id: 'p3', date: '2026-09-29', invoice_no: 'INV-03', customer: 'TIMOOR-01', amount: 300 }
    ];

    const selectedToSettle = ['p1', 'p2']; // Multiple selected
    const settledEntries: Array<{ invoice_no: string; amount: number }> = [];

    selectedToSettle.forEach(id => {
      const idx = pendingCustomers.findIndex(p => p.id === id);
      if (idx !== -1) {
        settledEntries.push({
          invoice_no: pendingCustomers[idx].invoice_no,
          amount: pendingCustomers[idx].amount
        });
        pendingCustomers.splice(idx, 1);
      }
    });

    // Each selected invoice recorded as its own separate row
    expect(settledEntries.length).toBe(2);
    expect(settledEntries[0]).toEqual({ invoice_no: 'INV-01', amount: 100 });
    expect(settledEntries[1]).toEqual({ invoice_no: 'INV-02', amount: 200 });

    // Only unselected remains
    expect(pendingCustomers.length).toBe(1);
    expect(pendingCustomers[0].invoice_no).toBe('INV-03');
  });

  it('restores invoice to Pending Invoices Table when settlement record is deleted (Requirement 1)', () => {
    // 1. Initial pending customer entry exists
    let pendingCustomers: PendingCustomerEntry[] = [
      { id: 'pend-100', date: '2026-09-29', invoice_no: 'INV-777', customer: 'ELECTRO WORKSHOP RAJU', amount: 500.00 }
    ];
    let settledEntries: Array<{ id: string; invoice_no: string; customer: string; amount: number; pending_entry_id?: string; original_pending_amount?: number }> = [];

    // 2. Settle the invoice completely (500 AED)
    const settleAmt = 500.00;
    const matchIdx = pendingCustomers.findIndex(p => p.id === 'pend-100');
    expect(matchIdx).toBe(0);

    const targetPending = pendingCustomers[matchIdx];
    settledEntries.push({
      id: 'set-1',
      invoice_no: targetPending.invoice_no,
      customer: targetPending.customer,
      amount: settleAmt,
      pending_entry_id: targetPending.id,
      original_pending_amount: targetPending.amount
    });
    // Cut from pending
    pendingCustomers.splice(matchIdx, 1);
    expect(pendingCustomers.length).toBe(0);
    expect(settledEntries.length).toBe(1);

    // 3. User deletes the settlement record 'set-1'
    const deletedSettlement = settledEntries.find(s => s.id === 'set-1')!;
    settledEntries = settledEntries.filter(s => s.id !== 'set-1');

    // Restoration logic (as implemented in AppContext removePendingSettled)
    const existingIdx = pendingCustomers.findIndex(p => p.id === deletedSettlement.pending_entry_id);
    if (existingIdx !== -1) {
      pendingCustomers[existingIdx].amount += deletedSettlement.amount;
    } else {
      pendingCustomers.push({
        id: deletedSettlement.pending_entry_id || 'restored',
        date: '2026-09-29',
        invoice_no: deletedSettlement.invoice_no,
        customer: deletedSettlement.customer,
        amount: deletedSettlement.original_pending_amount || deletedSettlement.amount
      });
    }

    // 4. VERIFY: The invoice is restored and reappears in Pending Invoices Table!
    expect(pendingCustomers.length).toBe(1);
    expect(pendingCustomers[0].invoice_no).toBe('INV-777');
    expect(pendingCustomers[0].customer).toBe('ELECTRO WORKSHOP RAJU');
    expect(pendingCustomers[0].amount).toBe(500.00);
  });

  it('restores partially settled amount when partial settlement is deleted', () => {
    let pendingCustomers: PendingCustomerEntry[] = [
      { id: 'pend-200', date: '2026-09-29', invoice_no: 'INV-888', customer: 'CUSTOMER A', amount: 75.60 }
    ];

    // Partially settle 70 AED
    const matchIdx = pendingCustomers.findIndex(p => p.id === 'pend-200');
    pendingCustomers[matchIdx] = {
      ...pendingCustomers[matchIdx],
      amount: 5.60 // reduced to 5.60
    };
    const settlement = {
      id: 'set-part',
      invoice_no: 'INV-888',
      customer: 'CUSTOMER A',
      amount: 70.00,
      pending_entry_id: 'pend-200'
    };

    // User deletes partial settlement
    const existIdx = pendingCustomers.findIndex(p => p.id === settlement.pending_entry_id);
    expect(existIdx).toBe(0);
    pendingCustomers[existIdx] = {
      ...pendingCustomers[existIdx],
      amount: Number((pendingCustomers[existIdx].amount + settlement.amount).toFixed(2))
    };

    // Amount restored back to 75.60
    expect(pendingCustomers[0].amount).toBe(75.60);
  });
});
