// POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
const router = require('../asyncRouter')();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const publicUser = (u) => ({
  user_id: u.user_id, first_name: u.first_name, last_name: u.last_name,
  email: u.email, role: u.role, loyalty_points: u.loyalty_points,
});
const signToken = (u) => jwt.sign({ user_id: u.user_id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { first_name, last_name, email, password, phone } = req.body;
  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({ error: 'First name, last name, email and password are required' });
  }
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  const [exists] = await db.query('SELECT user_id FROM users WHERE email = ?', [email]);
  if (exists.length) return res.status(409).json({ error: 'An account with this email already exists' });

  const hash = await bcrypt.hash(password, 10);
  const [result] = await db.query(
    'INSERT INTO users (first_name, last_name, email, password_hash, phone) VALUES (?, ?, ?, ?, ?)',
    [first_name.trim(), last_name.trim(), email.trim().toLowerCase(), hash, phone || null]
  );
  const [[user]] = await db.query('SELECT * FROM users WHERE user_id = ?', [result.insertId]);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const [[user]] = await db.query('SELECT * FROM users WHERE email = ?', [String(email || '').trim().toLowerCase()]);
  if (!user || !(await bcrypt.compare(password || '', user.password_hash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const [[user]] = await db.query('SELECT * FROM users WHERE user_id = ?', [req.user.user_id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(publicUser(user));
});

module.exports = router;
