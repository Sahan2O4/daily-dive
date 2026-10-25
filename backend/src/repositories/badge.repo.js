import { pool } from '../database/db.js';

export async function listIds(userId) {
  const [rows] = await pool.query('SELECT badge_id FROM user_badges WHERE user_id = ?', [userId]);
  return rows.map((r) => r.badge_id);
}

export async function add(userId, badgeId, day) {
  await pool.query('INSERT IGNORE INTO user_badges (user_id, badge_id, earned_day) VALUES (?, ?, ?)', [userId, badgeId, day]);
}
