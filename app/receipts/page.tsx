import MainLayout from '../main-layout';
import { getDb } from '@/lib/db';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);
const glass = { background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };

async function getData() {
  const db = getDb();
  const withReceipt    = db.prepare(`SELECT * FROM expenses WHERE receipt_path IS NOT NULL ORDER BY date DESC LIMIT 50`).all() as any[];
  const withoutReceipt = db.prepare(`SELECT * FROM expenses WHERE receipt_path IS NULL ORDER BY date DESC LIMIT 50`).all() as any[];
  const total          = (db.prepare(`SELECT COUNT(*) as c FROM expenses`).get() as any).c;
  return { withReceipt, withoutReceipt, total };
}

export default async function ReceiptsPage() {
  const { withReceipt, withoutReceipt, total } = await getData();
  const pct = total > 0 ? Math.round((withReceipt.length / total) * 100) : 0;

  return (
    <MainLayout>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>Receipts</h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>Upload receipts via Telegram #receipt · {pct}% of expenses have a receipt</p>
        </div>

        {/* Progress bar */}
        <div style={{ ...glass, padding: '22px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Receipt coverage</span>
            <span style={{ fontSize: 13, color: pct >= 80 ? '#30D158' : pct >= 50 ? '#FF9F0A' : '#FF453A', fontWeight: 700 }}>{pct}%</span>
          </div>
          <div style={{ height: 8, background: 'rgba(255,255,255,0.07)', borderRadius: 99, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${pct}%`, borderRadius: 99, transition: 'width 0.8s ease',
              background: pct >= 80 ? '#30D158' : pct >= 50 ? '#FF9F0A' : '#FF453A' }}/>
          </div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 8 }}>CRA requires receipts for all business expenses over $25. Keep it above 80%.</p>
        </div>

        {/* Upload instructions */}
        <div style={{ ...glass, padding: '28px 32px', textAlign: 'center', borderStyle: 'dashed', borderColor: 'rgba(0,122,255,0.3)', background: 'rgba(0,122,255,0.04)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📲</div>
          <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Send receipts via Telegram or WhatsApp</p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', marginBottom: 16, maxWidth: 420, margin: '0 auto 16px' }}>
            Send a photo of any receipt to Ramu on Telegram with the tag <code style={{ background:'rgba(255,255,255,0.08)', padding:'2px 6px', borderRadius:5, fontSize:12 }}>#receipt</code>. OpenClaw will OCR it, classify it, and store it here automatically.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {['#receipt — expense receipt','#bank — bank statement PDF','#invoice — revenue invoice','#biz — force business','#personal — force personal'].map(tag => (
              <span key={tag} style={{ fontSize: 12, padding: '5px 12px', borderRadius: 99, background: 'rgba(0,122,255,0.12)', border: '0.5px solid rgba(0,122,255,0.25)', color: '#5AC8FA', fontWeight: 500 }}>{tag}</span>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {/* Expenses with receipts */}
          <div style={{ ...glass, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px 12px', borderBottom: '0.5px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>✅</span>
              <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', margin: 0 }}>Have Receipt ({withReceipt.length})</p>
            </div>
            {withReceipt.length === 0 ? (
              <p style={{ padding: '24px', fontSize: 13, color: 'rgba(255,255,255,0.3)', textAlign: 'center' }}>No receipts yet</p>
            ) : withReceipt.map((e:any) => (
              <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 18px', borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 500, margin: 0 }}>{e.vendor}</p>
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: '2px 0 0' }}>{new Date(e.date).toLocaleDateString('en-CA',{month:'short',day:'numeric'})} · {e.category}</p>
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{CAD(e.amount)}</span>
              </div>
            ))}
          </div>

          {/* Missing receipts */}
          <div style={{ ...glass, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px 12px', borderBottom: '0.5px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14 }}>⚠</span>
              <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', margin: 0 }}>Missing Receipt ({withoutReceipt.length})</p>
            </div>
            {withoutReceipt.length === 0 ? (
              <p style={{ padding: '24px', fontSize: 13, color: '#30D158', textAlign: 'center', fontWeight: 600 }}>🎉 All expenses have receipts!</p>
            ) : withoutReceipt.map((e:any) => (
              <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 18px', borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 500, margin: 0 }}>{e.vendor || 'Unknown vendor'}</p>
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: '2px 0 0' }}>{new Date(e.date).toLocaleDateString('en-CA',{month:'short',day:'numeric'})} · {e.category}</p>
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: e.amount > 25 ? '#FF9F0A' : '#fff' }}>{CAD(e.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
