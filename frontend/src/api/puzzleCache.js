/* ---------- api/puzzleCache.js ----------
   The old prototype's world.js called `await FishApiClient.getPuzzle(DAY,i)`
   synchronously-per-puzzle whenever it needed one. The real backend returns
   ALL of today's puzzles in a single call (GET /puzzles/today), cached
   server-side so every player gets the same set. This module fetches that
   list once and then answers getPuzzle(day,i) the same way the old mock did,
   so the ported world.js code barely had to change. */

import { gameApi } from './gameApi.js';

let cache = null; // { day, puzzles: [{id, solution?}, ...] }
let pending = null;

async function ensureToday() {
  if (pending) return pending;
  pending = gameApi.todaysPuzzles().then((data) => {
    cache = data; // { day, puzzles: [...] }
    pending = null;
    return data;
  });
  return pending;
}

export async function getPuzzle(day, index) {
  if (!cache || cache.day !== day) {
    await ensureToday();
  }
  const p = cache.puzzles[index];
  if (!p) throw new Error('No puzzle for index ' + index);
  return p; // { id, image?, solution? } — solution is NOT trusted client-side for scoring
}

export function invalidatePuzzleCache() {
  cache = null;
  pending = null;
}
