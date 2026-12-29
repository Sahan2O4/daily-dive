import { pool, isDuplicate } from '../database/db.js';

export async function findByUsername(username) {
  const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
  return rows[0] || null;
}

export async function findByGoogleId(googleId) {
  const [rows] = await pool.query('SELECT * FROM users WHERE google_id = ?', [googleId]);
  return rows[0] || null;
}

/** All three rows or none. Returns null if the username was taken in the meantime. */
export async function create(username, passwordHash, googleId = null) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query('INSERT INTO users (username, password_hash, google_id) VALUES (?, ?, ?)', [username, passwordHash, googleId]);
    await conn.query('INSERT INTO user_stats (user_id) VALUES (?)', [r.insertId]);
    await conn.query('INSERT INTO user_gear (user_id) VALUES (?)', [r.insertId]);
    await conn.commit();
    return r.insertId;
  } catch (err) {
    await conn.rollback();
    if (isDuplicate(err)) return null;
    throw err;
  } finally {
    conn.release();
  }
}

export async function getProfile(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.username, s.*, g.rod_id, g.env_id
       FROM users u JOIN user_stats s ON s.user_id = u.id JOIN user_gear g ON g.user_id = u.id
      WHERE u.id = ?`, [userId]);
  return rows[0] || null;
}
