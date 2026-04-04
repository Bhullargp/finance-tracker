export const dynamic = 'force-dynamic';
import MainLayout from '../main-layout';
import SubscriptionsClient from './SubscriptionsClient';
import { getDb } from '@/lib/db';

export default async function SubscriptionsPage() {
  const db = getDb();
  const subs = await db.query('SELECT * FROM subscriptions ORDER BY active DESC, next_billing ASC');
  return (
    <MainLayout>
      <SubscriptionsClient initialSubs={subs as any[]} />
    </MainLayout>
  );
}
