import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);
const glass = { background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };

async function getData() {
  const db = getDb();
  const year = new Date().getFullYear();

  const hstCollected = (db.prepare(`SELECT COALESCE(SUM(hst_amount),0) as v FROM hst_ledger WHERE type='collected' AND date LIKE ?`).get(`${year}%`) as any).v;
  const hstPaid      = (db.prepare(`SELECT COALESCE(SUM(hst_amount),0) as v FROM hst_ledger WHERE type='paid' AND date LIKE ?`).get(`${year}%`) as any).v;
  const hstEntries   = db.prepare(`SELECT hl.*, e.vendor FROM hst_ledger hl LEFT JOIN expenses e ON hl.expense_id=e.id ORDER BY hl.date DESC LIMIT 30`).all() as any[];

  const byCategory = db.prepare(`
    SELECT category, business_personal as scope, SUM(amount) as total, SUM(COALESCE(hst_amount,0)) as hst, COUNT(*) as count
    FROM expenses WHERE date LIKE ? GROUP BY category, business_personal ORDER BY total DESC
  `).all(`${year}%`) as any[];

  const monthlyTotals = db.prepare(`
    SELECT strftime('%Y-%m', date) as month, SUM(amount) as total, SUM(COALESCE(hst_amount,0)) as hst
    FROM expenses WHERE date LIKE ? GROUP BY month ORDER BY month
  `).all(`${year}%`) as any[];

  const bizTotal = (db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE business_personal='business' AND date LIKE ?`).get(`${year}%`) as any).v;
  const perTotal = (db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE business_personal='personal' AND date LIKE ?`).get(`${year}%`) as any).v;

  return { hstCollected, hstPaid, hstEntries, byCategory, monthlyTotals, bizTotal, perTotal, year };
}

export default async function ReportsPage() {
  const { hstCollected, hstPaid, hstEntries, byCategory, monthlyTotals, bizTotal, perTotal, year } = await getData();
  const netHST = hstCollected - hstPaid;

  return (
    <MainLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>Reports</h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>Tax year {year} · Ontario HST 13%</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <a href="/api/export?format=csv" style={{ padding: '8px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>Export CSV</a>
          </div>
        </div>

        {/* HST Summary */}
        <div style={{ ...glass, padding: '24px' }}>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>HST Account · {year}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
            {[
              { label: 'HST Collected on Sales', value: hstCollected, color: '#30D158', desc: 'Charged to your clients' },
              { label: 'HST Paid (ITC Credits)',  value: hstPaid,      color: '#007AFF', desc: 'Paid on business expenses' },
              { label: 'Net Owing to CRA',        value: netHST,       color: netHST < 0 ? '#30D158' : '#FF9F0A', desc: netHST < 0 ? 'CRA owes you a refund' : 'Remit by filing deadline' },
            ].map(row=>(
              <div key={row.label} style={{ padding: '18px 20px', borderRadius: 14, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 10 }}>{row.label}</p>
                <p style={{ fontSize: 24, fontWeight: 700, color: row.color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', marginBottom: 4 }}>{CAD(row.value)}</p>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>{row.desc}</p>
              </div>
            ))}
          </div>
          {/* HST log */}
          {hstEntries.length > 0 && (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Date','Type','Vendor','Amount'].map(h=>(
                <th key={h} style={{ padding:'8px 12px', textAlign:h==='Amount'?'right':'left', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', color:'rgba(255,255,255,0.25)', borderBottom:'0.5px solid rgba(255,255,255,0.07)' }}>{h}</th>
              ))}</tr></thead>
              <tbody>{hstEntries.map((h:any)=>(
                <tr key={h.id} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding:'9px 12px', fontSize:12, color:'rgba(255,255,255,0.4)' }}>{new Date(h.date).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}</td>
                  <td style={{ padding:'9px 12px' }}><span style={{ fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:99, background:h.type==='paid'?'rgba(0,122,255,0.15)':'rgba(48,209,88,0.15)', color:h.type==='paid'?'#5AC8FA':'#30D158', border:`0.5px solid ${h.type==='paid'?'rgba(0,122,255,0.3)':'rgba(48,209,88,0.3)'}` }}>{h.type==='paid'?'ITC (paid)':'Collected'}</span></td>
                  <td style={{ padding:'9px 12px', fontSize:13, color:'rgba(255,255,255,0.7)' }}>{h.vendor||'—'}</td>
                  <td style={{ padding:'9px 12px', textAlign:'right', fontSize:13, fontWeight:600, fontVariantNumeric:'tabular-nums' }}>{CAD(h.hst_amount)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>

        {/* T2125 Business Expenses */}
        <div style={{ ...glass, padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', margin: 0 }}>T2125 — Business Expenses by Category</p>
            <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
              <span style={{ color: '#5AC8FA', fontWeight: 600 }}>Business: {CAD(bizTotal)}</span>
              <span style={{ color: '#BF5AF2', fontWeight: 600 }}>Personal: {CAD(perTotal)}</span>
            </div>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Category','Scope','Count','HST (ITC)','Total'].map(h=>(
              <th key={h} style={{ padding:'8px 12px', textAlign:['HST (ITC)','Total'].includes(h)?'right':'left', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', color:'rgba(255,255,255,0.25)', borderBottom:'0.5px solid rgba(255,255,255,0.07)' }}>{h}</th>
            ))}</tr></thead>
            <tbody>
              {byCategory.length === 0 && <tr><td colSpan={5} style={{ padding:'24px', textAlign:'center', color:'rgba(255,255,255,0.3)', fontSize:13 }}>No expense data for {year} yet.</td></tr>}
              {byCategory.map((row:any,i:number)=>(
                <tr key={i} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding:'10px 12px', fontSize:13.5, fontWeight:500 }}>{row.category||'Other'}</td>
                  <td style={{ padding:'10px 12px' }}><span style={{ fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:99, background:row.scope==='business'?'rgba(0,122,255,0.15)':'rgba(191,90,242,0.15)', color:row.scope==='business'?'#5AC8FA':'#BF5AF2', border:`0.5px solid ${row.scope==='business'?'rgba(0,122,255,0.3)':'rgba(191,90,242,0.3)'}` }}>{row.scope==='business'?'Business':'Personal'}</span></td>
                  <td style={{ padding:'10px 12px', fontSize:13, color:'rgba(255,255,255,0.5)' }}>{row.count}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13, color:'#5AC8FA', fontVariantNumeric:'tabular-nums' }}>{CAD(row.hst)}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13.5, fontWeight:600, fontVariantNumeric:'tabular-nums' }}>{CAD(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Monthly breakdown */}
        {monthlyTotals.length > 0 && (
          <div style={{ ...glass, padding: '24px' }}>
            <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 16 }}>Monthly Totals · {year}</p>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Month','Expenses','HST ITC'].map(h=>(
                <th key={h} style={{ padding:'8px 12px', textAlign:h==='Month'?'left':'right', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', color:'rgba(255,255,255,0.25)', borderBottom:'0.5px solid rgba(255,255,255,0.07)' }}>{h}</th>
              ))}</tr></thead>
              <tbody>{monthlyTotals.map((m:any)=>(
                <tr key={m.month} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding:'10px 12px', fontSize:13 }}>{new Date(m.month+'-01').toLocaleDateString('en-CA',{month:'long',year:'numeric'})}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13, fontWeight:600, fontVariantNumeric:'tabular-nums' }}>{CAD(m.total)}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13, color:'#5AC8FA', fontVariantNumeric:'tabular-nums' }}>{CAD(m.hst)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
