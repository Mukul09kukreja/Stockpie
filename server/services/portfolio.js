// Combine purchase lots and calculate portfolio totals without changing stored records.
const catalog = require('../data/stocks');

module.exports = function calculatePortfolio(user, market) {
  const prices = new Map(market.list().map(asset => [asset.symbol, asset]));
  const holdings = new Map();
  for (const lot of user.holdings || []) {
    // Holdings bought under a renamed ticker use the current quote.
    const symbol = catalog.resolveSymbol(lot.symbol);
    const quote = prices.get(symbol);
    const row = holdings.get(symbol) || {
      symbol, name: quote?.name || lot.name, quantity: 0, cost: 0,
      price: quote?.price ?? null,
      stale: !quote || quote.price === null || quote.stale,
      timestamp: quote?.timestamp ?? null
    };
    row.quantity += lot.quantity;
    row.cost += lot.quantity * lot.buyPrice;
    holdings.set(symbol, row);
  }
  const positions = [...holdings.values()].map(row => ({
    ...row,
    averageBuyPrice: row.cost / row.quantity,
    value: row.price === null ? null : row.price * row.quantity,
    gain: row.price === null ? null : row.price * row.quantity - row.cost
  }));
  const invested = positions.reduce((sum, position) => sum + position.cost, 0);
  const complete = positions.every(position => position.value !== null);
  const value = complete ? positions.reduce((sum, position) => sum + position.value, 0) : null;
  const cashPaise = Number.isFinite(user.cash) ? user.cash : 100000000;
  const realizedPaise = Number.isFinite(user.realized) ? user.realized : 0;
  const trades = user.trades || [];
  return {
    username: user.username,
    cash: cashPaise / 100,
    realized: realizedPaise / 100,
    invested, value,
    total: value === null ? null : value + cashPaise / 100,
    gain: value === null ? null : value - invested,
    positions,
    tradeCount: trades.length,
    trades: trades.slice(-50).reverse()
  };
};
