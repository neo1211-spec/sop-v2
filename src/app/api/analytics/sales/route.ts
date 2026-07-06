import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start') || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const end = searchParams.get('end') || new Date().toISOString().split('T')[0];
    const productId = searchParams.get('product_id');
    const granularity = (searchParams.get('granularity') || 'day') as 'day' | 'week' | 'month';

    const supabase = getServiceClient();

    // Build query — join with products for name
    let query = supabase
      .from('business_reports')
      .select('product_id, date, units_sold, revenue, sessions, conversion_rate, buy_box_pct, product:products!inner(id, name, asin, owner_id)')
      .gte('date', start)
      .lte('date', end)
      .order('date', { ascending: true });

    if (productId) {
      query = query.eq('product_id', productId);
    }

    // Operator role: restrict to own products
    if (user.role === 'operator') {
      // We apply the filter post-query for safety — but also pre-filter for performance
      // Since we need the product owner, we'll filter after fetching by checking owner_id
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Operator: filter to owned products only
    const filteredData = (data || []).filter((row: any) => {
      if (user.role === 'operator') {
        return row.product?.owner_id === user.id;
      }
      return true;
    });

    // Aggregate by granularity
    const grouped = new Map<string, {
      date: string;
      revenue: number;
      units_sold: number;
      sessions: number;
      conversion_rate_sum: number;
      buy_box_pct_sum: number;
      count: number;
    }>();

    for (const row of filteredData) {
      const d = new Date(row.date);
      let key: string;
      switch (granularity) {
        case 'week': {
          const startOfYear = new Date(d.getFullYear(), 0, 1);
          const weekNum = Math.ceil(
            ((d.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
          );
          key = `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
          break;
        }
        case 'month':
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          break;
        case 'day':
        default:
          key = row.date;
          break;
      }

      if (!grouped.has(key)) {
        grouped.set(key, {
          date: key,
          revenue: 0,
          units_sold: 0,
          sessions: 0,
          conversion_rate_sum: 0,
          buy_box_pct_sum: 0,
          count: 0,
        });
      }

      const g = grouped.get(key)!;
      g.revenue += Number(row.revenue) || 0;
      g.units_sold += Number(row.units_sold) || 0;
      g.sessions += Number(row.sessions) || 0;
      g.conversion_rate_sum += Number(row.conversion_rate) || 0;
      g.buy_box_pct_sum += Number(row.buy_box_pct) || 0;
      g.count += 1;
    }

    // Build trend array with calculated metrics
    const trends = Array.from(grouped.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((g) => ({
        date: g.date,
        revenue: Math.round(g.revenue * 100) / 100,
        units_sold: g.units_sold,
        sessions: g.sessions,
        conversion_rate: g.count > 0 ? Math.round((g.conversion_rate_sum / g.count) * 10000) / 10000 : 0,
        buy_box_pct: g.count > 0 ? Math.round((g.buy_box_pct_sum / g.count) * 10000) / 10000 : 0,
        asp: g.units_sold > 0 ? Math.round((g.revenue / g.units_sold) * 100) / 100 : 0,
      }));

    // Summary totals
    const totalRevenue = filteredData.reduce((s: number, r: any) => s + (Number(r.revenue) || 0), 0);
    const totalUnits = filteredData.reduce((s: number, r: any) => s + (Number(r.units_sold) || 0), 0);
    const totalSessions = filteredData.reduce((s: number, r: any) => s + (Number(r.sessions) || 0), 0);
    const avgConversionRate = totalSessions > 0
      ? Math.round((totalUnits / totalSessions) * 10000) / 10000
      : 0;
    const avgBuyBoxPct = filteredData.length > 0
      ? Math.round((filteredData.reduce((s: number, r: any) => s + (Number(r.buy_box_pct) || 0), 0) / filteredData.length) * 10000) / 10000
      : 0;
    const asp = totalUnits > 0
      ? Math.round((totalRevenue / totalUnits) * 100) / 100
      : 0;

    // Product-level breakdown (if no product_id filter)
    const productBreakdown: any[] = [];
    if (!productId) {
      const productMap = new Map<string, { product_id: string; name: string; asin: string; revenue: number; units_sold: number; sessions: number }>();
      for (const row of filteredData) {
        const pid = row.product_id;
        if (!productMap.has(pid)) {
          const p: any = Array.isArray(row.product) ? row.product[0] : row.product;
          productMap.set(pid, {
            product_id: pid,
            name: p?.name || pid,
            asin: p?.asin || '',
            revenue: 0,
            units_sold: 0,
            sessions: 0,
          });
        }
        const pm = productMap.get(pid)!;
        pm.revenue += Number(row.revenue) || 0;
        pm.units_sold += Number(row.units_sold) || 0;
        pm.sessions += Number(row.sessions) || 0;
      }
      for (const [, v] of productMap) {
        productBreakdown.push({
          ...v,
          revenue: Math.round(v.revenue * 100) / 100,
          revenue_share: totalRevenue > 0 ? Math.round((v.revenue / totalRevenue) * 10000) / 10000 : 0,
          asp: v.units_sold > 0 ? Math.round((v.revenue / v.units_sold) * 100) / 100 : 0,
        });
      }
      productBreakdown.sort((a, b) => b.revenue - a.revenue);
    }

    return NextResponse.json({
      summary: {
        total_revenue: Math.round(totalRevenue * 100) / 100,
        total_units_sold: totalUnits,
        total_sessions: totalSessions,
        avg_conversion_rate: avgConversionRate,
        avg_buy_box_pct: avgBuyBoxPct,
        asp,
        days_in_range: filteredData.length > 0
          ? Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1
          : 0,
      },
      trends,
      product_breakdown: productBreakdown,
    });
  });
}
