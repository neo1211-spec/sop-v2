import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getServiceClient } from '@/lib/supabase';
import { getSession } from '@/lib/auth';
import { SEED_CHECKLIST_ITEMS } from '@/lib/seed-data';

// POST /api/seed — seed database (super_admin only)
export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user || user.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  try {
    const { adminPassword } = await request.json();
    const supabase = getServiceClient();

    // 1. Seed checklist items (upsert by unique constraint doesn't exist, so check first)
    const { data: existingItems } = await supabase
      .from('checklist_items')
      .select('id')
      .limit(1);

    if (!existingItems || existingItems.length === 0) {
      const { error: itemsError } = await supabase
        .from('checklist_items')
        .insert(SEED_CHECKLIST_ITEMS);

      if (itemsError) {
        console.error('Seed items error:', itemsError);
        return NextResponse.json({ error: 'Failed to seed items: ' + itemsError.message }, { status: 500 });
      }
    }

    // 2. Create default admin user (if not exists)
    const defaultPassword = adminPassword || 'admin123';
    const adminPasswords = [
      { username: 'admin', password: defaultPassword, region: 'na' },
    ];

    for (const admin of adminPasswords) {
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('username', admin.username)
        .limit(1);

      if (!existingUser || existingUser.length === 0) {
        const passwordHash = await bcrypt.hash(admin.password, 12);
        const { data: roleRow } = await supabase.from('roles').select('id').eq('name', 'super_admin').maybeSingle();
        const { error: userError } = await supabase
          .from('users')
          .insert({
            username: admin.username,
            password_hash: passwordHash,
            region: admin.region,
            is_admin: true,
            role_id: roleRow?.id || null,
          });

        if (userError) {
          console.error('Seed user error:', userError);
          return NextResponse.json({ error: 'Failed to create admin: ' + userError.message }, { status: 500 });
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: '数据库初始化完成：已导入 ' + SEED_CHECKLIST_ITEMS.length + ' 条检查项，已创建管理员账号',
      adminAccount: {
        username: 'admin',
        password: defaultPassword,
      },
    });
  } catch (err) {
    console.error('Seed error:', err);
    return NextResponse.json({ error: '初始化失败' }, { status: 500 });
  }
}
