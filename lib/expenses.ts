import { getDb, Expense } from './db';

export async function getExpenses(limit = 50, offset = 0): Promise<Expense[]> {
  const db = getDb();
  return db.query(`SELECT * FROM expenses ORDER BY date DESC LIMIT $1 OFFSET $2`, [limit, offset]) as Promise<Expense[]>;
}

export async function getExpensesByCategory(category: string): Promise<Expense[]> {
  const db = getDb();
  return db.query(`SELECT * FROM expenses WHERE category = $1 ORDER BY date DESC`, [category]) as Promise<Expense[]>;
}

export async function getExpensesByScope(scope: string): Promise<Expense[]> {
  const db = getDb();
  return db.query(`SELECT * FROM expenses WHERE scope = $1 ORDER BY date DESC`, [scope]) as Promise<Expense[]>;
}

export async function getFlaggedExpenses(): Promise<Expense[]> {
  const db = getDb();
  return db.query(`SELECT * FROM expenses WHERE flagged = 1 ORDER BY date DESC`) as Promise<Expense[]>;
}

export async function getExpenseStats(): Promise<{
  totalAmount: number;
  totalHst: number;
  count: number;
  byCategory: { category: string; total: number; count: number }[];
}> {
  const db = getDb();

  const totals = await db.get(`
    SELECT
      COALESCE(SUM(amount), 0) as totalAmount,
      COALESCE(SUM(hst_amount), 0) as totalHst,
      COUNT(*) as count
    FROM expenses
  `) as { totalAmount: number; totalHst: number; count: number };

  const byCategory = await db.query(`
    SELECT category, SUM(amount) as total, COUNT(*) as count
    FROM expenses
    GROUP BY category
    ORDER BY total DESC
  `) as { category: string; total: number; count: number }[];

  return { ...totals, byCategory };
}

export async function getExpensesWithoutReceipt(): Promise<Expense[]> {
  const db = getDb();
  return db.query(`SELECT * FROM expenses WHERE receipt_path IS NULL ORDER BY date DESC`) as Promise<Expense[]>;
}
