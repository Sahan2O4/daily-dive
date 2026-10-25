import { submitDive } from '../services/score.service.js';
import { awardFor } from '../services/badge.service.js';
import { RODS } from '../../../shared/gameData.js';

export async function submit(req, res) {
  const dive = await submitDive(req.user.id, req.body);
  const badges = await awardFor(dive);
  // Rods unlock the moment the badge that guards them is freshly earned.
  const newRods = RODS.filter((r) => badges.some((b) => b.id === r.badge));
  res.status(201).json({
    score: dive.score,
    correct: dive.correct,
    streak: dive.stats.streak,
    newBadges: badges,
    newRods
  });
}
