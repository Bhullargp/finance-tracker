import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    const cats = await db.query(`SELECT * FROM categories ORDER BY is_system DESC, name ASC`);
    return NextResponse.json(cats);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, color, icon, t2125_line, scope } = await req.json();
    if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 });
    const db = getDb();
    const result = await db.run(
      `INSERT INTO categories (name, color, icon, t2125_line, scope, is_system)
       VALUES ($1, $2, $3, $4, $5, 0) RETURNING id`,
      [name.trim(), color || '#818CF8', icon || '📁', t2125_line || null, scope || 'both']
    );
    return NextResponse.json({ id: result.rows?.[0]?.id });
  } catch (err: any) {
    if (err.code === '23505') return NextResponse.json({ error: 'Category already exists' }, { status: 409 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
