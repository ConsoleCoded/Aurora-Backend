// File: routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../services/db');

// Signup route
router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Missing fields" });

  const hash = await bcrypt.hash(password, 10);
  try {
    db.prepare('INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)').run(name, email, hash, 'user');
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ message: 'Email already exists' });
  }
});

// Login route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET || 'dev',
    { expiresIn: '12h' }
  );

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

// Get current user
router.get('/me', (req, res) => {
  const auth = req.headers.authorization?.split(' ')[1];
  if (!auth) return res.status(401).end();

  try {
    const p = jwt.verify(auth, process.env.JWT_SECRET || 'dev');
    const user = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(p.id);
    res.json({ user });
  } catch (e) {
    res.status(401).end();
  }
});

module.exports = router;
