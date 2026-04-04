import { NextResponse } from 'next/server';
import { getReviewQueue, getReviewCount, applyRulesToAll } from '@/lib/transactions';

export async function GET() {
  try {
    const [items, count] = await Promise.all([getReviewQueue(), getReviewCount()]);
    return NextResponse.json({ items, count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST() {
  try {
    const matched = await applyRulesToAll();
    const count = await getReviewCount();
    return NextResponse.json({ matched, remaining: count });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
