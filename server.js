const express = require("express");
const path = require("path");
const bcrypt = require("bcrypt");
const session = require("express-session");

const db = require("./database/database");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: "codealpha-development-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 60 * 60 * 1000
    }
  })
);
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/health", (req, res) => {
  res.json({
    message: "E-commerce server is running"
  });
});
// Get distinct categories
app.get("/api/categories", (req, res) => {
  try {
    const rows = db
      .prepare("SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category ASC")
      .all();
    const categories = rows.map((r) => r.category);
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch categories" });
  }
});

// Get products with optional search, category filter, and sorting
app.get("/api/products", (req, res) => {
  try {
    const { search, category, sort, minPrice, maxPrice } = req.query;

    let query = "SELECT * FROM products WHERE 1=1";
    const params = [];

    if (search && search.trim() !== "") {
      query += " AND (name LIKE ? OR description LIKE ?)";
      const pattern = `%${search.trim()}%`;
      params.push(pattern, pattern);
    }

    if (category && category !== "All" && category.trim() !== "") {
      query += " AND category = ?";
      params.push(category.trim());
    }

    if (minPrice && !isNaN(Number(minPrice))) {
      query += " AND price >= ?";
      params.push(Number(minPrice));
    }

    if (maxPrice && !isNaN(Number(maxPrice))) {
      query += " AND price <= ?";
      params.push(Number(maxPrice));
    }

    switch (sort) {
      case "price_asc":
        query += " ORDER BY price ASC";
        break;
      case "price_desc":
        query += " ORDER BY price DESC";
        break;
      case "name_asc":
        query += " ORDER BY name ASC";
        break;
      case "name_desc":
        query += " ORDER BY name DESC";
        break;
      case "rating_desc":
        query += " ORDER BY rating DESC";
        break;
      default:
        query += " ORDER BY id ASC";
    }

    const products = db.prepare(query).all(...params);
    res.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Error fetching products" });
  }
});

// Get one product
app.get("/api/products/:id", (req, res) => {
  try {
    const product = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ message: "Failed to fetch product details" });
  }
});

// Get logged-in user's orders
app.get("/api/orders/my-orders", (req, res) => {
  try {
    if (!req.session.user) {
      return res.status(401).json({
        message: "Please log in to view your orders"
      });
    }

    const orders = db
      .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC")
      .all(req.session.user.id);

    const getItems = db.prepare(`
      SELECT oi.*, p.name, p.image 
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `);

    const fullOrders = orders.map((order) => {
      const items = getItems.all(order.id);
      return { ...order, items };
    });

    res.json(fullOrders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

const createOrder = db.transaction((userId, items) => {
  let total = 0;
  const orderItems = [];

  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid quantity");
    }

    const product = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(productId);

    if (!product) {
      throw new Error("Product not found");
    }

    total += product.price * quantity;

    orderItems.push({
      productId,
      quantity,
      price: product.price
    });
  }

  const orderResult = db
    .prepare(
      "INSERT INTO orders (user_id, total) VALUES (?, ?)"
    )
    .run(userId, total);

  const orderId = Number(orderResult.lastInsertRowid);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items
    (order_id, product_id, quantity, price)
    VALUES (?, ?, ?, ?)
  `);

  for (const item of orderItems) {
    insertOrderItem.run(
      orderId,
      item.productId,
      item.quantity,
      item.price
    );
  }

  return {
    orderId,
    total
  };
});

app.post("/api/orders", (req, res) => {
  try {
    if (!req.session.user) {
      return res.status(401).json({
        message: "Please log in before placing an order"
      });
    }

    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty"
      });
    }

    const order = createOrder(req.session.user.id, items);

    res.status(201).json({
      message: "Order placed successfully",
      order
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not place order"
    });
  }
});

// Register user
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(cleanEmail);

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.prepare(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)"
    ).run(cleanName, cleanEmail, hashedPassword);

    res.status(201).json({
      message: "Registration successful"
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Registration failed"
    });
  }
});

// Login user
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(cleanEmail);

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email
    };

    res.json({
      message: "Login successful",
      user: req.session.user
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Login failed"
    });
  }
});

// Logout user
app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({
      message: "Logout successful"
    });
  });
});

// Check current login
app.get("/api/auth/me", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      message: "Not logged in"
    });
  }

  res.json({
    user: req.session.user
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});