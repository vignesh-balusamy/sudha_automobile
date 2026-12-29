# SUDHA AUTOMOBILE SERVICES — Process Flow & Simple User Guide (v2.0)

This guide explains how daily vehicle servicing, **Advance / Partial / Pay Later / Full Payment**, invoice editing, printing, and WhatsApp sharing work in simple steps.

---

## 1. Daily Workshop Process Flow

```mermaid
flowchart TD
    A["1. Customer Brings Vehicle"] --> B["Add to Service Status (Job Card)<br/>Vehicle No (IND), Model, Work, Due Date"]
    B --> C{"Did Customer Pay<br/>Advance?"}
    C -- "Yes (Advance)" --> D["Create Quotation or Bill<br/>Status: Partial<br/>Enter Advance Amount"]
    C -- "No" --> E["Keep Job Card Open<br/>Status: In Progress / Parts Pending"]
    D --> E
    E --> F{"Extra Part or<br/>Price Change?"}
    F -- "Yes" --> G["Invoices -> Click Edit<br/>Add / Change Line Items<br/>Stock Auto-Adjusts"]
    F -- "No" --> H["Mark Ready for Delivery<br/>Send WhatsApp Update"]
    G --> H
    H --> I{"Final Payment"}
    I -- "Full Cash/UPI/Card" --> J["Click Pay (Balance)<br/>Status becomes Paid"]
    I -- "Will Pay Later" --> K["Keep Status: Partial / Pending<br/>Shows in RED on Dashboard"]
    K --> L["Send WhatsApp Payment Reminder"]
    L --> J
    J --> M["Print Bill / Remote Print (Office PC)<br/>or Send Bill on WhatsApp"]
```

---

## 2. How Payments Work (4 Real-World Cases)

| Customer Payment Type | What Staff Should Do | Invoice Status | Where Tracked |
|---|---|---|---|
| **1. Full Payment Now** | In **Billing**, select `Paid` -> pick `Cash / UPI / Card / Bank` -> **Save & View Bill**. | **Paid** | Saved in Invoices & Payment History |
| **2. Advance Payment** | In **Billing**, select `Partial` -> enter advance received (e.g. `Rs. 2,000`) -> Save. When customer pays balance later: open **Invoices → Pay** and enter remaining amount. | **Partial → Paid** | Shows each payment separately with date & mode |
| **3. Pay After Service / Credit** | In **Billing**, select `Pending` -> Save. Remaining balance appears in **RED** on Owner Dashboard **Pending Payments**. Click **WhatsApp** to remind, then **Pay** when settled. | **Pending → Paid** | Listed under Pending Balance until paid |
| **4. Extra Work Added Mid-Service** | Open **Invoices → Edit** -> add new part/labour or change qty/rate -> **Update Invoice**. Stock adjusts automatically and Balance recalculates! | Auto-updated | Payment History stays intact |

---

## 3. Simple Step-by-Step Guide (For Workshop Staff)

### A. Login
- **Owner** (`owner`): sees Dashboard, Profits, Salaries, Reports, Settings, and Backups.
- **Service Engineer** (`engineer`): sees Service Status, Billing, Invoices, Quotations, Customers, Vehicle History, and Inventory (**no** cost prices or profit visible).

### B. When a Vehicle Arrives
1. Open **Service Status → Add Vehicle to Service**.
2. Type **Vehicle No** (lowercase automatically becomes `UPPERCASE` inside the `IND` plate box, e.g. `TN23CE4421`).
3. Enter **Customer Name**, **Mobile**, **Work Summary**, and **Expected Delivery Date**.
4. Update status anytime from the dropdown:
   `Received` → `In Progress` → `Parts Pending` → `Ready for Delivery` → `Delivered`.
   *(If a car passes its due date, it automatically turns **RED – Overdue** on the Dashboard.)*
5. Click **WhatsApp** to notify the customer instantly.

### C. Making a Bill (Fast 30-Second Method)
1. Open **Billing** → search Customer (or click **Add New**).
2. Click a **Service Preset** (e.g. `Oil Change Service`, `General Periodic Service`, `Brake Service`) to auto-load standard items.
3. Edit any **Particulars / Qty / Unit Price** directly in the table, or add/remove lines.
4. Choose **Payment Mode** (`Cash / UPI / Card / Bank`) and **Payment Status** (`Paid / Partial / Pending`).
5. Click:
   - **Save & View Bill** — prints exact classic black-and-white Sudha Automobile Services bill.
   - **Save & Remote Print** — sends bill to the office printer (useful when owner is travelling).
   - **Save & Send WhatsApp** — sends bill summary & copy link directly to customer's WhatsApp.

### D. Viewing & Editing Past Invoices
1. Open **Invoices**.
2. Click **View** (or click the Invoice No) to see:
   - Full **Line Items** table
   - Full **Payment History** (every advance, partial, and final payment)
   - Buttons: **Edit Invoice**, **Record Payment**, **Print Bill**, **Remote Print**, **WhatsApp**.

### E. Owner Only: Salaries, Reports & Backup
- **Salaries**: record **Daily / Weekly / Monthly** technician wages, advances, or bonuses. Dashboard automatically deducts total salaries to show true **Net Profit**.
- **Reports**: download Excel-ready CSV files (Service History, Payment History, Monthly Sales & Profit, Engine Oil Brand Sales, Technician Salaries, Inventory).
- **Settings & Backup**: edit Service Presets, update bill header, import 2,500+ legacy CSV customers/stock, manage staff logins, and click **Download Full Backup**.
