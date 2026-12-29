import { http } from './httpClient.js';
import { session } from '../core/session.js';
import { bus } from '../core/eventBus.js';
import { EV } from '../core/events.js';

async function enter(path, body) {
  const { token, user, needsName } = await http(path, { method: 'POST', body });
  if (needsName) return null;
  session.save(token);
  bus.emit(EV.LOGGED_IN, user);
  return user;
}

export const authApi = {
  register: (u, p) => enter('/auth/register', { username: u, password: p }),
  login: (u, p) => enter('/auth/login', { username: u, password: p }),
  googleClientId: async () => (await http('/auth/google')).clientId,
  /** null = first visit: ask for a player name, then call googleRegister */
  google: (credential) => enter('/auth/google', { credential }),
  googleRegister: (credential, username) => enter('/auth/google/register', { credential, username }),
  logout() { session.clear(); bus.emit(EV.LOGGED_OUT); }
};
