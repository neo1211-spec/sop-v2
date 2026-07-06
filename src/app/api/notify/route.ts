import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

// POST — send manual notification to DingTalk about incomplete items
export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const { productId, productName, incompleteItems } = await request.json();
    if (!productId) return NextResponse.json({ error: 'Missing productId' }, { status: 400 });

    const supabase = getServiceClient();
    const { data: setting } = await supabase.from('settings').select('value').eq('key', 'dingtalk_webhook_url').maybeSingle();
    const dtUrl = setting?.value || process.env.DINGTALK_WEBHOOK_URL;
    if (!dtUrl) return NextResponse.json({ error: '钉钉未配置' }, { status: 400 });

    const items = (incompleteItems || []).slice(0, 20);
    const itemList = items.map((i: string) => `- ${i}`).join('\n');
    const text = `## ⚠️ 自检提醒\n\n**${user.username}** 提醒你完善 **${productName || '产品'}** 的自检清单：\n\n${itemList || '(无具体项目)'}\n\n> 请及时完成上述检查项\n> 发送时间：${new Date().toLocaleString('zh-CN')}`;

    try {
      await fetch(dtUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msgtype: 'markdown', markdown: { title: '自检提醒', text } }),
      });
      // Also log as notification
      await supabase.from('notifications').insert({
        user_id: user.id, product_id: productId, spu: productName || '',
        title: '主管提醒', body: `提醒完善 ${items.length} 项检查`,
      });
      return NextResponse.json({ success: true, sent: items.length });
    } catch {
      return NextResponse.json({ error: '发送失败' }, { status: 500 });
    }
  });
}
