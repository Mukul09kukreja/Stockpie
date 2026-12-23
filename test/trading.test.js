const { test } = require('node:test');
const assert = require('node:assert/strict');
const { trade } = require('../server/services/trading');

const asset = { symbol: 'RELIANCE', name: 'Reliance Industries' };
const newUser = () => ({ cash: 100000000, realized: 0, holdings: [], trades: [] });

test('buy debits virtual cash in paise and records a holding lot', () => {
  const user = newUser();
  const order = trade(user, { id: 'order-0000000001', side: 'buy', symbol: 'RELIANCE', quantity: 10 }, asset, 2500.5);
  assert.equal(user.cash, 100000000 - 250050 * 10);
  assert.equal(user.holdings.length, 1);
  assert.equal(user.holdings[0].buyPrice, 2500.5);
  assert.equal(order.price, 2500.5);
});

test('buy is rejected when virtual cash is not enough', () => {
  const user = newUser();
  assert.throws(
    () => trade(user, { id: 'order-0000000002', side: 'buy', symbol: 'RELIANCE', quantity: 100000 }, asset, 2500),
    /Not enough virtual cash/
  );
  assert.equal(user.cash, 100000000);
  assert.equal(user.trades.length, 0);
});

test('sell uses FIFO and calculates realized gain from the oldest lots', () => {
  const user = newUser();
  trade(user, { id: 'order-0000000003', side: 'buy', symbol: 'RELIANCE', quantity: 10 }, asset, 100);
  trade(user, { id: 'order-0000000004', side: 'buy', symbol: 'RELIANCE', quantity: 10 }, asset, 200);
  const order = trade(user, { id: 'order-0000000005', side: 'sell', symbol: 'RELIANCE', quantity: 15 }, asset, 300);
  // 10 shares gain ₹200 each, 5 shares gain ₹100 each = ₹2,500 realized.
  assert.equal(order.realized, 2500);
  assert.equal(user.realized, 250000);
  assert.equal(user.holdings.length, 1);
  assert.equal(user.holdings[0].quantity, 5);
  assert.equal(user.holdings[0].buyPrice, 200);
});

test('sell is rejected when the user does not own enough shares', () => {
  const user = newUser();
  trade(user, { id: 'order-0000000006', side: 'buy', symbol: 'RELIANCE', quantity: 2 }, asset, 100);
  assert.throws(
    () => trade(user, { id: 'order-0000000007', side: 'sell', symbol: 'RELIANCE', quantity: 3 }, asset, 100),
    /do not own enough/
  );
});

test('retrying the same request ID does not execute the trade twice', () => {
  const user = newUser();
  const request = { id: 'order-0000000008', side: 'buy', symbol: 'RELIANCE', quantity: 5 };
  const first = trade(user, request, asset, 100);
  const cashAfterFirst = user.cash;
  const retry = trade(user, request, asset, 999); // even at a different price
  assert.equal(retry, first);
  assert.equal(user.cash, cashAfterFirst);
  assert.equal(user.trades.length, 1);
});

test('reusing a request ID for a different trade is rejected', () => {
  const user = newUser();
  trade(user, { id: 'order-0000000009', side: 'buy', symbol: 'RELIANCE', quantity: 5 }, asset, 100);
  assert.throws(
    () => trade(user, { id: 'order-0000000009', side: 'buy', symbol: 'RELIANCE', quantity: 6 }, asset, 100),
    /already used for another trade/
  );
});

test('legacy accounts without cash/realized fields are migrated, not NaN', () => {
  const user = { holdings: [], trades: [] };
  trade(user, { id: 'order-0000000010', side: 'buy', symbol: 'RELIANCE', quantity: 1 }, asset, 100);
  assert.equal(user.cash, 100000000 - 10000);
  assert.equal(user.realized, 0);
});

test('shares bought as TATAMOTORS can be sold as TMPV after the demerger', () => {
  const user = newUser();
  user.holdings.push({ symbol: 'TATAMOTORS', name: 'Tata Motors', quantity: 4, buyPrice: 900, boughtAt: new Date() });
  const order = trade(
    user,
    { id: 'order-0000000011', side: 'sell', symbol: 'TMPV', quantity: 4 },
    { symbol: 'TMPV', name: 'Tata Motors Passenger Vehicles' },
    1000
  );
  assert.equal(order.realized, 400);
  assert.equal(user.holdings.length, 0);
});
