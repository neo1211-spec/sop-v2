import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

export async function GET() {
  return guard(await requireAdmin(), async () => {
    const { data } = await getServiceClient().from('role_permissions').select('*');
    return NextResponse.json({ role_permissions: data || [] });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { role_id, permission_id } = await request.json();
    await getServiceClient().from('role_permissions').insert({ role_id, permission_id });
    return NextResponse.json({ success: true });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { role_id, permission_id } = await request.json();
    await getServiceClient().from('role_permissions').delete().eq('role_id', role_id).eq('permission_id', permission_id);
    return NextResponse.json({ success: true });
  });
}
