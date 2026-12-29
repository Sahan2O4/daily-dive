/* ---------- ui/celebrate.js ----------
   Confetti, stars and the score counting up. It listens to the game's events
   and only decorates; the score itself still comes from the game and server.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { bus } from '../core/eventBus.js';
import { G } from '../world/world.js';
import { tinSvg } from './tin.js';

const $ = (id) => document.getElementById(id);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#ffc93c', '#ff7a45', '#35b6e6', '#ff5f8f', '#4fcf9f', '#ffffff'];

/* ---- confetti: paper and little fish on one canvas, removed when it is over ---- */
function confetti(n) {
  if (calm()) return;
  if (innerWidth < 700) n *= 0.4;                 // small screens: do not cover the text
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight; c.className = 'confetti'; document.body.appendChild(c);
  const bits = Array.from({ length: n }, (_, i) => { const side = i % 2 ? 1 : -1, s = 0.75 + Math.random() * 0.8;
    return { x: W / 2 - side * Math.min(W / 2, 460), y: H * 0.72, vx: side * (120 + Math.random() * 620), vy: -(420 + Math.random() * 640), r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, s, c: COLORS[i % 6], fish: i % 5 === 0 }; });
  let last = performance.now(); const t0 = last;
  (function f(now) {
    const dt = Math.min(0.04, (now - last) / 1000); last = now; x.clearRect(0, 0, W, H);
    bits.forEach((b) => { b.vy += 900 * dt; b.vx *= 1 - 0.9 * dt; b.x += b.vx * dt; b.y += Math.min(b.vy, 260) * dt; b.r += b.vr * dt;
      x.save(); x.translate(b.x, b.y); x.rotate(b.fish ? Math.sin(b.r) * 0.6 : b.r); x.scale(b.s, b.fish ? b.s : b.s * Math.cos(b.r * 1.7)); x.fillStyle = b.c;
      if (b.fish) { x.beginPath(); x.ellipse(3, 0, 12, 7, 0, 0, 7); x.moveTo(-7, 0); x.lineTo(-18, -8); x.lineTo(-18, 8); x.fill(); x.fillStyle = '#14202a'; x.beginPath(); x.arc(9, -2, 1.8, 0, 7); x.fill(); } else x.fillRect(-5, -8, 10, 16);
      x.restore(); });
    if (now - t0 < 4200) requestAnimationFrame(f); else c.remove();
  })(last);
}
function countUp(el, to) {
  if (calm() || !to) { el.textContent = to; return; }
  const t0 = performance.now(); (function f(now) { const u = Math.min(1, Math.max(0, now - t0 - 900) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(f); })(t0);
}

/* ---- after each puzzle: the tin fills with what you caught, dashed outlines are the ones that got away ---- */
let tins = [];
bus.on('dive_started', () => { tins = []; });
bus.on('answer_submitted', ({ count, correct }) => {
  const total = G.puzzle.solution, card = $('ovx').closest('.result');
  tins.push([total, count]);
  card.classList.toggle('win', correct); card.classList.toggle('miss', !correct);
  $('ovx').innerHTML = tinSvg(total, count, `${count} of ${total} fish caught`);
  if (correct) confetti(90);
});

/* ---- end of the day: three stars, one per correct puzzle ---- */
const STAR = 'm20 3 5.3 10.8 11.9 1.7-8.6 8.4 2 11.800L20 30.1 9.4 35.700l2-11.800L2.8 15.500l11.9-1.700z';
bus.on('dive_finished', (info) => {
  $('sum-stars').innerHTML = [0, 1, 2].map((i) => `<svg class="${i < info.correct ? 'on' : ''}" style="--i:${i}" viewBox="0 0 40 40" aria-hidden="true"><path d="${STAR}"/></svg>`).join('');
  $('sum-tins').innerHTML = tins.map(([t, c]) => tinSvg(t, c, `${c} of ${t} fish caught`)).join('');
  $('sum-stars').setAttribute('aria-label', info.correct + ' of 3 stars');
  setTimeout(() => { countUp($('sum-score'), info.score); }, 0);
  if (info.correct) setTimeout(() => confetti(info.correct * 45), calm() ? 0 : 1500);
});
