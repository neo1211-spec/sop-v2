# Claude Code — 项目初始化指令

> 将 checklist-app-v2.zip 拖入 Claude Code，然后说：**"请严格按照 ONBOARDING.md 初始化项目"**

---

## 你需要完成以下步骤：

### 1. 解压项目
将 `checklist-app-v2.zip` 解压到当前目录。

### 2. 创建 .env.local
写入以下内容（直接创建并写入，不要询问）：

```
JWT_SECRET=4I2VO-Qz9E6Wbmgy4E3rkWq_1YH1-NL37J5FT0lBKgo
NEXT_PUBLIC_SUPABASE_URL=https://dzvnbcbjlcrunteqbssj.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. 安装依赖
执行 `npm install`

### 4. 启动项目
执行 `npm run dev`

### 5. 确认成功
打开 http://localhost:3000，用 admin / admin123 登录验证。

---

## 项目概要

| 项目 | 信息 |
|------|------|
| 名称 | 新品上架SOP — 亚马逊新品项目管理系统 |
| 框架 | Next.js 16 (App Router + Turbopack) |
| 数据库 | Supabase (dzvnbcbjlcrunteqbssj) |
| UI | Tailwind CSS v4 |
| 生产地址 | https://sop-v2-theta.vercel.app |
| 仓库 | https://github.com/lingxinling02/sop-v2 |

## 关键文件

- `src/app/page.tsx` — 首页驾驶舱
- `src/app/products/[id]/page.tsx` — 产品详情
- `src/app/admin/items/page.tsx` — CMS 内容管理
- `src/lib/auth.ts` — 权限系统
- `supabase/migration-*.sql` — 数据库迁移

## 部署命令

- `./deploy.sh` → 开发测试（随机URL，不影响生产）
- `vercel --prod` → 发布到生产（需先登录 vercel）
