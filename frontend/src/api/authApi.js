import { http } from './httpClient.js';
import { session } from '../core/session.js';
import { bus } from '../core/eventBus.js';
import { EV } from '../core/events.js';

async function enter(path, username, password) {
  const { token, user } = await http(path, { method: 'POST', body: { username, password } });
  session.save(token);
  bus.emit(EV.LOGGED_IN, user);
  return user;
}

export const authApi = {
  register: (u, p) => enter('/auth/register', u, p),
  login: (u, p) => enter('/auth/login', u, p),
  logout() { session.clear(); bus.emit(EV.LOGGED_OUT); }
};
