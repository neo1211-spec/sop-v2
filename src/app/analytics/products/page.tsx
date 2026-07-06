'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatPercent, formatNumber } from '@/lib/utils';

interface ProductRank {
  product_id: string; name: string; asin: string; sku: string; brand: string; owner: string;
  revenue: number; profit: number; units_sold: number; ad_spend: number; ad_sales: number;
  acos: number; roas: number; profit_margin: number;
}

interface ProductsData {
  products: ProductRank[];
  total_products: number;
  best_performers: ProductRank[];
  worst_performers: ProductRank[];
}

export default function ProductsAnalyticsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<ProductsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [days, setDays] = useState(30);
  const [sort, setSort] = useState('revenue');

  useEffect(() => { fetchUser(); }, []);
  useEffect(() => { if (user) fetchData(); }, [days, sort]);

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
      const res = await fetch(`/api/analytics/products?start=${start}&end=${end}&sort=${sort}&limit=30`);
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
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">🏆 产品排行</h1>
              <p className="text-xs text-gray-400 mt-0.5">Top产品 · 利润排行 · 广告表现</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={sort} onChange={e => setSort(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm">
                <option value="revenue">按销售额</option>
                <option value="profit">按利润</option>
                <option value="units">按销量</option>
                <option value="acos">按ACOS</option>
                <option value="roas">按ROAS</option>
              </select>
              <div className="flex items-center gap-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-1 shadow-sm">
                {[7, 14, 30, 90].map(d => (
                  <button key={d} onClick={() => setDays(d)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${days === d ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>{d}天</button>
                ))}
              </div>
            </div>
          </div>

          {/* Best / Worst performers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <Card>
              <CardHeader><CardTitle>🟢 广告表现最好 (低ACOS)</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(data?.best_performers || []).slice(0, 5).map((p, i) => (
                    <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/5">
                      <span className="text-xs font-bold text-emerald-600">#{i + 1}</span>
                      <span className="flex-1 text-xs font-semibold truncate">{p.name}</span>
                      <Badge variant="success">{formatPercent(p.acos)}</Badge>
                      <span className="text-xs text-gray-400">{formatCurrency(p.ad_sales)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>🔴 广告表现最差 (高ACOS)</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(data?.worst_performers || []).slice(0, 5).map((p, i) => (
                    <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-500/5">
                      <span className="text-xs font-bold text-red-600">#{i + 1}</span>
                      <span className="flex-1 text-xs font-semibold truncate">{p.name}</span>
                      <Badge variant="danger">{formatPercent(p.acos)}</Badge>
                      <span className="text-xs text-gray-400">{formatCurrency(p.ad_spend)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Full Ranking Table */}
          <Card>
            <CardHeader>
              <CardTitle>全部产品排行 {data ? `(${data.total_products}个产品)` : ''}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <th className="text-left py-2 font-semibold text-gray-400 w-8">#</th>
                      <th className="text-left py-2 font-semibold text-gray-400">产品</th>
                      <th className="text-left py-2 font-semibold text-gray-400">ASIN</th>
                      <th className="text-left py-2 font-semibold text-gray-400">负责人</th>
                      <th className="text-right py-2 font-semibold text-gray-400">销售额</th>
                      <th className="text-right py-2 font-semibold text-gray-400">利润</th>
                      <th className="text-right py-2 font-semibold text-gray-400">利润率</th>
                      <th className="text-right py-2 font-semibold text-gray-400">销量</th>
                      <th className="text-right py-2 font-semibold text-gray-400">广告花费</th>
                      <th className="text-right py-2 font-semibold text-gray-400">ACOS</th>
                      <th className="text-right py-2 font-semibold text-gray-400">ROAS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          {Array.from({ length: 11 }).map((_, j) => (
                            <td key={j} className="py-3"><div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-16" /></td>
                          ))}
                        </tr>
                      ))
                    ) : (data?.products || []).map((p, i) => (
                      <tr key={p.product_id} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30">
                        <td className="py-2.5 text-gray-400 font-bold">{i + 1}</td>
                        <td className="py-2.5 font-semibold text-gray-800 dark:text-gray-200 max-w-[140px] truncate">{p.name}</td>
                        <td className="py-2.5 text-gray-400 font-mono text-xs">{p.asin}</td>
                        <td className="py-2.5 text-gray-500">{p.owner}</td>
                        <td className="py-2.5 text-right font-semibold text-gray-800 dark:text-gray-200">{formatCurrency(p.revenue)}</td>
                        <td className="py-2.5 text-right text-gray-600 dark:text-gray-400">{formatCurrency(p.profit)}</td>
                        <td className="py-2.5 text-right">
                          <Badge variant={p.profit_margin > 0.2 ? 'success' : p.profit_margin > 0.1 ? 'warning' : 'danger'}>{formatPercent(p.profit_margin)}</Badge>
                        </td>
                        <td className="py-2.5 text-right text-gray-600 dark:text-gray-400">{formatNumber(p.units_sold)}</td>
                        <td className="py-2.5 text-right text-gray-600 dark:text-gray-400">{formatCurrency(p.ad_spend)}</td>
                        <td className="py-2.5 text-right">
                          <Badge variant={p.acos < 0.3 ? 'success' : p.acos > 0.5 ? 'danger' : 'warning'}>{formatPercent(p.acos)}</Badge>
                        </td>
                        <td className="py-2.5 text-right text-gray-600 dark:text-gray-400">{p.roas.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
