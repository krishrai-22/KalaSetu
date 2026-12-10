const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../db/database');
const { JWT_SECRET, authMiddleware } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, phone, password, role, studio_name, craft_category, address, city, state, pincode, pan, gstin, bank_account, ifsc } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password, and role are required' });
  }

  const db = getDb();
  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(name, email, phone || null, hash, role);
    const userId = result.lastInsertRowid;

    // If seller, create profile
    if (role === 'seller' && studio_name) {
      db.prepare(`INSERT INTO seller_profiles (user_id, studio_name, craft_category, bio, address, city, state, pincode, pan, gstin, bank_account, ifsc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(userId, studio_name, craft_category || null, null, address || null, city || null, state || null, pincode || null, pan || null, gstin || null, bank_account || null, ifsc || null);
    }

    const token = jwt.sign({ id: userId, name, email, role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: userId, name, email, role } });
  } finally {
    db.close();
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const db = getDb();
  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    
    let profile = null;
    if (user.role === 'seller') {
      profile = db.prepare('SELECT * FROM seller_profiles WHERE user_id = ?').get(user.id);
    }

    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone }, profile });
  } finally {
    db.close();
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const db = getDb();
  try {
    const user = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    let profile = null;
    if (user.role === 'seller') {
      profile = db.prepare('SELECT * FROM seller_profiles WHERE user_id = ?').get(user.id);
    }
    res.json({ user, profile });
  } finally {
    db.close();
  }
});

module.exports = router;
