import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    const subs = await db.query('SELECT * FROM subscriptions ORDER BY active DESC, next_billing ASC');
    return NextResponse.json(subs);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb();
    const d = await req.json();
    const result = await db.run(`
      INSERT INTO subscriptions (name, amount, currency, frequency, next_billing, category, scope, hst_eligible, vendor, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id
    `, [d.name, d.amount, d.currency || 'CAD', d.frequency || 'monthly',
        d.next_billing || null, d.category || null, d.scope || 'personal',
        d.hst_eligible || 0, d.vendor || null, d.notes || null]);
    return NextResponse.json({ id: result.rows?.[0]?.id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
