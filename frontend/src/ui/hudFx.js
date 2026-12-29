/* ---------- ui/hudFx.js ----------
   Small HUD animations: a number "pops" when it changes and a "+1" floats up
   when a fish lands in the basket. Like sound, it only listens and never
   changes the game. AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { bus } from '../core/eventBus.js';

const pop = (el) => { el.classList.remove('pop-num'); void el.offsetWidth; el.classList.add('pop-num'); };
['casts', 'bk', 'sc'].forEach((id) => {
  const el = document.getElementById(id); let last = el.textContent;
  new MutationObserver(() => { if (el.textContent !== last) { last = el.textContent; pop(el); } }).observe(el, { childList: true, characterData: true, subtree: true });
});
bus.on('fish_caught', () => {
  const box = document.getElementById('bk').parentElement, f = document.createElement('em');
  f.className = 'plus-one'; f.textContent = '+1'; box.appendChild(f); setTimeout(() => f.remove(), 1100);
});

/* the casts number turns red and pulses when only two are left */
const castsEl = document.getElementById('casts');
new MutationObserver(() => castsEl.parentElement.classList.toggle('low-casts', Number(castsEl.textContent) <= 2 && document.querySelector('.hud').hidden === false)).observe(castsEl, { childList: true });
