import { pool } from '../database/db.js';

export async function get(userId) {
  const [rows] = await pool.query('SELECT rod_id, env_id FROM user_gear WHERE user_id = ?', [userId]);
  return rows[0];
}

export async function update(userId, { rodId, envId }) {
  await pool.query('UPDATE user_gear SET rod_id = COALESCE(?, rod_id), env_id = COALESCE(?, env_id) WHERE user_id = ?',
    [rodId ?? null, envId ?? null, userId]);
}
