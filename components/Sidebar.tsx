'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const NAV = [
  { href: '/',              label: 'Dashboard',     icon: '◈' },
  { href: '/transactions',  label: 'Transactions',  icon: '⇄' },
  { href: '/review',        label: 'Review Queue',  icon: '◎', badge: true },
  { href: '/expenses',      label: 'Expenses',      icon: '↓' },
  { href: '/receipts',      label: 'Receipts',      icon: '🧾' },
  { href: '/documents',     label: 'Documents',     icon: '🗂' },
  { href: '/subscriptions', label: 'Subscriptions', icon: '↻' },
  { href: '/search',        label: 'Search',        icon: '⌕' },
  { href: '/reports',       label: 'Reports',       icon: '◫' },
  { href: '/settings',      label: 'Settings',      icon: '⚙' },
];

export default function Sidebar() {
  const path = usePathname();
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    const load = () =>
      fetch('/api/review').then(r => r.json()).then(d => setReviewCount(d.count || 0)).catch(() => {});
    load();
    const iv = setInterval(load, 30000);
    return () => clearInterval(iv);
  }, []);

  return (
    <aside style={{
      position: 'fixed', left: 0, top: 0, bottom: 0, width: 'var(--sidebar-w)',
      background: 'rgba(6,6,14,0.92)',
      backdropFilter: 'blur(32px) saturate(180%)',
      WebkitBackdropFilter: 'blur(32px) saturate(180%)',
      borderRight: '0.5px solid rgba(255,255,255,0.07)',
      display: 'flex', flexDirection: 'column', zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ padding: '22px 18px 18px', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 11,
            background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, boxShadow: '0 0 24px rgba(99,102,241,0.45)',
            flexShrink: 0,
          }}>💎</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.03em', lineHeight: 1, color: '#fff' }}>LifeVault</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 3, fontWeight: 500 }}>DM Transport</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '10px 10px', display: 'flex', flexDirection: 'column', gap: 1, overflowY: 'auto' }}>
        {NAV.map(({ href, label, icon, badge }) => {
          const active = href === '/' ? path === '/' : (path || '').startsWith(href);
          const count = badge ? reviewCount : 0;
          return (
            <Link key={href} href={href} style={{ textDecoration: 'none' }}>
              <div
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 11px', borderRadius: 10, cursor: 'pointer',
                  background: active ? 'rgba(99,102,241,0.18)' : 'transparent',
                  border: `0.5px solid ${active ? 'rgba(99,102,241,0.32)' : 'transparent'}`,
                  transition: 'all 0.12s',
                }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.045)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ fontSize: 14, width: 18, textAlign: 'center', opacity: active ? 1 : 0.45, color: active ? '#818CF8' : '#fff' }}>
                    {icon}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: active ? 600 : 400, color: active ? '#818CF8' : 'rgba(255,255,255,0.55)' }}>
                    {label}
                  </span>
                </div>
                {badge && count > 0 && (
                  <span style={{
                    background: '#F59E0B', color: '#0A0A0F', borderRadius: 99,
                    fontSize: 10, fontWeight: 800, padding: '1px 7px',
                    minWidth: 20, textAlign: 'center', lineHeight: '16px',
                  }}>{count > 99 ? '99+' : count}</span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div style={{ padding: '14px 18px', borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{
            width: 30, height: 30, borderRadius: '50%',
            background: 'linear-gradient(135deg,#6366F1,#8B5CF6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>G</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>Gurneet</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Sole Proprietor</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
