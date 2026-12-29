'use strict';

/**
 * Automated safe backup script for Sudha Automobile Services SQLite database.
 * Keeps the most recent 30 daily backup files inside ./backups/.
 * Schedule via Windows Task Scheduler or Linux cron (e.g. daily at 9:30 PM).
 */

const fs = require('node:fs');
const path = require('node:path');
const { DB_PATH, BACKUP_DIR, getDb, initDb } = require('./db');

const KEEP_DAYS = Number(process.env.BACKUP_KEEP_COUNT || 30);

initDb();
fs.mkdirSync(BACKUP_DIR, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const target = path.join(BACKUP_DIR, `sudha-auto-${stamp}.db`);

// Use VACUUM INTO for a consistent snapshot even while the server is running
try {
  const escaped = target.replace(/'/g, "''");
  getDb().exec(`VACUUM INTO '${escaped}'`);
} catch {
  fs.copyFileSync(DB_PATH, target);
}

console.log(`Backup created: ${target}`);

// Prune old backups beyond KEEP_DAYS
const files = fs
  .readdirSync(BACKUP_DIR)
  .filter((f) => f.endsWith('.db'))
  .map((f) => ({ name: f, full: path.join(BACKUP_DIR, f), mtime: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime);

for (const old of files.slice(KEEP_DAYS)) {
  fs.unlinkSync(old.full);
  console.log(`Pruned old backup: ${old.name}`);
}
