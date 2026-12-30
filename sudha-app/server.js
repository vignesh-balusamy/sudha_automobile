'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const {
  DB_PATH,
  BACKUP_DIR,
  initDb,
  getDb,
  hashPassword,
  verifyPassword,
  createToken,
  formatDateYmd,
  generateInvoiceNo,
} = require('./db');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');

initDb();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(html);
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : cookies.sudha_token;
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(`
      SELECT u.id, u.username, u.full_name, u.role, u.active, s.token, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND u.active = 1
    `)
    .get(token);

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return row;
}

function requireAuth(req, res) {
  const user = getSessionUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Authentication required' });
    return null;
  }
  return user;
}

function requireOwner(req, res) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'owner') {
    sendJson(res, 403, { error: 'Owner access required' });
    return null;
  }
  return user;
}

function isPrintAgentAuthorized(req) {
  const key = req.headers['x-print-agent-key'];
  if (key) {
    const setting = getDb().prepare("SELECT value FROM settings WHERE key = 'print_agent_key'").get();
    if (setting && key === setting.value) return true;
  }
  const user = getSessionUser(req);
  return !!user;
}

function readBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({ _raw: raw });
      }
    });
    req.on('error', reject);
  });
}

function getSettingsMap() {
  const rows = getDb().prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function escHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(n) {
  return Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDisplayDate(ymd) {
  if (!ymd) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parts = String(ymd).slice(0, 10).split('-');
  if (parts.length !== 3) return ymd;
  const yy = parts[0].slice(-2);
  const mm = Number(parts[1]) - 1;
  const dd = parts[2];
  return `${dd}-${months[mm] || parts[1]}-${yy}`;
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) lines.push(row.map(csvCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}

function parseCsvText(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell.trim());
      cell = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v !== '')) rows.push(row);
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
  return rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

function getBillById(id, includeCost = false) {
  const db = getDb();
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(id);
  if (!bill) return null;
  const items = db.prepare('SELECT * FROM bill_items WHERE bill_id = ? ORDER BY id ASC').all(id);
  const payments = db.prepare('SELECT * FROM payments WHERE bill_id = ? ORDER BY id ASC').all(id);

  const safeItems = includeCost
    ? items
    : items.map(({ unit_cost, ...rest }) => rest);

  const result = includeCost
    ? { ...bill, profit: bill.total_amount - bill.total_cost, items: safeItems, payments }
    : (({ total_cost, ...rest }) => ({ ...rest, items: safeItems, payments }))(bill);

  return result;
}

function renderClassicBillHtml(bill, settings, isQuotation = false, autoPrint = false) {
  const docTitle = isQuotation ? 'QUOTATION' : (settings.bill_title || 'BILLING');
  const numLabel = isQuotation ? 'Quote No' : 'Invoice No';
  const dateLabel = isQuotation ? 'Quote Date' : 'Delivery Date';
  const docNo = isQuotation ? bill.quote_no : bill.invoice_no;
  const docDate = formatDisplayDate(isQuotation ? bill.quote_date : bill.delivery_date);

  const rowsHtml = bill.items
    .map(
      (item, idx) => `
      <tr>
        <td class="col-sl">${idx + 1}</td>
        <td class="col-part">${escHtml(item.particulars)}</td>
        <td class="col-qty">${Number(item.qty)}</td>
        <td class="col-price">${formatMoney(item.unit_price)}</td>
        <td class="col-amt">${formatMoney(item.amount)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escHtml(settings.shop_name)} - ${escHtml(docNo)}</title>
<style>
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #000000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px;
  }
  .toolbar {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    max-width: 780px;
    margin: 12px auto 0;
    padding: 0 8px;
  }
  .toolbar button {
    padding: 6px 14px;
    font-size: 13px;
    border: 1px solid #222;
    background: #fff;
    color: #000;
    cursor: pointer;
    border-radius: 3px;
  }
  .toolbar button.primary {
    background: #000;
    color: #fff;
  }
  .bill-wrap {
    max-width: 780px;
    margin: 10px auto 20px;
    border: 1.5px solid #000;
    background: #fff;
  }
  .bill-header {
    padding: 6px 12px 10px;
    border-bottom: 1.5px solid #000;
  }
  .header-top {
    display: flex;
    justify-content: space-between;
    font-family: "Times New Roman", Georgia, serif;
    font-weight: bold;
    font-size: 14px;
    margin-bottom: 8px;
  }
  .shop-title {
    text-align: center;
    font-family: "Times New Roman", Georgia, serif;
    font-weight: bold;
    font-size: 26px;
    letter-spacing: 0.5px;
    margin: 0 0 2px;
  }
  .shop-addr {
    text-align: center;
    font-family: "Times New Roman", Georgia, serif;
    font-size: 14.5px;
    line-height: 1.3;
    margin: 0;
  }
  .bill-title {
    text-align: center;
    font-family: "Times New Roman", Georgia, serif;
    font-weight: bold;
    font-size: 17px;
    margin: 8px 0 0;
    letter-spacing: 0.5px;
  }
  .meta {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    padding: 8px 12px 10px;
    border-bottom: 1.5px solid #000;
    gap: 4px 16px;
  }
  .meta-row {
    display: grid;
    grid-template-columns: 120px 14px 1fr;
    padding: 5px 0;
    align-items: baseline;
    font-size: 13.5px;
  }
  .meta-row .label {
    font-weight: bold;
  }
  .meta-row .colon {
    font-weight: bold;
  }
  .meta-row .val {
    font-weight: normal;
  }
  table.items {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  table.items th, table.items td {
    border-right: 1.2px solid #000;
    padding: 4px 8px;
    font-size: 13px;
    vertical-align: top;
  }
  table.items th:last-child, table.items td:last-child {
    border-right: none;
  }
  table.items thead th {
    border-bottom: 1.5px solid #000;
    font-weight: bold;
    font-size: 13.5px;
    padding: 5px 8px;
  }
  table.items tbody tr:last-child td {
    padding-bottom: 8px;
  }
  .col-sl { width: 58px; text-align: center; }
  .col-part { width: auto; text-align: left; }
  .col-qty { width: 66px; text-align: right; }
  .col-price { width: 128px; text-align: right; }
  .col-amt { width: 130px; text-align: right; }
  .bill-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-top: 1.5px solid #000;
    padding: 8px 10px 14px;
    min-height: 46px;
  }
  .notes {
    font-size: 13px;
    max-width: 65%;
    white-space: pre-wrap;
  }
  .notes strong {
    font-weight: bold;
  }
  .total-box {
    display: flex;
    align-items: baseline;
    gap: 28px;
    font-size: 14px;
    font-weight: bold;
    white-space: nowrap;
  }
  .total-val {
    font-weight: normal;
    min-width: 100px;
    text-align: right;
  }
  @media print {
    .toolbar { display: none !important; }
    .bill-wrap {
      margin: 0;
      max-width: 100%;
      width: 100%;
      border: 1.5px solid #000;
    }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <button onclick="window.close()">Close</button>
    <button class="primary" onclick="window.print()">Print Bill</button>
  </div>
  <div class="bill-wrap">
    <div class="bill-header">
      <div class="header-top">
        <span>Proprietor:${escHtml(settings.proprietor)}</span>
        <span>Contact No:${escHtml(settings.contact_no)}</span>
      </div>
      <div class="shop-title">${escHtml(settings.shop_name)}</div>
      <p class="shop-addr">${escHtml(settings.address_line1)}<br/>${escHtml(settings.address_line2)}</p>
      <div class="bill-title">${escHtml(docTitle)}</div>
    </div>

    <div class="meta">
      <div>
        <div class="meta-row"><span class="label">Customer Name</span><span class="colon">:</span><span class="val">${escHtml(bill.customer_name)}</span></div>
        <div class="meta-row"><span class="label">Address</span><span class="colon">:</span><span class="val">${escHtml(bill.address || '')}</span></div>
        <div class="meta-row"><span class="label">Vehicle No</span><span class="colon">:</span><span class="val">${escHtml(bill.vehicle_no || '')}</span></div>
      </div>
      <div>
        <div class="meta-row"><span class="label">${numLabel}</span><span class="colon">:</span><span class="val">${escHtml(docNo)}</span></div>
        <div class="meta-row"><span class="label">${dateLabel}</span><span class="colon">:</span><span class="val">${escHtml(docDate)}</span></div>
        <div class="meta-row"><span class="label">Kms</span><span class="colon">:</span><span class="val">${escHtml(bill.kms || '')}</span></div>
      </div>
    </div>

    <table class="items">
      <thead>
        <tr>
          <th class="col-sl">Sl:No</th>
          <th class="col-part">Particulars</th>
          <th class="col-qty">Qty</th>
          <th class="col-price">Unit Of Price</th>
          <th class="col-amt">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="bill-footer">
      <div class="notes"><strong>Notes:</strong>${bill.notes ? ' ' + escHtml(bill.notes) : ''}</div>
      <div class="total-box">
        <span>Total Amount :</span>
        <span class="total-val">${formatMoney(bill.total_amount)}</span>
      </div>
    </div>
  </div>
  ${autoPrint ? '<script>window.addEventListener("load", () => setTimeout(() => window.print(), 200));</script>' : ''}
</body>
</html>`;
}

function getDateFilter(period) {
  const now = new Date();
  if (period === 'weekly') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return formatDateYmd(d);
  }
  if (period === 'monthly') {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }
  if (period === 'yearly') {
    return `${now.getFullYear()}-01-01`;
  }
  return '1970-01-01';
}

function handleApi(req, res, url) {
  const pathname = url.pathname;
  const method = req.method;
  const db = getDb();

  // --- AUTH ---
  if (pathname === '/api/auth/login' && method === 'POST') {
    return readBody(req).then((body) => {
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      const user = db.prepare('SELECT * FROM users WHERE lower(username) = ? AND active = 1').get(username);
      if (!user || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { error: 'Invalid username or password' });
      }
      const token = createToken();
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, expires);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': `sudha_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}`,
      });
      res.end(
        JSON.stringify({
          token,
          user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
        })
      );
    });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const user = getSessionUser(req);
    if (user) db.prepare('DELETE FROM sessions WHERE token = ?').run(user.token);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': 'sudha_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = getSessionUser(req);
    if (!user) return sendJson(res, 401, { error: 'Not authenticated' });
    const settings = getSettingsMap();
    return sendJson(res, 200, {
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
      shop: {
        shop_name: settings.shop_name,
        proprietor: settings.proprietor,
        contact_no: settings.contact_no,
      },
    });
  }

  // --- DASHBOARD (OWNER ONLY) ---
  if (pathname === '/api/dashboard' && method === 'GET') {
    const user = requireOwner(req, res);
    if (!user) return;
    const period = url.searchParams.get('period') || 'monthly';
    const fromDate = getDateFilter(period);

    const kpi = db
      .prepare(`
        SELECT
          COUNT(*) AS service_count,
          COALESCE(SUM(total_amount), 0) AS revenue,
          COALESCE(SUM(total_cost), 0) AS cost,
          COALESCE(SUM(paid_amount), 0) AS collected,
          COALESCE(SUM(total_amount - paid_amount), 0) AS pending
        FROM bills
        WHERE delivery_date >= ?
      `)
      .get(fromDate);

    const profit = kpi.revenue - kpi.cost;
    const marginPct = kpi.revenue > 0 ? Math.round((profit / kpi.revenue) * 1000) / 10 : 0;

    // Quick summary counts for all 3 periods (Weekly / Monthly / Yearly)
    const periodSummary = {};
    for (const p of ['weekly', 'monthly', 'yearly']) {
      const f = getDateFilter(p);
      const r = db
        .prepare(`
          SELECT COUNT(*) AS services, COALESCE(SUM(total_amount), 0) AS revenue,
                 COALESCE(SUM(total_amount - total_cost), 0) AS profit
          FROM bills WHERE delivery_date >= ?
        `)
        .get(f);
      const oil = db
        .prepare(`
          SELECT COALESCE(SUM(bi.qty), 0) AS oil_qty
          FROM bill_items bi
          JOIN bills b ON b.id = bi.bill_id
          WHERE b.delivery_date >= ? AND bi.category = 'Engine Oil'
        `)
        .get(f);
      periodSummary[p] = { ...r, oil_qty: oil.oil_qty };
    }

    const oilByBrand = db
      .prepare(`
        SELECT
          COALESCE(NULLIF(TRIM(bi.brand), ''), 'Other') AS brand,
          SUM(bi.qty) AS qty_sold,
          SUM(bi.amount) AS sales_amount,
          SUM(bi.amount - (bi.unit_cost * bi.qty)) AS profit_amount
        FROM bill_items bi
        JOIN bills b ON b.id = bi.bill_id
        WHERE b.delivery_date >= ? AND bi.category = 'Engine Oil'
        GROUP BY COALESCE(NULLIF(TRIM(bi.brand), ''), 'Other')
        ORDER BY qty_sold DESC, sales_amount DESC
      `)
      .all(fromDate);

    const totalOilQty = oilByBrand.reduce((acc, r) => acc + Number(r.qty_sold), 0);

    const categoryBreakdown = db
      .prepare(`
        SELECT
          bi.category,
          COUNT(DISTINCT bi.bill_id) AS bill_count,
          SUM(bi.qty) AS qty_sold,
          SUM(bi.amount) AS sales_amount,
          SUM(bi.unit_cost * bi.qty) AS cost_amount,
          SUM(bi.amount - (bi.unit_cost * bi.qty)) AS profit_amount
        FROM bill_items bi
        JOIN bills b ON b.id = bi.bill_id
        WHERE b.delivery_date >= ?
        GROUP BY bi.category
        ORDER BY sales_amount DESC
      `)
      .all(fromDate);

    const topSpareParts = db
      .prepare(`
        SELECT
          bi.particulars,
          COALESCE(NULLIF(TRIM(bi.brand), ''), '-') AS brand,
          SUM(bi.qty) AS qty_sold,
          SUM(bi.amount) AS sales_amount,
          SUM(bi.amount - (bi.unit_cost * bi.qty)) AS profit_amount
        FROM bill_items bi
        JOIN bills b ON b.id = bi.bill_id
        WHERE b.delivery_date >= ? AND bi.category = 'Spare Part'
        GROUP BY bi.particulars, brand
        ORDER BY sales_amount DESC
        LIMIT 8
      `)
      .all(fromDate);

    const paymentModes = db
      .prepare(`
        SELECT
          p.mode,
          COUNT(*) AS tx_count,
          SUM(p.amount) AS total_amount
        FROM payments p
        WHERE p.paid_on >= ?
        GROUP BY p.mode
        ORDER BY total_amount DESC
      `)
      .all(fromDate);

    const pendingBills = db
      .prepare(`
        SELECT id, invoice_no, customer_name, mobile, vehicle_no, delivery_date,
               total_amount, paid_amount, (total_amount - paid_amount) AS balance, payment_status
        FROM bills
        WHERE total_amount > paid_amount
        ORDER BY delivery_date ASC, id ASC
        LIMIT 10
      `)
      .all();

    const trend = db
      .prepare(`
        SELECT
          CASE
            WHEN ? = 'weekly' THEN delivery_date
            WHEN ? = 'monthly' THEN delivery_date
            ELSE substr(delivery_date, 1, 7)
          END AS bucket,
          COUNT(*) AS services,
          SUM(total_amount) AS revenue,
          SUM(total_amount - total_cost) AS profit
        FROM bills
        WHERE delivery_date >= ?
        GROUP BY bucket
        ORDER BY bucket ASC
      `)
      .all(period, period, fromDate);

    const lowStock = db
      .prepare(`
        SELECT id, item_name, category, brand, qty, min_qty, unit
        FROM stock_items
        WHERE active = 1 AND category != 'Labour' AND qty <= min_qty
        ORDER BY qty ASC
        LIMIT 10
      `)
      .all();

    const totalCustomers = db.prepare('SELECT COUNT(*) AS c FROM customers').get().c;
    const pendingPrints = db.prepare("SELECT COUNT(*) AS c FROM print_jobs WHERE status IN ('pending', 'printing')").get().c;
    const salaryRow = db
      .prepare('SELECT COALESCE(SUM(amount), 0) AS total FROM staff_salaries WHERE payment_date >= ?')
      .get(fromDate);
    const salaryTotal = Number(salaryRow?.total || 0);
    const netProfit = profit - salaryTotal;

    const todayStr = formatDateYmd();
    const activeJobs = db
      .prepare(`
        SELECT * FROM service_jobs
        WHERE status != 'Delivered'
        ORDER BY expected_delivery ASC, id ASC
        LIMIT 20
      `)
      .all()
      .map((j) => ({ ...j, is_overdue: j.expected_delivery < todayStr }));

    const jobCounts = {
      active: activeJobs.length,
      overdue: activeJobs.filter((j) => j.is_overdue).length,
      parts_pending: activeJobs.filter((j) => j.status === 'Parts Pending').length,
      ready: activeJobs.filter((j) => j.status === 'Ready for Delivery').length,
    };

    const usedCarsAll = db.prepare('SELECT status, purchase_price, repair_cost, expected_price, sold_price, sold_date FROM used_cars').all();
    const usedCarSummary = {
      available: usedCarsAll.filter((c) => c.status === 'Available').length,
      reserved: usedCarsAll.filter((c) => c.status === 'Reserved').length,
      sold: usedCarsAll.filter((c) => c.status === 'Sold').length,
      stock_value: usedCarsAll
        .filter((c) => c.status !== 'Sold')
        .reduce((s, c) => s + Number(c.purchase_price || 0) + Number(c.repair_cost || 0), 0),
      sold_profit: usedCarsAll
        .filter((c) => c.status === 'Sold' && (!c.sold_date || c.sold_date >= fromDate))
        .reduce((s, c) => s + (Number(c.sold_price || 0) - Number(c.purchase_price || 0) - Number(c.repair_cost || 0)), 0),
    };

    const recentBills = db
      .prepare(`
        SELECT id, invoice_no, customer_name, mobile, vehicle_no, delivery_date, total_amount,
               paid_amount, (total_amount - total_cost) AS profit, payment_status, payment_mode
        FROM bills
        ORDER BY delivery_date DESC, id DESC
        LIMIT 8
      `)
      .all();

    return sendJson(res, 200, {
      period,
      fromDate,
      kpis: {
        service_count: kpi.service_count,
        revenue: kpi.revenue,
        cost: kpi.cost,
        profit,
        salary_total: salaryTotal,
        net_profit: netProfit,
        margin_pct: marginPct,
        collected: kpi.collected,
        pending: kpi.pending,
        oil_qty: totalOilQty,
        total_customers: totalCustomers,
        pending_prints: pendingPrints,
      },
      periodSummary,
      categoryBreakdown,
      topSpareParts,
      paymentModes,
      pendingBills,
      activeJobs,
      jobCounts,
      usedCarSummary,
      oilByBrand,
      trend,
      lowStock,
      recentBills,
    });
  }

  // --- CUSTOMERS ---
  if (pathname === '/api/customers' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const limit = Math.min(Number(url.searchParams.get('limit') || 100), 500);
    let rows;
    if (q) {
      const like = `%${q}%`;
      rows = db
        .prepare(`
          SELECT * FROM customers
          WHERE lower(cust_code) LIKE ? OR lower(name) LIKE ? OR lower(mobile) LIKE ?
             OR lower(vehicle_no) LIKE ? OR lower(address) LIKE ? OR lower(vehicle_name) LIKE ?
          ORDER BY id DESC LIMIT ?
        `)
        .all(like, like, like, like, like, like, limit);
    } else {
      rows = db.prepare('SELECT * FROM customers ORDER BY id DESC LIMIT ?').all(limit);
    }
    return sendJson(res, 200, { customers: rows });
  }

  if (pathname === '/api/customers' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const name = String(body.name || '').trim().toUpperCase();
      if (!name) return sendJson(res, 400, { error: 'Customer name is required' });
      const settingRow = db.prepare("SELECT value FROM settings WHERE key = 'next_cust_code'").get();
      const nextCode = body.cust_code ? String(body.cust_code).trim() : String(settingRow ? settingRow.value : 1275);
      if (!body.cust_code) {
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('next_cust_code', ?)").run(
          String(Number(nextCode) + 1)
        );
      }
      try {
        const info = db
          .prepare(`
            INSERT INTO customers (cust_code, name, mobile, address, vehicle_no, vehicle_name, last_kms)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `)
          .run(
            nextCode,
            name,
            String(body.mobile || '').trim(),
            String(body.address || '').trim().toUpperCase(),
            String(body.vehicle_no || '').trim().toUpperCase(),
            String(body.vehicle_name || '').trim().toUpperCase(),
            Number(body.last_kms || 0)
          );
        const created = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(info.lastInsertRowid));
        return sendJson(res, 201, { customer: created });
      } catch (e) {
        return sendJson(res, 400, { error: e.message.includes('UNIQUE') ? 'Customer code already exists' : e.message });
      }
    });
  }

  const custMatch = pathname.match(/^\/api\/customers\/(\d+)$/);
  if (custMatch && method === 'PUT') {
    const user = requireAuth(req, res);
    if (!user) return;
    const id = Number(custMatch[1]);
    return readBody(req).then((body) => {
      db.prepare(`
        UPDATE customers
        SET name = ?, mobile = ?, address = ?, vehicle_no = ?, vehicle_name = ?, last_kms = ?
        WHERE id = ?
      `).run(
        String(body.name || '').trim().toUpperCase(),
        String(body.mobile || '').trim(),
        String(body.address || '').trim().toUpperCase(),
        String(body.vehicle_no || '').trim().toUpperCase(),
        String(body.vehicle_name || '').trim().toUpperCase(),
        Number(body.last_kms || 0),
        id
      );
      const updated = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
      return sendJson(res, 200, { customer: updated });
    });
  }

  if (custMatch && method === 'DELETE') {
    const user = requireOwner(req, res);
    if (!user) return;
    db.prepare('DELETE FROM customers WHERE id = ?').run(Number(custMatch[1]));
    return sendJson(res, 200, { ok: true });
  }

  const histMatch = pathname.match(/^\/api\/customers\/(\d+)\/history$/);
  if (histMatch && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const id = Number(histMatch[1]);
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    if (!customer) return sendJson(res, 404, { error: 'Customer not found' });
    const bills = db
      .prepare(`
        SELECT id, invoice_no, vehicle_no, vehicle_name, kms, delivery_date, total_amount, paid_amount, payment_status, payment_mode, notes
        FROM bills
        WHERE customer_id = ? OR (vehicle_no != '' AND upper(vehicle_no) = upper(?))
        ORDER BY delivery_date DESC, id DESC
      `)
      .all(id, customer.vehicle_no || '');
    const itemsStmt = db.prepare('SELECT particulars, category, brand, qty, unit_price, amount FROM bill_items WHERE bill_id = ? ORDER BY id ASC');
    const history = bills.map((b) => ({ ...b, items: itemsStmt.all(b.id) }));
    return sendJson(res, 200, { customer, history });
  }

  // --- VEHICLE / CAR HISTORY SEARCH ---
  if (pathname === '/api/history' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const limit = Math.min(Number(url.searchParams.get('limit') || 50), 200);
    let bills;
    if (q) {
      const like = `%${q}%`;
      bills = db
        .prepare(`
          SELECT id, invoice_no, customer_name, mobile, address, vehicle_no, vehicle_name,
                 kms, delivery_date, total_amount, paid_amount, payment_status, payment_mode, notes
          FROM bills
          WHERE lower(vehicle_no) LIKE ? OR lower(customer_name) LIKE ? OR lower(mobile) LIKE ? OR lower(invoice_no) LIKE ?
          ORDER BY delivery_date DESC, id DESC
          LIMIT ?
        `)
        .all(like, like, like, like, limit);
    } else {
      bills = db
        .prepare(`
          SELECT id, invoice_no, customer_name, mobile, address, vehicle_no, vehicle_name,
                 kms, delivery_date, total_amount, paid_amount, payment_status, payment_mode, notes
          FROM bills
          ORDER BY delivery_date DESC, id DESC
          LIMIT ?
        `)
        .all(limit);
    }
    const itemsStmt = db.prepare('SELECT particulars, category, brand, qty, unit_price, amount FROM bill_items WHERE bill_id = ? ORDER BY id ASC');
    return sendJson(res, 200, { records: bills.map((b) => ({ ...b, items: itemsStmt.all(b.id) })) });
  }

  // --- STOCK ITEMS (RBAC: strip cost_price for engineer) ---
  if (pathname === '/api/stock' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim();
    const clauses = ['active = 1'];
    const params = [];
    if (q) {
      clauses.push('(lower(item_name) LIKE ? OR lower(brand) LIKE ? OR lower(category) LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (category) {
      clauses.push('category = ?');
      params.push(category);
    }
    const rows = db
      .prepare(`SELECT * FROM stock_items WHERE ${clauses.join(' AND ')} ORDER BY category ASC, item_name ASC`)
      .all(...params);
    const items =
      user.role === 'owner'
        ? rows
        : rows.map(({ cost_price, ...rest }) => rest);
    return sendJson(res, 200, { items });
  }

  if (pathname === '/api/stock' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const name = String(body.item_name || '').trim().toUpperCase();
      if (!name) return sendJson(res, 400, { error: 'Item name is required' });
      try {
        const info = db
          .prepare(`
            INSERT INTO stock_items (item_name, category, brand, unit, qty, min_qty, cost_price, sell_price)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .run(
            name,
            String(body.category || 'Spare Part').trim(),
            String(body.brand || '').trim(),
            String(body.unit || 'Nos').trim(),
            Number(body.qty || 0),
            Number(body.min_qty || 3),
            Number(body.cost_price || 0),
            Number(body.sell_price || 0)
          );
        const created = db.prepare('SELECT * FROM stock_items WHERE id = ?').get(Number(info.lastInsertRowid));
        return sendJson(res, 201, { item: created });
      } catch (e) {
        return sendJson(res, 400, { error: e.message.includes('UNIQUE') ? 'Item already exists' : e.message });
      }
    });
  }

  const stockMatch = pathname.match(/^\/api\/stock\/(\d+)$/);
  if (stockMatch && method === 'PUT') {
    const user = requireOwner(req, res);
    if (!user) return;
    const id = Number(stockMatch[1]);
    return readBody(req).then((body) => {
      db.prepare(`
        UPDATE stock_items
        SET item_name = ?, category = ?, brand = ?, unit = ?, qty = ?, min_qty = ?, cost_price = ?, sell_price = ?,
            updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).run(
        String(body.item_name || '').trim().toUpperCase(),
        String(body.category || 'Spare Part').trim(),
        String(body.brand || '').trim(),
        String(body.unit || 'Nos').trim(),
        Number(body.qty || 0),
        Number(body.min_qty || 3),
        Number(body.cost_price || 0),
        Number(body.sell_price || 0),
        id
      );
      const updated = db.prepare('SELECT * FROM stock_items WHERE id = ?').get(id);
      return sendJson(res, 200, { item: updated });
    });
  }

  if (stockMatch && method === 'DELETE') {
    const user = requireOwner(req, res);
    if (!user) return;
    db.prepare('UPDATE stock_items SET active = 0 WHERE id = ?').run(Number(stockMatch[1]));
    return sendJson(res, 200, { ok: true });
  }

  // --- BILLS ---
  if (pathname === '/api/bills' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const limit = Math.min(Number(url.searchParams.get('limit') || 50), 200);
    let rows;
    if (q) {
      const like = `%${q}%`;
      rows = db
        .prepare(`
          SELECT * FROM bills
          WHERE lower(invoice_no) LIKE ? OR lower(customer_name) LIKE ? OR lower(vehicle_no) LIKE ? OR lower(mobile) LIKE ?
          ORDER BY delivery_date DESC, id DESC LIMIT ?
        `)
        .all(like, like, like, like, limit);
    } else {
      rows = db.prepare('SELECT * FROM bills ORDER BY delivery_date DESC, id DESC LIMIT ?').all(limit);
    }
    const bills =
      user.role === 'owner'
        ? rows.map((b) => ({ ...b, profit: b.total_amount - b.total_cost }))
        : rows.map(({ total_cost, ...rest }) => rest);
    return sendJson(res, 200, { bills });
  }

  if (pathname === '/api/bills' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) return sendJson(res, 400, { error: 'Add at least one billing item' });
      const customerName = String(body.customer_name || '').trim().toUpperCase();
      const vehicleNo = String(body.vehicle_no || '').trim().toUpperCase();
      if (!customerName || !vehicleNo) {
        return sendJson(res, 400, { error: 'Customer name and Vehicle No are required' });
      }

      const deliveryDate = body.delivery_date || formatDateYmd();
      const invoiceNo = generateInvoiceNo(deliveryDate);
      let totalAmount = 0;
      let totalCost = 0;

      const resolvedItems = items.map((it) => {
        const qty = Number(it.qty || 1);
        const unitPrice = Number(it.unit_price || 0);
        const amount = Math.round(qty * unitPrice * 100) / 100;
        let stockRow = null;
        if (it.stock_item_id) {
          stockRow = db.prepare('SELECT * FROM stock_items WHERE id = ?').get(Number(it.stock_item_id));
        } else if (it.particulars) {
          stockRow = db
            .prepare('SELECT * FROM stock_items WHERE upper(item_name) = upper(?) AND active = 1')
            .get(String(it.particulars).trim());
        }
        const unitCost = stockRow ? Number(stockRow.cost_price) : 0;
        const category = it.category || (stockRow ? stockRow.category : 'Spare Part');
        const brand = it.brand || (stockRow ? stockRow.brand : '');
        totalAmount += amount;
        totalCost += unitCost * qty;
        return {
          stock_item_id: stockRow ? stockRow.id : null,
          particulars: String(it.particulars || (stockRow ? stockRow.item_name : '')).trim().toUpperCase(),
          category,
          brand,
          qty,
          unit_price: unitPrice,
          unit_cost: unitCost,
          amount,
          deductStock: stockRow && stockRow.category !== 'Labour',
        };
      });

      const paymentMode = body.payment_mode || 'Cash';
      const paymentStatus = body.payment_status || 'Paid';
      const paidAmount =
        paymentStatus === 'Paid'
          ? totalAmount
          : paymentStatus === 'Pending'
          ? 0
          : Math.min(totalAmount, Math.max(0, Number(body.paid_amount || 0)));

      const billInfo = db
        .prepare(`
          INSERT INTO bills (
            invoice_no, customer_id, customer_name, address, mobile, vehicle_no, vehicle_name,
            kms, delivery_date, notes, total_amount, total_cost, paid_amount, payment_status,
            payment_mode, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          invoiceNo,
          body.customer_id ? Number(body.customer_id) : null,
          customerName,
          String(body.address || '').trim().toUpperCase(),
          String(body.mobile || '').trim(),
          vehicleNo,
          String(body.vehicle_name || '').trim().toUpperCase(),
          Number(body.kms || 0),
          deliveryDate,
          String(body.notes || '').trim(),
          totalAmount,
          totalCost,
          paidAmount,
          paymentStatus,
          paymentMode,
          user.id
        );

      const billId = Number(billInfo.lastInsertRowid);
      const itemInsert = db.prepare(`
        INSERT INTO bill_items (bill_id, stock_item_id, particulars, category, brand, qty, unit_price, unit_cost, amount)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const stockUpdate = db.prepare("UPDATE stock_items SET qty = MAX(0, qty - ?), updated_at = datetime('now', 'localtime') WHERE id = ?");

      for (const ri of resolvedItems) {
        itemInsert.run(billId, ri.stock_item_id, ri.particulars, ri.category, ri.brand, ri.qty, ri.unit_price, ri.unit_cost, ri.amount);
        if (ri.deductStock && ri.stock_item_id) {
          stockUpdate.run(ri.qty, ri.stock_item_id);
        }
      }

      if (paidAmount > 0) {
        db.prepare('INSERT INTO payments (bill_id, amount, mode, paid_on, reference, received_by) VALUES (?, ?, ?, ?, ?, ?)').run(
          billId,
          paidAmount,
          paymentMode,
          deliveryDate,
          String(body.payment_ref || '').trim(),
          user.id
        );
      }

      if (body.customer_id && Number(body.kms || 0) > 0) {
        db.prepare('UPDATE customers SET last_kms = MAX(last_kms, ?) WHERE id = ?').run(
          Number(body.kms),
          Number(body.customer_id)
        );
      }

      if (body.quotation_id) {
        db.prepare("UPDATE quotations SET status = 'Converted', converted_bill_id = ? WHERE id = ?").run(
          billId,
          Number(body.quotation_id)
        );
      }

      return sendJson(res, 201, { bill: getBillById(billId, user.role === 'owner') });
    });
  }

  const billMatch = pathname.match(/^\/api\/bills\/(\d+)$/);
  if (billMatch && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const bill = getBillById(Number(billMatch[1]), user.role === 'owner');
    if (!bill) return sendJson(res, 404, { error: 'Bill not found' });
    return sendJson(res, 200, { bill });
  }

  if (billMatch && method === 'PUT') {
    const user = requireAuth(req, res);
    if (!user) return;
    const billId = Number(billMatch[1]);
    return readBody(req).then((body) => {
      const existing = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId);
      if (!existing) return sendJson(res, 404, { error: 'Bill not found' });

      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) return sendJson(res, 400, { error: 'Add at least one billing item' });

      // Restore previous stock quantities for stocked items on this bill
      const oldItems = db.prepare('SELECT stock_item_id, category, qty FROM bill_items WHERE bill_id = ?').all(billId);
      const restoreStock = db.prepare("UPDATE stock_items SET qty = qty + ?, updated_at = datetime('now', 'localtime') WHERE id = ?");
      for (const oi of oldItems) {
        if (oi.stock_item_id && oi.category !== 'Labour') {
          restoreStock.run(oi.qty, oi.stock_item_id);
        }
      }

      // Resolve updated line items
      let totalAmount = 0;
      let totalCost = 0;
      const resolvedItems = items.map((it) => {
        const qty = Number(it.qty || 1);
        const unitPrice = Number(it.unit_price || 0);
        const amount = Math.round(qty * unitPrice * 100) / 100;
        let stockRow = null;
        if (it.stock_item_id) {
          stockRow = db.prepare('SELECT * FROM stock_items WHERE id = ?').get(Number(it.stock_item_id));
        } else if (it.particulars) {
          stockRow = db
            .prepare('SELECT * FROM stock_items WHERE upper(item_name) = upper(?) AND active = 1')
            .get(String(it.particulars).trim());
        }
        const unitCost = stockRow ? Number(stockRow.cost_price) : Number(it.unit_cost || 0);
        const category = it.category || (stockRow ? stockRow.category : 'Spare Part');
        const brand = it.brand || (stockRow ? stockRow.brand : '');
        totalAmount += amount;
        totalCost += unitCost * qty;
        return {
          stock_item_id: stockRow ? stockRow.id : null,
          particulars: String(it.particulars || (stockRow ? stockRow.item_name : '')).trim().toUpperCase(),
          category,
          brand,
          qty,
          unit_price: unitPrice,
          unit_cost: unitCost,
          amount,
          deductStock: stockRow && stockRow.category !== 'Labour',
        };
      });

      const paidAmount = Number(existing.paid_amount || 0);
      const paymentStatus = paidAmount >= totalAmount ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';

      db.prepare(`
        UPDATE bills
        SET customer_name = ?, address = ?, mobile = ?, vehicle_no = ?, vehicle_name = ?,
            kms = ?, delivery_date = ?, notes = ?, total_amount = ?, total_cost = ?, payment_status = ?
        WHERE id = ?
      `).run(
        String(body.customer_name || existing.customer_name).trim().toUpperCase(),
        String(body.address ?? existing.address).trim().toUpperCase(),
        String(body.mobile ?? existing.mobile).trim(),
        String(body.vehicle_no || existing.vehicle_no).trim().toUpperCase(),
        String(body.vehicle_name ?? existing.vehicle_name).trim().toUpperCase(),
        Number(body.kms ?? existing.kms),
        body.delivery_date || existing.delivery_date,
        String(body.notes ?? existing.notes).trim(),
        totalAmount,
        totalCost,
        paymentStatus,
        billId
      );

      db.prepare('DELETE FROM bill_items WHERE bill_id = ?').run(billId);
      const itemInsert = db.prepare(`
        INSERT INTO bill_items (bill_id, stock_item_id, particulars, category, brand, qty, unit_price, unit_cost, amount)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const stockDeduct = db.prepare("UPDATE stock_items SET qty = MAX(0, qty - ?), updated_at = datetime('now', 'localtime') WHERE id = ?");
      for (const ri of resolvedItems) {
        itemInsert.run(billId, ri.stock_item_id, ri.particulars, ri.category, ri.brand, ri.qty, ri.unit_price, ri.unit_cost, ri.amount);
        if (ri.deductStock && ri.stock_item_id) {
          stockDeduct.run(ri.qty, ri.stock_item_id);
        }
      }

      return sendJson(res, 200, { bill: getBillById(billId, user.role === 'owner') });
    });
  }

  const billPayMatch = pathname.match(/^\/api\/bills\/(\d+)\/payments$/);
  if (billPayMatch && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    const billId = Number(billPayMatch[1]);
    return readBody(req).then((body) => {
      const amount = Number(body.amount || 0);
      if (amount <= 0) return sendJson(res, 400, { error: 'Amount must be greater than zero' });
      const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId);
      if (!bill) return sendJson(res, 404, { error: 'Bill not found' });
      db.prepare('INSERT INTO payments (bill_id, amount, mode, paid_on, reference, received_by) VALUES (?, ?, ?, ?, ?, ?)').run(
        billId,
        amount,
        body.mode || 'Cash',
        body.paid_on || formatDateYmd(),
        String(body.reference || '').trim(),
        user.id
      );
      const newPaid = Math.min(bill.total_amount, Number(bill.paid_amount) + amount);
      const newStatus = newPaid >= bill.total_amount ? 'Paid' : newPaid > 0 ? 'Partial' : 'Pending';
      db.prepare('UPDATE bills SET paid_amount = ?, payment_status = ? WHERE id = ?').run(newPaid, newStatus, billId);
      return sendJson(res, 200, { bill: getBillById(billId, user.role === 'owner') });
    });
  }

  // --- SERVICE TEMPLATES / PRESETS ---
  if (pathname === '/api/templates' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const rows = db.prepare('SELECT * FROM service_templates ORDER BY sort_order ASC, id ASC').all();
    const stockRows = db.prepare('SELECT id, item_name, category, brand, sell_price FROM stock_items WHERE active = 1').all();
    const byName = new Map(stockRows.map((s) => [s.item_name.toUpperCase(), s]));
    const templates = rows.map((r) => {
      let rawItems = [];
      try { rawItems = JSON.parse(r.items_json); } catch {}
      const items = rawItems.map((it) => {
        const match = byName.get(String(it.particulars || '').toUpperCase());
        return {
          stock_item_id: match ? match.id : null,
          particulars: String(it.particulars || '').toUpperCase(),
          category: it.category || (match ? match.category : 'Spare Part'),
          brand: it.brand || (match ? match.brand : ''),
          qty: Number(it.qty || 1),
          unit_price: it.unit_price != null ? Number(it.unit_price) : match ? Number(match.sell_price) : 0,
        };
      });
      return { id: r.id, name: r.name, description: r.description, sort_order: r.sort_order, items };
    });
    return sendJson(res, 200, { templates });
  }

  if (pathname === '/api/templates' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const name = String(body.name || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!name || items.length === 0) {
        return sendJson(res, 400, { error: 'Template name and at least one item are required' });
      }
      try {
        const info = db
          .prepare('INSERT INTO service_templates (name, description, items_json, sort_order) VALUES (?, ?, ?, ?)')
          .run(name, String(body.description || '').trim(), JSON.stringify(items), Number(body.sort_order || 10));
        return sendJson(res, 201, { id: Number(info.lastInsertRowid), name });
      } catch (e) {
        return sendJson(res, 400, { error: e.message.includes('UNIQUE') ? 'Template name already exists' : e.message });
      }
    });
  }

  const tplMatch = pathname.match(/^\/api\/templates\/(\d+)$/);
  if (tplMatch && method === 'PUT') {
    const user = requireOwner(req, res);
    if (!user) return;
    const id = Number(tplMatch[1]);
    return readBody(req).then((body) => {
      const name = String(body.name || '').trim();
      const items = Array.isArray(body.items) ? body.items : [];
      if (!name || items.length === 0) {
        return sendJson(res, 400, { error: 'Template name and at least one item are required' });
      }
      db.prepare('UPDATE service_templates SET name = ?, description = ?, items_json = ? WHERE id = ?').run(
        name,
        String(body.description || '').trim(),
        JSON.stringify(items),
        id
      );
      return sendJson(res, 200, { ok: true });
    });
  }

  if (tplMatch && method === 'DELETE') {
    const user = requireOwner(req, res);
    if (!user) return;
    db.prepare('DELETE FROM service_templates WHERE id = ?').run(Number(tplMatch[1]));
    return sendJson(res, 200, { ok: true });
  }

  // --- ACTIVE SERVICE JOBS / JOB CARDS (OWNER & ENGINEER) ---
  if (pathname === '/api/jobs' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const status = (url.searchParams.get('status') || '').trim();
    const todayStr = formatDateYmd();
    let rows;
    if (status === 'active') {
      rows = db.prepare("SELECT * FROM service_jobs WHERE status != 'Delivered' ORDER BY expected_delivery ASC, id ASC").all();
    } else if (status) {
      rows = db.prepare('SELECT * FROM service_jobs WHERE status = ? ORDER BY expected_delivery ASC, id DESC').all(status);
    } else {
      rows = db.prepare('SELECT * FROM service_jobs ORDER BY (status = \'Delivered\') ASC, expected_delivery ASC, id DESC').all();
    }
    const jobs = rows.map((j) => ({ ...j, is_overdue: j.status !== 'Delivered' && j.expected_delivery < todayStr }));
    return sendJson(res, 200, { jobs });
  }

  if (pathname === '/api/jobs' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const vehicleNo = String(body.vehicle_no || '').trim().toUpperCase();
      const customerName = String(body.customer_name || '').trim().toUpperCase();
      if (!vehicleNo || !customerName) {
        return sendJson(res, 400, { error: 'Vehicle No and Customer Name are required' });
      }
      const allowedStatus = ['Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered'];
      const st = allowedStatus.includes(body.status) ? body.status : 'Received';
      const todayStr = formatDateYmd();
      const info = db
        .prepare(`
          INSERT INTO service_jobs (vehicle_no, customer_name, mobile, vehicle_name, kms, work_summary, received_date, expected_delivery, status, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          vehicleNo,
          customerName,
          String(body.mobile || '').trim(),
          String(body.vehicle_name || '').trim().toUpperCase(),
          Number(body.kms || 0),
          String(body.work_summary || '').trim(),
          body.received_date || todayStr,
          body.expected_delivery || todayStr,
          st,
          String(body.notes || '').trim()
        );
      const created = db.prepare('SELECT * FROM service_jobs WHERE id = ?').get(Number(info.lastInsertRowid));
      return sendJson(res, 201, { job: { ...created, is_overdue: created.status !== 'Delivered' && created.expected_delivery < todayStr } });
    });
  }

  const jobMatch = pathname.match(/^\/api\/jobs\/(\d+)$/);
  if (jobMatch && method === 'PUT') {
    const user = requireAuth(req, res);
    if (!user) return;
    const id = Number(jobMatch[1]);
    return readBody(req).then((body) => {
      const existing = db.prepare('SELECT * FROM service_jobs WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Job card not found' });
      const allowedStatus = ['Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered'];
      const nextStatus = allowedStatus.includes(body.status) ? body.status : existing.status;
      db.prepare(`
        UPDATE service_jobs
        SET vehicle_no = ?, customer_name = ?, mobile = ?, vehicle_name = ?, kms = ?, work_summary = ?,
            expected_delivery = ?, status = ?, notes = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).run(
        body.vehicle_no != null ? String(body.vehicle_no).trim().toUpperCase() : existing.vehicle_no,
        body.customer_name != null ? String(body.customer_name).trim().toUpperCase() : existing.customer_name,
        body.mobile != null ? String(body.mobile).trim() : existing.mobile,
        body.vehicle_name != null ? String(body.vehicle_name).trim().toUpperCase() : existing.vehicle_name,
        body.kms != null ? Number(body.kms) : Number(existing.kms || 0),
        body.work_summary != null ? String(body.work_summary).trim() : existing.work_summary,
        body.expected_delivery || existing.expected_delivery,
        nextStatus,
        body.notes != null ? String(body.notes).trim() : existing.notes,
        id
      );
      const updated = db.prepare('SELECT * FROM service_jobs WHERE id = ?').get(id);
      const todayStr = formatDateYmd();
      return sendJson(res, 200, { job: { ...updated, is_overdue: updated.status !== 'Delivered' && updated.expected_delivery < todayStr } });
    });
  }

  if (jobMatch && method === 'DELETE') {
    const user = requireOwner(req, res);
    if (!user) return;
    db.prepare('DELETE FROM service_jobs WHERE id = ?').run(Number(jobMatch[1]));
    return sendJson(res, 200, { ok: true });
  }

  // --- PRE-OWNED CAR SALES ---
  if (pathname === '/api/used-cars' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const status = (url.searchParams.get('status') || '').trim();
    const rows = status && ['Available', 'Reserved', 'Sold'].includes(status)
      ? db.prepare('SELECT * FROM used_cars WHERE status = ? ORDER BY id DESC').all(status)
      : db.prepare("SELECT * FROM used_cars ORDER BY (status = 'Sold') ASC, id DESC").all();

    const cars = user.role === 'owner'
      ? rows.map((c) => {
          const total_cost = Number(c.purchase_price || 0) + Number(c.repair_cost || 0);
          const profit = c.status === 'Sold' ? Number(c.sold_price || 0) - total_cost : 0;
          return { ...c, total_cost, profit };
        })
      : rows.map(({ purchase_price, repair_cost, seller_name, seller_mobile, ...rest }) => rest);

    return sendJson(res, 200, { cars });
  }

  if (pathname === '/api/used-cars' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const vehicleNo = String(body.vehicle_no || '').trim().toUpperCase();
      const makeModel = String(body.make_model || '').trim().toUpperCase();
      if (!vehicleNo || !makeModel) {
        return sendJson(res, 400, { error: 'Vehicle No and Make / Model are required' });
      }
      const status = ['Available', 'Reserved', 'Sold'].includes(body.status) ? body.status : 'Available';
      try {
        const info = db
          .prepare(`
            INSERT INTO used_cars (
              vehicle_no, make_model, year, fuel_type, transmission, kms, owner_count, color,
              purchase_price, repair_cost, expected_price, sold_price, purchase_date, sold_date,
              seller_name, seller_mobile, buyer_name, buyer_mobile, status, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .run(
            vehicleNo,
            makeModel,
            Number(body.year || new Date().getFullYear()),
            String(body.fuel_type || 'Petrol').trim(),
            String(body.transmission || 'Manual').trim(),
            Number(body.kms || 0),
            String(body.owner_count || '1st Owner').trim(),
            String(body.color || '').trim().toUpperCase(),
            Number(body.purchase_price || 0),
            Number(body.repair_cost || 0),
            Number(body.expected_price || 0),
            Number(body.sold_price || 0),
            body.purchase_date || formatDateYmd(),
            status === 'Sold' ? (body.sold_date || formatDateYmd()) : (body.sold_date || ''),
            String(body.seller_name || '').trim().toUpperCase(),
            String(body.seller_mobile || '').trim(),
            String(body.buyer_name || '').trim().toUpperCase(),
            String(body.buyer_mobile || '').trim(),
            status,
            String(body.notes || '').trim()
          );
        const created = db.prepare('SELECT * FROM used_cars WHERE id = ?').get(Number(info.lastInsertRowid));
        return sendJson(res, 201, { car: created });
      } catch (e) {
        return sendJson(res, 400, { error: e.message.includes('UNIQUE') ? 'Vehicle No already exists in Pre-Owned Cars' : e.message });
      }
    });
  }

  const ucMatch = pathname.match(/^\/api\/used-cars\/(\d+)$/);
  if (ucMatch && method === 'PUT') {
    const user = requireOwner(req, res);
    if (!user) return;
    const id = Number(ucMatch[1]);
    return readBody(req).then((body) => {
      const existing = db.prepare('SELECT * FROM used_cars WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Car record not found' });
      const status = ['Available', 'Reserved', 'Sold'].includes(body.status) ? body.status : existing.status;
      db.prepare(`
        UPDATE used_cars
        SET vehicle_no = ?, make_model = ?, year = ?, fuel_type = ?, transmission = ?, kms = ?, owner_count = ?, color = ?,
            purchase_price = ?, repair_cost = ?, expected_price = ?, sold_price = ?, purchase_date = ?, sold_date = ?,
            seller_name = ?, seller_mobile = ?, buyer_name = ?, buyer_mobile = ?, status = ?, notes = ?,
            updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).run(
        body.vehicle_no != null ? String(body.vehicle_no).trim().toUpperCase() : existing.vehicle_no,
        body.make_model != null ? String(body.make_model).trim().toUpperCase() : existing.make_model,
        body.year != null ? Number(body.year) : existing.year,
        body.fuel_type || existing.fuel_type,
        body.transmission || existing.transmission,
        body.kms != null ? Number(body.kms) : existing.kms,
        body.owner_count || existing.owner_count,
        body.color != null ? String(body.color).trim().toUpperCase() : existing.color,
        body.purchase_price != null ? Number(body.purchase_price) : existing.purchase_price,
        body.repair_cost != null ? Number(body.repair_cost) : existing.repair_cost,
        body.expected_price != null ? Number(body.expected_price) : existing.expected_price,
        body.sold_price != null ? Number(body.sold_price) : existing.sold_price,
        body.purchase_date || existing.purchase_date,
        status === 'Sold' ? (body.sold_date || existing.sold_date || formatDateYmd()) : (body.sold_date ?? existing.sold_date),
        body.seller_name != null ? String(body.seller_name).trim().toUpperCase() : existing.seller_name,
        body.seller_mobile != null ? String(body.seller_mobile).trim() : existing.seller_mobile,
        body.buyer_name != null ? String(body.buyer_name).trim().toUpperCase() : existing.buyer_name,
        body.buyer_mobile != null ? String(body.buyer_mobile).trim() : existing.buyer_mobile,
        status,
        body.notes != null ? String(body.notes).trim() : existing.notes,
        id
      );
      const updated = db.prepare('SELECT * FROM used_cars WHERE id = ?').get(id);
      return sendJson(res, 200, { car: updated });
    });
  }

  if (ucMatch && method === 'DELETE') {
    const user = requireOwner(req, res);
    if (!user) return;
    db.prepare('DELETE FROM used_cars WHERE id = ?').run(Number(ucMatch[1]));
    return sendJson(res, 200, { ok: true });
  }

  // --- STAFF SALARIES (OWNER ONLY) ---
  if (pathname === '/api/salaries' && method === 'GET') {
    const user = requireOwner(req, res);
    if (!user) return;
    const month = (url.searchParams.get('month') || '').trim();
    const cycle = (url.searchParams.get('pay_cycle') || '').trim();
    const clauses = [];
    const params = [];
    if (month) {
      clauses.push('substr(payment_date, 1, 7) = ?');
      params.push(month);
    }
    if (cycle && ['Daily', 'Weekly', 'Monthly'].includes(cycle)) {
      clauses.push('pay_cycle = ?');
      params.push(cycle);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db.prepare(`SELECT * FROM staff_salaries ${where} ORDER BY payment_date DESC, id DESC LIMIT 200`).all(...params);
    const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
    return sendJson(res, 200, { salaries: rows, total });
  }

  if (pathname === '/api/salaries' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const staffName = String(body.staff_name || '').trim();
      const amount = Number(body.amount || 0);
      if (!staffName || amount <= 0) {
        return sendJson(res, 400, { error: 'Technician name and valid amount are required' });
      }
      const payCycle = ['Daily', 'Weekly', 'Monthly'].includes(body.pay_cycle) ? body.pay_cycle : 'Monthly';
      const paymentType = ['Salary', 'Advance', 'Bonus'].includes(body.payment_type) ? body.payment_type : 'Salary';
      const info = db
        .prepare(`
          INSERT INTO staff_salaries (staff_name, role, pay_cycle, payment_type, amount, mode, payment_date, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          staffName,
          String(body.role || 'Service Technician').trim(),
          payCycle,
          paymentType,
          amount,
          String(body.mode || 'Cash').trim(),
          body.payment_date || formatDateYmd(),
          String(body.notes || '').trim()
        );
      const created = db.prepare('SELECT * FROM staff_salaries WHERE id = ?').get(Number(info.lastInsertRowid));
      return sendJson(res, 201, { salary: created });
    });
  }

  const salMatch = pathname.match(/^\/api\/salaries\/(\d+)$/);
  if (salMatch && method === 'DELETE') {
    const user = requireOwner(req, res);
    if (!user) return;
    db.prepare('DELETE FROM staff_salaries WHERE id = ?').run(Number(salMatch[1]));
    return sendJson(res, 200, { ok: true });
  }

  // --- QUOTATIONS ---
  if (pathname === '/api/quotations' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const rows = db.prepare('SELECT * FROM quotations ORDER BY id DESC LIMIT 100').all();
    const itemStmt = db.prepare('SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY id ASC');
    return sendJson(res, 200, { quotations: rows.map((q) => ({ ...q, items: itemStmt.all(q.id) })) });
  }

  if (pathname === '/api/quotations' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) return sendJson(res, 400, { error: 'Add at least one item' });
      const total = items.reduce((s, i) => s + Number(i.qty || 1) * Number(i.unit_price || 0), 0);
      const quoteNo = `QT-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`;
      const info = db
        .prepare(`
          INSERT INTO quotations (quote_no, customer_id, customer_name, address, mobile, vehicle_no, vehicle_name, kms, quote_date, notes, total_amount, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          quoteNo,
          body.customer_id ? Number(body.customer_id) : null,
          String(body.customer_name || '').trim().toUpperCase(),
          String(body.address || '').trim().toUpperCase(),
          String(body.mobile || '').trim(),
          String(body.vehicle_no || '').trim().toUpperCase(),
          String(body.vehicle_name || '').trim().toUpperCase(),
          Number(body.kms || 0),
          body.quote_date || formatDateYmd(),
          String(body.notes || '').trim(),
          total,
          user.id
        );
      const qId = Number(info.lastInsertRowid);
      const ins = db.prepare(`
        INSERT INTO quotation_items (quotation_id, stock_item_id, particulars, category, brand, qty, unit_price, amount)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const it of items) {
        const qty = Number(it.qty || 1);
        const price = Number(it.unit_price || 0);
        ins.run(qId, it.stock_item_id || null, String(it.particulars || '').trim().toUpperCase(), it.category || 'Spare Part', it.brand || '', qty, price, qty * price);
      }
      const created = db.prepare('SELECT * FROM quotations WHERE id = ?').get(qId);
      const qItems = db.prepare('SELECT * FROM quotation_items WHERE quotation_id = ?').all(qId);
      return sendJson(res, 201, { quotation: { ...created, items: qItems } });
    });
  }

  // --- REMOTE PRINT QUEUE ---
  if (pathname === '/api/print-jobs' && method === 'GET') {
    const user = requireAuth(req, res);
    if (!user) return;
    const jobs = db.prepare('SELECT * FROM print_jobs ORDER BY id DESC LIMIT 50').all();
    return sendJson(res, 200, { jobs });
  }

  if (pathname === '/api/print-jobs' && method === 'POST') {
    const user = requireAuth(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const billId = Number(body.bill_id);
      const bill = db.prepare('SELECT id, invoice_no FROM bills WHERE id = ?').get(billId);
      if (!bill) return sendJson(res, 404, { error: 'Bill not found' });
      const info = db
        .prepare(`
          INSERT INTO print_jobs (bill_id, invoice_no, requested_by, printer_target, copies, status)
          VALUES (?, ?, ?, ?, ?, 'pending')
        `)
        .run(bill.id, bill.invoice_no, user.full_name, body.printer_target || 'Office Default Printer', Math.max(1, Number(body.copies || 1)));
      const job = db.prepare('SELECT * FROM print_jobs WHERE id = ?').get(Number(info.lastInsertRowid));
      return sendJson(res, 201, { job });
    });
  }

  if (pathname === '/api/print-jobs/pending' && method === 'GET') {
    if (!isPrintAgentAuthorized(req)) return sendJson(res, 401, { error: 'Invalid print agent key' });
    const jobs = db
      .prepare("SELECT * FROM print_jobs WHERE status = 'pending' ORDER BY id ASC LIMIT 20")
      .all();
    return sendJson(res, 200, { jobs });
  }

  const jobAckMatch = pathname.match(/^\/api\/print-jobs\/(\d+)\/ack$/);
  if (jobAckMatch && method === 'POST') {
    if (!isPrintAgentAuthorized(req)) return sendJson(res, 401, { error: 'Invalid print agent key' });
    const id = Number(jobAckMatch[1]);
    return readBody(req).then((body) => {
      const status = ['printing', 'printed', 'failed'].includes(body.status) ? body.status : 'printed';
      db.prepare("UPDATE print_jobs SET status = ?, error_message = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(
        status,
        String(body.error_message || ''),
        id
      );
      return sendJson(res, 200, { ok: true });
    });
  }

  // --- REPORTS & DOWNLOADS (OWNER ONLY) ---
  const reportMatch = pathname.match(/^\/api\/reports\/([a-z-]+)$/);
  if (reportMatch && method === 'GET') {
    const user = requireOwner(req, res);
    if (!user) return;
    const type = reportMatch[1];
    const from = url.searchParams.get('from') || '2020-01-01';
    const to = url.searchParams.get('to') || '2099-12-31';
    const format = url.searchParams.get('format') || 'json';

    let headers = [];
    let rows = [];
    let filename = `${type}-${from}-to-${to}.csv`;

    if (type === 'service-history') {
      headers = ['Invoice No', 'Delivery Date', 'Customer Name', 'Mobile', 'Address', 'Vehicle No', 'Vehicle Model', 'Kms', 'Total Amount', 'Cost', 'Profit', 'Paid', 'Balance', 'Status', 'Payment Mode', 'Notes'];
      const data = db
        .prepare('SELECT * FROM bills WHERE delivery_date BETWEEN ? AND ? ORDER BY delivery_date DESC, id DESC')
        .all(from, to);
      rows = data.map((b) => [
        b.invoice_no, b.delivery_date, b.customer_name, b.mobile, b.address, b.vehicle_no, b.vehicle_name,
        b.kms, b.total_amount, b.total_cost, b.total_amount - b.total_cost, b.paid_amount,
        b.total_amount - b.paid_amount, b.payment_status, b.payment_mode, b.notes,
      ]);
    } else if (type === 'payment-history') {
      headers = ['Payment Date', 'Invoice No', 'Customer Name', 'Vehicle No', 'Amount Paid', 'Mode', 'Reference'];
      const data = db
        .prepare(`
          SELECT p.paid_on, b.invoice_no, b.customer_name, b.vehicle_no, p.amount, p.mode, p.reference
          FROM payments p
          JOIN bills b ON b.id = p.bill_id
          WHERE p.paid_on BETWEEN ? AND ?
          ORDER BY p.paid_on DESC, p.id DESC
        `)
        .all(from, to);
      rows = data.map((r) => [r.paid_on, r.invoice_no, r.customer_name, r.vehicle_no, r.amount, r.mode, r.reference]);
    } else if (type === 'sales-summary') {
      headers = ['Month', 'No. of Services', 'Total Sales (Revenue)', 'Total Cost', 'Gross Profit', 'Margin %', 'Collected'];
      const data = db
        .prepare(`
          SELECT substr(delivery_date, 1, 7) AS month, COUNT(*) AS services,
                 SUM(total_amount) AS revenue, SUM(total_cost) AS cost,
                 SUM(total_amount - total_cost) AS profit, SUM(paid_amount) AS collected
          FROM bills
          WHERE delivery_date BETWEEN ? AND ?
          GROUP BY month
          ORDER BY month DESC
        `)
        .all(from, to);
      rows = data.map((r) => [
        r.month, r.services, r.revenue, r.cost, r.profit,
        r.revenue > 0 ? ((r.profit / r.revenue) * 100).toFixed(1) + '%' : '0%', r.collected,
      ]);
    } else if (type === 'oil-brand-sales') {
      headers = ['Oil Brand', 'Item Name', 'Qty Sold', 'Sales Amount', 'Cost Amount', 'Profit'];
      const data = db
        .prepare(`
          SELECT COALESCE(NULLIF(TRIM(bi.brand), ''), 'Other') AS brand, bi.particulars,
                 SUM(bi.qty) AS qty_sold, SUM(bi.amount) AS sales,
                 SUM(bi.unit_cost * bi.qty) AS cost, SUM(bi.amount - bi.unit_cost * bi.qty) AS profit
          FROM bill_items bi
          JOIN bills b ON b.id = bi.bill_id
          WHERE b.delivery_date BETWEEN ? AND ? AND bi.category = 'Engine Oil'
          GROUP BY brand, bi.particulars
          ORDER BY qty_sold DESC
        `)
        .all(from, to);
      rows = data.map((r) => [r.brand, r.particulars, r.qty_sold, r.sales, r.cost, r.profit]);
    } else if (type === 'inventory') {
      headers = ['Item Name', 'Category', 'Brand', 'Unit', 'Qty in Stock', 'Min Qty', 'Cost Price', 'Selling Price', 'Stock Value (Cost)'];
      const data = db.prepare('SELECT * FROM stock_items WHERE active = 1 ORDER BY category, item_name').all();
      rows = data.map((i) => [i.item_name, i.category, i.brand, i.unit, i.qty, i.min_qty, i.cost_price, i.sell_price, i.qty * i.cost_price]);
      filename = `inventory-${formatDateYmd()}.csv`;
    } else if (type === 'salaries') {
      headers = ['Payment Date', 'Technician Name', 'Role', 'Pay Cycle', 'Type', 'Amount', 'Mode', 'Notes'];
      const data = db
        .prepare('SELECT * FROM staff_salaries WHERE payment_date BETWEEN ? AND ? ORDER BY payment_date DESC, id DESC')
        .all(from, to);
      rows = data.map((r) => [r.payment_date, r.staff_name, r.role, r.pay_cycle || 'Monthly', r.payment_type, r.amount, r.mode, r.notes]);
      filename = `salaries-${from}-to-${to}.csv`;
    } else if (type === 'used-cars') {
      headers = ['Vehicle No', 'Make / Model', 'Year', 'Fuel', 'Transmission', 'Kms', 'Owner', 'Purchase Price', 'Repair Cost', 'Total Cost', 'Expected Price', 'Sold Price', 'Profit', 'Status', 'Seller', 'Buyer', 'Sold Date'];
      const data = db.prepare('SELECT * FROM used_cars ORDER BY id DESC').all();
      rows = data.map((c) => {
        const tc = Number(c.purchase_price || 0) + Number(c.repair_cost || 0);
        const pf = c.status === 'Sold' ? Number(c.sold_price || 0) - tc : '';
        return [c.vehicle_no, c.make_model, c.year, c.fuel_type, c.transmission, c.kms, c.owner_count, c.purchase_price, c.repair_cost, tc, c.expected_price, c.sold_price, pf, c.status, c.seller_name, c.buyer_name, c.sold_date];
      });
      filename = `pre-owned-cars-${formatDateYmd()}.csv`;
    } else {
      return sendJson(res, 404, { error: 'Unknown report type' });
    }

    if (format === 'csv') {
      const csv = toCsv(headers, rows);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      });
      return res.end(csv);
    }
    return sendJson(res, 200, { headers, rows });
  }

  // --- CSV BULK IMPORT / MIGRATION (OWNER ONLY) ---
  if (pathname === '/api/import/customers' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const records = parseCsvText(body.csv || '');
      let inserted = 0;
      let skipped = 0;
      const stmt = db.prepare(`
        INSERT OR IGNORE INTO customers (cust_code, name, mobile, address, vehicle_no, vehicle_name, last_kms)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const r of records) {
        const name = (r.name || r.customer_name || '').trim().toUpperCase();
        if (!name) {
          skipped++;
          continue;
        }
        const code = (r.cust_code || r.customer_code || r.code || `IMP${Date.now().toString().slice(-6)}${inserted}`).trim();
        const info = stmt.run(
          code,
          name,
          (r.mobile || r.phone || r.contact || '').trim(),
          (r.address || '').trim().toUpperCase(),
          (r.vehicle_no || r.vechile_no || r.reg_no || '').trim().toUpperCase(),
          (r.vehicle_name || r.model || r.car || '').trim().toUpperCase(),
          Number(r.last_kms || r.kms || 0)
        );
        if (info.changes > 0) inserted++;
        else skipped++;
      }
      return sendJson(res, 200, { inserted, skipped, total: records.length });
    });
  }

  if (pathname === '/api/import/stock' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const records = parseCsvText(body.csv || '');
      let inserted = 0;
      let skipped = 0;
      const stmt = db.prepare(`
        INSERT OR IGNORE INTO stock_items (item_name, category, brand, unit, qty, min_qty, cost_price, sell_price)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const r of records) {
        const name = (r.item_name || r.particulars || r.name || '').trim().toUpperCase();
        if (!name) {
          skipped++;
          continue;
        }
        const info = stmt.run(
          name,
          (r.category || 'Spare Part').trim(),
          (r.brand || '').trim(),
          (r.unit || 'Nos').trim(),
          Number(r.qty || r.stock || 0),
          Number(r.min_qty || 3),
          Number(r.cost_price || r.cost || 0),
          Number(r.sell_price || r.price || r.unit_price || 0)
        );
        if (info.changes > 0) inserted++;
        else skipped++;
      }
      return sendJson(res, 200, { inserted, skipped, total: records.length });
    });
  }

  // --- USERS / RBAC (OWNER ONLY) ---
  if (pathname === '/api/users' && method === 'GET') {
    const user = requireOwner(req, res);
    if (!user) return;
    const users = db.prepare('SELECT id, username, full_name, role, active, created_at FROM users ORDER BY id ASC').all();
    return sendJson(res, 200, { users });
  }

  if (pathname === '/api/users' && method === 'POST') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const username = String(body.username || '').trim().toLowerCase();
      const fullName = String(body.full_name || '').trim();
      const role = body.role === 'owner' ? 'owner' : 'engineer';
      const password = String(body.password || '');
      if (!username || !fullName || password.length < 4) {
        return sendJson(res, 400, { error: 'Username, full name, and password (4+ chars) are required' });
      }
      try {
        const info = db
          .prepare('INSERT INTO users (username, full_name, role, password_hash, active) VALUES (?, ?, ?, ?, 1)')
          .run(username, fullName, role, hashPassword(password));
        const created = db.prepare('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
        return sendJson(res, 201, { user: created });
      } catch (e) {
        return sendJson(res, 400, { error: 'Username already exists' });
      }
    });
  }

  const userMatch = pathname.match(/^\/api\/users\/(\d+)$/);
  if (userMatch && method === 'PUT') {
    const user = requireOwner(req, res);
    if (!user) return;
    const id = Number(userMatch[1]);
    return readBody(req).then((body) => {
      const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'User not found' });
      const active = body.active == null ? existing.active : body.active ? 1 : 0;
      const role = body.role === 'owner' ? 'owner' : body.role === 'engineer' ? 'engineer' : existing.role;
      const fullName = body.full_name ? String(body.full_name).trim() : existing.full_name;
      if (body.password && String(body.password).length >= 4) {
        db.prepare('UPDATE users SET full_name = ?, role = ?, active = ?, password_hash = ? WHERE id = ?').run(
          fullName, role, active, hashPassword(body.password), id
        );
      } else {
        db.prepare('UPDATE users SET full_name = ?, role = ?, active = ? WHERE id = ?').run(
          fullName, role, active, id
        );
      }
      const updated = db.prepare('SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?').get(id);
      return sendJson(res, 200, { user: updated });
    });
  }

  // --- SETTINGS (OWNER ONLY) ---
  if (pathname === '/api/settings' && method === 'GET') {
    const user = requireOwner(req, res);
    if (!user) return;
    return sendJson(res, 200, { settings: getSettingsMap() });
  }

  if (pathname === '/api/settings' && method === 'PUT') {
    const user = requireOwner(req, res);
    if (!user) return;
    return readBody(req).then((body) => {
      const allowed = ['shop_name', 'proprietor', 'contact_no', 'address_line1', 'address_line2', 'bill_title', 'print_agent_key'];
      const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
      for (const k of allowed) {
        if (body[k] != null) stmt.run(k, String(body[k]).trim());
      }
      return sendJson(res, 200, { settings: getSettingsMap() });
    });
  }

  // --- BACKUP EXPORT (OWNER ONLY) ---
  if (pathname === '/api/backup/export' && method === 'GET') {
    const user = requireOwner(req, res);
    if (!user) return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const snapshotPath = path.join(BACKUP_DIR, `sudha-backup-${stamp}.db`);
    fs.copyFileSync(DB_PATH, snapshotPath);
    const payload = {
      exported_at: new Date().toISOString(),
      shop: getSettingsMap().shop_name,
      customers: db.prepare('SELECT * FROM customers').all(),
      stock_items: db.prepare('SELECT * FROM stock_items').all(),
      bills: db.prepare('SELECT * FROM bills').all(),
      bill_items: db.prepare('SELECT * FROM bill_items').all(),
      payments: db.prepare('SELECT * FROM payments').all(),
      quotations: db.prepare('SELECT * FROM quotations').all(),
      quotation_items: db.prepare('SELECT * FROM quotation_items').all(),
      snapshot_saved_to: path.basename(snapshotPath),
    };
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="sudha-backup-${stamp}.json"`,
    });
    return res.end(JSON.stringify(payload, null, 2));
  }

  return sendJson(res, 404, { error: 'API route not found' });
}

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    // Printable Bill Route (exact classic format matching photo)
    const printBillMatch = pathname.match(/^\/print\/bill\/(\d+)$/);
    if (printBillMatch) {
      if (!isPrintAgentAuthorized(req)) {
        return sendHtml(res, 401, '<h3>Please sign in to view or print this bill.</h3>');
      }
      const bill = getBillById(Number(printBillMatch[1]), false);
      if (!bill) return sendHtml(res, 404, '<h3>Bill not found.</h3>');
      const autoPrint = url.searchParams.get('autoprint') === '1';
      return sendHtml(res, 200, renderClassicBillHtml(bill, getSettingsMap(), false, autoPrint));
    }

    const printQuoteMatch = pathname.match(/^\/print\/quotation\/(\d+)$/);
    if (printQuoteMatch) {
      if (!isPrintAgentAuthorized(req)) {
        return sendHtml(res, 401, '<h3>Please sign in to view or print this quotation.</h3>');
      }
      const db = getDb();
      const q = db.prepare('SELECT * FROM quotations WHERE id = ?').get(Number(printQuoteMatch[1]));
      if (!q) return sendHtml(res, 404, '<h3>Quotation not found.</h3>');
      const items = db.prepare('SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY id ASC').all(q.id);
      const autoPrint = url.searchParams.get('autoprint') === '1';
      return sendHtml(res, 200, renderClassicBillHtml({ ...q, items }, getSettingsMap(), true, autoPrint));
    }

    if (pathname.startsWith('/api/')) {
      return handleApi(req, res, url);
    }

    // Static assets
    let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
    filePath = path.normalize(filePath);
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Sudha Automobile Services app running at http://localhost:${PORT}`);
  console.log(`Database file: ${DB_PATH}`);
});
