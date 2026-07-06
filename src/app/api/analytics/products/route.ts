import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start') || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const end = searchParams.get('end') || new Date().toISOString().split('T')[0];
    const sort = searchParams.get('sort') || 'revenue';
    const limit = parseInt(searchParams.get('limit') || '20');

    const supabase = getServiceClient();

    // Fetch data
    const { data: bizData } = await supabase.from('business_reports').select('product_id, revenue, units_sold').gte('date', start).lte('date', end);
    const { data: adData } = await supabase.from('ad_reports').select('product_id, spend, ad_sales').gte('date', start).lte('date', end);
    const { data: profitData } = await supabase.from('profit_reports').select('product_id, revenue, product_cost, fba_fee, ad_spend, shipping_cost, storage_fee, refund_loss, other_cost').gte('date', start).lte('date', end);
    const { data: products } = await supabase.from('products').select('id, name, asin, sku, brand, owner:owner_id(id, username)');

    const productNames = new Map(products?.map((p: any) => {
      const ownerData = Array.isArray(p.owner) ? p.owner[0] : p.owner;
      return [p.id, { name: p.name, asin: p.asin, sku: p.sku, brand: p.brand, owner: ownerData?.username || '-' }];
    }) || []);

    // Aggregate by product
    const productMap = new Map<string, any>();
    for (const row of bizData || []) {
      const pid = row.product_id;
      if (!productMap.has(pid)) {
        productMap.set(pid, { product_id: pid, revenue: 0, units_sold: 0, ad_spend: 0, ad_sales: 0, product_cost: 0, fba_fee: 0, shipping_cost: 0, storage_fee: 0, refund_loss: 0, other_cost: 0 });
      }
      const p = productMap.get(pid);
      p.revenue += Number(row.revenue) || 0;
      p.units_sold += Number(row.units_sold) || 0;
    }

    for (const row of adData || []) {
      const pid = row.product_id;
      if (!productMap.has(pid)) continue;
      const p = productMap.get(pid);
      p.ad_spend += Number(row.spend) || 0;
      p.ad_sales += Number(row.ad_sales) || 0;
    }

    for (const row of profitData || []) {
      const pid = row.product_id;
      if (!productMap.has(pid)) continue;
      const p = productMap.get(pid);
      p.product_cost += Number(row.product_cost) || 0;
      p.fba_fee += Number(row.fba_fee) || 0;
      p.shipping_cost += Number(row.shipping_cost) || 0;
      p.storage_fee += Number(row.storage_fee) || 0;
      p.refund_loss += Number(row.refund_loss) || 0;
      p.other_cost += Number(row.other_cost) || 0;
    }

    // Calculate derived metrics
    const ranked: any[] = [];
    for (const [, p] of productMap) {
      const info = productNames.get(p.product_id) || { name: p.product_id, asin: '', sku: '', brand: '', owner: '-' };
      const totalCost = p.product_cost + p.fba_fee + p.ad_spend + p.shipping_cost + p.storage_fee + p.refund_loss + p.other_cost;
      const profit = p.revenue - totalCost;
      const acos = p.ad_sales > 0 ? p.ad_spend / p.ad_sales : 0;
      const roas = p.ad_spend > 0 ? p.ad_sales / p.ad_spend : 0;
      const profitMargin = p.revenue > 0 ? profit / p.revenue : 0;

      ranked.push({
        product_id: p.product_id,
        name: info.name,
        asin: info.asin,
        sku: info.sku,
        brand: info.brand,
        owner: info.owner,
        revenue: Math.round(p.revenue * 100) / 100,
        profit: Math.round(profit * 100) / 100,
        units_sold: p.units_sold,
        ad_spend: Math.round(p.ad_spend * 100) / 100,
        ad_sales: Math.round(p.ad_sales * 100) / 100,
        acos: Math.round(acos * 10000) / 10000,
        roas: Math.round(roas * 100) / 100,
        profit_margin: Math.round(profitMargin * 10000) / 10000,
      });
    }

    // Sort
    switch (sort) {
      case 'profit': ranked.sort((a, b) => b.profit - a.profit); break;
      case 'acos': ranked.sort((a, b) => a.acos - b.acos); break;
      case 'roas': ranked.sort((a, b) => b.roas - a.roas); break;
      case 'units': ranked.sort((a, b) => b.units_sold - a.units_sold); break;
      default: ranked.sort((a, b) => b.revenue - a.revenue);
    }

    return NextResponse.json({
      products: ranked.slice(0, limit),
      total_products: ranked.length,
      best_performers: [...ranked].sort((a, b) => a.acos - b.acos).slice(0, 5),
      worst_performers: [...ranked].sort((a, b) => b.acos - a.acos).reverse().slice(0, 5),
    });
  });
}
