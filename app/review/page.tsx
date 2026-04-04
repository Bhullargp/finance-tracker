import MainLayout from '../main-layout';
import { getReviewQueue, getReviewCount } from '@/lib/transactions';
import { CATEGORIES } from '@/lib/categories';
import ReviewClient from './ReviewClient';

export const dynamic = 'force-dynamic';

export default async function ReviewPage() {
  const [items, count] = await Promise.all([getReviewQueue(), getReviewCount()]);
  return (
    <MainLayout>
      <ReviewClient items={items as any[]} count={count} categories={CATEGORIES as any} />
    </MainLayout>
  );
}
