// THE STORY (web only). The Puppet Master holds the worlds on strings. A short opening hints at it, one picture marks
// the last world coming into reach, and it ends in heaven, where you take his strings or take wings. Either way you are god now: with the mask an evil one
// (the evil ending), with the wings a good one. It is only truly finished when the Ark is full. No drawing, no input; plain data in state.story.

import { PLANETS } from './starchart.js';
import { ask } from './choice.js';
import { RANKS } from './haul.js';

export const ENDINGS = { // one for each thing you can take from him (see TAKES below)
  pen: { name: 'THE EVIL GOD', thing: 'HIS MASK AND HAT', ask: 'TAKE HIS MASK AND HAT AND BE GOD AS HE WAS, EVERY WORLD ON YOUR STRINGS? (NO WINGS FOR YOU)' },
  wings: { name: 'THE GOOD GOD', thing: 'THE WINGS', ask: 'TAKE THE WINGS AND BE GOD, A GOOD ONE, WITH EVERY WORLD LEFT FREE? (NO STRINGS FOR YOU)' },
};
export const CHOICES = Object.keys(ENDINGS);
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const say = (player, text) => { player.notice = text; player.noticeId++; };

export function story(state) {
  state.story ??= { endings: [], began: false, called: false, whole: false, show: null };
  const s = state.story;
  if (s.pages) { delete s.pages; delete s.seen; delete s.note; } // a save from the days of the Atlas
  return s;
}

/** Asks every screen to play a cinematic. */
function show(s, id) { s.show = { n: (s.show?.n ?? 0) + 1, id }; }

export function storyTick(state) {
  if (state.school || state.phase !== 'playing') return;
  const s = story(state);
  if (!s.began) {
    if (state.tick < 40) return;
    s.began = true;
    if (!state.progress.done.some(n => n !== 'Primer')) show(s, 'prologue'); // a game only just begun
    return;
  }
  if (state.tick % 25) return;
  if (!s.called && !state.progress.beaten && PLANETS.every(n => n === 'Empyrean' || state.progress.done.includes(n))) {
    s.called = true;
    show(s, 'onelast');
  }
  // the true ending needs the Ark full AND every planet mapped to its last rank (the Long Haul, haul.js)
  if (!s.whole && state.ark?.done && PLANETS.every(n => n === 'Primer' || (state.worlds[n]?.haul?.rank ?? 0) >= RANKS)) {
    s.whole = true;
    s.endings.push('all');
    show(s, 'all');
  }
}

/** Hovermode's skip: the finale of a game with the Ark full, now (hover.js fills the tubes). */
export function everythingNow(state) {
  const s = story(state);
  s.began = s.called = s.whole = true;
  if (!s.endings.includes('all')) s.endings.push('all');
  show(s, 'all');
}

// ---- what you take from him, lying below the gates: his face and hat, or the wings ----

export const TAKES = { mask: [16070, 12650], wings: [16330, 12650] };
const ENDING_OF = { mask: 'pen', wings: 'wings' };

export function takeTarget(ws, player) {
  if (!ws.won || ws.took) return null;
  for (const [what, [x, y]] of Object.entries(TAKES)) {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d <= 80) return { take: what, d, x, y };
  }
  return null;
}

export function takeUse(state, ws, player) {
  const t = takeTarget(ws, player);
  if (!t) return false;
  const e = ENDINGS[ENDING_OF[t.take]];
  say(player, e.thing);
  ask(player, `take_${t.take}`, e.ask, 'TAKE', 'NOT YET');
  return true;
}

/** The answer. One or the other, once: and that is how your story ends. True if it was this question. */
export function takeChoose(state, ws, player, k) {
  const id = player.choice?.id;
  if (!id?.startsWith('take_')) return false;
  player.choice = null;
  const what = id.slice(5);
  if (k !== 0 || !ENDING_OF[what] || ws.took) return true;
  ws.took = state.progress.took = what;
  for (const p of Object.values(state.players)) p.worn = true;
  const s = story(state), end = ENDING_OF[what];
  if (!s.endings.includes(end)) s.endings.push(end);
  ws.endings = s.endings.filter(e => e !== 'all');
  show(s, end);
  tell(player, what === 'mask' ? 'YOU ARE GOD NOW. Not a kind one: every world hangs from your hand. His face fits. The hat sits exactly where you put it. Press G and his tentacles pour out and carry you, with two yellow strings to catch what you can see and set it down somewhere else; press R and you see every world and boss under your hands; press Q to take it off, or put it on, anywhere.'
    : 'YOU ARE GOD NOW, and a good one: you hold no strings. The wings open behind you. Hold a way and you fly faster and faster, and flowers come up where you have flown; press Q to fold your wings away, or open them, anywhere.',
    ...(s.whole ? [] : ['To finish it for good: fill every tube of the Ark (press U).']));
  return true;
}
