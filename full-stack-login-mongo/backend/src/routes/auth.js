const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();

function parseBcryptRounds() {
  const raw = Number.parseInt(process.env.BCRYPT_ROUNDS || '12', 10);
  if (!Number.isFinite(raw)) return 12;
  // Keep within a sensible range.
  return Math.min(14, Math.max(10, raw));
}

function validateCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return false;

  const u = username.trim();
  if (u.length < 3 || u.length > 50) return false;

  // Basic password policy.
  if (password.length < 8 || password.length > 72) return false;

  return true;
}

router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};

  if (!validateCredentials(username, password)) {
    return res.status(400).json({ ok: false, error: 'Invalid username or password' });
  }

  const usernameTrimmed = username.trim();
  const usernameLower = usernameTrimmed.toLowerCase();

  const existing = await User.findOne({ usernameLower }).select({ _id: 1 }).lean();
  if (existing) {
    return res.status(409).json({ ok: false, error: 'Username already exists' });
  }

  const rounds = parseBcryptRounds();
  const passwordHash = await bcrypt.hash(password, rounds);

  await User.create({
    username: usernameTrimmed,
    usernameLower,
    passwordHash
  });

  return res.status(201).json({ ok: true });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};

  if (!validateCredentials(username, password)) {
    return res.status(400).json({ ok: false, error: 'Invalid username or password' });
  }

  const usernameLower = username.trim().toLowerCase();

  const user = await User.findOne({ usernameLower }).select({ passwordHash: 1 }).lean();
  if (!user) {
    return res.status(401).json({ ok: false, error: 'Invalid username or password' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ ok: false, error: 'Invalid username or password' });
  }

  return res.json({ ok: true, message: 'Logged in' });
});

module.exports = router;
