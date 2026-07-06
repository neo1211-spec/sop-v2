'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Anomaly { type: string; count: number; label: string; }

export default function AnomalyPage() {
  const router = useRouter();
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const res = await fetch('/api/anomalies');
      if (res.ok) { const d = await res.json(); setAnomalies(d.anomalies || []); setTotal(d.total || 0); }
    } catch { } finally { setLoading(false); }
  }

  const cardColor = (type: string) => {
    if (type.includes('profit')) return 'border-red-200 bg-red-50';
    if (type.includes('delay')) return 'border-amber-200 bg-amber-50';
    if (type.includes('stale')) return 'border-blue-200 bg-blue-50';
    return 'border-gray-200 bg-gray-50';
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
          <h1 className="text-lg font-bold">⚠️ 异常中心</h1>
          <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold">{total} 个异常</span>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {loading ? <div className="text-center py-12 text-gray-400">检测中...</div> : anomalies.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">✅</div>
            <p className="text-lg font-medium">所有项目正常</p>
            <p className="text-sm">暂无异常需要处理</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {anomalies.map(a => (
              <div key={a.type} className={`rounded-2xl border p-5 ${cardColor(a.type)}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">{a.label}</p>
                    <p className="text-3xl font-black text-gray-900">{a.count}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-white/50 flex items-center justify-center text-2xl">⚠️</div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {a.type === 'profit' && '佣金或FBA费用与预估值不一致'}
                  {a.type === 'shipping_delay' && '计划发货日期已过但未实际发货'}
                  {a.type === 'image_delay' && '图片需求提出超过14天仍未完成'}
                  {a.type === 'stale' && '产品超过14天没有任何更新'}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
