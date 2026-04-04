'use client';

import { useState, useRef, useTransition, useMemo, useEffect } from 'react';

interface DbCategory { id: number; name: string; color: string; icon: string; scope: string; t2125_line: number | null; }

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);

const STATUS_COLORS: Record<string, { bg: string; color: string; dot: string; label: string }> = {
  needs_review:     { bg: 'rgba(245,158,11,0.15)',  color: '#F59E0B', dot: '#F59E0B', label: 'Needs Review' },
  auto_categorized: { bg: 'rgba(99,102,241,0.15)',  color: '#818CF8', dot: '#818CF8', label: 'Auto'         },
  confirmed:        { bg: 'rgba(16,185,129,0.15)',   color: '#10B981', dot: '#10B981', label: 'Confirmed'    },
};

const SCOPE_STYLES: Record<string, { bg: string; color: string; border: string }> = {
  business:     { bg: 'rgba(99,102,241,0.2)',  color: '#818CF8', border: 'rgba(99,102,241,0.4)'  },
  personal:     { bg: 'rgba(236,72,153,0.2)',  color: '#F472B6', border: 'rgba(236,72,153,0.4)'  },
  mixed:        { bg: 'rgba(245,158,11,0.2)',  color: '#FCD34D', border: 'rgba(245,158,11,0.4)'  },
  uncategorized:{ bg: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)', border: 'rgba(255,255,255,0.1)' },
};

type FilterScope = 'all' | 'business' | 'personal' | 'needs_review';

interface Transaction {
  id: number;
  date: string;
  description: string;
  account_name?: string;
  debit: number | null;
  credit: number | null;
  category: string | null;
  scope: string;
  hst_eligible: number;
  hst_amount: number;
  status: string;
  notes: string | null;
  receipt_path: string | null;
  uploaded_by: string | null;
}

interface Props {
  transactions: Transaction[];
  reviewCount: number;
}

/* ─── Inline Category Select ──────────────────────────────────── */
function CategorySelect({ value, onChange, categories }: { value: string | null; onChange: (v: string) => void; categories: DbCategory[] }) {
  const biz      = categories.filter(c => c.scope === 'business' || c.scope === 'both');
  const personal = categories.filter(c => c.scope === 'personal' || c.scope === 'both');
  return (
    <select
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      style={{
        background: 'transparent',
        border: value ? '0.5px solid rgba(255,255,255,0.12)' : '0.5px dashed rgba(255,255,255,0.2)',
        borderRadius: 8,
        color: value ? '#fff' : 'rgba(255,255,255,0.35)',
        fontSize: 12,
        padding: '4px 8px',
        cursor: 'pointer',
        outline: 'none',
        minWidth: 160,
      }}
    >
      <option value="" style={{ background: '#111' }}>— pick category —</option>
      <optgroup label="Business" style={{ background: '#111' }}>
        {biz.map(c => <option key={c.id} value={c.name} style={{ background: '#111' }}>{c.icon} {c.name}</option>)}
      </optgroup>
      <optgroup label="Personal" style={{ background: '#111' }}>
        {personal.map(c => <option key={c.id} value={c.name} style={{ background: '#111' }}>{c.icon} {c.name}</option>)}
      </optgroup>
    </select>
  );
}

/* ─── Scope Toggle ────────────────────────────────────────────── */
function ScopeToggle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const scopes = ['business', 'personal', 'mixed'] as const;
  return (
    <div style={{ display: 'flex', borderRadius: 8, overflow: 'hidden', border: '0.5px solid rgba(255,255,255,0.1)', width: 'fit-content' }}>
      {scopes.map(s => {
        const active = value === s;
        const st = SCOPE_STYLES[s];
        return (
          <button key={s} onClick={() => onChange(s)} style={{
            padding: '3px 10px', fontSize: 11, fontWeight: 600, cursor: 'pointer', border: 'none',
            transition: 'all 0.15s',
            background: active ? st.bg : 'transparent',
            color: active ? st.color : 'rgba(255,255,255,0.28)',
          }}>
            {s === 'business' ? 'Biz' : s === 'personal' ? 'Personal' : 'Mixed'}
          </button>
        );
      })}
    </div>
  );
}

/* ─── HST Toggle ──────────────────────────────────────────────── */
function HSTToggle({ on, amount, onChange }: { on: boolean; amount: number; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div
        onClick={() => onChange(!on)}
        style={{
          width: 32, height: 18, borderRadius: 99, position: 'relative', cursor: 'pointer',
          background: on ? '#10B981' : 'rgba(255,255,255,0.1)',
          border: `0.5px solid ${on ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.15)'}`,
          transition: 'all 0.2s',
          flexShrink: 0,
        }}
      >
        <div style={{
          position: 'absolute', top: 2, left: on ? 14 : 2, width: 14, height: 14, borderRadius: '50%',
          background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
          transition: 'left 0.2s cubic-bezier(0.34,1.56,0.64,1)',
        }} />
      </div>
      {on && amount > 0 && (
        <span style={{ fontSize: 11, color: '#10B981', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
          {CAD(amount)}
        </span>
      )}
    </div>
  );
}

/* ─── Status Badge ────────────────────────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS.needs_review;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 99, background: s.bg, width: 'fit-content' }}>
      <div style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      <span style={{ fontSize: 10, fontWeight: 700, color: s.color, letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{s.label}</span>
    </div>
  );
}

/* ─── Receipt Modal ───────────────────────────────────────────── */
function ReceiptModal({ url, desc, onClose }: { url: string; desc: string; onClose: () => void }) {
  const isPdf = url.includes('.pdf') || url.includes('pdf');
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#0F0F18', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 20, overflow: 'hidden', maxWidth: 800, width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 40px 80px rgba(0,0,0,0.7)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '0.5px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ fontSize: 14, fontWeight: 600, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 500 }}>{desc}</p>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: 8, cursor: 'pointer', fontSize: 14 }}>✕</button>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
          {isPdf
            ? <iframe src={url} style={{ width: '100%', height: 600, border: 'none', borderRadius: 8 }} />
            : <img src={url} alt="Receipt" style={{ maxWidth: '100%', height: 'auto', borderRadius: 8, display: 'block', margin: '0 auto' }} />
          }
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────────── */
export default function TransactionsClient({ transactions: initial, reviewCount }: Props) {
  const [txns, setTxns] = useState<Transaction[]>(initial);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState<FilterScope>('all');
  const [receipt, setReceipt] = useState<{ url: string; desc: string } | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const [applying, setApplying] = useState(false);
  const [appliedMsg, setAppliedMsg] = useState('');
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<number | null>(null);
  const [, startT] = useTransition();

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories).catch(() => {});
  }, []);

  const filtered = useMemo(() => txns.filter(t => {
    if (scope === 'business' && t.scope !== 'business') return false;
    if (scope === 'personal' && t.scope !== 'personal') return false;
    if (scope === 'needs_review' && t.status !== 'needs_review') return false;
    if (search) {
      const q = search.toLowerCase();
      if (!t.description?.toLowerCase().includes(q) &&
          !t.category?.toLowerCase().includes(q) &&
          !(t.account_name || '').toLowerCase().includes(q)) return false;
    }
    return true;
  }), [txns, scope, search]);

  const totals = useMemo(() => ({
    debit: filtered.reduce((s, t) => s + (t.debit || 0), 0),
    credit: filtered.reduce((s, t) => s + (t.credit || 0), 0),
    hst: filtered.reduce((s, t) => s + (t.hst_eligible ? t.hst_amount || 0 : 0), 0),
    bizDebit: filtered.filter(t => t.scope === 'business').reduce((s, t) => s + (t.debit || 0), 0),
    needsReview: filtered.filter(t => t.status === 'needs_review').length,
  }), [filtered]);

  function patch(id: number, data: Partial<Transaction>) {
    setTxns(prev => prev.map(t => t.id === id ? { ...t, ...data } : t));
    startT(async () => {
      await fetch(`/api/transactions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    });
  }

  function onCategory(id: number, category: string) {
    const cat = categories.find(c => c.name === category);
    const newScope = cat && cat.scope !== 'both' ? cat.scope : undefined;
    patch(id, { category, status: 'confirmed', ...(newScope ? { scope: newScope } : {}) });
  }

  function onScope(id: number, s: string) {
    patch(id, { scope: s, status: 'confirmed' });
  }

  function onHST(id: number, on: boolean) {
    const tx = txns.find(t => t.id === id);
    const amount = tx?.debit || tx?.credit || 0;
    const hst_amount = on ? parseFloat((amount * (13 / 113)).toFixed(2)) : 0;
    setTxns(prev => prev.map(t => t.id === id ? { ...t, hst_eligible: on ? 1 : 0, hst_amount } : t));
    startT(async () => {
      await fetch(`/api/transactions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hst_eligible: on ? 1 : 0 }),
      });
    });
  }

  function confirm(id: number) {
    patch(id, { status: 'confirmed' });
  }

  async function applyRules() {
    setApplying(true);
    try {
      const res = await fetch('/api/review', { method: 'POST' });
      const { matched } = await res.json();
      setAppliedMsg(`✓ ${matched} transaction${matched !== 1 ? 's' : ''} auto-categorized`);
      // Refresh
      const fresh = await fetch('/api/transactions').then(r => r.json()).catch(() => null);
      if (fresh) setTxns(fresh);
      setTimeout(() => setAppliedMsg(''), 4000);
    } finally {
      setApplying(false);
    }
  }

  function triggerUpload(id: number) {
    uploadTarget.current = id;
    fileRef.current?.click();
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const id = uploadTarget.current;
    if (!file || !id) return;
    e.target.value = '';
    setUploading(id);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`/api/transactions/${id}/receipt`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.receipt_path) {
        setTxns(prev => prev.map(t => t.id === id ? { ...t, receipt_path: data.receipt_path } : t));
      }
    } finally {
      setUploading(null);
    }
  }

  const filterBtn = (label: string, value: FilterScope, count?: number) => {
    const active = scope === value;
    const isAlert = value === 'needs_review' && (count || 0) > 0;
    return (
      <button key={value} onClick={() => setScope(value)} style={{
        padding: '6px 14px', borderRadius: 99, fontSize: 12, fontWeight: 600, cursor: 'pointer',
        border: `0.5px solid ${active ? 'rgba(99,102,241,0.5)' : isAlert ? 'rgba(245,158,11,0.3)' : 'rgba(255,255,255,0.09)'}`,
        background: active ? 'rgba(99,102,241,0.18)' : isAlert ? 'rgba(245,158,11,0.08)' : 'rgba(255,255,255,0.04)',
        color: active ? '#818CF8' : isAlert ? '#F59E0B' : 'rgba(255,255,255,0.5)',
        display: 'flex', alignItems: 'center', gap: 6,
        transition: 'all 0.15s',
      }}>
        {label}
        {count !== undefined && (
          <span style={{
            background: isAlert ? '#F59E0B' : 'rgba(255,255,255,0.15)',
            color: isAlert ? '#000' : 'rgba(255,255,255,0.6)',
            borderRadius: 99, padding: '0px 6px', fontSize: 10, fontWeight: 700,
          }}>{count}</span>
        )}
      </button>
    );
  };

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={handleUpload} />

      {/* Summary chips */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {[
          { label: 'Total Out', value: CAD(totals.debit), color: '#F87171' },
          { label: 'Total In', value: CAD(totals.credit), color: '#34D399' },
          { label: 'Business Exp', value: CAD(totals.bizDebit), color: '#818CF8' },
          { label: 'HST Claimable', value: CAD(totals.hst), color: '#10B981' },
        ].map(c => (
          <div key={c.label} style={{ padding: '8px 16px', borderRadius: 99, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.09)' }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginRight: 6 }}>{c.label}</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: c.color, fontVariantNumeric: 'tabular-nums' }}>{c.value}</span>
          </div>
        ))}
      </div>

      {/* Filters + actions row */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        {filterBtn('All', 'all', txns.length)}
        {filterBtn('Business', 'business')}
        {filterBtn('Personal', 'personal')}
        {filterBtn('Needs Review', 'needs_review', totals.needsReview)}

        <div style={{ flex: 1 }} />

        {appliedMsg && <span style={{ fontSize: 12, color: '#10B981', fontWeight: 600 }}>{appliedMsg}</span>}

        <button onClick={applyRules} disabled={applying} style={{
          padding: '7px 16px', borderRadius: 10, fontSize: 12, fontWeight: 600, cursor: applying ? 'wait' : 'pointer',
          background: 'rgba(99,102,241,0.15)', border: '0.5px solid rgba(99,102,241,0.35)', color: '#818CF8',
          transition: 'all 0.15s',
        }}>
          {applying ? 'Applying…' : '⚡ Auto-Apply Rules'}
        </button>

        <div style={{ position: 'relative' }}>
          <svg style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', opacity: 0.35 }}
            width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 7, paddingBottom: 7, borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 12, outline: 'none', width: 180 }}
          />
        </div>
      </div>

      {/* Table */}
      <div style={{ background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 18, overflow: 'hidden' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '56px 24px', textAlign: 'center' }}>
            <p style={{ fontSize: 32, marginBottom: 8 }}>📭</p>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.35)' }}>No transactions match this filter.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
              <thead>
                <tr style={{ borderBottom: '0.5px solid rgba(255,255,255,0.08)' }}>
                  {['Date', 'Description', 'Category', 'Scope', 'HST', 'Amount', 'Status', 'Receipt'].map(h => (
                    <th key={h} style={{
                      padding: '12px 14px', textAlign: h === 'Amount' ? 'right' : 'left',
                      fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase',
                      color: 'rgba(255,255,255,0.25)', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const amount = t.debit || t.credit || 0;
                  const isDebit = !!t.debit;
                  const receiptUrl = t.receipt_path ? `/api/receipts/file?name=${encodeURIComponent(t.receipt_path)}` : null;

                  return (
                    <tr key={t.id} style={{ borderBottom: '0.5px solid rgba(255,255,255,0.04)', transition: 'background 0.1s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.025)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>

                      {/* Date */}
                      <td style={{ padding: '12px 14px', fontSize: 12, color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap' }}>
                        {new Date(t.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: '2-digit' })}
                      </td>

                      {/* Description */}
                      <td style={{ padding: '12px 14px', maxWidth: 200 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={t.description}>
                          {t.description}
                        </div>
                        {t.account_name && (
                          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 1 }}>{t.account_name}</div>
                        )}
                      </td>

                      {/* Category */}
                      <td style={{ padding: '10px 14px' }}>
                        <CategorySelect value={t.category} onChange={v => onCategory(t.id, v)} categories={categories} />
                      </td>

                      {/* Scope */}
                      <td style={{ padding: '10px 14px' }}>
                        <ScopeToggle value={t.scope} onChange={v => onScope(t.id, v)} />
                      </td>

                      {/* HST */}
                      <td style={{ padding: '10px 14px' }}>
                        <HSTToggle on={!!t.hst_eligible} amount={t.hst_amount} onChange={v => onHST(t.id, v)} />
                      </td>

                      {/* Amount */}
                      <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: 14, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: isDebit ? '#F87171' : '#34D399' }}>
                          {isDebit ? '−' : '+'}{CAD(amount)}
                        </span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '10px 14px' }}>
                        {t.status === 'needs_review' ? (
                          <button onClick={() => confirm(t.id)} title="Mark as confirmed" style={{
                            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                          }}>
                            <StatusBadge status={t.status} />
                          </button>
                        ) : (
                          <StatusBadge status={t.status} />
                        )}
                      </td>

                      {/* Receipt */}
                      <td style={{ padding: '10px 14px' }}>
                        {receiptUrl ? (
                          <button onClick={() => setReceipt({ url: receiptUrl, desc: t.description })} style={{
                            padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                            background: 'rgba(99,102,241,0.15)', border: '0.5px solid rgba(99,102,241,0.3)', color: '#818CF8',
                          }}>📎 View</button>
                        ) : (
                          <button onClick={() => triggerUpload(t.id)} disabled={uploading === t.id} style={{
                            padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 500, cursor: 'pointer',
                            background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)',
                            color: 'rgba(255,255,255,0.35)',
                          }}>
                            {uploading === t.id ? '⏳' : '+ Receipt'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {receipt && <ReceiptModal url={receipt.url} desc={receipt.desc} onClose={() => setReceipt(null)} />}
    </>
  );
}
