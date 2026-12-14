export async function api(path = '', method = 'GET', body) {
  const res = await fetch(`/api/trips${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Cannot reach the server');
  return data;
}

export const money = (cents) => `₹${(cents / 100).toFixed(2)}`;
