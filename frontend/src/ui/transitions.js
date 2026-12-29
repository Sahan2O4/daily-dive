/* ---------- ui/transitions.js ----------
   The loading screen, and the wave that washes over the screen at the start
   of a dive. Both only watch what the game is doing.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import { bus } from '../core/eventBus.js';

const boot = document.getElementById('boot'), scr = document.getElementById('scr');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const firstScreen = new Promise((done) => { if (!scr.hidden) return done(); new MutationObserver((_, o) => { if (!scr.hidden) { o.disconnect(); done(); } }).observe(scr, { attributes: true }); });
Promise.race([Promise.all([firstScreen, document.fonts.ready, wait(700)]), wait(8000)]).then(() => {     // never wait longer than 8 s
  boot.classList.add('gone'); setTimeout(() => boot.remove(), 700);
});

const wash = document.createElement('div'); wash.className = 'wash'; wash.hidden = true; wash.setAttribute('aria-hidden', 'true');
wash.innerHTML = '<svg viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 60V30q75-30 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0V60z"/></svg><div class="wash-b">' + Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--s:${10 + (i * 13) % 34}px;--w:${(i % 6) * 0.07}s"></i>`).join('') + '</div>';
document.body.appendChild(wash);
let started = 0, timer;
function open() { clearTimeout(timer); timer = setTimeout(() => { wash.classList.add('out'); timer = setTimeout(() => { wash.hidden = true; }, 650); }, Math.max(0, 900 - (performance.now() - started))); }
bus.on('dive_started', () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; started = performance.now(); wash.classList.remove('out'); wash.hidden = false; clearTimeout(timer); timer = setTimeout(open, 5000); });
bus.on('puzzle_loaded', () => { if (!wash.hidden) open(); });
