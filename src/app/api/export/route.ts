import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth';

// GET /api/export?product_id=xxx&format=csv — export checklist to CSV
export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get('product_id');
  if (!productId) return NextResponse.json({ error: 'Missing product_id' }, { status: 400 });

  const supabase = getServiceClient();

  // Fetch product + items + states + notes
  const { data: product } = await supabase.from('products').select('*').eq('id', productId).single();
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { data: tplItems } = await supabase.from('template_items').select('item_id').eq('template_id', product.template_id);
  const itemIds = (tplItems || []).map((t: any) => t.item_id);

  const { data: items } = await supabase.from('checklist_items').select('*').in('id', itemIds.length > 0 ? itemIds : ['-']).order('sort_order');

  const { data: states } = await supabase.from('checklist_state').select('*').eq('user_id', auth.user.id);
  const stateMap: Record<string, any> = {};
  (states || []).forEach((s: any) => { stateMap[s.item_id] = s; });

  // Build CSV
  const stageNames: Record<string, string> = { 'pre-launch': '上线前准备', 'initial-promotion': '初期推广' };
  const statusNames: Record<string, string> = { 'not-started': '未开始', 'in-progress': '进行中', 'completed': '已完成', 'blocked': '已阻塞', 'na': '不适用' };

  const BOM = '﻿';
  const headers = ['阶段', '分类', '检查项', '状态', '完成', '完成日期', '备注'];
  const rows = (items || []).map((item: any) => {
    const state = stateMap[item.id] || {};
    return [
      stageNames[item.stage] || item.stage,
      item.category,
      `"${(item.action || '').replace(/"/g, '""')}"`,
      statusNames[state.status] || '未开始',
      state.completed ? '是' : '否',
      state.completion_date || '',
      `"${(state.notes || '').replace(/"/g, '""')}"`,
    ].join(',');
  });

  const csv = BOM + [headers.join(','), ...rows].join('\n');
  const filename = `${product.name}_自检报告_${new Date().toISOString().split('T')[0]}.csv`;

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
    },
  });
}
