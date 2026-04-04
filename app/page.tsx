export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import MainLayout from './main-layout';
import { getDashboardStats, getRecentExpenses, getFlaggedItems, getCategoryBreakdown, getMonthlyTrend } from '@/lib/dashboard';
import { getReviewCount } from '@/lib/transactions';
import { getDb } from '@/lib/db';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 }).format(n);
const COLORS = ['#6366F1','#10B981','#F59E0B','#8B5CF6','#F87171','#34D399','#FCD34D','#F472B6'];

function KpiCard({ label, value, sub, color = '#fff', accent }: {
  label: string; value: string; sub?: string; color?: string; accent?: string;
}) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.08)',
      borderRadius: 16, padding: '20px 22px',
      boxShadow: accent ? `0 0 40px ${accent}` : 'none',
      position: 'relative', overflow: 'hidden',
    }}>
      {accent && <div style={{ position: 'absolute', top: 0, right: 0, width: 80, height: 80, borderRadius: '50%', background: accent, filter: 'blur(40px)', opacity: 0.3 }} />}
      <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 10 }}>{label}</p>
      <p style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.04em', color, fontVariantNumeric: 'tabular-nums' }}>{value}</p>
      {sub && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 5 }}>{sub}</p>}
    </div>
  );
}

function DonutChart({ data }: { data: { label: string; total: number }[] }) {
  const total = data.reduce((s, d) => s + d.total, 0) || 1;
  const r = 54; const cx = 68; const cy = 68;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const segments = data.slice(0, 8).map((d, i) => {
    const pct = d.total / total;
    const seg = { ...d, pct, start: offset, color: COLORS[i % COLORS.length] };
    offset += pct; return seg;
  });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <svg width={136} height={136} viewBox="0 0 136 136" style={{ flexShrink: 0 }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={18}/>
        {segments.map((seg, i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={seg.color} strokeWidth={18}
            strokeDasharray={`${seg.pct * circ} ${circ}`}
            strokeDashoffset={-(seg.start * circ)}
            transform={`rotate(-90 ${cx} ${cy})`}/>
        ))}
        <text x={cx} y={cy - 8} textAnchor="middle" fill="#fff" fontSize={10} fontWeight={700} opacity={0.4} letterSpacing="0.08em">TOTAL</text>
        <text x={cx} y={cx + 8} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={800}>{CAD(total)}</text>
      </svg>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {segments.map((seg, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: seg.color, flexShrink: 0 }}/>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label || 'Uncategorized'}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{Math.round(seg.pct * 100)}%</span>
          </div>
        ))}
        {data.length === 0 && <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)' }}>No data this month</p>}
      </div>
    </div>
  );
}

function TrendChart({ data }: { data: { month: string; expenses: number; revenue: number }[] }) {
  const max = Math.max(...data.map(d => Math.max(d.expenses, d.revenue)), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 110 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 88 }}>
            <div title={`In: ${CAD(d.revenue)}`} style={{
              width: 11, borderRadius: '4px 4px 0 0', flexShrink: 0,
              height: `${Math.max((d.revenue / max) * 88, d.revenue > 0 ? 4 : 0)}px`,
              background: 'linear-gradient(180deg,#10B981,rgba(16,185,129,0.4))', transition: 'height 0.6s ease',
            }}/>
            <div title={`Out: ${CAD(d.expenses)}`} style={{
              width: 11, borderRadius: '4px 4px 0 0', flexShrink: 0,
              height: `${Math.max((d.expenses / max) * 88, d.expenses > 0 ? 4 : 0)}px`,
              background: 'linear-gradient(180deg,#6366F1,rgba(99,102,241,0.4))', transition: 'height 0.6s ease',
            }}/>
          </div>
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.28)', letterSpacing: '0.02em' }}>{d.month}</span>
        </div>
      ))}
    </div>
  );
}

async function DashboardContent({ year, month }: { year: number; month: number | null }) {
  const db = getDb();

  // Compute date range for the selected period
  const periodStart = month
    ? `${year}-${String(month).padStart(2,'0')}-01`
    : `${year}-01-01`;
  const periodEnd = month
    ? new Date(year, month, 0).toISOString().split('T')[0]
    : `${year}-12-31`;

  const [stats, expenses, flagged, cats, trend, reviewCount] = await Promise.all([
    getDashboardStats(periodStart, periodEnd), getRecentExpenses(10),
    getFlaggedItems(), getCategoryBreakdown(periodStart, periodEnd),
    getMonthlyTrend(), getReviewCount(),
  ]);

  const [txHSTRow, txCountRow] = await Promise.all([
    db.get(`SELECT COALESCE(SUM(hst_amount),0) as v FROM bank_transactions WHERE hst_eligible=1 AND date>=$1 AND date<=$2`, [periodStart, periodEnd]),
    db.get(`SELECT COUNT(*) as v FROM bank_transactions WHERE date>=$1 AND date<=$2`, [periodStart, periodEnd]),
  ]);
  const txHST = parseFloat(txHSTRow?.v || 0);
  const txCount = parseInt(txCountRow?.v || 0);

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const YEARS = [2019,2020,2021,2022,2023,2024,2025];
  const periodLabel = month ? `${MONTHS[month-1]} ${year}` : `${year}`;

  const now = new Date().toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  const glass = { background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 16 } as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-0.04em', margin: 0, background: 'linear-gradient(135deg,#fff 0%,rgba(255,255,255,0.7) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Good to see you, Gurneet
          </h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>{now}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {reviewCount > 0 && (
            <a href="/review" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 12, background: 'rgba(245,158,11,0.14)', border: '0.5px solid rgba(245,158,11,0.35)', color: '#F59E0B', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
              ⚠ {reviewCount} need review
            </a>
          )}
          <a href="/expenses" style={{ padding: '9px 18px', borderRadius: 12, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none', boxShadow: '0 0 24px rgba(99,102,241,0.4)' }}>
            + Add Expense
          </a>
        </div>
      </div>

      {/* Period Selector */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.07)' }}>
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: 600, letterSpacing:'0.06em' }}>YEAR</span>
        {YEARS.map(y => (
          <a key={y} href={`/?year=${y}`} style={{ padding: '4px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600, textDecoration: 'none',
            background: y === year && !month ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.05)',
            border: `0.5px solid ${y === year && !month ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.07)'}`,
            color: y === year && !month ? '#818CF8' : 'rgba(255,255,255,0.45)' }}>
            {y}
          </a>
        ))}
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.15)', margin: '0 4px' }}>|</span>
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: 600, letterSpacing:'0.06em' }}>MONTH</span>
        {MONTHS.map((m, i) => (
          <a key={m} href={`/?year=${year}&month=${i+1}`} style={{ padding: '4px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600, textDecoration: 'none',
            background: month === i+1 ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.04)',
            border: `0.5px solid ${month === i+1 ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.06)'}`,
            color: month === i+1 ? '#818CF8' : 'rgba(255,255,255,0.3)' }}>
            {m}
          </a>
        ))}
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <KpiCard label={`Net · ${periodLabel}`}      value={CAD(stats.totalBalance)}    sub="Credits minus debits" color="#fff"/>
        <KpiCard label={`Income · ${periodLabel}`}  value={CAD(stats.monthlyRevenue)}  sub={`${txCount.toLocaleString()} transactions`} color="#34D399" accent="rgba(16,185,129,0.15)"/>
        <KpiCard label={`Expenses · ${periodLabel}`} value={CAD(stats.monthlyExpenses)} sub={`${stats.expenseCount} entries`} color="#F87171"/>
        <KpiCard label="HST Claimable (ITC)" value={CAD(stats.hstPaid + txHST)} sub={stats.hstNetOwing < 0 ? 'Credit owing to you' : 'Net payable to CRA'} color="#818CF8" accent="rgba(99,102,241,0.12)"/>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div style={{ ...glass, padding: '22px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Spending by Category</p>
            <a href="/expenses" style={{ fontSize: 12, color: '#818CF8', textDecoration: 'none', fontWeight: 600 }}>See all →</a>
          </div>
          <DonutChart data={cats.map(c => ({ label: c.category, total: c.total }))}/>
        </div>
        <div style={{ ...glass, padding: '22px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>6-Month Trend</p>
            <div style={{ display: 'flex', gap: 12, fontSize: 11 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.4)' }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', display: 'inline-block' }}/> In</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.4)' }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366F1', display: 'inline-block' }}/> Out</span>
            </div>
          </div>
          <TrendChart data={trend}/>
        </div>
      </div>

      {/* Recent + HST */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
        <div style={{ ...glass, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 14px' }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Recent Expenses</p>
            <a href="/expenses" style={{ fontSize: 12, color: '#818CF8', textDecoration: 'none', fontWeight: 600 }}>View all →</a>
          </div>
          {expenses.length === 0 ? (
            <p style={{ padding: '24px 22px', fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>No expenses yet. Add your first one.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {expenses.map(e => (
                  <tr key={e.id} style={{ borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '11px 22px', fontSize: 12, color: 'rgba(255,255,255,0.38)', whiteSpace: 'nowrap' }}>
                      {new Date(e.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}
                    </td>
                    <td style={{ padding: '11px 10px', fontSize: 13, fontWeight: 500 }}>{e.vendor || '—'}</td>
                    <td style={{ padding: '11px 10px', fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{e.category || '—'}</td>
                    <td style={{ padding: '11px 10px' }}>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: e.scope === 'business' ? 'rgba(99,102,241,0.18)' : 'rgba(236,72,153,0.18)',
                        color: e.scope === 'business' ? '#818CF8' : '#F472B6',
                        border: `0.5px solid ${e.scope === 'business' ? 'rgba(99,102,241,0.35)' : 'rgba(236,72,153,0.35)'}` }}>
                        {e.scope === 'business' ? 'Biz' : 'Personal'}
                      </span>
                    </td>
                    <td style={{ padding: '11px 22px', textAlign: 'right', fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#fff' }}>
                      {CAD(e.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* HST + Review Alert */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...glass, padding: '22px' }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 18 }}>HST Summary</p>
            {[
              { label: 'Collected on Sales', value: stats.hstCollected, color: '#34D399' },
              { label: 'ITC Credits (paid)',  value: stats.hstPaid + txHST, color: '#818CF8' },
            ].map(row => (
              <div key={row.label} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(255,255,255,0.45)', marginBottom: 6 }}>
                  <span>{row.label}</span>
                  <span style={{ color: row.color, fontWeight: 700 }}>{CAD(row.value)}</span>
                </div>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min((row.value / (Math.max(stats.hstCollected, stats.hstPaid + txHST) || 1)) * 100, 100)}%`, background: row.color, borderRadius: 99 }}/>
                </div>
              </div>
            ))}
            <div style={{ borderTop: '0.5px solid rgba(255,255,255,0.07)', paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Net owing</span>
              <span style={{ fontSize: 20, fontWeight: 800, color: stats.hstNetOwing < 0 ? '#34D399' : '#F59E0B', fontVariantNumeric: 'tabular-nums' }}>{CAD(stats.hstNetOwing)}</span>
            </div>
          </div>

          {reviewCount > 0 && (
            <a href="/review" style={{ ...glass, padding: '18px 20px', textDecoration: 'none', display: 'block', borderColor: 'rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>⚠️</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#F59E0B' }}>{reviewCount} transactions</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>Need categorization →</div>
                </div>
              </div>
            </a>
          )}

          <a href="/reports" style={{ ...glass, padding: '18px 20px', textDecoration: 'none', display: 'block' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#818CF8', marginBottom: 4 }}>📊 Tax Reports</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>T2125 · HST summary · Export CSV →</div>
          </a>
        </div>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ height: 38, width: 280, borderRadius: 10, background: 'rgba(255,255,255,0.06)' }}/>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        {[1,2,3,4].map(i => <div key={i} style={{ height: 88, borderRadius: 16, background: 'rgba(255,255,255,0.04)' }}/>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {[1,2].map(i => <div key={i} style={{ height: 200, borderRadius: 16, background: 'rgba(255,255,255,0.04)' }}/>)}
      </div>
    </div>
  );
}

export default function Page({ searchParams }: { searchParams: { year?: string; month?: string } }) {
  const year  = parseInt(searchParams.year  || String(new Date().getFullYear()));
  const month = searchParams.month ? parseInt(searchParams.month) : null;
  return (
    <MainLayout>
      <Suspense fallback={<Skeleton/>}>
        <DashboardContent year={year} month={month}/>
      </Suspense>
    </MainLayout>
  );
}
