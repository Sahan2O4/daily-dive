import { pool } from '../database/db.js';

export async function listForDay(day) {
  const [rows] = await pool.query('SELECT * FROM daily_puzzles WHERE day = ? ORDER BY idx', [day]);
  return rows;
}

export async function save(day, idx, p) {
  await pool.query(
    'INSERT IGNORE INTO daily_puzzles (day, idx, external_id, image_url, solution) VALUES (?, ?, ?, ?, ?)',
    [day, idx, p.externalId, p.imageUrl, p.solution]);
}
