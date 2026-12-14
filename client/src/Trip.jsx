import { useEffect, useState } from 'react';
import { api, money } from './api.js';

export default function Trip({ id, onBack }) {
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ description: '', amount: '', paidBy: '', splitAmong: [] });

  useEffect(() => {
    api(`/${id}`)
      .then((t) => {
        setTrip(t);
        setForm((f) => ({ ...f, paidBy: t.members[0], splitAmong: t.members }));
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const run = async (action) => {
    try {
      setError('');
      setTrip(await action());
    } catch (e) {
      setError(e.message);
    }
  };

  const addExpense = (e) => {
    e.preventDefault();
    run(async () => {
      const updated = await api(`/${id}/expenses`, 'POST', form);
      setForm({ ...form, description: '', amount: '' });
      return updated;
    });
  };

  const toggle = (m) =>
    setForm({
      ...form,
      splitAmong: form.splitAmong.includes(m) ? form.splitAmong.filter((x) => x !== m) : [...form.splitAmong, m],
    });

  const deleteTrip = async () => {
    if (!window.confirm('Delete this trip and all its expenses?')) return;
    try {
      await api(`/${id}`, 'DELETE');
      onBack();
    } catch (e) {
      setError(e.message);
    }
  };

  if (!trip) return <main><button className="ghost" onClick={onBack}>Back</button>{error ? <p role="alert">{error}</p> : <p>Loading trip…</p>}</main>;

  const total = trip.expenses.reduce((s, e) => s + e.amountCents, 0);

  return (
    <main>
      <button className="ghost" onClick={onBack}>Back to trips</button>
      <h1>{trip.name}</h1>
      <p className="total">Total spent: {money(total)}</p>
      {error && <p role="alert">{error}</p>}

      <h2>Add expense</h2>
      <form onSubmit={addExpense}>
        <input placeholder="What was it for?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <input type="number" min="0.01" step="0.01" placeholder="Amount in ₹" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        <select aria-label="Paid by" value={form.paidBy} onChange={(e) => setForm({ ...form, paidBy: e.target.value })}>
          {trip.members.map((m) => <option key={m}>{m}</option>)}
        </select>
        <fieldset>
          <legend>Shared by</legend>
          {trip.members.map((m) => (
            <label key={m}><input type="checkbox" checked={form.splitAmong.includes(m)} onChange={() => toggle(m)} /> {m}</label>
          ))}
        </fieldset>
        <button>Add expense</button>
      </form>

      <h2>Payment checklist</h2>
      {!trip.settlements.length && !trip.payments.length && <p>Everyone is settled up.</p>}
      <ul className="tickets">
        {trip.settlements.map((s, i) => (
          <li key={i}>
            <label>
              <input type="checkbox" checked={false}
                onChange={() => run(() => api(`/${id}/payments`, 'POST', s))} />
              {' '}<strong>{s.from}</strong> pays <strong>{s.to}</strong> {money(s.amountCents)}
            </label>
          </li>
        ))}
        {trip.payments.map((p) => (
          <li key={p._id} className="paid">
            <label>
              <input type="checkbox" checked
                onChange={() => run(() => api(`/${id}/payments/${p._id}`, 'DELETE'))} />
              {' '}{p.from} paid {p.to} {money(p.amountCents)}
            </label>
          </li>
        ))}
      </ul>

      <h2>Balances</h2>
      <ul className="balances">
        {Object.entries(trip.balances).map(([name, c]) => (
          <li key={name} className={c < 0 ? 'owes' : 'owed'}>{name}: {c < 0 ? `owes ${money(-c)}` : c > 0 ? `is owed ${money(c)}` : 'settled'}</li>
        ))}
      </ul>

      <h2>Expenses</h2>
      {!trip.expenses.length && <p>No expenses yet. Add the first one above.</p>}
      <ul className="expenses">
        {trip.expenses.map((e) => (
          <li key={e._id}>
            {e.description}: {money(e.amountCents)}, paid by {e.paidBy}, shared by {e.splitAmong.join(', ')}
            <button className="ghost" onClick={() => run(() => api(`/${id}/expenses/${e._id}`, 'DELETE'))}>Delete</button>
          </li>
        ))}
      </ul>

      <button className="ghost danger" onClick={deleteTrip}>Delete trip</button>
    </main>
  );
}
