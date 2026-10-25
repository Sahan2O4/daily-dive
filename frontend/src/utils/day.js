/* ---------- utils/day.js : "today" for the game, with a debug day-jump ----------
   The backend owns the real daily puzzle set, but the prototype's debug
   day-offset feature (jump a day to test streaks/badges without waiting)
   is still handy during development, so it's kept client-side here.
   dayOffset is persisted in localStorage the same way the prototype did. */

const mem = {};
const store = {
  get(k) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? mem[k] ?? null : v;
    } catch (e) {
      return mem[k] ?? null;
    }
  },
  set(k, v) {
    mem[k] = v;
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
};

export function dayKey(off) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + off);
  return d.toISOString().slice(0, 10);
}

export function realToday() {
  return dayKey(0);
}

export let dayOffset = parseInt(store.get('dd_offset') || '0', 10) || 0;

export function addDays(n) {
  dayOffset += n;
  store.set('dd_offset', String(dayOffset));
  return (DAY = dayKey(dayOffset));
}

export let DAY = dayKey(dayOffset);

// fish get gradually faster through the day; puzzle 5 is still slow
export const SPEED_MUL = [0.3, 0.38, 0.46, 0.54, 0.62];
