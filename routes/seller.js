const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const DEFAULT_ARTWORK_IMAGE = 'https://lh3.googleusercontent.com/aida/ALJJyrAXJmFSUtYxlR1qJeoqpOU_lVp5Vd72smbRBtas94GASEijhfF5WJ40jyxRPefVWMYTbiLlRCkUHAmDbDFSB35p2TUroFh4USYB_4oNs6rPCe2M65V17vXTpzVARdITM8aZPkg0jkAIVjtowkXSI2kEIrGN5szcoyv_sD2gGdMX5pYPeUU8U14WMeWLqGa-sfyRf8ZjPs_Vp58kFIhVceP2yQRr2m-u62HujGqmdfIx8uwl0__DGmQj';

function sellerOnly(req, res, next) {
  if (req.user.role !== 'seller') return res.status(403).json({ error: 'Seller access only' });
  next();
}

function normalizeImageList(imageUrls, singleImageUrl, useDefault = true) {
  const raw = [];
  if (Array.isArray(imageUrls)) {
    for (const u of imageUrls) {
      if (typeof u === 'string' && u.trim()) raw.push(u.trim());
    }
  }
  if (typeof singleImageUrl === 'string' && singleImageUrl.trim()) {
    if (!raw.includes(singleImageUrl.trim())) raw.unshift(singleImageUrl.trim());
  }
  const deduped = [...new Set(raw)];
  if (deduped.length === 0 && useDefault) {
    deduped.push(DEFAULT_ARTWORK_IMAGE);
  }
  return deduped;
}

function attachImagesToListings(db, artworks) {
  if (!artworks || artworks.length === 0) return artworks;
  const ids = artworks.map(a => a.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT id, artwork_id, image_url, sort_order FROM artwork_images WHERE artwork_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`
  ).all(...ids);

  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.artwork_id)) map.set(r.artwork_id, []);
    map.get(r.artwork_id).push(r.image_url);
  }
  for (const art of artworks) {
    const imgs = map.get(art.id) || [];
    if (imgs.length === 0 && art.image_url) imgs.push(art.image_url);
    art.images = imgs;
  }
  return artworks;
}

// GET /api/seller/dashboard
router.get('/dashboard', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const profile = db.prepare('SELECT * FROM seller_profiles WHERE user_id = ?').get(req.user.id);
    const listingCount = db.prepare(`SELECT COUNT(*) as count FROM artworks WHERE seller_id = ? AND status = 'active'`).get(req.user.id).count;
    const totalViews = db.prepare(`SELECT COALESCE(SUM(views), 0) as total FROM artworks WHERE seller_id = ?`).get(req.user.id).total;

    const pendingOrders = db.prepare(`
      SELECT COUNT(DISTINCT o.id) as count FROM orders o
      JOIN order_items oi ON oi.order_id = o.id
      WHERE oi.seller_id = ? AND o.status IN ('confirmed', 'ready_for_pickup')
    `).get(req.user.id).count;

    const pendingRequests = db.prepare(`
      SELECT COUNT(*) as count FROM custom_requests WHERE seller_id = ? AND status = 'pending'
    `).get(req.user.id).count;

    const monthlyEarnings = db.prepare(`
      SELECT COALESCE(SUM(oi.unit_price * oi.quantity), 0) as total
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE oi.seller_id = ? AND o.status IN ('delivered', 'in_transit', 'ready_for_pickup', 'confirmed')
      AND o.created_at >= date('now', '-30 days')
    `).get(req.user.id).total;

    const nextPayout = db.prepare(`
      SELECT COALESCE(SUM(oi.unit_price * oi.quantity), 0) as total
      FROM order_items oi JOIN orders o ON oi.order_id = o.id
      WHERE oi.seller_id = ? AND o.status IN ('confirmed', 'ready_for_pickup', 'in_transit')
    `).get(req.user.id).total;

    res.json({
      profile,
      stats: {
        active_listings: listingCount,
        total_views: totalViews,
        pending_orders: pendingOrders,
        pending_requests: pendingRequests,
        monthly_earnings: monthlyEarnings,
        next_payout: nextPayout
      }
    });
  } finally {
    db.close();
  }
});

// GET /api/seller/listings
router.get('/listings', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const artworks = db.prepare('SELECT * FROM artworks WHERE seller_id = ? ORDER BY created_at DESC').all(req.user.id);
    attachImagesToListings(db, artworks);
    res.json({ artworks });
  } finally {
    db.close();
  }
});

// POST /api/seller/artworks
router.post('/artworks', authMiddleware, sellerOnly, (req, res) => {
  const { title, description, product_type, art_style, price, stock, image_url, image_urls, material, dimensions, care_instructions, status } = req.body;
  if (!title || !price) return res.status(400).json({ error: 'title and price required' });

  const urls = normalizeImageList(image_urls, image_url, true);
  const primaryImage = urls[0];

  const db = getDb();
  try {
    const createTx = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO artworks (seller_id, title, description, product_type, art_style, price, stock, image_url, material, dimensions, care_instructions, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.user.id,
        title,
        description || '',
        product_type || 'Vessel / Pitcher',
        art_style || 'Nizamabad Black Clay',
        Number(price),
        stock !== undefined ? Number(stock) : 1,
        primaryImage,
        material || 'Handcrafted Natural Material',
        dimensions || 'Standard Artisan Size',
        care_instructions || 'Handle with care',
        status === 'draft' ? 'draft' : 'active'
      );

      const artworkId = result.lastInsertRowid;
      const insertImg = db.prepare(`INSERT INTO artwork_images (artwork_id, image_url, sort_order) VALUES (?, ?, ?)`);
      urls.forEach((url, idx) => insertImg.run(artworkId, url, idx));
      return artworkId;
    });

    const id = createTx();
    res.status(201).json({ message: 'Artwork created', id, image_url: primaryImage, images: urls });
  } finally {
    db.close();
  }
});

// PUT /api/seller/artworks/:id
router.put('/artworks/:id', authMiddleware, sellerOnly, (req, res) => {
  const { title, description, product_type, art_style, price, stock, image_url, image_urls, material, dimensions, care_instructions, status } = req.body;

  const db = getDb();
  try {
    const artwork = db.prepare('SELECT * FROM artworks WHERE id = ? AND seller_id = ?').get(req.params.id, req.user.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const hasImageList = Array.isArray(image_urls) && image_urls.length > 0;
    const urls = hasImageList ? normalizeImageList(image_urls, null, false) : null;
    const nextPrimaryImage = urls && urls.length > 0 ? urls[0] : (image_url || artwork.image_url);

    const updateTx = db.transaction(() => {
      db.prepare(`
        UPDATE artworks SET title=?, description=?, product_type=?, art_style=?, price=?, stock=?, image_url=?, material=?, dimensions=?, care_instructions=?, status=?
        WHERE id = ? AND seller_id = ?
      `).run(
        title || artwork.title,
        description !== undefined ? description : artwork.description,
        product_type || artwork.product_type,
        art_style || artwork.art_style,
        price !== undefined ? Number(price) : artwork.price,
        stock !== undefined ? Number(stock) : artwork.stock,
        nextPrimaryImage,
        material || artwork.material,
        dimensions || artwork.dimensions,
        care_instructions || artwork.care_instructions,
        status || artwork.status,
        req.params.id,
        req.user.id
      );

      if (urls && urls.length > 0) {
        db.prepare('DELETE FROM artwork_images WHERE artwork_id = ?').run(req.params.id);
        const insertImg = db.prepare('INSERT INTO artwork_images (artwork_id, image_url, sort_order) VALUES (?, ?, ?)');
        urls.forEach((url, idx) => insertImg.run(req.params.id, url, idx));
      }
    });

    updateTx();
    const updatedImages = db.prepare('SELECT id, image_url, sort_order FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC').all(req.params.id);
    res.json({ message: 'Artwork updated', image_url: nextPrimaryImage, images: updatedImages.map(i => i.image_url) });
  } finally {
    db.close();
  }
});

// GET /api/seller/artworks/:id/images
router.get('/artworks/:id/images', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const artwork = db.prepare('SELECT id, seller_id FROM artworks WHERE id = ? AND seller_id = ?').get(req.params.id, req.user.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const images = db.prepare('SELECT id, artwork_id, image_url, sort_order, created_at FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC').all(req.params.id);
    res.json({ images });
  } finally {
    db.close();
  }
});

// POST /api/seller/artworks/:id/images
router.post('/artworks/:id/images', authMiddleware, sellerOnly, (req, res) => {
  const { image_url, image_urls } = req.body;
  const incoming = normalizeImageList(image_urls, image_url, false);
  if (incoming.length === 0) return res.status(400).json({ error: 'image_url or image_urls required' });

  const db = getDb();
  try {
    const artwork = db.prepare('SELECT * FROM artworks WHERE id = ? AND seller_id = ?').get(req.params.id, req.user.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const maxRow = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM artwork_images WHERE artwork_id = ?').get(req.params.id);
    let nextOrder = Number(maxRow.max_order) + 1;

    const insertTx = db.transaction(() => {
      const insertImg = db.prepare('INSERT INTO artwork_images (artwork_id, image_url, sort_order) VALUES (?, ?, ?)');
      for (const url of incoming) {
        insertImg.run(req.params.id, url, nextOrder++);
      }
      if (!artwork.image_url) {
        db.prepare('UPDATE artworks SET image_url = ? WHERE id = ?').run(incoming[0], req.params.id);
      }
    });

    insertTx();
    const images = db.prepare('SELECT id, artwork_id, image_url, sort_order, created_at FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC').all(req.params.id);
    res.status(201).json({ message: 'Images added', images });
  } finally {
    db.close();
  }
});

// DELETE /api/seller/artworks/:id/images/:imageId
router.delete('/artworks/:id/images/:imageId', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const artwork = db.prepare('SELECT * FROM artworks WHERE id = ? AND seller_id = ?').get(req.params.id, req.user.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });

    const countRow = db.prepare('SELECT COUNT(*) as count FROM artwork_images WHERE artwork_id = ?').get(req.params.id);
    if (countRow.count <= 1) {
      return res.status(400).json({ error: 'Artwork must have at least one photo' });
    }

    const delTx = db.transaction(() => {
      const info = db.prepare('DELETE FROM artwork_images WHERE id = ? AND artwork_id = ?').run(req.params.imageId, req.params.id);
      if (info.changes === 0) return false;
      const first = db.prepare('SELECT image_url FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1').get(req.params.id);
      if (first) {
        db.prepare('UPDATE artworks SET image_url = ? WHERE id = ?').run(first.image_url, req.params.id);
      }
      return true;
    });

    const deleted = delTx();
    if (!deleted) return res.status(404).json({ error: 'Image not found' });

    const images = db.prepare('SELECT id, artwork_id, image_url, sort_order, created_at FROM artwork_images WHERE artwork_id = ? ORDER BY sort_order ASC, id ASC').all(req.params.id);
    res.json({ message: 'Image removed', images });
  } finally {
    db.close();
  }
});

// GET /api/seller/orders
router.get('/orders', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const orders = db.prepare(`
      SELECT o.*, oi.quantity, oi.unit_price, oi.status as item_status,
             a.title as artwork_title, a.image_url,
             u.name as buyer_name
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN artworks a ON oi.artwork_id = a.id
      JOIN users u ON o.buyer_id = u.id
      WHERE oi.seller_id = ?
      ORDER BY o.created_at DESC
    `).all(req.user.id);
    res.json({ orders });
  } finally {
    db.close();
  }
});

// PUT /api/seller/orders/:order_number/status
router.put('/orders/:order_number/status', authMiddleware, sellerOnly, (req, res) => {
  const { status } = req.body;
  const allowed = ['confirmed', 'ready_for_pickup', 'in_transit', 'delivered'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const db = getDb();
  try {
    const order = db.prepare(`
      SELECT o.id FROM orders o
      JOIN order_items oi ON oi.order_id = o.id
      WHERE o.order_number = ? AND oi.seller_id = ?
    `).get(req.params.order_number, req.user.id);

    if (!order) return res.status(404).json({ error: 'Order not found' });

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, order.id);
    db.prepare('UPDATE order_items SET status = ? WHERE order_id = ? AND seller_id = ?').run(status, order.id, req.user.id);
    res.json({ message: 'Order status updated', status });
  } finally {
    db.close();
  }
});

// GET /api/seller/requests — seller inbox with full message threads
router.get('/requests', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const requests = db.prepare(`
      SELECT cr.*, u.name as buyer_name, u.email as buyer_email,
             a.title as artwork_title, a.image_url as artwork_image
      FROM custom_requests cr
      JOIN users u ON cr.buyer_id = u.id
      LEFT JOIN artworks a ON cr.artwork_id = a.id
      WHERE cr.seller_id = ?
      ORDER BY cr.created_at DESC
    `).all(req.user.id);

    if (requests.length > 0) {
      const reqIds = requests.map(r => r.id);
      const placeholders = reqIds.map(() => '?').join(',');
      const msgRows = db.prepare(`
        SELECT rm.*, u.name as sender_name, u.role as sender_role
        FROM request_messages rm
        JOIN users u ON rm.sender_id = u.id
        WHERE rm.request_id IN (${placeholders})
        ORDER BY rm.created_at ASC, rm.id ASC
      `).all(...reqIds);

      const byReq = new Map();
      for (const m of msgRows) {
        if (!byReq.has(m.request_id)) byReq.set(m.request_id, []);
        byReq.get(m.request_id).push(m);
      }

      for (const r of requests) {
        const msgs = byReq.get(r.id) || [];
        if (msgs.length === 0 && r.message) {
          msgs.push({
            id: 0,
            request_id: r.id,
            sender_id: r.buyer_id,
            sender_name: r.buyer_name,
            sender_role: 'buyer',
            message: r.message,
            created_at: r.created_at
          });
        }
        r.messages = msgs;
        const last = msgs[msgs.length - 1];
        r.last_message = last ? last.message : r.message;
        r.last_message_at = last ? last.created_at : r.created_at;
        r.last_sender_role = last ? last.sender_role : 'buyer';
        r.message_count = msgs.length;
      }

      requests.sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
    }

    res.json({ requests });
  } finally {
    db.close();
  }
});

// GET /api/seller/requests/:id/messages
router.get('/requests/:id/messages', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const cr = db.prepare(`
      SELECT cr.*, u.name as buyer_name, u.email as buyer_email, a.title as artwork_title, a.image_url as artwork_image
      FROM custom_requests cr
      JOIN users u ON cr.buyer_id = u.id
      LEFT JOIN artworks a ON cr.artwork_id = a.id
      WHERE cr.id = ? AND cr.seller_id = ?
    `).get(req.params.id, req.user.id);

    if (!cr) return res.status(404).json({ error: 'Request not found' });

    const messages = db.prepare(`
      SELECT rm.*, u.name as sender_name, u.role as sender_role
      FROM request_messages rm
      JOIN users u ON rm.sender_id = u.id
      WHERE rm.request_id = ?
      ORDER BY rm.created_at ASC, rm.id ASC
    `).all(cr.id);

    res.json({ request: cr, messages });
  } finally {
    db.close();
  }
});

// POST /api/seller/requests/:id/reply — seller sends a message in a request chat
router.post('/requests/:id/reply', authMiddleware, sellerOnly, (req, res) => {
  const messageText = String(req.body.message || '').trim();
  const requestedStatus = req.body.status;
  if (!messageText) return res.status(400).json({ error: 'message is required' });

  const allowedStatuses = ['pending', 'accepted', 'declined', 'completed'];

  const db = getDb();
  try {
    const cr = db.prepare('SELECT * FROM custom_requests WHERE id = ? AND seller_id = ?').get(req.params.id, req.user.id);
    if (!cr) return res.status(404).json({ error: 'Request not found' });

    let nextStatus = cr.status;
    if (requestedStatus && allowedStatuses.includes(requestedStatus)) {
      nextStatus = requestedStatus;
    } else if (cr.status === 'pending') {
      nextStatus = 'accepted';
    }

    const tx = db.transaction(() => {
      const info = db.prepare(
        'INSERT INTO request_messages (request_id, sender_id, message) VALUES (?, ?, ?)'
      ).run(cr.id, req.user.id, messageText);

      if (nextStatus !== cr.status) {
        db.prepare('UPDATE custom_requests SET status = ? WHERE id = ?').run(nextStatus, cr.id);
      }
      return info.lastInsertRowid;
    });

    const msgId = tx();
    const inserted = db.prepare(`
      SELECT rm.*, u.name as sender_name, u.role as sender_role
      FROM request_messages rm
      JOIN users u ON rm.sender_id = u.id
      WHERE rm.id = ?
    `).get(msgId);

    res.status(201).json({ message: inserted, status: nextStatus });
  } finally {
    db.close();
  }
});

// PUT /api/seller/requests/:id
router.put('/requests/:id', authMiddleware, sellerOnly, (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'accepted', 'declined', 'completed'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const db = getDb();
  try {
    db.prepare('UPDATE custom_requests SET status = ? WHERE id = ? AND seller_id = ?').run(status, req.params.id, req.user.id);
    res.json({ message: 'Request updated' });
  } finally {
    db.close();
  }
});

// GET /api/seller/payouts
router.get('/payouts', authMiddleware, sellerOnly, (req, res) => {
  const db = getDb();
  try {
    const profile = db.prepare('SELECT bank_account, ifsc FROM seller_profiles WHERE user_id = ?').get(req.user.id);

    const totalEarnings = db.prepare(`
      SELECT COALESCE(SUM(oi.unit_price * oi.quantity), 0) as total
      FROM order_items oi JOIN orders o ON oi.order_id = o.id
      WHERE oi.seller_id = ? AND o.status = 'delivered'
    `).get(req.user.id).total;

    const pendingPayout = db.prepare(`
      SELECT COALESCE(SUM(oi.unit_price * oi.quantity), 0) as total
      FROM order_items oi JOIN orders o ON oi.order_id = o.id
      WHERE oi.seller_id = ? AND o.status IN ('confirmed', 'ready_for_pickup', 'in_transit')
    `).get(req.user.id).total;

    const deliveredCount = db.prepare(`
      SELECT COUNT(DISTINCT o.id) as count
      FROM order_items oi JOIN orders o ON oi.order_id = o.id
      WHERE oi.seller_id = ? AND o.status = 'delivered'
    `).get(req.user.id).count;

    res.json({
      bank_account_last4: profile?.bank_account ? '•••• ' + profile.bank_account.slice(-4) : null,
      ifsc: profile?.ifsc,
      total_settled: totalEarnings,
      pending_payout: pendingPayout,
      delivered_count: deliveredCount,
      commission: '0%'
    });
  } finally {
    db.close();
  }
});

// PUT /api/seller/profile
router.put('/profile', authMiddleware, sellerOnly, (req, res) => {
  const { name, studio_name, bio, craft_category, address, city, state, pincode } = req.body;

  const db = getDb();
  try {
    if (name) {
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
    }
    db.prepare(`
      UPDATE seller_profiles SET studio_name=COALESCE(?,studio_name), bio=COALESCE(?,bio), craft_category=COALESCE(?,craft_category),
      address=COALESCE(?,address), city=COALESCE(?,city), state=COALESCE(?,state), pincode=COALESCE(?,pincode)
      WHERE user_id = ?
    `).run(studio_name, bio, craft_category, address, city, state, pincode, req.user.id);
    res.json({ message: 'Profile updated' });
  } finally {
    db.close();
  }
});

module.exports = router;
