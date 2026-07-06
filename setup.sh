#!/bin/bash
# ============================================================
# Amazon Checklist App — Supabase Setup Script
# 一键初始化 Supabase 数据库
# ============================================================

set -e

echo "========================================="
echo " Amazon 新品自检清单 - 数据库初始化"
echo "========================================="
echo ""

# Check for required inputs
if [ -z "$1" ] || [ -z "$2" ]; then
  echo "使用方法:"
  echo "  bash setup.sh <SUPABASE_URL> <SERVICE_ROLE_KEY>"
  echo ""
  echo "获取方式:"
  echo "  1. 打开 https://supabase.com 创建免费项目"
  echo "  2. Project Settings > API"
  echo "  3. 复制 Project URL 和 service_role key"
  echo ""
  exit 1
fi

SUPABASE_URL="$1"
SERVICE_ROLE_KEY="$2"

echo "✓ Supabase URL: $SUPABASE_URL"
echo ""

# 1. Create tables
echo ">>> 创建数据库表..."
curl -s -X POST "${SUPABASE_URL}/rest/v1/rpc/exec_sql" \
  -H "apikey: ${SERVICE_ROLE_KEY}" \
  -H "Authorization: Bearer ${SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"$(cat supabase/schema.sql | tr '\n' ' ' | sed 's/"/\\"/g')\"}" \
  || echo "(Will use SQL Editor in Supabase dashboard)"

echo ""

# 2. Seed checklist items via the app's API
echo ">>> 提示: 部署到 Vercel 后，访问 /api/seed 即可自动导入检查项并创建管理员"
echo ""

# 3. Write .env.local
echo ">>> 写入环境变量配置..."
cat > .env.local << ENVEOF
NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${SERVICE_ROLE_KEY}
SUPABASE_SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}
JWT_SECRET=$(openssl rand -base64 32 2>/dev/null || python3 -c "import secrets; print(secrets.token_hex(32))")
ENVEOF

echo "✓ 配置已写入 .env.local"
echo ""
echo "========================================="
echo " 设置完成！"
echo ""
echo " 下一步:"
echo " 1. 在 Supabase SQL Editor 中执行 supabase/schema.sql"
echo " 2. 部署到 Vercel: npx vercel --prod"
echo " 3. 访问 /api/seed 初始化数据"
echo "========================================="
