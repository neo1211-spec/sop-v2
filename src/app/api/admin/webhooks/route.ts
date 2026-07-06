import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireSuperAdmin, guard } from '@/lib/auth';

export async function GET(request: NextRequest) {
  return guard(await requireSuperAdmin(), async () => {
    const key = new URL(request.url).searchParams.get('key') || 'slack_webhook_url';
    const { data } = await getServiceClient().from('settings').select('value').eq('key', key).maybeSingle();
    return NextResponse.json({ url: data?.value || '' });
  });
}

export async function PUT(request: NextRequest) {
  return guard(await requireSuperAdmin(), async () => {
    const { key, url } = await request.json();
    const settingKey = key || 'slack_webhook_url';
    await getServiceClient().from('settings').upsert({ key: settingKey, value: url || '', updated_at: new Date().toISOString() });
    return NextResponse.json({ success: true });
  });
}
