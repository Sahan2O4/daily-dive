// Virtual identity: every protected request carries a signed JWT.
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError(401, 'Please log in.'));
  try {
    const payload = jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] });   // refuse any other signing method
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch {
    next(new AppError(401, 'Your session has expired. Please log in again.'));
  }
}
