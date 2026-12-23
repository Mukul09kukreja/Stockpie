const { test } = require('node:test');
const assert = require('node:assert/strict');
const calculatePortfolio = require('../server/services/portfolio');

const marketWith = quotes => ({ list: () => quotes });
const quote = (symbol, price) => ({
  symbol, name: symbol, price, changePct: 0, timestamp: new Date().toISOString(), stale: false
});

test('portfolio combines lots and totals cash plus holdings value', () => {
  const user = {
    username: 'demo', cash: 50000000, realized: 125000,
    holdings: [
      { symbol: 'RELIANCE', name: 'Reliance Industries', quantity: 10, buyPrice: 100 },
      { symbol: 'RELIANCE', name: 'Reliance Industries', quantity: 10, buyPrice: 200 }
    ],
    trades: []
  };
  const result = calculatePortfolio(user, marketWith([quote('RELIANCE', 300)]));
  assert.equal(result.positions.length, 1);
  assert.equal(result.positions[0].quantity, 20);
  assert.equal(result.positions[0].averageBuyPrice, 150);
  assert.equal(result.invested, 3000);
  assert.equal(result.value, 6000);
  assert.equal(result.gain, 3000);
  assert.equal(result.cash, 500000);
  assert.equal(result.total, 506000);
  assert.equal(result.realized, 1250);
});

test('missing quote makes value unavailable instead of guessing', () => {
  const user = {
    username: 'demo', cash: 100000000, realized: 0,
    holdings: [{ symbol: 'RELIANCE', name: 'Reliance Industries', quantity: 1, buyPrice: 100 }],
    trades: []
  };
  const result = calculatePortfolio(user, marketWith([quote('RELIANCE', null)]));
  assert.equal(result.value, null);
  assert.equal(result.total, null);
  assert.equal(result.positions[0].stale, true);
});

test('legacy TATAMOTORS holding is valued with the TMPV quote', () => {
  const user = {
    username: 'demo', cash: 0, realized: 0,
    holdings: [{ symbol: 'TATAMOTORS', name: 'Tata Motors', quantity: 2, buyPrice: 900 }],
    trades: []
  };
  const result = calculatePortfolio(user, marketWith([quote('TMPV', 1000)]));
  assert.equal(result.positions[0].symbol, 'TMPV');
  assert.equal(result.value, 2000);
});

test('legacy account without cash field does not produce NaN', () => {
  const user = { username: 'old', holdings: [], trades: [] };
  const result = calculatePortfolio(user, marketWith([]));
  assert.equal(result.cash, 1000000);
  assert.equal(result.total, 1000000);
  assert.equal(result.realized, 0);
});

test('trade history is capped at the latest 50, newest first', () => {
  const trades = Array.from({ length: 60 }, (_, i) => ({ id: `t${i}`, side: 'buy', symbol: 'TCS', quantity: 1, price: 1, realized: 0, date: new Date() }));
  const user = { username: 'demo', cash: 0, realized: 0, holdings: [], trades };
  const result = calculatePortfolio(user, marketWith([]));
  assert.equal(result.tradeCount, 60);
  assert.equal(result.trades.length, 50);
  assert.equal(result.trades[0].id, 't59');
});
