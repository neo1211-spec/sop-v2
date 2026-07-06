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

    let adQuery = supabase.from('ad_reports').select('*').gte('date', start).lte('date', end);
    if (productId) adQuery = adQuery.eq('product_id', productId);

    const { data: adData } = await adQuery;
    const rows = adData || [];

    // Aggregate summary
    const totalSpend = rows.reduce((s, r) => s + (Number(r.spend) || 0), 0);
    const totalAdSales = rows.reduce((s, r) => s + (Number(r.ad_sales) || 0), 0);
    const totalOrders = rows.reduce((s, r) => s + (Number(r.orders) || 0), 0);
    const totalImpressions = rows.reduce((s, r) => s + (Number(r.impressions) || 0), 0);
    const totalClicks = rows.reduce((s, r) => s + (Number(r.clicks) || 0), 0);
    const acos = totalAdSales > 0 ? totalSpend / totalAdSales : 0;
    const roas = totalSpend > 0 ? totalAdSales / totalSpend : 0;
    const avgCPC = totalClicks > 0 ? totalSpend / totalClicks : 0;
    const avgCTR = totalImpressions > 0 ? totalClicks / totalImpressions : 0;

    // TACOS: need total revenue from business_reports
    const { data: bizData } = await supabase.from('business_reports').select('revenue').gte('date', start).lte('date', end);
    const totalRevenue = (bizData || []).reduce((s, r) => s + (Number(r.revenue) || 0), 0);
    const tacos = totalRevenue > 0 ? totalSpend / totalRevenue : 0;

    // Daily trends
    const trendMap = new Map<string, any>();
    for (const row of rows) {
      const d = row.date;
      if (!trendMap.has(d)) trendMap.set(d, { date: d, spend: 0, ad_sales: 0, acos: 0, roas: 0 });
      const t = trendMap.get(d);
      t.spend += Number(row.spend) || 0;
      t.ad_sales += Number(row.ad_sales) || 0;
    }
    for (const [, t] of trendMap) {
      t.acos = t.ad_sales > 0 ? t.spend / t.ad_sales : 0;
      t.roas = t.spend > 0 ? t.ad_sales / t.spend : 0;
    }
    const trends = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Campaign breakdown
    const campaignMap = new Map<string, any>();
    for (const row of rows) {
      const name = row.campaign_name || 'Unknown';
      if (!campaignMap.has(name)) campaignMap.set(name, { campaign_name: name, spend: 0, ad_sales: 0, orders: 0 });
      const c = campaignMap.get(name);
      c.spend += Number(row.spend) || 0;
      c.ad_sales += Number(row.ad_sales) || 0;
      c.orders += Number(row.orders) || 0;
    }
    for (const [, c] of campaignMap) {
      c.acos = c.ad_sales > 0 ? c.spend / c.ad_sales : 0;
      c.roas = c.spend > 0 ? c.ad_sales / c.spend : 0;
    }
    const campaignBreakdown = Array.from(campaignMap.values()).sort((a: any, b: any) => b.spend - a.spend);

    // Product breakdown
    const { data: products } = await supabase.from('products').select('id, name');
    const productNames = new Map(products?.map(p => [p.id, p.name]) || []);
    const productMap = new Map<string, any>();
    for (const row of rows) {
      const pid = row.product_id;
      if (!productMap.has(pid)) productMap.set(pid, { product_id: pid, product_name: productNames.get(pid) || pid, spend: 0, ad_sales: 0 });
      const p = productMap.get(pid);
      p.spend += Number(row.spend) || 0;
      p.ad_sales += Number(row.ad_sales) || 0;
    }
    for (const [, p] of productMap) {
      p.acos = p.ad_sales > 0 ? p.spend / p.ad_sales : 0;
      p.roas = p.spend > 0 ? p.ad_sales / p.spend : 0;
    }
    const productBreakdown = Array.from(productMap.values()).sort((a: any, b: any) => b.spend - a.spend);

    return NextResponse.json({
      summary: { totalSpend, totalAdSales, avgCPC, avgCTR, acos, tacos, roas, totalOrders, totalImpressions, totalClicks },
      trends,
      campaignBreakdown,
      productBreakdown,
    });
  });
}
