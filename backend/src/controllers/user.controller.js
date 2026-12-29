import { getProfile } from '../repositories/user.repo.js';
import { listIds } from '../repositories/badge.repo.js';
import { findForDay } from '../repositories/result.repo.js';
import { AppError } from '../utils/AppError.js';
import { today } from '../utils/day.js';

export async function me(req, res) {
  const p = await getProfile(req.user.id);
  if (!p) throw new AppError(401, 'Please log in again.');   // the account behind this token was deleted
  const day = today();
  const todaysResult = await findForDay(req.user.id, day);
  res.json({
    username: p.username,
    streak: p.streak, bestStreak: p.best_streak, played: p.played,
    puzzles: p.puzzles, correct: p.correct,
    accuracy: p.puzzles ? Math.round((100 * p.correct) / p.puzzles) : null,
    totalScore: p.total_score,
    lastDay: p.last_day,
    badges: await listIds(req.user.id),
    day,
    today: todaysResult ? { score: todaysResult.score, correct: todaysResult.correct } : null
  });
}