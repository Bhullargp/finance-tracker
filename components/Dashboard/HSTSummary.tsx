'use client';

import { DashboardStats } from '@/lib/dashboard';

interface HSTSummaryProps {
  hstCollected: number;
  hstPaid: number;
  hstNetOwing: number;
}

export function HSTSummary({ hstCollected, hstPaid, hstNetOwing }: HSTSummaryProps) {
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(amount);

  return (
    <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700">
      <h3 className="text-lg font-semibold text-white mb-4">HST Summary</h3>
      
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-gray-400 text-sm">Collected</span>
          <span className="text-green-400 font-mono">{formatCurrency(hstCollected)}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-gray-400 text-sm">Paid (ITC)</span>
          <span className="text-blue-400 font-mono">-{formatCurrency(hstPaid)}</span>
        </div>
        
        <div className="border-t border-gray-700 pt-3 mt-3">
          <div className="flex justify-between items-center">
            <span className="text-white font-medium">Net Owing</span>
            <span className={`font-mono font-bold ${hstNetOwing >= 0 ? 'text-yellow-400' : 'text-green-400'}`}>
              {formatCurrency(hstNetOwing)}
            </span>
          </div>
        </div>
      </div>
      
      {hstNetOwing > 0 && (
        <p className="text-xs text-gray-500 mt-3">
          ⚠️ Amount owing to CRA
        </p>
      )}
    </div>
  );
}
