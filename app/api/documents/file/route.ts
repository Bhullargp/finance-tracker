import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { homedir } from 'os';

const DOCS_DIR = path.join(homedir(), '.openclaw', 'workspace', 'finance-receipts');

export async function GET(req: NextRequest) {
  const key = new URL(req.url).searchParams.get('key');
  if (!key || key.includes('..')) return NextResponse.json({ error: 'Invalid' }, { status: 400 });
  try {
    const buf = await readFile(path.join(DOCS_DIR, key));
    const ext = key.split('.').pop()?.toLowerCase() || '';
    const ct = ext === 'pdf' ? 'application/pdf'
             : ext === 'png' ? 'image/png'
             : ['jpg','jpeg'].includes(ext) ? 'image/jpeg'
             : 'application/octet-stream';
    return new NextResponse(buf, { headers: { 'Content-Type': ct, 'Cache-Control': 'private,max-age=3600' } });
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
