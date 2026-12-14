import { Router } from 'express';
import Trip from '../models/Trip.js';
import { getBalances, getSettlements } from '../utils/settle.js';

const router = Router();
const handle = (fn) => (req, res, next) => fn(req, res).catch(next);
const bad = (res, error) => res.status(400).json({ error });
const validateExpense = (body = {}) => {
  const { description: rawDescription, amount: rawAmount } = body || {};
  const description = String(rawDescription || '').trim();
  const amountCents = Math.round(Number(rawAmount) * 100);
  if (!description) return { error: 'Description is required' };
  if (!Number.isFinite(amountCents) || amountCents < 1) return { error: 'Amount must be more than 0' };
  return { description, amountCents };
};

// Trip plus the calculated balances and settle-up payments
const withTotals = (trip) => {
  const balances = getBalances(trip.members, trip.expenses, trip.payments);
  return { ...trip.toObject(), balances, settlements: getSettlements(balances) };
};

const findTrip = async (id) => Trip.findById(id);

router.get('/', handle(async (req, res) => {
  res.json(await Trip.find().select('name members').sort({ createdAt: -1 }));
}));

router.post('/', handle(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const members = [...new Set((req.body.members || []).map((m) => String(m).trim()).filter(Boolean))];
  if (!name) return bad(res, 'Trip name is required');
  if (members.length < 2) return bad(res, 'Add at least 2 different people');
  if (new Set(members.map((m) => m.toLowerCase())).size !== members.length) {
    return bad(res, 'Member names must be unique');
  }
  res.status(201).json(await Trip.create({ name, members }));
}));

router.get('/:id', handle(async (req, res) => {
  const trip = await findTrip(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  res.json(withTotals(trip));
}));

router.delete('/:id', handle(async (req, res) => {
  const trip = await Trip.findByIdAndDelete(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  res.status(204).end();
}));

router.post('/:id/expenses', handle(async (req, res) => {
  const trip = await findTrip(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });

  const expense = validateExpense(req.body);
  if (expense.error) return bad(res, expense.error);
  const { description, amountCents } = expense;
  const { paidBy, splitAmong } = req.body;

  if (!trip.members.includes(paidBy)) return bad(res, 'Payer must be a trip member');
  if (!Array.isArray(splitAmong) || !splitAmong.length || !splitAmong.every((m) => trip.members.includes(m))) {
    return bad(res, 'Choose who shared this expense');
  }

  trip.expenses.push({ description, amountCents, paidBy, splitAmong: [...new Set(splitAmong)] });
  await trip.save();
  res.status(201).json(withTotals(trip));
}));

router.patch('/:id/expenses/:expenseId', handle(async (req, res) => {
  const trip = await findTrip(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  const expense = trip.expenses.id(req.params.expenseId);
  if (!expense) return res.status(404).json({ error: 'Expense not found' });

  const fields = validateExpense(req.body);
  if (fields.error) return bad(res, fields.error);
  expense.description = fields.description;
  expense.amountCents = fields.amountCents;
  await trip.save();
  res.json(withTotals(trip));
}));

router.delete('/:id/expenses/:expenseId', handle(async (req, res) => {
  const trip = await findTrip(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  const expense = trip.expenses.id(req.params.expenseId);
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  expense.deleteOne();
  await trip.save();
  res.json(withTotals(trip));
}));

router.post('/:id/payments', handle(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });

  const { from, to } = req.body;
  const amountCents = Math.round(Number(req.body.amountCents));
  if (!trip.members.includes(from) || !trip.members.includes(to) || from === to) {
    return bad(res, 'Choose two different trip members');
  }
  if (!Number.isFinite(amountCents) || amountCents < 1) return bad(res, 'Amount must be more than 0');

  trip.payments.push({ from, to, amountCents });
  await trip.save();
  res.status(201).json(withTotals(trip));
}));

router.delete('/:id/payments/:paymentId', handle(async (req, res) => {
  const trip = await Trip.findById(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  const payment = trip.payments.id(req.params.paymentId);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  payment.deleteOne();
  await trip.save();
  res.json(withTotals(trip));
}));

export default router;
