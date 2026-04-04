import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const q = new URL(req.url).searchParams.get('q') || '';
    if (q.length < 2) return NextResponse.json({ transactions: [], expenses: [], documents: [] });

    const db = getDb();
    const like = `%${q}%`;

    const [transactions, expenses, documents] = await Promise.all([
      db.query(`
        SELECT bt.*, a.name as account_name FROM bank_transactions bt
        LEFT JOIN accounts a ON bt.account_id = a.id
        WHERE bt.description ILIKE $1 OR bt.category ILIKE $2 OR bt.notes ILIKE $3
        ORDER BY bt.date DESC LIMIT 50
      `, [like, like, like]),
      db.query(`
        SELECT * FROM expenses
        WHERE vendor ILIKE $1 OR category ILIKE $2 OR notes ILIKE $3
        ORDER BY date DESC LIMIT 50
      `, [like, like, like]),
      db.query(`
        SELECT * FROM documents
        WHERE name ILIKE $1 OR notes ILIKE $2 OR uploaded_by ILIKE $3
        ORDER BY uploaded_at DESC LIMIT 20
      `, [like, like, like]),
    ]);

    return NextResponse.json({ transactions, expenses, documents });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
