/* ---------- ui/spotCards.js ----------
   Picture cards for choosing a fishing spot. screens.js decides what is
   selected; this file only draws the cards and reports clicks.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { el, $ } from './dom.js';
import { ENVS } from '../world/gameData.js';
import pond from '../assets/spots/pond.webp';
import reef from '../assets/spots/reef.webp';
import fjord from '../assets/spots/fjord.webp';
import swamp from '../assets/spots/swamp.webp';
import night from '../assets/spots/night.webp';

const PICS = { pond, reef, fjord, swamp, night }, N = ENVS.length;
let cards = null;

export function drawSpotCards(selected, onPick) {
  if (!cards) cards = ENVS.map((e, k) => {
    const b = el('button', 'postcard'), img = el('img'); b.type = 'button';
    img.src = PICS[e.id]; img.alt = ''; img.draggable = false;
    const t = el('span', 'pc-text'); t.append(el('b', '', e.name), el('small', '', e.desc)); b.append(img, t);
    b.addEventListener('click', () => onPick(k)); $('hit2').appendChild(b); return b;
  });
  cards.forEach((c, k) => {
    const o = ((k - selected + 2 + N) % N) - 2;               // -2 .. 2 = how far from the middle card
    c.style.setProperty('--o', o); c.style.setProperty('--d', Math.abs(o)); c.style.zIndex = 5 - Math.abs(o);
    c.setAttribute('aria-pressed', String(o === 0)); c.tabIndex = o === 0 ? 0 : -1;
  });
}
