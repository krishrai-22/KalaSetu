const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/orders — buyer's orders
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    let orders;
    if (req.user.role === 'seller') {
      // Seller sees orders containing their items
      orders = db.prepare(`
        SELECT DISTINCT o.* FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        WHERE oi.seller_id = ?
        ORDER BY o.created_at DESC
      `).all(req.user.id);
    } else {
      orders = db.prepare('SELECT * FROM orders WHERE buyer_id = ? ORDER BY created_at DESC').all(req.user.id);
    }

    // Attach items to each order
    for (const order of orders) {
      let itemsSql = `
        SELECT oi.*, a.title, a.image_url, a.product_type, a.art_style, u.name as seller_name
        FROM order_items oi
        JOIN artworks a ON oi.artwork_id = a.id
        JOIN users u ON oi.seller_id = u.id
        WHERE oi.order_id = ?
      `;
      if (req.user.role === 'seller') {
        itemsSql += ` AND oi.seller_id = ?`;
        order.items = db.prepare(itemsSql).all(order.id, req.user.id);
      } else {
        order.items = db.prepare(itemsSql).all(order.id);
      }
    }

    res.json({ orders });
  } finally {
    db.close();
  }
});

// GET /api/orders/:order_number
router.get('/:order_number', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.order_number);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    order.items = db.prepare(`
      SELECT oi.*, a.title, a.image_url, a.product_type, a.art_style, u.name as seller_name, sp.city as seller_city
      FROM order_items oi
      JOIN artworks a ON oi.artwork_id = a.id
      JOIN users u ON oi.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE oi.order_id = ?
    `).all(order.id);

    res.json({ order });
  } finally {
    db.close();
  }
});

// POST /api/orders — place new order from cart
router.post('/', authMiddleware, (req, res) => {
  const { ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method } = req.body;

  const db = getDb();
  try {
    const cartItems = db.prepare(`
      SELECT ci.*, a.price, a.seller_id, a.title FROM cart_items ci
      JOIN artworks a ON ci.artwork_id = a.id
      WHERE ci.user_id = ?
    `).all(req.user.id);

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const total = cartItems.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const orderNumber = 'KS-' + (80000 + Math.floor(Math.random() * 10000));

    const orderResult = db.prepare(`
      INSERT INTO orders (order_number, buyer_id, total, status, ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method)
      VALUES (?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?)
    `).run(orderNumber, req.user.id, total, ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method || 'UPI');

    const orderId = orderResult.lastInsertRowid;

    const insertItem = db.prepare(`INSERT INTO order_items (order_id, artwork_id, seller_id, quantity, unit_price) VALUES (?, ?, ?, ?, ?)`);
    for (const item of cartItems) {
      insertItem.run(orderId, item.artwork_id, item.seller_id, item.quantity, item.price);
      // Reduce stock
      db.prepare('UPDATE artworks SET stock = MAX(0, stock - ?) WHERE id = ?').run(item.quantity, item.artwork_id);
    }

    // Clear cart
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);

    res.status(201).json({ message: 'Order placed!', order_number: orderNumber, total });
  } finally {
    db.close();
  }
});

module.exports = router;
