import { Router } from 'express';
import * as c from '../controllers/dive.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { PUZZLES_PER_DAY } from '../../../shared/gameData.js';

const count = (max) => (v) => (v === undefined || (Number.isInteger(v) && v >= 0 && v <= max) ? null : 'That dive result is not valid.');
const rules = validate({
  body: {
    answers: (v) => (!Array.isArray(v) || v.length !== PUZZLES_PER_DAY ? `Send exactly ${PUZZLES_PER_DAY} answers.`
      : v.every((n) => Number.isInteger(n) && n >= 0 && n <= 100) ? null : 'Answers must be whole numbers.'),
    spareCasts: count(1000),
    junkWasted: count(1000)
  }
});

const r = Router();
r.post('/', requireAuth, rules, asyncHandler(c.submit));
export default r;
