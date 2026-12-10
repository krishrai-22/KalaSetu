const express = require('express');
const { getDb } = require('../db/database');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

function attachArtworkImages(db, artworks) {
  if (!artworks || artworks.length === 0) return artworks;
  const ids = artworks.map(a => a.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT id, artwork_id, image_url, sort_order FROM artwork_images WHERE artwork_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`
  ).all(...ids);

  const byArtwork = new Map();
  for (const row of rows) {
    if (!byArtwork.has(row.artwork_id)) byArtwork.set(row.artwork_id, []);
    byArtwork.get(row.artwork_id).push(row);
  }

  for (const art of artworks) {
    const records = byArtwork.get(art.id) || [];
    const urls = records.map(r => r.image_url);
    if (urls.length === 0 && art.image_url) {
      urls.push(art.image_url);
    } else if (art.image_url && !urls.includes(art.image_url)) {
      urls.unshift(art.image_url);
    }
    art.images = urls;
    if (!art.image_url && urls.length > 0) art.image_url = urls[0];
  }
  return artworks;
}

// GET /api/artworks/categories/list — unique categories and styles
router.get('/categories/list', (req, res) => {
  const db = getDb();
  try {
    const types = db.prepare(`SELECT DISTINCT product_type FROM artworks WHERE status = 'active' AND product_type IS NOT NULL`).all();
    const styles = db.prepare(`SELECT DISTINCT art_style FROM artworks WHERE status = 'active' AND art_style IS NOT NULL`).all();
    res.json({
      product_types: types.map(t => t.product_type),
      art_styles: styles.map(s => s.art_style)
    });
  } finally {
    db.close();
  }
});

// GET /api/artworks — list all active artworks with seller info and images
router.get('/', optionalAuth, (req, res) => {
  const { category, style, search, seller_id } = req.query;
  const db = getDb();
  try {
    let sql = `
      SELECT a.*, u.name as seller_name, sp.studio_name, sp.city, sp.state, sp.rating as seller_rating, sp.avatar_url as seller_avatar
      FROM artworks a
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE a.status = 'active'
    `;
    const params = [];

    if (category) {
      sql += ` AND a.product_type = ?`;
      params.push(category);
    }
    if (style) {
      sql += ` AND a.art_style = ?`;
      params.push(style);
    }
    if (seller_id) {
      sql += ` AND a.seller_id = ?`;
      params.push(seller_id);
    }
    if (search) {
      sql += ` AND (a.title LIKE ? OR a.description LIKE ? OR a.art_style LIKE ? OR u.name LIKE ?)`;
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }

    sql += ` ORDER BY a.created_at DESC`;
    const artworks = db.prepare(sql).all(...params);
    attachArtworkImages(db, artworks);
    res.json({ artworks, count: artworks.length });
  } finally {
    db.close();
  }
});

// GET /api/artworks/:id — single artwork detail with gallery images
router.get('/:id', optionalAuth, (req, res) => {
  const db = getDb();
  try {
    const artwork = db.prepare(`
      SELECT a.*, u.name as seller_name, sp.studio_name, sp.city, sp.state, sp.rating as seller_rating, sp.avatar_url as seller_avatar, sp.bio as seller_bio
      FROM artworks a
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE a.id = ?
    `).get(req.params.id);

    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    // Increment views
    db.prepare('UPDATE artworks SET views = views + 1 WHERE id = ?').run(req.params.id);

    const imageRecords = db.prepare(
      `SELECT id, image_url, sort_order FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC`
    ).all(artwork.id);

    attachArtworkImages(db, [artwork]);
    artwork.image_records = imageRecords;

    res.json({ artwork });
  } finally {
    db.close();
  }
});

module.exports = router;
