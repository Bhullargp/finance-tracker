import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);
const glass = { background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };

async function getData() {
  const db = getDb();
  const transactions = db.prepare(`
    SELECT bt.*, a.name as account_name, a.bank
    FROM bank_transactions bt
    LEFT JOIN accounts a ON bt.account_id = a.id
    ORDER BY bt.date DESC LIMIT 200
  `).all() as any[];
  const accounts = db.prepare('SELECT * FROM accounts').all() as any[];
  const stats = db.prepare(`
    SELECT COALESCE(SUM(credit),0) as credits, COALESCE(SUM(debit),0) as debits, COUNT(*) as count,
           SUM(CASE WHEN matched_expense_id IS NULL THEN 1 ELSE 0 END) as unmatched
    FROM bank_transactions
  `).get() as any;
  return { transactions, accounts, stats };
}

export default async function TransactionsPage() {
  const { transactions, accounts, stats } = await getData();
  return (
    <MainLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>Bank Transactions</h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>{stats.count} transactions imported</p>
          </div>
          <a href="/receipts" style={{ padding: '9px 18px', borderRadius: 12, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
            Upload Statement
          </a>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[
            { label: 'Total Credits',    value: CAD(stats.credits),  color: '#30D158' },
            { label: 'Total Debits',     value: CAD(stats.debits),   color: '#fff' },
            { label: 'Net Cash Flow',    value: CAD(stats.credits - stats.debits), color: stats.credits >= stats.debits ? '#30D158' : '#FF453A' },
            { label: 'Unmatched',        value: `${stats.unmatched} items`, color: stats.unmatched > 0 ? '#FF9F0A' : '#30D158' },
          ].map(s => (
            <div key={s.label} style={{ ...glass, padding: '18px 20px' }}>
              <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 8 }}>{s.label}</p>
              <p style={{ fontSize: 22, fontWeight: 700, color: s.color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Accounts */}
        {accounts.length > 0 && (
          <div style={{ ...glass, padding: '22px 24px' }}>
            <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 14 }}>Accounts</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {accounts.map((a: any) => (
                <div key={a.id} style={{ padding: '10px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.09)' }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{a.name}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{a.bank} · {a.type}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Transactions table */}
        <div style={{ ...glass, overflow: 'hidden' }}>
          {transactions.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center' }}>
              <p style={{ fontSize: 32, marginBottom: 12 }}>🏦</p>
              <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No bank transactions yet</p>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 20 }}>Upload a bank statement PDF to get started with reconciliation</p>
              <a href="/receipts" style={{ padding: '10px 22px', borderRadius: 12, background: '#007AFF', color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>Upload Statement</a>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['Date','Description','Account','Debit','Credit','Status'].map(h=>(
                  <th key={h} style={{ padding: '11px 14px', textAlign: ['Debit','Credit'].includes(h)?'right':'left', fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {transactions.map((t: any) => (
                  <tr key={t.id} style={{ borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '11px 14px', fontSize: 12, color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap' }}>{new Date(t.date).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}</td>
                    <td style={{ padding: '11px 14px', fontSize: 13, maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description}</td>
                    <td style={{ padding: '11px 14px', fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{t.account_name || '—'}</td>
                    <td style={{ padding: '11px 14px', textAlign: 'right', fontSize: 13, fontWeight: 500, color: '#FF453A', fontVariantNumeric: 'tabular-nums' }}>{t.debit ? CAD(t.debit) : '—'}</td>
                    <td style={{ padding: '11px 14px', textAlign: 'right', fontSize: 13, fontWeight: 500, color: '#30D158', fontVariantNumeric: 'tabular-nums' }}>{t.credit ? CAD(t.credit) : '—'}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 9px', borderRadius: 99,
                        background: t.matched_expense_id ? 'rgba(48,209,88,0.15)' : 'rgba(255,159,10,0.15)',
                        color: t.matched_expense_id ? '#30D158' : '#FF9F0A',
                        border: `0.5px solid ${t.matched_expense_id ? 'rgba(48,209,88,0.3)' : 'rgba(255,159,10,0.3)'}` }}>
                        {t.matched_expense_id ? 'Matched' : 'Unmatched'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
