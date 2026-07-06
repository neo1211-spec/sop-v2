import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const pid = new URL(request.url).searchParams.get('product_id');
    if (!pid) return NextResponse.json({ error: 'Missing product_id' }, { status: 400 });
    const { data } = await getServiceClient().from('vine_stats').select('*').eq('product_id', pid).order('site');
    return NextResponse.json({ items: data || [] });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const body = await request.json();
    const { product_id, site, vine_quantity, vine_fee_local, local_currency, custom_vine_fee_rmb, exchange_rate } = body;
    if (!product_id || !site) return NextResponse.json({ error: 'Missing product_id or site' }, { status: 400 });

    const supabase = getServiceClient();
    const { data } = await supabase.from('vine_stats').upsert({
      product_id, site,
      vine_quantity: vine_quantity || 0,
      vine_fee_local: vine_fee_local || 0,
      local_currency: local_currency || 'USD',
      custom_vine_fee_rmb: custom_vine_fee_rmb || 0,
      exchange_rate: exchange_rate || 7.0,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'product_id,site' }).select().single();

    return NextResponse.json({ item: data }, { status: 201 });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const { id, ...updates } = await request.json();
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    updates.updated_at = new Date().toISOString();
    const { data } = await getServiceClient().from('vine_stats').update(updates).eq('id', id).select().single();
    return NextResponse.json({ item: data });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    await getServiceClient().from('vine_stats').delete().eq('id', id);
    return NextResponse.json({ success: true });
  });
}
