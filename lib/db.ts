import { Pool } from 'pg';

const pool = new Pool({
  host: '127.0.0.1',
  port: 5432,
  user: 'dispatch_user',
  password: 'karandeep@',
  database: 'masterdb',
  options: '-c search_path=finance',
  max: 10,
});

// Helper that mimics the dispatch-main db() pattern
export function getDb() {
  return {
    async query(sql: string, params: any[] = []) {
      const result = await pool.query(sql, params);
      return result.rows;
    },
    async get(sql: string, params: any[] = []) {
      const result = await pool.query(sql, params);
      return result.rows[0] ?? undefined;
    },
    async run(sql: string, params: any[] = []) {
      const result = await pool.query(sql, params);
      return { changes: result.rowCount ?? 0, rows: result.rows };
    },
  };
}

export default pool;

// ── Types ──────────────────────────────────────────────────────────────────────
export interface Expense {
  id: number;
  vendor: string;
  amount: number;
  date: string;
  category: string;
  scope: string;
  t2125_line: string | null;
  hst_amount: number | null;
  flagged: number;
  receipt_path: string | null;
}

export interface BankTransaction {
  id: number;
  account_id: string;
  date: string;
  description: string;
  debit: number | null;
  credit: number | null;
  matched_expense_id: string | null;
  receipt_path: string | null;
  category: string | null;
  scope: string;
  hst_eligible: number;
  hst_amount: number;
  status: 'needs_review' | 'auto_categorized' | 'confirmed';
  notes: string | null;
  uploaded_by: string | null;
  account_name?: string;
}

export interface Document {
  id: number;
  name: string;
  file_key: string;
  file_url: string | null;
  file_type: string | null;
  file_size: number | null;
  storage: string;
  uploaded_by: string;
  uploaded_at: string;
  linked_tx_id: number | null;
  doc_type: string;
  notes: string | null;
}

export interface Subscription {
  id: number;
  name: string;
  amount: number;
  currency: string;
  frequency: string;
  next_billing: string | null;
  category: string | null;
  scope: string;
  hst_eligible: number;
  active: number;
  vendor: string | null;
  notes: string | null;
}

export interface Account {
  id: string;
  bank: string;
  name: string;
  type: string;
  scope?: string;
  description?: string;
}

export interface HstLedger {
  id: number;
  date: string;
  type: string;
  hst_amount: number;
}
