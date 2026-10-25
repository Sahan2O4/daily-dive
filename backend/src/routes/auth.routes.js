import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const rules = validate({
  body: {
    username: (v) => (typeof v !== 'string' || v.trim().length < 2 || v.trim().length > 16 ? 'Username must be 2 to 16 characters.' : null),
    password: (v) => (typeof v !== 'string' || v.length < 4 ? 'Password needs at least 4 characters.' : null)
  }
});

const r = Router();
r.post('/register', authLimiter, rules, asyncHandler(c.register));
r.post('/login', authLimiter, rules, asyncHandler(c.login));
export default r;
