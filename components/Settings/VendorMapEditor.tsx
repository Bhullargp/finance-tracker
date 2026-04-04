'use client';
import { useState, useEffect, useRef } from 'react';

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

interface VendorSuggestion {
  vendor: string;
  count: number;
  total_debit: number;
  last_seen: string;
  category: string | null;
  scope: string;
}

const blank = { vendor_pattern: '', vendor_name: '', category: '', scope: 'business', t2125_line: '', hst_claimable: 1 };

const inp = { padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 13, width: '100%' } as const;
const sel = { ...inp } as const;

export default function VendorMapEditor() {
  const [rules, setRules]         = useState<VendorRule[]>([]);
  const [cats, setCats]           = useState<Category[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [editing, setEditing]     = useState<VendorRule | null>(null);
  const [form, setForm]           = useState({ ...blank });
  const [applying, setApplying]   = useState(false);
  const [applyResult, setApplyResult] = useState<string | null>(null);
  const [search, setSearch]       = useState('');

  // Pattern match preview
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const matchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Vendor suggestions dropdown
  const [suggestions, setSuggestions] = useState<VendorSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const [r, c] = await Promise.all([fetch('/api/vendor-map'), fetch('/api/categories')]);
    setRules(await r.json());
    setCats(await c.json());
    setLoading(false);
  };

  const openNew = () => { setEditing(null); setForm({ ...blank }); setMatchCount(null); setSuggestions([]); setShowForm(true); };
  const openEdit = (r: VendorRule) => {
    setEditing(r);
    setForm({ vendor_pattern: r.vendor_pattern, vendor_name: r.vendor_name, category: r.category, scope: r.scope, t2125_line: r.t2125_line?.toString() || '', hst_claimable: r.hst_claimable });
    setMatchCount(null);
    setSuggestions([]);
    setShowForm(true);
  };

  // Debounced match-count preview when pattern changes
  function onPatternChange(value: string) {
    setForm(f => ({ ...f, vendor_pattern: value }));
    setMatchCount(null);

    if (matchTimer.current) clearTimeout(matchTimer.current);
    if (suggestTimer.current) clearTimeout(suggestTimer.current);

    if (value.trim().length >= 2) {
      setMatchLoading(true);
      matchTimer.current = setTimeout(async () => {
        const res = await fetch('/api/vendors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pattern: value.trim() }) });
        const { count } = await res.json();
        setMatchCount(count);
        setMatchLoading(false);
      }, 400);

      suggestTimer.current = setTimeout(async () => {
        const res = await fetch(`/api/vendors?q=${encodeURIComponent(value.trim())}&limit=8`);
        const rows: VendorSuggestion[] = await res.json();
        setSuggestions(rows.slice(0, 8));
        setShowSuggestions(rows.length > 0);
      }, 300);
    } else {
      setMatchLoading(false);
      setShowSuggestions(false);
      setSuggestions([]);
    }
  }

  function pickSuggestion(s: VendorSuggestion) {
    setForm(f => ({
      ...f,
      vendor_pattern: s.vendor.slice(0, 40).trim(),
      vendor_name: f.vendor_name || s.vendor.slice(0, 40).trim(),
      scope: s.scope || f.scope,
      category: s.category || f.category,
    }));
    setShowSuggestions(false);
    // Trigger match count for the selected pattern
    onPatternChange(s.vendor.slice(0, 40).trim());
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, t2125_line: form.t2125_line ? parseInt(form.t2125_line) : null, hst_claimable: Number(form.hst_claimable) };
    if (editing) {
      await fetch(`/api/vendor-map/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    } else {
      await fetch('/api/vendor-map', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    }
    setShowForm(false); setEditing(null); setMatchCount(null); load();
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

  const onCategoryChange = (name: string) => {
    const cat = cats.find(c => c.name === name);
    setForm(f => ({ ...f, category: name, t2125_line: cat?.t2125_line?.toString() || f.t2125_line }));
  };

  const filtered = search.trim()
    ? rules.filter(r =>
        r.vendor_pattern.toLowerCase().includes(search.toLowerCase()) ||
        r.vendor_name.toLowerCase().includes(search.toLowerCase()) ||
        r.category.toLowerCase().includes(search.toLowerCase())
      )
    : rules;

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
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search rules…"
            style={{ ...inp, width: 180, fontSize: 12, padding: '6px 10px' }}
          />
          <button onClick={openNew}
            style={{ padding: '8px 14px', borderRadius: 9, background: 'rgba(99,102,241,0.2)', border: '0.5px solid rgba(99,102,241,0.4)', color: '#818CF8', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            + Add Rule
          </button>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, fontWeight: 700, margin: 0 }}>{editing ? 'Edit Rule' : 'New Rule'}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {/* Pattern with live match preview + suggestions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Vendor Pattern (keyword)</label>
                {form.vendor_pattern.trim().length >= 2 && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: matchLoading ? 'rgba(255,255,255,0.3)' : matchCount === 0 ? '#F87171' : '#F59E0B' }}>
                    {matchLoading ? '…' : matchCount === null ? '' : `${matchCount} match${matchCount !== 1 ? 'es' : ''}`}
                  </span>
                )}
              </div>
              <input
                style={inp}
                value={form.vendor_pattern}
                onChange={e => onPatternChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                placeholder="e.g. SHELL, TIM HORTONS"
                required
              />
              {/* Suggestions dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: '#0F0F18', border: '0.5px solid rgba(255,255,255,0.15)', borderRadius: 8, boxShadow: '0 12px 32px rgba(0,0,0,0.6)', overflow: 'hidden', marginTop: 2 }}>
                  {suggestions.map((s, i) => (
                    <div key={i} onMouseDown={() => pickSuggestion(s)}
                      style={{ padding: '8px 12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '0.5px solid rgba(255,255,255,0.05)', background: 'transparent' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, flex: 1, marginRight: 8 }}>{s.vendor}</div>
                      <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', flexShrink: 0 }}>{s.count}×</span>
                    </div>
                  ))}
                </div>
              )}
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
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!form.hst_claimable} onChange={e => setForm(f => ({ ...f, hst_claimable: e.target.checked ? 1 : 0 }))} />
              HST claimable (ITC)
            </label>
            {matchCount !== null && matchCount > 0 && (
              <span style={{ fontSize: 12, color: '#F59E0B', background: 'rgba(245,158,11,0.1)', border: '0.5px solid rgba(245,158,11,0.25)', borderRadius: 6, padding: '3px 10px' }}>
                Will apply to {matchCount} transaction{matchCount !== 1 ? 's' : ''}
              </span>
            )}
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => { setShowForm(false); setEditing(null); setMatchCount(null); }}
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
        {filtered.length === 0 && (
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.25)', textAlign: 'center', padding: '24px 0' }}>
            {search ? `No rules matching "${search}"` : 'No rules yet. Add one to start auto-categorizing.'}
          </p>
        )}
        {filtered.map(r => {
          const cat = cats.find(c => c.name === r.category);
          return (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, overflow: 'hidden' }}>
                <code style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, background: 'rgba(99,102,241,0.15)', color: '#818CF8', fontFamily: 'monospace', flexShrink: 0 }}>{r.vendor_pattern}</code>
                <span style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.vendor_name}</span>
                <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 99, background: cat ? `${cat.color}22` : 'rgba(255,255,255,0.07)', color: cat?.color || 'rgba(255,255,255,0.5)', flexShrink: 0 }}>
                  {cat?.icon} {r.category}
                </span>
                <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 99, background: r.scope === 'business' ? 'rgba(0,122,255,0.12)' : r.scope === 'mixed' ? 'rgba(252,211,77,0.12)' : 'rgba(191,90,242,0.12)', color: r.scope === 'business' ? '#5AC8FA' : r.scope === 'mixed' ? '#FCD34D' : '#BF5AF2', flexShrink: 0 }}>{r.scope}</span>
                {r.hst_claimable ? <span style={{ fontSize: 10, color: '#34D399', flexShrink: 0 }}>ITC</span> : null}
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                {r.times_seen > 0 && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>{r.times_seen}×</span>}
                <button onClick={() => openEdit(r)} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 7, background: 'rgba(255,255,255,0.06)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}>Edit</button>
                <button onClick={() => del(r.id)} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 7, background: 'rgba(248,113,113,0.1)', border: '0.5px solid rgba(248,113,113,0.2)', color: '#F87171', cursor: 'pointer' }}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
      {search && filtered.length < rules.length && (
        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', textAlign: 'center', margin: 0 }}>
          Showing {filtered.length} of {rules.length} rules
        </p>
      )}
    </div>
  );
}
