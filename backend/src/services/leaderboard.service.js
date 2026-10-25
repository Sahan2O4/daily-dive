import * as results from '../repositories/result.repo.js';
import { today } from '../utils/day.js';

export function getLeaderboard(mode) {
  return mode === 'all' ? results.leaderboardAllTime() : results.leaderboardForDay(today());
}
