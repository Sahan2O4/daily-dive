import { getLeaderboard } from '../services/leaderboard.service.js';

export const list = async (req, res) => {
  const mode = req.query.mode === 'all' ? 'all' : 'today';
  res.json({ mode, rows: await getLeaderboard(mode) });
};
