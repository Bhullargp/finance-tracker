import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { homedir } from 'os';

const DOCS_DIR = path.join(homedir(), '.openclaw', 'workspace', 'finance-receipts');

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const url = new URL(req.url);
    const type = url.searchParams.get('type');
    const docs = type
      ? await db.query('SELECT * FROM documents WHERE doc_type = $1 ORDER BY uploaded_at DESC', [type])
      : await db.query('SELECT * FROM documents ORDER BY uploaded_at DESC');
    return NextResponse.json(docs);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await mkdir(DOCS_DIR, { recursive: true });
    const form = await req.formData();
    const file = form.get('file') as File;
    const uploadedBy  = form.get('uploaded_by') as string || 'Gurneet';
    const docType     = form.get('doc_type') as string || 'receipt';
    const linkedTxId  = form.get('linked_tx_id') ? parseInt(form.get('linked_tx_id') as string) : null;
    const notes       = form.get('notes') as string || null;

    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const ext = file.name.split('.').pop() || 'bin';
    const fileKey = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = path.join(DOCS_DIR, fileKey);
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    const db = getDb();
    const result = await db.run(`
      INSERT INTO documents (name, file_key, file_type, file_size, storage, uploaded_by, doc_type, linked_tx_id, notes)
      VALUES ($1, $2, $3, $4, 'local', $5, $6, $7, $8)
      RETURNING id
    `, [file.name, fileKey, file.type, file.size, uploadedBy, docType, linkedTxId, notes]);

    return NextResponse.json({ id: result.rows?.[0]?.id, file_key: fileKey });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
