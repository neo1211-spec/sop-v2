import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { items } = await request.json();
    if (!items || !Array.isArray(items)) return NextResponse.json({ error: 'Invalid' }, { status: 400 });
    const supabase = getServiceClient();
    await Promise.all(
      items.map(({ id, sort_order }: { id: string; sort_order: number }) =>
        supabase.from('project_stages').update({ sort_order, updated_at: new Date().toISOString() }).eq('id', id)
      )
    );
    return NextResponse.json({ success: true });
  });
}
