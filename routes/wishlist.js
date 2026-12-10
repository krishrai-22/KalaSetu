const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/wishlist
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    const items = db.prepare(`
      SELECT w.id, w.created_at, a.id as artwork_id, a.title, a.price, a.image_url, a.product_type, a.art_style,
             u.name as seller_name, sp.city
      FROM wishlist w
      JOIN artworks a ON w.artwork_id = a.id
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE w.user_id = ?
    `).all(req.user.id);
    res.json({ items, count: items.length });
  } finally {
    db.close();
  }
});

// POST /api/wishlist
router.post('/', authMiddleware, (req, res) => {
  const { artwork_id } = req.body;
  if (!artwork_id) return res.status(400).json({ error: 'artwork_id required' });

  const db = getDb();
  try {
    const existing = db.prepare('SELECT id FROM wishlist WHERE user_id = ? AND artwork_id = ?').get(req.user.id, artwork_id);
    if (existing) {
      return res.json({ message: 'Already in wishlist' });
    }
    db.prepare('INSERT INTO wishlist (user_id, artwork_id) VALUES (?, ?)').run(req.user.id, artwork_id);
    res.status(201).json({ message: 'Added to wishlist' });
  } finally {
    db.close();
  }
});

// DELETE /api/wishlist/:artwork_id
router.delete('/:artwork_id', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    db.prepare('DELETE FROM wishlist WHERE user_id = ? AND artwork_id = ?').run(req.user.id, req.params.artwork_id);
    res.json({ message: 'Removed from wishlist' });
  } finally {
    db.close();
  }
});

module.exports = router;
