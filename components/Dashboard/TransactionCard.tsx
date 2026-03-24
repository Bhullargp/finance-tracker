'use client';

import { RecentTransaction } from '@/lib/dashboard';

interface TransactionCardProps {
  transaction: RecentTransaction;
  onClick?: (id: number) => void;
}

export function TransactionCard({ transaction, onClick }: TransactionCardProps) {
  const isCredit = transaction.type === 'credit';
  const formattedAmount = new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
  }).format(transaction.amount);
  
  const formattedDate = new Date(transaction.date).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
        transaction.flagged
          ? 'bg-yellow-900/30 border border-yellow-600/50 hover:bg-yellow-900/40'
          : 'bg-gray-800/50 hover:bg-gray-700/50'
      }`}
      onClick={() => onClick?.(transaction.id)}
    >
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full ${isCredit ? 'bg-green-500' : 'bg-red-500'}`} />
        <div>
          <p className="text-sm font-medium text-white truncate max-w-[200px]">
            {transaction.description}
          </p>
          <p className="text-xs text-gray-400">
            {formattedDate}
            {transaction.category && (
              <span className="ml-2 px-1.5 py-0.5 bg-gray-700 rounded text-gray-300">
                {transaction.category}
              </span>
            )}
            {transaction.flagged && (
              <span className="ml-2 text-yellow-500">⚠️ Flagged</span>
            )}
          </p>
        </div>
      </div>
      <p className={`font-mono text-sm ${isCredit ? 'text-green-400' : 'text-red-400'}`}>
        {isCredit ? '+' : '-'}{formattedAmount}
      </p>
    </div>
  );
}
