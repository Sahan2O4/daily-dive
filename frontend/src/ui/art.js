/* ---------- ui/art.js ----------
   Small drawings (SVG) used by the how-to-play card, the tips and the result
   cards. Drawn in code, so there are no image files to load.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { sardine } from './tin.js';

export const fishSvg = (c = '#ff8a3d', cls = '') => `<g class="${cls}"><path d="M-15 0-29-11q5 11 0 22z" fill="${c}"/><path d="M-6-10Q2-22 12-9z" fill="${c}"/><ellipse rx="19" ry="12" fill="${c}"/><path d="M-18 3Q0 17 17 5 4 12-18 3z" fill="#fff" opacity=".55"/><path d="M-3-11.500q5 11.5 0 23" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/><circle cx="10" cy="-3" r="4" fill="#fff"/><circle cx="11.2" cy="-3" r="2.1" fill="#14202a"/></g>`;
const boot = '<g><path d="M-11-17H4q0 17 7 19 9 1 9 12H-12Q-7 1-11-17z" fill="#8a5a32"/><path d="M-13 13h34v5h-34z" fill="#2a2320"/><path d="M-13-20H6v6h-19z" fill="#c08a50"/></g>';
const rock = '<g><path d="M-44 18Q-46-14-20-26 6-38 30-20 48-6 46 18z" fill="#8b9896"/><path d="M-34-16Q-12-40 18-28 34-20 38-8 20-20 4-15-16-9-34-16z" fill="#7cb04a"/><path d="M-44 18q-1-12 4-22 10 10 28 12 26 2 58-6 1 8 0 16z" fill="#6f7c7c"/></g>';
const basket = '<g><path d="M-30-10h60l-8 36q-22 8-44 0z" fill="#c58a3d"/><path d="M-27 2h54M-24 13h48" stroke="#8d5f22" stroke-width="3"/><path d="M-26-10Q0-52 26-10" fill="none" stroke="#8d5f22" stroke-width="5"/><rect x="-34" y="-15" width="68" height="9" rx="4.5" fill="#8d5f22"/></g>';
const bubbles = '<g class="a-bub" fill="none" stroke="#fff" stroke-width="2"><circle cx="0" cy="0" r="4"/><circle cx="9" cy="-13" r="3"/><circle cx="-5" cy="-23" r="2.5"/></g>';
const bobber = '<g><path d="M0-9V-150" stroke="#fff" stroke-width="1.5"/><circle r="9" fill="#fff"/><path d="M-9 0a9 9 0 0 1 18 0z" fill="#ff4d3d"/></g>';
const at = (x, y, s, inner, cls = '') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}">${inner}</g></g>`;
const wave = '<path class="a-wave" d="M-80 62q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V170H-80z" fill="#2bb1cf"/><path class="a-wave slow" d="M-80 74q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V170H-80z" fill="#1893b8"/>';
const frame = (inner) => `<svg viewBox="0 0 320 160" aria-hidden="true"><rect width="320" height="160" fill="#c9f0f6"/><circle cx="272" cy="30" r="17" fill="#ffe08a"/><path d="M0 62Q60 28 120 58T240 50t90 12z" fill="#93d08f"/>${wave}${inner}</svg>`;

export const SCENES = {
  welcome: frame(at(70, 112, 1.25, fishSvg('#ff8a3d'), 'a-swim') + at(165, 128, 1, fishSvg('#ff5fa0'), 'a-swim d1') + at(250, 108, 1.15, fishSvg('#ffd23f'), 'a-swim d2') + at(160, 78, 0.9, fishSvg('#7dffb0'), 'a-jump')),
  cast: frame(at(150, 66, 1.2, bobber, 'a-bob') + `<g class="a-ring" fill="none" stroke="#fff" stroke-width="2.5"><ellipse cx="150" cy="70" rx="26" ry="8"/></g>` + at(215, 118, 1.2, `<g transform="scale(-1 1)">${fishSvg('#ff5fa0')}</g>`, 'a-near')),
  hide: frame(at(150, 116, 1.55, fishSvg('#ffd23f'), 'a-peek') + at(165, 108, 1.5, rock) + at(238, 92, 1.3, bubbles)),
  junk: frame(at(218, 126, 1.2, fishSvg('#ff8a3d'), 'a-dart') + at(165, 114, 1.35, rock) + at(60, 44, 1.1, boot, 'a-throw')),
  submit: frame(at(160, 104, 1.75, basket) + at(130, 62, 0.95, `<g transform="rotate(-68)">${fishSvg('#ff8a3d')}</g>`) + at(160, 56, 0.95, `<g transform="rotate(-90)">${fishSvg('#4cc9f0')}</g>`) + at(190, 62, 0.95, `<g transform="rotate(-112)">${fishSvg('#ff5fa0')}</g>`) + `<g class="a-pop"><circle cx="246" cy="70" r="21" fill="#2fae66" stroke="#fff" stroke-width="4"/><path d="m236 70 8 8 13-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`),
  streak: frame(`<path d="M20 34Q160 52 300 34" fill="none" stroke="#0d2746" stroke-width="3"/>` + [0, 1, 2, 3, 4, 5, 6].map((i) => at(46 + i * 38, 84 + (i === 3 ? 4 : i === 2 || i === 4 ? 3 : 0), 0.62, sardine(i < 4 ? ['#ff7a45', '#ffc93c', '#ff5f8f', '#4fcf9f'][i] : '#8fc6d8'), i < 4 ? 'a-hang' : '') + `<path d="M${46 + i * 38} ${40 + (i === 3 ? 3 : 0)}v16" stroke="#0d2746" stroke-width="2"/>`).join(''))
};
const chip = (inner) => `<svg viewBox="-40 -40 80 80" aria-hidden="true">${inner}</svg>`;
export const ICONS = { boot: chip(at(-4, 0, 1.4, boot)), rock: chip(at(0, 4, 0.8, rock)), fish: chip(at(4, 0, 1.35, fishSvg())), basket: chip(at(0, 6, 1, basket)) };
