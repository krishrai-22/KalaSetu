const express = require('express');
const { queryAll, queryOne, execute } = require('../db/database');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

async function attachArtworkImages(artworks) {
  if (!artworks || artworks.length === 0) return artworks;
  const ids = artworks.map(a => a.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = await queryAll(
    `SELECT id, artwork_id, image_url, sort_order FROM artwork_images WHERE artwork_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`,
    ids
  );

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
router.get('/categories/list', async (req, res) => {
  try {
    const types = await queryAll(`SELECT DISTINCT product_type FROM artworks WHERE status = 'active' AND product_type IS NOT NULL`);
    const styles = await queryAll(`SELECT DISTINCT art_style FROM artworks WHERE status = 'active' AND art_style IS NOT NULL`);
    res.json({
      product_types: types.map(t => t.product_type),
      art_styles: styles.map(s => s.art_style)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artworks — list all active artworks with seller info and images
router.get('/', optionalAuth, async (req, res) => {
  const { category, style, search, seller_id } = req.query;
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
      sql += ` AND (LOWER(a.title) LIKE LOWER(?) OR LOWER(a.description) LIKE LOWER(?) OR LOWER(a.art_style) LIKE LOWER(?) OR LOWER(u.name) LIKE LOWER(?))`;
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }

    sql += ` ORDER BY a.created_at DESC`;
    const artworks = await queryAll(sql, params);
    await attachArtworkImages(artworks);
    res.json({ artworks, count: artworks.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artworks/:id — single artwork detail with gallery images
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const artwork = await queryOne(`
      SELECT a.*, u.name as seller_name, sp.studio_name, sp.city, sp.state, sp.rating as seller_rating, sp.avatar_url as seller_avatar, sp.bio as seller_bio
      FROM artworks a
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE a.id = ?
    `, [req.params.id]);

    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    // Increment views
    await execute('UPDATE artworks SET views = views + 1 WHERE id = ?', [req.params.id]);

    const imageRecords = await queryAll(
      `SELECT id, image_url, sort_order FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC`,
      [artwork.id]
    );

    await attachArtworkImages([artwork]);
    artwork.image_records = imageRecords;

    res.json({ artwork });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
