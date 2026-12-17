const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const multer = require('multer');

// Load .env variables without external dependencies
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx > 0) {
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const {
  initDb,
  checkpointDb,
  saveUploadedMedia,
  getUploadedMedia,
  UPLOADS_DIR
} = require('./db/database');
const { authMiddleware } = require('./middleware/auth');

const uploadsDir = UPLOADS_DIR;
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, 'art-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

const clientDistDir = path.join(__dirname, 'client', 'dist');
const hasReactBuild = fs.existsSync(path.join(clientDistDir, 'index.html'));

app.use('/images', express.static(path.join(__dirname, 'public', 'images')));
app.use('/uploads', express.static(uploadsDir));
if (hasReactBuild) {
  app.use(express.static(clientDistDir));
} else {
  app.use(express.static(path.join(__dirname, 'public')));
}
app.get('/uploads/:filename', async (req, res, next) => {
  try {
    const media = await getUploadedMedia(req.params.filename);
    if (!media || !media.data) return res.status(404).end();
    res.setHeader('Content-Type', media.mime_type || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.send(media.data);
  } catch (err) {
    next(err);
  }
});

async function persistFileToDb(file) {
  if (!file || !file.path) return;
  try {
    const buf = fs.readFileSync(file.path);
    await saveUploadedMedia(file.filename, file.mimetype, buf);
  } catch (err) {
    console.error('Failed to persist upload to database:', err.message);
  }
}

// Single image upload endpoint
app.post('/api/upload', authMiddleware, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image file provided' });
    await persistFileToDb(req.file);
    res.json({ url: '/uploads/' + req.file.filename });
  } catch (err) {
    next(err);
  }
});

// Multiple image upload endpoint
app.post('/api/upload/multiple', authMiddleware, upload.array('images', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No image files provided' });
    }
    await Promise.all(req.files.map(persistFileToDb));
    const urls = req.files.map(f => '/uploads/' + f.filename);
    res.json({ urls });
  } catch (err) {
    next(err);
  }
});

// API Routes
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/artworks', require('./routes/artworks'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/seller', require('./routes/seller'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/ai', require('./routes/ai'));

// JSON error handler for API / Multer errors
app.use((err, req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(err.status || 400).json({ error: err.message || 'Request error' });
  }
  next(err);
});

app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    const reactEntry = path.join(__dirname, 'client', 'dist', 'index.html');
    if (fs.existsSync(reactEntry)) {
      return res.sendFile(reactEntry);
    }
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
});

let server;

async function startServer() {
  try {
    await initDb();
    server = app.listen(PORT, () => {
      console.log(`\n  KalaSetu server running at http://localhost:${PORT}\n`);
    });
  } catch (err) {
    console.error('Failed to initialize database and start server:', err);
    process.exit(1);
  }
}

startServer();

function gracefulShutdown(signal) {
  console.log(`Received ${signal}; flushing database connections and closing server...`);
  if (!server) {
    checkpointDb().finally(() => process.exit(0));
    return;
  }
  server.close(() => {
    checkpointDb().finally(() => process.exit(0));
  });
  setTimeout(() => {
    checkpointDb().finally(() => process.exit(0));
  }, 3000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
