'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Product { id: string; name: string; marketplace: string; deleted_at: string; owner?: { id: string; username: string }; }

export default function RecyclePage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  useEffect(() => { fetchDeleted(); }, []);

  async function fetchDeleted() {
    try {
      const res = await fetch('/api/products?status=deleted');
      if (res.ok) setProducts((await res.json()).products || []);
    } catch { }
    finally { setLoading(false); }
  }

  async function restore(id: string, name: string) {
    if (!confirm(`恢复「${name}」？`)) return;
    await fetch(`/api/products/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deleted_at: null }) });
    showMsg('已恢复'); fetchDeleted();
  }

  async function purge(id: string, name: string) {
    if (!confirm(`永久删除「${name}」？不可恢复！`)) return;
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    showMsg('已永久删除'); fetchDeleted();
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }

  const daysLeft = (d: string) => Math.max(0, 15 - Math.floor((Date.now() - new Date(d).getTime()) / 86400000));

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
          <h1 className="text-lg font-bold">🗑 回收箱</h1>
          <span className="text-xs text-gray-500">超15天自动彻底删除</span>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {loading ? <div className="text-center text-gray-400 py-12">加载中...</div> :
         products.length === 0 ? <div className="text-center py-20 text-gray-400">回收箱为空</div> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map(p => (
              <div key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-1">{p.name}</h3>
                <p className="text-xs text-gray-400 mb-2">删除时间: {new Date(p.deleted_at).toLocaleString('zh-CN')}</p>
                <p className="text-xs text-amber-500 font-medium mb-3">
                  {daysLeft(p.deleted_at) === 0 ? '即将永久删除' : `剩余 ${daysLeft(p.deleted_at)} 天`}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => restore(p.id, p.name)} className="text-xs px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition font-medium">恢复</button>
                  <button onClick={() => purge(p.id, p.name)} className="text-xs px-3 py-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition font-medium">彻底删除</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
