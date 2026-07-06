'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface ProfitRow {
  id?: string; product_id: string;
  product?: { id: string; name: string; marketplace: string };
  sku: string; exchange_rate: number; cost_usd: number; shipping_cost: number;
  fba_fee: number; commission_usd: number; promotion_discount: number;
  break_even: number; selling_price: number; promo_price: number;
  profit: number; profit_margin: number;
  cpc: number; ad_conversion_rate: number; cpa: number; ad_order_share: number;
  return_rate: number; est_monthly_sales: number; monthly_bd_coupon_fee: number;
  est_monthly_profit: number; est_daily_ad_spend: number; est_daily_sales: number;
  notes: string;
}

interface Product { id: string; name: string; marketplace: string; }

const EMPTY: ProfitRow = {
  product_id: '', sku: '', exchange_rate: 7.25, cost_usd: 0, shipping_cost: 0,
  fba_fee: 0, commission_usd: 0, promotion_discount: 0.15,
  break_even: 0, selling_price: 0, promo_price: 0, profit: 0, profit_margin: 0,
  cpc: 0.80, ad_conversion_rate: 0.10, cpa: 0, ad_order_share: 0.30,
  return_rate: 0.03, est_monthly_sales: 300, monthly_bd_coupon_fee: 500,
  est_monthly_profit: 0, est_daily_ad_spend: 0, est_daily_sales: 0, notes: '',
};

const TABS = [
  { id: 'list', label: '📊 利润总览' },
  { id: 'edit', label: '✏️ 编辑测算' },
];

export default function ProfitPage() {
  const router = useRouter();
  const [profits, setProfits] = useState<ProfitRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('list');
  const [editing, setEditing] = useState<ProfitRow | null>(null);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    try {
      const [pRes, prodRes] = await Promise.all([
        fetch('/api/profit'),
        fetch('/api/products'),
      ]);
      if (pRes.ok) setProfits((await pRes.json()).profits || []);
      if (prodRes.ok) {
        const all = (await prodRes.json()).products || [];
        setProducts(all.map((p: Product) => ({ id: p.id, name: p.name, marketplace: p.marketplace })));
      }
    } catch { } finally { setLoading(false); }
  }

  async function startEdit(productId: string) {
    const existing = profits.find(p => p.product_id === productId);
    if (existing) { setEditing({ ...existing }); }
    else {
      const prod = products.find(p => p.id === productId);
      setEditing({ ...EMPTY, product_id: productId, product: prod ? { id: prod.id, name: prod.name, marketplace: prod.marketplace } : undefined });
    }
    setSelectedProduct(productId);
    setTab('edit');
  }

  async function save() {
    if (!editing || !editing.product_id) { showMsg('请先选择产品'); return; }
    try {
      const res = await fetch('/api/profit', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.profit) {
          setProfits(prev => {
            const idx = prev.findIndex(p => p.product_id === d.profit.product_id);
            if (idx >= 0) { const n = [...prev]; n[idx] = d.profit; return n; }
            return [...prev, d.profit];
          });
          setEditing(d.profit);
        }
        showMsg('已保存 & 已自动计算');
      } else {
        showMsg('保存失败');
      }
    } catch { showMsg('保存失败'); }
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }

  const f = (v: number | undefined, d: number = 2) => (v ?? 0).toFixed(d);
  const pc = (v: number | undefined) => (v ?? 0).toFixed(1) + '%';

  // Pick product to edit
  const productsWithoutProfit = products.filter(p => !profits.find(pr => pr.product_id === p.id));

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
          <h1 className="text-lg font-bold">💰 利润 & 广告 ROI 测算</h1>
          <div className="flex ml-auto gap-1">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition ${tab === t.id ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'}`}>{t.label}</button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {/* LIST VIEW */}
        {tab === 'list' && (
          <>
            {/* Product picker for new entries */}
            {productsWithoutProfit.length > 0 && (
              <div className="mb-4 flex gap-2 flex-wrap items-center">
                <span className="text-sm text-gray-500">添加产品测算：</span>
                <select value={selectedProduct} onChange={e => { if (e.target.value) startEdit(e.target.value); }}
                  className="px-3 py-2 bg-white rounded-lg border border-gray-200 text-sm cursor-pointer">
                  <option value="">选择产品...</option>
                  {productsWithoutProfit.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}

            {profits.length === 0 ? (
              <div className="text-center py-20 text-gray-400">
                <div className="text-5xl mb-3">💰</div>
                <p className="text-lg font-medium">暂无利润数据</p>
                <p className="text-sm">从上方下拉选择产品开始测算</p>
              </div>
            ) : (
              <div className="overflow-x-auto bg-white rounded-2xl border border-gray-100 shadow-sm">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/50">
                      <th className="text-left px-3 py-2.5 text-xs font-bold text-gray-400 uppercase sticky left-0 bg-gray-50/50">产品</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">成本$</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">售价$</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">促销价$</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">利润$</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">利润率</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">CPA$</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">日广告$</th>
                      <th className="text-right px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">预估月利$</th>
                      <th className="text-center px-2 py-2.5 text-xs font-bold text-gray-400 uppercase">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profits.map(p => (
                      <tr key={p.id || p.product_id} className="border-b border-gray-50 hover:bg-gray-50/50 transition">
                        <td className="px-3 py-2.5 sticky left-0 bg-white">
                          <div className="font-semibold text-gray-800 text-xs truncate max-w-[150px]">{p.product?.name || p.sku || '-'}</div>
                          {p.sku && <div className="text-xs text-gray-400">{p.sku}</div>}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-gray-600">{f(p.cost_usd)}</td>
                        <td className="px-2 py-2.5 text-right font-mono text-gray-800 font-semibold">{f(p.selling_price)}</td>
                        <td className="px-2 py-2.5 text-right font-mono text-gray-600">{f(p.promo_price)}</td>
                        <td className={`px-2 py-2.5 text-right font-mono font-bold ${(p.profit || 0) > 0 ? 'text-emerald-600' : 'text-red-500'}`}>{f(p.profit)}</td>
                        <td className={`px-2 py-2.5 text-right font-bold ${(p.profit_margin || 0) >= 20 ? 'text-emerald-500' : (p.profit_margin || 0) >= 10 ? 'text-amber-500' : 'text-red-500'}`}>{pc(p.profit_margin)}</td>
                        <td className="px-2 py-2.5 text-right font-mono text-gray-500">{f(p.cpa, 3)}</td>
                        <td className="px-2 py-2.5 text-right font-mono text-gray-600">{f(p.est_daily_ad_spend)}</td>
                        <td className={`px-2 py-2.5 text-right font-mono font-bold ${(p.est_monthly_profit || 0) > 0 ? 'text-emerald-600' : 'text-red-500'}`}>{f(p.est_monthly_profit, 0)}</td>
                        <td className="px-2 py-2.5 text-center">
                          <button onClick={() => startEdit(p.product_id)} className="text-xs text-blue-600 hover:text-blue-800 font-medium">编辑</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* EDIT VIEW */}
        {tab === 'edit' && editing && (
          <div className="space-y-4">
            {/* Product selector */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <label className="text-sm font-extrabold text-gray-500 uppercase tracking-wider mb-2 block">产品</label>
              <select value={editing.product_id} onChange={e => {
                const prod = products.find(p => p.id === e.target.value);
                setEditing({ ...editing, product_id: e.target.value, product: prod ? { id: prod.id, name: prod.name, marketplace: prod.marketplace } : undefined });
              }} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm w-full max-w-md">
                <option value="">选择产品...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            {/* Section 1: Cost inputs */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h3 className="font-extrabold text-gray-800 text-base mb-4">📦 基础成本输入</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['sku', 'SKU', 'text'],
                  ['exchange_rate', '汇率', 'number', 0.0001],
                  ['cost_usd', '产品成本 ($)', 'number', 0.01],
                  ['shipping_cost', '头程 ($)', 'number', 0.01],
                  ['fba_fee', 'FBA费 ($)', 'number', 0.01],
                  ['commission_usd', '佣金 ($)', 'number', 0.01],
                  ['promotion_discount', '促销折让', 'number', 0.01],
                ].map(([key, label, type, step]: any) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{label}</label>
                    <input type={type} step={step || 1} value={(editing as any)[key] || ''} onChange={e => setEditing({ ...editing, [key]: type === 'text' ? e.target.value : parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-200 transition-all" />
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2: Price inputs */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h3 className="font-extrabold text-gray-800 text-base mb-4">💵 价格与利润</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[['selling_price', '售价 ($)'], ['return_rate', '退货率']].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{label}</label>
                    <input type="number" step="0.01" value={(editing as any)[key] || ''} onChange={e => setEditing({ ...editing, [key]: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-200 transition-all" />
                  </div>
                ))}
                {/* Calculated fields (read-only display) */}
                {[['break_even', '平衡点 ($)'], ['promo_price', '促销后售价 ($)'], ['profit', '利润 ($)'], ['profit_margin', '利润率 (%)']].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">{label} <span className="text-[10px]">自动</span></label>
                    <div className={`px-3 py-2 border border-gray-100 rounded-xl text-sm font-bold bg-gray-50 ${key === 'profit' ? ((editing as any)[key] > 0 ? 'text-emerald-600' : 'text-red-500') : key === 'profit_margin' ? ((editing as any)[key] >= 20 ? 'text-emerald-600' : (editing as any)[key] >= 10 ? 'text-amber-600' : 'text-red-500') : 'text-gray-700'}`}>
                      {key === 'profit_margin' ? pc((editing as any)[key]) : f((editing as any)[key])}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Ad metrics */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h3 className="font-extrabold text-gray-800 text-base mb-4">📢 广告与流量指标</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[['cpc', 'CPC ($)'], ['ad_conversion_rate', '广告转化率'], ['ad_order_share', '广告订单占比']].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{label}</label>
                    <input type="number" step="0.0001" value={(editing as any)[key] || ''} onChange={e => setEditing({ ...editing, [key]: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">CPA ($) <span className="text-[10px]">自动</span></label>
                  <div className="px-3 py-2 border border-gray-100 rounded-xl text-sm font-bold bg-gray-50 text-gray-700">{f(editing.cpa, 3)}</div>
                </div>
              </div>
            </div>

            {/* Section 4: Forecast */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <h3 className="font-extrabold text-gray-800 text-base mb-4">📈 运营预测</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[['est_monthly_sales', '预估月销'], ['monthly_bd_coupon_fee', '每月BD+Coupon ($)']].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">{label}</label>
                    <input type="number" step={key === 'est_monthly_sales' ? '1' : '0.01'} value={(editing as any)[key] || ''} onChange={e => setEditing({ ...editing, [key]: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" />
                  </div>
                ))}
                {[['est_daily_sales', '预估日销'], ['est_daily_ad_spend', '预估每日广告 ($)'], ['est_monthly_profit', '预估月毛利 ($)']].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">{label} <span className="text-[10px]">自动</span></label>
                    <div className={`px-3 py-2 border border-gray-100 rounded-xl text-sm font-bold bg-gray-50 ${key === 'est_monthly_profit' ? ((editing as any)[key] > 0 ? 'text-emerald-600' : 'text-red-500') : 'text-gray-700'}`}>
                      {key === 'est_monthly_profit' ? '$' + f((editing as any)[key], 0) : f((editing as any)[key])}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <label className="text-sm font-extrabold text-gray-500 uppercase tracking-wider mb-2 block">备注</label>
              <textarea value={editing.notes || ''} onChange={e => setEditing({ ...editing, notes: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 resize-none" rows={2} placeholder="备注..." />
            </div>

            {/* Save */}
            <div className="flex gap-3">
              <button onClick={save} className="px-6 py-3 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl shadow-sm transition-all">💾 保存 & 自动计算</button>
              <button onClick={() => setTab('list')} className="px-6 py-3 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-all">← 返回总览</button>
            </div>
          </div>
        )}
      </main>
      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
