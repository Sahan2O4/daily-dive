/* "Continue with Google" on the login screen. Google draws the button and runs its own login window;
   we only receive a signed login and hand it to our server, which checks it. */
import { authApi } from '../api/authApi.js';
import { clientState } from '../state/clientState.js';

const $ = (id) => document.getElementById(id);
let started = false, credential = null, enter = () => {};

function askName(on) {
  $('gf').hidden = !on;
  $('lf').hidden = $('gbox').hidden = $('lfine').hidden = on;
  $('gerr').textContent = $('lerr').textContent = '';
  if (on) { $('gu').value = ''; $('gu').focus(); } else credential = null;
}

async function onGoogle(res) {
  $('lerr').textContent = '';
  try {
    if (await clientState.google(res.credential)) return enter();
    askName(true);
    credential = res.credential;
  } catch (err) { $('lerr').textContent = err.message; }
}

const loadScript = () => new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = fail;
  document.head.append(s);
});

/** Called whenever the login screen opens. Without a client id, or offline, the password form simply stays alone. */
export async function showGoogle(onEnter) {
  enter = onEnter;
  if (started) return;
  started = true;
  try {
    const id = await authApi.googleClientId();
    if (!id) return;
    await loadScript();
    google.accounts.id.initialize({ client_id: id, callback: onGoogle });
    $('gbox').hidden = !$('gf').hidden;
    google.accounts.id.renderButton($('gbtn'), {
      theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(400, Math.max(200, Math.floor($('gbtn').clientWidth)))
    });
  } catch { started = false; }
}

$('gback').addEventListener('click', () => askName(false));
$('gf').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await clientState.googleRegister(credential, $('gu').value); } catch (err) { $('gerr').textContent = err.message; return; }
  askName(false);
  enter();
});
