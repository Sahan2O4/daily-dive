// Listens for finished dives and awards badges. Score code knows nothing about badges.
import * as badges from '../repositories/badge.repo.js';
import { BADGES } from '../../../shared/gameData.js';
import { eventBus, EVENTS } from '../events/eventBus.js';

const RULES = {
  first: (s) => s.played >= 1,
  sharp: (s, d) => d.correct === 5,
  clean: (s, d) => d.junkWasted === 0,
  never: (s, d) => d.neverMiss,
  roll:  (s) => s.best_streak >= 3,
  week:  (s) => s.best_streak >= 7,
  cent:  (s) => s.total_score >= 500
};

export async function awardFor(dive) {
  const owned = new Set(await badges.listIds(dive.userId));
  const fresh = BADGES.filter((b) => !owned.has(b.id) && RULES[b.id](dive.stats, dive));
  for (const b of fresh) {
    await badges.add(dive.userId, b.id, dive.day);
    eventBus.emit(EVENTS.BADGE_EARNED, { userId: dive.userId, badge: b.id });
  }
  return fresh;
}
