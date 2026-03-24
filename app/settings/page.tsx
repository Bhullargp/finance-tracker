import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';

const glass = { background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };

async function getData() {
  const db = getDb();
  const accounts  = db.prepare('SELECT * FROM accounts').all() as any[];
  const cats      = db.prepare('SELECT DISTINCT category, COUNT(*) as count FROM expenses GROUP BY category ORDER BY count DESC').all() as any[];
  const vendors   = db.prepare('SELECT DISTINCT vendor, category, business_personal as scope FROM expenses ORDER BY vendor LIMIT 50').all() as any[];
  const dbInfo    = db.prepare(`SELECT COUNT(*) as expenses FROM expenses`).get() as any;
  return { accounts, cats, vendors, dbInfo };
}

export default async function SettingsPage() {
  const { accounts, cats, vendors, dbInfo } = await getData();

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div style={{ ...glass, overflow: 'hidden' }}>
      <div style={{ padding: '18px 22px 14px', borderBottom: '0.5px solid rgba(255,255,255,0.07)' }}>
        <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', margin: 0 }}>{title}</p>
      </div>
      <div style={{ padding: '18px 22px' }}>{children}</div>
    </div>
  );

  return (
    <MainLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>Settings</h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>Accounts, categories, vendor rules, and data management</p>
        </div>

        {/* Accounts */}
        <Section title="Bank Accounts">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {accounts.map((a:any) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#007AFF,#5E5CE6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🏦</div>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>{a.name}</p>
                    <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', margin: '2px 0 0' }}>{a.bank} · {a.type}</p>
                  </div>
                </div>
                <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: 'rgba(0,122,255,0.15)', color: '#5AC8FA', border: '0.5px solid rgba(0,122,255,0.3)', fontWeight: 600 }}>{a.type}</span>
              </div>
            ))}
            {accounts.length === 0 && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>No accounts configured. Edit config/accounts.json via OpenClaw.</p>}
          </div>
        </Section>

        {/* Categories in use */}
        <Section title={`Categories (${cats.length})`}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {cats.map((c:any) => (
              <div key={c.category} style={{ padding: '6px 14px', borderRadius: 99, background: 'rgba(255,255,255,0.06)', border: '0.5px solid rgba(255,255,255,0.09)', display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{c.category||'Uncategorised'}</span>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>{c.count}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Vendor map */}
        <Section title={`Vendor Rules (${vendors.length} known vendors)`}>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 14 }}>When OpenClaw sees these vendors it auto-assigns the category and scope shown below.</p>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Vendor','Category','Scope'].map(h=>(
              <th key={h} style={{ padding:'7px 10px', textAlign:'left', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', color:'rgba(255,255,255,0.25)', borderBottom:'0.5px solid rgba(255,255,255,0.07)' }}>{h}</th>
            ))}</tr></thead>
            <tbody>{vendors.map((v:any,i:number)=>(
              <tr key={i} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)' }}>
                <td style={{ padding:'8px 10px', fontSize:13, fontWeight:500 }}>{v.vendor||'—'}</td>
                <td style={{ padding:'8px 10px', fontSize:12, color:'rgba(255,255,255,0.55)' }}>{v.category||'—'}</td>
                <td style={{ padding:'8px 10px' }}><span style={{ fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:99, background:v.scope==='business'?'rgba(0,122,255,0.15)':'rgba(191,90,242,0.15)', color:v.scope==='business'?'#5AC8FA':'#BF5AF2', border:`0.5px solid ${v.scope==='business'?'rgba(0,122,255,0.3)':'rgba(191,90,242,0.3)'}` }}>{v.scope||'business'}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </Section>

        {/* Database info */}
        <Section title="Database">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
            {[
              { label: 'Total Expenses', value: `${dbInfo.expenses} entries` },
              { label: 'Database',       value: 'life.db' },
              { label: 'Location',       value: '~/.openclaw/workspace/' },
            ].map(s=>(
              <div key={s.label} style={{ padding:'14px 16px', borderRadius:12, background:'rgba(255,255,255,0.04)', border:'0.5px solid rgba(255,255,255,0.07)' }}>
                <p style={{ fontSize:11, color:'rgba(255,255,255,0.35)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', marginBottom:6 }}>{s.label}</p>
                <p style={{ fontSize:13, fontWeight:600, margin:0, fontFamily:'monospace', color:'rgba(255,255,255,0.8)' }}>{s.value}</p>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <a href="/api/backup" style={{ padding:'9px 18px', borderRadius:10, background:'rgba(255,255,255,0.07)', border:'0.5px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)', fontSize:13, fontWeight:600, textDecoration:'none' }}>💾 Backup Database</a>
            <a href="/api/export?format=csv" style={{ padding:'9px 18px', borderRadius:10, background:'rgba(255,255,255,0.07)', border:'0.5px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)', fontSize:13, fontWeight:600, textDecoration:'none' }}>📤 Export CSV</a>
          </div>
        </Section>

        {/* Info note */}
        <div style={{ padding: '16px 20px', borderRadius: 14, background: 'rgba(0,122,255,0.06)', border: '0.5px solid rgba(0,122,255,0.18)' }}>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', margin: 0, lineHeight: 1.6 }}>
            💡 To edit accounts or category rules, tell <strong style={{ color: '#5AC8FA' }}>Ramu</strong> on Telegram or edit <code style={{ background: 'rgba(255,255,255,0.08)', padding: '1px 5px', borderRadius: 4, fontSize: 12 }}>config/accounts.json</code> and <code style={{ background: 'rgba(255,255,255,0.08)', padding: '1px 5px', borderRadius: 4, fontSize: 12 }}>config/categories.json</code> directly. OpenClaw auto-reloads them.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
