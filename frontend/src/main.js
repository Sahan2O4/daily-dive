/*
 * AI ASSISTANCE DECLARATION
 * The front end of Daily Dive (three.js scene, UI screens, audio and styling)
 * was written with the help of Claude AI (Anthropic).
 */
// Entry point. world.js owns the three.js scene/physics/menu and starts its
// own render loop the moment it's imported; screens.js owns the DOM screens
// and boots itself (loads the player, shows login/home) the moment it's
// imported. soundManager.js only ever listens on the bus, so import order
// relative to it doesn't matter -- but it must come after the other two so
// first-load log lines (if any) read top to bottom.
import './styles/fonts.css';
import './styles/base.css';
import './styles/game.css';
import './styles/menus.css';
import './world/world.js';
import './ui/screens.js';
import './audio/soundManager.js';
import './ui/tutorial.js';
import './ui/hudFx.js';
import './ui/celebrate.js';
import './ui/transitions.js';
import { isMuted, toggleMuted } from './audio/soundManager.js';

// Mute button lives in the HUD markup (#mute-btn) ported from the prototype.
const muteBtn = document.getElementById('mute-btn');
const SPEAKER = '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>';
const icon = (extra) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${extra}</g></svg>`;
const ICON_ON = icon('<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'), ICON_OFF = icon('<path d="m16.5 9.5 5 5M21.5 9.5l-5 5"/>');
if (muteBtn) {
  const sync = () => { muteBtn.innerHTML = isMuted() ? ICON_OFF : ICON_ON; muteBtn.setAttribute('aria-pressed', String(isMuted())); };
  muteBtn.addEventListener('click', () => { toggleMuted(); sync(); });
  sync();
}