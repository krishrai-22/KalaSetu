const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'kalasetu.db');

function getDb() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

function initDb() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('buyer','seller')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS seller_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id),
      studio_name TEXT NOT NULL,
      craft_category TEXT,
      bio TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      pincode TEXT,
      pan TEXT,
      gstin TEXT,
      bank_account TEXT,
      ifsc TEXT,
      avatar_url TEXT,
      rating REAL DEFAULT 0,
      total_views INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS artworks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      description TEXT,
      product_type TEXT,
      art_style TEXT,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 1,
      image_url TEXT,
      material TEXT,
      dimensions TEXT,
      care_instructions TEXT,
      dispatch_time TEXT DEFAULT '3-4 days',
      views INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active' CHECK(status IN ('active','draft','sold')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      artwork_id INTEGER NOT NULL REFERENCES artworks(id),
      quantity INTEGER DEFAULT 1,
      UNIQUE(user_id, artwork_id)
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      artwork_id INTEGER NOT NULL REFERENCES artworks(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, artwork_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      buyer_id INTEGER NOT NULL REFERENCES users(id),
      total REAL NOT NULL,
      status TEXT DEFAULT 'confirmed' CHECK(status IN ('confirmed','ready_for_pickup','in_transit','delivered','cancelled')),
      ship_name TEXT,
      ship_phone TEXT,
      ship_street TEXT,
      ship_city TEXT,
      ship_state TEXT,
      ship_pin TEXT,
      payment_method TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id),
      artwork_id INTEGER NOT NULL REFERENCES artworks(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      quantity INTEGER DEFAULT 1,
      unit_price REAL NOT NULL,
      status TEXT DEFAULT 'confirmed'
    );

    CREATE TABLE IF NOT EXISTS custom_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id INTEGER NOT NULL REFERENCES users(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      artwork_id INTEGER REFERENCES artworks(id),
      message TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','completed')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS artwork_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      artwork_id INTEGER NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS request_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES custom_requests(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id),
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    INSERT INTO artwork_images (artwork_id, image_url, sort_order)
    SELECT a.id, a.image_url, 0
    FROM artworks a
    WHERE a.image_url IS NOT NULL
      AND TRIM(a.image_url) != ''
      AND NOT EXISTS (SELECT 1 FROM artwork_images ai WHERE ai.artwork_id = a.id);

    INSERT INTO request_messages (request_id, sender_id, message, created_at)
    SELECT cr.id, cr.buyer_id, cr.message, cr.created_at
    FROM custom_requests cr
    WHERE cr.message IS NOT NULL
      AND TRIM(cr.message) != ''
      AND NOT EXISTS (SELECT 1 FROM request_messages rm WHERE rm.request_id = cr.id);
  `);

  db.close();
  console.log('Database initialized at', DB_PATH);
}

module.exports = { getDb, initDb };
