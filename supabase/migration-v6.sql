-- ============================================================
-- V6: 深度重构 — 7大环节时间线 + Vine统计 + 异常规则重定义
-- ============================================================

-- ── 1. product_timeline: 新增7大核心环节字段 ──
-- 图片方案
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_img_design_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_img_design_date DATE;
-- 数据迁移：旧 image_req_date → plan_img_design_date
UPDATE product_timeline SET plan_img_design_date = image_req_date WHERE plan_img_design_date IS NULL AND image_req_date IS NOT NULL;
UPDATE product_timeline SET actual_img_design_date = image_done_date WHERE actual_img_design_date IS NULL AND image_done_date IS NOT NULL;

-- 主附图完成（全新字段）
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_main_images_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_main_images_date DATE;

-- A+完成（全新字段）
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_aplus_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_aplus_date DATE;

-- 发货
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_shipping_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_shipping_date DATE;
-- 数据迁移：旧 planned_ship_date → plan_shipping_date
UPDATE product_timeline SET plan_shipping_date = planned_ship_date WHERE plan_shipping_date IS NULL AND planned_ship_date IS NOT NULL;
UPDATE product_timeline SET actual_shipping_date = actual_ship_date WHERE actual_shipping_date IS NULL AND actual_ship_date IS NOT NULL;

-- 到货/入仓
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_arrival_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_arrival_date DATE;
-- 数据迁移：旧 arrived_date → actual_arrival_date
UPDATE product_timeline SET actual_arrival_date = arrived_date WHERE actual_arrival_date IS NULL AND arrived_date IS NOT NULL;

-- 提交测评（全新字段）
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_review_vines_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_review_vines_date DATE;

-- 首次开广告
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS plan_ads_launch_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_ads_launch_date DATE;
-- 数据迁移：旧 planned_ad_date → plan_ads_launch_date
UPDATE product_timeline SET plan_ads_launch_date = planned_ad_date WHERE plan_ads_launch_date IS NULL AND planned_ad_date IS NOT NULL;
UPDATE product_timeline SET actual_ads_launch_date = actual_ad_date WHERE actual_ads_launch_date IS NULL AND actual_ad_date IS NOT NULL;

-- ── 2. Vine 统计子表 ──
CREATE TABLE IF NOT EXISTS vine_stats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  site TEXT NOT NULL CHECK (site IN ('US','UK','DE','FR','IT','ES','JP','CA','AU')),
  vine_quantity INTEGER DEFAULT 0,
  vine_fee_local NUMERIC(10,2) DEFAULT 0,
  local_currency TEXT DEFAULT 'USD' CHECK (local_currency IN ('USD','GBP','EUR','JPY','CAD','AUD')),
  custom_vine_fee_rmb NUMERIC(10,2) DEFAULT 0,
  exchange_rate NUMERIC(8,4) DEFAULT 7.0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vine_stats_product ON vine_stats(product_id);
CREATE INDEX IF NOT EXISTS idx_vine_stats_site ON vine_stats(site);
-- 每个产品每个站点只有一条记录
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vine_stats_product_site_uniq') THEN
    ALTER TABLE vine_stats ADD CONSTRAINT vine_stats_product_site_uniq UNIQUE (product_id, site);
  END IF;
END $$;
