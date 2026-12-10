const express = require('express');
const { queryAll, queryOne, execute, insertAndGetId } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/cart — get current user's cart
router.get('/', authMiddleware, async (req, res) => {
  try {
    const items = await queryAll(`
      SELECT ci.id, ci.quantity, a.id as artwork_id, a.title, a.price, a.image_url, a.product_type, a.art_style,
             u.name as seller_name, sp.studio_name, sp.city
      FROM cart_items ci
      JOIN artworks a ON ci.artwork_id = a.id
      JOIN users u ON a.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE ci.user_id = ?
    `, [req.user.id]);

    const subtotal = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    res.json({ items, subtotal, count: items.reduce((s, i) => s + i.quantity, 0) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cart — add item
router.post('/', authMiddleware, async (req, res) => {
  const { artwork_id, quantity = 1 } = req.body;
  if (!artwork_id) return res.status(400).json({ error: 'artwork_id required' });

  try {
    const existing = await queryOne('SELECT id, quantity FROM cart_items WHERE user_id = ? AND artwork_id = ?', [req.user.id, artwork_id]);
    if (existing) {
      await execute('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', [quantity, existing.id]);
    } else {
      await execute('INSERT INTO cart_items (user_id, artwork_id, quantity) VALUES (?, ?, ?)', [req.user.id, artwork_id, quantity]);
    }
    res.json({ message: 'Added to cart' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/cart/:id — update quantity
router.put('/:id', authMiddleware, async (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) return res.status(400).json({ error: 'quantity must be >= 1' });

  try {
    await execute('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [quantity, req.params.id, req.user.id]);
    res.json({ message: 'Cart updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cart/:id — remove item
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Removed from cart' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
