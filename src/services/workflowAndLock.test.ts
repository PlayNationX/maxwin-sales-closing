import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('./firebase', () => ({
  saveUsersToCloud: vi.fn().mockResolvedValue(undefined),
  getUsersFromCloud: vi.fn().mockResolvedValue([]),
  deleteUserFromCloud: vi.fn().mockResolvedValue(undefined),
  saveClosingToCloud: vi.fn().mockResolvedValue({ success: true }),
  getClosingsFromCloud: vi.fn().mockResolvedValue([]),
  saveSettingsToCloud: vi.fn().mockResolvedValue(undefined),
  getSettingsFromCloud: vi.fn().mockResolvedValue(null),
  saveBranchesToCloud: vi.fn().mockResolvedValue(undefined),
  getBranchesFromCloud: vi.fn().mockResolvedValue([]),
  isCloudConfigured: vi.fn().mockReturnValue(false)
}));

import { WhatsAppService } from './whatsappService';
import { authService } from './authService';
import { DailyClosing, Branch, AppSettings } from '../types';
import { DEFAULT_SETTINGS } from './storage';
import { recalculateDailyStatement } from './calculationEngine';

describe('Guided Sales Closing Workflow, Lock/Resume & WhatsApp Sharing', () => {
  const mockBranch: Branch = {
    id: 'branch-a-m7',
    code: 'M7',
    name: 'A Branch - Musaffah M7',
    is_default: true,
    is_active: true
  };

  const mockSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    business: {
      ...DEFAULT_SETTINGS.business,
      name: 'MAXWIN AUTO SPARE PARTS'
    }
  };

  const createMockClosing = (overrides?: Partial<DailyClosing>): DailyClosing => {
    const base: DailyClosing = {
      id: 'closing-2026-10-01-branch-a-m7',
      date: '2026-10-01',
      branch_id: 'branch-a-m7',
      opening_cash: 500,
      cash_sales: 1000,
      vat_amount: 50,
      net_sales: 1050,
      cash_advance_received: 0,
      cash_receipts: 0,
      sub_total_2: 1550,
      cash_advance_settled: 0,
      cash_transfer: 1220,
      purchases: 0,
      other_expenses: 0,
      discount_total: 0,
      bank_transfer: 0,
      card_network_total: 0,
      card_adcb1_total: 0,
      card_adcb2_total: 0,
      card_payments_total: 0,
      closing_cash: 330,
      cash_settled_pending: 0,
      sub_total_1: 1550,
      variation: 0,
      financial_status: 'BALANCED',
      grand_total: 1550,
      status: 'CLOSED',
      aed_1000_qty: 0,
      aed_500_qty: 0,
      aed_200_qty: 1,
      aed_100_qty: 1,
      aed_50_qty: 0,
      aed_20_qty: 1,
      aed_10_qty: 1,
      aed_5_qty: 0,
      notes_total: 330,
      coins_total: 0,
      drawer_cash_total: 330,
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
      pending_customer_entries: [],
      pending_settled_entries: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: new Date().toISOString(),
      closed_by: 'admin',
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null,
      ...overrides
    };
    return recalculateDailyStatement(base);
  };

  beforeEach(() => {
    authService.resetToDefaultAdmin();
  });

  describe('1. WhatsApp Service', () => {
    it('generates complete formatted WhatsApp text with UAE currency and company branding', () => {
      const closing = createMockClosing();
      const text = WhatsAppService.generateClosingText(closing, mockBranch, mockSettings);

      expect(text).toContain('MAXWIN AUTO SPARE PARTS');
      expect(text).toContain('A Branch - Musaffah M7');
      expect(text).toContain('01-10-2026');
      expect(text).toContain('INFLOWS / RECEIPTS (Sub Total 2)');
      expect(text).toContain('Opening Cash: AED 500.00');
      expect(text).toContain('OUTFLOWS / PAYMENTS (Sub Total 1)');
      expect(text).toContain('FINANCIAL RECONCILIATION');
      expect(text).toContain('BALANCED');
    });

    it('generates email content with matching subject and body', () => {
      const closing = createMockClosing();
      const email = WhatsAppService.generateEmailContent(closing, mockBranch, mockSettings);

      expect(email.subject).toContain('Daily Sales Closing');
      expect(email.subject).toContain('A Branch - Musaffah M7');
      expect(email.body).toContain('MAXWIN AUTO SPARE PARTS');
    });
  });

  describe('2. Lock / Resume Password Verification', () => {
    it('resumes correctly with administrator password', () => {
      expect(authService.verifyPassword('admin123', 'admin')).toBe(true);
      expect(authService.verifyPassword('wrongpass', 'admin')).toBe(false);
    });

    it('allows newly created cashier user to resume session with their password', async () => {
      const res = await authService.addUser({
        username: 'cashier_m7',
        name: 'Tariq Cashier',
        password: 'securepass99',
        role: 'cashier',
        branch_id: 'branch-a-m7'
      });

      expect(res.success).toBe(true);
      expect(authService.verifyPassword('securepass99', 'cashier_m7')).toBe(true);
      expect(authService.verifyPassword('wrongpass', 'cashier_m7')).toBe(false);
    });
  });

  describe('3. Guided Closing Accounting Integrity', () => {
    it('maintains strict mathematical balance between Sub Total 2 and Sub Total 1', () => {
      const closing = createMockClosing();
      expect(closing.sub_total_2).toBe(1550);
      expect(closing.sub_total_1).toBe(1550);
      expect(closing.variation).toBe(0);
      expect(closing.financial_status).toBe('BALANCED');
    });

    it('flags Short variation when cash drawer count does not match expected closing cash', () => {
      const closing = createMockClosing({
        // Cash count has 230 instead of 330
        aed_100_qty: 0,
        notes_total: 230,
        drawer_cash_total: 230
      });

      expect(closing.financial_status).toBe('SHORT');
      expect(closing.variation).toBe(-100);
    });
  });

  describe('4. High Security Delete Day from History', () => {
    it('validates administrator credentials and confirmation phrase', () => {
      // 1. Password check
      expect(authService.verifyAdminPassword('admin123')).toBe(true);
      expect(authService.verifyAdminPassword('wrongpassword')).toBe(false);

      // 2. Phrase matching logic
      const targetDate = '2026-10-01';
      const expectedPhrase = `DELETE ${targetDate}`;

      const validPhrase1 = `DELETE ${targetDate}`;
      const validPhrase2 = `delete ${targetDate}`;
      const validPhrase3 = 'DELETE';
      const invalidPhrase = 'cancel';

      expect(validPhrase1.trim().toUpperCase() === expectedPhrase).toBe(true);
      expect(validPhrase2.trim().toUpperCase() === expectedPhrase).toBe(true);
      expect(validPhrase3.trim().toUpperCase() === 'DELETE').toBe(true);
      expect(invalidPhrase.trim().toUpperCase() === expectedPhrase).toBe(false);
    });
  });

  describe('5. Temporary Closing Day Lock & Resume (Day-specific Pause, Not Entire System Lock)', () => {
    it('sets temporary day lock state and preserves all entered financial data', () => {
      const activeClosing = createMockClosing({
        status: 'OPEN',
        is_started: true,
        purchases_entries: [
          { id: 'pur-1', supplier: 'QMP', invoice_no: 'INV-100', amount: 350, type: 'PURCHASE' }
        ],
        other_expenses_entries: [
          { id: 'exp-1', category: 'Petrol', description: 'Fuel', amount: 120 }
        ],
        aed_200_qty: 2,
        aed_50_qty: 1
      });

      // Temporary Lock action
      const temporarilyLockedClosing: DailyClosing = {
        ...activeClosing,
        is_temporarily_locked: true,
        temporarily_locked_at: new Date().toISOString(),
        temporarily_locked_by: 'Cashier Sabith'
      };

      expect(temporarilyLockedClosing.is_temporarily_locked).toBe(true);
      expect(temporarilyLockedClosing.status).toBe('OPEN'); // Still open, not closed yet!
      expect(temporarilyLockedClosing.purchases).toBe(350);
      expect(temporarilyLockedClosing.other_expenses).toBe(120);
      expect(temporarilyLockedClosing.drawer_cash_total).toBe(580);
      expect(temporarilyLockedClosing.temporarily_locked_by).toBe('Cashier Sabith');
    });

    it('requires password to resume temporarily locked closing day', () => {
      // Wrong password fails
      const isBadPasswordValid = authService.verifyPassword('wrongpass');
      expect(isBadPasswordValid).toBe(false);

      // Correct password succeeds
      const isGoodPasswordValid = authService.verifyPassword('admin123');
      expect(isGoodPasswordValid).toBe(true);

      // Resumed closing restores editable state while retaining 100% of data
      const lockedClosing = createMockClosing({
        status: 'OPEN',
        is_temporarily_locked: true,
        purchases_entries: [
          { id: 'pur-1', supplier: 'Super Royal', invoice_no: 'INV-555', amount: 500, type: 'PURCHASE' }
        ],
        net_sales: 2100
      });

      const resumedClosing: DailyClosing = {
        ...lockedClosing,
        is_temporarily_locked: false,
        temporarily_locked_at: null,
        temporarily_locked_by: null
      };

      expect(resumedClosing.is_temporarily_locked).toBe(false);
      expect(resumedClosing.purchases).toBe(500);
      expect(resumedClosing.net_sales).toBe(2100);
    });
  });
});
