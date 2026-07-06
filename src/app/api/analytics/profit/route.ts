import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start') || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const end = searchParams.get('end') || new Date().toISOString().split('T')[0];
    const productId = searchParams.get('product_id');

    const supabase = getServiceClient();

    let query = supabase.from('profit_reports').select('*').gte('date', start).lte('date', end);
    if (productId) query = query.eq('product_id', productId);
    const { data: profitData } = await query;
    const rows = profitData || [];

    // Get ad spend from ad_reports for TACOS
    let adQuery = supabase.from('ad_reports').select('*').gte('date', start).lte('date', end);
    if (productId) adQuery = adQuery.eq('product_id', productId);
    const { data: adData } = await adQuery;
    const adRows = adData || [];

    // Totals
    const totalRevenue = rows.reduce((s, r) => s + (Number(r.revenue) || 0), 0);
    const totalProductCost = rows.reduce((s, r) => s + (Number(r.product_cost) || 0), 0);
    const totalFBA = rows.reduce((s, r) => s + (Number(r.fba_fee) || 0), 0);
    const totalShipping = rows.reduce((s, r) => s + (Number(r.shipping_cost) || 0), 0);
    const totalStorage = rows.reduce((s, r) => s + (Number(r.storage_fee) || 0), 0);
    const totalRefund = rows.reduce((s, r) => s + (Number(r.refund_loss) || 0), 0);
    const totalOther = rows.reduce((s, r) => s + (Number(r.other_cost) || 0), 0);
    const totalAdSpend = adRows.reduce((s, r) => s + (Number(r.spend) || 0), 0);

    const grossProfit = totalRevenue - totalProductCost;
    const netProfit = totalRevenue - totalProductCost - totalFBA - totalAdSpend - totalShipping - totalStorage - totalRefund - totalOther;
    const profitMargin = totalRevenue > 0 ? netProfit / totalRevenue : 0;

    // Cost breakdown for pie chart
    const costBreakdown = [
      { name: '产品成本', value: totalProductCost },
      { name: 'FBA费用', value: totalFBA },
      { name: '广告费', value: totalAdSpend },
      { name: '头程运费', value: totalShipping },
      { name: '仓储费', value: totalStorage },
      { name: '退款损失', value: totalRefund },
      { name: '其他费用', value: totalOther },
    ].filter(c => c.value > 0);

    // Daily trends
    const trendMap = new Map<string, any>();
    for (const row of rows) {
      const d = row.date;
      if (!trendMap.has(d)) {
        trendMap.set(d, { date: d, revenue: 0, product_cost: 0, fba_fee: 0, ad_spend: 0, shipping_cost: 0, storage_fee: 0, refund_loss: 0, other_cost: 0 });
      }
      const t = trendMap.get(d);
      t.revenue += Number(row.revenue) || 0;
      t.product_cost += Number(row.product_cost) || 0;
      t.fba_fee += Number(row.fba_fee) || 0;
      t.shipping_cost += Number(row.shipping_cost) || 0;
      t.storage_fee += Number(row.storage_fee) || 0;
      t.refund_loss += Number(row.refund_loss) || 0;
      t.other_cost += Number(row.other_cost) || 0;
    }
    for (const [, t] of trendMap) {
      const dayAdSpend = adRows.filter(a => a.date === t.date).reduce((s, a) => s + (Number(a.spend) || 0), 0);
      t.ad_spend = dayAdSpend;
      t.gross_profit = t.revenue - t.product_cost;
      t.net_profit = t.revenue - t.product_cost - t.fba_fee - dayAdSpend - t.shipping_cost - t.storage_fee - t.refund_loss - t.other_cost;
      t.profit_margin = t.revenue > 0 ? t.net_profit / t.revenue : 0;
    }

    const trends = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({
      summary: {
        total_revenue: totalRevenue,
        gross_profit: grossProfit,
        net_profit: netProfit,
        profit_margin: profitMargin,
        total_product_cost: totalProductCost,
        total_fba_fee: totalFBA,
        total_ad_spend: totalAdSpend,
        total_shipping_cost: totalShipping,
        total_storage_fee: totalStorage,
        total_refund_loss: totalRefund,
        total_other_cost: totalOther,
      },
      cost_breakdown: costBreakdown,
      trends,
    });
  });
}
