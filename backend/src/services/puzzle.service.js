// Gets today's puzzles (PUZZLES_PER_DAY of them): from the cache table if present, otherwise from the Fish Game API.
import * as puzzles from '../repositories/puzzle.repo.js';
import { fetchPuzzle } from '../integrations/fishApi.client.js';
import { PUZZLES_PER_DAY } from '../../../shared/gameData.js';

export async function getDailySet(day) {
  let rows = await puzzles.listForDay(day);
  if (rows.length < PUZZLES_PER_DAY) {
    for (let i = rows.length; i < PUZZLES_PER_DAY; i++) await puzzles.save(day, i, await fetchPuzzle(day, i));
    rows = await puzzles.listForDay(day);
  }
  return rows.slice(0, PUZZLES_PER_DAY).map((r) => ({ index: r.idx, id: `${day}-${r.idx + 1}`, imageUrl: r.image_url, solution: r.solution }));
}
