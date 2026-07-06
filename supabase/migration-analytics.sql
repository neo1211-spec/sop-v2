-- ============================================================
-- Amazon Analytics Platform — Database Migration
-- 新增: 店铺、业务报告、广告报告、利润报告
-- ============================================================

-- 1. Stores (店铺)
CREATE TABLE IF NOT EXISTS stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  marketplace TEXT NOT NULL CHECK (marketplace IN ('na', 'eu')),
  region TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed stores
INSERT INTO stores (name, marketplace, region) VALUES
  ('美国站', 'na', 'us-east-1'),
  ('加拿大站', 'na', 'ca-central-1'),
  ('英国站', 'eu', 'eu-west-2'),
  ('德国站', 'eu', 'eu-central-1'),
  ('法国站', 'eu', 'eu-west-3'),
  ('意大利站', 'eu', 'eu-south-1'),
  ('西班牙站', 'eu', 'eu-south-2')
ON CONFLICT DO NOTHING;

-- 2. Enhance products
ALTER TABLE products ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES stores(id);
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '';

-- 3. Business Reports (业务报告)
CREATE TABLE IF NOT EXISTS business_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  units_sold INTEGER DEFAULT 0,
  revenue DECIMAL(12,2) DEFAULT 0,
  sessions INTEGER DEFAULT 0,
  conversion_rate DECIMAL(6,4) DEFAULT 0,
  buy_box_pct DECIMAL(6,4) DEFAULT 0,
  page_views INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, date)
);

CREATE INDEX IF NOT EXISTS idx_business_product_date ON business_reports(product_id, date);
CREATE INDEX IF NOT EXISTS idx_business_date ON business_reports(date);

-- 4. Ad Reports (广告报告)
CREATE TABLE IF NOT EXISTS ad_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  spend DECIMAL(12,2) DEFAULT 0,
  ad_sales DECIMAL(12,2) DEFAULT 0,
  cpc DECIMAL(8,4) DEFAULT 0,
  ctr DECIMAL(6,4) DEFAULT 0,
  acos DECIMAL(6,4) DEFAULT 0,
  roas DECIMAL(6,4) DEFAULT 0,
  orders INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  campaign_name TEXT DEFAULT '',
  campaign_type TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, date, campaign_name)
);

CREATE INDEX IF NOT EXISTS idx_ad_product_date ON ad_reports(product_id, date);
CREATE INDEX IF NOT EXISTS idx_ad_date ON ad_reports(date);

-- 5. Profit Reports (利润表)
CREATE TABLE IF NOT EXISTS profit_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  product_cost DECIMAL(12,2) DEFAULT 0,
  shipping_cost DECIMAL(12,2) DEFAULT 0,
  fba_fee DECIMAL(12,2) DEFAULT 0,
  ad_spend DECIMAL(12,2) DEFAULT 0,
  refund_loss DECIMAL(12,2) DEFAULT 0,
  storage_fee DECIMAL(12,2) DEFAULT 0,
  other_cost DECIMAL(12,2) DEFAULT 0,
  revenue DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, date)
);

CREATE INDEX IF NOT EXISTS idx_profit_product_date ON profit_reports(product_id, date);
CREATE INDEX IF NOT EXISTS idx_profit_date ON profit_reports(date);

-- 6. Add role column to users if not exists (from migration-v2)
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES roles(id);
