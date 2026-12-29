import { Router } from 'express';
import * as c from '../controllers/gear.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const id = (v) => (v === undefined || v === null || (typeof v === 'string' && v.length <= 16) ? null : 'That gear choice is not valid.');
const rules = validate({ body: { rodId: id, envId: id } });

const r = Router();
r.get('/', requireAuth, asyncHandler(c.get));
r.put('/', requireAuth, rules, asyncHandler(c.update));
export default r;
