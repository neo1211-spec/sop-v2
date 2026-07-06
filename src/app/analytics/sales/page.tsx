'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SalesChart } from '@/components/dashboard/sales-chart';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils';

interface SalesData {
  summary: {
    total_revenue: number; total_units_sold: number; asp: number; total_sessions: number;
    avg_conversion_rate: number; avg_buy_box_pct: number;
  };
  trends: Array<{ date: string; revenue: number; units_sold: number; sessions: number; conversion_rate: number; buy_box_pct: number }>;
}

export default function SalesAnalyticsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<SalesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [days, setDays] = useState(30);
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('day');

  useEffect(() => { fetchUser(); }, []);
  useEffect(() => { if (user) fetchData(); }, [days, granularity]);

  async function fetchUser() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) { const d = await res.json(); if (d.user) { setUser(d.user); return; } }
      router.push('/login');
    } catch { router.push('/login'); }
  }

  async function fetchData() {
    setLoading(true);
    try {
      const end = new Date().toISOString().split('T')[0];
      const start = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];
      const res = await fetch(`/api/analytics/sales?start=${start}&end=${end}&granularity=${granularity}`);
      if (res.ok) setData(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Sidebar userRole={user.role} userName={user.username} regionScope={user.region_scope} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]'}`}>
        <Header userName={user.username} userRole={user.role} regionScope={user.region_scope} collapsed={sidebarCollapsed} onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main className="p-4 lg:p-6 max-w-[1600px] mx-auto">
          {/* Page header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">📈 销售分析</h1>
              <p className="text-xs text-gray-400 mt-0.5">销售额 · 销量 · 转化率 · 客单价</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-1 shadow-sm">
                {[
                  { v: 'day', l: '日' }, { v: 'week', l: '周' }, { v: 'month', l: '月' },
                ].map(g => (
                  <button key={g.v} onClick={() => setGranularity(g.v as any)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${granularity === g.v ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>{g.l}</button>
                ))}
              </div>
              <div className="flex items-center gap-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-1 shadow-sm">
                {[7, 14, 30, 90].map(d => (
                  <button key={d} onClick={() => setDays(d)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${days === d ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>{d}天</button>
                ))}
              </div>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
            {[
              { title: '销售额', value: data ? formatCurrency(data.summary.total_revenue) : '--', icon: '💵' },
              { title: '销量', value: data ? formatNumber(data.summary.total_units_sold) : '--', icon: '📦' },
              { title: '客单价', value: data ? formatCurrency(data.summary.asp) : '--', icon: '🏷️' },
              { title: 'Sessions', value: data ? formatNumber(data.summary.total_sessions) : '--', icon: '👁️' },
              { title: '转化率', value: data ? formatPercent(data.summary.avg_conversion_rate) : '--', icon: '📊' },
              { title: 'Buy Box', value: data ? formatPercent(data.summary.avg_buy_box_pct) : '--', icon: '🛒' },
            ].map(kpi => (
              <div key={kpi.title} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">{kpi.icon}</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{kpi.title}</span>
                </div>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Chart */}
          <Card>
            <CardHeader><CardTitle>销售趋势</CardTitle></CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-[300px] animate-pulse bg-gray-50 dark:bg-gray-800 rounded-xl" />
              ) : (
                <SalesChart data={(data?.trends || []).map(t => ({ date: t.date, revenue: t.revenue, orders: t.units_sold }))} />
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
