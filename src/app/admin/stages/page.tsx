'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Stage { id: string; key: string; name: string; sort_order: number; mode: 'single' | 'dual'; icon: string; color: string; enabled: boolean; }

function SortableStage({ stage, onEdit, onToggle, onDelete }: {
  stage: Stage; onEdit: (s: Stage) => void; onToggle: (s: Stage) => void; onDelete: (s: Stage) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stage.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : stage.enabled ? 1 : 0.4 };
  return (
    <tr ref={setNodeRef} style={style} className={`border-b border-gray-100 hover:bg-gray-50 transition ${!stage.enabled ? 'line-through text-gray-300' : ''}`}>
      <td className="px-3 py-2.5">
        <button {...attributes} {...listeners} className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing" title="拖拽排序">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/></svg>
        </button>
      </td>
      <td className="px-3 py-2.5 text-lg">{stage.icon}</td>
      <td className="px-3 py-2.5">
        <button onClick={() => onEdit(stage)} className="text-sm font-medium text-gray-700 hover:text-orange-600 transition">{stage.name}</button>
      </td>
      <td className="px-3 py-2.5">
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${stage.mode === 'single' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
          {stage.mode === 'single' ? '仅完成时间' : '预计+实际'}
        </span>
      </td>
      <td className="px-3 py-2.5 text-right">
        <button onClick={() => onToggle(stage)} className={`text-xs px-2 py-0.5 rounded mr-1 ${stage.enabled ? 'bg-gray-100 text-gray-500 hover:bg-gray-200' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}>
          {stage.enabled ? '禁用' : '启用'}
        </button>
        <button onClick={() => onDelete(stage)} className="text-xs text-red-400 hover:text-red-600">删除</button>
      </td>
    </tr>
  );
}

export default function AdminStagesPage() {
  const router = useRouter();
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Edit modal
  const [editStage, setEditStage] = useState<Stage | null>(null);
  const [editName, setEditName] = useState('');
  const [editMode, setEditMode] = useState<'single' | 'dual'>('single');
  const [editIcon, setEditIcon] = useState('');

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState('');
  const [addMode, setAddMode] = useState<'single' | 'dual'>('single');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => { fetchStages(); }, []);

  async function fetchStages() {
    try {
      const r = await fetch('/api/admin/stages');
      if (r.ok) setStages((await r.json()).stages || []);
    } catch {} finally { setLoading(false); }
  }

  async function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = stages.findIndex(s => s.id === active.id);
    const newIdx = stages.findIndex(s => s.id === over.id);
    const reordered = arrayMove(stages, oldIdx, newIdx);
    setStages(reordered);
    await fetch('/api/admin/stages/reorder', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: reordered.map((s, i) => ({ id: s.id, sort_order: i + 1 })) }),
    });
  }

  async function saveEdit() {
    if (!editStage) return;
    await fetch('/api/admin/stages', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editStage.id, name: editName, mode: editMode, icon: editIcon }),
    });
    setEditStage(null); fetchStages(); showMsg('已保存');
  }

  async function toggleStage(s: Stage) {
    await fetch('/api/admin/stages', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: s.id, enabled: !s.enabled }),
    });
    fetchStages(); showMsg(s.enabled ? '已禁用' : '已启用');
  }

  async function deleteStage(s: Stage) {
    if (!confirm(`确定删除"${s.name}"？`)) return;
    await fetch(`/api/admin/stages?id=${s.id}`, { method: 'DELETE' });
    fetchStages(); showMsg('已删除');
  }

  async function addStage() {
    if (!addName.trim()) { showMsg('请输入名称'); return; }
    await fetch('/api/admin/stages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: addName, mode: addMode }),
    });
    setShowAdd(false); setAddName(''); setAddMode('single'); fetchStages(); showMsg('已添加');
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2000); }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-4xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <h1 className="text-lg font-bold">时间线步骤管理</h1>
          </div>
          <span className="text-xs text-gray-500">拖拽 ⋮⋮ 排序 · 点击名称编辑</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-gray-400">{stages.filter(s => s.enabled).length} 个启用</p>
          <div className="flex items-center gap-2">
            <a href="/api/admin/export-vine" target="_blank"
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium rounded-lg transition flex items-center gap-1">
              📥 导出Vine
            </a>
            <button onClick={() => setShowAdd(true)}
              className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition">+ 新增步骤</button>
          </div>
        </div>

        {/* Add form */}
        {showAdd && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex items-end gap-3 flex-wrap">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">名称</label>
              <input value={addName} onChange={e => setAddName(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 w-40 focus:outline-none focus:border-orange-400" placeholder="如：Vine送测" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">模式</label>
              <select value={addMode} onChange={e => setAddMode(e.target.value as any)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2">
                <option value="single">仅完成时间</option>
                <option value="dual">预计+实际</option>
              </select>
            </div>
            <button onClick={addStage} className="px-4 py-2 bg-[#0f172a] text-white text-sm rounded-lg">添加</button>
            <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-gray-500 text-sm">取消</button>
          </div>
        )}

        {/* Stages table */}
        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="w-8 px-3 py-3" />
                    <th className="w-10 px-3 py-3" />
                    <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">名称</th>
                    <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase">模式</th>
                    <th className="text-right px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-28">操作</th>
                  </tr>
                </thead>
                <SortableContext items={stages.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <tbody>
                    {stages.map(s => (
                      <SortableStage key={s.id} stage={s}
                        onEdit={(stage) => { setEditStage(stage); setEditName(stage.name); setEditMode(stage.mode); setEditIcon(stage.icon); }}
                        onToggle={toggleStage} onDelete={deleteStage} />
                    ))}
                  </tbody>
                </SortableContext>
              </table>
            </DndContext>
            {stages.length === 0 && <div className="px-4 py-8 text-center text-gray-400 text-sm">暂无步骤</div>}
          </div>
        )}
      </main>

      {/* Edit modal */}
      {editStage && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setEditStage(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-gray-900 mb-4">编辑「{editStage.name}」</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">名称</label>
                <input value={editName} onChange={e => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-400" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">图标 (emoji)</label>
                <input value={editIcon} onChange={e => setEditIcon(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-400" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">模式</label>
                <select value={editMode} onChange={e => setEditMode(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm">
                  <option value="single">仅完成时间</option>
                  <option value="dual">预计+实际</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={saveEdit} className="flex-1 py-2.5 bg-[#0f172a] text-white text-sm font-semibold rounded-xl">保存</button>
              <button onClick={() => setEditStage(null)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm rounded-xl">取消</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-5 py-2.5 rounded-lg text-sm shadow-lg z-50">{toast}</div>}
    </div>
  );
}
