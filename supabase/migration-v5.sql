-- ============================================================
-- V5: 项目管理系统升级
-- 1. 简化阶段 (删除 scale-promotion)
-- 2. 新增项目维度 (project_code, project_status, health)
-- 3. 扩展 product_timeline (新增节点+负责人)
-- 4. 新增 checklist 分类
-- ============================================================

-- ── 1. 简化阶段：合并 scale-promotion → initial-promotion ──
UPDATE checklist_items SET stage = 'initial-promotion' WHERE stage = 'scale-promotion';
ALTER TABLE checklist_items DROP CONSTRAINT IF EXISTS checklist_items_stage_check;
ALTER TABLE checklist_items ADD CONSTRAINT checklist_items_stage_check CHECK (stage IN ('pre-launch', 'initial-promotion'));

-- ── 2. 项目维度 ──
ALTER TABLE products ADD COLUMN IF NOT EXISTS project_code TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS project_status TEXT DEFAULT 'pending'
  CHECK (project_status IN ('pending', 'in_progress', 'launched', 'completed', 'paused'));
ALTER TABLE products ADD COLUMN IF NOT EXISTS health TEXT DEFAULT 'green'
  CHECK (health IN ('green', 'yellow', 'red'));

-- 迁移现有数据：有进度 → 进行中，进度100% → 已完成
UPDATE products SET project_status = 'in_progress' WHERE status = 'active' AND project_status = 'pending';
UPDATE products SET project_status = 'completed' WHERE status = 'completed' AND project_status = 'pending';

-- ── 3. 扩展 product_timeline 节点 + 负责人 ──
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS planned_listing_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_listing_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS planned_ad_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_ad_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS planned_logistics_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_logistics_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS planned_launch_date DATE;
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS actual_launch_date DATE;

-- 负责人字段
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS ship_owner UUID REFERENCES users(id);
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS image_owner UUID REFERENCES users(id);
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS listing_owner UUID REFERENCES users(id);
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS ad_owner UUID REFERENCES users(id);
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS logistics_owner UUID REFERENCES users(id);
ALTER TABLE product_timeline ADD COLUMN IF NOT EXISTS launch_owner UUID REFERENCES users(id);

-- ── 4. 操作日志增加 project_code ──
ALTER TABLE operation_logs ADD COLUMN IF NOT EXISTS project_code TEXT DEFAULT '';

-- ── 5. 索引 ──
CREATE INDEX IF NOT EXISTS idx_products_project_status ON products(project_status);
CREATE INDEX IF NOT EXISTS idx_products_health ON products(health);
CREATE INDEX IF NOT EXISTS idx_products_project_code ON products(project_code);
