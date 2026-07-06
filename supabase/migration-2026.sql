-- ============================================================
-- 2026 版 Amazon 新品上架自检标准 — 数据库升级
-- ============================================================

-- Step 1: 删除旧模板关联（后续重建）
DELETE FROM template_items;

-- Step 2: 删除所有旧检查项
DELETE FROM checklist_items;

-- Step 3: 插入 2026 版完整检查项（56 项）

-- ============================================
-- STAGE 1: PRE-LAUNCH — Listing
-- ============================================

-- 市场分析
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '市场分析', 'all', 1, '通过竞品分析表，分析市场情况，确定类目节点（关注小节点流量、佣金差异）和定价，同时做好不同价格策略预案，测算利润情况（不含税成本）', '建议使用Helium 10或Jungle Scout进行竞品分析，重点关注TOP20竞品的价格带分布和月销量');

-- AI 语义理解与结构化属性（新分类）
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', 'AI语义理解', 'all', 5, 'COSMO 知识图谱属性完整度检查：确保 Listing 后台所有 Category-Specific Attributes（如 Target Audience、Occasion、Material、Care Instructions 等）100% 填写完整，确保产品能被 Amazon 知识图谱正确索引', 'COSMO 算法依赖结构化属性进行实体匹配。每缺失一个属性 = 损失一条语义搜索路径。使用「管理库存 → 编辑 → 更多详情」逐项核查'),
('pre-launch', 'listing', 'AI语义理解', 'all', 6, 'Rufus 语义埋词与场景化 FAQ 布局：在五点、Description、A+ 中埋入消费者最常向 Rufus 提出的比较性/场景化问题（如"XX vs YY 哪个更适合户外？"），让 Rufus 优先抓取产品作为答案来源', '2026年 60%+ 的搜索始于 Rufus 对话。用品牌分析 → 搜索查询性能 中的长尾问题反推 FAQ 话术，每个卖点后跟一句场景化解释'),
('pre-launch', 'listing', 'AI语义理解', 'all', 7, '标题归因矩阵优化：标题中的每个词必须有对应的后台属性字段支撑，形成「词 → 属性 → 知识图谱」的三角验证，避免出现后台属性未覆盖的孤立关键词', 'COSMO 对标题分词后，会去后台属性中验证词的合法性。未在属性中出现过的词权重极低');

-- 关键词（COSMO 驱动）
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '关键词', 'all', 10, 'COSMO 语义关键词矩阵：基于竞品 ASIN 的 Product Opportunity Explorer（商机探测器）数据，列出 3-5 个核心购买意向场景（如"gift for elderly mom with arthritis"）而非孤立的搜索词，确保覆盖 COSMO 的意图图谱', '告别堆砌搜索词。COSMO 理解购买意图而非词频。从商机探测器导出 Top Clicked ASIN 的 Customer Needs 字段，提取场景化购买动机');

-- Rufus
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', 'Rufus', 'all', 15, 'Rufus 竞品推荐分析：模拟消费者向 Rufus 提问 5-10 个核心购买场景问题，记录 Rufus 推荐了哪些竞品以及推荐理由，反推自家 Listing 的语义缺失', 'Rufus 是 Amazon 的生成式 AI 购物助手，已深度整合到搜索、详情页、购物车。Rufus 推荐谁 = 谁有最高的语义相关性得分');

-- 视觉素材（2026 升级版）
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '视觉素材', 'all', 20, '主图合规审核：纯白底（RGB 255,255,255），产品占比 ≥85%，无任何文字/Logo/牛皮癣/阴影/道具，主图分辨率 ≥1600x1600px，支持缩放功能', '2026 Q2 起 Amazon 严查主图不合规。违反将直接 Suppress Listing。用 Amazon 官方的「图像合规检查工具」预审'),
('pre-launch', 'listing', '视觉素材', 'all', 21, '3D 模型与沉浸式购物准备：检查是否上传了产品 3D 模型（.glb / .gltf 格式），确保"View in Your Room"功能可用，在 Rufus AR 推荐中具备可见性', '3D 模型有效提升转化率 2-3 倍，并被 Rufus 在 AR 推荐中优先展示。目前仅在品牌备案店铺可用，但占未来权重越来越大'),
('pre-launch', 'listing', '视觉素材', 'all', 22, 'AI 生成场景图真实性质检：如使用 AI 生成场景图，必须逐张审查——产品形态/颜色/材质是否与实物一致，避免被判定为"虚假宣传"', 'Amazon 已在 2025 年底更新了 AI 生成内容政策。AI 图中产品细节不能与实拍主图产生偏差。建议每张 AI 图旁边放一张实拍对照'),
('pre-launch', 'listing', '视觉素材', 'all', 23, '视频矩阵合规审核：主图视频+至少 3 个买家秀视频，检查视频中无竞品提及、无虚假功能演示、无未授权音乐/字体版权、无敏感词汇（如"guaranteed""FDA approved"等）', '视频是 Rufus 最高权重的推荐信号之一。Amazon Brand Analytics 中的 Video Performance 可追踪视频转化率'),
('pre-launch', 'listing', '视觉素材', 'all', 24, '品牌广告素材 AI 创意库：准备至少 3 组 Amazon AI Creative（AI 生成图片/视频广告素材），覆盖不同使用场景和人群，并确保通过 AI 素材合规审核', '使用 Amazon Ads 控制台中的「AI Creative Studio」生成，大幅降低素材成本。但需人工检查 AI 生成内容不包含不实功能演示');

-- 文案优化
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '文案优化', 'all', 30, '五点描述优化：每个卖点采用「功能 + 场景 + Rufus 语义桥接」三段式写法，确保覆盖 COSMO 的多维度购买意图', '每点控制在200字符以内。第一句直接回答一个消费者核心问题（适合 Rufus 抓取），后跟产品功能支撑'),
('pre-launch', 'listing', '文案优化', 'all', 31, 'Description + A+ 内容矩阵：Description 中加入结构化 QA 板块（至少 5 组常见问题），A+ 模块使用 Premium A+（如适用）并嵌入 Comparison Chart 实现跨 ASIN 导流', 'Description 中的 QA 是 Rufus 最直接的训练语料。A+ 模块最少 7 个，尽量使用「标准图文」「对比表」「视频模块」三种核心模块');

-- 后台设置
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '后台设置', 'all', 35, 'Search Term 语义化填写：使用完整的场景化短语而非孤立关键词（如"lightweight portable blender for travel gym"而非"blender portable lightweight"），充分利用 250 字节限制', '2026 年 Search Term 权重虽下降但仍影响长尾匹配。禁止品牌名、ASIN、主观最高级词。使用连字符和空格分隔语义单元'),
('pre-launch', 'listing', '后台设置', 'all', 36, 'Category-Specific Attributes 100% 填充：逐项填写所有「推荐」和「必需」的类目特定属性（包括尺寸图、材质成分、适用人群、使用场景、护理说明等），特别注意移动端专属属性字段', '对照 Category Listing Report (CLR) 逐项核查。移动端属性字段（Mobile-Exclusive Attributes）影响 App 端搜索排名'),
('pre-launch', 'listing', '后台设置', 'all', 37, 'Special Feature 填写：结合 Rufus 语义数据，写入产品核心痛点解决方案，使用场景化语言而非功能列表', 'Special Feature 显示在 bullet points 上方，移动端最显眼。用"解决 [XX场景] 的 [XX痛点]"话术');

-- 定价
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '定价', 'all', 40, '价格和 B2B 价格确定：通过竞品分析表和利润情况确定最终定价，确保 List Price 有过去 90 天内至少 30 天的实际销售记录支撑', 'B2B 价格通常比零售价低 10-15%。避免提价后立即打折——这会被判定为操纵参考价，导致 Buy Box 丢失');

-- Review
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', 'Review', 'all', 45, '确认各个站点做 Vine 的数量和计划，预备催评模板', 'Vine 最多 30 个/ASIN，新品建议至少做 10-15 个。Vine Review 也是 Rufus 的训练数据来源，高质量 Review 影响 AI 推荐');

-- 品牌
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '品牌', 'all', 50, '品牌旗舰店：新增产品展示模块以及美化品牌旗舰店，确保移动端和桌面端体验一致', '品牌旗舰店是 SB 广告的落地页。2026 年品牌旗舰店支持 AI 个性化布局，建议开启'),
('pre-launch', 'listing', '品牌', 'all', 51, 'Premium A+ 页面（如适用）：使用 Premium A+ 替代标准 A+，利用视频模块、轮播图、问答模块等高级组件提升交互', 'Premium A+ 需要品牌备案且所有 ASIN 均有已发布的标准 A+。提升转化率可达 15-20%');

-- 关联销售
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '关联销售', 'all', 55, 'New Model + 捆绑促销 + A+ 关联框：在同系列产品中加入新品关联，设置虚拟捆绑（Virtual Bundle），在 A+ 页面中添加 Comparison Chart 跨 ASIN 导流', 'New Model 在老品页面展示新品链接；虚拟捆绑不需要实际打包；Comparison Chart 可跨 ASIN 对比导流');

-- 上架 & 物流
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '上架设置', 'all', 60, '设置开售时间：未开始推广前，开售时间先延后，避免 Listing 在未准备好时公开导致新品期浪费', '新品期（Honeymoon Period）约为上架后 30 天内，充分利用 Amazon 给予新品的额外曝光权重'),
('pre-launch', 'listing', '物流', 'all', 61, '头程时间和数量确认：全球售卖的产品需提前确定各站点发货数量，避免单站点库存冗余或断货', '欧洲泛欧计划需提前规划各仓库分配；北美 NARF 可共享美国库存到加拿大/墨西哥。断货超过 3 天将重置排名权重');

-- ============================================
-- STAGE 1: PRE-LAUNCH — Advertising
-- ============================================

INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'advertising', '广告框架', 'all', 70, '2026 广告冷启动矩阵：制定 SP 自动（跑词发现）+ SP 手动精准（COSMO 语义匹配词）+ SB 品牌视频（AI 创意）+ SD 受众再营销 + Sponsored TV 流媒体广告（如适用）的五维广告框架', '2026 广告生态已扩展至 Connected TV。STV 广告可触达 Prime Video / Freevee 用户，适合大件/高客单价产品'),
('pre-launch', 'advertising', '广告框架', 'all', 71, '商机探测器数据驱动投放策略：基于 Opportunity Explorer 的 Click Share 和 Search Volume Growth 数据，确定前三周的重点投放词和否定词矩阵', '商机探测器是 2026 年最准确的搜索需求数据源。Click Share > 0.5% 的 ASIN 是最高优先级竞争对手');

-- ============================================
-- STAGE 2: INITIAL PROMOTION — Listing
-- ============================================

-- 促销（2026 安全升级版）
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('initial-promotion', 'listing', '促销', 'all', 100, '促销设置（无 Code + Coupon）：设置买 2 save 10% OFF（无 Code 码），配合适量 Coupon（Voucher）提升点击转化', '无 Code 码的促销直接显示在 Listing 页面上。Coupon 在搜索结果页显示绿色标签，显著提升 CTR'),
('initial-promotion', 'listing', '促销', 'all', 101, '⚠️ 促销叠加冲突安全审查：逐一检查 Promotion + Coupon + Prime Exclusive Discount + Brand Tailored Promotion 是否同时启用，确保不会产生叠加导致零利润甚至负利润', '⚠️ 这是 2026 年最大的运营事故来源。Amazon 默认允许优惠叠加。建议创建促销前，用 Amazon 官方的「促销叠加计算器」模拟最终售价'),
('initial-promotion', 'listing', '促销', 'all', 102, '⚠️ 价格操纵合规检查：确认促销前的 List Price 在过去 90 天内至少有 30 天以此价格实际售出，避免触发 Amazon「操纵参考价」警告，导致 Buy Box 丢失', '提价后再打折 = 操纵价格 = 账号风险。遵守 Amazon 公平定价政策（Marketplace Fair Pricing Policy），Was Price 必须真实'),
('initial-promotion', 'listing', '促销', 'all', 103, '品牌定制促销（Brand Tailored Promotion）：针对不同流量层级（高意向买家、品牌粉丝、复购客户）设置差异化促销力度', '品牌定制促销只对特定受众展示，不影响正常售价。高意向买家给 15-20% off，品牌粉丝给 10-15% off');

-- 内容营销
INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('initial-promotion', 'listing', '内容营销', 'all', 110, '内容创作者计划：通过 Amazon Creator Connections 招募 5-10 个相关品类红人，设置 10-15% 佣金', 'Creator Connections 是 Amazon 官方红人平台，内容质量比数量重要。优先选择已有高质量内容的历史红人'),
('initial-promotion', 'listing', '内容营销', 'all', 111, '买家秀视频矩阵：准备至少 3 个买家秀视频（开箱+使用+对比），覆盖不同场景，剩余名额给内容创作者积累', '买家秀视频显示在 Listing 图片位，对转化率影响显著。视频长度 30-90 秒最佳，前 3 秒必须抓眼球');

-- ============================================
-- STAGE 2: INITIAL PROMOTION — Advertising
-- ============================================

INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('initial-promotion', 'advertising', '广告优化', 'all', 120, 'SP 广告优化：根据出单时段数据决定是否开启分时调价，新品前 2 周建议全天投放收集数据，第 3 周起根据转化时段优化', '分时调价需基于至少 2 周的转化数据。使用「按时间查看效果」报表分析出单高峰'),
('initial-promotion', 'advertising', '广告优化', 'all', 121, 'AI 创意广告投放：开启 Amazon AI Creative Studio 中的 AI 图片/视频广告变体，设置 A/B Test（AI 生成 vs 人工制作），追踪 CTR 和 CVR 差异', 'AI 创意广告的 CPC 通常比人工素材低 15-30%，但需持续监控转化率是否正向。每周至少对比一次 AI vs 人工的表现'),
('initial-promotion', 'advertising', '广告优化', 'all', 122, 'SB/SBV 广告优化：手机端比重逐步提高（不低于 60% 预算），每个新品结合 SP + SB + SD 完善广告矩阵，保持每天优化频率', '手机端广告位占比已超 60%，SBV 视频广告在移动端的 CTR 远高于静态图片。使用「按设备查看效果」报表分配预算'),
('initial-promotion', 'advertising', '广告优化', 'all', 123, '关键词表现日报驱动调优：基于 Search Query Performance 报告中 Click Share 和 Conversion Share 的变化，每日调整竞价和否定词，精准淘汰高花费低转化的词', '第一个月是数据黄金期。Click Share↓ + Conversion Share↑ = 精准化；Click Share↑ + Conversion Share↓ = 流量质量变差');

-- ============================================
-- STAGE 3: SCALE PROMOTION — Listing
-- ============================================

INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('scale-promotion', 'listing', '页面优化', 'all', 150, 'AB Test 页面优化：根据转化数据判断是否需要进行标题/五点/A+ 的 A/B 测试，一次只测一个变量', '使用 Amazon「管理您的实验」功能免费进行 A/B 测试。至少运行 2 周才能得到统计显著结果'),
('scale-promotion', 'listing', 'AI追踪', 'all', 151, 'Rufus 推荐率追踪：在 Brand Analytics 中追踪产品在 Rufus 推荐结果中的出现频率和排名变化，评估 AI 推荐优化效果', '2026 年 Rufus 推荐率是比搜索排名更重要的 KPI。若 Rufus 推荐率 < 竞品，回溯 AI 语义理解分类下的检查项'),
('scale-promotion', 'listing', '关键词', 'all', 152, '关键词点击份额跟踪：留意关键词点击份额，定期跟踪，周会汇报，识别被竞品蚕食的关键词', '使用 Brand Analytics 中的 Search Query Performance 报告追踪关键词级别点击份额变化'),
('scale-promotion', 'listing', '促销', 'all', 153, 'DEAL 提报：检查是否满足提报 LD/7DD/BD 的条件并提交，确保 Deal 价格不低于过去 30 天最低价', 'LD 需 4 星+10+Review+30 天内最低价；7DD 需 $300+ 日销；BD 需通过招商经理。Deal 价格必须符合亚马逊定价政策'),
('scale-promotion', 'listing', '产品策略', 'all', 154, '变体评估：根据广告数据和市场需求，判断是否需要新增变体（颜色/尺寸/配置等），确保变体主题合规', '新增变体可利用老 ASIN 的 Review 积累，但需确保变体主题合规（颜色、尺寸等官方认可的主题）。禁止僵尸变体'),
('scale-promotion', 'listing', '促销', 'all', 155, '站外促销评估：是否需要通过站外渠道（Deal 站、社媒、KOL）提高销量，通过 2 步链接或单独 SKU 进行', '站外促销需注意不要影响站内转化率。大流量站外（如 Slickdeals 首页）可能导致转化率骤降，影响排名'),
('scale-promotion', 'listing', '产品策略', 'all', 156, '划线价与跟卖策略：评估是否需要跟卖 SKU 做划线价，确保划线价有真实销售记录支撑', '划线价不超过市场价的 120%，且需有 90 天内至少 30 天的实际销售支撑'),
('scale-promotion', 'listing', 'Review洞察', 'all', 157, '评论语义洞察与产品迭代：分析 Vine/自然 Review 中的高频词汇和情感倾向，将负面语义（如"too heavy""arrived broken"）纳入产品改进计划或 Listing 预警', '使用 Helium 10 或 Jungle Scout 的 Review Insights 功能提取高频关键词，驱动下一版产品升级和 Listing 调整');

-- ============================================
-- EU-SPECIFIC (11 items — unchanged core compliance)
-- ============================================

INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '税务合规', 'eu', 500, '【欧洲】VAT 注册确认：确认各目标站点 VAT 号已下号并绑定（UK/DE/FR/IT/ES/NL/PL 等），确认泛欧计划或 EFN 物流方案对应的 VAT 要求', '泛欧计划需要 7 国 VAT；EFN 可仅注册一国但费用更高。没有 VAT 将无法发货至 FBA'),
('pre-launch', 'listing', '合规', 'eu', 501, '【欧洲】欧代（EU Responsible Person）信息确认：产品包装和 Listing 上有欧盟负责人信息，符合 GPSR 法规要求', 'GPSR 法规（2024.12.13 生效）强制要求。可以是欧盟境内的制造商、进口商或授权代表'),
('pre-launch', 'listing', '合规', 'eu', 502, '【欧洲】英代（UK Responsible Person）信息确认：确保产品符合英国市场准入要求，有英国境内负责人', '脱欧后英国独立监管，需要英国境内的负责人，不能使用欧代代替'),
('pre-launch', 'listing', '合规', 'eu', 503, '【欧洲】CE/UKCA 认证确认：确认产品是否需要 CE/UKCA 标志，证书是否有效，Declaration of Conformity 是否保存备查', '电子、玩具、机械等大多数品类需要 CE，保存 DoC 及测试报告备查'),
('pre-launch', 'listing', '环保合规', 'eu', 504, '【欧洲】WEEE 注册（德国）+ 电池法注册（如适用）：电子电器类产品确认 WEEE 注册号，含电池产品确认 BattG 注册', '德国 WEEE 强制要求，EAR 基金会注册。其他欧盟国家（法国、意大利等）也有各自 WEEE 要求'),
('pre-launch', 'listing', '环保合规', 'eu', 505, '【欧洲】EPR 包装法注册：德国 LUCID 包装法、法国 Triman 标识 + Sorting Info，确认各站点 EPR 义务', '德国包装法（VerpackG）强制所有卖家注册 LUCID；法国需要 Triman 回收标识'),
('pre-launch', 'listing', '合规', 'eu', 506, '【欧洲】GPSR 合规：确认产品标签、制造商信息、追溯信息、使用当地语言的警告和安全信息符合要求', '2024.12.13 起强制实施。要求：欧盟负责人信息 + 完整可追溯信息 + 当地语言警告'),
('pre-launch', 'listing', '合规', 'eu', 507, '【欧洲】REACH 合规检查：确认产品不含高关注物质（SVHC），高风险品类提供 REACH 合规声明及测试报告', '需提供 REACH 合规声明。高风险品类（电子、纺织、玩具等）需要更严格的测试报告'),
('pre-launch', 'listing', '本地化', 'eu', 508, '【欧洲】多语言 Listing 准备：确认各站点 Listing 语言版本（DE/FR/IT/ES/NL/PL/SE 等），关键卖点翻译需人工校对', '使用 Amazon「建立国际商品信息」工具同步翻译，但关键卖点和合规信息需人工校对翻译质量'),
('pre-launch', 'listing', '合规', 'eu', 509, '【欧洲】产品责任险确认：确认是否已购买产品责任险并上传至 Amazon', '月销超一定阈值后强制要求购买，建议新品上线前就配置好'),
('pre-launch', 'listing', '售后', 'eu', 510, '【欧洲】远程销售退货政策确认：14 天无理由退货设置正确，提供当地语言的退货说明', '欧盟法律规定远程销售（线上）14 天内可无理由退货，需提供当地语言的退货说明');

-- ============================================
-- NA-SPECIFIC (8 items — unchanged)
-- ============================================

INSERT INTO checklist_items (stage, module, category, region, sort_order, action, tooltip) VALUES
('pre-launch', 'listing', '认证合规', 'na', 600, '【北美】FCC 认证确认：电子类产品确认是否需要 FCC 认证及证书有效性', '所有发射射频能量的电子产品（WiFi/蓝牙/无线电等）都需要 FCC 认证。FCC SDOC 适用于大多数消费电子'),
('pre-launch', 'listing', '认证合规', 'na', 601, '【北美】FDA 合规检查：如为食品、膳食补充剂、化妆品、医疗器械等品类，确认 FDA 注册/列名是否完成', '食品需 FDA Facility Registration；化妆品需 MoCRA 注册（2024 新规）；医疗器械需 510(k) 或 PMA'),
('pre-launch', 'listing', '认证合规', 'na', 602, '【北美】California Prop 65 警告：确认产品是否需要加州 65 号提案警告标签', '含铅、镉、邻苯二甲酸酯等 900+ 种化学物质的产品需在 Listing 和包装上标注 Prop 65 警告'),
('pre-launch', 'listing', '知识产权', 'na', 603, '【北美】商标注册确认（USPTO）：确认美国商标是否已下证或至少已受理，确保 Brand Registry 2.0 可用', '已注册商标才能使用 Amazon Brand Registry 的全部功能（A+、Brand Store、SB 广告、Vine 等）'),
('pre-launch', 'listing', '认证合规', 'na', 604, '【北美】UL/ETL 认证：电子电器类产品确认是否需要 UL/ETL 等 NRTL 安全认证', 'Amazon 美国站对插电类产品强烈建议有 NRTL 认证，虽非法律强制但可能被 Amazon 要求提供'),
('pre-launch', 'listing', '税务', 'na', 605, '【北美】各州销售税 Nexus 评估：确认在哪些州有库存/仓储，是否触发销售税代缴义务', 'Amazon FBA 库存分布可能触发多州 Nexus。Amazon 已自动代收代缴大部分州的销售税，但需了解对定价的影响'),
('pre-launch', 'listing', '合规', 'na', 606, '【北美】原产国标识确认：产品及包装上有"Made in China"等原产国标识', '美国海关和边境保护局（CBP）要求所有进口商品必须标注原产国。Amazon 也可能因缺少原产国标识下架 Listing'),
('pre-launch', 'listing', '认证合规', 'na', 607, '【北美】CPSIA/CPC 认证（如适用）：儿童产品确认是否需要 CPC（Children''s Product Certificate）', '所有面向 12 岁以下儿童的产品都需要 CPC 证书 + CPSC 认可的第三方实验室测试报告');

-- ============================================
-- Step 4: 重建系统模板关联
-- ============================================

-- 北美模板：关联所有 'all' + 'na' 区域的检查项
INSERT INTO template_items (template_id, item_id)
SELECT t.id, ci.id
FROM templates t, checklist_items ci
WHERE t.name = '北美新品标准模板'
  AND ci.region IN ('all', 'na');

-- 欧洲模板：关联所有 'all' + 'eu' 区域的检查项
INSERT INTO template_items (template_id, item_id)
SELECT t.id, ci.id
FROM templates t, checklist_items ci
WHERE t.name = '欧洲新品标准模板'
  AND ci.region IN ('all', 'eu');
