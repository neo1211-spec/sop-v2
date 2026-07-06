'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';

interface Item { id: string; stage: string; category: string; region: string; sort_order: number; action: string; selected: boolean; }
interface Template { id: string; name: string; is_system_template: boolean; region: string; }

const STAGES = [
  { id: 'pre-launch', label: '上线前准备', color: '#f59e0b' },
  { id: 'initial-promotion', label: '初期推广', color: '#3b82f6' },
];

export default function TemplateEditorPage() {
  const router = useRouter(); const params = useParams(); const tplId = params.id as string;
  const [tpl, setTpl] = useState<Template | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState('pre-launch');
  const [dragOver, setDragOver] = useState<string | null>(null);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const res = await fetch(`/api/templates/${tplId}/items`);
      if (res.ok) {
        const d = await res.json();
        setTpl(d.template);
        setItems(d.items || []);
        setSelected(new Set((d.items || []).filter((i: Item) => i.selected).map((i: Item) => i.id)));
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  function toggleItem(id: string) {
    setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function selectAll(stageId: string) { setSelected(p => { const n = new Set(p); items.filter(i => i.stage === stageId).forEach(i => n.add(i.id)); return n; }); }
  function deselectAll(stageId: string) { setSelected(p => { const n = new Set(p); items.filter(i => i.stage === stageId).forEach(i => n.delete(i.id)); return n; }); }

  function handleDragStart(e: React.DragEvent, itemId: string) {
    e.dataTransfer.setData('text/plain', itemId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragOver(e: React.DragEvent, itemId: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(itemId);
  }

  function handleDragLeave() { setDragOver(null); }

  function handleDrop(e: React.DragEvent, targetId: string) {
    e.preventDefault();
    setDragOver(null);
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId === targetId) return;
    // Swap sort_order
    const src = items.find(i => i.id === sourceId);
    const tgt = items.find(i => i.id === targetId);
    if (src && tgt) {
      setItems(prev => prev.map(i => {
        if (i.id === sourceId) return { ...i, sort_order: tgt.sort_order };
        if (i.id === targetId) return { ...i, sort_order: src.sort_order };
        return i;
      }));
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await fetch(`/api/templates/${tplId}/items`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds: Array.from(selected) }),
      });
      showMsg(`已保存 (${selected.size} 项)`);
    } catch { showMsg('保存失败'); }
    finally { setSaving(false); }
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  const filtered = items.filter(i => i.stage === tab);
  const selInTab = filtered.filter(i => selected.has(i.id)).length;
  const totalSel = selected.size;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="sticky top-0 z-50 bg-[#0f172a] text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <div>
              <h1 className="text-base sm:text-lg font-bold truncate">{tpl?.name}</h1>
              <p className="text-xs text-gray-500">{tpl?.region === 'us' ? '🇺🇸美国' : '其他'}{tpl?.is_system_template ? ' · 🔒 系统模板（不可编辑）' : ' · 自定义模板'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 hidden sm:inline">已选 {totalSel} 项</span>
            <button onClick={handleSave} disabled={saving}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all">
              {saving ? '保存中...' : `保存 (${totalSel}项)`}
            </button>
          </div>
        </div>
        {/* Tabs */}
        <div className="flex gap-1 px-4 sm:px-6 pb-3 overflow-x-auto">
          {STAGES.map(s => {
            const all = items.filter(i => i.stage === s.id);
            const sel = all.filter(i => selected.has(i.id)).length;
            return (
              <button key={s.id} onClick={() => setTab(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${tab === s.id ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'}`}>
                {s.label} ({sel}/{all.length})
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-500">{selInTab}/{filtered.length} 项已选</span>
          <div className="flex gap-2">
            <button onClick={() => selectAll(tab)} className="text-xs text-blue-600 hover:text-blue-800 font-medium">全选</button>
            <button onClick={() => deselectAll(tab)} className="text-xs text-gray-400 hover:text-gray-600 font-medium">全不选</button>
          </div>
        </div>

        {/* Draggable item list */}
        <div className="space-y-1">
          {(() => {
            const cats = new Map<string, Item[]>();
            filtered.forEach(i => { const c = i.category || '其他'; if (!cats.has(c)) cats.set(c, []); cats.get(c)!.push(i); });
            return [...cats.entries()].map(([cat, catItems]) => (
              <div key={cat} className="mb-4">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1 mb-1.5">{cat}</div>
                {catItems.map(item => (
                  <div key={item.id} draggable onDragStart={e => handleDragStart(e, item.id)} onDragOver={e => handleDragOver(e, item.id)} onDragLeave={handleDragLeave} onDrop={e => handleDrop(e, item.id)}
                    className={`flex items-start gap-3 px-3 py-2.5 rounded-xl transition-all mb-1 cursor-grab active:cursor-grabbing border ${
                      selected.has(item.id)
                        ? 'bg-orange-50 border-orange-200 shadow-sm'
                        : dragOver === item.id
                        ? 'bg-blue-50 border-blue-300 shadow-sm'
                        : 'bg-white border-gray-100 hover:border-gray-200'
                    }`}>
                    <div className="shrink-0 text-gray-300 mt-0.5 cursor-grab">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/></svg>
                    </div>
                    <button onClick={() => toggleItem(item.id)}
                      className={`shrink-0 w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center transition ${selected.has(item.id) ? 'bg-orange-500 border-orange-500' : 'border-gray-300'}`}>
                      {selected.has(item.id) && <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <span className="text-[12px] sm:text-[13px] text-gray-700 leading-relaxed">{item.action}</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {item.region === 'eu' && <span className="text-[10px] font-bold px-1 py-0.5 rounded bg-blue-50 text-blue-500">EU</span>}
                        {item.region === 'na' && <span className="text-[10px] font-bold px-1 py-0.5 rounded bg-red-50 text-red-500">NA</span>}
                        <span className="text-xs text-gray-400">{item.category}</span>
                      </div>
                    </div>
                    <span className="text-xs text-gray-300 shrink-0 mt-1">#{item.sort_order}</span>
                  </div>
                ))}
              </div>
            ));
          })()}
        </div>

        {/* Preview section */}
        <div className="mt-8 pt-6 border-t-2 border-dashed border-gray-200">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">📋 模板预览</h3>
          <p className="text-xs text-gray-400 mb-4">以下是在产品自检页面中将会显示的检查项（按排序顺序）</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {STAGES.map(s => {
              const sitems = items.filter(i => selected.has(i.id) && i.stage === s.id).sort((a, b) => a.sort_order - b.sort_order);
              return (
                <div key={s.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                  <h4 className="text-xs font-bold mb-2 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.label}
                    <span className="text-gray-400 font-normal">{sitems.length}项</span>
                  </h4>
                  <div className="space-y-1">
                    {sitems.slice(0, 5).map(item => (
                      <p key={item.id} className="text-xs text-gray-600 truncate leading-relaxed">{item.action}</p>
                    ))}
                    {sitems.length > 5 && <p className="text-xs text-gray-400">...还有 {sitems.length - 5} 项</p>}
                    {sitems.length === 0 && <p className="text-xs text-gray-300 italic">无检查项</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
