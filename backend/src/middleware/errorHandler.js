import { AppError } from '../utils/AppError.js';

// Every error leaves the API in the same JSON shape: { error: "message" }.
// Only messages we wrote ourselves (AppError) are shown; anything else stays in the server log.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;   // e.g. broken JSON or a body that is too big
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : 'That request could not be read.' });
}
