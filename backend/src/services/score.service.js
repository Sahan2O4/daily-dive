// Checks a finished dive against the server's own copy of the answers,
// updates stats and streak, then announces the result with an event.
import * as results from '../repositories/result.repo.js';
import * as stats from '../repositories/stats.repo.js';
import { getDailySet } from './puzzle.service.js';
import { AppError } from '../utils/AppError.js';
import { today, addDays } from '../utils/day.js';
import { POINTS, PUZZLES_PER_DAY } from '../../../shared/gameData.js';
import { eventBus, EVENTS } from '../events/eventBus.js';

export async function submitDive(userId, { answers, spareCasts, junkWasted, neverMiss, envId, rodId }) {
  const day = today();
  if (await results.findForDay(userId, day)) throw new AppError(409, 'You already finished today\'s dive.');

  const set = await getDailySet(day);
  const correct = set.filter((p, i) => Number(answers[i]) === p.solution).length;
  const score = correct * POINTS.correct + Math.max(0, spareCasts | 0) * POINTS.perSpareCast;

  await results.create({ userId, day, score, correct, junkWasted: junkWasted | 0, neverMiss: !!neverMiss, envId, rodId });

  const s = await stats.get(userId);
  s.streak = s.last_day === addDays(day, -1) ? s.streak + 1 : 1;
  s.best_streak = Math.max(s.best_streak, s.streak);
  s.last_day = day;
  s.played += 1;
  s.puzzles += PUZZLES_PER_DAY;
  s.correct += correct;
  s.total_score += score;
  await stats.save(userId, s);

  const dive = { userId, day, score, correct, junkWasted: junkWasted | 0, neverMiss: !!neverMiss, stats: s };
  eventBus.emit(EVENTS.DIVE_SUBMITTED, dive);
  return dive;
}
