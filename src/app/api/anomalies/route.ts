import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

export async function GET() {
  return guard(await requireAuth(), async () => {
    const supabase = getServiceClient();
    const today = new Date().toISOString().split('T')[0];

    // ── Fetch dynamic steps + all product dates ──
    const [{ data: stages }, { data: allDates }, { data: products }] = await Promise.all([
      supabase.from('project_stages').select('id, key, name, mode').eq('enabled', true).order('sort_order'),
      supabase.from('project_stage_dates').select('*'),
      supabase.from('products').select('id, name, shipping_status').is('deleted_at', null),
    ]);

    const dateByProduct: Record<string, any[]> = {};
    (allDates || []).forEach((d: any) => {
      if (!dateByProduct[d.product_id]) dateByProduct[d.product_id] = [];
      dateByProduct[d.product_id].push(d);
    });

    const stageMap: Record<string, any> = {};
    (stages || []).forEach((s: any) => { stageMap[s.id] = s; });

    // ── 异常检测：实际 - 预计 > 5天 ──
    const anomalyProducts: { productId: string; productName: string; bottlenecks: string[] }[] = [];

    for (const p of (products || [])) {
      const dates = dateByProduct[p.id] || [];
      const bottlenecks: string[] = [];

      for (const d of dates) {
        const s = stageMap[d.stage_id];
        if (!s || s.mode !== 'dual' || !d.planned_date || !d.actual_date) continue;
        const planned = new Date(d.planned_date), actual = new Date(d.actual_date);
        const diffDays = Math.round((actual.getTime() - planned.getTime()) / 86400000);
        if (diffDays > 5) bottlenecks.push(`${s.name}(+${diffDays}天)`);
      }

      if (bottlenecks.length > 0) {
        anomalyProducts.push({ productId: p.id, productName: p.name, bottlenecks });
      }
    }

    // ── 风险项目：发货>14天 且 进度<50% ──
    let riskCount = 0;
    for (const p of (products || [])) {
      if (p.shipping_status !== 'shipped' && p.shipping_status !== 'not_shipped') continue;
      const dates = dateByProduct[p.id] || [];
      const shipDate = dates.find((d: any) => stageMap[d.stage_id]?.key === 'shipping');
      if (!shipDate?.planned_date) continue;
      const daysSinceShip = Math.round((Date.now() - new Date(shipDate.planned_date).getTime()) / 86400000);
      if (daysSinceShip <= 14) continue;

      const { data: states } = await supabase.from('checklist_state').select('completed,status').eq('product_id', p.id);
      let completed = 0, total = 0;
      (states || []).forEach((s: any) => { if (s.status !== 'na') { total++; if (s.completed) completed++; } });
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      if (pct < 50) riskCount++;
    }

    const anomalies = [];
    if (anomalyProducts.length > 0) anomalies.push({ type: 'milestone_delay', count: anomalyProducts.length, label: '环节超时>5天' });
    if (riskCount > 0) anomalies.push({ type: 'risk_project', count: riskCount, label: '进度滞后项目' });

    return NextResponse.json({
      anomalies,
      total: anomalies.reduce((s, a) => s + a.count, 0),
      anomalyProducts: anomalyProducts.map(p => ({ id: p.productId, name: p.productName, bottlenecks: p.bottlenecks })),
    });
  });
}
