// Talks to OUR backend only. The backend is the one that calls the Fish Game API.
import { http } from './httpClient.js';

export const gameApi = {
  todaysPuzzles: () => http('/puzzles/today'),
  submitDive: (result) => http('/dives', { method: 'POST', body: result }),
  profile: () => http('/users/me'),
  gear: () => http('/gear'),
  setGear: (patch) => http('/gear', { method: 'PUT', body: patch }),
  leaderboard: (mode = 'today') => http(`/leaderboard?mode=${mode}`)
};
