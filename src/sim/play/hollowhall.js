// HOLLOWHALL: the Waxwright, a torch to the six braziers, four bells, three wisps, three souls, the Great Candle.

import { hollowhall as world, Y, WAX, MAUS, BRAZIER, land, fireStrength, WISPS_WANTED, DIG } from '../hollowhall.js';

const count = list => list.filter(Boolean).length;

/** A lit torch in hand: a stick if need be, then the nearest ghost-fire. */
function* torch(h) {
  const m = land(), ws = h.ws;
  for (let tries = 0; !h.me.torch && tries < 8; tries++) {
    if (!h.me.stick) {
      const sticks = m.sticks.map(([x, y], k) => ({ x, y: Y(ws, y), k })).filter(s => !ws.taken[s.k]);
      yield* h.go(h.closest(sticks), 25);
    }
    const fires = m.fires.map(([x, y], k) => ({ x, y: Y(ws, y), k })).filter(f => fireStrength(ws, f.k) >= 0.25);
    yield* h.go(h.closest(fires), 40);
  }
}

export function* hollowhall(h) {
  for (let tries = 0; !h.ws.done && tries < 120; tries++) {
    const ws = h.ws, next = world.next(ws, h.me);
    if (!next) break;
    const at = { x: next[0], y: next[1] }, lit = count(ws.lit), houses = count(ws.bells);
    if (!ws.lantern && lit === 0) yield* h.go(at, 50);
    else if (lit < 6) {
      yield* torch(h);
      const bowl = h.closest(BRAZIER.map(([x, y], k) => ({ x, y: Y(ws, y), k })).filter(b => !ws.lit[b.k]));
      yield* h.go(bowl, 55);
    } else if (houses < 4) yield* h.go(at, 60);
    else if (count(ws.caught) < WISPS_WANTED) {
      yield* torch(h);
      const k = ws.wisps.indexOf(h.closest(ws.wisps.filter((w, i) => !ws.caught[i])));
      yield* h.walk(() => ws.wisps[k], 600, () => !h.me.torch);
      yield* h.chase(() => ws.wisps[k], 36, () => !h.me.torch);
      yield* h.use();
    } else if (ws.freed < 3) {
      const souls = land().souls.map(([x, y], k) => ({ x, y: Y(ws, y), k })).filter(s => (ws.dug[s.k] ?? 0) < DIG);
      const grave = h.closest(souls), freed = ws.freed;
      yield* h.work(grave, 25, () => ws.freed > freed, DIG + 40);
    } else if (!ws.wick) yield* h.go({ x: WAX[0], y: Y(ws, WAX[1]) }, 50);
    else {
      yield* h.go({ x: MAUS[0], y: Y(ws, MAUS[1]) + 60 }, 70);
      yield* h.answer(0); // let the souls go free
    }
    yield* h.wait(20);
  }
}