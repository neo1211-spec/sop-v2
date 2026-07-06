import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';
import { analyzeWithAI, AnalysisData } from '@/lib/openai';

export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const end = new Date();
    const start = new Date(Date.now() - 30 * 86400000);
    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];
    const prevStart = new Date(start.getTime() - 30 * 86400000).toISOString().split('T')[0];

    const supabase = getServiceClient();

    // Current 30 days
    const { data: bizCur } = await supabase.from('business_reports').select('*').gte('date', startStr).lte('date', endStr);
    const { data: adCur } = await supabase.from('ad_reports').select('*').gte('date', startStr).lte('date', endStr);
    const { data: profitCur } = await supabase.from('profit_reports').select('*').gte('date', startStr).lte('date', endStr);

    // Previous 30 days
    const { data: bizPrev } = await supabase.from('business_reports').select('*').gte('date', prevStart).lt('date', startStr);
    const { data: adPrev } = await supabase.from('ad_reports').select('*').gte('date', prevStart).lt('date', startStr);
    const { data: profitPrev } = await supabase.from('profit_reports').select('*').gte('date', prevStart).lt('date', startStr);

    const sum = (arr: any[] | null, f: string) => (arr || []).reduce((s, r) => s + (Number(r[f]) || 0), 0);

    const curRevenue = sum(bizCur, 'revenue');
    const curAdSpend = sum(adCur, 'spend');
    const curAdSales = sum(adCur, 'ad_sales');
    const curOrders = sum(bizCur, 'units_sold');
    const curSessions = sum(bizCur, 'sessions');
    const curACOS = curAdSales > 0 ? curAdSpend / curAdSales : 0;
    const curTACOS = curRevenue > 0 ? curAdSpend / curRevenue : 0;

    const prevRevenue = sum(bizPrev, 'revenue');
    const prevACOS = sum(adPrev, 'ad_sales') > 0 ? sum(adPrev, 'spend') / sum(adPrev, 'ad_sales') : 0;

    // Profit calculation
    const curProfitCost = sum(profitCur, 'product_cost');
    const curFBA = sum(profitCur, 'fba_fee');
    const curShipping = sum(profitCur, 'shipping_cost');
    const curStorage = sum(profitCur, 'storage_fee');
    const curRefund = sum(profitCur, 'refund_loss');
    const curOther = sum(profitCur, 'other_cost');
    const curProfit = curRevenue - curProfitCost - curFBA - curAdSpend - curShipping - curStorage - curRefund - curOther;

    const prevProfitCost = sum(profitPrev, 'product_cost');
    const prevFBA = sum(profitPrev, 'fba_fee');
    const prevShipping = sum(profitPrev, 'shipping_cost');
    const prevStorage = sum(profitPrev, 'storage_fee');
    const prevRefund = sum(profitPrev, 'refund_loss');
    const prevOther = sum(profitPrev, 'other_cost');
    const prevProfit = prevRevenue - prevProfitCost - prevFBA - sum(adPrev, 'spend') - prevShipping - prevStorage - prevRefund - prevOther;

    // Top products
    const { data: products } = await supabase.from('products').select('id, name');
    const productNames = new Map(products?.map(p => [p.id, p.name]) || []);

    const productMap = new Map<string, { name: string; revenue: number; profit: number }>();
    for (const row of bizCur || []) {
      const pid = row.product_id;
      if (!productMap.has(pid)) productMap.set(pid, { name: productNames.get(pid) || pid, revenue: 0, profit: 0 });
      const p = productMap.get(pid)!;
      p.revenue += Number(row.revenue) || 0;
    }
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    const analysisData: AnalysisData = {
      productName: 'All Products',
      asin: '-',
      currentRevenue: curRevenue,
      previousRevenue: prevRevenue,
      currentProfit: curProfit,
      previousProfit: prevProfit,
      currentACOS: curACOS,
      previousACOS: prevACOS,
      currentTACOS: curTACOS,
      currentUnits: curOrders,
      previousUnits: sum(bizPrev, 'units_sold'),
      currentSessions: curSessions,
      currentConversionRate: curSessions > 0 ? curOrders / curSessions : 0,
      topProducts,
    };

    const result = await analyzeWithAI(analysisData);

    return NextResponse.json(result);
  });
}
