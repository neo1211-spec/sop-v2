import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, getUserSites } from '@/lib/auth';
import { logError } from '@/lib/logger';

const ALLOWED = ['completed', 'completion_date', 'status', 'notes'];

interface ChecklistItem { id: string; stage: string; module: string; category: string; region: string; sort_order: number; action: string; tooltip: string; }
interface ChecklistState { item_id: string; completed: boolean; completion_date: string | null; status: string; notes: string; }

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('product_id') || '';
    const search = searchParams.get('search') || '';

    const supabase = getServiceClient();
    // 基于 region_scope 获取用户可见的所有站点，而非单个 user.region
    const userSites = getUserSites(auth.user);
    let query = supabase.from('checklist_items').select('*').in('region', ['all', ...userSites]).order('sort_order');
    if (search) query = query.or(`action.ilike.%${search}%,category.ilike.%${search}%`);
    const { data: items } = await query;

    let stateQuery = supabase.from('checklist_state').select('*').eq('user_id', auth.user.id);
    if (productId) stateQuery = stateQuery.eq('product_id', productId);
    const { data: states } = await stateQuery;

    const stateMap: Record<string, ChecklistState> = {};
    (states || []).forEach((s: ChecklistState) => { stateMap[s.item_id] = s; });

    return NextResponse.json({ items: (items || []) as ChecklistItem[], stateMap });
  } catch (err) {
    logError('checklist GET failed', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const { itemId, field, value, productId, productName, itemAction } = await request.json();
    if (!itemId || !field || !ALLOWED.includes(field)) {
      return NextResponse.json({ error: 'Invalid field' }, { status: 400 });
    }

    const supabase = getServiceClient();
    const { data: oldState } = await supabase.from('checklist_state')
      .select('status,completed').eq('user_id', auth.user.id).eq('item_id', itemId).eq('product_id', productId || '').maybeSingle();

    const upsertData: Record<string, unknown> = {
      user_id: auth.user.id, item_id: itemId,
      [field]: value,
      updated_at: new Date().toISOString(),
    };
    if (productId) upsertData.product_id = productId;

    const { error } = await supabase.from('checklist_state').upsert(upsertData, { onConflict: 'user_id,item_id,product_id' });
    if (error) throw error;

    // Log + notify
    if ((field === 'status' || field === 'completed') && productId) {
      const ov = field === 'status' ? (oldState?.status || 'not-started') : (oldState?.completed ? 'completed' : 'not-completed');
      const nv = field === 'status' ? String(value) : (value ? 'completed' : 'not-completed');
      const detail = `${itemAction || 'item'}: ${ov} → ${nv}`;

      await supabase.from('operation_logs').insert({
        user_id: auth.user.id, username: auth.user.username,
        product_id: productId, product_name: productName || '',
        check_item_name: itemAction || '', action_type: 'status_change',
        old_value: String(ov), new_value: String(nv), details: detail,
      });

      // Slack notification
      const { data: slackSetting } = await supabase.from('settings').select('value').eq('key', 'slack_webhook_url').maybeSingle();
      const slackUrl = slackSetting?.value || process.env.SLACK_WEBHOOK_URL;
      if (slackUrl) {
        const labels: Record<string, string> = { 'not-started': '未开始', 'in-progress': '进行中', 'completed': '已完成', 'blocked': '已阻塞', 'na': '不适用' };
        fetch(slackUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `📋 *${auth.user.username}* 更新了 *${productName || '产品'}*\n> ${itemAction || '检查项'}\n> ${labels[ov] || ov} → ${labels[String(nv)] || nv}` }) }).catch(() => {});
      }
      // DingTalk notification
      const { data: dtSetting } = await supabase.from('settings').select('value').eq('key', 'dingtalk_webhook_url').maybeSingle();
      const dtUrl = dtSetting?.value || process.env.DINGTALK_WEBHOOK_URL;
      if (dtUrl) {
        const labels: Record<string, string> = { 'not-started': '未开始', 'in-progress': '进行中', 'completed': '已完成', 'blocked': '已阻塞', 'na': '不适用' };
        fetch(dtUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msgtype: 'markdown', markdown: { title: '自检状态更新', text: `## 📋 自检状态更新\n\n**${auth.user.username}** 更新了 **${productName || '产品'}**\n\n> ${itemAction || '检查项'}\n> ${labels[ov] || ov} → ${labels[String(nv)] || nv}\n\n> 时间：${new Date().toLocaleString('zh-CN')}` } }) }).catch(() => {});
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    logError('checklist PUT failed', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
