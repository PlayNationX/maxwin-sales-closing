# SALES CLOSING PRO

### MAXWIN AUTO SPARE PARTS — DIGITAL DAILY CASH CLOSING & CASH COUNTING SYSTEM

A high-performance, offline-first digital daily cash closing and physical cash counting application built specifically for **MAXWIN AUTO SPARE PARTS**.

---

## 1. Core Concept

The application is **NOT an ERP** and **NOT a POS**. The day's sales remain in your Auto Parts ERP. The user simply reads **TOTAL CASH SALES** from the ERP and enters it into Sales Closing Pro:

```
[ ERP Cash Sales ] + [ Physical Cash Drawer Count ] = Automatic Daily Reconciliation
```

* **No ERP integration or database connection required.**
* **No manual adjustment field:** drawer variation is strictly `Actual Cash - Expected Cash`.
* **Non-editable Actual Cash:** strictly calculated from physical note tallies + coin total.
* **No floating-point errors:** exact decimal/integer minor unit math (1 AED = 100 fils).
* **Starts clean:** zero dummy records or fake data.

---

## 2. Canonical Daily Closing Workflow

1. **Open App:** Today's date (Asia/Dubai) and branch are automatically selected.
2. **Opening Cash:** Automatically inherited from previous closed day's actual cash balance.
3. **Enter Total Cash Sales:** Enter the cash sales total shown in your Auto Parts ERP.
4. **Optionally Enter Cash Out / Receipts:** Record petty cash expenses (petrol, courier, etc.) or extra cash in.
5. **Expected Cash:** Automatically calculated:
   $$\text{Expected Cash} = \text{Opening Cash} + \text{Cash Sales} + \text{Cash In} - \text{Cash Out}$$
6. **Physical Cash Counting:**
   - UAE Banknote denominations: **AED 1000, 500, 200, 100, 50, 20, 10, 5**.
   - Use $+$ / $-$ buttons, direct number typing, or the custom fast warehouse touch keypad.
7. **Enter Total Coins:** Exact decimal amount (e.g. `AED 23.75`).
8. **Actual Cash:** Automatically calculated:
   $$\text{Actual Cash} = \text{Notes Total} + \text{Coins Total}$$
9. **Variation & Financial Status:**
   - 🟢 **BALANCED** ($\text{Variation} = \text{AED 0.00}$)
   - 🔴 **SHORT** ($\text{Variation} < \text{AED 0.00}$)
   - 🟠 **EXCESS** ($\text{Variation} > \text{AED 0.00}$)
10. **Close Day:** Review summary and confirm to lock the day.
11. **Next Day Continuity:** The next day automatically starts with this day's actual closing cash.

---

## 3. UI Inventory (10 Dedicated Pages)

1. **Dashboard:** Live daily KPIs (Cash Sales, Opening, Expected, Actual, Variation, Status) and quick actions.
2. **Daily Closing:** The primary reconciliation workbench with live auto-save and lock status.
3. **Cash Count:** Dedicated rapid counting screen with large touch targets and warehouse keypad.
4. **Closing History:** Chronological archive with quick date filters (Today, Yesterday, Week, Month, Custom) and search.
5. **Reports:**
   - Daily Closing Report
   - Cash Sales Summary
   - Cash Variance Report
   - Monthly Closing Summary (financially meaningful aggregations)
   - Physical Cash Counting Audit
6. **Excel Export Center:** Real `.xlsx` generation with formatted currency, frozen headers, and auto-filters.
7. **Settings:** Business profile (TRN/VAT, address, phone), cash closing policies, and multi-branch management.
8. **Users & Role Permissions:** Roles (`OWNER`, `ADMIN`, `CASHIER`, `VIEWER`), PIN authorization, and user switching.
9. **Audit Log:** Complete immutable trail of sales entered, counts cleared, days closed, and days reopened.
10. **Backup & Restore:** Full JSON archive export and safe restore with pre-restore snapshot protection.

---

## 4. Key Financial Tests Verified

The application includes automated unit & integration test suites (`npm test`):
- **Test #53:** Expected Cash ($1000 + 500 - 100 = 1400$)
- **Test #54:** Actual Cash ($1375 + 25 = 1400$)
- **Test #55:** Balanced Test ($1400 - 1400 = 0.00$)
- **Test #56:** Short Test ($1380 - 1400 = -20.00$)
- **Test #57:** Excess Test ($1450 - 1400 = +50.00$)
- **Test #58:** Cash Count Test ($1325 \text{ notes} + 23.75 \text{ coins} = 1348.75$)
- **Test #93:** Complete Financial Test ($1000 + 8500 - 100 = 9400$; Actual $9400 \rightarrow \text{Balanced}$)
- **Test #96:** Coin 2-Decimal Precision ($9376.00 + 23.75 = 9399.75$, 75 fils preserved)
- **Test #113:** Real-world Master Test (28 Sep 2026: Expected 9,400; Count 7,218.75 $\rightarrow$ Short 2,181.25)
- **Test #114 & #115:** Short & Excess scenarios ($50.00$ short / excess)
- **Test #116:** Opening Cash Continuity across consecutive days ($9450.00$ automatically carried forward)
- **Test #70 & #71:** Backup creation and validated restore with pre-restore safety snapshots.

---

## 5. Development & Running

```bash
# Start local development server
npm run dev

# Run all 24 unit & financial integration tests
npm test

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## 6. Default User Accounts (For Initial Login)

| Role | Default Name | Default PIN | Permissions |
| :--- | :--- | :--- | :--- |
| **OWNER** | Business Owner | `0000` | Full Access & Ownership |
| **ADMIN** | Closing Administrator | `1234` | Settings, Reopen Closings, Restores |
| **CASHIER** | Cashier / Counter | `5555` | Daily Sales Entry, Cash Count, Close Day |
| **VIEWER** | Auditor / Viewer | `9999` | Read-only Reports & History |

*PINs can be customized under **Users & Roles** or in **Settings**.*
