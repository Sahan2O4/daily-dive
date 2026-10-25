import { Router } from 'express';
import * as c from '../controllers/leaderboard.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const r = Router();
r.get('/', asyncHandler(c.list));
export default r;
