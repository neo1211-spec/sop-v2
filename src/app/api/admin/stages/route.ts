import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

export async function GET() {
  return guard(await requireAdmin(), async () => {
    const { data } = await getServiceClient()
      .from('project_stages')
      .select('*')
      .order('sort_order');
    return NextResponse.json({ stages: data || [] });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { name, mode, icon, color, key } = await request.json();
    if (!name) return NextResponse.json({ error: 'Missing name' }, { status: 400 });
    const supabase = getServiceClient();
    const stageKey = key || name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    const { data } = await supabase.from('project_stages').insert({
      key: stageKey,
      name,
      mode: mode || 'single',
      icon: icon || '⏳',
      color: color || '#6b7280',
      sort_order: 999,
    }).select().single();
    return NextResponse.json({ stage: data }, { status: 201 });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { id, name, mode, icon, color, enabled } = await request.json();
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (name !== undefined) updates.name = name;
    if (mode !== undefined) updates.mode = mode;
    if (icon !== undefined) updates.icon = icon;
    if (color !== undefined) updates.color = color;
    if (enabled !== undefined) updates.enabled = enabled;
    await getServiceClient().from('project_stages').update(updates).eq('id', id);
    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    // Soft delete
    await getServiceClient().from('project_stages').update({ enabled: false, updated_at: new Date().toISOString() }).eq('id', id);
    return NextResponse.json({ success: true });
  });
}
