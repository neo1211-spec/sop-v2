'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AIAssistant from '@/components/AIAssistant';

interface Product { id: string; name: string; asin: string; marketplace: string; status: string; shipping_status: string; spu: string; project_code?: string; project_status?: string; health?: string; delays?: any; owner?: { id: string; username: string }; created_at: string; progress?: { total: number; completed: number; pct: number }; }
interface UserInfo { id: string; username: string; role: string; isAdmin: boolean; }
interface AnomalyItem { type: string; label: string; count: number; }
interface OwnerWorkload { username: string; total: number; active: number; }

const STAGE_FLOW = [
  { key: 'not_shipped', label: '待发货', icon: '📦', color: '#9ca3af' },
  { key: 'shipped', label: '运输中', icon: '🚚', color: '#3b82f6' },
  { key: 'arrived', label: '已到货', icon: '🏭', color: '#8b5cf6' },
  { key: 'image_ready', label: '图片制作', icon: '📸', color: '#ec4899' },
  { key: 'listing_ready', label: 'Listing', icon: '📝', color: '#f59e0b' },
  { key: 'aplus_ready', label: 'A+完成', icon: '🎨', color: '#10b981' },
  { key: 'ad_ready', label: '广告准备', icon: '📢', color: '#06b6d4' },
  { key: 'listed', label: '已上架', icon: '🚀', color: '#f97316' },
  { key: 'promoted', label: '推广中', icon: '📈', color: '#ef4444' },
];

function FilterTh({ label, active, onClear, filterOpen, setFilterOpen, filterKey, className, children }: {
  label: string; active: boolean; onClear: () => void; filterOpen: string | null; setFilterOpen: (k: string | null) => void; filterKey: string; className?: string; children: React.ReactNode;
}) {
  const open = filterOpen === filterKey;
  return (
    <th className={`text-left px-4 py-2.5 text-xs font-bold text-gray-400 uppercase tracking-wider relative ${className || ''}`}>
      <button data-filter-btn onClick={() => setFilterOpen(open ? null : filterKey)} className={`inline-flex items-center gap-1 hover:text-gray-600 transition group ${active ? 'text-orange-500' : ''}`}>
        {label}
        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" className={`transition ${active ? 'text-orange-500' : 'text-gray-300 group-hover:text-gray-400'}`}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
        {active && <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />}
      </button>
      {open && (
        <div data-filter-dropdown className="absolute left-0 top-full mt-1 z-30 bg-white rounded-xl shadow-xl border border-gray-200 p-2 min-w-[160px]">
          {children}
          {active && <button onClick={onClear} className="mt-1 text-xs text-gray-400 hover:text-red-500 w-full text-center">清除筛选</button>}
        </div>
      )}
    </th>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [workload, setWorkload] = useState<OwnerWorkload[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'pipeline' | 'cards' | 'kanban'>('pipeline');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', asin: '', spu: '', brand: '', marketplace: 'us' });
  const [toast, setToast] = useState('');
  const [brandList, setBrandList] = useState<string[]>([]);

  // Column filters
  const [filterOpen, setFilterOpen] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({ marketplace: '', shipping: '', status: '', owner: '', health: '' });
  const [activeDrilldown, setActiveDrilldown] = useState<string | null>(null); // 'risk' | 'anomaly' | null
  const [anomalyProductIds, setAnomalyProductIds] = useState<Set<string>>(new Set());
  const [anomalyBottlenecks, setAnomalyBottlenecks] = useState<Record<string, string[]>>({});

  // Notes for 关注项
  const [productNotes, setProductNotes] = useState<Record<string, { id: string; content: string }>>({});
  const [editingNotePid, setEditingNotePid] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  useEffect(() => { fetchUser(); }, []);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-filter-dropdown]') && !target.closest('[data-filter-btn]')) setFilterOpen(null);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  async function fetchUser() { try { const r = await fetch('/api/auth/me'); if (r.ok) { const d = await r.json(); if (d.user) { setUser(d.user); fetchAll(); return; } } router.push('/login'); } catch { router.push('/login'); } }

  async function fetchAll() {
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.all([fetch('/api/products'), fetch('/api/anomalies')]);
      const prods: Product[] = pRes.ok ? ((await pRes.json()).products || []) : [];
      const aData = aRes.ok ? await aRes.json() : { anomalies: [], total: 0, anomalyProducts: [] };
      setAnomalies(aData.anomalies || []);
      const apIds = new Set<string>((aData.anomalyProducts || []).map((p: any) => p.id));
      setAnomalyProductIds(apIds);
      const bMap: Record<string, string[]> = {};
      (aData.anomalyProducts || []).forEach((p: any) => { bMap[p.id] = p.bottlenecks || []; });
      setAnomalyBottlenecks(bMap);

      const enriched = await Promise.all(prods.map(async p => {
        try { const r = await fetch(`/api/products/${p.id}`); if (r.ok) { const d = await r.json(); const items = d.items || []; const sm = d.stateMap || {}; let c = 0, t = 0; items.forEach((i: any) => { if (sm[i.id]?.status === 'na') return; t++; if (sm[i.id]?.completed) c++; }); return { ...p, health: d.health || p.health || 'green', delays: d.delays || null, progress: { total: t, completed: c, pct: t > 0 ? Math.round((c / t) * 100) : 0 } }; } } catch { } return { ...p, health: p.health || 'green', progress: { total: 0, completed: 0, pct: 0 } };
      }));
      setProducts(enriched);

      const wl: Record<string, OwnerWorkload> = {};
      enriched.forEach(p => { const n = p.owner?.username || '-'; if (!wl[n]) wl[n] = { username: n, total: 0, active: 0 }; wl[n].total++; if (p.status === 'active') wl[n].active++; });
      setWorkload(Object.values(wl).sort((a, b) => b.total - a.total));
    } catch { } finally { setLoading(false); }
  }

  async function handleCreate(e: React.FormEvent) { e.preventDefault(); if (!form.name.trim()) { showMsg('请输入产品名称'); return; } try { const res = await fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.name, asin: form.asin, spu: form.spu, brand: form.brand, marketplace: form.marketplace }) }); const data = await res.json(); if (data.error) { showMsg('失败: ' + data.error); return; } setShowCreate(false); setForm({ name: '', asin: '', spu: '', brand: '', marketplace: 'us' }); fetchAll(); showMsg('已创建'); } catch { showMsg('网络错误'); } }
  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }
  function getWarningType(bottlenecks: string[]): string { const all = bottlenecks.join(' '); if (all.includes('shipping') || all.includes('发货') || all.includes('运输') || all.includes('到货')) return '超期未发货'; if (all.includes('认证') || all.includes('cert')) return '认证缺失'; if (all.includes('回评') || all.includes('review') || all.includes('vine')) return '回评延迟'; if (all.includes('图片') || all.includes('image')) return '图片延迟'; if (all.includes('listing')) return 'Listing延迟'; if (all.includes('aplus') || all.includes('A+')) return 'A+延迟'; if (all.includes('广告') || all.includes('ad')) return '广告延迟'; return '环节超时'; }
  async function saveProductNote(productId: string, content: string) { if (!content.trim()) { setEditingNotePid(null); return; } const fd = new FormData(); fd.set('product_id', productId); fd.set('content', content); try { const r = await fetch('/api/notes', { method: 'POST', body: fd }); const d = await r.json(); if (d.note) { setProductNotes(prev => ({ ...prev, [productId]: { id: d.note.id, content } })); } showMsg('备注已保存'); setEditingNotePid(null); setNoteText(''); } catch { showMsg('保存失败'); } }
  async function deleteProductNote(productId: string) { const note = productNotes[productId]; if (!note) return; try { await fetch(`/api/notes?id=${note.id}`, { method: 'DELETE' }); setProductNotes(prev => { const n = { ...prev }; delete n[productId]; return n; }); showMsg('备注已删除'); } catch { showMsg('删除失败'); } }
  function openNoteEdit(productId: string) { setEditingNotePid(productId); setNoteText(productNotes[productId]?.content || ''); }
  async function handleDeleteProduct(id: string, name: string) { if (!confirm(`确定删除「${name}」？`)) return; try { const res = await fetch(`/api/products/${id}`, { method: 'DELETE' }); const d = await res.json(); if (d.success) { showMsg('已删除'); fetchAll(); } else { showMsg('删除失败: ' + (d.error || '未知错误')); } } catch { showMsg('网络错误'); } }
  async function handleLogout() { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/login'); }
  const ml = (m: string) => ({us:'🇺🇸美国',ca:'🇨🇦加拿大',uk:'🇬🇧英国',de:'🇩🇪德国',fr:'🇫🇷法国',it:'🇮🇹意大利',es:'🇪🇸西班牙',jp:'🇯🇵日本',au:'🇦🇺澳洲'} as Record<string,string>)[m] || m;
  function health(pct: number) { if (pct >= 80) return '🟢'; if (pct >= 40) return '🟡'; return '🔴'; }
  function getPhase(pct: number) { if (pct >= 100) return STAGE_FLOW[8]; if (pct >= 80) return STAGE_FLOW[7]; if (pct >= 65) return STAGE_FLOW[5]; if (pct >= 50) return STAGE_FLOW[3]; if (pct >= 30) return STAGE_FLOW[2]; if (pct >= 15) return STAGE_FLOW[1]; return STAGE_FLOW[0]; }
  function getShippingStage(p: Product) {
    const nodes = p.delays?.nodes || [];
    const hasActual = (patterns: string[]) => nodes.some((n: any) => {
      const text = (n.key + ' ' + n.label).toLowerCase();
      return patterns.some(pat => text.includes(pat.toLowerCase())) && n.actual;
    });
    if (hasActual(['广告', '推广', 'ad', 'promoted', 'listed', '开售'])) return { label: '已推广', icon: '📈', color: '#ef4444' };
    if (hasActual(['到货', 'arrived', '入仓', '入库', 'fba', '上架'])) return { label: '已到货', icon: '🏭', color: '#8b5cf6' };
    if (hasActual(['发货', '运输', 'shipped', '物流', '在途', '头程'])) return { label: '已发货', icon: '🚚', color: '#3b82f6' };
    return { label: '待发货', icon: '📦', color: '#9ca3af' };
  }

  const filtered = products.filter(p => {
    if (search && !p.name.includes(search) && !p.asin?.includes(search) && !(p.owner?.username || '').includes(search)) return false;
    if (filters.marketplace && p.marketplace !== filters.marketplace) return false;
    if (filters.shipping && getShippingStage(p).label !== filters.shipping) return false;
    if (filters.status) {
      const pct = p.progress?.pct || 0;
      if (filters.status === 'healthy' && pct < 80) return false;
      if (filters.status === 'atrisk' && (pct < 30 || pct >= 80)) return false;
      if (filters.status === 'critical' && pct >= 30) return false;
      if (filters.status === 'completed' && pct < 100) return false;
    }
    if (filters.owner && (p.owner?.username || '-') !== filters.owner) return false;
    if (filters.health && p.health !== filters.health) return false;
    if (activeDrilldown === 'anomaly' && !anomalyProductIds.has(p.id)) return false;
    if (activeDrilldown === 'risk' && (!atRiskIds.has(p.id))) return false;
    return true;
  });

  const total = products.length;
  const completed = products.filter(p => p.project_status === 'completed' || p.status === 'completed');

  // Risk: shipping_status = shipped/not_shipped, shipping >14 days, progress <50%
  const atRiskIds = new Set<string>();
  products.forEach(p => {
    if (p.shipping_status === 'shipped' || p.shipping_status === 'not_shipped') {
      const shipDate = p.delays?.nodes?.find((n: any) => n.key === 'shipping')?.planned;
      if (!shipDate) return;
      const daysSinceShip = Math.round((Date.now() - new Date(shipDate).getTime()) / 86400000);
      if (daysSinceShip > 14 && (p.progress?.pct || 0) < 50) atRiskIds.add(p.id);
    }
  });
  const atRisk = products.filter(p => atRiskIds.has(p.id));
  const anomalyCount = anomalyProductIds.size;

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      {/* Header */}
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/25">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="white" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">运营驾驶舱</h1>
              <p className="text-sm text-gray-500">{user?.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {user?.isAdmin && <button onClick={() => router.push('/admin')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1">👥 <span>用户</span></button>}
            {user?.isAdmin && <button onClick={() => router.push('/admin/items')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1">⚙️ <span>CMS</span></button>}
            {user?.isAdmin && <button onClick={() => router.push('/admin/stages')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1">🕐 <span>步骤</span></button>}
            {user?.isAdmin && <button onClick={() => router.push('/admin/brands')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1">🏷 <span>品牌</span></button>}
            <button onClick={() => router.push('/profit')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1">💰 <span>利润</span></button>
            <button onClick={() => router.push('/anomalies')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 relative flex items-center gap-1">{anomalies.length > 0 && <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold">{anomalies.length}</span>}⚠️ <span>异常</span></button>
            <button onClick={() => router.push('/recycle')} className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1">🗑 <span>回收</span></button>
            <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-300 px-2 py-1.5 rounded-lg hover:bg-white/5 ml-1">退出</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* ── ROW 1: Project Management KPI Bar (V6: 4 cards) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'all', label: '全部项目', value: total, sub: `${completed.length} 已完成 · ${products.length - completed.length} 进行中`, bg: '#3b82f6' },
            { key: 'risk', label: '进度滞后项目', value: atRisk.length, sub: '发货>2周且进度<50%', bg: '#ef4444' },
            { key: null, label: '已完成', value: completed.length, sub: `${total > 0 ? Math.round(completed.length / total * 100) : 0}% 完成率`, bg: '#10b981' },
            { key: 'anomaly', label: '异常项目', value: anomalyCount, sub: '7大环节超时统计', bg: '#f59e0b' },
          ].map(k => (
            <div key={k.label}
              onClick={() => {
                if (k.key && k.key !== 'all') setActiveDrilldown(activeDrilldown === k.key ? null : k.key);
                else if (k.key === 'all') setActiveDrilldown(null);
              }}
              style={{ backgroundColor: k.bg }}
              className={`rounded-2xl p-4 text-white shadow-sm cursor-pointer transition-all hover:scale-[1.02] ${activeDrilldown === k.key ? 'ring-2 ring-white/50 scale-[1.02]' : ''}`}>
              <p className="text-sm sm:text-base font-semibold opacity-80 uppercase tracking-wider flex items-center gap-1">
                {k.label}
                {k.key && k.key !== 'all' && <span className="text-[10px] opacity-60">🔽</span>}
              </p>
              <p className="text-3xl sm:text-4xl font-black mt-1">{k.value}</p>
              <p className="text-sm sm:text-base opacity-70 mt-0.5">{k.sub}</p>
            </div>
          ))}
        </div>
        {activeDrilldown && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500">已筛选：{activeDrilldown === 'anomaly' ? '异常项目' : '进度滞后项目'}</span>
            <button onClick={() => setActiveDrilldown(null)} className="text-red-400 hover:text-red-600 font-medium">✕ 清除</button>
          </div>
        )}

        {/* ── ROW 2: 关注项（全宽） ── */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-extrabold text-gray-800 text-base mb-4">🔴 关注项</h3>

          {anomalies.length > 0 && (
            <div className="flex gap-2 mb-4 flex-wrap">
              {anomalies.map(a => (
                <span key={a.type} className="text-sm font-semibold bg-red-50 text-red-700 px-3 py-1 rounded-full">{a.label}: {a.count}</span>
              ))}
            </div>
          )}

          {anomalyProductIds.size > 0 || atRisk.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/50">
                    <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">产品名称</th>
                    <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">SPU</th>
                    <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">当前阻碍环节</th>
                    <th className="text-center px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">停滞天数</th>
                    <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">警告类型</th>
                    <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">备注</th>
                  </tr>
                </thead>
                <tbody>
                  {[...products.filter(p => anomalyProductIds.has(p.id)), ...atRisk.filter(p => !anomalyProductIds.has(p.id))].map(p => {
                    const bottlenecks = anomalyBottlenecks[p.id] || [];
                    const maxDays = p.delays?.maxDays || 0;
                    const daysFromBottleneck = bottlenecks.length > 0 ? parseInt(bottlenecks[0].match(/\+(\d+)天/)?.[1] || '0') || 0 : 0;
                    const actualDays = maxDays || daysFromBottleneck;
                    const warningType = anomalyProductIds.has(p.id) ? getWarningType(bottlenecks) : '进度滞后';
                    const note = productNotes[p.id]?.content || '';
                    const isEditing = editingNotePid === p.id;

                    return (
                      <tr key={p.id} className="border-b border-gray-100 hover:bg-red-50/30">
                        <td className="px-3 py-3">
                          <span className="font-semibold text-gray-800 cursor-pointer hover:text-orange-500 transition" onClick={() => router.push(`/products/${p.id}`)}>{p.name}</span>
                          {p.marketplace && <span className="text-xs text-gray-400 ml-1.5">{({us:'🇺🇸',ca:'🇨🇦',uk:'🇬🇧',de:'🇩🇪',fr:'🇫🇷',it:'🇮🇹',es:'🇪🇸',jp:'🇯🇵',au:'🇦🇺'} as any)[p.marketplace] || ''}</span>}
                        </td>
                        <td className="px-3 py-3 text-gray-500 font-mono text-xs">{p.spu || '-'}</td>
                        <td className="px-3 py-3">
                          {bottlenecks.length > 0 ? (
                            <div className="flex gap-1 flex-wrap">
                              {bottlenecks.slice(0, 3).map((b, i) => (
                                <span key={i} className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-semibold">{b}</span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {actualDays > 0 ? (
                            <span className={`font-extrabold text-sm ${actualDays >= 7 ? 'text-red-500' : 'text-amber-500'}`}>+{actualDays}天</span>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${warningType === '进度滞后' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}`}>{warningType}</span>
                        </td>
                        <td className="px-3 py-3">
                          {isEditing ? (
                            <div className="flex gap-1.5 items-center">
                              <input value={noteText} onChange={e => setNoteText(e.target.value)} className="flex-1 text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-orange-400 min-w-[120px]" placeholder="备注内容..." autoFocus onKeyDown={e => { if (e.key === 'Enter') saveProductNote(p.id, noteText); if (e.key === 'Escape') setEditingNotePid(null); }} />
                              <button onClick={() => saveProductNote(p.id, noteText)} className="text-xs px-2.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold transition">保存</button>
                              <button onClick={() => setEditingNotePid(null)} className="text-xs text-gray-400 hover:text-gray-600 font-medium">✕</button>
                            </div>
                          ) : note ? (
                            <div className="flex items-center gap-1 group">
                              <div className="overflow-x-auto max-w-[220px] whitespace-nowrap bg-gray-50 rounded-lg px-2 py-1 border border-gray-100">
                                <span className="text-xs text-gray-700">{note}</span>
                              </div>
                              <div className="flex gap-0.5 shrink-0">
                                <button onClick={() => openNoteEdit(p.id)} className="text-gray-300 hover:text-blue-500 transition text-xs opacity-0 group-hover:opacity-100 p-0.5" title="编辑">✎</button>
                                <button onClick={() => { if (confirm('删除这条备注？')) deleteProductNote(p.id); }} className="text-gray-300 hover:text-red-500 transition text-xs opacity-0 group-hover:opacity-100 p-0.5" title="删除">🗑</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => openNoteEdit(p.id)} className="text-xs text-gray-300 hover:text-orange-500 font-medium transition">+ 添加备注</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-10">所有项目进度正常 ✅</p>
          )}
        </div>

        {/* ── ROW 3: 团队负载明细 ── */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-gray-800 text-base">👥 团队负载</h3>
              <p className="text-xs text-gray-400">各运营负责人及其负责项目的推进明细</p>
            </div>
            {(filters.owner || filters.marketplace || filters.shipping || filters.status) && (
              <button onClick={() => { setFilters({ marketplace: '', shipping: '', status: '', owner: '', health: '' }); }} className="text-xs text-red-400 hover:text-red-600 font-medium">清除团队筛选</button>
            )}
          </div>

          {/* Team filters */}
          <div className="flex gap-2 mb-4 flex-wrap">
            {user?.role !== 'operator' && (
            <select value={filters.owner || ''} onChange={e => setFilters(f => ({ ...f, owner: e.target.value }))}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-orange-400 cursor-pointer">
              <option value="">全部负责人</option>
              {[...new Set(products.map(p => p.owner?.username || '未分配'))].sort().map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            )}
            <select value={filters.shipping || ''} onChange={e => setFilters(f => ({ ...f, shipping: e.target.value }))}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-orange-400 cursor-pointer">
              <option value="">全部产品</option>
              {[...new Set(products.map(p => p.name))].sort().slice(0, 50).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <select value={filters.marketplace} onChange={e => setFilters(f => ({ ...f, marketplace: e.target.value }))}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-orange-400 cursor-pointer">
              <option value="">全部国家</option>
              {['us','ca','uk','de','fr','it','es','jp','au'].map(m => <option key={m} value={m}>{ml(m)}</option>)}
            </select>
            <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-orange-400 cursor-pointer">
              <option value="">全部状态</option>
              <option value="anomaly">🔴 异常</option>
              <option value="slow">🟡 滞后</option>
              <option value="healthy">🟢 健康</option>
              <option value="active">🔵 推进中</option>
            </select>
          </div>

          {(() => {
            // Group products by owner
            const ownerMap = new Map<string, { username: string; total: number; projects: Product[] }>();
            products.forEach(p => {
              const uname = p.owner?.username || '未分配';
              // Apply owner filter
              if (filters.owner && uname !== filters.owner) return;
              if (!ownerMap.has(uname)) ownerMap.set(uname, { username: uname, total: 0, projects: [] });
              const entry = ownerMap.get(uname)!;
              entry.total++;
              entry.projects.push(p);
            });

            // Sort: most projects first
            const owners = [...ownerMap.values()].sort((a, b) => b.total - a.total);

            // Apply per-project filters
            const filteredOwners = owners.map(o => {
              const filteredProjects = o.projects.filter(p => {
                if (filters.marketplace && p.marketplace !== filters.marketplace) return false;
                if (filters.shipping && p.name !== filters.shipping) return false;
                if (filters.status) {
                  const isAnomaly = anomalyProductIds.has(p.id);
                  const isSlow = (p.progress?.pct || 0) < 30;
                  if (filters.status === 'anomaly' && !isAnomaly) return false;
                  if (filters.status === 'slow' && (!isSlow || isAnomaly)) return false;
                  if (filters.status === 'healthy' && ((p.progress?.pct || 0) < 80 || isAnomaly)) return false;
                  if (filters.status === 'active' && ((p.progress?.pct || 0) >= 80 || isAnomaly || isSlow)) return false;
                }
                return true;
              });
              return { ...o, projects: filteredProjects, total: filteredProjects.length };
            }).filter(o => o.total > 0);

            if (filteredOwners.length === 0) return <p className="text-sm text-gray-400 text-center py-8">暂无匹配数据</p>;

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/50">
                      <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">运营负责人</th>
                      <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">产品</th>
                      <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">国家</th>
                      <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">当前阶段</th>
                      <th className="text-center px-1 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider w-10">进度</th>
                      <th className="text-center px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider">状态</th>
                      <th className="text-left px-3 py-2.5 text-xs font-extrabold text-gray-500 uppercase tracking-wider w-64">备注</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOwners.map(owner => (
                      <>
                        {/* Owner header row */}
                        <tr key={owner.username} className="border-b border-gray-100 bg-gray-50/30">
                          <td className="px-3 py-2.5" colSpan={7}>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shrink-0">{owner.username[0]}</div>
                              <span className="font-extrabold text-gray-800 text-sm">{owner.username}</span>
                              <span className="text-xs text-gray-400">· {owner.total} 个项目</span>
                            </div>
                          </td>
                        </tr>
                        {/* Project rows */}
                        {owner.projects.map(p => {
                          const phase = getShippingStage(p);
                          const isAnomaly = anomalyProductIds.has(p.id);
                          const isSlow = (p.progress?.pct || 0) < 30;
                          const note = productNotes[p.id]?.content || '';
                          const isEditing = editingNotePid === p.id;
                          return (
                            <tr key={p.id} className={`border-b border-gray-50 hover:bg-gray-50/50 cursor-pointer transition text-xs ${isAnomaly ? 'bg-red-50/20' : ''}`} onClick={(e) => { if ((e.target as HTMLElement).closest('input,button,select')) return; router.push(`/products/${p.id}`); }}>
                              <td className="px-3 py-2" />
                              <td className="px-3 py-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-gray-800">{p.name}</span>
                                  {isAnomaly && <span className="text-xs font-bold text-red-500 bg-red-50 px-1 py-px rounded">超期</span>}
                                </div>
                              </td>
                              <td className="px-3 py-2 text-xs text-gray-500 font-medium">{p.marketplace ? ml(p.marketplace) : '-'}</td>
                              <td className="px-3 py-2">
                                <span className="font-medium" style={{ color: phase.color }}>{phase.icon} {phase.label}</span>
                              </td>
                              <td className="px-3 py-2">
                                <span className={`font-bold text-xs ${(p.progress?.pct || 0) >= 80 ? 'text-emerald-500' : (p.progress?.pct || 0) >= 40 ? 'text-amber-500' : 'text-red-500'}`}>{p.progress?.pct || 0}%</span>
                              </td>
                              <td className="px-3 py-2 text-center">
                                {isAnomaly ? (
                                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-500">🔴 异常</span>
                                ) : isSlow ? (
                                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-500">🟡 滞后</span>
                                ) : (p.progress?.pct || 0) >= 80 ? (
                                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-500">🟢 健康</span>
                                ) : (
                                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-500">🔵 推进中</span>
                                )}
                              </td>
                              <td className="px-3 py-2" onClick={e => e.stopPropagation()}>
                                {isEditing ? (
                                  <div className="flex gap-1 items-center">
                                    <input value={noteText} onChange={e => setNoteText(e.target.value)}
                                      className="w-40 sm:w-64 text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-orange-400"
                                      placeholder="备注..." autoFocus
                                      onKeyDown={e => { if (e.key === 'Enter') saveProductNote(p.id, noteText); if (e.key === 'Escape') setEditingNotePid(null); }} />
                                    <button onClick={() => saveProductNote(p.id, noteText)} className="text-xs px-2 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded font-medium">✓</button>
                                    <button onClick={() => setEditingNotePid(null)} className="text-xs text-gray-400">✕</button>
                                  </div>
                                ) : note ? (
                                  <div className="flex items-center gap-1 group/note">
                                    <div className="overflow-x-auto max-w-[320px] whitespace-nowrap bg-gray-50 rounded-lg px-2 py-1 border border-gray-100">
                                      <span className="text-xs text-gray-700">{note}</span>
                                    </div>
                                    <div className="flex gap-0.5 shrink-0">
                                      <button onClick={() => openNoteEdit(p.id)} className="text-gray-300 hover:text-blue-500 transition text-xs opacity-0 group-hover/note:opacity-100 p-0.5" title="编辑">✎</button>
                                      <button onClick={() => { if (confirm('删除这条备注？')) deleteProductNote(p.id); }} className="text-gray-300 hover:text-red-500 transition text-xs opacity-0 group-hover/note:opacity-100 p-0.5" title="删除">🗑</button>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="inline-block min-w-[200px]">
                                    <button onClick={() => openNoteEdit(p.id)} className="text-xs text-gray-300 hover:text-orange-500">+ 添加备注</button>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>

        {/* ── ROW 4: Product Table ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100">
            <h3 className="font-extrabold text-gray-800 text-base">📋 全部产品</h3>
            <div className="flex items-center gap-2">
              <div className="relative">
                <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索产品或ASIN..." className="pl-7 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs w-40 focus:outline-none focus:border-orange-400" />
              </div>
              {Object.values(filters).some(Boolean) && (
                <button onClick={() => { setFilters({ marketplace: '', shipping: '', status: '', owner: '', health: '' }); setSearch(''); }} className="text-xs text-red-400 hover:text-red-600 font-medium">清除筛选</button>
              )}
              <button onClick={async () => { const r = await fetch('/api/admin/brands'); if (r.ok) setBrandList(((await r.json()).brands || []).map((b: any) => b.name)); setShowCreate(true); }} className="px-3 py-1.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-lg transition-all">+ 新建</button>
            </div>
            {/* Active filter badges */}
            {(filters.marketplace || filters.shipping || filters.status || filters.owner || search) && (
              <div className="flex items-center gap-1.5 px-5 pb-3 flex-wrap">
                {search && <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 flex items-center gap-1">🔍 {search}<button onClick={() => setSearch('')} className="ml-0.5 text-gray-300 hover:text-red-400">×</button></span>}
                {filters.marketplace && <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 flex items-center gap-1">站点: {ml(filters.marketplace)}<button onClick={() => setFilters(f => ({ ...f, marketplace: '' }))} className="ml-0.5 hover:text-red-400">×</button></span>}
                {filters.shipping && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 flex items-center gap-1">阶段: {STAGE_FLOW.find(s => s.key === filters.shipping)?.label}<button onClick={() => setFilters(f => ({ ...f, shipping: '' }))} className="ml-0.5 hover:text-red-400">×</button></span>}
                {filters.status && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 flex items-center gap-1">状态: {{healthy:'健康',atrisk:'关注',critical:'危险',completed:'已完成'}[filters.status]}<button onClick={() => setFilters(f => ({ ...f, status: '' }))} className="ml-0.5 hover:text-red-400">×</button></span>}
                {filters.owner && <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-600 flex items-center gap-1">负责人: {filters.owner}<button onClick={() => setFilters(f => ({ ...f, owner: '' }))} className="ml-0.5 hover:text-red-400">×</button></span>}
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <FilterTh label="产品" active={!!search} onClear={() => setSearch('')} filterOpen={filterOpen} setFilterOpen={setFilterOpen} filterKey="product">
                    <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索产品/ASIN..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-orange-400" />
                  </FilterTh>
                  <FilterTh label="站点" active={!!filters.marketplace} onClear={() => setFilters(f => ({ ...f, marketplace: '' }))} filterOpen={filterOpen} setFilterOpen={setFilterOpen} filterKey="marketplace" className="hidden sm:table-cell">
                    <div className="space-y-0.5 max-h-48 overflow-y-auto">
                      {['',...['us','ca','uk','de','fr','it','es','jp','au']].map(v => (
                        <button key={v || 'all'} onClick={() => setFilters(f => ({ ...f, marketplace: v }))} className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs transition ${filters.marketplace === v ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>{v ? ml(v) : '全部站点'}</button>
                      ))}
                    </div>
                  </FilterTh>
                  <FilterTh label="阶段" active={!!filters.shipping} onClear={() => setFilters(f => ({ ...f, shipping: '' }))} filterOpen={filterOpen} setFilterOpen={setFilterOpen} filterKey="shipping" className="hidden md:table-cell">
                    <div className="space-y-0.5 max-h-48 overflow-y-auto">
                      {['',...['待发货','已发货','已到货','已推广']].map(v => (
                        <button key={v || 'all'} onClick={() => setFilters(f => ({ ...f, shipping: v }))} className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs transition ${filters.shipping === v ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>{v || '全部阶段'}</button>
                      ))}
                    </div>
                  </FilterTh>
                  <th className="text-left px-4 py-2.5 text-xs font-bold text-gray-400 uppercase tracking-wider">进度</th>
                  {user?.role !== 'operator' && (
                  <FilterTh label="负责人" active={!!filters.owner} onClear={() => setFilters(f => ({ ...f, owner: '' }))} filterOpen={filterOpen} setFilterOpen={setFilterOpen} filterKey="owner" className="hidden sm:table-cell">
                    <div className="space-y-0.5 max-h-48 overflow-y-auto">
                      <button onClick={() => setFilters(f => ({ ...f, owner: '' }))} className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs transition ${!filters.owner ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>全部负责人</button>
                      {[...new Set(products.map(p => p.owner?.username || '-'))].sort().map(o => (
                        <button key={o} onClick={() => setFilters(f => ({ ...f, owner: o }))} className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs transition ${filters.owner === o ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>{o}</button>
                      ))}
                    </div>
                  </FilterTh>
                  )}
                  <FilterTh label="健康度" active={!!filters.health} onClear={() => setFilters(f => ({ ...f, health: '' }))} filterOpen={filterOpen} setFilterOpen={setFilterOpen} filterKey="health" className="hidden sm:table-cell">
                    <div className="space-y-0.5">
                      {[{k:'',l:'全部'},{k:'green',l:'🟢 健康'},{k:'yellow',l:'🟡 关注'},{k:'red',l:'🔴 高风险'}].map(v => (
                        <button key={v.k} onClick={() => setFilters(f => ({ ...f, health: v.k }))} className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs transition ${filters.health === v.k ? 'bg-orange-50 text-orange-600 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`}>{v.l}</button>
                      ))}
                    </div>
                  </FilterTh>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const phase = getShippingStage(p);
                  return (
                    <tr key={p.id} onClick={() => router.push(`/products/${p.id}`)} className="border-b border-gray-50 hover:bg-gray-50/50 cursor-pointer transition text-sm">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{phase.icon}</span>
                          <div>
                            <div className="font-semibold text-gray-800">{p.name}</div>
                            {p.spu && <div className="text-xs text-gray-400 font-mono">{p.spu}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="text-xs font-semibold px-2 py-1 rounded-md bg-blue-50 text-blue-600">{ml(p.marketplace)}</span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-gray-500">{phase.icon} {phase.label}</span>
                          {anomalyBottlenecks[p.id] && anomalyBottlenecks[p.id].slice(0, 2).map((b: string) => (
                            <span key={b} className="text-[10px] font-bold px-1 py-px rounded bg-red-50 text-red-500 border border-red-100 whitespace-nowrap">卡在: {b.split('(')[0]}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 sm:w-28 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${(p.progress?.pct || 0) >= 80 ? 'bg-emerald-500' : (p.progress?.pct || 0) >= 40 ? 'bg-amber-500' : 'bg-gray-400'}`} style={{ width: `${Math.max(p.progress?.pct || 0, 2)}%` }} />
                          </div>
                          <span className="font-bold text-gray-600">{p.progress?.pct || 0}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-gray-500">{p.owner?.username || '-'}</td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        {anomalyProductIds.has(p.id) ? (
                          <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-500">
                            🔴 超期+{(p.delays?.maxDays) || (anomalyBottlenecks[p.id]?.[0]?.match(/(\d+)天/)?.[1]) || '?'}天
                          </span>
                        ) : (
                          <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${p.health === 'red' ? 'bg-red-50 text-red-500' : p.health === 'yellow' ? 'bg-amber-50 text-amber-500' : 'bg-emerald-50 text-emerald-500'}`}>
                            {p.health === 'red' ? '🔴 高风险' : p.health === 'yellow' ? '🟡 关注' : '🟢 健康'}
                          </span>
                        )}
                        {p.delays?.maxDays > 0 && !anomalyProductIds.has(p.id) && <span className="text-sm text-red-400 ml-1">+{p.delays.maxDays}天</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteProduct(p.id, p.name); }}
                          className="text-xs text-gray-300 hover:text-red-500 font-medium transition">🗑</button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">暂无产品</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-gray-900 mb-3">新建产品</h3>
            <div className="space-y-3">
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400" placeholder="产品名称 *" autoFocus />
              <input value={form.asin} onChange={e => setForm({ ...form, asin: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-mono" placeholder="ASIN" />
              <input value={form.spu} onChange={e => setForm({ ...form, spu: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm" placeholder="SPU" />
              <select value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm">
                <option value="">选择品牌</option>
                {brandList.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              <select value={form.marketplace} onChange={e => setForm({ ...form, marketplace: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium"><option value="us">🇺🇸美国</option><option value="ca">🇨🇦加拿大</option><option value="uk">🇬🇧英国</option><option value="de">🇩🇪德国</option><option value="fr">🇫🇷法国</option><option value="it">🇮🇹意大利</option><option value="es">🇪🇸西班牙</option><option value="jp">🇯🇵日本</option><option value="au">🇦🇺澳洲</option></select>
            </div>
            <div className="flex gap-3 mt-4">
              <button type="submit" className="flex-1 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl">创建</button>
              <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl">取消</button>
            </div>
          </form>
        </div>
      )}

      <AIAssistant context={{ pageType: 'dashboard' }} />
      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
