const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { queryOne, insertAndGetId, withTransaction } = require('../db/database');
const { JWT_SECRET, authMiddleware } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, phone, password, role, studio_name, craft_category, address, city, state, pincode, pan, gstin, bank_account, ifsc } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password, and role are required' });
  }

  try {
    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const userId = await withTransaction(async (tx) => {
      const id = await tx.insertAndGetId(
        'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        [name, email, phone || null, hash, role]
      );

      // If seller, create profile
      if (role === 'seller' && studio_name) {
        await tx.execute(
          `INSERT INTO seller_profiles (user_id, studio_name, craft_category, bio, address, city, state, pincode, pan, gstin, bank_account, ifsc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, studio_name, craft_category || null, null, address || null, city || null, state || null, pincode || null, pan || null, gstin || null, bank_account || null, ifsc || null]
        );
      }
      return id;
    });

    const token = jwt.sign({ id: userId, name, email, role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: userId, name, email, role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const user = await queryOne('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    let profile = null;
    if (user.role === 'seller') {
      profile = await queryOne('SELECT * FROM seller_profiles WHERE user_id = ?', [user.id]);
    }

    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone }, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await queryOne('SELECT id, name, email, phone, role FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    let profile = null;
    if (user.role === 'seller') {
      profile = await queryOne('SELECT * FROM seller_profiles WHERE user_id = ?', [user.id]);
    }
    res.json({ user, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
