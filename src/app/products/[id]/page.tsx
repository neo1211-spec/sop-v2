'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AIAssistant from '@/components/AIAssistant';
import VineStats from '@/components/VineStats';
import TimelineCard from '@/components/TimelineCard';

interface ChecklistItem { id: string; stage: string; module: string; category: string; region: string; sort_order: number; action: string; tooltip: string; }
interface ItemState { completed: boolean; completion_date: string | null; status: string; notes: string; }
interface Note { id: string; check_item_id?: string; content: string; created_at: string; created_by?: string; images: { id: string; image_url: string }[]; creator?: { id: string; username: string; region_scope?: string; role_id?: string }; }
interface Product { id: string; name: string; marketplace: string; owner_id: string; spu?: string; asin?: string; }
interface SiblingProduct { id: string; name: string; shipping_status: string; owner?: { id: string; username: string }; progress: { completed: number; total: number; pct: number }; }
interface UserInfo { id: string; username: string; role: string; }

const STAGES = [
  { id: 'pre-launch', label: '上线前准备', color: '#f59e0b', icon: '🚀' },
  { id: 'initial-promotion', label: '初期推广', color: '#3b82f6', icon: '📈' },
];
const STATUS = [
  { value: 'not-started', label: '未开始', color: '#9ca3af' },
  { value: 'in-progress', label: '进行中', color: '#3b82f6' },
  { value: 'completed', label: '已完成', color: '#10b981' },
  { value: 'blocked', label: '已阻塞', color: '#ef4444' },
  { value: 'na', label: '不适用', color: '#6b7280' },
];

export default function ProductDetailPage() {
  const router = useRouter(); const params = useParams(); const productId = params.id as string;
  const [user, setUser] = useState<UserInfo | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [stateMap, setStateMap] = useState<Record<string, ItemState>>({});
  const [notes, setNotes] = useState<Note[]>([]);
  const [siblings, setSiblings] = useState<SiblingProduct[]>([]);
  const [delays, setDelays] = useState<any>(null);
  const [userStates, setUserStates] = useState<Record<string, { username: string; completed: number; total: number; pct: number }>>({});
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [noteModal, setNoteModal] = useState(false);
  const [noteForm, setNoteForm] = useState({ check_item_id: '', content: '' });
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteFiles, setNoteFiles] = useState<File[]>([]);
  const [noteFilesPreviews, setNoteFilesPreviews] = useState<string[]>([]);
  const [viewingItemId, setViewingItemId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  // Product edit modal (admin only)
  const [showProductEdit, setShowProductEdit] = useState(false);
  const [prodEditForm, setProdEditForm] = useState({ owner_id: '', template_id: '' });
  const [ownerList, setOwnerList] = useState<{ id: string; username: string }[]>([]);
  const [templateList, setTemplateList] = useState<{ id: string; name: string }[]>([]);
  const [pwdModal, setPwdModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({ old: '', new: '' });
  const [activeStage, setActiveStage] = useState<string>('pre-launch');
  const [batchMode, setBatchMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const [ur, pr] = await Promise.all([fetch('/api/auth/me'), fetch(`/api/products/${productId}?_t=${Date.now()}`)]);
      if (ur.ok) { const u = await ur.json(); if (u.user) setUser(u.user); else { router.push('/login'); return; } }
      if (pr.ok) { const d = await pr.json(); setProduct(d.product); setItems(d.items || []); setStateMap(d.stateMap || {}); setNotes(d.notes || []); setSiblings(d.siblings || []); setDelays(d.delays || null); setUserStates(d.userStates || {}); }
    } catch { } finally { setLoading(false); }
  }

  const updateItem = useCallback(async (itemId: string, field: string, value: any, itemAction?: string) => {
    setStateMap(p => ({ ...p, [itemId]: { ...(p[itemId] || { completed: false, completion_date: null, status: 'not-started', notes: '' }), [field]: value } }));
    try { await fetch('/api/checklist', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itemId, field, value, productId, productName: product?.name, itemAction }) }); } catch { showMsg('保存失败'); }
  }, [productId, product]);

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }
  function toggleCheck(itemId: string, itemAction: string) { const s = stateMap[itemId] || { completed: false, completion_date: null, status: 'not-started', notes: '' }; const nc = !s.completed; if (nc && !s.completion_date) updateItem(itemId, 'completion_date', new Date().toISOString().split('T')[0]); if (nc && s.status === 'not-started') updateItem(itemId, 'status', 'completed'); if (!nc && s.status === 'completed') updateItem(itemId, 'status', 'not-started'); updateItem(itemId, 'completed', nc, itemAction); }
  function toggleCollapse(key: string) { setCollapsed(p => { const n = new Set(p); n.has(key) ? n.delete(key) : n.add(key); return n; }); }
  function toggleSelect(itemId: string) { setSelected(p => { const n = new Set(p); n.has(itemId) ? n.delete(itemId) : n.add(itemId); return n; }); }

  async function saveNote() { if (!noteForm.content.trim() && noteFiles.length === 0) return; try { const fd = new FormData(); fd.set('product_id', productId); fd.set('check_item_id', noteForm.check_item_id); fd.set('content', noteForm.content); noteFiles.forEach(f => fd.append('images', f)); await fetch('/api/notes', { method: 'POST', body: fd }); setNoteModal(false); setNoteForm({ check_item_id: '', content: '' }); setNoteFiles([]); setNoteFilesPreviews([]); setEditingNote(null); showMsg('已保存'); fetchData(); } catch { showMsg('失败'); } }
  async function deleteNote(noteId: string) { if (!confirm('删除？')) return; try { await fetch(`/api/notes?id=${noteId}`, { method: 'DELETE' }); showMsg('已删除'); fetchData(); } catch { showMsg('失败'); } }
  function openEditNote(note: Note) { setEditingNote(note); setNoteForm({ check_item_id: note.check_item_id || '', content: note.content }); setNoteFiles([]); setNoteFilesPreviews([]); setShowEditor(true); }
  function openNoteList(itemId: string) { setViewingItemId(itemId); setShowEditor(false); setEditingNote(null); setNoteModal(true); }
  const itemNotes = (id: string) => notes.filter(n => n.check_item_id === id);
  const currentViewNotes = viewingItemId ? notes.filter(n => n.check_item_id === viewingItemId) : [];

  function getRoleLabel(creator?: { role_id?: string; region_scope?: string }): string {
    if (!creator) return '';
    if (creator.role_id) {
      // Check if region-scoped admin
      const rs = creator.region_scope;
      if (rs && rs !== 'all') { const m: Record<string,string>={na:'北美管理员',eu:'欧洲管理员',jp:'日本管理员',au:'澳洲管理员'}; return m[rs]||'管理员'; }
      return '管理员';
    }
    return '运营';
  }

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) { const files = Array.from(e.target.files || []); setNoteFiles(prev => [...prev, ...files]); files.forEach(f => { const r = new FileReader(); r.onload = () => setNoteFilesPreviews(prev => [...prev, r.result as string]); r.readAsDataURL(f); }); }
  function removeFile(idx: number) { setNoteFiles(prev => prev.filter((_, i) => i !== idx)); setNoteFilesPreviews(prev => prev.filter((_, i) => i !== idx)); }

  async function changePassword() { if (!pwdForm.old || !pwdForm.new) { showMsg('请填写密码'); return; } try { const res = await fetch('/api/auth/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oldPassword: pwdForm.old, newPassword: pwdForm.new }) }); const d = await res.json(); showMsg(d.error || '已修改'); if (!d.error) { setPwdModal(false); setPwdForm({ old: '', new: '' }); } } catch { showMsg('失败'); } }
  async function batchSetStatus(status: string) { for (const id of selected) { await updateItem(id, 'status', status); if (status === 'completed') await updateItem(id, 'completed', true); if (status === 'na') await updateItem(id, 'completed', false); } setSelected(new Set()); setBatchMode(false); showMsg(`${selected.size} 项已更新`); }
  async function batchCheck(completed: boolean) { const today = new Date().toISOString().split('T')[0]; for (const id of selected) { await updateItem(id, 'completed', completed); if (completed) await updateItem(id, 'completion_date', today); } setSelected(new Set()); setBatchMode(false); showMsg(`${selected.size} 项已标记`); }

  function calcProgress(stageItems: ChecklistItem[]) { let c = 0, t = 0; stageItems.forEach(i => { const s = stateMap[i.id]; if (s?.status === 'na') return; t++; if (s?.completed) c++; }); return { completed: c, total: t, pct: t > 0 ? Math.round((c / t) * 100) : 0 }; }
  const filteredItems = search ? items.filter(i => i.action.includes(search) || i.category.includes(search)) : items;
  const overall = calcProgress(filteredItems);
  function getStageItems(stageId: string) { return filteredItems.filter(i => i.stage === stageId); }

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="relative overflow-hidden bg-[#0f172a] text-white">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 via-transparent to-blue-500/5 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button onClick={() => router.push('/')} className="text-gray-500 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-all shrink-0">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <h1 className="text-lg sm:text-xl font-extrabold truncate">{product?.name}</h1>
            <span className="shrink-0 text-xs font-semibold px-2 py-1 rounded-lg bg-blue-500/15 text-blue-400">{({us:'🇺🇸 美国',ca:'🇨🇦 加拿大',uk:'🇬🇧 英国',de:'🇩🇪 德国',fr:'🇫🇷 法国',it:'🇮🇹 意大利',es:'🇪🇸 西班牙',jp:'🇯🇵 日本',au:'🇦🇺 澳洲'} as any)[product?.marketplace || ''] || product?.marketplace}</span>
          </div>
          <div className="flex items-center gap-1">
            {(user?.role === 'super_admin' || user?.role === 'admin') && (
              <button onClick={async () => {
                const [uRes, tRes] = await Promise.all([fetch('/api/admin/users'), fetch('/api/templates')]);
                if (uRes.ok) setOwnerList((await uRes.json()).users || []);
                if (tRes.ok) setTemplateList((await tRes.json()).templates || []);
                setProdEditForm({ owner_id: product?.owner_id || '', template_id: '' });
                setShowProductEdit(true);
              }} className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5 flex items-center gap-1">
                ✏️ <span className="hidden sm:inline">编辑</span>
              </button>
            )}
            <button onClick={() => setBatchMode(!batchMode)} className={`text-xs px-2 py-1 rounded-lg transition-all ${batchMode ? 'bg-orange-500/20 text-orange-400' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>{batchMode ? '取消' : '批量'}</button>
            <button onClick={() => window.open(`/api/export?product_id=${productId}`, '_blank')} className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5">导出</button>
            <button onClick={async () => {
              const incomplete = items.filter((item: ChecklistItem) => {
                const s = stateMap[item.id]; return !s?.completed && s?.status !== 'na';
              }).map((item: ChecklistItem) => item.action);
              if (!confirm(`将发送钉钉通知提醒 ${incomplete.length} 项未完成的检查项，确认？`)) return;
              await fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId, productName: product?.name, incompleteItems: incomplete }) });
              showMsg('已发送钉钉通知');
            }} className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5">📱通知</button>
            <button onClick={() => { setPwdForm({ old: '', new: '' }); setPwdModal(true); }} className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5">改密</button>
          </div>
        </div>
        {batchMode && (
          <div className="bg-orange-500/10 border-t border-orange-500/20 px-4 sm:px-6 py-2 flex items-center gap-2 flex-wrap">
            <span className="text-xs text-orange-400 font-medium">{selected.size} 已选</span>
            <button onClick={() => batchCheck(true)} className="text-sm bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded hover:bg-emerald-500/30">✓ 完成</button>
            <button onClick={() => batchCheck(false)} className="text-sm bg-gray-500/20 text-gray-400 px-2 py-1 rounded hover:bg-gray-500/30">✗ 取消</button>
            <select onChange={e => { if (e.target.value) batchSetStatus(e.target.value); }} className="text-sm bg-blue-500/20 text-blue-400 px-2 py-1 rounded cursor-pointer"><option value="">状态→</option>{STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 mb-4 sm:mb-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div><p className="text-sm font-semibold uppercase tracking-widest text-gray-400 mb-1">总体进度</p><div className="flex items-baseline gap-1.5"><span className="text-5xl sm:text-6xl font-black text-gray-900">{overall.pct}</span><span className="text-base sm:text-lg text-gray-400 font-medium">%</span></div></div>
            <div className="flex-1 max-w-sm"><div className="flex justify-between text-sm text-gray-400 font-medium mb-2"><span>{overall.completed} 已完成</span><span>{overall.total - overall.completed} 待处理</span></div><div className="h-2.5 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-700" style={{ width: `${Math.max(overall.pct, 2)}%` }} /></div></div>
          </div>
        </div>

        {/* Multi-user progress */}
        {Object.keys(userStates).length > 1 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm mb-4">
            <h3 className="text-sm font-extrabold text-gray-500 uppercase tracking-wider mb-3">👥 多用户自检进度</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.entries(userStates).map(([uid, us]) => (
                <div key={uid} className="bg-gray-50 rounded-xl p-3 text-center">
                  <p className="text-sm font-semibold text-gray-700 truncate">{us.username}</p>
                  <p className="text-lg font-black text-gray-900 mt-0.5">{us.pct}%</p>
                  <p className="text-sm text-gray-400 mt-0.5">{us.completed}/{us.total}</p>
                  <div className="h-1.5 bg-gray-200 rounded-full mt-2 overflow-hidden">
                    <div className={`h-full rounded-full ${us.pct >= 80 ? 'bg-emerald-500' : us.pct >= 40 ? 'bg-amber-500' : 'bg-gray-400'}`}
                      style={{ width: `${Math.max(us.pct, 2)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Same-SPU sibling products */}
        {/* Delay analysis + Health card */}
        {delays && (delays.maxDays > 0 || delays.nodes?.some((n: any) => n.delay > 0)) && (
          <div className={`rounded-2xl border p-4 sm:p-5 shadow-sm mb-4 ${delays.health === 'red' ? 'bg-red-50 border-red-200' : delays.health === 'yellow' ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <h3 className="text-sm font-extrabold text-gray-600 uppercase tracking-wider mb-3 flex items-center gap-2">
              {delays.health === 'red' ? '🔴' : delays.health === 'yellow' ? '🟡' : '🟢'} 项目延期待办
              <span className={`text-xs font-normal px-2 py-0.5 rounded-full ${delays.health === 'red' ? 'bg-red-200 text-red-700' : delays.health === 'yellow' ? 'bg-amber-200 text-amber-700' : 'bg-emerald-200 text-emerald-700'}`}>
                {delays.health === 'red' ? '高风险' : delays.health === 'yellow' ? '需关注' : '正常'}
              </span>
            </h3>
            <p className="text-sm text-gray-700 mb-2">
              延期最严重环节：<strong className={delays.maxDays >= 7 ? 'text-red-600' : 'text-amber-600'}>「{delays.maxLabel}」延期 {delays.maxDays} 天</strong>
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {(delays.nodes || []).map((n: any) => (
                <div key={n.key} className={`rounded-lg px-2 py-1.5 text-center ${n.delay >= 7 ? 'bg-red-100' : n.delay >= 3 ? 'bg-amber-100' : n.delay > 0 ? 'bg-yellow-50' : 'bg-white/50'}`}>
                  <div className="text-xs text-gray-500">{n.label}</div>
                  <div className={`text-xs font-bold ${n.delay >= 7 ? 'text-red-600' : n.delay >= 3 ? 'text-amber-600' : n.delay > 0 ? 'text-yellow-600' : 'text-emerald-600'}`}>
                    {n.delay > 0 ? `+${n.delay}天` : '✓'}
                  </div>
                </div>
              ))}
            </div>
            {delays.totalDelay > 0 && <p className="text-xs text-gray-400 mt-2">累计延期 {delays.totalDelay} 天</p>}
          </div>
        )}

        {/* Vine Stats */}
        {product?.id && (
          <div className="mb-4">
            <VineStats productId={product.id} asin={product.asin} />
          </div>
        )}

        {/* Timeline Card */}
        {product?.id && <TimelineCard productId={product.id} />}

        {siblings.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm mb-4">
            <h3 className="text-sm font-extrabold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              🔗 同 SPU 产品进度
              <span className="text-xs font-normal text-gray-400 normal-case tracking-normal bg-gray-100 px-2 py-0.5 rounded-full">{product?.spu}</span>
            </h3>
            <div className="space-y-2">
              {siblings.map(s => (
                <div key={s.id} onClick={() => router.push(`/products/${s.id}`)}
                  className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 rounded-lg px-3 py-2 -mx-3 transition group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-800 truncate">{s.name}</span>
                      {s.id === product?.id && <span className="text-sm px-1.5 py-0.5 rounded bg-blue-50 text-blue-500 font-medium shrink-0">当前</span>}
                    </div>
                    <div className="text-xs text-gray-400">{s.owner?.username || '-'}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-20 sm:w-28 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${s.progress.pct >= 80 ? 'bg-emerald-500' : s.progress.pct >= 40 ? 'bg-amber-500' : 'bg-gray-400'}`}
                        style={{ width: `${Math.max(s.progress.pct, 2)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-gray-600 w-8 text-right">{s.progress.pct}%</span>
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2"
                      className="text-gray-300 group-hover:text-gray-500 transition">
                      <polyline points="9 18 15 12 9 6"/>
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="relative mb-4"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索检查项..." className="w-full pl-9 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-orange-400 transition-all shadow-sm" /></div>

        <div className="flex gap-1.5 mb-4 bg-white rounded-2xl border border-gray-100 p-1.5 shadow-sm overflow-x-auto">
          {STAGES.map(stage => { const sp = calcProgress(getStageItems(stage.id)); const active = activeStage === stage.id; return <button key={stage.id} onClick={() => setActiveStage(stage.id)} className={`flex-1 min-w-[80px] px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex flex-col items-center gap-0.5 ${active ? 'bg-white shadow-sm text-gray-900 ring-1 ring-gray-200' : 'text-gray-400 hover:text-gray-600'}`}><span className="text-base">{stage.icon}</span><span className="whitespace-nowrap">{stage.label}</span><span className="text-xs font-bold" style={{ color: active ? stage.color : '#9ca3af' }}>{sp.pct}%</span></button>; })}
        </div>

        <div className="space-y-3 sm:space-y-4">
          {STAGES.filter(s => !activeStage || s.id === activeStage).map(stage => {
            const sitems = getStageItems(stage.id); if (!sitems.length) return null;
            const p = calcProgress(sitems); const isClosed = collapsed.has(stage.id);
            return (
              <div key={stage.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                <button onClick={() => toggleCollapse(stage.id)} className="w-full flex items-center justify-between px-4 sm:px-6 py-4 hover:bg-gray-50/50 transition-colors group text-left">
                  <div className="flex items-center gap-3 sm:gap-4"><span className="text-xl sm:text-2xl">{stage.icon}</span><div><h2 className="text-base sm:text-lg font-extrabold text-gray-900">{stage.label}</h2><p className="text-xs sm:text-sm text-gray-400 mt-0.5">{p.completed}/{p.total}</p></div></div>
                  <div className="flex items-center gap-3 sm:gap-4"><span className="text-lg sm:text-xl font-bold text-gray-400">{p.pct}%</span><div className="h-2 w-20 sm:w-32 bg-gray-100 rounded-full overflow-hidden hidden sm:block"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(p.pct, 1)}%`, backgroundColor: stage.color }} /></div><svg className={`text-gray-300 group-hover:text-gray-500 transition-transform duration-300 shrink-0 ${isClosed ? '-rotate-90' : ''}`} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg></div>
                </button>
                {!isClosed && (
                  <div className="border-t border-gray-100">
                    {(() => {
                      const cats = new Map<string, ChecklistItem[]>(); sitems.forEach(i => { const c = i.category || '其他'; if (!cats.has(c)) cats.set(c, []); cats.get(c)!.push(i); });
                      return [...cats.entries()].map(([cat, catItems]) => (
                        <div key={cat}>
                          <div className="flex items-center justify-between px-4 sm:px-6 py-2 bg-gray-50/80 border-b border-gray-50"><span className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider">{cat}</span><span className="text-xs text-gray-300">{catItems.filter(i => stateMap[i.id]?.completed).length}/{catItems.length}</span></div>
                          {catItems.map(item => {
                            const state = stateMap[item.id] || { completed: false, completion_date: null, status: 'not-started', notes: '' };
                            const st = STATUS.find(s => s.value === state.status)!;
                            const notesArr = notes.filter(n => n.check_item_id === item.id);
                            return (
                              <div key={item.id} className={`group/item border-b border-gray-50 last:border-b-0 transition-all duration-150 ${state.completed ? 'bg-gradient-to-r from-emerald-50/30 to-transparent' : 'hover:bg-gray-50/50'}`}>
                                <div className="flex items-start gap-2 sm:gap-3 px-3 sm:px-6 py-3">
                                  {batchMode && <button onClick={() => toggleSelect(item.id)} className={`shrink-0 w-[18px] h-[18px] mt-px rounded border-2 flex items-center justify-center transition ${selected.has(item.id) ? 'bg-orange-500 border-orange-500' : 'border-gray-300'}`}>{selected.has(item.id) && <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}</button>}
                                  <button onClick={() => toggleCheck(item.id, item.action)} className={`shrink-0 w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] mt-px rounded-lg border-2 flex items-center justify-center transition-all duration-200 ${state.completed ? 'bg-emerald-500 border-emerald-500 shadow-sm shadow-emerald-200' : 'border-gray-250 hover:border-orange-400'}`}>{state.completed && <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}</button>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-start gap-x-1.5 gap-y-0.5">
                                      <span className={`text-sm sm:text-base leading-relaxed ${state.completed ? 'text-gray-450' : 'text-gray-700'}`}>{item.action}</span>
                                      {item.region !== 'all' && <span className="shrink-0 text-[10px] sm:text-sm font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-500">{item.region?.toUpperCase()}</span>}
                                      {notesArr.length > 0 && <span className="shrink-0 text-xs sm:text-sm font-medium text-orange-500 bg-orange-50 px-1.5 py-0.5 rounded-md border border-orange-100 cursor-pointer hover:bg-orange-100" title="查看备注" onClick={(e) => { e.stopPropagation(); openNoteList(item.id); }}>📝{notesArr.length}</span>}
                                    </div>
                                    {/* Inline notes text */}
                                    {state.notes && <p className="text-xs sm:text-sm text-gray-400 mt-1 leading-relaxed italic">{state.notes}</p>}
                                    {notesArr.filter(n => n.content).slice(0, 2).map(n => {
                                      const isOwner = n.created_by === product?.owner_id || n.creator?.id === product?.owner_id;
                                      const roleLabel = getRoleLabel(n.creator);
                                      const timeStr = n.created_at ? new Date(n.created_at).toLocaleString('zh-CN', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' }) : '';
                                      return (
                                        <div key={n.id} className="text-xs sm:text-sm text-amber-600 mt-0.5 leading-relaxed">
                                          <span className="text-sm text-gray-400 font-medium">
                                            {n.creator?.username || '未知'}（{roleLabel}）{timeStr}
                                          </span>
                                          <p className="flex items-start gap-1">
                                            <span className={`shrink-0 text-[10px] px-1 py-px rounded font-medium mt-px ${isOwner ? 'bg-blue-50 text-blue-500' : 'bg-purple-50 text-purple-500'}`}>{isOwner ? '负责人' : '主管'}</span>
                                            💬 {n.content.length > 80 ? n.content.slice(0, 80) + '…' : n.content}
                                          </p>
                                        </div>
                                      );
                                    })}
                                    {notesArr.length > 2 && <p className="text-xs text-gray-300 mt-0.5 cursor-pointer hover:text-orange-400" onClick={(e) => { e.stopPropagation(); openNoteList(item.id); }}>…还有 {notesArr.length - 2} 条备注</p>}
                                    {notesArr.some(n => (n.images || []).length > 0) && <div className="flex gap-1.5 mt-2 flex-wrap">{notesArr.flatMap(n => (n.images || []).map(img => <img key={img.id} src={img.image_url} alt="" onClick={() => setLightbox(img.image_url)} className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded-xl border-2 border-white shadow-sm cursor-pointer hover:scale-110 transition-all ring-1 ring-gray-100" />))}</div>}
                                  </div>
                                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                                    <select value={state.status} onChange={e => { updateItem(item.id, 'status', e.target.value); if (e.target.value === 'na') updateItem(item.id, 'completed', false); if (e.target.value === 'completed' && !state.completed) updateItem(item.id, 'completed', true); }}
                                      className="text-xs sm:text-sm font-semibold rounded-lg px-1.5 sm:px-2.5 py-1 sm:py-1.5 border-2 cursor-pointer appearance-none pr-5 sm:pr-6 transition-all"
                                      style={{ color: st.color, borderColor: st.color + '50', backgroundColor: st.color + '06', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='${encodeURIComponent(st.color)}' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 4px center' }}>
                                      {STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                                    </select>
                                    <input type="date" value={state.completion_date || ''} onChange={e => updateItem(item.id, 'completion_date', e.target.value)} className={`text-xs sm:text-sm border border-gray-200 rounded-lg px-1.5 sm:px-2.5 py-1 sm:py-1.5 w-[85px] sm:w-[100px] transition-all hover:border-gray-300 focus:border-blue-400 focus:ring-1 focus:ring-blue-50 outline-none ${!state.completion_date ? 'text-transparent' : 'text-gray-600'}`} />
                                    <button onClick={() => { setViewingItemId(item.id); setNoteForm({ check_item_id: item.id, content: '' }); setNoteFiles([]); setNoteFilesPreviews([]); setNoteModal(true); }} className="p-1.5 rounded-lg hover:bg-gray-100 transition-all text-gray-300 hover:text-orange-500" title="备注"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                                  </div>
                                </div>
                                {/* Profit link under 定价 / 价格和B2B价格确定 */}
                                {(item.category === '定价' || item.action.includes('价格') || item.action.includes('B2B')) && (
                                  <div className="px-3 sm:px-6 pb-3 pl-10 sm:pl-12">
                                    <button onClick={() => router.push(`/profit?product_id=${productId}`)} className="text-sm text-orange-500 hover:text-orange-700 font-medium flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-lg transition">
                                      <span>💰</span> 利润 & ROI 测算
                                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* Note list modal */}
      {noteModal && !showEditor && (<div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => { setNoteModal(false); setViewingItemId(null); }}><div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl ring-1 ring-black/5 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}><div className="flex items-center justify-between mb-4"><h3 className="font-bold text-gray-900">备注 ({currentViewNotes.length})</h3><button onClick={() => setNoteModal(false)} className="text-gray-400 hover:text-gray-600">✕</button></div>{currentViewNotes.length === 0 ? <p className="text-sm text-gray-400 text-center py-4">暂无备注</p> : <div className="space-y-3 mb-4">{currentViewNotes.map(n => { const isOwner = n.created_by === product?.owner_id || n.creator?.id === product?.owner_id; const roleLabel = getRoleLabel(n.creator); return (<div key={n.id} className="bg-gray-50 rounded-xl p-3 border border-gray-100"><div className="flex items-start justify-between mb-1.5"><span className="text-xs text-gray-400 flex items-center gap-1.5 flex-wrap">{n.creator?.username || '未知'}（{roleLabel}）· {new Date(n.created_at).toLocaleString('zh-CN')}<span className={`text-[10px] px-1.5 py-px rounded font-medium ${isOwner ? 'bg-blue-50 text-blue-500' : 'bg-purple-50 text-purple-500'}`}>{isOwner ? '负责人' : '主管'}</span></span><div className="flex gap-2 shrink-0 ml-2"><button onClick={() => { setNoteModal(false); openEditNote(n); }} className="text-xs text-blue-500 hover:text-blue-700 font-medium">编辑</button><button onClick={() => deleteNote(n.id)} className="text-xs text-red-400 hover:text-red-600 font-medium">删除</button></div></div>{n.content && <p className="text-sm text-gray-700 leading-relaxed">{n.content}</p>}{(n.images || []).length > 0 && <div className="flex gap-1.5 mt-2 flex-wrap">{(n.images || []).map(img => <img key={img.id} src={img.image_url} alt="" onClick={() => setLightbox(img.image_url)} className="w-16 h-16 object-cover rounded-lg border-2 border-white shadow-sm cursor-pointer hover:scale-105 transition" />)}</div>}</div>);})}</div>}<button onClick={() => { setNoteForm({ check_item_id: viewingItemId || '', content: '' }); setNoteFiles([]); setNoteFilesPreviews([]); setEditingNote(null); setShowEditor(true); }} className="w-full py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl transition-all">+ 添加备注</button></div></div>)}

      {/* Note editor modal */}
      {noteModal && showEditor && (<div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => { setNoteModal(false); setShowEditor(false); setEditingNote(null); }}><div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl ring-1 ring-black/5 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}><div className="flex items-center justify-between mb-1"><h3 className="font-bold text-gray-900">{editingNote ? '编辑备注' : '添加备注'}</h3><div className="flex gap-3">{editingNote && <button onClick={() => { deleteNote(editingNote.id); setShowEditor(false); setNoteModal(false); }} className="text-xs text-red-400 hover:text-red-600 font-medium">🗑 删除</button>}<button onClick={() => { setShowEditor(false); setEditingNote(null); }} className="text-gray-400 hover:text-gray-600 text-sm">← 返回</button></div></div><p className="text-xs text-gray-400 mb-4">支持文字 + 图片（JPG/PNG/WEBP，≤10MB）</p><textarea value={noteForm.content} onChange={e => setNoteForm({ ...noteForm, content: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 resize-none transition-all" rows={3} placeholder="备注..." /><div className="mt-3"><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleFilePick} className="hidden" /><button onClick={() => fileRef.current?.click()} className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 mb-2">📷 上传图片 ({noteFiles.length}张)</button>{noteFilesPreviews.length > 0 && <div className="flex gap-2 flex-wrap">{noteFilesPreviews.map((src, i) => <div key={i} className="relative group"><img src={src} className="w-16 h-16 object-cover rounded-lg border border-gray-200" /><button onClick={() => removeFile(i)} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100">✕</button></div>)}</div>}</div><div className="flex gap-3 mt-4"><button onClick={saveNote} className="flex-1 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl transition-all">{editingNote ? '更新' : '保存'}</button><button onClick={() => { setNoteModal(false); setShowEditor(false); setEditingNote(null); }} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-all">取消</button></div></div></div>)}

      {/* Product edit modal (admin only) */}
      {showProductEdit && (<div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowProductEdit(false)}><div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl ring-1 ring-black/5" onClick={e => e.stopPropagation()}><h3 className="font-bold text-gray-900 mb-1">编辑产品</h3><p className="text-xs text-gray-400 mb-4">{product?.name}</p><div className="space-y-3">
        <div><label className="block text-xs font-semibold text-gray-500 mb-1">Listing 标签（模板）</label>
          <select value={prodEditForm.template_id} onChange={e => setProdEditForm({ ...prodEditForm, template_id: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400">
            <option value="">不绑定</option>
            {templateList.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select></div>
        <div><label className="block text-xs font-semibold text-gray-500 mb-1">绑定负责人</label>
          <select value={prodEditForm.owner_id} onChange={e => setProdEditForm({ ...prodEditForm, owner_id: e.target.value })}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400">
            <option value="">不绑定</option>
            {ownerList.map(o => <option key={o.id} value={o.id}>{o.username}</option>)}
          </select></div>
      </div><div className="flex gap-3 mt-4">
        <button onClick={async () => {
          await fetch(`/api/products/${productId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(prodEditForm) });
          setShowProductEdit(false); fetchData(); showMsg('已更新');
        }} className="flex-1 py-2.5 bg-[#0f172a] text-white text-sm font-semibold rounded-xl">保存</button>
        <button onClick={() => setShowProductEdit(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm rounded-xl">取消</button>
      </div></div></div>)}

      {/* Password modal */}
      {pwdModal && (<div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setPwdModal(false)}><div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl ring-1 ring-black/5" onClick={e => e.stopPropagation()}><h3 className="font-bold text-gray-900 mb-1">修改密码</h3><div className="space-y-3"><input type="password" value={pwdForm.old} onChange={e => setPwdForm({ ...pwdForm, old: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm" placeholder="旧密码" /><input type="password" value={pwdForm.new} onChange={e => setPwdForm({ ...pwdForm, new: e.target.value })} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm" placeholder="新密码（≥8位）" /></div><div className="flex gap-3 mt-4"><button onClick={changePassword} className="flex-1 py-2.5 bg-[#0f172a] text-white text-sm font-semibold rounded-xl">修改</button><button onClick={() => setPwdModal(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl">取消</button></div></div></div>)}

      {lightbox && (<div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center cursor-pointer p-4" onClick={() => setLightbox(null)}><img src={lightbox} alt="" className="max-w-[95vw] max-h-[90vh] object-contain rounded-2xl" /></div>)}
      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
      <AIAssistant context={{ productId: product?.id, productName: product?.name, pageType: 'product' }} />
    </div>
  );
}
