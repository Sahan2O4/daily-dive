import { AppError } from '../utils/AppError.js';

// validate({ body: { username: v => ... } }) - each rule returns an error message or nothing.
export const validate = (rules) => (req, res, next) => {
  for (const [part, fields] of Object.entries(rules)) {
    for (const [field, check] of Object.entries(fields)) {
      const msg = check(req[part]?.[field]);
      if (msg) return next(new AppError(400, msg));
    }
  }
  next();
};
