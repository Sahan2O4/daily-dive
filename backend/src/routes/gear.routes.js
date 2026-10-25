import { Router } from 'express';
import * as c from '../controllers/gear.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const r = Router();
r.get('/', requireAuth, asyncHandler(c.get));
r.put('/', requireAuth, asyncHandler(c.update));
export default r;
