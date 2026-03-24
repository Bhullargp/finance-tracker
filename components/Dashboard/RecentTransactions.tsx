'use client';

import { RecentTransaction } from '@/lib/dashboard';
import { TransactionCard } from './TransactionCard';

interface RecentTransactionsProps {
  transactions: RecentTransaction[];
  onViewAll?: () => void;
  onTransactionClick?: (id: number) => void;
}

export function RecentTransactions({ 
  transactions, 
  onViewAll,
  onTransactionClick 
}: RecentTransactionsProps) {
  return (
    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-white">Recent Transactions</h3>
        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            View All →
          </button>
        )}
      </div>
      
      <div className="space-y-2">
        {transactions.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-4">No recent transactions</p>
        ) : (
          transactions.map((transaction) => (
            <TransactionCard
              key={transaction.id}
              transaction={transaction}
              onClick={onTransactionClick}
            />
          ))
        )}
      </div>
    </div>
  );
}
