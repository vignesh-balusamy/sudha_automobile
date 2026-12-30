'use strict';

const state = {
  user: null,
  shop: null,
  page: 'dashboard',
  dashPeriod: 'monthly',
  stockCache: [],
  templatesCache: [],
  billDraft: {
    editing_bill_id: null,
    editing_invoice_no: null,
    customer_id: null,
    customer_name: '',
    address: '',
    mobile: '',
    vehicle_no: '',
    vehicle_name: '',
    kms: '',
    delivery_date: new Date().toISOString().slice(0, 10),
    notes: '',
    payment_mode: 'Cash',
    payment_status: 'Paid',
    paid_amount: '',
    quotation_id: null,
    items: [],
  },
  isQuoteMode: false,
};

const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  jobs: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  billing: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 2h16v20l-4-2-4 2-4-2-4 2V2z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>',
  bills: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  quotations: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>',
  customers: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  history: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>',
  stock: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
  usedCars: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/><line x1="10" y1="17.5" x2="14" y2="17.5"/></svg>',
  reports: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  salaries: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="6" width="20" height="12" rx="1"/><circle cx="12" cy="12" r="2.5"/></svg>',
  print: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  admin: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: ICONS.dashboard, roles: ['owner'] },
  { id: 'jobs', label: 'Service Status', icon: ICONS.jobs, roles: ['owner', 'engineer'] },
  { id: 'billing', label: 'Billing', icon: ICONS.billing, roles: ['owner', 'engineer'] },
  { id: 'bills', label: 'Invoices', icon: ICONS.bills, roles: ['owner', 'engineer'] },
  { id: 'quotations', label: 'Quotations', icon: ICONS.quotations, roles: ['owner', 'engineer'] },
  { id: 'customers', label: 'Customers', icon: ICONS.customers, roles: ['owner', 'engineer'] },
  { id: 'history', label: 'Vehicle History', icon: ICONS.history, roles: ['owner', 'engineer'] },
  { id: 'stock', label: 'Inventory', icon: ICONS.stock, roles: ['owner', 'engineer'] },
  { id: 'used-cars', label: 'Pre-Owned Cars', icon: ICONS.usedCars, roles: ['owner', 'engineer'] },
  { id: 'salaries', label: 'Salaries', icon: ICONS.salaries, roles: ['owner'] },
  { id: 'reports', label: 'Reports', icon: ICONS.reports, roles: ['owner'] },
  { id: 'print-queue', label: 'Remote Print', icon: ICONS.print, roles: ['owner', 'engineer'] },
  { id: 'admin', label: 'Settings & Backup', icon: ICONS.admin, roles: ['owner'] },
];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(n) {
  return 'Rs. ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function moneyDec(n) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function normalizePhone(mobile) {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return '91' + digits;
  return digits;
}

function openWhatsApp(mobile, message) {
  const phone = normalizePhone(mobile);
  if (!phone) {
    toast('No mobile number available for this customer', true);
    return;
  }
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener');
}

window.sendBillWhatsApp = function (bill) {
  const bal = Number(bill.total_amount || 0) - Number(bill.paid_amount || 0);
  const lines = [
    'SUDHA AUTOMOBILE SERVICES',
    'Vellore - Contact: 73588 55008',
    '----------------------------',
    `Invoice No: ${bill.invoice_no}`,
    `Date: ${bill.delivery_date}`,
    `Customer: ${bill.customer_name}`,
    `Vehicle No: ${bill.vehicle_no}`,
    bill.kms ? `Kms: ${bill.kms}` : null,
    `Total Amount: Rs. ${moneyDec(bill.total_amount)}`,
    bal > 0 ? `Balance Due: Rs. ${moneyDec(bal)}` : `Payment Status: Paid`,
    `Bill Copy: ${window.location.origin}/print/bill/${bill.id}`,
    'Thank you for servicing with us.',
  ].filter(Boolean);
  openWhatsApp(bill.mobile, lines.join('\n'));
};

window.sendPaymentReminderWA = function (bill) {
  const bal = Number(bill.total_amount || 0) - Number(bill.paid_amount || 0);
  const msg = [
    'SUDHA AUTOMOBILE SERVICES',
    `Dear ${bill.customer_name},`,
    `Reminder regarding pending balance for Vehicle ${bill.vehicle_no}.`,
    `Invoice No: ${bill.invoice_no} (${bill.delivery_date})`,
    `Total: Rs. ${moneyDec(bill.total_amount)}`,
    `Pending Balance: Rs. ${moneyDec(bal)}`,
    'Contact: 73588 55008',
  ].join('\n');
  openWhatsApp(bill.mobile, msg);
};

window.sendServiceReminderWA = function (cust) {
  const msg = [
    'SUDHA AUTOMOBILE SERVICES',
    `Dear ${cust.name},`,
    `Your vehicle ${cust.vehicle_no} (${cust.vehicle_name || 'Car'}) is due for periodic service / oil check.`,
    cust.last_kms ? `Last recorded Kms: ${cust.last_kms}` : null,
    'Please call 73588 55008 to book your service.',
  ].filter(Boolean).join('\n');
  openWhatsApp(cust.mobile, msg);
};

window.sendQuoteWhatsApp = function (q) {
  const msg = [
    'SUDHA AUTOMOBILE SERVICES',
    `Quotation No: ${q.quote_no}`,
    `Date: ${q.quote_date}`,
    `Customer: ${q.customer_name}`,
    `Vehicle No: ${q.vehicle_no}`,
    `Estimated Total: Rs. ${moneyDec(q.total_amount)}`,
    `Quote Copy: ${window.location.origin}/print/quotation/${q.id}`,
    'Contact: 73588 55008',
  ].join('\n');
  openWhatsApp(q.mobile, msg);
};

window.sendJobStatusWA = function (job) {
  const msg = [
    'SUDHA AUTOMOBILE SERVICES',
    `Dear ${job.customer_name},`,
    `Update for your vehicle ${job.vehicle_no} (${job.vehicle_name || 'Car'}):`,
    `Current Status: ${job.status}`,
    job.kms ? `Kms: ${Number(job.kms).toLocaleString('en-IN')}` : null,
    job.work_summary ? `Work: ${job.work_summary}` : null,
    `Expected Delivery: ${job.expected_delivery}`,
    job.notes ? `Note: ${job.notes}` : null,
    'Contact: 73588 55008',
  ].filter(Boolean).join('\n');
  openWhatsApp(job.mobile, msg);
};

function toast(msg, isError = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.style.background = isError ? '#111315' : '#22262c';
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 3200);
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.includes('/auth/login')) {
      showLogin();
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function openModal(title, html) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = html;
  $('#modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  $('#modal-backdrop').classList.add('hidden');
}

function showLogin() {
  state.user = null;
  $('#app-view').classList.add('hidden');
  $('#login-view').classList.remove('hidden');
}

function showApp() {
  $('#login-view').classList.add('hidden');
  $('#app-view').classList.remove('hidden');
  $('#sidebar-user-name').textContent = state.user.full_name;
  $('#sidebar-user-role').textContent = state.user.role === 'owner' ? 'Owner' : 'Service Engineer';
  const logoutIcon = $('#logout-icon');
  if (logoutIcon) logoutIcon.innerHTML = ICONS.logout;
  renderNav();
  navigate(state.user.role === 'owner' ? 'dashboard' : 'billing');
}

function renderNav() {
  const items = NAV_ITEMS.filter((i) => i.roles.includes(state.user.role));
  $('#nav-menu').innerHTML = items
    .map(
      (i) => `
      <button class="nav-item ${state.page === i.id ? 'active' : ''}" data-page="${i.id}">
        <span class="nav-icon">${i.icon}</span><span>${i.label}</span>
      </button>`
    )
    .join('');
  $$('#nav-menu .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.page);
      closeSidebar();
    });
  });
}

async function navigate(pageId) {
  const allowed = NAV_ITEMS.find((i) => i.id === pageId && i.roles.includes(state.user.role));
  if (!allowed) pageId = state.user.role === 'owner' ? 'dashboard' : 'billing';
  state.page = pageId;
  $('#page-title').textContent = NAV_ITEMS.find((i) => i.id === pageId)?.label || 'SUDHA AUTOMOBILE SERVICES';
  renderNav();
  const content = $('#content');
  content.innerHTML = '<div class="card muted">Loading...</div>';

  try {
    if (pageId === 'dashboard') await renderDashboard();
    else if (pageId === 'jobs') await renderServiceJobs();
    else if (pageId === 'billing') await renderBilling(false);
    else if (pageId === 'bills') await renderBillsList();
    else if (pageId === 'quotations') await renderQuotations();
    else if (pageId === 'customers') await renderCustomers();
    else if (pageId === 'history') await renderCarHistory();
    else if (pageId === 'stock') await renderStock();
    else if (pageId === 'used-cars') await renderUsedCars();
    else if (pageId === 'salaries') await renderSalaries();
    else if (pageId === 'reports') await renderReports();
    else if (pageId === 'print-queue') await renderPrintQueue();
    else if (pageId === 'admin') await renderAdmin();
  } catch (err) {
    content.innerHTML = `<div class="error-box">${esc(err.message)}</div>`;
  }
}

async function loadBillingCaches() {
  const [stockRes, tplRes] = await Promise.all([api('/api/stock'), api('/api/templates')]);
  state.stockCache = stockRes.items || [];
  state.templatesCache = tplRes.templates || [];
}

async function queueRemotePrint(billId) {
  try {
    const { job } = await api('/api/print-jobs', {
      method: 'POST',
      body: JSON.stringify({ bill_id: billId }),
    });
    toast(`Queued for office printer (Job #${job.id}, Invoice ${job.invoice_no})`);
  } catch (err) {
    toast(err.message, true);
  }
}

function openPrintBill(billId, autoPrint = false) {
  window.open(`/print/bill/${billId}${autoPrint ? '?autoprint=1' : ''}`, '_blank');
}

function plateBadge(vehNo) {
  const no = String(vehNo || '').trim().toUpperCase();
  if (!no) return '-';
  return `<span class="plate-tag"><span class="plate-tag-ind">IND</span><span class="plate-tag-no">${esc(no)}</span></span>`;
}

function plateInput(id, value = '', placeholder = 'TN21AL5764', required = false) {
  return `<div class="plate-input-wrap">
    <span class="plate-ind">IND</span>
    <input id="${id}" class="upper-input" value="${esc(String(value || '').toUpperCase())}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''} />
  </div>`;
}

function statusBadge(status) {
  if (status === 'Paid' || status === 'printed' || status === 'Converted') {
    return `<span class="badge badge-solid">${esc(status)}</span>`;
  }
  return `<span class="badge badge-outline">${esc(status)}</span>`;
}

// --- RESPONSIVE MONOCHROME SVG CHARTS (NO EXTERNAL LIBS) ---
const MONO_SHADES = ['#0f2744', '#224c7a', '#4f76a1', '#8ba7c7', '#c8d6e6'];

function renderSvgLineChart(trend) {
  if (!trend || trend.length === 0) {
    return '<p class="muted">No service bills in this period.</p>';
  }
  const W = 520;
  const H = 190;
  const pad = { top: 14, right: 18, bottom: 30, left: 52 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const maxVal = Math.max(100, ...trend.map((t) => Math.max(Number(t.revenue || 0), Number(t.profit || 0))));
  const xStep = trend.length > 1 ? innerW / (trend.length - 1) : innerW / 2;
  const xAt = (i) => (trend.length > 1 ? pad.left + i * xStep : pad.left + innerW / 2);
  const yAt = (v) => pad.top + innerH - (Math.max(0, Number(v || 0)) / maxVal) * innerH;

  const revPts = trend.map((t, i) => `${xAt(i).toFixed(1)},${yAt(t.revenue).toFixed(1)}`).join(' ');
  const profPts = trend.map((t, i) => `${xAt(i).toFixed(1)},${yAt(t.profit).toFixed(1)}`).join(' ');

  const gridLines = [0, 0.5, 1]
    .map((f) => {
      const y = (pad.top + innerH - f * innerH).toFixed(1);
      const val = Math.round(maxVal * f).toLocaleString('en-IN');
      return `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e6e8eb" stroke-width="1"/>
              <text x="${pad.left - 6}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#5c6370">${val}</text>`;
    })
    .join('');

  const showEvery = trend.length > 8 ? Math.ceil(trend.length / 6) : 1;
  const xLabels = trend
    .map((t, i) => {
      if (i % showEvery !== 0 && i !== trend.length - 1) return '';
      const lbl = t.bucket.length === 7 ? t.bucket.slice(2) : t.bucket.slice(5);
      return `<text x="${xAt(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#5c6370">${esc(lbl)}</text>`;
    })
    .join('');

  const dots = trend
    .map(
      (t, i) =>
        `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(t.revenue).toFixed(1)}" r="3" fill="#181a1d"><title>${esc(t.bucket)}: Sales ${money(t.revenue)}, Profit ${money(t.profit)}</title></circle>
         <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(t.profit).toFixed(1)}" r="2.5" fill="#6b7280"><title>${esc(t.bucket)}: Profit ${money(t.profit)}</title></circle>`
    )
    .join('');

  return `
    <div class="chart-box">
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Sales and profit line chart">
        ${gridLines}
        <polyline fill="none" stroke="#164e87" stroke-width="2" points="${revPts}" />
        <polyline fill="none" stroke="#6090be" stroke-width="1.8" stroke-dasharray="4 3" points="${profPts}" />
        ${dots}
        ${xLabels}
      </svg>
    </div>
    <div class="chart-legend">
      <span class="legend-item"><span class="legend-swatch" style="background:#164e87"></span>Sales</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#6090be"></span>Gross Profit (dashed)</span>
    </div>`;
}

function renderSvgDonutChart(slices, centerLabel = '') {
  const valid = (slices || []).filter((s) => Number(s.value || 0) > 0);
  const total = valid.reduce((sum, s) => sum + Number(s.value), 0);
  if (total <= 0) {
    return '<p class="muted">No data for this period.</p>';
  }
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = valid
    .map((s, idx) => {
      const frac = Number(s.value) / total;
      const dash = Math.max(0, frac * C);
      const color = MONO_SHADES[idx % MONO_SHADES.length];
      const svg = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${color}" stroke-width="20"
        stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}"
        transform="rotate(-90 70 70)"><title>${esc(s.label)}: ${esc(s.display || money(s.value))} (${Math.round(frac * 100)}%)</title></circle>`;
      offset += dash;
      return svg;
    })
    .join('');

  const legend = valid
    .map((s, idx) => {
      const pct = Math.round((Number(s.value) / total) * 100);
      const color = MONO_SHADES[idx % MONO_SHADES.length];
      return `
        <div class="donut-legend-row">
          <span class="legend-item"><span class="legend-swatch" style="background:${color}"></span>${esc(s.label)}</span>
          <span><strong>${pct}%</strong> <span class="muted">${esc(s.display || money(s.value))}</span></span>
        </div>`;
    })
    .join('');

  return `
    <div class="donut-wrap">
      <svg class="donut-svg" viewBox="0 0 140 140" role="img" aria-label="Distribution chart">
        ${arcs}
        <text x="70" y="68" text-anchor="middle" font-size="11" font-weight="700" fill="#181a1d">${esc(centerLabel)}</text>
        <text x="70" y="82" text-anchor="middle" font-size="9.5" fill="#5c6370">Total</text>
      </svg>
      <div class="donut-legend">${legend}</div>
    </div>`;
}

// --- 1. OWNER DASHBOARD ---
async function renderDashboard() {
  const data = await api(`/api/dashboard?period=${state.dashPeriod}`);
  const {
    kpis = {},
    periodSummary = {},
    categoryBreakdown = [],
    topSpareParts = [],
    paymentModes = [],
    pendingBills = [],
    activeJobs = [],
    jobCounts = { active: 0, overdue: 0, parts_pending: 0, ready: 0 },
    usedCarSummary = { available: 0, reserved: 0, sold: 0, stock_value: 0, sold_profit: 0 },
    oilByBrand = [],
    trend = [],
    lowStock = [],
    recentBills = [],
  } = data;

  const maxTrend = Math.max(1, ...trend.map((t) => Number(t.revenue || 0)));
  const maxOil = Math.max(1, ...oilByBrand.map((o) => Number(o.qty_sold || 0)));
  const totalCatSales = categoryBreakdown.reduce((s, c) => s + Number(c.sales_amount || 0), 0);

  const catOf = (name) => categoryBreakdown.find((c) => c.category === name) || { qty_sold: 0, sales_amount: 0, profit_amount: 0 };
  const oilCat = catOf('Engine Oil');
  const spareCat = catOf('Spare Part');
  const labourCat = catOf('Labour');
  const coolantCat = catOf('Coolant');

  const trendLineChart = renderSvgLineChart(trend);
  const categoryPieChart = renderSvgDonutChart(
    categoryBreakdown.map((c) => ({ label: c.category, value: c.sales_amount })),
    money(totalCatSales)
  );
  const paymentTotal = paymentModes.reduce((s, m) => s + Number(m.total_amount || 0), 0);
  const paymentPieChart = renderSvgDonutChart(
    paymentModes.map((m) => ({ label: m.mode, value: m.total_amount })),
    money(paymentTotal)
  );

  const now = new Date();
  const curMonthName = now.toLocaleString('en-IN', { month: 'short' }).toUpperCase();
  const curYear = now.getFullYear();
  const monthsElapsed = Math.max(1, now.getMonth() + 1);
  const yearlyServices = Number(periodSummary.yearly?.services || 0);
  const yearlyRevenue = Number(periodSummary.yearly?.revenue || 0);
  const yearlyProfit = Number(periodSummary.yearly?.profit || 0);
  const avgMonthlyServices = (yearlyServices / monthsElapsed).toFixed(1).replace(/\.0$/, '');
  const avgMonthlySales = Math.round(yearlyRevenue / monthsElapsed);
  const avgMonthlyProfit = Math.round(yearlyProfit / monthsElapsed);

  const periodLabels = {
    weekly: 'WEEKLY (LAST 7 DAYS)',
    monthly: `MONTHLY (${curMonthName} ${curYear})`,
    yearly: `YEARLY (${curYear})`,
  };
  const activePeriodText = state.dashPeriod === 'monthly'
    ? `${curMonthName} ${curYear}`
    : state.dashPeriod === 'yearly'
    ? `${curYear}`
    : 'Last 7 Days';

  $('#content').innerHTML = `
    <div class="period-strip">
      ${['weekly', 'monthly', 'yearly']
        .map(
          (p) => `
          <div class="period-box ${state.dashPeriod === p ? 'active' : ''}" data-period="${p}">
            <div class="p-title">${periodLabels[p]}</div>
            <div class="p-main">${periodSummary[p]?.services || 0} Services &middot; ${money(periodSummary[p]?.revenue || 0)}</div>
            <div class="p-sub">${
              p === 'yearly'
                ? `Avg/mo: ${avgMonthlyServices} svc &middot; ${money(avgMonthlySales)} &middot; Profit ${money(avgMonthlyProfit)}`
                : `Profit ${money(periodSummary[p]?.profit || 0)} &middot; Oil ${periodSummary[p]?.oil_qty || 0} units`
            }</div>
          </div>`
        )
        .join('')}
    </div>

    <div class="grid-4">
      <div class="kpi-card">
        <div class="kpi-label">${state.dashPeriod === 'monthly' ? `Services (${curMonthName} ${curYear})` : state.dashPeriod === 'yearly' ? `Services (${curYear})` : 'Services (7 Days)'}</div>
        <div class="kpi-value">${kpis.service_count}</div>
        <div class="kpi-sub">${state.dashPeriod === 'yearly' ? `Monthly avg: ${avgMonthlyServices} services` : `${kpis.total_customers} registered customers`}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Total Sales</div>
        <div class="kpi-value">${money(kpis.revenue)}</div>
        <div class="kpi-sub">${state.dashPeriod === 'yearly' ? `Monthly avg: ${money(avgMonthlySales)}` : `Collected: ${money(kpis.collected)}`}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Net Profit</div>
        <div class="kpi-value">${money(kpis.net_profit ?? kpis.profit)}</div>
        <div class="kpi-sub">Gross ${money(kpis.profit)} &minus; Sal ${money(kpis.salary_total || 0)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pending Balance</div>
        <div class="kpi-value ${Number(kpis.pending || 0) > 0 ? 'text-red' : ''}">${money(kpis.pending)}</div>
        <div class="kpi-sub">Oil sold: ${kpis.oil_qty} ${Number(kpis.oil_qty) === 1 ? 'unit' : 'units'}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 style="cursor:pointer" data-dash-job-filter="all" title="Show all active vehicles">Vehicles Currently in Service (${jobCounts.active})</h3>
        <div class="toolbar-inline">
          ${jobCounts.overdue > 0 ? `<button type="button" class="badge ${state.dashJobFilter === 'overdue' ? 'badge-solid' : 'text-red'}" style="cursor:pointer" data-dash-job-filter="overdue">${jobCounts.overdue} Overdue</button>` : ''}
          ${jobCounts.parts_pending > 0 ? `<button type="button" class="badge ${state.dashJobFilter === 'Parts Pending' ? 'badge-solid' : ''}" style="cursor:pointer" data-dash-job-filter="Parts Pending">${jobCounts.parts_pending} Parts Pending</button>` : ''}
          ${jobCounts.ready > 0 ? `<button type="button" class="badge ${state.dashJobFilter === 'Ready for Delivery' ? 'badge-solid' : ''}" style="cursor:pointer" data-dash-job-filter="Ready for Delivery">${jobCounts.ready} Ready</button>` : ''}
          ${state.dashJobFilter && state.dashJobFilter !== 'all' ? `<button type="button" class="btn btn-xs" data-dash-job-filter="all">Show All</button>` : ''}
          <button class="btn btn-xs" onclick="navigate('jobs')">Manage All</button>
        </div>
      </div>
      ${(() => {
        const jf = state.dashJobFilter || 'all';
        const filteredJobs = jf === 'all'
          ? activeJobs
          : jf === 'overdue'
          ? activeJobs.filter((j) => j.is_overdue)
          : activeJobs.filter((j) => j.status === jf);
        if (filteredJobs.length === 0) {
          return '<p class="muted">No vehicles matching this filter.</p>';
        }
        return `<div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Vehicle / Customer</th><th>Work Summary</th><th>Due Date</th><th>Status (Update)</th><th>Actions</th></tr></thead>
                <tbody>
                  ${filteredJobs
                    .map(
                      (j) => `
                      <tr>
                        <td>${plateBadge(j.vehicle_no)}<div class="muted">${esc(j.customer_name)} &middot; ${esc(String(j.vehicle_name || '').toUpperCase())}</div></td>
                        <td>${esc(j.work_summary || '-')}${j.notes ? `<div class="muted">${esc(j.notes)}</div>` : ''}</td>
                        <td class="${j.is_overdue ? 'text-red' : ''}">
                          <strong>${esc(j.expected_delivery)}</strong>
                          ${j.is_overdue ? '<div class="text-red" style="font-size:11px;font-weight:600">Overdue</div>' : ''}
                        </td>
                        <td>
                          <select class="inline-input" style="width:155px" data-dash-job-status="${j.id}">
                            ${['Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered']
                              .map((st) => `<option ${j.status === st ? 'selected' : ''}>${st}</option>`)
                              .join('')}
                          </select>
                        </td>
                        <td><button class="btn btn-xs" data-wa-job='${esc(JSON.stringify(j))}'>WhatsApp</button></td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`;
      })()}
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Revenue &amp; Profit by Category (${activePeriodText})</h3>
        <div class="tabs">
          ${['weekly', 'monthly', 'yearly']
            .map((p) => `<button class="tab-btn ${state.dashPeriod === p ? 'active' : ''}" data-period="${p}">${p[0].toUpperCase() + p.slice(1)}</button>`)
            .join('')}
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Category</th><th class="num">Bills</th><th class="num">Qty / Jobs</th><th class="num">Sales</th><th class="num">Cost</th><th class="num">Profit</th><th class="num">Share</th></tr>
          </thead>
          <tbody>
            ${
              categoryBreakdown.length === 0
                ? '<tr><td colspan="7" class="muted" style="text-align:center">No data for this period.</td></tr>'
                : categoryBreakdown
                    .map(
                      (c) => `
                      <tr>
                        <td><strong>${esc(c.category)}</strong></td>
                        <td class="num">${c.bill_count}</td>
                        <td class="num">${c.qty_sold}</td>
                        <td class="num">${money(c.sales_amount)}</td>
                        <td class="num">${money(c.cost_amount)}</td>
                        <td class="num"><strong>${money(c.profit_amount)}</strong></td>
                        <td class="num">${totalCatSales > 0 ? Math.round((c.sales_amount / totalCatSales) * 100) : 0}%</td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3>Sales &amp; Profit Line Graph (${state.dashPeriod})</h3></div>
        ${trendLineChart}
      </div>

      <div class="card">
        <div class="card-header"><h3>Revenue Share by Category</h3></div>
        ${categoryPieChart}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Engine Oil Sales by Brand</h3>
          <span class="badge">${kpis.oil_qty} ${Number(kpis.oil_qty) === 1 ? 'Unit' : 'Units'}</span>
        </div>
        ${
          oilByBrand.length === 0
            ? '<p class="muted">No engine oil sales in this period.</p>'
            : oilByBrand
                .map(
                  (o) => `
                  <div class="bar-row">
                    <div class="bar-meta">
                      <strong>${esc(o.brand)}</strong>
                      <span>${o.qty_sold} ${Number(o.qty_sold) === 1 ? 'unit' : 'units'}</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.round((o.qty_sold / maxOil) * 100)}%"></div></div>
                  </div>`
                )
                .join('')
        }
      </div>

      <div class="card">
        <div class="card-header"><h3>Payment Collection by Mode</h3></div>
        ${paymentPieChart}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3>Top Selling Spare Parts</h3></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Part</th><th>Brand</th><th class="num">Qty</th><th class="num">Sales</th><th class="num">Profit</th></tr></thead>
            <tbody>
              ${
                topSpareParts.length === 0
                  ? '<tr><td colspan="5" class="muted" style="text-align:center">No spare part sales in this period.</td></tr>'
                  : topSpareParts
                      .map(
                        (p) => `
                        <tr>
                          <td><strong>${esc(p.particulars)}</strong></td>
                          <td>${esc(p.brand)}</td>
                          <td class="num">${p.qty_sold}</td>
                          <td class="num">${money(p.sales_amount)}</td>
                          <td class="num">${money(p.profit_amount)}</td>
                        </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>Payment Collection by Mode</h3></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mode</th><th class="num">Transactions</th><th class="num">Collected</th></tr></thead>
            <tbody>
              ${
                paymentModes.length === 0
                  ? '<tr><td colspan="3" class="muted" style="text-align:center">No payments in this period.</td></tr>'
                  : paymentModes
                      .map(
                        (m) => `<tr><td><strong>${esc(m.mode)}</strong></td><td class="num">${m.tx_count}</td><td class="num">${money(m.total_amount)}</td></tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
        <div style="margin-top:12px;border-top:1px solid #e6e8eb;padding-top:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <span class="muted">Pre-Owned Cars: <strong>${usedCarSummary.available} Available</strong> &middot; ${usedCarSummary.reserved} Reserved &middot; Profit <strong>${money(usedCarSummary.sold_profit)}</strong></span>
          <button class="btn btn-xs" onclick="navigate('used-cars')">Open Cars</button>
        </div>
        <div style="margin-top:8px;border-top:1px solid #e6e8eb;padding-top:8px;display:flex;justify-content:space-between;align-items:center">
          <span class="muted">Pending office print jobs: <strong>${kpis.pending_prints}</strong></span>
          <button class="btn btn-xs" onclick="navigate('print-queue')">Open Print Queue</button>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Pending Payments</h3>
          <span class="badge">${pendingBills.length} Due</span>
        </div>
        ${
          pendingBills.length === 0
            ? '<p class="muted">No pending customer dues.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Invoice / Date</th><th>Customer / Vehicle</th><th class="num">Balance</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${pendingBills
                      .map(
                        (b) => `
                        <tr>
                          <td><strong>${esc(b.invoice_no)}</strong><div class="muted">${esc(b.delivery_date)}</div></td>
                          <td>${esc(b.customer_name)}<div class="muted">${esc(b.vehicle_no)}</div></td>
                          <td class="num text-red"><strong>${money(b.balance)}</strong></td>
                          <td>
                            <div class="toolbar-inline">
                              <button class="btn btn-xs" data-wa-due='${esc(JSON.stringify(b))}'>WhatsApp</button>
                              <button class="btn btn-xs btn-primary" onclick="openPaymentModal(${b.id}, ${b.balance})">Collect</button>
                            </div>
                          </td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Low Stock Items</h3>
          <span class="badge">${lowStock.length} Items</span>
        </div>
        ${
          lowStock.length === 0
            ? '<p class="muted">All inventory items are above minimum quantity.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Item</th><th>Brand</th><th class="num">Stock</th><th class="num">Min</th></tr></thead>
                  <tbody>
                    ${lowStock
                      .map(
                        (s) => `
                        <tr>
                          <td><strong>${esc(s.item_name)}</strong><div class="muted">${esc(s.category)}</div></td>
                          <td>${esc(s.brand || '-')}</td>
                          <td class="num"><span class="badge">${s.qty} ${esc(s.unit)}</span></td>
                          <td class="num">${s.min_qty}</td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Recent Invoices</h3>
        <button class="btn btn-xs" onclick="navigate('bills')">View All</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Invoice</th><th>Date</th><th>Customer / Vehicle</th><th class="num">Amount</th><th class="num">Profit</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${recentBills
              .map(
                (b) => `
                <tr>
                  <td><strong>${esc(b.invoice_no)}</strong></td>
                  <td>${esc(b.delivery_date)}</td>
                  <td>${esc(b.customer_name)} &middot; <span class="muted">${esc(b.vehicle_no)}</span></td>
                  <td class="num">${money(b.total_amount)}</td>
                  <td class="num">${money(b.profit)}</td>
                  <td>${statusBadge(b.payment_status)}</td>
                  <td>
                    <div class="toolbar-inline">
                      <button class="btn btn-xs" onclick="openPrintBill(${b.id})">Print</button>
                      <button class="btn btn-xs" data-wa-bill='${esc(JSON.stringify(b))}'>WhatsApp</button>
                    </div>
                  </td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $$('[data-period]').forEach((el) => {
    el.addEventListener('click', () => {
      state.dashPeriod = el.dataset.period;
      renderDashboard();
    });
  });
  $$('[data-dash-job-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.dashJobFilter;
      state.dashJobFilter = state.dashJobFilter === target ? 'all' : target;
      renderDashboard();
    });
  });
  $$('[data-wa-due]').forEach((b) => b.addEventListener('click', () => sendPaymentReminderWA(JSON.parse(b.dataset.waDue))));
  $$('[data-wa-bill]').forEach((b) => b.addEventListener('click', () => sendBillWhatsApp(JSON.parse(b.dataset.waBill))));
  $$('[data-wa-job]').forEach((b) => b.addEventListener('click', () => sendJobStatusWA(JSON.parse(b.dataset.waJob))));
  $$('[data-dash-job-status]').forEach((sel) =>
    sel.addEventListener('change', async () => {
      await api(`/api/jobs/${sel.dataset.dashJobStatus}`, {
        method: 'PUT',
        body: JSON.stringify({ status: sel.value }),
      });
      toast(`Status updated to "${sel.value}"`);
      renderDashboard();
    })
  );
}

// --- 1B. ACTIVE VEHICLES IN SERVICE / JOB CARDS (OWNER & ENGINEER) ---
async function renderServiceJobs() {
  const filter = state.jobFilter || 'active';
  const qs = filter === 'all' ? '' : `?status=${encodeURIComponent(filter)}`;
  const { jobs } = await api(`/api/jobs${qs}`);

  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="toolbar-inline">
          <select id="job-status-filter" style="width:170px">
            <option value="active" ${filter === 'active' ? 'selected' : ''}>Active (In Service)</option>
            <option value="all" ${filter === 'all' ? 'selected' : ''}>All Jobs</option>
            ${['Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered']
              .map((st) => `<option value="${st}" ${filter === st ? 'selected' : ''}>${st}</option>`)
              .join('')}
          </select>
        </div>
        <button class="btn btn-primary btn-sm" id="add-job-btn">Add Vehicle to Service</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Vehicle / Model</th><th>Customer</th><th>Work Summary</th><th>Received</th><th>Due Date</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${
              jobs.length === 0
                ? '<tr><td colspan="7" class="muted" style="text-align:center">No vehicles found for this filter.</td></tr>'
                : jobs
                    .map(
                      (j) => `
                      <tr>
                        <td>${plateBadge(j.vehicle_no)}<div class="muted">${esc(String(j.vehicle_name || '-').toUpperCase())}${j.kms ? ` &middot; ${Number(j.kms).toLocaleString('en-IN')} Kms` : ''}</div></td>
                        <td>${esc(j.customer_name)}<div class="muted">${esc(j.mobile || '')}</div></td>
                        <td>${esc(j.work_summary || '-')}${j.notes ? `<div class="muted">${esc(j.notes)}</div>` : ''}</td>
                        <td>${esc(j.received_date)}</td>
                        <td class="${j.is_overdue ? 'text-red' : ''}">
                          <strong>${esc(j.expected_delivery)}</strong>
                          ${j.is_overdue ? '<div class="text-red" style="font-size:11px;font-weight:600">Overdue</div>' : ''}
                        </td>
                        <td>
                          <select class="inline-input" style="width:155px" data-job-status="${j.id}">
                            ${['Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered']
                              .map((st) => `<option ${j.status === st ? 'selected' : ''}>${st}</option>`)
                              .join('')}
                          </select>
                        </td>
                        <td>
                          <div class="toolbar-inline">
                            <button class="btn btn-xs" data-edit-job='${esc(JSON.stringify(j))}'>Edit</button>
                            <button class="btn btn-xs" data-wa-job='${esc(JSON.stringify(j))}'>WhatsApp</button>
                            ${state.user.role === 'owner' ? `<button class="btn btn-xs btn-danger" data-del-job="${j.id}">Delete</button>` : ''}
                          </div>
                        </td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;

  function openJobModal(j) {
    const today = new Date().toISOString().slice(0, 10);
    openModal(
      j ? 'Edit Vehicle Job Card' : 'Add Vehicle to Service',
      `<form id="job-form">
        <div class="grid-2">
          <label class="field"><span>Vehicle No *</span>${plateInput('j-veh', j?.vehicle_no || '', 'TN23CE4421', true)}</label>
          <label class="field"><span>Vehicle Model</span><input id="j-mod" class="upper-input" value="${esc(String(j?.vehicle_name || '').toUpperCase())}" placeholder="MARUTI SWIFT" /></label>
        </div>
        <div class="grid-3">
          <label class="field"><span>Customer Name *</span><input id="j-cust" class="upper-input" value="${esc(j?.customer_name || '')}" required /></label>
          <label class="field"><span>Mobile No</span><input id="j-mob" value="${esc(j?.mobile || '')}" /></label>
          <label class="field"><span>Current Kms</span><input id="j-kms" type="number" min="0" value="${esc(j?.kms || '')}" placeholder="42150" /></label>
        </div>
        <label class="field"><span>Work Summary</span><input id="j-work" value="${esc(j?.work_summary || '')}" placeholder="Oil change, brake pad, noise check..." /></label>
        <div class="grid-3">
          <label class="field"><span>Received Date</span><input id="j-rec" type="date" value="${esc(j?.received_date || today)}" /></label>
          <label class="field"><span>Expected Delivery *</span><input id="j-due" type="date" value="${esc(j?.expected_delivery || today)}" required /></label>
          <label class="field"><span>Status</span><select id="j-st">${['Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered'].map((st) => `<option ${j?.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></label>
        </div>
        <label class="field"><span>Notes (e.g. Waiting for part)</span><input id="j-notes" value="${esc(j?.notes || '')}" /></label>
        <button class="btn btn-primary btn-block" type="submit">${j ? 'Update Job Card' : 'Save Job Card'}</button>
      </form>`
    );
    $('#job-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(j ? `/api/jobs/${j.id}` : '/api/jobs', {
          method: j ? 'PUT' : 'POST',
          body: JSON.stringify({
            vehicle_no: $('#j-veh').value,
            vehicle_name: $('#j-mod').value,
            customer_name: $('#j-cust').value,
            mobile: $('#j-mob').value,
            kms: $('#j-kms').value,
            work_summary: $('#j-work').value,
            received_date: $('#j-rec').value,
            expected_delivery: $('#j-due').value,
            status: $('#j-st').value,
            notes: $('#j-notes').value,
          }),
        });
        closeModal();
        toast(j ? 'Job card updated' : 'Vehicle added to service');
        renderServiceJobs();
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  $('#job-status-filter').addEventListener('change', (e) => {
    state.jobFilter = e.target.value;
    renderServiceJobs();
  });
  $('#add-job-btn').addEventListener('click', () => openJobModal(null));
  $$('[data-edit-job]').forEach((b) => b.addEventListener('click', () => openJobModal(JSON.parse(b.dataset.editJob))));
  $$('[data-wa-job]').forEach((b) => b.addEventListener('click', () => sendJobStatusWA(JSON.parse(b.dataset.waJob))));
  $$('[data-job-status]').forEach((sel) =>
    sel.addEventListener('change', async () => {
      await api(`/api/jobs/${sel.dataset.jobStatus}`, { method: 'PUT', body: JSON.stringify({ status: sel.value }) });
      toast(`Status updated to "${sel.value}"`);
      renderServiceJobs();
    })
  );
  $$('[data-del-job]').forEach((b) =>
    b.addEventListener('click', async () => {
      await api(`/api/jobs/${b.dataset.delJob}`, { method: 'DELETE' });
      toast('Job card deleted');
      renderServiceJobs();
    })
  );
}

// --- 2. BILLING & QUOTATION BUILDER (WITH EDITABLE PRESETS & INLINE EDIT) ---
async function renderBilling(asQuote = false) {
  state.isQuoteMode = asQuote;
  await loadBillingCaches();
  const d = state.billDraft;
  const calcTotal = () => d.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unit_price || 0), 0);

  $('#content').innerHTML = `
    <div class="billing-grid">
      <div>
        <div class="card">
          <div class="card-header">
            <h3>Find Customer</h3>
            <button class="btn btn-xs btn-primary" id="new-cust-quick">Add New</button>
          </div>
          <input id="bill-cust-search" placeholder="Search Name, Mobile, Vehicle No..." />
          <div id="bill-cust-results" class="search-list"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3>Service Presets</h3>
            ${state.user.role === 'owner' ? '<button class="btn btn-xs" onclick="navigate(\'admin\')">Edit Presets</button>' : ''}
          </div>
          <div class="preset-list">
            ${
              state.templatesCache.length === 0
                ? '<span class="muted">No presets configured.</span>'
                : state.templatesCache
                    .map(
                      (t) => `<button type="button" class="preset-btn" data-tpl-id="${t.id}" title="${esc(t.description)}">${esc(t.name)}</button>`
                    )
                    .join('')
            }
          </div>
          <div class="muted" style="margin-top:6px">Loads default items. All rows remain editable.</div>
        </div>

        <div class="card">
          <div class="card-header"><h3>Add Custom Line Item</h3></div>
          <label class="field">
            <span>Particulars</span>
            <input id="item-name-input" list="stock-datalist" placeholder="e.g. ENGINE OIL, OIL FILTER" />
            <datalist id="stock-datalist">
              ${state.stockCache.map((s) => `<option value="${esc(s.item_name)}">${esc(s.brand)} - Rs.${s.sell_price} (${s.qty} ${esc(s.unit)})</option>`).join('')}
            </datalist>
          </label>
          <div class="row-inline">
            <label class="field"><span>Qty</span><input id="item-qty-input" type="number" step="0.5" min="0.5" value="1" /></label>
            <label class="field"><span>Unit Price (Rs.)</span><input id="item-price-input" type="number" step="1" min="0" value="0" /></label>
          </div>
          <button class="btn btn-primary btn-block" id="add-bill-item-btn">Add Item</button>
        </div>
      </div>

      <div>
        <div class="card">
          <div class="card-header">
            <h3>${asQuote ? 'Quotation Details' : (d.editing_bill_id ? `Edit Invoice #${esc(d.editing_invoice_no)}` : 'Customer & Vehicle Details')}</h3>
            <button class="btn btn-xs" id="clear-bill-btn">${d.editing_bill_id ? 'Cancel Edit' : 'Clear'}</button>
          </div>
          <div class="grid-3">
            <label class="field"><span>Customer Name *</span><input id="d-name" class="upper-input" value="${esc(d.customer_name)}" placeholder="RAVI" /></label>
            <label class="field"><span>Vehicle No *</span>${plateInput('d-veh', d.vehicle_no, 'TN21AL5764', true)}</label>
            <label class="field"><span>Mobile No</span><input id="d-mob" value="${esc(d.mobile)}" placeholder="9994984444" /></label>
          </div>
          <div class="grid-4">
            <label class="field"><span>Address</span><input id="d-addr" class="upper-input" value="${esc(d.address)}" placeholder="VELLORE" /></label>
            <label class="field"><span>Vehicle Model</span><input id="d-model" class="upper-input" value="${esc(String(d.vehicle_name || '').toUpperCase())}" placeholder="HYUNDAI I20" /></label>
            <label class="field"><span>Kms Driven</span><input id="d-kms" type="number" value="${esc(d.kms)}" placeholder="58464" /></label>
            <label class="field"><span>${asQuote ? 'Quote Date' : 'Delivery Date'}</span><input id="d-date" type="date" value="${esc(d.delivery_date)}" /></label>
          </div>

          <div class="table-wrap" style="margin-top:8px">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:40px">Sl</th>
                  <th>Particulars (editable)</th>
                  <th class="num" style="width:74px">Qty</th>
                  <th class="num" style="width:110px">Unit Price</th>
                  <th class="num" style="width:110px">Amount</th>
                  <th style="width:66px"></th>
                </tr>
              </thead>
              <tbody>
                ${
                  d.items.length === 0
                    ? '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">Select a Service Preset or add line items from the left panel.</td></tr>'
                    : d.items
                        .map(
                          (it, idx) => `
                          <tr>
                            <td>${idx + 1}</td>
                            <td>
                              <input class="inline-input" data-edit-idx="${idx}" data-edit-field="particulars" value="${esc(it.particulars)}" list="stock-datalist" />
                            </td>
                            <td class="num">
                              <input class="inline-input num" type="number" step="0.5" min="0.5" data-edit-idx="${idx}" data-edit-field="qty" value="${it.qty}" />
                            </td>
                            <td class="num">
                              <input class="inline-input num" type="number" step="1" min="0" data-edit-idx="${idx}" data-edit-field="unit_price" value="${it.unit_price}" />
                            </td>
                            <td class="num" data-row-amt="${idx}">${moneyDec(Number(it.qty) * Number(it.unit_price))}</td>
                            <td><button class="btn btn-xs btn-danger" data-del-item="${idx}">Remove</button></td>
                          </tr>`
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>

          <div class="total-banner">
            <span>Total Amount To Be Paid</span>
            <span class="big-amt" id="bill-grand-total">Rs. ${moneyDec(calcTotal())}</span>
          </div>

          <div class="grid-3">
            <label class="field"><span>Notes (prints on bill)</span><input id="d-notes" value="${esc(d.notes)}" placeholder="Optional notes" /></label>
            ${
              asQuote
                ? ''
                : `
                <label class="field">
                  <span>Payment Mode</span>
                  <select id="d-mode">
                    ${['Cash', 'UPI', 'Card', 'Bank'].map((m) => `<option ${d.payment_mode === m ? 'selected' : ''}>${m}</option>`).join('')}
                  </select>
                </label>
                <label class="field">
                  <span>Payment Status</span>
                  <select id="d-status">
                    ${['Paid', 'Partial', 'Pending'].map((s) => `<option ${d.payment_status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </label>`
            }
          </div>
          ${
            !asQuote && d.payment_status === 'Partial'
              ? `<label class="field" style="max-width:220px"><span>Amount Paid Now (Rs.)</span><input id="d-paid" type="number" value="${esc(d.paid_amount)}" placeholder="0" /></label>`
              : ''
          }

          <div class="toolbar-inline" style="margin-top:8px">
            <button class="btn btn-primary" id="save-bill-btn">${asQuote ? 'Save Quotation' : (d.editing_bill_id ? 'Update Invoice' : 'Save & View Bill')}</button>
            ${asQuote ? '' : '<button class="btn" id="save-remote-print-btn">Save &amp; Remote Print</button>'}
            ${asQuote ? '' : '<button class="btn" id="save-wa-btn">Save &amp; Send WhatsApp</button>'}
          </div>
        </div>
      </div>
    </div>
  `;

  // Live inline editing for line items
  $$('[data-edit-idx]').forEach((input) => {
    input.addEventListener('input', () => {
      const idx = Number(input.dataset.editIdx);
      const field = input.dataset.editField;
      if (field === 'particulars') {
        const val = input.value;
        state.billDraft.items[idx].particulars = val;
        const match = state.stockCache.find((s) => s.item_name.toUpperCase() === val.trim().toUpperCase());
        if (match) {
          state.billDraft.items[idx].stock_item_id = match.id;
          state.billDraft.items[idx].category = match.category;
          state.billDraft.items[idx].brand = match.brand;
          state.billDraft.items[idx].unit_price = match.sell_price;
          const pInput = $(`[data-edit-idx="${idx}"][data-edit-field="unit_price"]`);
          if (pInput) pInput.value = match.sell_price;
        }
      } else {
        state.billDraft.items[idx][field] = Number(input.value || 0);
      }
      const row = state.billDraft.items[idx];
      const amtCell = $(`[data-row-amt="${idx}"]`);
      if (amtCell) amtCell.textContent = moneyDec(Number(row.qty) * Number(row.unit_price));
      const gt = $('#bill-grand-total');
      if (gt) gt.textContent = 'Rs. ' + moneyDec(calcTotal());
    });
  });

  // Load Service Preset
  $$('[data-tpl-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = state.templatesCache.find((t) => String(t.id) === btn.dataset.tplId);
      if (!tpl) return;
      state.billDraft.items = tpl.items.map((it) => ({ ...it }));
      toast(`Loaded "${tpl.name}" preset — edit any item as needed`);
      renderBilling(asQuote);
    });
  });

  const syncField = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', () => {
      state.billDraft[key] = el.value;
      if (key === 'payment_status') renderBilling(asQuote);
    });
  };
  syncField('#d-name', 'customer_name');
  syncField('#d-veh', 'vehicle_no');
  syncField('#d-mob', 'mobile');
  syncField('#d-addr', 'address');
  syncField('#d-model', 'vehicle_name');
  syncField('#d-kms', 'kms');
  syncField('#d-date', 'delivery_date');
  syncField('#d-notes', 'notes');
  syncField('#d-mode', 'payment_mode');
  syncField('#d-status', 'payment_status');
  syncField('#d-paid', 'paid_amount');

  async function searchCustomers(q = '') {
    const { customers } = await api(`/api/customers?q=${encodeURIComponent(q)}&limit=25`);
    const list = $('#bill-cust-results');
    if (!list) return;
    list.innerHTML =
      customers.length === 0
        ? '<div class="muted" style="padding:10px">No matching customer</div>'
        : customers
            .map(
              (c) => `
              <div class="search-row ${state.billDraft.customer_id === c.id ? 'selected' : ''}" data-cust='${esc(JSON.stringify(c))}'>
                <div><strong>${esc(c.name)}</strong><div class="muted">${esc(c.vehicle_no)} &middot; ${esc(c.mobile)}</div></div>
                <span class="badge">${esc(c.cust_code)}</span>
              </div>`
            )
            .join('');
    $$('.search-row', list).forEach((row) => {
      row.addEventListener('click', () => {
        const c = JSON.parse(row.dataset.cust);
        Object.assign(state.billDraft, {
          customer_id: c.id,
          customer_name: c.name,
          address: c.address,
          mobile: c.mobile,
          vehicle_no: c.vehicle_no,
          vehicle_name: c.vehicle_name,
          kms: c.last_kms || '',
        });
        renderBilling(asQuote);
      });
    });
  }
  searchCustomers();

  $('#bill-cust-search').addEventListener('input', (e) => searchCustomers(e.target.value));
  $('#new-cust-quick').addEventListener('click', () => openCustomerModal(null, () => searchCustomers()));

  $('#item-name-input').addEventListener('input', (e) => {
    const val = e.target.value.trim().toUpperCase();
    const match = state.stockCache.find((s) => s.item_name.toUpperCase() === val);
    if (match) $('#item-price-input').value = match.sell_price;
  });

  $('#add-bill-item-btn').addEventListener('click', () => {
    const name = $('#item-name-input').value.trim().toUpperCase();
    const qty = Number($('#item-qty-input').value || 1);
    const price = Number($('#item-price-input').value || 0);
    if (!name) return toast('Enter item name', true);
    const stock = state.stockCache.find((s) => s.item_name.toUpperCase() === name);
    state.billDraft.items.push({
      stock_item_id: stock ? stock.id : null,
      particulars: name,
      category: stock ? stock.category : 'Spare Part',
      brand: stock ? stock.brand : '',
      qty,
      unit_price: price,
    });
    renderBilling(asQuote);
  });

  $$('[data-del-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.billDraft.items.splice(Number(btn.dataset.delItem), 1);
      renderBilling(asQuote);
    });
  });

  $('#clear-bill-btn').addEventListener('click', () => {
    resetBillDraft();
    renderBilling(asQuote);
  });

  async function saveDocument(action = 'print') {
    if (state.billDraft.items.length === 0) return toast('Add at least one item', true);
    if (!state.billDraft.customer_name || !state.billDraft.vehicle_no) {
      return toast('Customer Name and Vehicle No are required', true);
    }
    if (asQuote) {
      const { quotation } = await api('/api/quotations', {
        method: 'POST',
        body: JSON.stringify({ ...state.billDraft, quote_date: state.billDraft.delivery_date }),
      });
      toast(`Quotation ${quotation.quote_no} saved`);
      resetBillDraft();
      window.open(`/print/quotation/${quotation.id}`, '_blank');
      navigate('quotations');
      return;
    }
    const isEdit = Boolean(state.billDraft.editing_bill_id);
    const { bill } = await api(isEdit ? `/api/bills/${state.billDraft.editing_bill_id}` : '/api/bills', {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(state.billDraft),
    });
    toast(`${isEdit ? 'Updated' : 'Saved'} Bill ${bill.invoice_no} (${money(bill.total_amount)})`);
    resetBillDraft();
    if (action === 'remote') {
      await queueRemotePrint(bill.id);
    } else if (action === 'whatsapp') {
      sendBillWhatsApp(bill);
    } else {
      openPrintBill(bill.id);
    }
    navigate('bills');
  }

  $('#save-bill-btn').addEventListener('click', () => saveDocument('print').catch((e) => toast(e.message, true)));
  const rBtn = $('#save-remote-print-btn');
  if (rBtn) rBtn.addEventListener('click', () => saveDocument('remote').catch((e) => toast(e.message, true)));
  const wBtn = $('#save-wa-btn');
  if (wBtn) wBtn.addEventListener('click', () => saveDocument('whatsapp').catch((e) => toast(e.message, true)));
}

function resetBillDraft() {
  state.billDraft = {
    editing_bill_id: null,
    editing_invoice_no: null,
    customer_id: null,
    customer_name: '',
    address: '',
    mobile: '',
    vehicle_no: '',
    vehicle_name: '',
    kms: '',
    delivery_date: new Date().toISOString().slice(0, 10),
    notes: '',
    payment_mode: 'Cash',
    payment_status: 'Paid',
    paid_amount: '',
    quotation_id: null,
    items: [],
  };
}

// --- 3. INVOICES LIST (RESPONSIVE, VIEW LINE ITEMS, EDIT & PAYMENT HISTORY) ---
window.viewInvoiceDetails = async function (billId) {
  const isOwner = state.user.role === 'owner';
  const { bill } = await api(`/api/bills/${billId}`);
  const balance = Math.max(0, Number(bill.total_amount) - Number(bill.paid_amount));
  openModal(
    `Invoice #${bill.invoice_no}`,
    `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #e6e8eb">
       <div>
         <strong>${esc(bill.customer_name)}</strong> (${esc(bill.mobile || '-')})<br/>
         <span class="muted">${esc(bill.address || '')}</span>
         <div style="margin-top:4px">${plateBadge(bill.vehicle_no)} <span class="muted">${esc(bill.vehicle_name || '')} &middot; ${bill.kms || 0} Kms</span></div>
       </div>
       <div style="text-align:right">
         <div>${statusBadge(bill.payment_status)}</div>
         <div class="muted" style="margin-top:4px">${esc(bill.delivery_date)}</div>
       </div>
     </div>

     <div style="font-weight:600;font-size:12px;margin-bottom:5px;text-transform:uppercase;color:#5c6370">Line Items</div>
     <div class="table-wrap" style="margin-bottom:10px">
       <table class="data-table">
         <thead><tr><th>Sl</th><th>Particulars</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
         <tbody>
           ${bill.items
             .map(
               (it, i) => `<tr><td>${i + 1}</td><td>${esc(it.particulars)}</td><td class="num">${it.qty}</td><td class="num">${moneyDec(it.unit_price)}</td><td class="num">${moneyDec(it.amount)}</td></tr>`
             )
             .join('')}
         </tbody>
       </table>
     </div>

     <div class="total-banner" style="margin:8px 0">
       <span>Total: ${money(bill.total_amount)} &middot; Paid: ${money(bill.paid_amount)}${isOwner ? ` &middot; Profit: ${money(bill.profit)}` : ''}</span>
       <span class="${balance > 0 ? 'text-red' : ''}" style="font-weight:700">${balance > 0 ? `Due: ${money(balance)}` : 'Settled'}</span>
     </div>

     <div style="font-weight:600;font-size:12px;margin:10px 0 5px;text-transform:uppercase;color:#5c6370">Payment History (Advance / Partial / Final)</div>
     ${
       (bill.payments || []).length === 0
         ? '<p class="muted" style="margin-top:0">No payments recorded yet.</p>'
         : `<div class="table-wrap" style="margin-bottom:10px">
              <table class="data-table">
                <thead><tr><th>Date</th><th>Mode</th><th>Reference</th><th class="num">Amount</th></tr></thead>
                <tbody>
                  ${bill.payments.map((p) => `<tr><td>${esc(p.paid_on)}</td><td>${esc(p.mode)}</td><td class="muted">${esc(p.reference || '-')}</td><td class="num"><strong>${moneyDec(p.amount)}</strong></td></tr>`).join('')}
                </tbody>
              </table>
            </div>`
     }

     <div class="toolbar-inline" style="margin-top:10px">
       <button class="btn btn-xs btn-primary" onclick="closeModal(); editInvoice(${bill.id})">Edit Invoice</button>
       ${balance > 0 ? `<button class="btn btn-xs" onclick="closeModal(); openPaymentModal(${bill.id}, ${balance})">Record Payment</button>` : ''}
       <button class="btn btn-xs" onclick="openPrintBill(${bill.id})">Print Bill</button>
       <button class="btn btn-xs" onclick="queueRemotePrint(${bill.id})">Remote Print</button>
       <button class="btn btn-xs" id="modal-wa-bill-btn">WhatsApp</button>
     </div>`
  );
  $('#modal-wa-bill-btn')?.addEventListener('click', () => sendBillWhatsApp(bill));
};

window.editInvoice = async function (billId) {
  const { bill } = await api(`/api/bills/${billId}`);
  state.billDraft = {
    editing_bill_id: bill.id,
    editing_invoice_no: bill.invoice_no,
    customer_id: bill.customer_id,
    customer_name: bill.customer_name,
    address: bill.address || '',
    mobile: bill.mobile || '',
    vehicle_no: bill.vehicle_no || '',
    vehicle_name: bill.vehicle_name || '',
    kms: bill.kms || '',
    delivery_date: bill.delivery_date,
    notes: bill.notes || '',
    payment_mode: bill.payment_mode || 'Cash',
    payment_status: bill.payment_status || 'Paid',
    paid_amount: bill.paid_amount || '',
    quotation_id: null,
    items: bill.items.map((it) => ({
      stock_item_id: it.stock_item_id,
      particulars: it.particulars,
      category: it.category,
      brand: it.brand || '',
      qty: it.qty,
      unit_price: it.unit_price,
    })),
  };
  navigate('billing');
};

async function renderBillsList() {
  const isOwner = state.user.role === 'owner';
  const { bills } = await api('/api/bills?limit=100');

  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <input id="bills-search" style="max-width:320px" placeholder="Search Invoice No, Name, Vehicle No..." />
        <button class="btn btn-primary btn-sm" onclick="resetBillDraft(); navigate('billing')">New Bill</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Customer / Vehicle</th>
              <th class="num">Total / Due</th>
              ${isOwner ? '<th class="num">Profit</th>' : ''}
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="bills-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  function drawRows(rows) {
    $('#bills-tbody').innerHTML = rows
      .map((b) => {
        const due = Math.max(0, Number(b.total_amount) - Number(b.paid_amount));
        return `
        <tr>
          <td>
            <a href="#" onclick="event.preventDefault(); viewInvoiceDetails(${b.id})" style="color:#181a1d;font-weight:700;text-decoration:underline">${esc(b.invoice_no)}</a>
            <div class="muted">${esc(b.delivery_date)}</div>
          </td>
          <td>
            <strong>${esc(b.customer_name)}</strong> <span class="muted">${esc(b.mobile || '')}</span>
            <div style="margin-top:2px">${plateBadge(b.vehicle_no)}</div>
          </td>
          <td class="num">
            <strong>${money(b.total_amount)}</strong>
            ${due > 0 ? `<div class="text-red" style="font-size:11px;font-weight:600">Due: ${money(due)}</div>` : ''}
          </td>
          ${isOwner ? `<td class="num">${money(b.profit)}</td>` : ''}
          <td>${statusBadge(b.payment_status)}</td>
          <td>
            <div class="toolbar-inline">
              <button class="btn btn-xs" onclick="viewInvoiceDetails(${b.id})">View</button>
              <button class="btn btn-xs" onclick="editInvoice(${b.id})">Edit</button>
              <button class="btn btn-xs" onclick="openPrintBill(${b.id})">Print</button>
              ${due > 0 ? `<button class="btn btn-xs btn-primary" onclick="openPaymentModal(${b.id}, ${due})">Pay</button>` : ''}
            </div>
          </td>
        </tr>`;
      })
      .join('');
  }
  drawRows(bills);

  $('#bills-search').addEventListener('input', async (e) => {
    const data = await api(`/api/bills?q=${encodeURIComponent(e.target.value)}`);
    drawRows(data.bills);
  });
}

window.openPaymentModal = function (billId, due) {
  openModal(
    'Record Payment',
    `<form id="pay-form">
      <label class="field"><span>Amount (Rs.)</span><input id="p-amt" type="number" value="${due}" max="${due}" required /></label>
      <label class="field"><span>Mode</span><select id="p-mode"><option>Cash</option><option>UPI</option><option>Card</option><option>Bank</option></select></label>
      <label class="field"><span>Reference (optional)</span><input id="p-ref" placeholder="UPI Ref / Cheque No" /></label>
      <button class="btn btn-primary btn-block" type="submit">Save Payment</button>
    </form>`
  );
  $('#pay-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/bills/${billId}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: $('#p-amt').value, mode: $('#p-mode').value, reference: $('#p-ref').value }),
      });
      closeModal();
      toast('Payment recorded');
      if (state.page === 'dashboard') renderDashboard();
      else renderBillsList();
    } catch (err) {
      toast(err.message, true);
    }
  });
};

// --- 4. QUOTATIONS ---
async function renderQuotations() {
  const { quotations } = await api('/api/quotations');
  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Quotations</h3>
        <button class="btn btn-primary btn-sm" id="new-quote-btn">New Quotation</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Quote No</th><th>Date</th><th>Customer</th><th>Vehicle No</th><th class="num">Amount</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${
              quotations.length === 0
                ? '<tr><td colspan="7" class="muted" style="text-align:center">No quotations found.</td></tr>'
                : quotations
                    .map(
                      (q) => `
                      <tr>
                        <td><strong>${esc(q.quote_no)}</strong></td>
                        <td>${esc(q.quote_date)}</td>
                        <td>${esc(q.customer_name)}</td>
                        <td>${esc(q.vehicle_no)}</td>
                        <td class="num">${money(q.total_amount)}</td>
                        <td>${statusBadge(q.status)}</td>
                        <td>
                          <div class="toolbar-inline">
                            <button class="btn btn-xs" onclick="window.open('/print/quotation/${q.id}', '_blank')">Print</button>
                            <button class="btn btn-xs" data-wa-q='${esc(JSON.stringify(q))}'>WhatsApp</button>
                            ${q.status === 'Open' ? `<button class="btn btn-xs btn-primary" data-convert='${esc(JSON.stringify(q))}'>Convert to Bill</button>` : ''}
                          </div>
                        </td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
  $('#new-quote-btn').addEventListener('click', () => {
    resetBillDraft();
    renderBilling(true);
  });
  $$('[data-wa-q]').forEach((btn) =>
    btn.addEventListener('click', () => sendQuoteWhatsApp(JSON.parse(btn.dataset.waQ)))
  );
  $$('[data-convert]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = JSON.parse(btn.dataset.convert);
      state.billDraft = {
        customer_id: q.customer_id,
        customer_name: q.customer_name,
        address: q.address,
        mobile: q.mobile,
        vehicle_no: q.vehicle_no,
        vehicle_name: q.vehicle_name,
        kms: q.kms,
        delivery_date: new Date().toISOString().slice(0, 10),
        notes: q.notes,
        payment_mode: 'Cash',
        payment_status: 'Paid',
        paid_amount: '',
        quotation_id: q.id,
        items: q.items.map((i) => ({
          stock_item_id: i.stock_item_id,
          particulars: i.particulars,
          category: i.category,
          brand: i.brand,
          qty: i.qty,
          unit_price: i.unit_price,
        })),
      };
      renderBilling(false);
    });
  });
}

// --- 5. CUSTOMERS ---
async function renderCustomers() {
  const { customers } = await api('/api/customers?limit=200');
  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <input id="cust-search" style="max-width:340px" placeholder="Search Code, Name, Mobile, Vehicle No..." />
        <button class="btn btn-primary btn-sm" id="add-cust-btn">Add Customer</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Code</th><th>Customer Name</th><th>Mobile</th><th>Address</th><th>Vehicle No / Model</th><th class="num">Last Kms</th><th>Actions</th></tr></thead>
          <tbody id="cust-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  function draw(rows) {
    $('#cust-tbody').innerHTML = rows
      .map(
        (c) => `
        <tr>
          <td>${esc(c.cust_code)}</td>
          <td><strong>${esc(c.name)}</strong></td>
          <td>${esc(c.mobile)}</td>
          <td>${esc(c.address)}</td>
          <td>${plateBadge(c.vehicle_no)}<div class="muted">${esc(String(c.vehicle_name || '').toUpperCase())}</div></td>
          <td class="num">${c.last_kms || '-'}</td>
          <td>
            <div class="toolbar-inline">
              <button class="btn btn-xs btn-primary" data-bill-cust='${esc(JSON.stringify(c))}'>Bill</button>
              <button class="btn btn-xs" onclick="viewCustomerHistory(${c.id})">History</button>
              <button class="btn btn-xs" data-wa-cust='${esc(JSON.stringify(c))}'>Remind</button>
              <button class="btn btn-xs" data-edit-cust='${esc(JSON.stringify(c))}'>Edit</button>
            </div>
          </td>
        </tr>`
      )
      .join('');
    $$('[data-bill-cust]').forEach((b) =>
      b.addEventListener('click', () => {
        const c = JSON.parse(b.dataset.billCust);
        resetBillDraft();
        Object.assign(state.billDraft, {
          customer_id: c.id,
          customer_name: c.name,
          address: c.address,
          mobile: c.mobile,
          vehicle_no: c.vehicle_no,
          vehicle_name: c.vehicle_name,
          kms: c.last_kms || '',
        });
        navigate('billing');
      })
    );
    $$('[data-wa-cust]').forEach((b) =>
      b.addEventListener('click', () => sendServiceReminderWA(JSON.parse(b.dataset.waCust)))
    );
    $$('[data-edit-cust]').forEach((b) =>
      b.addEventListener('click', () => openCustomerModal(JSON.parse(b.dataset.editCust), renderCustomers))
    );
  }
  draw(customers);

  $('#add-cust-btn').addEventListener('click', () => openCustomerModal(null, renderCustomers));
  $('#cust-search').addEventListener('input', async (e) => {
    const data = await api(`/api/customers?q=${encodeURIComponent(e.target.value)}`);
    draw(data.customers);
  });
}

function openCustomerModal(c, onDone) {
  openModal(
    c ? 'Edit Customer' : 'Add Customer',
    `<form id="cust-form">
      <div class="grid-2">
        <label class="field"><span>Customer Name *</span><input id="c-name" value="${esc(c?.name || '')}" required /></label>
        <label class="field"><span>Mobile No</span><input id="c-mob" value="${esc(c?.mobile || '')}" /></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Vehicle No *</span>${plateInput('c-veh', c?.vehicle_no || '', 'TN21AL5764', true)}</label>
        <label class="field"><span>Vehicle Model</span><input id="c-mod" class="upper-input" value="${esc(String(c?.vehicle_name || '').toUpperCase())}" placeholder="HYUNDAI I20" /></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Address</span><input id="c-addr" value="${esc(c?.address || '')}" /></label>
        <label class="field"><span>Last Kms</span><input id="c-kms" type="number" value="${esc(c?.last_kms || 0)}" /></label>
      </div>
      <button class="btn btn-primary btn-block" type="submit">${c ? 'Update Customer' : 'Save Customer'}</button>
    </form>`
  );
  $('#cust-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: $('#c-name').value,
      mobile: $('#c-mob').value,
      vehicle_no: $('#c-veh').value,
      vehicle_name: $('#c-mod').value,
      address: $('#c-addr').value,
      last_kms: $('#c-kms').value,
    };
    try {
      await api(c ? `/api/customers/${c.id}` : '/api/customers', {
        method: c ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      closeModal();
      toast(c ? 'Customer updated' : 'Customer added');
      if (onDone) onDone();
    } catch (err) {
      toast(err.message, true);
    }
  });
}

window.viewCustomerHistory = async function (id) {
  const { customer, history } = await api(`/api/customers/${id}/history`);
  openModal(
    `Service History - ${customer.vehicle_no}`,
    `<div style="margin-bottom:10px"><strong>${esc(customer.name)}</strong> &middot; ${esc(customer.mobile)} &middot; ${esc(customer.vehicle_name)}</div>
     ${
       history.length === 0
         ? '<p class="muted">No service history found.</p>'
         : history
             .map(
               (h) => `
               <div class="history-card">
                 <div class="history-head">
                   <div><strong>${esc(h.invoice_no)}</strong> &middot; ${esc(h.delivery_date)} &middot; ${h.kms} Kms</div>
                   <div><strong>${money(h.total_amount)}</strong> <button class="btn btn-xs" onclick="openPrintBill(${h.id})">Print</button></div>
                 </div>
                 <div class="muted">${h.items.map((i) => `${esc(i.particulars)} (${i.qty})`).join(', ')}</div>
               </div>`
             )
             .join('')
     }`
  );
};

// --- 6. VEHICLE HISTORY ---
async function renderCarHistory() {
  const { records } = await api('/api/history?limit=40');
  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <input id="hist-search" style="max-width:420px" placeholder="Search Vehicle No, Customer Name, Mobile, Invoice..." />
      </div>
      <div id="hist-list"></div>
    </div>
  `;

  function draw(list) {
    $('#hist-list').innerHTML =
      list.length === 0
        ? '<p class="muted">No service records found.</p>'
        : list
            .map(
              (r) => `
              <div class="history-card">
                <div class="history-head">
                  <div>
                    ${plateBadge(r.vehicle_no)} &middot; ${esc(r.customer_name)} (${esc(r.mobile)})
                    <div class="muted">Invoice ${esc(r.invoice_no)} &middot; ${esc(r.delivery_date)} &middot; ${r.kms || 0} Kms</div>
                  </div>
                  <div class="toolbar-inline">
                    <strong>${money(r.total_amount)}</strong>
                    <button class="btn btn-xs" onclick="openPrintBill(${r.id})">Print Bill</button>
                    <button class="btn btn-xs" onclick="queueRemotePrint(${r.id})">Remote Print</button>
                    <button class="btn btn-xs" data-wa-h='${esc(JSON.stringify(r))}'>WhatsApp</button>
                  </div>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Particulars</th><th>Brand</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
                    <tbody>
                      ${r.items
                        .map(
                          (it) => `<tr><td>${esc(it.particulars)}</td><td>${esc(it.brand || '-')}</td><td class="num">${it.qty}</td><td class="num">${moneyDec(it.unit_price)}</td><td class="num">${moneyDec(it.amount)}</td></tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              </div>`
            )
            .join('');
    $$('[data-wa-h]').forEach((b) => b.addEventListener('click', () => sendBillWhatsApp(JSON.parse(b.dataset.waH))));
  }
  draw(records);

  $('#hist-search').addEventListener('input', async (e) => {
    const data = await api(`/api/history?q=${encodeURIComponent(e.target.value)}`);
    draw(data.records);
  });
}

// --- 7. INVENTORY ---
async function renderStock() {
  const isOwner = state.user.role === 'owner';
  const { items } = await api('/api/stock');

  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="toolbar-inline">
          <input id="stock-search" style="max-width:260px" placeholder="Search item or brand..." />
          <select id="stock-cat" style="width:160px">
            <option value="">All Categories</option>
            <option>Engine Oil</option>
            <option>Spare Part</option>
            <option>Coolant</option>
            <option>Labour</option>
          </select>
        </div>
        ${isOwner ? '<button class="btn btn-primary btn-sm" id="add-stock-btn">Add Item</button>' : '<span class="muted">View only</span>'}
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Item Name</th><th>Category</th><th>Brand</th><th class="num">Stock</th>
              ${isOwner ? '<th class="num">Cost Price</th>' : ''}
              <th class="num">Sell Price</th>
              ${isOwner ? '<th class="num">Margin</th><th></th>' : ''}
            </tr>
          </thead>
          <tbody id="stock-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  function draw(rows) {
    $('#stock-tbody').innerHTML = rows
      .map((s) => {
        const low = s.category !== 'Labour' && s.qty <= s.min_qty;
        const margin = isOwner ? s.sell_price - s.cost_price : 0;
        return `
        <tr>
          <td><strong>${esc(s.item_name)}</strong></td>
          <td>${esc(s.category)}</td>
          <td>${esc(s.brand || '-')}</td>
          <td class="num">${s.category === 'Labour' ? '-' : `<span class="badge ${low ? 'badge-solid' : 'badge-outline'}">${s.qty} ${esc(s.unit)}</span>`}</td>
          ${isOwner ? `<td class="num">${moneyDec(s.cost_price)}</td>` : ''}
          <td class="num">${moneyDec(s.sell_price)}</td>
          ${
            isOwner
              ? `<td class="num">${moneyDec(margin)}</td>
                 <td><button class="btn btn-xs" data-edit-stock='${esc(JSON.stringify(s))}'>Edit</button></td>`
              : ''
          }
        </tr>`;
      })
      .join('');
    $$('[data-edit-stock]').forEach((b) =>
      b.addEventListener('click', () => openStockModal(JSON.parse(b.dataset.editStock)))
    );
  }
  draw(items);

  async function refreshFilter() {
    const q = $('#stock-search').value;
    const cat = $('#stock-cat').value;
    const data = await api(`/api/stock?q=${encodeURIComponent(q)}&category=${encodeURIComponent(cat)}`);
    draw(data.items);
  }
  $('#stock-search').addEventListener('input', refreshFilter);
  $('#stock-cat').addEventListener('change', refreshFilter);
  if (isOwner) $('#add-stock-btn').addEventListener('click', () => openStockModal(null));
}

function openStockModal(s) {
  openModal(
    s ? 'Edit Inventory Item' : 'Add Inventory Item',
    `<form id="stock-form">
      <label class="field"><span>Item Name *</span><input id="s-name" value="${esc(s?.item_name || '')}" required /></label>
      <div class="grid-3">
        <label class="field"><span>Category</span><select id="s-cat">${['Engine Oil', 'Spare Part', 'Coolant', 'Labour'].map((c) => `<option ${s?.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="field"><span>Brand</span><input id="s-brand" value="${esc(s?.brand || '')}" placeholder="Castrol, Bosch..." /></label>
        <label class="field"><span>Unit</span><input id="s-unit" value="${esc(s?.unit || 'Nos')}" /></label>
      </div>
      <div class="grid-4">
        <label class="field"><span>Qty</span><input id="s-qty" type="number" value="${s?.qty ?? 0}" /></label>
        <label class="field"><span>Min Alert</span><input id="s-min" type="number" value="${s?.min_qty ?? 3}" /></label>
        <label class="field"><span>Cost Price</span><input id="s-cost" type="number" step="0.01" value="${s?.cost_price ?? 0}" /></label>
        <label class="field"><span>Sell Price</span><input id="s-sell" type="number" step="0.01" value="${s?.sell_price ?? 0}" /></label>
      </div>
      <button class="btn btn-primary btn-block" type="submit">${s ? 'Update Item' : 'Save Item'}</button>
    </form>`
  );
  $('#stock-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      item_name: $('#s-name').value,
      category: $('#s-cat').value,
      brand: $('#s-brand').value,
      unit: $('#s-unit').value,
      qty: $('#s-qty').value,
      min_qty: $('#s-min').value,
      cost_price: $('#s-cost').value,
      sell_price: $('#s-sell').value,
    };
    try {
      await api(s ? `/api/stock/${s.id}` : '/api/stock', {
        method: s ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      closeModal();
      toast(s ? 'Stock updated' : 'Stock item added');
      renderStock();
    } catch (err) {
      toast(err.message, true);
    }
  });
}

// --- 7A. PRE-OWNED CAR SALES ---
window.shareUsedCarWA = function (car) {
  const msg = [
    'SUDHA AUTOMOBILE SERVICES - PRE-OWNED CAR',
    `${car.make_model} (${car.year})`,
    `Vehicle No: ${car.vehicle_no}`,
    `Specs: ${car.fuel_type} | ${car.transmission} | ${car.owner_count} | ${Number(car.kms || 0).toLocaleString('en-IN')} Kms`,
    car.color ? `Color: ${car.color}` : null,
    `Asking Price: Rs. ${Number(car.expected_price || 0).toLocaleString('en-IN')}`,
    car.notes ? `Note: ${car.notes}` : null,
    'Contact: 73588 55008 | Kagithapattari, Vellore-12',
  ].filter(Boolean).join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
};

async function renderUsedCars() {
  const isOwner = state.user.role === 'owner';
  const filter = state.usedCarFilter || 'all';
  const qs = filter === 'all' ? '' : `?status=${encodeURIComponent(filter)}`;
  const { cars } = await api(`/api/used-cars${qs}`);

  const avail = cars.filter((c) => c.status === 'Available').length;
  const reserved = cars.filter((c) => c.status === 'Reserved').length;
  const sold = cars.filter((c) => c.status === 'Sold').length;
  const totalProfit = isOwner ? cars.filter((c) => c.status === 'Sold').reduce((s, c) => s + Number(c.profit || 0), 0) : 0;

  $('#content').innerHTML = `
    <div class="grid-${isOwner ? '4' : '3'}">
      <div class="kpi-card"><div class="kpi-label">Available</div><div class="kpi-value">${avail}</div><div class="kpi-sub">Ready for sale</div></div>
      <div class="kpi-card"><div class="kpi-label">Reserved</div><div class="kpi-value">${reserved}</div><div class="kpi-sub">Token received</div></div>
      <div class="kpi-card"><div class="kpi-label">Sold</div><div class="kpi-value">${sold}</div><div class="kpi-sub">Delivered cars</div></div>
      ${isOwner ? `<div class="kpi-card"><div class="kpi-label">Used Car Profit</div><div class="kpi-value">${money(totalProfit)}</div><div class="kpi-sub">After repair cost</div></div>` : ''}
    </div>

    <div class="card">
      <div class="card-header">
        <div class="toolbar-inline">
          <select id="uc-status-filter" style="width:150px">
            <option value="all" ${filter === 'all' ? 'selected' : ''}>All Cars</option>
            ${['Available', 'Reserved', 'Sold'].map((st) => `<option ${filter === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <div class="toolbar-inline">
          ${isOwner ? '<button class="btn btn-sm" id="dl-uc-csv">Download CSV</button>' : ''}
          ${isOwner ? '<button class="btn btn-primary btn-sm" id="add-uc-btn">Add Pre-Owned Car</button>' : '<span class="muted">View only (Purchase cost hidden)</span>'}
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Vehicle / Model</th>
              <th>Specs</th>
              <th class="num">Asking Price</th>
              ${isOwner ? '<th class="num">Total Cost</th><th class="num">Profit</th>' : ''}
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${
              cars.length === 0
                ? `<tr><td colspan="${isOwner ? 7 : 5}" class="muted" style="text-align:center">No pre-owned cars found.</td></tr>`
                : cars
                    .map(
                      (c) => `
                      <tr>
                        <td>
                          ${plateBadge(c.vehicle_no)}
                          <div style="margin-top:3px"><strong>${esc(c.make_model)}</strong> (${c.year})</div>
                        </td>
                        <td>
                          ${esc(c.fuel_type)} &middot; ${esc(c.transmission)} &middot; ${esc(c.owner_count)}
                          <div class="muted">${Number(c.kms || 0).toLocaleString('en-IN')} Kms${c.color ? ' &middot; ' + esc(c.color) : ''}</div>
                        </td>
                        <td class="num">
                          <strong>${money(c.expected_price)}</strong>
                          ${c.status === 'Sold' ? `<div class="muted">Sold: ${money(c.sold_price)}</div>` : ''}
                        </td>
                        ${
                          isOwner
                            ? `<td class="num">${money(c.total_cost)}<div class="muted">Rep: ${money(c.repair_cost)}</div></td>
                               <td class="num">${c.status === 'Sold' ? `<strong>${money(c.profit)}</strong>` : '<span class="muted">-</span>'}</td>`
                            : ''
                        }
                        <td>${statusBadge(c.status)}</td>
                        <td>
                          <div class="toolbar-inline">
                            <button class="btn btn-xs" data-wa-uc='${esc(JSON.stringify(c))}'>WhatsApp</button>
                            ${isOwner ? `<button class="btn btn-xs" data-edit-uc='${esc(JSON.stringify(c))}'>Edit</button>` : ''}
                            ${isOwner && c.status !== 'Sold' ? `<button class="btn btn-xs btn-primary" data-sell-uc='${esc(JSON.stringify(c))}'>Mark Sold</button>` : ''}
                          </div>
                        </td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;

  function openUsedCarModal(c, markSoldMode = false) {
    openModal(
      markSoldMode ? `Mark Sold - ${c.vehicle_no}` : (c ? 'Edit Pre-Owned Car' : 'Add Pre-Owned Car'),
      `<form id="uc-form">
        <div class="grid-2">
          <label class="field"><span>Vehicle No *</span>${plateInput('uc-veh', c?.vehicle_no || '', 'TN23DK4410', true)}</label>
          <label class="field"><span>Make / Model *</span><input id="uc-model" class="upper-input" value="${esc(c?.make_model || '')}" placeholder="HYUNDAI I20 SPORTZ" required /></label>
        </div>
        <div class="grid-4">
          <label class="field"><span>Year</span><input id="uc-year" type="number" value="${c?.year || 2021}" /></label>
          <label class="field"><span>Fuel</span><select id="uc-fuel">${['Petrol', 'Diesel', 'CNG', 'EV'].map((f) => `<option ${c?.fuel_type === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          <label class="field"><span>Gear</span><select id="uc-trans">${['Manual', 'Automatic'].map((t) => `<option ${c?.transmission === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="field"><span>Kms</span><input id="uc-kms" type="number" value="${c?.kms || 0}" /></label>
        </div>
        <div class="grid-3">
          <label class="field"><span>Owner</span><select id="uc-own">${['1st Owner', '2nd Owner', '3rd Owner', '4th+ Owner'].map((o) => `<option ${c?.owner_count === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
          <label class="field"><span>Color</span><input id="uc-color" class="upper-input" value="${esc(c?.color || '')}" placeholder="WHITE" /></label>
          <label class="field"><span>Status</span><select id="uc-status">${['Available', 'Reserved', 'Sold'].map((s) => `<option ${(markSoldMode ? 'Sold' : c?.status) === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        </div>
        <div class="grid-4">
          <label class="field"><span>Purchase (Rs.)</span><input id="uc-buy" type="number" value="${c?.purchase_price || 0}" /></label>
          <label class="field"><span>Repair Cost</span><input id="uc-rep" type="number" value="${c?.repair_cost || 0}" /></label>
          <label class="field"><span>Asking Price</span><input id="uc-exp" type="number" value="${c?.expected_price || 0}" /></label>
          <label class="field"><span>Sold Price</span><input id="uc-sold" type="number" value="${c?.sold_price || (markSoldMode ? c?.expected_price || 0 : 0)}" /></label>
        </div>
        <div class="grid-2">
          <label class="field"><span>Seller Name / Mobile</span><input id="uc-seller" class="upper-input" value="${esc(c?.seller_name || '')}" placeholder="Seller name" /></label>
          <label class="field"><span>Buyer Name / Mobile</span><input id="uc-buyer" class="upper-input" value="${esc(c?.buyer_name || '')}" placeholder="Buyer name" /></label>
        </div>
        <label class="field"><span>Notes (RC, Insurance, Token)</span><input id="uc-notes" value="${esc(c?.notes || '')}" /></label>
        <div class="toolbar-inline">
          <button class="btn btn-primary" style="flex:1" type="submit">${c ? 'Save Changes' : 'Add Car'}</button>
          ${c ? `<button class="btn btn-danger" type="button" id="uc-del-btn">Delete</button>` : ''}
        </div>
      </form>`
    );
    $('#uc-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(c ? `/api/used-cars/${c.id}` : '/api/used-cars', {
          method: c ? 'PUT' : 'POST',
          body: JSON.stringify({
            vehicle_no: $('#uc-veh').value,
            make_model: $('#uc-model').value,
            year: $('#uc-year').value,
            fuel_type: $('#uc-fuel').value,
            transmission: $('#uc-trans').value,
            kms: $('#uc-kms').value,
            owner_count: $('#uc-own').value,
            color: $('#uc-color').value,
            status: $('#uc-status').value,
            purchase_price: $('#uc-buy').value,
            repair_cost: $('#uc-rep').value,
            expected_price: $('#uc-exp').value,
            sold_price: $('#uc-sold').value,
            seller_name: $('#uc-seller').value,
            buyer_name: $('#uc-buyer').value,
            notes: $('#uc-notes').value,
          }),
        });
        closeModal();
        toast(markSoldMode ? 'Marked as Sold' : (c ? 'Car updated' : 'Car added'));
        renderUsedCars();
      } catch (err) {
        toast(err.message, true);
      }
    });
    $('#uc-del-btn')?.addEventListener('click', async () => {
      await api(`/api/used-cars/${c.id}`, { method: 'DELETE' });
      closeModal();
      toast('Car removed');
      renderUsedCars();
    });
  }

  $('#uc-status-filter').addEventListener('change', (e) => {
    state.usedCarFilter = e.target.value;
    renderUsedCars();
  });
  $('#add-uc-btn')?.addEventListener('click', () => openUsedCarModal(null));
  $('#dl-uc-csv')?.addEventListener('click', () => {
    window.location.href = '/api/reports/used-cars?format=csv';
  });
  $$('[data-wa-uc]').forEach((b) => b.addEventListener('click', () => shareUsedCarWA(JSON.parse(b.dataset.waUc))));
  $$('[data-edit-uc]').forEach((b) => b.addEventListener('click', () => openUsedCarModal(JSON.parse(b.dataset.editUc), false)));
  $$('[data-sell-uc]').forEach((b) => b.addEventListener('click', () => openUsedCarModal(JSON.parse(b.dataset.sellUc), true)));
}

// --- 7B. TECHNICIAN SALARIES (OWNER ONLY) ---
async function renderSalaries() {
  const monthDefault = new Date().toISOString().slice(0, 7);
  const currentMonth = state.salaryMonth !== undefined ? state.salaryMonth : monthDefault;
  const currentCycle = state.salaryCycle || '';
  const qs = new URLSearchParams();
  if (currentMonth) qs.set('month', currentMonth);
  if (currentCycle) qs.set('pay_cycle', currentCycle);
  const { salaries, total } = await api(`/api/salaries?${qs.toString()}`);

  $('#content').innerHTML = `
    <div class="grid-3">
      <div class="kpi-card">
        <div class="kpi-label">Period</div>
        <div class="kpi-value" style="font-size:17px">${esc(currentMonth || 'All Months')}${currentCycle ? ' &middot; ' + esc(currentCycle) : ''}</div>
        <div class="kpi-sub">Filtered salary period</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Total Paid</div>
        <div class="kpi-value">${money(total)}</div>
        <div class="kpi-sub">${salaries.length} ${salaries.length === 1 ? 'entry' : 'entries'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Actions</div>
        <div class="toolbar-inline" style="margin-top:6px">
          <button class="btn btn-primary btn-sm" id="add-salary-btn">Record Salary</button>
          <button class="btn btn-sm" id="dl-salary-csv">Download CSV</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Technician Salaries, Advances &amp; Bonus</h3>
        <div class="toolbar-inline">
          <select id="sal-cycle-filter" style="width:120px">
            <option value="">All Cycles</option>
            ${['Daily', 'Weekly', 'Monthly'].map((c) => `<option ${currentCycle === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <input id="sal-month-filter" type="month" value="${esc(currentMonth)}" style="width:155px" />
          <button class="btn btn-xs" id="sal-all-btn">Show All</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Date</th><th>Technician Name</th><th>Role</th><th>Cycle</th><th>Type</th><th>Mode</th><th class="num">Amount</th><th>Notes</th><th></th></tr>
          </thead>
          <tbody>
            ${
              salaries.length === 0
                ? '<tr><td colspan="9" class="muted" style="text-align:center">No salary payments recorded for this period.</td></tr>'
                : salaries
                    .map(
                      (s) => `
                      <tr>
                        <td>${esc(s.payment_date)}</td>
                        <td><strong>${esc(s.staff_name)}</strong></td>
                        <td>${esc(s.role)}</td>
                        <td><span class="badge badge-outline">${esc(s.pay_cycle || 'Monthly')}</span></td>
                        <td><span class="badge ${s.payment_type === 'Salary' ? 'badge-solid' : 'badge-outline'}">${esc(s.payment_type)}</span></td>
                        <td>${esc(s.mode)}</td>
                        <td class="num"><strong>${moneyDec(s.amount)}</strong></td>
                        <td class="muted">${esc(s.notes || '-')}</td>
                        <td><button class="btn btn-xs btn-danger" data-del-sal="${s.id}">Delete</button></td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#sal-cycle-filter').addEventListener('change', (e) => {
    state.salaryCycle = e.target.value;
    renderSalaries();
  });
  $('#sal-month-filter').addEventListener('change', (e) => {
    state.salaryMonth = e.target.value;
    renderSalaries();
  });
  $('#sal-all-btn').addEventListener('click', () => {
    state.salaryMonth = '';
    state.salaryCycle = '';
    renderSalaries();
  });
  $('#dl-salary-csv').addEventListener('click', () => {
    const from = currentMonth ? `${currentMonth}-01` : '2020-01-01';
    const to = currentMonth ? `${currentMonth}-31` : '2099-12-31';
    window.location.href = `/api/reports/salaries?from=${from}&to=${to}&format=csv`;
  });
  $('#add-salary-btn').addEventListener('click', () => {
    openModal(
      'Record Technician Salary / Wage',
      `<form id="sal-form">
        <div class="grid-2">
          <label class="field"><span>Technician Name *</span><input id="sal-name" placeholder="e.g. Suresh Kumar" required /></label>
          <label class="field"><span>Role</span><input id="sal-role" value="Service Technician" /></label>
        </div>
        <div class="grid-4">
          <label class="field"><span>Pay Cycle</span><select id="sal-cycle"><option>Monthly</option><option>Weekly</option><option>Daily</option></select></label>
          <label class="field"><span>Type</span><select id="sal-type"><option>Salary</option><option>Advance</option><option>Bonus</option></select></label>
          <label class="field"><span>Amount (Rs.) *</span><input id="sal-amt" type="number" min="1" required /></label>
          <label class="field"><span>Mode</span><select id="sal-mode"><option>Cash</option><option>UPI</option><option>Bank</option></select></label>
        </div>
        <div class="grid-2">
          <label class="field"><span>Payment Date</span><input id="sal-date" type="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
          <label class="field"><span>Notes</span><input id="sal-notes" placeholder="Optional note" /></label>
        </div>
        <button class="btn btn-primary btn-block" type="submit">Save Payment</button>
      </form>`
    );
    $('#sal-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/salaries', {
          method: 'POST',
          body: JSON.stringify({
            staff_name: $('#sal-name').value,
            role: $('#sal-role').value,
            pay_cycle: $('#sal-cycle').value,
            payment_type: $('#sal-type').value,
            amount: $('#sal-amt').value,
            mode: $('#sal-mode').value,
            payment_date: $('#sal-date').value,
            notes: $('#sal-notes').value,
          }),
        });
        closeModal();
        toast('Salary payment recorded');
        renderSalaries();
      } catch (err) {
        toast(err.message, true);
      }
    });
  });
  $$('[data-del-sal]').forEach((b) =>
    b.addEventListener('click', async () => {
      await api(`/api/salaries/${b.dataset.delSal}`, { method: 'DELETE' });
      toast('Salary entry deleted');
      renderSalaries();
    })
  );
}

// --- 8. REPORTS (OWNER ONLY) ---
async function renderReports() {
  const fromDefault = `${new Date().getFullYear()}-01-01`;
  const toDefault = new Date().toISOString().slice(0, 10);

  const reports = [
    { id: 'service-history', title: 'Service History Report', desc: 'Invoices, parts total, cost, profit and balance due.' },
    { id: 'payment-history', title: 'Payment History Report', desc: 'Payments received with date, mode and reference.' },
    { id: 'sales-summary', title: 'Monthly Sales & Profit Report', desc: 'Month-wise service count, sales, cost, profit and margin.' },
    { id: 'oil-brand-sales', title: 'Engine Oil Brand Sales Report', desc: 'Units sold, revenue and profit grouped by oil brand.' },
    { id: 'salaries', title: 'Technician Salaries Report', desc: 'Monthly salary, advance and bonus payments to staff.' },
    { id: 'used-cars', title: 'Pre-Owned Cars Sales Report', desc: 'Stock list, purchase & repair costs, sold price and profit.' },
    { id: 'inventory', title: 'Inventory Valuation Report', desc: 'Current stock quantities, cost and selling price totals.' },
  ];

  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Download Reports (CSV)</h3>
        <div class="toolbar-inline">
          <label class="muted">From <input id="rep-from" type="date" value="${fromDefault}" style="width:145px" /></label>
          <label class="muted">To <input id="rep-to" type="date" value="${toDefault}" style="width:145px" /></label>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Report</th><th>Description</th><th style="width:200px">Actions</th></tr></thead>
          <tbody>
            ${reports
              .map(
                (r) => `
                <tr>
                  <td><strong>${r.title}</strong></td>
                  <td class="muted">${r.desc}</td>
                  <td>
                    <div class="toolbar-inline">
                      <button class="btn btn-xs" data-preview="${r.id}">Preview</button>
                      <button class="btn btn-xs btn-primary" data-download="${r.id}">Download CSV</button>
                    </div>
                  </td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
    <div id="report-preview" class="card hidden"></div>
  `;

  $$('[data-download]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const f = $('#rep-from').value;
      const t = $('#rep-to').value;
      window.location.href = `/api/reports/${btn.dataset.download}?from=${f}&to=${t}&format=csv`;
    })
  );
  $$('[data-preview]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const f = $('#rep-from').value;
      const t = $('#rep-to').value;
      const data = await api(`/api/reports/${btn.dataset.preview}?from=${f}&to=${t}`);
      const box = $('#report-preview');
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="card-header"><h3>Preview: ${esc(btn.dataset.preview)} (${data.rows.length} rows)</h3></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr>${data.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${data.rows.slice(0, 50).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>`;
    })
  );
}

// --- 9. REMOTE PRINT QUEUE ---
async function renderPrintQueue() {
  const { jobs } = await api('/api/print-jobs');
  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Office Print Queue</h3>
        <button class="btn btn-xs" id="refresh-pq-btn">Refresh</button>
      </div>
      <p class="muted" style="margin-top:0">
        Click <strong>Remote Print</strong> on any invoice to queue it for the office Windows PC running <code>office-print-agent.js</code>.
      </p>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Job</th><th>Invoice No</th><th>Requested By</th><th>Status</th><th>Time</th><th></th></tr></thead>
          <tbody>
            ${
              jobs.length === 0
                ? '<tr><td colspan="6" class="muted" style="text-align:center">No print jobs queued.</td></tr>'
                : jobs
                    .map(
                      (j) => `
                      <tr>
                        <td>#${j.id}</td>
                        <td><strong>${esc(j.invoice_no)}</strong></td>
                        <td>${esc(j.requested_by)}</td>
                        <td>${statusBadge(j.status)}</td>
                        <td class="muted">${esc(j.created_at)}</td>
                        <td><button class="btn btn-xs" onclick="openPrintBill(${j.bill_id})">View Bill</button></td>
                      </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3>Office Computer Setup</h3></div>
      <div class="code-block">node office-print-agent.js --server=${window.location.origin} --key=SUDHA-OFFICE-PRINT-2026</div>
      <p class="muted" style="margin-bottom:0">
        Add this command to a <code>start-printer.bat</code> file inside the Windows Startup folder so the office PC connects automatically.
      </p>
    </div>
  `;
  $('#refresh-pq-btn').addEventListener('click', renderPrintQueue);
}

// --- 10. SETTINGS, PRESETS, RBAC, MIGRATION & BACKUP (OWNER ONLY) ---
async function renderAdmin() {
  const [{ settings }, { users }, { templates }] = await Promise.all([
    api('/api/settings'),
    api('/api/users'),
    api('/api/templates'),
  ]);

  $('#content').innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Service Presets (Default Billing Line Items)</h3>
        <button class="btn btn-primary btn-xs" id="add-tpl-btn">Add Preset</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Preset Name</th><th>Default Line Items</th><th style="width:140px">Actions</th></tr></thead>
          <tbody>
            ${templates
              .map(
                (t) => `
                <tr>
                  <td><strong>${esc(t.name)}</strong><div class="muted">${esc(t.description || '')}</div></td>
                  <td class="muted">${t.items.map((i) => `${esc(i.particulars)} (${i.qty})`).join(', ')}</td>
                  <td>
                    <div class="toolbar-inline">
                      <button class="btn btn-xs" data-edit-tpl='${esc(JSON.stringify(t))}'>Edit</button>
                      <button class="btn btn-xs btn-danger" data-del-tpl="${t.id}">Delete</button>
                    </div>
                  </td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3>Bill Header Settings</h3></div>
        <form id="settings-form">
          <label class="field"><span>Shop Name</span><input id="st-shop" value="${esc(settings.shop_name)}" /></label>
          <div class="grid-2">
            <label class="field"><span>Proprietor</span><input id="st-prop" value="${esc(settings.proprietor)}" /></label>
            <label class="field"><span>Contact No</span><input id="st-phone" value="${esc(settings.contact_no)}" /></label>
          </div>
          <label class="field"><span>Address Line 1</span><input id="st-a1" value="${esc(settings.address_line1)}" /></label>
          <label class="field"><span>Address Line 2</span><input id="st-a2" value="${esc(settings.address_line2)}" /></label>
          <label class="field"><span>Print Agent Key</span><input id="st-key" value="${esc(settings.print_agent_key)}" /></label>
          <button class="btn btn-primary btn-sm" type="submit">Save Settings</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>User Accounts &amp; Roles</h3>
          <button class="btn btn-primary btn-xs" id="add-user-btn">Add User</button>
        </div>
        <table class="data-table">
          <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${users
              .map(
                (u) => `
                <tr>
                  <td><strong>${esc(u.full_name)}</strong></td>
                  <td><code>${esc(u.username)}</code></td>
                  <td>${esc(u.role)}</td>
                  <td>${statusBadge(u.active ? 'Active' : 'Disabled')}</td>
                  <td>${u.id !== state.user.id ? `<button class="btn btn-xs" data-toggle-user="${u.id}" data-active="${u.active ? 0 : 1}">${u.active ? 'Disable' : 'Enable'}</button>` : ''}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3>CSV Data Import</h3></div>
        <p class="muted" style="margin-top:0">
          Customers: <code>cust_code,name,mobile,address,vehicle_no,vehicle_name,last_kms</code><br/>
          Inventory: <code>item_name,category,brand,unit,qty,min_qty,cost_price,sell_price</code>
        </p>
        <div class="toolbar-inline">
          <label class="btn btn-sm">Import Customers CSV<input id="imp-cust-file" type="file" accept=".csv" hidden /></label>
          <label class="btn btn-sm">Import Inventory CSV<input id="imp-stock-file" type="file" accept=".csv" hidden /></label>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>Database Backup</h3></div>
        <p class="muted" style="margin-top:0">
          Downloads a full JSON backup of all tables and saves a timestamped SQLite <code>.db</code> snapshot inside <code>sudha-app/backups/</code>.
        </p>
        <button class="btn btn-primary btn-sm" id="backup-btn">Download Full Backup</button>
      </div>
    </div>
  `;

  function openTemplateModal(t) {
    const textVal = (t?.items || []).map((i) => `${i.particulars}, ${i.qty}`).join('\n');
    openModal(
      t ? 'Edit Service Preset' : 'Add Service Preset',
      `<form id="tpl-form">
        <label class="field"><span>Preset Name *</span><input id="t-name" value="${esc(t?.name || '')}" placeholder="e.g. Oil Change Service" required /></label>
        <label class="field"><span>Description</span><input id="t-desc" value="${esc(t?.description || '')}" /></label>
        <label class="field">
          <span>Default Items (one per line: ITEM NAME, QTY)</span>
          <textarea id="t-items" rows="7" placeholder="ENGINE OIL - CASTROL GTX 5W-30, 1&#10;OIL FILTER, 1&#10;WASHING, 1" required>${esc(textVal)}</textarea>
        </label>
        <button class="btn btn-primary btn-block" type="submit">${t ? 'Update Preset' : 'Save Preset'}</button>
      </form>`
    );
    $('#tpl-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const items = $('#t-items').value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [namePart, qtyPart] = line.split(',');
          return { particulars: (namePart || '').trim().toUpperCase(), qty: Number((qtyPart || '1').trim()) || 1 };
        });
      try {
        await api(t ? `/api/templates/${t.id}` : '/api/templates', {
          method: t ? 'PUT' : 'POST',
          body: JSON.stringify({ name: $('#t-name').value, description: $('#t-desc').value, items }),
        });
        closeModal();
        toast(t ? 'Preset updated' : 'Preset added');
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  $('#add-tpl-btn').addEventListener('click', () => openTemplateModal(null));
  $$('[data-edit-tpl]').forEach((b) =>
    b.addEventListener('click', () => openTemplateModal(JSON.parse(b.dataset.editTpl)))
  );
  $$('[data-del-tpl]').forEach((b) =>
    b.addEventListener('click', async () => {
      await api(`/api/templates/${b.dataset.delTpl}`, { method: 'DELETE' });
      toast('Preset deleted');
      renderAdmin();
    })
  );

  $('#settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await api('/api/settings', {
      method: 'PUT',
      body: JSON.stringify({
        shop_name: $('#st-shop').value,
        proprietor: $('#st-prop').value,
        contact_no: $('#st-phone').value,
        address_line1: $('#st-a1').value,
        address_line2: $('#st-a2').value,
        print_agent_key: $('#st-key').value,
      }),
    });
    toast('Settings saved');
  });

  $('#add-user-btn').addEventListener('click', () => {
    openModal(
      'Add User Account',
      `<form id="user-form">
        <label class="field"><span>Full Name</span><input id="u-name" required /></label>
        <label class="field"><span>Username</span><input id="u-user" required /></label>
        <label class="field"><span>Password</span><input id="u-pass" type="password" minlength="4" required /></label>
        <label class="field"><span>Role</span><select id="u-role"><option value="engineer">Service Engineer (No Profit/Dashboard)</option><option value="owner">Owner (Full Access)</option></select></label>
        <button class="btn btn-primary btn-block" type="submit">Create User</button>
      </form>`
    );
    $('#user-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/users', {
          method: 'POST',
          body: JSON.stringify({
            full_name: $('#u-name').value,
            username: $('#u-user').value,
            password: $('#u-pass').value,
            role: $('#u-role').value,
          }),
        });
        closeModal();
        toast('User created');
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
      }
    });
  });

  $$('[data-toggle-user]').forEach((b) =>
    b.addEventListener('click', async () => {
      await api(`/api/users/${b.dataset.toggleUser}`, {
        method: 'PUT',
        body: JSON.stringify({ active: b.dataset.active === '1' }),
      });
      renderAdmin();
    })
  );

  $('#imp-cust-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    const res = await api('/api/import/customers', { method: 'POST', body: JSON.stringify({ csv: text }) });
    toast(`Imported ${res.inserted} customers (${res.skipped} skipped)`);
  });

  $('#imp-stock-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    const res = await api('/api/import/stock', { method: 'POST', body: JSON.stringify({ csv: text }) });
    toast(`Imported ${res.inserted} stock items (${res.skipped} skipped)`);
  });

  $('#backup-btn').addEventListener('click', () => {
    window.location.href = '/api/backup/export';
    toast('Backup download started');
  });
}

// --- BOOTSTRAP ---
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-error').classList.add('hidden');
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: $('#login-username').value,
        password: $('#login-password').value,
      }),
    });
    state.user = data.user;
    showApp();
  } catch (err) {
    $('#login-error').textContent = err.message;
    $('#login-error').classList.remove('hidden');
  }
});

$$('.quick-fill').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    $('#login-username').value = link.dataset.user;
    $('#login-password').value = link.dataset.pass;
  });
});

$('#logout-btn').addEventListener('click', async () => {
  await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
  showLogin();
});

$('#quick-bill-btn').addEventListener('click', () => {
  resetBillDraft();
  navigate('billing');
});
$('#modal-close').addEventListener('click', closeModal);
$('#modal-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modal-backdrop') closeModal();
});
function openSidebar() {
  $('#sidebar').classList.add('open');
  $('#sidebar-backdrop')?.classList.remove('hidden');
}
function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebar-backdrop')?.classList.add('hidden');
}

$('#menu-toggle').addEventListener('click', openSidebar);
$('#sidebar-close').addEventListener('click', closeSidebar);
$('#sidebar-backdrop')?.addEventListener('click', closeSidebar);

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el && el.classList && el.classList.contains('upper-input') && typeof el.value === 'string') {
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const upper = el.value.toUpperCase();
    if (el.value !== upper) {
      el.value = upper;
      try { el.setSelectionRange(start, end); } catch {}
    }
  }
});

(async function init() {
  try {
    const data = await api('/api/auth/me');
    state.user = data.user;
    state.shop = data.shop;
    showApp();
  } catch {
    showLogin();
  }
})();
