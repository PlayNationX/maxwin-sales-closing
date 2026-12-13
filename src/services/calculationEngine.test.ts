import { describe, it, expect } from 'vitest';
import {
  calculateNotesTotal,
  calculateVatAndCashSales,
  recalculateDailyStatement,
  toFils,
  fromFils,
  formatAED,
  normalizeCurrency,
  AED_DENOMINATIONS
} from './calculationEngine';
import { DailyClosing } from '../types';

describe('21-Point Closing Statement Financial Engine', () => {
  it('calculates Banknote Quantities according to Table 4.8', () => {
    // AED 1000 x 5 = 5000, 500 x 2 = 1000, 200 x 1 = 200, 100 x 4 = 400, 50 x 2 = 100, 20 x 2 = 40, 10 x 3 = 30, 5 x 2 = 10 -> 6780
    const notesTotal = calculateNotesTotal({
      aed_1000_qty: 5,
      aed_500_qty: 2,
      aed_200_qty: 1,
      aed_100_qty: 4,
      aed_50_qty: 2,
      aed_20_qty: 2,
      aed_10_qty: 3,
      aed_5_qty: 2
    });
    expect(notesTotal).toBe(6780);
  });

  it('calculates Automatic VAT (5%) and Cash Sales from Net Sales (Rules 3.4 & 3.5)', () => {
    // If Net Sales = 10500.00 AED
    // Cash Sales = 10500 / 1.05 = 10000.00 AED
    // VAT 5% = 500.00 AED
    const { cashSales, vatAmount } = calculateVatAndCashSales(10500);
    expect(cashSales).toBe(10000);
    expect(vatAmount).toBe(500);
    expect(fromFils(toFils(cashSales) + toFils(vatAmount))).toBe(10500);
  });

  it('preserves exact currency precision without IEEE 754 floating-point drift', () => {
    const a = toFils(23.75);
    const b = toFils(0.10);
    const c = toFils(0.20);
    expect(fromFils(a + b + c)).toBe(24.05);

    // Variation precision
    const sub1 = toFils(129791.07);
    const sub2 = toFils(129800.11);
    expect(fromFils(sub1 - sub2)).toBe(-9.04);
  });

  it('calculates canonical 21-point statement with BALANCED status', () => {
    // Initial Draft Closing
    const draft: DailyClosing = {
      id: 'closing-M7-2026-09-26',
      date: '2026-09-26',
      branch_id: 'branch-m7',
      opening_cash: 2000, // 3.3
      net_sales: 10500, // 3.6
      cash_sales: 10000, // 3.4
      vat_amount: 500, // 3.5
      cash_advance_received: 0,
      cash_receipts: 0,
      sub_total_2: 0,

      cash_advance_settled: 0,
      cash_transfer: 950,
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

      variation: 0,
      financial_status: 'BALANCED',
      grand_total: 0,
      status: 'OPEN',

      aed_1000_qty: 2,
      aed_500_qty: 0,
      aed_200_qty: 0,
      aed_100_qty: 0,
      aed_50_qty: 0,
      aed_20_qty: 0,
      aed_10_qty: 0,
      aed_5_qty: 0,
      notes_total: 2000,
      coins_total: 0,
      drawer_cash_total: 2000, // Table 4.8: AED 2000

      cash_advance_received_entries: [
        { id: '1', customer: 'AL AMEEN MOTORS', amount: 500, serial_no: 'CR-101' }
      ], // 3.7 = 500
      cash_receipt_entries: [
        { id: '2', customer: 'GULF PARTS', amount: 300, invoice_no: 'INV-100', notes: 'Invoice settlement' }
      ], // 3.9 = 300

      // Total Inflows (Sub Total 2) = 2000 (Opening) + 10500 (Net Sales) + 500 (Adv Rec) + 300 (Receipts) = 13300 AED

      cash_advance_settled_entries: [
        { id: '3', customer: 'AL AMEEN MOTORS', amount: 500, invoice_no: 'INV-401' }
      ], // 3.8 = 500
      purchases_entries: [
        { id: '4', supplier: 'AL FALAH TRADING', invoice_no: 'PI-202', amount: 1500 }
      ], // 3.11 = 1500
      other_expenses_entries: [
        { id: '5', category: 'PETROL', description: 'Delivery Van', amount: 100, car_details: 'Toyota Van 4213' }
      ], // 3.12 = 100
      bank_transfer_entries: [
        { id: '6', customer: 'VIP AUTO', invoice_no: 'INV-888', amount: 2000 }
      ], // 3.14 = 2000
      discount_entries: [
        { id: '7', invoice_no: 'INV-10', customer: 'FAST REPAIR', salesman: 'SABITH', total_amount: 1000, discount_amount: 50 }
      ], // 3.13 = 50
      card_network_entries: [
        { id: '8', invoice_no: 'INV-11', approval_code: 'NET123', amount: 1200 }
      ],
      card_adcb1_entries: [
        { id: '9', invoice_no: 'INV-12', approval_code: 'ADCB456', amount: 800 }
      ],
      card_adcb2_entries: [],
      // Total Cards (3.15) = 1200 + 800 = 2000 AED

      // Pending Customers Table (4.9):
      pending_customer_entries: [
        { id: '10', date: '2026-09-26', invoice_no: 'INV-555', customer: 'DESERT SPEED', salesman: 'BIJU', amount: 4200 }
      ],
      pending_settled_entries: [],
      // 4.9 Total = 4200 + Drawer Cash (2000) = 6200 AED (3.16 Closing Cash)

      // Total Payments (Sub Total 1) =
      // 500 (Adv Settled) + 950 (Cash Transfer) + 1500 (Purchases) + 100 (Expenses) + 2000 (Bank Transfer) + 2000 (Cards) + 6200 (Closing Cash) + 50 (Discount)
      // = 13300 AED

      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: null,
      closed_by: null,
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null
    };

    const calculated = recalculateDailyStatement(draft);

    expect(calculated.cash_advance_received).toBe(500);
    expect(calculated.cash_receipts).toBe(300);
    expect(calculated.sub_total_2).toBe(13300); // 2000 + 10500 + 500 + 300

    expect(calculated.cash_advance_settled).toBe(500);
    expect(calculated.purchases).toBe(1500);
    expect(calculated.other_expenses).toBe(100);
    expect(calculated.discount_total).toBe(50);
    expect(calculated.bank_transfer).toBe(2000);
    expect(calculated.card_payments_total).toBe(2000);
    expect(calculated.drawer_cash_total).toBe(2000);
    expect(calculated.closing_cash).toBe(6200); // 4200 + 2000
    expect(calculated.sub_total_1).toBe(13300);

    expect(calculated.variation).toBe(0);
    expect(calculated.financial_status).toBe('BALANCED');
    expect(calculated.grand_total).toBe(13300);
  });

  it('accurately identifies SHORT variance when payments are less than receipts', () => {
    const draft: DailyClosing = {
      id: 'closing-M7-short',
      date: '2026-09-26',
      branch_id: 'branch-m7',
      opening_cash: 1000,
      net_sales: 5000,
      cash_sales: 4761.90,
      vat_amount: 238.10,
      cash_advance_received: 0,
      cash_receipts: 0,
      sub_total_2: 0,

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

      variation: 0,
      financial_status: 'BALANCED',
      grand_total: 0,
      status: 'OPEN',

      aed_1000_qty: 5,
      aed_500_qty: 0,
      aed_200_qty: 0,
      aed_100_qty: 0,
      aed_50_qty: 0,
      aed_20_qty: 0,
      aed_10_qty: 0,
      aed_5_qty: 0,
      notes_total: 5000,
      coins_total: 0,
      drawer_cash_total: 5000,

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
      pending_customer_entries: [], // No pending customers, so closing cash = 5000 (drawer only)
      pending_settled_entries: [],

      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: null,
      closed_by: null,
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null
    };

    // Sub 2 (Receipts) = 1000 + 5000 = 6000
    // Sub 1 (Payments) = Closing Cash (5000) = 5000
    // Variation = 5000 - 6000 = -1000 (SHORT)
    const calculated = recalculateDailyStatement(draft);
    expect(calculated.sub_total_2).toBe(6000);
    expect(calculated.sub_total_1).toBe(5000);
    expect(calculated.variation).toBe(-1000);
    expect(calculated.financial_status).toBe('SHORT');
    expect(calculated.grand_total).toBe(5000);
  });

  it('handles purchase returns by reducing net cash purchases', () => {
    const draft: any = {
      opening_cash: 0,
      net_sales: 0,
      cash_transfer: 0,
      purchases_entries: [
        { id: 'p1', supplier: 'QMP', invoice_no: '101', amount: 500, type: 'PURCHASE' },
        { id: 'p2', supplier: 'POWER MOVER', invoice_no: '102', amount: 300, type: 'PURCHASE' },
        { id: 'p3', supplier: 'QMP', invoice_no: '101-RET', amount: 150, type: 'RETURN' }
      ]
    };
    const calculated = recalculateDailyStatement(draft as DailyClosing);
    // Net purchases = 500 + 300 - 150 = 650 AED
    expect(calculated.purchases).toBe(650);
    expect(calculated.sub_total_1).toBe(650);
  });

  it('handles negative discounts (customer tips) correctly', () => {
    const draft: any = {
      opening_cash: 0,
      net_sales: 0,
      discount_entries: [
        { id: 'd1', invoice_no: '401', customer: 'VIP', salesman: 'SABITH', total_amount: 100, discount_amount: 25 },
        { id: 'd2', invoice_no: '402', customer: 'FAST', salesman: 'BIJU', total_amount: 50, discount_amount: -10 } // Tip
      ]
    };
    const calculated = recalculateDailyStatement(draft as DailyClosing);
    // Net discount = 25 - 10 = 15 AED
    expect(calculated.discount_total).toBe(15);
    expect(calculated.sub_total_1).toBe(15);
  });

  it('tracks cash settled against pending invoices without adding it to Sub Total 1 (as it already reduces Closing Cash)', () => {
    const draft: any = {
      opening_cash: 1000,
      net_sales: 1000,
      pending_settled_entries: [
        { id: 's1', customer: 'AL AMEEN', invoice_no: 'INV-10', salesman: 'SABITH', amount: 450 }
      ]
    };
    const calculated = recalculateDailyStatement(draft as DailyClosing);
    expect(calculated.cash_settled_pending).toBe(450);
    expect(calculated.sub_total_1).toBe(0);
  });

  it('resets drawer_cash_total and closing_cash to 0 when notes, coins, and pending entries are cleared', () => {
    const draft: any = {
      opening_cash: 0,
      net_sales: 0,
      drawer_cash_total: 1500,
      closing_cash: 50565,
      aed_1000_qty: 0,
      aed_500_qty: 0,
      coins_total: 0,
      pending_customer_entries: []
    };
    const calculated = recalculateDailyStatement(draft as DailyClosing);
    expect(calculated.drawer_cash_total).toBe(0);
    expect(calculated.closing_cash).toBe(0);
  });
});
