'use client';

import { useEffect, useState } from 'react';

interface MilestoneNode {
  key: string; label: string; icon: string; color: string; mode: 'single' | 'dual'; stageId: string;
  planned: string | null; actual: string | null; delay: number; overdue: boolean;
}

function fmt(d: string | null): string {
  if (!d) return '—';
  const t = new Date(d);
  return isNaN(t.getTime()) ? '—' : d;
}

export default function TimelineCard({ productId }: { productId: string }) {
  const [nodes, setNodes] = useState<MilestoneNode[]>([]);
  const [health, setHealth] = useState('green');
  const [maxDelay, setMaxDelay] = useState(0);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  // Edit modal
  const [editModal, setEditModal] = useState(false);
  const [editNode, setEditNode] = useState<MilestoneNode | null>(null);
  const [editPlanned, setEditPlanned] = useState('');
  const [editActual, setEditActual] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchData(); }, [productId]);

  async function fetchData() {
    setLoading(true);
    try {
      const r = await fetch(`/api/products/${productId}`);
      if (r.ok) {
        const d = await r.json();
        const ds = d.delays;
        if (ds?.nodes) { setNodes(ds.nodes); setHealth(ds.health || 'green'); setMaxDelay(ds.maxDays || 0); }
      }
    } catch {} finally { setLoading(false); }
  }

  function openEdit(node: MilestoneNode) {
    setEditNode(node); setEditPlanned(node.planned || ''); setEditActual(node.actual || ''); setEditModal(true);
  }

  async function saveEdit() {
    if (!editNode) return;
    setSaving(true);
    const calls: Promise<any>[] = [
      fetch('/api/timeline', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, stage_id: editNode.stageId, field: 'actual_date', value: editActual || null }) }),
    ];
    if (editNode.mode === 'dual') {
      calls.push(fetch('/api/timeline', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, stage_id: editNode.stageId, field: 'planned_date', value: editPlanned || null }) }));
    }
    await Promise.all(calls);
    setEditModal(false); setEditNode(null); fetchData(); setSaving(false);
  }

  function nodeStatus(n: MilestoneNode): 'done' | 'late' | 'overdue' | 'empty' {
    if (!n.planned && !n.actual) return 'empty';
    if (n.mode === 'single') return n.actual ? 'done' : 'empty';
    if (n.actual && n.delay <= 0) return 'done';
    if (n.overdue) return 'overdue';
    if (n.actual && n.delay > 0) return 'late';
    return 'empty';
  }

  if (loading) return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm mb-4">
      <h3 className="text-sm font-extrabold text-gray-500 uppercase tracking-wider mb-3">📅 全链路时间线</h3>
      <div className="flex items-center justify-center py-8"><div className="w-6 h-6 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-4">
      <button onClick={() => setCollapsed(!collapsed)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50/50 transition-colors text-left">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-extrabold text-gray-500 uppercase tracking-wider">📅 全链路时间线</h3>
          <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${health === 'red' ? 'bg-red-50 text-red-600' : health === 'yellow' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
            {health === 'red' ? '🔴 高风险' : health === 'yellow' ? '🟡 关注' : '🟢 正常'}
          </span>
        </div>
        <svg className={`text-gray-300 transition-transform duration-300 ${collapsed ? '-rotate-90' : ''}`} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
      </button>

      {!collapsed && (
        <div className="border-t border-gray-100 px-5 pb-5 pt-3">
          {nodes.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">暂无步骤配置</p>
          ) : (
            <div className="relative">
              <div className="absolute left-[23px] top-1 bottom-1 w-0.5 bg-gray-200" />
              <div className="space-y-3">
                {nodes.map((node) => {
                  const status = nodeStatus(node);
                  const isDual = node.mode === 'dual';
                  const scMap: Record<string, { dot: string; ring: string; text: string; badge: string }> = {
                    done:    { dot: '#10b981', ring: '#d1fae5', text: '已完成', badge: 'bg-emerald-50 text-emerald-600' },
                    late:    { dot: '#f59e0b', ring: '#fef3c7', text: `滞后 ${node.delay}天`, badge: 'bg-amber-50 text-amber-600' },
                    overdue: { dot: '#ef4444', ring: '#fee2e2', text: '超时！', badge: 'bg-red-50 text-red-600' },
                    empty:   { dot: '#d1d5db', ring: '#f3f4f6', text: '未设置', badge: 'bg-gray-50 text-gray-400' },
                  };
                  const sc = scMap[status];

                  return (
                    <div key={node.key} className="relative flex items-start gap-3 group">
                      <div className={`relative z-10 shrink-0 w-[47px] h-[47px] rounded-xl flex items-center justify-center text-lg shadow-sm transition-all ${status === 'overdue' ? 'animate-pulse' : ''}`}
                        style={{ backgroundColor: sc.ring, border: `2px solid ${sc.dot}` }}>
                        {node.icon}
                        {status === 'overdue' && <span className="absolute -top-0.5 -right-0.5 w-[14px] h-[14px] bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold">!</span>}
                      </div>
                      <div className="flex-1 min-w-0 pt-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold text-gray-700">{node.label}</span>
                          <span className={`text-sm px-1 py-px rounded ${sc.badge}`}>{sc.text}</span>
                        </div>
                        {isDual ? (
                          <div className="flex gap-3 mt-0.5 text-xs">
                            <span><span className="text-gray-400">预计 </span><span className={`font-mono ${node.planned ? 'text-gray-600' : 'text-gray-300'}`}>{fmt(node.planned)}</span></span>
                            <span><span className="text-gray-400">实际 </span><span className={`font-mono ${status === 'overdue' || status === 'late' ? 'text-red-500 font-bold' : node.actual ? 'text-gray-600' : 'text-gray-300'}`}>{fmt(node.actual)}</span></span>
                            {node.delay > 0 && <span className="text-red-500 font-bold">+{node.delay}天</span>}
                          </div>
                        ) : (
                          <div className="mt-0.5 text-xs">
                            <span className="text-gray-400">完成 </span>
                            <span className={`font-mono ${node.actual ? 'text-emerald-600' : 'text-gray-300'}`}>{fmt(node.actual)}</span>
                          </div>
                        )}
                      </div>
                      <button onClick={() => openEdit(node)}
                        className="shrink-0 p-1.5 mt-1 rounded-lg hover:bg-gray-100 text-gray-300 hover:text-orange-500 transition-all" title="设置时间">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Modal */}
      {editModal && editNode && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setEditModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-gray-900 mb-1">设置「{editNode.label}」</h3>
            <p className="text-xs text-gray-400 mb-4">{editNode.mode === 'single' ? '仅记录完成时间' : '记录预计与实际时间'}</p>
            <div className="space-y-3">
              {editNode.mode === 'dual' && (
                <div><label className="block text-xs font-semibold text-gray-500 mb-1">预计时间</label>
                  <input type="date" value={editPlanned} onChange={e => setEditPlanned(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400" /></div>
              )}
              <div><label className="block text-xs font-semibold text-gray-500 mb-1">{editNode.mode === 'single' ? '完成时间' : '实际时间'}</label>
                <input type="date" value={editActual} onChange={e => setEditActual(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400" /></div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={saveEdit} disabled={saving}
                className="flex-1 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl transition disabled:opacity-50">{saving ? '保存中...' : '保存'}</button>
              <button onClick={() => setEditModal(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm rounded-xl hover:bg-gray-50 transition">取消</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
