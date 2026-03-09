Testing and quick start

This project uses a Node static server (`index.js`) and PHP endpoints for PayPal interactions.

1) Prepare environment
- Copy `.env.example` to `.env` and set real PayPal sandbox credentials.

```bash
cp .env.example .env
# then edit .env and paste sandbox client id/secret
```

2) Start the Node server
```bash
# If package.json has a start script
npm start
# or
node index.js
```

3) Quick server sanity
- Visit http://localhost:3000/ to see the served files (Node serves project root and `Relm of Shellz/`).

4) Test creation of a PayPal order (Node endpoint)
```bash
curl -s -X POST http://localhost:3000/create_order \
  -H "Content-Type: application/json" \
  -d '{"intent":"CAPTURE"}' | jq
```
Expected: JSON response containing `id`, `status`, etc. from PayPal.

5) Capture/completion (Node endpoint)
- Replace `<PAYPAL_ORDER_ID>` with the `id` from create_order response.
```bash
curl -s -X POST http://localhost:3000/complete_order \
  -H "Content-Type: application/json" \
  -d '{"order_id":"<PAYPAL_ORDER_ID>","intent":"capture"}' | jq
```

6) Frontend PayPal SDK example
- Include the SDK in HTML using your `CLIENT_ID`:
```html
<script src="https://www.paypal.com/sdk/js?client-id=your_paypal_sandbox_client_id_here&currency=USD"></script>
```
- Minimal integration example (calls Node endpoints above):
```javascript
paypal.Buttons({
  createOrder: () => fetch('/create_order', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({intent:'CAPTURE'})}).then(r=>r.json()).then(o=>o.id),
  onApprove: (data) => fetch('/complete_order', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({order_id: data.orderID, intent: 'capture'})}).then(r=>r.json()).then(res=>console.log(res))
}).render('#paypal-button-container');
```

7) PHP endpoints & `config.php`
- `create-order.php` expects a JSON payload of the shape:
```json
{ "items": [{"id":"art1","quantity":2},{"id":"pipe1","quantity":1}] }
```
- The server-side `$PRODUCTS` catalog lives in `create-order.php` (already present). `config.php` must exist and return `get_paypal_access_token()` (created in repo).
- To test PHP endpoints directly (if you have PHP installed):
```bash
php -S localhost:8000
# then POST to http://localhost:8000/create-order.php
```

8) `orders/logs.json`
- The PHP capture endpoint may append to `orders/logs.json`. A sample file is present.

9) Recommended repo cleanups (optional, but suggested)
-- Rename the frontend file typo (`Relm of Shellz/scrpit.js` -> `script.js`) and update HTML references:
```bash
git mv "Relm of Shellz/scrpit.js" "Relm of Shellz/script.js"
# update HTML references using sed or editor (or run the script-rename helper)
```
- Consider moving static assets into a single `public/` folder and updating the Express static middleware.

10) Troubleshooting
- If PayPal token requests fail, confirm `CLIENT_ID`/`CLIENT_SECRET` in `.env` and that network outbound access is allowed.
- Use `jq` to pretty-print JSON in the terminal: `apt install jq` (if missing).

11) Encrypted `.env` workflow (recommended for storing secrets in repo)

Create an encrypted copy of your `.env` and keep the ciphertext in the repo as `.env.enc`.

Encrypt (local machine):
```bash
# Make sure your plaintext .env exists, then run this to create .env.enc
openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -in .env -out .env.enc -pass pass:"YOUR_PASSPHRASE_HERE"
```

Run using the passphrase from an environment variable (do NOT commit the passphrase):
```bash
export ENV_DECRYPT_PASSPHRASE="YOUR_PASSPHRASE_HERE"
npm run start:secure
```

Notes:
- `start.mjs` decrypts `.env.enc` into memory and populates `process.env` before importing `index.js`.
- Keep plaintext `.env` out of the repo (`.gitignore` already contains `.env`). Commit only `.env.enc`.
- In CI, add `ENV_DECRYPT_PASSPHRASE` as a protected secret and run `npm run start:secure`.

Contact me if you want automated test scripts for create+capture flows using sandbox credentials.
