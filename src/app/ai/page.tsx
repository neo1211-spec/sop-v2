'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface AIResult {
  salesAnalysis: string;
  acosAnalysis: string;
  profitAnalysis: string;
  anomalies: Array<{ product: string; issue: string; severity: 'high' | 'medium' | 'low' }>;
  restockSuggestions: Array<{ product: string; suggestion: string; priority: 'high' | 'medium' | 'low' }>;
  adOptimizations: Array<{ product: string; suggestion: string; expectedImpact: string }>;
  summary: string;
}

export default function AIPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [result, setResult] = useState<AIResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { fetchUser(); }, []);

  async function fetchUser() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) { const d = await res.json(); if (d.user) { setUser(d.user); return; } }
      router.push('/login');
    } catch { router.push('/login'); }
  }

  async function runAnalysis() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/analyze', { method: 'POST' });
      if (res.ok) {
        setResult(await res.json());
      } else {
        const d = await res.json();
        setError(d.error || '分析失败');
      }
    } catch { setError('网络错误'); }
    finally { setLoading(false); }
  }

  const severityBadge = (s: string) => {
    switch (s) {
      case 'high': return <Badge variant="danger">高优先级</Badge>;
      case 'medium': return <Badge variant="warning">中优先级</Badge>;
      default: return <Badge variant="info">低优先级</Badge>;
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Sidebar userRole={user.role} userName={user.username} regionScope={user.region_scope} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]'}`}>
        <Header userName={user.username} userRole={user.role} regionScope={user.region_scope} collapsed={sidebarCollapsed} onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main className="p-4 lg:p-6 max-w-[1200px] mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">🤖 AI 智能分析</h1>
              <p className="text-xs text-gray-400 mt-0.5">基于最近30天数据，自动生成主管级分析报告</p>
            </div>
            <button
              onClick={runAnalysis}
              disabled={loading}
              className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:from-gray-300 disabled:to-gray-400 text-white font-semibold rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  分析中...
                </>
              ) : (
                <>🚀 开始分析</>
              )}
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-2xl text-sm text-red-600">{error}</div>
          )}

          {!result && !loading && (
            <Card>
              <CardContent className="py-16 text-center">
                <p className="text-5xl mb-4">🤖</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white mb-2">AI 运营分析报告</p>
                <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto">
                  点击"开始分析"，AI将自动分析最近30天的销售、广告、利润数据，生成主管级别的运营分析报告
                </p>
                <div className="flex flex-wrap justify-center gap-3 text-xs text-gray-400">
                  <span className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg">📊 销量变化分析</span>
                  <span className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg">📣 ACOS变化分析</span>
                  <span className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg">💰 利润变化分析</span>
                  <span className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg">⚠️ 异常产品提醒</span>
                  <span className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg">📦 补货建议</span>
                  <span className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 rounded-lg">🎯 广告优化建议</span>
                </div>
              </CardContent>
            </Card>
          )}

          {result && (
            <div className="space-y-6">
              {/* Executive Summary */}
              <Card>
                <CardHeader><CardTitle>📋 主管摘要</CardTitle></CardHeader>
                <CardContent>
                  <div className="prose dark:prose-invert text-sm whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result.summary.replace(/\n/g, '<br/>') }} />
                </CardContent>
              </Card>

              {/* Analysis Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                  <CardHeader><CardTitle>📊 销量分析</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result.salesAnalysis.replace(/\n/g, '<br/>') }} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>📣 ACOS分析</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result.acosAnalysis.replace(/\n/g, '<br/>') }} />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>💰 利润分析</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result.profitAnalysis.replace(/\n/g, '<br/>') }} />
                  </CardContent>
                </Card>
              </div>

              {/* Anomalies */}
              <Card>
                <CardHeader><CardTitle>⚠️ 异常产品提醒</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {result.anomalies.map((a, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{a.product}</span>
                        <span className="flex-1 text-xs text-gray-500">{a.issue}</span>
                        {severityBadge(a.severity)}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Restock + Ad Opt */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle>📦 补货建议</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {result.restockSuggestions.map((r, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                          <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{r.product}</span>
                          <span className="flex-1 text-xs text-gray-500">{r.suggestion}</span>
                          {severityBadge(r.priority)}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>🎯 广告优化建议</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {result.adOptimizations.map((o, i) => (
                        <div key={i} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{o.product}</span>
                            <span className="text-xs text-gray-400">预期效果: {o.expectedImpact}</span>
                          </div>
                          <p className="text-xs text-gray-500">{o.suggestion}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Regenerate */}
              <div className="text-center">
                <button onClick={runAnalysis} disabled={loading}
                  className="px-5 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
                  🔄 重新分析
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
