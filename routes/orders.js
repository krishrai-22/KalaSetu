const express = require('express');
const { queryAll, queryOne, withTransaction } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/orders — buyer's orders
router.get('/', authMiddleware, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'seller') {
      // Seller sees orders containing their items
      orders = await queryAll(`
        SELECT DISTINCT o.* FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        WHERE oi.seller_id = ?
        ORDER BY o.created_at DESC
      `, [req.user.id]);
    } else {
      orders = await queryAll('SELECT * FROM orders WHERE buyer_id = ? ORDER BY created_at DESC', [req.user.id]);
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
        order.items = await queryAll(itemsSql, [order.id, req.user.id]);
      } else {
        order.items = await queryAll(itemsSql, [order.id]);
      }
    }

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/:order_number
router.get('/:order_number', authMiddleware, async (req, res) => {
  try {
    const order = await queryOne('SELECT * FROM orders WHERE order_number = ?', [req.params.order_number]);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    order.items = await queryAll(`
      SELECT oi.*, a.title, a.image_url, a.product_type, a.art_style, u.name as seller_name, sp.city as seller_city
      FROM order_items oi
      JOIN artworks a ON oi.artwork_id = a.id
      JOIN users u ON oi.seller_id = u.id
      LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE oi.order_id = ?
    `, [order.id]);

    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/orders — place new order from cart
router.post('/', authMiddleware, async (req, res) => {
  const { ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method } = req.body;

  try {
    const cartItems = await queryAll(`
      SELECT ci.*, a.price, a.seller_id, a.title FROM cart_items ci
      JOIN artworks a ON ci.artwork_id = a.id
      WHERE ci.user_id = ?
    `, [req.user.id]);

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const total = cartItems.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const orderNumber = 'KS-' + (80000 + Math.floor(Math.random() * 10000));

    await withTransaction(async (tx) => {
      const orderId = await tx.insertAndGetId(`
        INSERT INTO orders (order_number, buyer_id, total, status, ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method)
        VALUES (?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?)
      `, [orderNumber, req.user.id, total, ship_name, ship_phone, ship_street, ship_city, ship_state, ship_pin, payment_method || 'UPI']);

      for (const item of cartItems) {
        await tx.execute(
          `INSERT INTO order_items (order_id, artwork_id, seller_id, quantity, unit_price) VALUES (?, ?, ?, ?, ?)`,
          [orderId, item.artwork_id, item.seller_id, item.quantity, item.price]
        );
        // Reduce stock safely in both SQLite and PostgreSQL
        await tx.execute(
          'UPDATE artworks SET stock = CASE WHEN stock - ? < 0 THEN 0 ELSE stock - ? END WHERE id = ?',
          [item.quantity, item.quantity, item.artwork_id]
        );
      }

      // Clear cart
      await tx.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    });

    res.status(201).json({ message: 'Order placed!', order_number: orderNumber, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
