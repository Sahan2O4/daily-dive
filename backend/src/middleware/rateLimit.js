import rateLimit from 'express-rate-limit';

// Slows down password guessing on login/register.
export const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
