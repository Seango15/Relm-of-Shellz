#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

if ! command -v pm2 >/dev/null 2>&1; then
  echo "pm2 not found. Install pm2 first: npm i -g pm2" >&2
  exit 1
fi

latest_backup="$(ls -1t .env.sandbox.backup.* 2>/dev/null | head -n 1 || true)"
if [[ -z "$latest_backup" ]]; then
  echo "No sandbox backup file found (.env.sandbox.backup.*)." >&2
  exit 1
fi

cp "$latest_backup" .env
pm2 restart relmofshellz --update-env

echo "Restored sandbox config from: $latest_backup"
