// Auto play for the quest kit (sim/questkit.js): do every thing the kit holds that can be done now (nearest first),
// play the trials by reading the hazards and keeping to the safest ground, then walk into every new land.

import { qk, ensure, placeOf, isReady, missing, nextPillar, margin } from '../questkit.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; // the game walks one way at a time: up, down, left or right

/** One tick of dodging inside a trial: the first move (of five) of the two-leg walk whose next stretch keeps furthest from every hazard. */
export function dodgeKeys(T, me, pace, holdCore, blocked = null) {
  const reach = holdCore ? 90 : T.r - 8, live = T.hz;
  let best = null;
  for (const [ax, ay] of DIRS) {
    for (const [bx, by] of DIRS) {
      let worst = 999, x = me.x, y = me.y, end = null;
      for (let k = 1; k <= 40 && worst > -40; k++) {
        const [dx, dy] = k <= 8 ? [ax, ay] : [bx, by], nx = x + dx * pace * 4, ny = y + dy * pace * 4;
        let px = nx, py = ny;
        const off = Math.hypot(px - T.cx, py - T.cy);
        if (off > reach) { px = T.cx + (px - T.cx) / off * reach; py = T.cy + (py - T.cy) / off * reach; } // the wall stops you
        if (blocked && blocked(px, py)) { px = x; py = y; } // so does the ground
        x = px; y = py; end = [x, y];
        for (const hz of live) worst = Math.min(worst, margin(hz, x, y, k * 4, 34));
      }
      if (live.length === 0) worst = 999;
      const stay = !ax && !ay;
      const far = Math.hypot(end[0] - T.cx, end[1] - T.cy);
      const score = Math.min(worst, 90) * 10 - far * (holdCore ? 1.5 : 0.2) - Math.max(0, far - reach * 0.7) * 1.2 - (stay ? 0 : 0.5);
      if (!best || score > best.score) best = { score, dx: ax, dy: ay };
    }
  }
  return best;
}
export function* trialBot(h, def, t) {
  const ws = h.ws, d = qk(ws);
  const [x, y] = placeOf(def, ws, t);
  yield* h.far({ x, y }, 40);
  yield* h.use();
  yield* h.wait(4);
  const blocked = h.blocked();
  for (let guard = 0; guard < 60000 && d.tr && d.tr.id === t.id; guard++) {
    const T = d.tr, me = h.me;
    if (me.frozen > 0 || me.area !== 'planet') { h.keys(); yield; continue; }
    const core = T.phase === 'core';
    if (core && Math.hypot(me.x - T.cx, me.y - T.cy) > 70 && !T.hz.length) { h.step({ x: T.cx, y: T.cy }); yield; continue; }
    const go = dodgeKeys(T, me, h.pace(), core, blocked);
    const near = Math.hypot(me.x - T.cx, me.y - T.cy) < 100;
    // holding the core is a hold of E close to it, while still stepping clear of whatever falls
    h.keys(go.dx, go.dy, core && near);
    yield;
  }
  h.keys();
  yield* h.wait(10);
}

/** The thing to do next: ready, nothing missing, nearest. */
function pick(def, ws, me, skip) {
  const d = qk(ws);
  const list = def.things.filter(t => !d.done[t.id] && !t.noBot && !skip.has(t.id) && isReady(ws, t) && !missing(ws, t) && !t.hidden?.(ws)
    && (t.kind !== 'pillar' || nextPillar(def, ws, t.group)?.id === t.id));
  list.sort((a, b) => dist(me, { x: placeOf(def, ws, a)[0], y: placeOf(def, ws, a)[1] }) - dist(me, { x: placeOf(def, ws, b)[0], y: placeOf(def, ws, b)[1] }));
  return list[0] ?? null;
}

export function* questJob(h, def) {
  const ws = h.ws, tries = {}, skip = new Set();
  ensure(def, ws);
  for (let guard = 0; guard < 3000; guard++) {
    const t = pick(def, ws, h.me, skip), d = qk(ws);
    if (!t) break;
    tries[t.id] = (tries[t.id] ?? 0) + 1;
    if (tries[t.id] > (t.kind === 'trial' ? 40 : 6)) { skip.add(t.id); continue; }
    const [x, y] = placeOf(def, ws, t), at = { x, y: y + (t.stand ?? 0) };
    if (t.kind === 'trial') { yield* trialBot(h, def, t); continue; }
    yield* h.far(at, Math.min(40, (t.reach ?? 70) * 0.5));
    if (t.hold) yield* h.work(at, 30, () => d.done[t.id], t.hold + 200);
    else yield* h.use();
    if (h.me.choice) yield* h.answer(0);
    yield* h.wait(6);
  }
  for (let i = 0; i < def.regions.length; i++) {
    const r = def.regions[i];
    for (const [ax, ay] of r.stops ?? []) {
      if (qk(ws).seen[i]) break;
      yield* h.far({ x: ax, y: ay }, 200, () => qk(ws).seen[i]);
      if (!qk(ws).seen[i]) yield* h.wait(12);
    }
  }
}
