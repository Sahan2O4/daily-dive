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
}
['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, resume, { once: true, passive: true }));

export function isMuted() { return muted; }
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
  if (master) master.gain.value = muted ? 0 : 0.5;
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
