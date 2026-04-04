import { getDb, BankTransaction, Account } from './db';

export async function getTransactions(limit = 500, offset = 0): Promise<BankTransaction[]> {
  const db = getDb();
  return db.query(`
    SELECT bt.*, a.name as account_name
    FROM bank_transactions bt
    LEFT JOIN accounts a ON bt.account_id = a.id
    ORDER BY bt.date DESC
    LIMIT $1 OFFSET $2
  `, [limit, offset]);
}

export async function getReviewQueue(): Promise<BankTransaction[]> {
  const db = getDb();
  return db.query(`
    SELECT bt.*, a.name as account_name
    FROM bank_transactions bt
    LEFT JOIN accounts a ON bt.account_id = a.id
    WHERE bt.status = 'needs_review' AND (bt.debit > 0 OR bt.credit > 0)
    ORDER BY bt.date DESC
  `);
}

export async function getReviewCount(): Promise<number> {
  const db = getDb();
  const row = await db.get(
    `SELECT COUNT(*) as c FROM bank_transactions WHERE status = 'needs_review'`
  );
  return parseInt(row?.c ?? '0');
}

export async function updateTransaction(id: number, data: {
  category?: string;
  scope?: string;
  hst_eligible?: number;
  hst_amount?: number;
  status?: string;
  notes?: string;
}) {
  const db = getDb();
  const updates: string[] = [];
  const values: any[] = [];
  let idx = 1;

  if (data.category    !== undefined) { updates.push(`category = $${idx++}`);    values.push(data.category); }
  if (data.scope       !== undefined) { updates.push(`scope = $${idx++}`);       values.push(data.scope); }
  if (data.hst_eligible !== undefined) { updates.push(`hst_eligible = $${idx++}`); values.push(data.hst_eligible); }
  if (data.hst_amount  !== undefined) { updates.push(`hst_amount = $${idx++}`);  values.push(data.hst_amount); }
  if (data.status      !== undefined) { updates.push(`status = $${idx++}`);      values.push(data.status); }
  if (data.notes       !== undefined) { updates.push(`notes = $${idx++}`);       values.push(data.notes); }

  if (updates.length === 0) return;
  values.push(id);
  await db.run(`UPDATE bank_transactions SET ${updates.join(', ')} WHERE id = $${idx}`, values);
}

// Apply vendor rules to a single transaction — returns matched rule or null
export async function applyVendorRules(description: string): Promise<{
  category: string; scope: string; hst_eligible: number;
} | null> {
  const db = getDb();
  const rules = await db.query(
    'SELECT * FROM vendor_learning ORDER BY confidence DESC, times_seen DESC'
  );

  const desc = description.toUpperCase();
  for (const rule of rules) {
    const pattern = (rule.vendor_pattern || '').toUpperCase();
    if (pattern && desc.includes(pattern)) {
      await db.run('UPDATE vendor_learning SET times_seen = times_seen + 1 WHERE id = $1', [rule.id]);
      return {
        category: rule.category,
        scope: rule.scope,
        hst_eligible: rule.hst_claimable || 0,
      };
    }
  }
  return null;
}

// Apply rules to ALL needs_review transactions
export async function applyRulesToAll(): Promise<number> {
  const db = getDb();
  const pending = await db.query(
    `SELECT id, description FROM bank_transactions WHERE status = 'needs_review'`
  );

  let matched = 0;
  for (const tx of pending) {
    const match = await applyVendorRules(tx.description || '');
    if (match) {
      await db.run(`
        UPDATE bank_transactions
        SET category = $1, scope = $2, hst_eligible = $3, status = 'auto_categorized'
        WHERE id = $4
      `, [match.category, match.scope, match.hst_eligible, tx.id]);
      matched++;
    }
  }
  return matched;
}

export async function getTransactionsByAccount(accountId: string): Promise<BankTransaction[]> {
  const db = getDb();
  return db.query(
    'SELECT * FROM bank_transactions WHERE account_id = $1 ORDER BY date DESC',
    [accountId]
  );
}

export async function getTransactionStats() {
  const db = getDb();
  return db.get(`
    SELECT
      COALESCE(SUM(credit), 0)  as "totalCredits",
      COALESCE(SUM(debit), 0)   as "totalDebits",
      COUNT(*)                   as count,
      SUM(CASE WHEN status = 'needs_review' THEN 1 ELSE 0 END) as "needsReview",
      SUM(CASE WHEN scope = 'business' THEN debit ELSE 0 END)   as "businessExpenses",
      SUM(CASE WHEN hst_eligible = 1 THEN hst_amount ELSE 0 END) as "totalHST"
    FROM bank_transactions
  `);
}

export async function getAccounts(): Promise<Account[]> {
  const db = getDb();
  return db.query('SELECT * FROM accounts ORDER BY scope, name');
}

export async function searchTransactions(q: string): Promise<BankTransaction[]> {
  const db = getDb();
  const like = `%${q}%`;
  return db.query(`
    SELECT bt.*, a.name as account_name
    FROM bank_transactions bt
    LEFT JOIN accounts a ON bt.account_id = a.id
    WHERE bt.description ILIKE $1 OR bt.category ILIKE $2 OR bt.notes ILIKE $3
    ORDER BY bt.date DESC LIMIT 100
  `, [like, like, like]);
}
