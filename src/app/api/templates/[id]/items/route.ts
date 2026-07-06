import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

// GET — template items
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return guard(await requireAdmin(), async () => {
    const { id } = await params;
    const supabase = getServiceClient();
    const { data: tpl } = await supabase.from('templates').select('*').eq('id', id).single();
    if (!tpl) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // All checklist items for this template's region
    const { data: allItems } = await supabase.from('checklist_items').select('*').in('region', ['all', tpl.region]).order('sort_order');
    const { data: tplItems } = await supabase.from('template_items').select('item_id').eq('template_id', id);
    const selectedIds = new Set((tplItems || []).map((t: any) => t.item_id));

    return NextResponse.json({
      template: tpl,
      items: (allItems || []).map((item: any) => ({ ...item, selected: selectedIds.has(item.id) })),
    });
  });
}

// PUT — set template items (batch replace)
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return guard(await requireAdmin(), async () => {
    const { id } = await params;
    const { itemIds } = await request.json();
    if (!Array.isArray(itemIds)) return NextResponse.json({ error: 'Invalid itemIds' }, { status: 400 });

    const supabase = getServiceClient();
    // Delete existing
    await supabase.from('template_items').delete().eq('template_id', id);
    // Insert new
    if (itemIds.length > 0) {
      await supabase.from('template_items').insert(itemIds.map((itemId: string) => ({ template_id: id, item_id: itemId })));
    }

    return NextResponse.json({ success: true, count: itemIds.length });
  });
}
