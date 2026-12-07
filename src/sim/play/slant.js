// SLANT, auto play: a look-ahead over the real physics (slant.js settle/body). From where it stands it tries short bursts
// of each key (and a spring jump, and a tilt stone), lets the body settle, and keeps the cells it can reach until one is
// near the goal. Then it walks that way for real, and looks again whenever it ends up somewhere else than planned.

import * as S from '../slant.js';
import { NAV } from './nav.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
// a macro: steps of [dir or '', ticks], then rest until still
const MACROS = [];
for (const d of 'LRUD') for (const n of [10, 32, 80]) MACROS.push({ name: d + n, steps: [[d, n]] });
for (const d of 'UD') for (const delay of [0, 10, 20, 28, 36, 50, 62]) for (const n of [24, 40]) MACROS.push({ name: `J${d}${delay}.${n}`, steps: [['L', 1], ['', delay], [d, n]] });
MACROS.push({ name: 'tilt', steps: [], tilt: true });

const clone = p => ({ id: p.id, x: p.x, y: p.y, sl: { ...(p.sl ?? { px: p.x, py: p.y, fall: 0, launch: 0, lv: 0, cool: 0 }), tilt: p.sl?.tilt ? { ...p.sl.tilt } : undefined, px: p.x, py: p.y } });
const key = (p, now) => { const [c, r] = S.cellOf(p.x, p.y); return `${c},${r},${p.sl.tilt && p.sl.tilt.until > now ? 1 : 0},${Math.round(p.x / 48)}`; };

function* ticksOf(m) { for (const [d, n] of m.steps) for (let i = 0; i < n; i++) yield d; }
const keysOf = d => ({ x: d ? DIRS[d][0] : 0, y: d ? DIRS[d][1] : 0 });
const still = (p, q) => Math.abs(p.x - q.x) < 0.02 && Math.abs(p.y - q.y) < 0.02;

/** Run macro m on a copy: returns { p, now, hit } (hit: came near the goal on the way). */
function run(ws, from, now, m, goal, r) {
  const p = clone(from);
  if (m.tilt) {
    const near = S.STONES.some(s => dist(p, s) <= 70);
    if (!near || (ws.bob === 1 && ws.bobBy === p.id)) return null;
    p.sl.tilt = { until: now + S.TILT_TICKS };
  }
  for (const d of ticksOf(m)) {
    S.body(ws, p, keysOf(d), now++);
    if (dist(p, goal) <= r) return { p, now, hit: true };
  }
  let calm = 0;
  for (let i = 0; i < 260 && calm < 3; i++) {
    const q = { x: p.x, y: p.y };
    S.body(ws, p, keysOf(''), now++);
    if (dist(p, goal) <= r) return { p, now, hit: true };
    calm = still(p, q) ? calm + 1 : 0;
  }
  return { p, now, hit: false };
}

export function plan(ws, me, goal, r, limit = 30000) {
  const start = clone(me), now0 = ws.t;
  const seen = new Map([[key(start, now0), null]]), queue = [{ p: start, now: now0, k: key(start, now0) }];
  let best = null, bestD = Infinity;
  for (let qi = 0; qi < queue.length && qi < limit; qi++) {
    const cur = queue[qi];
    for (const m of MACROS) {
      const out = run(ws, cur.p, cur.now, m, goal, r);
      if (!out) continue;
      const k = key(out.p, out.now);
      if (!out.hit && seen.has(k)) continue;
      const node = { p: out.p, now: out.now, k, from: cur, m };
      if (out.hit) { const list = []; for (let n = node; n.m; n = n.from) list.unshift(n); return list; }
      seen.set(k, node);
      queue.push(node);
      const d = dist(out.p, goal);
      if (d < bestD) { bestD = d; best = node; }
    }
  }
  void best;
  plan.seen = seen;
  return null;
}

/** Walk it for real. */
function* follow(h, path, goal, r, stop) {
  for (const node of path) {
    const m = node.m;
    if (m.tilt) { yield* h.use(); }
    else {
      for (const d of ticksOf(m)) {
        const k = keysOf(d);
        h.keys(k.x, k.y);
        yield;
        if (dist(h.me, goal) <= r || stop?.()) { h.keys(); return true; }
      }
    }
    h.keys();
    let calm = 0, last = { x: h.me.x, y: h.me.y };
    for (let i = 0; i < 300 && calm < 4; i++) {
      yield;
      calm = Math.abs(h.me.x - last.x) < 0.05 && Math.abs(h.me.y - last.y) < 0.05 ? calm + 1 : 0;
      last = { x: h.me.x, y: h.me.y };
      if (dist(h.me, goal) <= r) return true;
    }
    const [c, rr] = S.cellOf(h.me.x, h.me.y), [ec, er] = S.cellOf(node.p.x, node.p.y);
    if (c !== ec || rr !== er) return false; // somewhere else: look again
  }
  return dist(h.me, goal) <= r;
}

const inPlateSpot = p => S.inPlate(p.x, p.y);

NAV.Slant = {
  bypass: false,
  should: (h, goal) => !NAV.Slant.bypass && !(inPlateSpot(h.me) && inPlateSpot(goal)),
  *go(h, goalFn, r, stop) {
    const exit = { x: 1360, y: 24 * S.TILE + 48 };
    if (inPlateSpot(h.me) && !inPlateSpot(goalFn() ?? exit) && dist(h.me, exit) > 60) { // out round the ship first (it is not in the physics)
      NAV.Slant.bypass = true;
      try { yield* h.walk(exit, 40, stop); } finally { NAV.Slant.bypass = false; }
    }
    for (let loop = 0; loop < 60; loop++) {
      let goal = goalFn();
      if (!goal || stop?.()) return false;
      const plate = inPlateSpot(goal);
      const sub = plate ? { x: 1360, y: 24 * S.TILE + 48 } : goal, rr = plate ? 40 : Math.max(20, r - 6);
      if (dist(h.me, sub) <= rr) { h.keys(); return plate ? (yield* h.walk(goalFn, r, stop)) : true; }
      if (plate && inPlateSpot(h.me)) return yield* h.walk(goalFn, r, stop);
      const path = plan(h.ws, h.me, sub, rr);
      if (!path) { yield* h.wait(20); continue; }
      const done = yield* follow(h, path, sub, rr, stop);
      if (done && plate) return yield* h.walk(goalFn, r, stop);
      if (done) return true;
      void goal;
    }
    h.keys();
    return false;
  },
};

// ---- the script ----

const near = (h, e) => dist(h.me, e);
function* touch(h, e, r = 56) { const ok = yield* h.walk(e, r); if (ok) yield* h.use(); return ok; }
const gotAll = (h, list, tag) => list.filter(e => !h.ws.got[tag + e.i]);

function* needPegs(h, n) {
  for (let guard = 0; guard < 30 && h.ws.pegs < n; guard++) {
    const left = gotAll(h, S.PEGS, 'p');
    if (!left.length) return;
    const e = left.reduce((a, b) => (near(h, a) <= near(h, b) ? a : b));
    yield* h.walk(e, 30);
  }
}

function* buy(h, who) {
  const npc = S.NPCS.find(n => n.id === who);
  yield* needPegs(h, 3);
  if (h.ws.pegs < 3) return;
  yield* touch(h, npc);
}

export function* slant(h) {
  const ws = () => h.ws, npc = id => S.NPCS.find(n => n.id === id);
  yield* touch(h, npc('warden'));
  // Leanhold: pegs, a coil, the line at the south end, the ladder bell
  for (const e of S.PEGS.filter(p => p.c === 29 || p.c === 23)) if (!ws().got['p' + e.i]) yield* h.walk(e, 30);
  for (let i = 0; i < 3 && ws().bought < 1; i++) yield* buy(h, 'knot');
  for (let i = 0; i < 3 && !ws().hooks[0]; i++) yield* touch(h, S.HOOK_AT[0]);
  for (let i = 0; i < 3 && !ws().bells[0]; i++) yield* touch(h, S.BELLS[0]);
  // the second face: its pegs, and the bell across the tilt
  for (const e of S.PEGS.filter(p => p.c === 39)) if (!ws().got['p' + e.i]) yield* h.walk(e, 30);
  for (let i = 0; i < 4 && !ws().bells[1]; i++) yield* touch(h, S.BELLS[1], 50);
  // Sumptown's pegs, the bell on the gallery, a word with Mother Sump, and two more coils
  for (const e of S.PEGS.filter(p => p.c === 49)) if (!ws().got['p' + e.i]) yield* h.walk(e, 30);
  for (let i = 0; i < 4 && !ws().bells[2]; i++) yield* touch(h, S.BELLS[2], 50);
  for (let i = 0; i < 3 && !ws().sumpTalk; i++) yield* touch(h, npc('sump'));
  for (let i = 0; i < 6 && ws().bought < 3; i++) yield* buy(h, 'clank');
  for (let i = 0; i < 3 && !ws().hooks[1]; i++) yield* touch(h, S.HOOK_AT[1]);
  for (const e of S.PEGS.filter(p => p.c === 57)) if (!ws().got['p' + e.i]) yield* h.walk(e, 30);
  for (let i = 0; i < 3 && !ws().hooks[2]; i++) yield* touch(h, S.HOOK_AT[2]);
  for (let i = 0; i < 4 && ws().bob < 1; i++) yield* touch(h, S.BOB, 50);
  for (let i = 0; i < 4 && ws().bob < 2; i++) yield* touch(h, S.CROWN, 56);
}

/** The optional rows: crabs, glints, parcels. */
export function* slantAll(h) {
  const ws = () => h.ws;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4 && !ws().crabs[k]; i++) { const ok = yield* h.walk(() => S.crabAt(k, ws().t), 50); if (ok) yield* h.use(); }
  for (const e of gotAll(h, S.GLINTS, 'g')) yield* h.walk(e, 30);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 3 && !ws().parcels[k]; i++) {
      const [a, b] = S.PARCELS[k], from = S.NPCS.find(n => n.id === a), to = S.NPCS.find(n => n.id === b);
      if (ws().parcel !== k) yield* touch(h, from);
      if (ws().parcel === k) yield* touch(h, to);
    }
  }
}
