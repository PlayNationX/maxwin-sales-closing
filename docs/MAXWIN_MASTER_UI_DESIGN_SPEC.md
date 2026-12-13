# MAXWIN Sales Closing Pro — Master UI/UX Redesign Specification & System Blueprint

> **Target Audience for this document:** External UI-builder AI agents (e.g. v0 by Vercel, Claude Artifacts, Lovable.dev, Bolt.new, Cursor, Galileo AI, Figma AI) or senior frontend design engineers tasked with redesigning the dashboard, pages, and interactive workflows of **MAXWIN Sales Closing Pro**.

---

## 1. Executive Product Overview

* **Product Name:** MAXWIN Sales Closing Pro
* **Industry Domain:** Retail & Wholesale Automotive Spare Parts / Commercial POS Cash Reconciliation
* **Jurisdiction / Locale:** United Arab Emirates (Abu Dhabi, Sharjah, Dubai)
* **Currency & Tax Regime:** UAE Dirham (`AED`), fils (`0.00`), standard `5%` UAE Federal VAT
* **Core Value Proposition:**
  An ultra-fast, high-precision, tactile end-of-day (EOD) financial closing workspace. It replaces chaotic paper registers, calculator tally slips, and scattered POS slips with an Apple-grade, 16-step guided reconciliation wizard, multi-branch ledger, cash drawer denomination counter, credit ageing guard, and one-tap WhatsApp executive reporting.

---

## 2. Design System, Aesthetics & Visual Tokens

The user experience follows **Apple Cupertino (macOS Sonoma / iOS 18 / visionOS)** aesthetics. It blends glassmorphism with high information density, high contrast, and tactile mechanical feedback.

### 2.1 Theme & Surface Tokens
* **Design Philosophy:** Clean, distraction-free, translucent glass surfaces, rounded corners, subtle multi-layered borders.
* **Light Mode:**
  * Background: Canvas Gray `#F5F5F7`
  * Glass Surface: `rgba(255, 255, 255, 0.78)` with `backdrop-filter: blur(20px) saturate(180%)`
  * Card Borders: `1px solid rgba(0, 0, 0, 0.08)`
  * Card Elevation: `box-shadow: 0 4px 24px -1px rgba(0, 0, 0, 0.06), 0 2px 8px -1px rgba(0, 0, 0, 0.04)`
* **Dark Mode:**
  * Background: OLED Pure Dark `#000000` / Midnight `#0C0C0E`
  * Glass Surface: `rgba(28, 28, 30, 0.75)` with `backdrop-filter: blur(24px) saturate(190%)`
  * Card Borders: `1px solid rgba(255, 255, 255, 0.10)`
  * Elevated Borders: `1px solid rgba(255, 255, 255, 0.16)`
* **Border Radii:**
  * Application Modals: `rounded-[28px]` or `rounded-[32px]`
  * Metric Cards: `rounded-2xl` (`16px`) to `rounded-3xl` (`24px`)
  * Buttons & Form Inputs: `rounded-xl` (`12px`) or `rounded-2xl` (`14px`)
  * Pill Badges: `rounded-full`

### 2.2 Color Palette & Semantic Roles
* **Primary Brand Blue:** `#0071E3` (Apple Blue) — Active tabs, primary CTAs, active wizard step, spotlight borders.
* **Inflows & Sales (Sub Total 2):** Electric Cyan / Sky Blue (`#0EA5E9` / `#38BDF8`) — Net Sales, VAT, Cash Advances Received, Cash Receipts.
* **Outflows & Payments (Sub Total 1):** Vivid Purple / Indigo (`#8B5CF6` / `#A855F7`) & Warm Amber (`#F59E0B`) — Purchases, Expenses, Card Settlements, Safe Bankings.
* **Reconciliation Balanced:** Emerald Mint (`#10B981` / `#34C759`) — Status `BALANCED`, zero cash variation, confirmed closings.
* **Reconciliation Short / Danger:** Coral Rose / Ruby Crimson (`#EF4444` / `#FF3B30`) — Status `SHORT`, cash shortage, overdue bills, delete actions.
* **Reconciliation Excess:** Electric Indigo / Blue (`#6366F1`) — Status `EXCESS`, surplus cash.
* **Typography & Tabular Numbers:**
  * Font Family: `system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif`
  * Numerical Values: `font-mono tracking-tight font-black tabular-nums` (ensures decimal points and numerals never jitter during rapid counting).

### 2.3 Micro-Animations & Tactile Physics
1. **Quick Summary Card 3D Tilt:** Metric cards tilt in 3D perspective based on mouse cursor coordinates with smooth dampening.
2. **Denomination Tactile Step Click:** Bouncing spring scale (`scale(0.96)`) on increment/decrement and Enter press.
3. **Card Machine Stack Fly-In:** POS terminal transaction records slide upward into the 3-column device stack.
4. **Theme Morph Ripple:** Clip-path circular ripple originating from the theme toggle icon.
5. **Session Lock Blur Fade:** Frosted glass blur (`blur(16px)`) concealing all numbers upon lock.
6. **Animated Eye Toggle:** Custom SVG eyelid blink animation when toggling password visibility.

---

## 3. Mathematical Reconciliation Formula & Accounting Engine

Any redesign must preserve the core mathematical engine. The application relies on a dual-subtotal reconciliation framework:

```
========================================================================================
                      MAXWIN DAILY RECONCILIATION EQUATION
========================================================================================

1. SUB TOTAL 2 (TOTAL CASH AVAILABLE & INFLOWS):
   Sub Total 2 = Opening Cash 
               + Cash Sales 
               + VAT Amount (5%) 
               + Cash Advance Received 
               + Cash Receipts (Credit Invoices Collected)

   * Where: Net Sales (from ERP) = Cash Sales + VAT Amount
   * VAT Formula: VAT Amount = Net Sales - (Net Sales / 1.05)
   * Cash Sales Formula: Cash Sales = Net Sales - VAT Amount

2. SUB TOTAL 1 (TOTAL OUTFLOWS, NON-CASH TRANSACTIONS & BANKINGS):
   Sub Total 1 = Cash Purchases (Gross Purchases - Returns)
               + Other Daily Expenses
               + Customer Discounts Given
               + Bank Transfers
               + Card Payments Total (ADCB 1 + ADCB 2 + Network POS)
               + Cash Transfer to Safe / Head Office
               + Cash Advance Settled
               + Cash Settled Against Pending Invoices

3. THEORETICAL DRAWER CASH BALANCE:
   Expected Closing Cash = Sub Total 2 - Sub Total 1

4. PHYSICAL CASH DRAWER COUNT:
   Physical Notes Total = (1000 × Qty) + (500 × Qty) + (200 × Qty) + (100 × Qty) 
                        + (50 × Qty) + (20 × Qty) + (10 × Qty) + (5 × Qty)
   Drawer Cash Total = Physical Notes Total + Coins Total (AED)

5. DAILY CASH VARIATION:
   Variation = Drawer Cash Total - Expected Closing Cash

6. FINANCIAL STATUS VERDICT:
   - If Variation == 0.00 AED  => 'BALANCED' (Green Badge, Sparkle particles)
   - If Variation < 0.00 AED   => 'SHORT' (Red Glow Badge, Shortage alert)
   - If Variation > 0.00 AED   => 'EXCESS' (Indigo Badge, Surplus alert)
```

---

## 4. Complete Page-by-Page Functional Architecture

### Page 1: Daily Closing Workspace (`DailyClosingPage.tsx`)
* **Purpose:** The primary day-to-day command center for cashiers and branch managers.
* **Key Components:**
  * **Top Control Bar:**
    * Branch Selector (e.g. `M7 - Musaffah`, `M6 - Industrial`) with branch PIN prompt.
    * Date Navigator: `< Yesterday`, `Today (Calendar Picker)`, `Tomorrow >`. UAE Statutory Holiday indicator badge.
    * Real-time Cloud Sync Status Ring: Green dot (`Connected`), Blue spinner (`Syncing`), Red dot (`Offline/Error`).
    * Statement Status Badge: `OPEN` (Amber pulse), `TEMPORARILY LOCKED` (Yellow padlock), `CLOSED` (Emerald lock).
  * **Financial Hero KPI Cards (3-Column Grid):**
    * *Left Card:* **Inflows / Sub Total 2** — Displays Opening Cash, ERP Net Sales, VAT (5%), Advances Received, Cash Receipts. Electric Sky Blue accent.
    * *Middle Card:* **Physical Drawer Cash** — Displays live count from denomination notes and coins.
    * *Right Card:* **Outflows / Sub Total 1** — Displays Purchases, Expenses, Bank Transfers, Card POS Stack, Safe transfers. Vivid Violet accent.
  * **Status & Action Strip:**
    * Giant Financial Verdict Banner: Displays `BALANCED`, `SHORT (AED -XX.XX)`, or `EXCESS (AED +XX.XX)`.
    * Primary CTA: **"Start Sales Closing"** (or **"Resume Closing"** / **"Review Closing"**). Launches the 16-Step Wizard.
    * Secondary Actions: "Lock Session", "Reopen Day" (Requires Admin reason), "WhatsApp Share", "Print / PDF", "Export Excel".
  * **Quick Transaction Summary Accordion:** Expandable previews of individual card machines (Network, ADCB1, ADCB2), expenses, and pending invoice settlements.

---

### Page 2: 16-Step Guided Sales Closing Wizard (`SalesClosingWizardModal.tsx`)
* **Purpose:** Zero-mistake, sequential full-screen step-by-step wizard guiding the cashier through closing end-of-day accounts.
* **Navigation:** Top Stepper with SVG radial progress completion percentage, Prev (`Shift+Left`), Next (`Shift+Right` or `Enter`), and Save Draft.
* **Step Breakdown:**
  1. **Step 1: Opening Cash Inheritance:**
     * Displays suggested opening cash inherited from yesterday’s closing cash.
     * Cashier confirms or authorized Admin overrides.
  2. **Step 2: Total ERP Net Sales:**
     * Cashier enters total gross ERP net sales.
     * System auto-computes 5% UAE VAT and Net Cash Sales in real time.
  3. **Step 3: New Pending Credit Sales Invoices:**
     * Fast-entry form: Customer Name (smart autocomplete from Cloud Customer Directory), Invoice #, Salesman, Amount.
     * Keyboard shortcut: <kbd>Enter</kbd> commits entry and jumps to next row.
  4. **Step 4: Cash Settled Against Pending Invoices:**
     * Dual view:
       * Customer picker with search and outstanding balance badges.
       * High-density invoice list: Search bar, invoice #, invoice date, overdue age badge, full settle button, partial payment input.
  5. **Step 5: Cash Purchases & Supplier Returns:**
     * Supplier Name (autocomplete), Invoice #, Amount, Toggle Switch (`Purchase` / `Return`).
  6. **Step 6: Other Daily Expenses:**
     * Category Picker + **Quick-Expense One-Tap Tiles** (Petrol, Tea, Courier, Maintenance, Cleaning, Stationery).
     * Clicking a tile auto-fills category and focuses the **Vehicle / Note** input field.
  7. **Step 7: Cash Advance Received (Inflows):**
     * Customer Name (autocomplete), Serial / Receipt #, Amount, Bank account destination.
  8. **Step 8: Customer Discounts & Tips:**
     * Customer Name (defaults to `CASH` or saved customer), Invoice #, Salesman, Total Bill, Discount Amount.
  9. **Step 9: Cash Receipts (Old Bills Cleared):**
     * Customer Name (autocomplete), Invoice #, Amount, Notes.
  10. **Step 10: Cash Advance Settled (Adjustments):**
      * Customer Advance deductions against new invoices.
  11. **Step 11: Bank Transfers (Direct Deposit):**
      * Customer Name, Invoice #, Bank Name, Slip Ref, Amount.
  12. **Step 12: Card Machine 1 — ADCB Terminal 1:**
      * Approval / Auth Code, Invoice #, Slip Amount. Displays live machine total.
  13. **Step 13: Card Machine 2 — ADCB Terminal 2:**
      * Same layout for second counter POS device.
  14. **Step 14: Card Machine 3 — Network International POS:**
      * Same layout for primary counter Network POS terminal.
  15. **Step 15: Cash Transfer to Safe / Head Office:**
      * Cursor auto-focuses to Transfer Amount field. Cashier enters physical cash sealed in transit envelope.
  16. **Step 16: Physical Banknote Denomination Count & Final Reconcile:**
      * Visual UAE Banknote Counter: `AED 1000`, `AED 500`, `AED 200`, `AED 100`, `AED 50`, `AED 20`, `AED 10`, `AED 5` + `Coins Total`.
      * Side-by-side reconciliation comparison:
        * Left Column (Sky Blue): `Sub Total 2 (Net Inflows)`
        * Right Column (Purple): `Sub Total 1 (Net Outflows)`
        * Center Pill: Exact Cash Variance & Verdict.
      * Final Action: **"Confirm & Lock Day Statement"** with animated SVG lock snap and celebratory micro-particles.

---

### Page 3: Executive Analytics Dashboard (`DashboardPage.tsx`)
* **Purpose:** High-level performance tracking for owners, general managers, and accountants.
* **Key Visuals:**
  * Monthly Revenue Progress Ring vs. Branch Target (e.g. `AED 250,000`).
  * 30-Day Cash vs. Card vs. Credit Distribution Pie / Radial Chart.
  * Multi-Branch Comparison Cards (M7 vs. M6) with daily variance metrics.
  * Salesman Monthly League Table (Top performers by invoiced volume).
  * 14-Day Discrepancy Bar Graph (tracking drawer shortages/excess).

---

### Page 4: Detailed Transaction Tables Ledger (`StatementTablesPage.tsx`)
* **Purpose:** Complete granular ledger of every transaction recorded in the statement.
* **Features:**
  * Filterable tab pill bar: `All`, `Card Payments (ADCB/Network)`, `Purchases`, `Daily Expenses`, `Bank Transfers`, `Cash Advance`, `Cash Receipts`.
  * Inline editing modal for every entry (with reason logging).
  * High-density table with instant search and Excel/CSV download.

---

### Page 5: Credit Invoices & Customer Directory (`PendingCustomersPage.tsx`)
* **Purpose:** Overdue credit collection and receivables management.
* **Features:**
  * **Ageing Analysis Quadrant:**
    * `0 - 7 Days` (Green)
    * `8 - 15 Days` (Blue)
    * `16 - 30 Days` (Amber)
    * `30+ Days Overdue` (Red Pulse)
  * Customer Directory with **Active / Inactive Status Guard** (toggle switch prevents credit sales to blacklisted or inactive accounts).
  * Batch Settle & Partial Settle modals.
  * PDF Statement Generation per customer.

---

### Page 6: Historical Closing Archives (`ClosingHistoryPage.tsx`)
* **Purpose:** Permanent historical audit trail of past days.
* **Features:**
  * Range filters (This Week, This Month, Custom Date Range, Branch Filter).
  * Status chips: `CLOSED`, `REOPENED`, `DRAFT`.
  * Actions: View Statement, Print PDF, Share WhatsApp, Reopen Day (Admin credentials required), Delete Closing (High security with confirmation phrase).

---

### Page 7: Export & Communication Hub (`ExportPage.tsx`)
* **Purpose:** Seamless distribution of reports to external stakeholders.
* **Features:**
  * **WhatsApp Generator:** Generates UAE-formatted message with branch name, date, cash breakdown, POS machine totals, net cash handed over, and variance emoji.
  * **Multi-Tab Excel Generator:** Generates formatted `.xlsx` workbook containing Cover Sheet, Cash Reconciliation, Card POS Ledger, Expenses, and Pending Balances.
  * **Formal PDF Statement:** High-resolution printable PDF with company logo, tax registration number (TRN), signature lines for Cashier and Branch Manager.

---

### Page 8: System Configuration & Administration (`SettingsPage.tsx`)
* **Purpose:** System-wide management for owners and administrators.
* **Sections:**
  1. **Business Profile:** Company Name, Trade License, UAE TRN Tax Number, Currency, Monthly Sales Target, Company Logo Uploader.
  2. **User Accounts & Role-Based Access Control (RBAC):** Admin vs. Cashier roles, assigned branches, active toggles, reset password modals.
  3. **Salesman Management:** Active salesman roster, branch assignments.
  4. **Branch Management:** Branch names, codes, addresses, contact phones, individual branch PINs.
  5. **Quick-Expense Tile Grid:** Custom expense shortcuts (icon picker, label, expense category, default vehicle/car note).
  6. **Customer Directory & Active Status Guard:** Global customer directory, active toggles.
  7. **Cloud Firestore Sync:** Real-time sync health monitor, connection tester, manual sync trigger.
  8. **High Security Danger Zone:** Clear system data with encrypted safety backup generation and strict password challenge.

---

## 5. What Data to Give the UI Agent (Safe Mock Data Kit)

> [!CAUTION]
> **Data Privacy Warning:**
> Never paste actual business credentials, Firebase API keys, real employee phone numbers, or confidential bank account numbers into public third-party AI generators.
> **Provide ONLY the sanitized, realistic UAE automotive dummy dataset below.**

### 5.1 Business Profile Mock Data
```json
{
  "businessName": "MAXWIN AUTO SPARE PARTS TRADING L.L.C",
  "trn": "100234567800003",
  "currency": "AED",
  "vatRate": 5.0,
  "monthlyTarget": 180000,
  "branches": [
    {
      "id": "branch-a-m7",
      "code": "M7",
      "name": "Branch M7 - Musaffah Industrial",
      "address": "Sector M-7, Musaffah, Abu Dhabi, UAE",
      "phone": "+971 2 555 1234",
      "isDefault": true,
      "isActive": true
    },
    {
      "id": "branch-b-m6",
      "code": "M6",
      "name": "Branch M6 - Sharjah Auto City",
      "address": "Industrial Area 6, Sharjah, UAE",
      "phone": "+971 6 533 5678",
      "isDefault": false,
      "isActive": true
    }
  ]
}
```

### 5.2 Users & Access Roles Mock Data
```json
[
  { "id": "u1", "username": "admin", "name": "Sabith (General Manager)", "role": "admin", "branchId": "all", "isActive": true },
  { "id": "u2", "username": "cashier_m7", "name": "Rahul (Head Cashier)", "role": "cashier", "branchId": "branch-a-m7", "isActive": true },
  { "id": "u3", "username": "cashier_m6", "name": "Biju (Cashier)", "role": "cashier", "branchId": "branch-b-m6", "isActive": true }
]
```

### 5.3 Active Salesmen Roster Mock Data
```json
[
  { "id": "s1", "name": "ABEESH", "branchId": "all", "isActive": true },
  { "id": "s2", "name": "BIJU", "branchId": "all", "isActive": true },
  { "id": "s3", "name": "SABITH", "branchId": "all", "isActive": true },
  { "id": "s4", "name": "SHIJOY", "branchId": "all", "isActive": true },
  { "id": "s5", "name": "VARUN", "branchId": "all", "isActive": true },
  { "id": "s6", "name": "RAHUL", "branchId": "all", "isActive": true }
]
```

### 5.4 Realistic UAE Customer Directory & Pending Invoices Mock Data
```json
[
  {
    "customer": "TIMOOR-01 GARAGE",
    "isActive": true,
    "pendingInvoices": [
      { "invoiceNo": "39420", "date": "2026-09-18", "amount": 30.45, "salesman": "BIJU", "ageDays": 16 },
      { "invoiceNo": "39901", "date": "2026-09-28", "amount": 169.05, "salesman": "BIJU", "ageDays": 6 }
    ]
  },
  {
    "customer": "GEEKLAS AUTO MAINTENANCE",
    "isActive": true,
    "pendingInvoices": [
      { "invoiceNo": "38630", "date": "2026-08-25", "amount": 29.95, "salesman": "RAHUL", "ageDays": 40 },
      { "invoiceNo": "40089", "date": "2026-10-01", "amount": 480.90, "salesman": "RAHUL", "ageDays": 3 }
    ]
  },
  {
    "customer": "AL MIRAJ WORKSHOP",
    "isActive": true,
    "pendingInvoices": [
      { "invoiceNo": "37383", "date": "2026-09-10", "amount": 1534.45, "salesman": "SHIJOY", "ageDays": 24 }
    ]
  },
  {
    "customer": "EURASIA AUTO ELECTRICAL",
    "isActive": true,
    "pendingInvoices": [
      { "invoiceNo": "40517", "date": "2026-10-02", "amount": 1160.25, "salesman": "SABITH", "ageDays": 2 }
    ]
  },
  {
    "customer": "DEFUNCT WORKSHOP SHARJAH",
    "isActive": false,
    "pendingInvoices": [
      { "invoiceNo": "31002", "date": "2026-06-12", "amount": 420.00, "salesman": "VARUN", "ageDays": 114 }
    ]
  }
]
```

### 5.5 Quick-Expense Grid Configuration Mock Data
```json
[
  { "id": "petrol", "label": "Petrol / Fuel", "category": "Vehicle Expense", "defaultDescription": "Delivery Bike Fuel", "icon": "Fuel" },
  { "id": "tea", "label": "Tea & Refreshments", "category": "Staff Refreshments", "defaultDescription": "Store Tea & Drinking Water", "icon": "Coffee" },
  { "id": "courier", "label": "Courier / Cargo", "category": "Courier & Delivery", "defaultDescription": "Parts Cargo Dispatch", "icon": "Package" },
  { "id": "maintenance", "label": "Store Repairs", "category": "Maintenance", "defaultDescription": "AC / Light Maintenance", "icon": "Wrench" },
  { "id": "cleaning", "label": "Cleaning Supplies", "category": "Cleaning", "defaultDescription": "Consumables & Cleaning", "icon": "Sparkles" },
  { "id": "stationery", "label": "Office Stationery", "category": "Office", "defaultDescription": "Printer Paper & Inks", "icon": "FileText" }
]
```

### 5.6 Balanced Daily Statement Reconciled Example
```json
{
  "date": "2026-10-04",
  "branchId": "branch-a-m7",
  "status": "CLOSED",
  "financialStatus": "BALANCED",
  "openingCash": 500.00,
  "netSales": 4200.00,
  "vatAmount": 200.00,
  "cashSales": 4000.00,
  "cashAdvanceReceived": 250.00,
  "cashReceipts": 850.00,
  "subTotal2": 5800.00,
  "purchases": 620.00,
  "otherExpenses": 180.00,
  "discountTotal": 45.00,
  "bankTransfer": 500.00,
  "cardAdcb1Total": 1200.00,
  "cardAdcb2Total": 850.00,
  "cardNetworkTotal": 450.00,
  "cardPaymentsTotal": 2500.00,
  "cashTransfer": 1200.00,
  "cashAdvanceSettled": 0.00,
  "cashSettledPending": 200.00,
  "subTotal1": 5245.00,
  "expectedClosingCash": 555.00,
  "drawerBanknotes": {
    "aed_1000_qty": 0,
    "aed_500_qty": 1,
    "aed_200_qty": 0,
    "aed_100_qty": 0,
    "aed_50_qty": 1,
    "aed_20_qty": 0,
    "aed_10_qty": 0,
    "aed_5_qty": 1
  },
  "notesTotal": 555.00,
  "coinsTotal": 0.00,
  "drawerCashTotal": 555.00,
  "variation": 0.00
}
```

---

## 6. How to Prompt the Other UI Agent

Copy-paste the prompt below directly into your AI UI builder:

```markdown
You are an elite Apple Cupertino UI/UX engineer and design systems architect.
Please design and generate a modern, high-density, tactile web application interface for "MAXWIN Sales Closing Pro", an automotive retail sales closing and daily cash reconciliation system in the UAE.

Key Design Directives:
1. Visual Style: Apple macOS/iOS Tahoe aesthetics, blurred glassmorphic cards (backdrop-filter: blur(20px)), ultra-crisp tabular numbers (font-mono), high contrast, dark and light mode toggle.
2. Architecture & Pages:
   - Daily Closing Workspace (Hero cards for Inflows/SubTotal2, Physical Drawer Cash, Outflows/SubTotal1, and Variation verdict)
   - 16-Step Guided Sales Closing Wizard Modal (with UAE banknote denomination visuals, live customer autocomplete, quick-expense one-tap tiles, and side-by-side reconciliation comparison)
   - Executive Dashboard (30-day trends, branch comparison, target progress ring)
   - Credit Invoices & Ageing Quadrant (0-7d, 8-15d, 16-30d, 30+d overdue)
   - Settings & User Roles Management (Branches, Salesmen, Quick Expenses, Customers)
3. Preserved Formulas:
   - SubTotal2 = OpeningCash + CashSales + VAT(5%) + AdvancesReceived + Receipts
   - SubTotal1 = Purchases + Expenses + Discounts + BankTransfers + CardPOS(ADCB1+ADCB2+Network) + SafeTransfer + Settled
   - Variation = PhysicalDrawerCash - (SubTotal2 - SubTotal1) -> Balanced (0), Short (-), Excess (+)
4. Use the provided realistic UAE mock dataset (AED currency, 5% VAT, branches M7/M6, real garage customer names, banknote breakdown).
```
