'use client';
import { useState } from 'react';

const CAD = (n: number, cur = 'CAD') =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: cur, maximumFractionDigits: 2 }).format(n);

const FREQ_LABELS: Record<string, string> = {
  weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly',
  semi_annual: 'Semi-Annual', annual: 'Annual',
};

const SCOPE_COLORS: Record<string, string> = {
  business: '#818CF8', personal: '#F472B6', mixed: '#FCD34D',
};

interface Sub {
  id: number; name: string; amount: number; currency: string; frequency: string;
  next_billing: string | null; category: string | null; scope: string;
  hst_eligible: number; active: number; vendor: string | null; notes: string | null;
}

const glass = { background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 16 };
const field = { background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 9, padding: '9px 12px', color: '#fff', fontSize: 13, outline: 'none', width: '100%' } as const;

function AddModal({ onSave, onClose }: { onSave: (s: Sub) => void; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', amount: '', currency: 'CAD', frequency: 'monthly', next_billing: '', category: '', scope: 'personal', hst_eligible: 0, vendor: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  async function save() {
    if (!form.name || !form.amount) return;
    setSaving(true);
    const res = await fetch('/api/subscriptions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }),
    });
    const { id } = await res.json();
    onSave({ ...form, id, amount: parseFloat(form.amount), active: 1 } as Sub);
    setSaving(false); onClose();
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#0D0D1A', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 20, padding: 28, width: 460, display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 40px 80px rgba(0,0,0,0.7)' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Add Subscription</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ gridColumn: '1/-1' }}>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</label>
            <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Netflix, Spotify" style={field} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Amount</label>
            <input type="number" step="0.01" value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="0.00" style={field} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Frequency</label>
            <select value={form.frequency} onChange={e => set('frequency', e.target.value)} style={field}>
              {Object.entries(FREQ_LABELS).map(([v, l]) => <option key={v} value={v} style={{ background: '#111' }}>{l}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Next Billing</label>
            <input type="date" value={form.next_billing} onChange={e => set('next_billing', e.target.value)} style={field} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scope</label>
            <select value={form.scope} onChange={e => set('scope', e.target.value)} style={field}>
              <option value="personal" style={{ background: '#111' }}>Personal</option>
              <option value="business" style={{ background: '#111' }}>Business</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Category</label>
            <input value={form.category} onChange={e => set('category', e.target.value)} placeholder="e.g. Phone, Software" style={field} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, gridColumn: '1/-1', padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.08)' }}>
            <div onClick={() => set('hst_eligible', form.hst_eligible ? 0 : 1)} style={{ width: 34, height: 20, borderRadius: 99, position: 'relative', cursor: 'pointer', background: form.hst_eligible ? '#10B981' : 'rgba(255,255,255,0.12)', border: `0.5px solid ${form.hst_eligible ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.1)'}`, flexShrink: 0 }}>
              <div style={{ position: 'absolute', top: 2, left: form.hst_eligible ? 16 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.4)', transition: 'left 0.2s cubic-bezier(0.34,1.56,0.64,1)' }} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>HST Eligible (13%)</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>Toggle if HST applies</div>
            </div>
          </div>
          <div style={{ gridColumn: '1/-1' }}>
            <label style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Notes</label>
            <input value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Optional notes" style={field} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '9px 18px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
          <button onClick={save} disabled={saving || !form.name || !form.amount} style={{ padding: '9px 22px', borderRadius: 10, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', border: 'none', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', opacity: (!form.name || !form.amount) ? 0.5 : 1 }}>
            {saving ? 'Saving…' : 'Add Subscription'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SubscriptionsClient({ initialSubs }: { initialSubs: Sub[] }) {
  const [subs, setSubs] = useState<Sub[]>(initialSubs);
  const [showAdd, setShowAdd] = useState(false);

  const active = subs.filter(s => s.active);
  const inactive = subs.filter(s => !s.active);
  const monthlyTotal = active.reduce((sum, s) => {
    const m = s.frequency === 'annual' ? s.amount / 12 : s.frequency === 'quarterly' ? s.amount / 3 : s.frequency === 'weekly' ? s.amount * 4.33 : s.amount;
    return sum + m;
  }, 0);
  const bizMonthly = active.filter(s => s.scope === 'business').reduce((sum, s) => {
    const m = s.frequency === 'annual' ? s.amount / 12 : s.frequency === 'quarterly' ? s.amount / 3 : s.frequency === 'weekly' ? s.amount * 4.33 : s.amount;
    return sum + m;
  }, 0);

  async function toggleActive(id: number, active: number) {
    setSubs(prev => prev.map(s => s.id === id ? { ...s, active: active ? 0 : 1 } : s));
    await fetch(`/api/subscriptions/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: active ? 0 : 1 }) });
  }

  async function deleteSub(id: number) {
    if (!confirm('Delete this subscription?')) return;
    await fetch(`/api/subscriptions/${id}`, { method: 'DELETE' });
    setSubs(prev => prev.filter(s => s.id !== id));
  }

  const SubCard = ({ s }: { s: Sub }) => {
    const isUpcoming = s.next_billing && new Date(s.next_billing) <= new Date(Date.now() + 7 * 86400000);
    return (
      <div style={{ ...glass, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, opacity: s.active ? 1 : 0.5 }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: `${SCOPE_COLORS[s.scope] || '#818CF8'}22`, border: `0.5px solid ${SCOPE_COLORS[s.scope] || '#818CF8'}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
          {s.scope === 'business' ? '💼' : '🏠'}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>
            {FREQ_LABELS[s.frequency] || s.frequency} · {s.category || 'Uncategorized'}
            {s.next_billing && <span style={{ marginLeft: 8, color: isUpcoming ? '#F59E0B' : 'inherit' }}>· Due {new Date(s.next_billing + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}</span>}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 16, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: SCOPE_COLORS[s.scope] || '#fff' }}>{CAD(s.amount, s.currency)}</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 1 }}>{s.hst_eligible ? 'HST incl.' : 'No HST'}</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => toggleActive(s.id, s.active)} style={{ padding: '5px 12px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: s.active ? 'rgba(255,255,255,0.06)' : 'rgba(16,185,129,0.15)', border: `0.5px solid ${s.active ? 'rgba(255,255,255,0.1)' : 'rgba(16,185,129,0.3)'}`, color: s.active ? 'rgba(255,255,255,0.5)' : '#10B981' }}>
            {s.active ? 'Pause' : 'Resume'}
          </button>
          <button onClick={() => deleteSub(s.id)} style={{ padding: '5px 10px', borderRadius: 8, fontSize: 12, cursor: 'pointer', background: 'rgba(248,113,113,0.1)', border: '0.5px solid rgba(248,113,113,0.2)', color: '#F87171' }}>✕</button>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>Subscriptions</h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>{active.length} active · Track recurring billing</p>
        </div>
        <button onClick={() => setShowAdd(true)} style={{ padding: '9px 20px', borderRadius: 12, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', border: 'none', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', boxShadow: '0 0 24px rgba(99,102,241,0.35)' }}>
          + Add Subscription
        </button>
      </div>

      {/* Summary */}
      <div style={{ display: 'flex', gap: 12 }}>
        {[
          { label: 'Monthly Total', value: CAD(monthlyTotal), color: '#F87171' },
          { label: 'Annual Total', value: CAD(monthlyTotal * 12), color: '#F87171' },
          { label: 'Business/Month', value: CAD(bizMonthly), color: '#818CF8' },
          { label: 'Active Subs', value: String(active.length), color: '#34D399' },
        ].map(c => (
          <div key={c.label} style={{ flex: 1, ...glass, padding: '16px 18px' }}>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{c.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: c.color, fontVariantNumeric: 'tabular-nums' }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Active */}
      <div>
        <h2 style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>Active ({active.length})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {active.length === 0 ? <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14, padding: '20px 0' }}>No active subscriptions. Add one above.</p> : active.map(s => <SubCard key={s.id} s={s} />)}
        </div>
      </div>

      {/* Paused */}
      {inactive.length > 0 && (
        <div>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>Paused ({inactive.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {inactive.map(s => <SubCard key={s.id} s={s} />)}
          </div>
        </div>
      )}

      {showAdd && <AddModal onSave={s => { setSubs(prev => [s, ...prev]); setShowAdd(false); }} onClose={() => setShowAdd(false)} />}
    </div>
  );
}
