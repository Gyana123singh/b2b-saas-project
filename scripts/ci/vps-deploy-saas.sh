#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/barina-saas"
ARCHIVE="/tmp/barina-saas-ci.tar.gz"

mkdir -p "$APP_DIR"
cd "$APP_DIR"

# Clear previous compiled artifacts & Next.js route-cache before extracting fresh build
rm -rf packages/shared/dist apps/backend/dist apps/frontend/.next

# Extract pre-built bundle cleanly while preserving VPS .env files and private resume storage
tar -xzf "$ARCHIVE" -C "$APP_DIR"

# Ensure production dependencies stay synced without touching unrelated apps
pnpm install --frozen-lockfile || pnpm install --no-frozen-lockfile

# Restart ONLY Barina SaaS processes
pm2 restart barina-api barina-app --update-env
pm2 save

rm -f "$ARCHIVE" /tmp/vps-deploy-saas.sh

sleep 3
curl -fsS http://127.0.0.1:5020/api/v1/health >/dev/null
curl -fsS http://127.0.0.1:3020/ >/dev/null
curl -fsS http://127.0.0.1:3020/jobs >/dev/null

echo "[CD] barina-api and barina-app deployed and healthy."
pm2 ls
