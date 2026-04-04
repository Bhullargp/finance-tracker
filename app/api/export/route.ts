import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();

    const [expenses, transactions, vendorRules, accounts] = await Promise.all([
      db.query('SELECT * FROM expenses ORDER BY date DESC'),
      db.query('SELECT * FROM bank_transactions ORDER BY date DESC'),
      db.query('SELECT * FROM vendor_learning ORDER BY category'),
      db.query('SELECT * FROM accounts ORDER BY scope, name'),
    ]);

    const toCSV = (rows: any[]) => {
      if (!rows.length) return '';
      const headers = Object.keys(rows[0]).join(',');
      const lines = rows.map(row =>
        Object.values(row).map(v => v === null ? '' : `"${String(v).replace(/"/g, '""')}"`).join(',')
      );
      return [headers, ...lines].join('\n');
    };

    const csvContent = [
      '=== EXPENSES ===', toCSV(expenses), '',
      '=== BANK TRANSACTIONS ===', toCSV(transactions), '',
      '=== VENDOR RULES ===', toCSV(vendorRules), '',
      '=== ACCOUNTS ===', toCSV(accounts),
    ].join('\n');

    const filename = `finance-export-${new Date().toISOString().split('T')[0]}.csv`;
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting data:', error);
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
  }
}
