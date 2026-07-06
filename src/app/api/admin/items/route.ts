import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAdmin(), async (user) => {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region'), stage = searchParams.get('stage'), search = searchParams.get('search');

    // Region group → country codes mapping (includes legacy values for old data)
    const REGION_MAP: Record<string, string[]> = {
      na: ['us','ca','na'], eu: ['uk','de','fr','it','es','eu'], jp: ['jp'], au: ['au'],
    };

    const supabase = getServiceClient();
    let q = supabase.from('checklist_items').select('*').order('sort_order');

    // Region-scoped admin: 始终强制过滤，防止通过参数绕过
    const scope = (user as any).region_scope || 'all';
    if (scope !== 'all') {
      const scopeCodes = REGION_MAP[scope] || [scope];
      if (region) {
        // 检查请求的 region 是否在 scope 内，不在则忽略
        const requestedCodes = REGION_MAP[region] || [region];
        const allowed = requestedCodes.filter((c: string) => scopeCodes.includes(c));
        if (allowed.length > 0) {
          q = q.in('region', ['all', ...allowed]);
        } else {
          // 请求的 region 不在 scope 内，回退到 scope 过滤
          q = q.in('region', ['all', ...scopeCodes]);
        }
      } else {
        q = q.in('region', ['all', ...scopeCodes]);
      }
    } else if (region) {
      const codes = REGION_MAP[region] || [region];
      q = q.in('region', ['all', ...codes]);
    }

    if (stage) q = q.eq('stage', stage);
    if (search) q = q.or(`action.ilike.%${search}%,category.ilike.%${search}%`);
    const { data } = await q;
    return NextResponse.json({ items: data });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { stage, module, category, region, sort_order, action, tooltip } = await request.json();
    if (!stage || !module || !category || !region || !action) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    // Map region group to first country code for DB storage
    const REGION_GROUP: Record<string, string> = { na: 'us', eu: 'uk', jp: 'jp', au: 'au' };
    const dbRegion = REGION_GROUP[region] || region;
    const supabase = getServiceClient();
    const { data: item } = await supabase.from('checklist_items').insert({ stage, module, category, region: dbRegion, sort_order: sort_order || 0, action, tooltip: tooltip || '' }).select().single();
    if (!item) return NextResponse.json({ error: 'Failed' }, { status: 500 });

    // Auto-link new item to matching templates
    const { data: templates } = await supabase.from('templates').select('id, region').eq('is_system_template', true);
    if (templates) {
      const links = templates
        .filter((t: any) => t.region === dbRegion || dbRegion === 'all' || t.region === 'all')
        .map((t: any) => ({ template_id: t.id, item_id: item.id }));
      if (links.length > 0) {
        await supabase.from('template_items').upsert(links, { onConflict: 'template_id,item_id' });
      }
    }

    return NextResponse.json({ item }, { status: 201 });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { id, ...updates } = await request.json();
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    // Map region group to country code
    const REGION_GROUP: Record<string, string> = { na: 'us', eu: 'uk', jp: 'jp', au: 'au' };
    if (updates.region) updates.region = REGION_GROUP[updates.region] || updates.region;
    updates.updated_at = new Date().toISOString();
    const supabase = getServiceClient();
    await supabase.from('checklist_items').update(updates).eq('id', id);

    // If region changed, re-link to matching templates
    if (updates.region) {
      const { data: templates } = await supabase.from('templates').select('id, region').eq('is_system_template', true);
      if (templates) {
        const links = templates
          .filter((t: any) => t.region === updates.region || updates.region === 'all' || t.region === 'all')
          .map((t: any) => ({ template_id: t.id, item_id: id }));
        if (links.length > 0) {
          await supabase.from('template_items').upsert(links, { onConflict: 'template_id,item_id' });
        }
      }
    }
    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    await getServiceClient().from('checklist_items').delete().eq('id', id);
    return NextResponse.json({ success: true });
  });
}
