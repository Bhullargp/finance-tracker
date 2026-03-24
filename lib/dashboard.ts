'use server';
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

export async function getDashboardStats(): Promise<DashboardStats> {
  const db = getDb();
  const { start, end } = monthBounds(0);

  const bal    = db.prepare(`SELECT COALESCE(SUM(credit),0)-COALESCE(SUM(debit),0) as v FROM bank_transactions`).get() as {v:number};
  const rev    = db.prepare(`SELECT COALESCE(SUM(credit),0) as v FROM bank_transactions WHERE date>=? AND date<=? AND credit>0`).get(start,end) as {v:number};
  const exp    = db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE date>=? AND date<=?`).get(start,end) as {v:number};
  const cnt    = db.prepare(`SELECT COUNT(*) as v FROM expenses WHERE date>=? AND date<=?`).get(start,end) as {v:number};
  const flags  = db.prepare(`SELECT COUNT(*) as v FROM expenses WHERE flagged=1`).get() as {v:number};
  const hst    = db.prepare(`SELECT COALESCE(SUM(CASE WHEN type='collected' THEN hst_amount ELSE 0 END),0) as c, COALESCE(SUM(CASE WHEN type='paid' THEN hst_amount ELSE 0 END),0) as p FROM hst_ledger`).get() as {c:number;p:number};

  return {
    totalBalance: bal.v||0, monthlyRevenue: rev.v||0, monthlyExpenses: exp.v||0,
    hstCollected: hst.c||0, hstPaid: hst.p||0, hstNetOwing: (hst.c||0)-(hst.p||0),
    expenseCount: cnt.v||0, flaggedCount: flags.v||0,
  };
}

export async function getRecentExpenses(limit = 12) {
  const db = getDb();
  return db.prepare(`SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged FROM expenses ORDER BY date DESC LIMIT ?`).all(limit) as {
    id:number; date:string; vendor:string; amount:number; category:string;
    scope:string; hst_amount:number|null; flagged:number;
  }[];
}

export async function getRecentTransactions(limit = 10): Promise<RecentTransaction[]> {
  const db = getDb();
  return db.prepare(`
    SELECT bt.id, bt.date, bt.description,
      COALESCE(bt.credit,bt.debit,0) as amount,
      CASE WHEN bt.credit>0 THEN 'credit' ELSE 'debit' END as type,
      e.category, COALESCE(e.flagged,0) as flagged
    FROM bank_transactions bt
    LEFT JOIN expenses e ON bt.matched_expense_id=e.id
    ORDER BY bt.date DESC LIMIT ?
  `).all(limit) as RecentTransaction[];
}

export async function getFlaggedItems(): Promise<FlaggedItem[]> {
  const db = getDb();
  return db.prepare(`SELECT id,date,vendor,amount,category FROM expenses WHERE flagged=1 ORDER BY date DESC LIMIT 10`).all() as FlaggedItem[];
}

export async function getCategoryBreakdown(): Promise<CategoryTotal[]> {
  const db = getDb();
  const { start, end } = monthBounds(0);
  return db.prepare(`SELECT category, SUM(amount) as total FROM expenses WHERE date>=? AND date<=? GROUP BY category ORDER BY total DESC`).all(start,end) as CategoryTotal[];
}

export async function getMonthlyTrend(): Promise<MonthlyPoint[]> {
  const db = getDb();
  const points: MonthlyPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const { start, end } = monthBounds(-i);
    const label = new Date(start).toLocaleDateString('en-CA', { month: 'short' });
    const exp = db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE date>=? AND date<=?`).get(start,end) as {v:number};
    const rev = db.prepare(`SELECT COALESCE(SUM(credit),0) as v FROM bank_transactions WHERE date>=? AND date<=? AND credit>0`).get(start,end) as {v:number};
    points.push({ month: label, expenses: exp.v||0, revenue: rev.v||0 });
  }
  return points;
}

export async function getMonthlyBreakdown() {
  const db = getDb();
  const { start, end } = monthBounds(0);
  return db.prepare(`SELECT category, SUM(amount) as total FROM expenses WHERE date>=? AND date<=? GROUP BY category ORDER BY total DESC`).all(start,end) as {category:string;total:number}[];
}
