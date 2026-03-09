# Relm of Shellz - AI Coding Agent Instructions

## Project Overview
**Relm of Shellz** is a full-stack e-commerce store selling original artwork and 420-related products (pipes, bongs, hookahs). The tech stack mixes:
- **Frontend**: HTML/CSS/JavaScript in `Relm of Shellz/` folder (cart UI, product galleries, mobile-responsive nav)
- **Backend**: Dual servers—Node.js Express (`index.js` on port 3000) + PHP scripts (`create-order.php`, `capture-order.php`, `capture-order.php`)
- **Payment**: PayPal Standard Checkout (v2 API) with `CAPTURE` intent (immediate payment)
- **Data**: Orders logged to `orders/logs.json` file; database schema exists in `include-db_connect.php` but not yet integrated

## Architecture & Data Flow

### Current Order Processing
1. **Cart submission** → Frontend (`Relm of Shellz/index.html`) sends `{ items: [{id, quantity}, ...] }` to PHP endpoint
2. **Server validation** → `create-order.php` validates product IDs against `$PRODUCTS` catalog, calculates total
3. **PayPal order created** → POST to `/v2/checkout/orders` (via `create-order.php` cURL)
4. **Frontend renders PayPal UI** → `script.js` loads PayPal SDK, renders buttons in `#payment_options` div
5. **User approves payment** → PayPal SDK calls `onApprove()`, sends order ID to backend
6. **Order capture** → `capture-order.php` POSTs to `/v2/checkout/orders/{id}/capture`, receives payment confirmation
7. **Order persisted** → Captured order data appended to `orders/logs.json` as JSON array entry

### Key Files & Responsibilities
- **`index.js`** – Express server running on port 3000; serves static assets and legacy PayPal routes (`/create_order`, `/complete_order`). *Note: PHP routes are preferred; this Node backend is being phased out.*
- **`config.php`** – Currently empty; should contain PayPal credentials and `PAYPAL_SANDBOX`, `get_paypal_access_token()` function
- **`create-order.php`** – Entry point for cart checkout. Validates items against `$PRODUCTS`, calculates total, creates PayPal order via cURL. Returns order ID as JSON.
- **`capture-order.php`** – Called after user approves PayPal payment. Captures funds, appends order entry to `orders/logs.json`, returns success response.
- **`Relm of Shellz/index.html`** – Main storefront; product gallery grid with product cards. Contains `addToCart()` function (currently alerts only).
- **`Relm of Shellz/script.js`** – Frontend logic: PayPal SDK initialization, button rendering, mobile menu toggle, error/success message handling. Loads PayPal SDK dynamically.
- **`Relm of Shellz/cart.html`** – Checkout page; displays cart total and PayPal button container. References `capture-order.php` endpoint.
- **`include-db_connect.php`** – PDO MySQL connection; stubbed but not yet used in production endpoints.
- **`Admin-orders.php`** – Admin dashboard for viewing orders; attempts to query MySQL `orders` table (will fail until DB integration is complete).
- **`orders/logs.json`** – Persistent order log (file-based). Each capture appends JSON object with PayPal order ID, status, payer, purchase units, timestamp.

## Critical Patterns & Conventions

### Product Catalog (Server-Side Only)
Products **must** be defined server-side in PHP as associative arrays in `$PRODUCTS` within `create-order.php`:
```php
$PRODUCTS = [
    'art1' => ['name' => 'Artwork Title 1', 'price' => 500.00],
    'art2' => ['name' => 'Artwork Title 2', 'price' => 750.00],
    'pipe1' => ['name' => 'Mini Pipe - Compact', 'price' => 25.00],
    'bong1' => ['name' => 'Bong - Elegant Glass', 'price' => 75.00],
    'hookah1' => ['name' => 'Hookah - Deluxe', 'price' => 120.00]
];
```
**Convention**: Always validate client-submitted product IDs against `$PRODUCTS` before calculating totals. Reject invalid IDs with HTTP 400 and `{ "error": "Invalid product: {id}" }`.

### Frontend Cart Submission
Client sends POST to `create-order.php` (currently via fetch in `script.js` or form submission):
```json
{
  "items": [
    {"id": "art1", "quantity": 2},
    {"id": "pipe1", "quantity": 1}
  ]
}
```
Backend maps `id` to catalog, validates, computes line totals, and passes items array to PayPal API with `unit_amount` and `quantity` fields.

### PayPal Configuration
- **Environment**: Controlled by constants in `config.php` (`PAYPAL_SANDBOX` = true/false)
- **API Base**: Sandbox: `https://api-m.sandbox.paypal.com`, Production: `https://api-m.paypal.com`
- **Auth**: Access tokens via `get_paypal_access_token()` function using client credentials (Basic auth to `/v1/oauth2/token`)
- **Order Intent**: Always `CAPTURE` for immediate payment (not `AUTHORIZE`)
- **Credentials**: `CLIENT_ID` and `CLIENT_SECRET` read from `.env` file

### Error Handling Convention
All PHP endpoints return JSON:
- **Success** (200–299): Full PayPal response or `{ "success": true, "order": {...} }`
- **Validation Error** (400): `{ "error": "message", "http_code": 400 }`
- **Server Error** (500): `{ "error": "message", "http_code": 500, "details": "raw PayPal response" }`

### Frontend-Backend Communication
- `create-order.php` ← receives cart items (JSON), returns `{ "id": "PAYPAL-ORDER-ID" }`
- `capture-order.php` ← receives `{ "orderID": "PAYPAL-ORDER-ID" }`, returns `{ "success": true, "order": {...} }`
-- PayPal SDK callbacks in `script.js` manage UI state: loading spinner, success/error alerts
- **Key decision**: Always validate on server-side; never trust client-submitted totals or product data

### Mobile Responsive Design
- **Breakpoint**: 768px (mobile ≤ 768px, desktop > 768px)
- **Mobile menu**: Hidden by default; `.menu-toggle` button visible only on mobile
-- `.nav-menu.show` class toggles visibility via `script.js` click handler
- Navigation fixed at top with z-index stacking: `.scrolling-header` (z-1000), `.nav-container` (z-999), `.nav-menu` (z-998)
- **Key decision**: Use `@media (max-width: 768px)` for mobile overrides, not media queries at breakpoint value

````instructions
# Relm of Shellz - AI Coding Agent Instructions

## Project Overview
**Relm of Shellz** is a full-stack e-commerce store selling original artwork and 420-related products (pipes, bongs, hookahs). The tech stack mixes:
- **Frontend**: HTML/CSS/JavaScript in `Relm of Shellz/` folder (cart UI, product galleries, mobile-responsive nav)
- **Backend**: Dual servers—Node.js Express (`index.js` on port 3000) + PHP scripts (`create-order.php`, `capture-order.php`, `capture-order.php`)
- **Payment**: PayPal Standard Checkout (v2 API) with `CAPTURE` intent (immediate payment)
- **Data**: Orders logged to `orders/logs.json` file; database schema exists in `include-db_connect.php` but not yet integrated

## Architecture & Data Flow

### Current Order Processing
1. **Cart submission** → Frontend (`Relm of Shellz/index.html`) sends `{ items: [{id, quantity}, ...] }` to PHP endpoint
2. **Server validation** → `create-order.php` validates product IDs against `$PRODUCTS` catalog, calculates total
3. **PayPal order created** → POST to `/v2/checkout/orders` (via `create-order.php` cURL)
4. **Frontend renders PayPal UI** → `script.js` loads PayPal SDK, renders buttons in `#payment_options` div
5. **User approves payment** → PayPal SDK calls `onApprove()`, sends order ID to backend
6. **Order capture** → `capture-order.php` POSTs to `/v2/checkout/orders/{id}/capture`, receives payment confirmation
7. **Order persisted** → Captured order data appended to `orders/logs.json` as JSON array entry

### Key Files & Responsibilities
- **`index.js`** – Express server running on port 3000; serves static assets and legacy PayPal routes (`/create_order`, `/complete_order`). *Note: PHP routes are preferred; this Node backend is being phased out.*
- **`config.php`** – Currently empty; should contain PayPal credentials and `PAYPAL_SANDBOX`, `get_paypal_access_token()` function
- **`create-order.php`** – Entry point for cart checkout. Validates items against `$PRODUCTS`, calculates total, creates PayPal order via cURL. Returns order ID as JSON.
- **`capture-order.php`** – Called after user approves PayPal payment. Captures funds, appends order entry to `orders/logs.json`, returns success response.
- **`Relm of Shellz/index.html`** – Main storefront; product gallery grid with product cards. Contains `addToCart()` function (currently alerts only).
- **`Relm of Shellz/script.js`** – Frontend logic: PayPal SDK initialization, button rendering, mobile menu toggle, error/success message handling. Loads PayPal SDK dynamically.
- **`Relm of Shellz/cart.html`** – Checkout page; displays cart total and PayPal button container. References `capture-order.php` endpoint.
- **`include-db_connect.php`** – PDO MySQL connection; stubbed but not yet used in production endpoints.
- **`Admin-orders.php`** – Admin dashboard for viewing orders; attempts to query MySQL `orders` table (will fail until DB integration is complete).
- **`orders/logs.json`** – Persistent order log (file-based). Each capture appends JSON object with PayPal order ID, status, payer, purchase units, timestamp.

## Critical Patterns & Conventions

### Product Catalog (Server-Side Only)
Products **must** be defined server-side in PHP as associative arrays in `$PRODUCTS` within `create-order.php`:
```php
$PRODUCTS = [
    'art1' => ['name' => 'Artwork Title 1', 'price' => 500.00],
    'art2' => ['name' => 'Artwork Title 2', 'price' => 750.00],
    'pipe1' => ['name' => 'Mini Pipe - Compact', 'price' => 25.00],
    'bong1' => ['name' => 'Bong - Elegant Glass', 'price' => 75.00],
    'hookah1' => ['name' => 'Hookah - Deluxe', 'price' => 120.00]
];
```
**Convention**: Always validate client-submitted product IDs against `$PRODUCTS` before calculating totals. Reject invalid IDs with HTTP 400 and `{ "error": "Invalid product: {id}" }`.

### Frontend Cart Submission
Client sends POST to `create-order.php` (currently via fetch in `script.js` or form submission):
```json
{
  "items": [
    {"id": "art1", "quantity": 2},
    {"id": "pipe1", "quantity": 1}
  ]
}
```
Backend maps `id` to catalog, validates, computes line totals, and passes items array to PayPal API with `unit_amount` and `quantity` fields.

### PayPal Configuration
- **Environment**: Controlled by constants in `config.php` (`PAYPAL_SANDBOX` = true/false)
- **API Base**: Sandbox: `https://api-m.sandbox.paypal.com`, Production: `https://api-m.paypal.com`
- **Auth**: Access tokens via `get_paypal_access_token()` function using client credentials (Basic auth to `/v1/oauth2/token`)
- **Order Intent**: Always `CAPTURE` for immediate payment (not `AUTHORIZE`)
- **Credentials**: `CLIENT_ID` and `CLIENT_SECRET` read from `.env` file

### Error Handling Convention
All PHP endpoints return JSON:
- **Success** (200–299): Full PayPal response or `{ "success": true, "order": {...} }`
- **Validation Error** (400): `{ "error": "message", "http_code": 400 }`
- **Server Error** (500): `{ "error": "message", "http_code": 500, "details": "raw PayPal response" }`

### Frontend-Backend Communication
- `create-order.php` ← receives cart items (JSON), returns `{ "id": "PAYPAL-ORDER-ID" }`
- `capture-order.php` ← receives `{ "orderID": "PAYPAL-ORDER-ID" }`, returns `{ "success": true, "order": {...} }`
- PayPal SDK callbacks in `script.js` manage UI state: loading spinner, success/error alerts
- **Key decision**: Always validate on server-side; never trust client-submitted totals or product data

### Mobile Responsive Design
- **Breakpoint**: 768px (mobile ≤ 768px, desktop > 768px)
- **Mobile menu**: Hidden by default; `.menu-toggle` button visible only on mobile
- `.nav-menu.show` class toggles visibility via `script.js` click handler
- Navigation fixed at top with z-index stacking: `.scrolling-header` (z-1000), `.nav-container` (z-999), `.nav-menu` (z-998)
- **Key decision**: Use `@media (max-width: 768px)` for mobile overrides, not media queries at breakpoint value

## Development & Deployment

### Environment Setup
1. **`.env` file** in project root (required for Node.js):
   ```
   PORT=3000
   ENVIRONMENT=sandbox
   CLIENT_ID=<your_paypal_sandbox_client_id>
   CLIENT_SECRET=<your_paypal_sandbox_client_secret>
   ```

2. **`config.php`** (currently empty; must be populated):
   ```php
   <?php
   define('PAYPAL_SANDBOX', getenv('ENVIRONMENT') === 'sandbox');
   define('PAYPAL_CLIENT_ID', getenv('CLIENT_ID'));
   define('PAYPAL_CLIENT_SECRET', getenv('CLIENT_SECRET'));
   
   function get_paypal_access_token() {
       $auth = PAYPAL_CLIENT_ID . ':' . PAYPAL_CLIENT_SECRET;
       $apiBase = PAYPAL_SANDBOX 
           ? 'https://api-m.sandbox.paypal.com'
           : 'https://api-m.paypal.com';
       
       $ch = curl_init("$apiBase/v1/oauth2/token");
       curl_setopt_array($ch, [
           CURLOPT_POST => true,
           CURLOPT_RETURNTRANSFER => true,
           CURLOPT_HTTPHEADER => [
               'Authorization: Basic ' . base64_encode($auth),
               'Content-Type: application/x-www-form-urlencoded'
           ],
           CURLOPT_POSTFIELDS => 'grant_type=client_credentials'
       ]);
       $response = json_decode(curl_exec($ch), true);
       curl_close($ch);
       return $response['access_token'] ?? null;
   }
   ```

3. **Database setup** (optional; currently JSON-based):
   - Update `include-db_connect.php` with actual credentials
   - Modify `capture-order.php` to INSERT orders into DB instead of JSON

### Running the Project
```bash
# Install Node dependencies
npm install

# Start Express server (serves legacy routes + static assets)
npm start

# Access storefront: http://localhost:3000/
```
PHP endpoints (`create-order.php`, `capture-order.php`) execute directly when called; no separate PHP server needed if using Node for static files.

**Routing decision**: When adding endpoints, prefer PHP for payment-critical logic; use Express only for static file serving or legacy endpoints.

### Testing the Checkout Flow
1. Navigate to `Relm of Shellz/cart.html`
2. PayPal button renders via `script.js` (requires valid `CLIENT_ID` in SDK URL)
3. Click "Pay with PayPal" → PayPal login → approve payment
4. `onApprove()` handler calls `capture-order.php` with order ID
5. Captured order appended to `orders/logs.json`
6. Success message displayed with payer name and amount

## Known Gaps & Inconsistencies

### Critical Issues
- **`config.php` is empty**: Must be populated with `PAYPAL_SANDBOX`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` constants and `get_paypal_access_token()` function for PHP endpoints to work
- **Database integration incomplete**: `Admin-orders.php` queries MySQL `orders` table, but `capture-order.php` only writes to `orders/logs.json`. Unify data source.
- **Frontend cart not functional**: `addToCart()` only alerts; no localStorage, session tracking, or actual cart submission to `create-order.php`
- **File name typo**: `scrpit.js` should be `script.js` (referenced inconsistently across HTML files)

### Architecture Ambiguities
- **Two backends**: Both Node.js (`index.js`, port 3000) and PHP endpoints coexist; unclear routing strategy
- **Static file serving**: Express manually serves `/style.css`, `/script.js` but files are in `Relm of Shellz/` subfolder with different name
- **PayPal SDK initialization**: `script.js` has hardcoded `client_id = "REPLACE_WITH_YOUR_CLIENT_ID"` placeholder; PayPal buttons won't render without fix

### Missing Implementations
- LocalStorage for persistent cart across page reloads
- Database integration for order storage instead of JSON
- Admin interface connected to actual order data
- Mobile payment method support (Apple Pay, Google Pay)
- Order status tracking and customer email notifications

## Common Tasks for Agents

### Add a New Product
1. Add entry to `$PRODUCTS` in `create-order.php` with unique `id`, `name`, and `price`
2. Add product card HTML to `Relm of Shellz/index.html` or appropriate category page (`.product-gallery > .product-card`)
3. Create product image file in `Relm of Shellz/` folder and reference in `<img src="...">` tag
4. Implement `addToCart('product_id', quantity)` call in button click handler (currently just alerts)
5. **Validation check**: Always test that product ID in frontend matches exactly with key in `$PRODUCTS` array (case-sensitive)

### Implement Frontend Cart Persistence
-- Use `localStorage` to store cart items: `localStorage.setItem('cart', JSON.stringify(items))`
-- Load cart on page load: `const cart = JSON.parse(localStorage.getItem('cart') || '[]')`
-- Update `addToCart()` to push items to array and update localStorage instead of just alerting
-- Calculate and display cart total in real-time as items are added
-- **Important**: Cart array structure must match `create-order.php` expectations: `{id, quantity}`; do not include prices in cart (prices come from server)

### Fix Checkout Flow
1. Populate `config.php` with PayPal credentials and `get_paypal_access_token()` function
2. Fix `script.js` hardcoded `client_id` placeholder; inject actual value from PayPal SDK URL
3. Update `Relm of Shellz/cart.html` to load cart from localStorage and submit via fetch to `create-order.php`
4. Verify `capture-order.php` receives order ID and calls PayPal `/v2/checkout/orders/{id}/capture` endpoint
5. Test full flow: add items → checkout → PayPal login → payment capture → order logged
6. **Debug tip**: Check browser console for PayPal SDK errors; verify `.env` credentials are loaded correctly in `config.php`

### Connect Database Integration
1. Configure `include-db_connect.php` with actual MySQL credentials
2. Modify `capture-order.php` to INSERT captured order into `orders` table instead of (or in addition to) JSON
3. Update `Admin-orders.php` query to reference actual DB table and display fields: `paypal_order_id`, `payer_name`, `payer_email`, `amount`, `status`, `created_at`
4. Test by capturing a test payment and verifying order appears in admin dashboard
5. **Migration strategy**: Keep writing to `orders/logs.json` during transition, then validate DB data before removing JSON logic

### Fix File Path & Naming Issues
-- Rename `Relm of Shellz/scrpit.js` → `Relm of Shellz/script.js`
-- Update all HTML `<script src="scrpit.js">` references to `script.js`
-- Configure Express static file serving to use `Relm of Shellz/` as root: `app.use(express.static('Relm of Shellz/'))`
-- Remove manual route handlers for `/style.css` and `/script.js` in `index.js`

````
