const fs = require('fs');
const path = require('path');

const isPostgres = Boolean(process.env.DATABASE_URL);

const RAW_DATA_DIR = (process.env.DATA_DIR || '').trim();
const DATA_DIR = RAW_DATA_DIR ? path.resolve(RAW_DATA_DIR) : '';
const DB_PATH = DATA_DIR ? path.join(DATA_DIR, 'kalasetu.db') : path.join(__dirname, 'kalasetu.db');
const UPLOADS_DIR = DATA_DIR ? path.join(DATA_DIR, 'uploads') : path.join(__dirname, '..', 'public', 'uploads');

const BUNDLED_DB_PATH = path.join(__dirname, 'kalasetu.db');
const BUNDLED_UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

function copyDirContentsIfEmpty(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  const existing = fs.readdirSync(destDir);
  if (existing.length > 0) return;

  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function bootstrapPersistentStorage() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!DATA_DIR || isPostgres) return;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH) && fs.existsSync(BUNDLED_DB_PATH)) {
    fs.copyFileSync(BUNDLED_DB_PATH, DB_PATH);
    console.log('Seeded persistent database from bundled copy to', DB_PATH);
  }
  copyDirContentsIfEmpty(BUNDLED_UPLOADS_DIR, UPLOADS_DIR);
}

function inferMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return 'image/jpeg';
}

function convertPlaceholders(sql) {
  let index = 0;
  let out = '';
  let inSingleQuote = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// PostgreSQL (Supabase) backend
// ---------------------------------------------------------------------------
let pgPool = null;

function getPgPool() {
  if (!pgPool) {
    const { Pool } = require('pg');
    const connStr = process.env.DATABASE_URL;
    const isLocal = /localhost|127\.0\.0\.1/i.test(connStr || '');
    pgPool = new Pool({
      connectionString: connStr,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    });
    pgPool.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return pgPool;
}

function makePgRunner(client) {
  return {
    async queryAll(sql, params = []) {
      const res = await client.query(convertPlaceholders(sql), params);
      return res.rows;
    },
    async queryOne(sql, params = []) {
      const res = await client.query(convertPlaceholders(sql), params);
      return res.rows[0] || null;
    },
    async execute(sql, params = []) {
      const res = await client.query(convertPlaceholders(sql), params);
      return { changes: res.rowCount || 0, rowCount: res.rowCount || 0 };
    },
    async insertAndGetId(sql, params = []) {
      const trimmed = sql.trim().replace(/;+$/, '');
      const withReturning = /\bRETURNING\b/i.test(trimmed) ? trimmed : `${trimmed} RETURNING id`;
      const res = await client.query(convertPlaceholders(withReturning), params);
      return Number(res.rows[0]?.id);
    }
  };
}

// ---------------------------------------------------------------------------
// SQLite (local fallback) backend
// ---------------------------------------------------------------------------
let sqliteDb = null;
let sqliteTxChain = Promise.resolve();

function getSqliteDb() {
  if (!sqliteDb) {
    const Database = require('better-sqlite3');
    sqliteDb = new Database(DB_PATH);
    sqliteDb.pragma('journal_mode = WAL');
    sqliteDb.pragma('foreign_keys = ON');
  }
  return sqliteDb;
}

function makeSqliteRunner(db) {
  return {
    async queryAll(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async queryOne(sql, params = []) {
      return db.prepare(sql).get(...params) || null;
    },
    async execute(sql, params = []) {
      const info = db.prepare(sql).run(...params);
      return { changes: info.changes, rowCount: info.changes };
    },
    async insertAndGetId(sql, params = []) {
      const info = db.prepare(sql).run(...params);
      return Number(info.lastInsertRowid);
    }
  };
}

// ---------------------------------------------------------------------------
// Unified Public API
// ---------------------------------------------------------------------------
async function queryAll(sql, params = []) {
  if (isPostgres) return makePgRunner(getPgPool()).queryAll(sql, params);
  return makeSqliteRunner(getSqliteDb()).queryAll(sql, params);
}

async function queryOne(sql, params = []) {
  if (isPostgres) return makePgRunner(getPgPool()).queryOne(sql, params);
  return makeSqliteRunner(getSqliteDb()).queryOne(sql, params);
}

async function execute(sql, params = []) {
  if (isPostgres) return makePgRunner(getPgPool()).execute(sql, params);
  return makeSqliteRunner(getSqliteDb()).execute(sql, params);
}

async function insertAndGetId(sql, params = []) {
  if (isPostgres) return makePgRunner(getPgPool()).insertAndGetId(sql, params);
  return makeSqliteRunner(getSqliteDb()).insertAndGetId(sql, params);
}

async function withTransaction(fn) {
  if (isPostgres) {
    const client = await getPgPool().connect();
    try {
      await client.query('BEGIN');
      const result = await fn(makePgRunner(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  const runTx = async () => {
    const db = getSqliteDb();
    db.exec('BEGIN');
    try {
      const result = await fn(makeSqliteRunner(db));
      db.exec('COMMIT');
      return result;
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch (_) {}
      throw err;
    }
  };

  const next = sqliteTxChain.then(runTx, runTx);
  sqliteTxChain = next.catch(() => {});
  return next;
}

async function saveUploadedMedia(filename, mimeType, buffer) {
  if (!filename || !buffer) return;
  if (isPostgres) {
    await getPgPool().query(
      `INSERT INTO uploaded_media (filename, mime_type, data)
       VALUES ($1, $2, $3)
       ON CONFLICT (filename) DO UPDATE
         SET mime_type = EXCLUDED.mime_type,
             data = EXCLUDED.data`,
      [filename, mimeType || inferMimeType(filename), buffer]
    );
    return;
  }
  const db = getSqliteDb();
  db.prepare(
    `INSERT OR REPLACE INTO uploaded_media (filename, mime_type, data) VALUES (?, ?, ?)`
  ).run(filename, mimeType || inferMimeType(filename), buffer);
}

async function getUploadedMedia(filename) {
  if (!filename) return null;
  if (isPostgres) {
    const res = await getPgPool().query(
      'SELECT mime_type, data FROM uploaded_media WHERE filename = $1',
      [filename]
    );
    return res.rows[0] || null;
  }
  const db = getSqliteDb();
  return db.prepare('SELECT mime_type, data FROM uploaded_media WHERE filename = ?').get(filename) || null;
}

async function checkpointDb() {
  if (isPostgres) {
    if (pgPool) {
      await pgPool.end().catch(() => {});
      pgPool = null;
    }
    return;
  }
  if (sqliteDb) {
    try {
      sqliteDb.pragma('wal_checkpoint(TRUNCATE)');
      sqliteDb.close();
      sqliteDb = null;
    } catch (err) {
      console.error('SQLite checkpoint failed:', err.message);
    }
  }
}

async function initPostgres() {
  const pool = getPgPool();
  await pool.query('SELECT 1');

  // Backfill any local disk uploads into Supabase uploaded_media if missing
  if (fs.existsSync(UPLOADS_DIR)) {
    for (const file of fs.readdirSync(UPLOADS_DIR)) {
      const full = path.join(UPLOADS_DIR, file);
      if (fs.statSync(full).isFile()) {
        await pool.query(
          `INSERT INTO uploaded_media (filename, mime_type, data)
           VALUES ($1, $2, $3)
           ON CONFLICT (filename) DO NOTHING`,
          [file, inferMimeType(file), fs.readFileSync(full)]
        );
      }
    }
  }
  console.log('Connected to PostgreSQL (Supabase)');
}

function initSqlite() {
  const db = getSqliteDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('buyer', 'seller')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS seller_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
      rating REAL DEFAULT 4.8,
      total_views INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS artworks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'draft', 'sold_out')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      artwork_id INTEGER NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE(user_id, artwork_id)
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      artwork_id INTEGER NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, artwork_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      buyer_id INTEGER NOT NULL REFERENCES users(id),
      total REAL NOT NULL,
      status TEXT DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'in_transit', 'delivered', 'cancelled')),
      ship_name TEXT,
      ship_phone TEXT,
      ship_street TEXT,
      ship_city TEXT,
      ship_state TEXT,
      ship_pin TEXT,
      payment_method TEXT DEFAULT 'UPI',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      artwork_id INTEGER NOT NULL REFERENCES artworks(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      status TEXT DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'in_transit', 'delivered'))
    );

    CREATE TABLE IF NOT EXISTS custom_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id INTEGER NOT NULL REFERENCES users(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      artwork_id INTEGER REFERENCES artworks(id),
      message TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','completed')),
      quote_amount REAL,
      quote_days INTEGER,
      quote_note TEXT,
      quote_status TEXT DEFAULT 'none',
      order_number TEXT,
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

    CREATE TABLE IF NOT EXISTS uploaded_media (
      filename TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data BLOB NOT NULL,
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

  if (fs.existsSync(UPLOADS_DIR)) {
    const existsStmt = db.prepare('SELECT 1 FROM uploaded_media WHERE filename = ?');
    const insertStmt = db.prepare('INSERT OR IGNORE INTO uploaded_media (filename, mime_type, data) VALUES (?, ?, ?)');
    const tx = db.transaction(() => {
      for (const file of fs.readdirSync(UPLOADS_DIR)) {
        const full = path.join(UPLOADS_DIR, file);
        if (fs.statSync(full).isFile() && !existsStmt.get(file)) {
          insertStmt.run(file, inferMimeType(file), fs.readFileSync(full));
        }
      }
    });
    tx();
  }

  console.log('SQLite database initialized at', DB_PATH);
}

async function initDb() {
  bootstrapPersistentStorage();
  if (isPostgres) {
    await initPostgres();
  } else {
    initSqlite();
  }
}

module.exports = {
  isPostgres,
  initDb,
  queryAll,
  queryOne,
  execute,
  insertAndGetId,
  withTransaction,
  checkpointDb,
  saveUploadedMedia,
  getUploadedMedia,
  DB_PATH,
  UPLOADS_DIR
};
