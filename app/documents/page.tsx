export const dynamic = 'force-dynamic';
import MainLayout from '../main-layout';
import DocumentsClient from './DocumentsClient';
import { getDb } from '@/lib/db';

export default async function DocumentsPage() {
  const db = getDb();
  const [docs, users] = await Promise.all([
    db.query('SELECT * FROM documents ORDER BY uploaded_at DESC'),
    db.query('SELECT * FROM users'),
  ]);
  return (
    <MainLayout>
      <DocumentsClient initialDocs={docs as any[]} users={users as any[]} />
    </MainLayout>
  );
}
