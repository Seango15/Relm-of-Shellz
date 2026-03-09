/*
  Squarespace backup checkout helper
  - Use this when PayPal checkout fails or is temporarily unavailable.
*/

function normalizeCart(cart) {
  if (!Array.isArray(cart)) return [];
  return cart
    .map((item) => ({
      id: typeof item?.id === 'string' ? item.id.trim() : '',
      quantity: Number(item?.quantity || 0)
    }))
    .filter((item) => item.id && Number.isInteger(item.quantity) && item.quantity > 0);
}

export function getSquarespaceUrlForSingleItem(item, productMap) {
  if (!item || !productMap || typeof productMap !== 'object') {
    return null;
  }
  const product = productMap[item.id];
  if (!product || typeof product.squarespaceCheckoutUrl !== 'string') {
    return null;
  }
  return product.squarespaceCheckoutUrl;
}

export function redirectToSquarespaceCheckout(cart, productMap) {
  const items = normalizeCart(cart);

  if (items.length === 0) {
    throw new Error('Cart is empty or invalid.');
  }

  if (items.length > 1) {
    throw new Error('Backup checkout supports one product link at a time. Use manual fallback page for multi-item carts.');
  }

  const checkoutUrl = getSquarespaceUrlForSingleItem(items[0], productMap);
  if (!checkoutUrl) {
    throw new Error('No Squarespace checkout URL configured for this product.');
  }

  window.location.href = checkoutUrl;
}
