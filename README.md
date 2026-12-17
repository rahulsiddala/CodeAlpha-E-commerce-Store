# CodeAlpha E-Commerce Store ⚡

A modern, responsive, full-stack e-commerce web application developed for the CodeAlpha Web Development Internship. The project features a clean, responsive user interface, real-time product search, category filtering, product sorting, interactive product detail showcases, shopping cart quantity management, simulated checkout, user authentication, and SQLite database persistence.

---

## 🌟 Key Features

### 1. Modern Responsive UI & UX Design
- **Cohesive Design Tokens**: Custom CSS system with polished typography, smooth elevation shadows, intuitive color palettes, and micro-interactions.
- **Fully Responsive**: Mobile-first design optimized across smartphones, tablets, laptops, and ultra-wide desktops.
- **Interactive Feedback**: Non-intrusive floating toast notifications for actions such as cart additions, quantity updates, and authentication alerts.

### 2. Header, Navigation & Hero Section
- **Sticky Glassmorphic Header**: Store brand identity, quick product search, navigation links, real-time cart counter badge, and user session status indicator.
- **Dynamic Hero Section**: Tech marketplace showcase with promotional messaging, direct call-to-actions, and service highlight cards (*Free Express Delivery*, *100% Authentic Quality*, *Zero-Risk Checkout*).
- **Trust Ribbons**: Prominent service features highlighting free express shipping, official warranty, 7-day returns, and 24/7 support.

### 3. Product Catalog, Search & Filtering
- **Real-Time Search**: Instant keyword filtering across product titles and descriptions.
- **Dynamic Category Pills**: Filter products by categories like *Computing*, *Audio*, *Electronics*, *Wearables*, and *Accessories*.
- **Multi-Option Sorting**: Sort products by:
  - Featured (Default)
  - Price: Low to High
  - Price: High to Low
  - Highest Rated
  - Name: A to Z
  - Name: Z to A
- **Product Counter**: Live indicator showing matching product counts.

### 4. Interactive Product Cards
- High-resolution product images with automatic fallback handling.
- Category tag badges.
- Star ratings with verified review counts.
- Formatted pricing in Indian Rupees (₹).
- "View Details" and "Add to Cart" quick actions with toast notifications.

### 5. Detailed Product Showcase (`product.html`)
- Breadcrumb navigation (`Home / Category / Product Name`).
- Large product imagery preview.
- Rich specifications, stock status badge, and manufacturer warranty information.
- Interactive quantity increment and decrement selector (`−` and `+`).
- "You Might Also Like" related products recommendation carousel.

### 6. Full Shopping Cart (`cart.html`)
- Line item rows with thumbnail preview, title, category, unit price, and subtotal.
- Inline quantity modification controls (`−` and `+`) with automatic subtotal recalculation.
- Individual item removal action.
- Order Summary card with Subtotal, Free Shipping indicator, and Total.
- Demo discount voucher support (Use promo code: `CODEALPHA` or `SAVE10` for 10% off).
- Friendly empty cart state with "Start Shopping" call to action.

### 7. Demo Checkout & Order Processing (`checkout.html`)
- Step-by-step layout:
  - **Step 1: Shipping & Contact Information** (Name, Email, Phone, Address, City, PIN Code).
  - **Step 2: Simulated Payment Method** (Demo Credit/Debit Card, UPI / QR, Cash on Delivery).
- Order review sidebar showing purchased items and breakdown.
- User session verification requiring authentication before final order creation.
- Order confirmation modal with generated Order Reference ID and delivery timeline.

### 8. User Authentication (`login.html` & `register.html`)
- Safe password hashing via `bcrypt` (cost factor 10).
- Session-based authentication via `express-session` with HTTP-only cookies.
- Smart post-login redirection (e.g. redirecting users back to `checkout.html` upon logging in).
- Real-time client and server validation with visual error messages.

---

## 🛠️ Tech Stack

- **Backend**: Node.js & Express.js 5
- **Database**: SQLite with `better-sqlite3` (high-performance synchronous SQLite driver)
- **Authentication**: `bcrypt` (password hashing) and `express-session` (session cookies)
- **Frontend**: HTML5, Vanilla JavaScript (ES6+), and CSS3 with CSS Custom Properties

---

## 📁 Project Structure

```
CodeAlpha_EcommerceStore/
├── database/
│   ├── database.js          # SQLite setup, schema definition, migrations & seed data
│   └── store.db             # Generated locally; ignored by Git
├── public/
│   ├── css/
│   │   └── style.css        # Responsive design system & component styles
│   ├── js/
│   │   ├── app.js           # Core client app (catalog, cart, toast, details)
│   │   ├── auth.js          # Registration and login form handling
│   │   └── checkout.js      # Order review, shipping form, demo checkout
│   ├── index.html           # Homepage with hero, search, filters & catalog
│   ├── product.html         # Detailed product view with related items
│   ├── cart.html            # Shopping cart with quantity & promo codes
│   ├── checkout.html        # Multi-step demo checkout & order confirmation
│   ├── login.html           # User login page
│   └── register.html        # New user registration page
├── server.js                # Express server & REST API endpoints
├── package.json             # Dependencies and npm scripts
└── README.md                # Project documentation
```

The SQLite database is created and seeded locally when the server starts. It is not tracked, so user accounts and order data remain local to each installation.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18 or newer recommended)
- `npm` (comes with Node.js)

### Installation

1. Open your terminal in the project directory:
   ```bash
   cd D:\CodeAlpha_EcommerceStore
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the application:
   ```bash
   npm start
   ```
   Or run with auto-reload during development:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

---

## 📡 API Reference

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/health` | Healthcheck endpoint | No |
| `GET` | `/api/products` | Get products (supports `search`, `category`, `sort`, `minPrice`, `maxPrice`) | No |
| `GET` | `/api/products/:id` | Get details for a single product | No |
| `GET` | `/api/categories` | Get list of distinct product categories | No |
| `POST` | `/api/orders` | Create a new order with items array | Yes |
| `GET` | `/api/orders/my-orders` | Fetch logged-in user's past order history | Yes |
| `POST` | `/api/auth/register` | Register new user account (`name`, `email`, `password`) | No |
| `POST` | `/api/auth/login` | Authenticate user session | No |
| `POST` | `/api/auth/logout` | Terminate user session | Yes |
| `GET` | `/api/auth/me` | Check active session user | No |

---

## 💡 Demo Usage Tips

- **Demo Promo Code**: Use `CODEALPHA` or `SAVE10` on the Cart page for a 10% discount.
- **Demo Checkout**: Fill in shipping details and choose any payment method (Credit Card, UPI, or Cash on Delivery). No real charges are made.
- **Account Creation**: Register any valid test email and a password with at least 6 characters.

---

## 📄 License
This project is created for educational and internship demonstration purposes under the CodeAlpha Web Development Internship Program.
