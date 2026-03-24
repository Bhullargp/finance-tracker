import MainLayout from '../main-layout';
import ExpensesClient from './ExpensesClient';
import { getDb } from '@/lib/db';

async function getInitialExpenses() {
  const db = getDb();
  return db.prepare(`SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses ORDER BY date DESC LIMIT 100`).all() as any[];
}
async function getCategories() {
  const db = getDb();
  return (db.prepare(`SELECT DISTINCT category FROM expenses WHERE category IS NOT NULL ORDER BY category`).all() as {category:string}[]).map(r => r.category);
}

export default async function ExpensesPage() {
  const [expenses, categories] = await Promise.all([getInitialExpenses(), getCategories()]);
  return (
    <MainLayout>
      <ExpensesClient initialExpenses={expenses} categories={categories}/>
    </MainLayout>
  );
}
