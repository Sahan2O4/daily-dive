/* ---------- ui/badgeArt.js ----------
   One drawn medal per badge, and how far the player is towards it.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { sardine } from './tin.js';

const W = '#fff', K = '#0d2746';
const fish = (x, y, s, r, c) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${sardine(c)}</g>`;
const ART = {
  first: ['#1f8fe0', `<path d="M50 20v36a13 13 0 1 1-24-7" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round"/><path d="m18 53 8-9 8 8" fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="19" r="5" fill="none" stroke="${W}" stroke-width="4"/><path d="M58 70q6-6 12 0t12 0" fill="none" stroke="#ffc93c" stroke-width="5" stroke-linecap="round"/>`],
  sharp: ['#ef4a34', `<path d="M12 51Q50 14 88 51 50 88 12 51z" fill="${W}"/><circle cx="50" cy="51" r="17" fill="#ffc93c"/><circle cx="50" cy="51" r="9" fill="${K}"/><circle cx="55" cy="46" r="4" fill="${W}"/>`],
  clean: ['#17a589', `${fish(50, 50, 0.82, 35, '#ffc93c')}<g fill="${W}"><path d="m24 24 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="m77 60 2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.500z"/></g>`],
  never: ['#ff8a1f', `<circle cx="50" cy="51" r="31" fill="${W}"/><circle cx="50" cy="51" r="22" fill="#ef4a34"/><circle cx="50" cy="51" r="13" fill="${W}"/><circle cx="50" cy="51" r="5.5" fill="#ef4a34"/><path d="m50 51 30-32" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="m72 17 1 10 10 1 6-9-7-1-1-7z" fill="#ffc93c"/>`],
  roll: ['#7a3fd0', fish(27, 53, 0.62, 0, '#ff7a45') + fish(50, 48, 0.72, 0, '#ffc93c') + fish(73, 53, 0.62, 0, '#4fcf9f')],
  week: ['#0d4fa8', `<g stroke="#ffc93c" stroke-width="6" stroke-linecap="round" fill="none"><circle cx="50" cy="50" r="22"/><path d="M50 14v72M14 50h72M24.5 24.500l51 51M75.5 24.500l-51 51"/></g><circle cx="50" cy="50" r="15" fill="${W}"/><path d="M44 43h12l-7 15" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`],
  cent: ['#d6336c', `<path d="M30 22h40v18a20 20 0 0 1-40 0z" fill="#ffc93c"/><path d="M30 28H18q0 18 15 20M70 28h12q0 18-15 20" fill="none" stroke="#ffc93c" stroke-width="6"/><path d="M50 58v14" stroke="#ffc93c" stroke-width="8"/><rect x="33" y="71" width="34" height="9" rx="4" fill="${W}"/><path d="m50 27 3.5 7 7.5 1-5.5 5.3 1.3 7.500L50 44.200l-6.8 3.6 1.3-7.500L39 35l7.5-1z" fill="${W}"/>`]
};
/* bottle-cap edge */
const CAP = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, r = i % 2 ? 49.5 : 45.5; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
export const medal = (id, on) => { const [c, art] = ART[id];
  return `<svg class="medal${on ? ' on' : ''}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${CAP}" fill="${on ? '#e6eef5' : '#8fa6c0'}"/><circle cx="50" cy="50" r="41" fill="${on ? c : '#5f7c9e'}"/><g transform="translate(9 9) scale(.82)" ${on ? '' : 'opacity=".55" style="filter:grayscale(1)"'}>${art}</g></svg>`; };

/** [now, goal] for badges you work towards over time; null for the ones earned in a single dive. */
export function progress(id, u) {
  return { roll: [Math.min(3, u.best), 3], week: [Math.min(7, u.best), 7], cent: [Math.min(500, u.total), 500] }[id] || null;
}
