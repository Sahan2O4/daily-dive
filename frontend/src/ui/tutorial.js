/* ---------- ui/tutorial.js ----------
   How-to-play help for new players. Like the sound module, it only LISTENS to
   the event bus, so it needed no changes to world.js or screens.js.

   1. A short step-by-step card the first time someone starts a dive
      (remembered in localStorage, so it only appears once).
   2. A "?" button in the game HUD that opens the same card any time.
   3. Small one-time tip popups at the moment they become useful
      (first junk hooked, first rock bounce, first scared fish, first catch).
   Everything is built here (markup + styles), so nothing else has to change. */

import { bus } from '../core/eventBus.js';
import { G } from '../world/world.js';
import { SCENES, ICONS } from './art.js';

const SEEN_KEY = 'dd_tutorial_seen';
const TIPS_KEY = 'dd_tips_seen';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};

const STEPS = [
  { art: 'welcome', title: 'Welcome, angler!',
    text: 'Each day you get 3 fishing puzzles. In every one, your job is to find and catch ALL the fish in the water.' },
  { art: 'cast', title: 'Cast your line',
    text: 'Click or tap the water to throw your hook. Watch the Casts counter at the top right: every cast uses one, and you only have so many.' },
  { art: 'hide', title: 'Fish hide under rocks',
    text: 'Bubbles rising by a rock mean a fish is hiding underneath. Your hook just bounces off the rock, so you will need another way to get it out.' },
  { art: 'junk', title: 'Use the trash!',
    text: 'Hook a piece of junk. It does not count as a fish, but you can throw it. Click on or near a rock with bubbles and the splash scares the hidden fish out. Throwing junk is free: it uses no cast.' },
  { art: 'submit', title: 'Count and submit',
    text: 'When your basket holds every fish you can find, press Submit count. A right answer scores 100 points, plus 15 for every cast you did not use.' }
];

const TIPS = {
  junk_hooked: { icon: 'boot', text: 'You hooked junk! It does not count as a fish, but now you can throw it. Click on or near a rock with bubbles to scare the hidden fish out. Throwing is free.' },
  hook_bounced: { icon: 'rock', text: 'Hooks bounce off rocks. Bubbles by a rock mean a fish is hiding there. Hook some junk and throw it at the rock.' },
  fish_scared: { icon: 'fish', text: 'A hidden fish swam out! Cast your hook near it to catch it.' },
  fish_caught: { icon: 'basket', text: 'Nice catch! Keep going until you think you have found every fish, then press Submit count.' }
};

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
.tut-ov{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:24px max(16px,env(safe-area-inset-left,0px));background:rgba(3,18,24,.6);pointer-events:auto}
.tut-ov[hidden]{display:none}
.tut-card{max-width:420px;width:100%;box-sizing:border-box;padding:26px 28px 22px;text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center;
  background:rgba(8,36,46,.96);border:1px solid rgba(255,255,255,.18);border-radius:18px;color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.45)}
.tut-icon{font-size:46px;line-height:1}
.tut-card h2{margin:0;font-size:26px;text-wrap:balance}
.tut-card p{margin:0;line-height:1.5;color:rgba(255,255,255,.86);text-wrap:balance}
.tut-dots{display:flex;gap:7px;margin-top:2px}
.tut-dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.28)}
.tut-dots i.on{background:#ffb02e}
.tut-row{display:flex;gap:10px;align-items:center;justify-content:center;margin-top:4px}
.tut-btn{font:inherit;font-weight:700;padding:10px 22px;border-radius:12px;border:0;cursor:pointer;background:#ffb02e;color:#2a1600}
.tut-btn:hover{filter:brightness(1.08)}
.tut-btn.ghost{background:none;color:rgba(255,255,255,.75);font-weight:500;padding:10px 12px}
.tut-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}
.tut-tip{position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:25;max-width:min(440px,calc(100vw - 32px));
  display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:14px;color:#fff;font-size:15px;line-height:1.4;
  background:rgba(8,36,46,.96);border:1px solid #ffb02e;box-shadow:0 10px 30px rgba(0,0,0,.4);cursor:pointer;pointer-events:auto;
  animation:tut-in .28s ease-out}
.hud-btns{display:inline-flex;gap:2px;align-items:center;justify-content:center}
.tut-tip[hidden]{display:none}
.tut-tip b{font-size:26px;line-height:1}
@keyframes tut-in{from{opacity:0;transform:translate(-50%,-10px)}to{opacity:1;transform:translate(-50%,0)}}
@media (prefers-reduced-motion:reduce){.tut-tip{animation:none}}
`;
document.head.appendChild(css);

/* ---------- the step-by-step card ---------- */
const ov = document.createElement('div');
ov.className = 'tut-ov';
ov.hidden = true;
ov.setAttribute('role', 'dialog');
ov.setAttribute('aria-modal', 'true');
ov.setAttribute('aria-label', 'How to play');
ov.innerHTML = `<div class="tut-card">
  <div class="tut-icon" id="tut-icon"></div><h2 id="tut-title"></h2><p id="tut-text"></p>
  <div class="tut-dots" id="tut-dots"></div>
  <div class="tut-row"><button type="button" class="tut-btn ghost" id="tut-skip">Skip</button><button type="button" class="tut-btn" id="tut-next"></button></div>
</div>`;
document.body.appendChild(ov);

const $ = (id) => document.getElementById(id);
let step = 0;

function render() {
  const s = STEPS[step];
  $('tut-icon').innerHTML = SCENES[s.art];
  $('tut-title').textContent = s.title;
  $('tut-text').textContent = s.text;
  $('tut-dots').innerHTML = STEPS.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('');
  $('tut-next').textContent = step === STEPS.length - 1 ? 'Let’s fish!' : 'Next';
  $('tut-skip').hidden = step === STEPS.length - 1;
}

export function openTutorial() {
  hideTip();
  step = 0;
  render();
  ov.hidden = false;
  $('tut-next').focus();
}
function closeTutorial() {
  ov.hidden = true;
  store.set(SEEN_KEY, '1');
}
$('tut-next').addEventListener('click', () => { if (step < STEPS.length - 1) { step++; render(); } else closeTutorial(); });
$('tut-skip').addEventListener('click', closeTutorial);
window.addEventListener('keydown', (e) => {
  if (ov.hidden) return;
  if (e.key === 'Escape') closeTutorial();
  if (e.key === 'ArrowRight' && step < STEPS.length - 1) { step++; render(); }
  if (e.key === 'ArrowLeft' && step > 0) { step--; render(); }
});

/* ---------- small one-time tip popups ---------- */
const tip = document.createElement('div');
tip.className = 'tut-tip';
tip.hidden = true;
tip.setAttribute('role', 'status');
document.body.appendChild(tip);
let tipTimer = null;
function hideTip() { tip.hidden = true; clearTimeout(tipTimer); }
tip.addEventListener('click', hideTip);

function seenTips() { try { return JSON.parse(store.get(TIPS_KEY) || '[]'); } catch { return []; } }
function showTip(name) {
  if (!ov.hidden || G.state !== 'play') return;      // never on top of the how-to card or other screens
  const seen = seenTips();
  if (seen.includes(name)) return;
  store.set(TIPS_KEY, JSON.stringify([...seen, name]));
  tip.innerHTML = `<b>${ICONS[TIPS[name].icon]}</b><span></span>`;
  tip.querySelector('span').textContent = TIPS[name].text;
  tip.hidden = false;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(hideTip, 9000);
}
Object.keys(TIPS).forEach((name) => bus.on(name, () => showTip(name)));
bus.on('answer_submitted', hideTip);
bus.on('dive_finished', hideTip);
bus.on('nav', hideTip);

/* ---------- first dive: show the card ---------- */
bus.on('puzzle_loaded', () => {
  if (store.get(SEEN_KEY)) return;
  setTimeout(() => { if (G.state === 'play' && store.get(SEEN_KEY) !== '1' && ov.hidden) openTutorial(); }, 700);
});

/* ---------- "?" button in the game HUD ---------- */
const mute = document.getElementById('mute-btn');
if (mute) {
  const help = document.createElement('button');
  help.type = 'button';
  help.className = 'mute-btn';
  help.id = 'help-btn';
  help.textContent = '?';
  help.title = 'How to play';
  help.setAttribute('aria-label', 'How to play');
  help.addEventListener('click', openTutorial);
  // keep the speaker and help buttons together on one row of the HUD panel
  const row = document.createElement('span');
  row.className = 'hud-btns';
  mute.insertAdjacentElement('beforebegin', row);
  row.append(mute, help);
}
