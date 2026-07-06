'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Brand { id: string; name: string; marketplace: string; }

export default function BrandsPage() {
  const router = useRouter();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => { fetchBrands(); }, []);

  async function fetchBrands() {
    try { const r = await fetch('/api/admin/brands'); if (r.ok) setBrands((await r.json()).brands || []); } catch {}
    finally { setLoading(false); }
  }

  async function addBrand() {
    if (!addName.trim()) { showMsg('请输入品牌名'); return; }
    try {
      const r = await fetch('/api/admin/brands', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: addName }) });
      const d = await r.json();
      if (d.error) { showMsg('失败: ' + d.error); return; }
      setShowAdd(false); setAddName(''); fetchBrands(); showMsg('已添加');
    } catch { showMsg('网络错误'); }
  }

  async function saveEdit() {
    if (!editId || !editName.trim()) return;
    await fetch('/api/admin/brands', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editId, name: editName }) });
    setEditId(null); fetchBrands(); showMsg('已保存');
  }

  async function del(id: string) {
    if (!confirm('删除？')) return;
    await fetch(`/api/admin/brands?id=${id}`, { method: 'DELETE' }); fetchBrands(); showMsg('已删除');
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2000); }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-3xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <h1 className="text-lg font-bold">品牌管理</h1>
          </div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs text-gray-400">{brands.length} 个品牌</span>
          <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg">+ 新增</button>
        </div>
        {showAdd && (
          <div className="bg-white rounded-xl border p-3 mb-4 flex gap-2">
            <input value={addName} onChange={e => setAddName(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg text-sm" placeholder="品牌名" autoFocus />
            <button onClick={addBrand} className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg">添加</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-gray-500 text-sm">取消</button>
          </div>
        )}
        {loading ? <div className="text-center py-12 text-gray-400">加载中...</div> : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead><tr className="border-b bg-gray-50"><th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">品牌名</th><th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase w-24">操作</th></tr></thead>
              <tbody>
                {brands.map(b => (
                  <tr key={b.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2.5">
                      {editId === b.id ? (
                        <div className="flex gap-2">
                          <input value={editName} onChange={e => setEditName(e.target.value)} className="flex-1 px-3 py-1.5 border rounded-lg text-sm" autoFocus />
                          <button onClick={saveEdit} className="text-xs text-emerald-600 font-medium">保存</button>
                          <button onClick={() => setEditId(null)} className="text-xs text-gray-400">取消</button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-700">{b.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {editId !== b.id && (
                        <><button onClick={() => { setEditId(b.id); setEditName(b.name); }} className="text-xs text-blue-600 hover:text-blue-800 mr-2">编辑</button>
                        <button onClick={() => del(b.id)} className="text-xs text-red-400 hover:text-red-600">删除</button></>
                      )}
                    </td>
                  </tr>
                ))}
                {brands.length === 0 && <tr><td colSpan={2} className="px-4 py-8 text-center text-gray-400 text-sm">暂无品牌</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </main>
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-5 py-2.5 rounded-lg text-sm shadow-lg z-50">{toast}</div>}
    </div>
  );
}
