import { Router } from 'express';
import * as c from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const r = Router();
r.get('/me', requireAuth, asyncHandler(c.me));
export default r;
