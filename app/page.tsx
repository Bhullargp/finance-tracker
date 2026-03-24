import { Suspense } from 'react';
import MainLayout from './main-layout';
import { getDashboardStats, getRecentExpenses, getFlaggedItems, getCategoryBreakdown, getMonthlyTrend } from '@/lib/dashboard';

/* ── Helpers ─────────────────────────────────────────────────── */
const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 }).format(n);
const COLORS = ['#007AFF','#30D158','#FF9F0A','#BF5AF2','#FF453A','#5AC8FA','#FFD60A','#FF6B35'];

/* ── KPI Card ────────────────────────────────────────────────── */
function KpiCard({ label, value, sub, color = '#fff', glow }: {
  label: string; value: string; sub?: string; color?: string; glow?: string;
}) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
      border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '20px 22px',
      boxShadow: glow ? `0 0 32px ${glow}` : 'none', transition: 'transform 0.15s ease',
    }}>
      <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 8 }}>{label}</p>
      <p style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', color, fontVariantNumeric: 'tabular-nums' }}>{value}</p>
      {sub && <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>{sub}</p>}
    </div>
  );
}

/* ── Donut Chart (SVG) ───────────────────────────────────────── */
function DonutChart({ data }: { data: { label: string; total: number }[] }) {
  const total = data.reduce((s, d) => s + d.total, 0) || 1;
  const r = 56; const cx = 70; const cy = 70;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const segments = data.slice(0, 8).map((d, i) => {
    const pct = d.total / total;
    const seg = { ...d, pct, start: offset, color: COLORS[i % COLORS.length] };
    offset += pct; return seg;
  });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <svg width={140} height={140} viewBox="0 0 140 140">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={18}/>
        {segments.map((seg, i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={seg.color} strokeWidth={18}
            strokeDasharray={`${seg.pct * circ} ${circ}`}
            strokeDashoffset={-(seg.start * circ)}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: 'stroke-dasharray 0.8s ease' }}/>
        ))}
        <text x={cx} y={cy - 6} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600} opacity={0.5}>TOTAL</text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={700}>{CAD(total)}</text>
      </svg>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
        {segments.map((seg, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: seg.color, flexShrink: 0 }}/>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.label || 'Uncategorised'}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{Math.round(seg.pct * 100)}%</span>
          </div>
        ))}
        {data.length === 0 && <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>No expenses this month</p>}
      </div>
    </div>
  );
}

/* ── Trend Bars ──────────────────────────────────────────────── */
function TrendChart({ data }: { data: { month: string; expenses: number; revenue: number }[] }) {
  const max = Math.max(...data.map(d => Math.max(d.expenses, d.revenue)), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 100, paddingTop: 8 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 80 }}>
            <div title={`Revenue: ${CAD(d.revenue)}`} style={{
              width: 10, borderRadius: '4px 4px 0 0',
              height: `${Math.max((d.revenue / max) * 80, d.revenue > 0 ? 3 : 0)}px`,
              background: 'rgba(48,209,88,0.7)', transition: 'height 0.6s ease',
            }}/>
            <div title={`Expenses: ${CAD(d.expenses)}`} style={{
              width: 10, borderRadius: '4px 4px 0 0',
              height: `${Math.max((d.expenses / max) * 80, d.expenses > 0 ? 3 : 0)}px`,
              background: 'rgba(0,122,255,0.7)', transition: 'height 0.6s ease',
            }}/>
          </div>
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.02em' }}>{d.month}</span>
        </div>
      ))}
    </div>
  );
}

/* ── Recent Expenses Row ─────────────────────────────────────── */
function ExpenseRow({ e }: { e: { id:number; date:string; vendor:string; amount:number; category:string; scope:string; hst_amount:number|null; flagged:number } }) {
  const biz = e.scope === 'business';
  const hasHst = !!e.hst_amount && e.hst_amount > 0;
  return (
    <tr style={{ borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
      <td style={{ padding: '11px 14px', fontSize: 12, color: 'rgba(255,255,255,0.4)', fontVariantNumeric: 'tabular-nums' }}>
        {new Date(e.date).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}
      </td>
      <td style={{ padding: '11px 14px' }}>
        <span style={{ fontSize: 13.5, fontWeight: 500 }}>{e.vendor || '—'}</span>
        {!!e.flagged && <span style={{ marginLeft: 6, fontSize: 10, background: 'rgba(255,159,10,0.18)', color: '#FF9F0A', border: '0.5px solid rgba(255,159,10,0.3)', borderRadius: 99, padding: '1px 6px', fontWeight: 600 }}>Review</span>}
      </td>
      <td style={{ padding: '11px 14px', fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>{e.category || '—'}</td>
      <td style={{ padding: '11px 14px' }}>
        <span style={{ display: 'inline-flex', gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 99,
            background: biz ? 'rgba(0,122,255,0.15)' : 'rgba(191,90,242,0.15)',
            color: biz ? '#5AC8FA' : '#BF5AF2',
            border: `0.5px solid ${biz ? 'rgba(0,122,255,0.3)' : 'rgba(191,90,242,0.3)'}` }}>
            {biz ? 'Biz' : 'Personal'}
          </span>
          {hasHst && <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 99, background: 'rgba(48,209,88,0.15)', color: '#30D158', border: '0.5px solid rgba(48,209,88,0.3)' }}>HST</span>}
        </span>
      </td>
      <td style={{ padding: '11px 14px', textAlign: 'right', fontSize: 13.5, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: e.amount < 0 ? '#30D158' : '#fff' }}>
        {CAD(e.amount)}
      </td>
    </tr>
  );
}

/* ── Dashboard Data ──────────────────────────────────────────── */
async function DashboardContent() {
  const [stats, expenses, flagged, cats, trend] = await Promise.all([
    getDashboardStats(), getRecentExpenses(12), getFlaggedItems(),
    getCategoryBreakdown(), getMonthlyTrend(),
  ]);
  const now = new Date().toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>Finance Dashboard</h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>{now}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {stats.flaggedCount > 0 && (
            <a href="/expenses?filter=flagged" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 11, background: 'rgba(255,159,10,0.15)', border: '0.5px solid rgba(255,159,10,0.3)', color: '#FF9F0A', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
              ⚠ {stats.flaggedCount} need review
            </a>
          )}
          <a href="/expenses/new" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 11, background: '#007AFF', color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none', boxShadow: '0 0 20px rgba(0,122,255,0.3)' }}>
            + Add Expense
          </a>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <KpiCard label="Bank Balance"      value={CAD(stats.totalBalance)}    sub="All accounts"        color="#fff"/>
        <KpiCard label="Revenue This Month" value={CAD(stats.monthlyRevenue)}  sub={`${stats.expenseCount} transactions`} color="#30D158" glow="rgba(48,209,88,0.12)"/>
        <KpiCard label="Expenses This Month" value={CAD(stats.monthlyExpenses)} sub={`${stats.expenseCount} entries`}      color="#fff"/>
        <KpiCard label="HST Net Owing"     value={CAD(stats.hstNetOwing)}     sub={stats.hstNetOwing < 0 ? 'ITC credit' : 'Payable to CRA'} color={stats.hstNetOwing < 0 ? '#30D158' : '#FF9F0A'} glow={stats.hstNetOwing < 0 ? 'rgba(48,209,88,0.1)' : 'rgba(255,159,10,0.1)'}/>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Spending by Category */}
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '22px 24px' }}>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 16 }}>Spending by Category</p>
          <DonutChart data={cats}/>
        </div>
        {/* 6-Month Trend */}
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '22px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' }}>6-Month Trend</p>
            <div style={{ display: 'flex', gap: 12, fontSize: 11 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.45)' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#30D158', display: 'inline-block' }}/> Revenue</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.45)' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#007AFF', display: 'inline-block' }}/> Expenses</span>
            </div>
          </div>
          <TrendChart data={trend}/>
        </div>
      </div>

      {/* Recent Expenses + HST Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
        {/* Recent Expenses */}
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 14px' }}>
            <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' }}>Recent Expenses</p>
            <a href="/expenses" style={{ fontSize: 12, color: '#007AFF', textDecoration: 'none', fontWeight: 500 }}>View all →</a>
          </div>
          {expenses.length === 0 ? (
            <p style={{ padding: '20px 22px', fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>No expenses yet. Add your first one.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Date','Vendor','Category','Scope','Amount'].map(h => (
                    <th key={h} style={{ padding: '0 14px 8px', textAlign: h === 'Amount' ? 'right' : 'left', fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>{expenses.map(e => <ExpenseRow key={e.id} e={e}/>)}</tbody>
            </table>
          )}
        </div>

        {/* HST Summary card */}
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '22px' }}>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>HST Summary</p>
          {[
            { label: 'Collected (on sales)', value: stats.hstCollected, color: '#30D158' },
            { label: 'Paid / ITC credits',   value: stats.hstPaid,      color: '#007AFF' },
          ].map(row => (
            <div key={row.label} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>
                <span>{row.label}</span><span style={{ color: row.color, fontWeight: 600 }}>{CAD(row.value)}</span>
              </div>
              <div style={{ height: 5, background: 'rgba(255,255,255,0.07)', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min((row.value / (Math.max(stats.hstCollected, stats.hstPaid) || 1)) * 100, 100)}%`, background: row.color, borderRadius: 99, transition: 'width 0.8s ease' }}/>
              </div>
            </div>
          ))}
          <div style={{ borderTop: '0.5px solid rgba(255,255,255,0.08)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Net owing</span>
            <span style={{ fontSize: 18, fontWeight: 700, color: stats.hstNetOwing < 0 ? '#30D158' : '#FF9F0A', fontVariantNumeric: 'tabular-nums' }}>{CAD(stats.hstNetOwing)}</span>
          </div>
          {flagged.length > 0 && (
            <div style={{ marginTop: 20, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,159,10,0.1)', border: '0.5px solid rgba(255,159,10,0.25)' }}>
              <p style={{ fontSize: 12, color: '#FF9F0A', fontWeight: 600, marginBottom: 6 }}>⚠ {flagged.length} flagged items</p>
              {flagged.slice(0,3).map(f => (
                <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 3 }}>
                  <span>{f.vendor}</span><span>{CAD(f.amount)}</span>
                </div>
              ))}
              <a href="/expenses?filter=flagged" style={{ fontSize: 11, color: '#FF9F0A', textDecoration: 'none', display: 'block', marginTop: 8 }}>Review all →</a>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

/* ── Skeleton ────────────────────────────────────────────────── */
function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ height: 36, width: 220, borderRadius: 10, background: 'rgba(255,255,255,0.06)' }}/>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
        {[1,2,3,4].map(i => <div key={i} style={{ height: 90, borderRadius: 18, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}/>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {[1,2].map(i => <div key={i} style={{ height: 200, borderRadius: 18, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}/>)}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <MainLayout>
      <Suspense fallback={<Skeleton/>}>
        <DashboardContent/>
      </Suspense>
    </MainLayout>
  );
}
