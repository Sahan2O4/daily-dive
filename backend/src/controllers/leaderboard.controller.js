import { getLeaderboard } from '../services/leaderboard.service.js';

export const list = async (req, res) => res.json({ mode: req.query.mode || 'today', rows: await getLeaderboard(req.query.mode) });
