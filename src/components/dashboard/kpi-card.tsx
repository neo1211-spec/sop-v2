'use client';

import { cn } from '@/lib/utils';

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  change?: number;
  changeLabel?: string;
  icon: string;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

export function KPICard({ title, value, subtitle, change, changeLabel, icon, trend, className }: KPICardProps) {
  const changeColor = trend === 'up'
    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10'
    : trend === 'down'
    ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10'
    : 'text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800';

  const trendIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';

  return (
    <div className={cn(
      'relative overflow-hidden bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5 shadow-sm hover:shadow-md transition-all duration-300',
      className
    )}>
      {/* Decorative gradient */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-50 dark:from-orange-500/5 to-transparent rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />

      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1">{title}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{value}</p>
          </div>
          <span className="shrink-0 w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-lg">
            {icon}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {change !== undefined && (
            <span className={cn(
              'inline-flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded-md',
              changeColor
            )}>
              {trendIcon} {Math.abs(change).toFixed(1)}%
            </span>
          )}
          {changeLabel && (
            <span className="text-xs text-gray-400">{changeLabel}</span>
          )}
          {subtitle && (
            <span className="text-xs text-gray-400 ml-auto">{subtitle}</span>
          )}
        </div>
      </div>
    </div>
  );
}
