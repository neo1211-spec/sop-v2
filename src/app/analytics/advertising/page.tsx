'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AdChart } from '@/components/dashboard/ad-chart';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils';

interface AdData {
  summary: {
    totalSpend: number; totalAdSales: number; avgCPC: number; avgCTR: number;
    acos: number; tacos: number; roas: number; totalOrders: number;
    totalImpressions: number; totalClicks: number;
  };
  trends: Array<{ date: string; spend: number; acos: number; roas: number; ad_sales: number }>;
  campaignBreakdown: Array<{ campaign_name: string; spend: number; ad_sales: number; acos: number; roas: number; orders: number }>;
  productBreakdown: Array<{ product_id: string; product_name: string; spend: number; ad_sales: number; acos: number; roas: number }>;
}

export default function AdvertisingAnalyticsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<AdData | null>(null);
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
      const res = await fetch(`/api/analytics/advertising?start=${start}&end=${end}`);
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
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">📣 广告分析</h1>
              <p className="text-xs text-gray-400 mt-0.5">Spend · CPC · CTR · ACOS · TACOS · ROAS</p>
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
              { title: '广告花费', value: data ? formatCurrency(data.summary.totalSpend) : '--', icon: '💸' },
              { title: '广告销售额', value: data ? formatCurrency(data.summary.totalAdSales) : '--', icon: '💰' },
              { title: 'ACOS', value: data ? formatPercent(data.summary.acos) : '--', icon: '📉' },
              { title: 'ROAS', value: data ? data.summary.roas.toFixed(2) : '--', icon: '📈' },
              { title: 'CPC', value: data ? formatCurrency(data.summary.avgCPC) : '--', icon: '🖱️' },
              { title: 'CTR', value: data ? formatPercent(data.summary.avgCTR) : '--', icon: '👆' },
              { title: 'TACOS', value: data ? formatPercent(data.summary.tacos) : '--', icon: '🎯' },
              { title: '广告订单', value: data ? formatNumber(data.summary.totalOrders) : '--', icon: '📦' },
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

          {/* Trend Chart */}
          <Card className="mb-6">
            <CardHeader><CardTitle>广告趋势</CardTitle></CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-[300px] animate-pulse bg-gray-50 dark:bg-gray-800 rounded-xl" />
              ) : (
                <AdChart data={(data?.trends || []).map(t => ({ date: t.date, spend: t.spend, acos: t.acos, roas: t.roas }))} />
              )}
            </CardContent>
          </Card>

          {/* Campaign + Product Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>广告活动维度</CardTitle></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 dark:border-gray-800">
                        <th className="text-left py-2 font-semibold text-gray-400">活动名称</th>
                        <th className="text-right py-2 font-semibold text-gray-400">花费</th>
                        <th className="text-right py-2 font-semibold text-gray-400">销售额</th>
                        <th className="text-right py-2 font-semibold text-gray-400">ACOS</th>
                        <th className="text-right py-2 font-semibold text-gray-400">订单</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.campaignBreakdown || []).map((c, i) => (
                        <tr key={i} className="border-b border-gray-50 dark:border-gray-800/50">
                          <td className="py-2.5 font-medium text-gray-700 dark:text-gray-300">{c.campaign_name}</td>
                          <td className="text-right py-2.5 text-gray-600 dark:text-gray-400">{formatCurrency(c.spend)}</td>
                          <td className="text-right py-2.5 text-gray-600 dark:text-gray-400">{formatCurrency(c.ad_sales)}</td>
                          <td className="text-right py-2.5">
                            <Badge variant={c.acos < 0.3 ? 'success' : c.acos > 0.5 ? 'danger' : 'warning'}>{formatPercent(c.acos)}</Badge>
                          </td>
                          <td className="text-right py-2.5 text-gray-600 dark:text-gray-400">{c.orders}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>产品维度</CardTitle></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 dark:border-gray-800">
                        <th className="text-left py-2 font-semibold text-gray-400">产品</th>
                        <th className="text-right py-2 font-semibold text-gray-400">花费</th>
                        <th className="text-right py-2 font-semibold text-gray-400">销售额</th>
                        <th className="text-right py-2 font-semibold text-gray-400">ACOS</th>
                        <th className="text-right py-2 font-semibold text-gray-400">ROAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.productBreakdown || []).map((p, i) => (
                        <tr key={i} className="border-b border-gray-50 dark:border-gray-800/50">
                          <td className="py-2.5 font-medium text-gray-700 dark:text-gray-300 truncate max-w-[150px]">{p.product_name}</td>
                          <td className="text-right py-2.5 text-gray-600 dark:text-gray-400">{formatCurrency(p.spend)}</td>
                          <td className="text-right py-2.5 text-gray-600 dark:text-gray-400">{formatCurrency(p.ad_sales)}</td>
                          <td className="text-right py-2.5">
                            <Badge variant={p.acos < 0.3 ? 'success' : p.acos > 0.5 ? 'danger' : 'warning'}>{formatPercent(p.acos)}</Badge>
                          </td>
                          <td className="text-right py-2.5 text-gray-600 dark:text-gray-400">{p.roas.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
