// ============================================================
// Analytics Utilities — calculations for dashboard & reports
// ============================================================

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string;
}

export interface KPIData {
  revenue: number;
  profit: number;
  adSpend: number;
  orders: number;
  unitsSold: number;
  sessions: number;
  conversionRate: number;
  acos: number;
  roas: number;
  profitMargin: number;
}

export interface TrendPoint {
  date: string;
  revenue: number;
  profit: number;
  adSpend: number;
  orders: number;
}

export interface ProductRanking {
  productId: string;
  productName: string;
  asin: string;
  sku: string;
  revenue: number;
  profit: number;
  unitsSold: number;
  adSpend: number;
  acos: number;
  roas: number;
}

export function getDateRange(days: number): DateRange {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days + 1);

  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { start: fmt(start), end: fmt(end) };
}

export function getPreviousPeriod(range: DateRange): DateRange {
  const start = new Date(range.start);
  const end = new Date(range.end);
  const diff = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime() - 86400000);
  const prevStart = new Date(prevEnd.getTime() - diff);
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  return { start: fmt(prevStart), end: fmt(prevEnd) };
}

export function calcChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function formatCurrency(val: number, currency = '$'): string {
  if (Math.abs(val) >= 1000000) return `${currency}${(val / 1000000).toFixed(2)}M`;
  if (Math.abs(val) >= 1000) return `${currency}${(val / 1000).toFixed(1)}K`;
  return `${currency}${val.toFixed(2)}`;
}

export function formatPercent(val: number): string {
  return `${(val * 100).toFixed(2)}%`;
}

export function formatNumber(val: number): string {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
  return val.toLocaleString();
}

/**
 * Group data points by week/month/year for aggregation.
 */
export function groupByPeriod(
  data: TrendPoint[],
  period: 'day' | 'week' | 'month' | 'year'
): TrendPoint[] {
  if (period === 'day') return data;

  const grouped: Record<string, TrendPoint> = {};

  for (const point of data) {
    const d = new Date(point.date);
    let key: string;
    switch (period) {
      case 'week': {
        // ISO week
        const startOfYear = new Date(d.getFullYear(), 0, 1);
        const weekNum = Math.ceil(
          ((d.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
        );
        key = `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
        break;
      }
      case 'month':
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        break;
      case 'year':
        key = `${d.getFullYear()}`;
        break;
    }
    if (!grouped[key]) {
      grouped[key] = { date: key, revenue: 0, profit: 0, adSpend: 0, orders: 0 };
    }
    grouped[key].revenue += point.revenue;
    grouped[key].profit += point.profit;
    grouped[key].adSpend += point.adSpend;
    grouped[key].orders += point.orders;
  }

  return Object.values(grouped).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Calculate profit from revenue and cost components.
 */
export function calcProfit(
  revenue: number,
  productCost: number,
  fbaFee: number,
  adSpend: number,
  shippingCost: number,
  storageFee: number,
  refundLoss: number
): number {
  return revenue - productCost - fbaFee - adSpend - shippingCost - storageFee - refundLoss;
}

export function calcProfitMargin(profit: number, revenue: number): number {
  return revenue > 0 ? profit / revenue : 0;
}

export function calcTACOS(adSpend: number, totalRevenue: number): number {
  return totalRevenue > 0 ? adSpend / totalRevenue : 0;
}
