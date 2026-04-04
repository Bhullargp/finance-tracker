import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LifeVault — DM Transport',
  description: 'Financial tracking, receipts, and documents for DM Transport — powered by OpenClaw',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body style={{ background: '#06060E', color: '#fff', minHeight: '100vh' }}>
        {children}
      </body>
    </html>
  );
}
