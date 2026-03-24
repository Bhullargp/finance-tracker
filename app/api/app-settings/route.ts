import { NextRequest, NextResponse } from 'next/server';
import { AppSettings } from '@/lib/settings';

export async function GET() {
  try {
    // Get settings from localStorage (client-side)
    const savedSettings = localStorage.getItem('appSettings');
    let settings: AppSettings = {
      theme: 'dark',
      defaultDateRange: '30d',
      currencyFormat: 'CAD',
    };

    if (savedSettings) {
      try {
        settings = { ...settings, ...JSON.parse(savedSettings) };
      } catch (error) {
        console.error('Error parsing saved settings:', error);
      }
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error fetching app settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch app settings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const settings = await request.json() as AppSettings;
    
    // Save to localStorage
    localStorage.setItem('appSettings', JSON.stringify(settings));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving app settings:', error);
    return NextResponse.json(
      { error: 'Failed to save app settings' },
      { status: 500 }
    );
  }
}