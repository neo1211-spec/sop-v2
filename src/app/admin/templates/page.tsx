'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Template { id: string; name: string; description: string; is_system_template: boolean; region: string; created_at: string; }

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '', region: 'na' });

  useEffect(() => { fetchTemplates(); }, []);

  async function fetchTemplates() {
    try {
      const res = await fetch('/api/templates');
      if (res.ok) setTemplates((await res.json()).templates || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function createTemplate() {
    if (!createForm.name.trim()) return;
    try {
      const res = await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(createForm) });
      if (res.ok) { setShowCreate(false); setCreateForm({ name: '', description: '', region: 'na' }); fetchTemplates(); showMsg('模板已创建'); }
    } catch { showMsg('创建失败'); }
  }

  async function copyTemplate(id: string) {
    try {
      await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ template_id: id }) });
      showMsg('已复制'); fetchTemplates();
    } catch { showMsg('复制失败'); }
  }

  async function deleteTemplate(id: string) {
    if (!confirm('确定删除此模板吗？')) return;
    try {
      await fetch(`/api/templates?id=${id}`, { method: 'DELETE' });
      showMsg('已删除'); fetchTemplates();
    } catch { showMsg('删除失败'); }
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <h1 className="text-lg font-bold">模板管理</h1>
            <button onClick={() => setShowCreate(true)} className="text-xs px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition font-medium">+ 新建</button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {loading ? <div className="text-center text-gray-400 py-12">加载中...</div> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map(t => (
              <div key={t.id} onClick={() => router.push(`/admin/templates/${t.id}`)} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm cursor-pointer hover:shadow-md hover:border-orange-200 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-gray-900">{t.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{t.region === 'na' ? '北美' : t.region === 'eu' ? '欧洲' : '通用'}</p>
                  </div>
                  {t.is_system_template && <span className="text-xs font-bold px-2 py-1 rounded-lg bg-orange-50 text-orange-600 border border-orange-100">🔒 系统模板</span>}
                </div>
                <p className="text-xs text-gray-500 mb-4">{t.description || '无描述'}</p>
                <div className="flex gap-2">
                  <button onClick={() => copyTemplate(t.id)} className="text-xs px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition font-medium">复制副本</button>
                  {!t.is_system_template && (
                    <button onClick={() => deleteTemplate(t.id)} className="text-xs px-3 py-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition font-medium">删除</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl ring-1 ring-black/5" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-gray-900 mb-4">新建模板</h3>
            <div className="space-y-3">
              <input value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" placeholder="模板名称 *" />
              <input value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" placeholder="描述（可选）" />
              <select value={createForm.region} onChange={e => setCreateForm({ ...createForm, region: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium cursor-pointer">
                <option value="us">🇺🇸美国</option><option value="ca">🇨🇦加拿大</option><option value="uk">🇬🇧英国</option><option value="de">🇩🇪德国</option><option value="fr">🇫🇷法国</option><option value="it">🇮🇹意大利</option><option value="es">🇪🇸西班牙</option><option value="jp">🇯🇵日本</option><option value="au">🇦🇺澳洲</option>
              </select>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={createTemplate} className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-all">创建</button>
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-all">取消</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
