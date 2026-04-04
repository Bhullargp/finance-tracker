'use client';
import { useState, useEffect } from 'react';

interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  t2125_line: number | null;
  scope: string;
  is_system: number;
}

const PRESET_COLORS = ['#818CF8','#6366F1','#10B981','#34D399','#F59E0B','#F87171','#EC4899','#8B5CF6','#5AC8FA','#F472B6','#6B7280'];
const SCOPE_OPTS = [{ v:'both', l:'Both' }, { v:'business', l:'Business' }, { v:'personal', l:'Personal' }];

export default function CategoriesEditor() {
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', color: '#818CF8', icon: '📁', t2125_line: '', scope: 'both' });
  const [err, setErr] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const res = await fetch('/api/categories');
    setCats(await res.json());
    setLoading(false);
  };

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', color: '#818CF8', icon: '📁', t2125_line: '', scope: 'both' });
    setErr('');
    setShowForm(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({ name: c.name, color: c.color, icon: c.icon, t2125_line: c.t2125_line?.toString() || '', scope: c.scope });
    setErr('');
    setShowForm(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const payload = { ...form, t2125_line: form.t2125_line ? parseInt(form.t2125_line) : null };
    const res = editing
      ? await fetch(`/api/categories/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      : await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) { setErr(data.error || 'Error'); return; }
    setShowForm(false);
    load();
  };

  const del = async (c: Category) => {
    if (!confirm(`Delete "${c.name}"?`)) return;
    const res = await fetch(`/api/categories/${c.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) { alert(data.error); return; }
    load();
  };

  const userCats = cats.filter(c => !c.is_system);
  const sysCats  = cats.filter(c => c.is_system);

  if (loading) return <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>Loading…</p>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Add form */}
      {showForm && (
        <form onSubmit={submit} style={{ padding: '16px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, fontWeight: 700, margin: 0 }}>{editing ? 'Edit Category' : 'New Category'}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10 }}>
            <input
              value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Category name" required
              style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 13 }}
            />
            <input
              value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
              placeholder="Icon" maxLength={4}
              style={{ width: 52, textAlign: 'center', padding: '8px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 18 }}
            />
            <select value={form.scope} onChange={e => setForm(f => ({ ...f, scope: e.target.value }))}
              style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 12 }}>
              {SCOPE_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>Color:</span>
            {PRESET_COLORS.map(c => (
              <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                style={{ width: 22, height: 22, borderRadius: '50%', background: c, border: form.color === c ? '2px solid #fff' : '2px solid transparent', cursor: 'pointer' }}/>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              value={form.t2125_line} onChange={e => setForm(f => ({ ...f, t2125_line: e.target.value }))}
              placeholder="T2125 line # (optional)" type="number"
              style={{ width: 180, padding: '7px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 13 }}
            />
            {err && <span style={{ fontSize: 12, color: '#F87171' }}>{err}</span>}
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setShowForm(false)}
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

      {/* User categories */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', margin: 0 }}>
          {userCats.length} custom · {sysCats.length} system
        </p>
        <button onClick={openNew}
          style={{ padding: '7px 14px', borderRadius: 8, background: 'rgba(99,102,241,0.2)', border: '0.5px solid rgba(99,102,241,0.4)', color: '#818CF8', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
          + Add Category
        </button>
      </div>

      {/* All categories grid */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {cats.map(c => (
          <div key={c.id} style={{
            display: 'flex', alignItems: 'center', gap: 7, padding: '6px 10px 6px 8px',
            borderRadius: 99, background: 'rgba(255,255,255,0.05)',
            border: `0.5px solid ${c.color}44`,
          }}>
            <span style={{ fontSize: 14 }}>{c.icon}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: c.color }}>{c.name}</span>
            {c.t2125_line && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>L{c.t2125_line}</span>}
            {!c.is_system && (
              <div style={{ display: 'flex', gap: 4, marginLeft: 2 }}>
                <button onClick={() => openEdit(c)} style={{ fontSize: 11, background: 'none', border: 'none', color: 'rgba(255,255,255,0.35)', cursor: 'pointer', padding: '0 2px' }}>✎</button>
                <button onClick={() => del(c)} style={{ fontSize: 11, background: 'none', border: 'none', color: 'rgba(248,113,113,0.5)', cursor: 'pointer', padding: '0 2px' }}>✕</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
