// Keeps the JWT (virtual identity) for the logged-in player.
const KEY = 'dd_token';

export const session = {
  token() { try { return localStorage.getItem(KEY); } catch { return null; } },
  save(token) { try { localStorage.setItem(KEY, token); } catch {} },
  clear() { try { localStorage.removeItem(KEY); } catch {} },
  isLoggedIn() { return !!this.token(); }
};
