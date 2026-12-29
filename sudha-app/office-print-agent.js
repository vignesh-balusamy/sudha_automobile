'use strict';

/**
 * Sudha Automobile Services — Office Remote Print Agent
 *
 * Run this tiny script on the Windows computer connected to the office printer.
 * When the owner is travelling and clicks "Remote Print", this script picks up
 * the queued bill within 5 seconds, saves the exact black-and-white classic bill
 * HTML to a temp folder, prints it using the default Windows printer, and marks
 * the job as "printed" on the server.
 *
 * Usage:
 *   node office-print-agent.js --server=https://billing.sudhaauto.in --key=SUDHA-OFFICE-PRINT-2026
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const idx = a.indexOf('=');
    if (idx === -1) return [a.replace(/^--/, ''), 'true'];
    return [a.slice(0, idx).replace(/^--/, ''), a.slice(idx + 1)];
  })
);

const SERVER = (args.server || process.env.SUDHA_SERVER || 'http://localhost:3000').replace(/\/$/, '');
const KEY = args.key || process.env.PRINT_AGENT_KEY || 'SUDHA-OFFICE-PRINT-2026';
const POLL_MS = Number(args.interval || 5000);
const DRY_RUN = args['dry-run'] === 'true';

const TMP_DIR = path.join(os.tmpdir(), 'sudha-print-jobs');
fs.mkdirSync(TMP_DIR, { recursive: true });

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      'x-print-agent-key': KEY,
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${url}`);
  return res.json();
}

async function ack(jobId, status, errorMessage = '') {
  await fetchJson(`${SERVER}/api/print-jobs/${jobId}/ack`, {
    method: 'POST',
    body: JSON.stringify({ status, error_message: errorMessage }),
  });
}

function printHtmlFile(htmlPath) {
  return new Promise((resolve, reject) => {
    if (DRY_RUN) {
      console.log(`[DRY-RUN] Would print: ${htmlPath}`);
      return resolve();
    }
    if (process.platform === 'win32') {
      // Opens Windows default print verb on the HTML file (uses default printer)
      execFile(
        'powershell.exe',
        ['-NoProfile', '-Command', `Start-Process -FilePath '${htmlPath.replace(/'/g, "''")}' -Verb Print -WindowStyle Hidden`],
        { timeout: 25000 },
        (err) => (err ? reject(err) : resolve())
      );
    } else {
      execFile('lp', [htmlPath], { timeout: 25000 }, (err) => (err ? reject(err) : resolve()));
    }
  });
}

async function pollOnce() {
  try {
    const { jobs } = await fetchJson(`${SERVER}/api/print-jobs/pending`);
    if (!jobs || jobs.length === 0) return;

    for (const job of jobs) {
      console.log(`[PRINT] Picked up Job #${job.id} (Invoice ${job.invoice_no}) requested by ${job.requested_by}`);
      await ack(job.id, 'printing');
      try {
        const res = await fetch(`${SERVER}/print/bill/${job.bill_id}?autoprint=1`, {
          headers: { 'x-print-agent-key': KEY },
        });
        if (!res.ok) throw new Error(`Failed to fetch bill HTML (${res.status})`);
        const html = await res.text();
        const filePath = path.join(TMP_DIR, `bill-${job.invoice_no}-job-${job.id}.html`);
        fs.writeFileSync(filePath, html, 'utf8');
        await printHtmlFile(filePath);
        await ack(job.id, 'printed');
        console.log(`[DONE] Job #${job.id} sent to printer.`);
      } catch (err) {
        console.error(`[ERROR] Job #${job.id}:`, err.message);
        await ack(job.id, 'failed', err.message).catch(() => {});
      }
    }
  } catch (err) {
    console.error(`[POLL ERROR]`, err.message);
  }
}

console.log(`Sudha Office Print Agent started.`);
console.log(`Server : ${SERVER}`);
console.log(`Polling: every ${POLL_MS / 1000}s`);
console.log(`Mode   : ${DRY_RUN ? 'DRY-RUN (no physical print)' : 'LIVE PRINT'}`);

pollOnce();
setInterval(pollOnce, POLL_MS);
