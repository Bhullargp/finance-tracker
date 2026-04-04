import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// GET /api/vendors?q=shell&limit=20
// Returns distinct vendors from bank_transactions with match counts
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim() || '';
  const limit = Math.min(parseInt(searchParams.get('limit') || '30'), 100);

  const db = getDb();

  const rows = q
    ? await db.query(
        `SELECT description as vendor,
                COUNT(*) as count,
                SUM(COALESCE(debit,0)) as total_debit,
                MAX(date) as last_seen,
                category,
                scope
         FROM bank_transactions
         WHERE description ILIKE $1
         GROUP BY description, category, scope
         ORDER BY count DESC
         LIMIT $2`,
        [`%${q}%`, limit]
      )
    : await db.query(
        `SELECT description as vendor,
                COUNT(*) as count,
                SUM(COALESCE(debit,0)) as total_debit,
                MAX(date) as last_seen,
                category,
                scope
         FROM bank_transactions
         GROUP BY description, category, scope
         ORDER BY count DESC
         LIMIT $1`,
        [limit]
      );

  return NextResponse.json(rows);
}

// POST /api/vendors — preview how many transactions match a pattern
export async function POST(req: NextRequest) {
  const { pattern } = await req.json();
  if (!pattern?.trim()) return NextResponse.json({ count: 0 });

  const db = getDb();
  const row = await db.get(
    `SELECT COUNT(*) as count FROM bank_transactions WHERE description ILIKE $1`,
    [`%${pattern}%`]
  );
  return NextResponse.json({ count: parseInt(row?.count || '0') });
}
