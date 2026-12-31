// Auto play in Coldcourt: door by door through the castle, and then the Crown.

import { coldcourt as spec, route, eyes, PARTS } from '../coldcourt.js';
import * as M from '../coldcourtmap.js';
import * as K from '../coldcourtking.js';
import * as S from '../coldcourtstaff.js';
import { findPath } from './path.js';
import { NAV } from './nav.js';

const { FOLK, SPOTS, LIFTS, FLOORS, SUITS, KINGS, PIPES } = M;
const cold = h => h.me.cold ?? {}, room = p => M.roomAt(p.x, p.y) ?? 'out', gap = (h, [x, y]) => Math.hypot(h.me.x - x, h.me.y - y);
const until = function* (h, done, max = 900) { for (let t = 0; t < max && !done(); t++) { h.keys(); yield; } };
const busy = h => cold(h).show > 0 || !!cold(h).go || h.me.frozen > 5;

/** To another room: the way there goes door by door. */
let plain = false;
function* walk(h, to, r, stop) { plain = true; try { return yield* h.walk(to, r, stop); } finally { plain = false; } }
NAV.Coldcourt = {
  should: (h, g) => !plain && (room(h.me) !== room(g) || M.homeAt(h.me.x, h.me.y) >= 0),
  *go(h, goal, r, stop) {
    for (let n = 0; n < 40 && goal() && !stop?.() && h.me.area === 'planet' && !h.me.king; n++) {
      yield* until(h, () => !busy(h), 600);
      const g = goal(), to = room(g), here = room(h.me);
      if (here === to || Math.hypot(g.x - h.me.x, g.y - h.me.y) <= r) return yield* walk(h, goal, r, stop);
      const d = route(h.ws, h.me, to, [g.x, g.y]);
      yield* walk(h, d, 30, () => stop?.() || busy(h) || room(h.me) === to);
      if (d.x === g.x && d.y === g.y) return Math.hypot(g.x - h.me.x, g.y - h.me.y) <= r;
      if (gap(h, [d.x, d.y]) < 34 && room(h.me) === here) { // in the doorway: a few steps more, whichever way leads on
        const e = route(h.ws, h.me, to, [g.x, g.y]);
        if (e.x === d.x && e.y === d.y) yield* walk(h, d, 8, () => stop?.() || room(h.me) !== here);
      }
    }
    return false;
  },
};
/** Go there and stay there, whatever interrupts it. */
function* to(h, [x, y], r = 30, done = null) {
  for (let n = 0; n < 25 && !done?.() && !(gap(h, [x, y]) <= r && !busy(h)); n++) {
    yield* until(h, () => !busy(h), 700);
    yield* h.walk({ x, y }, r, () => done?.() || busy(h));
    yield;
  }
}

/** With the soup: gently, on a path, and out of everybody's way. */
function* carry(h) {
  for (let n = 0; n < 20 && cold(h).soup && h.ws.step === 1; n++) {
    const goal = room(h.me) === 'yard' ? { x: SPOTS.hatch[0], y: SPOTS.hatch[1] + 50 } : route(h.ws, h.me, 'yard', SPOTS.hatch);
    const path = findPath(h.blocked(), h.me, goal, 24, 60000);
    for (let t = 0; t < 1500 && cold(h).soup; t++) {
      const p = h.me, v = p.drift ?? { x: 0, y: 0 };
      while (path.length > 1 && Math.hypot(path[0].x - p.x, path[0].y - p.y) < 60) path.shift();
      if (path.length <= 1 && Math.hypot(goal.x - p.x, goal.y - p.y) < 30) break;
      const near = room(p) === 'yard' && S.YARD.flatMap(q => S.crewAt(h.ws, q)).some(m => m.pose !== 'fall' && m.pose !== 'lost' && Math.hypot(m.x - p.x - v.x * 14, (m.y - p.y - v.y * 14) * 1.2) < 58);
      if (near) { h.keys(Math.abs(v.x) > 0.3 ? -Math.sign(v.x) : 0, Math.abs(v.y) > 0.3 ? -Math.sign(v.y) : 0); yield; continue; }
      const at = path[0] ?? goal, gx = at.x - p.x - v.x * 9, gy = at.y - p.y - v.y * 9, m = Math.hypot(gx, gy);
      h.keys(Math.abs(gx) > m * 0.38 && Math.abs(gx) > 4 ? Math.sign(gx) : 0, Math.abs(gy) > m * 0.38 && Math.abs(gy) > 4 ? Math.sign(gy) : 0);
      yield;
    }
  }
  h.keys();
}

/** The pushes that take a tub from where it is to the end of its canal. */
function pushes(k, i0, j0) {
  const slide = (i, j, dx, dy) => { for (;;) { const c = M.cellAt(k, i + dx, j + dy); if (c === null || c === '#') return [i, j]; i += dx; j += dy; if (c === 'E') return [i, j]; } };
  const from = { [[i0, j0]]: null }, todo = [[i0, j0]];
  while (todo.length) {
    const a = todo.shift();
    if (M.cellAt(k, ...a) === 'E') { const way = []; for (let q = a; from[q]; q = from[q][0]) way.unshift(from[q][1]); return way; }
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = slide(...a, ...d); if (!(b in from)) { from[b] = [a, d]; todo.push(b); } }
  }
  return [];
}

const STEPS = [
  function* gate(h) {
    const { ws } = h;
    if (ws.part === 1) { yield* to(h, [7760, 6766], 10); for (let t = 0; t < 40 && ws.wipe < 1; t++) { h.keys(t % 40 < 20 ? 1 : -1, 0); yield; } return; }
    if (ws.part === 2) { yield* to(h, [SPOTS.ticket[0], SPOTS.ticket[1] + 30], 30); yield* h.use(); return; }
    if (ws.part === 3) return yield* h.wait(10);
    yield* to(h, [FOLK.guard[0], FOLK.guard[1] + 34], 30); yield* h.use();
    yield* until(h, () => !(ws.gate > 0 && ws.gate < 1), 100);
  },
  function* soup(h) {
    if (!cold(h).soup) { yield* to(h, [SPOTS.bowl[0], SPOTS.bowl[1] + 50], 40); yield* h.use(); return; }
    yield* carry(h);
  },
  function* laundry(h) {
    const b = cold(h).tub;
    if (!b) { const k = Math.min(2, h.ws.wash); yield* to(h, M.dock(k, false), 40); yield* h.use(); return; }
    const [d] = pushes(b.k, b.i, b.j);
    if (!d) { yield* h.hold(() => !cold(h).tub || cold(h).tub.back < 0, 80); return; }
    for (let t = 0; t < 4; t++) { h.keys(...d); yield; }
    yield* until(h, () => { const q = cold(h).tub, m = q && M.cellMid(q.k, q.i, q.j); return !q || (q.x === m[0] && q.y === m[1]); }, 200);
    yield* h.wait(12);
  },
  function* portraits(h) { // west, while they do not look
    if (busy(h)) return yield* h.wait(5);
    const p = h.me, k = PARTS.findIndex(q => p.x > q[0] - 6 && p.x < q[1]);
    if (room(p) !== 'gallery') return yield* to(h, [6400, 4337], 20, () => room(h.me) === 'gallery');
    if (k === 2) { // the last ones never blink: behind whatever is being carried past
      const l = S.COVER.map(c => S.load(h.ws, c)).find(q => q && q.dir === 'left' && Math.abs(q.x - p.x) < 260 && p.y > q.y + 2), d = l && l.x - p.x;
      h.keys(!l ? 0 : d < -14 ? -1 : p.x < PARTS[2][1] - 2 && d > 14 && d < 60 ? 1 : 0, 0);
    } else if (Math.abs(p.y - 4370) > 6 && (k < 0 || !eyes(h.ws, k).look)) h.keys(0, Math.sign(4370 - p.y));
    else h.keys(k >= 0 && [0, 14].some(q => eyes({ step: 3, t: h.ws.t + q }, k).look) ? 0 : -1, 0);
    yield;
  },
  function* bells(h) {
    const { ws } = h;
    if (room(h.me) !== 'bells') return yield* to(h, [LIFTS[0].pan[0], LIFTS[0].pan[1] + 50], 60, () => room(h.me) === 'bells');
    const f = FLOORS.findIndex(q => h.me.y >= q[0] - 40), k = f < 0 ? 0 : Math.min(2, f), l = LIFTS[k];
    if (ws.oops[k]) return yield* h.wait(20);
    if (!ws.weighed[k]) {
      let pick = 0;
      for (let m = 1; m < 1 << l.groups.length; m++) if (l.groups.reduce((a, g, i) => a + (m >> i & 1 ? g[2] : 0), 0) === l.need) pick = m;
      for (const [i, g] of l.groups.entries()) if (pick >> i & 1 && ws.bell[k][i] === 0) { yield* to(h, [g[0], g[1] + 34], 26); if (spec.target(h.state, ws, h.me)?.group === i) yield* h.use(); }
      yield* to(h, [l.pan[0], l.pan[1] + 40], 34);
      if (spec.target(h.state, ws, h.me)?.pan === k) yield* h.use();
      return;
    }
    yield* to(h, [l.x, M.liftY(k, ws.lift[k])], 12);
    yield* until(h, () => !!cold(h).go, 60);
    yield* until(h, () => !cold(h).go, 500);
  },
  function* armoury(h) {
    yield* to(h, [FOLK.painter[0], FOLK.painter[1] + 30], 50); yield* h.use();
    yield* to(h, [SUITS[KINGS][0], SUITS[KINGS][1] + 40], 24); yield* h.use();
  },
  function* stove(h) {
    const { ws } = h;
    if (room(h.me) === 'arms') { yield* to(h, [SUITS[KINGS][0], SUITS[KINGS][1] + 40], 24); yield* h.use(); yield* until(h, () => !cold(h).go, 60); return; }
    yield* to(h, [SPOTS.boiler[0], SPOTS.boiler[1] + 44], 30);
    const ring = M.RINGS.find((r, i) => !ws.lit[i]);
    const way = (n, seen = []) => { if (n === ring) return []; if (seen.includes(n)) return null; for (const [i, b] of (PIPES.go[n] ?? []).entries()) { const q = way(b, [...seen, n]); if (q) return [[n, i], ...q]; } return null; };
    if (!ws.spark) yield* h.use();
    if (!ws.spark) return;
    for (const [n, i] of (way('a') ?? []).filter(([q]) => PIPES.go[q].length > 1)) {
      const [x, y] = PIPES.at[n];
      yield* to(h, [x, y + 30], 40, () => !ws.spark);
      for (let q = 0; q < 6 && ws.spark && ws.flap[n] !== i && spec.target(h.state, ws, h.me)?.flap === n; q++) yield* h.use();
    }
    yield* until(h, () => !ws.spark, 2500);
  },
  function* king(h) {
    if (h.ws.fight) return yield* crown(h);
    if (h.me.dazed > 0) return yield* h.wait(20);
    yield* to(h, [8640, 2380], 40, () => !!h.ws.fight);
  },
];

/** The Crown: out of its shadow, and at whatever sits fast in the floor. */
function* crown(h) {
  const X = K.STAGE.x, Y = K.STAGE.y;
  while (h.ws.fight && h.me.king && h.me.area === 'planet') {
    const f = h.ws.fight, p = h.me, x = p.x - X, y = p.y - Y;
    let go = [x, y], e = false;
    const open = K.weak(f).map(q => [...q, Math.hypot(q[0] - x, q[1] - y)]).sort((a, b) => a[4] - b[4])[0];
    if (open) { go = f.in.includes(p.id) ? [open[0], open[1]] : [open[0], open[1] + 30]; e = open[4] < open[2] - 8; }
    else if (f.st === 'raise' && f.s >= K.LOCK - 4 || f.st === 'stab') {
      const d = Math.atan2(y - f.to[1], x - f.to[0] || 1);
      go = [f.to[0] + Math.cos(d) * 130, f.to[1] + Math.sin(d) * 130];
      if (K.walled(X + go[0], Y + go[1])) go = [f.to[0] + (f.to[0] > 0 ? -130 : 130), f.to[1]];
    } else if (f.st === 'air' && f.s > K.ALOCK - 20) go = [x, y > f.to[1] ? 280 : f.to[1] > 150 ? -30 : 284];
    else if (f.st === 'spin' || f.st === 'wind') { // snowballs from the far pile, and out of its line
      const k = f.x < 0 ? 1 : 0, q = K.PILES[k], dx = x - f.x, dy = y - f.y;
      go = [q[0] + (k ? -20 : 20), q[1] - 20]; e = Math.hypot(x - q[0], y - q[1]) < 70 && !f.pile[k];
      if (Math.hypot(dx, dy) < 170) {
        const a = f.vx ?? 0, b = f.vy ?? 0, s = Math.sign(a * dy - b * dx) || 1, v = Math.hypot(a, b) || 1;
        go = [x - b / v * 120 * s, y + a / v * 120 * s];
        if (K.walled(X + go[0], Y + go[1])) go = [x + b / v * 120 * s, y - a / v * 120 * s];
      }
    }
    const dx = go[0] - x, dy = go[1] - y;
    h.keys(Math.abs(dx) > 10 ? Math.sign(dx) : 0, Math.abs(dy) > 10 ? Math.sign(dy) : 0, e && !p.king.held, p.stamina > 0.3 && Math.hypot(dx, dy) > 90);
    yield;
  }
  h.keys();
}

export function* coldcourtPlay(h) {
  for (let n = 0; n < 60000 && !h.ws.won && h.me.area === 'planet'; n++) {
    if (!cold(h).tub && !h.ws.fight && busy(h)) { h.keys(); yield; continue; }
    yield* (STEPS[h.ws.step] ?? STEPS[7])(h);
    yield;
  }
  yield* h.wait(60);
}
