// ============================================================
// Excel Parser — Parse uploaded Excel/CSV files
// Supports .xlsx, .xls, .csv formats
// Auto-detects headers (Chinese + English)
// ============================================================

export interface ParsedRow {
  [key: string]: string | number | Date | null;
}

export interface ParseResult {
  headers: string[];
  rows: ParsedRow[];
  errors: string[];
  sheetName: string;
}

// Common header mappings for auto-detection
const HEADER_ALIASES: Record<string, string[]> = {
  date: ['日期', 'date', '时间', 'time', 'date'],
  units_sold: ['销量', 'units sold', 'units', 'sales', '销售数量', '数量', 'qty', 'quantity'],
  revenue: ['销售额', 'revenue', 'sales', '收入', '金额', 'amount', 'total sales', '总计'],
  sessions: ['sessions', '会话', '访问量', '浏览量', 'page views', 'pageviews'],
  conversion_rate: ['转化率', 'conversion rate', 'cvr', 'conversion', '转化'],
  buy_box_pct: ['buy box', '购物车', '购买按钮', 'buy box percentage', 'bb'],
  spend: ['花费', 'spend', '支出', '费用', 'cost', '广告费', '广告花费', 'ad spend'],
  ad_sales: ['广告销售额', 'ad sales', '广告收入', '广告销售'],
  cpc: ['cpc', '单次点击成本', '点击成本'],
  ctr: ['ctr', '点击率', 'click through rate'],
  acos: ['acos', '广告销售成本比'],
  roas: ['roas', '广告支出回报率', '广告回报率'],
  orders: ['订单', 'orders', '广告订单', 'ad orders'],
  impressions: ['展示', 'impressions', '曝光', '展示量'],
  clicks: ['点击', 'clicks', '点击量'],
  campaign_name: ['广告活动', 'campaign', '活动名称', 'campaign name', '广告组'],
  campaign_type: ['广告类型', 'campaign type', '类型', 'type'],
  product_cost: ['产品成本', 'product cost', 'cogs', '成本', '商品成本', '采购成本'],
  shipping_cost: ['头程', 'shipping', '运费', '物流费', '运输费', 'shipping cost', '头程运费'],
  fba_fee: ['fba费用', 'fba fee', 'fba', '亚马逊费用', 'fba费', '配送费'],
  refund_loss: ['退款', 'refund', '退货', '退款损失', '退货损失'],
  storage_fee: ['仓储费', 'storage', '仓储', 'storage fee', '库存仓储费'],
  asin: ['asin', '产品asin'],
  sku: ['sku', '产品sku', '商品编码'],
  product_name: ['产品名称', 'product name', '商品名称', 'product', '产品名'],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().trim().replace(/[\s\-_]+/g, ' ');
}

function detectField(normalized: string): string | null {
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    for (const alias of aliases) {
      if (normalized === alias || normalized.includes(alias) || alias.includes(normalized)) {
        return field;
      }
    }
  }
  return null;
}

function parseValue(val: unknown): string | number | Date | null {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date) return val;
  if (typeof val === 'number') {
    if (isNaN(val)) return null;
    // Excel date serial number
    if (val > 40000 && val < 60000) {
      // Convert Excel date serial to JS Date (1900 epoch)
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      return date;
    }
    return val;
  }
  const str = String(val).trim();
  if (!str || str === '-' || str === 'N/A' || str === 'n/a') return null;
  // Try date
  const dateMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (dateMatch) {
    return new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]));
  }
  // Try number (remove currency symbols, commas, percent signs)
  const numStr = str.replace(/[$￥€£¥,%\s]/g, '');
  const num = Number(numStr);
  if (!isNaN(num) && numStr.length > 0) return num;
  return str;
}

/**
 * Parse raw 2D array (from xlsx) into structured rows with detected headers.
 */
export function parseSheetData(rawData: unknown[][]): ParseResult {
  const errors: string[] = [];
  if (!rawData || rawData.length < 2) {
    return { headers: [], rows: [], errors: ['No data found in sheet'], sheetName: '' };
  }

  // First row = headers
  const rawHeaders = rawData[0].map(h => String(h ?? '').trim()).filter(h => h.length > 0);
  if (rawHeaders.length === 0) {
    return { headers: [], rows: [], errors: ['No headers found'], sheetName: '' };
  }

  // Map headers to canonical field names
  const fieldMap: (string | null)[] = rawHeaders.map(h => detectField(normalizeHeader(h)));
  const mappedHeaders = rawHeaders.map((h, i) => fieldMap[i] || normalizeHeader(h));

  // Parse rows
  const rows: ParsedRow[] = [];
  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i];
    if (!row || row.every(c => c === null || c === undefined || String(c).trim() === '')) continue;

    const parsed: ParsedRow = {};
    for (let j = 0; j < mappedHeaders.length; j++) {
      const header = mappedHeaders[j];
      const raw = j < row.length ? row[j] : null;
      parsed[header] = parseValue(raw);
    }
    rows.push(parsed);
  }

  return {
    headers: mappedHeaders,
    rows,
    errors,
    sheetName: '',
  };
}

/**
 * Validate and clean parsed data for a specific report type.
 */
export function validateBusinessRows(rows: ParsedRow[]): { valid: ParsedRow[]; errors: string[] } {
  const errors: string[] = [];
  const valid: ParsedRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;

    if (!row.date && !row['日期']) {
      errors.push(`行 ${rowNum}: 缺少日期`);
      continue;
    }
    valid.push(row);
  }

  return { valid, errors };
}

export function validateAdRows(rows: ParsedRow[]): { valid: ParsedRow[]; errors: string[] } {
  const errors: string[] = [];
  const valid: ParsedRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    if (!row.date && !row['日期']) {
      errors.push(`行 ${rowNum}: 缺少日期`);
      continue;
    }
    valid.push(row);
  }

  return { valid, errors };
}

export function validateProfitRows(rows: ParsedRow[]): { valid: ParsedRow[]; errors: string[] } {
  const errors: string[] = [];
  const valid: ParsedRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    if (!row.date && !row['日期']) {
      errors.push(`行 ${rowNum}: 缺少日期`);
      continue;
    }
    valid.push(row);
  }

  return { valid, errors };
}
