import {
  DailyClosing,
  FinancialStatus,
  NoteQuantities
} from '../types';

export const AED_DENOMINATIONS = [1000, 500, 200, 100, 50, 20, 10, 5] as const;
export type Denomination = typeof AED_DENOMINATIONS[number];

/**
 * Converts AED amount to fils (integer minor unit: 1 AED = 100 fils)
 * Using Math.round to avoid IEEE 754 precision issues
 */
export function toFils(aed: number): number {
  if (isNaN(aed) || !isFinite(aed)) return 0;
  return Math.round(aed * 100);
}

/**
 * Converts fils back to AED (exact 2 decimal places)
 */
export function fromFils(fils: number): number {
  if (isNaN(fils) || !isFinite(fils)) return 0;
  return Math.round(fils) / 100;
}

/**
 * Normalizes any currency value to exact 2 decimal places
 */
export function normalizeCurrency(value: number): number {
  return fromFils(toFils(value));
}

/**
 * Calculates physical note total from AED banknote quantities
 */
export function calculateNotesTotal(quantities: NoteQuantities): number {
  const filsTotal =
    (quantities.aed_1000_qty || 0) * 1000 * 100 +
    (quantities.aed_500_qty || 0) * 500 * 100 +
    (quantities.aed_200_qty || 0) * 200 * 100 +
    (quantities.aed_100_qty || 0) * 100 * 100 +
    (quantities.aed_50_qty || 0) * 50 * 100 +
    (quantities.aed_20_qty || 0) * 20 * 100 +
    (quantities.aed_10_qty || 0) * 10 * 100 +
    (quantities.aed_5_qty || 0) * 5 * 100;

  return fromFils(filsTotal);
}

/**
 * Automatic VAT and Cash Sales calculation from Net Sales
 * Net Sales = Cash Sales + VAT (5%)
 * Cash Sales = Net Sales / 1.05
 * VAT = Net Sales - Cash Sales
 */
export function calculateVatAndCashSales(netSales: number): { cashSales: number; vatAmount: number } {
  const netFils = toFils(netSales);
  if (netFils <= 0) return { cashSales: 0, vatAmount: 0 };

  // In UAE: Net = CashSales * 1.05 => CashSales = Net / 1.05
  const cashFils = Math.round(netFils / 1.05);
  const vatFils = netFils - cashFils;

  return {
    cashSales: fromFils(cashFils),
    vatAmount: fromFils(vatFils)
  };
}

/**
 * Canonical Calculation for Daily Statement
 */
export function recalculateDailyStatement(closing: DailyClosing): DailyClosing {
  // 1. Inflow Table Sums
  const advanceRecFils = (closing.cash_advance_received_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const cashReceiptsFils = (closing.cash_receipt_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );

  // 2. Outflow Table Sums
  const advanceSettledFils = (closing.cash_advance_settled_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const purchasesFils = (closing.purchases_entries || []).reduce((sum, e) => {
    if (e.type === 'RETURN') {
      return sum - toFils(e.amount);
    }
    return sum + toFils(e.amount);
  }, 0);
  const otherExpensesFils = (closing.other_expenses_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const discountFils = (closing.discount_entries || []).reduce(
    (sum, e) => sum + toFils(e.discount_amount),
    0
  );
  const bankTransferFils = (closing.bank_transfer_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const cardNetworkFils = (closing.card_network_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const cardAdcb1Fils = (closing.card_adcb1_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const cardAdcb2Fils = (closing.card_adcb2_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const totalCardsFils = cardNetworkFils + cardAdcb1Fils + cardAdcb2Fils;

  // Pending Invoices Settled Sum
  const pendingSettledFils = (closing.pending_settled_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );

  const notesTotal = calculateNotesTotal({
    aed_1000_qty: closing.aed_1000_qty || 0,
    aed_500_qty: closing.aed_500_qty || 0,
    aed_200_qty: closing.aed_200_qty || 0,
    aed_100_qty: closing.aed_100_qty || 0,
    aed_50_qty: closing.aed_50_qty || 0,
    aed_20_qty: closing.aed_20_qty || 0,
    aed_10_qty: closing.aed_10_qty || 0,
    aed_5_qty: closing.aed_5_qty || 0
  });
  const coinsTotal = normalizeCurrency(closing.coins_total || 0);
  const drawerCashTotal = fromFils(toFils(notesTotal) + toFils(coinsTotal));

  // 4. Pending Amount Customers Table
  // Total Amount of Pending Amount + Drawer Cash (Petty Cash) = Closing Cash
  // (Holidays preserve their explicit opening/closing cash carry-forward)
  const pendingCustomersFils = (closing.pending_customer_entries || []).reduce(
    (sum, e) => sum + toFils(e.amount),
    0
  );
  const closingCashFils = closing.is_holiday
    ? toFils(closing.closing_cash || 0)
    : pendingCustomersFils + toFils(drawerCashTotal);

  // 5. Inflow Side (Sub total 2)
  // Sub total 2 = Opening Cash + Net Sales + Cash Advance Received + Cash Receipts
  const openingFils = toFils(closing.opening_cash || 0);
  const netSalesFils = toFils(closing.net_sales || 0);
  const subTotal2Fils = openingFils + netSalesFils + advanceRecFils + cashReceiptsFils;

  // 6. Outflow Side (Sub total 1)
  // Sub total 1 = Advance Settled + Cash Transfer + Purchases (Net) + Other Expenses + Bank Transfer + Card Payments + Closing Cash + Discounts
  // NOTE: "Cash Settled against Pending Invoices" is NOT calculated into Sub total 1 because these amounts already reduce Closing Cash.
  const cashTransferFils = toFils(closing.cash_transfer || 0);
  const subTotal1Fils =
    advanceSettledFils +
    cashTransferFils +
    purchasesFils +
    otherExpensesFils +
    bankTransferFils +
    totalCardsFils +
    closingCashFils +
    discountFils;

  // 7. Variation (3.19) & Status (3.20)
  // Variation = Sub total 1 - Sub total 2
  const variationFils = subTotal1Fils - subTotal2Fils;
  const variation = fromFils(variationFils);

  let financialStatus: FinancialStatus = 'BALANCED';
  if (variationFils < 0) {
    financialStatus = 'SHORT';
  } else if (variationFils > 0) {
    financialStatus = 'EXCESS';
  }

  // 8. Grand Total (3.21)
  // Grand Total = Sub Total 2 + Variation (which equals Sub Total 1)
  const grandTotal = fromFils(subTotal2Fils + variationFils);

  return {
    ...closing,
    cash_advance_received: fromFils(advanceRecFils),
    cash_receipts: fromFils(cashReceiptsFils),
    cash_advance_settled: fromFils(advanceSettledFils),
    purchases: fromFils(purchasesFils),
    other_expenses: fromFils(otherExpensesFils),
    discount_total: fromFils(discountFils),
    bank_transfer: fromFils(bankTransferFils),
    card_network_total: fromFils(cardNetworkFils),
    card_adcb1_total: fromFils(cardAdcb1Fils),
    card_adcb2_total: fromFils(cardAdcb2Fils),
    card_payments_total: fromFils(totalCardsFils),
    notes_total: notesTotal,
    coins_total: coinsTotal,
    drawer_cash_total: drawerCashTotal,
    closing_cash: fromFils(closingCashFils),
    cash_settled_pending: fromFils(pendingSettledFils),
    sub_total_1: fromFils(subTotal1Fils),
    sub_total_2: fromFils(subTotal2Fils),
    variation,
    financial_status: financialStatus,
    grand_total: grandTotal
  };
}

/**
 * Currency formatter for AED
 * e.g. AED 9,400.00
 */
export function formatAED(amount: number, showSign: boolean = false): string {
  const val = normalizeCurrency(amount);
  const absVal = Math.abs(val);
  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  if (showSign && val < 0) {
    return `-AED ${formatted}`;
  } else if (showSign && val > 0) {
    return `+AED ${formatted}`;
  }
  return `AED ${formatted}`;
}

/**
 * Formats variation for display with status, absolute value, and Apple-inspired color scheme
 */
export function getVariationDisplay(variation: number, financialStatus: FinancialStatus) {
  const absAmount = Math.abs(variation);
  const formattedAmount = formatAED(absAmount);

  switch (financialStatus) {
    case 'BALANCED':
      return {
        label: 'BALANCED',
        amount: formattedAmount,
        textColor: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
        borderColor: 'border-emerald-200 dark:border-emerald-800',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
      };
    case 'SHORT':
      return {
        label: 'SHORT',
        amount: formattedAmount,
        textColor: 'text-rose-600 dark:text-rose-400',
        bgColor: 'bg-rose-50 dark:bg-rose-950/40',
        borderColor: 'border-rose-200 dark:border-rose-800',
        badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
      };
    case 'EXCESS':
      return {
        label: 'EXCESS',
        amount: formattedAmount,
        textColor: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
        borderColor: 'border-emerald-200 dark:border-emerald-800',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
      };
  }
}
