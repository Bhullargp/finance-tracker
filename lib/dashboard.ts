import { getDb } from './db';

export interface DashboardStats {
  totalBalance: number; monthlyRevenue: number; monthlyExpenses: number;
  hstCollected: number; hstPaid: number; hstNetOwing: number;
  expenseCount: number; flaggedCount: number;
}
export interface RecentTransaction {
  id: number; date: string; description: string; amount: number;
  type: 'credit' | 'debit'; category?: string; flagged: number;
}
export interface FlaggedItem {
  id: number; date: string; vendor: string; amount: number; category: string;
}
export interface CategoryTotal { category: string; total: number; }
export interface MonthlyPoint  { month: string; expenses: number; revenue: number; }

function monthBounds(offsetMonths = 0) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
  const start = d.toISOString().split('T')[0];
  const end   = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  return { start, end };
}

export async function getDashboardStats(periodStart?: string, periodEnd?: string): Promise<DashboardStats> {
  const db = getDb();
  const { start, end } = monthBounds(0);
  const s = periodStart ?? start;
  const e = periodEnd   ?? end;

  const bal   = await db.get(`SELECT COALESCE(SUM(credit),0)-COALESCE(SUM(debit),0) as v FROM bank_transactions WHERE date>=$1 AND date<=$2`, [s, e]);
  const rev   = await db.get(`SELECT COALESCE(SUM(credit),0) as v FROM bank_transactions WHERE date>=$1 AND date<=$2 AND credit>0`, [s, e]);
  const exp   = await db.get(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE date>=$1 AND date<=$2`, [s, e]);
  const cnt   = await db.get(`SELECT COUNT(*) as v FROM expenses WHERE date>=$1 AND date<=$2`, [s, e]);
  const flags = await db.get(`SELECT COUNT(*) as v FROM expenses WHERE flagged=1`);
  const hst   = await db.get(`SELECT COALESCE(SUM(CASE WHEN type='collected' THEN hst_amount ELSE 0 END),0) as c, COALESCE(SUM(CASE WHEN type='paid' THEN hst_amount ELSE 0 END),0) as p FROM hst_ledger WHERE date>=$1 AND date<=$2`, [s, e]);

  return {
    totalBalance: parseFloat(bal?.v || 0), monthlyRevenue: parseFloat(rev?.v || 0),
    monthlyExpenses: parseFloat(exp?.v || 0),
    hstCollected: parseFloat(hst?.c || 0), hstPaid: parseFloat(hst?.p || 0),
    hstNetOwing: parseFloat(hst?.c || 0) - parseFloat(hst?.p || 0),
    expenseCount: parseInt(cnt?.v || 0), flaggedCount: parseInt(flags?.v || 0),
  };
}

export async function getRecentExpenses(limit = 12) {
  const db = getDb();
  return db.query(
    `SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged FROM expenses ORDER BY date DESC LIMIT $1`,
    [limit]
  ) as Promise<{ id:number; date:string; vendor:string; amount:number; category:string; scope:string; hst_amount:number|null; flagged:number; }[]>;
}

export async function getRecentTransactions(limit = 10): Promise<RecentTransaction[]> {
  const db = getDb();
  return db.query(`
    SELECT bt.id, bt.date, bt.description,
      COALESCE(bt.credit, bt.debit, 0) as amount,
      CASE WHEN bt.credit > 0 THEN 'credit' ELSE 'debit' END as type,
      e.category, COALESCE(e.flagged, 0) as flagged
    FROM bank_transactions bt
    LEFT JOIN expenses e ON bt.matched_expense_id::integer = e.id
    ORDER BY bt.date DESC LIMIT $1
  `, [limit]);
}

export async function getFlaggedItems(): Promise<FlaggedItem[]> {
  const db = getDb();
  return db.query(`SELECT id,date,vendor,amount,category FROM expenses WHERE flagged=1 ORDER BY date DESC LIMIT 10`);
}

export async function getCategoryBreakdown(periodStart?: string, periodEnd?: string): Promise<CategoryTotal[]> {
  const db = getDb();
  const { start, end } = monthBounds(0);
  const s = periodStart ?? start;
  const e = periodEnd   ?? end;
  return db.query(
    `SELECT category, SUM(amount) as total FROM expenses WHERE date>=$1 AND date<=$2 GROUP BY category ORDER BY total DESC`,
    [s, e]
  );
}

export async function getMonthlyTrend(): Promise<MonthlyPoint[]> {
  const db = getDb();
  const points: MonthlyPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const { start, end } = monthBounds(-i);
    const label = new Date(start).toLocaleDateString('en-CA', { month: 'short' });
    const exp = await db.get(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE date>=$1 AND date<=$2`, [start, end]);
    const rev = await db.get(`SELECT COALESCE(SUM(credit),0) as v FROM bank_transactions WHERE date>=$1 AND date<=$2 AND credit>0`, [start, end]);
    points.push({ month: label, expenses: parseFloat(exp?.v || 0), revenue: parseFloat(rev?.v || 0) });
  }
  return points;
}

export async function getMonthlyBreakdown() {
  const db = getDb();
  const { start, end } = monthBounds(0);
  return db.query(
    `SELECT category, SUM(amount) as total FROM expenses WHERE date>=$1 AND date<=$2 GROUP BY category ORDER BY total DESC`,
    [start, end]
  ) as Promise<{category:string; total:number}[]>;
}
