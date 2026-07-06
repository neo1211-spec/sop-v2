'use client';

import { formatCurrency, formatNumber } from '@/lib/utils';

interface RankingItem {
  id: string;
  name: string;
  asin?: string;
  value: number;
  secondary?: number;
  secondaryLabel?: string;
}

interface RankingTableProps {
  title: string;
  data: RankingItem[];
  valueLabel: string;
  valueFormatter?: (v: number) => string;
  secondaryFormatter?: (v: number) => string;
  className?: string;
}

export function RankingTable({
  title, data, valueLabel, valueFormatter, secondaryFormatter, className,
}: RankingTableProps) {
  const fmt = valueFormatter || formatCurrency;
  const fmt2 = secondaryFormatter || formatCurrency;

  return (
    <div className={className}>
      <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4">{title}</h4>
      {data.length === 0 ? (
        <p className="text-xs text-gray-400 py-8 text-center">暂无数据</p>
      ) : (
        <div className="space-y-1">
          {data.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group"
            >
              {/* Rank */}
              <span className={`shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                idx === 0 ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400' :
                idx === 1 ? 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400' :
                idx === 2 ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400' :
                'text-gray-400'
              }`}>
                {idx + 1}
              </span>
              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{item.name}</p>
                {item.asin && (
                  <p className="text-xs text-gray-400 font-mono">{item.asin}</p>
                )}
              </div>
              {/* Values */}
              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-gray-900 dark:text-white">{fmt(item.value)}</p>
                {item.secondary !== undefined && (
                  <p className="text-xs text-gray-400">
                    {item.secondaryLabel ? `${item.secondaryLabel}: ` : ''}{fmt2(item.secondary)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
