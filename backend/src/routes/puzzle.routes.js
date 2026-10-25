import { Router } from 'express';
import * as c from '../controllers/puzzle.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const r = Router();
r.get('/today', requireAuth, asyncHandler(c.getToday));
export default r;
