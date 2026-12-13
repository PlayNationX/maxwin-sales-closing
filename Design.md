# MAXWIN AUTO SPARE PARTS — SALES CLOSING PRO
## Digital Daily Cash Closing & Financial Reconciliation System

---

## 1. System Overview & Executive Summary

**SALES CLOSING PRO** is a production-grade, zero-placeholder daily cash closing, cash counting, and multi-branch financial reconciliation system built for **MAXWIN AUTO SPARE PARTS** (Abu Dhabi / United Arab Emirates). 

The application digitizes the physical paper daily cash statement (`DAILY STATEMENT 26-09-26.xlsx`) and ledger books across two operating branches:
* **A Branch M7** (Code: `M7`)
* **B Branch M6** (Code: `M6`)

The system enforces strict financial double-entry reconciliation: balancing total daily inflows (**Sub Total 2: Receipts**) against total daily outflows and closing balances (**Sub Total 1: Payments & Settlements**), computing mathematical variations to the exact fils, auditing physical drawer petty cash notes and coins, and managing customer credit pending balances across accounting days.

---

## 2. Core Business Rules & Financial Mathematics

All monetary calculations use fixed-point arithmetic (converted internally to fils: `1 AED = 100 fils`) to eliminate IEEE 754 floating-point rounding discrepancies.

### 2.1 Net Sales, Cash Sales, and VAT (5% UAE Rate)
* **Net Sales** ($NS$): Manual entry from ERP invoice totals. Mandatory for closing.
* **VAT Amount** ($VAT$): Automatically calculated as $5\%$ of Net Sales:
  $$VAT = NS \times 0.05$$
  *(Also manually editable if tax rounding differences occur in ERP invoices)*.
* **Cash Sales** ($CS$): Automatically derived as Net Sales minus VAT:
  $$CS = NS - VAT$$
  *(Also manually editable if non-cash tax adjustments exist)*.

### 2.2 Inflows: Sub Total 2 (Receipts)
Sub Total 2 represents all monetary inflows and starting funds available for the day:
$$\text{Sub Total 2} = \text{Opening Cash} + \text{Net Sales} + \text{Cash Advance Received} + \text{Cash Receipts}$$

Where:
* **Opening Cash**: Automatically inherited from the previous day's **Closing Cash** for the branch.
* **Net Sales**: Manual entry from ERP.
* **Cash Advance Received**: Total amount of customer cash advances received today (from Cash Advance Received Table).
* **Cash Receipts**: Total customer cash received against credit invoices (from Cash Receipts Table).

### 2.3 Outflows & Settlements: Sub Total 1 (Payments)
Sub Total 1 represents all funds disbursed, deposited, settled, or held in the business at the close of day:
$$\begin{aligned}
\text{Sub Total 1} = &\text{Cash Advance Settled} \\
&+ \text{Cash Transfer} \\
&+ \text{Purchases by Cash / Settlements (Net)} \\
&+ \text{Other Expenses} \\
&+ \text{Bank Transfer Received} \\
&+ \text{Card Payments Total (Network + ADCB 1 + ADCB 2)} \\
&+ \text{Closing Cash (Drawer Petty Cash + Pending Customers)} \\
&+ \text{Total Discounts \& Tips} \\
&+ \text{Cash Settled against Pending Invoices}
\end{aligned}$$

Where:
* **Cash Advance Settled**: Amount of previously received cash advances applied to today's invoices.
* **Cash Transfer**: Cash transferred to head office, owners, or safe.
* **Purchases by Cash**: Purchases minus supplier credit returns/refunds.
* **Other Expenses**: Petty cash operational expenses (petrol, tea, maintenance, consumables).
* **Bank Transfer Received**: Customer bank transfers received against today's sales.
* **Card Payments Total**: Card transactions from Network Swiping Machine, ADCB 1, and ADCB 2.
* **Closing Cash**: Sum of **Physical Drawer Cash** (in locker) + **Customer Pending Invoices**.
* **Total Discounts & Tips**: Total invoice discounts granted to customers (less customer tips).
* **Cash Settled against Pending Invoices**: Cash received from customers settling prior pending invoices.

### 2.4 Reconciliation, Variation, and Status Determination
$$\text{Variation} = \text{Sub Total 1} - \text{Sub Total 2}$$
$$\text{Grand Total} = \text{Sub Total 2} + \text{Variation} \equiv \text{Sub Total 1}$$

Reconciliation Status is determined strictly by the variance:
* **BALANCED**: $|\text{Variation}| < 0.005\text{ AED}$ (Exact zero variance).
* **SHORT**: $\text{Variation} < -0.005\text{ AED}$ (Physical funds are less than accounted collections).
* **EXCESS**: $\text{Variation} > +0.005\text{ AED}$ (Surplus funds present in drawer).

---

## 3. Physical Cash Counting & Locker Petty Cash

Cash counting tracks UAE Central Bank denominations:
* **Banknotes**: AED 1000, AED 500, AED 200, AED 100, AED 50, AED 20, AED 10, AED 5.
* **Coins**: Total AED coins value.

$$\text{Notes Total} = \sum (\text{Qty}_d \times d) \quad \text{for } d \in \{1000, 500, 200, 100, 50, 20, 10, 5\}$$
$$\text{Actual Drawer Cash (Petty Cash)} = \text{Notes Total} + \text{Coins Total}$$

### Closing Cash Integration Formula
$$\text{Closing Cash} = \text{Actual Drawer Cash} + \sum (\text{Customer Pending Invoices})$$

---

## 4. Pending Invoices Lifecycle & Automatic Forwarding

### 4.1 Daily Carry-Forward
1. Uncollected customer credit balances entered in the **Customer Pending Invoices Table** are carried forward automatically to consecutive days.
2. When creating a new daily statement, any open pending invoices from the branch's previous day are copied over so that outstanding debt remains visible on the statement until settled.

### 4.2 Invoice Settlement & Automatic Cut/Deduction
1. When a customer pays a pending invoice (recorded in the **Pending Invoices Settled Table**):
   * If the settled amount equals or exceeds the invoice balance, the invoice is **cut/removed** from the Customer Pending Table.
   * If the payment is partial, the invoice balance in the Customer Pending Table is **reduced** by the settled amount.
2. The settled cash amount is recorded as `cash_settled_pending` and included in Sub Total 1.

---

## 5. Branch Management & Security Architecture

### 5.1 Operating Branches
* **Branch A (M7)**: `id: "branch-m7"`, `name: "A Branch M7"`, `code: "M7"`, `location: "Mussafah M7, Abu Dhabi"`.
* **Branch B (M6)**: `id: "branch-m6"`, `name: "B Branch M6"`, `code: "M6"`, `location: "Mussafah M6, Abu Dhabi"`.

### 5.2 PIN Protection Protocol
* **Default PIN**: `1234` (stored in settings, changeable via Settings & PIN page).
* **Startup Authentication**:
  * On application load, if `sessionStorage.getItem('maxwin_authenticated_branch')` is absent, the `BranchPinAuthModal` is presented.
  * User selects their branch and enters the 4-digit PIN.
  * Correct PIN unlocks the terminal and activates the chosen branch.
* **Lock Terminal**: Cashiers can lock the terminal via the header lock button, requiring re-entry of the PIN.
* **Edit Protection**: Closed daily statements cannot be modified without entering the PIN.

---

## 6. Itemized Statement Tables

The application maintains 10 synchronized itemized tables supporting the daily statement:

| Table Name | Primary Fields | Key Formulas / Behaviors |
| :--- | :--- | :--- |
| **Purchases by Cash** | Type (Purchase/Return), Supplier, Invoice No, Amount, Notes | Net Purchases = Purchases $-$ Returns |
| **Other Expenses** | Category (Petrol, Tea, Consumables, etc.), Description, Car Details, Amount | Summed into Sub Total 1 |
| **Bank Transfers** | Customer Name, Invoice No, Amount | Feeds Bank Transfer row in Sub Total 1 |
| **Card Payments** | Terminal (Network, ADCB 1, ADCB 2), Invoice No, Approval Code, Amount | Network Total + ADCB 1 + ADCB 2 |
| **Cash Advance Received** | Customer Name, Receipt Serial No, Amount | Feeds Cash Adv Rec in Sub Total 2 |
| **Cash Advance Settled** | Customer Name, Invoice No, Amount | Feeds Adv Settled in Sub Total 1 |
| **Cash Receipts** | Customer Name, Invoice No, Notes, Amount | Credit collections into Sub Total 2 |
| **Discounts & Tips** | Invoice No, Customer (default "CASH"), Salesman (optional), Total Inv, Discount | Net Discount into Sub Total 1 |
| **Customer Pending** | Date, Invoice No, Customer, Salesman (optional), Amount, Notes | Forms Closing Cash; carried forward |
| **Pending Settled** | Date, Customer, Invoice No, Salesman (optional), Settled Amount | Cuts/deducts from Pending Customers |

---

## 7. UX & Interface Design Standards

### 7.1 Apple Human Interface Design
* Clean, minimal, high-contrast typography and subtle borders (`border-apple-gray-200/80 dark:border-apple-gray-800`).
* Smooth transitions, zero visual clutter, no placeholder or fake buttons.
* Dark / Light mode toggle with automatic system theme detection.

### 7.2 Usability & Data Entry Flow
* **First Field Auto-Focus**: Upon clicking "Add" in any table, cursor focus immediately returns to the first input field for rapid keyboard entry.
* **Optional Salesman**: Salesman selection allows `-- No Salesman (None) --` across Discounts, Pending Customers, and Pending Settled tables.
* **Default Discount Customer**: Defaults to `"CASH"` to minimize keystrokes during quick sales.
* **Date Uniformity**: All visible dates across tables, headers, modals, exports, and printouts follow the UAE standard `DD-MM-YYYY` (e.g., `28-09-2026`).
* **Title Integrity**: All arbitrary row and page numbers (e.g., `3.1 to 3.21`, `4.8`, `Page 4.9`) have been removed in favor of descriptive titles (`Daily Statement`, `Cash Drawer Count`, `Pending Customers`).

---

## 8. Export & Reporting Architecture

### 8.1 Printable Statement (`PrintService.printDailyClosing`)
Generates an A4 portrait document containing:
1. Canonical 2-column Daily Cash & Cheque Statement (Receipts vs Payments).
2. Physical Cash Drawer Denomination Count box (1000 to 5 AED + coins).
3. Itemized Purchases by Cash Table.
4. Itemized Other Expenses Table.
5. Itemized Bank Transfers Table.
6. Itemized Card Payments Table (Network & ADCB).
7. Itemized Cash Advance Received Table.
8. Itemized Cash Advance Settled Table.
9. Itemized Cash Receipts (Credit Invoices) Table.
10. Itemized Discounts & Customer Tips Table.
11. Itemized Customer Pending Invoices Table.
12. Itemized Pending Invoices Settled Today Table.
13. Cashier and Branch Manager signature sign-off lines.

### 8.2 Comprehensive Excel Workbook (`ExcelExportService.exportDailyClosing`)
Produces a multi-sheet `.xlsx` workbook containing:
* `Daily Statement`: Canonical 2-column receipt and payment statement.
* `Cash Count`: Detailed physical cash counting sheet.
* `Pending Customers`: Complete customer pending invoices statement.
* `Purchases`: Itemized cash purchases and credit returns.
* `Other Expenses`: Detailed categorized expense ledger.
* `Bank Transfers`: Customer direct bank transfer log.
* `Card Payments`: Swiping machine terminal batch records.
* `Adv Received`: Customer cash advances received log.
* `Adv Settled`: Customer advances settled against invoices.
* `Cash Receipts`: Cash collections against credit invoices.
* `Discounts`: Customer discounts and tips ledger.
* `Pending Settled`: Prior invoice settlements record.

---

## 9. Technology Stack

* **Frontend Framework**: React 18 with TypeScript 5
* **Build System**: Vite 6 (Optimized production bundles)
* **Styling**: Tailwind CSS with custom Apple design tokens
* **Icons**: Lucide React
* **Spreadsheet Processing**: SheetJS (XLSX)
* **Testing Suite**: Vitest (Unit and integration tests for calculation, storage, and export)
