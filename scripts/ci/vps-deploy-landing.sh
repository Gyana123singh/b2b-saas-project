#!/usr/bin/env bash
set -euo pipefail

LANDING_DIR="/var/www/barinatech-landing"
ARCHIVE="/tmp/barina-landing-ci.tar.gz"

mkdir -p "$LANDING_DIR"
cd "$LANDING_DIR"

# Extract pre-built Next.js bundle while preserving VPS environment files
tar -xzf "$ARCHIVE" -C "$LANDING_DIR"

pnpm install --frozen-lockfile || pnpm install --no-frozen-lockfile

# Restart ONLY BarinaTech marketing site
pm2 restart barinatech-landing --update-env
pm2 save

rm -f "$ARCHIVE" /tmp/vps-deploy-landing.sh

sleep 3
curl -fsS http://127.0.0.1:3001/ >/dev/null

echo "[CD] barinatech-landing deployed and healthy."
pm2 ls
