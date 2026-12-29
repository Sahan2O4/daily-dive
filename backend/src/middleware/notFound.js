import { AppError } from '../utils/AppError.js';

export const notFound = (req, res, next) => next(new AppError(404, 'That address does not exist.'));
