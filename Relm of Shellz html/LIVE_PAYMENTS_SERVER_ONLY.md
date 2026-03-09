# Live Payments (Server-Only, No GitHub Live Secrets)

Use this when you want real payments on the server without exposing live secrets in GitHub.

## 1. Keep repository safe

- Keep local/project `.env` in sandbox for development.
- Do not commit live credentials.
- `.env.server-live` is ignored by git via `.gitignore`.

## 2. Prepare server live env file

On your server:

```bash
cd /var/www/relmofshellz
cp .env.server-live.example .env.server-live
```

Edit `.env.server-live` with real PayPal live credentials.

## 3. Activate live config on server only

```bash
cd /var/www/relmofshellz
cp .env.server-live .env
pm2 restart relmofshellz --update-env
```

## 4. Verify live checkout endpoint

```bash
curl -s -o /tmp/create_order_live.json -w '%{http_code}\n' -X POST https://relmofshellz.com/create_order \
  -H 'Content-Type: application/json' \
  -d '{"intent":"CAPTURE","total":"12.34"}'
head -c 220 /tmp/create_order_live.json && echo
```

Expected:
- HTTP `200`
- Response links reference live PayPal domains (`api-m.paypal.com`, `www.paypal.com`).

## 5. Optional rollback to sandbox

```bash
cd /var/www/relmofshellz
# Restore your sandbox .env content or copy a sandbox env file into .env
pm2 restart relmofshellz --update-env
```

## 6. One-command helpers (optional)

From `/var/www/relmofshellz`:

```bash
./activate-live-payments.sh
./rollback-sandbox.sh
./check-live-status.sh
```

These scripts backup your current `.env`, switch environments, restart PM2, and run a quick smoke check.
