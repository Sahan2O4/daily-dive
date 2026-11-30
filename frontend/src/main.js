// Entry point. world.js owns the three.js scene/physics/menu and starts its
// own render loop the moment it's imported; screens.js owns the DOM screens
// and boots itself (loads the player, shows login/home) the moment it's
// imported. soundManager.js only ever listens on the bus, so import order
// relative to it doesn't matter -- but it must come after the other two so
// first-load log lines (if any) read top to bottom.
import './styles/main.css';
import './world/world.js';
import './ui/screens.js';
import './audio/soundManager.js';
import './ui/tutorial.js';
import { isMuted, toggleMuted } from './audio/soundManager.js';

// Mute button lives in the HUD markup (#mute-btn) ported from the prototype.
const muteBtn = document.getElementById('mute-btn');
if (muteBtn) {
  const sync = () => { muteBtn.textContent = isMuted() ? '🔇' : '🔊'; muteBtn.setAttribute('aria-pressed', String(isMuted())); };
  muteBtn.addEventListener('click', () => { toggleMuted(); sync(); });
  sync();
}