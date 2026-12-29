import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import * as users from '../repositories/user.repo.js';
import { AppError } from '../utils/AppError.js';
import { eventBus, EVENTS } from '../events/eventBus.js';

// Compared against when the username does not exist, so both cases take equally long
// and the response time does not reveal which usernames are real.
const NOBODY = bcrypt.hashSync('no such user', 10);

function issueToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, config.jwt.secret, { expiresIn: config.jwt.expiresIn, algorithm: 'HS256' });
}

export async function register(username, password) {
  if (await users.findByUsername(username)) throw new AppError(409, 'That username is taken.');
  const id = await users.create(username, await bcrypt.hash(password, 10));
  if (!id) throw new AppError(409, 'That username is taken.');
  eventBus.emit(EVENTS.USER_REGISTERED, { userId: id, username });
  return { token: issueToken({ id, username }), user: { id, username } };
}

export async function login(username, password) {
  const user = await users.findByUsername(username);
  const ok = await bcrypt.compare(password, user ? user.password_hash : NOBODY);
  if (!user || !ok) {
    throw new AppError(401, 'Wrong username or password.');
  }
  return { token: issueToken(user), user: { id: user.id, username: user.username } };
}
