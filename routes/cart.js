const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/cart — get current user's cart
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    const items = db.prepare(`
      SELECT ci.id, ci.quantity, a.id as artwork_id, a.title, a.price, a.image_url, a.product_type, a.art_style,
             u.name as seller_name, sp.studio_name, sp.city
      FROM cart_items ci
      JOIN artworks a ON ci.artwork_id = a.id
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE ci.user_id = ?
    `).all(req.user.id);

    const subtotal = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    res.json({ items, subtotal, count: items.reduce((s, i) => s + i.quantity, 0) });
  } finally {
    db.close();
  }
});

// POST /api/cart — add item
router.post('/', authMiddleware, (req, res) => {
  const { artwork_id, quantity = 1 } = req.body;
  if (!artwork_id) return res.status(400).json({ error: 'artwork_id required' });

  const db = getDb();
  try {
    const existing = db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND artwork_id = ?').get(req.user.id, artwork_id);
    if (existing) {
      db.prepare('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?').run(quantity, existing.id);
    } else {
      db.prepare('INSERT INTO cart_items (user_id, artwork_id, quantity) VALUES (?, ?, ?)').run(req.user.id, artwork_id, quantity);
    }
    res.json({ message: 'Added to cart' });
  } finally {
    db.close();
  }
});

// PUT /api/cart/:id — update quantity
router.put('/:id', authMiddleware, (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) return res.status(400).json({ error: 'quantity must be >= 1' });

  const db = getDb();
  try {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?').run(quantity, req.params.id, req.user.id);
    res.json({ message: 'Cart updated' });
  } finally {
    db.close();
  }
});

// DELETE /api/cart/:id — remove item
router.delete('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ message: 'Removed from cart' });
  } finally {
    db.close();
  }
});

module.exports = router;
