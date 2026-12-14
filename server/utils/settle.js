// All money is in whole cents (integers) so there are no floating point errors.

// Split an amount equally. Leftover cents go to the first people in the list.
export function splitEqually(amountCents, people) {
  const base = Math.floor(amountCents / people.length);
  const extra = amountCents - base * people.length;
  return people.map((name, i) => ({ name, owes: base + (i < extra ? 1 : 0) }));
}

// Balance per member: positive = is owed money, negative = owes money.
export function getBalances(members, expenses, payments = []) {
  const balances = Object.fromEntries(members.map((m) => [m, 0]));
  for (const e of expenses) {
    balances[e.paidBy] += e.amountCents;
    for (const { name, owes } of splitEqually(e.amountCents, e.splitAmong)) {
      balances[name] -= owes;
    }
  }
  // A recorded payment from A to B cancels part of A's debt
  for (const p of payments) {
    balances[p.from] += p.amountCents;
    balances[p.to] -= p.amountCents;
  }
  return balances;
}

// Greedy settle-up: repeatedly make the biggest debtor pay the biggest creditor.
// Every payment clears at least one person, so there are at most (people - 1) payments.
export function getSettlements(balances) {
  const creditors = [];
  const debtors = [];
  for (const [name, amount] of Object.entries(balances)) {
    if (amount > 0) creditors.push({ name, amount });
    if (amount < 0) debtors.push({ name, amount: -amount });
  }
  const payments = [];
  while (creditors.length && debtors.length) {
    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);
    const c = creditors[0];
    const d = debtors[0];
    const pay = Math.min(c.amount, d.amount);
    payments.push({ from: d.name, to: c.name, amountCents: pay });
    c.amount -= pay;
    d.amount -= pay;
    if (c.amount === 0) creditors.shift();
    if (d.amount === 0) debtors.shift();
  }
  return payments;
}
