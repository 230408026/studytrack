import { Router } from 'express';
import bcrypt from 'bcrypt';
import db from '../db.js';
import { HttpError } from '../errors.js';
import { publicUser, requireAuth, signToken } from '../auth.js';
import { validateLogin, validateRegister } from '../validate.js';

const router = Router();
const BCRYPT_ROUNDS = 10;

router.post('/register', async (req, res) => {
  const { name, email, password } = validateRegister(req.body);

  const existing = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email);
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let info;
  try {
    info = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);
  } catch (err) {
    if (String(err?.code || '').startsWith('SQLITE_CONSTRAINT')) {
      throw new HttpError(409, 'An account with this email already exists');
    }
    throw err;
  }

  const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const row = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email);
  const ok = row ? await bcrypt.compare(password, row.password_hash) : false;
  if (!ok) {
    throw new HttpError(401, 'Invalid email or password');
  }

  res.json({ token: signToken(row), user: publicUser(row) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
