import { DailyClosing, Branch, AppSettings } from '../types';
import { formatAED } from './calculationEngine';
import { formatFullDate, formatDateTime } from '../utils/date';

export class WhatsAppService {
  /**
   * Generates a beautifully formatted WhatsApp statement text for Maxwin Auto Spare Parts.
   */
  static generateClosingText(closing: DailyClosing, branch: Branch, settings: AppSettings): string {
    const isClosed = closing.status === 'CLOSED';
    const statusEmoji =
      closing.financial_status === 'BALANCED'
        ? '✅ BALANCED'
        : closing.financial_status === 'SHORT'
        ? `⚠️ SHORT (-${formatAED(Math.abs(closing.variation))})`
        : `ℹ️ EXCESS (+${formatAED(closing.variation)})`;

    let text = `*${settings.business.name.toUpperCase()}*\n`;
    text += `📍 *Branch:* ${branch.name} (${branch.code})\n`;
    text += `📅 *Date:* ${formatFullDate(closing.date)}\n`;
    text += `🔐 *Status:* ${isClosed ? 'OFFICIALLY CLOSED' : 'DRAFT IN PROGRESS'}\n`;
    text += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    text += `📊 *FINANCIAL RECONCILIATION*\n`;
    text += `• *Financial Result:* ${statusEmoji}\n`;
    text += `• *Variation:* ${closing.variation >= 0 ? '+' : ''}${formatAED(closing.variation)}\n`;
    text += `• *Cash Drawer Total:* ${formatAED(closing.drawer_cash_total)}\n`;
    text += `• *Closing Cash:* ${formatAED(closing.closing_cash)}\n\n`;

    text += `📥 *INFLOWS / RECEIPTS (Sub Total 2): ${formatAED(closing.sub_total_2)}*\n`;
    text += `  • Opening Cash: ${formatAED(closing.opening_cash)}\n`;
    text += `  • Net Sales (ERP): ${formatAED(closing.net_sales)}\n`;
    text += `     - Cash Sales: ${formatAED(closing.cash_sales)}\n`;
    text += `     - VAT (5%): ${formatAED(closing.vat_amount)}\n`;
    if (closing.cash_advance_received > 0) {
      text += `  • Cash Advance Received: ${formatAED(closing.cash_advance_received)}\n`;
    }
    if (closing.cash_receipts > 0) {
      text += `  • Cash Receipts (Credit): ${formatAED(closing.cash_receipts)}\n`;
    }
    text += `\n`;

    text += `📤 *OUTFLOWS / PAYMENTS (Sub Total 1): ${formatAED(closing.sub_total_1)}*\n`;
    if (closing.purchases > 0) {
      text += `  • Purchases by Cash: ${formatAED(closing.purchases)}\n`;
    }
    if (closing.other_expenses > 0) {
      text += `  • Other Expenses: ${formatAED(closing.other_expenses)}\n`;
    }
    if (closing.card_payments_total > 0) {
      text += `  • Card Payments Total: ${formatAED(closing.card_payments_total)}\n`;
      if (closing.card_network_total > 0) text += `     - Network Card: ${formatAED(closing.card_network_total)}\n`;
      if (closing.card_adcb1_total > 0) text += `     - ADCB 1 Card: ${formatAED(closing.card_adcb1_total)}\n`;
      if (closing.card_adcb2_total > 0) text += `     - ADCB 2 Card: ${formatAED(closing.card_adcb2_total)}\n`;
    }
    if (closing.bank_transfer > 0) {
      text += `  • Bank Transfers: ${formatAED(closing.bank_transfer)}\n`;
    }
    if (closing.discount_total !== 0) {
      text += `  • Discounts & Tips: ${formatAED(closing.discount_total)}\n`;
    }
    if (closing.cash_advance_settled > 0) {
      text += `  • Cash Advance Settled: ${formatAED(closing.cash_advance_settled)}\n`;
    }
    if (closing.cash_transfer > 0) {
      text += `  • Cash Transfer to Safe: ${formatAED(closing.cash_transfer)}\n`;
    }
    if (closing.cash_settled_pending > 0) {
      text += `  • Settled Against Pending: ${formatAED(closing.cash_settled_pending)}\n`;
    }
    text += `  • Closing Cash In Hand: ${formatAED(closing.closing_cash)}\n\n`;

    text += `💵 *PHYSICAL CASH IN DRAWER: ${formatAED(closing.drawer_cash_total)}*\n`;
    text += `  • 1000s: ${closing.aed_1000_qty} | 500s: ${closing.aed_500_qty} | 200s: ${closing.aed_200_qty}\n`;
    text += `  • 100s: ${closing.aed_100_qty} | 50s: ${closing.aed_50_qty} | 20s: ${closing.aed_20_qty}\n`;
    text += `  • 10s: ${closing.aed_10_qty} | 5s: ${closing.aed_5_qty} | Coins: ${formatAED(closing.coins_total)}\n\n`;

    if (isClosed && closing.closed_at) {
      text += `🔒 *Closed By:* ${closing.closed_by || branch.name}\n`;
      text += `🕒 *Closed Time:* ${formatDateTime(closing.closed_at)}\n`;
    }

    text += `━━━━━━━━━━━━━━━━━━━━\n`;
    text += `_MAXWIN Sales Closing Pro • UAE_`;

    return text;
  }

  /**
   * Opens WhatsApp directly with the pre-filled statement text.
   * If a phone number is provided (e.g. +971501234567), sends directly to that recipient.
   */
  static shareOnWhatsApp(closing: DailyClosing, branch: Branch, settings: AppSettings, phoneNumber?: string): void {
    const text = this.generateClosingText(closing, branch, settings);
    const encodedText = encodeURIComponent(text);

    let cleanPhone = (phoneNumber || '').replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('00')) {
      cleanPhone = cleanPhone.substring(2);
    } else if (cleanPhone.startsWith('05') && cleanPhone.length === 10) {
      cleanPhone = '971' + cleanPhone.substring(1);
    }

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /**
   * Generates email subject and body for email sharing.
   */
  static generateEmailContent(closing: DailyClosing, branch: Branch, settings: AppSettings): { subject: string; body: string } {
    const subject = `Daily Sales Closing - ${branch.name} - ${closing.date} [${closing.financial_status}]`;
    const body = this.generateClosingText(closing, branch, settings);
    return { subject, body };
  }

  /**
   * Triggers mailto link to open email client.
   */
  static shareViaEmail(closing: DailyClosing, branch: Branch, settings: AppSettings, recipient?: string): void {
    const { subject, body } = this.generateEmailContent(closing, branch, settings);
    const mailtoUrl = `mailto:${recipient || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
  }
}
