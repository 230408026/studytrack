import { Router } from 'express';
import bcrypt from 'bcrypt';
import db from '../db.js';
import { HttpError } from '../errors.js';
import { publicUser, requireAuth, signToken } from '../auth.js';
import { loginEmailKey, rateLimit, userKey } from '../rateLimit.js';
import { validateLogin, validateRegister } from '../validate.js';

const router = Router();
const BCRYPT_ROUNDS = 12;

// Used for unknown emails so login takes roughly the same time whether or not
// an account with that email exists.
const DUMMY_HASH = bcrypt.hashSync('studytrack-dummy-password', BCRYPT_ROUNDS);

const registerLimiter = rateLimit({
  scope: 'auth:register',
  max: 20,
  message: 'Too many registration attempts. Please try again later.',
});
const loginLimiter = rateLimit({
  scope: 'auth:login',
  max: 20,
  message: 'Too many login attempts. Please try again later.',
});
const loginAccountLimiter = rateLimit({
  scope: 'auth:login:account',
  max: 10,
  message: 'Too many login attempts for this account. Please try again later.',
  keyGenerator: loginEmailKey,
});
const meLimiter = rateLimit({ scope: 'auth:me', max: 120 });
const meAccountLimiter = rateLimit({
  scope: 'auth:me:account',
  max: 120,
  keyGenerator: userKey,
});

router.post('/register', registerLimiter, async (req, res) => {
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

router.post('/login', loginLimiter, loginAccountLimiter, async (req, res) => {
  const { email, password } = validateLogin(req.body);

  const row = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email);
  const passwordMatches = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !passwordMatches) {
    throw new HttpError(401, 'Invalid email or password');
  }

  res.json({ token: signToken(row), user: publicUser(row) });
});

router.get('/me', meLimiter, requireAuth, meAccountLimiter, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
