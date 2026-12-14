// Model reads are stubbed in route tests, so MongoDB is not needed.
import test from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../app.js';
import Trip from '../models/Trip.js';

const mockTripWithExpense = () => {
  const expense = {
    _id: 'expense-1',
    description: 'Old expense',
    amountCents: 1000,
    paidBy: 'A',
    splitAmong: ['A', 'B'],
  };
  const expenses = [expense];
  expenses.id = (id) => expenses.find((item) => item._id === id) || null;
  const state = { saves: 0 };
  const trip = {
    _id: 'trip-1',
    members: ['A', 'B'],
    expenses,
    payments: [],
    async save() { state.saves += 1; },
    toObject() {
      return {
        _id: this._id,
        members: this.members,
        expenses: this.expenses,
        payments: this.payments,
      };
    },
  };
  return { trip, expense, state };
};

test('trip needs a name', async () => {
  const res = await request(app).post('/api/trips').send({ members: ['A', 'B'] });
  assert.strictEqual(res.status, 400);
});

test('trip needs at least 2 different people', async () => {
  const res = await request(app).post('/api/trips').send({ name: 'Goa', members: ['A', 'A'] });
  assert.strictEqual(res.status, 400);
});

test('invalid trip id is rejected', async () => {
  const res = await request(app).get('/api/trips/abc');
  assert.strictEqual(res.status, 400);
});

test('expense can be updated and returns recalculated totals', async (t) => {
  const fixture = mockTripWithExpense();
  t.mock.method(Trip, 'findById', async () => fixture.trip);

  const res = await request(app)
    .patch('/api/trips/trip-1/expenses/expense-1')
    .send({
      description: '  New expense  ',
      amount: 12.34,
      paidBy: 'B',
      splitAmong: ['B'],
    });

  assert.strictEqual(res.status, 200);
  assert.strictEqual(fixture.expense.description, 'New expense');
  assert.strictEqual(fixture.expense.amountCents, 1234);
  assert.strictEqual(fixture.expense.paidBy, 'A');
  assert.deepStrictEqual(fixture.expense.splitAmong, ['A', 'B']);
  assert.strictEqual(fixture.state.saves, 1);
  assert.deepStrictEqual(res.body.balances, { A: 617, B: -617 });
  assert.deepStrictEqual(res.body.settlements, [
    { from: 'B', to: 'A', amountCents: 617 },
  ]);
});

test('expense update uses the same description and amount validation', async (t) => {
  const fixture = mockTripWithExpense();
  t.mock.method(Trip, 'findById', async () => fixture.trip);

  for (const [body, message] of [
    [{ description: '   ', amount: 5 }, 'Description is required'],
    [{ description: 'New expense', amount: 0 }, 'Amount must be more than 0'],
    [{ description: 'New expense', amount: 0.001 }, 'Amount must be more than 0'],
  ]) {
    const res = await request(app)
      .patch('/api/trips/trip-1/expenses/expense-1')
      .send(body);
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.error, message);
  }

  assert.strictEqual(fixture.expense.description, 'Old expense');
  assert.strictEqual(fixture.expense.amountCents, 1000);
  assert.strictEqual(fixture.state.saves, 0);
});

test('expense update returns 404 for an unknown expense', async (t) => {
  const fixture = mockTripWithExpense();
  t.mock.method(Trip, 'findById', async () => fixture.trip);

  const res = await request(app)
    .patch('/api/trips/trip-1/expenses/missing')
    .send({ description: 'New expense', amount: 5 });

  assert.strictEqual(res.status, 404);
  assert.deepStrictEqual(res.body, { error: 'Expense not found' });
});

test('expense update returns 404 when the trip does not exist', async (t) => {
  t.mock.method(Trip, 'findById', async () => null);

  const res = await request(app)
    .patch('/api/trips/missing/expenses/expense-1')
    .send({ description: 'New expense', amount: 5 });

  assert.strictEqual(res.status, 404);
  assert.deepStrictEqual(res.body, { error: 'Trip not found' });
});
