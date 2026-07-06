'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ProfitChart } from '@/components/dashboard/profit-chart';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency, formatPercent } from '@/lib/utils';

const COLORS = ['#f97316', '#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#64748b'];

interface ProfitData {
  summary: {
    total_revenue: number; gross_profit: number; net_profit: number; profit_margin: number;
    total_product_cost: number; total_fba_fee: number; total_ad_spend: number;
    total_shipping_cost: number; total_storage_fee: number; total_refund_loss: number;
  };
  cost_breakdown: Array<{ name: string; value: number }>;
  trends: Array<{ date: string; revenue: number; net_profit: number; profit_margin: number }>;
}

export default function ProfitAnalyticsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<ProfitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => { fetchUser(); }, []);
  useEffect(() => { if (user) fetchData(); }, [days]);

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
      const res = await fetch(`/api/analytics/profit?start=${start}&end=${end}`);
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">💰 利润分析</h1>
              <p className="text-xs text-gray-400 mt-0.5">毛利润 · 净利润 · 利润率 · 成本构成</p>
            </div>
            <div className="flex items-center gap-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-1 shadow-sm">
              {[7, 14, 30, 90].map(d => (
                <button key={d} onClick={() => setDays(d)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${days === d ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>{d}天</button>
              ))}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { title: '销售额', value: data ? formatCurrency(data.summary.total_revenue) : '--' },
              { title: '毛利润', value: data ? formatCurrency(data.summary.gross_profit) : '--' },
              { title: '净利润', value: data ? formatCurrency(data.summary.net_profit) : '--' },
              { title: '利润率', value: data ? formatPercent(data.summary.profit_margin) : '--' },
            ].map(kpi => (
              <div key={kpi.title} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">{kpi.title}</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
            <Card className="lg:col-span-3">
              <CardHeader><CardTitle>利润趋势</CardTitle></CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-[300px] animate-pulse bg-gray-50 dark:bg-gray-800 rounded-xl" />
                ) : (
                  <ProfitChart data={(data?.trends || []).map(t => ({ date: t.date, profit: t.net_profit, revenue: t.revenue }))} />
                )}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>成本构成</CardTitle></CardHeader>
              <CardContent>
                {loading ? (
                  <div className="h-[300px] animate-pulse bg-gray-50 dark:bg-gray-800 rounded-xl" />
                ) : (
                  <div className="flex items-center">
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={data?.cost_breakdown || []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {(data?.cost_breakdown || []).map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Cost Detail Table */}
          <Card>
            <CardHeader><CardTitle>费用明细</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                {data && [
                  { label: '产品成本', value: data.summary.total_product_cost, pct: data.summary.total_product_cost / data.summary.total_revenue },
                  { label: 'FBA费用', value: data.summary.total_fba_fee, pct: data.summary.total_fba_fee / data.summary.total_revenue },
                  { label: '广告费', value: data.summary.total_ad_spend, pct: data.summary.total_ad_spend / data.summary.total_revenue },
                  { label: '头程运费', value: data.summary.total_shipping_cost, pct: data.summary.total_shipping_cost / data.summary.total_revenue },
                  { label: '仓储费', value: data.summary.total_storage_fee, pct: data.summary.total_storage_fee / data.summary.total_revenue },
                  { label: '退款损失', value: data.summary.total_refund_loss, pct: data.summary.total_refund_loss / data.summary.total_revenue },
                ].map(item => (
                  <div key={item.label} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <p className="text-xs text-gray-400 uppercase font-semibold">{item.label}</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(item.value)}</p>
                    <p className="text-xs text-gray-400">{data.summary.total_revenue > 0 ? formatPercent(item.pct) : '0%'} of 销售额</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
