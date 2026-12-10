const express = require('express');
const { queryAll, queryOne, execute } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/wishlist
router.get('/', authMiddleware, async (req, res) => {
  try {
    const items = await queryAll(`
      SELECT w.id, w.created_at, a.id as artwork_id, a.title, a.price, a.image_url, a.product_type, a.art_style,
             u.name as seller_name, sp.city
      FROM wishlist w
      JOIN artworks a ON w.artwork_id = a.id
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE w.user_id = ?
    `, [req.user.id]);
    res.json({ items, count: items.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/wishlist
router.post('/', authMiddleware, async (req, res) => {
  const { artwork_id } = req.body;
  if (!artwork_id) return res.status(400).json({ error: 'artwork_id required' });

  try {
    const existing = await queryOne('SELECT id FROM wishlist WHERE user_id = ? AND artwork_id = ?', [req.user.id, artwork_id]);
    if (existing) {
      return res.json({ message: 'Already in wishlist' });
    }
    await execute('INSERT INTO wishlist (user_id, artwork_id) VALUES (?, ?)', [req.user.id, artwork_id]);
    res.status(201).json({ message: 'Added to wishlist' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/wishlist/:artwork_id
router.delete('/:artwork_id', authMiddleware, async (req, res) => {
  try {
    await execute('DELETE FROM wishlist WHERE user_id = ? AND artwork_id = ?', [req.user.id, req.params.artwork_id]);
    res.json({ message: 'Removed from wishlist' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
