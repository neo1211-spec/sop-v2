import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

// Auto-calculation engine
function calc(record: Record<string, number>): Record<string, number> {
  const r: Record<string, number> = {};
  // 促销后售价 = 售价 * (1 - 促销折让)
  r.promo_price = +(record.selling_price * (1 - (record.promotion_discount || 0))).toFixed(2);
  // 利润 = 促销后售价 - 成本 - 头程 - FBA费 - 佣金
  r.profit = +(r.promo_price - (record.cost_usd || 0) - (record.shipping_cost || 0) - (record.fba_fee || 0) - (record.commission_usd || 0)).toFixed(2);
  // 利润率 = 利润 / 促销后售价
  r.profit_margin = r.promo_price > 0 ? +((r.profit / r.promo_price) * 100).toFixed(2) : 0;
  // break_even = 成本 + 头程 + FBA费 + 佣金
  r.break_even = +((record.cost_usd || 0) + (record.shipping_cost || 0) + (record.fba_fee || 0) + (record.commission_usd || 0)).toFixed(2);
  // CPA = CPC / 广告转化率
  const conv = (record.ad_conversion_rate || 0.01);
  r.cpa = conv > 0 ? +(record.cpc / conv).toFixed(4) : 0;
  // 预估日销 = 预估月销 / 30
  r.est_daily_sales = +((record.est_monthly_sales || 0) / 30).toFixed(1);
  // 预估每日广告花费 = 预估日销 * 广告订单占比 * CPA
  r.est_daily_ad_spend = +(r.est_daily_sales * (record.ad_order_share || 0) * r.cpa).toFixed(2);
  // 预估月毛利 = 利润 * 预估月销 * (1 - 退货率) - 每月BD+Coupon费
  const gross = r.profit * (record.est_monthly_sales || 0) * (1 - (record.return_rate || 0));
  r.est_monthly_profit = +(gross - (record.monthly_bd_coupon_fee || 0)).toFixed(2);
  return r;
}

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const pid = new URL(request.url).searchParams.get('product_id');
    const supabase = getServiceClient();
    if (pid) {
      const { data } = await supabase.from('profit_calc').select('*, product:product_id(id,name,marketplace)').eq('product_id', pid).maybeSingle();
      return NextResponse.json({ profit: data || null });
    }
    const { data } = await supabase.from('profit_calc').select('*, product:product_id(id,name,marketplace)').order('updated_at', { ascending: false });
    return NextResponse.json({ profits: data || [] });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const body = await request.json();
    const { product_id } = body;
    if (!product_id) return NextResponse.json({ error: 'Missing product_id' }, { status: 400 });

    const supabase = getServiceClient();
    const calculated = calc(body);
    const merged = { ...body, ...calculated, updated_at: new Date().toISOString() };

    const { data } = await supabase.from('profit_calc').upsert(merged, { onConflict: 'product_id' }).select('*, product:product_id(id,name,marketplace)').single();
    return NextResponse.json({ profit: data });
  });
}
