import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { unlink } from 'fs/promises';
import path from 'path';
import { homedir } from 'os';

const DOCS_DIR = path.join(homedir(), '.openclaw', 'workspace', 'finance-receipts');

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const db = getDb();
  const doc = await db.get('SELECT * FROM documents WHERE id = $1', [parseInt(params.id)]);
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(doc);
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    const doc = await db.get('SELECT * FROM documents WHERE id = $1', [parseInt(params.id)]) as any;
    if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    if (doc.storage === 'local') {
      try { await unlink(path.join(DOCS_DIR, doc.file_key)); } catch {}
    }
    await db.run('DELETE FROM documents WHERE id = $1', [parseInt(params.id)]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
