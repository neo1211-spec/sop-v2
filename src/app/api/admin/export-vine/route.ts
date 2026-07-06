import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

const SITE_LABELS: Record<string, string> = {
  US: '美国', UK: '英国', DE: '德国', FR: '法国', IT: '意大利', ES: '西班牙', JP: '日本', CA: '加拿大', AU: '澳洲',
};

export async function GET() {
  return guard(await requireAdmin(), async () => {
    const supabase = getServiceClient();

    // Fetch all vine_stats joined with product name + asin
    const { data: rows } = await supabase
      .from('vine_stats')
      .select('*, product:product_id(name, asin)')
      .order('site');

    const items = (rows || []).map((r: any) => ({
      productName: r.product?.name || '未知产品',
      asin: r.product?.asin || '',
      site: SITE_LABELS[r.site] || r.site,
      vineQty: r.vine_quantity || 0,
      vineFeeLocal: Number(r.vine_fee_local || 0),
      currency: r.local_currency || 'USD',
      customFeeRmb: Number(r.custom_vine_fee_rmb || 0),
      exchangeRate: Number(r.exchange_rate || 7),
      totalRmb: Number(r.vine_fee_local || 0) * Number(r.exchange_rate || 7) + Number(r.custom_vine_fee_rmb || 0),
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString().split('T')[0] : '',
    }));

    // Calculate totals
    const totalQty = items.reduce((s, i) => s + i.vineQty, 0);
    const totalCustom = items.reduce((s, i) => s + i.customFeeRmb, 0);
    const totalRmb = items.reduce((s, i) => s + i.totalRmb, 0);

    // Build CSV with BOM
    const bom = '﻿';
    const header = '产品名称,ASIN,所属站点,Vine计划数量,后台Vine总费用(当地货币),币种,定制Vine费用(人民币),折合总费用(人民币),更新时间\n';
    let csv = bom + header;

    for (const item of items) {
      csv += `"${item.productName}","${item.asin}","${item.site}",${item.vineQty},${item.vineFeeLocal.toFixed(2)},${item.currency},${item.customFeeRmb.toFixed(2)},${item.totalRmb.toFixed(2)},${item.updatedAt}\n`;
    }

    // Summary row
    csv += `"合计","","-",${totalQty},-,-,${totalCustom.toFixed(2)},${totalRmb.toFixed(2)},\n`;

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="vine-export-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  });
}
