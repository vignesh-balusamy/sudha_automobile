# Sudha Automobile Services — Modern Billing, Inventory & Remote Print Platform

Fast, zero-dependency, cloud-ready web application rebuilt from the legacy local Windows app while keeping the **exact classic black-and-white bill layout**.

## Key Features Included

- **Exact Classic Bill Format** (`/print/bill/:id`) — matches the printed Sudha Automobile Services bill (bordered serif header, proprietor & contact, Customer/Invoice metadata, `Sl:No | Particulars | Qty | Unit Of Price | Amount`, Notes & Total Amount). No fancy graphics or clutter.
- **Access From Anywhere** — responsive web app works on phone, tablet, laptop, and desktop.
- **Remote Print to Office PC** — when the owner is travelling, clicking **Remote Print** queues the bill. The lightweight `office-print-agent.js` running on the office Windows computer picks it up within 5 seconds and sends it to the office default printer.
- **Owner Dashboard (RBAC Protected)** — Weekly / Monthly / Yearly summary, No. of Services, Total Sales, Cost, **Gross Profit & Margin %**, Pending Balance, **Engine Oil Sales by Brand** (Castrol, Mobil, Shell, Servo, Motul, Valvoline, etc.), Low Stock alerts, and Recent Invoices.
- **Strict RBAC (Owner vs Service Engineer)** — enforced on both UI and REST API:
  - **Owner** (`owner` / `owner123`): full visibility including Dashboard, Profit, Cost Prices, Reports, CSV Migration, Staff Accounts, Settings & Backup.
  - **Service Engineer** (`engineer` / `eng123`): lands directly on Billing; Dashboard/Reports/Admin return `403 Forbidden`, and `cost_price`/`profit` fields are stripped from all API responses.
- **Car Quotation & 1-Click Convert to Bill** — matches the legacy app workflow.
- **2,500+ Customer / Vehicle History Migration** — built-in CSV bulk import for both Customers and Stock Items under **Admin & Backup**.
- **Downloadable Excel-Ready CSV Reports** — Service History, Payment History, Monthly Sales & Profit, Engine Oil Brand Sales, and Inventory Valuation.
- **Reliable Backups** — WAL-mode SQLite database with one-click JSON/DB download in the app + automated `backup.js` script (keeps last 30 backups).

## Quick Start (Local)

Requires Node.js `>= 22.5` (tested on Node `v26.13.1`). **No `npm install` required!**

```bash
cd sudha-app
node server.js
```

Open **http://localhost:3000** in your browser.

Default login credentials:
- **Owner**: `owner` / `owner123`
- **Service Engineer**: `engineer` / `eng123`

*(Change both passwords immediately under **Admin & Backup → Staff Accounts** before going live.)*

## Office Remote Print Agent Setup

Run on the Windows PC connected to the office printer:

```bash
node office-print-agent.js --server=https://YOUR-DOMAIN.com --key=SUDHA-OFFICE-PRINT-2026
```

To test without printing physically:

```bash
node office-print-agent.js --server=http://localhost:3000 --key=SUDHA-OFFICE-PRINT-2026 --dry-run
```

## Recommended Cost-Effective Production Hosting & Backup

1. **Best low-cost option (~₹350–₹500/month)**: Single small Linux VPS (e.g., DigitalOcean / Hetzner / Hostinger VPS / AWS Lightsail) running `node server.js` behind Caddy or Nginx (free HTTPS SSL).
2. **Database & Automated Backups**:
   - The app stores everything in `data/sudha.db` (WAL mode, very fast for 2,500–500,000+ service records).
   - Add a daily cron job: `30 21 * * * cd /opt/sudha-app && node backup.js` and sync `backups/` to Google Drive / Backblaze B2 / S3.
   - *(If you later prefer managed cloud Postgres such as Neon or Supabase, all SQL queries are isolated in `db.js` and `server.js` for straightforward migration.)*
3. **Migrating the Legacy 2 Years of Data (2,500+ Records)**:
   - Export Customers and Stock Items from the existing local `.NET`/SQL database to CSV.
   - Use **Admin & Backup → Migrate 2,500+ Legacy Records** to import in seconds.
   - Historical invoices can be imported into `bills` / `bill_items` with a one-time SQL/CSV script matching the legacy columns.
