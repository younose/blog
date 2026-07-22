const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

function makeToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
}

router.post('/register', async (req, res) => {
  if (process.env.ALLOW_REGISTER === 'false') {
    return res.status(403).json({ error: 'Pendaftaran dinonaktifkan' });
  }
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Lengkapi semua field' });
  if (password.length < 6) return res.status(400).json({ error: 'Password minimal 6 karakter' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id, name, email',
      [name.trim(), email.trim().toLowerCase(), hash]
    );
    const user = rows[0];
    res.json({ token: makeToken(user), user });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Email sudah terdaftar' });
    console.error(e);
    res.status(500).json({ error: 'Gagal mendaftar' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Isi email dan password' });
  try {
    const { rows } = await db.query('SELECT * FROM users WHERE email=$1', [
      email.trim().toLowerCase(),
    ]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }
    res.json({
      token: makeToken(user),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Gagal login' });
  }
});

module.exports = router;
