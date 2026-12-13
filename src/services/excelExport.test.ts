import { describe, it, expect, vi } from 'vitest';
import { ExcelExportService } from './excelExport';
import { DailyClosing } from '../types';
import { DEFAULT_SETTINGS, DEFAULT_BRANCHES } from './storage';

describe('Excel Export Service', () => {
  it('generates 21-point statement, pending customers, and itemized tables workbooks', () => {
    const saveMock = vi.fn();
    const originalSave = ExcelExportService.saveHandler;
    ExcelExportService.saveHandler = saveMock;

    const mockClosing: DailyClosing = {
      id: 'closing-test-1',
      date: '2026-09-26',
      branch_id: DEFAULT_BRANCHES[0].id,
      opening_cash: 2000,
      net_sales: 10500,
      cash_sales: 10000,
      vat_amount: 500,
      cash_advance_received: 500,
      cash_receipts: 300,
      sub_total_2: 13300,

      cash_advance_settled: 500,
      cash_transfer: 1000,
      purchases: 1500,
      other_expenses: 100,
      discount_total: 50,
      bank_transfer: 2000,
      card_network_total: 1200,
      card_adcb1_total: 800,
      card_adcb2_total: 0,
      card_payments_total: 2000,
      closing_cash: 6200,
      sub_total_1: 13300,

      variation: 0,
      financial_status: 'BALANCED',
      grand_total: 13300,
      status: 'CLOSED',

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
      drawer_cash_total: 2000,

      cash_advance_received_entries: [
        { id: '1', customer: 'AL AMEEN MOTORS', amount: 500, serial_no: 'CR-101' }
      ],
      cash_receipt_entries: [
        { id: '2', customer: 'GULF PARTS', amount: 300, invoice_no: 'INV-101', notes: 'Ref settlement' }
      ],
      cash_advance_settled_entries: [
        { id: '3', customer: 'AL AMEEN MOTORS', amount: 500, invoice_no: 'INV-401' }
      ],
      purchases_entries: [
        { id: '4', supplier: 'AL FALAH TRADING', invoice_no: 'PI-202', amount: 1500 }
      ],
      other_expenses_entries: [
        { id: '5', category: 'PETROL', description: 'Delivery Van', amount: 100, car_details: 'Van 4213' }
      ],
      discount_entries: [
        { id: '6', invoice_no: 'INV-10', customer: 'FAST REPAIR', salesman: 'SABITH', total_amount: 1000, discount_amount: 50 }
      ],
      bank_transfer_entries: [
        { id: '7', customer: 'VIP AUTO', invoice_no: 'INV-888', amount: 2000 }
      ],
      card_network_entries: [
        { id: '8', invoice_no: 'INV-11', approval_code: 'NET123', amount: 1200 }
      ],
      card_adcb1_entries: [
        { id: '9', invoice_no: 'INV-12', approval_code: 'ADCB456', amount: 800 }
      ],
      card_adcb2_entries: [],
      pending_customer_entries: [
        { id: '10', date: '2026-09-26', invoice_no: 'INV-555', customer: 'DESERT SPEED', salesman: 'BIJU', amount: 4200 }
      ],
      cash_settled_pending: 0,
      pending_settled_entries: [],

      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      closed_at: new Date().toISOString(),
      closed_by: 'M7 Cashier',
      reopened_at: null,
      reopened_by: null,
      reopen_reason: null
    };

    // 1. Export Daily Closing Statement
    ExcelExportService.exportDailyClosing(mockClosing, DEFAULT_BRANCHES[0], DEFAULT_SETTINGS);
    expect(saveMock).toHaveBeenCalled();
    expect(saveMock.mock.calls[0][1]).toContain('Maxwin_Daily_Statement_2026-09-26');

    // 2. Export Pending Customers
    ExcelExportService.exportPendingCustomers(mockClosing, DEFAULT_BRANCHES[0], DEFAULT_SETTINGS);
    expect(saveMock).toHaveBeenCalledTimes(2);
    expect(saveMock.mock.calls[1][1]).toContain('Maxwin_Cash_Pending_2026-09-26');

    // 3. Export Itemized Tables
    ExcelExportService.exportItemizedTables(mockClosing, DEFAULT_BRANCHES[0], DEFAULT_SETTINGS);
    expect(saveMock).toHaveBeenCalledTimes(3);
    expect(saveMock.mock.calls[2][1]).toContain('Maxwin_Statement_Tables_2026-09-26');

    // 4. Export Cash Count
    ExcelExportService.exportCashCount(mockClosing, DEFAULT_BRANCHES[0], DEFAULT_SETTINGS);
    expect(saveMock).toHaveBeenCalledTimes(4);

    // 5. Export Closing History
    ExcelExportService.exportClosingHistory([mockClosing], DEFAULT_BRANCHES, DEFAULT_SETTINGS, 'September 2026');
    expect(saveMock).toHaveBeenCalledTimes(5);

    // 6. Export Monthly Summary
    ExcelExportService.exportMonthlySummary([mockClosing], DEFAULT_BRANCHES, DEFAULT_SETTINGS, '2026-09');
    expect(saveMock).toHaveBeenCalledTimes(6);

    // 7. Export Variance Report
    ExcelExportService.exportVarianceReport([mockClosing], DEFAULT_BRANCHES, DEFAULT_SETTINGS, 'September 2026');
    expect(saveMock).toHaveBeenCalledTimes(7);

    ExcelExportService.saveHandler = originalSave;
  });
});
