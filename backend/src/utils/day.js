// All days are UTC so every player shares the same daily puzzle set.
export const today = () => new Date().toISOString().slice(0, 10);

export function addDays(day, n) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
