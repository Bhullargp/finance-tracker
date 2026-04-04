import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function POST() {
  const scriptPath = path.join(process.cwd(), 'scripts/import-tax-data.js');

  return new Promise<NextResponse>(resolve => {
    const lines: string[] = [];
    const proc = spawn(process.execPath, [scriptPath], {
      env: { ...process.env, HOME: process.env.HOME ?? '/Users/gurneet' },
    });

    proc.stdout.on('data', (d: Buffer) => {
      lines.push(...d.toString().split('\n').filter(Boolean));
    });
    proc.stderr.on('data', (d: Buffer) => {
      lines.push('ERROR: ' + d.toString().trim());
    });
    proc.on('close', (code: number) => {
      resolve(NextResponse.json({ ok: code === 0, lines }));
    });
    proc.on('error', (err: Error) => {
      resolve(NextResponse.json({ ok: false, lines: ['Failed to start import: ' + err.message] }, { status: 500 }));
    });
  });
}
