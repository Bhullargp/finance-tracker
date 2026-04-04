'use client';
import { useState, useCallback } from 'react';

const CAD = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);

function debounce<T extends (...args: any[]) => void>(fn: T, ms: number): T {
  let t: ReturnType<typeof setTimeout>;
  return ((...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); }) as T;
}

export default function SearchClient() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ transactions: any[]; expenses: any[]; documents: any[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const doSearch = useCallback(debounce(async (query: string) => {
    if (query.length < 2) { setResults(null); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      setResults(await res.json());
    } finally { setLoading(false); }
  }, 350), []);

  function onChange(v: string) { setQ(v); doSearch(v); }

  const total = results ? results.transactions.length + results.expenses.length + results.documents.length : 0;
  const glass = { background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 14 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', margin: '0 0 16px' }}>Search</h1>
        <div style={{ position: 'relative' }}>
          <svg style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }}
            width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            autoFocus value={q} onChange={e => onChange(e.target.value)}
            placeholder="Search transactions, expenses, documents…"
            style={{
              width: '100%', paddingLeft: 48, paddingRight: 20, paddingTop: 16, paddingBottom: 16,
              background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.12)',
              borderRadius: 14, color: '#fff', fontSize: 16, outline: 'none', boxSizing: 'border-box',
              transition: 'border-color 0.15s',
            }}
          />
          {loading && <div style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>Searching…</div>}
        </div>
        {results && q.length >= 2 && (
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 8 }}>{total} result{total !== 1 ? 's' : ''} for "{q}"</p>
        )}
      </div>

      {!results && (
        <div style={{ ...glass, padding: '60px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: 40, marginBottom: 10 }}>🔍</p>
          <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Start typing to search</p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>Search across all transactions, expenses, and documents.</p>
        </div>
      )}

      {results && results.transactions.length > 0 && (
        <div>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Bank Transactions ({results.transactions.length})</h2>
          <div style={{ ...glass, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {results.transactions.map((t: any) => (
                  <tr key={t.id} style={{ borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '11px 16px', fontSize: 12, color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap' }}>
                      {new Date(t.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: '2-digit' })}
                    </td>
                    <td style={{ padding: '11px 16px', fontSize: 13, fontWeight: 500 }}>{t.description}</td>
                    <td style={{ padding: '11px 16px', fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{t.category || '—'}</td>
                    <td style={{ padding: '11px 16px', textAlign: 'right', fontWeight: 600, color: t.debit ? '#F87171' : '#34D399', fontVariantNumeric: 'tabular-nums' }}>
                      {t.debit ? `−${CAD(t.debit)}` : `+${CAD(t.credit || 0)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {results && results.expenses.length > 0 && (
        <div>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Expenses ({results.expenses.length})</h2>
          <div style={{ ...glass, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {results.expenses.map((e: any) => (
                  <tr key={e.id} style={{ borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '11px 16px', fontSize: 12, color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap' }}>
                      {new Date(e.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: '2-digit' })}
                    </td>
                    <td style={{ padding: '11px 16px', fontSize: 13, fontWeight: 500 }}>{e.vendor}</td>
                    <td style={{ padding: '11px 16px', fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{e.category}</td>
                    <td style={{ padding: '11px 16px', textAlign: 'right', fontWeight: 600, color: '#F87171', fontVariantNumeric: 'tabular-nums' }}>−{CAD(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {results && results.documents.length > 0 && (
        <div>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Documents ({results.documents.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {results.documents.map((d: any) => (
              <div key={d.id} style={{ ...glass, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: 24 }}>📄</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{d.name}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{d.doc_type} · {d.uploaded_by} · {new Date(d.uploaded_at).toLocaleDateString('en-CA')}</div>
                </div>
                <a href={`/api/documents/file?key=${encodeURIComponent(d.file_key)}`} target="_blank" style={{ padding: '5px 12px', borderRadius: 8, background: 'rgba(99,102,241,0.15)', border: '0.5px solid rgba(99,102,241,0.3)', color: '#818CF8', fontSize: 11, fontWeight: 600, textDecoration: 'none' }}>View</a>
              </div>
            ))}
          </div>
        </div>
      )}

      {results && total === 0 && (
        <div style={{ ...glass, padding: '50px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: 32, marginBottom: 8 }}>🤷</p>
          <p style={{ fontSize: 15, fontWeight: 600 }}>No results found for "{q}"</p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>Try a different search term.</p>
        </div>
      )}
    </div>
  );
}
