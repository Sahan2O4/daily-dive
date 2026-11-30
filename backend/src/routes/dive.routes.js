import { Router } from 'express';
import * as c from '../controllers/dive.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const rules = validate({
  body: { answers: (v) => (Array.isArray(v) && v.length === 3 ? null : 'Send exactly 3 answers.') }
});

const r = Router();
r.post('/', requireAuth, rules, asyncHandler(c.submit));
export default r;
