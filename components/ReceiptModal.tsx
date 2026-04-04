'use client';

import { useEffect, useRef } from 'react';

interface Props {
  open: boolean;
  receiptName: string | null;
  transactionDesc?: string;
  onClose: () => void;
}

export default function ReceiptModal({ open, receiptName, transactionDesc, onClose }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !receiptName) return null;

  const url = `/api/receipts/file?name=${encodeURIComponent(receiptName)}`;
  const isPdf = receiptName.toLowerCase().endsWith('.pdf');

  return (
    <div
      ref={backdropRef}
      onClick={(e) => { if (e.target === backdropRef.current) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      <div style={{
        background: 'rgba(22,22,28,0.97)',
        border: '0.5px solid rgba(255,255,255,0.12)',
        borderRadius: 20,
        width: '100%',
        maxWidth: isPdf ? 860 : 600,
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 32px 80px rgba(0,0,0,0.6)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '16px 20px',
          borderBottom: '0.5px solid rgba(255,255,255,0.07)',
          flexShrink: 0,
        }}>
          <div>
            <p style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>Receipt</p>
            {transactionDesc && (
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', margin: '2px 0 0', maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {transactionDesc}
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <a
              href={url}
              download={receiptName}
              style={{
                padding: '6px 14px', borderRadius: 10,
                background: 'rgba(255,255,255,0.07)',
                border: '0.5px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.7)',
                fontSize: 12, fontWeight: 600, textDecoration: 'none',
                cursor: 'pointer',
              }}
            >
              Download
            </a>
            <button
              onClick={onClose}
              style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'rgba(255,255,255,0.07)',
                border: '0.5px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.7)',
                fontSize: 16, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: isPdf ? 0 : 20, minHeight: 0 }}>
          {isPdf ? (
            <iframe
              src={url}
              style={{ width: '100%', height: '75vh', border: 'none', display: 'block' }}
              title="Receipt PDF"
            />
          ) : (
            <img
              src={url}
              alt="Receipt"
              style={{
                maxWidth: '100%', maxHeight: '75vh',
                objectFit: 'contain',
                borderRadius: 10,
                display: 'block',
                margin: '0 auto',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
