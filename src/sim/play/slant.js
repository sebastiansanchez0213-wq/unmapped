// SLANT, auto play: an ordinary walk over ledges and ladders. Talk to the Elder, bring the moss, light the lamps, take Rollo
// home, answer the riddle, and set the four teeth in the Turnwheel. (The camera turn is only how it is drawn: the world
// the bot walks is the plain top-down one in sim/slant.js.)

import * as S from '../slant.js';

const npc = id => S.NPCS.find(n => n.id === id);
const where = (h, id) => () => S.npcAt(npc(id), h.ws.t);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Walk to somebody and speak, until `done()`; a question is answered with `answer`. */
function* talk(h, id, done, answer = 0, tries = 5) {
  for (let i = 0; i < tries && !done(); i++) {
    yield* h.far(S.npcAt(npc(id), h.ws.t), 60);
    yield* h.walk(where(h, id), 50);
    yield* h.use();
    if (h.me.choice) yield* h.answer(answer);
  }
}

function* tap(h, to, done, r = 40, tries = 4) {
  for (let i = 0; i < tries && !done(); i++) {
    yield* h.far(typeof to === 'function' ? to() : to, 90);
    yield* h.walk(to, r);
    yield* h.use();
  }
}

export function* slant(h) {
  const ws = h.ws;
  yield* talk(h, 'askew', () => ws.elder);
  yield* talk(h, 'fern', () => ws.errand >= 1);
  for (let i = 0; i < 12 && ws.errand === 1 && ws.moss < 5; i++) {
    const left = S.MOSS.filter(m => !ws.gone['m' + m.i]);
    if (!left.length) break;
    const m = h.shortest(left, 60);
    yield* tap(h, m, () => ws.gone['m' + m.i], 40, 3);
  }
  yield* talk(h, 'fern', () => ws.errand === 2 || ws.moss < 5);
  yield* talk(h, 'wick', () => ws.lamp >= 1);
  for (let i = 0; i < 3; i++) if (ws.lamp === 1) yield* tap(h, S.LAMPS[i], () => ws.lamps[i], 40, 3);
  yield* talk(h, 'level', () => ws.riddle === 1, 0);
  ws.stones ??= [false, false, false];
  for (let i = 0; i < 3; i++) yield* tap(h, S.STONES[i], () => ws.stones[i], 40, 4);
  if (ws.kid.s === 0) yield* tap(h, S.ROLLO, () => ws.kid.s !== 0, 50);
  for (let i = 0; i < 6 && ws.kid.s === 1; i++) {
    yield* h.far(S.HOME, 150);
    yield* h.wait(120);
  }
  for (let i = 0; i < 6 && !ws.turned; i++) yield* tap(h, { x: S.WHEEL.x, y: S.WHEEL.y - 160 }, () => ws.turned, 30, 1);
}

/** The optional rows: the six sights, the three wall-striders, the hook. */
export function* slantAll(h) {
  const ws = h.ws;
  for (let i = 0; i < S.SIGHTS.length; i++) {
    const s = S.SIGHTS[i];
    for (const [dx, dy] of [[0, 90], [0, -90], [90, 0], [-90, 0]]) if (!ws.seen[i]) yield* tap(h, { x: s.x + dx, y: s.y + dy }, () => ws.seen[i], 30, 1);
  }
  for (let k = 0; k < S.STRIDERS.length; k++) {
    for (let i = 0; i < 6 && !ws.gifted[k]; i++) {
      yield* h.far(S.striderAt(k, ws.t), 100);
      yield* h.walk(() => S.striderAt(k, ws.t), 40);
      yield* h.use();
    }
  }
  yield* talk(h, 'tilly', () => !!ws.owned.hook, 0, 6);
  void dist;
}
