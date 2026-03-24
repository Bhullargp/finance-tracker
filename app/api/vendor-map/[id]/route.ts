import { NextRequest, NextResponse } from 'next/server';
import { updateVendorRule, deleteVendorRule } from '@/lib/settings';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json();
    await updateVendorRule(parseInt(params.id), data);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating vendor rule:', error);
    return NextResponse.json(
      { error: 'Failed to update vendor rule' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await deleteVendorRule(parseInt(params.id));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting vendor rule:', error);
    return NextResponse.json(
      { error: 'Failed to delete vendor rule' },
      { status: 500 }
    );
  }
}
