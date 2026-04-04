'use client';
import { useState } from 'react';

export default function ImportPanel() {
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [ok, setOk] = useState<boolean | null>(null);

  const run = async () => {
    setRunning(true);
    setLines([]);
    setOk(null);
    try {
      const res = await fetch('/api/import', { method: 'POST' });
      const data = await res.json();
      setLines(data.lines ?? []);
      setOk(data.ok);
    } catch (e: any) {
      setLines(['Network error: ' + e.message]);
      setOk(false);
    }
    setRunning(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', margin: 0 }}>
        Re-imports all parsed tax data from OpenClaw (CSVs + JSONs) into the database.
        Safe to run multiple times — duplicates are skipped.
      </p>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button
          onClick={run}
          disabled={running}
          style={{
            padding: '9px 20px', borderRadius: 10, fontSize: 13, fontWeight: 700,
            background: running ? 'rgba(255,255,255,0.05)' : 'rgba(0,122,255,0.18)',
            border: '0.5px solid rgba(0,122,255,0.4)', color: running ? 'rgba(255,255,255,0.3)' : '#5AC8FA',
            cursor: running ? 'not-allowed' : 'pointer',
          }}
        >
          {running ? '⏳ Importing…' : '📥 Import OpenClaw Data'}
        </button>
        {ok === true && <span style={{ fontSize: 13, color: '#30D158', fontWeight: 600 }}>✓ Done</span>}
        {ok === false && <span style={{ fontSize: 13, color: '#FF453A', fontWeight: 600 }}>✗ Error</span>}
      </div>
      {lines.length > 0 && (
        <pre style={{
          margin: 0, padding: '14px 16px', borderRadius: 12,
          background: 'rgba(0,0,0,0.3)', border: '0.5px solid rgba(255,255,255,0.08)',
          fontSize: 12, color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace',
          whiteSpace: 'pre-wrap', maxHeight: 320, overflowY: 'auto',
          lineHeight: 1.7,
        }}>
          {lines.join('\n')}
        </pre>
      )}
    </div>
  );
}
