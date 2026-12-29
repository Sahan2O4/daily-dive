import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const visitor = (req) => (config.clientIpHeader && req.get(config.clientIpHeader)) || req.ip;

const limiter = (minutes, max, error, extra = {}) => rateLimit({
  windowMs: minutes * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, keyGenerator: visitor, message: { error }, ...extra
});
const wait = 'Too many attempts. Please wait 15 minutes and try again.';

// Whole API: far more than playing the game needs, but stops someone flooding the server.
export const apiLimiter = limiter(5, 300, 'Too many requests. Please slow down.');
// Password guessing, counted two ways: per visitor, and per account (for guesses spread over many visitors).
// Only wrong passwords count, so normal logins never use it up.
export const loginLimiter = limiter(15, 20, wait, { skipSuccessfulRequests: true });
export const accountLimiter = limiter(15, 10, wait, {
  skipSuccessfulRequests: true, keyGenerator: (req) => 'user:' + req.body.username.trim().toLowerCase()
});
// Mass account creation.
export const registerLimiter = limiter(60, 10, 'Too many new accounts from here. Please try again in an hour.', { skipFailedRequests: true });
export const registerTryLimiter = limiter(15, 40, wait);
