export const dynamic = 'force-dynamic';
import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);
const glass = { background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };

const AVAILABLE_YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025];

async function getData(year: number, month: number | null) {
  const db = getDb();

  // Date range
  let dateFilter: string;
  let params: any[];
  if (month) {
    const start = `${year}-${String(month).padStart(2,'0')}-01`;
    const end   = new Date(year, month, 0).toISOString().split('T')[0];
    dateFilter = `date >= $1 AND date <= $2`;
    params = [start, end];
  } else {
    const yearStr = `${year}%`;
    dateFilter = `date LIKE $1`;
    params = [yearStr];
  }

  const [hstC, hstP, byCategory, monthlyTotals, bizRow, perRow, txStats] = await Promise.all([
    db.get(`SELECT COALESCE(SUM(hst_amount),0) as v FROM hst_ledger WHERE type='collected' AND ${dateFilter}`, params),
    db.get(`SELECT COALESCE(SUM(hst_amount),0) as v FROM hst_ledger WHERE type='paid' AND ${dateFilter}`, params),
    db.query(`
      SELECT category, business_personal as scope, SUM(amount) as total, SUM(COALESCE(hst_amount,0)) as hst, COUNT(*) as count
      FROM expenses WHERE ${dateFilter} GROUP BY category, business_personal ORDER BY total DESC
    `, params),
    db.query(`
      SELECT TO_CHAR(date::date, 'YYYY-MM') as month, SUM(amount) as total, SUM(COALESCE(hst_amount,0)) as hst
      FROM expenses WHERE ${dateFilter} GROUP BY month ORDER BY month
    `, params),
    db.get(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE business_personal='business' AND ${dateFilter}`, params),
    db.get(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE business_personal='personal' AND ${dateFilter}`, params),
    // Bank transactions HST from bank_transactions (categorized)
    db.get(`SELECT COALESCE(SUM(hst_amount),0) as hst, COALESCE(SUM(credit),0) as income, COALESCE(SUM(debit),0) as expenses
            FROM bank_transactions WHERE hst_eligible=1 AND ${dateFilter}`, params),
  ]);

  return {
    hstCollected: parseFloat(hstC?.v || 0),
    hstPaid: parseFloat(hstP?.v || 0) + parseFloat(txStats?.hst || 0),
    byCategory: byCategory as any[],
    monthlyTotals: monthlyTotals as any[],
    bizTotal: parseFloat(bizRow?.v || 0),
    perTotal: parseFloat(perRow?.v || 0),
    txIncome: parseFloat(txStats?.income || 0),
    year, month,
  };
}

export default async function ReportsPage({ searchParams }: { searchParams: { year?: string; month?: string } }) {
  const year  = parseInt(searchParams.year  || String(new Date().getFullYear()));
  const month = searchParams.month ? parseInt(searchParams.month) : null;
  const { hstCollected, hstPaid, byCategory, monthlyTotals, bizTotal, perTotal, txIncome } = await getData(year, month);
  const netHST = hstCollected - hstPaid;

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const periodLabel = month ? `${MONTHS[month-1]} ${year}` : String(year);

  return (
    <MainLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

        {/* Header + Period Selector */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>Reports</h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>{periodLabel} · Ontario HST 13%</p>
          </div>
          <a href="/api/export" style={{ padding: '8px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>Export CSV</a>
        </div>

        {/* Year Selector */}
        <div style={{ ...glass, padding: '14px 18px' }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: 600, marginRight: 4 }}>YEAR</span>
            {AVAILABLE_YEARS.map(y => (
              <a key={y} href={`/reports?year=${y}`}
                style={{ padding: '5px 14px', borderRadius: 99, fontSize: 13, fontWeight: 600, textDecoration: 'none',
                  background: y === year && !month ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.05)',
                  border: `0.5px solid ${y === year && !month ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)'}`,
                  color: y === year && !month ? '#818CF8' : 'rgba(255,255,255,0.5)' }}>
                {y}
              </a>
            ))}
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', margin: '0 6px' }}>|</span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: 600, marginRight: 4 }}>MONTH</span>
            {MONTHS.map((m, i) => (
              <a key={m} href={`/reports?year=${year}&month=${i+1}`}
                style={{ padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600, textDecoration: 'none',
                  background: month === i+1 ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.04)',
                  border: `0.5px solid ${month === i+1 ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.06)'}`,
                  color: month === i+1 ? '#818CF8' : 'rgba(255,255,255,0.35)' }}>
                {m}
              </a>
            ))}
          </div>
        </div>

        {/* HST Summary */}
        <div style={{ ...glass, padding: '24px' }}>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 20 }}>HST Account · {periodLabel}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 16 }}>
            {[
              { label: 'Income',              value: txIncome,     color: '#30D158', desc: 'Credits in period' },
              { label: 'HST Collected',       value: hstCollected, color: '#5AC8FA', desc: 'Charged to clients' },
              { label: 'ITC Credits (paid)',  value: hstPaid,      color: '#007AFF', desc: 'Business expenses HST' },
              { label: 'Net Owing to CRA',    value: netHST,       color: netHST < 0 ? '#30D158' : '#FF9F0A', desc: netHST < 0 ? 'CRA owes you' : 'Remit by deadline' },
            ].map(row => (
              <div key={row.label} style={{ padding: '18px 20px', borderRadius: 14, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 10 }}>{row.label}</p>
                <p style={{ fontSize: 24, fontWeight: 700, color: row.color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', marginBottom: 4 }}>{CAD(row.value)}</p>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>{row.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* T2125 by Category */}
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
              {byCategory.length === 0 && <tr><td colSpan={5} style={{ padding:'24px', textAlign:'center', color:'rgba(255,255,255,0.3)', fontSize:13 }}>No expense data for {periodLabel} yet.</td></tr>}
              {byCategory.map((row:any,i:number)=>(
                <tr key={i} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding:'10px 12px', fontSize:13.5, fontWeight:500 }}>{row.category||'Other'}</td>
                  <td style={{ padding:'10px 12px' }}><span style={{ fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:99, background:row.scope==='business'?'rgba(0,122,255,0.15)':'rgba(191,90,242,0.15)', color:row.scope==='business'?'#5AC8FA':'#BF5AF2' }}>{row.scope==='business'?'Business':'Personal'}</span></td>
                  <td style={{ padding:'10px 12px', fontSize:13, color:'rgba(255,255,255,0.5)' }}>{row.count}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13, color:'#5AC8FA', fontVariantNumeric:'tabular-nums' }}>{CAD(parseFloat(row.hst))}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13.5, fontWeight:600, fontVariantNumeric:'tabular-nums' }}>{CAD(parseFloat(row.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Monthly Totals (year view only) */}
        {!month && monthlyTotals.length > 0 && (
          <div style={{ ...glass, padding: '24px' }}>
            <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 16 }}>Monthly Totals · {year}</p>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Month','Expenses','HST ITC'].map(h=>(
                <th key={h} style={{ padding:'8px 12px', textAlign:h==='Month'?'left':'right', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', color:'rgba(255,255,255,0.25)', borderBottom:'0.5px solid rgba(255,255,255,0.07)' }}>{h}</th>
              ))}</tr></thead>
              <tbody>{monthlyTotals.map((m:any)=>(
                <tr key={m.month} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)', cursor:'pointer' }}>
                  <td style={{ padding:'10px 12px', fontSize:13 }}>
                    <a href={`/reports?year=${m.month.split('-')[0]}&month=${parseInt(m.month.split('-')[1])}`}
                       style={{ color:'inherit', textDecoration:'none' }}>
                      {new Date(m.month+'-01').toLocaleDateString('en-CA',{month:'long',year:'numeric'})} →
                    </a>
                  </td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13, fontWeight:600, fontVariantNumeric:'tabular-nums' }}>{CAD(parseFloat(m.total))}</td>
                  <td style={{ padding:'10px 12px', textAlign:'right', fontSize:13, color:'#5AC8FA', fontVariantNumeric:'tabular-nums' }}>{CAD(parseFloat(m.hst))}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
