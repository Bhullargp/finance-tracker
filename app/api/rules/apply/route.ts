import { NextResponse } from 'next/server';
import { applyRulesToAll } from '@/lib/transactions';

export async function POST() {
  try {
    const matched = await applyRulesToAll();
    return NextResponse.json({ matched });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
