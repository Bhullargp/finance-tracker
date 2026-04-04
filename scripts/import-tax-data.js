#!/usr/bin/env node
/**
 * Import all OpenClaw-parsed tax data into masterdb.finance schema
 * Usage: node scripts/import-tax-data.js [--clear]
 *   --clear  Truncates bank_transactions and expenses before import
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: '127.0.0.1',
  port: 5432,
  user: 'dispatch_user',
  password: 'karandeep@',
  database: 'masterdb',
  options: '-c search_path=finance',
});

const BASE = path.join(process.env.HOME, '.openclaw/workspace');
const FINANCE_DB = path.join(BASE, 'finance-db');
const TAX_DETAILS = path.join(BASE, 'tax-details');

const CLEAR = process.argv.includes('--clear');

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseCSV(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  const lines = text.split('\n').filter(l => l.trim());
  const headers = parseCSVLine(lines[0]);
  return lines.slice(1).map(line => {
    const vals = parseCSVLine(line);
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i] ?? ''; });
    return obj;
  }).filter(r => r[headers[0]]); // skip blank rows
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const MONTHS = { JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12 };

function parseShortDate(str, year) {
  // "NOV 01" or "OCT 3" → "2022-11-01"
  str = str.trim();
  const parts = str.split(/\s+/);
  if (parts.length < 2) return null;
  const mon = MONTHS[parts[0].toUpperCase()];
  if (!mon) return null;
  const day = parseInt(parts[1]);
  if (isNaN(day)) return null;
  return `${year}-${String(mon).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}

function parseDate(str) {
  if (!str || !str.trim()) return null;
  str = str.trim();
  // Already ISO: 2022-01-02
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  // "March 2021" → 2021-03-01
  const monthYear = str.match(/^(\w+)\s+(\d{4})$/);
  if (monthYear) {
    const months = { january:1,february:2,march:3,april:4,may:5,june:6,
                     july:7,august:8,september:9,october:10,november:11,december:12 };
    const m = months[monthYear[1].toLowerCase()];
    if (m) return `${monthYear[2]}-${String(m).padStart(2,'0')}-01`;
  }
  // "8 SEP 2022" → 2022-09-08
  const dayMonYear = str.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (dayMonYear) {
    const months = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12 };
    const m = months[dayMonYear[2].toLowerCase().slice(0,3)];
    if (m) return `${dayMonYear[3]}-${String(m).padStart(2,'0')}-${String(dayMonYear[1]).padStart(2,'0')}`;
  }
  return null;
}

function scopeFromBool(val) {
  if (typeof val === 'string') val = val.toUpperCase();
  return (val === 'TRUE' || val === true || val === 1) ? 'business' : 'personal';
}

function log(msg) { process.stdout.write(msg + '\n'); }

// ─── Import: bank_transactions from CSV files ────────────────────────────────

async function importTransactionCSV(client, filePath, defaultYear) {
  const rows = parseCSV(filePath);
  let inserted = 0, skipped = 0;
  const hasDesc = 'description' in rows[0];

  for (const row of rows) {
    const date = parseDate(row.date);
    if (!date) { skipped++; continue; }

    const amount = parseFloat(row.amount);
    if (isNaN(amount)) { skipped++; continue; }

    const desc = [row.vendor, hasDesc ? row.description : ''].filter(Boolean).join(' — ');
    const debit = amount > 0 ? amount : 0;
    const credit = amount < 0 ? Math.abs(amount) : 0;
    const hstAmount = parseFloat(row.gst_hst_amount) || 0;
    const hstEligible = row.itc && row.itc.toUpperCase() === 'TRUE';
    const scope = scopeFromBool(row.tax_deductible);
    const category = [row.category, row.subcategory].filter(Boolean).join(' / ');
    const year = row.year || defaultYear;

    const { rowCount } = await client.query(`
      INSERT INTO bank_transactions
        (date, description, debit, credit, category, scope, hst_eligible, hst_amount, status, uploaded_by, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'imported','OpenClaw',$9)
      ON CONFLICT DO NOTHING
    `, [date, desc, debit || null, credit || null, category, scope,
        hstEligible ? 1 : 0, hstAmount || null, `year:${year}`]);

    if (rowCount > 0) inserted++; else skipped++;
  }

  return { inserted, skipped };
}

// ─── Import: 2025 nested transaction JSON ────────────────────────────────────

async function import2025JSON(client) {
  const filePath = path.join(TAX_DETAILS, '2025/detailed_transactions.json');
  if (!fs.existsSync(filePath)) return { inserted: 0, skipped: 0 };

  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let inserted = 0, skipped = 0;

  // 2025 format: array of {file_path, account_type, transactions:[]}
  const entries = Array.isArray(data) ? data : Object.values(data);
  for (const entry of entries) {
    const txs = entry.transactions || [];
    const accountType = entry.account_type || 'unknown';
    const year = 2025;

    for (const tx of txs) {
      // Parse date: "OCT 3" → 2025-10-03
      const date = parseShortDate(tx.date, year);
      if (!date) { skipped++; continue; }

      const amount = parseFloat(tx.amount);
      if (isNaN(amount)) { skipped++; continue; }

      // Clean vendor: strip date prefix like "Oct 3    Oct 6    ROGERS..."
      let vendor = (tx.vendor || '').replace(/^[A-Za-z]{3}\s+\d+\s+[A-Za-z]{3}\s+\d+\s+/, '').trim();

      const debit = amount > 0 ? amount : 0;
      const credit = amount < 0 ? Math.abs(amount) : 0;

      const { rowCount } = await client.query(`
        INSERT INTO bank_transactions
          (date, description, debit, credit, category, scope, status, uploaded_by, notes)
        VALUES ($1,$2,$3,$4,'Uncategorized','business','needs_review','OpenClaw',$5)
        ON CONFLICT DO NOTHING
      `, [date, vendor, debit || null, credit || null, `account:${accountType};year:${year}`]);

      if (rowCount > 0) inserted++; else skipped++;
    }
  }
  return { inserted, skipped };
}

// ─── Import: expenses from all_invoices.csv ──────────────────────────────────

async function importInvoicesCSV(client) {
  const filePath = path.join(FINANCE_DB, 'all_invoices.csv');
  if (!fs.existsSync(filePath)) return { inserted: 0, skipped: 0 };

  const rows = parseCSV(filePath);
  let inserted = 0, skipped = 0;

  for (const row of rows) {
    const date = parseDate(row.date);
    if (!date) { skipped++; continue; }

    const amount = parseFloat(row.amount);
    if (isNaN(amount) || amount <= 0) { skipped++; continue; }

    const hstAmount = parseFloat(row.gst_hst_amount) || 0;
    const vendor = row.vendor || 'Unknown';
    const category = [row.category, row.subcategory].filter(Boolean).join(' / ');
    const scope = scopeFromBool(row.tax_deductible);
    const receipt = row.receipt_file || null;

    const { rowCount } = await client.query(`
      INSERT INTO expenses
        (date, vendor, amount, category, hst_amount, business_personal, receipt_path, notes, source)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'invoice')
      ON CONFLICT DO NOTHING
    `, [date, vendor, amount, category, hstAmount || null, scope,
        receipt, row.invoice_number ? `Invoice #${row.invoice_number}` : null]);

    if (rowCount > 0) inserted++; else skipped++;
  }
  return { inserted, skipped };
}

// ─── Import: expenses from MASTER_TRANSACTIONS.csv ──────────────────────────

async function importMasterCSV(client) {
  const filePath = path.join(FINANCE_DB, 'MASTER_TRANSACTIONS.csv');
  if (!fs.existsSync(filePath)) return { inserted: 0, skipped: 0 };

  const rows = parseCSV(filePath);
  let inserted = 0, skipped = 0;

  for (const row of rows) {
    const date = parseDate(row.date);
    if (!date) { skipped++; continue; }

    const amount = parseFloat(row.amount);
    if (isNaN(amount)) { skipped++; continue; }

    const vendor = row.vendor || 'Unknown';
    const category = [row.category, row.subcategory].filter(Boolean).join(' / ');
    const scope = scopeFromBool(row.tax_deductible);

    const { rowCount } = await client.query(`
      INSERT INTO expenses
        (date, vendor, amount, category, business_personal, source)
      VALUES ($1,$2,$3,$4,$5,'master_csv')
      ON CONFLICT DO NOTHING
    `, [date, vendor, Math.abs(amount), category, scope]);

    if (rowCount > 0) inserted++; else skipped++;
  }
  return { inserted, skipped };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const client = await pool.connect();
  try {
    if (CLEAR) {
      log('⚠  --clear flag: truncating bank_transactions and expenses...');
      await client.query('DELETE FROM bank_transactions');
      await client.query('DELETE FROM expenses');
      log('✓  Tables cleared.\n');
    }

    log('═══════════════════════════════════════════════════');
    log('  OpenClaw Tax Data Import → masterdb.finance');
    log('═══════════════════════════════════════════════════\n');

    // 1. Transaction CSVs → bank_transactions
    const csvFiles = [
      { file: path.join(FINANCE_DB, 'all_transactions_2019_2021.csv'), year: null },
      { file: path.join(FINANCE_DB, 'all_transactions_2022_2024.csv'), year: null },
      { file: path.join(FINANCE_DB, 'all_transactions_2025.csv'),      year: 2025  },
    ];

    for (const { file, year } of csvFiles) {
      if (!fs.existsSync(file)) { log(`  skip (not found): ${path.basename(file)}`); continue; }
      const result = await importTransactionCSV(client, file, year);
      log(`  bank_transactions ← ${path.basename(file)}: +${result.inserted} inserted, ${result.skipped} skipped`);
    }

    // 2. 2025 nested JSON → bank_transactions
    const r2025 = await import2025JSON(client);
    log(`  bank_transactions ← tax-details/2025/detailed_transactions.json: +${r2025.inserted} inserted, ${r2025.skipped} skipped`);

    // 3. Invoices CSV → expenses
    const invoiceResult = await importInvoicesCSV(client);
    log(`  expenses          ← all_invoices.csv: +${invoiceResult.inserted} inserted, ${invoiceResult.skipped} skipped`);

    // 4. Master CSV → expenses
    const masterResult = await importMasterCSV(client);
    log(`  expenses          ← MASTER_TRANSACTIONS.csv: +${masterResult.inserted} inserted, ${masterResult.skipped} skipped`);

    // Summary
    const txCount = await client.query('SELECT COUNT(*) as c FROM bank_transactions');
    const expCount = await client.query('SELECT COUNT(*) as c FROM expenses');
    log('\n───────────────────────────────────────────────────');
    log(`  Total bank_transactions: ${txCount.rows[0].c}`);
    log(`  Total expenses:          ${expCount.rows[0].c}`);
    log('───────────────────────────────────────────────────');
    log('  Done.\n');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => { console.error('Import failed:', err.message); process.exit(1); });
