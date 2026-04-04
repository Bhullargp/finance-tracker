'use client';
import { useState, useRef } from 'react';

const fmtSize = (b: number) => b < 1024 ? `${b}B` : b < 1048576 ? `${(b/1024).toFixed(1)}KB` : `${(b/1048576).toFixed(1)}MB`;

const TYPE_ICONS: Record<string, string> = {
  receipt: '🧾', statement: '🏦', invoice: '📄', contract: '📋', other: '📁',
};

const TYPE_COLORS: Record<string, string> = {
  receipt: '#818CF8', statement: '#34D399', invoice: '#F59E0B', contract: '#F472B6', other: 'rgba(255,255,255,0.4)',
};

interface Doc {
  id: number; name: string; file_key: string; file_type: string | null; file_size: number | null;
  uploaded_by: string; uploaded_at: string; doc_type: string; notes: string | null; linked_tx_id: number | null;
}

const glass = { background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 14 };

export default function DocumentsClient({ initialDocs, users }: { initialDocs: Doc[]; users: any[] }) {
  const [docs, setDocs] = useState<Doc[]>(initialDocs);
  const [uploading, setUploading] = useState(false);
  const [viewer, setViewer] = useState<Doc | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [uploadedBy, setUploadedBy] = useState('Gurneet');
  const [docType, setDocType] = useState('receipt');
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = filterType === 'all' ? docs : docs.filter(d => d.doc_type === filterType);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = '';
    setUploading(true);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('uploaded_by', uploadedBy);
        fd.append('doc_type', docType);
        const res = await fetch('/api/documents', { method: 'POST', body: fd });
        const data = await res.json();
        if (data.id) {
          setDocs(prev => [{
            id: data.id, name: file.name, file_key: data.file_key,
            file_type: file.type, file_size: file.size,
            uploaded_by: uploadedBy, uploaded_at: new Date().toISOString(),
            doc_type: docType, notes: null, linked_tx_id: null,
          }, ...prev]);
        }
      }
    } finally { setUploading(false); }
  }

  async function deleteDoc(id: number) {
    if (!confirm('Delete this document?')) return;
    await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    setDocs(prev => prev.filter(d => d.id !== id));
  }

  const fileUrl = (key: string) => `/api/documents/file?key=${encodeURIComponent(key)}`;

  const docTypes = ['all', 'receipt', 'statement', 'invoice', 'contract', 'other'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>Documents</h1>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>{docs.length} files stored</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select value={uploadedBy} onChange={e => setUploadedBy(e.target.value)} style={{ background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 9, padding: '8px 12px', color: '#fff', fontSize: 12, outline: 'none' }}>
            {users.map(u => <option key={u.id} value={u.name} style={{ background: '#111' }}>{u.name}</option>)}
          </select>
          <select value={docType} onChange={e => setDocType(e.target.value)} style={{ background: 'rgba(255,255,255,0.07)', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 9, padding: '8px 12px', color: '#fff', fontSize: 12, outline: 'none' }}>
            {['receipt','statement','invoice','contract','other'].map(t => <option key={t} value={t} style={{ background: '#111' }}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
          <input ref={fileRef} type="file" multiple accept="image/*,application/pdf" style={{ display: 'none' }} onChange={upload} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading} style={{
            padding: '9px 20px', borderRadius: 12, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', border: 'none', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', boxShadow: '0 0 24px rgba(99,102,241,0.35)',
          }}>{uploading ? 'Uploading…' : '+ Upload Files'}</button>
        </div>
      </div>

      {/* Type filter */}
      <div style={{ display: 'flex', gap: 8 }}>
        {docTypes.map(t => (
          <button key={t} onClick={() => setFilterType(t)} style={{
            padding: '6px 14px', borderRadius: 99, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            background: filterType === t ? 'rgba(99,102,241,0.18)' : 'rgba(255,255,255,0.04)',
            border: `0.5px solid ${filterType === t ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)'}`,
            color: filterType === t ? '#818CF8' : 'rgba(255,255,255,0.5)',
          }}>
            {t === 'all' ? 'All' : `${TYPE_ICONS[t] || '📁'} ${t.charAt(0).toUpperCase() + t.slice(1)}`}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div style={{ ...glass, padding: '60px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: 40, marginBottom: 10 }}>📂</p>
          <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No documents yet</p>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>Upload receipts, bank statements, or invoices above.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
          {filtered.map(doc => {
            const isImage = doc.file_type?.startsWith('image/');
            const isPdf = doc.file_type === 'application/pdf';
            const typeColor = TYPE_COLORS[doc.doc_type] || TYPE_COLORS.other;
            return (
              <div key={doc.id} style={{ ...glass, padding: '16px', display: 'flex', flexDirection: 'column', gap: 12, cursor: 'pointer' }}
                onClick={() => setViewer(doc)}>
                {/* Preview */}
                <div style={{ height: 120, borderRadius: 10, background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {isImage ? (
                    <img src={fileUrl(doc.file_key)} alt={doc.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover', borderRadius: 10 }} />
                  ) : (
                    <span style={{ fontSize: 40 }}>{isPdf ? '📄' : TYPE_ICONS[doc.doc_type] || '📁'}</span>
                  )}
                </div>

                {/* Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: `${typeColor}22`, color: typeColor, border: `0.5px solid ${typeColor}44` }}>
                      {doc.doc_type}
                    </span>
                    {doc.file_size && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>{fmtSize(doc.file_size)}</span>}
                  </div>
                </div>

                {/* Meta */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>
                    {doc.uploaded_by} · {new Date(doc.uploaded_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}
                  </span>
                  <button onClick={e => { e.stopPropagation(); deleteDoc(doc.id); }} style={{ background: 'none', border: 'none', color: '#F87171', cursor: 'pointer', fontSize: 13, opacity: 0.5 }}>✕</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Viewer modal */}
      {viewer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(12px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={() => setViewer(null)}>
          <div onClick={e => e.stopPropagation()} style={{ background: '#0D0D1A', border: '0.5px solid rgba(255,255,255,0.12)', borderRadius: 20, overflow: 'hidden', maxWidth: 900, width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 40px 80px rgba(0,0,0,0.8)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '0.5px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>{viewer.name}</p>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: '2px 0 0' }}>Uploaded by {viewer.uploaded_by}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a href={fileUrl(viewer.file_key)} download={viewer.name} style={{ padding: '6px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.08)', border: '0.5px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}>⬇ Download</a>
                <button onClick={() => setViewer(null)} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: 8, cursor: 'pointer' }}>✕</button>
              </div>
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {viewer.file_type?.startsWith('image/') ? (
                <img src={fileUrl(viewer.file_key)} alt={viewer.name} style={{ maxWidth: '100%', maxHeight: 600, borderRadius: 10, objectFit: 'contain' }} />
              ) : viewer.file_type === 'application/pdf' ? (
                <iframe src={fileUrl(viewer.file_key)} style={{ width: '100%', height: 600, border: 'none', borderRadius: 10 }} />
              ) : (
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <p style={{ fontSize: 48 }}>📁</p>
                  <p style={{ color: 'rgba(255,255,255,0.5)' }}>No preview available</p>
                  <a href={fileUrl(viewer.file_key)} download={viewer.name} style={{ color: '#818CF8', textDecoration: 'underline', fontSize: 14 }}>Download file</a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
