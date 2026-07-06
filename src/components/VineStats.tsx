'use client';

import { useState, useEffect } from 'react';

interface VineRow {
  id?: string; product_id: string; site: string; vine_quantity: number;
  vine_fee_local: number; local_currency: string; custom_vine_fee_rmb: number; exchange_rate: number;
}

const SITES = ['US', 'UK', 'DE', 'FR', 'IT', 'ES', 'JP', 'CA', 'AU'];
const CURRENCIES: Record<string, string> = { US: 'USD', UK: 'GBP', DE: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', JP: 'JPY', CA: 'CAD', AU: 'AUD' };
const SITE_LABELS: Record<string, string> = { US: '🇺🇸美国', UK: '🇬🇧英国', DE: '🇩🇪德国', FR: '🇫🇷法国', IT: '🇮🇹意大利', ES: '🇪🇸西班牙', JP: '🇯🇵日本', CA: '🇨🇦加拿大', AU: '🇦🇺澳洲' };

const EMPTY: VineRow = { product_id: '', site: 'US', vine_quantity: 0, vine_fee_local: 0, local_currency: 'USD', custom_vine_fee_rmb: 0, exchange_rate: 7.0 };

export default function VineStats({ productId, asin }: { productId: string; asin?: string }) {
  const [rows, setRows] = useState<VineRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<VineRow | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => { fetchRows(); }, [productId]);

  async function fetchRows() {
    try {
      const r = await fetch(`/api/vine?product_id=${productId}`);
      if (r.ok) setRows((await r.json()).items || []);
    } catch {} finally { setLoading(false); }
  }

  async function save() {
    if (!editing) return;
    try {
      const method = editing.id ? 'PUT' : 'POST';
      const r = await fetch('/api/vine', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing.id ? editing : { ...editing, product_id: productId }),
      });
      if (r.ok) { setShowForm(false); setEditing(null); fetchRows(); showMsg('已保存'); }
    } catch { showMsg('保存失败'); }
  }

  async function del(id: string) {
    if (!confirm('删除？')) return;
    await fetch(`/api/vine?id=${id}`, { method: 'DELETE' });
    fetchRows(); showMsg('已删除');
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2000); }

  function startAdd() {
    setEditing({ ...EMPTY, product_id: productId, site: '', local_currency: 'USD' });
    setShowForm(true);
  }
  function startEdit(row: VineRow) { setEditing({ ...row }); setShowForm(true); }

  // Totals
  const totalQty = rows.reduce((s, r) => s + (r.vine_quantity || 0), 0);
  const totalCustomRmb = rows.reduce((s, r) => s + (r.custom_vine_fee_rmb || 0), 0);
  const totalRmb = rows.reduce((s, r) => s + ((r.vine_fee_local || 0) * (r.exchange_rate || 7) + (r.custom_vine_fee_rmb || 0)), 0);

  if (loading) return <div className="text-xs text-gray-400 py-2">加载中...</div>;

  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-extrabold text-gray-600 uppercase tracking-wider">⭐ Vine 计划与费用</h4>
          {asin && <span className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{asin}</span>}
        </div>
        <button onClick={startAdd} className="text-xs text-orange-500 hover:text-orange-700 font-medium">+ 添加站点</button>
      </div>

      {rows.length === 0 && !showForm && (
        <div className="px-4 py-6 text-center text-xs text-gray-400">暂无 Vine 数据，点击"+ 添加站点"录入</div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/50">
                <th className="text-left px-3 py-2 text-xs font-bold text-gray-400 uppercase">站点</th>
                <th className="text-right px-3 py-2 text-xs font-bold text-gray-400 uppercase">数量</th>
                <th className="text-right px-3 py-2 text-xs font-bold text-gray-400 uppercase">Vine费(当地)</th>
                <th className="text-right px-3 py-2 text-xs font-bold text-gray-400 uppercase">定制费(RMB)</th>
                <th className="text-right px-3 py-2 text-xs font-bold text-gray-400 uppercase">折合总费(RMB)</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-3 py-2 font-medium text-gray-700">{SITE_LABELS[r.site] || r.site}</td>
                  <td className="px-3 py-2 text-right text-gray-600">{r.vine_quantity}</td>
                  <td className="px-3 py-2 text-right text-gray-600 font-mono">{r.local_currency} {(r.vine_fee_local || 0).toFixed(2)}</td>
                  <td className="px-3 py-2 text-right text-gray-600 font-mono">¥ {(r.custom_vine_fee_rmb || 0).toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-bold text-gray-800 font-mono">¥ {((r.vine_fee_local || 0) * (r.exchange_rate || 7) + (r.custom_vine_fee_rmb || 0)).toFixed(2)}</td>
                  <td className="px-1 py-2">
                    <button onClick={() => startEdit(r)} className="text-xs text-blue-500 hover:text-blue-700 mr-1">✎</button>
                    <button onClick={() => del(r.id!)} className="text-xs text-red-400 hover:text-red-600">✕</button>
                  </td>
                </tr>
              ))}
              {/* Totals row */}
              <tr className="bg-gray-50 font-bold">
                <td className="px-3 py-2 text-gray-700">合计</td>
                <td className="px-3 py-2 text-right text-gray-900">{totalQty}</td>
                <td className="px-3 py-2 text-right text-gray-400">—</td>
                <td className="px-3 py-2 text-right text-gray-900 font-mono">¥ {totalCustomRmb.toFixed(2)}</td>
                <td className="px-3 py-2 text-right text-gray-900 font-mono">¥ {totalRmb.toFixed(2)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Edit form */}
      {showForm && editing && (
        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3">
            <select value={editing.site} onChange={e => {
              const s = e.target.value;
              setEditing({ ...editing, site: s, local_currency: CURRENCIES[s] || 'USD' });
            }} className="text-xs border border-gray-200 rounded-lg px-2 py-1.5">
              <option value="">选站点</option>
              {SITES.map(s => <option key={s} value={s}>{SITE_LABELS[s]}</option>)}
            </select>
            <input type="number" value={editing.vine_quantity || ''} onChange={e => setEditing({ ...editing, vine_quantity: +e.target.value })}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1.5" placeholder="数量" />
            <input type="number" value={editing.vine_fee_local || ''} onChange={e => setEditing({ ...editing, vine_fee_local: +e.target.value })}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1.5" placeholder="Vine费(当地)" />
            <input type="number" value={editing.custom_vine_fee_rmb || ''} onChange={e => setEditing({ ...editing, custom_vine_fee_rmb: +e.target.value })}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1.5" placeholder="定制费(RMB)" />
            <input type="number" step="0.01" value={editing.exchange_rate || ''} onChange={e => setEditing({ ...editing, exchange_rate: +e.target.value })}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1.5" placeholder="汇率" />
          </div>
          <div className="flex gap-2">
            <button onClick={save} className="text-xs px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium">保存</button>
            <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-xs px-3 py-1.5 border border-gray-200 text-gray-500 rounded-lg">取消</button>
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-lg text-xs shadow-lg z-50">{toast}</div>}
    </div>
  );
}
