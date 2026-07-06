import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';
import { parseSheetData } from '@/lib/excel-parser';

// Dynamic import for xlsx (only on server)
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

      // Get all products for matching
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

        // Find product by ASIN/SKU/name
        const asin = String(row.asin || row.ASIN || '').toUpperCase();
        const sku = String(row.sku || row.SKU || '').toUpperCase();
        const name = String(row.product_name || row.name || '').toUpperCase();
        const productId = productMap.get(asin) || productMap.get(sku) || productMap.get(name);

        if (!productId) {
          errs.push(`行 ${rowNum}: 无法匹配产品 (ASIN: ${asin}, SKU: ${sku})`);
          continue;
        }

        const dateVal = row.date || row['日期'];
        if (!dateVal) {
          errs.push(`行 ${rowNum}: 缺少日期`);
          continue;
        }

        let dateStr: string;
        if (dateVal instanceof Date) {
          dateStr = dateVal.toISOString().split('T')[0];
        } else {
          dateStr = String(dateVal);
        }

        const record: any = {
          product_id: productId,
          date: dateStr,
          units_sold: Number(row.units_sold || row.unitsSold || row['销量'] || 0),
          revenue: Number(row.revenue || row['销售额'] || 0),
          sessions: Number(row.sessions || row['会话'] || row['Sessions'] || 0),
          conversion_rate: Number(row.conversion_rate || row.conversionRate || row['转化率'] || 0),
          buy_box_pct: Number(row.buy_box_pct || row.buyBoxPct || row['buy_box'] || 0),
        };

        const { error } = await supabase.from('business_reports').upsert(record, {
          onConflict: 'product_id,date',
        });

        if (error) {
          errs.push(`行 ${rowNum}: ${error.message}`);
        } else {
          imported++;
        }
      }

      return NextResponse.json({
        imported,
        preview: rows.slice(0, 20),
        errors: errs,
      });
    } catch (err: any) {
      console.error('Upload error:', err);
      return NextResponse.json({ error: `解析失败: ${err.message}` }, { status: 500 });
    }
  });
}
