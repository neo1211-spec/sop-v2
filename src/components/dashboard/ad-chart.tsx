'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

interface AdChartProps {
  data: Array<{ date: string; spend: number; acos: number; roas: number }>;
  className?: string;
}

export function AdChart({ data, className }: AdChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-gray-400 text-sm">
        暂无广告数据
      </div>
    );
  }

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `$${v}`}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              fontSize: '12px',
            }}
            formatter={(value: number, name: string) => {
              if (name === 'spend') return [`$${value.toLocaleString()}`, '广告花费'];
              if (name === 'acos') return [`${(value * 100).toFixed(2)}%`, 'ACOS'];
              if (name === 'roas') return [value.toFixed(2), 'ROAS'];
              return [value, name];
            }}
            labelFormatter={(label: string) => `日期: ${label}`}
          />
          <Legend />
          <Line yAxisId="left" type="monotone" dataKey="spend" stroke="#6366f1" strokeWidth={2} dot={false} name="花费" />
          <Line yAxisId="right" type="monotone" dataKey="acos" stroke="#ef4444" strokeWidth={2} dot={false} name="ACOS" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
