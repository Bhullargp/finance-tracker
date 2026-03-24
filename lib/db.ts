import Database from 'better-sqlite3';
import path from 'path';
import { homedir } from 'os';

const dbPath = path.join(homedir(), '.openclaw', 'workspace', 'life.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
  }
  return db;
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

// Types
export interface Expense {
  id: number;
  vendor: string;
  amount: number;
  date: string;
  category: string;
  scope: string;
  t2125_line: string | null;
  hst_amount: number | null;
  flagged: number;
  receipt_path: string | null;
}

export interface BankTransaction {
  id: number;
  account_id: number;
  date: string;
  description: string;
  debit: number | null;
  credit: number | null;
  matched_expense_id: number | null;
}

export interface HstLedger {
  id: number;
  date: string;
  type: string;
  hst_amount: number;
}

export interface Account {
  id: number;
  bank: string;
  name: string;
  type: string;
}
