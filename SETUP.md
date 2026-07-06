# 新品上架SOP — 项目交接文档

## 一、快速启动

```bash
git clone https://github.com/lingxinling02/sop-v2.git
cd sop-v2
npm install
```

## 二、环境变量

创建 `.env.local`：

```
JWT_SECRET=4I2VO-Qz9E6Wbmgy4E3rkWq_1YH1-NL37J5FT0lBKgo
NEXT_PUBLIC_SUPABASE_URL=https://dzvnbcbjlcrunteqbssj.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 三、本地运行

```bash
npm run dev
# 打开 http://localhost:3000
```

## 四、部署

```bash
vercel --prod
# 首次运行需先 vercel login 登录
```

**当前生产地址：https://sop-v2-theta.vercel.app**

## 五、数据库

- 平台：Supabase
- 项目ID：`dzvnbcbjlcrunteqbssj`
- SQL Editor：https://supabase.com/dashboard/project/dzvnbcbjlcrunteqbssj/sql/new
- 迁移文件在 `supabase/` 目录下

## 六、技术栈

| 层 | 技术 |
|------|------|
| 框架 | Next.js 16 (App Router + Turbopack) |
| 数据库 | Supabase (PostgreSQL) |
| 认证 | JWT (jose + bcryptjs) |
| AI | OpenAI (GPT-4o) |
| UI | Tailwind CSS v4 |
| 部署 | Vercel |

## 七、项目结构

```
src/
├── app/                    # Next.js App Router 页面
│   ├── page.tsx            # 首页运营驾驶舱
│   ├── products/[id]/      # 产品详情页
│   ├── admin/              # 管理后台
│   │   ├── items/          # CMS 内容管理
│   │   ├── stages/         # 时间线步骤管理
│   │   ├── brands/         # 品牌管理
│   │   └── page.tsx        # 用户管理
│   ├── recycle/            # 回收站
│   ├── profit/             # 利润测算
│   ├── anomalies/          # 异常中心
│   └── api/                # 所有 API 路由
├── components/             # 共享组件
│   ├── AIAssistant.tsx     # AI 助手
│   ├── TimelineCard.tsx    # 时间线卡片
│   └── VineStats.tsx       # Vine 统计
├── lib/                    # 工具库
│   ├── auth.ts             # JWT + RBAC 权限
│   └── supabase.ts         # 数据库客户端
└── middleware.ts            # 路由权限守卫
supabase/                   # 数据库迁移脚本
```

## 八、权限体系

| 角色 | region_scope | 权限 |
|------|:--:|------|
| 超级管理员 | `all` | 全部 |
| 北美管理员 | `na` | US/CA |
| 欧洲管理员 | `eu` | UK/DE/FR/IT/ES |
| 日本管理员 | `jp` | JP |
| 运营 | - | 自己+同SPU产品 |

## 九、常见操作

**新增数据库字段**：编写 `supabase/migration-vN.sql` → SQL Editor 执行

**修改 CMS 检查项**：登录 → ⚙️ CMS → 编辑

**添加品牌**：登录 → 🏷 品牌 → 新增

## 十、测试账号

| 账号 | 密码 | 角色 |
|------|------|------|
| admin | admin123 | 超级管理员 |
