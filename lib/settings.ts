import { getDb, Account } from './db';
import path from 'path';
import { homedir } from 'os';

// Accounts CRUD
export async function getAccounts(): Promise<Account[]> {
  const db = getDb();
  return db.query('SELECT * FROM accounts ORDER BY scope, name');
}

export async function createAccount(data: {
  id: string; bank: string; name: string; type: string; scope: string; description?: string;
}): Promise<void> {
  const db = getDb();
  await db.run(
    `INSERT INTO accounts (id, bank, name, type, scope, description) VALUES ($1, $2, $3, $4, $5, $6)`,
    [data.id, data.bank, data.name, data.type, data.scope, data.description || '']
  );
}

export async function updateAccount(id: string, data: {
  bank?: string; name?: string; type?: string; scope?: string; description?: string;
}): Promise<void> {
  const db = getDb();
  const updates: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (data.bank        !== undefined) { updates.push(`bank = $${idx++}`);        values.push(data.bank); }
  if (data.name        !== undefined) { updates.push(`name = $${idx++}`);        values.push(data.name); }
  if (data.type        !== undefined) { updates.push(`type = $${idx++}`);        values.push(data.type); }
  if (data.scope       !== undefined) { updates.push(`scope = $${idx++}`);       values.push(data.scope); }
  if (data.description !== undefined) { updates.push(`description = $${idx++}`); values.push(data.description); }

  if (updates.length === 0) return;
  values.push(id);
  await db.run(`UPDATE accounts SET ${updates.join(', ')} WHERE id = $${idx}`, values);
}

export async function deleteAccount(id: string): Promise<void> {
  const db = getDb();
  await db.run('DELETE FROM accounts WHERE id = $1', [id]);
}

// Vendor Map CRUD
export interface VendorRule {
  id: number;
  vendor_pattern: string;
  vendor_name: string;
  category: string;
  scope: string;
  t2125_line: number | null;
  hst_claimable: number;
  times_seen: number;
  confidence: number;
}

export async function getVendorRules(): Promise<VendorRule[]> {
  const db = getDb();
  return db.query(`SELECT * FROM vendor_learning ORDER BY category, vendor_name`);
}

export async function createVendorRule(data: {
  vendor_pattern: string; vendor_name: string; category: string; scope: string;
  t2125_line?: number; hst_claimable?: number;
}): Promise<void> {
  const db = getDb();
  await db.run(
    `INSERT INTO vendor_learning (vendor_pattern, vendor_name, category, scope, t2125_line, hst_claimable, times_seen, confidence)
     VALUES ($1, $2, $3, $4, $5, $6, 1, 1.0)`,
    [data.vendor_pattern, data.vendor_name, data.category, data.scope,
     data.t2125_line || null, data.hst_claimable || 0]
  );
}

export async function updateVendorRule(id: number, data: {
  vendor_pattern?: string; vendor_name?: string; category?: string;
  scope?: string; t2125_line?: number; hst_claimable?: number;
}): Promise<void> {
  const db = getDb();
  const updates: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (data.vendor_pattern !== undefined) { updates.push(`vendor_pattern = $${idx++}`); values.push(data.vendor_pattern); }
  if (data.vendor_name    !== undefined) { updates.push(`vendor_name = $${idx++}`);    values.push(data.vendor_name); }
  if (data.category       !== undefined) { updates.push(`category = $${idx++}`);       values.push(data.category); }
  if (data.scope          !== undefined) { updates.push(`scope = $${idx++}`);          values.push(data.scope); }
  if (data.t2125_line     !== undefined) { updates.push(`t2125_line = $${idx++}`);     values.push(data.t2125_line); }
  if (data.hst_claimable  !== undefined) { updates.push(`hst_claimable = $${idx++}`);  values.push(data.hst_claimable); }

  if (updates.length === 0) return;
  values.push(id);
  await db.run(`UPDATE vendor_learning SET ${updates.join(', ')} WHERE id = $${idx}`, values);
}

export async function deleteVendorRule(id: number): Promise<void> {
  const db = getDb();
  await db.run('DELETE FROM vendor_learning WHERE id = $1', [id]);
}

// T2125 Categories (CRA official list)
export const T2125_CATEGORIES = [
  { line: 8220,  category: 'Advertising' },
  { line: 8520,  category: 'Business tax, fees, licences' },
  { line: 8590,  category: 'Delivery, freight and express' },
  { line: 9220,  category: 'Fuel costs (except motor vehicles)' },
  { line: 8810,  category: 'Insurance' },
  { line: 8760,  category: 'Interest' },
  { line: 9270,  category: 'Meals and entertainment (50%)' },
  { line: 9200,  category: 'Motor vehicle expenses' },
  { line: 9220,  category: 'Office expenses' },
  { line: 9060,  category: 'Other expenses' },
  { line: 9270,  category: 'Professional fees' },
  { line: 8910,  category: 'Rent' },
  { line: 9180,  category: 'Repairs and maintenance' },
  { line: 9270,  category: 'Salaries and wages' },
  { line: 9270,  category: 'Supplies' },
  { line: 9270,  category: 'Telephone and utilities' },
  { line: 9270,  category: 'Travel' },
];

export async function getDatabasePath(): Promise<string> {
  return 'masterdb (finance schema) @ 127.0.0.1:5432';
}

export async function cleanupOldData(years: number): Promise<number> {
  const db = getDb();
  const cutoffDate = new Date();
  cutoffDate.setFullYear(cutoffDate.getFullYear() - years);
  const cutoff = cutoffDate.toISOString().split('T')[0];

  const e = await db.run('DELETE FROM expenses WHERE date < $1', [cutoff]);
  const t = await db.run('DELETE FROM bank_transactions WHERE date < $1', [cutoff]);
  return (e.changes ?? 0) + (t.changes ?? 0);
}
