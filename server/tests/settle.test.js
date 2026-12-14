import test from 'node:test';
import assert from 'node:assert';
import { splitEqually, getBalances, getSettlements } from '../utils/settle.js';

test('split keeps every cent', () => {
  const parts = splitEqually(1000, ['A', 'B', 'C']);
  assert.strictEqual(parts.reduce((s, p) => s + p.owes, 0), 1000);
});

test('splitEqually distributes leftover cents to the first people', () => {
  assert.deepStrictEqual(splitEqually(100, ['A', 'B', 'C']), [
    { name: 'A', owes: 34 },
    { name: 'B', owes: 33 },
    { name: 'C', owes: 33 },
  ]);
});

test('splitEqually gives the full amount to a single person', () => {
  assert.deepStrictEqual(splitEqually(100, ['A']), [
    { name: 'A', owes: 100 },
  ]);
});

test('balances add up to zero', () => {
  const b = getBalances(['A', 'B', 'C'], [
    { amountCents: 9000, paidBy: 'A', splitAmong: ['A', 'B', 'C'] },
    { amountCents: 3000, paidBy: 'B', splitAmong: ['B', 'C'] },
  ]);
  assert.strictEqual(Object.values(b).reduce((s, x) => s + x, 0), 0);
});

test('settle-up clears all debts with few payments', () => {
  const balances = { A: 6000, B: -1500, C: -4500 };
  const pays = getSettlements(balances);
  assert.deepStrictEqual(pays, [
    { from: 'C', to: 'A', amountCents: 4500 },
    { from: 'B', to: 'A', amountCents: 1500 },
  ]);
});

test('nobody owes anything when balanced', () => {
  assert.deepStrictEqual(getSettlements({ A: 0, B: 0 }), []);
});

test('a recorded payment clears the debt', () => {
  const b = getBalances(
    ['A', 'B'],
    [{ amountCents: 1000, paidBy: 'A', splitAmong: ['A', 'B'] }],
    [{ from: 'B', to: 'A', amountCents: 500 }]
  );
  assert.deepStrictEqual(b, { A: 0, B: 0 });
});

test('getBalances applies a recorded payment to an expense', () => {
  const b = getBalances(
    ['A', 'B', 'C'],
    [{ amountCents: 900, paidBy: 'A', splitAmong: ['A', 'B', 'C'] }],
    [{ from: 'C', to: 'A', amountCents: 100 }]
  );
  assert.deepStrictEqual(b, { A: 500, B: -300, C: -200 });
});
