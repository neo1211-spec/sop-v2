// ============================================================
// Seed Analytics Data — Demo data for development & testing
// ============================================================

export interface SeedBusinessReport {
  product_id: string;
  date: string;
  units_sold: number;
  revenue: number;
  sessions: number;
  conversion_rate: number;
  buy_box_pct: number;
}

export interface SeedAdReport {
  product_id: string;
  date: string;
  spend: number;
  ad_sales: number;
  cpc: number;
  ctr: number;
  acos: number;
  roas: number;
  orders: number;
  impressions: number;
  clicks: number;
  campaign_name: string;
  campaign_type: string;
}

export interface SeedProfitReport {
  product_id: string;
  date: string;
  product_cost: number;
  shipping_cost: number;
  fba_fee: number;
  ad_spend: number;
  refund_loss: number;
  storage_fee: number;
  other_cost: number;
  revenue: number;
}

function rand(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate 90 days of seed data for given product IDs.
 */
export function generateSeedData(productIds: string[]): {
  business: SeedBusinessReport[];
  ads: SeedAdReport[];
  profit: SeedProfitReport[];
} {
  const business: SeedBusinessReport[] = [];
  const ads: SeedAdReport[] = [];
  const profit: SeedProfitReport[] = [];

  const end = new Date();
  const campaignTypes = ['sp', 'sb', 'sd'];
  const campaignNames = ['自动-广泛', '手动-精准', '品牌-视频', '展示-再营销', '自动-同类'];

  for (const pid of productIds) {
    // Base metrics per product (varies by product)
    const baseRevenue = rand(500, 5000);
    const baseSessions = randInt(200, 3000);
    const baseConvRate = rand(5, 20) / 100;
    const baseCPC = rand(0.3, 2.5);
    const baseACOS = rand(15, 45) / 100;
    const baseCost = baseRevenue * rand(30, 50) / 100;

    for (let daysAgo = 90; daysAgo >= 1; daysAgo--) {
      const d = new Date(end);
      d.setDate(d.getDate() - daysAgo);
      const dateStr = d.toISOString().split('T')[0];

      // Weekends have less traffic
      const dayOfWeek = d.getDay();
      const weekendFactor = (dayOfWeek === 0 || dayOfWeek === 6) ? 0.7 : 1.0;

      // Random daily variation ±30%
      const variation = 1 + (Math.random() - 0.5) * 0.6;

      const revenue = Math.round(baseRevenue * variation * weekendFactor * 100) / 100;
      const unitsSold = randInt(Math.floor(revenue / (baseRevenue / randInt(3, 15))), Math.floor(revenue / (baseRevenue / randInt(8, 25))));
      const sessions = randInt(Math.floor(baseSessions * variation * weekendFactor * 0.5), Math.floor(baseSessions * variation * weekendFactor * 1.5));
      const conversionRate = sessions > 0 ? unitsSold / sessions : 0;

      business.push({
        product_id: pid,
        date: dateStr,
        units_sold: unitsSold,
        revenue,
        sessions,
        conversion_rate: Math.round(conversionRate * 10000) / 10000,
        buy_box_pct: rand(75, 99) / 100,
      });

      // Ad reports — 2-3 campaigns per day
      const numCampaigns = randInt(1, 3);
      for (let c = 0; c < numCampaigns; c++) {
        const spend = rand(5, 80) * variation;
        const adOrders = randInt(0, Math.max(1, Math.floor(unitsSold * 0.4)));
        const adSales = adOrders * rand(15, 40);
        const clicks = randInt(5, Math.floor(spend / baseCPC));
        const impressions = randInt(clicks * 3, clicks * 15);
        const cpc = clicks > 0 ? spend / clicks : 0;
        const ctr = impressions > 0 ? clicks / impressions : 0;
        const acos = adSales > 0 ? spend / adSales : 0;
        const roas = spend > 0 ? adSales / spend : 0;

        ads.push({
          product_id: pid,
          date: dateStr,
          spend: Math.round(spend * 100) / 100,
          ad_sales: Math.round(adSales * 100) / 100,
          cpc: Math.round(cpc * 10000) / 10000,
          ctr: Math.round(ctr * 10000) / 10000,
          acos: Math.round(acos * 10000) / 10000,
          roas: Math.round(roas * 100) / 100,
          orders: adOrders,
          impressions,
          clicks,
          campaign_name: campaignNames[c % campaignNames.length],
          campaign_type: campaignTypes[c % campaignTypes.length],
        });
      }

      const productCost = revenue * rand(25, 40) / 100;
      const fbaFee = revenue * rand(15, 25) / 100;
      const adSpend = ads.filter(a => a.product_id === pid && a.date === dateStr).reduce((s, a) => s + a.spend, 0);
      const shippingCost = revenue * rand(3, 8) / 100;
      const storageFee = revenue * rand(1, 4) / 100;
      const refundLoss = revenue * rand(1, 5) / 100;
      const otherCost = revenue * rand(1, 3) / 100;

      profit.push({
        product_id: pid,
        date: dateStr,
        product_cost: Math.round(productCost * 100) / 100,
        shipping_cost: Math.round(shippingCost * 100) / 100,
        fba_fee: Math.round(fbaFee * 100) / 100,
        ad_spend: Math.round(adSpend * 100) / 100,
        refund_loss: Math.round(refundLoss * 100) / 100,
        storage_fee: Math.round(storageFee * 100) / 100,
        other_cost: Math.round(otherCost * 100) / 100,
        revenue: Math.round(revenue * 100) / 100,
      });
    }
  }

  return { business, ads, profit };
}
