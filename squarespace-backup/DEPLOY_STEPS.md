# Squarespace Backup - Deploy Steps

## 1. Build checkout links in Squarespace

1. Create matching products in your Squarespace store.
2. Copy each product checkout URL.
3. Put URLs into `products.json` (based on `products.template.json`).

## 2. Add fallback trigger to your existing checkout

Recommended behavior:

- If PayPal create/capture fails, show a button:
  `Continue with Backup Checkout`.
- That button opens `checkout-fallback.html` or calls `redirectToSquarespaceCheckout(...)`.

## 3. Test scenarios

- Single item cart with mapped product.
- Single item cart with missing mapping.
- Multi-item cart (should show manual fallback guidance).

## 4. Go live checklist

- All links point to live Squarespace domain.
- Product prices match your main store.
- Return/refund policy is visible on both systems.
- Support email is visible on fallback page.

## 5. Maintenance

- Review links monthly.
- Update links whenever product slugs change in Squarespace.
