export const dynamic = 'force-dynamic';
import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';
import { getReviewCount } from '@/lib/transactions';
import TransactionsClient from '@/components/TransactionsClient';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);

export default async function TransactionsPage() {
  const db = getDb();

  const [transactions, stats, reviewCount] = await Promise.all([
    db.query(`
      SELECT bt.id, bt.date, bt.description, bt.debit, bt.credit,
        bt.category, bt.scope, bt.hst_eligible, bt.hst_amount,
        bt.status, bt.notes, bt.receipt_path, bt.uploaded_by,
        a.name as account_name
      FROM bank_transactions bt
      LEFT JOIN accounts a ON bt.account_id = a.id
      ORDER BY bt.date DESC LIMIT 1000
    `),
    db.get(`
      SELECT
        COALESCE(SUM(credit), 0)   as credits,
        COALESCE(SUM(debit), 0)    as debits,
        COUNT(*)                    as count,
        SUM(CASE WHEN status = 'needs_review' OR status IS NULL THEN 1 ELSE 0 END) as needs_review,
        SUM(CASE WHEN receipt_path IS NOT NULL THEN 1 ELSE 0 END) as with_receipt
      FROM bank_transactions
    `),
    getReviewCount(),
  ]);

  const s = stats as any || { credits: 0, debits: 0, count: 0, needs_review: 0, with_receipt: 0 };

  return (
    <MainLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>Transactions</h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>
              {Number(s.count).toLocaleString()} imported · {s.needs_review} need review
            </p>
          </div>
          {reviewCount > 0 && (
            <a href="/review" style={{
              display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none',
              padding: '10px 18px', borderRadius: 12,
              background: 'rgba(245,158,11,0.12)', border: '0.5px solid rgba(245,158,11,0.35)',
              color: '#F59E0B', fontSize: 13, fontWeight: 700,
            }}>
              ⚠ {reviewCount} need review →
            </a>
          )}
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          {[
            { label: 'Total Imported', value: Number(s.count).toLocaleString(), color: 'rgba(255,255,255,0.8)' },
            { label: 'Total In',       value: CAD(parseFloat(s.credits)),       color: '#34D399' },
            { label: 'Total Out',      value: CAD(parseFloat(s.debits)),        color: '#F87171' },
            { label: 'Net',            value: CAD(parseFloat(s.credits) - parseFloat(s.debits)), color: parseFloat(s.credits) >= parseFloat(s.debits) ? '#34D399' : '#F87171' },
            { label: 'With Receipt',   value: `${s.with_receipt}`,             color: '#818CF8' },
          ].map(st => (
            <div key={st.label} style={{ padding: '12px 18px', background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 14, flex: 1 }}>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>{st.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: st.color, fontVariantNumeric: 'tabular-nums' }}>{st.value}</div>
            </div>
          ))}
        </div>

        {(transactions as any[]).length === 0 ? (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '60px 24px', textAlign: 'center' }}>
            <p style={{ fontSize: 40, marginBottom: 12 }}>🏦</p>
            <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>No transactions yet</p>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>OpenClaw will import transactions from your bank statements automatically.</p>
          </div>
        ) : (
          <TransactionsClient transactions={transactions as any[]} reviewCount={reviewCount} />
        )}
      </div>
    </MainLayout>
  );
}
