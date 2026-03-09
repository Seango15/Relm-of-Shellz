// Mobile Menu Toggle
document.addEventListener('DOMContentLoaded', () => {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');

    if (menuToggle && navMenu) {
    menuToggle.dataset.menuBound = 'true';
    menuToggle.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
            navMenu.classList.toggle('show');
        });
    }

    // Close menu when a link is clicked
    const navLinks = document.querySelectorAll('.nav-menu a');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('show');
        });
    });

    // Lazy-load protected thumbnails near viewport and decode only to canvas size.
    const thumbs = document.querySelectorAll('.protected-thumb');
    const renderThumb = (canvas) => {
      if (!canvas || canvas.dataset.thumbLoaded === 'true') return;
      const file = canvas.dataset.file;
      if (!file || !window.loadProtectedImageToCanvas) return;
      const targetWidth = Number(canvas.getAttribute('width')) || canvas.clientWidth || 360;
      canvas.dataset.thumbLoaded = 'true';
      loadProtectedImageToCanvas(canvas, file, {
        watermark: 'Relm of Shellz',
        maxWidth: targetWidth
      }).catch(() => {
        canvas.dataset.thumbLoaded = 'false';
      });
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            renderThumb(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, {
        rootMargin: '300px 0px'
      });

      thumbs.forEach((canvas) => observer.observe(canvas));
    } else {
      thumbs.forEach((canvas) => renderThumb(canvas));
    }
});

// Ensure mobile menu state is reset when navigating / returning to a page
window.addEventListener('pageshow', () => {
  const nav = document.querySelector('.nav-menu');
  if (nav) nav.classList.remove('show');
});

// Fallback: delegated click handling so the menu toggle works even
// if the DOM was modified or scripts loaded in different order.
document.addEventListener('click', (e) => {
  const toggle = e.target.closest && e.target.closest('.menu-toggle');
  if (toggle) {
    if (toggle.dataset.menuBound === 'true') return;
    const nav = document.querySelector('.nav-menu');
    if (nav) nav.classList.toggle('show');
    return;
  }

  // Close the mobile menu when tapping a nav link
  const navLink = e.target.closest && e.target.closest('.nav-menu a');
  if (navLink) {
    const nav = document.querySelector('.nav-menu');
    if (nav) nav.classList.remove('show');
  }
});

// Alert handling (simplified)
function handle_close(event) {
    const alertElement = event.target.closest(".ms-alert");
    if (alertElement) alertElement.remove();
}

function handle_click(event) {
    if (event.target.classList.contains("ms-close")) {
        handle_close(event);
    }
}

document.addEventListener("click", handle_click);

function normalizeSiteFooter() {
  const footerText = 'Powered by the Relm of Shellz 2026';
  let footer = document.querySelector('footer');

  if (!footer) {
    footer = document.createElement('footer');
    document.body.appendChild(footer);
  }

  footer.innerHTML = '';
  const paragraph = document.createElement('p');
  paragraph.textContent = footerText;
  footer.appendChild(paragraph);
}

document.addEventListener('DOMContentLoaded', normalizeSiteFooter);

// Age Confirmation Logic
// Centralized Age-Gate handling (used by any page with an .age-gate)
function showRestrictedContent() {
  const gate = document.querySelector('.age-gate');
  const restricted = document.getElementById('restricted-content');
  document.body.classList.remove('age-gate-active');
  document.body.classList.remove('age-gate-visible');
  if (gate) {
    gate.setAttribute('aria-hidden', 'true');
    gate.classList.remove('visible');
    gate.classList.add('hidden');
  }
  if (restricted) {
    restricted.style.display = 'block';
    restricted.setAttribute('aria-hidden', 'false');
  }

  // Remove any previously injected product detail CTA on restricted pages.
  const prodLink = document.getElementById('product-detail-link');
  if (prodLink) prodLink.remove();
}

function confirmAge() {
  try { localStorage.setItem('relm_is21', 'true'); } catch (e) {}
  try {
    const currentPath = window.location.pathname.toLowerCase();
    const onGlassArtPage = currentPath.endsWith('/original-glass-art.html') || currentPath.endsWith('original-glass-art.html');
    if (onGlassArtPage) {
      sessionStorage.setItem('relm_glass_is21_session', 'true');
    }
  } catch (e) {}
  showRestrictedContent();
}

function denyAge() {
  try { localStorage.removeItem('relm_is21'); } catch (e) {}
  document.body.classList.remove('age-gate-active');
  document.body.classList.remove('age-gate-visible');
  window.location.href = 'index.html';
}

function addAgeGateDebugResetControl() {
  const currentPath = window.location.pathname.toLowerCase();
  const onGlassArtPage = currentPath.endsWith('/original-glass-art.html') || currentPath.endsWith('original-glass-art.html');
  if (!onGlassArtPage) return;

  const host = window.location.hostname;
  const params = new URLSearchParams(window.location.search);
  const isDebugMode = host === 'localhost' || host === '127.0.0.1' || params.get('ageDebug') === '1';
  if (!isDebugMode) return;

  if (document.getElementById('age-debug-reset-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'age-debug-reset-btn';
  btn.type = 'button';
  btn.textContent = 'Reset Age Verification';
  btn.style.position = 'fixed';
  btn.style.right = '12px';
  btn.style.bottom = '12px';
  btn.style.zIndex = '3001';
  btn.style.padding = '8px 10px';
  btn.style.border = 'none';
  btn.style.borderRadius = '6px';
  btn.style.background = '#111';
  btn.style.color = '#fff';
  btn.style.cursor = 'pointer';
  btn.style.fontSize = '12px';
  btn.style.opacity = '0.9';

  btn.addEventListener('click', () => {
    try {
      localStorage.removeItem('relm_is21');
      sessionStorage.removeItem('relm_glass_is21_session');
    } catch (e) {}
    window.location.reload();
  });

  document.body.appendChild(btn);
}

function trapFocus(modal) {
  if (!modal) return null;
  const focusable = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (!focusable.length) return null;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  function keyHandler(e) {
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    } else if (e.key === 'Escape') {
      // treat Escape as deny
      denyAge();
    }
  }

  modal.addEventListener('keydown', keyHandler);
  first.focus();
  return () => modal.removeEventListener('keydown', keyHandler);
}

// Wire up age-gate controls on pages that include the modal
document.addEventListener('DOMContentLoaded', () => {
  try {
    addAgeGateDebugResetControl();

    const is21 = localStorage.getItem('relm_is21');
    const modal = document.querySelector('.age-gate');
    const currentPath = window.location.pathname.toLowerCase();
    const forceGateOnThisPage = currentPath.endsWith('/original-glass-art.html') || currentPath.endsWith('original-glass-art.html');
    const glassSessionVerified = sessionStorage.getItem('relm_glass_is21_session') === 'true';
    // On glass art page, require a session confirmation so the gate reliably appears
    // for a new browser session even if a previous visit set persistent localStorage.
    const shouldShowRestricted = forceGateOnThisPage
      ? glassSessionVerified
      : is21 === 'true';

    if (shouldShowRestricted) {
      showRestrictedContent();
    } else if (modal) {
      document.body.classList.add('age-gate-active');
      document.body.classList.add('age-gate-visible');
      modal.classList.remove('hidden');
      modal.classList.add('visible');
      modal.setAttribute('aria-hidden', 'false');
      const confirmBtn = document.getElementById('age-confirm');
      const denyBtn = document.getElementById('age-deny');
      if (confirmBtn) confirmBtn.addEventListener('click', confirmAge);
      if (denyBtn) denyBtn.addEventListener('click', denyAge);

      const restricted = document.getElementById('restricted-content');
      if (restricted) {
        restricted.style.display = 'none';
        restricted.setAttribute('aria-hidden', 'true');
      }

      trapFocus(modal);
    } else {
      // If a page has no age-gate modal, ensure header state is not stuck.
      document.body.classList.remove('age-gate-active');
      document.body.classList.remove('age-gate-visible');
    }
  } catch (e) {}
});
// Helper / Utility functions
let current_customer_id;
let order_id;
let script_to_head = (attributes_object) => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      for (const name of Object.keys(attributes_object)) {
        script.setAttribute(name, attributes_object[name]);
      }
      document.head.appendChild(script);
      script.addEventListener('load', resolve);
      script.addEventListener('error', reject);
    });
}
let reset_purchase_button = () => {
    document.querySelector("#card-form").querySelector("input[type='submit']").removeAttribute("disabled");
    document.querySelector("#card-form").querySelector("input[type='submit']").value = "Purchase";
}

const is_user_logged_in = () => {
  return new Promise((resolve) => {
    customer_id = localStorage.getItem("logged_in_user_id") || "";
    resolve();
  });
}

const get_client_token = () => {
  return new Promise(async (resolve, reject) => {
    try {
      const response = await fetch("/get_client_token", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "customer_id": current_customer_id }),
      });

      const client_token = await response.text();
      resolve(client_token);
    } catch (error) {
      reject(error);
    }
  });
}


// =====================================================================
// CART SYSTEM (localStorage-based)
// =====================================================================
const CART_STORAGE_KEY = 'relm_cart';

// Map product IDs to image filenames for cart thumbnails
const PRODUCT_IMAGE_MAP = {
  'art1': 'Abstract1.jpg',
  'art2': 'Abstract2.jpg',
  'art3': 'Abstract3.jpg',
  'art4': 'Abstract4.jpg',
  'art5': 'Abstract5.jpg',
  'pipe1': 'IMG_20220308_163854_144.jpg',
  'bong1': 'Dusse_Bong.jpg',
  'hookah1': 'Hennesey_bong.jpg',
  'blu': 'blu.jpg',
  'nipsey2': 'nipsey2.jpg',
  'phante': 'Phante.jpg',
  'roddy': 'Roddy.jpg',
  'zebra': 'ElZebrae.jpg',
  'leopardspounce': 'LeopardsPounce.jpg',
  'baby': 'baby.jpg',
  'beauty': 'BEAUTY.jpg',
  'image011': 'Abstract1.jpg',
  'image009': 'LeopardsPounce.jpg',
  'printbeauty2': 'BEAUTY.jpg',
  'printblackwoman': 'Black Woman .jpg',
  'printbob': 'Bob.jpg',
  'printgiraffe': 'Giraffe cropped.jpg',
  'printherlean': 'Her_Lean.jpg',
  'printphante': 'Phante.jpg',
  'printleopard2': 'LeopardsPounce.jpg',
  'printtiger': 'Tiger.jpg',
  'printblack': 'black.jpg',
  'printnotorious': 'notorious 8x10.jpg',
  'print20201225': '20201225_112439.jpg',
  'print20220323': '20220323_144448.jpg',
  'printimg203146': 'IMG_20220304_203146_635.jpg',
  'printimg163854': 'IMG_20220308_163854_144.jpg',
  'printresized20220323': 'Resized_20220323_161057_1121867101394.jpeg',
  'paintsip-apr2026': 'Abstract2.jpg',
  'paintsip-may2026': 'Abstract3.jpg',
  'glass-hennessy-art': 'Hennessy_glassart.jpg',
  'glass-375ml-dusse': '375ML_dusse.jpg',
  'glass-900ml-dusse': '375ML_1Ldusse.jpg',
  'glass-smoke-pipe': 'IMG_20220304_203146_635.jpg',
  'custom-glass-signature': 'Hennessy_glassart.jpg',
  'custom-glass-collector': 'Dusse_Bong.jpg'
};

const IMAGE_NAME_FALLBACKS = {
  'Abstract1.jpg': 'blu.jpg',
  'Abstract2.jpg': 'nipsey2.jpg',
  'Abstract3.jpg': 'BEAUTY.jpg',
  'original1.jpg': 'blu.jpg',
  'pipe1.jpg': 'IMG_20220308_163854_144.jpg',
  'bong1.jpg': 'Dusse_Bong.jpg',
  'hookah1.jpg': 'Hennesey_bong.jpg',
  'MalcolmX.jpg': 'night vision.jpg',
  'PacisBack.jpg': 'Phante.jpg',
  'BEAUTY POSTCARD (WEB) (1).jpg': 'BEAUTY.jpg',
  'IMG_20210807_161610_737.jpg': 'Abstract1.jpg',
  'LeopardsPounce (1).jpg': 'LeopardsPounce.jpg',
  'IMG_20220308_163854_068.jpg': 'IMG_20220308_163854_144.jpg',
  'Phante (1).jpg': 'Phante.jpg',
  'MuhammadAli.jpg': 'ElZebrae.jpg'
};

function getImageCandidateUrls(imageName) {
  const names = [imageName];
  const fallbackName = IMAGE_NAME_FALLBACKS[imageName];
  if (fallbackName && fallbackName !== imageName) names.push(fallbackName);

  const urls = [];
  names.forEach((name) => {
    const encodedName = encodeURIComponent(name);
    urls.push(`/images/${encodedName}`);
    urls.push(`/Relm%20of%20Shellz/${encodedName}`);
    urls.push(`/${encodedName}`);
    urls.push(name);
  });

  return [...new Set(urls)];
}

function getCart() {
  const stored = localStorage.getItem(CART_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  updateCartUI();
}

function addToCart(productId, productName, productPrice) {
  if (!productId || !productName || productPrice === undefined) {
    return;
  }
  const cart = getCart();
  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ id: productId, name: productName, price: productPrice, quantity: 1 });
  }
  saveCart(cart);
  showCartNotification(`${productName} added to cart!`);
}

function removeFromCart(productId) {
  let cart = getCart();
  cart = cart.filter(item => item.id !== productId);
  saveCart(cart);
}

function updateCartQuantity(productId, quantity) {
  const cart = getCart();
  const item = cart.find(i => i.id === productId);
  if (item) {
    item.quantity = Math.max(1, quantity);
    saveCart(cart);
  }
}

function updateCartUI() {
  const cart = getCart();
  const cartItemsDiv = document.getElementById('cart-items');
  const cartTotalSpan = document.getElementById('cart-total');
    if (cartItemsDiv) {
    if (cart.length === 0) {
      cartItemsDiv.innerHTML = '<p>Your cart is empty.</p>';
    } else {
      // Render thumbnail canvas + details
      cartItemsDiv.innerHTML = cart.map(item => `
        <div class="cart-item">
          <div class="left">
            <canvas id="thumb-${item.id}" width="120" height="90" aria-label="thumbnail-${item.id}"></canvas>
            <div>
              <strong>${item.name}</strong><br />
              Qty: <input class="cart-qty-input" type="number" min="1" value="${item.quantity}" onchange="updateCartQuantity('${item.id}', this.value)">
            </div>
          </div>
          <div>$${(item.price * item.quantity).toFixed(2)} <button class="remove-btn" onclick="removeFromCart('${item.id}')">Remove</button></div>
        </div>
      `).join('');

      // After DOM updated, attempt to load protected thumbnails for each item
      setTimeout(() => {
        cart.forEach(item => {
          const canvasId = `#thumb-${item.id}`;
          const imageName = PRODUCT_IMAGE_MAP[item.id];
          if (imageName && window.loadProtectedImageToCanvas) {
            // Draw a small thumbnail; swallow errors so cart still renders
            loadProtectedImageToCanvas(canvasId, imageName, { watermark: '', maxWidth: 200 }).catch(() => {});
          }
        });
      }, 50);
    }
  }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (cartTotalSpan) cartTotalSpan.textContent = total.toFixed(2);

  const checkoutTrigger = document.getElementById('open-checkout-modal');
  const cardCheckoutTrigger = document.getElementById('open-card-checkout-modal');
  if (checkoutTrigger) {
    checkoutTrigger.disabled = cart.length === 0;
  }
  if (cardCheckoutTrigger) {
    cardCheckoutTrigger.disabled = cart.length === 0;
  }
}

function showCartNotification(message) {
  const alertsDiv = document.getElementById('alerts') || (() => { const div = document.createElement('div'); div.id = 'alerts'; document.body.appendChild(div); return div; })();
  alertsDiv.innerHTML = `<div class="ms-alert ms-action">${message}</div>`;
  setTimeout(() => { alertsDiv.innerHTML = ''; }, 3000);
}

const PAINT_SIP_TICKET_PRICE = 35;
const PAINT_SIP_TICKET_LIMIT = 25;

function addEventTickets(eventId, eventName, qtyInputId) {
  const qtyInput = document.getElementById(qtyInputId);
  const requestedQty = Math.max(1, Number(qtyInput?.value || 1));
  const itemId = `paintsip-${eventId}`;
  const cart = getCart();
  const existing = cart.find((item) => item.id === itemId);
  const currentQty = existing ? existing.quantity : 0;
  const remaining = PAINT_SIP_TICKET_LIMIT - currentQty;

  if (remaining <= 0) {
    showCartNotification(`${eventName} is sold out right now.`);
    return;
  }

  const qtyToAdd = Math.min(requestedQty, remaining);
  if (existing) {
    existing.quantity += qtyToAdd;
  } else {
    cart.push({ id: itemId, name: `${eventName} Ticket`, price: PAINT_SIP_TICKET_PRICE, quantity: qtyToAdd });
  }

  saveCart(cart);
  const remainingAfter = remaining - qtyToAdd;
  const partial = qtyToAdd < requestedQty ? ` Added ${qtyToAdd} (limit reached).` : ` Added ${qtyToAdd} ticket(s).`;
  showCartNotification(`${eventName}:${partial} ${remainingAfter} left.`);
}

window.addEventTickets = addEventTickets;

document.addEventListener('DOMContentLoaded', updateCartUI);

function applyPrintSquareInchPricing() {
  const path = window.location.pathname.toLowerCase();
  const onSupportedPage = path.endsWith('/index.html') || path.endsWith('index.html') || path.endsWith('/') || path.endsWith('/art-prints.html') || path.endsWith('art-prints.html') || path.endsWith('/art-prints1.html') || path.endsWith('art-prints1.html');
  if (!onSupportedPage) return;

  const paperRatePerSqIn = 0.6;
  const canvasRatePerSqIn = 0.8;
  const options = document.querySelectorAll('.art-prints-gallery .buy-controls select option');
  options.forEach((option) => {
    const text = option.textContent || '';
    const match = text.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i);
    if (!match) return;

    const width = Number(match[1]);
    const height = Number(match[2]);
    if (!Number.isFinite(width) || !Number.isFinite(height)) return;

    const isCanvas = /canvas/i.test(text);
    const ratePerSqIn = isCanvas ? canvasRatePerSqIn : paperRatePerSqIn;
    const price = Number((width * height * ratePerSqIn).toFixed(2));
    const labelWithoutPrice = text.replace(/\s*-\s*\$?\d+(?:\.\d+)?\s*$/, '');
    option.value = price.toFixed(2);
    option.textContent = `${labelWithoutPrice} - $${price.toFixed(2)}`;
  });
}

function applyHomepageFeaturedPrintPricing() {
  const path = window.location.pathname.toLowerCase();
  const onHomepage = path.endsWith('/index.html') || path.endsWith('index.html') || path.endsWith('/');
  if (!onHomepage) return;

  const featuredSelects = document.querySelectorAll('.bottom-gallery .buy-controls select');
  if (!featuredSelects.length) return;

  const paperRatePerSqIn = 0.6;
  const canvasRatePerSqIn = 0.8;
  const sizes = ['4x5', '5x7', '8x10', '11x17', '16x20'];
  const extendedSizes = ['4x5', '5x7', '8x10', '11x17', '16x20', '18x24', '30x40'];

  const tiers = sizes.map((size) => {
    const [w, h] = size.split('x').map(Number);
    const sqIn = w * h;
    return {
      size,
      paper: Number((sqIn * paperRatePerSqIn).toFixed(2)),
      canvas: Number((sqIn * canvasRatePerSqIn).toFixed(2))
    };
  });

  featuredSelects.forEach((select) => {
    const selectId = select.id || '';
    const isNipseyOrEssence = selectId === 'index-size-nipsey2' || selectId === 'index-size-beauty';
    const activeTiers = isNipseyOrEssence
      ? extendedSizes.map((size) => {
          const [w, h] = size.split('x').map(Number);
          const sqIn = w * h;
          return {
            size,
            paper: Number((sqIn * paperRatePerSqIn).toFixed(2)),
            canvas: Number((sqIn * canvasRatePerSqIn).toFixed(2))
          };
        })
      : tiers;

    const optionsMarkup = activeTiers.map((tier) => (
      `<option value="${tier.paper}">${tier.size} Paper - $${tier.paper}</option>` +
      `<option value="${tier.canvas}">${tier.size} Canvas - $${tier.canvas}</option>`
    )).join('');

    select.innerHTML = optionsMarkup;
  });
}

function addWorkNotesSections() {
  const cards = document.querySelectorAll('.gallery-card, .product-card');
  cards.forEach((card) => {
    if (card.querySelector('.piece-work-note')) return;

    const title = (card.querySelector('h3')?.textContent || card.querySelector('img')?.alt || 'Artwork').trim();
    const note = document.createElement('section');
    note.className = 'piece-work-note';
    note.innerHTML = `
      <p>${title}: Share the story, inspiration, process, and meaning behind this work here.</p>
    `;
    card.appendChild(note);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyPrintSquareInchPricing();
  applyHomepageFeaturedPrintPricing();
  addWorkNotesSections();
});

function ensurePolicyPageLinks() {
  const policyHref = 'return-refund-policy.html';

  const navMenus = document.querySelectorAll('.nav-menu');
  navMenus.forEach((menu) => {
    const existing = Array.from(menu.querySelectorAll('a')).find((a) => (a.getAttribute('href') || '') === policyHref);
    if (existing) return;

    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = policyHref;
    link.textContent = 'Policy & Contact';
    li.appendChild(link);
    menu.appendChild(li);
  });
}

document.addEventListener('DOMContentLoaded', ensurePolicyPageLinks);

const paypal_sdk_url = "https://www.paypal.com/sdk/js";
const client_id = document.querySelector('meta[name="paypal-client-id"]')?.content || "REPLACE_WITH_YOUR_CLIENT_ID";
const currency = "USD";
const intent = "capture";

let display_error_alert = () => {
    document.getElementById("alerts").innerHTML = `<div class="ms-alert ms-action2 ms-small"><span class="ms-close"></span><p>An Error Ocurred! (View console for more info)</p>  </div>`;
}
let display_success_message = (object) => {
    order_details = object.order_details;
    paypal_buttons = object.paypal_buttons;
    let intent_object = intent === "authorize" ? "authorizations" : "captures";
    //Custom Successful Message
    document.getElementById("alerts").innerHTML = `<div class=\'ms-alert ms-action\'>Thank you ` + (order_details?.payer?.name?.given_name || ``) + ` ` + (order_details?.payer?.name?.surname || ``) + ` for your payment of ` + order_details.purchase_units[0].payments[intent_object][0].amount.value + ` ` + order_details.purchase_units[0].payments[intent_object][0].amount.currency_code + `!</div>`;

    //Close out the PayPal buttons that were rendered
    paypal_buttons.close();
    document.getElementById("card-form").classList.add("hide");
}

//PayPal Code - Only initialize if payment_options element exists
if (document.getElementById('payment_options')) {
  is_user_logged_in()
  .then(() => {
      return get_client_token();
  })
  .then((client_token) => {
    //https://developer.paypal.com/sdk/js/configuration/#link-queryparameters
    return script_to_head({"src": paypal_sdk_url + "?client-id=" + client_id + "&enable-funding=venmo&currency=" + currency + "&intent=" + intent + "&components=buttons,hosted-fields", "data-client-token": client_token}) //https://developer.paypal.com/sdk/js/configuration/#link-configureandcustomizeyourintegration
})
.then(() => {
    //Handle loading spinner
    document.getElementById("loading").classList.add("hide");
    document.getElementById("content").classList.remove("hide");
    let paypal_buttons = paypal.Buttons({ // https://developer.paypal.com/sdk/js/reference
        onClick: (data) => { // https://developer.paypal.com/sdk/js/reference/#link-oninitonclick
            //Custom JS here
        },
        style: { //https://developer.paypal.com/sdk/js/reference/#link-style
            shape: 'rect',
            color: 'gold',
            layout: 'vertical',
            label: 'paypal'
        },

        createOrder: function(data, actions) { //https://developer.paypal.com/docs/api/orders/v2/#orders_create
          const cart = getCart();
          const total = cart.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity || 0)), 0).toFixed(2);
          const items = cart.map((item) => ({ id: item.id, quantity: Number(item.quantity || 0) }));
            return fetch("/create_order", {
                method: "post", headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify({ "intent": intent, "total": total, "items": items })
            })
            .then((response) => response.json())
            .then((order) => { return order.id; });
        },

        onApprove: function(data, actions) {
            order_id = data.orderID;
            return fetch("/complete_order", {
                method: "post", headers: { "Content-Type": "application/json; charset=utf-8" },
                body: JSON.stringify({
                    "intent": intent,
                    "order_id": order_id
                })
            })
            .then((response) => response.json())
            .then((order_details) => {
                display_success_message({"order_details": order_details, "paypal_buttons": paypal_buttons});
             })
             .catch((error) => {
                display_error_alert()
             });
        },

        onCancel: function (data) {
            document.getElementById("alerts").innerHTML = `<div class="ms-alert ms-action2 ms-small"><span class="ms-close"></span><p>Order cancelled!</p>  </div>`;
        },

        onError: function(err) {
            display_error_alert();
        }
    });
    paypal_buttons.render('#payment_options');
    //Hosted Fields
    if (paypal.HostedFields.isEligible()) {
        // Renders card fields
        paypal_hosted_fields = paypal.HostedFields.render({
          // Call your server to set up the transaction
          createOrder: () => {
            const cart = getCart();
            const total = cart.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity || 0)), 0).toFixed(2);
            const items = cart.map((item) => ({ id: item.id, quantity: Number(item.quantity || 0) }));
            return fetch("/create_order", {
                method: "post", headers: { "Content-Type": "application/json; charset=utf-8" },
                body: JSON.stringify({ "intent": intent, "total": total, "items": items })
            })
            .then((response) => response.json())
            .then((order) => { order_id = order.id; return order.id; });
          },
          styles: {
            '.valid': {
              color: 'green'
            },
            '.invalid': {
              color: 'red'
            },
            'input': {
                'font-size': '16pt',
                'color': '#ffffff'
            },
          },
          fields: {
            number: {
              selector: "#card-number",
              placeholder: "4111 1111 1111 1111"
            },
            cvv: {
              selector: "#cvv",
              placeholder: "123"
            },
            expirationDate: {
              selector: "#expiration-date",
              placeholder: "MM/YY"
            }
          }
        }).then((card_fields) => {
         document.querySelector("#card-form").addEventListener("submit", (event) => {
            event.preventDefault();
            document.querySelector("#card-form").querySelector("input[type='submit']").setAttribute("disabled", "");
            document.querySelector("#card-form").querySelector("input[type='submit']").value = "Loading...";
            card_fields
              .submit(
                //Customer Data BEGIN
                //This wasn't part of the video guide originally, but I've included it here
                //So you can reference how you could send customer data, which may
                //be a requirement of your project to pass this info to card issuers
                {
                  // Cardholder's first and last name
                  cardholderName: "Raúl Uriarte, Jr.",
                  // Billing Address
                  billingAddress: {
                    // Street address, line 1
                    streetAddress: "123 Springfield Rd",
                    // Street address, line 2 (Ex: Unit, Apartment, etc.)
                    extendedAddress: "",
                    // State
                    region: "AZ",
                    // City
                    locality: "CHANDLER",
                    // Postal Code
                    postalCode: "85224",
                    // Country Code
                    countryCodeAlpha2: "US",
                  },
                }
                //Customer Data END
              )
              .then(() => {
                return fetch("/complete_order", {
                    method: "post", headers: { "Content-Type": "application/json; charset=utf-8" },
                    body: JSON.stringify({
                        "intent": intent,
                        "order_id": order_id,
                        "email": document.getElementById("email").value
                    })
                })
                .then((response) => response.json())
                .then((order_details) => {
                    display_success_message({"order_details": order_details, "paypal_buttons": paypal_buttons});
                 })
                 .catch((error) => {
                    display_error_alert();
                 });
              })
              .catch((err) => {
                reset_purchase_button();
                display_error_alert();
              });
          });
        });
      }
  })
  .catch((error) => {
      reset_purchase_button();
  });
}

// =====================================================================
// Protected image loader: fetch encrypted image from server and render
// into a <canvas> element, with an optional watermark.
// Usage: loadProtectedImageToCanvas('#canvasId', 'Abstract1.jpg', { watermark: 'Relm of Shellz' });
async function loadProtectedImageToCanvas(canvasSelector, imageName, opts = {}) {
  const canvas = typeof canvasSelector === 'string' ? document.querySelector(canvasSelector) : canvasSelector;
  if (!canvas) return Promise.reject(new Error('Canvas not found'));

  const drawImageToCanvas = (img) => {
    const ctx = canvas.getContext('2d');
    const maxWidth = opts.maxWidth || img.width;
    const scale = Math.min(1, maxWidth / img.width);
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (opts.watermark) {
      const wm = opts.watermark;
      ctx.save();
      const fontSize = Math.max(12, Math.round(Math.min(canvas.width, canvas.height) / 20));
      ctx.font = `${fontSize}px sans-serif`;
      ctx.fillStyle = opts.watermarkColor || 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(wm, canvas.width - 8, canvas.height - 8);
      ctx.restore();
    }
  };

  const loadImageFromBlob = (blob) => new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      drawImageToCanvas(img);
      if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
      resolve();
    };
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = URL.createObjectURL(blob);
  });

  const loadImageFromUrl = (url) => new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      drawImageToCanvas(img);
      resolve();
    };
    img.onerror = () => reject(new Error(`Image not found at ${url}`));
    img.src = url;
  });

  // Try protected image path first
  try {
    let token = window.PROTECTED_TOKEN || document.querySelector('meta[name="protected-token"]')?.content || '';

    if (token) {
      const resp = await fetch(`/protected-image/${encodeURIComponent(imageName)}`, {
        method: 'GET',
        headers: { 'X-PROTECTED-TOKEN': token }
      });

      if (resp.ok) {
        const blob = await resp.blob();
        await loadImageFromBlob(blob);
        return;
      }
    }
  } catch (err) {
    console.warn('Protected image load failed, trying direct file:', imageName, err);
  }

  // Fallback for local/dev: load plain image file directly if present
  const fallbackUrls = getImageCandidateUrls(imageName);
  for (const url of fallbackUrls) {
    try {
      await loadImageFromUrl(url);
      return;
    } catch (err) {}
  }
  throw new Error(`Image unavailable: ${imageName}`);
}

// Expose helper globally for inline usage in HTML pages
window.loadProtectedImageToCanvas = loadProtectedImageToCanvas;

// =====================================================================
// Modal functions for image galleries
// =====================================================================
async function showModal(filename) {
    // Find modal - support different page-specific IDs
    const modal = document.getElementById('modal') || document.getElementById('prints2-modal');
    const modalImage = document.getElementById('modal-image') || document.getElementById('prints2-modal-image');
    
    if (!modal || !modalImage) {
        console.warn('Modal elements not found');
        return;
    }

    // Try to load as protected image first
    let token = window.PROTECTED_TOKEN || document.querySelector('meta[name="protected-token"]')?.content || '';

    if (token) {
        try {
            const res = await fetch('/protected-image/' + encodeURIComponent(filename), {
                headers: { 'X-PROTECTED-TOKEN': token }
            });
            if (res.ok) {
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                modalImage.src = url;
                modal.style.display = 'flex';
                return;
            }
        } catch (err) {
            console.warn('Protected image fetch failed, using fallback', err);
        }
    }

    // Fallback to direct image paths
    const fallbackUrls = getImageCandidateUrls(filename);
    for (const url of fallbackUrls) {
      try {
        await new Promise((resolve, reject) => {
          modalImage.onload = () => resolve();
          modalImage.onerror = () => reject(new Error('load failed'));
          modalImage.src = url;
        });
        modal.style.display = 'flex';
        return;
      } catch (err) {}
    }

    modalImage.onload = null;
    modalImage.onerror = null;
    modalImage.src = '/images/blu.jpg';
    modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('modal') || document.getElementById('prints2-modal');
    const modalImage = document.getElementById('modal-image') || document.getElementById('prints2-modal-image');
    
    if (modal) modal.style.display = 'none';
    if (modalImage) {
        if (modalImage.src.startsWith('blob:')) {
            URL.revokeObjectURL(modalImage.src);
        }
        modalImage.src = '';
    }
}

// Expose modal functions globally
window.showModal = showModal;
window.closeModal = closeModal;

// =====================================================================
// IMAGE PROTECTION SYSTEM
// =====================================================================
// Protect artwork from theft via screenshots, right-click, and keyboard shortcuts
// IMPORTANT: This code is designed to NOT interfere with normal left-click functionality

(function initImageProtection() {
  'use strict';

  // Prevent right-click context menu on images and canvas elements
  document.addEventListener('contextmenu', function(e) {
    const target = e.target;
    if (target.tagName === 'IMG' || 
        target.tagName === 'CANVAS' || 
        target.classList.contains('product-main-image') ||
        target.classList.contains('product-thumb') ||
        target.classList.contains('protected-thumb')) {
      e.preventDefault();
      // Note: NOT using stopPropagation() to avoid interfering with other event handlers
      return false;
    }
  }, false); // Using bubble phase, not capture phase

  // Prevent drag-and-drop of images
  document.addEventListener('dragstart', function(e) {
    const target = e.target;
    if (target.tagName === 'IMG' || target.tagName === 'CANVAS') {
      e.preventDefault();
      return false;
    }
  }, false); // Using bubble phase, not capture phase

  // Block common keyboard shortcuts for saving/capturing
  document.addEventListener('keydown', function(e) {
    // Ctrl+S or Cmd+S (Save)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      const target = e.target;
      // Only prevent if not in input/textarea (preserve form functionality)
      if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        console.log('Image protection: Save shortcut disabled');
        return false;
      }
    }
    
    // PrintScreen key (note: can't fully prevent but we try)
    if (e.key === 'PrintScreen') {
      e.preventDefault();
      console.log('Image protection: Print screen detected');
    }
    
    // Ctrl+P or Cmd+P (Print)
    if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
      const target = e.target;
      if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        console.log('Image protection: Print shortcut disabled');
        return false;
      }
    }
  }, false); // Using bubble phase, not capture phase

  // Block right-mouse button on images (prevents inspect element via right-click)
  // CRITICAL: Only block button 2 (right-click), allow button 0 (left-click) through
  document.addEventListener('mousedown', function(e) {
    const target = e.target;
    // Only prevent right-click (button 2), never prevent left-click (button 0)
    if ((target.tagName === 'IMG' || target.tagName === 'CANVAS') && e.button === 2) {
      e.preventDefault();
      return false;
    }
    // Left-clicks (button 0) pass through normally for gallery modals and other interactions
  }, false); // Using bubble phase, not capture phase

  // Additional protection: disable text selection on images
  const style = document.createElement('style');
  style.textContent = `
    img, canvas {
      -webkit-user-select: none !important;
      -moz-user-select: none !important;
      -ms-user-select: none !important;
      user-select: none !important;
      -webkit-touch-callout: none !important;
    }
  `;
  document.head.appendChild(style);

  console.log('Image Protection System: Active ✓ (Left-click functionality preserved)');
})();

