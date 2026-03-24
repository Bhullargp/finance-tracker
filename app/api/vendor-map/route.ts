import { NextRequest, NextResponse } from 'next/server';
import { getVendorRules, createVendorRule } from '@/lib/settings';

export async function GET() {
  try {
    const rules = await getVendorRules();
    return NextResponse.json(rules);
  } catch (error) {
    console.error('Error fetching vendor rules:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vendor rules' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    await createVendorRule(data);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error creating vendor rule:', error);
    return NextResponse.json(
      { error: 'Failed to create vendor rule' },
      { status: 500 }
    );
  }
}
