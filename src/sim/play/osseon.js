// Auto play on Osseon. The Tide Orb: a pass from the pier keeper, a ray, a rod, then fishing in Tealmere. The
// Soul Crescent: sell what you gather, buy the sifter, sift and sell, buy the grave horn and beat the Soulmaw.
// Then the Eclipse Stone, forged at the rocket.

import {
  MW, MH, ARENA, CELL, SIEVE_COINS, HORN_COINS, ROD_COINS, DESK, KEEPER, EXCHANGE, ASHWRIGHT, RING, NAMES,
  nodeIn, water, cityAt, inTealmere, squares, spines, seaCave,
} from '../osseon.js';
import * as Tide from '../tidemother.js';
import * as Cave from '../seacave.js';
import { shipPlace } from '../primer.js';
import { DEF } from '../osseonquest.js';
import { questJob } from './kitplay.js';

const NODE = 420, GAP = 0.8;
const SHORE = ['sample_fen_coral', 'sample_acid_pearl', 'sample_lure_bulb'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = ([x, y]) => ({ x, y });
const round = (c, r, n) => Array.from({ length: n }, (_, k) => ({ x: c.x + Math.cos(k * 2 * Math.PI / n) * r, y: c.y + Math.sin(k * 2 * Math.PI / n) * r }));

/** Where to be this tick of the Soulmaw fight: `me` and the ring in its own coordinates, `inArena` where you may stand.
 *  (The Puppet Master's memory of it borrows this.) */
export function dodgeMaw(f, me, ring, inArena) {
  const mouth = { x: f.mx, y: f.my };
  const nearestOf = list => (list.length ? list.reduce((a, b) => (dist(me, a) <= dist(me, b) ? a : b)) : me);
  const kite = from => {
    const spots = round(ring, 270, 24).concat(round(ring, 150, 12)).filter(inArena);
    const score = p => Math.min(320, dist(p, from)) - dist(p, me) * 0.35;
    return spots.length ? spots.reduce((a, b) => (score(a) >= score(b) ? a : b)) : me;
  };
  if (f.state === 'shadow') {
    const s = { x: f.sx, y: f.sy };
    return nearestOf(round(s, 140, 24).filter(inArena)); // just outside where it comes down
  }
  if (f.state !== 'attack') return kite(mouth);
  const phase = Math.min(2, f.hits), pick = list => list[phase];
  if (f.attack === 'burst') {
    if (!f.marks) return kite(mouth);
    const m = { x: f.marks[0], y: f.marks[1] };
    return dist(me, m) > 115 ? me : nearestOf(round(m, 135, 24).filter(inArena));
  }
  if (f.attack === 'fire') {
    const warn = pick([90, 72, 58]), every = warn + 24;
    const wave = Math.floor((f.t - 1) / every), k = f.t - 1 - wave * every - warn;
    const bad = k > 17 ? (wave + 1) % 2 : Math.max(0, wave) % 2;
    return nearestOf(squares(1 - bad).map(at).filter(p => inArena(p) && dist(p, mouth) > 60));
  }
  if (f.attack === 'spines') {
    const live = spines(f).filter(s => s.k > -70 && s.k <= 23);
    const safe = p => inArena(p) && dist(p, mouth) > 70 && live.every(s => Math.hypot(p.x - s.x, p.y - s.y) > 38);
    if (!live.length) return kite(mouth);
    if (safe(me)) return me;
    for (const r of [30, 60, 90, 130, 180, 240]) {
      const spots = round(me, r, 24).filter(safe);
      if (spots.length) return spots[0];
    }
    return me;
  }
  if (f.attack === 'charge') {
    if (!f.marks) return kite(mouth);
    const [x, y, dx, dy] = f.marks;
    const off = (me.x - x) * -dy + (me.y - y) * dx;
    if (Math.abs(off) > 90) return me;
    const side = [1, -1].map(s => ({ x: me.x - dy * (s * 120 - off), y: me.y + dx * (s * 120 - off) })).filter(inArena);
    return nearestOf(side);
  }
  // the ring of soul fire: stand in one of its gaps
  const pre = pick([110, 120, 140]), speed = phase === 2 ? 2.3 : 1.9, gaps = pick([3, 2, 1]);
  for (const [x, y, g0, start] of f.marks ?? []) {
    const c = { x, y }, passed = (f.t - start - pre) * speed + 20 > dist(me, c) + 30;
    if (passed) continue;
    const spots = [];
    for (let k = 0; k < gaps; k++) {
      const a = g0 + Math.PI * 2 * k / gaps;
      for (const r of [110, 170, 240, 320]) {
        const p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
        if (inArena(p)) spots.push(p);
      }
    }
    return nearestOf(spots);
  }
  return kite(mouth);
}

/** Where to be this tick of the sea captain's fight, or null to stay put. */
/** What to do while he floats spent: where to go, whether to hold E, and whether to tap it (use). */
export function seizeTide(f, me) {
  const dist = (x, y) => Math.hypot(me.x - x, me.y - y);
  if (f.task === 'rope') { // a point a little further round the circle
    const a = Math.atan2(me.y - f.y, me.x - f.x) + 0.55;
    return { to: { x: f.x + Math.cos(a) * 200, y: f.y + Math.sin(a) * 200 } };
  }
  if (f.task === 'keg' && f.keg) {
    if (f.keg.by === me.id) return { to: { x: f.x, y: f.y } };
    return dist(f.keg.x, f.keg.y) < 70 ? { to: null, use: true } : { to: { x: f.keg.x, y: f.keg.y } };
  }
  if (f.task === 'gun') return dist(f.gun[0], f.gun[1]) < 100 ? { to: null, e: true } : { to: { x: f.gun[0], y: f.gun[1] + 40 } };
  return { to: null };
}

export function dodgeTide(f, me) {
  const from = (x, y) => Math.hypot(me.x - x, me.y - y);
  const inArena = p => Math.hypot(p.x - f.cx, p.y - f.cy) < Tide.ARENA - 30;
  const warn = Tide.armWarn(f.hits);
  const clearOfArms = p => f.arms.every(([x, y, a, age]) => {
    if (age >= warn + 8) return true;
    const ux = Math.cos(a), uy = Math.sin(a), along = (p.x - x) * ux + (p.y - y) * uy;
    return along < -50 || along > Tide.ARM_LEN + 30 || Math.abs((p.x - x) * -uy + (p.y - y) * ux) > Tide.ARM_HALF + 16;
  });
  const clearOfShot = p => f.balls.every(([x, y, age, flight]) => age >= flight + 6 || Math.hypot(p.x - x, p.y - y) > Tide.BALL_R + 10);
  const safe = p => inArena(p) && clearOfArms(p) && clearOfShot(p);
  const nearest = (ok, list) => list.find(ok) ?? null;
  const around = () => [40, 70, 110, 160, 230, 320].flatMap(r => round(me, r, 24));
  const polar = (r, a) => ({ x: f.cx + Math.cos(a) * r, y: f.cy + Math.sin(a) * r });
  const mine = Math.atan2(me.y - f.cy, me.x - f.cx);
  if (f.state === 'sweep' && f.sweep) { // out past its reach
    const r = Tide.sweepReach(f.hits) + 40;
    if (safe(me) && from(f.cx, f.cy) > r - 20) return null;
    return nearest(safe, [0, 0.2, -0.2, 0.45, -0.45, 0.8, -0.8].map(k => polar(r, mine + k)));
  }
  if (f.state === 'whirl') { // hold a ring against the drag, between the pieces of wreckage
    const junk = f.junk.map(([r, a, w]) => [0, 12].map(n => polar(r, a + w * n))).flat();
    const clear = p => safe(p) && junk.every(j => Math.hypot(p.x - j.x, p.y - j.y) > Tide.JUNK_R + 24);
    return nearest(clear, [430, 460, 395, 350, 300].flatMap(r => [0, 0.12, -0.12, 0.3, -0.3, 0.6, -0.6].map(k => polar(r, mine + k)))) ?? polar(440, mine);
  }
  if (f.state === 'lunge' && f.lane) {
    const [x, y, dx, dy] = f.lane, off = (me.x - x) * -dy + (me.y - y) * dx;
    if (Math.abs(off) > Tide.LUNGE_HALF + 20 && safe(me)) return null;
    return [1, -1].map(s => ({ x: me.x - dy * (s * (Tide.LUNGE_HALF + 60) - off), y: me.y + dx * (s * (Tide.LUNGE_HALF + 60) - off) })).find(inArena) ?? null;
  }
  if (!safe(me)) return nearest(p => safe(p) && !Tide.inked(f, p), around()) ?? nearest(safe, around());
  if (Tide.inked(f, me)) return nearest(p => safe(p) && !Tide.inked(f, p), around());
  return null;
}
function* home(h) {
  const place = shipPlace(h.state);
  yield* h.far({ x: place.doorX, y: place.ground + (place.up ? -60 : 60) }, 200);
}

export function* osseon(h) {
  const ws = h.ws, skip = new Set();
  const count = k => ws.bag[k] ?? 0;
  const sellable = () => Object.keys(NAMES).reduce((n, k) => n + count(k), 0);
  const coins = () => ws.halves / 2;

  const nodes = [];
  for (let j = 0; j < MH / NODE; j++) for (let i = 0; i < MW / NODE; i++) { const n = nodeIn(i, j); if (n) nodes.push(n); }
  /** Pick up the nearest thing among `items`. */
  function* gather(items) {
    let best = null;
    for (const n of nodes) {
      if (!items.includes(n.item) || ws.taken[n.key] || skip.has(n.key)) continue;
      if (!best || dist(h.me, n) < dist(h.me, best)) best = n;
    }
    if (!best) return false;
    yield* h.far(best, 30);
    if (dist(h.me, best) <= 44) yield* h.use();
    if (!ws.taken[best.key]) skip.add(best.key);
    return true;
  }
  /** Up to a counter and one of its two answers. */
  function* counter(where, k) {
    for (let i = 0; i < 4; i++) {
      if (dist(h.me, where) > 90) yield* h.far(where, 70);
      yield* h.use();
      if (h.me.choice) { yield* h.answer(k); return; }
    }
  }
  /** Cast or sift once: wait for the glint, then E. */
  function* work() {
    yield* h.use();
    if (h.me.choice) yield* h.answer(0); // a counter was in the way
    if (!h.me.work) return false;
    for (let t = 0; t < 2000 && h.me.work && !(h.me.work.glint > 0); t++) { h.keys(); yield; }
    yield* h.wait(3);
    if (h.me.work) yield* h.use();
    return true;
  }

  // ---- the pass and the ray ----
  for (let tries = 0; !ws.checkedIn && !ws.pass && tries < 40; tries++) {
    const missing = SHORE.filter(k => !count(k));
    if (missing.length) { if (!(yield* gather(missing))) return; continue; }
    yield* h.far(at(KEEPER), 50);
    yield* h.use();
  }
  for (let i = 0; !ws.checkedIn && i < 4; i++) {
    yield* h.far(at(DESK), 60);
    yield* h.use();
  }
  if (!ws.checkedIn) return;

  // ---- the sifter and the horn ----
  const spare = () => (ws.sieve ? 0 : SIEVE_COINS) + (ws.horn || ws.slain ? 0 : HORN_COINS) + (ws.rod || ws.orb ? 0 : ROD_COINS);
  for (let tries = 0; !ws.sieve && !ws.slain && tries < 200; tries++) {
    if (coins() + sellable() / 2 < SIEVE_COINS) { if (!(yield* gather(Object.keys(NAMES)))) return; continue; }
    if (sellable()) yield* counter(at(ASHWRIGHT), 0);
    yield* counter(at(ASHWRIGHT), 1);
  }
  if (coins() + sellable() / 2 < spare()) {
    // open sand near the Ashwright to sift in
    let sand = null;
    for (let r = 400; !sand && r < 12000; r += 300) {
      sand = round(at(ASHWRIGHT), r, 24).find(p => !h.blocked()(p.x, p.y) && round(p, 220, 8).every(q => !cityAt(q.x, q.y) && !water(q.x, q.y)));
    }
    if (!sand) return;
    yield* h.far(sand, 40);
    for (let t = 0; t < 400 && coins() + sellable() / 2 < spare(); t++) {
      if (!(yield* work())) yield* h.walk({ x: sand.x + (t % 5) * 60 - 120, y: sand.y + (t % 3) * 60 - 60 }, 20);
    }
  }
  if (sellable()) yield* counter(at(ASHWRIGHT), 0);
  if (!ws.horn && !ws.slain) yield* counter(at(ASHWRIGHT), 1);

  // ---- the Soulmaw ----
  const ring = at(RING);
  const inArena = p => dist(p, ring) < ARENA - 70;
  for (let tries = 0; !ws.slain && ws.horn && tries < 20; tries++) {
    h.never = null;
    yield* h.far({ x: ring.x, y: ring.y + 100 }, 40);
    yield* h.use();
    for (let t = 0; t < 40000 && ws.fight; t++) {
      const f = ws.fight, me = h.me;
      if (me.frozen > 0 || f.state === 'death') h.keys();
      else if (f.state === 'stuck') {
        const core = { x: f.sx, y: f.sy };
        if (dist(me, core) > 100) h.step(core);
        else { h.keys(); h.send({ type: 'use', past: true }); }
      } else {
        const to = dodgeMaw(f, me, ring, inArena);
        const dx = to.x - me.x, dy = to.y - me.y;
        if (Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy)) h.keys(Math.sign(dx), 0, false, !me.winded && dist(me, to) > 30);
        else if (Math.abs(dy) > 5) h.keys(0, Math.sign(dy), false, !me.winded && dist(me, to) > 30);
        else h.keys();
      }
      yield;
    }
    h.keys();
    yield* h.wait(80);
  }

  // ---- the rod and the orb ----
  if (!ws.orb && !ws.rod) {
    if (sellable()) yield* counter(at(EXCHANGE), 0);
    for (let t = 0; t < 200 && coins() < ROD_COINS; t++) { // short of a few coins: gather more
      if (!(yield* gather(Object.keys(NAMES)))) return;
      if (coins() + sellable() / 2 >= ROD_COINS) yield* counter(at(EXCHANGE), 0);
    }
    yield* counter(at(EXCHANGE), 1);
  }
  if (!ws.orb && !ws.conch && !ws.seaBeaten) {
    if (!ws.rod) return;
    let spot = null;
    for (let r = 480; !spot && r < 3000; r += 120) spot = round(at(EXCHANGE), r, 24).find(p => inTealmere(p.x, p.y) && !h.blocked()(p.x, p.y));
    if (!spot) return;
    yield* h.walk(spot, 40);
    for (let t = 0; t < 2000 && !ws.orb && !ws.conch && !ws.seaBeaten; t++) {
      if (!(yield* work())) yield* h.walk({ x: spot.x + (t % 5) * 50 - 100, y: spot.y + (t % 3) * 50 - 50 }, 20);
    }
    yield* h.wait(30);
  }

  // ---- Captain Inkbeard ----
  yield* captain(h, () => ws.conch && !ws.orb);
  for (let i = 0; ws.drop && i < 4; i++) {
    yield* h.far(at(ws.drop), 60);
    yield* h.use();
  }

  // ---- the Eclipse Stone ----
  for (let i = 0; !ws.stored && ws.orb && ws.crescent && i < 5; i++) {
    yield* home(h);
    yield* h.walk(ws.home, 70);
    yield* h.use();
  }
  // ---- the Bone Roads (sim/osseonquest.js) ----
  yield* questJob(h, DEF);
}
osseon.home = home;

/** Into the sea cave with the conch, and the fight: for as long as `wanted()`. */
function* captain(h, wanted) {
  const ws = h.ws;
  for (let tries = 0; wanted() && tries < 20; tries++) {
    const cave = seaCave();
    if (!Cave.within(cave, h.me.x, h.me.y, Cave.OUTER)) yield* h.far(at(Cave.entrance(cave)), 60); // round to the outer mouth
    // in by the passages, picking the way up where it stands (washed out, it starts near the middle)
    const way = Cave.route(cave), from = way.reduce((b, p, i) => (dist(h.me, at(p)) < dist(h.me, at(way[b])) ? i : b), 0);
    for (const p of way.slice(from)) yield* h.walk(at(p), 60);
    yield* h.walk({ x: cave.x, y: cave.y }, 60);
    yield* h.use();
    for (let t = 0; t < 40000 && ws.tide; t++) {
      const f = ws.tide, me = h.me;
      let to = null, hold = false;
      if (me.frozen > 0 || f.state === 'death') to = null;
      else if (f.state === 'surface') {
        const seize = seizeTide(f, me);
        to = seize.to;
        hold = !!seize.e;
        if (seize.use) h.send({ type: 'use', past: true });
      } else to = dodgeTide(f, me);
      if (!to) h.keys(0, 0, hold);
      else {
        const dx = to.x - me.x, dy = to.y - me.y;
        h.keys(Math.abs(dx) > 8 ? Math.sign(dx) : 0, Math.abs(dy) > 8 ? Math.sign(dy) : 0);
      }
      yield;
    }
    h.keys();
    yield* h.wait(80);
  }
}

/** The second round: Captain Inkbeard, if he has not been beaten. The conch is handed over if the sea never gave it up. */
export function* inkbeard(h) {
  const ws = h.ws;
  if (ws.seaBeaten) return;
  ws.conch = true;
  ws.checkedIn = true;
  yield* captain(h, () => !ws.seaBeaten);
  for (let i = 0; ws.drop && i < 4; i++) {
    yield* h.far(at(ws.drop), 60);
    yield* h.use();
  }
}