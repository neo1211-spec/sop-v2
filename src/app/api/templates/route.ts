import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { getSession } from '@/lib/auth';

// GET — list templates
export async function GET() {
  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase.from('templates').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ templates: data });
  } catch (err) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// POST — copy template OR create new
export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { template_id, name, description, region } = await request.json();
    const supabase = getServiceClient();

    // CREATE FROM SCRATCH (no template_id)
    if (!template_id) {
      if (!name || !region) return NextResponse.json({ error: '模板名称和区域为必填项' }, { status: 400 });
      const { data: tpl, error } = await supabase.from('templates').insert({
        name, description: description || '', region,
        is_system_template: false, created_by: user.id,
      }).select().single();
      if (error) throw error;
      return NextResponse.json({ template: tpl }, { status: 201 });
    }

    // COPY EXISTING
    const { data: original } = await supabase.from('templates').select('*').eq('id', template_id).single();
    if (!original) return NextResponse.json({ error: 'Template not found' }, { status: 404 });

    const { data: copy, error } = await supabase.from('templates').insert({
      name: name || `${original.name}（副本）`,
      description: original.description,
      is_system_template: false,
      region: original.region,
      created_by: user.id,
    }).select().single();

    if (error) throw error;

    const { data: items } = await supabase.from('template_items').select('item_id').eq('template_id', template_id);
    if (items && items.length > 0) {
      await supabase.from('template_items').insert(items.map(i => ({ template_id: copy.id, item_id: i.item_id })));
    }

    return NextResponse.json({ template: copy }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// DELETE
export async function DELETE(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'super_admin') {
      return NextResponse.json({ error: '仅超级管理员可删除模板' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const supabase = getServiceClient();

    // Can't delete system templates
    const { data: tpl } = await supabase.from('templates').select('is_system_template').eq('id', id).single();
    if (tpl?.is_system_template) {
      return NextResponse.json({ error: '系统模板不可删除' }, { status: 403 });
    }

    const { error } = await supabase.from('templates').delete().eq('id', id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
