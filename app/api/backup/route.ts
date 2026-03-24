import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { homedir } from 'os';

export async function GET() {
  try {
    const dbPath = path.join(homedir(), '.openclaw', 'workspace', 'life.db');

    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: 'Database file not found' }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(dbPath);
    const filename = `life-backup-${new Date().toISOString().split('T')[0]}.db`;

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/x-sqlite3',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Backup error:', error);
    return NextResponse.json({ error: 'Failed to backup database' }, { status: 500 });
  }
}
