import 'dotenv/config';
import crypto from 'node:crypto';

const env = process.env;
const production = env.NODE_ENV === 'production';

// Anyone can read the example values on GitHub, so they must never sign real logins.
const PUBLIC_SECRETS = ['', 'dev-secret', 'change-me-to-a-long-random-string', 'secret', 'changeme'];
function jwtSecret() {
  const s = (env.JWT_SECRET || '').trim();
  if (!PUBLIC_SECRETS.includes(s) && s.length >= 32) return s;
  if (production) throw new Error('JWT_SECRET is missing or weak. Run "npm run secret" inside backend/ and start again.');
  console.warn('[security] JWT_SECRET in backend/.env is missing or weak. Using a temporary one, so players are logged out on every restart.\n           Fix it once with: npm run secret   (inside backend/)');
  return crypto.randomBytes(48).toString('hex');
}
if (production && (!env.DB_PASSWORD || (env.DB_USER || 'root') === 'root')) {
  throw new Error('Do not run in production as the MySQL root user or without a password. See database/create-user.sql.');
}

export const config = {
  production,
  port: Number(env.PORT || 4000),
  // On your own computer only this computer can reach the API; a hosting service needs 0.0.0.0.
  host: env.HOST || (production ? '0.0.0.0' : 'localhost'),
  // How many proxies stand in front of the server (hosting usually = 1), so rate limits see the real visitor.
  trustProxy: Number(env.TRUST_PROXY || 0),
  // Header where the host writes the visitor's real address (Render: cf-connecting-ip). Leave empty if there is none.
  clientIpHeader: (env.CLIENT_IP_HEADER || '').toLowerCase(),
  clientOrigin: env.CLIENT_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
  // Public id from Google Cloud, not a secret. Empty = the Google button is not shown.
  googleClientId: (env.GOOGLE_CLIENT_ID || '').trim(),
  db: {
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'daily_dive',
    // Online databases are reached over the internet, so the connection must be encrypted.
    ...(env.DB_SSL === 'true' ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {})
  },
  jwt: {
    secret: jwtSecret(),
    expiresIn: env.JWT_EXPIRES_IN || '7d'
  },
  fishApi: {
    url: env.FISH_API_URL || '',
    mock: env.FISH_API_MOCK !== 'false'
  }
};
