'use strict';

const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'sudha.db');
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(__dirname, 'backups');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });

let db;

function getDb() {
  if (!db) {
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA busy_timeout = 5000;');
  }
  return db;
}

function hashPassword(password, existingSalt = null) {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createToken() {
  return crypto.randomBytes(32).toString('hex');
}

function formatDateYmd(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateInvoiceNo(dateStr) {
  const database = getDb();
  const cleanDate = (dateStr || formatDateYmd()).replace(/-/g, '');
  const settingRow = database
    .prepare("SELECT value FROM settings WHERE key = 'next_invoice_seq'")
    .get();
  const seq = settingRow ? Number(settingRow.value) : 2591;
  database
    .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('next_invoice_seq', ?)")
    .run(String(seq + 1));
  return `${cleanDate}${seq}`;
}

function createSchema() {
  const database = getDb();
  database.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('owner', 'engineer')),
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cust_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      mobile TEXT DEFAULT '',
      address TEXT DEFAULT '',
      vehicle_no TEXT DEFAULT '',
      vehicle_name TEXT DEFAULT '',
      last_kms INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_customers_vehicle ON customers(vehicle_no);
    CREATE INDEX IF NOT EXISTS idx_customers_mobile ON customers(mobile);
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);

    CREATE TABLE IF NOT EXISTS stock_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL DEFAULT 'Spare Part',
      brand TEXT DEFAULT '',
      unit TEXT NOT NULL DEFAULT 'Nos',
      qty INTEGER NOT NULL DEFAULT 0,
      min_qty INTEGER NOT NULL DEFAULT 3,
      cost_price REAL NOT NULL DEFAULT 0,
      sell_price REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_stock_category ON stock_items(category);
    CREATE INDEX IF NOT EXISTS idx_stock_brand ON stock_items(brand);

    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      address TEXT DEFAULT '',
      mobile TEXT DEFAULT '',
      vehicle_no TEXT NOT NULL,
      vehicle_name TEXT DEFAULT '',
      kms INTEGER DEFAULT 0,
      delivery_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      total_amount REAL NOT NULL DEFAULT 0,
      total_cost REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'Paid' CHECK (payment_status IN ('Paid', 'Partial', 'Pending')),
      payment_mode TEXT NOT NULL DEFAULT 'Cash',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bills_date ON bills(delivery_date);
    CREATE INDEX IF NOT EXISTS idx_bills_vehicle ON bills(vehicle_no);
    CREATE INDEX IF NOT EXISTS idx_bills_customer ON bills(customer_id);

    CREATE TABLE IF NOT EXISTS bill_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_id INTEGER NOT NULL,
      stock_item_id INTEGER,
      particulars TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Spare Part',
      brand TEXT DEFAULT '',
      qty REAL NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL DEFAULT 0,
      unit_cost REAL NOT NULL DEFAULT 0,
      amount REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
      FOREIGN KEY (stock_item_id) REFERENCES stock_items(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bill_items_bill ON bill_items(bill_id);
    CREATE INDEX IF NOT EXISTS idx_bill_items_category ON bill_items(category);

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      mode TEXT NOT NULL DEFAULT 'Cash',
      paid_on TEXT NOT NULL,
      reference TEXT DEFAULT '',
      received_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
      FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(paid_on);

    CREATE TABLE IF NOT EXISTS quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_no TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      address TEXT DEFAULT '',
      mobile TEXT DEFAULT '',
      vehicle_no TEXT DEFAULT '',
      vehicle_name TEXT DEFAULT '',
      kms INTEGER DEFAULT 0,
      quote_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      total_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Converted', 'Cancelled')),
      converted_bill_id INTEGER,
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS quotation_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_id INTEGER NOT NULL,
      stock_item_id INTEGER,
      particulars TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Spare Part',
      brand TEXT DEFAULT '',
      qty REAL NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL DEFAULT 0,
      amount REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS print_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_id INTEGER NOT NULL,
      invoice_no TEXT NOT NULL,
      requested_by TEXT DEFAULT '',
      printer_target TEXT DEFAULT 'Office Default Printer',
      copies INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'printing', 'printed', 'failed')),
      error_message TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_print_jobs_status ON print_jobs(status);

    CREATE TABLE IF NOT EXISTS service_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      items_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS staff_salaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Service Technician',
      pay_cycle TEXT NOT NULL DEFAULT 'Monthly' CHECK (pay_cycle IN ('Daily', 'Weekly', 'Monthly')),
      payment_type TEXT NOT NULL DEFAULT 'Salary' CHECK (payment_type IN ('Salary', 'Advance', 'Bonus')),
      amount REAL NOT NULL,
      mode TEXT NOT NULL DEFAULT 'Cash',
      payment_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_salaries_date ON staff_salaries(payment_date);

    CREATE TABLE IF NOT EXISTS service_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_no TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      mobile TEXT DEFAULT '',
      vehicle_name TEXT DEFAULT '',
      kms INTEGER DEFAULT 0,
      work_summary TEXT DEFAULT '',
      received_date TEXT NOT NULL,
      expected_delivery TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Received' CHECK (status IN ('Received', 'In Progress', 'Parts Pending', 'Ready for Delivery', 'Delivered')),
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_service_jobs_status ON service_jobs(status);

    CREATE TABLE IF NOT EXISTS used_cars (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_no TEXT UNIQUE NOT NULL,
      make_model TEXT NOT NULL,
      year INTEGER NOT NULL DEFAULT 2020,
      fuel_type TEXT NOT NULL DEFAULT 'Petrol',
      transmission TEXT NOT NULL DEFAULT 'Manual',
      kms INTEGER NOT NULL DEFAULT 0,
      owner_count TEXT NOT NULL DEFAULT '1st Owner',
      color TEXT DEFAULT '',
      purchase_price REAL NOT NULL DEFAULT 0,
      repair_cost REAL NOT NULL DEFAULT 0,
      expected_price REAL NOT NULL DEFAULT 0,
      sold_price REAL NOT NULL DEFAULT 0,
      purchase_date TEXT NOT NULL DEFAULT (date('now', 'localtime')),
      sold_date TEXT DEFAULT '',
      seller_name TEXT DEFAULT '',
      seller_mobile TEXT DEFAULT '',
      buyer_name TEXT DEFAULT '',
      buyer_mobile TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Reserved', 'Sold')),
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE INDEX IF NOT EXISTS idx_used_cars_status ON used_cars(status);
  `);

  // Safe migration for existing DBs created before pay_cycle / kms were added
  const salCols = database.prepare("PRAGMA table_info(staff_salaries)").all().map((c) => c.name);
  if (!salCols.includes('pay_cycle')) {
    database.exec("ALTER TABLE staff_salaries ADD COLUMN pay_cycle TEXT NOT NULL DEFAULT 'Monthly';");
  }
  const jobCols = database.prepare("PRAGMA table_info(service_jobs)").all().map((c) => c.name);
  if (!jobCols.includes('kms')) {
    database.exec("ALTER TABLE service_jobs ADD COLUMN kms INTEGER DEFAULT 0;");
  }
}

function seedSettings() {
  const database = getDb();
  const defaults = {
    shop_name: 'SUDHA AUTOMOBILE SERVICES',
    proprietor: 'K.TAMIL SELVAN',
    contact_no: '73588 55008',
    address_line1: 'Dhrowbathy Amman Kovil St(Near Lic Colony)',
    address_line2: 'Kagithapattari,Vellore-12',
    bill_title: 'BILLING',
    next_invoice_seq: '2591',
    next_cust_code: '1275',
    print_agent_key: process.env.PRINT_AGENT_KEY || 'SUDHA-OFFICE-PRINT-2026',
  };
  const stmt = database.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    stmt.run(k, v);
  }
}

function seedUsers() {
  const database = getDb();
  const count = database.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count > 0) return;

  const insert = database.prepare(
    'INSERT INTO users (username, full_name, role, password_hash, active) VALUES (?, ?, ?, ?, 1)'
  );
  insert.run('owner', 'K. Tamil Selvan', 'owner', hashPassword('owner123'));
  insert.run('engineer', 'Suresh Kumar (Engineer)', 'engineer', hashPassword('eng123'));
}

function seedSampleData() {
  const database = getDb();
  const custCount = database.prepare('SELECT COUNT(*) AS c FROM customers').get().c;
  if (custCount > 0) return;

  // Seed Stock Items (including Oil Brands + Spare Parts + Labour)
  const stockInsert = database.prepare(`
    INSERT INTO stock_items (item_name, category, brand, unit, qty, min_qty, cost_price, sell_price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const stockRows = [
    ['ENGINE OIL - CASTROL GTX 5W-30', 'Engine Oil', 'Castrol', 'Ltr', 18, 5, 1650, 2100],
    ['ENGINE OIL - MOBIL SUPER 3000', 'Engine Oil', 'Mobil', 'Ltr', 14, 5, 1950, 2550],
    ['ENGINE OIL - SHELL HELIX HX7', 'Engine Oil', 'Shell', 'Ltr', 11, 4, 1780, 2350],
    ['ENGINE OIL - SERVO FUTURA', 'Engine Oil', 'Servo', 'Ltr', 9, 4, 1280, 1750],
    ['ENGINE OIL - MOTUL 5100', 'Engine Oil', 'Motul', 'Ltr', 7, 3, 1880, 2450],
    ['ENGINE OIL - VALVOLINE ALL CLIMATE', 'Engine Oil', 'Valvoline', 'Ltr', 3, 4, 1450, 1950],
    ['ENGINE OIL', 'Engine Oil', 'Castrol', 'Can', 16, 4, 1580, 2100],
    ['OIL FILTER', 'Spare Part', 'Bosch', 'Nos', 24, 6, 260, 450],
    ['AIR FILTER', 'Spare Part', 'Purolator', 'Nos', 18, 5, 340, 600],
    ['AC FILTER', 'Spare Part', 'Purolator', 'Nos', 15, 4, 290, 550],
    ['FUEL FILTER', 'Spare Part', 'Bosch', 'Nos', 10, 4, 520, 850],
    ['LINK ROD', 'Spare Part', 'TRW', 'Nos', 8, 2, 420, 700],
    ['REAR SHOCK ABSORBER', 'Spare Part', 'Gabriel', 'Nos', 6, 2, 1380, 1950],
    ['FRONT SHOCK ABSORBER', 'Spare Part', 'Gabriel', 'Nos', 4, 2, 3150, 4350],
    ['BELT', 'Spare Part', 'Gates', 'Nos', 10, 3, 480, 800],
    ['COOLANT', 'Coolant', 'Golden Cruiser', 'Ltr', 22, 6, 210, 350],
    ['BRAKE PAD FRONT', 'Spare Part', 'TVS Girling', 'Set', 7, 3, 980, 1450],
    ['CLUTCH PLATE SET', 'Spare Part', 'Valeo', 'Set', 2, 2, 2850, 3900],
    ['WIPER BLADE', 'Spare Part', 'Bosch', 'Pair', 12, 4, 310, 550],
    ['WHEEL ALIGNMENT', 'Labour', 'In-House', 'Job', 999, 0, 100, 600],
    ['SERVICE LABOUR', 'Labour', 'In-House', 'Job', 999, 0, 450, 2800],
    ['WASHING', 'Labour', 'In-House', 'Job', 999, 0, 120, 500],
    ['GENERAL CHECKUP', 'Labour', 'In-House', 'Job', 999, 0, 100, 400],
    ['AC GAS REFILL', 'Labour', 'In-House', 'Job', 999, 0, 750, 1600],
  ];

  const stockMap = {};
  for (const r of stockRows) {
    const info = stockInsert.run(...r);
    stockMap[r[0]] = { id: Number(info.lastInsertRowid), category: r[1], brand: r[2], cost: r[6], price: r[7] };
  }

  // Seed Customers (including real entries visible in the legacy photo)
  const custInsert = database.prepare(`
    INSERT INTO customers (cust_code, name, mobile, address, vehicle_no, vehicle_name, last_kms)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const customers = [
    ['1265', 'RAVI', '9994984444', 'VELLORE', 'TN21AL5764', 'Hyundai i20', 58464],
    ['1264', 'SUREN', '6381868650', 'VELLORE', 'TN23CE4421', 'Maruti Swift', 42150],
    ['1263', 'RAVI KRISHNAN', '9447979319', 'KATPADI', 'TN23BK1190', 'Honda City', 68900],
    ['1262', 'SANTHOSH', '8939239555', 'VELLORE', 'TN23DM3382', 'Toyota Innova', 95400],
    ['1261', 'FOCUS CARS', '8012749877', 'VELLORE', 'TN23AP7788', 'Maruti Dzire', 74200],
    ['1260', 'VINISTON', '9790628840', 'SATHUVACHARI', 'TN23CL9012', 'Hyundai Creta', 38500],
    ['1259', 'KARTHIK', '9840112233', 'THORAPADI', 'TN23BZ5501', 'Tata Nexon', 29800],
    ['1258', 'PRABHU', '9443225566', 'BAGAYAM', 'TN23AA4099', 'Maruti Ertiga', 81300],
    ['1257', 'MEENA DEVI', '9894778899', 'VELLORE', 'TN23CK1245', 'Honda Amaze', 31200],
    ['1256', 'ARUNKUMAR', '9789001122', 'ARCOT', 'TN23DT6677', 'Hyundai Venue', 24600],
  ];

  const custMap = {};
  for (const c of customers) {
    const info = custInsert.run(...c);
    custMap[c[0]] = { id: Number(info.lastInsertRowid), code: c[0], name: c[1], mobile: c[2], address: c[3], vehicle_no: c[4], vehicle_name: c[5], last_kms: c[6] };
  }

  const ownerId = database.prepare("SELECT id FROM users WHERE username = 'owner'").get().id;
  const engId = database.prepare("SELECT id FROM users WHERE username = 'engineer'").get().id;

  const billInsert = database.prepare(`
    INSERT INTO bills (
      invoice_no, customer_id, customer_name, address, mobile, vehicle_no, vehicle_name,
      kms, delivery_date, notes, total_amount, total_cost, paid_amount, payment_status,
      payment_mode, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const itemInsert = database.prepare(`
    INSERT INTO bill_items (
      bill_id, stock_item_id, particulars, category, brand, qty, unit_price, unit_cost, amount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const payInsert = database.prepare(`
    INSERT INTO payments (bill_id, amount, mode, paid_on, reference, received_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  function addSeedBill({ invoice_no, custCode, date, kms, notes = '', status = 'Paid', mode = 'Cash', paidRatio = 1, by = ownerId, items }) {
    const c = custMap[custCode];
    let total = 0;
    let cost = 0;
    for (const [name, qty, customPrice] of items) {
      const s = stockMap[name];
      const price = customPrice != null ? customPrice : s.price;
      total += price * qty;
      cost += s.cost * qty;
    }
    const paid = Math.round(total * paidRatio);
    const info = billInsert.run(
      invoice_no, c.id, c.name, c.address, c.mobile, c.vehicle_no, c.vehicle_name,
      kms, date, notes, total, cost, paid, status, mode, by
    );
    const billId = Number(info.lastInsertRowid);
    for (const [name, qty, customPrice] of items) {
      const s = stockMap[name];
      const price = customPrice != null ? customPrice : s.price;
      itemInsert.run(billId, s.id, name, s.category, s.brand, qty, price, s.cost, price * qty);
    }
    if (paid > 0) {
      payInsert.run(billId, paid, mode, date, mode === 'UPI' ? `UPI-${invoice_no.slice(-4)}` : '', by);
    }
  }

  // Exact bill from the WhatsApp photo (29-Dec-2026, RAVI, TN21AL5764, ₹21,800.00)
  addSeedBill({
    invoice_no: '202612292590',
    custCode: '1265',
    date: '2026-12-29',
    kms: 58464,
    mode: 'UPI',
    status: 'Paid',
    items: [
      ['ENGINE OIL', 1, 2100],
      ['OIL FILTER', 1, 450],
      ['AIR FILTER', 1, 600],
      ['LINK ROD', 1, 700],
      ['REAR SHOCK ABSORBER', 2, 1950],
      ['BELT', 1, 800],
      ['AC FILTER', 1, 550],
      ['COOLANT', 2, 350],
      ['FRONT SHOCK ABSORBER', 2, 4350],
      ['SERVICE LABOUR', 1, 2800],
      ['WASHING', 1, 500],
    ],
  });

  // Recent bills (Weekly / Monthly / Yearly spread across 2025 & 2026)
  const historySeeds = [
    { invoice_no: '202612282589', custCode: '1264', date: '2026-12-28', kms: 42150, mode: 'Cash', by: engId, items: [['ENGINE OIL - MOBIL SUPER 3000', 1], ['OIL FILTER', 1], ['SERVICE LABOUR', 1], ['WASHING', 1]] },
    { invoice_no: '202612262588', custCode: '1263', date: '2026-12-26', kms: 68900, mode: 'UPI', items: [['ENGINE OIL - SHELL HELIX HX7', 1], ['AIR FILTER', 1], ['BRAKE PAD FRONT', 1], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202612242587', custCode: '1262', date: '2026-12-24', kms: 95400, mode: 'Bank', status: 'Partial', paidRatio: 0.6, items: [['ENGINE OIL - CASTROL GTX 5W-30', 1], ['CLUTCH PLATE SET', 1], ['COOLANT', 2], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202612182584', custCode: '1261', date: '2026-12-18', kms: 74200, mode: 'UPI', by: engId, items: [['ENGINE OIL - SERVO FUTURA', 1], ['OIL FILTER', 1], ['WHEEL ALIGNMENT', 1], ['WASHING', 1]] },
    { invoice_no: '202612112579', custCode: '1260', date: '2026-12-11', kms: 38500, mode: 'Cash', items: [['ENGINE OIL - MOTUL 5100', 1], ['AC FILTER', 1], ['AC GAS REFILL', 1], ['WASHING', 1]] },
    { invoice_no: '202612042572', custCode: '1259', date: '2026-12-04', kms: 29800, mode: 'UPI', items: [['ENGINE OIL - CASTROL GTX 5W-30', 1], ['OIL FILTER', 1], ['WIPER BLADE', 1], ['GENERAL CHECKUP', 1]] },
    { invoice_no: '202611252560', custCode: '1258', date: '2026-11-25', kms: 81300, mode: 'Cash', status: 'Pending', paidRatio: 0, items: [['ENGINE OIL - MOBIL SUPER 3000', 1], ['FUEL FILTER', 1], ['FRONT SHOCK ABSORBER', 2], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202611142548', custCode: '1257', date: '2026-11-14', kms: 31200, mode: 'UPI', items: [['ENGINE OIL - SHELL HELIX HX7', 1], ['OIL FILTER', 1], ['AIR FILTER', 1], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202610202520', custCode: '1256', date: '2026-10-20', kms: 24600, mode: 'Card', items: [['ENGINE OIL - VALVOLINE ALL CLIMATE', 1], ['OIL FILTER', 1], ['WASHING', 1], ['WHEEL ALIGNMENT', 1]] },
    { invoice_no: '202609122480', custCode: '1265', date: '2026-09-12', kms: 51200, mode: 'UPI', items: [['ENGINE OIL - CASTROL GTX 5W-30', 1], ['OIL FILTER', 1], ['BRAKE PAD FRONT', 1], ['WASHING', 1]] },
    { invoice_no: '202608052430', custCode: '1262', date: '2026-08-05', kms: 88100, mode: 'Cash', items: [['ENGINE OIL - MOBIL SUPER 3000', 1], ['COOLANT', 2], ['BELT', 1], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202606182365', custCode: '1263', date: '2026-06-18', kms: 61400, mode: 'UPI', items: [['ENGINE OIL - SHELL HELIX HX7', 1], ['AC FILTER', 1], ['AC GAS REFILL', 1], ['WASHING', 1]] },
    { invoice_no: '202604092290', custCode: '1264', date: '2026-04-09', kms: 36800, mode: 'Cash', items: [['ENGINE OIL - SERVO FUTURA', 1], ['OIL FILTER', 1], ['AIR FILTER', 1], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202602142210', custCode: '1260', date: '2026-02-14', kms: 29200, mode: 'UPI', items: [['ENGINE OIL - CASTROL GTX 5W-30', 1], ['OIL FILTER', 1], ['GENERAL CHECKUP', 1], ['WASHING', 1]] },
    { invoice_no: '202512192105', custCode: '1265', date: '2025-12-19', kms: 44100, mode: 'Cash', items: [['ENGINE OIL - CASTROL GTX 5W-30', 1], ['OIL FILTER', 1], ['AIR FILTER', 1], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202509221980', custCode: '1258', date: '2025-09-22', kms: 70500, mode: 'UPI', items: [['ENGINE OIL - MOBIL SUPER 3000', 1], ['REAR SHOCK ABSORBER', 2], ['SERVICE LABOUR', 1]] },
    { invoice_no: '202506101840', custCode: '1261', date: '2025-06-10', kms: 65300, mode: 'Bank', items: [['ENGINE OIL - SERVO FUTURA', 1], ['OIL FILTER', 1], ['WHEEL ALIGNMENT', 1], ['WASHING', 1]] },
  ];

  for (const h of historySeeds) addSeedBill(h);

  // Sample Quotation
  const qInsert = database.prepare(`
    INSERT INTO quotations (quote_no, customer_id, customer_name, address, mobile, vehicle_no, vehicle_name, kms, quote_date, notes, total_amount, status, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?)
  `);
  const qiInsert = database.prepare(`
    INSERT INTO quotation_items (quotation_id, stock_item_id, particulars, category, brand, qty, unit_price, amount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const c = custMap['1259'];
  const qInfo = qInsert.run('QT-2026-101', c.id, c.name, c.address, c.mobile, c.vehicle_no, c.vehicle_name, 29800, '2026-12-29', 'Estimated 30,000 km periodic service', 5250, ownerId);
  const qId = Number(qInfo.lastInsertRowid);
  for (const [name, qty] of [['ENGINE OIL - CASTROL GTX 5W-30', 1], ['OIL FILTER', 1], ['AIR FILTER', 1], ['BRAKE PAD FRONT', 1], ['GENERAL CHECKUP', 1]]) {
    const s = stockMap[name];
    qiInsert.run(qId, s.id, name, s.category, s.brand, qty, s.price, s.price * qty);
  }
}

function seedServiceTemplates() {
  const database = getDb();
  const count = database.prepare('SELECT COUNT(*) AS c FROM service_templates').get().c;
  if (count > 0) return;

  const insert = database.prepare(
    'INSERT INTO service_templates (name, description, items_json, sort_order) VALUES (?, ?, ?, ?)'
  );

  const presets = [
    [
      'Oil Change Service',
      'Standard engine oil and oil filter replacement with wash',
      [
        { particulars: 'ENGINE OIL - CASTROL GTX 5W-30', qty: 1 },
        { particulars: 'OIL FILTER', qty: 1 },
        { particulars: 'WASHING', qty: 1 },
      ],
      1,
    ],
    [
      'General Periodic Service',
      'Full periodic service with filters, oil, coolant, labour and wash',
      [
        { particulars: 'ENGINE OIL - CASTROL GTX 5W-30', qty: 1 },
        { particulars: 'OIL FILTER', qty: 1 },
        { particulars: 'AIR FILTER', qty: 1 },
        { particulars: 'AC FILTER', qty: 1 },
        { particulars: 'COOLANT', qty: 1 },
        { particulars: 'SERVICE LABOUR', qty: 1 },
        { particulars: 'WASHING', qty: 1 },
      ],
      2,
    ],
    [
      'Brake Service',
      'Front brake pad replacement and labour',
      [
        { particulars: 'BRAKE PAD FRONT', qty: 1 },
        { particulars: 'SERVICE LABOUR', qty: 1 },
      ],
      3,
    ],
    [
      'Suspension Overhaul',
      'Front and rear shock absorbers, link rod and labour',
      [
        { particulars: 'FRONT SHOCK ABSORBER', qty: 2 },
        { particulars: 'REAR SHOCK ABSORBER', qty: 2 },
        { particulars: 'LINK ROD', qty: 1 },
        { particulars: 'SERVICE LABOUR', qty: 1 },
      ],
      4,
    ],
    [
      'AC Service',
      'Cabin AC filter, gas refill and washing',
      [
        { particulars: 'AC FILTER', qty: 1 },
        { particulars: 'AC GAS REFILL', qty: 1 },
        { particulars: 'WASHING', qty: 1 },
      ],
      5,
    ],
    [
      'Wheel Alignment & Checkup',
      'Alignment check, general inspection and wash',
      [
        { particulars: 'WHEEL ALIGNMENT', qty: 1 },
        { particulars: 'GENERAL CHECKUP', qty: 1 },
        { particulars: 'WASHING', qty: 1 },
      ],
      6,
    ],
  ];

  for (const [name, desc, items, order] of presets) {
    insert.run(name, desc, JSON.stringify(items), order);
  }
}

function seedSalaries() {
  const database = getDb();
  const count = database.prepare('SELECT COUNT(*) AS c FROM staff_salaries').get().c;
  if (count > 0) return;
  const ins = database.prepare(
    'INSERT INTO staff_salaries (staff_name, role, pay_cycle, payment_type, amount, mode, payment_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  ins.run('Suresh Kumar', 'Service Technician', 'Monthly', 'Salary', 18000, 'UPI', '2026-12-05', 'Monthly salary');
  ins.run('Manikandan', 'Service Technician', 'Weekly', 'Salary', 3500, 'Cash', '2026-12-27', 'Weekly payout');
  ins.run('Karthik Helper', 'Wash & Helper', 'Daily', 'Salary', 600, 'Cash', '2026-12-29', 'Daily wage');
  ins.run('Suresh Kumar', 'Service Technician', 'Monthly', 'Advance', 2000, 'Cash', '2026-12-20', 'Mid-month advance');
}

function seedServiceJobs() {
  const database = getDb();
  const count = database.prepare('SELECT COUNT(*) AS c FROM service_jobs').get().c;
  if (count > 0) return;
  const ins = database.prepare(`
    INSERT INTO service_jobs (vehicle_no, customer_name, mobile, vehicle_name, work_summary, received_date, expected_delivery, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  ins.run('TN23CE4421', 'SUREN', '6381868650', 'Maruti Swift', 'Front suspension noise & oil change', '2026-12-26', '2026-12-28', 'Parts Pending', 'Waiting for link rod bush');
  ins.run('TN23BK1190', 'RAVI KRISHNAN', '9447979319', 'Honda City', 'Periodic service & brake pad', '2026-12-28', '2026-12-29', 'In Progress', 'Brake pads fitted, oil pending');
  ins.run('TN23CK1245', 'MEENA DEVI', '9894778899', 'Honda Amaze', 'General checkup & washing', '2026-12-29', '2026-12-29', 'Ready for Delivery', 'Call customer for pickup');
}

function normalizeExistingUpper() {
  const database = getDb();
  database.exec(`
    UPDATE customers SET vehicle_no = UPPER(vehicle_no), vehicle_name = UPPER(vehicle_name);
    UPDATE bills SET vehicle_no = UPPER(vehicle_no), vehicle_name = UPPER(vehicle_name);
    UPDATE quotations SET vehicle_no = UPPER(vehicle_no), vehicle_name = UPPER(vehicle_name);
    UPDATE service_jobs SET vehicle_no = UPPER(vehicle_no), vehicle_name = UPPER(vehicle_name);
  `);
}

function seedUsedCars() {
  const database = getDb();
  const count = database.prepare('SELECT COUNT(*) AS c FROM used_cars').get().c;
  if (count > 0) return;
  const ins = database.prepare(`
    INSERT INTO used_cars (
      vehicle_no, make_model, year, fuel_type, transmission, kms, owner_count, color,
      purchase_price, repair_cost, expected_price, sold_price, purchase_date, sold_date,
      seller_name, seller_mobile, buyer_name, buyer_mobile, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  ins.run('TN23DK4410', 'HYUNDAI I20 SPORTZ', 2021, 'Petrol', 'Manual', 38500, '1st Owner', 'WHITE', 560000, 18000, 645000, 0, '2026-12-10', '', 'ARUN', '9840012345', '', '', 'Available', 'Single owner, full service done');
  ins.run('TN23CM8821', 'MARUTI SWIFT VXI', 2019, 'Petrol', 'Manual', 52000, '2nd Owner', 'SILVER', 385000, 14000, 465000, 0, '2026-12-18', '', 'BALAJI', '9443011223', '', '', 'Reserved', 'Token advance Rs. 25,000 received');
  ins.run('TN23BJ2290', 'HONDA CITY VX', 2018, 'Diesel', 'Manual', 69400, '1st Owner', 'GREY', 590000, 22000, 685000, 675000, '2026-11-12', '2026-12-15', 'SENTHIL', '9894098765', 'PRAKASH', '9790054321', 'Sold', 'Delivered with RC transfer form');
}

function initDb({ forceSeed = false } = {}) {
  createSchema();
  seedSettings();
  seedUsers();
  seedServiceTemplates();
  seedSalaries();
  seedServiceJobs();
  seedUsedCars();
  if (forceSeed || getDb().prepare('SELECT COUNT(*) AS c FROM customers').get().c === 0) {
    seedSampleData();
  }
  normalizeExistingUpper();
  return getDb();
}

module.exports = {
  DB_PATH,
  BACKUP_DIR,
  getDb,
  initDb,
  hashPassword,
  verifyPassword,
  createToken,
  formatDateYmd,
  generateInvoiceNo,
};
