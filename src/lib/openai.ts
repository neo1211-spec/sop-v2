// ============================================================
// OpenAI API Client Wrapper — AI Analysis Module
// ============================================================

export interface AnalysisData {
  productName: string;
  asin: string;
  currentRevenue: number;
  previousRevenue: number;
  currentProfit: number;
  previousProfit: number;
  currentACOS: number;
  previousACOS: number;
  currentTACOS: number;
  currentUnits: number;
  previousUnits: number;
  currentSessions: number;
  currentConversionRate: number;
  topProducts: { name: string; revenue: number; profit: number }[];
}

export interface AIAnalysisResult {
  salesAnalysis: string;
  acosAnalysis: string;
  profitAnalysis: string;
  anomalies: { product: string; issue: string; severity: 'high' | 'medium' | 'low' }[];
  restockSuggestions: { product: string; suggestion: string; priority: 'high' | 'medium' | 'low' }[];
  adOptimizations: { product: string; suggestion: string; expectedImpact: string }[];
  summary: string;
}

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';

function buildPrompt(data: AnalysisData): string {
  return `You are an expert Amazon operations analyst. Analyze the following 30-day performance data and provide a management-level report in Chinese.

## Data Summary

**Overall Performance (Current vs Previous 30 days):**
- Current Revenue: $${data.currentRevenue.toFixed(2)} (Previous: $${data.previousRevenue.toFixed(2)})
- Current Profit: $${data.currentProfit.toFixed(2)} (Previous: $${data.previousProfit.toFixed(2)})
- Current ACOS: ${(data.currentACOS * 100).toFixed(2)}% (Previous: ${(data.previousACOS * 100).toFixed(2)}%)
- Current TACOS: ${(data.currentTACOS * 100).toFixed(2)}%
- Current Units Sold: ${data.currentUnits}
- Current Sessions: ${data.currentSessions}
- Current Conversion Rate: ${(data.currentConversionRate * 100).toFixed(2)}%

**Top Products:**
${data.topProducts.map(p => `- ${p.name}: Revenue $${p.revenue.toFixed(2)}, Profit $${p.profit.toFixed(2)}`).join('\n')}

## Instructions

Please analyze the data and provide the following sections in Chinese. Be specific, data-driven, and actionable.

### 1. Sales Analysis (销量变化原因)
- Compare current vs previous period
- Identify key drivers of changes
- Note any seasonal or market trends

### 2. ACOS Analysis (ACOS变化原因)
- Analyze ACOS trends
- Identify campaigns or products driving ACOS changes
- Note CTR and CPC changes

### 3. Profit Analysis (利润变化原因)
- Analyze profit margin changes
- Identify cost components that changed significantly
- Note FBA fee, ad spend, and refund impacts

### 4. Anomaly Products (异常产品提醒)
- Flag products with unusual performance
- Note sudden drops or spikes

### 5. Restock Suggestions (补货建议)
- Based on sales velocity, suggest restocking priorities
- Consider current inventory run rate

### 6. Ad Optimization Suggestions (广告优化建议)
- High-ACOS keywords or campaigns to optimize
- Budget reallocation suggestions

Please format your response as a JSON object with these keys:
- salesAnalysis (string, markdown)
- acosAnalysis (string, markdown)
- profitAnalysis (string, markdown)
- anomalies (array of {product, issue, severity})
- restockSuggestions (array of {product, suggestion, priority})
- adOptimizations (array of {product, suggestion, expectedImpact})
- summary (string, executive summary in markdown)

Respond ONLY with valid JSON, no other text.`;
}

export async function analyzeWithAI(data: AnalysisData): Promise<AIAnalysisResult> {
  if (!OPENAI_API_KEY) {
    return generateFallbackAnalysis(data);
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: 'You are an expert Amazon operations data analyst. Always respond in Chinese with structured JSON.' },
          { role: 'user', content: buildPrompt(data) },
        ],
        temperature: 0.3,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, await response.text());
      return generateFallbackAnalysis(data);
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content;
    if (!content) return generateFallbackAnalysis(data);

    const parsed = JSON.parse(content);
    return {
      salesAnalysis: parsed.salesAnalysis || '',
      acosAnalysis: parsed.acosAnalysis || '',
      profitAnalysis: parsed.profitAnalysis || '',
      anomalies: parsed.anomalies || [],
      restockSuggestions: parsed.restockSuggestions || [],
      adOptimizations: parsed.adOptimizations || [],
      summary: parsed.summary || '',
    };
  } catch (err) {
    console.error('AI analysis error:', err);
    return generateFallbackAnalysis(data);
  }
}

function generateFallbackAnalysis(data: AnalysisData): AIAnalysisResult {
  const revenueChange = data.previousRevenue > 0
    ? ((data.currentRevenue - data.previousRevenue) / data.previousRevenue * 100).toFixed(1)
    : '0';
  const profitChange = data.previousProfit > 0
    ? ((data.currentProfit - data.previousProfit) / data.previousProfit * 100).toFixed(1)
    : '0';
  const acosChange = data.previousACOS > 0
    ? ((data.currentACOS - data.previousACOS) / data.previousACOS * 100).toFixed(1)
    : '0';

  return {
    salesAnalysis: `## 销量分析\n\n当前周期销售额为 $${data.currentRevenue.toFixed(2)}，对比上一周期变化 ${revenueChange}%。\n\n当前销量为 ${data.currentUnits} 件，转化率为 ${(data.currentConversionRate * 100).toFixed(2)}%。\n\n> 💡 提示：配置 OpenAI API Key 以获取更详细的 AI 分析报告。`,
    acosAnalysis: `## 广告分析\n\n当前 ACOS 为 ${(data.currentACOS * 100).toFixed(2)}%，对比上一周期变化 ${acosChange}%。\n\nTACOS 为 ${(data.currentTACOS * 100).toFixed(2)}%。\n\n> 💡 提示：配置 OpenAI API Key 以获取更详细的 AI 分析报告。`,
    profitAnalysis: `## 利润分析\n\n当前周期利润为 $${data.currentProfit.toFixed(2)}，对比上一周期变化 ${profitChange}%。\n\n> 💡 提示：配置 OpenAI API Key 以获取更详细的 AI 分析报告。`,
    anomalies: data.topProducts.slice(0, 3).map(p => ({
      product: p.name,
      issue: '需要更多数据以识别异常',
      severity: 'low' as const,
    })),
    restockSuggestions: data.topProducts.slice(0, 3).map(p => ({
      product: p.name,
      suggestion: '请根据当前库存和销售速度评估补货需求',
      priority: 'medium' as const,
    })),
    adOptimizations: data.topProducts.slice(0, 3).map(p => ({
      product: p.name,
      suggestion: '请配置 OpenAI API Key 以获取智能优化建议',
      expectedImpact: '未知',
    })),
    summary: `## 主管摘要\n\n销售额: $${data.currentRevenue.toFixed(2)}\n利润: $${data.currentProfit.toFixed(2)}\nACOS: ${(data.currentACOS * 100).toFixed(2)}%\n\n> ⚠️ 当前使用离线分析模式。配置环境变量 \`OPENAI_API_KEY\` 以启用完整的 AI 分析功能。`,
  };
}
