import { getDailySet } from '../services/puzzle.service.js';
import { today } from '../utils/day.js';

export const getToday = async (req, res) => res.json({ day: today(), puzzles: await getDailySet(today()) });
