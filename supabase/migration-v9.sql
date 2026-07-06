-- V9: 品牌管理 + 现有数据修正
CREATE TABLE IF NOT EXISTS brands (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  marketplace TEXT DEFAULT 'all',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_brands_name ON brands(name);

-- 迁移现有产品中的品牌到 brands 表
INSERT INTO brands (name) SELECT DISTINCT brand FROM products WHERE brand IS NOT NULL AND brand != '' ON CONFLICT (name) DO NOTHING;
