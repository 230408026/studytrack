// Small in-memory fixed-window rate limiter for a single local server.
// Each limiter instance has its own counter map; keys include a scope, a caller
// identity (client IP by default, or an account via keyGenerator) and (by
// default) the HTTP method so different APIs do not share one bucket. Counters
// reset when the process restarts.
export function ipKey(req) {
  return `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`;
}

export function userKey(req) {
  return req.user ? `user:${req.user.id}` : null;
}

export function loginEmailKey(req) {
  const raw = req.body?.email;
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 120) return null;
  return `email:${email}`;
}

export function rateLimit({
  scope = 'api',
  windowMs = 10 * 60 * 1000,
  max = 120,
  message = 'Too many requests. Please try again later.',
  perMethod = true,
  keyGenerator = ipKey,
} = {}) {
  const hits = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();

    // Drop expired entries now and then so the map does not grow forever.
    if (hits.size > 1000) {
      for (const [key, entry] of hits) {
        if (entry.resetAt <= now) hits.delete(key);
      }
    }

    const identity = keyGenerator(req);
    if (!identity) return next();

    const key = perMethod ? `${scope}:${identity}:${req.method}` : `${scope}:${identity}`;

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: message });
    }

    return next();
  };
}
