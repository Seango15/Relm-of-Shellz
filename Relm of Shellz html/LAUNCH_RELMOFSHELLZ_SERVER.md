# Launch Guide: relmofshellz.com

This runbook covers what to run on a fresh Ubuntu server to launch this site with:
- Node app managed by PM2
- Nginx reverse proxy
- HTTPS via Let's Encrypt

## 1. Server Setup

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx curl git ufw
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

## 2. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
sudo ufw status
```

## 3. Deploy App Files

```bash
sudo mkdir -p /var/www/relmofshellz
sudo chown -R $USER:$USER /var/www/relmofshellz
cd /var/www/relmofshellz

# Option A: git clone
# git clone <your_repo_url> .

# Option B: upload files here and then continue
cd '/var/www/relmofshellz/Relm of Shellz html'
npm install --omit=dev
```

## 4. Environment Variables

Create `/var/www/relmofshellz/Relm of Shellz html/.env`.

For sandbox/test checkout (recommended while not live):

```env
ENVIRONMENT=sandbox
DISABLE_LIVE_MODE=true
PORT=3000
CLIENT_ID=<PAYPAL_SANDBOX_CLIENT_ID>
CLIENT_SECRET=<PAYPAL_SANDBOX_CLIENT_SECRET>
IMAGE_KEY=<YOUR_IMAGE_KEY>
PROTECTED_TOKEN=<YOUR_PROTECTED_TOKEN>
ALLOWED_ORIGINS=https://relmofshellz.com,https://www.relmofshellz.com
ENABLE_TOKEN_ENDPOINT=false
```

For production/live checkout:

```env
ENVIRONMENT=live
DISABLE_LIVE_MODE=false
PORT=3000
CLIENT_ID=<PAYPAL_LIVE_CLIENT_ID>
CLIENT_SECRET=<PAYPAL_LIVE_CLIENT_SECRET>
IMAGE_KEY=<YOUR_IMAGE_KEY>
PROTECTED_TOKEN=<YOUR_PROTECTED_TOKEN>
ALLOWED_ORIGINS=https://relmofshellz.com,https://www.relmofshellz.com
ENABLE_TOKEN_ENDPOINT=false
```

Important:
- `ENVIRONMENT=live` enables real PayPal.
- `DISABLE_LIVE_MODE=true` hard-blocks accidental live startup.
- Frontend PayPal client ID in `Relm of Shellz/index.html` and `Relm of Shellz/cart.html` must match `CLIENT_ID`.

Sync the frontend client ID after setting `.env`:

```bash
cd '/var/www/relmofshellz/Relm of Shellz html'
PAYPAL_ID=$(grep '^CLIENT_ID=' .env | cut -d '=' -f2-)
sed -i "s#<meta name=\"paypal-client-id\" content=\"[^\"]*\" />#<meta name=\"paypal-client-id\" content=\"$PAYPAL_ID\" />#" 'Relm of Shellz/index.html' 'Relm of Shellz/cart.html'
```

## 5. Start With PM2

```bash
cd '/var/www/relmofshellz/Relm of Shellz html'
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Run the command printed by `pm2 startup` to enable auto-start after reboot.

## 6. Nginx Config

```bash
sudo cp '/var/www/relmofshellz/Relm of Shellz html/nginx.relmofshellz.com.conf' /etc/nginx/sites-available/relmofshellz.com
sudo ln -s /etc/nginx/sites-available/relmofshellz.com /etc/nginx/sites-enabled/relmofshellz.com
sudo nginx -t
sudo systemctl reload nginx
```

## 7. DNS

In your DNS provider, set:
- `A` record: `@` -> your server IPv4
- `A` record: `www` -> your server IPv4

Wait for propagation, then verify:

```bash
dig +short relmofshellz.com
dig +short www.relmofshellz.com
```

## 8. HTTPS With Let's Encrypt

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d relmofshellz.com -d www.relmofshellz.com
```

Choose redirect to HTTPS when prompted.

## 9. Post-Launch Checks

```bash
curl -I https://relmofshellz.com
curl -s -o /tmp/create_order_live.json -w '%{http_code}\n' -X POST https://relmofshellz.com/create_order -H 'Content-Type: application/json' -d '{"intent":"CAPTURE","total":"12.34"}'
head -c 220 /tmp/create_order_live.json && echo
```

Expected:
- HTTP status `200`
- PayPal links should point to live (`api-m.paypal.com`, `www.paypal.com`) not sandbox.

## 10. Useful Ops Commands

```bash
pm2 status
pm2 logs relmofshellz --lines 100
pm2 restart relmofshellz
sudo systemctl status nginx
```

## 11. If Checkout Is Still Sandbox

Check these 3 items:
1. `.env` has `ENVIRONMENT=live`
2. Live `CLIENT_ID` and `CLIENT_SECRET` are in `.env`
3. PM2 process restarted after `.env` change:

```bash
pm2 restart relmofshellz --update-env
```
