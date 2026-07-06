-- ============================================================
-- Amazon Listing Checklist — Complete Database Setup
-- 在 Supabase SQL Editor 中粘贴并执行此文件
-- https://supabase.com/dashboard/project/dzvnbcbjlcrunteqbssj/sql/new
-- ============================================================

-- 1. Create Tables
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  region TEXT NOT NULL CHECK (region IN ('na', 'eu')),
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS checklist_items (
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

CREATE TABLE IF NOT EXISTS checklist_state (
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

CREATE INDEX IF NOT EXISTS idx_checklist_state_user ON checklist_state(user_id);
CREATE INDEX IF NOT EXISTS idx_checklist_items_region ON checklist_items(region);
CREATE INDEX IF NOT EXISTS idx_checklist_items_stage ON checklist_items(stage);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- 2. Seed Checklist Items (52 items)
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
-- Pre-launch — Listing (common: 20)
('pre-launch', 'listing', '市场分析', 'all', 1, '通过竞品分析表，分析市场情况，确定类目节点（关注小节点流量、佣金差异）和定价，同时做好不同价格策略预案，测算利润情况（不含税成本）', '建议使用Helium 10或Jungle Scout进行竞品分析'),
('pre-launch', 'listing', '关键词', 'all', 2, '通过关键词词库，确定产品核心词（1-3个）/ 流量词 / 转化优质词', '核心词用于标题和Search Term，流量词用于广告投放'),
('pre-launch', 'listing', 'Rufus', 'all', 3, '根据最近似竞品，收集Rufus的反馈结果', 'Rufus是Amazon的AI购物助手，影响产品发现和转化'),
('pre-launch', 'listing', '文案优化', 'all', 4, '标题优化：结合Rufus调整优化，重点词汇放到前面70个字符', '移动端只显示前70-80个字符，核心词+核心卖点必须前置'),
('pre-launch', 'listing', '文案优化', 'all', 5, '五点描述优化：结合Rufus调整优化', '注意字符限制，每点控制在200字符以内，前80字符最关键'),
('pre-launch', 'listing', '文案优化', 'all', 6, 'Description优化：结合Rufus调整优化，需要加入QA内容', 'A+页面中的Description使用HTML标签，加入QA可提升转化'),
('pre-launch', 'listing', '视觉素材', 'all', 7, '图片方案和视频方案确认（主图、副图、A+、视频）', '主图必须是纯白底；至少6张副图+1个视频；A+模块至少7个'),
('pre-launch', 'listing', '后台设置', 'all', 8, 'Search Term优化：结合Rufus，优化场景化搜索词，避免传统关键词堆砌', 'Amazon已明确禁止关键词堆砌，使用语义化的搜索词组'),
('pre-launch', 'listing', '定价', 'all', 9, '价格和B2B价格确定：通过竞品分析表和利润情况确定最终定价', 'B2B价格通常比零售价低10-15%，用于企业批量采购'),
('pre-launch', 'listing', '后台设置', 'all', 10, 'Special Feature填写：可结合Rufus，写入产品核心痛点解决方案', 'Special Feature显示在bullet points上方，移动端最显眼'),
('pre-launch', 'listing', '后台设置', 'all', 11, '属性界面完善：确保搜索页面的所有筛选项都补充完整', '缺失的属性会导致产品在筛选时被排除，影响曝光'),
('pre-launch', 'listing', 'Review', 'all', 12, '确认各个站点做Vine的数量和计划', 'Vine最多30个/ASIN，新品建议至少做10-15个Vine Review'),
('pre-launch', 'listing', '品牌', 'all', 13, '品牌旗舰店：新增产品展示模块以及美化品牌旗舰店', '品牌旗舰店是SB广告的落地页，良好旗舰店提升转化'),
('pre-launch', 'listing', '品牌', 'all', 14, '品牌A+页面：新增产品A+以及美化', 'A+内容可提升最多10%的转化率'),
('pre-launch', 'listing', '关联销售', 'all', 15, 'New Model：添加同系列同品牌的产品关联', 'New Model功能可在老品页面展示新品链接，流量互通'),
('pre-launch', 'listing', '关联销售', 'all', 16, '捆绑促销：添加同系列捆绑促销链接', '虚拟捆绑（Virtual Bundle）不需要实际打包，可提升客单价'),
('pre-launch', 'listing', '关联销售', 'all', 17, 'A+关联框：在同系列产品A+页面中新增关联模块', 'Comparison Chart模块可实现跨ASIN导流'),
('pre-launch', 'listing', '上架设置', 'all', 18, '设置开售时间：未开始推广前，开售时间先延后', '避免Listing在未准备好时就被公开，导致新品期浪费'),
('pre-launch', 'listing', '视觉素材', 'all', 19, '品牌广告素材：准备AI生成的品牌广告图片素材', 'SB和SD广告需要不同尺寸素材，提前准备1200x628等规格'),
('pre-launch', 'listing', '物流', 'all', 20, '头程时间和数量确认：全球售卖的产品需提前确定各站点发货数量，避免单站点库存冗余', '欧洲泛欧计划需提前规划各仓库分配；北美NARF可共享库存'),

-- Pre-launch — Advertising (1)
('pre-launch', 'advertising', '广告框架', 'all', 30, '制定不同SP、SB、SD广告框架和预算结构', 'SP自动广告跑词，SP精准打排名，SB品牌曝光，SD再营销'),

-- Initial Promotion — Listing (4)
('initial-promotion', 'listing', '促销', 'all', 40, '设置Promotion：买2 save 10% OFF，不需要Code码', '无Code码促销显示在Listing页面，直接提升转化'),
('initial-promotion', 'listing', '促销', 'all', 41, '品牌促销：针对不同流量层级设置品牌定制促销', '品牌定制促销只对特定ASIN潜在买家展示'),
('initial-promotion', 'listing', '内容营销', 'all', 42, '内容创作者计划：长期积累优质红人，后续集中给其他新品使用', 'Amazon Creator Connections可设置10-15%佣金'),
('initial-promotion', 'listing', '内容营销', 'all', 43, '买家秀：准备至少3个买家秀视频，剩余给内容创作者积累', '买家秀视频显示在Listing图片位，对转化率影响显著'),

-- Initial Promotion — Advertising (2)
('initial-promotion', 'advertising', '广告优化', 'all', 50, 'SP广告优化：根据实际情况决定是否开启分时调价、智能提高预算等', '分时调价需基于出单时段数据，新品前2周全天投放'),
('initial-promotion', 'advertising', '广告优化', 'all', 51, 'SB/SBV广告优化：手机端比重逐步提高，每个新品需结合SP和SB完善广告矩阵', '手机端广告位占比超60%，SBV视频CTR远高于静态图片'),

-- Scale Promotion — Listing (6)
('scale-promotion', 'listing', '页面优化', 'all', 60, '根据转化数据判断是否需要进行AB Test，标题和五点等Listing是否需要调整卖点重心', 'Amazon管理您的实验功能可免费A/B测试，一次只测一个变量'),
('scale-promotion', 'listing', '关键词', 'all', 61, '关键词点击份额跟踪：留意关键词点击份额，定期跟踪，周会汇报', '使用Brand Analytics中的Search Query Performance报告'),
('scale-promotion', 'listing', '促销', 'all', 62, 'DEAL提报：检查是否满足提报Deal的条件并提交', 'LD需4星+10+Review+30天内最低价；7DD需$300+日销'),
('scale-promotion', 'listing', '产品策略', 'all', 63, '变体评估：根据广告数据和市场需求，判断是否需要新增变体（颜色/尺寸等）', '新增变体可利用老ASIN Review积累，需确保变体主题合规'),
('scale-promotion', 'listing', '促销', 'all', 64, '站外促销评估：是否需要通过站外渠道（Deal站、社媒、KOL）提高销量', '建议通过2步链接或单独SKU进行，避免影响站内转化'),
('scale-promotion', 'listing', '产品策略', 'all', 65, '划线价策略：评估是否需要在不同店铺做跟卖SKU以提高动销', '确保划线价符合Amazon定价政策，不超过市场价120%'),

-- EU-Specific (11)
('pre-launch', 'listing', '税务合规', 'eu', 101, '【欧洲】VAT注册确认：确认各目标站点VAT号已下号并绑定（UK/DE/FR/IT/ES/NL/PL等）', '泛欧计划需要7国VAT；EFN可仅注册一国但费用更高'),
('pre-launch', 'listing', '合规', 'eu', 102, '【欧洲】欧代（EU Responsible Person）信息确认：产品包装和Listing上有欧盟负责人信息', 'GPSR法规（2024.12.13生效）强制要求'),
('pre-launch', 'listing', '合规', 'eu', 103, '【欧洲】英代（UK Responsible Person）信息确认：确保产品符合英国市场准入要求', '脱欧后英国独立监管，需英国境内负责人'),
('pre-launch', 'listing', '合规', 'eu', 104, '【欧洲】CE/UKCA认证确认：确认产品是否需要CE/UKCA标志，证书是否有效', '电子、玩具、机械等大多数品类需要CE，保存DoC备查'),
('pre-launch', 'listing', '环保合规', 'eu', 105, '【欧洲】WEEE注册（德国）：电子电器类产品需确认WEEE注册号', '德国WEEE强制要求，EAR基金会注册'),
('pre-launch', 'listing', '环保合规', 'eu', 106, '【欧洲】EPR包装法注册：德国LUCID包装法、法国Triman标识等', '德国包装法（VerpackG）强制注册LUCID'),
('pre-launch', 'listing', '合规', 'eu', 107, '【欧洲】GPSR（通用产品安全法规）合规：产品标签、追溯信息和警告标识符合要求', '2024.12.13起强制，需欧盟负责人+可追溯信息+当地语言警告'),
('pre-launch', 'listing', '合规', 'eu', 108, '【欧洲】REACH合规检查：确认产品不含高关注物质（SVHC）', '需提供REACH合规声明，高风险品类需严格测试'),
('pre-launch', 'listing', '本地化', 'eu', 109, '【欧洲】多语言Listing准备：确认各站点Listing语言版本（DE/FR/IT/ES/NL/PL/SE等）', '使用Amazon建立国际商品信息工具同步翻译'),
('pre-launch', 'listing', '合规', 'eu', 110, '【欧洲】产品责任险确认：确认是否已购买并上传至Amazon', '月销超阈值后强制，建议新品上线前配置'),
('pre-launch', 'listing', '售后', 'eu', 111, '【欧洲】欧盟远程销售退货政策确认：14天无理由退货设置正确', '需提供当地语言的退货说明'),

-- NA-Specific (8)
('pre-launch', 'listing', '认证合规', 'na', 201, '【北美】FCC认证确认：电子类产品确认是否需要FCC认证及证书有效性', '所有发射射频能量的电子产品（WiFi/蓝牙等）需FCC'),
('pre-launch', 'listing', '认证合规', 'na', 202, '【北美】FDA合规检查：食品、膳食补充剂、化妆品、医疗器械等品类确认FDA注册', '食品需FDA Facility Registration；化妆品需MoCRA注册'),
('pre-launch', 'listing', '认证合规', 'na', 203, '【北美】California Prop 65警告：确认产品是否需要65号提案警告标签', '含铅、镉、邻苯二甲酸酯等900+物质需标注'),
('pre-launch', 'listing', '知识产权', 'na', 204, '【北美】商标注册确认（USPTO）：确认美国商标是否已下证或至少已受理', '已注册商标才能用Brand Registry全部功能'),
('pre-launch', 'listing', '认证合规', 'na', 205, '【北美】UL/ETL认证：电子电器类产品确认是否需要NRTL安全认证', 'Amazon美国站对插电产品强烈建议NRTL认证'),
('pre-launch', 'listing', '税务', 'na', 206, '【北美】各州销售税Nexus评估：确认哪些州有库存/仓储，是否触发代缴义务', 'Amazon已自动代收大部分州销售税，但需了解定价影响'),
('pre-launch', 'listing', '合规', 'na', 207, '【北美】原产国标识确认：产品及包装上有Made in China等原产国标识', '美国CBP要求所有进口商品标注原产国'),
('pre-launch', 'listing', '认证合规', 'na', 208, '【北美】CPSIA/CPC认证（如适用）：儿童产品确认是否需要CPC证书', '12岁以下儿童产品需CPC证书+CPSC认可实验室测试');

-- 3. Create default admin user (password: admin123)
INSERT INTO users (username, password_hash, region, is_admin) VALUES
('admin', '$2b$12$Er.lZAWGYy5djD.Tswp/2OeMvt5mKN0pX0CrcGoaEQMglOj/wwYIq', 'na', true);
