# Squarespace Backup Checkout

This folder is a backup payment path you can use when PayPal is unavailable.

It does not replace your current site. It gives you a second checkout flow using Squarespace-hosted payment links.

## What is included

- `products.template.json`: map your internal product IDs to Squarespace checkout links.
- `checkout-fallback.js`: helper that redirects customers to the correct Squarespace payment link.
- `checkout-fallback.html`: simple static fallback checkout page example.
- `DEPLOY_STEPS.md`: quick go-live checklist.

## How to use

1. Copy `products.template.json` to `products.json`.
2. Replace placeholder URLs with your real Squarespace checkout/product links.
3. Load `products.json` from your site server or paste the map into your frontend config.
4. Call `redirectToSquarespaceCheckout(cart, map)` from your checkout error handler.

## Cart format expected

`checkout-fallback.js` expects cart items like:

```json
[
  { "id": "art1", "quantity": 1 },
  { "id": "printnotorious", "quantity": 2 }
]
```

Only one Squarespace URL can be opened at a time, so this backup flow picks one product at a time.

## Recommended fallback behavior

- If cart has exactly one item: redirect directly.
- If cart has multiple items: show manual selection page (`checkout-fallback.html`) with links for each item.

## Notes

- Keep all payment links in live mode once your Squarespace store is live.
- Test every link monthly.
- Do not store secrets in this folder.
