-- ============================================================
-- Amazon Checklist V2 — Database Migration
-- 产品管理 + RBAC + 备注图片 + 模板锁定 + 操作日志
-- ============================================================

-- 1. Roles & Permissions
CREATE TABLE IF NOT EXISTS roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,           -- super_admin, admin, operator
  display_name TEXT NOT NULL,           -- 超级管理员, 管理员, 运营
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,            -- view_all_products, edit_all_products, etc.
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 2. Templates
CREATE TABLE IF NOT EXISTS templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  is_system_template BOOLEAN DEFAULT false,
  region TEXT NOT NULL CHECK (region IN ('all', 'na', 'eu')),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Template items — which checklist items belong to which template
CREATE TABLE IF NOT EXISTS template_items (
  template_id UUID REFERENCES templates(id) ON DELETE CASCADE,
  item_id UUID REFERENCES checklist_items(id) ON DELETE CASCADE,
  PRIMARY KEY (template_id, item_id)
);

-- 3. Products
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  asin TEXT DEFAULT '',
  sku TEXT DEFAULT '',
  brand TEXT DEFAULT '',
  marketplace TEXT NOT NULL CHECK (marketplace IN ('na', 'eu')),
  owner_id UUID REFERENCES users(id),
  template_id UUID REFERENCES templates(id),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Notes with images
CREATE TABLE IF NOT EXISTS notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  check_item_id UUID REFERENCES checklist_items(id) ON DELETE CASCADE,
  content TEXT DEFAULT '',
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS note_images (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  note_id UUID REFERENCES notes(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Operation Logs
CREATE TABLE IF NOT EXISTS operation_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  username TEXT,
  action_time TIMESTAMPTZ DEFAULT NOW(),
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT,
  check_item_name TEXT,
  action_type TEXT,                     -- status_change, product_create, note_add, etc.
  old_value TEXT,
  new_value TEXT,
  details TEXT
);

CREATE INDEX IF NOT EXISTS idx_logs_user ON operation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_product ON operation_logs(product_id);
CREATE INDEX IF NOT EXISTS idx_logs_time ON operation_logs(action_time);
CREATE INDEX IF NOT EXISTS idx_products_owner ON products(owner_id);
CREATE INDEX IF NOT EXISTS idx_products_marketplace ON products(marketplace);

-- 6. Add role column to users (keeps backward compat with is_admin)
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES roles(id);

-- ============================================================
-- Seed Data
-- ============================================================

-- Roles
INSERT INTO roles (name, display_name) VALUES
  ('super_admin', '超级管理员'),
  ('admin', '管理员'),
  ('operator', '运营')
ON CONFLICT (name) DO NOTHING;

-- Permissions
INSERT INTO permissions (code, display_name) VALUES
  ('view_all_products', '查看所有产品'),
  ('edit_all_products', '编辑所有产品'),
  ('manage_templates', '管理模板'),
  ('manage_roles', '管理角色权限'),
  ('manage_users', '管理用户'),
  ('manage_system', '管理系统设置'),
  ('manage_sites', '管理站点'),
  ('view_logs', '查看操作日志')
ON CONFLICT (code) DO NOTHING;

-- Assign permissions to roles
DO $$
DECLARE
  super_id UUID; admin_id UUID; op_id UUID;
BEGIN
  SELECT id INTO super_id FROM roles WHERE name = 'super_admin';
  SELECT id INTO admin_id FROM roles WHERE name = 'admin';
  SELECT id INTO op_id FROM roles WHERE name = 'operator';

  -- Super Admin: all permissions
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT super_id, id FROM permissions
  ON CONFLICT DO NOTHING;

  -- Admin: view_all + edit_all
  INSERT INTO role_permissions (role_id, permission_id)
  SELECT admin_id, id FROM permissions WHERE code IN ('view_all_products', 'edit_all_products')
  ON CONFLICT DO NOTHING;

  -- Operator: no special permissions (data isolation by owner_id)
END $$;

-- Default templates
INSERT INTO templates (name, description, is_system_template, region) VALUES
  ('北美新品标准模板', '北美站点标准自检流程', true, 'na'),
  ('欧洲新品标准模板', '欧洲站点标准自检流程', true, 'eu')
ON CONFLICT DO NOTHING;

-- Link all 'all' + 'na' items to NA template
INSERT INTO template_items (template_id, item_id)
SELECT t.id, ci.id
FROM templates t, checklist_items ci
WHERE t.name = '北美新品标准模板'
  AND ci.region IN ('all', 'na')
ON CONFLICT DO NOTHING;

-- Link all 'all' + 'eu' items to EU template
INSERT INTO template_items (template_id, item_id)
SELECT t.id, ci.id
FROM templates t, checklist_items ci
WHERE t.name = '欧洲新品标准模板'
  AND ci.region IN ('all', 'eu')
ON CONFLICT DO NOTHING;

-- Upgrade existing admin to super_admin role
UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'super_admin')
WHERE is_admin = true AND role_id IS NULL;

-- Set default role for non-admin users
UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'operator')
WHERE is_admin = false AND role_id IS NULL;
