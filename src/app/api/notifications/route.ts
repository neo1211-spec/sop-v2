import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const supabase = getServiceClient();
    const { data } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
    const unread = (data || []).filter(n => !n.read).length;
    return NextResponse.json({ notifications: data || [], unread });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const { id, read } = await request.json();
    const supabase = getServiceClient();
    if (id) {
      await supabase.from('notifications').update({ read }).eq('id', id);
    } else {
      await supabase.from('notifications').update({ read: true }).eq('read', false);
    }
    return NextResponse.json({ success: true });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const { user_id, product_id, spu, title, body } = await request.json();
    await getServiceClient().from('notifications').insert({ user_id, product_id, spu, title, body: body || '' });
    return NextResponse.json({ success: true }, { status: 201 });
  });
}
