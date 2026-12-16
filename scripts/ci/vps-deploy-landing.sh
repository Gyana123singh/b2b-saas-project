#!/usr/bin/env bash
set -euo pipefail

LANDING_DIR="/var/www/barinatech-landing"
ARCHIVE="/tmp/barina-landing-ci.tar.gz"

mkdir -p "$LANDING_DIR"
cd "$LANDING_DIR"

# Remove previous .next build & Next.js route-cache so stale Dec-12 HTML chunks are never served
rm -rf .next

# Extract pre-built Next.js bundle while preserving VPS environment files
tar -xzf "$ARCHIVE" -C "$LANDING_DIR"

# If node_modules was previously created by npm, recreate cleanly with pnpm without interactive prompt
if [ -d node_modules ] && [ ! -f node_modules/.modules.yaml ]; then
  rm -rf node_modules package-lock.json
fi

CI=true pnpm install --ignore-workspace --frozen-lockfile || CI=true pnpm install --ignore-workspace --no-frozen-lockfile

# Restart ONLY BarinaTech marketing site
pm2 restart barinatech-landing --update-env
pm2 save

rm -f "$ARCHIVE" /tmp/vps-deploy-landing.sh

sleep 3
curl -fsS http://127.0.0.1:3001/ >/dev/null

echo "[CD] barinatech-landing deployed and healthy."
pm2 ls
