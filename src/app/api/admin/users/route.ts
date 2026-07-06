import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, requireSuperAdmin, guard } from '@/lib/auth';

export async function GET() {
  return guard(await requireAdmin(), async () => {
    const { data } = await getServiceClient().from('users').select('id,username,region,is_admin,role_id,region_scope,created_at').order('created_at', { ascending: false });
    return NextResponse.json({ users: data });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { username, password, region, isAdmin, region_scope } = await request.json();
    if (!username || !password || !region) return NextResponse.json({ error: '请填写所有必填字段' }, { status: 400 });
    if (username.length < 2 || username.length > 50) return NextResponse.json({ error: '用户名2-50字符' }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ error: '密码至少8位' }, { status: 400 });

    const supabase = getServiceClient();
    const { data: exists } = await supabase.from('users').select('id').eq('username', username).limit(1);
    if (exists && exists.length > 0) return NextResponse.json({ error: '用户名已存在' }, { status: 409 });

    const hash = await bcrypt.hash(password, 12);
    let roleId = null;
    if (isAdmin) {
      // super_admin for all-region admin, admin for region-scoped
      const roleName = (!region_scope || region_scope === 'all') ? 'super_admin' : 'admin';
      const { data: r } = await supabase.from('roles').select('id').eq('name', roleName).single();
      roleId = r?.id;
    } else {
      const { data: r } = await supabase.from('roles').select('id').eq('name', 'operator').single();
      roleId = r?.id;
    }

    const { data: newUser } = await supabase.from('users').insert({
      username, password_hash: hash, region,
      is_admin: isAdmin || false, role_id: roleId,
      region_scope: region_scope || 'all',
    }).select('id,username,region,is_admin,region_scope,created_at').single();
    return NextResponse.json({ user: newUser }, { status: 201 });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { id, username, password, region, isAdmin, role_id, region_scope } = await request.json();
    if (!id) return NextResponse.json({ error: '缺少用户ID' }, { status: 400 });

    const supabase = getServiceClient();
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (username !== undefined) updates.username = username;
    if (region !== undefined) updates.region = region;
    if (isAdmin !== undefined) updates.is_admin = isAdmin;
    if (role_id !== undefined) updates.role_id = role_id;
    if (region_scope !== undefined) updates.region_scope = region_scope;
    if (password) {
      if (password.length < 8) return NextResponse.json({ error: '密码至少8位' }, { status: 400 });
      updates.password_hash = await bcrypt.hash(password, 12);
    }

    const { error } = await supabase.from('users').update(updates).eq('id', id);
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: '用户名已存在' }, { status: 409 });
      throw error;
    }
    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireSuperAdmin(), async () => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: '缺少用户ID' }, { status: 400 });

    const supabase = getServiceClient();
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: '删除失败：' + error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  });
}
