/**
 * CodeAlpha Store - Main Application Script
 */

// Global State
let allProducts = [];
let activeCategory = "All";
let searchQuery = "";
let activeSort = "default";
let currentUser = null;
let discountPercent = 0;

// Initialize on DOM load
document.addEventListener("DOMContentLoaded", () => {
  initNavbarAuth();
  updateCartBadge();
  setupToastContainer();

  // Route-specific initializers
  if (document.getElementById("product-list")) {
    initHomePage();
  }

  if (document.getElementById("product-details")) {
    initProductDetailsPage();
  }

  if (document.getElementById("cart-items-container")) {
    initCartPage();
  }
});

/* ==========================================================================
   Toast Notification System
   ========================================================================== */
function setupToastContainer() {
  if (!document.querySelector(".toast-container")) {
    const container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
}

window.showToast = function (message, type = "success") {
  setupToastContainer();
  const container = document.querySelector(".toast-container");
  
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const iconMap = {
    success: "✓",
    error: "✕",
    info: "ℹ"
  };

  toast.innerHTML = `
    <span style="font-weight: bold; font-size: 1.1rem;">${iconMap[type] || "•"}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
};

/* ==========================================================================
   Navigation & User Auth State
   ========================================================================== */
async function initNavbarAuth() {
  const userNavContainer = document.getElementById("nav-auth-section");
  if (!userNavContainer) return;

  try {
    const res = await fetch("/api/auth/me");
    if (res.ok) {
      const data = await res.json();
      currentUser = data.user;
      renderLoggedInNav(userNavContainer, currentUser);
    } else {
      renderLoggedOutNav(userNavContainer);
    }
  } catch (err) {
    console.error("Auth check failed:", err);
    renderLoggedOutNav(userNavContainer);
  }
}

function renderLoggedInNav(container, user) {
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  container.innerHTML = `
    <div class="user-menu-pill" title="Signed in as ${user.email}">
      <span class="user-avatar">${initials}</span>
      <span class="user-name">${user.name.split(" ")[0]}</span>
      <button onclick="handleLogout()" class="btn-logout" title="Log Out">
        🚪
      </button>
    </div>
  `;
}

function renderLoggedOutNav(container) {
  container.innerHTML = `
    <a href="login.html" class="nav-link">Sign In</a>
    <a href="register.html" class="btn btn-primary btn-sm">Register</a>
  `;
}

window.handleLogout = async function () {
  try {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      showToast("Logged out successfully", "info");
      setTimeout(() => {
        window.location.reload();
      }, 600);
    }
  } catch (err) {
    console.error("Logout error:", err);
  }
};

/* ==========================================================================
   Cart Management Functions
   ========================================================================== */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem("cart")) || [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const cart = getCart();
  const totalCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const badgeElements = document.querySelectorAll(".cart-badge");
  badgeElements.forEach((badge) => {
    badge.textContent = totalCount;
    badge.style.display = totalCount > 0 ? "inline-flex" : "none";
  });
}

window.addToCart = function (productId, qty = 1) {
  const cart = getCart();
  const targetProduct = allProducts.find((p) => p.id === productId);

  if (!targetProduct) {
    // If not on homepage or product list, try fetching single
    fetch(`/api/products/${productId}`)
      .then((res) => res.json())
      .then((product) => {
        addItemToCartList(cart, product, qty);
      })
      .catch((err) => {
        showToast("Error adding item to cart", "error");
      });
    return;
  }

  addItemToCartList(cart, targetProduct, qty);
};

function addItemToCartList(cart, product, qty) {
  const existingItem = cart.find((item) => item.id === product.id);
  const quantityToAdd = Math.max(1, parseInt(qty) || 1);

  if (existingItem) {
    existingItem.quantity += quantityToAdd;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      category: product.category,
      quantity: quantityToAdd
    });
  }

  saveCart(cart);
  showToast(`Added ${quantityToAdd}x "${product.name}" to cart!`, "success");
}

/* ==========================================================================
   Homepage Logic (Listing, Filter, Search, Sort)
   ========================================================================== */
async function initHomePage() {
  setupHomeFilters();
  await loadCategories();
  await fetchProducts();
}

function setupHomeFilters() {
  const searchInput = document.getElementById("search-input");
  const sortSelect = document.getElementById("sort-select");

  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener("input", (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        searchQuery = e.target.value.trim();
        fetchProducts();
      }, 300);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      activeSort = e.target.value;
      fetchProducts();
    });
  }
}

async function loadCategories() {
  const container = document.getElementById("category-pills");
  if (!container) return;

  try {
    const res = await fetch("/api/categories");
    const categories = await res.json();

    const allCategories = ["All", ...categories];
    container.innerHTML = allCategories
      .map(
        (cat) => `
        <button class="category-pill ${cat === activeCategory ? "active" : ""}" 
                data-category="${cat}">
          ${cat}
        </button>
      `
      )
      .join("");

    container.querySelectorAll(".category-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        container.querySelectorAll(".category-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.getAttribute("data-category");
        fetchProducts();
      });
    });
  } catch (err) {
    console.error("Failed to load categories:", err);
  }
}

async function fetchProducts() {
  const listElement = document.getElementById("product-list");
  const countBadge = document.getElementById("product-count-badge");
  if (!listElement) return;

  // Loading state
  listElement.innerHTML = `
    <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
      <div style="display: inline-block; width: 40px; height: 40px; border: 3px solid #e2e8f0; border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
      <p style="margin-top: 12px; color: var(--text-muted);">Finding top products...</p>
    </div>
  `;

  try {
    const params = new URLSearchParams();
    if (activeCategory && activeCategory !== "All") params.append("category", activeCategory);
    if (searchQuery) params.append("search", searchQuery);
    if (activeSort) params.append("sort", activeSort);

    const res = await fetch(`/api/products?${params.toString()}`);
    allProducts = await res.json();

    if (countBadge) {
      countBadge.textContent = `Showing ${allProducts.length} product${allProducts.length === 1 ? "" : "s"}`;
    }

    renderProductGrid(allProducts, listElement);
  } catch (err) {
    listElement.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px;">
        <p style="color: var(--danger);">Failed to load products. Please try again.</p>
        <button onclick="fetchProducts()" class="btn btn-outline" style="margin-top: 10px;">Retry</button>
      </div>
    `;
  }
}

function renderProductGrid(products, container) {
  if (products.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1;" class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try searching for something else or clear the applied filters.</p>
        <button onclick="resetFilters()" class="btn btn-primary btn-sm">Reset Filters</button>
      </div>
    `;
    return;
  }

  container.innerHTML = products
    .map((product) => {
      const rating = product.rating || 4.5;
      const reviews = product.reviews_count || 120;
      const formattedPrice = Number(product.price).toLocaleString("en-IN");
      
      const isImgUrl = product.image && (product.image.startsWith("http") || product.image.startsWith("/"));
      const imageMarkup = isImgUrl
        ? `<img src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&auto=format&fit=crop&q=80';">`
        : `<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:3.5rem;">${product.image || "📦"}</div>`;

      return `
        <article class="product-card" data-id="${product.id}">
          <div class="product-card-media">
            ${imageMarkup}
            <span class="product-card-category">${product.category || "General"}</span>
          </div>
          <div class="product-card-body">
            <div class="product-card-rating">
              <span class="stars">★</span>
              <strong>${rating.toFixed(1)}</strong>
              <span class="rating-count">(${reviews})</span>
            </div>
            <h3 class="product-card-title">
              <a href="product.html?id=${product.id}">${product.name}</a>
            </h3>
            <p class="product-card-desc">${product.description || ""}</p>
            <div class="product-card-footer">
              <div class="product-price-row">
                <span class="price-tag"><span class="price-currency">₹</span>${formattedPrice}</span>
              </div>
              <div class="product-card-actions">
                <a href="product.html?id=${product.id}" class="btn btn-outline btn-sm">
                  Details
                </a>
                <button onclick="addToCart(${product.id})" class="btn btn-primary btn-sm">
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

window.resetFilters = function () {
  activeCategory = "All";
  searchQuery = "";
  activeSort = "default";

  const searchInput = document.getElementById("search-input");
  if (searchInput) searchInput.value = "";

  const sortSelect = document.getElementById("sort-select");
  if (sortSelect) sortSelect.value = "default";

  const pills = document.querySelectorAll(".category-pill");
  pills.forEach((p) => {
    p.classList.toggle("active", p.getAttribute("data-category") === "All");
  });

  fetchProducts();
};

/* ==========================================================================
   Product Details Page Logic
   ========================================================================== */
async function initProductDetailsPage() {
  const detailsContainer = document.getElementById("product-details");
  if (!detailsContainer) return;

  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get("id");

  if (!productId) {
    detailsContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <h3>No Product Specified</h3>
        <p>Please return to the store and choose a product to view details.</p>
        <a href="index.html" class="btn btn-primary">Back to Catalog</a>
      </div>
    `;
    return;
  }

  try {
    const res = await fetch(`/api/products/${productId}`);
    if (!res.ok) throw new Error("Product not found");
    const product = await res.json();
    renderProductDetail(product, detailsContainer);
    loadRelatedProducts(product.category, product.id);
  } catch (err) {
    detailsContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❌</div>
        <h3>Product Not Found</h3>
        <p>The product you are looking for may have been moved or is unavailable.</p>
        <a href="index.html" class="btn btn-primary">Browse All Products</a>
      </div>
    `;
  }
}

function renderProductDetail(product, container) {
  const formattedPrice = Number(product.price).toLocaleString("en-IN");
  const isImgUrl = product.image && (product.image.startsWith("http") || product.image.startsWith("/"));
  const imageMarkup = isImgUrl
    ? `<img src="${product.image}" alt="${product.name}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&auto=format&fit=crop&q=80';">`
    : `<div style="font-size: 6rem; padding: 40px;">${product.image || "📦"}</div>`;

  // Update Breadcrumb if present
  const breadcrumbCategory = document.getElementById("breadcrumb-category");
  const breadcrumbTitle = document.getElementById("breadcrumb-title");
  if (breadcrumbCategory) breadcrumbCategory.textContent = product.category || "General";
  if (breadcrumbTitle) breadcrumbTitle.textContent = product.name;

  container.innerHTML = `
    <div class="product-detail-layout">
      <div class="detail-gallery">
        <div class="detail-main-img-wrapper">
          ${imageMarkup}
        </div>
      </div>
      <div class="detail-info">
        <span class="detail-category-tag">${product.category || "General"}</span>
        <h1 class="detail-title">${product.name}</h1>
        
        <div class="detail-rating-row">
          <span class="stars" style="font-size: 1.1rem;">★★★★★</span>
          <strong>${(product.rating || 4.5).toFixed(1)}</strong>
          <span class="rating-count">(${product.reviews_count || 120} verified customer reviews)</span>
        </div>

        <div class="detail-price-box">
          <span class="detail-price">₹${formattedPrice}</span>
          <span class="detail-stock-status">● In Stock & Ready to Ship</span>
        </div>

        <p class="detail-desc">${product.description || ""}</p>

        <div class="detail-purchase-controls">
          <div class="quantity-control">
            <button type="button" class="qty-btn" onclick="adjustDetailQty(-1)">−</button>
            <input type="number" id="detail-qty-input" class="qty-input" value="1" min="1" max="99" readonly>
            <button type="button" class="qty-btn" onclick="adjustDetailQty(1)">+</button>
          </div>
          <button id="detail-add-btn" class="btn btn-primary btn-lg" onclick="handleDetailAddToCart(${product.id})">
            🛒 Add to Cart
          </button>
        </div>

        <div class="trust-badges-grid">
          <div class="trust-item">
            <span class="trust-icon">🚚</span>
            <div class="trust-text">
              <h5>Free Express Delivery</h5>
              <p>On all domestic orders</p>
            </div>
          </div>
          <div class="trust-item">
            <span class="trust-icon">🛡️</span>
            <div class="trust-text">
              <h5>1 Year Warranty</h5>
              <p>Official manufacturer cover</p>
            </div>
          </div>
          <div class="trust-item">
            <span class="trust-icon">🔄</span>
            <div class="trust-text">
              <h5>7 Days Returns</h5>
              <p>No questions asked policy</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

window.adjustDetailQty = function (delta) {
  const input = document.getElementById("detail-qty-input");
  if (!input) return;
  let val = parseInt(input.value) || 1;
  val = Math.max(1, Math.min(99, val + delta));
  input.value = val;
};

window.handleDetailAddToCart = function (productId) {
  const input = document.getElementById("detail-qty-input");
  const qty = input ? parseInt(input.value) || 1 : 1;
  window.addToCart(productId, qty);
};

async function loadRelatedProducts(category, currentProductId) {
  const container = document.getElementById("related-products-list");
  if (!container) return;

  try {
    const res = await fetch(`/api/products?category=${encodeURIComponent(category || "")}`);
    const products = await res.json();
    const related = products.filter((p) => p.id !== Number(currentProductId)).slice(0, 4);

    if (related.length === 0) {
      container.parentElement.style.display = "none";
      return;
    }

    renderProductGrid(related, container);
  } catch (e) {
    console.error("Failed to load related products:", e);
  }
}

/* ==========================================================================
   Shopping Cart Page Logic
   ========================================================================== */
function initCartPage() {
  renderCart();

  const couponBtn = document.getElementById("apply-coupon-btn");
  if (couponBtn) {
    couponBtn.addEventListener("click", applyCouponCode);
  }
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const subtotalEl = document.getElementById("cart-subtotal");
  const discountRow = document.getElementById("cart-discount-row");
  const discountEl = document.getElementById("cart-discount");
  const totalEl = document.getElementById("cart-total");
  const checkoutBtn = document.getElementById("checkout-btn");

  if (!container) return;

  const cart = getCart();

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🛒</div>
        <h3>Your shopping cart is empty</h3>
        <p>Looks like you haven't added anything to your cart yet.</p>
        <a href="index.html" class="btn btn-primary">Start Shopping</a>
      </div>
    `;
    if (subtotalEl) subtotalEl.textContent = "₹0";
    if (totalEl) totalEl.textContent = "₹0";
    if (discountRow) discountRow.style.display = "none";
    if (checkoutBtn) {
      checkoutBtn.setAttribute("disabled", "true");
      checkoutBtn.style.opacity = "0.5";
      checkoutBtn.style.pointerEvents = "none";
    }
    return;
  }

  if (checkoutBtn) {
    checkoutBtn.removeAttribute("disabled");
    checkoutBtn.style.opacity = "1";
    checkoutBtn.style.pointerEvents = "auto";
  }

  let subtotal = 0;

  const itemsHtml = cart
    .map((item) => {
      const itemSubtotal = item.price * item.quantity;
      subtotal += itemSubtotal;
      const isImgUrl = item.image && (item.image.startsWith("http") || item.image.startsWith("/"));
      const imgMarkup = isImgUrl
        ? `<img src="${item.image}" alt="${item.name}" class="cart-item-img" onerror="this.src='https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=100&auto=format&fit=crop&q=80';">`
        : `<div class="cart-item-img" style="display:flex;align-items:center;justify-content:center;font-size:1.8rem;">${item.image || "📦"}</div>`;

      return `
        <div class="cart-item-row" data-id="${item.id}">
          <div class="cart-product-info">
            ${imgMarkup}
            <div>
              <h4 class="cart-item-title">${item.name}</h4>
              <span class="cart-item-cat">${item.category || "General"}</span>
            </div>
          </div>
          <div>
            <span class="cart-item-price">₹${Number(item.price).toLocaleString("en-IN")}</span>
          </div>
          <div>
            <div class="quantity-control" style="transform: scale(0.9); transform-origin: left;">
              <button class="qty-btn" onclick="updateCartQty(${item.id}, -1)">−</button>
              <input type="number" class="qty-input" value="${item.quantity}" readonly>
              <button class="qty-btn" onclick="updateCartQty(${item.id}, 1)">+</button>
            </div>
          </div>
          <div>
            <span class="cart-item-subtotal">₹${Number(itemSubtotal).toLocaleString("en-IN")}</span>
          </div>
          <div style="text-align: right;">
            <button class="cart-remove-btn" onclick="removeCartItem(${item.id})" title="Remove item">
              🗑️
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="cart-table-head">
      <span>Product</span>
      <span>Price</span>
      <span>Quantity</span>
      <span>Subtotal</span>
      <span></span>
    </div>
    ${itemsHtml}
  `;

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const finalTotal = subtotal - discountAmount;

  if (subtotalEl) subtotalEl.textContent = `₹${subtotal.toLocaleString("en-IN")}`;
  if (discountRow) {
    if (discountPercent > 0) {
      discountRow.style.display = "flex";
      if (discountEl) discountEl.textContent = `-₹${discountAmount.toLocaleString("en-IN")} (${discountPercent}%)`;
    } else {
      discountRow.style.display = "none";
    }
  }
  if (totalEl) totalEl.textContent = `₹${finalTotal.toLocaleString("en-IN")}`;
}

window.updateCartQty = function (productId, delta) {
  const cart = getCart();
  const item = cart.find((i) => i.id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    window.removeCartItem(productId);
    return;
  }

  saveCart(cart);
  renderCart();
};

window.removeCartItem = function (productId) {
  let cart = getCart();
  const removed = cart.find((i) => i.id === productId);
  cart = cart.filter((i) => i.id !== productId);
  saveCart(cart);
  renderCart();
  if (removed) {
    showToast(`Removed "${removed.name}" from cart`, "info");
  }
};

function applyCouponCode() {
  const couponInput = document.getElementById("coupon-input");
  if (!couponInput) return;
  const code = couponInput.value.trim().toUpperCase();

  if (code === "CODEALPHA" || code === "SAVE10") {
    discountPercent = 10;
    showToast("Promo Code Applied! You get 10% discount.", "success");
    renderCart();
  } else if (code === "") {
    showToast("Please enter a promo code", "info");
  } else {
    showToast("Invalid promo code. Try 'CODEALPHA'", "error");
  }
}
