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
    const params: (string | number)[] = [];

    if (scope)    { where += ' AND business_personal=?'; params.push(scope); }
    if (flagged)  { where += ' AND flagged=1'; }
    if (category) { where += ' AND category=?'; params.push(category); }
    if (search)   { where += ' AND (vendor LIKE ? OR category LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (from)     { where += ' AND date>=?'; params.push(from); }
    if (to)       { where += ' AND date<=?'; params.push(to); }

    const countRow = db.prepare(`SELECT COUNT(*) as c FROM expenses ${where}`).get(...params) as { c: number };
    const rows = db.prepare(
      `SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses ${where} ORDER BY date DESC LIMIT ? OFFSET ?`
    ).all(...params, limit, offset);

    return NextResponse.json({ data: rows, total: countRow.c });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb();
    const b  = await req.json();
    const hst = b.hst_included && b.amount ? +(parseFloat(b.amount) * (13 / 113)).toFixed(2) : null;

    const result = db.prepare(`
      INSERT INTO expenses (date, vendor, amount, category, business_personal, hst_amount, t2125_line, flagged, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      b.date || new Date().toISOString().split('T')[0],
      b.vendor || '', +(b.amount || 0),
      b.category || 'Other',
      b.scope || 'business',
      hst, b.t2125_line || null, b.notes || null,
    );

    if (hst && hst > 0) {
      db.prepare(`INSERT INTO hst_ledger (date,type,hst_amount,expense_id,description) VALUES (?,'paid',?,?,?)`)
        .run(b.date || new Date().toISOString().split('T')[0], hst, result.lastInsertRowid, b.vendor);
    }

    const row = db.prepare(
      'SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses WHERE id=?'
    ).get(result.lastInsertRowid);

    return NextResponse.json({ data: row }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
