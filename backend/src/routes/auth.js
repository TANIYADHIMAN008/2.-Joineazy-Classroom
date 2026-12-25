const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { auth } = require('../middleware');

const sign = (u) => jwt.sign({ id: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const home = (u) => (u.role === 'professor' ? '/professor' : '/student');
const sendAuth = (res, u, code = 200) => res.status(code).json({ token: sign(u), user: pub(u), redirect: home(u) });

router.post('/register', async (req, res) => {
  const { name, email, password, role = 'student', adminCode } = req.body;
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6)
    return res.status(400).json({ error: 'Name, a valid email and a password of 6+ characters are required' });
  if (!['student', 'professor'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (role === 'professor' && adminCode !== process.env.ADMIN_SIGNUP_CODE)
    return res.status(403).json({ error: 'Invalid professor access code' });
  const exists = await query('SELECT 1 FROM users WHERE email=$1', [email.toLowerCase()]);
  if (exists.rowCount) return res.status(409).json({ error: 'Email already registered' });
  const { rows } = await query(
    'INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING *',
    [name.trim(), email.toLowerCase(), await bcrypt.hash(password, 10), role]);
  sendAuth(res, rows[0], 201);
});

router.post('/login', async (req, res) => {
  const { email = '', password = '' } = req.body;
  const { rows } = await query('SELECT * FROM users WHERE email=$1', [email.toLowerCase()]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  sendAuth(res, rows[0]);
});

router.get('/me', auth, async (req, res) => {
  const { rows } = await query('SELECT * FROM users WHERE id=$1', [req.user.id]);
  if (!rows[0]) return res.status(401).json({ error: 'User not found' });
  res.json({ user: pub(rows[0]), redirect: home(rows[0]) });
});

module.exports = router;
