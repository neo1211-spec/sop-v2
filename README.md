# Amazon Analytics — 运营数据分析平台

专业的亚马逊运营数据分析平台，支持销售分析、广告分析、利润分析、产品排行和 AI 智能洞察。

## 功能特性

- 📊 **Dashboard**: 实时 KPI 卡片、销售/利润/广告趋势图、Top 产品排行
- 📈 **销售分析**: 销售额、销量、客单价、转化率、Buy Box，支持日/周/月维度
- 📣 **广告分析**: Spend、CPC、CTR、ACOS、TACOS、ROAS，广告活动/产品维度分析
- 💰 **利润分析**: 毛利润、净利润、利润率、成本构成饼图
- 🏆 **产品排行**: Top 10 产品、利润排行、广告表现最好/最差产品
- 📤 **Excel 上传**: 拖拽上传业务报告/广告报告/利润表，自动识别表头并入库
- 🤖 **AI 分析**: 基于 OpenAI，自动生成主管级分析报告（销量/ACOS/利润变化原因、异常提醒、补货建议、广告优化建议）
- 👥 **RBAC 权限**: 超级管理员/管理员/普通运营三级权限
- 🌗 **深色模式**: 支持亮色/暗色主题切换
- 📱 **响应式设计**: 适配电脑和平板

## 技术栈

| 分类 | 技术 |
|------|------|
| 框架 | Next.js 16 + React 19 + TypeScript |
| 样式 | Tailwind CSS v4 |
| 组件 | Radix UI + Lucide Icons |
| 图表 | Recharts |
| 数据库 | PostgreSQL (Supabase) |
| 认证 | JWT (jose) + bcryptjs |
| AI | OpenAI API (GPT-4o) |
| Excel | SheetJS (xlsx) |
| 部署 | Vercel / Docker |

## 快速开始

### 1. 克隆项目

```bash
git clone <your-repo-url>
cd checklist-app
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

复制 `.env.local.example` 为 `.env.local`:

```bash
cp .env.local.example .env.local
```

填写以下必需配置:

| 变量 | 说明 | 获取方式 |
|------|------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL | Supabase Dashboard > Settings > API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Key | Supabase Dashboard > Settings > API |
| `JWT_SECRET` | JWT 签名密钥 | `openssl rand -base64 32` |
| `OPENAI_API_KEY` | OpenAI API Key (可选) | https://platform.openai.com/api-keys |

### 4. 初始化数据库

在 Supabase SQL Editor 中依次执行以下 SQL 文件:

1. `supabase/schema.sql` — 基础表结构
2. `supabase/init.sql` — 种子数据 + 检查项
3. `supabase/migration-v2.sql` — RBAC + 产品管理
4. `supabase/migration-analytics.sql` — 分析数据表

或者使用一键脚本:

```bash
bash setup.sh <SUPABASE_URL> <SERVICE_ROLE_KEY>
```

### 5. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 6. 初始化种子数据

访问 `/api/seed` 创建默认管理员账号并导入示例数据。

**默认账号**: `admin` / `admin123`

## Docker 部署

```bash
# 构建镜像
docker build -t amazon-analytics .

# 启动
docker run -p 3000:3000 --env-file .env.local amazon-analytics

# 或使用 docker-compose
docker-compose up -d
```

## Vercel 部署

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Fork 本仓库
2. 在 Vercel 中导入项目
3. 配置环境变量（与 `.env.local.example` 一致）
4. 部署

## 项目结构

```
src/
├── app/
│   ├── page.tsx                    # Dashboard
│   ├── login/page.tsx              # 登录页
│   ├── products/                   # 产品管理
│   ├── analytics/
│   │   ├── sales/page.tsx          # 销售分析
│   │   ├── advertising/page.tsx    # 广告分析
│   │   ├── profit/page.tsx         # 利润分析
│   │   └── products/page.tsx       # 产品排行
│   ├── upload/page.tsx             # Excel 上传
│   ├── ai/page.tsx                 # AI 分析
│   ├── admin/                      # 后台管理
│   └── api/                        # API 路由
├── components/
│   ├── layout/                     # Sidebar, Header, ThemeToggle
│   ├── dashboard/                  # KPI Cards, Charts, Ranking
│   ├── ui/                         # Button, Card, Badge
│   └── providers/                  # ThemeProvider
└── lib/
    ├── auth.ts                     # JWT 认证 + RBAC
    ├── supabase.ts                 # 数据库客户端
    ├── analytics.ts                # 分析计算工具
    ├── excel-parser.ts             # Excel 解析
    └── openai.ts                   # AI 分析
```

## 角色权限

| 功能 | 超级管理员 | 管理员 | 普通运营 |
|------|:--:|:--:|:--:|
| 查看 Dashboard | ✅ | ✅ | ✅ |
| 查看产品 | 全部 | 全部 | 仅自己 |
| 分析页面 | ✅ | ✅ | ✅ |
| 上传数据 | ✅ | ✅ | ✅ |
| AI 分析 | ✅ | ✅ | ✅ |
| 用户管理 | ✅ | ✅ | ❌ |
| 权限管理 | ✅ | ❌ | ❌ |
| 操作日志 | ✅ | ❌ | ❌ |

## License

MIT
