import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import fs from 'fs';
import path from 'path';
import { homedir } from 'os';

const RECEIPTS_DIR = path.join(homedir(), '.openclaw', 'workspace', 'finance-receipts');

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type. Use JPG, PNG, WebP, or PDF.' }, { status: 400 });
    }

    const ext = file.name.endsWith('.pdf') ? '.pdf' : file.type === 'image/png' ? '.png' : '.jpg';
    const filename = `txn_${params.id}_${Date.now()}${ext}`;
    const filePath = path.join(RECEIPTS_DIR, filename);

    if (!fs.existsSync(RECEIPTS_DIR)) fs.mkdirSync(RECEIPTS_DIR, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    const db = getDb();
    await db.run(`UPDATE bank_transactions SET receipt_path = $1 WHERE id = $2`, [filename, params.id]);

    return NextResponse.json({ success: true, receipt_path: filename });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getDb();
    const row = await db.get(`SELECT receipt_path FROM bank_transactions WHERE id = $1`, [params.id]) as any;
    if (row?.receipt_path) {
      const filePath = path.join(RECEIPTS_DIR, row.receipt_path);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await db.run(`UPDATE bank_transactions SET receipt_path = NULL WHERE id = $1`, [params.id]);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
