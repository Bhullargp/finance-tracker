import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DM Transport Finance',
  description: 'Financial tracking for DM Transport — powered by OpenClaw',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body style={{ background: '#000', color: '#fff', minHeight: '100vh' }}>
        {children}
      </body>
    </html>
  );
}
