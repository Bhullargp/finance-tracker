export const dynamic = 'force-dynamic';
import MainLayout from '../main-layout';
import ExpensesClient from './ExpensesClient';
import { getDb } from '@/lib/db';

async function getInitialExpenses() {
  const db = getDb();
  return db.query(`SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses ORDER BY date DESC LIMIT 100`);
}
async function getCategories() {
  const db = getDb();
  const rows = await db.query(`SELECT DISTINCT category FROM expenses WHERE category IS NOT NULL ORDER BY category`);
  return (rows as {category:string}[]).map(r => r.category);
}

export default async function ExpensesPage() {
  const [expenses, categories] = await Promise.all([getInitialExpenses(), getCategories()]);
  return (
    <MainLayout>
      <ExpensesClient initialExpenses={expenses as any[]} categories={categories}/>
    </MainLayout>
  );
}
