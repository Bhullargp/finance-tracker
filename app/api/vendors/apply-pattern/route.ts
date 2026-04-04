import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// POST /api/vendors/apply-pattern
// Creates or updates a vendor rule and immediately applies it to all matching transactions
export async function POST(req: NextRequest) {
  const { pattern, vendor_name, category, scope, hst_claimable } = await req.json();
  if (!pattern?.trim() || !category) {
    return NextResponse.json({ error: 'pattern and category required' }, { status: 400 });
  }

  const db = getDb();

  // Upsert vendor rule (check if pattern already exists)
  const existing = await db.get(`SELECT id FROM vendor_learning WHERE vendor_pattern ILIKE $1`, [pattern.trim()]);
  if (existing) {
    await db.run(
      `UPDATE vendor_learning SET vendor_name=$1, category=$2, scope=$3, hst_claimable=$4 WHERE id=$5`,
      [vendor_name || pattern.trim(), category, scope || 'business', hst_claimable ? 1 : 0, existing.id]
    );
  } else {
    await db.run(
      `INSERT INTO vendor_learning (vendor_pattern, vendor_name, category, scope, hst_claimable, times_seen, confidence)
       VALUES ($1, $2, $3, $4, $5, 0, 1.0)`,
      [pattern.trim(), vendor_name || pattern.trim(), category, scope || 'business', hst_claimable ? 1 : 0]
    );
  }

  // Apply to all matching bank_transactions that are uncategorized or needs_review
  const result = await db.run(
    `UPDATE bank_transactions
     SET category = $1,
         scope = $2,
         hst_eligible = $3,
         status = 'auto_categorized'
     WHERE description ILIKE $4
       AND (status = 'needs_review' OR status IS NULL OR category IS NULL OR category = 'Uncategorized')`,
    [category, scope || 'business', hst_claimable ? 1 : 0, `%${pattern.trim()}%`]
  );

  return NextResponse.json({ matched: result.changes });
}
