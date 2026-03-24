'use server';

import { getDb, Account } from './db';
import path from 'path';
import { homedir } from 'os';

// Accounts CRUD
export async function getAccounts(): Promise<Account[]> {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM accounts ORDER BY scope, name');
  return stmt.all() as Account[];
}

export async function createAccount(data: {
  id: string;
  bank: string;
  name: string;
  type: string;
  scope: string;
  description?: string;
}): Promise<void> {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO accounts (id, bank, name, type, scope, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(data.id, data.bank, data.name, data.type, data.scope, data.description || '');
}

export async function updateAccount(id: string, data: {
  bank?: string;
  name?: string;
  type?: string;
  scope?: string;
  description?: string;
}): Promise<void> {
  const db = getDb();
  const updates: string[] = [];
  const values: any[] = [];

  if (data.bank !== undefined) { updates.push('bank = ?'); values.push(data.bank); }
  if (data.name !== undefined) { updates.push('name = ?'); values.push(data.name); }
  if (data.type !== undefined) { updates.push('type = ?'); values.push(data.type); }
  if (data.scope !== undefined) { updates.push('scope = ?'); values.push(data.scope); }
  if (data.description !== undefined) { updates.push('description = ?'); values.push(data.description); }

  if (updates.length === 0) return;

  values.push(id);
  const stmt = db.prepare(`
    UPDATE accounts
    SET ${updates.join(', ')}
    WHERE id = ?
  `);
  stmt.run(...values);
}

export async function deleteAccount(id: string): Promise<void> {
  const db = getDb();
  const stmt = db.prepare('DELETE FROM accounts WHERE id = ?');
  stmt.run(id);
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
  const stmt = db.prepare(`
    SELECT * FROM vendor_learning
    ORDER BY category, vendor_name
  `);
  return stmt.all() as VendorRule[];
}

export async function createVendorRule(data: {
  vendor_pattern: string;
  vendor_name: string;
  category: string;
  scope: string;
  t2125_line?: number;
  hst_claimable?: number;
}): Promise<void> {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO vendor_learning (vendor_pattern, vendor_name, category, scope, t2125_line, hst_claimable, times_seen, confidence)
    VALUES (?, ?, ?, ?, ?, ?, 1, 1.0)
  `);
  stmt.run(
    data.vendor_pattern,
    data.vendor_name,
    data.category,
    data.scope,
    data.t2125_line || null,
    data.hst_claimable || 0
  );
}

export async function updateVendorRule(id: number, data: {
  vendor_pattern?: string;
  vendor_name?: string;
  category?: string;
  scope?: string;
  t2125_line?: number;
  hst_claimable?: number;
}): Promise<void> {
  const db = getDb();
  const updates: string[] = [];
  const values: any[] = [];

  if (data.vendor_pattern !== undefined) { updates.push('vendor_pattern = ?'); values.push(data.vendor_pattern); }
  if (data.vendor_name !== undefined) { updates.push('vendor_name = ?'); values.push(data.vendor_name); }
  if (data.category !== undefined) { updates.push('category = ?'); values.push(data.category); }
  if (data.scope !== undefined) { updates.push('scope = ?'); values.push(data.scope); }
  if (data.t2125_line !== undefined) { updates.push('t2125_line = ?'); values.push(data.t2125_line); }
  if (data.hst_claimable !== undefined) { updates.push('hst_claimable = ?'); values.push(data.hst_claimable); }

  if (updates.length === 0) return;

  values.push(id);
  const stmt = db.prepare(`
    UPDATE vendor_learning
    SET ${updates.join(', ')}
    WHERE id = ?
  `);
  stmt.run(...values);
}

export async function deleteVendorRule(id: number): Promise<void> {
  const db = getDb();
  const stmt = db.prepare('DELETE FROM vendor_learning WHERE id = ?');
  stmt.run(id);
}

// T2125 Categories (CRA official list)
export const T2125_CATEGORIES = [
  { line: 10100, category: 'Motor vehicle expenses' },
  { line: 10400, category: 'Travel' },
  { line: 10402, category: 'Meals and entertainment (50% limit)' },
  { line: 10404, category: 'Meals and entertainment (100% limit)' },
  { line: 10600, category: 'Professional fees' },
  { line: 10800, category: 'Office expenses' },
  { line: 11000, category: 'Supplies' },
  { line: 11040, category: 'Maintenance and repairs' },
  { line: 11060, category: 'Fuel' },
  { line: 11080, category: 'Parking' },
  { line: 11100, category: 'Motor vehicle expenses (if not claiming CCA)' },
  { line: 11200, category: 'CRA tax shelter fee' },
  { line: 11400, category: 'Other expenses' },
  { line: 11700, category: 'Advertising and promotion' },
  { line: 11720, category: 'Meals and entertainment (50% limit)' },
  { line: 11740, category: 'Meals and entertainment (100% limit)' },
  { line: 11800, category: 'Bad debts' },
  { line: 12000, category: 'Insurance' },
  { line: 12100, category: 'Interest and bank charges' },
  { line: 12200, category: 'Other interest' },
  { line: 12400, category: 'Business tax, fees, licences and dues' },
  { line: 12500, category: 'Delivery, freight and express' },
  { line: 12600, category: 'Motor vehicle expenses' },
  { line: 12610, category: 'Motor vehicle expenses' },
  { line: 12800, category: 'Rent' },
  { line: 12810, category: 'Other expenses' },
  { line: 13000, category: 'Management and administration fees' },
  { line: 13200, category: 'Other expenses' },
  { line: 13400, category: 'Telephone, internet and utilities' },
  { line: 13500, category: 'Wages, salaries and benefits' },
  { line: 13700, category: 'Other expenses' },
  { line: 13900, category: 'Motor vehicle expenses' },
  { line: 14000, category: 'Other expenses' },
  { line: 14200, category: 'Other expenses' },
  { line: 14400, category: 'Other expenses' },
  { line: 14700, category: 'Other expenses' },
  { line: 14900, category: 'Other expenses' },
  { line: 15100, category: 'Other expenses' },
  { line: 15200, category: 'Other expenses' },
  { line: 15400, category: 'Other expenses' },
  { line: 15600, category: 'Other expenses' },
  { line: 15800, category: 'Other expenses' },
  { line: 16000, category: 'Other expenses' },
  { line: 16200, category: 'Other expenses' },
  { line: 16400, category: 'Other expenses' },
  { line: 16600, category: 'Other expenses' },
  { line: 16800, category: 'Other expenses' },
  { line: 17000, category: 'Other expenses' },
  { line: 17200, category: 'Other expenses' },
  { line: 17400, category: 'Other expenses' },
  { line: 17600, category: 'Other expenses' },
  { line: 17800, category: 'Other expenses' },
  { line: 18000, category: 'Other expenses' },
  { line: 18200, category: 'Other expenses' },
  { line: 18400, category: 'Other expenses' },
  { line: 18600, category: 'Other expenses' },
  { line: 18800, category: 'Other expenses' },
  { line: 19000, category: 'Other expenses' },
  { line: 19200, category: 'Other expenses' },
  { line: 19400, category: 'Other expenses' },
  { line: 19600, category: 'Other expenses' },
  { line: 19800, category: 'Other expenses' },
  { line: 8521, category: 'Capital cost allowance (CCA)' },
  { line: 8590, category: 'CCA - Class 10 (Motor vehicles)' },
  { line: 9180, category: 'CCA - Class 10.1 (Passenger vehicles)' },
  { line: 8600, category: 'CCA - Other properties' },
  { line: 9200, category: 'CCA - Class 12 (Tools, equipment)' },
  { line: 9210, category: 'CCA - Class 12.1 (Furniture, fixtures)' },
  { line: 9220, category: 'CCA - Class 14 (Leasehold interests)' },
  { line: 9230, category: 'CCA - Class 14.1 (Franchise)' },
  { line: 9240, category: 'CCA - Class 43 (Manufacturing equipment)' },
  { line: 9250, category: 'CCA - Class 50 (Computers, software)' },
];

// App Settings
export interface AppSettings {
  theme: 'dark' | 'light';
  defaultDateRange: '7d' | '30d' | '90d' | '1y' | 'all';
  currencyFormat: 'CAD' | 'USD';
}

// Get database path for backup
export async function getDatabasePath(): Promise<string> {
  return path.join(homedir(), '.openclaw', 'workspace', 'life.db');
}

// Cleanup old data
export async function cleanupOldData(years: number): Promise<number> {
  const db = getDb();
  const cutoffDate = new Date();
  cutoffDate.setFullYear(cutoffDate.getFullYear() - years);
  const cutoff = cutoffDate.toISOString().split('T')[0];

  // Delete old expenses
  const expenseStmt = db.prepare('DELETE FROM expenses WHERE date < ?');
  const expenseResult = expenseStmt.run(cutoff);

  // Delete old bank transactions
  const txStmt = db.prepare('DELETE FROM bank_transactions WHERE date < ?');
  const txResult = txStmt.run(cutoff);

  return expenseResult.changes + txResult.changes;
}
