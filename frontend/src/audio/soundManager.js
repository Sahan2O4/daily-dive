/* ---------- audio/soundManager.js ----------
   All sound effects are synthesized on the fly with the Web Audio API --
   no audio files, no CDN, nothing to download. Each sound is just a tiny
   oscillator/noise burst shaped with a gain envelope. The manager listens
   to the SAME event bus the game already emits on (cast, hook_landed,
   fish_caught, badge_unlocked, ...) so it needed zero changes to
   world.js/screens.js: sound is a module that only ever *listens*.

   A master mute is kept in localStorage and the little speaker button
   (added to the HUD markup) toggles it. */

import { bus } from '../core/eventBus.js';

const MUTE_KEY = 'dd_muted';
let ctx = null;
let muted = (() => {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
})();
let master = null;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// Most browsers start an AudioContext suspended until a user gesture.
function resume() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  startMusic();
}
['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, resume, { once: true, passive: true }));

export function isMuted() { return muted; }
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
  if (master) master.gain.value = muted ? 0 : 0.5;
  if (!muted) startMusic();
}
export function toggleMuted() { setMuted(!muted); return muted; }

function now() { return ctx ? ctx.currentTime : 0; }

/** A short envelope-shaped oscillator tone. */
function tone({ freq = 440, type = 'sine', dur = 0.15, from, to, gain = 0.3, delay = 0 }) {
  const c = ensureCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from ?? freq, t0);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.015, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** A short burst of filtered white noise (splashes, whooshes, scatter). */
function noise({ dur = 0.2, gain = 0.25, filterFreq = 1200, filterType = 'bandpass', delay = 0 }) {
  const c = ensureCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const n = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = filterType;
  filt.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filt).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

/* ---------- background music (one looping track, also synthesized) ----------
   A calm, watery loop: slow pad chords (C - Am - F - G, two bars each), a soft
   bass note per bar and a sparse pentatonic "pluck" melody with a gentle echo.
   It runs through its own quiet bus (musicBus) into the same master gain, so
   the speaker button mutes it too and sound effects stay clearly audible.
   Notes are scheduled a little ahead of time by a small timer, so the loop
   never stops or repeats a file -- there is no audio file at all. */
const BPM = 72;
const EIGHTH = 60 / BPM / 2;
const PROG = [
  { pad: [60, 64, 67, 71], bass: 48, pent: [72, 74, 76, 79, 81] },   // C
  { pad: [57, 60, 64, 67], bass: 45, pent: [72, 76, 79, 81, 84] },   // Am
  { pad: [53, 57, 60, 64], bass: 41, pent: [72, 74, 77, 81, 84] },   // F
  { pad: [55, 59, 62, 67], bass: 43, pent: [71, 74, 76, 79, 83] }    // G
];
let musicBus = null, analyser = null, musicTimer = null, nextTime = 0, step = 0;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function ensureMusicBus() {
  if (musicBus) return musicBus;
  const c = ensureCtx();
  if (!c) return null;
  musicBus = c.createGain();
  musicBus.gain.value = 0.22;
  const echo = c.createDelay(1);
  echo.delayTime.value = EIGHTH * 3;
  const fb = c.createGain(); fb.gain.value = 0.35;
  const wet = c.createGain(); wet.gain.value = 0.3;
  echo.connect(fb).connect(echo);
  musicBus.connect(echo); echo.connect(wet).connect(musicBus);
  analyser = c.createAnalyser(); analyser.fftSize = 512;
  musicBus.connect(analyser);
  musicBus.connect(master);
  return musicBus;
}

function note({ freq, type = 'sine', t0, dur, attack = 0.02, gain = 0.1, lp }) {
  const c = ctx;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.setValueAtTime(gain, t0 + Math.max(attack, dur - attack));
  g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  let out = osc;
  if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; osc.connect(f); out = f; }
  out.connect(g).connect(musicBus);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function scheduleStep(i, t) {
  const ch = PROG[Math.floor(i / 16) % PROG.length];
  if (i % 16 === 0) {                              // pad: 2 bars, soft swell in and out
    ch.pad.forEach((m, k) => {
      note({ freq: mtof(m), type: 'triangle', t0: t, dur: EIGHTH * 17, attack: 1.4, gain: 0.05, lp: 1100 });
      note({ freq: mtof(m) * 1.004, type: 'sine', t0: t, dur: EIGHTH * 17, attack: 1.8, gain: 0.04 + k * 0.002 });
    });
  }
  if (i % 8 === 0) note({ freq: mtof(ch.bass), type: 'sine', t0: t, dur: EIGHTH * 7.5, attack: 0.08, gain: 0.13 });
  if (i % 2 === 0 && Math.random() < 0.6) {        // sparse pentatonic pluck
    const m = ch.pent[Math.floor(Math.random() * ch.pent.length)];
    note({ freq: mtof(m), type: 'triangle', t0: t, dur: 0.9, attack: 0.01, gain: 0.06, lp: 2600 });
  }
}

function pump() {
  if (!ctx || ctx.state !== 'running' || muted || document.hidden) { nextTime = 0; return; }
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.1;
  while (nextTime < ctx.currentTime + 1.2) { scheduleStep(step, nextTime); step = (step + 1) % 64; nextTime += EIGHTH; }
}

export function startMusic() {
  if (musicTimer || !ensureMusicBus()) return;
  musicTimer = setInterval(pump, 250);
}
/** Current loudness of the music (0..1), handy for a quick sanity check. */
export function musicLevel() {
  if (!analyser) return 0;
  const a = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(a);
  return Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length);
}

function chord(freqs, opts) { freqs.forEach((f, i) => tone({ ...opts, freq: f, delay: (opts.delay || 0) + i * 0.05 })); }

const SFX = {
  cast: () => { tone({ type: 'sine', from: 900, to: 300, dur: 0.22, gain: 0.22 }); noise({ dur: 0.15, gain: 0.08, filterFreq: 2500 }); },
  hook_landed: () => noise({ dur: 0.18, gain: 0.3, filterFreq: 500, filterType: 'lowpass' }),
  hook_bounced: () => tone({ type: 'triangle', freq: 500, dur: 0.08, gain: 0.18 }),
  fish_caught: () => chord([520, 660, 880], { type: 'triangle', dur: 0.22, gain: 0.25 }),
  fish_scared: () => tone({ type: 'sawtooth', from: 200, to: 60, dur: 0.3, gain: 0.2 }),
  junk_thrown: () => { tone({ type: 'square', from: 300, to: 120, dur: 0.18, gain: 0.15 }); noise({ dur: 0.12, gain: 0.1, filterFreq: 1800 }); },
  junk_hooked: () => tone({ type: 'square', freq: 220, dur: 0.1, gain: 0.15 }),
  cast_missed: () => tone({ type: 'sine', from: 260, to: 160, dur: 0.15, gain: 0.15 }),
  basket_updated: () => tone({ type: 'sine', freq: 740, dur: 0.07, gain: 0.12 }),
  answer_submitted: (d) => (d && d.correct ? chord([523, 659, 784, 1047], { type: 'triangle', dur: 0.3, gain: 0.26 })
                                            : tone({ type: 'sawtooth', from: 300, to: 120, dur: 0.35, gain: 0.2 })),
  telegraph_rung: () => { chord([392, 523, 659], { type: 'square', dur: 0.4, gain: 0.22 }); noise({ dur: 0.3, gain: 0.08, filterFreq: 300, filterType: 'lowpass' }); },
  badge_unlocked: () => chord([440, 554, 659, 880], { type: 'triangle', dur: 0.5, gain: 0.28 }),
  rod_unlocked: () => chord([330, 440, 554], { type: 'sine', dur: 0.4, gain: 0.24 }),
  streak_updated: () => tone({ type: 'sine', from: 600, to: 900, dur: 0.18, gain: 0.18 }),
  dive_started: () => tone({ type: 'sine', from: 220, to: 440, dur: 0.3, gain: 0.2 }),
  dive_finished: (d) => (d && !d.practice ? chord([392, 523, 659, 784], { type: 'triangle', dur: 0.5, gain: 0.25 }) : null),
  gear_changed: () => tone({ type: 'sine', freq: 600, dur: 0.08, gain: 0.15 }),
  spot_chosen: () => tone({ type: 'sine', freq: 520, dur: 0.1, gain: 0.15 }),
  puzzle_loaded: () => tone({ type: 'sine', freq: 392, dur: 0.12, gain: 0.14 })
};

Object.keys(SFX).forEach((event) => bus.on(event, (data) => SFX[event](data)));

// Generic UI click for every button in the chrome (nav, gear arrows, etc.) --
// delegated so new buttons picked up automatically, and skipped for game-world
// hit-areas (canvas/menu hit layers) which have their own cast/telegraph sounds.
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button, [role="button"]');
  if (!btn || btn.closest('#hit, #hit2, #c')) return;
  tone({ type: 'sine', freq: 700, dur: 0.05, gain: 0.1 });
});
