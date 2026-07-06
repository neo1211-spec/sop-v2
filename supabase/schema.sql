-- ============================================================
-- Amazon Listing Checklist — Database Schema for Supabase
-- ============================================================

-- Users table (managed by admin)
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  region TEXT NOT NULL CHECK (region IN ('na', 'eu')),
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Checklist items (admin editable)
CREATE TABLE checklist_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  stage TEXT NOT NULL,
  module TEXT NOT NULL,
  category TEXT NOT NULL,
  region TEXT NOT NULL CHECK (region IN ('all', 'na', 'eu')),
  sort_order INTEGER NOT NULL,
  action TEXT NOT NULL,
  tooltip TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Per-user checklist state
CREATE TABLE checklist_state (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
  completed BOOLEAN DEFAULT false,
  completion_date DATE,
  status TEXT DEFAULT 'not-started',
  notes TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, item_id)
);

-- Indexes
CREATE INDEX idx_checklist_state_user ON checklist_state(user_id);
CREATE INDEX idx_checklist_items_region ON checklist_items(region);
CREATE INDEX idx_checklist_items_stage ON checklist_items(stage);
CREATE INDEX idx_users_username ON users(username);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_state ENABLE ROW LEVEL SECURITY;

-- RLS policies: server-side operations use service_role key (bypasses RLS)
-- These policies are for direct client access (optional)
CREATE POLICY "Users can read own profile" ON users
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "Admins can read all users" ON users
  FOR SELECT USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Anyone can read checklist items" ON checklist_items
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own state" ON checklist_state
  FOR ALL USING (user_id = auth.uid());
