import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';
import { parseSheetData } from '@/lib/excel-parser';

async function parseExcel(buffer: ArrayBuffer): Promise<unknown[][]> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null }) as unknown[][];
}

export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

    try {
      const buffer = await file.arrayBuffer();
      const rawData = await parseExcel(buffer);
      const { headers, rows, errors } = parseSheetData(rawData);

      if (rows.length === 0) {
        return NextResponse.json({ error: 'No valid data rows found', errors }, { status: 400 });
      }

      const supabase = getServiceClient();
      const { data: products } = await supabase.from('products').select('id, name, asin, sku');
      const productMap = new Map<string, string>();
      for (const p of products || []) {
        if (p.asin) productMap.set(p.asin.toUpperCase(), p.id);
        if (p.sku) productMap.set(p.sku.toUpperCase(), p.id);
        productMap.set(p.name.toUpperCase(), p.id);
      }

      let imported = 0;
      const errs: string[] = [...errors];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 2;

        const asin = String(row.asin || row.ASIN || '').toUpperCase();
        const sku = String(row.sku || row.SKU || '').toUpperCase();
        const name = String(row.product_name || row.name || '').toUpperCase();
        const productId = productMap.get(asin) || productMap.get(sku) || productMap.get(name);

        if (!productId) {
          errs.push(`行 ${rowNum}: 无法匹配产品`);
          continue;
        }

        const dateVal = row.date || row['日期'];
        if (!dateVal) { errs.push(`行 ${rowNum}: 缺少日期`); continue; }

        let dateStr = dateVal instanceof Date ? dateVal.toISOString().split('T')[0] : String(dateVal);

        const record: any = {
          product_id: productId,
          date: dateStr,
          campaign_name: String(row.campaign_name || row['广告活动'] || row['campaign'] || 'Default'),
          campaign_type: String(row.campaign_type || row['广告类型'] || row['type'] || 'sp'),
          spend: Number(row.spend || row['花费'] || 0),
          ad_sales: Number(row.ad_sales || row['广告销售额'] || 0),
          cpc: Number(row.cpc || row['CPC'] || 0),
          ctr: Number(row.ctr || row['CTR'] || 0),
          acos: Number(row.acos || row['ACOS'] || 0),
          roas: Number(row.roas || row['ROAS'] || 0),
          orders: Number(row.orders || row['订单'] || 0),
          impressions: Number(row.impressions || row['展示'] || 0),
          clicks: Number(row.clicks || row['点击'] || 0),
        };

        const { error } = await supabase.from('ad_reports').upsert(record, {
          onConflict: 'product_id,date,campaign_name',
        });

        if (error) errs.push(`行 ${rowNum}: ${error.message}`);
        else imported++;
      }

      return NextResponse.json({ imported, preview: rows.slice(0, 20), errors: errs });
    } catch (err: any) {
      return NextResponse.json({ error: `解析失败: ${err.message}` }, { status: 500 });
    }
  });
}
