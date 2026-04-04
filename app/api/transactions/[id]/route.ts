import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { updateTransaction } from '@/lib/transactions';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const data = await req.json();
    await updateTransaction(id, data);

    // Recalculate HST amount if toggling hst_eligible
    if (data.hst_eligible !== undefined) {
      const db = getDb();
      const tx = await db.get('SELECT debit, credit FROM bank_transactions WHERE id = $1', [id]);
      if (tx) {
        const amount = tx.debit || tx.credit || 0;
        const hst = data.hst_eligible ? parseFloat((amount * (13 / 113)).toFixed(2)) : 0;
        await db.run('UPDATE bank_transactions SET hst_amount = $1 WHERE id = $2', [hst, id]);
      }
    }

    const db = getDb();
    const updated = await db.get('SELECT * FROM bank_transactions WHERE id = $1', [id]);
    return NextResponse.json({ success: true, data: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    await db.run('DELETE FROM bank_transactions WHERE id = $1', [parseInt(params.id)]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
