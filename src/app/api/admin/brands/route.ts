import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, requireAdmin, guard } from '@/lib/auth';

// GET — all authenticated users can read brands (for dropdown)
export async function GET() {
  return guard(await requireAuth(), async () => {
    const { data } = await getServiceClient().from('brands').select('*').order('name');
    return NextResponse.json({ brands: data || [] });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { name, marketplace } = await request.json();
    if (!name?.trim()) return NextResponse.json({ error: '品牌名必填' }, { status: 400 });
    const { data, error } = await getServiceClient().from('brands').insert({ name: name.trim(), marketplace: marketplace || 'all' }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ brand: data }, { status: 201 });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { id, name, marketplace } = await request.json();
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    const updates: any = { updated_at: new Date().toISOString() };
    if (name) updates.name = name;
    if (marketplace !== undefined) updates.marketplace = marketplace;
    await getServiceClient().from('brands').update(updates).eq('id', id);
    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    await getServiceClient().from('brands').delete().eq('id', id);
    return NextResponse.json({ success: true });
  });
}
