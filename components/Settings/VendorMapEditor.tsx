'use client';
import { useState, useEffect } from 'react';

interface VendorRule {
  id: number;
  vendor_pattern: string;
  vendor_name: string;
  category: string;
  scope: string;
  t2125_line: number | null;
  hst_claimable: number;
  times_seen: number;
  confidence: number;
}

interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  t2125_line: number | null;
  scope: string;
}

const blank = { vendor_pattern: '', vendor_name: '', category: '', scope: 'business', t2125_line: '', hst_claimable: 1 };

const inp = { padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 13, width: '100%' } as const;
const sel = { ...inp } as const;

export default function VendorMapEditor() {
  const [rules, setRules]     = useState<VendorRule[]>([]);
  const [cats, setCats]       = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<VendorRule | null>(null);
  const [form, setForm]       = useState({ ...blank });
  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const [r, c] = await Promise.all([fetch('/api/vendor-map'), fetch('/api/categories')]);
    setRules(await r.json());
    setCats(await c.json());
    setLoading(false);
  };

  const openNew = () => { setEditing(null); setForm({ ...blank }); setShowForm(true); };
  const openEdit = (r: VendorRule) => {
    setEditing(r);
    setForm({ vendor_pattern: r.vendor_pattern, vendor_name: r.vendor_name, category: r.category, scope: r.scope, t2125_line: r.t2125_line?.toString() || '', hst_claimable: r.hst_claimable });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, t2125_line: form.t2125_line ? parseInt(form.t2125_line) : null, hst_claimable: Number(form.hst_claimable) };
    if (editing) {
      await fetch(`/api/vendor-map/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    } else {
      await fetch('/api/vendor-map', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    }
    setShowForm(false); setEditing(null); load();
  };

  const del = async (id: number) => {
    if (!confirm('Delete this rule?')) return;
    await fetch(`/api/vendor-map/${id}`, { method: 'DELETE' });
    load();
  };

  const applyRules = async () => {
    setApplying(true); setApplyResult(null);
    const res = await fetch('/api/rules/apply', { method: 'POST' });
    const data = await res.json();
    setApplyResult(data.error ? `Error: ${data.error}` : `✓ ${data.matched} transactions auto-categorized`);
    setApplying(false);
  };

  // When category changes in form, auto-fill t2125_line from categories table
  const onCategoryChange = (name: string) => {
    const cat = cats.find(c => c.name === name);
    setForm(f => ({ ...f, category: name, t2125_line: cat?.t2125_line?.toString() || f.t2125_line }));
  };

  if (loading) return <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>Loading…</p>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={applyRules} disabled={applying}
            style={{ padding: '8px 16px', borderRadius: 9, background: applying ? 'rgba(255,255,255,0.04)' : 'rgba(16,185,129,0.15)', border: '0.5px solid rgba(16,185,129,0.4)', color: applying ? 'rgba(255,255,255,0.3)' : '#34D399', fontSize: 12, fontWeight: 700, cursor: applying ? 'not-allowed' : 'pointer' }}>
            {applying ? '⏳ Running…' : '⚡ Apply Rules to All'}
          </button>
          {applyResult && <span style={{ fontSize: 12, color: applyResult.startsWith('✓') ? '#34D399' : '#F87171', fontWeight: 600 }}>{applyResult}</span>}
        </div>
        <button onClick={openNew}
          style={{ padding: '8px 14px', borderRadius: 9, background: 'rgba(99,102,241,0.2)', border: '0.5px solid rgba(99,102,241,0.4)', color: '#818CF8', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          + Add Rule
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, fontWeight: 700, margin: 0 }}>{editing ? 'Edit Rule' : 'New Rule'}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Vendor Pattern (keyword)</label>
              <input style={inp} value={form.vendor_pattern} onChange={e => setForm(f => ({ ...f, vendor_pattern: e.target.value }))} placeholder="e.g. SHELL, TIM HORTONS" required />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Display Name</label>
              <input style={inp} value={form.vendor_name} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))} placeholder="e.g. Shell Canada" required />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Category</label>
              <select style={sel} value={form.category} onChange={e => onCategoryChange(e.target.value)} required>
                <option value="">Select category</option>
                {cats.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Scope</label>
              <select style={sel} value={form.scope} onChange={e => setForm(f => ({ ...f, scope: e.target.value }))}>
                <option value="business">Business</option>
                <option value="personal">Personal</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!form.hst_claimable} onChange={e => setForm(f => ({ ...f, hst_claimable: e.target.checked ? 1 : 0 }))} />
              HST claimable (ITC)
            </label>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
                style={{ padding: '7px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.06)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', fontSize: 12, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit"
                style={{ padding: '7px 16px', borderRadius: 8, background: 'rgba(99,102,241,0.25)', border: '0.5px solid rgba(99,102,241,0.5)', color: '#818CF8', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                {editing ? 'Save' : 'Create'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Rules list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 400, overflowY: 'auto' }}>
        {rules.length === 0 && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.25)', textAlign: 'center', padding: '24px 0' }}>No rules yet. Add one to start auto-categorizing.</p>}
        {rules.map(r => {
          const cat = cats.find(c => c.name === r.category);
          return (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <code style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: 'rgba(99,102,241,0.15)', color: '#818CF8', fontFamily: 'monospace' }}>{r.vendor_pattern}</code>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{r.vendor_name}</span>
                <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 99, background: cat ? `${cat.color}22` : 'rgba(255,255,255,0.07)', color: cat?.color || 'rgba(255,255,255,0.5)' }}>
                  {cat?.icon} {r.category}
                </span>
                <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 99, background: r.scope === 'business' ? 'rgba(0,122,255,0.12)' : 'rgba(191,90,242,0.12)', color: r.scope === 'business' ? '#5AC8FA' : '#BF5AF2' }}>{r.scope}</span>
                {r.hst_claimable ? <span style={{ fontSize: 10, color: '#34D399' }}>ITC</span> : null}
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {r.times_seen > 0 && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>{r.times_seen}×</span>}
                <button onClick={() => openEdit(r)} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 7, background: 'rgba(255,255,255,0.06)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}>Edit</button>
                <button onClick={() => del(r.id)} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 7, background: 'rgba(248,113,113,0.1)', border: '0.5px solid rgba(248,113,113,0.2)', color: '#F87171', cursor: 'pointer' }}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
