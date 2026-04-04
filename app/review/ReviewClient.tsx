'use client';
import { useState, useEffect, useTransition } from 'react';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);

const SCOPE_COLORS: Record<string, string> = {
  business: '#818CF8', personal: '#F472B6', mixed: '#FCD34D', uncategorized: 'rgba(255,255,255,0.4)',
};

interface Tx {
  id: number; date: string; description: string; debit: number | null; credit: number | null;
  category: string | null; scope: string; hst_eligible: number; status: string; account_name?: string;
}
interface DbCategory { id: number; name: string; color: string; icon: string; scope: string; }
interface ApplyModal { tx: Tx; category: string; scope: string; hst: boolean; matchCount: number | null; }

export default function ReviewClient({ items: initial, count: initialCount }: {
  items: Tx[]; count: number; categories?: any[];
}) {
  const [items, setItems]       = useState<Tx[]>(initial);
  const [cats, setCats]         = useState<DbCategory[]>([]);
  const [applying, setApplying] = useState(false);
  const [msg, setMsg]           = useState('');
  const [modal, setModal]       = useState<ApplyModal | null>(null);
  const [, startT] = useTransition();

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCats).catch(() => {});
  }, []);

  async function autoApplyRules() {
    setApplying(true);
    try {
      const res = await fetch('/api/review', { method: 'POST' });
      const { matched, remaining } = await res.json();
      setMsg(`✓ ${matched} auto-categorized · ${remaining} remaining`);
      const fresh = await fetch('/api/review').then(r => r.json());
      setItems(fresh.items || []);
      setTimeout(() => setMsg(''), 6000);
    } finally { setApplying(false); }
  }

  function patch(id: number, data: Partial<Tx>) {
    setItems(prev => prev.map(t => t.id === id ? { ...t, ...data } : t));
    startT(async () => {
      await fetch(`/api/transactions/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
    });
  }

  function confirmOne(id: number) {
    setItems(prev => prev.filter(t => t.id !== id));
    startT(async () => {
      await fetch(`/api/transactions/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'confirmed' }),
      });
    });
  }

  // Open "apply to all similar" modal — get keyword from description, check match count
  async function openApplyModal(tx: Tx) {
    // Extract a clean keyword: first meaningful word(s), trim numbers/dates
    const keyword = tx.description
      .replace(/\d{4}-\d{2}-\d{2}/g, '').replace(/[#*]+/g, '').trim()
      .split(/\s+/).slice(0, 3).join(' ').trim();

    const res = await fetch('/api/vendors', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pattern: keyword }),
    });
    const { count } = await res.json();
    setModal({ tx, category: tx.category || '', scope: tx.scope || 'business', hst: !!tx.hst_eligible, matchCount: count });
  }

  async function submitApplyModal() {
    if (!modal) return;
    const keyword = modal.tx.description.replace(/\d{4}-\d{2}-\d{2}/g, '').replace(/[#*]+/g, '').trim()
      .split(/\s+/).slice(0, 3).join(' ').trim();

    const res = await fetch('/api/vendors/apply-pattern', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pattern: keyword, vendor_name: keyword, category: modal.category, scope: modal.scope, hst_claimable: modal.hst }),
    });
    const { matched } = await res.json();
    setMsg(`✓ Rule saved · ${matched} transactions categorized`);
    setModal(null);
    // Remove now-categorized items from review list
    const fresh = await fetch('/api/review').then(r => r.json());
    setItems(fresh.items || []);
    setTimeout(() => setMsg(''), 6000);
  }

  const glass = { background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18 };
  const fieldStyle = { background: 'rgba(255,255,255,0.06)', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '5px 10px', color: '#fff', fontSize: 12, outline: 'none' } as const;
  const bizCats = cats.filter(c => c.scope === 'business' || c.scope === 'both');
  const perCats = cats.filter(c => c.scope === 'personal' || c.scope === 'both');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Apply-all modal */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          onClick={() => setModal(null)}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#0F0F18', border: '0.5px solid rgba(255,255,255,0.15)', borderRadius: 20, padding: 28, maxWidth: 480, width: '100%', boxShadow: '0 40px 80px rgba(0,0,0,0.7)' }}>
            <p style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>Apply Rule to All Similar</p>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', marginBottom: 20, lineHeight: 1.5 }}>
              This will create a permanent vendor rule matching <strong style={{ color: '#818CF8' }}>"{modal.tx.description.slice(0,50)}"</strong> and apply it to <strong style={{ color: '#F59E0B' }}>{modal.matchCount ?? '?'} matching transactions</strong>.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Category</label>
                <select value={modal.category} onChange={e => setModal(m => m ? { ...m, category: e.target.value } : m)} style={{ ...fieldStyle, width: '100%' }}>
                  <option value="">— select category —</option>
                  <optgroup label="Business">{bizCats.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}</optgroup>
                  <optgroup label="Personal">{perCats.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}</optgroup>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Scope</label>
                  <select value={modal.scope} onChange={e => setModal(m => m ? { ...m, scope: e.target.value } : m)} style={fieldStyle}>
                    <option value="business">Business</option>
                    <option value="personal">Personal</option>
                    <option value="mixed">Mixed</option>
                  </select>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', paddingTop: 18 }}>
                  <input type="checkbox" checked={modal.hst} onChange={e => setModal(m => m ? { ...m, hst: e.target.checked } : m)} />
                  HST claimable
                </label>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '10px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', fontSize: 13, cursor: 'pointer' }}>Cancel</button>
              <button onClick={submitApplyModal} disabled={!modal.category}
                style={{ flex: 2, padding: '10px', borderRadius: 10, background: modal.category ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.04)', border: `0.5px solid ${modal.category ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.08)'}`, color: modal.category ? '#10B981' : 'rgba(255,255,255,0.3)', fontSize: 13, fontWeight: 700, cursor: modal.category ? 'pointer' : 'not-allowed' }}>
                ✓ Apply to All {modal.matchCount ? `(${modal.matchCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>
            Review Queue
            {items.length > 0 && <span style={{ marginLeft: 12, fontSize: 16, fontWeight: 700, color: '#F59E0B', background: 'rgba(245,158,11,0.15)', border: '0.5px solid rgba(245,158,11,0.3)', borderRadius: 99, padding: '3px 12px' }}>{items.length}</span>}
          </h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>
            Categorize each transaction — use "Apply to all similar" to create a permanent rule.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {msg && <span style={{ fontSize: 12, color: '#10B981', fontWeight: 600 }}>{msg}</span>}
          <button onClick={autoApplyRules} disabled={applying} style={{
            padding: '9px 18px', borderRadius: 11, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            background: 'rgba(99,102,241,0.18)', border: '0.5px solid rgba(99,102,241,0.35)', color: '#818CF8',
          }}>
            {applying ? 'Applying…' : '⚡ Auto-Apply Rules'}
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div style={{ ...glass, padding: '80px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: 48, marginBottom: 12 }}>✅</p>
          <p style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>All caught up!</p>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)' }}>No transactions need review right now.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map(t => {
            const amount = t.debit || t.credit || 0;
            const isDebit = !!t.debit;
            return (
              <div key={t.id} style={{ ...glass, padding: '14px 18px', display: 'flex', gap: 16, alignItems: 'center' }}>
                {/* Date + Amount */}
                <div style={{ minWidth: 80, textAlign: 'center', flexShrink: 0 }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>
                    {new Date(t.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: '2-digit' })}
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: isDebit ? '#F87171' : '#34D399', marginTop: 2 }}>
                    {isDebit ? '−' : '+'}{CAD(amount)}
                  </div>
                </div>

                {/* Description */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description}</div>
                  {t.account_name && <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>{t.account_name}</div>}
                </div>

                {/* Category select */}
                <select value={t.category || ''} onChange={e => {
                    const cat = cats.find(c => c.name === e.target.value);
                    patch(t.id, { category: e.target.value, scope: cat && cat.scope !== 'both' ? cat.scope : t.scope });
                  }} style={{ ...fieldStyle, minWidth: 160 }}>
                  <option value="">— category —</option>
                  <optgroup label="Business">{bizCats.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}</optgroup>
                  <optgroup label="Personal">{perCats.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}</optgroup>
                </select>

                {/* Scope toggle */}
                <div style={{ display: 'flex', borderRadius: 8, overflow: 'hidden', border: '0.5px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
                  {(['business', 'personal', 'mixed'] as const).map(s => (
                    <button key={s} onClick={() => patch(t.id, { scope: s })} style={{
                      padding: '5px 9px', fontSize: 10, fontWeight: 600, cursor: 'pointer', border: 'none',
                      background: t.scope === s ? `${SCOPE_COLORS[s]}22` : 'transparent',
                      color: t.scope === s ? SCOPE_COLORS[s] : 'rgba(255,255,255,0.3)',
                    }}>{s === 'business' ? 'Biz' : s === 'personal' ? 'Per' : 'Mix'}</button>
                  ))}
                </div>

                {/* HST */}
                <div onClick={() => patch(t.id, { hst_eligible: t.hst_eligible ? 0 : 1 })} style={{
                  width: 34, height: 18, borderRadius: 99, position: 'relative', cursor: 'pointer', flexShrink: 0,
                  background: t.hst_eligible ? '#10B981' : 'rgba(255,255,255,0.1)',
                  border: `0.5px solid ${t.hst_eligible ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.15)'}`,
                  transition: 'all 0.2s',
                }}>
                  <div style={{ position: 'absolute', top: 1, left: t.hst_eligible ? 15 : 1, width: 16, height: 16, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.4)', transition: 'left 0.2s cubic-bezier(0.34,1.56,0.64,1)' }} />
                </div>

                {/* Apply to all similar */}
                <button onClick={() => openApplyModal(t)} style={{
                  padding: '6px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', flexShrink: 0,
                  background: 'rgba(245,158,11,0.12)', border: '0.5px solid rgba(245,158,11,0.3)', color: '#F59E0B',
                  whiteSpace: 'nowrap',
                }}>Apply to all →</button>

                {/* Confirm */}
                <button onClick={() => confirmOne(t.id)} style={{
                  padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0,
                  background: 'rgba(16,185,129,0.15)', border: '0.5px solid rgba(16,185,129,0.3)', color: '#10B981',
                }}>✓</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
