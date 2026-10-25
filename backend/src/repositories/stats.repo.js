import { pool } from '../database/db.js';

export async function get(userId) {
  const [rows] = await pool.query('SELECT * FROM user_stats WHERE user_id = ?', [userId]);
  return rows[0];
}

export async function save(userId, s) {
  await pool.query(
    `UPDATE user_stats SET streak=?, best_streak=?, last_day=?, played=?, puzzles=?, correct=?, total_score=?
      WHERE user_id=?`,
    [s.streak, s.best_streak, s.last_day, s.played, s.puzzles, s.correct, s.total_score, userId]);
}
