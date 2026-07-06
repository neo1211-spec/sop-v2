import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getServiceClient } from '@/lib/supabase';
import { createToken, setSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) return NextResponse.json({ error: '请输入用户名和密码' }, { status: 400 });

    const supabase = getServiceClient();
    const { data: users } = await supabase.from('users').select('*').eq('username', username).limit(1);
    if (!users || users.length === 0) return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });

    const user = users[0];
    if (!(await bcrypt.compare(password, user.password_hash))) {
      return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
    }

    // Load role — with safety correction
    const { data: roleData } = user.role_id
      ? await supabase.from('roles').select('name').eq('id', user.role_id).maybeSingle()
      : { data: null };
    let role = (roleData?.name || 'operator') as 'super_admin' | 'admin' | 'operator';

    // Safety: if is_admin is false but role is admin/super_admin, force to operator
    if (!user.is_admin && (role === 'admin' || role === 'super_admin')) {
      role = 'operator';
    }
    // Safety: if is_admin is true but role is operator, promote to admin
    if (user.is_admin && role === 'operator') {
      role = 'admin';
    }

    // Load permissions
    const { data: perms } = await supabase.from('role_permissions').select('permissions(code)').eq('role_id', user.role_id);
    const permissions = (perms || []).map((p: any) => p.permissions?.code).filter(Boolean);

    const region_scope = user.region_scope || 'all';

    const token = await createToken({
      id: user.id, username: user.username, region: user.region,
      isAdmin: user.is_admin, role, permissions, region_scope,
    });

    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      user: { id: user.id, username: user.username, region: user.region, isAdmin: user.is_admin, role, permissions, region_scope },
    });
  } catch (err: any) {
    console.error('Login error:', err?.message || err);
    return NextResponse.json({ error: '登录失败: ' + (err?.message || 'unknown') }, { status: 500 });
  }
}
