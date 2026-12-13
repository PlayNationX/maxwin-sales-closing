import * as XLSX from 'xlsx';
import { DailyClosing, Branch, AppSettings } from '../types';
import { formatReadableDate, formatDisplayDate, formatDateTime } from '../utils/date';
import { AED_DENOMINATIONS, toFils, fromFils, formatAED } from './calculationEngine';

export class ExcelExportService {
  /**
   * Pluggable workbook save handler (defaults to XLSX.writeFile, customizable in tests)
   */
  public static saveHandler: (wb: XLSX.WorkBook, fileName: string) => void = (wb, fileName) => {
    XLSX.writeFile(wb, fileName);
  };

  /**
   * Helper to auto-fit columns with safety margins
   */
  private static autoFitColumns(data: any[][]): Array<{ wch: number }> {
    const colWidths: number[] = [];
    data.forEach(row => {
      row.forEach((val, colIdx) => {
        const strVal = val != null ? String(val) : '';
        const len = strVal.length;
        if (!colWidths[colIdx] || len > colWidths[colIdx]) {
          colWidths[colIdx] = len;
        }
      });
    });
    return colWidths.map(w => ({ wch: Math.max(w + 3, 14) }));
  }

  /**
   * Downloads a workbook in the browser
   */
  private static saveWorkbook(wb: XLSX.WorkBook, fileName: string): void {
    this.saveHandler(wb, fileName);
  }

  /**
   * Export 1: Complete Daily Closing Statement Workbook Matching Print Statement
   * Contains Daily Statement, Cash Drawer Count, Pending Customers, and All Itemized Tables
   */
  static exportDailyClosing(closing: DailyClosing, branch: Branch, settings: AppSettings): void {
    const wb = XLSX.utils.book_new();

    const titleRows = [
      [settings.business.name],
      ['DAILY CASH & CHEQUE STATEMENT'],
      [`Branch: ${branch.name} (${branch.code})`, `Date: ${formatDisplayDate(closing.date)}`, `Closing Status: ${closing.status}`],
      [`Generated: ${formatDateTime(new Date().toISOString())}`],
      []
    ];

    const statementRows = [
      ['RECEIPTS / INFLOWS (SUB TOTAL 2)', 'AMOUNT (AED)', '', 'PAYMENTS & SETTLEMENTS (SUB TOTAL 1)', 'AMOUNT (AED)'],
      ['Date', formatDisplayDate(closing.date), '', 'Cash Advance Settled', closing.cash_advance_settled],
      ['Branch', branch.name, '', 'Cash Transfer Amount', closing.cash_transfer],
      ['Opening Cash (Yesterday Closing)', closing.opening_cash, '', 'Purchases by Cash/Settlements (Net)', closing.purchases],
      ['Net Sales (Manual ERP Entry)', closing.net_sales, '', 'Other Expenses', closing.other_expenses],
      ['Cash Sales [Net Sales - VAT]', closing.cash_sales, '', 'Total Discounts & Tips', closing.discount_total],
      ['VAT (5%) [5% of Net Sales]', closing.vat_amount, '', 'Bank Transfer Received', closing.bank_transfer],
      ['Cash Advance Received', closing.cash_advance_received, '', 'Network Card Payments', closing.card_network_total],
      ['Cash Receipts (Credit Invoices)', closing.cash_receipts, '', 'ADCB 1 Card Payments', closing.card_adcb1_total],
      ['', '', '', 'ADCB 2 Card Payments', closing.card_adcb2_total],
      ['', '', '', 'TOTAL CARD PAYMENTS (Network & ADCB)', closing.card_payments_total],
      ['', '', '', 'Cash Settled against Pending Invoices (Info)', closing.cash_settled_pending || 0],
      ['', '', '', 'CLOSING CASH (Pending Cust + Drawer)', closing.closing_cash],
      ['', '', '', '  • Cash Drawer (Petty Cash)', closing.drawer_cash_total],
      ['', '', '', '  • Customer Pending Invoices', closing.closing_cash - closing.drawer_cash_total],
      ['', '', '', '', ''],
      ['SUB TOTAL 2 (TOTAL COLLECTIONS)', closing.sub_total_2, '', 'SUB TOTAL 1 (TOTAL PAYMENTS & SETTLEMENTS)', closing.sub_total_1],
      ['VARIATION (Sub 1 - Sub 2)', closing.variation, '', 'FINANCIAL STATUS', closing.financial_status],
      ['GRAND TOTAL (Sub 2 + Variation)', closing.grand_total, '', 'Check Balance (Sub 1 = Grand Total)', closing.sub_total_1 === closing.grand_total ? 'MATCH' : 'MISMATCH']
    ];

    const ws = XLSX.utils.aoa_to_sheet([...titleRows, ...statementRows]);
    ws['!cols'] = [
      { wch: 42 },
      { wch: 18 },
      { wch: 4 },
      { wch: 44 },
      { wch: 18 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Daily Statement');

    // Sheet 2: Cash Count
    XLSX.utils.book_append_sheet(wb, this.createCashCountSheet(closing, branch, settings), 'Cash Count');

    // Sheet 3: Pending Customers
    XLSX.utils.book_append_sheet(wb, this.createPendingCustomersSheet(closing, branch, settings), 'Pending Customers');

    // Sheet 4: Purchases by Cash
    XLSX.utils.book_append_sheet(wb, this.createPurchasesSheet(closing), 'Purchases');

    // Sheet 5: Other Expenses
    XLSX.utils.book_append_sheet(wb, this.createOtherExpensesSheet(closing), 'Other Expenses');

    // Sheet 6: Bank Transfers
    XLSX.utils.book_append_sheet(wb, this.createBankTransfersSheet(closing), 'Bank Transfers');

    // Sheet 7: Card Payments
    XLSX.utils.book_append_sheet(wb, this.createCardPaymentsSheet(closing), 'Card Payments');

    // Sheet 8: Adv Received
    XLSX.utils.book_append_sheet(wb, this.createAdvReceivedSheet(closing), 'Adv Received');

    // Sheet 9: Adv Settled
    XLSX.utils.book_append_sheet(wb, this.createAdvSettledSheet(closing), 'Adv Settled');

    // Sheet 10: Cash Receipts
    XLSX.utils.book_append_sheet(wb, this.createCashReceiptsSheet(closing), 'Cash Receipts');

    // Sheet 11: Discounts & Tips
    XLSX.utils.book_append_sheet(wb, this.createDiscountsSheet(closing), 'Discounts');

    // Sheet 12: Pending Settled
    XLSX.utils.book_append_sheet(wb, this.createPendingSettledSheet(closing), 'Pending Settled');

    this.saveWorkbook(wb, `Maxwin_Daily_Statement_${closing.date}_${branch.code}.xlsx`);
  }

  /**
   * Helper sheet builders for reusable workbook generation
   */
  static createCashCountSheet(closing: DailyClosing, branch: Branch, settings: AppSettings): XLSX.WorkSheet {
    const countRows = [
      [settings.business.name],
      ['PHYSICAL CASH DRAWER COUNT'],
      [`Branch: ${branch.name}`, `Date: ${formatDisplayDate(closing.date)}`],
      [],
      ['DENOMINATION', 'QUANTITY', 'TOTAL (AED)'],
      ['AED 1,000 Note', closing.aed_1000_qty, closing.aed_1000_qty * 1000],
      ['AED 500 Note', closing.aed_500_qty, closing.aed_500_qty * 500],
      ['AED 200 Note', closing.aed_200_qty, closing.aed_200_qty * 200],
      ['AED 100 Note', closing.aed_100_qty, closing.aed_100_qty * 100],
      ['AED 50 Note', closing.aed_50_qty, closing.aed_50_qty * 50],
      ['AED 20 Note', closing.aed_20_qty, closing.aed_20_qty * 20],
      ['AED 10 Note', closing.aed_10_qty, closing.aed_10_qty * 10],
      ['AED 5 Note', closing.aed_5_qty, closing.aed_5_qty * 5],
      ['TOTAL VALUE OF NOTES', '', closing.notes_total],
      ['TOTAL COINS', '', closing.coins_total],
      ['ACTUAL DRAWER CASH (PETTY CASH)', '', closing.drawer_cash_total]
    ];
    const ws = XLSX.utils.aoa_to_sheet(countRows);
    ws['!cols'] = [{ wch: 28 }, { wch: 14 }, { wch: 18 }];
    return ws;
  }

  static createPendingCustomersSheet(closing: DailyClosing, branch: Branch, settings: AppSettings): XLSX.WorkSheet {
    const titleRows = [
      [settings.business.name],
      ['CASH PENDING CUSTOMERS STATEMENT'],
      [`Branch: ${branch.name} (${branch.code})`, `Date: ${formatDisplayDate(closing.date)}`],
      [`Generated: ${formatDateTime(new Date().toISOString())}`],
      []
    ];

    const header = ['#', 'DATE', 'INVOICE NO', 'CUSTOMER NAME', 'SALESMAN', 'AMOUNT (AED)', 'NOTES / DAYS'];

    let pendingSum = 0;
    const rows = (closing.pending_customer_entries || []).map((entry, idx) => {
      pendingSum += entry.amount;
      return [
        idx + 1,
        formatDisplayDate(entry.date),
        entry.invoice_no,
        entry.customer,
        entry.salesman || '',
        entry.amount,
        entry.notes || ''
      ];
    });

    const summaryRows = [
      [],
      ['', '', '', 'SUBTOTAL PENDING CUSTOMERS', '', pendingSum, ''],
      ['', '', '', 'CASH DRAWER (LOCKER PETTY CASH)', '', closing.drawer_cash_total, 'Automatic from Cash Count'],
      ['', '', '', 'TOTAL CLOSING CASH', '', closing.closing_cash, 'Feeds into Closing Cash Daily Statement']
    ];

    const wsData = [...titleRows, header, ...rows, ...summaryRows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 16 },
      { wch: 32 },
      { wch: 18 },
      { wch: 18 },
      { wch: 35 }
    ];
    return ws;
  }

  static createPurchasesSheet(closing: DailyClosing): XLSX.WorkSheet {
    const purchHeader = ['#', 'TYPE', 'SUPPLIER NAME', 'INVOICE NO', 'NOTES', 'AMOUNT (AED)'];
    const purchRows = (closing.purchases_entries || []).map((e, i) => [
      i + 1,
      e.type === 'RETURN' ? 'RETURN (REFUND)' : 'PURCHASE',
      e.supplier,
      e.invoice_no,
      e.notes || '',
      e.type === 'RETURN' ? -e.amount : e.amount
    ]);
    const wsPurch = XLSX.utils.aoa_to_sheet([['PURCHASES BY CASH & BILL SETTLEMENTS'], [], purchHeader, ...purchRows, ['', '', '', '', 'NET CASH PURCHASES', closing.purchases]]);
    wsPurch['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 30 }, { wch: 18 }, { wch: 20 }, { wch: 18 }];
    return wsPurch;
  }

  static createOtherExpensesSheet(closing: DailyClosing): XLSX.WorkSheet {
    const expHeader = ['#', 'CATEGORY', 'DESCRIPTION', 'CAR DETAILS (IF PETROL)', 'AMOUNT (AED)'];
    const expRows = (closing.other_expenses_entries || []).map((e, i) => [
      i + 1,
      e.category,
      e.description,
      e.car_details || '',
      e.amount
    ]);
    const wsExp = XLSX.utils.aoa_to_sheet([['OTHER EXPENSES TABLE'], [], expHeader, ...expRows, ['', '', 'TOTAL EXPENSES', '', closing.other_expenses]]);
    wsExp['!cols'] = [{ wch: 6 }, { wch: 20 }, { wch: 30 }, { wch: 25 }, { wch: 18 }];
    return wsExp;
  }

  static createBankTransfersSheet(closing: DailyClosing): XLSX.WorkSheet {
    const bankHeader = ['#', 'CUSTOMER NAME', 'INVOICE NO', 'AMOUNT (AED)'];
    const bankRows = (closing.bank_transfer_entries || []).map((e, i) => [
      i + 1,
      e.customer,
      e.invoice_no,
      e.amount
    ]);
    const wsBank = XLSX.utils.aoa_to_sheet([['BANK TRANSFERS RECEIVED TABLE'], [], bankHeader, ...bankRows, ['', 'TOTAL BANK TRANSFERS', '', closing.bank_transfer]]);
    wsBank['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 20 }];
    return wsBank;
  }

  static createCardPaymentsSheet(closing: DailyClosing): XLSX.WorkSheet {
    const cardRows: any[][] = [
      ['NETWORK CARD SWIPING MACHINE'],
      ['#', 'INVOICE NO', 'APPROVAL CODE', 'AMOUNT (AED)']
    ];
    (closing.card_network_entries || []).forEach((e, i) => {
      cardRows.push([i + 1, e.invoice_no, e.approval_code, e.amount]);
    });
    cardRows.push(['', '', 'NETWORK TOTAL', closing.card_network_total]);
    cardRows.push([]);
    cardRows.push(['ADCB 1 CARD SWIPING MACHINE']);
    cardRows.push(['#', 'INVOICE NO', 'APPROVAL CODE', 'AMOUNT (AED)']);
    (closing.card_adcb1_entries || []).forEach((e, i) => {
      cardRows.push([i + 1, e.invoice_no, e.approval_code, e.amount]);
    });
    cardRows.push(['', '', 'ADCB 1 TOTAL', closing.card_adcb1_total]);
    cardRows.push([]);
    cardRows.push(['ADCB 2 CARD SWIPING MACHINE']);
    cardRows.push(['#', 'INVOICE NO', 'APPROVAL CODE', 'AMOUNT (AED)']);
    (closing.card_adcb2_entries || []).forEach((e, i) => {
      cardRows.push([i + 1, e.invoice_no, e.approval_code, e.amount]);
    });
    cardRows.push(['', '', 'ADCB 2 TOTAL', closing.card_adcb2_total]);
    cardRows.push([]);
    cardRows.push(['', '', 'TOTAL CARD PAYMENTS', closing.card_payments_total]);

    const wsCards = XLSX.utils.aoa_to_sheet(cardRows);
    wsCards['!cols'] = [{ wch: 6 }, { wch: 18 }, { wch: 20 }, { wch: 20 }];
    return wsCards;
  }

  static createAdvReceivedSheet(closing: DailyClosing): XLSX.WorkSheet {
    const advRecHeader = ['#', 'CUSTOMER NAME', 'AMOUNT (AED)', 'RECEIPT BOOK SERIAL NO'];
    const advRecRows = (closing.cash_advance_received_entries || []).map((e, i) => [
      i + 1,
      e.customer,
      e.amount,
      e.serial_no
    ]);
    const wsAdvRec = XLSX.utils.aoa_to_sheet([['CASH ADVANCE RECEIVED TABLE'], [], advRecHeader, ...advRecRows, ['', 'TOTAL RECEIVED', closing.cash_advance_received, '']]);
    wsAdvRec['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 25 }];
    return wsAdvRec;
  }

  static createAdvSettledSheet(closing: DailyClosing): XLSX.WorkSheet {
    const advSetHeader = ['#', 'CUSTOMER NAME', 'AMOUNT (AED)', 'INVOICE NO'];
    const advSetRows = (closing.cash_advance_settled_entries || []).map((e, i) => [
      i + 1,
      e.customer,
      e.amount,
      e.invoice_no
    ]);
    const wsAdvSet = XLSX.utils.aoa_to_sheet([['CASH ADVANCE SETTLED TABLE'], [], advSetHeader, ...advSetRows, ['', 'TOTAL SETTLED', closing.cash_advance_settled, '']]);
    wsAdvSet['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 20 }];
    return wsAdvSet;
  }

  static createCashReceiptsSheet(closing: DailyClosing): XLSX.WorkSheet {
    const cashRecHeader = ['#', 'CUSTOMER NAME', 'INVOICE NO', 'NOTES', 'AMOUNT (AED)'];
    const cashRecRows = (closing.cash_receipt_entries || []).map((e, i) => [
      i + 1,
      e.customer,
      e.invoice_no,
      e.notes || '',
      e.amount
    ]);
    const wsCashRec = XLSX.utils.aoa_to_sheet([['CASH RECEIPTS TABLE (CREDIT INVOICES)'], [], cashRecHeader, ...cashRecRows, ['', '', '', 'TOTAL RECEIPTS', closing.cash_receipts]]);
    wsCashRec['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 25 }, { wch: 18 }];
    return wsCashRec;
  }

  static createDiscountsSheet(closing: DailyClosing): XLSX.WorkSheet {
    const discHeader = ['#', 'INVOICE NO', 'CUSTOMER NAME', 'SALESMAN', 'TOTAL AMOUNT (AED)', 'DISCOUNT AMOUNT (AED)'];
    const discRows = (closing.discount_entries || []).map((e, i) => [
      i + 1,
      e.invoice_no,
      e.customer,
      e.salesman || '',
      e.total_amount,
      e.discount_amount
    ]);
    const wsDisc = XLSX.utils.aoa_to_sheet([['DISCOUNTS & TIPS TABLE'], [], discHeader, ...discRows, ['', '', '', 'TOTAL NET DISCOUNT', '', closing.discount_total]]);
    wsDisc['!cols'] = [{ wch: 6 }, { wch: 16 }, { wch: 30 }, { wch: 18 }, { wch: 20 }, { wch: 22 }];
    return wsDisc;
  }

  static createPendingSettledSheet(closing: DailyClosing): XLSX.WorkSheet {
    const pendSetHeader = ['#', 'DATE', 'CUSTOMER NAME', 'INVOICE NO', 'SALESMAN', 'NOTES', 'SETTLED AMOUNT (AED)'];
    const pendSetRows = (closing.pending_settled_entries || []).map((e, i) => [
      i + 1,
      formatDisplayDate(e.date),
      e.customer,
      e.invoice_no,
      e.salesman || '',
      e.notes || '',
      e.amount
    ]);
    const wsPendSet = XLSX.utils.aoa_to_sheet([['PENDING INVOICES SETTLED TABLE'], [], pendSetHeader, ...pendSetRows, ['', '', '', '', '', 'TOTAL SETTLED PENDING', closing.cash_settled_pending || 0]]);
    wsPendSet['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 30 }, { wch: 18 }, { wch: 18 }, { wch: 25 }, { wch: 22 }];
    return wsPendSet;
  }

  /**
   * Export 2: Customer Pending Sheet
   */
  static exportPendingCustomers(closing: DailyClosing, branch: Branch, settings: AppSettings): void {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, this.createPendingCustomersSheet(closing, branch, settings), 'Pending Customers');
    this.saveWorkbook(wb, `Maxwin_Cash_Pending_${closing.date}_${branch.code}.xlsx`);
  }

  /**
   * Export 3: Complete Itemized Tables Workbook
   */
  static exportItemizedTables(closing: DailyClosing, branch: Branch, settings: AppSettings): void {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, this.createAdvReceivedSheet(closing), 'Adv Received');
    XLSX.utils.book_append_sheet(wb, this.createAdvSettledSheet(closing), 'Adv Settled');
    XLSX.utils.book_append_sheet(wb, this.createCashReceiptsSheet(closing), 'Cash Receipts');
    XLSX.utils.book_append_sheet(wb, this.createBankTransfersSheet(closing), 'Bank Transfers');
    XLSX.utils.book_append_sheet(wb, this.createDiscountsSheet(closing), 'Discounts');
    XLSX.utils.book_append_sheet(wb, this.createCardPaymentsSheet(closing), 'Card Payments');
    XLSX.utils.book_append_sheet(wb, this.createPurchasesSheet(closing), 'Purchases');
    XLSX.utils.book_append_sheet(wb, this.createOtherExpensesSheet(closing), 'Other Expenses');
    XLSX.utils.book_append_sheet(wb, this.createPendingSettledSheet(closing), 'Pending Settled');
    this.saveWorkbook(wb, `Maxwin_Statement_Tables_${closing.date}_${branch.code}.xlsx`);
  }

  /**
   * Export 4: Closing History Excel
   */
  static exportClosingHistory(
    closings: DailyClosing[],
    branches: Branch[],
    settings: AppSettings,
    dateRangeLabel: string
  ): void {
    const wb = XLSX.utils.book_new();

    const titleRows = [
      [settings.business.name],
      ['CLOSING HISTORY REPORT'],
      [`Filter / Range: ${dateRangeLabel}`, `Generated: ${formatDateTime(new Date().toISOString())}`],
      []
    ];

    const header = [
      'DATE',
      'BRANCH',
      'OPENING CASH (AED)',
      'NET SALES (AED)',
      'CASH SALES (AED)',
      'VAT 5% (AED)',
      'SUB TOTAL 2 / INFLOWS (AED)',
      'SUB TOTAL 1 / PAYMENTS (AED)',
      'CLOSING CASH (AED)',
      'DRAWER CASH (AED)',
      'VARIATION (AED)',
      'FINANCIAL STATUS',
      'CLOSING STATUS',
      'CLOSED AT'
    ];

    const branchMap = new Map(branches.map(b => [b.id, b.name]));

    const rows = closings.map(c => [
      c.date,
      branchMap.get(c.branch_id) || c.branch_id,
      c.opening_cash,
      c.net_sales,
      c.cash_sales,
      c.vat_amount,
      c.sub_total_2,
      c.sub_total_1,
      c.closing_cash,
      c.drawer_cash_total,
      c.variation,
      c.financial_status,
      c.status,
      c.closed_at ? formatDateTime(c.closed_at) : ''
    ]);

    const wsData = [...titleRows, header, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = this.autoFitColumns([header, ...rows]);

    XLSX.utils.book_append_sheet(wb, ws, 'Closing History');
    this.saveWorkbook(wb, `Maxwin_Closing_History_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  /**
   * Export 5: Cash Variance & Reconciliation Report Excel
   */
  static exportVarianceReport(
    closings: DailyClosing[],
    branches: Branch[],
    settings: AppSettings,
    dateRangeLabel: string
  ): void {
    const wb = XLSX.utils.book_new();

    const titleRows = [
      [settings.business.name],
      ['CASH VARIANCE & RECONCILIATION REPORT'],
      [`Period: ${dateRangeLabel}`, `Generated: ${formatDateTime(new Date().toISOString())}`],
      []
    ];

    const header = [
      'DATE',
      'BRANCH',
      'SUB TOTAL 2 / RECEIPTS (AED)',
      'SUB TOTAL 1 / PAYMENTS (AED)',
      'VARIATION (AED)',
      'STATUS',
      'NET SALES (AED)',
      'CLOSING CASH (AED)',
      'DRAWER CASH (AED)',
      'CLOSING STATE'
    ];

    const branchMap = new Map(branches.map(b => [b.id, b.name]));

    const rows = closings.map(c => [
      c.date,
      branchMap.get(c.branch_id) || c.branch_id,
      c.sub_total_2,
      c.sub_total_1,
      c.variation,
      c.financial_status,
      c.net_sales,
      c.closing_cash,
      c.drawer_cash_total,
      c.status
    ]);

    const wsData = [...titleRows, header, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = this.autoFitColumns([header, ...rows]);

    XLSX.utils.book_append_sheet(wb, ws, 'Variance Report');
    this.saveWorkbook(wb, `Maxwin_Variance_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  /**
   * Export 6: Monthly Summary Excel
   */
  static exportMonthlySummary(
    closings: DailyClosing[],
    branches: Branch[],
    settings: AppSettings,
    monthLabel: string
  ): void {
    const wb = XLSX.utils.book_new();

    const closedList = closings.filter(c => c.status === 'CLOSED');
    let totalNetSalesFils = 0;
    let totalCashSalesFils = 0;
    let totalVatFils = 0;
    let totalSubTotal2Fils = 0;
    let totalSubTotal1Fils = 0;
    let totalClosingCashFils = 0;
    let totalDrawerCashFils = 0;
    let totalShortFils = 0;
    let totalExcessFils = 0;
    let balancedCount = 0;
    let shortCount = 0;
    let excessCount = 0;

    closedList.forEach(c => {
      totalNetSalesFils += toFils(c.net_sales);
      totalCashSalesFils += toFils(c.cash_sales);
      totalVatFils += toFils(c.vat_amount);
      totalSubTotal2Fils += toFils(c.sub_total_2);
      totalSubTotal1Fils += toFils(c.sub_total_1);
      totalClosingCashFils += toFils(c.closing_cash);
      totalDrawerCashFils += toFils(c.drawer_cash_total);

      if (c.financial_status === 'BALANCED') {
        balancedCount++;
      } else if (c.financial_status === 'SHORT') {
        shortCount++;
        totalShortFils += Math.abs(toFils(c.variation));
      } else if (c.financial_status === 'EXCESS') {
        excessCount++;
        totalExcessFils += toFils(c.variation);
      }
    });

    const summaryRows = [
      [settings.business.name],
      ['MONTHLY CASH CLOSING SUMMARY'],
      [`Month: ${monthLabel}`, `Total Days Closed: ${closedList.length}`],
      [],
      ['METRIC', 'VALUE'],
      ['Total Closed Days', closedList.length],
      ['Balanced Days', balancedCount],
      ['Short Days', shortCount],
      ['Excess Days', excessCount],
      ['Total Net Sales (AED)', fromFils(totalNetSalesFils)],
      ['Total Cash Sales (AED)', fromFils(totalCashSalesFils)],
      ['Total VAT 5% (AED)', fromFils(totalVatFils)],
      ['Total Sub Total 2 / Inflows (AED)', fromFils(totalSubTotal2Fils)],
      ['Total Sub Total 1 / Payments (AED)', fromFils(totalSubTotal1Fils)],
      ['Total Closing Cash (AED)', fromFils(totalClosingCashFils)],
      ['Total Physical Drawer Cash (AED)', fromFils(totalDrawerCashFils)],
      ['Total Short Amount (AED)', fromFils(totalShortFils)],
      ['Total Excess Amount (AED)', fromFils(totalExcessFils)],
      ['Net Variance (AED)', fromFils(totalSubTotal1Fils - totalSubTotal2Fils)]
    ];

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 38 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Monthly Summary');

    this.saveWorkbook(wb, `Maxwin_Monthly_Summary_${monthLabel}.xlsx`);
  }

  /**
   * Export 7: Single Cash Count Sheet
   */
  static exportCashCount(closing: DailyClosing, branch: Branch, settings: AppSettings): void {
    const wb = XLSX.utils.book_new();

    const titleRows = [
      [settings.business.name],
      ['PHYSICAL CASH DRAWER COUNT SHEET'],
      [`Branch: ${branch.name}`, `Date: ${closing.date}`],
      []
    ];

    const countRows = [
      ['DENOMINATION', 'QUANTITY', 'MULTIPLIER', 'TOTAL (AED)'],
      ...AED_DENOMINATIONS.map(d => {
        const qKey = `aed_${d}_qty` as keyof typeof closing;
        const q = (closing[qKey] as number) || 0;
        return [`AED ${d} Note`, q, d, q * d];
      }),
      ['TOTAL NOTES AMOUNT', '', '', closing.notes_total],
      ['TOTAL COINS', '', '', closing.coins_total],
      ['ACTUAL DRAWER CASH', '', '', closing.drawer_cash_total]
    ];

    const ws = XLSX.utils.aoa_to_sheet([...titleRows, ...countRows]);
    ws['!cols'] = [{ wch: 25 }, { wch: 12 }, { wch: 14 }, { wch: 18 }];

    XLSX.utils.book_append_sheet(wb, ws, 'Cash Count');
    this.saveWorkbook(wb, `Maxwin_Cash_Count_${closing.date}_${branch.code}.xlsx`);
  }
}
