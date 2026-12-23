// Limit repeated failed authentication attempts.
//
// Two buckets, both per minute:
// - per IP + username: 10 failures. Keying by username too means students
//   sharing one campus Wi-Fi IP do not lock each other out.
// - per IP overall: 100 failures, to still slow down credential stuffing
//   that rotates usernames from a single address.
// Successful sign-ins/sign-ups are refunded, so normal use never counts.
module.exports = function (app) {
  const attempts = new Map();
  const cleanup = setInterval(() => {
    for (const [key, attempt] of attempts) if (attempt.until < Date.now()) attempts.delete(key);
  }, 60000);
  cleanup.unref();

  const bucket = key => {
    const attempt = attempts.get(key);
    if (attempt && attempt.until > Date.now()) return attempt;
    const fresh = { count: 0, until: Date.now() + 60000 };
    attempts.set(key, fresh);
    return fresh;
  };

  app.use(['/api/signup', '/api/signin'], (req, res, next) => {
    if (req.method !== 'POST') return next();
    const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const perUser = bucket(`${req.ip}|${username}`);
    const perIp = bucket(req.ip);
    perUser.count += 1;
    perIp.count += 1;

    if (perUser.count > 10 || perIp.count > 100) {
      const retryAfter = Math.ceil((Math.max(perUser.until, perIp.until) - Date.now()) / 1000);
      return res.set('Retry-After', String(retryAfter)).status(429)
        .json({ error: 'Too many attempts. Try again in a minute.' });
    }

    // Refund the attempt when it succeeds; only failures stay counted.
    res.on('finish', () => {
      if (res.statusCode < 400) { perUser.count -= 1; perIp.count -= 1; }
    });
    next();
  });
};
