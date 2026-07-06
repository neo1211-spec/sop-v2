import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth';

export async function PUT(request: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const { oldPassword, newPassword } = await request.json();
  if (!oldPassword || !newPassword) {
    return NextResponse.json({ error: '请填写旧密码和新密码' }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: '新密码至少8位' }, { status: 400 });
  }

  const supabase = getServiceClient();
  const { data: user } = await supabase.from('users').select('password_hash').eq('id', auth.user.id).maybeSingle();
  if (!user || !(await bcrypt.compare(oldPassword, user.password_hash))) {
    return NextResponse.json({ error: '旧密码错误' }, { status: 400 });
  }

  const hash = await bcrypt.hash(newPassword, 12);
  await supabase.from('users').update({ password_hash: hash, updated_at: new Date().toISOString() }).eq('id', auth.user.id);

  return NextResponse.json({ success: true });
}
