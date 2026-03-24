import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();

    // Export expenses
    const expensesStmt = db.prepare('SELECT * FROM expenses ORDER BY date DESC');
    const expenses = expensesStmt.all();

    // Export bank transactions
    const txStmt = db.prepare('SELECT * FROM bank_transactions ORDER BY date DESC');
    const transactions = txStmt.all();

    // Export vendor rules
    const vendorStmt = db.prepare('SELECT * FROM vendor_learning ORDER BY category');
    const vendorRules = vendorStmt.all();

    // Export accounts
    const accountsStmt = db.prepare('SELECT * FROM accounts ORDER BY scope, name');
    const accounts = accountsStmt.all();

    // Create CSV content
    const csvLines: string[] = [];

    // Helper to convert object to CSV line
    const toCSV = (obj: any) => {
      const headers = Object.keys(obj).join(',');
      const values = Object.values(obj).map(v =>
        v === null ? '' : `"${String(v).replace(/"/g, '""')}"`
      ).join(',');
      return `${headers}\n${values}`;
    };

    csvLines.push('=== EXPENSES ===');
    csvLines.push(toCSV(expenses[0] || {}));
    csvLines.push('');

    csvLines.push('=== BANK TRANSACTIONS ===');
    csvLines.push(toCSV(transactions[0] || {}));
    csvLines.push('');

    csvLines.push('=== VENDOR RULES ===');
    csvLines.push(toCSV(vendorRules[0] || {}));
    csvLines.push('');

    csvLines.push('=== ACCOUNTS ===');
    csvLines.push(toCSV(accounts[0] || {}));

    const csvContent = csvLines.join('\n');
    const filename = `finance-export-${new Date().toISOString().split('T')[0]}.csv`;

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting data:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}
