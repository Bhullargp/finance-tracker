export const dynamic = 'force-dynamic';
import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';
import ImportPanel from '@/components/Settings/ImportPanel';
import CategoriesEditor from '@/components/Settings/CategoriesEditor';
import VendorMapEditor from '@/components/Settings/VendorMapEditor';

const glass = { background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };

async function getData() {
  const db = getDb();
  const [accounts, dbInfo] = await Promise.all([
    db.query('SELECT * FROM accounts ORDER BY scope, name'),
    db.get(`SELECT COUNT(*) as expenses FROM expenses`),
  ]);
  return { accounts: accounts as any[], dbInfo: dbInfo as any };
}

export default async function SettingsPage() {
  const { accounts, dbInfo } = await getData();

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
                <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: 'rgba(0,122,255,0.15)', color: '#5AC8FA', border: '0.5px solid rgba(0,122,255,0.3)', fontWeight: 600 }}>{a.scope || a.type}</span>
              </div>
            ))}
            {accounts.length === 0 && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>No accounts configured.</p>}
          </div>
        </Section>

        <Section title="Categories">
          <CategoriesEditor />
        </Section>

        <Section title="Auto-Categorization Rules">
          <VendorMapEditor />
        </Section>

        <Section title="Database">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
            {[
              { label: 'Total Expenses', value: `${dbInfo?.expenses ?? 0} entries` },
              { label: 'Database',       value: 'masterdb (finance schema)' },
              { label: 'Host',           value: '127.0.0.1:5432' },
            ].map(s=>(
              <div key={s.label} style={{ padding:'14px 16px', borderRadius:12, background:'rgba(255,255,255,0.04)', border:'0.5px solid rgba(255,255,255,0.07)' }}>
                <p style={{ fontSize:11, color:'rgba(255,255,255,0.35)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', marginBottom:6 }}>{s.label}</p>
                <p style={{ fontSize:13, fontWeight:600, margin:0, fontFamily:'monospace', color:'rgba(255,255,255,0.8)' }}>{s.value}</p>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <a href="/api/export" style={{ padding:'9px 18px', borderRadius:10, background:'rgba(255,255,255,0.07)', border:'0.5px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)', fontSize:13, fontWeight:600, textDecoration:'none' }}>📤 Export CSV</a>
          </div>
        </Section>

        <Section title="Import Tax Data">
          <ImportPanel />
        </Section>

        <div style={{ padding: '16px 20px', borderRadius: 14, background: 'rgba(0,122,255,0.06)', border: '0.5px solid rgba(0,122,255,0.18)' }}>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', margin: 0, lineHeight: 1.6 }}>
            💡 To edit accounts or category rules, tell <strong style={{ color: '#5AC8FA' }}>OpenClaw</strong> on Telegram. The import script at <code style={{ background: 'rgba(255,255,255,0.08)', padding: '1px 5px', borderRadius: 4, fontSize: 12 }}>scripts/import-tax-data.js</code> syncs all parsed data from OpenClaw.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
