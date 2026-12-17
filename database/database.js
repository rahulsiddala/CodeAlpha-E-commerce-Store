const Database = require("better-sqlite3");
const path = require("path");

const databasePath = path.join(__dirname, "store.db");
const db = new Database(databasePath);

db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    image TEXT,
    description TEXT,
    category TEXT DEFAULT 'General',
    rating REAL DEFAULT 4.5,
    reviews_count INTEGER DEFAULT 120,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// Safe column migrations for existing products table
const productColumns = db.prepare("PRAGMA table_info(products)").all();
const columnNames = productColumns.map((col) => col.name);

if (!columnNames.includes("category")) {
  db.exec("ALTER TABLE products ADD COLUMN category TEXT DEFAULT 'General'");
}
if (!columnNames.includes("rating")) {
  db.exec("ALTER TABLE products ADD COLUMN rating REAL DEFAULT 4.5");
}
if (!columnNames.includes("reviews_count")) {
  db.exec("ALTER TABLE products ADD COLUMN reviews_count INTEGER DEFAULT 120");
}

// Comprehensive realistic sample products
const realisticProducts = [
  {
    id: 1,
    name: "UltraSlim Pro 15.6\" Laptop",
    price: 58999,
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&auto=format&fit=crop&q=80",
    description: "High-performance laptop featuring latest Intel Core processor, 16GB RAM, 512GB NVMe SSD, and stunning FHD IPS anti-glare display for peak productivity.",
    category: "Computing",
    rating: 4.8,
    reviews_count: 245
  },
  {
    id: 2,
    name: "AcousticPro Wireless Headphones",
    price: 3499,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    description: "Premium active noise-cancelling over-ear wireless headphones with 40-hour ultra-long battery life, deep bass drivers, and plush memory foam ear cushions.",
    category: "Audio",
    rating: 4.7,
    reviews_count: 512
  },
  {
    id: 3,
    name: "EdgeView 5G Flagship Smartphone",
    price: 32999,
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&auto=format&fit=crop&q=80",
    description: "Modern 5G smartphone with 6.7-inch 120Hz AMOLED display, 108MP high-resolution camera system, and all-day 5000mAh battery with 65W fast charging.",
    category: "Electronics",
    rating: 4.6,
    reviews_count: 389
  },
  {
    id: 4,
    name: "AuraFit Active Smartwatch",
    price: 4499,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80",
    description: "Sleek fitness smartwatch equipped with continuous heart-rate tracking, SpO2 sensor, sleep analytics, 30+ sports modes, and water resistance up to 50m.",
    category: "Wearables",
    rating: 4.5,
    reviews_count: 620
  },
  {
    id: 5,
    name: "HyperSonic True Wireless Earbuds",
    price: 2199,
    image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80",
    description: "Low-latency Bluetooth 5.3 earbuds featuring quad environmental noise cancellation mics, intuitive touch controls, and compact USB-C charging case.",
    category: "Audio",
    rating: 4.4,
    reviews_count: 178
  },
  {
    id: 6,
    name: "MechStrike RGB Mechanical Keyboard",
    price: 3299,
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80",
    description: "Full-sized mechanical gaming keyboard with responsive tactile blue switches, customizable dynamic RGB lighting, and aircraft-grade aluminum top frame.",
    category: "Accessories",
    rating: 4.8,
    reviews_count: 310
  },
  {
    id: 7,
    name: "GlideErgo Silent Wireless Mouse",
    price: 1199,
    image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&auto=format&fit=crop&q=80",
    description: "Ergonomic contoured optical mouse designed for all-day hand comfort with 90% silent clicking, adjustable DPI sensor, and multi-device connection.",
    category: "Accessories",
    rating: 4.6,
    reviews_count: 142
  },
  {
    id: 8,
    name: "UltraClear 27\" 4K IPS Monitor",
    price: 18999,
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=80",
    description: "Stunning 4K UHD 3840x2160 IPS display with 99% sRGB color accuracy, HDR10 support, ultra-thin bezels, and versatile tilt/swivel ergonomic stand.",
    category: "Computing",
    rating: 4.9,
    reviews_count: 87
  },
  {
    id: 9,
    name: "VoiceEcho Smart Assistant Speaker",
    price: 2899,
    image: "https://images.unsplash.com/photo-1543512214-318c7553f230?w=600&auto=format&fit=crop&q=80",
    description: "Voice-activated smart home speaker with 360-degree immersive sound, far-field microphones, hands-free voice assistance, and smart home hub integration.",
    category: "Electronics",
    rating: 4.5,
    reviews_count: 430
  },
  {
    id: 10,
    name: "PowerVolt 20000mAh Fast Power Bank",
    price: 1699,
    image: "https://images.unsplash.com/photo-1609592424368-2f1680186981?w=600&auto=format&fit=crop&q=80",
    description: "High-capacity compact portable charger with 22.5W fast power delivery, dual USB-A and USB-C ports, and intelligent multi-protection safety chips.",
    category: "Accessories",
    rating: 4.7,
    reviews_count: 890
  },
  {
    id: 11,
    name: "LumixPro 4K Mirrorless Camera",
    price: 52999,
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&auto=format&fit=crop&q=80",
    description: "Versatile mirrorless camera featuring 24.2MP APS-C sensor, crystal clear 4K/60fps video capture, real-time eye tracking autofocus, and vari-angle touch screen.",
    category: "Electronics",
    rating: 4.8,
    reviews_count: 64
  },
  {
    id: 12,
    name: "StormBlast IPX7 Waterproof Speaker",
    price: 2499,
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80",
    description: "Rugged portable outdoor Bluetooth speaker with powerful 16W stereo acoustic output, IPX7 waterproof rating, and 12-hour continuous battery playtime.",
    category: "Audio",
    rating: 4.6,
    reviews_count: 315
  }
];

// Update existing items or insert new ones
const upsertProduct = db.prepare(`
  INSERT INTO products (id, name, price, image, description, category, rating, reviews_count)
  VALUES (@id, @name, @price, @image, @description, @category, @rating, @reviews_count)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    price = excluded.price,
    image = excluded.image,
    description = excluded.description,
    category = excluded.category,
    rating = excluded.rating,
    reviews_count = excluded.reviews_count
`);

const seedTransaction = db.transaction((items) => {
  for (const item of items) {
    upsertProduct.run(item);
  }
});

seedTransaction(realisticProducts);

console.log("Database initialized and sample products seeded successfully");

module.exports = db;