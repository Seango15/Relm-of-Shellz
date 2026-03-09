#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  echo "Missing .env in $ROOT_DIR" >&2
  exit 1
fi

env_mode="$(grep -E '^ENVIRONMENT=' .env | sed 's/^ENVIRONMENT=//' || true)"
disable_live="$(grep -E '^DISABLE_LIVE_MODE=' .env | sed 's/^DISABLE_LIVE_MODE=//' || true)"

if [[ -z "$env_mode" ]]; then
  echo "ENVIRONMENT is not set in .env" >&2
  exit 1
fi

echo "Environment mode: $env_mode"
echo "DISABLE_LIVE_MODE: ${disable_live:-<not set>}"

if [[ "$env_mode" == "live" ]]; then
  echo "Mode summary: LIVE payments should be active if PayPal live credentials are valid."
else
  echo "Mode summary: SANDBOX/test payments are active."
fi

if command -v curl >/dev/null 2>&1; then
  origin="https://relmofshellz.com"
  status_code="$(curl -s -o /tmp/relm_check_order.json -w '%{http_code}' \
    -X POST http://127.0.0.1:3000/create_order \
    -H "Origin: $origin" \
    -H 'Content-Type: application/json' \
    -d '{"intent":"CAPTURE","total":"1.00"}' || true)"

  echo "create_order HTTP: ${status_code:-unknown}"
  if [[ -f /tmp/relm_check_order.json ]]; then
    if grep -q 'api-m.paypal.com' /tmp/relm_check_order.json; then
      echo "PayPal endpoint detected: LIVE (api-m.paypal.com)"
    elif grep -q 'api.sandbox.paypal.com' /tmp/relm_check_order.json; then
      echo "PayPal endpoint detected: SANDBOX (api.sandbox.paypal.com)"
    else
      echo "PayPal endpoint detection: inconclusive"
      head -c 220 /tmp/relm_check_order.json && echo
    fi
  fi
else
  echo "curl not available; skipping endpoint check."
fi
