import { NextRequest, NextResponse } from 'next/server';
import { cleanupOldData } from '@/lib/settings';

export async function POST(request: NextRequest) {
  try {
    const { years } = await request.json();

    if (!years || years < 1 || years > 10) {
      return NextResponse.json(
        { error: 'Invalid years parameter. Must be between 1 and 10.' },
        { status: 400 }
      );
    }

    const deleted = await cleanupOldData(years);

    return NextResponse.json({
      success: true,
      deletedRecords: deleted,
      message: `Deleted ${deleted} records older than ${years} years`
    });
  } catch (error) {
    console.error('Error cleaning up data:', error);
    return NextResponse.json(
      { error: 'Failed to cleanup data' },
      { status: 500 }
    );
  }
}
