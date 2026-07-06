import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth } from '@/lib/auth';

const MARKET_LABELS: Record<string, string> = {
  us: '美国', ca: '加拿大', uk: '英国', de: '德国', fr: '法国', it: '意大利', es: '西班牙', jp: '日本', au: '澳洲',
};
const STATUS_LABELS: Record<string, string> = {
  'not-started': '未开始', 'in-progress': '进行中', 'completed': '已完成', 'blocked': '已阻塞', 'na': '不适用',
};
const SHIPPING_LABELS: Record<string, string> = {
  'not_shipped': '待发货', 'shipped': '已发货', 'in_transit': '运输中', 'arrived': '已到货', 'listed': '已上架', 'promoted': '推广中',
};
const STAGES: Record<string, string> = {
  'pre-launch': '上线前准备', 'initial-promotion': '初期推广',
};

function fmtDate(d: string | null): string {
  if (!d) return '未填';
  const t = new Date(d);
  if (isNaN(t.getTime())) return '未填';
  return t.toISOString().split('T')[0];
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const { messages, context } = await request.json();
  if (!messages || !Array.isArray(messages)) {
    return NextResponse.json({ error: 'Invalid messages' }, { status: 400 });
  }

  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply: 'AI 助手未配置。请在环境变量中设置 DEEPSEEK_API_KEY。\n\n常见问题：\n1. **进度查询**：在各产品详情页可查看完成百分比\n2. **发货延迟**：异常中心会自动检测计划vs实际发货日期差异\n3. **利润分析**：产品详情页→定价→利润 & ROI 测算',
    });
  }

  // ── Build real data context ──
  let dataContext = '';
  try {
    const supabase = getServiceClient();

    if (context?.productId) {
      // ── Single product deep context ──
      const pid = context.productId;

      const [{ data: product }, { data: timeline }, { data: items }, { data: states }, { data: notes }, { data: profit }] =
        await Promise.all([
          supabase.from('products').select('id,name,asin,sku,marketplace,status,shipping_status,spu,created_at').eq('id', pid).maybeSingle(),
          supabase.from('product_timeline').select('*').eq('product_id', pid).maybeSingle(),
          supabase.from('checklist_items').select('*').order('sort_order'),
          supabase.from('checklist_state').select('*').eq('product_id', pid).eq('user_id', auth.user.id),
          supabase.from('notes').select('content,created_at').eq('product_id', pid).order('created_at', { ascending: false }).limit(10),
          supabase.from('profit_calc').select('*').eq('product_id', pid).maybeSingle(),
        ]);

      const stateMap: Record<string, any> = {};
      (states || []).forEach((s: any) => { stateMap[s.item_id] = s; });

      // Progress per stage
      const stageProgress: Record<string, { total: number; completed: number; blocked: number; na: number }> = {};
      (items || []).forEach((item: any) => {
        const st = item.stage || 'other';
        if (!stageProgress[st]) stageProgress[st] = { total: 0, completed: 0, blocked: 0, na: 0 };
        const s = stateMap[item.id];
        if (s?.status === 'na') { stageProgress[st].na++; return; }
        stageProgress[st].total++;
        if (s?.completed) stageProgress[st].completed++;
        if (s?.status === 'blocked') stageProgress[st].blocked++;
      });

      // Incomplete/blocked items
      const incompleteItems: string[] = [];
      const blockedItems: string[] = [];
      (items || []).forEach((item: any) => {
        const s = stateMap[item.id];
        if (!s || s.status === 'na') return;
        if (!s.completed) incompleteItems.push(`[${STAGES[item.stage] || item.stage}] ${item.action}`);
        if (s.status === 'blocked') blockedItems.push(`[${STAGES[item.stage] || item.stage}] ${item.action}`);
      });

      dataContext = `【当前产品数据 - 实时】
产品名称：${product?.name || context.productName || '-'}
站点：${MARKET_LABELS[product?.marketplace || ''] || product?.marketplace || '-'}
ASIN：${product?.asin || '未填'} | SKU：${product?.sku || '未填'}
发货状态：${SHIPPING_LABELS[product?.shipping_status || ''] || product?.shipping_status || '-'}
创建时间：${fmtDate(product?.created_at)}

【时间线 - 计划 vs 实际】
计划发货日：${fmtDate(timeline?.planned_ship_date)}
实际发货日：${fmtDate(timeline?.actual_ship_date)}
图片需求日：${fmtDate(timeline?.image_req_date)}
图片完成日：${fmtDate(timeline?.image_done_date)}
到货日：${fmtDate(timeline?.arrived_date)}
上架日：${fmtDate(timeline?.listed_date)}
推广日：${fmtDate(timeline?.promoted_date)}`;

      // Add delay analysis
      if (timeline?.planned_ship_date && timeline?.actual_ship_date) {
        const planned = new Date(timeline.planned_ship_date);
        const actual = new Date(timeline.actual_ship_date);
        const diffDays = Math.round((actual.getTime() - planned.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays > 0) dataContext += `\n⚠️ 发货延迟 ${diffDays} 天（计划 ${fmtDate(timeline.planned_ship_date)}，实际 ${fmtDate(timeline.actual_ship_date)}）`;
      }
      if (timeline?.planned_ship_date && !timeline?.actual_ship_date && new Date(timeline.planned_ship_date) < new Date()) {
        const overdue = Math.round((Date.now() - new Date(timeline.planned_ship_date).getTime()) / (1000 * 60 * 60 * 24));
        dataContext += `\n⚠️ 计划发货日已逾期 ${overdue} 天，仍未标记实际发货`;
      }
      if (timeline?.image_req_date && timeline?.image_done_date) {
        const planned = new Date(timeline.image_req_date);
        const actual = new Date(timeline.image_done_date);
        const diffDays = Math.round((actual.getTime() - planned.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays > 7) dataContext += `\n⚠️ 图片制作延迟 ${diffDays} 天（需求 ${fmtDate(timeline.image_req_date)}，完成 ${fmtDate(timeline.image_done_date)}）`;
      }

      // Stage progress
      dataContext += `\n\n【各阶段进度】`;
      for (const [stage, label] of Object.entries(STAGES)) {
        const sp = stageProgress[stage];
        if (!sp) { dataContext += `\n${label}：无数据`; continue; }
        const pct = sp.total > 0 ? Math.round((sp.completed / sp.total) * 100) : 0;
        dataContext += `\n${label}：${pct}%（${sp.completed}/${sp.total} 完成）`;
        if (sp.blocked > 0) dataContext += ` ⚠️${sp.blocked}项阻塞`;
      }

      // Incomplete items (top 15)
      if (incompleteItems.length > 0) {
        dataContext += `\n\n【未完成项（共${incompleteItems.length}项）】`;
        incompleteItems.slice(0, 15).forEach((item, i) => { dataContext += `\n${i + 1}. ${item}`; });
        if (incompleteItems.length > 15) dataContext += `\n… 还有 ${incompleteItems.length - 15} 项`;
      }

      // Blocked items
      if (blockedItems.length > 0) {
        dataContext += `\n\n【阻塞项（需重点关注）】`;
        blockedItems.forEach((item, i) => { dataContext += `\n${i + 1}. ${item}`; });
      }

      // Recent notes
      if (notes && notes.length > 0) {
        dataContext += `\n\n【最近备注】`;
        notes.slice(0, 5).forEach((n: any) => {
          dataContext += `\n- ${fmtDate(n.created_at)}：${n.content?.slice(0, 100) || '(无文字)'}`;
        });
      }

      // Profit summary
      if (profit) {
        dataContext += `\n\n【利润数据】`;
        dataContext += `\n产品成本：$${profit.cost_product || 0} | 预估FBA：$${profit.fba_estimated || 0} | 实际FBA：$${profit.fba_actual || 0}`;
        dataContext += `\n预估利润率：${profit.margin_estimated || 0}% | 实际利润率：${profit.margin_actual || 0}%`;
        if (profit.notes) dataContext += `\n利润备注：${profit.notes}`;
      }

    } else {
      // ── Dashboard context: all products summary ──
      const { data: products } = await supabase.from('products').select('id,name,marketplace,shipping_status,asin,status,created_at').is('deleted_at', null).order('created_at', { ascending: false });

      if (products && products.length > 0) {
        dataContext = `【项目总览 - 共${products.length}个产品】\n`;
        dataContext += `| 产品名 | 站点 | 发货状态 | 创建时间 |\n`;
        dataContext += `|--------|------|----------|----------|\n`;
        for (const p of products) {
          dataContext += `| ${p.name} | ${MARKET_LABELS[p.marketplace] || p.marketplace} | ${SHIPPING_LABELS[p.shipping_status] || p.shipping_status} | ${fmtDate(p.created_at)} |\n`;
        }

        // Also fetch timeline data for all products to detect delays
        const { data: timelines } = await supabase.from('product_timeline').select('*');
        const tlMap: Record<string, any> = {};
        (timelines || []).forEach((t: any) => { tlMap[t.product_id] = t; });

        const delays: string[] = [];
        for (const p of products) {
          const tl = tlMap[p.id];
          if (!tl) continue;
          if (tl.planned_ship_date && tl.actual_ship_date) {
            const diff = Math.round((new Date(tl.actual_ship_date).getTime() - new Date(tl.planned_ship_date).getTime()) / (1000 * 60 * 60 * 24));
            if (diff > 0) delays.push(`${p.name}：发货延迟 ${diff} 天`);
          } else if (tl.planned_ship_date && new Date(tl.planned_ship_date) < new Date() && !tl.actual_ship_date) {
            const overdue = Math.round((Date.now() - new Date(tl.planned_ship_date).getTime()) / (1000 * 60 * 60 * 24));
            delays.push(`${p.name}：计划发货已逾期 ${overdue} 天，未标记实际发货`);
          }
        }

        if (delays.length > 0) {
          dataContext += `\n【延迟/异常预警】\n`;
          delays.forEach(d => { dataContext += `⚠️ ${d}\n`; });
        }

        // Count by shipping status
        const statusCount: Record<string, number> = {};
        products.forEach(p => { const s = p.shipping_status || 'unknown'; statusCount[s] = (statusCount[s] || 0) + 1; });
        dataContext += `\n【按状态分布】`;
        for (const [s, c] of Object.entries(statusCount)) {
          dataContext += `\n${SHIPPING_LABELS[s] || s}：${c}个`;
        }
      }
    }
  } catch {
    // If data fetch fails, proceed without context
    dataContext = '（无法获取实时数据，请基于通用知识回答）';
  }

  const systemPrompt = `你是Amazon新品上架SOP运营助手，服务于一个新品上架自检管理系统。你的核心职责是帮助运营团队跟踪项目进度、发现问题和给出可操作建议。

## 你的能力
1. **进度分析**：根据产品的自检清单完成情况，分析各阶段进度是否正常
2. **延迟诊断**：对比计划日期 vs 实际日期，判断发货/图片/上架是否延期，并给出原因分析
3. **阻塞排查**：识别标记为"已阻塞"的检查项，分析阻塞原因和影响范围
4. **风险预警**：主动发现逾期未完成的关键节点
5. **运营建议**：基于产品所在阶段和进度，给出下一步操作建议（Listing优化、广告策略等）

## 回答原则
- 所有分析必须基于下方【实时数据】，引用具体数字和日期
- 用中文回答，简洁专业
- 优先指出问题和风险，再给建议
- 如果数据不足以判断，如实说明

${dataContext}`;

  try {
    const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        max_tokens: 1200,
        temperature: 0.5,
      }),
    });
    const data = await res.json();
    return NextResponse.json({ reply: data.choices?.[0]?.message?.content || 'AI 返回为空，请稍后重试' });
  } catch {
    return NextResponse.json({ reply: 'AI 服务暂时不可用，请稍后重试。' });
  }
}
