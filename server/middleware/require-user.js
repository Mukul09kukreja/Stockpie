// Load the account before allowing access to portfolio routes.
// Scoped to /api/portfolio only, so unknown API routes still return 404
// (instead of a misleading 401) for signed-out visitors.
const User = require('../models/user');

const STARTING_CASH_PAISE = 100000000; // ₹10,00,000

module.exports = function (app) {
  app.use('/api/portfolio', async (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Sign in to view your portfolio.' });
    req.user = await User.findById(req.session.userId);
    if (!req.user) return res.status(401).json({ error: 'Sign in again.' });

    // Migrate accounts created before cash/realized/trades existed.
    // Schema defaults only apply to new documents, so without this an old
    // account would calculate NaN portfolio values forever.
    let migrated = false;
    if (!Number.isFinite(req.user.cash)) { req.user.cash = STARTING_CASH_PAISE; migrated = true; }
    if (!Number.isFinite(req.user.realized)) { req.user.realized = 0; migrated = true; }
    if (!Array.isArray(req.user.holdings)) { req.user.holdings = []; migrated = true; }
    if (!Array.isArray(req.user.trades)) { req.user.trades = []; migrated = true; }
    if (migrated) await req.user.save();

    next();
  });
};
