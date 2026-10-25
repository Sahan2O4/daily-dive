/* ---------- utils/rng.js : deterministic PRNG + string hash ----------
   Ported verbatim from the prototype. mulberry32 seeds a tiny PRNG from a
   number so the same seed always produces the same sequence (used to make
   every player's "random" fish/junk/rock layout for a given day identical).
   hash() turns a string (like the day key, or a player name) into that seed. */

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
