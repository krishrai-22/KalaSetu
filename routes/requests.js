const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

function enrichRequestsWithMessages(db, requests) {
  if (!requests || requests.length === 0) return requests;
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
        sender_name: r.buyer_name || 'Buyer',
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
    r.seller_replied = msgs.some(m => m.sender_role === 'seller');
    r.message_count = msgs.length;
  }

  requests.sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
  return requests;
}

// GET /api/requests — list all custom request chats for the logged-in buyer
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    const requests = db.prepare(`
      SELECT cr.*,
             b.name as buyer_name, b.email as buyer_email,
             s.name as seller_name, s.email as seller_email,
             sp.studio_name, sp.city, sp.state, sp.avatar_url as seller_avatar,
             a.title as artwork_title, a.image_url as artwork_image, a.price as artwork_price
      FROM custom_requests cr
      JOIN users b ON cr.buyer_id = b.id
      JOIN users s ON cr.seller_id = s.id
      LEFT JOIN seller_profiles sp ON sp.user_id = s.id
      LEFT JOIN artworks a ON cr.artwork_id = a.id
      WHERE cr.buyer_id = ?
      ORDER BY cr.created_at DESC
    `).all(req.user.id);

    enrichRequestsWithMessages(db, requests);
    const replied_count = requests.filter(r => r.seller_replied).length;
    res.json({ requests, count: requests.length, replied_count });
  } finally {
    db.close();
  }
});

// POST /api/requests — buyer sends a new custom craft request to a seller
router.post('/', authMiddleware, (req, res) => {
  const { seller_id, artwork_id } = req.body;
  const messageText = String(req.body.message || '').trim();
  if (!seller_id || !messageText) {
    return res.status(400).json({ error: 'seller_id and message are required' });
  }

  const db = getDb();
  try {
    const seller = db.prepare(`SELECT id FROM users WHERE id = ? AND role = 'seller'`).get(seller_id);
    if (!seller) {
      return res.status(404).json({ error: 'Artisan seller not found' });
    }

    const tx = db.transaction(() => {
      const result = db.prepare(
        `INSERT INTO custom_requests (buyer_id, seller_id, artwork_id, message, status) VALUES (?, ?, ?, ?, 'pending')`
      ).run(req.user.id, seller_id, artwork_id || null, messageText);

      const requestId = result.lastInsertRowid;
      db.prepare(
        `INSERT INTO request_messages (request_id, sender_id, message) VALUES (?, ?, ?)`
      ).run(requestId, req.user.id, messageText);

      return requestId;
    });

    const id = tx();
    res.status(201).json({ message: 'Custom request sent!', id });
  } finally {
    db.close();
  }
});

// GET /api/requests/:id/messages — view a single request conversation thread (buyer or seller)
router.get('/:id/messages', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    const cr = db.prepare(`
      SELECT cr.*,
             b.name as buyer_name, b.email as buyer_email,
             s.name as seller_name, s.email as seller_email,
             sp.studio_name, sp.city, sp.state, sp.avatar_url as seller_avatar,
             a.title as artwork_title, a.image_url as artwork_image, a.price as artwork_price
      FROM custom_requests cr
      JOIN users b ON cr.buyer_id = b.id
      JOIN users s ON cr.seller_id = s.id
      LEFT JOIN seller_profiles sp ON sp.user_id = s.id
      LEFT JOIN artworks a ON cr.artwork_id = a.id
      WHERE cr.id = ?
    `).get(req.params.id);

    if (!cr) return res.status(404).json({ error: 'Request not found' });
    if (Number(cr.buyer_id) !== Number(req.user.id) && Number(cr.seller_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to view this conversation' });
    }

    enrichRequestsWithMessages(db, [cr]);
    res.json({ request: cr, messages: cr.messages });
  } finally {
    db.close();
  }
});

// POST /api/requests/:id/messages — send a follow-up chat message in an existing thread
router.post('/:id/messages', authMiddleware, (req, res) => {
  const messageText = String(req.body.message || '').trim();
  if (!messageText) {
    return res.status(400).json({ error: 'message is required' });
  }

  const db = getDb();
  try {
    const cr = db.prepare('SELECT * FROM custom_requests WHERE id = ?').get(req.params.id);
    if (!cr) return res.status(404).json({ error: 'Request not found' });
    if (Number(cr.buyer_id) !== Number(req.user.id) && Number(cr.seller_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to message in this conversation' });
    }

    const tx = db.transaction(() => {
      const info = db.prepare(
        'INSERT INTO request_messages (request_id, sender_id, message) VALUES (?, ?, ?)'
      ).run(cr.id, req.user.id, messageText);

      let nextStatus = cr.status;
      if (Number(req.user.id) === Number(cr.seller_id) && cr.status === 'pending') {
        nextStatus = 'accepted';
        db.prepare('UPDATE custom_requests SET status = ? WHERE id = ?').run(nextStatus, cr.id);
      }
      return { msgId: info.lastInsertRowid, nextStatus };
    });

    const { msgId, nextStatus } = tx();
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

module.exports = router;
