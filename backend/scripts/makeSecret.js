// Writes a new random JWT_SECRET into backend/.env. Everyone has to log in again afterwards.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env');
if (!fs.existsSync(file)) { console.error('backend/.env does not exist yet. Copy .env.example to .env first.'); process.exit(1); }
const line = 'JWT_SECRET=' + crypto.randomBytes(48).toString('hex'), old = fs.readFileSync(file, 'utf8');
fs.writeFileSync(file, /^JWT_SECRET=.*$/m.test(old) ? old.replace(/^JWT_SECRET=.*$/m, line) : old.replace(/\s*$/, '\n') + line + '\n');
console.log('New JWT_SECRET saved in backend/.env. Restart the backend.');
