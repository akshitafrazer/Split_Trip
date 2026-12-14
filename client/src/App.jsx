import { useEffect, useState } from 'react';
import { api } from './api.js';
import Trip from './Trip.jsx';

export default function App() {
  const [trips, setTrips] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [name, setName] = useState('');
  const [people, setPeople] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => setTrips(await api());

  useEffect(() => {
    load().catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const createTrip = async (e) => {
    e.preventDefault();
    try {
      setError('');
      const trip = await api('', 'POST', { name, members: people.split(',') });
      setName('');
      setPeople('');
      await load();
      setOpenId(trip._id);
    } catch (err) {
      setError(err.message);
    }
  };

  if (openId) {
    return <Trip id={openId} onBack={() => { setOpenId(null); load(); }} />;
  }

  return (
    <main>
      <h1>Split-Trip</h1>
      <p>Log shared costs. We work out who pays whom, in the fewest payments.</p>
      {error && <p role="alert">{error}</p>}

      <form onSubmit={createTrip}>
        <input placeholder="Trip name, e.g. Goa" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="People, separated by commas" value={people} onChange={(e) => setPeople(e.target.value)} required />
        <button>Create trip</button>
      </form>

      {loading && <p>Loading trips…</p>}
      {!loading && !trips.length && <p>No trips yet. Create one above.</p>}
      <ul className="trips">
        {trips.map((t) => (
          <li key={t._id} onClick={() => setOpenId(t._id)}>
            <button className="link" onClick={() => setOpenId(t._id)}>{t.name}</button>
            <small>{t.members.join(', ')}</small>
          </li>
        ))}
      </ul>
    </main>
  );
}
