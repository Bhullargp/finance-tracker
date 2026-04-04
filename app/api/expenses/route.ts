import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(req.url);
    const limit    = parseInt(searchParams.get('limit')  || '100');
    const offset   = parseInt(searchParams.get('offset') || '0');
    const scope    = searchParams.get('scope');
    const flagged  = searchParams.get('flagged');
    const category = searchParams.get('category');
    const search   = searchParams.get('search');
    const from     = searchParams.get('from');
    const to       = searchParams.get('to');

    let where = 'WHERE 1=1';
    const params: any[] = [];
    let idx = 1;

    if (scope)    { where += ` AND business_personal=$${idx++}`; params.push(scope); }
    if (flagged)  { where += ' AND flagged=1'; }
    if (category) { where += ` AND category=$${idx++}`; params.push(category); }
    if (search)   { where += ` AND (vendor ILIKE $${idx} OR category ILIKE $${idx+1})`; params.push(`%${search}%`, `%${search}%`); idx += 2; }
    if (from)     { where += ` AND date>=$${idx++}`; params.push(from); }
    if (to)       { where += ` AND date<=$${idx++}`; params.push(to); }

    const countRow = await db.get(`SELECT COUNT(*) as c FROM expenses ${where}`, params);
    const rows = await db.query(
      `SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses ${where} ORDER BY date DESC LIMIT $${idx} OFFSET $${idx+1}`,
      [...params, limit, offset]
    );

    return NextResponse.json({ data: rows, total: parseInt(countRow?.c ?? '0') });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb();
    const b = await req.json();
    const hst = b.hst_included && b.amount ? +(parseFloat(b.amount) * (13 / 113)).toFixed(2) : null;

    const result = await db.run(`
      INSERT INTO expenses (date, vendor, amount, category, business_personal, hst_amount, t2125_line, flagged, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8)
      RETURNING id
    `, [
      b.date || new Date().toISOString().split('T')[0],
      b.vendor || '', +(b.amount || 0),
      b.category || 'Other',
      b.scope || 'business',
      hst, b.t2125_line || null, b.notes || null,
    ]);

    const newId = result.rows?.[0]?.id;

    if (hst && hst > 0 && newId) {
      await db.run(
        `INSERT INTO hst_ledger (date, type, hst_amount, expense_id, description) VALUES ($1, 'paid', $2, $3, $4)`,
        [b.date || new Date().toISOString().split('T')[0], hst, newId, b.vendor]
      );
    }

    const row = await db.get(
      'SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses WHERE id=$1',
      [newId]
    );
    return NextResponse.json({ data: row }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
