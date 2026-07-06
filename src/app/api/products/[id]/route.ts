import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

const ALLOWED = ['name', 'asin', 'sku', 'brand', 'marketplace', 'status', 'owner_id', 'template_id', 'deleted_at'];

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return guard(await requireAuth(), async (user) => {
    const { id } = await params;
    const supabase = getServiceClient();
    const { data: product } = await supabase.from('products').select('*, owner:owner_id(id, username), template:template_id(id, name, region)').eq('id', id).single();
    if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (user.role === 'operator' && product.owner_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // 按产品站点过滤 checklist items：只显示 all + 该区域的内容
    const REGION_SITES_MAP: Record<string, string[]> = {
      us: ['us','ca'], ca: ['us','ca'],
      uk: ['uk','de','fr','it','es'], de: ['uk','de','fr','it','es'],
      fr: ['uk','de','fr','it','es'], it: ['uk','de','fr','it','es'],
      es: ['uk','de','fr','it','es'],
      jp: ['jp'], au: ['au'],
    };
    const productRegionCodes = REGION_SITES_MAP[product.marketplace] || [product.marketplace];

    const [itemsRes, statesRes, allStatesRes, notesRes] = await Promise.all([
      supabase.from('checklist_items').select('*')
        .in('region', ['all', ...productRegionCodes])
        .order('sort_order'),
      supabase.from('checklist_state').select('*').eq('user_id', user.id).eq('product_id', id),
      supabase.from('checklist_state').select('*, user:user_id(id, username)').eq('product_id', id),
      supabase.from('notes').select('*, images:note_images(*), creator:created_by(id, username, role_id, region_scope)').eq('product_id', id).order('created_at', { ascending: false }),
    ]);

    const stateMap: Record<string, any> = {};
    (statesRes.data || []).forEach((s: any) => { stateMap[s.item_id] = s; });

    // Multi-user progress: group states by user
    const userStates: Record<string, { username: string; completed: number; total: number; pct: number }> = {};
    (allStatesRes.data || []).forEach((s: any) => {
      const uid = s.user_id;
      if (!userStates[uid]) userStates[uid] = { username: s.user?.username || uid.slice(0, 6), completed: 0, total: 0, pct: 0 };
      if (s.status !== 'na') { userStates[uid].total++; if (s.completed) userStates[uid].completed++; }
    });
    Object.values(userStates).forEach(u => { u.pct = u.total > 0 ? Math.round((u.completed / u.total) * 100) : 0; });

    // Sibling products (same SPU)
    let siblings: any[] = [];
    if (product.spu) {
      const { data: sibProds } = await supabase.from('products')
        .select('id, name, owner_id, shipping_status, status, spu, owner:owner_id(id, username)')
        .eq('spu', product.spu).neq('id', id).is('deleted_at', null);
      if (sibProds && sibProds.length > 0) {
        const sibIds = sibProds.map((s: any) => s.id);
        const { data: sibStates } = await supabase.from('checklist_state').select('product_id,completed,status').in('product_id', sibIds);
        const sibStateByProduct: Record<string, { completed: number; total: number }> = {};
        (sibStates || []).forEach((s: any) => {
          if (!sibStateByProduct[s.product_id]) sibStateByProduct[s.product_id] = { completed: 0, total: 0 };
          if (s.status !== 'na') { sibStateByProduct[s.product_id].total++; if (s.completed) sibStateByProduct[s.product_id].completed++; }
        });
        siblings = sibProds.map((p: any) => {
          const ss = sibStateByProduct[p.id] || { completed: 0, total: 0 };
          return { ...p, progress: { completed: ss.completed, total: ss.total, pct: ss.total > 0 ? Math.round((ss.completed / ss.total) * 100) : 0 } };
        });
      }
    }

    // Delay analysis — dynamic from project_stages + project_stage_dates (V7)
    let health = 'green';
    const { data: stages } = await supabase.from('project_stages').select('*').eq('enabled', true).order('sort_order');
    const { data: dates } = await supabase.from('project_stage_dates').select('*').eq('product_id', id);

    const dateMap: Record<string, any> = {};
    (dates || []).forEach((d: any) => { dateMap[d.stage_id] = d; });

    const calcDelay = (planned: string | null, actual: string | null, mode: string): number => {
      // single mode: delay = 0 regardless (no planned to compare)
      if (mode === 'single') return 0;
      if (!planned) return 0;
      const p = new Date(planned), a = actual ? new Date(actual) : new Date();
      if (isNaN(p.getTime())) return 0;
      return Math.max(0, Math.round((a.getTime() - p.getTime()) / (1000 * 60 * 60 * 24)));
    };
    const isOverdue = (planned: string | null, actual: string | null, mode: string): boolean => {
      if (mode === 'single') return false; // single mode never shows overdue
      if (!planned) return false;
      if (actual) return actual > planned;
      return planned < new Date().toISOString().split('T')[0];
    };

    const nodes = (stages || []).map((s: any) => {
      const d = dateMap[s.id] || {};
      return {
        key: s.key,
        label: s.name,
        icon: s.icon || '⏳',
        color: s.color || '#6b7280',
        mode: s.mode,
        stageId: s.id,
        planned: d.planned_date || null,
        actual: d.actual_date || null,
        delay: calcDelay(d.planned_date || null, d.actual_date || null, s.mode),
        overdue: isOverdue(d.planned_date || null, d.actual_date || null, s.mode),
      };
    });

    const maxNode = nodes.length > 0 ? nodes.reduce((a, b) => b.delay > a.delay ? b : a, nodes[0]) : null;
    const totalDelay = nodes.reduce((s, n) => s + n.delay, 0);
    if (maxNode && maxNode.delay >= 7) health = 'red';
    else if (maxNode && maxNode.delay >= 3) health = 'yellow';
    const delays = { nodes, maxLabel: maxNode?.label || '', maxDays: maxNode?.delay || 0, totalDelay, health };

    // 运营只看自己名下的兄弟产品
    if (user.role === 'operator') {
      siblings = siblings.filter((s: any) => s.owner_id === user.id);
    }

    const res = NextResponse.json({ product, items: itemsRes.data || [], stateMap, userStates, notes: notesRes.data || [], siblings, delays, health });
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.headers.set('Pragma', 'no-cache');
    return res;
  });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return guard(await requireAuth(), async (user) => {
    const { id } = await params;
    const body = await request.json();
    const supabase = getServiceClient();

    const { data: product } = await supabase.from('products').select('owner_id,name').eq('id', id).single();
    if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (user.role === 'operator' && product.owner_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    for (const key of ALLOWED) { if (body[key] !== undefined) updates[key] = body[key]; }
    if (updates.owner_id && user.role !== 'super_admin' && user.role !== 'admin') delete updates.owner_id;

    await supabase.from('products').update(updates).eq('id', id);

    await supabase.from('operation_logs').insert({
      user_id: user.id, username: user.username,
      product_id: id, product_name: product.name,
      action_type: 'product_update', details: '更新了产品信息',
    });

    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return guard(await requireAuth(), async (user) => {
    const { id } = await params;
    const supabase = getServiceClient();

    // Only owner or admin can delete
    const { data: product } = await supabase.from('products').select('name, owner_id').eq('id', id).single();
    if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (user.role !== 'super_admin' && user.role !== 'admin' && product.owner_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Soft delete: set deleted_at instead of hard delete
    await supabase.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    await supabase.from('operation_logs').insert({
      user_id: user.id, username: user.username,
      product_id: id, product_name: product?.name || '',
      action_type: 'product_delete', details: `将产品「${product?.name || id}」移入回收箱`,
    });
    return NextResponse.json({ success: true });
  });
}
