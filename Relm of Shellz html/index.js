import express from 'express';
import fetch from 'node-fetch';
import path from 'path';
import 'dotenv/config';
import { spawn } from 'child_process';
import fs from 'fs';
import compression from 'compression';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression());
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.paypal.com https://www.sandbox.paypal.com; connect-src 'self' https://api-m.paypal.com https://api-m.sandbox.paypal.com https://www.paypal.com https://www.sandbox.paypal.com; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; frame-src https://www.paypal.com https://www.sandbox.paypal.com; object-src 'none'; base-uri 'self'; form-action 'self'"
    );
    if (environment === 'live') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    next();
});
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({
    extended: true
}));
const port = process.env.PORT || 3000;
const environment = process.env.ENVIRONMENT || 'sandbox';
const liveModeDisabled = process.env.DISABLE_LIVE_MODE === 'true';
const client_id = process.env.CLIENT_ID;
const client_secret = process.env.CLIENT_SECRET;
const endpoint_url = environment === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
const tokenEndpointEnabled = process.env.ENABLE_TOKEN_ENDPOINT === 'true';
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean);
const rateBuckets = new Map();

const ordersDir = path.join(process.cwd(), 'orders');
const ordersLogPath = path.join(ordersDir, 'logs.json');
const inventoryPath = path.join(ordersDir, 'inventory.json');
const reservationPath = path.join(ordersDir, 'reservations.json');
const reservationTtlMs = Number(process.env.ORDER_RESERVATION_TTL_MS || (30 * 60 * 1000));

const INVENTORY_DEFAULTS = {
    art1: { name: 'Unbound', limit: 1 },
    art2: { name: 'Really Reality', limit: 1 },
    art3: { name: 'Outstanding', limit: 1 },
    art4: { name: 'Run', limit: 1 },
    art5: { name: 'Ultra Penthink', limit: 1 },
    blu: { name: 'Blu', limit: 150 },
    nipsey2: { name: 'Nipsey Blue', limit: 150 },
    phante: { name: 'Phante', limit: 150 },
    roddy: { name: 'Roddy', limit: 150 },
    zebra: { name: 'Zebra', limit: 150 },
    leopardspounce: { name: 'Leopard Spounce', limit: 150 },
    baby: { name: 'Baby', limit: 150 },
    beauty: { name: 'Essence of Beauty', limit: 150 },
    image011: { name: 'Lion Art', limit: 150 },
    image009: { name: 'Pounce', limit: 150 },
    malcolmx: { name: 'Malcolm X', limit: 150 },
    pacisback: { name: 'Tupac', limit: 150 },
    printblackwoman: { name: 'Black Woman', limit: 200 },
    printbob: { name: 'Bob', limit: 200 },
    printgiraffe: { name: 'Giraffe', limit: 200 },
    printherlean: { name: 'Her Lean', limit: 200 },
    printtiger: { name: 'Tiger', limit: 200 },
    printblack: { name: 'Black', limit: 200 },
    printnotorious: { name: 'Notorious', limit: 200 },
    bong1: { name: 'Amber Flow', limit: 5 },
    hookah1: { name: 'Reserve Collection', limit: 5 },
    pipe1: { name: 'Studio Essence', limit: 8 },
    'glass-hennessy-art': { name: 'Reserve Collection', limit: 5 },
    'glass-375ml-dusse': { name: 'Petite Sculpture', limit: 5 },
    'glass-900ml-dusse': { name: 'Royal 900ml', limit: 4 },
    'glass-smoke-pipe': { name: 'Crystal Vision', limit: 8 },
    'custom-glass-signature': { name: 'Custom Glass Signature', limit: 25 },
    'custom-glass-collector': { name: 'Custom Glass Collector', limit: 25 },
    'paintsip-apr2026': { name: 'Paint and Sip - April 2026', limit: 25 },
    'paintsip-may2026': { name: 'Paint and Sip - May 2026', limit: 25 }
};

function ensureJsonFile(filePath, defaultValue) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2));
    }
}

function ensureInventoryFiles() {
    if (!fs.existsSync(ordersDir)) {
        fs.mkdirSync(ordersDir, { recursive: true });
    }
    ensureJsonFile(ordersLogPath, []);
    ensureJsonFile(reservationPath, {});
    if (!fs.existsSync(inventoryPath)) {
        const products = {};
        const now = new Date().toISOString();
        Object.entries(INVENTORY_DEFAULTS).forEach(([id, product]) => {
            products[id] = {
                id,
                name: product.name,
                limit: product.limit,
                remaining: product.limit,
                updated_at: now
            };
        });
        fs.writeFileSync(inventoryPath, JSON.stringify({ products, updated_at: now }, null, 2));
    }
}

function readJsonFile(filePath, defaultValue) {
    try {
        const raw = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(raw);
    } catch {
        return defaultValue;
    }
}

function writeJsonFile(filePath, value) {
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2));
}

function getInventoryState() {
    ensureInventoryFiles();
    const current = readJsonFile(inventoryPath, { products: {}, updated_at: new Date().toISOString() });
    const products = current.products || {};
    let changed = false;
    const now = new Date().toISOString();

    Object.entries(INVENTORY_DEFAULTS).forEach(([id, defaults]) => {
        if (!products[id]) {
            products[id] = {
                id,
                name: defaults.name,
                limit: defaults.limit,
                remaining: defaults.limit,
                updated_at: now
            };
            changed = true;
            return;
        }

        if (!Number.isFinite(Number(products[id].limit))) {
            products[id].limit = defaults.limit;
            changed = true;
        }
        if (!Number.isFinite(Number(products[id].remaining))) {
            products[id].remaining = products[id].limit;
            changed = true;
        }
        if (!products[id].name) {
            products[id].name = defaults.name;
            changed = true;
        }
        if (!products[id].updated_at) {
            products[id].updated_at = now;
            changed = true;
        }
    });

    const nextState = {
        products,
        updated_at: changed ? now : (current.updated_at || now)
    };

    if (changed) {
        writeJsonFile(inventoryPath, nextState);
    }

    return nextState;
}

function getReservationsState() {
    ensureInventoryFiles();
    const state = readJsonFile(reservationPath, {});
    return (state && typeof state === 'object') ? state : {};
}

function pruneExpiredReservations(reservations, now = Date.now()) {
    let changed = false;
    Object.entries(reservations).forEach(([reservationId, reservation]) => {
        const created = new Date(reservation?.created_at || 0).getTime();
        if (!created || (now - created) > reservationTtlMs) {
            delete reservations[reservationId];
            changed = true;
        }
    });
    return changed;
}

function normalizeCartItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return { ok: false, error: 'At least one cart item is required' };
    }

    const aggregated = {};
    for (const raw of items) {
        const id = typeof raw?.id === 'string' ? raw.id.trim() : '';
        const qty = Number(raw?.quantity);
        if (!id || !Number.isInteger(qty) || qty <= 0 || qty > 100) {
            return { ok: false, error: 'Each item must include valid id and quantity (1-100)' };
        }
        aggregated[id] = (aggregated[id] || 0) + qty;
    }

    const normalizedItems = Object.entries(aggregated).map(([id, quantity]) => ({ id, quantity }));
    return { ok: true, items: normalizedItems };
}

function computeReservedByProduct(reservations) {
    const reserved = {};
    Object.values(reservations).forEach((reservation) => {
        const items = Array.isArray(reservation?.items) ? reservation.items : [];
        items.forEach((item) => {
            const id = item?.id;
            const qty = Number(item?.quantity || 0);
            if (!id || !Number.isInteger(qty) || qty <= 0) return;
            reserved[id] = (reserved[id] || 0) + qty;
        });
    });
    return reserved;
}

function appendOrderLog(entry) {
    const logs = readJsonFile(ordersLogPath, []);
    const nextLogs = Array.isArray(logs) ? logs : [];
    nextLogs.push(entry);
    writeJsonFile(ordersLogPath, nextLogs);
}

ensureInventoryFiles();

if (environment === 'live' && liveModeDisabled) {
    throw new Error('Live mode is disabled by DISABLE_LIVE_MODE=true');
}

function cacheNoStore(res) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
}

function hasPlaceholderCredentials() {
    const placeholders = new Set([
        'REPLACE_WITH_NEW_PAYPAL_CLIENT_ID',
        'REPLACE_WITH_NEW_PAYPAL_CLIENT_SECRET',
        'REPLACE_WITH_YOUR_CLIENT_ID',
        'REPLACE_WITH_YOUR_CLIENT_SECRET'
    ]);
    return placeholders.has(client_id || '') || placeholders.has(client_secret || '');
}

if (environment === 'live' && allowedOrigins.length === 0) {
    throw new Error('ALLOWED_ORIGINS must be set in live environment');
}

function createRateLimiter({ windowMs, max }) {
    const bucket = new Map();
    return (req, res, next) => {
        const ip = req.ip || req.socket?.remoteAddress || 'unknown';
        const now = Date.now();
        const current = bucket.get(ip) || [];
        const recent = current.filter(ts => (now - ts) < windowMs);
        if (recent.length >= max) {
            return res.status(429).json({ error: 'Too many requests' });
        }
        recent.push(now);
        bucket.set(ip, recent);
        next();
    };
}

function getRequestOrigin(req) {
    const origin = req.get('origin');
    if (origin) return origin;
    const referer = req.get('referer') || '';
    if (!referer) return '';
    try {
        return new URL(referer).origin;
    } catch {
        return '';
    }
}

function enforceTrustedOrigin(req, res, next) {
    const sourceOrigin = getRequestOrigin(req);

    // In live mode, require a browser origin/referrer and enforce allowlist when configured.
    if (environment === 'live' && !sourceOrigin) {
        return res.status(403).json({ error: 'Origin required' });
    }
    if (allowedOrigins.length > 0 && !allowedOrigins.includes(sourceOrigin)) {
        return res.status(403).json({ error: 'Origin not allowed' });
    }
    next();
}

const paymentLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
const tokenLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });
const imageLimiter = createRateLimiter({ windowMs: 60_000, max: 120 });

function normalizeUsdAmount(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
        return null;
    }
    return numeric.toFixed(2);
}

/**
 * Creates an order and returns it as a JSON response.
 * @function
 * @name createOrder
 * @memberof module:routes
 * @param {object} req - The HTTP request object.
 * @param {object} req.body - The request body containing the order information.
 * @param {string} req.body.intent - The intent of the order.
 * @param {object} res - The HTTP response object.
 * @returns {object} The created order as a JSON response.
 * @throws {Error} If there is an error creating the order.
 */
app.post('/create_order', enforceTrustedOrigin, paymentLimiter, async (req, res) => {
    cacheNoStore(res);
    const requestedTotal = normalizeUsdAmount(req.body.total);
    if (!requestedTotal) {
        return res.status(400).send({ error: 'A valid order total is required' });
    }

    const normalized = normalizeCartItems(req.body.items);
    if (!normalized.ok) {
        return res.status(400).send({ error: normalized.error });
    }

    const cartItems = normalized.items;
    const inventoryState = getInventoryState();
    const inventoryProducts = inventoryState.products || {};
    const unknownIds = cartItems
        .map(item => item.id)
        .filter(id => !inventoryProducts[id]);

    if (unknownIds.length > 0) {
        return res.status(400).send({
            error: 'Unknown product id(s)',
            product_ids: unknownIds
        });
    }

    const provisionalReservationId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const nowIso = new Date().toISOString();
    let reservationInserted = false;

    try {
        const reservationsBefore = getReservationsState();
        const pruned = pruneExpiredReservations(reservationsBefore);
        const reservedByProduct = computeReservedByProduct(reservationsBefore);

        const limitErrors = [];
        cartItems.forEach(({ id, quantity }) => {
            const product = inventoryProducts[id];
            const remaining = Number(product?.remaining || 0);
            const currentlyReserved = Number(reservedByProduct[id] || 0);
            const available = Math.max(0, remaining - currentlyReserved);

            if (quantity > available) {
                limitErrors.push({
                    id,
                    name: product?.name || id,
                    requested: quantity,
                    available,
                    remaining,
                    reserved: currentlyReserved
                });
            }
        });

        if (limitErrors.length > 0) {
            if (pruned) writeJsonFile(reservationPath, reservationsBefore);
            return res.status(409).send({
                error: 'One or more items exceed available inventory',
                inventory_conflicts: limitErrors
            });
        }

        reservationsBefore[provisionalReservationId] = {
            status: 'PENDING',
            items: cartItems,
            created_at: nowIso,
            intent: (req.body.intent || 'CAPTURE').toUpperCase(),
            total: requestedTotal
        };
        writeJsonFile(reservationPath, reservationsBefore);
        reservationInserted = true;

        const access_token = await get_access_token();
        const intent = (req.body.intent || 'CAPTURE').toUpperCase();
        const order_data_json = {
            intent: intent,
            purchase_units: [{
                amount: {
                    currency_code: 'USD',
                    value: requestedTotal
                }
            }]
        };

        const paypalResponse = await fetch(endpoint_url + '/v2/checkout/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${access_token}`
            },
            body: JSON.stringify(order_data_json)
        });

        const paypalJson = await paypalResponse.json();
        if (!paypalResponse.ok || !paypalJson?.id) {
            throw new Error(paypalJson?.message || `PayPal order creation failed (${paypalResponse.status})`);
        }

        const reservationsAfter = getReservationsState();
        const provisional = reservationsAfter[provisionalReservationId];
        if (provisional) {
            delete reservationsAfter[provisionalReservationId];
        }
        reservationsAfter[paypalJson.id] = {
            ...provisional,
            ...(provisional || {
                status: 'PENDING',
                items: cartItems,
                created_at: nowIso,
                intent,
                total: requestedTotal
            }),
            paypal_order_id: paypalJson.id,
            status: 'CREATED',
            updated_at: new Date().toISOString()
        };
        writeJsonFile(reservationPath, reservationsAfter);

        return res.send(paypalJson);
    } catch (err) {
        if (reservationInserted) {
            const reservations = getReservationsState();
            if (reservations[provisionalReservationId]) {
                delete reservations[provisionalReservationId];
                writeJsonFile(reservationPath, reservations);
            }
        }
        console.error('create_order error:', err);
        return res.status(500).send({ error: err.message || String(err) });
    }
});

/**
 * Completes an order and returns it as a JSON response.
 * @function
 * @name completeOrder
 * @memberof module:routes
 * @param {object} req - The HTTP request object.
 * @param {object} req.body - The request body containing the order ID and intent.
 * @param {string} req.body.order_id - The ID of the order to complete.
 * @param {string} req.body.intent - The intent of the order.
 * @param {object} res - The HTTP response object.
 * @returns {object} The completed order as a JSON response.
 * @throws {Error} If there is an error completing the order.
 */
app.post('/complete_order', enforceTrustedOrigin, paymentLimiter, (req, res) => {
    cacheNoStore(res);
    const orderId = req.body.order_id || req.body.orderID;
    const intent = (req.body.intent || 'capture').toLowerCase();
    if (!orderId) {
        return res.status(400).send({ error: 'order_id is required' });
    }

    get_access_token()
        .then(access_token => {
            return fetch(`${endpoint_url}/v2/checkout/orders/${orderId}/${intent}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${access_token}`
                }
            });
        })
        .then(response => response.json())
        .then(json => {
            console.log('complete_order status:', { id: json?.id, status: json?.status });

            const isSuccess = String(json?.status || '').toUpperCase() === 'COMPLETED';
            const finalizedOrderId = json?.id || orderId;
            const inventoryState = getInventoryState();
            const inventoryProducts = inventoryState.products || {};
            const reservations = getReservationsState();
            const pruned = pruneExpiredReservations(reservations);
            const reservation = reservations[finalizedOrderId];
            let inventoryUpdate = { updated: false, warning: null, products: [] };

            if (isSuccess && reservation?.items?.length) {
                const nowIso = new Date().toISOString();
                const changes = [];

                reservation.items.forEach(({ id, quantity }) => {
                    const product = inventoryProducts[id];
                    if (!product) return;
                    const currentRemaining = Number(product.remaining || 0);
                    const nextRemaining = Math.max(0, currentRemaining - Number(quantity || 0));
                    product.remaining = nextRemaining;
                    product.updated_at = nowIso;
                    changes.push({
                        id,
                        name: product.name || id,
                        quantity_captured: Number(quantity || 0),
                        remaining: nextRemaining,
                        limit: Number(product.limit || 0)
                    });
                });

                inventoryState.updated_at = nowIso;
                writeJsonFile(inventoryPath, inventoryState);
                delete reservations[finalizedOrderId];
                writeJsonFile(reservationPath, reservations);
                inventoryUpdate = { updated: true, warning: null, products: changes };
            } else {
                if (pruned) {
                    writeJsonFile(reservationPath, reservations);
                }
                inventoryUpdate.warning = 'Capture completed, but no active reservation was found for inventory decrement.';
            }

            appendOrderLog({
                paypal_order_id: finalizedOrderId,
                status: json?.status || 'UNKNOWN',
                payer: json?.payer || {},
                purchase_units: json?.purchase_units || [],
                reserved_items: reservation?.items || [],
                inventory_updated: inventoryUpdate.updated,
                captured_at: new Date().toISOString()
            });

            res.send({ ...json, inventory_update: inventoryUpdate });
        })
        .catch(err => {
            console.error('complete_order error:', err);
            res.status(500).send({ error: err.message || String(err) });
        });
});

app.get('/inventory_status', enforceTrustedOrigin, paymentLimiter, (req, res) => {
    cacheNoStore(res);
    const inventoryState = getInventoryState();
    const reservations = getReservationsState();
    const pruned = pruneExpiredReservations(reservations);
    if (pruned) {
        writeJsonFile(reservationPath, reservations);
    }
    const reservedByProduct = computeReservedByProduct(reservations);

    const products = Object.values(inventoryState.products || {}).map((product) => {
        const remaining = Number(product.remaining || 0);
        const reserved = Number(reservedByProduct[product.id] || 0);
        return {
            id: product.id,
            name: product.name,
            limit: Number(product.limit || 0),
            remaining,
            reserved,
            available: Math.max(0, remaining - reserved),
            updated_at: product.updated_at
        };
    });

    res.json({
        updated_at: inventoryState.updated_at,
        reservation_ttl_ms: reservationTtlMs,
        products
    });
});

app.post('/inventory_update', enforceTrustedOrigin, paymentLimiter, (req, res) => {
    cacheNoStore(res);
    const updates = req.body?.products;
    if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ error: 'products[] is required' });
    }

    const inventoryState = getInventoryState();
    const products = inventoryState.products || {};
    const errors = [];
    const nowIso = new Date().toISOString();

    updates.forEach((row) => {
        const id = typeof row?.id === 'string' ? row.id.trim() : '';
        const limit = Number(row?.limit);
        const remaining = Number(row?.remaining);

        if (!id || !products[id]) {
            errors.push({ id, error: 'Unknown product id' });
            return;
        }
        if (!Number.isInteger(limit) || limit < 0) {
            errors.push({ id, error: 'limit must be an integer >= 0' });
            return;
        }
        if (!Number.isInteger(remaining) || remaining < 0) {
            errors.push({ id, error: 'remaining must be an integer >= 0' });
            return;
        }
        if (remaining > limit) {
            errors.push({ id, error: 'remaining cannot be greater than limit' });
            return;
        }

        products[id].limit = limit;
        products[id].remaining = remaining;
        products[id].updated_at = nowIso;
    });

    if (errors.length > 0) {
        return res.status(400).json({
            error: 'One or more updates are invalid',
            details: errors
        });
    }

    inventoryState.products = products;
    inventoryState.updated_at = nowIso;
    writeJsonFile(inventoryPath, inventoryState);

    return res.json({ success: true, updated_at: nowIso, updated_count: updates.length });
});

app.post('/get_client_token', enforceTrustedOrigin, paymentLimiter, (req, res) => {
    cacheNoStore(res);
    get_access_token()
        .then(access_token => {
            const body = {};
            if (req.body.customer_id) {
                body.customer_id = req.body.customer_id;
            }

            return fetch(`${endpoint_url}/v1/identity/generate-token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${access_token}`
                },
                body: JSON.stringify(body)
            });
        })
        .then(response => response.json())
        .then(json => {
            if (json?.client_token) {
                return res.send(json.client_token);
            }
            return res.status(500).send({ error: 'Unable to generate client token', details: json });
        })
        .catch(err => {
            console.error('get_client_token error:', err);
            res.status(500).send({ error: err.message || String(err) });
        });
});

// Helper / Utility functions

// Only serve storefront assets; avoid exposing the project root on the web.
const storefrontRoot = path.join(process.cwd(), 'Relm of Shellz');
app.use(express.static(storefrontRoot, {
    maxAge: '1d',
    etag: true,
    lastModified: true,
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
        }
    }
}));
const imageRoots = [
    path.join(process.cwd(), 'images'),
    path.join(process.cwd(), '..', 'images')
];
imageRoots.forEach((imagesPath) => {
    if (fs.existsSync(imagesPath)) {
        app.use('/images', express.static(imagesPath, {
            maxAge: '7d',
            etag: true,
            lastModified: true
        }));
    }
});

// Endpoint: return protected token to same-origin clients (short-term convenience).
// Note: For production, issue short-lived tokens tied to session; avoid returning static secrets.
app.get('/get_protected_token', enforceTrustedOrigin, tokenLimiter, (req, res) => {
    cacheNoStore(res);
    if (!tokenEndpointEnabled) {
        return res.status(404).json({ error: 'Not found' });
    }
    const token = process.env.PROTECTED_TOKEN || '';
    if (!token) return res.status(500).json({ error: 'PROTECTED_TOKEN not configured' });
    res.json({ token });
});

// Protected image route - streams decrypted image when valid token provided.
// Requires two environment variables to be set:
// - PROTECTED_TOKEN : a secret token clients must send via `X-PROTECTED-TOKEN` header
// - IMAGE_KEY : passphrase used to encrypt images with OpenSSL (used by encrypt_images.sh)

app.get('/protected-image/:name', imageLimiter, (req, res) => {
    const name = req.params.name;
    // allow only safe filenames
    if (!/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|gif)$/i.test(name)) {
        return res.status(400).send('invalid filename');
    }

    const token = req.header('X-PROTECTED-TOKEN') || '';
    if (!process.env.PROTECTED_TOKEN || token !== process.env.PROTECTED_TOKEN) {
        return res.status(401).send('unauthorized');
    }

    const encPath = path.join(process.cwd(), 'encrypted_images', name + '.enc');
    // Ensure file exists
    try {
        if (!fs.existsSync(encPath)) return res.status(404).send('not found');
    } catch (err) {
        console.error('fs error', err);
        return res.status(500).send('server error');
    }

    // Decrypt using openssl and stream to response. Content-Type guessed by extension.
    const ext = path.extname(name).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : (ext === '.gif' ? 'image/gif' : 'image/jpeg');
    res.setHeader('Content-Type', mime);

    const key = process.env.IMAGE_KEY || '';
    if (!key) return res.status(500).send('server misconfigured');

    const openssl = spawn('openssl', ['enc', '-aes-256-cbc', '-d', '-pbkdf2', '-iter', '100000', '-salt', '-pass', `pass:${key}`, '-in', encPath]);
    openssl.on('error', (err) => {
        console.error('openssl spawn error', err);
        res.status(500).end();
    });
    openssl.stdout.pipe(res);
    openssl.stderr.on('data', d => console.error('openssl:', d.toString()));
});

//PayPal Developer YouTube Video:
//

//https://www.youtube.com/watch?v=HOkkbGSxmp4
function get_access_token() {
    if (!client_id || !client_secret || hasPlaceholderCredentials()) {
        return Promise.reject(new Error('CLIENT_ID and CLIENT_SECRET must be set in environment'));
    }

    const auth = `${client_id}:${client_secret}`;
    const data = 'grant_type=client_credentials';

    return fetch(`${endpoint_url}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(auth).toString('base64')}`
        },
        body: data
    })
    .then(res => {
        if (!res.ok) return res.text().then(text => { throw new Error(`PayPal token request failed (${res.status}): ${text}`); });
        return res.json();
    })
    .then(json => json.access_token);
}

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`)
})