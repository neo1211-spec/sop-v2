import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';
import { calcProfit, calcProfitMargin, calcTACOS } from '@/lib/analytics';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start') || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const end = searchParams.get('end') || new Date().toISOString().split('T')[0];

    const supabase = getServiceClient();

    // Current period data
    const { data: businessCurrent } = await supabase
      .from('business_reports')
      .select('*')
      .gte('date', start)
      .lte('date', end);

    const { data: adCurrent } = await supabase
      .from('ad_reports')
      .select('*')
      .gte('date', start)
      .lte('date', end);

    const { data: profitCurrent } = await supabase
      .from('profit_reports')
      .select('*')
      .gte('date', start)
      .lte('date', end);

    // Previous period
    const prevStart = new Date(start);
    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const diff = new Date(end).getTime() - new Date(start).getTime();
    prevStart.setTime(prevEnd.getTime() - diff);

    const { data: businessPrev } = await supabase
      .from('business_reports')
      .select('*')
      .gte('date', prevStart.toISOString().split('T')[0])
      .lte('date', prevEnd.toISOString().split('T')[0]);

    const { data: adPrev } = await supabase
      .from('ad_reports')
      .select('*')
      .gte('date', prevStart.toISOString().split('T')[0])
      .lte('date', prevEnd.toISOString().split('T')[0]);

    const { data: profitPrev } = await supabase
      .from('profit_reports')
      .select('*')
      .gte('date', prevStart.toISOString().split('T')[0])
      .lte('date', prevEnd.toISOString().split('T')[0]);

    // Aggregate helpers
    const sum = (arr: any[] | null, field: string) => (arr || []).reduce((s, r) => s + (Number(r[field]) || 0), 0);

    // Current period aggregates
    const curRevenue = sum(businessCurrent, 'revenue');
    const curAdSpend = sum(adCurrent, 'spend');
    const curOrders = sum(businessCurrent, 'units_sold');
    const curSessions = sum(businessCurrent, 'sessions');
    const curConversionRate = curSessions > 0 ? curOrders / curSessions : 0;
    const curACOS = sum(adCurrent, 'ad_sales') > 0 ? curAdSpend / sum(adCurrent, 'ad_sales') : 0;
    const curROAS = curAdSpend > 0 ? sum(adCurrent, 'ad_sales') / curAdSpend : 0;

    const curProfitCost = sum(profitCurrent, 'product_cost');
    const curFBA = sum(profitCurrent, 'fba_fee');
    const curShipping = sum(profitCurrent, 'shipping_cost');
    const curStorage = sum(profitCurrent, 'storage_fee');
    const curRefund = sum(profitCurrent, 'refund_loss');
    const curOther = sum(profitCurrent, 'other_cost');
    const curProfit = calcProfit(curRevenue, curProfitCost, curFBA, curAdSpend, curShipping, curStorage, curRefund + curOther);

    // Previous period aggregates
    const prevRevenue = sum(businessPrev, 'revenue');
    const prevAdSpend = sum(adPrev, 'spend');
    const prevOrders = sum(businessPrev, 'units_sold');
    const prevProfitCost = sum(profitPrev, 'product_cost');
    const prevFBA = sum(profitPrev, 'fba_fee');
    const prevShipping = sum(profitPrev, 'shipping_cost');
    const prevStorage = sum(profitPrev, 'storage_fee');
    const prevRefund = sum(profitPrev, 'refund_loss');
    const prevOther = sum(profitPrev, 'other_cost');
    const prevProfit = calcProfit(prevRevenue, prevProfitCost, prevFBA, prevAdSpend, prevShipping, prevStorage, prevRefund + prevOther);

    // Daily trends
    const trendMap = new Map<string, any>();
    for (const row of businessCurrent || []) {
      const d = row.date;
      if (!trendMap.has(d)) trendMap.set(d, { date: d, revenue: 0, profit: 0, adSpend: 0, orders: 0, acos: 0, roas: 0 });
      const t = trendMap.get(d);
      t.revenue += Number(row.revenue) || 0;
      t.orders += Number(row.units_sold) || 0;
    }
    for (const row of adCurrent || []) {
      const d = row.date;
      if (!trendMap.has(d)) trendMap.set(d, { date: d, revenue: 0, profit: 0, adSpend: 0, orders: 0, acos: 0, roas: 0 });
      const t = trendMap.get(d);
      t.adSpend += Number(row.spend) || 0;
    }
    for (const row of profitCurrent || []) {
      const d = row.date;
      if (!trendMap.has(d)) trendMap.set(d, { date: d, revenue: 0, profit: 0, adSpend: 0, orders: 0, acos: 0, roas: 0 });
      const t = trendMap.get(d);
      const pCost = Number(row.product_cost) || 0;
      const fba = Number(row.fba_fee) || 0;
      const ship = Number(row.shipping_cost) || 0;
      const stor = Number(row.storage_fee) || 0;
      const ref = Number(row.refund_loss) || 0;
      const oth = Number(row.other_cost) || 0;
      const adS = (adCurrent || []).filter(a => a.date === d).reduce((s, a) => s + (Number(a.spend) || 0), 0);
      t.profit = calcProfit(t.revenue, pCost, fba, adS, ship, stor, ref + oth);
    }
    // Calculate daily ACOS & ROAS
    for (const [, t] of trendMap) {
      const dayAdSales = (adCurrent || []).filter(a => a.date === t.date).reduce((s, a) => s + (Number(a.ad_sales) || 0), 0);
      t.acos = dayAdSales > 0 ? t.adSpend / dayAdSales : 0;
      t.roas = t.adSpend > 0 ? dayAdSales / t.adSpend : 0;
    }

    const trends = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Top products
    const productMap = new Map<string, any>();
    const { data: products } = await supabase.from('products').select('id, name, asin');
    const productNames = new Map(products?.map(p => [p.id, { name: p.name, asin: p.asin }]) || []);

    for (const row of businessCurrent || []) {
      if (!productMap.has(row.product_id)) {
        productMap.set(row.product_id, { id: row.product_id, name: '', asin: '', revenue: 0, profit: 0 });
      }
      const p = productMap.get(row.product_id);
      p.revenue += Number(row.revenue) || 0;
      const info = productNames.get(row.product_id);
      if (info) { p.name = info.name; p.asin = info.asin; }
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Top operators — simplified: group by product owner
    const topOperators: any[] = []; // placeholder — extend for real operator ranking

    return NextResponse.json({
      current: {
        revenue: curRevenue,
        profit: curProfit,
        adSpend: curAdSpend,
        orders: curOrders,
        unitsSold: curOrders,
        sessions: curSessions,
        conversionRate: curConversionRate,
        acos: curACOS,
        roas: curROAS,
      },
      previous: {
        revenue: prevRevenue,
        profit: prevProfit,
        adSpend: prevAdSpend,
        orders: prevOrders,
      },
      trends,
      topProducts,
      topOperators: topOperators.length > 0 ? topOperators : topProducts.slice(0, 5).map(p => ({
        id: p.id,
        name: p.name,
        revenue: p.revenue,
        products: 1,
      })),
    });
  });
}
