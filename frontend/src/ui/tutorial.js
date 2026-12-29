/* ---------- ui/tutorial.js ----------
   How to play, as a deck of cards. It only LISTENS to the event bus, so the game
   code does not know it exists.

   1. Every new account sees the deck when its first dive starts. This is remembered
      per account, so a second player on the same computer gets it too.
   2. The "?" button in the game opens the deck again at any time.
   3. Small one-time tips appear at the moment they become useful.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { bus } from '../core/eventBus.js';
import { G } from '../world/world.js';
import { clientState } from '../state/clientState.js';
import { SCENES, ICONS } from './art.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
};
const who = () => (clientState.current() || {}).name || 'guest';
const seenKey = () => 'dd_howto:' + who(), tipsKey = () => 'dd_tips:' + who();

const CARDS = [
  { art: 'welcome', color: '#1674c4', title: 'Catch every fish', text: 'You get three ponds a day. Find all the fish in each one before you run out of casts.' },
  { art: 'cast', color: '#d63a24', title: 'Point and cast', text: 'Point at a fish, then click or tap. The hook flies to where the fish is going. Every throw uses one cast.' },
  { art: 'hide', color: '#0f826b', title: 'Look for bubbles', text: 'Bubbles next to a rock mean a fish is hiding under it. Your hook bounces off rocks, so you need another trick.' },
  { art: 'junk', color: '#c9580a', title: 'Throw the junk', text: 'Hook an old boot or can, then click the bubbling rock to throw it. The splash scares the fish out. Throwing is free.' },
  { art: 'submit', color: '#7a3fd0', title: 'Count and submit', text: 'Think you have them all? Press Submit count. A full tin earns 100 points, plus 15 for each cast you have left.' },
  { art: 'streak', color: '#d6336c', title: 'Come back tomorrow', text: 'Dive every day to build a streak. Streaks and good dives earn badges, and badges unlock better rods.' }
];
const TIPS = {
  junk_hooked: { icon: 'boot', text: 'That’s junk, and it’s useful! Click a rock with bubbles to throw it and scare the fish out.' },
  hook_bounced: { icon: 'rock', text: 'Hooks bounce off rocks. Catch some junk and throw that at the rock instead.' },
  fish_scared: { icon: 'fish', text: 'A hidden fish swam out. Cast at it now.' },
  fish_caught: { icon: 'basket', text: 'Nice catch! When you think you have them all, press Submit count.' }
};

/* ---------- the deck ---------- */
const $ = (id) => document.getElementById(id), last = CARDS.length - 1;
const ov = document.createElement('div');
ov.className = 'deck-ov'; ov.hidden = true;
ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'How to play');
ov.innerHTML = `<div class="deck" id="deck">${CARDS.map((c, i) => `
  <article class="hcard" style="--c:${c.color};--tilt:${[-2, 2.5, -3, 3, -1.5, 2][i]}deg"><div class="hart">${SCENES[c.art]}</div><span class="hnum">${i + 1} of ${CARDS.length}</span><h2>${c.title}</h2><p>${c.text}</p></article>`).join('')}</div>
  <div class="deck-row"><button type="button" class="btn second" id="deck-back">Back</button><button type="button" class="btn" id="deck-next">Next</button></div>
  <button type="button" class="deck-skip" id="deck-skip">Skip the tutorial</button>`;
document.body.appendChild(ov);
const cards = [...ov.querySelectorAll('.hcard')];
let step = 0;

function render() {
  cards.forEach((c, i) => { const p = i - step; c.style.setProperty('--p', Math.min(p, 3)); c.style.zIndex = 10 - Math.abs(p); c.classList.toggle('gone', p < 0); c.classList.toggle('current', p === 0); c.setAttribute('aria-hidden', String(p !== 0)); });
  $('deck-back').disabled = step === 0;
  $('deck-next').textContent = step === last ? 'Start fishing' : 'Next';
  $('deck-skip').style.visibility = step === last ? 'hidden' : 'visible';
}
const go = (d) => { if (step + d > last) return closeTutorial(); step = Math.max(0, step + d); render(); };
export function openTutorial() { hideTip(); step = 0; render(); ov.hidden = false; $('deck-next').focus(); }
function closeTutorial() { ov.hidden = true; store.set(seenKey(), '1'); }

$('deck-next').addEventListener('click', () => go(1));
$('deck-back').addEventListener('click', () => go(-1));
$('deck-skip').addEventListener('click', closeTutorial);
window.addEventListener('keydown', (e) => {
  if (ov.hidden) return;
  if (e.key === 'Escape') closeTutorial();
  if (e.key === 'ArrowRight' && step < last) go(1);
  if (e.key === 'ArrowLeft') go(-1);
  if (e.key === 'Tab') {                                       // keep the keyboard inside the deck
    const f = [...ov.querySelectorAll('button')].filter((b) => !b.disabled && b.style.visibility !== 'hidden'), i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
});
/* swipe left for the next card, right for the previous one */
let x0 = null;
$('deck').addEventListener('pointerdown', (e) => { x0 = e.clientX; });
window.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (dx < -40 && step < last) go(1); else if (dx > 40) go(-1); });

/* ---------- first dive of a new account ---------- */
bus.on('puzzle_loaded', () => {
  const u = clientState.current();
  if (!u || u.played > 0 || store.get(seenKey())) return;
  setTimeout(() => { if (G.state === 'play' && ov.hidden && !store.get(seenKey())) openTutorial(); }, 900);
});

/* ---------- small one-time tips ---------- */
const tip = document.createElement('button');
tip.type = 'button'; tip.className = 'tip'; tip.hidden = true; document.body.appendChild(tip);
let tipTimer = null;
function hideTip() { tip.hidden = true; clearTimeout(tipTimer); }
tip.addEventListener('click', hideTip);
function showTip(name) {
  if (!ov.hidden || G.state !== 'play') return;
  let seen; try { seen = JSON.parse(store.get(tipsKey()) || '[]'); } catch { seen = []; }
  if (seen.includes(name)) return;
  store.set(tipsKey(), JSON.stringify([...seen, name]));
  tip.innerHTML = `<b>${ICONS[TIPS[name].icon]}</b><span role="status"></span>`;
  tip.querySelector('span').textContent = TIPS[name].text;
  tip.hidden = false; clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 9000);
}
Object.keys(TIPS).forEach((name) => bus.on(name, () => showTip(name)));
['answer_submitted', 'dive_finished', 'nav'].forEach((n) => bus.on(n, hideTip));

/* ---------- "?" button next to the speaker ---------- */
const help = document.createElement('button');
help.type = 'button'; help.className = 'mute-btn'; help.id = 'help-btn'; help.textContent = '?';
help.setAttribute('aria-label', 'How to play'); help.addEventListener('click', openTutorial);
$('mute-btn').after(help);
