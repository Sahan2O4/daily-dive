/* ---------- ui/tin.js ----------
   The sardine tin: the game's signature picture. It has one place for every fish
   in the pond and fills up with the ones you caught. Also draws the player avatars.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
const COLORS = ['#ff7a45', '#35b6e6', '#ff5f8f', '#ffc93c', '#4fcf9f'];
const BODY = 'M0-46C13-33 14 6 5 29L13 45Q6 41 0 41T-13 45L-5 29C-14 6-13-33 0-46z';

export const sardine = (c) => `<path d="${BODY}" fill="${c}"/><path d="M0-46C13-33 14 6 5 29L0 32z" fill="#fff" opacity=".34"/><path d="M-9.5-20Q0-13 9.5-20" fill="none" stroke="#0d2746" stroke-width="2.4" opacity=".55"/><path d="M-7-4q3.5 4 7 0t7 0M-6 9q3 4 6 0t6 0" fill="none" stroke="#0d2746" stroke-width="2" opacity=".28"/><circle cx="-4.5" cy="-29" r="4" fill="#fff"/><circle cx="-4.5" cy="-29.5" r="2.1" fill="#0d2746"/>`;

export function tinSvg(total, caught, label) {
  const n = Math.max(3, Math.min(total, 14)), w = 44 + n * 30, off = (n - Math.min(total, 14)) * 15;
  const fish = Array.from({ length: Math.min(total, 14) }, (_, i) => {
    const got = i < caught, turn = i % 2 ? 180 : 0;
    return `<g transform="translate(${37 + off + i * 30} 74) rotate(${turn})"><g class="${got ? 'tin-fish' : ''}" style="--i:${i}">${got ? sardine(COLORS[i % 5]) : `<path d="${BODY}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="2" stroke-dasharray="4 5"/>`}</g></g>`; }).join('');
  return `<svg class="tin" viewBox="0 0 ${w} 148" role="img" aria-label="${label}"><rect x="2" y="7" width="${w - 4}" height="139" rx="42" fill="#7f93a8"/><rect x="2" y="2" width="${w - 4}" height="139" rx="42" fill="#e6eef5"/><rect x="7" y="7" width="${w - 14}" height="129" rx="37" fill="none" stroke="#b4c4d3" stroke-width="2.5"/><rect x="13" y="13" width="${w - 26}" height="117" rx="31" fill="#0b3f86"/><path d="M13 44a31 31 0 0 1 31-31h${w - 88}a31 31 0 0 1 31 31q0-20-31-20H44q-31 0-31 20z" fill="#062a5e"/>${fish}</svg>`;
}

/* avatar: a fish on a round label; the colours come from the name, so a player always looks the same */
const SETS = [['#ffc93c', '#ef4a34'], ['#4fcf9f', '#0d4fa8'], ['#ff8fb0', '#7a2fb0'], ['#8fd8ff', '#ff7a45'], ['#ffd9a0', '#0d8f8a'], ['#c9b8ff', '#e0447c']];
export function avatarSvg(seed) {
  seed = Math.imul(seed, 0x9e3779b1) >>> 12; const [bg, c] = SETS[seed % SETS.length], stripe = (seed >>> 7) % 3;
  const mark = ['<path d="M-4-17q7 17 0 34M9-15q6 15 0 30" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/>', '<g fill="#fff" opacity=".9"><circle cx="-8" cy="-6" r="3.5"/><circle cx="2" cy="4" r="3.5"/><circle cx="-10" cy="8" r="2.5"/></g>', '<path d="M-24 1Q0-6 14 2 0 10-24 1z" fill="#fff" opacity=".85"/>'][stripe];
  return `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40" fill="${bg}"/><path d="M.8 48q9.8-7 19.6 0t19.6 0 19.6 0 19.6 0A40 40 0 0 1 .8 48z" fill="#fff" opacity=".35"/><g transform="translate(43 40)"><path d="M-20 0-37-15q7 15 0 30z" fill="${c}"/><path d="M-10-12Q0-28 13-12z" fill="${c}"/><ellipse rx="27" ry="18" fill="${c}"/>${mark}<circle cx="16" cy="-4" r="5.5" fill="#fff"/><circle cx="17.5" cy="-4" r="2.8" fill="#0d2746"/><path d="M20 7q-4 3-8 1" fill="none" stroke="#0d2746" stroke-width="2" stroke-linecap="round"/></g></svg>`;
}
