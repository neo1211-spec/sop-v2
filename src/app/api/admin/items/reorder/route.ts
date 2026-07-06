import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAdmin, guard } from '@/lib/auth';

// POST — batch update sort_order
export async function POST(request: NextRequest) {
  return guard(await requireAdmin(), async () => {
    const { items } = await request.json();
    if (!items || !Array.isArray(items)) return NextResponse.json({ error: 'Invalid items' }, { status: 400 });

    const supabase = getServiceClient();
    const results = await Promise.all(
      items.map(({ id, sort_order }: { id: string; sort_order: number }) =>
        supabase.from('checklist_items').update({ sort_order, updated_at: new Date().toISOString() }).eq('id', id)
      )
    );
    const errors = results.filter(r => r.error);
    if (errors.length > 0) return NextResponse.json({ error: 'Some updates failed', count: errors.length }, { status: 500 });
    return NextResponse.json({ success: true, updated: items.length });
  });
}
