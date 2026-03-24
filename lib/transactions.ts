'use server';

import { getDb, BankTransaction, Account } from './db';

export async function getTransactions(limit = 50, offset = 0): Promise<BankTransaction[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM bank_transactions 
    ORDER BY date DESC 
    LIMIT ? OFFSET ?
  `);
  return stmt.all(limit, offset) as BankTransaction[];
}

export async function getTransactionsByAccount(accountId: number): Promise<BankTransaction[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM bank_transactions 
    WHERE account_id = ? 
    ORDER BY date DESC
  `);
  return stmt.all(accountId) as BankTransaction[];
}

export async function getUnmatchedTransactions(): Promise<BankTransaction[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM bank_transactions 
    WHERE matched_expense_id IS NULL 
    ORDER BY date DESC
  `);
  return stmt.all() as BankTransaction[];
}

export async function getTransactionStats(): Promise<{
  totalCredits: number;
  totalDebits: number;
  count: number;
}> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT 
      COALESCE(SUM(credit), 0) as totalCredits,
      COALESCE(SUM(debit), 0) as totalDebits,
      COUNT(*) as count
    FROM bank_transactions
  `);
  return stmt.get() as { totalCredits: number; totalDebits: number; count: number };
}

export async function getAccounts(): Promise<Account[]> {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM accounts');
  return stmt.all() as Account[];
}
