import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireSuperAdmin, guard } from '@/lib/auth';

// POST — run migration-v5 DDL + DML (must run on Vercel where DNS resolves)
export async function POST(request: NextRequest) {
  return guard(await requireSuperAdmin(), async () => {
    const supabase = getServiceClient();
    const results: string[] = [];

    try {
      // ── DML: merge scale-promotion into initial-promotion ──
      const { error: e1 } = await supabase
        .from('checklist_items')
        .update({ stage: 'initial-promotion' })
        .eq('stage', 'scale-promotion');
      results.push(e1 ? `scale-promotion merge FAIL: ${e1.message}` : 'scale-promotion → initial-promotion OK');

      // ── DML: migrate project_status ──
      const { error: e2 } = await supabase
        .from('products')
        .update({ project_status: 'in_progress' })
        .eq('status', 'active')
        .is('deleted_at', null)
        .eq('project_status', 'pending');
      results.push(e2 ? `project_status migrate active FAIL: ${e2.message}` : 'active → in_progress OK');

      const { error: e3 } = await supabase
        .from('products')
        .update({ project_status: 'completed' })
        .eq('status', 'completed')
        .is('deleted_at', null)
        .eq('project_status', 'pending');
      results.push(e3 ? `project_status migrate completed FAIL: ${e3.message}` : 'completed → completed OK');

    } catch (err: any) {
      results.push(`Exception: ${err.message}`);
    }

    // ── DDL requires SQL Editor ──
    results.push('DDL (ALTER TABLE, CREATE INDEX) must be run in Supabase SQL Editor. See supabase/migration-v5.sql');

    return NextResponse.json({ success: true, results });
  });
}
