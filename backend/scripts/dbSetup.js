// Creates or updates the tables of the DB in .env. Safe to run again: existing players are kept.
// The sample players are for your own computer only, not for a real leaderboard.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from '../src/config/env.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../database');
const conn = await mysql.createConnection({ ...config.db, database: undefined, multipleStatements: true });
for (const file of config.production ? ['schema.sql'] : ['schema.sql', 'seed.sql']) {
  await conn.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  console.log('ran', file);
}
// Databases made before Google login existed do not have this column yet.
const [cols] = await conn.query("SELECT 1 FROM information_schema.columns WHERE table_schema = 'daily_dive' AND table_name = 'users' AND column_name = 'google_id'");
if (!cols.length) {
  await conn.query('ALTER TABLE daily_dive.users ADD COLUMN google_id VARCHAR(64) NULL');
  await conn.query('ALTER TABLE daily_dive.users ADD UNIQUE KEY google_id (google_id)');
  console.log('added google_id');
}
await conn.end();
