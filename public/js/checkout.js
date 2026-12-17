/**
 * CodeAlpha Store - Checkout & Order Processing Script
 */

document.addEventListener("DOMContentLoaded", () => {
  initCheckout();
});

let cartData = [];
let currentUser = null;

async function initCheckout() {
  cartData = JSON.parse(localStorage.getItem("cart")) || [];
  
  await checkAuthStatus();
  renderCheckoutSummary();
  setupFormHandlers();
}

async function checkAuthStatus() {
  const authNotice = document.getElementById("checkout-auth-notice");
  const nameInput = document.getElementById("checkout-name");
  const emailInput = document.getElementById("checkout-email");

  try {
    const res = await fetch("/api/auth/me");
    if (res.ok) {
      const data = await res.json();
      currentUser = data.user;
      if (authNotice) authNotice.style.display = "none";
      if (nameInput && !nameInput.value) nameInput.value = currentUser.name || "";
      if (emailInput && !emailInput.value) emailInput.value = currentUser.email || "";
    } else {
      if (authNotice) {
        authNotice.style.display = "flex";
        authNotice.innerHTML = `
          <span>⚠️ <strong>Login Required:</strong> Please <a href="login.html?redirect=checkout.html" style="text-decoration: underline; font-weight: bold; color: inherit;">sign in to your account</a> to confirm and place your order.</span>
        `;
      }
    }
  } catch (err) {
    console.error("Auth check failed:", err);
  }
}

function renderCheckoutSummary() {
  const summaryContainer = document.getElementById("checkout-items");
  const subtotalEl = document.getElementById("checkout-subtotal");
  const totalEl = document.getElementById("checkout-total");
  const placeOrderBtn = document.getElementById("place-order-button");

  if (!summaryContainer) return;

  if (cartData.length === 0) {
    summaryContainer.innerHTML = `
      <div style="text-align: center; padding: 24px 0;">
        <p style="color: var(--text-muted); margin-bottom: 16px;">Your cart is empty.</p>
        <a href="index.html" class="btn btn-outline btn-sm">Return to Catalog</a>
      </div>
    `;
    if (subtotalEl) subtotalEl.textContent = "₹0";
    if (totalEl) totalEl.textContent = "₹0";
    if (placeOrderBtn) {
      placeOrderBtn.disabled = true;
      placeOrderBtn.style.opacity = "0.5";
    }
    return;
  }

  let subtotal = 0;

  summaryContainer.innerHTML = cartData
    .map((item) => {
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;
      const isImgUrl = item.image && (item.image.startsWith("http") || item.image.startsWith("/"));
      const imgMarkup = isImgUrl
        ? `<img src="${item.image}" alt="${item.name}" style="width: 44px; height: 44px; border-radius: 6px; object-fit: cover;">`
        : `<div style="width: 44px; height: 44px; background: #f1f5f9; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem;">${item.image || "📦"}</div>`;

      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 0.9rem;">
          <div style="display: flex; align-items: center; gap: 12px;">
            ${imgMarkup}
            <div>
              <div style="font-weight: 600; color: var(--dark);">${item.name}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">Qty: ${item.quantity} × ₹${Number(item.price).toLocaleString("en-IN")}</div>
            </div>
          </div>
          <span style="font-weight: 700; color: var(--dark);">₹${Number(itemTotal).toLocaleString("en-IN")}</span>
        </div>
      `;
    })
    .join("");

  if (subtotalEl) subtotalEl.textContent = `₹${subtotal.toLocaleString("en-IN")}`;
  if (totalEl) totalEl.textContent = `₹${subtotal.toLocaleString("en-IN")}`;
}

function setupFormHandlers() {
  const form = document.getElementById("checkout-form");
  const placeOrderBtn = document.getElementById("place-order-button");
  const checkoutMessage = document.getElementById("checkout-message");

  // Payment Option Highlighting
  const paymentOptions = document.querySelectorAll(".payment-option");
  paymentOptions.forEach((option) => {
    option.addEventListener("click", () => {
      paymentOptions.forEach((o) => o.classList.remove("active"));
      option.classList.add("active");
      const radio = option.querySelector("input[type='radio']");
      if (radio) radio.checked = true;
    });
  });

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!cartData || cartData.length === 0) {
        if (checkoutMessage) {
          checkoutMessage.className = "alert alert-error";
          checkoutMessage.textContent = "Your shopping cart is empty.";
          checkoutMessage.style.display = "flex";
        }
        return;
      }

      if (!currentUser) {
        if (checkoutMessage) {
          checkoutMessage.className = "alert alert-error";
          checkoutMessage.innerHTML = `Please <a href="login.html?redirect=checkout.html" style="font-weight: bold; text-decoration: underline; color: inherit;">log in to your account</a> before placing an order.`;
          checkoutMessage.style.display = "flex";
        }
        return;
      }

      // Prepare payload
      const orderItems = cartData.map((item) => ({
        productId: item.id,
        quantity: item.quantity
      }));

      // Button loading state
      const originalBtnText = placeOrderBtn.innerHTML;
      placeOrderBtn.disabled = true;
      placeOrderBtn.innerHTML = `
        <span style="display: inline-block; width: 16px; height: 16px; border: 2px solid white; border-top-color: transparent; border-radius: 50%; animation: spin 0.6s linear infinite; margin-right: 8px;"></span>
        Processing Demo Order...
      `;

      try {
        const response = await fetch("/api/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ items: orderItems })
        });

        const data = await response.json();

        if (response.ok) {
          localStorage.removeItem("cart");

          // Render Success Screen
          const mainContainer = document.querySelector("main .container");
          if (mainContainer) {
            mainContainer.innerHTML = `
              <div class="order-success-card">
                <div class="order-success-icon">✓</div>
                <span class="detail-category-tag" style="margin: 0 auto 12px;">Order Placed</span>
                <h1 style="font-size: 2rem; font-weight: 800; color: var(--dark); margin-bottom: 8px;">
                  Thank You, ${currentUser.name}!
                </h1>
                <p style="color: var(--text-muted); font-size: 1rem; margin-bottom: 24px;">
                  Your order has been placed successfully. (Demo Order Reference: <strong>#${data.order.orderId}</strong>)
                </p>
                <div style="background: var(--bg-alt); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 20px; text-align: left; margin-bottom: 28px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.95rem;">
                    <span style="color: var(--text-muted);">Order Number:</span>
                    <strong style="color: var(--dark);">#${data.order.orderId}</strong>
                  </div>
                  <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.95rem;">
                    <span style="color: var(--text-muted);">Total Paid:</span>
                    <strong style="color: var(--dark);">₹${Number(data.order.total).toLocaleString("en-IN")}</strong>
                  </div>
                  <div style="display: flex; justify-content: space-between; font-size: 0.95rem;">
                    <span style="color: var(--text-muted);">Estimated Delivery:</span>
                    <strong style="color: var(--success);">Within 2-3 Business Days</strong>
                  </div>
                </div>
                <div style="display: flex; gap: 14px; justify-content: center; flex-wrap: wrap;">
                  <a href="index.html" class="btn btn-primary btn-lg">Continue Shopping</a>
                </div>
              </div>
            `;
          }
        } else if (response.status === 401) {
          if (checkoutMessage) {
            checkoutMessage.className = "alert alert-error";
            checkoutMessage.innerHTML = `Session expired. Please <a href="login.html?redirect=checkout.html" style="font-weight: bold; text-decoration: underline; color: inherit;">sign in again</a>.`;
            checkoutMessage.style.display = "flex";
          }
          placeOrderBtn.disabled = false;
          placeOrderBtn.innerHTML = originalBtnText;
        } else {
          if (checkoutMessage) {
            checkoutMessage.className = "alert alert-error";
            checkoutMessage.textContent = data.message || "Failed to place order. Please try again.";
            checkoutMessage.style.display = "flex";
          }
          placeOrderBtn.disabled = false;
          placeOrderBtn.innerHTML = originalBtnText;
        }
      } catch (err) {
        console.error("Order error:", err);
        if (checkoutMessage) {
          checkoutMessage.className = "alert alert-error";
          checkoutMessage.textContent = "Network error. Please try again later.";
          checkoutMessage.style.display = "flex";
        }
        placeOrderBtn.disabled = false;
        placeOrderBtn.innerHTML = originalBtnText;
      }
    });
  }
}
