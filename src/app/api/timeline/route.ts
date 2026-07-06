import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

// PUT — update a stage's date(s) for a product
export async function PUT(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const { product_id, stage_id, field, value } = await request.json();
    if (!product_id || !stage_id || !field) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }
    if (!['planned_date', 'actual_date'].includes(field)) {
      return NextResponse.json({ error: 'Invalid field' }, { status: 400 });
    }

    const supabase = getServiceClient();
    const { data: existing } = await supabase.from('project_stage_dates')
      .select('id').eq('stage_id', stage_id).eq('product_id', product_id).maybeSingle();

    const val = value || null;
    if (existing) {
      await supabase.from('project_stage_dates')
        .update({ [field]: val, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
    } else {
      await supabase.from('project_stage_dates')
        .insert({ stage_id, product_id, [field]: val });
    }

    return NextResponse.json({ success: true });
  });
}
