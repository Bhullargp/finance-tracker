import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    const d = await req.json();
    const updates: string[] = [];
    const values: any[] = [];
    let idx = 1;

    const fields = ['name','amount','currency','frequency','next_billing','category','scope','hst_eligible','active','vendor','notes'];
    for (const f of fields) {
      if (d[f] !== undefined) { updates.push(`${f} = $${idx++}`); values.push(d[f]); }
    }
    if (!updates.length) return NextResponse.json({ success: true });
    values.push(parseInt(params.id));
    await db.run(`UPDATE subscriptions SET ${updates.join(', ')} WHERE id = $${idx}`, values);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    await db.run('DELETE FROM subscriptions WHERE id = $1', [parseInt(params.id)]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
