export type FinancialStatus = 'BALANCED' | 'SHORT' | 'EXCESS';
export type ClosingStatus = 'OPEN' | 'COUNTING' | 'READY_TO_CLOSE' | 'CLOSED';

export interface Branch {
  id: string;
  code: string;
  name: string;
  address?: string;
  phone?: string;
  incharge?: string;
  color?: string;
  is_default?: boolean;
  is_active: boolean;
  pin?: string;
}

// Cash Advance Received Table (Customer name, amount and Cash Receipt book serial number)
export interface CashAdvanceReceivedEntry {
  id: string;
  customer: string;
  amount: number;
  serial_no: string;
  customer_bank?: string;
  shop_bank?: string;
  date?: string;
}

// Cash Advance Settled Table (Customer name, Amount & Invoice number)
export interface CashAdvanceSettledEntry {
  id: string;
  customer: string;
  amount: number;
  invoice_no: string;
  invoice_date?: string;
  salesman?: string;
  settlement_type?: 'full' | 'partial';
  original_amount?: number;
  remaining_amount?: number;
  notes?: string;
}

// Cash Receipt Table (Customer's Cash Received against Credit Invoices: Customer name, Invoice number & amount)
export interface CashReceiptEntry {
  id: string;
  customer: string;
  invoice_no: string;
  amount: number;
  notes?: string;
}

// Discount Table (Invoice number, Customer, Salesman, Total amount & Discounted amount - supports negative tips)
export interface DiscountEntry {
  id: string;
  invoice_no: string;
  customer: string;
  salesman?: string;
  total_amount: number;
  discount_amount: number; // Can be negative if customer gave extra tip
}

// Network Card Table (payments received through Network card swiping machine)
export interface NetworkCardEntry {
  id: string;
  amount: number;
  approval_code?: string;
  invoice_no?: string;
}

// ADCB 1 Card Table (payments received through ADCB 1 card swiping machine)
export interface Adcb1CardEntry {
  id: string;
  amount: number;
  approval_code?: string;
  invoice_no?: string;
}

// ADCB 2 Card Table (payments received through ADCB 2 card swiping machine)
export interface Adcb2CardEntry {
  id: string;
  amount: number;
  approval_code?: string;
  invoice_no?: string;
}

// Purchases by Cash / Bill Settlements (Supports Purchase outflow and Return refund inflow)
export interface CashPurchaseEntry {
  id: string;
  type?: 'PURCHASE' | 'RETURN'; // Default 'PURCHASE', 'RETURN' if cash returned from supplier
  supplier: string;
  invoice_no: string;
  amount: number;
  notes?: string;
}

// Other Expenses (Category, description, car name and number if petrol, amount)
export interface OtherExpenseEntry {
  id: string;
  category: string;
  description: string;
  car_details?: string;
  amount: number;
}

// Bank Transfer Received (Customer name, invoice number, amount, customer bank, shop bank, advance flag)
export interface BankTransferEntry {
  id: string;
  customer: string;
  invoice_no: string;
  amount: number;
  customer_bank?: string;
  shop_bank?: string;
  is_advance?: boolean;
}

// Cash Counting (AED Denominations: 1000, 500, 200, 100, 50, 20, 10, 5 + Coins)
export interface NoteQuantities {
  aed_1000_qty: number;
  aed_500_qty: number;
  aed_200_qty: number;
  aed_100_qty: number;
  aed_50_qty: number;
  aed_20_qty: number;
  aed_10_qty: number;
  aed_5_qty: number;
}

// Pending Amount Customers Table (Date, Inv No, Customer, Salesman, Amount, Notes)
export interface PendingCustomerEntry {
  id: string;
  date: string;
  invoice_no: string;
  customer: string;
  salesman?: string;
  amount: number;
  notes?: string;
}

// Pending Invoices Settled Table (Customer cash received against pending invoices)
export interface PendingSettledEntry {
  id: string;
  pending_entry_id?: string;
  date: string;
  customer: string;
  invoice_no: string;
  salesman?: string;
  amount: number; // Settled amount (partial or full)
  original_pending_amount?: number;
  notes?: string;
}

// Daily Closing Statement Model
export interface DailyClosing {
  id: string;
  date: string; // Date: Automatic (Editable)
  branch_id: string; // Branch: Automatic (Dropdown: A Branch M7, B Branch M6)
  
  // Inflows (Receipts side / Sub Total 2)
  opening_cash: number; // Opening Cash: Automatic [yesterday's closing cash]
  cash_sales: number; // Cash Sales: Automatic [Net Sales - VAT] (editable)
  vat_amount: number; // VAT (5%): Automatic [5% of Net Sales] (editable)
  net_sales: number; // Net Sales: Manual Entry From ERP (Mandatory)
  cash_advance_received: number; // Total from Cash Advance Received Table
  cash_receipts: number; // Total from Cash Receipt Table (Customer cash received against credit invoices)
  sub_total_2: number; // Sub Total 2: Opening Cash + Net Sales + Cash Advance Received + Cash Receipts

  // Outflows & Deductions (Payments side / Sub Total 1)
  cash_advance_settled: number; // Total from Cash Advance Settled Table
  cash_transfer: number; // Manual Entry of Cash Transfer Amount
  purchases: number; // Purchases by Cash / Settlements (Purchases minus Returns)
  other_expenses: number; // Other Expenses (from Other Expenses table)
  discount_total: number; // Total Discount (including negative tips)
  bank_transfer: number; // Bank Transfer received (from Bank Transfer table)
  card_network_total: number; // Network Card total
  card_adcb1_total: number; // ADCB 1 Card total
  card_adcb2_total: number; // ADCB 2 Card total
  card_payments_total: number; // Total Card Payments (Network + ADCB 1 + ADCB 2)
  closing_cash: number; // Closing Cash: Total of Pending Amount Customers Table + Cash Drawer Petty Cash
  cash_settled_pending: number; // Total amount settled against pending invoices (informational list & total; not calculated into Sub Total 1 as it already reduces Closing Cash)
  sub_total_1: number; // Sub Total 1: Cash Advance Settled + Cash Transfer + Purchases + Other Expenses + Bank Transfer + Card Payments + Closing Cash + Discounts

  // Reconciliation
  variation: number; // Sub total 1 - Sub total 2
  financial_status: FinancialStatus; // Balanced / Short / Excess
  grand_total: number; // Sub total 2 + Variation (= Sub total 1)
  status: ClosingStatus;

  // Physical Cash Counting
  aed_1000_qty: number;
  aed_500_qty: number;
  aed_200_qty: number;
  aed_100_qty: number;
  aed_50_qty: number;
  aed_20_qty: number;
  aed_10_qty: number;
  aed_5_qty: number;
  notes_total: number;
  coins_total: number;
  drawer_cash_total: number; // Cash Drawer Amount / Petty Cash on Locker

  // Tables Data
  cash_advance_received_entries: CashAdvanceReceivedEntry[];
  cash_advance_settled_entries: CashAdvanceSettledEntry[];
  cash_receipt_entries: CashReceiptEntry[];
  purchases_entries: CashPurchaseEntry[];
  other_expenses_entries: OtherExpenseEntry[];
  discount_entries: DiscountEntry[];
  bank_transfer_entries: BankTransferEntry[];
  card_network_entries: NetworkCardEntry[];
  card_adcb1_entries: Adcb1CardEntry[];
  card_adcb2_entries: Adcb2CardEntry[];
  pending_customer_entries: PendingCustomerEntry[];
  pending_settled_entries: PendingSettledEntry[];

  // Metadata
  is_started?: boolean;
  started_at?: string | null;
  started_by?: string | null;
  wizard_step?: number;
  is_temporarily_locked?: boolean;
  temporarily_locked_at?: string | null;
  temporarily_locked_by?: string | null;
  session_heartbeat?: SessionHeartbeat | null;
  // Feature 4: Automated Zero-Sale Holiday Marking
  is_holiday?: boolean;
  holiday_name?: string | null;
  closure_type?: 'HOLIDAY' | 'MAINTENANCE' | 'WEEKLY_OFF' | 'PUBLIC_HOLIDAY' | 'OFF_DAY' | null;
  last_modified_by?: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  closed_by: string | null;
  reopened_at: string | null;
  reopened_by: string | null;
  reopen_reason: string | null;
}

export interface SessionHeartbeat {
  user_id: string;
  username: string;
  timestamp: string; // ISO string
  tab_id: string;
}

export interface CustomerMaster {
  id: string;
  name: string;
  is_active: boolean;
  phone?: string;
  created_at?: string;
}

// Feature 2: Dynamic Quick-Expense Tile Grid
export interface QuickExpenseTile {
  id: string;
  icon: string;
  label: string;
  category: string;
  defaultDescription: string;
}

// Feature 3: Debtor Ageing Analysis
export type AgeingBucket = '0-30' | '31-60' | '61-90' | '90+';

export interface DebtorAgeingSummary {
  bucket: AgeingBucket;
  label: string;
  minDays: number;
  maxDays: number;
  count: number;
  totalAmount: number;
  color: string;
  badgeClass: string;
}

// Feature 4: Automated Zero-Sale Holiday Marking
export interface UAEHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  type: 'PUBLIC_HOLIDAY' | 'MAINTENANCE' | 'OFF_DAY';
}

export interface BusinessSettings {
  name: string;
  pin: string; // System PIN (Changeable)
  currency: string;
  vat_rate: number; // 5%
  logo?: string; // Business logo Data URL / URL
  monthly_target?: number; // Target cash sales for % achievement metric
}

export interface AppSettings {
  business: BusinessSettings;
  appearance: 'light' | 'dark' | 'system';
  company_logo?: string; // Optional top-level company logo
}

export interface AppBackup {
  version: string;
  timestamp: string;
  appName: string;
  businessName: string;
  settings: AppSettings;
  branches: Branch[];
  dailyClosings: DailyClosing[];
  salesmen?: Salesman[];
}

export interface Salesman {
  id: string;
  name: string;
  branch_id?: string; // 'all' or specific branch ID (e.g. 'branch-a-m7')
  is_active: boolean;
  created_at?: string;
}

export type UserRole = 'admin' | 'cashier';

export interface UserAccount {
  id: string;
  username: string;
  name: string;
  password?: string;
  role: UserRole;
  branch_id?: string; // 'all' or specific branch ID
  is_active: boolean;
  created_at: string;
  last_login?: string;
}

export type CloudSyncStatus = 'connected' | 'syncing' | 'offline' | 'unconfigured' | 'error';


