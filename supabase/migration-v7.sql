-- ============================================================
-- V7: 动态步骤配置 — project_stages + project_stage_dates
-- ============================================================

-- ── 1. 步骤定义表 ──
CREATE TABLE IF NOT EXISTS project_stages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  mode TEXT DEFAULT 'dual' CHECK (mode IN ('single','dual')),
  icon TEXT DEFAULT '⏳',
  color TEXT DEFAULT '#6b7280',
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. 步骤日期表（每个产品每步骤一条记录） ──
CREATE TABLE IF NOT EXISTS project_stage_dates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  stage_id UUID REFERENCES project_stages(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  planned_date DATE,
  actual_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(stage_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_psd_product ON project_stage_dates(product_id);
CREATE INDEX IF NOT EXISTS idx_psd_stage ON project_stage_dates(stage_id);

-- ── 3. 种子默认7大步骤 ──
INSERT INTO project_stages (key, name, sort_order, mode, icon, color) VALUES
  ('img_design',   '图片方案',   1, 'single', '🎨', '#ec4899'),
  ('main_images',  '主附图完成', 2, 'single', '🖼️', '#f97316'),
  ('aplus',        'A+完成',     3, 'single', '📐', '#8b5cf6'),
  ('shipping',     '发货',       4, 'dual',   '📦', '#3b82f6'),
  ('arrival',      '到货/入仓',  5, 'dual',   '🏭', '#06b6d4'),
  ('review_vines', '提交测评',   6, 'dual',   '⭐', '#10b981'),
  ('ads_launch',   '首次开广告', 7, 'single', '📢', '#ef4444')
ON CONFLICT (key) DO NOTHING;

-- ── 4. 迁移旧 product_timeline 数据到新表 ──
-- 4a. single模式: actual_img_design_date → project_stage_dates
INSERT INTO project_stage_dates (stage_id, product_id, actual_date)
SELECT s.id, pt.product_id, pt.actual_img_design_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'img_design'
WHERE pt.actual_img_design_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET actual_date = EXCLUDED.actual_date;

-- 4b. single: actual_main_images_date
INSERT INTO project_stage_dates (stage_id, product_id, actual_date)
SELECT s.id, pt.product_id, pt.actual_main_images_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'main_images'
WHERE pt.actual_main_images_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET actual_date = EXCLUDED.actual_date;

-- 4c. single: actual_aplus_date
INSERT INTO project_stage_dates (stage_id, product_id, actual_date)
SELECT s.id, pt.product_id, pt.actual_aplus_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'aplus'
WHERE pt.actual_aplus_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET actual_date = EXCLUDED.actual_date;

-- 4d. dual: shipping (plan + actual)
INSERT INTO project_stage_dates (stage_id, product_id, planned_date, actual_date)
SELECT s.id, pt.product_id, pt.plan_shipping_date, pt.actual_shipping_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'shipping'
WHERE pt.plan_shipping_date IS NOT NULL OR pt.actual_shipping_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET planned_date = EXCLUDED.planned_date, actual_date = EXCLUDED.actual_date;

-- 4e. dual: arrival (plan + actual)
INSERT INTO project_stage_dates (stage_id, product_id, planned_date, actual_date)
SELECT s.id, pt.product_id, pt.plan_arrival_date, pt.actual_arrival_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'arrival'
WHERE pt.plan_arrival_date IS NOT NULL OR pt.actual_arrival_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET planned_date = EXCLUDED.planned_date, actual_date = EXCLUDED.actual_date;

-- 4f. dual: review_vines (plan + actual)
INSERT INTO project_stage_dates (stage_id, product_id, planned_date, actual_date)
SELECT s.id, pt.product_id, pt.plan_review_vines_date, pt.actual_review_vines_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'review_vines'
WHERE pt.plan_review_vines_date IS NOT NULL OR pt.actual_review_vines_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET planned_date = EXCLUDED.planned_date, actual_date = EXCLUDED.actual_date;

-- 4g. single: ads_launch (actual only)
INSERT INTO project_stage_dates (stage_id, product_id, actual_date)
SELECT s.id, pt.product_id, pt.actual_ads_launch_date
FROM product_timeline pt
JOIN project_stages s ON s.key = 'ads_launch'
WHERE pt.actual_ads_launch_date IS NOT NULL
ON CONFLICT (stage_id, product_id) DO UPDATE SET actual_date = EXCLUDED.actual_date;
