#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env.server-live ]]; then
  echo "Missing .env.server-live. Create it from .env.server-live.example with real live credentials." >&2
  exit 1
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "pm2 not found. Install pm2 first: npm i -g pm2" >&2
  exit 1
fi

backup_file=".env.sandbox.backup.$(date +%Y%m%d-%H%M%S)"
cp .env "$backup_file"
cp .env.server-live .env

pm2 restart relmofshellz --update-env

echo "Switched to live config using .env.server-live"
echo "Sandbox backup saved as: $backup_file"

echo "Running live smoke check..."
status_code="$(curl -s -o /tmp/create_order_live.json -w '%{http_code}' \
  -X POST http://127.0.0.1:3000/create_order \
  -H 'Origin: https://relmofshellz.com' \
  -H 'Content-Type: application/json' \
  -d '{"intent":"CAPTURE","total":"12.34"}')"

echo "HTTP: $status_code"
head -c 260 /tmp/create_order_live.json && echo

if grep -q "api-m.paypal.com" /tmp/create_order_live.json; then
  echo "OK: Live PayPal endpoint detected."
else
  echo "WARN: Live PayPal endpoint not detected in response."
fi
