import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

// The built game (npm run build). When it exists, this server hands it out too, so one host is enough.
const GAME = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

export function createApp() {
  const app = express();
  app.set('trust proxy', config.trustProxy);
  app.use(helmet({
    // The game page carries its own list of allowed scripts (frontend/vite.config.js). This part cannot be set
    // from inside a page: no other website may show the game in a frame.
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: helmet.contentSecurityPolicy.dangerouslyDisableDefaultSrc, frameAncestors: ["'none'"] } },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },      // lets Google's login window answer us
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }         // Google checks which site is asking
  }));
  app.use(cors({ origin: config.clientOrigin }));
  app.use(requestLogger);
  app.use('/api/', apiLimiter);
  app.use(express.json({ limit: '10kb' }));   // our biggest request is well under 1 kB

  app.get('/health', (req, res) => res.json({ ok: true }));
  // answers carry personal data (profile, token), so nothing in between may store them
  app.use('/api/v1', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, apiRouter);

  if (fs.existsSync(GAME)) {
    app.use('/assets', express.static(GAME + '/assets', { immutable: true, maxAge: '1y' }));   // names change with every build
    app.use(express.static(GAME));
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
