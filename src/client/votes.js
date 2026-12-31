// What you think of each picture in the slideshow: yes (it stays), change (draw it again) or no (take it out).
// Kept in this browser. On the maker's own computer (localhost) every answer also goes straight to a file there.

const KEY = 'unmapped.votes', HERE = typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname);
export const WORDS = ['yes', 'change', 'no'];
let votes = null, sent = '', state = HERE ? 'SENT TO CLAUDE BY ITSELF' : '';
// What the slideshow holds: what is new since you last answered.
const ROUND = 5, NEW_ONES = ['Lodestone', 'Mossvale'];
const stale = [];
/** Is this slide new? (The slideshow holds only the planets you have not been asked about.) */
export const drawnAgain = s => NEW_ONES.includes(s.planet);
function drop(v) { for (const id of stale) if (v[id] !== 'yes') delete v[id]; return v; }
function all() {
  if (votes) return votes;
  try { votes = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { votes = {}; }
  let old = 0; try { old = +localStorage.getItem(KEY + '.round') || 0; } catch { /* no store */ }
  const first = old < ROUND; if (first) { drop(votes); try { localStorage.setItem(KEY, JSON.stringify(votes)); localStorage.setItem(KEY + '.round', ROUND); } catch { /* no store */ } }
  if (HERE) fetch('votes.json').then(r => (r.ok ? r.json() : {})).then(old => { votes = { ...(first ? drop(old) : old), ...votes }; fresh = true; }, () => {});
  return votes;
}
let fresh = false;
/** True once, when the answers of before have come in. */
export const cameIn = () => { all(); const f = fresh; fresh = false; return f; };
/** A slide by a name that stays the same when the order changes. */
export const idOf = s => [s.planet, s.piece ? s.group : 'BIOME', s.name].join('|');
export const voteOf = s => all()[idOf(s)] ?? null;
export function vote(s, word) {
  const v = all(), id = idOf(s); v[id] = word;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* a full or closed store: they last until the page closes */ }
  if (HERE) { const body = JSON.stringify(v); if (body !== sent) fetch('votes', { method: 'POST', body }).then(r => { state = r.ok ? 'SENT TO CLAUDE BY ITSELF' : 'NOT SENT: PRESS P TO COPY'; if (r.ok) sent = body; }, () => { state = 'NOT SENT: PRESS P TO COPY'; }); }
  return v[id] ?? null;
}
export const voteState = () => state;
/** The answers that ask for work, as text to paste in the chat. */
export function copyVotes() {
  const v = all(), of = w => Object.entries(v).filter(([, x]) => x === w).map(([id]) => id.split('|').filter((_, i) => i !== 1).join(': '));
  const text = `UNMAPPED, WHAT I THINK\nCHANGE:\n${of('change').join('\n') || '(none)'}\n\nNO, TAKE OUT:\n${of('no').join('\n') || '(none)'}\n\nYES: ${of('yes').length}`;
  navigator.clipboard?.writeText(text).then(() => { state = 'COPIED: PASTE IT IN THE CHAT'; }, () => { state = 'COULD NOT COPY'; });
}
