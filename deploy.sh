#!/bin/bash
# 一键部署脚本
# 用法：
#   ./deploy.sh          → 部署到开发环境（随机域名）
#   ./deploy.sh --prod   → 部署到生产环境（sop-142310.vercel.app）
set -e

cd "$(dirname "$0")"

# 设置你的 Vercel Token（或从环境变量读取）
VERCEL_TOKEN="${VERCEL_TOKEN:-your-vercel-token}"
SCOPE="1413447140-2043s-projects"
ALIAS="sop-142310.vercel.app"
PROD=false
[[ "$1" == "--prod" ]] && PROD=true

echo "🚀 Deploying to ${PROD:+PRODUCTION}${PROD:-dev}..."

# 创建唯一项目名
NAME="sop-$(date +%Y%m%d-%H%M%S)"

# 创建 Vercel 项目
PID=$(curl -sf -H "Authorization: Bearer $VERCEL_TOKEN" \
  -H "Content-Type: application/json" \
  'https://api.vercel.com/v10/projects' \
  -d "{\"name\":\"$NAME\",\"framework\":\"nextjs\"}" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

# 设置环境变量
for kv in \
  'JWT_SECRET=checklist-secret-key-2024' \
  'NEXT_PUBLIC_SUPABASE_URL=https://dzvnbcbjlcrunteqbssj.supabase.co' \
  'SUPABASE_SERVICE_ROLE_KEY=your-service-role-key' \
  'DEEPSEEK_API_KEY=your-deepseek-api-key'; do
  key="${kv%%=*}"; val="${kv#*=}"
  curl -sf -H "Authorization: Bearer $VERCEL_TOKEN" \
    -H "Content-Type: application/json" \
    "https://api.vercel.com/v10/projects/$PID/env" \
    -d "{\"key\":\"$key\",\"value\":\"$val\",\"target\":[\"production\"],\"type\":\"encrypted\"}" > /dev/null
done

# 链接并部署
rm -rf .vercel && mkdir -p .vercel
echo "{\"orgId\":\"team_AEJoXf52mQd6CZ5ZWwc3XpEd\",\"projectId\":\"$PID\"}" > .vercel/project.json
VERCEL_TOKEN=$VERCEL_TOKEN npx vercel deploy --prod --scope "$SCOPE" --yes

# Prod: alias to fixed domain
if $PROD; then
  sleep 3
  DID=$(curl -sf -H "Authorization: Bearer $VERCEL_TOKEN" \
    'https://api.vercel.com/v6/deployments?limit=1&state=READY' | python3 -c "import sys,json; print(json.load(sys.stdin)['deployments'][0]['uid'])")
  curl -sf -H "Authorization: Bearer $VERCEL_TOKEN" \
    -X DELETE "https://api.vercel.com/v3/now/aliases/$ALIAS" > /dev/null 2>&1 || true
  curl -sf -H "Authorization: Bearer $VERCEL_TOKEN" \
    -X POST "https://api.vercel.com/v13/deployments/$DID/aliases" \
    -H "Content-Type: application/json" -d "{\"alias\":\"$ALIAS\"}" > /dev/null
  echo ""
  echo "✅ Production: https://$ALIAS"
else
  echo ""
  echo "✅ Dev deployed (see URL above)"
  echo "   To publish to production: ./deploy.sh --prod"
fi
