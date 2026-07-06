-- V3: Shipping + Profit + Notifications + Manager Notes
-- Run in Supabase SQL Editor

-- 1. Product shipping timeline
CREATE TABLE IF NOT EXISTS product_timeline (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  planned_ship_date DATE,
  actual_ship_date DATE,
  image_req_date DATE,
  image_done_date DATE,
  label_done_date DATE,
  arrived_date DATE,
  listed_date DATE,
  promoted_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Profit calculation
CREATE TABLE IF NOT EXISTS profit_calc (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  spu TEXT DEFAULT '',
  asin TEXT DEFAULT '',
  sku TEXT DEFAULT '',
  cost_product NUMERIC(10,2) DEFAULT 0,
  cost_packaging NUMERIC(10,2) DEFAULT 0,
  cost_logistics NUMERIC(10,2) DEFAULT 0,
  cost_advertising NUMERIC(10,2) DEFAULT 0,
  fee_estimated NUMERIC(10,2) DEFAULT 0,
  fee_actual NUMERIC(10,2) DEFAULT 0,
  fba_estimated NUMERIC(10,2) DEFAULT 0,
  fba_actual NUMERIC(10,2) DEFAULT 0,
  margin_estimated NUMERIC(5,2) DEFAULT 0,
  margin_actual NUMERIC(5,2) DEFAULT 0,
  notes TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id)
);

-- 3. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  spu TEXT DEFAULT '',
  title TEXT NOT NULL,
  body TEXT DEFAULT '',
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Note type for manager notes / risk warnings
ALTER TABLE notes ADD COLUMN IF NOT EXISTS note_type TEXT DEFAULT 'general' CHECK (note_type IN ('general', 'risk', 'manager'));
ALTER TABLE notes ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES users(id);

-- 5. Product status extensions
ALTER TABLE products ADD COLUMN IF NOT EXISTS shipping_status TEXT DEFAULT 'not_shipped' CHECK (shipping_status IN ('not_shipped', 'shipped', 'in_transit', 'arrived', 'listed', 'promoted'));
ALTER TABLE products ADD COLUMN IF NOT EXISTS spu TEXT DEFAULT '';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_product ON notifications(product_id);
CREATE INDEX IF NOT EXISTS idx_products_shipping ON products(shipping_status);
CREATE INDEX IF NOT EXISTS idx_notes_type ON notes(note_type);
