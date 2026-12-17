/**
 * CodeAlpha Store - Authentication Script (Register & Login)
 */

document.addEventListener("DOMContentLoaded", () => {
  setupRegistration();
  setupLogin();
});

function getRedirectUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("redirect") || "index.html";
}

function setupRegistration() {
  const registerForm = document.getElementById("register-form");
  if (!registerForm) return;

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("register-message");
    const submitBtn = registerForm.querySelector("button[type='submit']");

    if (!name || !email || !password) {
      showMessage(message, "Please fill in all required fields.", "error");
      return;
    }

    if (password.length < 6) {
      showMessage(message, "Password must be at least 6 characters long.", "error");
      return;
    }

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = "Creating account...";

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name, email, password })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage(message, "Account created successfully! Redirecting to login...", "success");
        setTimeout(() => {
          const redirect = getRedirectUrl();
          window.location.href = `login.html?redirect=${encodeURIComponent(redirect)}`;
        }, 1200);
      } else {
        showMessage(message, data.message || "Registration failed. Please try again.", "error");
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      }
    } catch (err) {
      console.error("Registration error:", err);
      showMessage(message, "Network connection issue. Please check your internet.", "error");
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

function setupLogin() {
  const loginForm = document.getElementById("login-form");
  if (!loginForm) return;

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const message = document.getElementById("login-message");
    const submitBtn = loginForm.querySelector("button[type='submit']");

    if (!email || !password) {
      showMessage(message, "Please enter both your email and password.", "error");
      return;
    }

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = "Signing in...";

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        showMessage(message, `Welcome back, ${data.user.name}! Redirecting...`, "success");
        setTimeout(() => {
          const destination = getRedirectUrl();
          window.location.href = destination;
        }, 1000);
      } else {
        showMessage(message, data.message || "Invalid email or password.", "error");
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      }
    } catch (err) {
      console.error("Login error:", err);
      showMessage(message, "Network error. Please try again later.", "error");
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

function showMessage(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = `alert alert-${type}`;
  el.style.display = "flex";
}
