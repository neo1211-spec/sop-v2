import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard, getRegionFilter } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const marketplace = searchParams.get('marketplace') || '';
    const ownerId = searchParams.get('owner') || '';
    const status = searchParams.get('status') || '';

    const supabase = getServiceClient();

    let query = supabase.from('products').select('*, owner:owner_id(id, username)');
    // 运营严格只看自己的产品
    if (user.role === 'operator') {
      query = query.eq('owner_id', user.id);
    } else if (ownerId) {
      query = query.eq('owner_id', ownerId);
    }

    // Region-scoped filtering for non-super_admin
    if (user.role !== 'super_admin') {
      const sites = getRegionFilter(user);
      if (sites.length < 9) query = query.in('marketplace', sites);
    }

    // Auto-purge: hard-delete products in trash >15 days
    if (status === 'deleted') {
      const cutoff = new Date(Date.now() - 15 * 86400000).toISOString();
      await supabase.from('products').delete().lt('deleted_at', cutoff).not('deleted_at', 'is', null);
    }

    if (marketplace) query = query.eq('marketplace', marketplace);
    if (status) {
      if (status === 'deleted') query = query.not('deleted_at', 'is', null);
      else query = query.eq('status', status).is('deleted_at', null);
    } else {
      query = query.is('deleted_at', null);
    }
    if (search) query = query.or(`name.ilike.%${search}%,asin.ilike.%${search}%,spu.ilike.%${search}%`);

    const { data } = await query.order('created_at', { ascending: false });
    return NextResponse.json({ products: data || [] });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { name, asin, spu, brand, marketplace, owner_id } = await request.json();
    if (!name || !marketplace) return NextResponse.json({ error: '产品名称和站点为必填项' }, { status: 400 });

    const supabase = getServiceClient();
    // Template matching: try exact marketplace, then fallback to 'all', then any system template
    let tpl = await supabase.from('templates').select('id').eq('region', marketplace).eq('is_system_template', true).limit(1).maybeSingle();
    if (!tpl.data) tpl = await supabase.from('templates').select('id').eq('region', 'all').eq('is_system_template', true).limit(1).maybeSingle();
    if (!tpl.data) tpl = await supabase.from('templates').select('id').eq('is_system_template', true).limit(1).maybeSingle();

    const { data: product } = await supabase.from('products').insert({
      name, asin: asin || '', spu: spu || '', brand: brand || '', marketplace,
      owner_id: owner_id || user.id, template_id: tpl?.data?.id || null,
    }).select().single();

    await supabase.from('operation_logs').insert({
      user_id: user.id, username: user.username,
      product_id: product.id, product_name: name,
      action_type: 'product_create', details: `创建了产品「${name}」`,
    });

    return NextResponse.json({ product }, { status: 201 });
  });
}
