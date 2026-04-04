import { NextRequest, NextResponse } from 'next/server';

interface AppSettings {
  theme: 'dark' | 'light';
  defaultDateRange: '7d' | '30d' | '90d' | '1y' | 'all';
  currencyFormat: 'CAD' | 'USD';
}

// Settings are client-side only (localStorage) — this route is a no-op stub
export async function GET() {
  const defaults: AppSettings = { theme: 'dark', defaultDateRange: '30d', currencyFormat: 'CAD' };
  return NextResponse.json(defaults);
}

export async function POST(request: NextRequest) {
  await request.json(); // consume body
  return NextResponse.json({ success: true });
}
