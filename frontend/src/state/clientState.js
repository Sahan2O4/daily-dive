/* ---------- state/clientState.js ----------
   Replaces the prototype's synchronous, localStorage-only `Backend` mock.
   The real backend is the source of truth, reached over HTTP (async), so
   this module keeps a small in-memory cache of "the logged-in player as
   the UI needs to see them" and refreshes it after login/register/record.
   Every method the old Backend exposed still exists here under the same
   name, so screens.js and world.js needed only minimal changes (mostly
   adding `await`) to call this instead. */

import { authApi } from '../api/authApi.js';
import { gameApi } from '../api/gameApi.js';
import { session } from '../core/session.js';
import { dayKey, dayOffset } from '../utils/day.js';
import { RODS } from '../world/gameData.js';

let user = null;   // the shape screens.js/world.js expect, or null if logged out
let gearState = { rod: 'bamboo', env: 'pond' };

function fromProfile(p) {
  const badges = {};
  (p.badges || []).forEach((id) => (badges[id] = true));
  const days = {};
  if (p.today) days[p.day] = { score: p.today.score, correct: p.today.correct };
  return {
    name: p.username,
    streak: p.streak,
    best: p.bestStreak,
    lastDay: p.lastDay,
    played: p.played,
    puzzles: p.puzzles || 0,
    correct: p.correct || 0,
    total: p.totalScore,
    badges,
    days
  };
}

async function refresh() {
  if (!session.isLoggedIn()) {
    user = null;
    return null;
  }
  const [profile, gear] = await Promise.all([gameApi.profile(), gameApi.gear()]);
  user = fromProfile(profile);
  gearState = { rod: gear.rodId || gear.rod || 'bamboo', env: gear.envId || gear.env || 'pond' };
  return user;
}

const PUZZLES = 3;   // puzzles per day, same as PUZZLES_PER_DAY in shared/gameData.js

export const clientState = {
  /** Call once at startup: loads the current player (if a token is saved). */
  async init() {
    try {
      await refresh();
    } catch (e) {
      // forget the token only if the server refused it, not because the server was busy or offline
      if (e.status === 401) session.clear();
      user = null;
    }
    return user;
  },

  async login(username, password) {
    await authApi.login(username, password);
    await refresh();
  },

  async register(username, password) {
    await authApi.register(username, password);
    await refresh();
  },

  /** false = new player who still has to pick a name */
  async google(credential) {
    if (!(await authApi.google(credential))) return false;
    await refresh();
    return true;
  },

  async googleRegister(credential, username) {
    await authApi.googleRegister(credential, username);
    await refresh();
  },

  logout() {
    authApi.logout();
    user = null;
    gearState = { rod: 'bamboo', env: 'pond' };
  },

  current() {
    return user;
  },

  gear() {
    return gearState;
  },

  setGear(patch) {
    gearState = Object.assign({}, gearState, patch);
    // Fire-and-forget: the UI already reflects the change optimistically.
    const body = {};
    if (patch.rod) body.rodId = patch.rod;
    if (patch.env) body.envId = patch.env;
    gameApi.setGear(body).catch(() => {});
  },

  rodOpen(rod, u) {
    u = u || user;
    return !rod.badge || !!(u && u.badges[rod.badge]);
  },

  hasPlayed(day) {
    return !!(user && user.days[day]);
  },

  streakNow(u) {
    const today = dayKey(dayOffset);
    const yesterday = dayKey(dayOffset - 1);
    return u.lastDay === today || u.lastDay === yesterday ? u.streak : 0;
  },

  async board(mode) {
    const { rows } = await gameApi.leaderboard(mode);
    return rows.map((r) => ({ name: r.username, score: r.score, you: !!user && r.username === user.name }));
  },

  /** Submits a finished (non-practice) dive and folds the server's authoritative result back in. */
  async record(day, payload) {
    const r = await gameApi.submitDive(payload);
    if (user) {
      user.streak = r.streak;
      user.best = Math.max(user.best, r.streak);
      user.lastDay = day;
      user.played += 1;
      user.puzzles += PUZZLES;
      user.correct += r.correct;
      user.total += r.score;
      user.days[day] = { score: r.score, correct: r.correct };
      (r.newBadges || []).forEach((b) => (user.badges[b.id] = true));
    }
    // Map the server's rule-only rod ids back to the frontend's full (visual + perk-text) rod data.
    const rods = (r.newRods || []).map((nr) => RODS.find((fr) => fr.id === nr.id)).filter(Boolean);
    return { score: r.score, correct: r.correct, streak: r.streak, fresh: r.newBadges || [], rods };
  }
};
