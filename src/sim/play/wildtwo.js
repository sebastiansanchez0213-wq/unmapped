// Auto play on Lodestone and Mossvale: one job of the notepad after the other.

import * as S from '../wildtwo.js';

const rest = function* (h, n) { for (let t = 0; t < n; t++) { h.keys(); yield; } };
function* press(h, [x, y], r = 40) { yield* h.walk({ x, y }, r); yield* h.use(); yield* rest(h, 12); }
function* leap(h, at) { yield* press(h, at, 36); for (let t = 0; t < 300 && h.me.fling; t++) { h.keys(); yield; } }

export function* lodePlay(h) {
  for (let n = 0; n < 60 && !h.ws.won && h.me.area === 'planet'; n++) {
    const ws = h.ws;
    if (ws.step === 1) yield* press(h, S.MAGNET, 40);
    else if (ws.step === 2) {
      const i = ws.dug.findIndex(k => k < S.PULLS), isle = i < 3, [px, py] = isle ? S.POOLS[i] : [0, 0], onIsle = () => Math.hypot(h.me.x - px, h.me.y - py) <= S.INNER;
      if (isle && !onIsle()) yield* leap(h, S.POSTS[i].bank);
      if (isle && !onIsle()) continue;
      while (h.ws.dug[i] < S.PULLS && h.me.area === 'planet') {
        const had = h.ws.dug[i];
        yield* press(h, S.standAt(i), 40);
        for (let t = 0; t < S.PULL + 60 && h.ws.pull; t++) { h.keys(); yield; }
        if (h.ws.dug[i] === had) break;
      }
      if (isle && h.ws.dug[i] >= S.PULLS) yield* leap(h, S.POSTS[i].isle);
    } else yield* press(h, [S.NEEDLE[0], S.NEEDLE[1] + 100], 30);
  }
}
export function* mossPlay(h) {
  for (let n = 0; n < 80 && !h.ws.won && h.me.area === 'planet'; n++) {
    const ws = h.ws;
    if (ws.step === 0 || (ws.step < 3 && !ws.pouch)) yield* press(h, [S.POWDER[0], S.POWDER[1] + 60], 50);
    else if (ws.step === 1) yield* press(h, S.RING[ws.ring.indexOf(false)], 40);
    else if (ws.step === 2) yield* press(h, S.ROOTS[ws.roots.indexOf(false)], 40);
    else yield* press(h, S.BERRY[ws.berries.indexOf(false)], 40);
  }
}
