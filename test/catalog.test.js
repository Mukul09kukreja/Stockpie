const { test } = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../server/data/stocks');
const Market = require('../server/services/market');

test('stock catalog has unique symbols and no delisted tickers', () => {
  const symbols = catalog.map(asset => asset.symbol);
  assert.equal(new Set(symbols).size, symbols.length);
  assert.ok(!symbols.includes('TATAMOTORS'), 'TATAMOTORS was replaced by TMPV/TMCV in the 2025 demerger');
  assert.ok(symbols.includes('TMPV'));
  assert.ok(symbols.includes('TMCV'));
  for (const asset of catalog) {
    assert.match(asset.symbol, /^[A-Z0-9&.-]+$/);
    assert.ok(asset.name.length > 2);
    assert.equal(asset.exchange, 'NSE');
  }
});

test('renamed tickers resolve to their current symbol', () => {
  assert.equal(catalog.resolveSymbol('TATAMOTORS'), 'TMPV');
  assert.equal(catalog.resolveSymbol('RELIANCE'), 'RELIANCE');
});

test('market starts with no prices and marks every quote stale', () => {
  const market = new Market({});
  const assets = market.list();
  assert.equal(assets.length, catalog.length);
  assert.ok(assets.every(asset => asset.price === null && asset.stale === true));
  assert.equal(market.payload().assets.length, catalog.length);
});

test('fresh quote is not stale; old quote is', () => {
  const market = new Market({});
  market.quotes.set('RELIANCE', {
    price: 2500, changePct: 1.2, timestamp: new Date().toISOString(), updatedAt: Date.now()
  });
  market.quotes.set('TCS', {
    price: 4000, changePct: -0.5,
    timestamp: new Date(Date.now() - 60 * 60000).toISOString(), updatedAt: Date.now()
  });
  const assets = Object.fromEntries(market.list().map(a => [a.symbol, a]));
  assert.equal(assets.RELIANCE.stale, false);
  assert.equal(assets.TCS.stale, true);
});
