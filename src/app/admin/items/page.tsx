'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface ChecklistItem {
  id: string; stage: string; module: string; category: string; region: string; sort_order: number; action: string; tooltip: string;
}

const STAGES = [
  { value: 'pre-launch', label: '上线前准备' },
  { value: 'initial-promotion', label: '初期推广' },
];
const MODULES = [
  { value: 'listing', label: 'Listing' },
  { value: 'advertising', label: '广告' },
];
const REGIONS = [
  { value: 'all', label: '全站点通用' },
  { value: 'na', label: '🇺🇸 北美 (美国/加拿大)', sites: ['us','ca'] },
  { value: 'eu', label: '🇪🇺 欧洲 (英/德/法/意/西)', sites: ['uk','de','fr','it','es'] },
  { value: 'jp', label: '🇯🇵 日本', sites: ['jp'] },
  { value: 'au', label: '🇦🇺 澳洲', sites: ['au'] },
];

// Map region group value → actual db region values for filtering
function getRegionValues(group: string): string[] {
  const r = REGIONS.find(r => r.value === group);
  return r?.sites || [group];
}
const EMPTY_FORM = { stage: 'pre-launch', module: 'listing', category: '', region: 'all', sort_order: 0, action: '', tooltip: '' };

// ── Sortable Row ──
function SortableRow({ item, idx, onEdit, onDelete }: { item: ChecklistItem; idx: number; onEdit: (item: ChecklistItem) => void; onDelete: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const rb = (r: string) => {
    if (r === 'all') return <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">通用</span>;
    const groups: Record<string, { label: string; color: string }> = {
      us: { label: '🇺🇸 北美', color: 'bg-blue-100 text-blue-700' },
      ca: { label: '🇨🇦 北美', color: 'bg-blue-100 text-blue-700' },
      uk: { label: '🇪🇺 欧洲', color: 'bg-indigo-100 text-indigo-700' },
      de: { label: '🇪🇺 欧洲', color: 'bg-indigo-100 text-indigo-700' },
      fr: { label: '🇪🇺 欧洲', color: 'bg-indigo-100 text-indigo-700' },
      it: { label: '🇪🇺 欧洲', color: 'bg-indigo-100 text-indigo-700' },
      es: { label: '🇪🇺 欧洲', color: 'bg-indigo-100 text-indigo-700' },
      jp: { label: '🇯🇵 日本', color: 'bg-red-100 text-red-700' },
      au: { label: '🇦🇺 澳洲', color: 'bg-green-100 text-green-700' },
    };
    const g = groups[r] || { label: r, color: 'bg-gray-100 text-gray-600' };
    return <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${g.color}`}>{g.label}</span>;
  };
  return (
    <tr ref={setNodeRef} style={style} className="border-b border-gray-100 hover:bg-gray-50 transition group">
      <td className="px-3 py-2.5">
        <button {...attributes} {...listeners} className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing px-1" title="拖拽排序">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/></svg>
        </button>
      </td>
      <td className="px-3 py-2.5 text-sm text-gray-700 max-w-xs truncate" title={item.action}>{item.action}</td>
      <td className="px-3 py-2.5 text-xs text-gray-500">{item.category}</td>
      <td className="px-3 py-2.5 text-xs text-gray-500">{STAGES.find(s => s.value === item.stage)?.label || item.stage}</td>
      <td className="px-3 py-2.5 text-xs text-gray-500">{MODULES.find(m => m.value === item.module)?.label || item.module}</td>
      <td className="px-3 py-2.5">{rb(item.region)}</td>
      <td className="px-3 py-2.5 text-xs text-gray-400">{item.sort_order}</td>
      <td className="px-3 py-2.5 text-right">
        <button onClick={() => onEdit(item)} className="text-xs text-blue-600 hover:text-blue-800 mr-2 transition">编辑</button>
        <button onClick={() => onDelete(item.id)} className="text-xs text-red-500 hover:text-red-700 transition">删除</button>
      </td>
    </tr>
  );
}

export default function AdminItemsPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ role: string; region_scope: string } | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filterStage, setFilterStage] = useState('');
  const [filterRegion, setFilterRegion] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [dragEnabled, setDragEnabled] = useState(true);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => { fetchUser(); fetchItems(); }, []);

  async function fetchUser() {
    try {
      const r = await fetch('/api/auth/me');
      if (r.ok) { const d = await r.json(); if (d.user) setUser(d.user); }
    } catch { /* ignore */ }
  }

  // 根据用户 region_scope 限制可选区域
  function getAllowedRegions() {
    if (!user || user.region_scope === 'all' || user.role === 'super_admin') return REGIONS;
    return REGIONS.filter(r => r.value === 'all' || r.value === user.region_scope);
  }

  async function fetchItems(overrides?: { stage?: string; region?: string; search?: string }) {
    try {
      const s = overrides?.stage ?? filterStage;
      const r = overrides?.region ?? filterRegion;
      const q = overrides?.search ?? filterSearch;
      const params = new URLSearchParams();
      if (s) params.set('stage', s);
      if (r) params.set('region', r);
      if (q) params.set('search', q);
      const res = await fetch(`/api/admin/items?${params}`);
      if (res.ok) { const data = await res.json(); setItems(data.items || []); }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 2500); }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex(i => i.id === active.id);
    const newIndex = items.findIndex(i => i.id === over.id);
    const reordered = arrayMove(items, oldIndex, newIndex);
    setItems(reordered);

    // Persist: update sort_order for all items
    const updates = reordered.map((item, idx) => ({ id: item.id, sort_order: idx + 1 }));
    try {
      await fetch('/api/admin/items/reorder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: updates }) });
    } catch {
      showToast('排序保存失败');
      fetchItems(); // revert
    }
  }

  function startCreate() { setEditingId(null); setForm(EMPTY_FORM); setShowForm(true); }
  function startEdit(item: ChecklistItem) {
    setEditingId(item.id);
    setForm({ stage: item.stage, module: item.module, category: item.category, region: item.region, sort_order: item.sort_order, action: item.action, tooltip: item.tooltip });
    setShowForm(true);
  }
  function cancelForm() { setShowForm(false); setEditingId(null); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.action.trim() || !form.category.trim()) { showToast('请填写任务内容和分类'); return; }
    setSaving(true);
    try {
      const method = editingId ? 'PUT' : 'POST';
      const body = editingId ? { id: editingId, ...form } : form;
      const res = await fetch('/api/admin/items', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.error) { showToast(data.error); }
      else { showToast(editingId ? '已更新' : '已创建'); cancelForm(); fetchItems(); }
    } catch { showToast('操作失败'); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('确定删除？')) return;
    try { await fetch(`/api/admin/items?id=${id}`, { method: 'DELETE' }); showToast('已删除'); fetchItems(); }
    catch { showToast('删除失败'); }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-6xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <h1 className="text-lg font-bold">内容管理 (CMS)</h1>
          </div>
          <span className="text-xs text-gray-500">拖拽 ⋮⋮ 图标调整排序 · 自动保存</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <input type="text" value={filterSearch} onChange={e => { setFilterSearch(e.target.value); }}
              onKeyDown={e => { if (e.key === 'Enter') fetchItems({ search: filterSearch }); }}
              placeholder="搜索任务内容或分类..."
              className="text-sm border border-gray-300 rounded-lg px-3 py-2 w-56 focus:outline-none focus:border-orange-400 transition-colors" />
            <select value={filterStage} onChange={e => { const v = e.target.value; setFilterStage(v); fetchItems({ stage: v }); }}
              className="text-sm border border-gray-300 rounded-lg px-3 py-2">
              <option value="">全部阶段</option>
              {STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={filterRegion} onChange={e => { const v = e.target.value; setFilterRegion(v); fetchItems({ region: v }); }}
              className="text-sm border border-gray-300 rounded-lg px-3 py-2">
              <option value="">全部站点</option>
              {getAllowedRegions().map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            <span className="text-sm text-gray-400">{items.length} 项</span>
          </div>
          <button onClick={startCreate} className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition">+ 新增任务</button>
        </div>

        {/* Create/Edit Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 mb-5 border border-gray-200">
            <h3 className="font-semibold text-gray-700 mb-4">{editingId ? '编辑任务' : '新增任务'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div><label className="block text-sm font-medium text-gray-600 mb-1">任务内容 *</label><input type="text" value={form.action} onChange={e => setForm({ ...form, action: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500" /></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-1">分类 *</label><input type="text" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500" placeholder="如：市场分析、关键词..." /></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-1">适用站点</label><select value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500">{getAllowedRegions().map(r => <option key={r.value} value={r.value}>{r.label}</option>)}</select></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-1">阶段</label><select value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500">{STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-1">模块</label><select value={form.module} onChange={e => setForm({ ...form, module: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500">{MODULES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></div>
              <div><label className="block text-sm font-medium text-gray-600 mb-1">排序权重</label><input type="number" value={form.sort_order} onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500 w-24" /></div>
            </div>
            <div className="mb-4"><label className="block text-sm font-medium text-gray-600 mb-1">提示说明</label><input type="text" value={form.tooltip} onChange={e => setForm({ ...form, tooltip: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500" placeholder="Hover 时显示的提示信息" /></div>
            <div className="flex gap-3"><button type="submit" disabled={saving} className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition disabled:opacity-50">{saving ? '保存中...' : (editingId ? '保存修改' : '创建任务')}</button><button type="button" onClick={cancelForm} className="px-6 py-2 border border-gray-300 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition">取消</button></div>
          </form>
        )}

        {/* Items List with Drag & Drop */}
        {loading ? (
          <div className="text-center text-gray-400 py-12">加载中...</div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-8">⋮⋮</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">任务内容</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">分类</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">阶段</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">模块</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">站点</th>
                      <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-12">排序</th>
                      <th className="text-right px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-28">操作</th>
                    </tr>
                  </thead>
                  <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
                    <tbody>
                      {items.map((item, idx) => (
                        <SortableRow key={item.id} item={item} idx={idx} onEdit={startEdit} onDelete={handleDelete} />
                      ))}
                    </tbody>
                  </SortableContext>
                </table>
              </DndContext>
              {items.length === 0 && (
                <div className="px-4 py-8 text-center text-gray-400 text-sm">暂无数据，点击"+ 新增任务"创建</div>
              )}
            </div>
          </div>
        )}
      </main>
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-5 py-2.5 rounded-lg text-sm shadow-lg z-50">{toast}</div>}
    </div>
  );
}
