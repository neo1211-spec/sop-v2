import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

export async function GET() {
  return guard(await requireAdmin(), async () => {
    const { data } = await getServiceClient().from('roles').select('*');
    return NextResponse.json({ roles: data || [] });
  });
}
