import { AppError } from '../utils/AppError.js';

// validate({ body: { username: (v, wholeBody) => ... } }) - each rule returns an error message or nothing.
export const validate = (rules) => (req, res, next) => {
  for (const [part, fields] of Object.entries(rules)) {
    if (!req[part] || typeof req[part] !== 'object') return next(new AppError(400, 'That request could not be read.'));
    for (const [field, check] of Object.entries(fields)) {
      const msg = check(req[part][field], req[part]);
      if (msg) return next(new AppError(400, msg));
    }
  }
  next();
};
