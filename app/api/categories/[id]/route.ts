import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { name, color, icon, t2125_line, scope } = await req.json();
    const db = getDb();
    await db.run(
      `UPDATE categories SET name=$1, color=$2, icon=$3, t2125_line=$4, scope=$5 WHERE id=$6`,
      [name, color, icon, t2125_line || null, scope || 'both', params.id]
    );
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    // Prevent deleting system categories
    const cat = await db.get(`SELECT is_system FROM categories WHERE id=$1`, [params.id]);
    if (cat?.is_system) return NextResponse.json({ error: 'Cannot delete system categories' }, { status: 403 });
    await db.run(`DELETE FROM categories WHERE id=$1`, [params.id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
