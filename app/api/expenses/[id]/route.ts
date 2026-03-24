import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db   = getDb();
    const id   = parseInt(params.id);
    const body = await req.json();

    // Build update pairs — map scope→business_personal, handle hst_included
    const pairs: [string, unknown][] = [];
    const allowed = ['category','flagged','vendor','amount','date','hst_amount','notes','t2125_line'];

    for (const [k, v] of Object.entries(body)) {
      if (k === 'scope')        { pairs.push(['business_personal', v]); }
      else if (k === 'hst_included') { /* handled below */ }
      else if (allowed.includes(k)) { pairs.push([k, v]); }
    }

    // Recalculate hst_amount when toggling hst_included
    if ('hst_included' in body) {
      const exp = db.prepare('SELECT amount FROM expenses WHERE id=?').get(id) as { amount: number } | null;
      const hst = body.hst_included && exp ? +(exp.amount * (13 / 113)).toFixed(2) : null;
      pairs.push(['hst_amount', hst]);
    }

    if (pairs.length === 0) return NextResponse.json({ error: 'No valid fields' }, { status: 400 });

    const setClauses = pairs.map(([k]) => `${k}=?`).join(', ');
    const values     = pairs.map(([, v]) => v);
    db.prepare(`UPDATE expenses SET ${setClauses} WHERE id=?`).run(...values, id);

    // Sync hst_ledger whenever hst_amount changes
    if (pairs.some(([k]) => k === 'hst_amount')) {
      const exp = db.prepare('SELECT date,vendor,hst_amount FROM expenses WHERE id=?').get(id) as any;
      db.prepare('DELETE FROM hst_ledger WHERE expense_id=?').run(id);
      if (exp?.hst_amount && exp.hst_amount > 0) {
        db.prepare(`INSERT INTO hst_ledger (date,type,hst_amount,expense_id,description) VALUES (?,'paid',?,?,?)`
        ).run(exp.date, exp.hst_amount, id, exp.vendor);
      }
    }

    const updated = db.prepare(
      'SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses WHERE id=?'
    ).get(id);
    return NextResponse.json({ data: updated });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    const id = parseInt(params.id);
    db.prepare('DELETE FROM hst_ledger WHERE expense_id=?').run(id);
    db.prepare('DELETE FROM expenses WHERE id=?').run(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
