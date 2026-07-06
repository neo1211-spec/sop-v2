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
          revenue: Number(row.revenue || row['销售额'] || 0),
          product_cost: Number(row.product_cost || row['产品成本'] || 0),
          shipping_cost: Number(row.shipping_cost || row['头程'] || row['shipping'] || 0),
          fba_fee: Number(row.fba_fee || row['FBA'] || row['fba费用'] || 0),
          ad_spend: Number(row.ad_spend || row['广告费'] || row['ad spend'] || 0),
          refund_loss: Number(row.refund_loss || row['退款'] || row['refund'] || 0),
          storage_fee: Number(row.storage_fee || row['仓储费'] || row['storage'] || 0),
          other_cost: Number(row.other_cost || row['其他费用'] || row['other'] || 0),
        };

        const { error } = await supabase.from('profit_reports').upsert(record, {
          onConflict: 'product_id,date',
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
