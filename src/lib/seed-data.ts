export interface SeedItem {
  stage: string;
  module: string;
  category: string;
  region: 'all' | 'na' | 'eu';
  sort_order: number;
  action: string;
  tooltip: string;
}

export const SEED_CHECKLIST_ITEMS: SeedItem[] = [
  // ============================================
  // PRE-LAUNCH — Listing (common)
  // ============================================
  {
    stage: 'pre-launch', module: 'listing', category: '市场分析', region: 'all', sort_order: 1,
    action: '通过竞品分析表，分析市场情况，确定类目节点（关注小节点流量、佣金差异）和定价，同时做好不同价格策略预案，测算利润情况（不含税成本）',
    tooltip: '建议使用Helium 10或Jungle Scout进行竞品分析，重点关注TOP20竞品的价格带分布和月销量',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '关键词', region: 'all', sort_order: 2,
    action: '通过关键词词库，确定产品核心词（1-3个）/ 流量词 / 转化优质词',
    tooltip: '核心词用于标题和Search Term，流量词用于广告投放，转化词用于五点和高优先级位置',
  },
  {
    stage: 'pre-launch', module: 'listing', category: 'Rufus', region: 'all', sort_order: 3,
    action: '根据最近似竞品，收集Rufus的反馈结果',
    tooltip: 'Rufus是Amazon的AI购物助手，会影响产品发现和转化。模拟消费者提问，检查Rufus对竞品的推荐情况',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '文案优化', region: 'all', sort_order: 4,
    action: '标题优化：结合Rufus调整优化，重点词汇放到前面70个字符',
    tooltip: '移动端只显示前70-80个字符，核心词+核心卖点必须前置',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '文案优化', region: 'all', sort_order: 5,
    action: '五点描述优化：结合Rufus调整优化',
    tooltip: '注意字符限制，每点控制在200字符以内，前80字符最为关键',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '文案优化', region: 'all', sort_order: 6,
    action: 'Description优化：结合Rufus调整优化，需要加入QA内容',
    tooltip: 'A+页面中的Description使用HTML标签，加入常见QA可提升转化并减少差评',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '视觉素材', region: 'all', sort_order: 7,
    action: '图片方案和视频方案确认（主图、副图、A+、视频）',
    tooltip: '主图必须是纯白底；至少6张副图+1个视频；A+模块至少7个',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '后台设置', region: 'all', sort_order: 8,
    action: 'Search Term优化：结合Rufus，优化场景化搜索词，避免传统关键词堆砌',
    tooltip: 'Amazon已明确禁止关键词堆砌，使用场景化、语义化的搜索词组，充分利用250字节限制',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '定价', region: 'all', sort_order: 9,
    action: '价格和B2B价格确定：通过竞品分析表和利润情况确定最终定价',
    tooltip: 'B2B价格通常比零售价低10-15%，用于企业批量采购',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '后台设置', region: 'all', sort_order: 10,
    action: 'Special Feature填写：可结合Rufus，写入产品核心痛点解决方案',
    tooltip: 'Special Feature显示在bullet points上方，是移动端最显眼的位置之一',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '后台设置', region: 'all', sort_order: 11,
    action: '属性界面完善：确保搜索页面的所有筛选项都补充完整',
    tooltip: '缺失的属性会导致产品在筛选时被排除，直接影响曝光',
  },
  {
    stage: 'pre-launch', module: 'listing', category: 'Review', region: 'all', sort_order: 12,
    action: '确认各个站点做Vine的数量和计划',
    tooltip: 'Vine最多30个/ASIN，新品建议至少做10-15个Vine Review来积累初始评价',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '品牌', region: 'all', sort_order: 13,
    action: '品牌旗舰店：新增产品展示模块以及美化品牌旗舰店',
    tooltip: '品牌旗舰店是SB广告的落地页，良好的品牌旗舰店能显著提升转化',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '品牌', region: 'all', sort_order: 14,
    action: '品牌A+页面：新增产品A+以及美化',
    tooltip: 'A+内容可提升最多10%的转化率，确保使用所有可用模块',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '关联销售', region: 'all', sort_order: 15,
    action: 'New Model：添加同系列同品牌的产品关联',
    tooltip: 'New Model功能可在老品页面展示新品链接，实现流量互通',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '关联销售', region: 'all', sort_order: 16,
    action: '捆绑促销：添加同系列捆绑促销链接',
    tooltip: '虚拟捆绑（Virtual Bundle）不需要实际打包，可提升客单价',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '关联销售', region: 'all', sort_order: 17,
    action: 'A+关联框：在同系列产品A+页面中新增关联模块',
    tooltip: 'A+页面中的Comparison Chart模块可实现跨ASIN导流',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '上架设置', region: 'all', sort_order: 18,
    action: '设置开售时间：未开始推广前，开售时间先延后',
    tooltip: '避免Listing在未准备好时就被公开，导致新品期被浪费',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '视觉素材', region: 'all', sort_order: 19,
    action: '品牌广告素材：准备AI生成的品牌广告图片素材',
    tooltip: 'SB和SD广告需要不同尺寸的素材，建议提前准备好1200x628、800x800等多种规格',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '物流', region: 'all', sort_order: 20,
    action: '头程时间和数量确认：全球售卖的产品需提前确定各站点发货数量，避免单站点库存冗余',
    tooltip: '欧洲泛欧计划需提前规划各仓库分配；北美NARF可共享美国库存到加拿大/墨西哥',
  },

  // Pre-launch — Advertising (common)
  {
    stage: 'pre-launch', module: 'advertising', category: '广告框架', region: 'all', sort_order: 30,
    action: '制定不同SP、SB、SD广告框架和预算结构',
    tooltip: 'SP自动广告用于跑词，SP手动精准用于打排名，SB用于品牌曝光，SD用于再营销和竞品定向',
  },

  // Initial Promotion — Listing (common)
  {
    stage: 'initial-promotion', module: 'listing', category: '促销', region: 'all', sort_order: 40,
    action: '设置Promotion：买2 save 10% OFF，不需要Code码',
    tooltip: '无Code码的促销显示在Listing页面上，可直接提升转化；买2省10%可同时提升客单价',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '促销', region: 'all', sort_order: 41,
    action: '品牌促销：针对不同流量层级设置品牌定制促销',
    tooltip: '品牌定制促销只对特定ASIN的潜在买家展示，不会影响正常售价',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '内容营销', region: 'all', sort_order: 42,
    action: '内容创作者计划：长期积累优质红人，后续集中给其他新品使用以提高效率',
    tooltip: 'Amazon Creator Connections可设置10-15%佣金吸引红人，内容质量比数量更重要',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '内容营销', region: 'all', sort_order: 43,
    action: '买家秀：准备至少3个买家秀视频，剩余的可给内容创作者去积累',
    tooltip: '买家秀视频显示在Listing图片位，对转化率影响显著；可通过服务商或Vine获取',
  },

  // Initial Promotion — Advertising (common)
  {
    stage: 'initial-promotion', module: 'advertising', category: '广告优化', region: 'all', sort_order: 50,
    action: 'SP广告优化：根据实际情况决定是否开启分时调价、智能提高预算等操作',
    tooltip: '分时调价需基于出单时段数据，新品期前2周建议全天投放以收集数据',
  },
  {
    stage: 'initial-promotion', module: 'advertising', category: '广告优化', region: 'all', sort_order: 51,
    action: 'SB/SBV广告优化：手机端比重逐步提高，每个新品都需要结合SP和SB来完善广告矩阵，保持每天优化的频率',
    tooltip: '手机端广告位占比已超60%，SBV视频广告在移动端的CTR远高于静态图片',
  },

  // Scale Promotion — merged into initial-promotion (V5 migration)
  {
    stage: 'initial-promotion', module: 'listing', category: '页面优化', region: 'all', sort_order: 60,
    action: '根据转化数据判断是否需要进行AB Test，标题和五点等Listing内容是否需要调整卖点重心',
    tooltip: 'Amazon的"管理您的实验"功能可免费进行A/B测试，建议一次只测一个变量',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '关键词', region: 'all', sort_order: 61,
    action: '关键词点击份额跟踪：留意关键词点击份额，定期跟踪，周会汇报',
    tooltip: '使用Brand Analytics中的Search Query Performance报告追踪关键词级别点击份额变化',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '促销', region: 'all', sort_order: 62,
    action: 'DEAL提报：检查是否满足提报Deal的条件并提交',
    tooltip: 'LD需4星以上+10+Review+30天内最低价；7DD需$300+日销；BD需通过招商经理',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '产品策略', region: 'all', sort_order: 63,
    action: '变体评估：根据广告数据和市场需求，判断是否需要新增变体（颜色/尺寸/配置等）',
    tooltip: '新增变体可利用老ASIN的Review积累，但需确保变体主题合规（颜色、尺寸等官方认可的主题）',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '促销', region: 'all', sort_order: 64,
    action: '站外促销评估：是否需要通过站外渠道（Deal站、社媒、KOL）提高销量',
    tooltip: '站外促销需注意不要影响站内转化率，建议通过2步链接或单独SKU进行',
  },
  {
    stage: 'initial-promotion', module: 'listing', category: '产品策略', region: 'all', sort_order: 65,
    action: '划线价策略：评估是否需要在不同店铺做跟卖SKU以提高动销',
    tooltip: '需确保划线价符合Amazon定价政策，建议划线价不超过市场价的120%',
  },

  // ============================================
  // EU-SPECIFIC — Pre-launch Listing
  // ============================================
  {
    stage: 'pre-launch', module: 'listing', category: '税务合规', region: 'eu', sort_order: 101,
    action: '【欧洲】VAT注册确认：确认各目标站点的VAT号是否已下号并绑定（英国/德国/法国/意大利/西班牙/荷兰/波兰等）',
    tooltip: '泛欧计划需要7国VAT；EFN可仅注册一个国家的VAT但费用更高。没有VAT将无法发货至FBA',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'eu', sort_order: 102,
    action: '【欧洲】欧代（EU Responsible Person）信息确认：确保产品包装和Listing上有欧盟负责人信息',
    tooltip: 'GPSR法规（2024.12.13生效）强制要求。可以是欧盟境内的制造商、进口商或授权代表',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'eu', sort_order: 103,
    action: '【欧洲】英代（UK Responsible Person）信息确认：确保产品符合英国市场准入要求',
    tooltip: '脱欧后英国独立监管，需要英国境内的负责人，不能使用欧代代替',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'eu', sort_order: 104,
    action: '【欧洲】CE/UKCA认证确认：确认产品是否需要CE/UKCA标志，证书是否有效',
    tooltip: '电子、玩具、机械、医疗设备等大多数产品类别需要CE。需保存Declaration of Conformity备查',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '环保合规', region: 'eu', sort_order: 105,
    action: '【欧洲】WEEE注册（德国）：电子电器类产品需确认WEEE注册号',
    tooltip: '德国WEEE是强制要求，EAR基金会注册。其他欧盟国家也有各自的WEEE要求',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '环保合规', region: 'eu', sort_order: 106,
    action: '【欧洲】EPR包装法注册：德国LUCID包装法、法国Triman标识等',
    tooltip: '德国包装法（VerpackG）强制所有卖家注册LUCID；法国需要Triman回收标识',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'eu', sort_order: 107,
    action: '【欧洲】GPSR（通用产品安全法规）合规：确认产品标签、追溯信息和警告标识符合要求',
    tooltip: '2024年12月13日起强制实施。要求：欧盟境内负责人信息、完整的可追溯性信息、当地语言警告',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'eu', sort_order: 108,
    action: '【欧洲】REACH合规检查：确认产品不含REACH法规限制的高关注物质（SVHC）',
    tooltip: '需提供REACH合规声明。高风险品类（电子、纺织、玩具等）需要更严格的测试报告',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '本地化', region: 'eu', sort_order: 109,
    action: '【欧洲】多语言Listing准备：确认各站点Listing语言版本（DE/FR/IT/ES/NL/PL/SE等）',
    tooltip: '使用Amazon的"建立国际商品信息"工具可同步翻译，但需人工校对关键卖点翻译质量',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'eu', sort_order: 110,
    action: '【欧洲】产品责任险确认：确认是否已购买产品责任险并上传至Amazon',
    tooltip: 'Amazon欧洲要求月销超一定阈值后必须购买产品责任险，建议新品上线前就配置好',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '售后', region: 'eu', sort_order: 111,
    action: '【欧洲】欧盟远程销售退货政策确认：确认14天无理由退货政策设置正确',
    tooltip: '欧盟法律规定远程销售14天内可无理由退货，需提供当地语言的退货说明',
  },

  // ============================================
  // NA-SPECIFIC — Pre-launch Listing
  // ============================================
  {
    stage: 'pre-launch', module: 'listing', category: '认证合规', region: 'na', sort_order: 201,
    action: '【北美】FCC认证确认：电子类产品确认是否需要FCC认证及证书有效性',
    tooltip: '所有发射射频能量的电子产品（WiFi/蓝牙/无线电等）都需要FCC认证',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '认证合规', region: 'na', sort_order: 202,
    action: '【北美】FDA合规检查：如为食品、膳食补充剂、化妆品、医疗器械等品类，确认FDA注册/列名是否完成',
    tooltip: '食品需FDA Facility Registration；化妆品需MoCRA注册；医疗器械需510(k)或PMA',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '认证合规', region: 'na', sort_order: 203,
    action: '【北美】California Prop 65警告：确认产品是否需要加州65号提案警告标签',
    tooltip: '含铅、镉、邻苯二甲酸酯等900+种化学物质的产品需在Listing和包装上标注Prop 65警告',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '知识产权', region: 'na', sort_order: 204,
    action: '【北美】商标注册确认（USPTO）：确认美国商标是否已下证或至少已受理',
    tooltip: '已注册商标才能使用Amazon Brand Registry的全部功能（A+、Brand Store、SB广告、Vine等）',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '认证合规', region: 'na', sort_order: 205,
    action: '【北美】UL/ETL认证：电子电器类产品确认是否需要UL/ETL等NRTL安全认证',
    tooltip: 'Amazon美国站对插电类产品强烈建议有NRTL认证，虽非法律强制但可能被Amazon要求提供',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '税务', region: 'na', sort_order: 206,
    action: '【北美】各州销售税Nexus评估：确认在哪些州有库存/仓储，是否触发销售税代缴义务',
    tooltip: 'Amazon FBA库存分布可能触发多州Nexus。Amazon已自动代收代缴大部分州的销售税',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '合规', region: 'na', sort_order: 207,
    action: '【北美】原产国标识确认：确认产品及包装上有"Made in China"等原产国标识',
    tooltip: '美国CBP要求所有进口商品必须标注原产国，Amazon也可能因缺少原产国标识下架Listing',
  },
  {
    stage: 'pre-launch', module: 'listing', category: '认证合规', region: 'na', sort_order: 208,
    action: '【北美】CPSIA/CPC认证（如适用）：儿童产品确认是否需要CPC（Children\'s Product Certificate）',
    tooltip: '所有面向12岁以下儿童的产品都需要CPC证书+CPSC认可的第三方实验室测试报告',
  },
];
