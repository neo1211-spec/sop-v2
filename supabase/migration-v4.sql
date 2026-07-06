-- Add Japan & Australia, split NA into US/CA, EU into UK/DE/FR/IT/ES
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_marketplace_check;
ALTER TABLE products ADD CONSTRAINT products_marketplace_check
  CHECK (marketplace IN ('us','ca','uk','de','fr','it','es','jp','au'));

ALTER TABLE checklist_items DROP CONSTRAINT IF EXISTS checklist_items_region_check;
ALTER TABLE checklist_items ADD CONSTRAINT checklist_items_region_check
  CHECK (region IN ('all','us','ca','uk','de','fr','it','es','jp','au'));

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_region_check;
ALTER TABLE users ADD CONSTRAINT users_region_check
  CHECK (region IN ('us','ca','uk','de','fr','it','es','jp','au'));

ALTER TABLE templates DROP CONSTRAINT IF EXISTS templates_region_check;
ALTER TABLE templates ADD CONSTRAINT templates_region_check
  CHECK (region IN ('all','us','ca','uk','de','fr','it','es','jp','au'));

INSERT INTO templates (name, description, is_system_template, region) VALUES
  ('美国新品标准模板', '美国站标准自检流程', true, 'us'),
  ('加拿大新品标准模板', '加拿大站标准自检流程', true, 'ca'),
  ('英国新品标准模板', '英国站标准自检流程', true, 'uk'),
  ('德国新品标准模板', '德国站标准自检流程', true, 'de'),
  ('法国新品标准模板', '法国站标准自检流程', true, 'fr'),
  ('意大利新品标准模板', '意大利站标准自检流程', true, 'it'),
  ('西班牙新品标准模板', '西班牙站标准自检流程', true, 'es'),
  ('日本新品标准模板', '日本站标准自检流程', true, 'jp'),
  ('澳洲新品标准模板', '澳洲站标准自检流程', true, 'au')
ON CONFLICT DO NOTHING;

UPDATE products SET marketplace = 'us' WHERE marketplace = 'na';
UPDATE products SET marketplace = 'uk' WHERE marketplace = 'eu';
UPDATE templates SET region = 'us' WHERE region = 'na';
UPDATE templates SET region = 'uk' WHERE region = 'eu';
