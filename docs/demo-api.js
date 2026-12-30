/*
 * Client-side demo backend adapter for GitHub Pages (static hosting).
 * Mirrors the REST API and classic black-and-white print bill using localStorage
 * so users can experience the full v2.0 portal live without a Node.js server.
 */
(function () {
  'use strict';

  const STORE_KEY = 'sudha_auto_demo_v4';
  const SESSION_KEY = 'sudha_auto_demo_user';
  const TODAY = new Date().toISOString().slice(0, 10);

  function addDays(ymd, delta) {
    const d = new Date(ymd + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    return d.toISOString().slice(0, 10);
  }

  function initialSeed() {
    const settings = {
      shop_name: 'SUDHA AUTOMOBILE SERVICES',
      proprietor: 'K.TAMIL SELVAN',
      contact_no: '73588 55008',
      address_line1: 'Dhrowbathy Amman Kovil St(Near Lic Colony)',
      address_line2: 'Kagithapattari,Vellore-12',
      bill_title: 'BILLING',
      print_agent_key: 'SUDHA-OFFICE-PRINT-2026',
      next_invoice_seq: 2592,
      next_cust_code: 1275,
    };

    const users = [
      { id: 1, username: 'owner', full_name: 'K. Tamil Selvan', role: 'owner', password: 'owner123', active: 1 },
      { id: 2, username: 'engineer', full_name: 'Suresh Kumar (Engineer)', role: 'engineer', password: 'eng123', active: 1 },
    ];

    const stock = [
      { id: 1, item_name: 'ENGINE OIL - CASTROL GTX 5W-30', category: 'Engine Oil', brand: 'Castrol', unit: 'Ltr', qty: 18, min_qty: 5, cost_price: 1650, sell_price: 2100 },
      { id: 2, item_name: 'ENGINE OIL - MOBIL SUPER 3000', category: 'Engine Oil', brand: 'Mobil', unit: 'Ltr', qty: 14, min_qty: 5, cost_price: 1950, sell_price: 2550 },
      { id: 3, item_name: 'ENGINE OIL - SHELL HELIX HX7', category: 'Engine Oil', brand: 'Shell', unit: 'Ltr', qty: 11, min_qty: 4, cost_price: 1780, sell_price: 2350 },
      { id: 4, item_name: 'ENGINE OIL - SERVO FUTURA', category: 'Engine Oil', brand: 'Servo', unit: 'Ltr', qty: 9, min_qty: 4, cost_price: 1280, sell_price: 1750 },
      { id: 5, item_name: 'ENGINE OIL - MOTUL 5100', category: 'Engine Oil', brand: 'Motul', unit: 'Ltr', qty: 7, min_qty: 3, cost_price: 1880, sell_price: 2450 },
      { id: 6, item_name: 'ENGINE OIL - VALVOLINE ALL CLIMATE', category: 'Engine Oil', brand: 'Valvoline', unit: 'Ltr', qty: 3, min_qty: 4, cost_price: 1450, sell_price: 1950 },
      { id: 7, item_name: 'ENGINE OIL', category: 'Engine Oil', brand: 'Castrol', unit: 'Can', qty: 16, min_qty: 4, cost_price: 1580, sell_price: 2100 },
      { id: 8, item_name: 'OIL FILTER', category: 'Spare Part', brand: 'Bosch', unit: 'Nos', qty: 24, min_qty: 6, cost_price: 260, sell_price: 450 },
      { id: 9, item_name: 'AIR FILTER', category: 'Spare Part', brand: 'Purolator', unit: 'Nos', qty: 18, min_qty: 5, cost_price: 340, sell_price: 600 },
      { id: 10, item_name: 'AC FILTER', category: 'Spare Part', brand: 'Purolator', unit: 'Nos', qty: 15, min_qty: 4, cost_price: 290, sell_price: 550 },
      { id: 11, item_name: 'LINK ROD', category: 'Spare Part', brand: 'TRW', unit: 'Nos', qty: 8, min_qty: 2, cost_price: 420, sell_price: 700 },
      { id: 12, item_name: 'REAR SHOCK ABSORBER', category: 'Spare Part', brand: 'Gabriel', unit: 'Nos', qty: 6, min_qty: 2, cost_price: 1380, sell_price: 1950 },
      { id: 13, item_name: 'FRONT SHOCK ABSORBER', category: 'Spare Part', brand: 'Gabriel', unit: 'Nos', qty: 4, min_qty: 2, cost_price: 3150, sell_price: 4350 },
      { id: 14, item_name: 'BELT', category: 'Spare Part', brand: 'Gates', unit: 'Nos', qty: 10, min_qty: 3, cost_price: 480, sell_price: 800 },
      { id: 15, item_name: 'COOLANT', category: 'Coolant', brand: 'Golden Cruiser', unit: 'Ltr', qty: 22, min_qty: 6, cost_price: 210, sell_price: 350 },
      { id: 16, item_name: 'BRAKE PAD FRONT', category: 'Spare Part', brand: 'TVS Girling', unit: 'Set', qty: 7, min_qty: 3, cost_price: 980, sell_price: 1450 },
      { id: 17, item_name: 'CLUTCH PLATE SET', category: 'Spare Part', brand: 'Valeo', unit: 'Set', qty: 2, min_qty: 2, cost_price: 2850, sell_price: 3900 },
      { id: 18, item_name: 'SERVICE LABOUR', category: 'Labour', brand: 'In-House', unit: 'Job', qty: 999, min_qty: 0, cost_price: 450, sell_price: 2800 },
      { id: 19, item_name: 'WASHING', category: 'Labour', brand: 'In-House', unit: 'Job', qty: 999, min_qty: 0, cost_price: 120, sell_price: 500 },
      { id: 20, item_name: 'WHEEL ALIGNMENT', category: 'Labour', brand: 'In-House', unit: 'Job', qty: 999, min_qty: 0, cost_price: 100, sell_price: 600 },
      { id: 21, item_name: 'GENERAL CHECKUP', category: 'Labour', brand: 'In-House', unit: 'Job', qty: 999, min_qty: 0, cost_price: 100, sell_price: 400 },
      { id: 22, item_name: 'AC GAS REFILL', category: 'Labour', brand: 'In-House', unit: 'Job', qty: 999, min_qty: 0, cost_price: 750, sell_price: 1600 },
    ];

    const customers = [
      { id: 1, cust_code: '1265', name: 'RAVI', mobile: '9994984444', address: 'VELLORE', vehicle_no: 'TN21AL5764', vehicle_name: 'HYUNDAI I20', last_kms: 58464 },
      { id: 2, cust_code: '1264', name: 'SUREN', mobile: '6381868650', address: 'VELLORE', vehicle_no: 'TN23CE4421', vehicle_name: 'MARUTI SWIFT', last_kms: 42150 },
      { id: 3, cust_code: '1263', name: 'RAVI KRISHNAN', mobile: '9447979319', address: 'KATPADI', vehicle_no: 'TN23BK1190', vehicle_name: 'HONDA CITY', last_kms: 68900 },
      { id: 4, cust_code: '1262', name: 'SANTHOSH', mobile: '8939239555', address: 'VELLORE', vehicle_no: 'TN23DM3382', vehicle_name: 'TOYOTA INNOVA', last_kms: 95400 },
      { id: 5, cust_code: '1261', name: 'FOCUS CARS', mobile: '8012749877', address: 'VELLORE', vehicle_no: 'TN23AP7788', vehicle_name: 'MARUTI DZIRE', last_kms: 74200 },
      { id: 6, cust_code: '1260', name: 'VINISTON', mobile: '9790628840', address: 'SATHUVACHARI', vehicle_no: 'TN23CL9012', vehicle_name: 'HYUNDAI CRETA', last_kms: 38500 },
      { id: 7, cust_code: '1259', name: 'KARTHIK', mobile: '9840112233', address: 'THORAPADI', vehicle_no: 'TN23BZ5501', vehicle_name: 'TATA NEXON', last_kms: 29800 },
      { id: 8, cust_code: '1258', name: 'PRABHU', mobile: '9443225566', address: 'BAGAYAM', vehicle_no: 'TN23AA4099', vehicle_name: 'MARUTI ERTIGA', last_kms: 81300 },
    ];

    const byName = new Map(stock.map((s) => [s.item_name, s]));
    function makeBill(id, inv, cust, date, kms, mode, status, ratio, list) {
      const items = list.map(([name, qty, price], idx) => {
        const s = byName.get(name);
        const unit_price = price != null ? price : s.sell_price;
        return {
          id: id * 100 + idx,
          stock_item_id: s.id,
          particulars: name,
          category: s.category,
          brand: s.brand,
          qty,
          unit_price,
          unit_cost: s.cost_price,
          amount: qty * unit_price,
        };
      });
      const total_amount = items.reduce((a, i) => a + i.amount, 0);
      const total_cost = items.reduce((a, i) => a + i.unit_cost * i.qty, 0);
      const paid_amount = Math.round(total_amount * ratio);
      const payments = paid_amount > 0 ? [{ id: id * 10, amount: paid_amount, mode, paid_on: date, reference: mode === 'UPI' ? 'UPI-' + inv.slice(-4) : '' }] : [];
      return {
        id, invoice_no: inv, customer_id: cust.id, customer_name: cust.name, address: cust.address,
        mobile: cust.mobile, vehicle_no: cust.vehicle_no, vehicle_name: cust.vehicle_name, kms,
        delivery_date: date, notes: '', total_amount, total_cost, paid_amount,
        payment_status: status, payment_mode: mode, items, payments,
      };
    }

    const ym = TODAY.slice(0, 7);
    const bills = [
      makeBill(1, '202612292590', customers[0], TODAY, 58464, 'UPI', 'Paid', 1, [
        ['ENGINE OIL', 1, 2100], ['OIL FILTER', 1, 450], ['AIR FILTER', 1, 600],
        ['LINK ROD', 1, 700], ['REAR SHOCK ABSORBER', 2, 1950], ['BELT', 1, 800],
        ['AC FILTER', 1, 550], ['COOLANT', 2, 350], ['FRONT SHOCK ABSORBER', 2, 4350],
        ['SERVICE LABOUR', 1, 2800], ['WASHING', 1, 500],
      ]),
      makeBill(2, '202612282589', customers[1], addDays(TODAY, -1), 42150, 'Cash', 'Paid', 1, [
        ['ENGINE OIL - MOBIL SUPER 3000', 1], ['OIL FILTER', 1], ['SERVICE LABOUR', 1], ['WASHING', 1],
      ]),
      makeBill(3, '202612262588', customers[2], addDays(TODAY, -3), 68900, 'UPI', 'Paid', 1, [
        ['ENGINE OIL - SHELL HELIX HX7', 1], ['AIR FILTER', 1], ['BRAKE PAD FRONT', 1], ['SERVICE LABOUR', 1],
      ]),
      makeBill(4, '202612242587', customers[3], addDays(TODAY, -5), 95400, 'Bank', 'Partial', 0.6, [
        ['ENGINE OIL - CASTROL GTX 5W-30', 1], ['CLUTCH PLATE SET', 1], ['COOLANT', 2], ['SERVICE LABOUR', 1],
      ]),
      makeBill(5, '202612182584', customers[4], `${ym}-12`, 74200, 'UPI', 'Paid', 1, [
        ['ENGINE OIL - SERVO FUTURA', 1], ['OIL FILTER', 1], ['WHEEL ALIGNMENT', 1], ['WASHING', 1],
      ]),
      makeBill(6, '202612112579', customers[5], `${ym}-06`, 38500, 'Cash', 'Paid', 1, [
        ['ENGINE OIL - MOTUL 5100', 1], ['AC FILTER', 1], ['AC GAS REFILL', 1], ['WASHING', 1],
      ]),
      makeBill(7, '202611252560', customers[7], addDays(TODAY, -35), 81300, 'Cash', 'Pending', 0, [
        ['ENGINE OIL - MOBIL SUPER 3000', 1], ['FRONT SHOCK ABSORBER', 2], ['SERVICE LABOUR', 1],
      ]),
      makeBill(8, '202610202520', customers[6], addDays(TODAY, -68), 29800, 'Card', 'Paid', 1, [
        ['ENGINE OIL - VALVOLINE ALL CLIMATE', 1], ['OIL FILTER', 1], ['WHEEL ALIGNMENT', 1], ['WASHING', 1],
      ]),
    ];

    const templates = [
      { id: 1, name: 'Oil Change Service', description: 'Engine oil, oil filter and wash', items: [{ particulars: 'ENGINE OIL - CASTROL GTX 5W-30', qty: 1 }, { particulars: 'OIL FILTER', qty: 1 }, { particulars: 'WASHING', qty: 1 }] },
      { id: 2, name: 'General Periodic Service', description: 'Full service with filters, oil, coolant and labour', items: [{ particulars: 'ENGINE OIL - CASTROL GTX 5W-30', qty: 1 }, { particulars: 'OIL FILTER', qty: 1 }, { particulars: 'AIR FILTER', qty: 1 }, { particulars: 'AC FILTER', qty: 1 }, { particulars: 'COOLANT', qty: 1 }, { particulars: 'SERVICE LABOUR', qty: 1 }, { particulars: 'WASHING', qty: 1 }] },
      { id: 3, name: 'Brake Service', description: 'Front brake pads and labour', items: [{ particulars: 'BRAKE PAD FRONT', qty: 1 }, { particulars: 'SERVICE LABOUR', qty: 1 }] },
      { id: 4, name: 'Suspension Overhaul', description: 'Shock absorbers, link rod and labour', items: [{ particulars: 'FRONT SHOCK ABSORBER', qty: 2 }, { particulars: 'REAR SHOCK ABSORBER', qty: 2 }, { particulars: 'LINK ROD', qty: 1 }, { particulars: 'SERVICE LABOUR', qty: 1 }] },
      { id: 5, name: 'AC Service', description: 'AC filter, gas refill and wash', items: [{ particulars: 'AC FILTER', qty: 1 }, { particulars: 'AC GAS REFILL', qty: 1 }, { particulars: 'WASHING', qty: 1 }] },
      { id: 6, name: 'Wheel Alignment & Checkup', description: 'Alignment, inspection and wash', items: [{ particulars: 'WHEEL ALIGNMENT', qty: 1 }, { particulars: 'GENERAL CHECKUP', qty: 1 }, { particulars: 'WASHING', qty: 1 }] },
    ];

    const jobs = [
      { id: 1, vehicle_no: 'TN23CE4421', customer_name: 'SUREN', mobile: '6381868650', vehicle_name: 'MARUTI SWIFT', kms: 42150, work_summary: 'Front suspension noise & oil change', received_date: addDays(TODAY, -3), expected_delivery: addDays(TODAY, -1), status: 'Parts Pending', notes: 'Waiting for link rod bush' },
      { id: 2, vehicle_no: 'TN23BK1190', customer_name: 'RAVI KRISHNAN', mobile: '9447979319', vehicle_name: 'HONDA CITY', kms: 68900, work_summary: 'Periodic service & brake pad', received_date: addDays(TODAY, -1), expected_delivery: TODAY, status: 'In Progress', notes: 'Brake pads fitted, oil pending' },
      { id: 3, vehicle_no: 'TN23BZ5501', customer_name: 'KARTHIK', mobile: '9840112233', vehicle_name: 'TATA NEXON', kms: 29800, work_summary: 'General checkup & washing', received_date: TODAY, expected_delivery: TODAY, status: 'Ready for Delivery', notes: 'Call customer for pickup' },
    ];

    const salaries = [
      { id: 1, staff_name: 'Suresh Kumar', role: 'Service Technician', pay_cycle: 'Monthly', payment_type: 'Salary', amount: 18000, mode: 'UPI', payment_date: `${ym}-05`, notes: 'Monthly salary' },
      { id: 2, staff_name: 'Manikandan', role: 'Service Technician', pay_cycle: 'Weekly', payment_type: 'Salary', amount: 3500, mode: 'Cash', payment_date: addDays(TODAY, -2), notes: 'Weekly payout' },
      { id: 3, staff_name: 'Karthik Helper', role: 'Wash & Helper', pay_cycle: 'Daily', payment_type: 'Salary', amount: 600, mode: 'Cash', payment_date: TODAY, notes: 'Daily wage' },
      { id: 4, staff_name: 'Suresh Kumar', role: 'Service Technician', pay_cycle: 'Monthly', payment_type: 'Advance', amount: 2000, mode: 'Cash', payment_date: `${ym}-15`, notes: 'Mid-month advance' },
    ];

    const quotations = [
      {
        id: 1, quote_no: 'QT-2026-101', customer_id: 7, customer_name: 'KARTHIK', address: 'THORAPADI',
        mobile: '9840112233', vehicle_no: 'TN23BZ5501', vehicle_name: 'TATA NEXON', kms: 29800,
        quote_date: TODAY, notes: 'Estimated 30,000 km periodic service', total_amount: 5000, status: 'Open',
        items: [
          { stock_item_id: 1, particulars: 'ENGINE OIL - CASTROL GTX 5W-30', category: 'Engine Oil', brand: 'Castrol', qty: 1, unit_price: 2100, amount: 2100 },
          { stock_item_id: 8, particulars: 'OIL FILTER', category: 'Spare Part', brand: 'Bosch', qty: 1, unit_price: 450, amount: 450 },
          { stock_item_id: 9, particulars: 'AIR FILTER', category: 'Spare Part', brand: 'Purolator', qty: 1, unit_price: 600, amount: 600 },
          { stock_item_id: 16, particulars: 'BRAKE PAD FRONT', category: 'Spare Part', brand: 'TVS Girling', qty: 1, unit_price: 1450, amount: 1450 },
          { stock_item_id: 21, particulars: 'GENERAL CHECKUP', category: 'Labour', brand: 'In-House', qty: 1, unit_price: 400, amount: 400 },
        ],
      },
    ];

    const usedCars = [
      { id: 1, vehicle_no: 'TN23DK4410', make_model: 'HYUNDAI I20 SPORTZ', year: 2021, fuel_type: 'Petrol', transmission: 'Manual', kms: 38500, owner_count: '1st Owner', color: 'WHITE', purchase_price: 560000, repair_cost: 18000, expected_price: 645000, sold_price: 0, purchase_date: '2026-12-10', sold_date: '', seller_name: 'ARUN', seller_mobile: '9840012345', buyer_name: '', buyer_mobile: '', status: 'Available', notes: 'Single owner, full service done' },
      { id: 2, vehicle_no: 'TN23CM8821', make_model: 'MARUTI SWIFT VXI', year: 2019, fuel_type: 'Petrol', transmission: 'Manual', kms: 52000, owner_count: '2nd Owner', color: 'SILVER', purchase_price: 385000, repair_cost: 14000, expected_price: 465000, sold_price: 0, purchase_date: '2026-12-18', sold_date: '', seller_name: 'BALAJI', seller_mobile: '9443011223', buyer_name: '', buyer_mobile: '', status: 'Reserved', notes: 'Token advance Rs. 25,000 received' },
      { id: 3, vehicle_no: 'TN23BJ2290', make_model: 'HONDA CITY VX', year: 2018, fuel_type: 'Diesel', transmission: 'Manual', kms: 69400, owner_count: '1st Owner', color: 'GREY', purchase_price: 590000, repair_cost: 22000, expected_price: 685000, sold_price: 675000, purchase_date: '2026-11-12', sold_date: '2026-12-15', seller_name: 'SENTHIL', seller_mobile: '9894098765', buyer_name: 'PRAKASH', buyer_mobile: '9790054321', status: 'Sold', notes: 'Delivered with RC transfer form' },
    ];

    return { settings, users, stock, customers, bills, templates, jobs, salaries, quotations, usedCars, printJobs: [] };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    const db = initialSeed();
    saveDb(db);
    return db;
  }

  function saveDb(db) {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  }

  function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
  }

  function jsonRes(status, data) {
    return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  }

  function fromDateFor(period) {
    if (period === 'weekly') return addDays(TODAY, -6);
    if (period === 'monthly') return TODAY.slice(0, 7) + '-01';
    if (period === 'yearly') return TODAY.slice(0, 4) + '-01-01';
    return '1970-01-01';
  }

  function formatMoney(n) {
    return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDisplayDate(ymd) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const p = String(ymd || '').split('-');
    if (p.length !== 3) return ymd;
    return `${p[2]}-${months[Number(p[1]) - 1] || p[1]}-${p[0].slice(-2)}`;
  }

  function escHtml(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function openClassicBillPopup(doc, settings, isQuote) {
    const w = window.open('', '_blank', 'width=860,height=720');
    if (!w) { alert('Please allow pop-ups to view the printable bill.'); return; }
    const rows = (doc.items || []).map((it, i) => `
      <tr>
        <td style="width:56px;text-align:center;border-right:1.2px solid #000;padding:4px 8px">${i + 1}</td>
        <td style="border-right:1.2px solid #000;padding:4px 8px">${escHtml(it.particulars)}</td>
        <td style="width:66px;text-align:right;border-right:1.2px solid #000;padding:4px 8px">${Number(it.qty)}</td>
        <td style="width:128px;text-align:right;border-right:1.2px solid #000;padding:4px 8px">${formatMoney(it.unit_price)}</td>
        <td style="width:130px;text-align:right;padding:4px 8px">${formatMoney(it.amount)}</td>
      </tr>`).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(settings.shop_name)} - ${escHtml(isQuote ? doc.quote_no : doc.invoice_no)}</title>
      <style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:13px;color:#000;background:#fff;margin:0;padding:12px}
      .bar{max-width:780px;margin:0 auto 10px;text-align:right}.bar button{padding:6px 14px;border:1px solid #000;background:#000;color:#fff;cursor:pointer}
      .box{max-width:780px;margin:0 auto;border:1.5px solid #000}.hdr{padding:6px 12px 10px;border-bottom:1.5px solid #000;font-family:"Times New Roman",serif}
      .top{display:flex;justify-content:space-between;font-weight:bold;font-size:14px;margin-bottom:6px}
      .title{text-align:center;font-size:26px;font-weight:bold}.addr{text-align:center;font-size:14px;margin:2px 0}.sub{text-align:center;font-size:16px;font-weight:bold;margin-top:8px}
      .meta{display:grid;grid-template-columns:1.1fr 1fr;padding:8px 12px;border-bottom:1.5px solid #000;gap:4px 16px}
      .mr{display:grid;grid-template-columns:120px 14px 1fr;padding:4px 0}
      table{width:100%;border-collapse:collapse}th{border-right:1.2px solid #000;border-bottom:1.5px solid #000;padding:5px 8px}th:last-child{border-right:none}
      .ftr{display:flex;justify-content:space-between;border-top:1.5px solid #000;padding:8px 10px 14px}
      @media print{.bar{display:none}}</style></head><body>
      <div class="bar"><button onclick="window.print()">Print Bill</button></div>
      <div class="box"><div class="hdr"><div class="top"><span>Proprietor:${escHtml(settings.proprietor)}</span><span>Contact No:${escHtml(settings.contact_no)}</span></div>
      <div class="title">${escHtml(settings.shop_name)}</div><div class="addr">${escHtml(settings.address_line1)}<br/>${escHtml(settings.address_line2)}</div>
      <div class="sub">${isQuote ? 'QUOTATION' : 'BILLING'}</div></div>
      <div class="meta"><div>
        <div class="mr"><b>Customer Name</b><b>:</b><span>${escHtml(doc.customer_name)}</span></div>
        <div class="mr"><b>Address</b><b>:</b><span>${escHtml(doc.address || '')}</span></div>
        <div class="mr"><b>Vehicle No</b><b>:</b><span>${escHtml(doc.vehicle_no || '')}</span></div>
      </div><div>
        <div class="mr"><b>${isQuote ? 'Quote No' : 'Invoice No'}</b><b>:</b><span>${escHtml(isQuote ? doc.quote_no : doc.invoice_no)}</span></div>
        <div class="mr"><b>${isQuote ? 'Quote Date' : 'Delivery Date'}</b><b>:</b><span>${formatDisplayDate(isQuote ? doc.quote_date : doc.delivery_date)}</span></div>
        <div class="mr"><b>Kms</b><b>:</b><span>${escHtml(doc.kms || '')}</span></div>
      </div></div>
      <table><thead><tr><th>Sl:No</th><th style="text-align:left">Particulars</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Of Price</th><th style="text-align:right">Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="ftr"><div><b>Notes:</b> ${escHtml(doc.notes || '')}</div><div style="font-weight:bold;font-size:14px">Total Amount : &nbsp;&nbsp; ${formatMoney(doc.total_amount)}</div></div>
      </div></body></html>`;
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  // Intercept window.open for /print/bill/:id and /print/quotation/:id on static GitHub Pages
  const origOpen = window.open.bind(window);
  window.open = function (url, target, features) {
    if (typeof url === 'string') {
      const mBill = url.match(/^\/print\/bill\/(\d+)/);
      if (mBill) {
        const db = loadDb();
        const bill = db.bills.find((b) => b.id === Number(mBill[1]));
        if (bill) { openClassicBillPopup(bill, db.settings, false); return null; }
      }
      const mQuote = url.match(/^\/print\/quotation\/(\d+)/);
      if (mQuote) {
        const db = loadDb();
        const q = db.quotations.find((x) => x.id === Number(mQuote[1]));
        if (q) { openClassicBillPopup(q, db.settings, true); return null; }
      }
    }
    return origOpen(url, target, features);
  };

  function stripCostBill(b, isOwner) {
    if (isOwner) return { ...b, profit: b.total_amount - b.total_cost };
    const { total_cost, ...rest } = b;
    return { ...rest, items: (b.items || []).map(({ unit_cost, ...ir }) => ir) };
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const rawUrl = typeof input === 'string' ? input : input.url;
    if (!rawUrl.startsWith('/api/')) return origFetch(input, init);

    const u = new URL(rawUrl, window.location.origin);
    const p = u.pathname;
    const method = (init.method || 'GET').toUpperCase();
    const body = init.body ? JSON.parse(init.body) : {};
    const db = loadDb();
    const user = getCurrentUser();
    const isOwner = user && user.role === 'owner';

    // Auth
    if (p === '/api/auth/login' && method === 'POST') {
      const found = db.users.find((x) => x.username === String(body.username || '').trim().toLowerCase() && x.password === String(body.password || '') && x.active);
      if (!found) return jsonRes(401, { error: 'Invalid username or password' });
      const safe = { id: found.id, username: found.username, full_name: found.full_name, role: found.role };
      localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
      return jsonRes(200, { token: 'demo-token', user: safe });
    }
    if (p === '/api/auth/logout' && method === 'POST') {
      localStorage.removeItem(SESSION_KEY);
      return jsonRes(200, { ok: true });
    }
    if (p === '/api/auth/me' && method === 'GET') {
      if (!user) return jsonRes(401, { error: 'Not authenticated' });
      return jsonRes(200, { user, shop: db.settings });
    }

    if (!user) return jsonRes(401, { error: 'Authentication required' });

    // Dashboard (Owner only)
    if (p === '/api/dashboard' && method === 'GET') {
      if (!isOwner) return jsonRes(403, { error: 'Owner access required' });
      const period = u.searchParams.get('period') || 'monthly';
      const from = fromDateFor(period);
      const filtered = db.bills.filter((b) => b.delivery_date >= from);
      const revenue = filtered.reduce((s, b) => s + b.total_amount, 0);
      const cost = filtered.reduce((s, b) => s + b.total_cost, 0);
      const profit = revenue - cost;
      const collected = filtered.reduce((s, b) => s + b.paid_amount, 0);
      const pending = revenue - collected;
      const salary_total = db.salaries.filter((s) => s.payment_date >= from).reduce((a, s) => a + Number(s.amount), 0);

      const periodSummary = {};
      ['weekly', 'monthly', 'yearly'].forEach((pp) => {
        const ff = fromDateFor(pp);
        const bs = db.bills.filter((b) => b.delivery_date >= ff);
        const rev = bs.reduce((a, b) => a + b.total_amount, 0);
        const prof = bs.reduce((a, b) => a + (b.total_amount - b.total_cost), 0);
        const oil_qty = bs.flatMap((b) => b.items).filter((i) => i.category === 'Engine Oil').reduce((a, i) => a + Number(i.qty), 0);
        periodSummary[pp] = { services: bs.length, revenue: rev, profit: prof, oil_qty };
      });

      const catMap = {}, oilMap = {}, partMap = {}, payMap = {}, trendMap = {};
      filtered.forEach((b) => {
        const bk = period === 'yearly' ? b.delivery_date.slice(0, 7) : b.delivery_date;
        trendMap[bk] = trendMap[bk] || { bucket: bk, services: 0, revenue: 0, profit: 0 };
        trendMap[bk].services++; trendMap[bk].revenue += b.total_amount; trendMap[bk].profit += (b.total_amount - b.total_cost);
        (b.payments || []).forEach((pm) => {
          payMap[pm.mode] = payMap[pm.mode] || { mode: pm.mode, tx_count: 0, total_amount: 0 };
          payMap[pm.mode].tx_count++; payMap[pm.mode].total_amount += pm.amount;
        });
        b.items.forEach((it) => {
          catMap[it.category] = catMap[it.category] || { category: it.category, bill_ids: new Set(), qty_sold: 0, sales_amount: 0, cost_amount: 0, profit_amount: 0 };
          catMap[it.category].bill_ids.add(b.id);
          catMap[it.category].qty_sold += Number(it.qty);
          catMap[it.category].sales_amount += it.amount;
          catMap[it.category].cost_amount += it.unit_cost * it.qty;
          catMap[it.category].profit_amount += (it.amount - it.unit_cost * it.qty);
          if (it.category === 'Engine Oil') {
            const br = it.brand || 'Other';
            oilMap[br] = oilMap[br] || { brand: br, qty_sold: 0, sales_amount: 0, profit_amount: 0 };
            oilMap[br].qty_sold += Number(it.qty); oilMap[br].sales_amount += it.amount; oilMap[br].profit_amount += (it.amount - it.unit_cost * it.qty);
          }
          if (it.category === 'Spare Part') {
            partMap[it.particulars] = partMap[it.particulars] || { particulars: it.particulars, brand: it.brand || '-', qty_sold: 0, sales_amount: 0, profit_amount: 0 };
            partMap[it.particulars].qty_sold += Number(it.qty); partMap[it.particulars].sales_amount += it.amount; partMap[it.particulars].profit_amount += (it.amount - it.unit_cost * it.qty);
          }
        });
      });

      const activeJobs = db.jobs.filter((j) => j.status !== 'Delivered').map((j) => ({ ...j, is_overdue: j.expected_delivery < TODAY }));
      const uCars = db.usedCars || [];
      const usedCarSummary = {
        available: uCars.filter((c) => c.status === 'Available').length,
        reserved: uCars.filter((c) => c.status === 'Reserved').length,
        sold: uCars.filter((c) => c.status === 'Sold').length,
        sold_profit: uCars.filter((c) => c.status === 'Sold').reduce((s, c) => s + (Number(c.sold_price || 0) - Number(c.purchase_price || 0) - Number(c.repair_cost || 0)), 0),
      };
      return jsonRes(200, {
        period, fromDate: from,
        kpis: {
          service_count: filtered.length, revenue, cost, profit, salary_total, net_profit: profit - salary_total,
          margin_pct: revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0,
          collected, pending, oil_qty: Object.values(oilMap).reduce((a, o) => a + o.qty_sold, 0),
          total_customers: db.customers.length, pending_prints: db.printJobs.filter((j) => j.status === 'pending').length,
        },
        periodSummary,
        categoryBreakdown: Object.values(catMap).map(({ bill_ids, ...r }) => ({ ...r, bill_count: bill_ids.size })).sort((a, b) => b.sales_amount - a.sales_amount),
        oilByBrand: Object.values(oilMap).sort((a, b) => b.qty_sold - a.qty_sold),
        topSpareParts: Object.values(partMap).sort((a, b) => b.sales_amount - a.sales_amount).slice(0, 8),
        paymentModes: Object.values(payMap).sort((a, b) => b.total_amount - a.total_amount),
        pendingBills: db.bills.filter((b) => b.total_amount > b.paid_amount).map((b) => ({ ...b, balance: b.total_amount - b.paid_amount })),
        activeJobs,
        jobCounts: { active: activeJobs.length, overdue: activeJobs.filter((j) => j.is_overdue).length, parts_pending: activeJobs.filter((j) => j.status === 'Parts Pending').length, ready: activeJobs.filter((j) => j.status === 'Ready for Delivery').length },
        usedCarSummary,
        trend: Object.values(trendMap).sort((a, b) => a.bucket.localeCompare(b.bucket)),
        lowStock: db.stock.filter((s) => s.category !== 'Labour' && s.qty <= s.min_qty),
        recentBills: db.bills.slice().sort((a, b) => b.delivery_date.localeCompare(a.delivery_date) || b.id - a.id).slice(0, 8).map((b) => stripCostBill(b, true)),
      });
    }

    // Service Jobs
    if (p === '/api/jobs' && method === 'GET') {
      const st = u.searchParams.get('status') || '';
      let rows = db.jobs.map((j) => ({ ...j, is_overdue: j.status !== 'Delivered' && j.expected_delivery < TODAY }));
      if (st === 'active') rows = rows.filter((j) => j.status !== 'Delivered');
      else if (st) rows = rows.filter((j) => j.status === st);
      return jsonRes(200, { jobs: rows });
    }
    if (p === '/api/jobs' && method === 'POST') {
      const job = { id: Date.now(), ...body, vehicle_no: String(body.vehicle_no || '').toUpperCase(), vehicle_name: String(body.vehicle_name || '').toUpperCase(), customer_name: String(body.customer_name || '').toUpperCase(), status: body.status || 'Received', received_date: body.received_date || TODAY, expected_delivery: body.expected_delivery || TODAY };
      db.jobs.unshift(job); saveDb(db);
      return jsonRes(201, { job: { ...job, is_overdue: job.status !== 'Delivered' && job.expected_delivery < TODAY } });
    }
    const jm = p.match(/^\/api\/jobs\/(\d+)$/);
    if (jm && method === 'PUT') {
      const idx = db.jobs.findIndex((j) => j.id === Number(jm[1]));
      if (idx === -1) return jsonRes(404, { error: 'Not found' });
      db.jobs[idx] = { ...db.jobs[idx], ...body, ...(body.vehicle_no ? { vehicle_no: body.vehicle_no.toUpperCase() } : {}), ...(body.vehicle_name ? { vehicle_name: body.vehicle_name.toUpperCase() } : {}) };
      saveDb(db);
      const j = db.jobs[idx];
      return jsonRes(200, { job: { ...j, is_overdue: j.status !== 'Delivered' && j.expected_delivery < TODAY } });
    }
    if (jm && method === 'DELETE') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      db.jobs = db.jobs.filter((j) => j.id !== Number(jm[1])); saveDb(db);
      return jsonRes(200, { ok: true });
    }

    // Templates
    if (p === '/api/templates' && method === 'GET') {
      const byN = new Map(db.stock.map((s) => [s.item_name.toUpperCase(), s]));
      return jsonRes(200, {
        templates: db.templates.map((t) => ({
          ...t,
          items: t.items.map((it) => {
            const m = byN.get(String(it.particulars || '').toUpperCase());
            return { stock_item_id: m?.id || null, particulars: String(it.particulars || '').toUpperCase(), category: m?.category || 'Spare Part', brand: m?.brand || '', qty: Number(it.qty || 1), unit_price: m?.sell_price || 0 };
          }),
        })),
      });
    }
    if (p === '/api/templates' && method === 'POST') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const id = Date.now();
      db.templates.push({ id, name: body.name, description: body.description || '', items: body.items || [] });
      saveDb(db);
      return jsonRes(201, { id });
    }
    const tm = p.match(/^\/api\/templates\/(\d+)$/);
    if (tm && method === 'PUT') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const t = db.templates.find((x) => x.id === Number(tm[1]));
      if (t) { t.name = body.name; t.description = body.description || ''; t.items = body.items || []; saveDb(db); }
      return jsonRes(200, { ok: true });
    }
    if (tm && method === 'DELETE') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      db.templates = db.templates.filter((x) => x.id !== Number(tm[1])); saveDb(db);
      return jsonRes(200, { ok: true });
    }

    // Customers
    if (p === '/api/customers' && method === 'GET') {
      const q = (u.searchParams.get('q') || '').toLowerCase();
      const rows = q ? db.customers.filter((c) => JSON.stringify(c).toLowerCase().includes(q)) : db.customers;
      return jsonRes(200, { customers: rows });
    }
    if (p === '/api/customers' && method === 'POST') {
      const c = { id: Date.now(), cust_code: String(db.settings.next_cust_code++), name: String(body.name || '').toUpperCase(), mobile: body.mobile || '', address: String(body.address || '').toUpperCase(), vehicle_no: String(body.vehicle_no || '').toUpperCase(), vehicle_name: String(body.vehicle_name || '').toUpperCase(), last_kms: Number(body.last_kms || 0) };
      db.customers.unshift(c); saveDb(db);
      return jsonRes(201, { customer: c });
    }
    const chm = p.match(/^\/api\/customers\/(\d+)\/history$/);
    if (chm && method === 'GET') {
      const cust = db.customers.find((c) => c.id === Number(chm[1]));
      const history = db.bills.filter((b) => b.customer_id === cust.id || b.vehicle_no === cust.vehicle_no);
      return jsonRes(200, { customer: cust, history });
    }
    const cm = p.match(/^\/api\/customers\/(\d+)$/);
    if (cm && method === 'PUT') {
      const c = db.customers.find((x) => x.id === Number(cm[1]));
      if (c) Object.assign(c, body, { name: String(body.name || c.name).toUpperCase(), vehicle_no: String(body.vehicle_no || c.vehicle_no).toUpperCase(), vehicle_name: String(body.vehicle_name || c.vehicle_name).toUpperCase() });
      saveDb(db);
      return jsonRes(200, { customer: c });
    }

    // History
    if (p === '/api/history' && method === 'GET') {
      const q = (u.searchParams.get('q') || '').toLowerCase();
      const rows = q ? db.bills.filter((b) => `${b.vehicle_no} ${b.customer_name} ${b.mobile} ${b.invoice_no}`.toLowerCase().includes(q)) : db.bills;
      return jsonRes(200, { records: rows.map((b) => stripCostBill(b, isOwner)) });
    }

    // Stock
    if (p === '/api/stock' && method === 'GET') {
      const q = (u.searchParams.get('q') || '').toLowerCase();
      const cat = u.searchParams.get('category') || '';
      let rows = db.stock;
      if (q) rows = rows.filter((s) => `${s.item_name} ${s.brand} ${s.category}`.toLowerCase().includes(q));
      if (cat) rows = rows.filter((s) => s.category === cat);
      return jsonRes(200, { items: isOwner ? rows : rows.map(({ cost_price, ...rest }) => rest) });
    }
    if (p === '/api/stock' && method === 'POST') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const item = { id: Date.now(), ...body, item_name: String(body.item_name || '').toUpperCase(), qty: Number(body.qty || 0), min_qty: Number(body.min_qty || 3), cost_price: Number(body.cost_price || 0), sell_price: Number(body.sell_price || 0) };
      db.stock.push(item); saveDb(db);
      return jsonRes(201, { item });
    }
    const sm = p.match(/^\/api\/stock\/(\d+)$/);
    if (sm && method === 'PUT') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const item = db.stock.find((s) => s.id === Number(sm[1]));
      if (item) Object.assign(item, body, { item_name: String(body.item_name || item.item_name).toUpperCase(), qty: Number(body.qty), min_qty: Number(body.min_qty), cost_price: Number(body.cost_price), sell_price: Number(body.sell_price) });
      saveDb(db);
      return jsonRes(200, { item });
    }

    // Bills
    if (p === '/api/bills' && method === 'GET') {
      const q = (u.searchParams.get('q') || '').toLowerCase();
      const rows = (q ? db.bills.filter((b) => `${b.invoice_no} ${b.customer_name} ${b.vehicle_no} ${b.mobile}`.toLowerCase().includes(q)) : db.bills)
        .slice().sort((a, b) => b.delivery_date.localeCompare(a.delivery_date) || b.id - a.id);
      return jsonRes(200, { bills: rows.map((b) => stripCostBill(b, isOwner)) });
    }
    if (p === '/api/bills' && method === 'POST') {
      const id = Date.now();
      const seq = db.settings.next_invoice_seq++;
      const d = body.delivery_date || TODAY;
      const items = (body.items || []).map((it, idx) => {
        const s = db.stock.find((x) => x.item_name.toUpperCase() === String(it.particulars || '').toUpperCase());
        const qty = Number(it.qty || 1), unit_price = Number(it.unit_price || 0);
        if (s && s.category !== 'Labour') s.qty = Math.max(0, s.qty - qty);
        return { id: id + idx, stock_item_id: s?.id || null, particulars: String(it.particulars || '').toUpperCase(), category: s?.category || 'Spare Part', brand: s?.brand || '', qty, unit_price, unit_cost: s?.cost_price || 0, amount: qty * unit_price };
      });
      const total_amount = items.reduce((a, i) => a + i.amount, 0);
      const total_cost = items.reduce((a, i) => a + i.unit_cost * i.qty, 0);
      const st = body.payment_status || 'Paid';
      const paid_amount = st === 'Paid' ? total_amount : st === 'Pending' ? 0 : Math.min(total_amount, Number(body.paid_amount || 0));
      const bill = {
        id, invoice_no: d.replace(/-/g, '') + seq, customer_id: body.customer_id || null,
        customer_name: String(body.customer_name || '').toUpperCase(), address: String(body.address || '').toUpperCase(),
        mobile: body.mobile || '', vehicle_no: String(body.vehicle_no || '').toUpperCase(), vehicle_name: String(body.vehicle_name || '').toUpperCase(),
        kms: Number(body.kms || 0), delivery_date: d, notes: body.notes || '', total_amount, total_cost,
        paid_amount, payment_status: st, payment_mode: body.payment_mode || 'Cash', items,
        payments: paid_amount > 0 ? [{ id: id + 99, amount: paid_amount, mode: body.payment_mode || 'Cash', paid_on: d, reference: '' }] : [],
      };
      db.bills.unshift(bill);
      if (body.quotation_id) {
        const q = db.quotations.find((x) => x.id === Number(body.quotation_id));
        if (q) q.status = 'Converted';
      }
      saveDb(db);
      return jsonRes(201, { bill: stripCostBill(bill, isOwner) });
    }
    const bpm = p.match(/^\/api\/bills\/(\d+)\/payments$/);
    if (bpm && method === 'POST') {
      const b = db.bills.find((x) => x.id === Number(bpm[1]));
      if (!b) return jsonRes(404, { error: 'Not found' });
      const amt = Number(body.amount || 0);
      b.payments.push({ id: Date.now(), amount: amt, mode: body.mode || 'Cash', paid_on: TODAY, reference: body.reference || '' });
      b.paid_amount = Math.min(b.total_amount, b.paid_amount + amt);
      b.payment_status = b.paid_amount >= b.total_amount ? 'Paid' : b.paid_amount > 0 ? 'Partial' : 'Pending';
      saveDb(db);
      return jsonRes(200, { bill: stripCostBill(b, isOwner) });
    }
    const bm = p.match(/^\/api\/bills\/(\d+)$/);
    if (bm && method === 'GET') {
      const b = db.bills.find((x) => x.id === Number(bm[1]));
      return b ? jsonRes(200, { bill: stripCostBill(b, isOwner) }) : jsonRes(404, { error: 'Not found' });
    }
    if (bm && method === 'PUT') {
      const b = db.bills.find((x) => x.id === Number(bm[1]));
      if (!b) return jsonRes(404, { error: 'Not found' });
      const items = (body.items || []).map((it, idx) => {
        const s = db.stock.find((x) => x.item_name.toUpperCase() === String(it.particulars || '').toUpperCase());
        const qty = Number(it.qty || 1), unit_price = Number(it.unit_price || 0);
        return { id: Date.now() + idx, stock_item_id: s?.id || null, particulars: String(it.particulars || '').toUpperCase(), category: s?.category || 'Spare Part', brand: s?.brand || '', qty, unit_price, unit_cost: s?.cost_price || 0, amount: qty * unit_price };
      });
      Object.assign(b, {
        customer_name: String(body.customer_name || b.customer_name).toUpperCase(),
        vehicle_no: String(body.vehicle_no || b.vehicle_no).toUpperCase(),
        vehicle_name: String(body.vehicle_name || b.vehicle_name).toUpperCase(),
        items,
        total_amount: items.reduce((a, i) => a + i.amount, 0),
        total_cost: items.reduce((a, i) => a + i.unit_cost * i.qty, 0),
      });
      b.payment_status = b.paid_amount >= b.total_amount ? 'Paid' : b.paid_amount > 0 ? 'Partial' : 'Pending';
      saveDb(db);
      return jsonRes(200, { bill: stripCostBill(b, isOwner) });
    }

    // Quotations
    if (p === '/api/quotations' && method === 'GET') return jsonRes(200, { quotations: db.quotations });
    if (p === '/api/quotations' && method === 'POST') {
      const items = (body.items || []).map((it) => ({ ...it, particulars: String(it.particulars || '').toUpperCase(), amount: Number(it.qty || 1) * Number(it.unit_price || 0) }));
      const q = { id: Date.now(), quote_no: 'QT-2026-' + String(Math.floor(200 + Math.random() * 799)), customer_name: String(body.customer_name || '').toUpperCase(), address: String(body.address || '').toUpperCase(), mobile: body.mobile || '', vehicle_no: String(body.vehicle_no || '').toUpperCase(), vehicle_name: String(body.vehicle_name || '').toUpperCase(), kms: Number(body.kms || 0), quote_date: body.quote_date || TODAY, notes: body.notes || '', total_amount: items.reduce((a, i) => a + i.amount, 0), status: 'Open', items };
      db.quotations.unshift(q); saveDb(db);
      return jsonRes(201, { quotation: q });
    }

    // Pre-Owned Cars
    if (p === '/api/used-cars' && method === 'GET') {
      db.usedCars = db.usedCars || [];
      const st = u.searchParams.get('status') || '';
      const rows = st && st !== 'all' ? db.usedCars.filter((c) => c.status === st) : db.usedCars;
      const cars = isOwner
        ? rows.map((c) => { const total_cost = Number(c.purchase_price || 0) + Number(c.repair_cost || 0); return { ...c, total_cost, profit: c.status === 'Sold' ? Number(c.sold_price || 0) - total_cost : 0 }; })
        : rows.map(({ purchase_price, repair_cost, seller_name, seller_mobile, ...rest }) => rest);
      return jsonRes(200, { cars });
    }
    if (p === '/api/used-cars' && method === 'POST') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      db.usedCars = db.usedCars || [];
      const car = { id: Date.now(), ...body, vehicle_no: String(body.vehicle_no || '').toUpperCase(), make_model: String(body.make_model || '').toUpperCase(), color: String(body.color || '').toUpperCase(), purchase_price: Number(body.purchase_price || 0), repair_cost: Number(body.repair_cost || 0), expected_price: Number(body.expected_price || 0), sold_price: Number(body.sold_price || 0), status: body.status || 'Available' };
      db.usedCars.unshift(car); saveDb(db);
      return jsonRes(201, { car });
    }
    const ucm = p.match(/^\/api\/used-cars\/(\d+)$/);
    if (ucm && method === 'PUT') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const idx = (db.usedCars || []).findIndex((c) => c.id === Number(ucm[1]));
      if (idx === -1) return jsonRes(404, { error: 'Not found' });
      db.usedCars[idx] = { ...db.usedCars[idx], ...body, vehicle_no: String(body.vehicle_no || db.usedCars[idx].vehicle_no).toUpperCase(), make_model: String(body.make_model || db.usedCars[idx].make_model).toUpperCase(), purchase_price: Number(body.purchase_price ?? db.usedCars[idx].purchase_price), repair_cost: Number(body.repair_cost ?? db.usedCars[idx].repair_cost), expected_price: Number(body.expected_price ?? db.usedCars[idx].expected_price), sold_price: Number(body.sold_price ?? db.usedCars[idx].sold_price) };
      saveDb(db);
      return jsonRes(200, { car: db.usedCars[idx] });
    }
    if (ucm && method === 'DELETE') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      db.usedCars = (db.usedCars || []).filter((c) => c.id !== Number(ucm[1])); saveDb(db);
      return jsonRes(200, { ok: true });
    }

    // Salaries (Owner only)
    if (p === '/api/salaries' && method === 'GET') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const mo = u.searchParams.get('month') || '';
      const cy = u.searchParams.get('pay_cycle') || '';
      let rows = db.salaries;
      if (mo) rows = rows.filter((s) => s.payment_date.startsWith(mo));
      if (cy) rows = rows.filter((s) => s.pay_cycle === cy);
      return jsonRes(200, { salaries: rows, total: rows.reduce((a, s) => a + Number(s.amount), 0) });
    }
    if (p === '/api/salaries' && method === 'POST') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const s = { id: Date.now(), ...body, amount: Number(body.amount || 0), payment_date: body.payment_date || TODAY };
      db.salaries.unshift(s); saveDb(db);
      return jsonRes(201, { salary: s });
    }
    const salm = p.match(/^\/api\/salaries\/(\d+)$/);
    if (salm && method === 'DELETE') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      db.salaries = db.salaries.filter((s) => s.id !== Number(salm[1])); saveDb(db);
      return jsonRes(200, { ok: true });
    }

    // Print queue
    if (p === '/api/print-jobs' && method === 'GET') return jsonRes(200, { jobs: db.printJobs });
    if (p === '/api/print-jobs' && method === 'POST') {
      const b = db.bills.find((x) => x.id === Number(body.bill_id));
      const job = { id: db.printJobs.length + 1, bill_id: b.id, invoice_no: b.invoice_no, requested_by: user.full_name, status: 'pending', created_at: new Date().toLocaleString() };
      db.printJobs.unshift(job); saveDb(db);
      return jsonRes(201, { job });
    }

    // Reports
    if (p.startsWith('/api/reports/')) {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      const type = p.split('/').pop();
      let headers = [], rows = [];
      if (type === 'service-history') {
        headers = ['Invoice No', 'Date', 'Customer', 'Vehicle No', 'Total', 'Paid', 'Status'];
        rows = db.bills.map((b) => [b.invoice_no, b.delivery_date, b.customer_name, b.vehicle_no, b.total_amount, b.paid_amount, b.payment_status]);
      } else if (type === 'salaries') {
        headers = ['Date', 'Name', 'Cycle', 'Type', 'Amount', 'Mode'];
        rows = db.salaries.map((s) => [s.payment_date, s.staff_name, s.pay_cycle, s.payment_type, s.amount, s.mode]);
      } else if (type === 'inventory') {
        headers = ['Item', 'Category', 'Brand', 'Qty', 'Cost', 'Sell Price'];
        rows = db.stock.map((s) => [s.item_name, s.category, s.brand, s.qty, s.cost_price, s.sell_price]);
      } else {
        headers = ['Date', 'Invoice', 'Customer', 'Amount'];
        rows = db.bills.map((b) => [b.delivery_date, b.invoice_no, b.customer_name, b.total_amount]);
      }
      return jsonRes(200, { headers, rows });
    }

    // Settings & Users
    if (p === '/api/settings' && method === 'GET') return isOwner ? jsonRes(200, { settings: db.settings }) : jsonRes(403, { error: 'Owner only' });
    if (p === '/api/settings' && method === 'PUT') {
      if (!isOwner) return jsonRes(403, { error: 'Owner only' });
      Object.assign(db.settings, body); saveDb(db);
      return jsonRes(200, { settings: db.settings });
    }
    if (p === '/api/users' && method === 'GET') return isOwner ? jsonRes(200, { users: db.users.map(({ password, ...u }) => u) }) : jsonRes(403, { error: 'Owner only' });

    return jsonRes(200, { ok: true });
  };
})();
