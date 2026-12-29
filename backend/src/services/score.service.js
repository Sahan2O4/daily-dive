// Checks a finished dive against the server's own copy of the answers,
// updates stats and streak, then announces the result with an event.
import * as results from '../repositories/result.repo.js';
import * as stats from '../repositories/stats.repo.js';
import { getDailySet } from './puzzle.service.js';
import { getGear } from './gear.service.js';
import { AppError } from '../utils/AppError.js';
import { today, addDays } from '../utils/day.js';
import { POINTS, PUZZLES_PER_DAY, RODS, maxSpareCasts } from '../../../shared/gameData.js';
import { eventBus, EVENTS } from '../events/eventBus.js';

// The browser reports what happened, so everything in it could be made up. The server checks the
// answers, takes the rod and spot from its own database, and never accepts more spare casts than
// the rules make possible.
export async function submitDive(userId, { answers, spareCasts = 0, junkWasted = 0, neverMiss }) {
  const day = today();
  if (await results.findForDay(userId, day)) throw new AppError(409, 'You already finished today\'s dive.');

  const set = await getDailySet(day);
  const right = set.filter((p, i) => answers[i] === p.solution), correct = right.length;
  const { rodId, envId } = await getGear(userId);
  const rod = RODS.find((r) => r.id === rodId) || RODS[0];
  const spare = Math.min(spareCasts, right.reduce((sum, p) => sum + maxSpareCasts(p.solution, rod), 0));
  const noMiss = neverMiss === true && correct > 0;
  const score = correct * POINTS.correct + spare * POINTS.perSpareCast;

  const saved = await results.create({ userId, day, score, correct, junkWasted, neverMiss: noMiss, envId, rodId });
  if (!saved) throw new AppError(409, 'You already finished today\'s dive.');   // two submits at the same moment

  const s = await stats.get(userId);
  s.streak = s.last_day === addDays(day, -1) ? s.streak + 1 : 1;
  s.best_streak = Math.max(s.best_streak, s.streak);
  s.last_day = day;
  s.played += 1;
  s.puzzles += PUZZLES_PER_DAY;
  s.correct += correct;
  s.total_score += score;
  await stats.save(userId, s);

  const dive = { userId, day, score, correct, junkWasted, neverMiss: noMiss, stats: s };
  eventBus.emit(EVENTS.DIVE_SUBMITTED, dive);
  return dive;
}
