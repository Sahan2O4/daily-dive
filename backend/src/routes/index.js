import { Router } from 'express';
import authRoutes from './auth.routes.js';
import puzzleRoutes from './puzzle.routes.js';
import diveRoutes from './dive.routes.js';
import userRoutes from './user.routes.js';
import gearRoutes from './gear.routes.js';
import leaderboardRoutes from './leaderboard.routes.js';

export const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/puzzles', puzzleRoutes);
apiRouter.use('/dives', diveRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/gear', gearRoutes);
apiRouter.use('/leaderboard', leaderboardRoutes);
