// Auto play in Fathom: it swims, with the same keys you have. One step of the story after the other, wherever it stands now.

import { fathom, Lay as L, Rooms as R, SHADES, shadeAt, ray, CHOIR, BELLS, TUNES, right } from '../fathom.js';
import { NAV } from './nav.js';

const { FEET, LIGHT } = L;
const free = (x, y) => Math.hypot(x - L.PAD.x, y - L.PAD.y) > 700;

/** Straight at it, letting go in time to drift to a stop there. */
function* swim(h, x, y, { tol = 30, until, max = 3000 } = {}) {
  for (let t = 0; t < max && h.me.area === 'planet'; t++) {
    if (until?.()) break;
    const p = h.me, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), v = p.drift ?? { x: 0, y: 0 };
    if (d < tol && Math.hypot(v.x, v.y) < 1.2) break;
    const ex = dx - v.x * 15, ey = dy - v.y * 15, m = Math.max(5, tol * 0.3), a = Math.abs(ex), b = Math.abs(ey);
    h.keys(a > m && a > b * 0.3 ? Math.sign(ex) : 0, b > m && b > a * 0.3 ? Math.sign(ey) : 0, false, d > 260 && !p.winded);
    yield;
  }
  h.keys();
  return Math.hypot(h.me.x - x, h.me.y - y) < tol + 20;
}
const until = function* (h, done, max = 900) { for (let t = 0; t < max && !done(); t++) { h.keys(); yield; } };

NAV.Fathom = { // over the roofs, in a straight line; only round the ship by the ordinary way
  should: (h, g) => free(h.me.x, h.me.y) || free(g.x, g.y),
  *go(h, goal, r, stop) {
    if (R.roomAt(h.me.x, h.me.y)) yield* outOfDoors(h);
    for (let n = 0; n < 40 && goal() && !stop?.() && h.me.area === 'planet'; n++) {
      const g = goal(), far = Math.hypot(g.x - h.me.x, g.y - h.me.y);
      if (far <= r) return true;
      if (!free(g.x, g.y) && far < 560) { // the last bit, beside the ship
        if (free(h.me.x, h.me.y)) { yield* swim(h, L.PAD.x + (h.me.x < L.PAD.x ? -420 : 420), g.y, { tol: 60, max: 600, until: stop }); }
        return yield* h.walk(goal, r, stop);
      }
      yield* swim(h, g.x, g.y, { tol: Math.max(8, r * 0.7), max: 400, until: () => stop?.() || (!free(g.x, g.y) && Math.hypot(g.x - h.me.x, g.y - h.me.y) < 540) });
    }
    return false;
  },
};

const settle = function* (h) { yield* until(h, () => !h.ws.show && !h.me.hop, 900); };
const isle = h => L.onIsle(h.me.x, h.me.y + FEET), ledge = h => L.onLedge(h.me.x, h.me.y + FEET);
function* tube(h, i) {
  const [x, y] = L.FLOWS[i].p[0];
  yield* swim(h, x, y - FEET, { tol: 20, max: 700, until: () => h.me.fa?.in === 'flow' });
  yield* until(h, () => h.me.fa?.in !== 'flow', 400);
  yield* h.wait(12);
}
function* shell(h, i, open, side) {
  const s = L.SHELLS[i];
  yield* swim(h, s.x + side, s.y + 10, { tol: 40 });
  if (h.ws.gates[i] !== open && fathom.target(h.state, h.ws, h.me)?.gate === i) yield* h.use();
}
function* throwAcross(h, v, g) { // over a chimney until it blows, and then swim while it holds you up
  yield* swim(h, v.x, v.y - FEET, { tol: 24, max: 900 });
  yield* until(h, () => h.me.fa?.high > 0, 400);
  yield* swim(h, g[0], g[1] - FEET, { tol: 60, max: 400, until: () => !(h.me.fa?.high > 0) });
  yield* h.wait(30);
}
function* outOfDoors(h) {
  for (let n = 0; n < 6 && R.roomAt(h.me.x, h.me.y); n++) {
    const k = R.roomAt(h.me.x, h.me.y), r = R.ROOMS[k];
    if (!r.out) { yield* stairs(h, 'down'); continue; }
    yield* swim(h, r.cx, r.y + r.h - 60, { tol: 20, max: 600 });
    for (let t = 0; t < 90 && !h.me.hop; t++) { h.keys(0, 1); yield; }
    yield* h.wait(40);
  }
}
function* stairs(h, way) {
  const k = R.roomAt(h.me.x, h.me.y), s = R.stairs(k, way);
  if (!s) return;
  yield* swim(h, s.x, R.ROOMS[k].y + 40, { tol: 24, max: 600 });
  yield* h.use();
  yield* h.wait(40);
}
function* door(h, id) {
  if (R.roomAt(h.me.x, h.me.y) === id) return;
  yield* outOfDoors(h);
  const d = R.DOORS.find(q => q.id === id);
  yield* swim(h, d.x, d.y + 6, { tol: 30 });
  if (fathom.target(h.state, h.ws, h.me)?.door === id) yield* h.use();
  yield* h.wait(40);
}

const STEPS = [
  function* ollo(h) { // stand between him and the light
    const x = () => h.ws.ollo.x;
    if (!free(h.me.x, h.me.y)) { // out to the side of the ship first, never across the hatch
      const side = L.PAD.x + (x() + 200 > L.PAD.x ? 420 : -420);
      yield* swim(h, side, h.me.y, { tol: 40, max: 500 });
      yield* swim(h, side, 5686, { tol: 40, max: 500 });
    }
    yield* swim(h, x() + 200, 5686, { tol: 22 });
    yield* swim(h, x() + 66, 5686, { tol: 22 });
    yield* until(h, () => h.ws.step > 0 || !(x() + 20 < h.me.x && h.me.x < x() + 110), 1000);
  },
  function* loft(h) { // three shells and three currents up to the net loft
    const at = isle(h);
    if (at < 0) {
      if (h.me.x < 4500) { // a stream carries you over the town
        const [a, b] = L.STREAMS[0].p[0];
        yield* swim(h, a + 40, b - 30, { tol: 40 });
        for (let t = 0; t < 1600 && h.me.x < 6300 && (t < 40 || h.me.fa?.in === 'stream'); t++) { h.keys(1, 0); yield; }
      }
      yield* shell(h, 0, true, 20);
      if (h.ws.gates[0]) yield* tube(h, 0);
    } else if (at === 0) { yield* shell(h, 2, true, 20); yield* tube(h, 1); }
    else if (at === 1) { yield* shell(h, 1, false, -20); yield* tube(h, 2); }
    else yield* tube(h, 4);
  },
  function* choir(h) {
    if (isle(h) === 2) yield* tube(h, 4);
    const c = h.ws.choir;
    if (!c) { yield* swim(h, CHOIR.x - 10, CHOIR.y + 50, { tol: 40 }); yield* h.use(); return; }
    if (c.st !== 'you') { yield* h.wait(5); return; }
    const n = TUNES[c.round][c.i], b = BELLS[n];
    yield* swim(h, b.x, b.y - 4, { tol: 16, max: 400 });
    if (fathom.target(h.state, h.ws, h.me)?.bell !== n) yield* swim(h, b.x, b.y - 4, { tol: 8, max: 300 });
    if (fathom.target(h.state, h.ws, h.me)?.bell === n) yield* h.use();
  },
  function* glim(h) { // beside her, slowly
    const s = h.ws.glim;
    if (!s?.go) { yield* swim(h, 5560, 3130, { tol: 40 }); yield* h.wait(20); return; }
    const dx = s.x + 20 - h.me.x, dy = s.y + 40 - h.me.y;
    h.keys(Math.abs(dx) > 20 ? Math.sign(dx) : 0, Math.abs(dy) > 20 ? Math.sign(dy) : 0);
    yield;
  },
  function* fire(h) {
    if (h.me.y < 4500 && h.me.x > 7000) { yield* swim(h, 8470, 1860, { tol: 60 }); yield* swim(h, 8420, 4700, { tol: 60 }); }
    const i = ledge(h);
    if (i === 4) { yield* swim(h, L.FIRE.x, L.FIRE.y - 20, { tol: 30 }); yield* h.hold(() => h.ws.fire, 120); return; }
    if (i < 0 && h.me.y < L.VENTS[0].y - 200) yield* swim(h, L.VENTS[0].x, L.VENTS[0].y - 60, { tol: 30 });
    yield* throwAcross(h, L.VENTS[i + 1], L.LEDGES[i === 5 ? 0 : i < 0 ? 1 : i + 1]);
  },
  function* names(h) { // every child's shell has its mother's shape and its father's marks
    const i = ledge(h), room = R.roomAt(h.me.x, h.me.y);
    if (!room && i >= 0) { yield* throwAcross(h, L.VENTS[i + 1], i === 4 ? [7680, 8500] : L.LEDGES[i === 5 ? 0 : i + 1]); return; }
    if (room !== 'hall' && room !== 'hall2') { yield* door(h, 'hall'); return; }
    const n = [0, 1, 2].find(k => !right(h.ws, k)), q = R.FAMILY[n], H = R.ROOMS[room];
    if (!q) return;
    const want = R.SHELF.findIndex(([a, b]) => a === q.shape && b === q.mark), have = h.me.fa.shell === want;
    if (room === 'hall' && !have) yield* stairs(h, 'up');
    else if (room === 'hall2' && have) yield* stairs(h, 'down');
    else { yield* swim(h, H.cx + (have ? q.x : R.shelfX(want)), H.y + (have ? 24 : 20), { tol: 16, max: 600 }); yield* h.use(); }
  },
  function* plain(h) { // from shade to shade, looking where the light is
    if (R.roomAt(h.me.x, h.me.y)) yield* outOfDoors(h);
    if (h.me.x < 10300) { yield* swim(h, 10460, 5574, { tol: 40 }); return; }
    const p = h.me, order = [0, 3, 5, 8, 10, 13, 15];
    if (p.fa.lure) { h.keys(-1, 0); yield; return; }
    if (Math.hypot(LIGHT.x - p.x, LIGHT.y - p.y) < 185) { yield* h.use(); return; }
    const here = shadeAt(p.x, p.y + FEET), at = here >= 0 ? order.findLastIndex(k => k <= here) : order.findLastIndex(k => SHADES[k].x + 60 < p.x);
    const a = ray(h.ws), b = ray({ t: h.ws.t + 5 }), mine = Math.atan2(p.y + FEET - LIGHT.y, p.x - LIGHT.x), my = mine < 0 ? mine + 2 * Math.PI : mine;
    const leaving = (my - a) * Math.sign(b - a) < 0 && Math.abs(my - a) > 0.14 && Math.abs(my - a) < 0.5;
    if (here >= 0 && !leaving) { h.keys(); yield; return; }
    const s = SHADES[order[at + 1]];
    yield* swim(h, s ? s.x + Math.cos(s.a) * s.mark : LIGHT.x - 150, (s ? s.y + Math.sin(s.a) * s.mark : LIGHT.y + FEET) - FEET, { tol: 26, max: 500, until: () => h.me.fa.lure > 0 || !!h.me.hop });
  },
  function* lamp(h) { // home with everybody, and light it
    if (R.roomAt(h.me.x, h.me.y) !== 'tower') { if (h.me.x > 10350 && h.me.x < 16000) yield* swim(h, 10300, 5560, { tol: 60 }); yield* door(h, 'tower'); return; }
    const r = R.ROOMS.tower;
    yield* swim(h, r.cx, r.y + 170, { tol: 20, max: 500 });
    if (fathom.target(h.state, h.ws, h.me)?.act === 'great') yield* h.use();
    yield* h.wait(20);
  },
];

export function* fathomPlay(h) {
  for (let n = 0; n < 60000 && !h.ws.won && h.me.area === 'planet'; n++) {
    yield* settle(h);
    yield* (STEPS[h.ws.step] ?? STEPS[7])(h);
  }
  yield* settle(h);
}
