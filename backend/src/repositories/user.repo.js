import { pool } from '../database/db.js';

export async function findByUsername(username) {
  const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
  return rows[0] || null;
}

export async function create(username, passwordHash) {
  const [r] = await pool.query('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, passwordHash]);
  await pool.query('INSERT INTO user_stats (user_id) VALUES (?)', [r.insertId]);
  await pool.query('INSERT INTO user_gear (user_id) VALUES (?)', [r.insertId]);
  return r.insertId;
}

export async function getProfile(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.username, s.*, g.rod_id, g.env_id
       FROM users u JOIN user_stats s ON s.user_id = u.id JOIN user_gear g ON g.user_id = u.id
      WHERE u.id = ?`, [userId]);
  return rows[0] || null;
}
