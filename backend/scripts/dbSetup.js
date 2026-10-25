// Runs database/schema.sql and database/seed.sql against the DB in .env
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from '../src/config/env.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../database');
const conn = await mysql.createConnection({ ...config.db, database: undefined, multipleStatements: true });
for (const file of ['schema.sql', 'seed.sql']) {
  await conn.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  console.log('ran', file);
}
await conn.end();
