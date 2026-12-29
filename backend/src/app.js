import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', config.trustProxy);
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin }));
  app.use(requestLogger);
  app.use('/api/', apiLimiter);
  app.use(express.json({ limit: '10kb' }));   // our biggest request is well under 1 kB

  app.get('/health', (req, res) => res.json({ ok: true }));
  // answers carry personal data (profile, token), so nothing in between may store them
  app.use('/api/v1', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, apiRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
