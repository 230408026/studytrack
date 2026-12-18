import jwt from 'jsonwebtoken';
import db from './db.js';
import { JWT_EXPIRES_IN, JWT_SECRET } from './config.js';
import { HttpError } from './errors.js';

export function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email };
}

export function signToken(user) {
  // Keep the payload minimal: the token only identifies the user by id.
  return jwt.sign({ sub: String(user.id) }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId)) {
    throw new HttpError(401, 'Invalid or expired token');
  }

  const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(userId);
  if (!user) {
    throw new HttpError(401, 'Invalid or expired token');
  }

  req.user = user;
  next();
}
