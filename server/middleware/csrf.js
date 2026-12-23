// Reject state-changing requests without the session CSRF token.
const crypto = require('node:crypto');

function tokensMatch(expected, given) {
  if (typeof expected !== 'string' || typeof given !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = function (app) {
  app.use('/api', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !tokensMatch(req.session.csrf, req.get('X-CSRF-Token'))) {
      return res.status(403).json({ error: 'Refresh the page and try again.' });
    }
    next();
  });
};
