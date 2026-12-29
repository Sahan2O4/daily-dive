// Shared game rules used by BOTH frontend and backend.
// One source of truth = low coupling: neither side hard-codes badges, rods or spots.

export const BADGES = [
  { id: 'first', name: 'First Dive',   desc: 'Finish your first Daily Dive.' },
  { id: 'sharp', name: 'Sharp Eyes',   desc: 'Get all 3 puzzles right in one day.' },
  { id: 'clean', name: 'Clean Catch',  desc: 'Finish a day without wasting a junk throw.' },
  { id: 'never', name: 'Never Miss',   desc: 'Solve a puzzle without wasting a cast.' },
  { id: 'roll',  name: 'On a Roll',    desc: 'Reach a 3-day streak.' },
  { id: 'week',  name: 'Week Warrior', desc: 'Reach a 7-day streak.' },
  { id: 'cent',  name: 'Centurion',    desc: 'Score 500 points in total.' }
];

// Each rod unlocks with a badge (null = starter rod).
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod',       badge: null,    bite: 0,    casts: 0, reel: 1.0  },
  { id: 'drift',  name: 'Driftwood Rod',    badge: 'first', bite: 0,    casts: 0, reel: 0.9  },
  { id: 'reef',   name: 'Reef Runner',      badge: 'clean', bite: 0.15, casts: 0, reel: 1.0  },
  { id: 'needle', name: 'Needle Point',     badge: 'never', bite: 0.1,  casts: 0, reel: 0.85 },
  { id: 'eagle',  name: 'Eagle Eye',        badge: 'sharp', bite: 0,    casts: 1, reel: 1.0  },
  { id: 'ember',  name: 'Ember Rod',        badge: 'roll',  bite: 0.1,  casts: 0, reel: 0.8  },
  { id: 'storm',  name: 'Storm Caller',     badge: 'week',  bite: 0.15, casts: 1, reel: 0.9  },
  { id: 'gold',   name: 'Golden Leviathan', badge: 'cent',  bite: 0.2,  casts: 2, reel: 0.75 }
];

export const ENVIRONMENTS = ['pond', 'reef', 'fjord', 'swamp', 'night'];

export const PUZZLES_PER_DAY = 3;
export const POINTS = { correct: 100, perSpareCast: 15 };

/** Most casts a player can have left after catching every fish. They start with
    solution + 3 + 2 per hiding fish + rod bonus. Every fish costs a cast, and if any
    fish hide, at least one junk cast is needed (one throw can scare two rocks). */
export function maxSpareCasts(solution, rod) {
  const hiding = Math.min(2, Math.floor(solution / 3));
  return 3 + 2 * hiding - (hiding ? 1 : 0) + rod.casts;
}
