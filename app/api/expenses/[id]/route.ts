import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db   = getDb();
    const id   = parseInt(params.id);
    const body = await req.json();

    const pairs: [string, unknown][] = [];
    const allowed = ['category','flagged','vendor','amount','date','hst_amount','notes','t2125_line'];

    for (const [k, v] of Object.entries(body)) {
      if (k === 'scope')         { pairs.push(['business_personal', v]); }
      else if (k === 'hst_included') { /* handled below */ }
      else if (allowed.includes(k))  { pairs.push([k, v]); }
    }

    if ('hst_included' in body) {
      const exp = await db.get('SELECT amount FROM expenses WHERE id=$1', [id]) as { amount: number } | undefined;
      const hst = body.hst_included && exp ? +(exp.amount * (13 / 113)).toFixed(2) : null;
      pairs.push(['hst_amount', hst]);
    }

    if (pairs.length === 0) return NextResponse.json({ error: 'No valid fields' }, { status: 400 });

    let idx = 1;
    const setClauses = pairs.map(([k]) => `${k}=$${idx++}`).join(', ');
    const values     = pairs.map(([, v]) => v);
    values.push(id);
    await db.run(`UPDATE expenses SET ${setClauses} WHERE id=$${idx}`, values);

    if (pairs.some(([k]) => k === 'hst_amount')) {
      const exp = await db.get('SELECT date,vendor,hst_amount FROM expenses WHERE id=$1', [id]) as any;
      await db.run('DELETE FROM hst_ledger WHERE expense_id=$1', [id]);
      if (exp?.hst_amount && exp.hst_amount > 0) {
        await db.run(
          `INSERT INTO hst_ledger (date, type, hst_amount, expense_id, description) VALUES ($1, 'paid', $2, $3, $4)`,
          [exp.date, exp.hst_amount, id, exp.vendor]
        );
      }
    }

    const updated = await db.get(
      'SELECT id,date,vendor,amount,category,business_personal as scope,hst_amount,flagged,notes FROM expenses WHERE id=$1',
      [id]
    );
    return NextResponse.json({ data: updated });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    const id = parseInt(params.id);
    await db.run('DELETE FROM hst_ledger WHERE expense_id=$1', [id]);
    await db.run('DELETE FROM expenses WHERE id=$1', [id]);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
