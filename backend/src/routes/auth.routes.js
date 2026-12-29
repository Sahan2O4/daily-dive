import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter, accountLimiter, registerLimiter, registerTryLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const COMMON = ['password', 'password1', '12345678', '123456789', '1234567890', 'qwertyui', 'qwerty123', 'iloveyou', '11111111', 'abcd1234', 'dailydive'];

const newName = (v) => (typeof v !== 'string' || v.trim().length < 2 || v.trim().length > 16 ? 'Username must be 2 to 16 characters.'
  : !/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/.test(v.trim()) ? 'Username can use English letters, numbers, spaces and _ . - only.' : null);
const credential = (v) => (typeof v !== 'string' || !v || v.length > 4000 ? 'Google did not send a login. Please try again.' : null);

// New accounts: strict rules.
const newAccount = validate({
  body: {
    username: newName,
    password: (v, body) => (typeof v !== 'string' || v.length < 8 ? 'Password needs at least 8 characters.'
      : Buffer.byteLength(v) > 72 ? 'Password is too long (72 characters at most).'     // bcrypt ignores everything after 72 bytes
      : COMMON.includes(v.toLowerCase()) || v.toLowerCase() === String(body.username).trim().toLowerCase() ? 'That password is too easy to guess.' : null)
  }
});
// Logging in: only check the shape, so accounts made under the old rules still work.
const credentials = validate({
  body: {
    username: (v) => (typeof v !== 'string' || !v.trim() || v.length > 40 ? 'Enter your username.' : null),
    password: (v) => (typeof v !== 'string' || !v || v.length > 200 ? 'Enter your password.' : null)
  }
});

const r = Router();
r.post('/register', registerTryLimiter, newAccount, registerLimiter, asyncHandler(c.register));
r.post('/login', loginLimiter, credentials, accountLimiter, asyncHandler(c.login));
// Google: the first call logs in known players; new ones pick a name and make the second call.
r.get('/google', c.googleConfig);
r.post('/google', loginLimiter, validate({ body: { credential } }), asyncHandler(c.google));
r.post('/google/register', registerTryLimiter, validate({ body: { credential, username: newName } }), registerLimiter, asyncHandler(c.googleRegister));
export default r;
