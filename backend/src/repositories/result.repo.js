import { pool, isDuplicate } from '../database/db.js';

export async function findForDay(userId, day) {
  const [rows] = await pool.query('SELECT * FROM daily_results WHERE user_id = ? AND day = ?', [userId, day]);
  return rows[0] || null;
}

/** Returns false if this player already has a result for that day (the database allows only one). */
export async function create(r) {
  try {
    await pool.query(
    `INSERT INTO daily_results (user_id, day, score, correct, junk_wasted, never_miss, env_id, rod_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [r.userId, r.day, r.score, r.correct, r.junkWasted, r.neverMiss, r.envId, r.rodId]);
    return true;
  } catch (err) {
    if (isDuplicate(err)) return false;
    throw err;
  }
}

export async function leaderboardForDay(day, limit = 20) {
  const [rows] = await pool.query(
    `SELECT u.username, r.score FROM daily_results r JOIN users u ON u.id = r.user_id
      WHERE r.day = ? ORDER BY r.score DESC LIMIT ?`, [day, limit]);
  return rows;
}

export async function leaderboardAllTime(limit = 20) {
  const [rows] = await pool.query(
    `SELECT u.username, s.total_score AS score FROM user_stats s JOIN users u ON u.id = s.user_id
      ORDER BY s.total_score DESC LIMIT ?`, [limit]);
  return rows;
}
