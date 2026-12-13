import { DailyClosing, Branch, AppSettings } from '../types';
import { formatAED, AED_DENOMINATIONS } from './calculationEngine';
import { formatReadableDate, formatDisplayDate, formatDateTime } from '../utils/date';

export class PrintService {
  /**
   * Prints the authentic 2-Column Daily Cash/Cheque Statement with All Itemized Tables
   */
  static printDailyClosing(closing: DailyClosing, branch: Branch, settings: AppSettings): void {
    const printWindow = window.open('', '_blank', 'width=900,height=1000');
    if (!printWindow) {
      alert('Please allow popups to print closing statement.');
      return;
    }

    const combinedSettledEntries: Array<{
      date: string;
      invoice_no: string;
      customer: string;
      method: string;
      salesman: string;
      notes: string;
      amount: number;
    }> = [];

    (closing.pending_settled_entries || []).forEach(e => {
      combinedSettledEntries.push({
        date: e.date,
        invoice_no: e.invoice_no || '-',
        customer: e.customer,
        method: 'Cash',
        salesman: e.salesman || '-',
        notes: e.notes || '-',
        amount: e.amount
      });
    });

    (closing.cash_advance_settled_entries || []).forEach(e => {
      combinedSettledEntries.push({
        date: e.invoice_date || closing.date,
        invoice_no: e.invoice_no || '-',
        customer: e.customer,
        method: 'Cash Advance',
        salesman: e.salesman || '-',
        notes: e.notes || (e.settlement_type === 'partial' ? 'Advance settled (partial)' : 'Advance settled'),
        amount: e.amount
      });
    });

    const totalAllSettledInvoices = combinedSettledEntries.reduce((sum, item) => sum + item.amount, 0);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Daily Statement - ${formatDisplayDate(closing.date)} - ${branch.name}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 8mm 10mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              color: #111;
              line-height: 1.35;
              margin: 0;
              padding: 5px;
              font-size: 11px;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #000;
              padding-bottom: 10px;
              margin-bottom: 14px;
            }
            .company-name {
              font-size: 20px;
              font-weight: 900;
              letter-spacing: 0.5px;
            }
            .app-title {
              font-size: 13px;
              font-weight: 700;
              color: #333;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-top: 2px;
            }
            .meta {
              display: flex;
              justify-content: space-between;
              margin-top: 8px;
              font-size: 11px;
              color: #444;
            }
            .statement-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 14px;
            }
            .panel {
              border: 1px solid #000;
            }
            .panel-header {
              background: #222;
              color: #fff;
              padding: 5px 8px;
              font-weight: 800;
              font-size: 11px;
              text-transform: uppercase;
              display: flex;
              justify-content: space-between;
            }
            table {
              width: 100%;
              border-collapse: separate;
              border-spacing: 0;
              box-sizing: border-box;
              font-size: 11px;
            }
            th, td {
              box-sizing: border-box;
              padding: 4px 7px;
              border-bottom: 1px solid #ddd;
            }
            /* Explicit column widths for fixed columns preventing WebKit fractional rounding misalignment */
            .col-idx { width: 28px; text-align: center; }
            .col-date { width: 72px; }
            .col-inv { width: 85px; }
            .col-salesman { width: 75px; }
            .col-amount { width: 80px; text-align: right; }
            .text-right {
              text-align: right;
            }
            .bold {
              font-weight: 700;
            }
            .subtotal-row {
              background: #f0f4f8;
              font-weight: 900;
              font-size: 12px;
              border-top: 2px solid #000;
              border-bottom: 2px solid #000;
            }
            .variation-row {
              background: #fff8e1;
              font-weight: 900;
              font-size: 12px;
            }
            .grand-row {
              background: #eefbf2;
              font-weight: 900;
              font-size: 13px;
              border-top: 2px solid #000;
              border-bottom: 2px solid #000;
            }
            .status-badge {
              display: inline-block;
              padding: 2px 8px;
              border-radius: 4px;
              font-weight: 800;
              font-size: 11px;
            }
            .balanced { background: #e8f5e9; color: #1b5e20; }
            .short { background: #ffebee; color: #b71c1c; }
            .excess { background: #fff8e1; color: #e65100; }
            .cash-count-section {
              margin-top: 14px;
              border: 1px solid #000;
              page-break-inside: avoid;
            }
            .itemized-card {
              margin-top: 14px;
              border: 1px solid #000;
              page-break-inside: avoid;
            }
            .itemized-header {
              background: #222;
              color: #fff;
              padding: 5px 8px;
              font-weight: 800;
              font-size: 11px;
              text-transform: uppercase;
              display: flex;
              justify-content: space-between;
            }
            .itemized-table {
              border-collapse: separate;
              border-spacing: 0;
              width: 100%;
              box-sizing: border-box;
            }
            .itemized-table th {
              box-sizing: border-box;
              background: #f0f4f8;
              font-weight: 700;
              font-size: 10px;
              text-transform: uppercase;
              padding: 4px 6px;
              border-bottom: 1px solid #bbb;
            }
            .itemized-table td {
              box-sizing: border-box;
              padding: 4px 6px;
              border-bottom: 1px solid #eee;
              font-size: 11px;
            }
            .empty-row td {
              text-align: center;
              color: #777;
              padding: 8px;
              font-style: italic;
            }
            .signature-box {
              margin-top: 25px;
              display: flex;
              justify-content: space-around;
              page-break-inside: avoid;
            }
            .sig-line {
              width: 200px;
              border-top: 1px solid #000;
              text-align: center;
              padding-top: 4px;
              font-size: 11px;
              font-weight: 600;
            }
            .footer {
              margin-top: 20px;
              padding-top: 8px;
              border-top: 1px dashed #aaa;
              display: flex;
              justify-content: space-between;
              font-size: 10px;
              color: #666;
            }
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-name">${settings.business.name}</div>
            <div class="app-title">Daily Cash & Cheque Statement</div>
            <div class="meta">
              <div><strong>Branch:</strong> ${branch.name} (${branch.code})</div>
              <div><strong>Date:</strong> ${formatDisplayDate(closing.date)}</div>
              <div><strong>Status:</strong> ${closing.is_holiday ? 'HOLIDAY' : closing.status}</div>
            </div>
          </div>

          ${closing.is_holiday ? `
            <div style="background: #eff6ff; border: 1.5px solid #2563eb; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px; text-align: center;">
              <div style="color: #1d4ed8; font-weight: 900; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">
                Official UAE Holiday — Zero Transactions
              </div>
              <div style="color: #2563eb; font-size: 11px; font-weight: 600; margin-top: 3px;">
                ${closing.holiday_name || 'Public Holiday / Shop Closure'} • Opening Cash (${formatAED(closing.opening_cash)}) Carried Forward to Next Trading Session
              </div>
            </div>
          ` : ''}

          <div class="statement-grid">
            <!-- Left Column: Receipts Side (Sub Total 2) -->
            <div class="panel">
              <div class="panel-header">
                <span>Receipts / Inflows</span>
                <span>Sub Total 2</span>
              </div>
              <table>
                <tr>
                  <td>Closing Date</td>
                  <td class="text-right bold">${formatDisplayDate(closing.date)}</td>
                </tr>
                <tr>
                  <td>Branch</td>
                  <td class="text-right bold">${branch.name}</td>
                </tr>
                <tr>
                  <td>Opening Cash</td>
                  <td class="text-right bold">${formatAED(closing.opening_cash)}</td>
                </tr>
                <tr>
                  <td>Net Sales (Manual ERP Entry)</td>
                  <td class="text-right bold">${formatAED(closing.net_sales)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>Cash Sales [Net Sales - VAT]</td>
                  <td class="text-right">${formatAED(closing.cash_sales)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>VAT (5%) [5% of Net Sales]</td>
                  <td class="text-right">${formatAED(closing.vat_amount)}</td>
                </tr>
                <tr>
                  <td>Cash Advance Received</td>
                  <td class="text-right bold">${formatAED(closing.cash_advance_received)}</td>
                </tr>
                <tr>
                  <td>Cash Receipts (Credit Invoices)</td>
                  <td class="text-right bold">${formatAED(closing.cash_receipts)}</td>
                </tr>
                <tr class="subtotal-row">
                  <td>SUB TOTAL 2 (TOTAL COLLECTIONS)</td>
                  <td class="text-right">${formatAED(closing.sub_total_2)}</td>
                </tr>
                <tr class="variation-row">
                  <td>VARIATION (Sub 1 - Sub 2)</td>
                  <td class="text-right">
                    ${closing.financial_status === 'SHORT' ? '-' : closing.financial_status === 'EXCESS' ? '+' : ''}${formatAED(closing.variation)}
                  </td>
                </tr>
                <tr class="grand-row">
                  <td>GRAND TOTAL (Sub 2 + Variation)</td>
                  <td class="text-right">${formatAED(closing.grand_total)}</td>
                </tr>
              </table>
            </div>

            <!-- Right Column: Payments Side (Sub Total 1) -->
            <div class="panel">
              <div class="panel-header">
                <span>Payments & Settlements</span>
                <span>Sub Total 1</span>
              </div>
              <table>
                <tr>
                  <td>Cash Advance Settled</td>
                  <td class="text-right bold">${formatAED(closing.cash_advance_settled)}</td>
                </tr>
                <tr>
                  <td>Cash Transfer Amount</td>
                  <td class="text-right bold">${formatAED(closing.cash_transfer)}</td>
                </tr>
                <tr>
                  <td>Purchases by Cash/Settlements (Net)</td>
                  <td class="text-right bold">${formatAED(closing.purchases)}</td>
                </tr>
                <tr>
                  <td>Other Expenses</td>
                  <td class="text-right bold">${formatAED(closing.other_expenses)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>Total Discounts & Tips</td>
                  <td class="text-right">${formatAED(closing.discount_total)}</td>
                </tr>
                <tr>
                  <td>Bank Transfer Received</td>
                  <td class="text-right bold">${formatAED(closing.bank_transfer)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>Network Card Payments</td>
                  <td class="text-right">${formatAED(closing.card_network_total)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>ADCB 1 Card Payments</td>
                  <td class="text-right">${formatAED(closing.card_adcb1_total)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>ADCB 2 Card Payments</td>
                  <td class="text-right">${formatAED(closing.card_adcb2_total)}</td>
                </tr>
                <tr>
                  <td>TOTAL CARD PAYMENTS (Network & ADCB)</td>
                  <td class="text-right bold">${formatAED(closing.card_payments_total)}</td>
                </tr>
                <tr style="color:#555;">
                  <td>Cash Settled against Pending Invoices (Info)</td>
                  <td class="text-right">${formatAED(closing.cash_settled_pending || 0)}</td>
                </tr>
                <tr>
                  <td>CLOSING CASH (Pending Cust + Drawer)</td>
                  <td class="text-right bold">${formatAED(closing.closing_cash)}</td>
                </tr>
                <tr class="subtotal-row">
                  <td>SUB TOTAL 1 (TOTAL PAYMENTS & SETTLEMENTS)</td>
                  <td class="text-right">${formatAED(closing.sub_total_1)}</td>
                </tr>
                <tr>
                  <td>FINANCIAL STATUS</td>
                  <td class="text-right">
                    <span class="status-badge ${closing.financial_status.toLowerCase()}">
                      ${closing.financial_status}
                    </span>
                  </td>
                </tr>
              </table>
            </div>
          </div>

          <!-- Cash Count Breakdown Table -->
          <div class="cash-count-section">
            <div class="panel-header">
              <span>Physical Cash Drawer Count Breakdown</span>
              <span>Locker Petty Cash</span>
            </div>
            <table>
              <tr>
                ${AED_DENOMINATIONS.map(d => {
                  const qKey = `aed_${d}_qty` as keyof typeof closing;
                  const q = (closing[qKey] as number) || 0;
                  return `
                    <td style="text-align:center; padding: 4px 2px;">
                      <strong>${d}</strong><br/>
                      × ${q}<br/>
                      <span style="font-size:10px;">${formatAED(q * d)}</span>
                    </td>
                  `;
                }).join('')}
                <td style="background:#fafafa; text-align:right; font-weight:700;">
                  Notes: ${formatAED(closing.notes_total)}<br/>
                  Coins: ${formatAED(closing.coins_total)}<br/>
                  <strong>Drawer Total: ${formatAED(closing.drawer_cash_total)}</strong>
                </td>
              </tr>
            </table>
          </div>

          <!-- Itemized Statement Tables -->
          <!-- 1. Purchases by Cash Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Purchases by Cash & Bill Settlements</span>
              <span>Net Purchases: ${formatAED(closing.purchases)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th style="width:110px;">Type</th>
                  <th>Supplier Name</th>
                  <th style="width:110px;">Invoice No</th>
                  <th>Notes</th>
                  <th class="text-right" style="width:110px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.purchases_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="6">No purchases or returns recorded for this date</td></tr>'
                  : (closing.purchases_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${e.type === 'RETURN' ? '<span style="color:#b71c1c;font-weight:700;">RETURN (REFUND)</span>' : 'PURCHASE'}</td>
                      <td class="bold">${e.supplier}</td>
                      <td>${e.invoice_no || '-'}</td>
                      <td>${e.notes || '-'}</td>
                      <td class="text-right bold">${e.type === 'RETURN' ? '-' : ''}${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="5">NET PURCHASES BY CASH TOTAL</td>
                  <td class="text-right">${formatAED(closing.purchases)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 2. Other Expenses Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Other Expenses Table</span>
              <span>Total: ${formatAED(closing.other_expenses)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th style="width:130px;">Category</th>
                  <th>Description</th>
                  <th style="width:140px;">Car Details</th>
                  <th class="text-right" style="width:110px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.other_expenses_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="5">No other expenses recorded for this date</td></tr>'
                  : (closing.other_expenses_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${e.category}</td>
                      <td class="bold">${e.description}</td>
                      <td>${e.car_details || '-'}</td>
                      <td class="text-right bold">${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="4">TOTAL OTHER EXPENSES</td>
                  <td class="text-right">${formatAED(closing.other_expenses)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 3. Bank Transfer Received Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Bank Transfer Received Table</span>
              <span>Total: ${formatAED(closing.bank_transfer)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th>Customer Name</th>
                  <th style="width:140px;">Invoice No</th>
                  <th class="text-right" style="width:120px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.bank_transfer_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="4">No bank transfers recorded for this date</td></tr>'
                  : (closing.bank_transfer_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td class="bold">${e.customer}</td>
                      <td>${e.invoice_no || '-'}</td>
                      <td class="text-right bold">${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="3">TOTAL BANK TRANSFERS RECEIVED</td>
                  <td class="text-right">${formatAED(closing.bank_transfer)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 4. Card Payments Received Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Card Payments Received (Network & ADCB)</span>
              <span>Total: ${formatAED(closing.card_payments_total)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th style="width:130px;">Terminal</th>
                  <th style="width:130px;">Invoice No</th>
                  <th>Approval Code</th>
                  <th class="text-right" style="width:120px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${((closing.card_network_entries || []).length === 0 && (closing.card_adcb1_entries || []).length === 0 && (closing.card_adcb2_entries || []).length === 0)
                  ? '<tr class="empty-row"><td colspan="5">No card payments recorded for this date</td></tr>'
                  : [
                      ...(closing.card_network_entries || []).map((e, i) => `
                        <tr>
                          <td>${i + 1}</td>
                          <td class="bold">Network</td>
                          <td>${e.invoice_no || '-'}</td>
                          <td>${e.approval_code || '-'}</td>
                          <td class="text-right bold">${formatAED(e.amount)}</td>
                        </tr>
                      `),
                      ...(closing.card_adcb1_entries || []).map((e, i) => `
                        <tr>
                          <td>${i + 1}</td>
                          <td class="bold">ADCB 1</td>
                          <td>${e.invoice_no || '-'}</td>
                          <td>${e.approval_code || '-'}</td>
                          <td class="text-right bold">${formatAED(e.amount)}</td>
                        </tr>
                      `),
                      ...(closing.card_adcb2_entries || []).map((e, i) => `
                        <tr>
                          <td>${i + 1}</td>
                          <td class="bold">ADCB 2</td>
                          <td>${e.invoice_no || '-'}</td>
                          <td>${e.approval_code || '-'}</td>
                          <td class="text-right bold">${formatAED(e.amount)}</td>
                        </tr>
                      `)
                    ].join('')}
                <tr class="subtotal-row">
                  <td colspan="4">TOTAL CARD PAYMENTS (Network: ${formatAED(closing.card_network_total)} | ADCB 1: ${formatAED(closing.card_adcb1_total)} | ADCB 2: ${formatAED(closing.card_adcb2_total)})</td>
                  <td class="text-right">${formatAED(closing.card_payments_total)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 5. Cash Advance Received Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Cash Advance Received Table</span>
              <span>Total: ${formatAED(closing.cash_advance_received)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th>Customer Name</th>
                  <th style="width:140px;">Receipt Serial No</th>
                  <th class="text-right" style="width:120px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.cash_advance_received_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="4">No cash advances received for this date</td></tr>'
                  : (closing.cash_advance_received_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td class="bold">${e.customer}</td>
                      <td>${e.serial_no || '-'}</td>
                      <td class="text-right bold">${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="3">TOTAL CASH ADVANCE RECEIVED</td>
                  <td class="text-right">${formatAED(closing.cash_advance_received)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 6. Cash Advance Settled Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Cash Advance Settled Table</span>
              <span>Total: ${formatAED(closing.cash_advance_settled)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th>Customer Name</th>
                  <th style="width:140px;">Invoice No</th>
                  <th class="text-right" style="width:120px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.cash_advance_settled_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="4">No cash advances settled for this date</td></tr>'
                  : (closing.cash_advance_settled_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td class="bold">${e.customer}</td>
                      <td>${e.invoice_no || '-'}</td>
                      <td class="text-right bold">${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="3">TOTAL CASH ADVANCE SETTLED</td>
                  <td class="text-right">${formatAED(closing.cash_advance_settled)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 7. Cash Receipts (Credit Invoices) Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Cash Receipts (Credit Invoices) Table</span>
              <span>Total: ${formatAED(closing.cash_receipts)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th>Customer Name</th>
                  <th style="width:140px;">Invoice No</th>
                  <th>Notes</th>
                  <th class="text-right" style="width:120px;">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.cash_receipt_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="5">No credit invoice cash receipts recorded for this date</td></tr>'
                  : (closing.cash_receipt_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td class="bold">${e.customer}</td>
                      <td>${e.invoice_no || '-'}</td>
                      <td>${e.notes || '-'}</td>
                      <td class="text-right bold">${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="4">TOTAL CASH RECEIPTS (CREDIT INVOICES)</td>
                  <td class="text-right">${formatAED(closing.cash_receipts)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 8. Discounts & Customer Tips Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Discounts & Customer Tips Table</span>
              <span>Total Net Discount: ${formatAED(closing.discount_total)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th style="width:120px;">Invoice No</th>
                  <th>Customer Name</th>
                  <th style="width:120px;">Salesman</th>
                  <th class="text-right" style="width:110px;">Total Inv (AED)</th>
                  <th class="text-right" style="width:120px;">Discount / Tip (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${(closing.discount_entries || []).length === 0
                  ? '<tr class="empty-row"><td colspan="6">No discounts or tips recorded for this date</td></tr>'
                  : (closing.discount_entries || []).map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${e.invoice_no || '-'}</td>
                      <td class="bold">${e.customer || 'CASH'}</td>
                      <td>${e.salesman || '-'}</td>
                      <td class="text-right">${formatAED(e.total_amount)}</td>
                      <td class="text-right bold">${formatAED(e.discount_amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="5">TOTAL NET DISCOUNTS</td>
                  <td class="text-right">${formatAED(closing.discount_total)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pending Invoices Settled Today Table -->
          <div class="itemized-card">
            <div class="itemized-header">
              <span>Pending Invoices Settled Today Table</span>
              <span>Total Settled: ${formatAED(totalAllSettledInvoices)}</span>
            </div>
            <table class="itemized-table">
              <thead>
                <tr>
                  <th style="width:25px;">#</th>
                  <th style="width:85px;">Date</th>
                  <th style="width:100px;">Invoice No</th>
                  <th>Customer Name</th>
                  <th style="width:85px;">Method</th>
                  <th style="width:95px;">Salesman</th>
                  <th>Notes</th>
                  <th class="text-right" style="width:105px;">Settled (AED)</th>
                </tr>
              </thead>
              <tbody>
                ${combinedSettledEntries.length === 0
                  ? '<tr class="empty-row"><td colspan="8">No pending invoices settled today</td></tr>'
                  : combinedSettledEntries.map((e, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${formatDisplayDate(e.date)}</td>
                      <td>${e.invoice_no}</td>
                      <td class="bold">${e.customer}</td>
                      <td><span style="display:inline-block; padding:1px 6px; border-radius:4px; font-weight:700; font-size:10px; ${e.method === 'Cash Advance' ? 'background:#dcfce7; color:#15803d;' : 'background:#e0f2fe; color:#0369a1;'}">${e.method}</span></td>
                      <td>${e.salesman}</td>
                      <td>${e.notes}</td>
                      <td class="text-right bold">${formatAED(e.amount)}</td>
                    </tr>
                  `).join('')}
                <tr class="subtotal-row">
                  <td colspan="7">TOTAL SETTLED AGAINST PENDING INVOICES</td>
                  <td class="text-right">${formatAED(totalAllSettledInvoices)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="signature-box">
            <div class="sig-line">Prepared By (Cashier)</div>
            <div class="sig-line">Verified & Closed By (Branch Manager)</div>
          </div>

          <div class="footer">
            <div>MAXWIN AUTO SPARE PARTS — SALES CLOSING PRO</div>
            <div>Printed: ${formatDateTime(new Date().toISOString())}</div>
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  /**
   * Prints the Pending Customers Table Sheet
   */
  static printPendingCustomers(closing: DailyClosing, branch: Branch, settings: AppSettings): void {
    const printWindow = window.open('', '_blank', 'width=750,height=900');
    if (!printWindow) return;

    let pendingSum = 0;
    const rowsHtml = (closing.pending_customer_entries || []).map((entry, idx) => {
      pendingSum += entry.amount;
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${formatDisplayDate(entry.date)}</td>
          <td>${entry.invoice_no}</td>
          <td>${entry.customer}</td>
          <td>${entry.salesman || '-'}</td>
          <td class="text-right bold">${formatAED(entry.amount)}</td>
          <td>${entry.notes || ''}</td>
        </tr>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Pending Customers - ${formatDisplayDate(closing.date)} - ${branch.name}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px; font-size: 12px; color: #111; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
            table { width: 100%; border-collapse: separate; border-spacing: 0; box-sizing: border-box; margin-top: 10px; }
            th, td { box-sizing: border-box; padding: 6px 10px; border-bottom: 1px solid #ddd; text-align: left; }
            th { background: #f5f5f7; font-weight: bold; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .total-row { font-weight: bold; background: #fafafa; }
            .grand-row { font-weight: 900; background: #eefbf2; font-size: 13px; border-top: 2px solid #000; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0 0 4px 0;">${settings.business.name}</h2>
            <h3 style="margin:0 0 4px 0;">CASH PENDING CUSTOMERS STATEMENT</h3>
            <p style="margin:0; font-size:12px;">Branch: <strong>${branch.name}</strong> | Date: <strong>${formatDisplayDate(closing.date)}</strong></p>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Inv No</th>
                <th>Customer Name</th>
                <th>Salesman</th>
                <th class="text-right">Amount (AED)</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || '<tr><td colspan="7" style="text-align:center; color:#888;">No pending customer entries</td></tr>'}
              <tr class="total-row">
                <td colspan="5">SUBTOTAL PENDING CUSTOMERS</td>
                <td class="text-right">${formatAED(pendingSum)}</td>
                <td></td>
              </tr>
              <tr class="total-row">
                <td colspan="5">CASH DRAWER COUNT (LOCKER PETTY CASH)</td>
                <td class="text-right">${formatAED(closing.drawer_cash_total)}</td>
                <td style="font-size:11px; color:#555;">From Cash Drawer Count</td>
              </tr>
              <tr class="grand-row">
                <td colspan="5">TOTAL CLOSING CASH</td>
                <td class="text-right">${formatAED(closing.closing_cash)}</td>
                <td style="font-size:11px; color:#2e7d32;">Feeds into Daily Statement Closing Cash</td>
              </tr>
            </tbody>
          </table>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }
}
