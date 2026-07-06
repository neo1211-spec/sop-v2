-- V8: 权限重构 — 区域管理员 + 备注角色增强
-- region_scope: 'all'=超级管理员, 'na'=北美, 'eu'=欧洲, 'jp'=日本, 'au'=澳洲

ALTER TABLE users ADD COLUMN IF NOT EXISTS region_scope TEXT DEFAULT 'all';
ALTER TABLE users ADD COLUMN IF NOT EXISTS managed_sites TEXT[] DEFAULT '{}';

-- 更新现有用户：super_admin → all, admin → all (向后兼容), operator → 不限制
UPDATE users SET region_scope = 'all' WHERE role_id IN (SELECT id FROM roles WHERE name IN ('super_admin', 'admin'));
UPDATE users SET region_scope = 'all' WHERE region_scope IS NULL;

COMMENT ON COLUMN users.region_scope IS '管理员区域范围: all/na/eu/jp/au';
COMMENT ON COLUMN users.managed_sites IS '可管理的站点列表，如{us,ca}';
