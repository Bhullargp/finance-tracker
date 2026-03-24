'use server';

import { getDb, Expense } from './db';

export async function getExpenses(limit = 50, offset = 0): Promise<Expense[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    ORDER BY date DESC 
    LIMIT ? OFFSET ?
  `);
  return stmt.all(limit, offset) as Expense[];
}

export async function getExpensesByCategory(category: string): Promise<Expense[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE category = ? 
    ORDER BY date DESC
  `);
  return stmt.all(category) as Expense[];
}

export async function getExpensesByScope(scope: string): Promise<Expense[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE scope = ? 
    ORDER BY date DESC
  `);
  return stmt.all(scope) as Expense[];
}

export async function getFlaggedExpenses(): Promise<Expense[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE flagged = 1 
    ORDER BY date DESC
  `);
  return stmt.all() as Expense[];
}

export async function getExpenseStats(): Promise<{
  totalAmount: number;
  totalHst: number;
  count: number;
  byCategory: { category: string; total: number; count: number }[];
}> {
  const db = getDb();
  
  const totalsStmt = db.prepare(`
    SELECT 
      COALESCE(SUM(amount), 0) as totalAmount,
      COALESCE(SUM(hst_amount), 0) as totalHst,
      COUNT(*) as count
    FROM expenses
  `);
  const totals = totalsStmt.get() as { totalAmount: number; totalHst: number; count: number };
  
  const byCategoryStmt = db.prepare(`
    SELECT 
      category,
      SUM(amount) as total,
      COUNT(*) as count
    FROM expenses
    GROUP BY category
    ORDER BY total DESC
  `);
  const byCategory = byCategoryStmt.all() as { category: string; total: number; count: number }[];
  
  return { ...totals, byCategory };
}

export async function getExpensesWithoutReceipt(): Promise<Expense[]> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE receipt_path IS NULL 
    ORDER BY date DESC
  `);
  return stmt.all() as Expense[];
}
