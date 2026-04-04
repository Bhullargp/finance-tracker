import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { homedir } from 'os';

const RECEIPTS_DIR = path.join(homedir(), '.openclaw', 'workspace', 'finance-receipts');
// Also allow files from the life_documents folder
const LIFE_DOCS_DIR = path.join(homedir(), '.openclaw', 'workspace', 'life_documents');

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get('name');
  if (!name) return NextResponse.json({ error: 'Missing name' }, { status: 400 });

  // Prevent path traversal
  const safeName = path.basename(name);

  let filePath = path.join(RECEIPTS_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(LIFE_DOCS_DIR, safeName);
  }
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType =
    ext === '.pdf'  ? 'application/pdf' :
    ext === '.png'  ? 'image/png' :
    ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' :
    ext === '.webp' ? 'image/webp' :
    'application/octet-stream';

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
