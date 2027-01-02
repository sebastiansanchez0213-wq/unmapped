// The powers of the four newest places, two to each, made out of what those places are:
//   Fathom     RIPTIDE (a wave path that carries you, and stays open a while) and GEYSER (hurls you, and what stands on it)
//   Coldcourt  SNOWBALL (rolls, grows, picks things up, bursts) and ICE SLIDE (a dash that leaves a road of ice)
//   Hush       BOTTLED QUIET (nobody hears you there, nobody sees you elsewhere) and BELL DROP (falls on them; every blow rings it)
//   the town   PUPPET STRINGS (they hold you up, and you go faster) and DOLL DOUBLE (a rag doll of you, to be hit in your place)
// Plain state, no drawing (client/movesnewart.js). They only ever ask a creature for what movehits.js says it has: hit,
// and, where it has them, push, pull and hold. What cannot be pulled is struck, or yanked, or left where it is.

import { targets } from './movehits.js';
import { WORLDS } from './worlds.js';
import { shipPlace, inHull, solid as primerSolid } from './primer.js';
import { MOVES, kit, add, strike, bump, crew } from './moves.js';
import { most as skinMost } from './dermabeasts.js';
import { HEARTS as COLD_HEARTS } from './coldcourtfoes.js';
import { HEARTS as KING_HEARTS } from './coldcourtking.js';
import { HEARTS as WORM_HEARTS } from './parasite.js';
import { HEARTS as WORKS_HEARTS } from './works.js';
import { most as seaMost } from './fathomfoes.js';
import { hearts as veldtHearts } from './veldtfoes.js';

export const NEW_MOVES = new Set(['riptide', 'geyser', 'snowball', 'iceslide', 'quiet', 'bell', 'strings', 'doll', 'magnet', 'shards', 'spores', 'roots', 'burrow', 'grafts', 'scrap', 'bloodrush', 'strider']);
/** While one of these is out, it wants to know where the mouse is. */
export const FOLLOWS = new Set(['snowball']);
/** Where snow does not last. */
export const WARM = new Set(['Corona', 'Flesheng', 'Derma', 'Tempus', 'Circuitra', 'Lethe', 'Mire']);

const { hypot, atan2, sin, cos, min, max, PI, round, abs, sign, floor } = Math;
const wrap = a => atan2(sin(a), cos(a)), clamp = (v, a, b) => max(a, min(b, v)), r1 = v => round(v * 10) / 10;

// ---- the ground ----
/** What shuts you out at (x, y): rock and walls, the ship, the edge of the map. Water does not. */
function shut(state, x, y, p) {
  const w = WORLDS[state.landed], ws = state.worlds?.[state.landed];
  if (!w) return !!state.aboard && !!state.primer && primerSolid(state.primer, x, y, shipPlace(state).console);
  if (x < 40 || y < 40 || (x <= (w.mapW ?? 1e9) ? x > (w.mapW ?? 1e9) - 40 : false) || (x <= (w.mapW ?? 1e9) && y > (w.mapH ?? 1e9) - 40)) return true;
  if (w.solid?.(ws, x, y, p)) return true;
  if (!state.aboard) return false; // (the little showing of a power has no ship)
  const place = shipPlace(state);
  return inHull(state, place, x, y) || hypot(x - place.console.x, (y - place.console.y) * 1.6) < 20;
}
const wet = (state, x, y) => !!WORLDS[state.landed]?.wet?.(state.worlds?.[state.landed], x, y);
/** Somewhere you could be set down. */
const ground = (state, x, y, p) => !shut(state, x, y, p) && !wet(state, x, y);

// ---- the creatures: one list a tick, thrown away as soon as something has been hurt ----
let listOf = null, listAt = -1, list = [];
function all(state) { if (listOf !== state || listAt !== state.tick) { listOf = state; listAt = state.tick; list = targets(state); } return list; }
const find = (state, key) => (key ? all(state).find(t => t.key === key) : null);
function hurt(state, p, t, x, y, push, col, dmg) { strike(state, p, t, x, y, push, col, dmg); listAt = -1; }
/** Puts it there, if it can be moved and there is room. */
function move(state, t, x, y, p) { if (!t.pull || shut(state, x, y, p)) return false; t.pull(x, y); t.x = x; t.y = y; return true; }
/** Something with a life of its own that would do you harm. */
const foe = t => !!t.max && !t.tame && !t.prop && !t.secret;
const mine = (state, p, kind) => state.moveFx?.find(f => f.kind === kind && !f.gone && f.who === p.id && f.on === state.landed && f.t < f.life);
const here = (state, p) => !!p && p.area === 'planet' && !p.deep && !p.puppet && !p.mini?.id;
const turnTo = (p, dx, dy) => { p.face = abs(dx) > abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; };
const fx = (state, f, kind, x, y, life, more) => add(state, { kind, x: round(x), y: round(y), life, lift: f.lift ?? 0, on: f.on, who: f.who ?? f.id, ...more });

// ---- off the ground: carried by water or thrown by it. It is Sky Walk's own kind of flying, renewed a tick at a time, so if
// ---- anything breaks off in the middle you come down the way a flyer does: where there is ground, and nowhere else.
function aloft(state, p, h) {
  if (p.power && !p.power.tide) return; // (already flying by yourself)
  const w = (p.power ??= { kind: 'float', t: 0, life: 0, safe: [p.x, p.y], tide: true });
  w.life = w.t + 3;
  delete w.lost;
  p.floatY = round(h);
}
const settle = p => { if (p.power?.tide) p.power.life = p.power.t; };
/** You go on sliding a little the way you were going. */
const coast = (p, dx, dy, v) => { p.coast = { x: r1(dx * v), y: r1(dy * v) }; };

/** Once a tick for everybody, whether or not anything is in the air. */
export function tidy(state) {
  for (const p of Object.values(state.players)) {
    if (p.jar && !mine(state, p, 'quiet')) unjar(p);
    if (p.strung && !mine(state, p, 'strings')) unstring(p);
    if (p.dug && !mine(state, p, 'burrow')) { delete p.dug; delete p.untouched; } // (dug in when the ground changed under you)
    if (p.plated && !mine(state, p, 'scrap')) doff(p);
    if ((p.rush || p.bubbled) && !mine(state, p, 'rush')) { delete p.rush; unbubble(p); }
    if (p.mounted && !mine(state, p, 'strider')) dismount(p);
    if (p.coast) {
      const c = p.coast;
      if (!here(state, p) || p.hurl || p.power?.tide) delete p.coast;
      else {
        const n = max(1, Math.ceil(max(abs(c.x), abs(c.y)) / 8));
        for (let i = 0; i < n; i++) { if (ground(state, p.x + c.x / n, p.y, p)) p.x += c.x / n; if (ground(state, p.x, p.y + c.y / n, p)) p.y += c.y / n; }
        c.x *= 0.87; c.y *= 0.87;
        if (hypot(c.x, c.y) < 0.7) delete p.coast;
      }
    }
    if (p.hurl) flying(state, p);
    else if (p.power?.tide && here(state, p)) home(state, p);
  }
}
/** The water has let go of you and there is no ground below: after two seconds you drift to where there is some. */
function home(state, p) {
  const w = p.power;
  w.lost = (w.lost ?? 0) + 1;
  if (w.lost < 100 || ground(state, p.x, p.y, p)) return;
  if (!w.to) {
    const [sx, sy] = ground(state, ...w.safe, p) ? w.safe : [p.x, p.y];
    for (let r = 0; r < 60 && !w.to; r++) for (let k = 0; k < 16 && !w.to; k++) { const x = round(sx + cos(k * PI / 8) * r * 40), y = round(sy + sin(k * PI / 8) * r * 40); if (ground(state, x, y, p)) w.to = [x, y]; }
    if (!w.to) return;
  }
  const dx = w.to[0] - p.x, dy = w.to[1] - p.y, d = hypot(dx, dy), n = min(1, 9 / max(1, d));
  p.x += dx * n; p.y += dy * n;
}
function unjar(p) { if (p.jar.hid) delete p.untouched; delete p.jar; }
/** All of it off somebody (the Puppet Master takes your powers; you go aboard). */
export function shed(p) { if (p.jar) unjar(p); if (p.strung) unstring(p); if (p.plated) doff(p); delete p.rush; unbubble(p); if (p.mounted) dismount(p); delete p.hurl; delete p.coast; if (p.power?.tide) { delete p.power; delete p.floatY; } }

// ---- RIPTIDE ----
export const TIDE = { far: 700, wide: 40, open: 150, rip: 7 };
/** A place on a drawn line [[x, y, how far along, height], ...]: [x, y, way x, way y, height]. */
export function along(pts, d) {
  let i = 1;
  while (i < pts.length - 1 && pts[i][2] < d) i++;
  const a = pts[i - 1], b = pts[i] ?? a, n = (b[2] - a[2]) || 1, u = clamp((d - a[2]) / n, 0, 1), dx = b[0] - a[0], dy = b[1] - a[1], h = hypot(dx, dy) || 1;
  return [a[0] + dx * u, a[1] + dy * u, dx / h, dy / h, (a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * u];
}
/** Something small in the way, that you could as well walk round: how far to its other side, or 0. A wall is never small. */
function small(state, x, y, a, p) {
  const ux = cos(a), uy = sin(a);
  let far = 0;
  for (let d = 12; d <= 120; d += 12) if (!shut(state, x + ux * d, y + uy * d, p) && !shut(state, x + ux * (d + 12), y + uy * (d + 12), p)) { far = d + 12; break; }
  if (!far) return 0;
  for (const s of [30, -30, 54, -54, 78, -78]) {
    let clear = true;
    for (let d = 0; d <= far && clear; d += 12) if (shut(state, x + ux * d - uy * s, y + uy * d + ux * s, p)) clear = false;
    if (clear) return far;
  }
  return 0;
}
function riding(state, f, id, r) { // somebody in a current that is already there
  const q = state.players[id];
  if (!here(state, q)) { delete f.riders[id]; return; }
  const end = f.pts.at(-1)[2];
  r.v = min(16, r.v + 1.2);
  r.d += r.dir * r.v;
  const done = r.stop !== undefined ? (r.d - r.stop) * r.dir >= 0 : r.d <= 0 || r.d >= end;
  if (done && r.stop !== undefined) r.d = r.stop;
  const [x, y, dx, dy, h] = along(f.pts, clamp(r.d, 0, end));
  q.x = r1(x); q.y = r1(y);
  turnTo(q, dx * r.dir, dy * r.dir);
  aloft(state, q, h);
  if (!done) return;
  delete f.riders[id];
  f.left[id] = f.t;
  settle(q);
  if (ground(state, q.x, q.y, q)) coast(q, dx * r.dir, dy * r.dir, 9);
}
function riptide(state, f, p) {
  if (f.s === 'tear') { // it tears open in front of you
    if (!here(state, p)) { f.life = f.t; return; }
    p.frozen = max(p.frozen ?? 0, 2);
    if (f.t >= TIDE.rip) { f.s = 'ride'; f.pts = [[r1(p.x), r1(p.y), 0, 0]]; f.good = 0; }
    return;
  }
  if (f.s === 'ride') {
    const last = (f.pts ??= [[f.x, f.y, f.t]]).at(-1); // (a game saved before there was a trail)
    let end = !here(state, p) || (p.frozen > 20);
    if (!end) {
      const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0;
      if (kx || ky) f.a += clamp(wrap(atan2(ky, kx) - f.a), -0.115, 0.115); // you bend it with the keys
      f.v = min(15, f.v + 1.1);
      let [x, y, d] = last;
      for (let left = f.v; left > 0 && !end; left -= 5) {
        const s = min(5, left);
        if (!(f.skip > 0) && shut(state, x + cos(f.a) * (s + 16), y + sin(f.a) * (s + 16), p)) {
          const over = small(state, x, y, f.a, p);
          if (over) { f.skip = f.over = over + 16; } // over a small thing
          else { // along a wall, like any water
            const turn = [0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25, 1.6, -1.6].find(o => !shut(state, x + cos(f.a + o) * 28, y + sin(f.a + o) * 28, p) && !shut(state, x + cos(f.a + o) * 14, y + sin(f.a + o) * 14, p));
            if (turn === undefined) { end = true; break; }
            f.a += turn;
          }
        }
        x += cos(f.a) * s; y += sin(f.a) * s; d += s;
        if (f.skip > 0) f.skip -= s;
      }
      const h = f.skip > 0 ? sin(PI * (1 - f.skip / f.over)) * 34 : 0;
      if (d > last[2]) f.pts.push([r1(x), r1(y), r1(d), round(h)]);
      f.len = d;
      p.x = r1(x); p.y = r1(y);
      turnTo(p, cos(f.a), sin(f.a));
      aloft(state, p, h);
      if (ground(state, x, y, p)) f.good = d;
      if (d >= TIDE.far && f.good === d) end = true;
      if (d >= TIDE.far * 1.6) end = true;
    }
    if (end) {
      f.s = 'open'; f.at = f.t; f.life = f.t + TIDE.open;
      if (f.pts.length < 3) { f.life = f.t; if (p) settle(p); return; }
      if (here(state, p)) {
        if (f.good === f.len) { f.left[p.id] = f.t; settle(p); coast(p, cos(f.a), sin(f.a), 9); fx(state, f, 'wash', p.x, p.y, 22); }
        else f.riders[p.id] = { d: f.len, dir: -1, v: 2, stop: f.good }; // nothing to stand on there: it brings you back
      }
    }
  } else { // it lies open: step in at either end, going its way
    const end = f.pts.at(-1)[2];
    for (const q of Object.values(state.players)) {
      if (f.riders[q.id] || !here(state, q) || q.hurl || q.frozen > 0 || f.t - (f.left[q.id] ?? -99) < 12 || f.life - f.t < 12) continue;
      const kx = q.keys?.x ?? 0, ky = q.keys?.y ?? 0;
      if (!kx && !ky) continue;
      for (const [d, dir] of [[0, 1], [end, -1]]) {
        const [x, y, dx, dy] = along(f.pts, d);
        if (hypot(q.x - x, q.y - y) < 50 && (kx * dx + ky * dy) * dir / hypot(kx, ky) > 0.3) { f.riders[q.id] = { d, dir, v: 5 }; fx(state, f, 'wash', x, y, 22); break; }
      }
    }
    for (const [id, r] of Object.entries(f.riders)) riding(state, f, id, r);
    if (Object.keys(f.riders).length) f.life = max(f.life, f.t + 16);
  }
  const way = f.s === 'open' ? Object.values(f.riders)[0]?.dir ?? sign(f.fl ?? 1) : 1; // the water runs the way it is carrying somebody
  f.fl = r1((f.fl ?? 1) + clamp(way - (f.fl ?? 1), -0.2, 0.2)); f.ph = r1((f.ph ?? 0) + f.fl * 6);
  // what stands in it is washed aside, no more
  if (f.t % 2 === 0) for (const t of all(state)) {
    if (t.prop || t.boss || t.secret || !(t.pull || t.push)) continue;
    let best = null, near = TIDE.wide + t.r * 0.5;
    for (let i = 1; i < f.pts.length; i += 2) { const q = f.pts[i], d = hypot(t.x - q[0], t.y - q[1]); if (d < near) { near = d; best = i; } }
    if (best === null) continue;
    const q = f.pts[best], o = f.pts[best - 1], dx = q[0] - o[0], dy = q[1] - o[1], n = hypot(dx, dy) || 1, side = sign((t.x - q[0]) * -dy + (t.y - q[1]) * dx) || 1;
    const vx = (-dy / n * side * 7 + dx / n * 5), vy = (dx / n * side * 7 + dy / n * 5);
    if (!f.hit[t.key] && foe(t) && p) { f.hit[t.key] = 1; hurt(state, p, t, q[0], q[1], 0, 'water', 1); }
    if (t.pull) move(state, t, t.x + vx, t.y + vy, p); else t.push(vx, vy);
  }
}

// ---- GEYSER ----
export const WELL = { rise: 24, self: 15, blow: 40, r: 58, far: 430, high: 150, air: 48 };
function flying(state, p) {
  const g = p.hurl;
  if (p.area !== 'planet' || p.deep || p.puppet) { delete p.hurl; return; }
  g.t++;
  const u = min(1, g.t / g.dur), kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, w = WORLDS[state.landed], inside = p.x > (w?.mapW ?? 1e9);
  let nx = p.x + g.dx * g.far / g.dur + kx * 1.1, ny = p.y + g.dy * g.far / g.dur + ky * 1.1;
  if (inside && shut(state, nx, ny, p)) [nx, ny] = [p.x, p.y]; // indoors the walls hold
  else if (!inside && w) { nx = clamp(nx, 60, (w.mapW ?? 1e9) - 60); ny = clamp(ny, 60, (w.mapH ?? 1e9) - 60); } else if (!w && shut(state, nx, ny, p)) [nx, ny] = [p.x, p.y];
  p.x = r1(nx); p.y = r1(ny);
  aloft(state, p, max(g.t < g.dur ? 0 : 16, sin(PI * u) * g.high));
  if (g.t < g.dur) return;
  if (!ground(state, p.x, p.y, p)) { // still nothing under you: on you go, and after a second of that, back
    if (g.t < g.dur + 50) return;
    [p.x, p.y] = g.safe;
  }
  delete p.hurl;
  settle(p);
  coast(p, g.dx, g.dy, 6);
  const f = { on: state.landed, id: p.id, lift: p.lift ?? 0 };
  fx(state, f, 'wash', p.x, p.y + 20, 26, { big: 1 });
  for (const t of [...all(state)]) if (!t.secret && hypot(t.x - p.x, t.y - p.y) < 74 + t.r) hurt(state, p, t, p.x, p.y, 60, 'water', 4); // you come down hard on whatever is there
}
function geyser(state, f, p) {
  if (f.self && f.t < f.rise && p && !p.hurl && here(state, p)) { p.frozen = max(p.frozen ?? 0, 2); f.x = round(p.x); f.y = round(p.y + 8); } // it is your own feet it comes up under: you brace for it
  const t0 = f.key && f.t < f.rise ? find(state, f.key) : null;
  if (t0 && f.t < 12) { f.x = round(t0.x); f.y = round(t0.y); } // it feels for them, then stays where it is
  if (f.t === f.rise) {
    bump(state, f, f.x, f.y);
    for (const t of [...all(state)]) {
      if (t.secret || hypot(t.x - f.x, (t.y - f.y) * 1.3) > WELL.r + t.r * 0.5) continue;
      if (t.pull && !t.boss && (!t.prop || t.r < 34)) { const d = hypot(t.x - f.x, t.y - f.y) || 1; f.up.push({ key: t.key, x: t.x, y: t.y, dx: r1((t.x - f.x) / d * 1.3), dy: r1((t.y - f.y) / d * 1.3), t: 0, dur: 38 + (f.up.length % 3) * 3 }); hurt(state, p, t, t.x, t.y, 0, 'water', 2); }
      else hurt(state, p, t, f.x, f.y, 40, 'water', 7);
    }
    for (const q of Object.values(state.players)) { // and you, the way you are holding
      if (!here(state, q) || hypot(q.x - f.x, (q.y - f.y) * 1.3) > WELL.r + 12 || (q.power && !q.power.tide)) continue;
      const kx = q.keys?.x ?? 0, ky = q.keys?.y ?? 0, d = hypot(kx, ky);
      q.hurl = { dx: d ? kx / d : 0, dy: d ? ky / d : 0, t: 0, dur: d ? WELL.air : 40, far: WELL.far, high: WELL.high, safe: [q.x, q.y] };
      delete q.coast;
    }
  }
  for (const c of f.up) { // up they go, and down again
    const t = find(state, c.key);
    c.t++;
    if (!t) { c.t = 99; continue; }
    if (!shut(state, c.x + c.dx, c.y + c.dy, p)) { c.x += c.dx; c.y += c.dy; }
    const u = min(1, c.t / c.dur), h = sin(PI * u) * 118;
    t.pull(c.x, c.y - h); t.x = c.x; t.y = c.y - h;
    t.hold?.(4);
    if (c.t < c.dur) continue;
    fx(state, f, 'wash', c.x, c.y + 8, 22);
    fx(state, f, 'stun', c.x, c.y, 34, { key: c.key });
    hurt(state, p, t, c.x, c.y, 0, 'water', 6);
    for (const o of [...all(state)]) if (o.key !== c.key && !o.secret && hypot(o.x - c.x, o.y - c.y) < 60 + o.r) hurt(state, p, o, c.x, c.y, 34, 'water', 3);
  }
  if (f.up.length) f.up = f.up.filter(c => c.t < c.dur);
  if (f.up.length && f.life - f.t < 3) f.life = f.t + 3;
}

// ---- SNOWBALL ----
export const BALL = { hands: 9, most: 48, roll: 170 };
function snowball(state, f, p) {
  if (f.gone) { f.life = f.t; return; }
  if (!here(state, p)) { crumble(state, f, p); return; }
  f.life = f.t + 3;
  const cold = !WARM.has(f.on);
  if (f.t <= BALL.hands) { f.x = p.x + f.dx * 26; f.y = p.y + 18 + f.dy * 18; f.r = 4 + f.t * 0.7; return; }
  const aim = kit(p).aim;
  const off = aim && hypot(aim[0] - f.x, aim[1] - f.y) > 46 ? wrap(atan2(aim[1] - f.y, aim[0] - f.x) - f.a) : 0;
  f.a += clamp(off, -0.05, 0.05); // it is heavy: it only leans the way you point
  f.dx = cos(f.a); f.dy = sin(f.a);
  f.v = r1(abs(off) > 0.9 ? max(4.4, (f.v || 4.2) - 0.35) : min(9.4, (f.v || 4.2) + 0.11)); // and it has to slow down to come round
  if (cold || f.t < 62) f.r = min(cold ? BALL.most : 34, f.r + f.v * 0.056); else f.r -= 0.32;
  if (f.r < 7) { fx(state, f, 'puddle', f.x, f.y, 160, { r: 15 }); f.life = f.t; return; } // melted away
  const nx = f.x + f.dx * f.v, ny = f.y + f.dy * f.v;
  if (shut(state, nx + f.dx * f.r * 0.5, ny + f.dy * f.r * 0.4 - 14, p) || f.t > BALL.roll) return crumble(state, f, p);
  if (wet(state, nx, ny)) return crumble(state, f, p);
  f.x = nx; f.y = ny;
  f.roll = r1(f.roll + f.v / max(10, f.r));
  const tr = state.moveFx.find(o => o.n === f.track);
  if (tr) { tr.life = tr.t + 120; const q = tr.pts.at(-1); if (!q || hypot(q[0] - f.x, q[1] - f.y) > 9) { tr.pts.push([round(f.x), round(f.y), round(f.r), tr.t]); } }
  for (const t of [...all(state)]) {
    if (t.secret || f.stuck.some(s => s.key === t.key)) continue;
    const near = hypot(t.x - f.x, t.y - f.y + 10);
    if (near > t.r * 0.7 + f.r * 0.9) continue;
    if (t.pull && !t.boss && t.r <= max(14, f.r * 0.92) && f.stuck.length < 8) { // small enough: it goes round with the ball now
      f.stuck.push({ key: t.key, a: r1(-f.roll + 1.2), side: r1(clamp(((t.x - f.x) * -f.dy + (t.y - f.y) * f.dx) / max(12, f.r), -0.8, 0.8)) });
      hurt(state, p, t, f.x, f.y, 0, 'snow', 2);
      f.r = min(BALL.most, f.r + 2);
    } else if (state.tick >= (f.hit[t.key] ?? 0)) { // too big: shoved, or it is the ball that breaks
      f.hit[t.key] = state.tick + 24;
      if (t.boss || !(t.push || t.pull)) { if (t.prop && f.r < 20) continue; return crumble(state, f, p); }
      hurt(state, p, t, f.x, f.y, 40 + f.r * 2, 'snow', 2 + round(f.r * 0.08));
      if (!t.push && t.pull) move(state, t, t.x + f.dx * 14, t.y + f.dy * 14, p);
    }
  }
  f.stuck = f.stuck.filter(s => { // turning with it: under it, up the back and over the top
    const t = find(state, s.key);
    if (!t) return false;
    const a = f.roll + s.a, out = f.r * 0.98, up = cos(a) * out, fw = sin(a) * out;
    t.pull(f.x + f.dx * fw - f.dy * s.side * f.r, f.y + f.dy * fw * 0.6 + f.dx * s.side * f.r * 0.5 - f.r * 0.8 - up * 0.8 + 18);
    t.hold?.(4);
    return true;
  });
}
/** It breaks: the bigger, the harder and wider. */
function crumble(state, f, p) {
  f.life = f.t; f.gone = 1;
  const r = f.r, R = 38 + r * 1.75, dmg = round(3 + r * 0.42);
  fx(state, f, 'snowburst', f.x, f.y, 40, { r: round(r), a: r1(f.a) });
  bump(state, f, f.x, f.y);
  f.stuck.forEach((s, i) => { const t = find(state, s.key), a = f.a + (i % 2 ? 1 : -1) * (0.5 + i * 0.4); if (!t) return; for (const d of [r + 34, r * 0.6, 0]) if (ground(state, f.x + cos(a) * d, f.y + sin(a) * d, p) || d === 0) { t.pull(f.x + cos(a) * d, f.y + sin(a) * d); break; } });
  f.stuck = [];
  listAt = -1;
  if (!p || p.area !== 'planet') return;
  for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < R + t.r * 0.6) { hurt(state, p, t, f.x, f.y, 30 + r, 'snow', dmg); if (r > 26) t.hold?.(30); }
  const k = kit(p), s = k.slots.indexOf('snowball');
  if (s >= 0) k.cool[s] = max(k.cool[s], 22);
}

// ---- ICE SLIDE: the dash itself is in moves.js; this is the road it leaves ----
export const ROAD = { wide: 32, lasts: 260 };
export function iceDash(state, f, p) {
  if (f.t === 1) f.road = add(state, { kind: 'iceroad', who: f.who, x: p.x, y: p.y, lift: f.lift, on: f.on, life: ROAD.lasts, pts: [[round(f.x), round(f.y)]], slip: {}, was: {}, dx: r1(f.dx), dy: r1(f.dy) }).n;
  const road = state.moveFx.find(o => o.n === f.road), q = road?.pts.at(-1);
  if (road && hypot(q[0] - p.x, q[1] - p.y) > 8) road.pts.push([round(p.x), round(p.y)]);
  if (f.t === 12) { coast(p, f.dx, f.dy, 15); if (road) road.tail = road.t + 16; }
}
const onRoad = (f, x, y, r) => { let best = 1e9; for (let i = 0; i < f.pts.length; i++) { const d = hypot(x - f.pts[i][0], (y - f.pts[i][1]) * 1.25); if (d < best) best = d; } return best < r; };
function iceroad(state, f, p) {
  if (p && f.tail > f.t && here(state, p)) { const q = f.pts.at(-1); if (hypot(q[0] - p.x, q[1] - p.y) > 8) f.pts.push([round(p.x), round(p.y)]); } // to the end of your slide
  if (f.life - f.t < 24) return;
  for (const q of Object.values(state.players)) { // you go fast on it, and take a while to stop
    if (!here(state, q) || q.hurl || q.power || q.frozen > 0) continue;
    const kx = q.keys?.x ?? 0, ky = q.keys?.y ?? 0;
    if ((!kx && !ky) || !onRoad(f, q.x, q.y, ROAD.wide)) continue;
    const c = q.coast ?? { x: 0, y: 0 }, d = hypot(kx, ky);
    c.x = clamp(c.x + kx / d * 0.9, -6.5, 6.5); c.y = clamp(c.y + ky / d * 0.9, -6.5, 6.5);
    if (hypot(c.x, c.y) > 0.7) q.coast = c;
  }
  if (f.t > 6 && f.t % 2 === 0) for (const t of [...all(state)]) { // creatures lose their feet
    if (t.prop || t.boss || t.secret || !t.pull || f.slip[t.key] || f.t < (f.was[t.key] ?? 0) || !onRoad(f, t.x, t.y, ROAD.wide + t.r * 0.3)) continue;
    const s = hypot(f.dx, f.dy) || 1, w = Object.keys(f.was).length % 2 ? 0.35 : -0.35, a = atan2(f.dy / s, f.dx / s) + w;
    f.slip[t.key] = { dx: r1(cos(a)), dy: r1(sin(a)), v: 9, t: 0, hit: {} };
    if (foe(t) && p) hurt(state, p, t, t.x, t.y, 0, 'snow', 1);
  }
  for (const [key, s] of Object.entries(f.slip)) {
    const t = find(state, key);
    s.t++;
    if (!t || s.v < 1 || s.t > 90) { delete f.slip[key]; f.was[key] = f.t + 50; if (t) fx(state, f, 'stun', t.x, t.y, 40, { key }); continue; }
    t.hold?.(4);
    if (!move(state, t, t.x + s.dx * s.v, t.y + s.dy * s.v, p)) { if (p && foe(t)) hurt(state, p, t, t.x + s.dx * 20, t.y + s.dy * 20, 0, 'snow', 2); s.v = 0; continue; } // into a wall
    s.v *= onRoad(f, t.x, t.y, ROAD.wide + 14) ? 0.975 : 0.9;
    const o = all(state).find(q => q.key !== key && !q.prop && !q.secret && !s.hit[q.key] && hypot(q.x - t.x, q.y - t.y) < (q.r + t.r) * 0.62);
    if (!o || !p) continue; // and slide into one another
    s.hit[o.key] = 1;
    hurt(state, p, o, t.x, t.y, 30, 'snow', 2);
    hurt(state, p, t, o.x, o.y, 0, 'snow', 1);
    if (o.pull && !o.boss) { f.slip[o.key] = { dx: s.dx, dy: s.dy, v: s.v, t: 0, hit: { [key]: 1 } }; s.v *= 0.45; }
  }
}

// ---- BOTTLED QUIET ----
export const JAR = { lasts: 420, rest: 240, far: 760, late: 70 };
/** The cork comes out and the quiet pours over you. On Hush you make no sound (hush.js); anywhere else nobody can see you. Whatever was after you
 *  goes to where it last had you and looks about there. A blow you strike gives you away. */
function quiet(state, f, p) {
  if (!here(state, p)) { f.life = f.t; return; }
  f.x = round(p.x); f.y = round(p.y); f.lift = p.lift ?? 0;
  if (!p.jar) { p.jar = { hid: !p.untouched }; p.untouched = true; }
  if (f.t >= JAR.lasts) return uncork(state, f, p);
  if (f.t >= JAR.lasts - JAR.late) p.jar.late = 1;
  const seen = {};
  for (const t of all(state)) {
    if (t.boss || !t.pull || !foe(t)) continue;
    const d = hypot(t.x - p.x, t.y - p.y) || 1;
    if (d > JAR.far) continue;
    const was = f.at[t.key];
    if (was) {
      const mx = t.x - was[0], my = t.y - was[1], m = hypot(mx, my), lost = f.lost[t.key];
      if (m > 0.3 && m < 40 && (mx * (p.x - was[0]) + my * (p.y - was[1])) > 0.35 * m * hypot(p.x - was[0], p.y - was[1])) { // it was coming for you
        const g = lost ?? (f.lost[t.key] = [0, 0, f.t]), age = f.t - g[2], a = g[2] + t.key.length * 1.7 + floor(age / 64) * 2.4, r = age < 64 ? 26 : 110, gx = f.ox + cos(a) * r, gy = f.oy + sin(a) * r * 0.7, D = hypot(gx - was[0], gy - was[1]), v = min(D, max(0.8, min(m, 2.4)));
        if (D < 6 || !move(state, t, was[0] + (gx - was[0]) / D * v, was[1] + (gy - was[1]) / D * v, p)) move(state, t, was[0], was[1], p);
      }
      if (f.lost[t.key]) { f.lost[t.key][0] = round(t.x); f.lost[t.key][1] = round(t.y - t.r); }
    }
    seen[t.key] = [r1(t.x), r1(t.y)];
  }
  for (const k of Object.keys(f.lost)) if (!seen[k]) delete f.lost[k];
  f.at = seen;
}
/** It has run out, or you have given yourself away: it only wears off. Nobody is hurt by it. */
function uncork(state, f, p) {
  f.life = f.t; f.gone = 1;
  if (p.jar) unjar(p);
  fx(state, f, 'wornoff', p.x, p.y, 34, {});
  const k = kit(p), s = k.slots.indexOf('quiet');
  if (s >= 0) k.cool[s] = max(k.cool[s], JAR.rest);
}
/** You struck something out of the quiet: now they know where you are. */
export function givenAway(state, p, t) {
  const f = mine(state, p, 'quiet');
  if (f && !t.prop && t.max) uncork(state, f, p);
}
// ---- BELL DROP ----
/** It is down after `fall` ticks. It catches who is within `under` of it, and any blow within `hear` rings it; the fourth cracks it. */
export const BELL = { fall: 20, lasts: 340, under: 70, hear: 104, rings: 4, gap: 13 };
function bell(state, f, p) {
  if (f.wob > 0) f.wob--;
  if (f.t < BELL.fall) { const t = f.t < 13 && f.key ? find(state, f.key) : null; if (t) { f.x = round(t.x); f.y = round(t.y); } return; } // only its shadow, on whoever it is meant for
  if (f.t === BELL.fall) {
    bump(state, f, f.x, f.y);
    for (const s of [-1, 0, 1]) fx(state, f, 'dust', f.x + s * 44, f.y + 26, 20);
    if (p?.area === 'planet') for (const t of [...all(state)]) {
      if (t.secret || hypot(t.x - f.x, (t.y - f.y) * 1.25) > BELL.under + t.r * 0.5) continue;
      if (foe(t) && t.pull && !t.boss) f.in.push(t.key);
      hurt(state, p, t, f.x, f.y, 0, 'hum', 7);
    }
    return toll(state, f);
  }
  for (const key of f.in) { const t = find(state, key); if (!t) continue; t.hold?.(4); t.pull(f.x, f.y); t.x = f.x; t.y = f.y; } // shut in under it
  for (const q of state.moveFx) if (q.kind === 'slash' && q.on === f.on && !q.rang && hypot(q.x + cos(q.angle) * 40 - f.x, q.y + sin(q.angle) * 40 - f.y) < BELL.hear) { q.rang = 1; knock(state, f); break; }
  if (!f.gone && f.t >= f.life - 2) { f.gone = 1; f.life = f.t; fx(state, f, 'bellup', f.x, f.y, 44); } // hauled up again
}
const knock = (state, f) => { if (!f.gone && f.t > BELL.fall && f.t - f.last >= BELL.gap) toll(state, f); };
/** It rings, wider and harder every time, and all who hear it are hurt. */
function toll(state, f) {
  const n = f.rung++, great = n >= BELL.rings;
  f.last = f.t; f.wob = 18;
  add(state, { kind: 'ring', x: f.x, y: f.y, who: f.who, lift: f.lift, on: f.on, life: great ? 40 : 18 + n * 3, far: great ? 380 : 130 + n * 36, dmg: great ? 12 : 2 + n, k: min(4, n), great, hit: {} });
  if (great) { f.gone = 1; f.life = f.t; fx(state, f, 'shards', f.x, f.y, 46); }
}
/** Every blow that lands beside a bell rings it (moves.js tells of each one). */
export function bellHears(state, x, y) { for (const f of [...state.moveFx ?? []]) if (f.kind === 'bell' && f.on === state.landed && hypot(x - f.x, y - f.y) < BELL.hear) knock(state, f); }
function ring(state, f, p) {
  const r = f.far * (1 - (1 - f.t / f.life) ** 1.7);
  f.r = round(r);
  if (!p || p.area !== 'planet') return;
  for (const t of [...all(state)]) {
    if (t.secret || f.hit[t.key] || hypot(t.x - f.x, t.y - f.y) > r + t.r * 0.4) continue;
    f.hit[t.key] = 1;
    hurt(state, p, t, f.x, f.y, f.great ? 90 : 20 + f.k * 8, 'hum', f.dmg);
    if (f.great) t.hold?.(40);
  }
}
// ---- PUPPET STRINGS ----
export const SEW = { lasts: 340, up: 14, fast: 0.85, most: 9, high: 9, rest: 150 };
/** A gold cross comes down over your head, its strings lift you off your feet, and it carries you along: every step you take goes nearly twice as far. */
function strings(state, f, p) {
  if (!here(state, p)) { f.life = f.t; return; }
  if (f.t >= f.life - 2) return cutLoose(state, f, p);
  const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, dx = p.x - f.px, dy = p.y - f.py, d = hypot(dx, dy), go = (kx || ky) && d > 0.2 && d < 26;
  f.up = r1(min(1, f.t / SEW.up));
  if (go && f.t > SEW.up / 2) { // what you have just walked, and most of it again, as far as there is ground
    const k = min(SEW.fast, SEW.most / d), ex = dx * k, ey = dy * k, n = max(1, Math.ceil(max(abs(ex), abs(ey)) / 5)), swum = wet(state, p.x, p.y) || p.power?.kind === 'float', open = (x, y) => !shut(state, x, y, p) && (swum || !wet(state, x, y));
    for (let i = 0; i < n; i++) { if (open(p.x + ex / n, p.y)) p.x += ex / n; if (open(p.x, p.y + ey / n)) p.y += ey / n; }
  }
  f.run = r1(clamp((f.run ?? 0) + (go ? 0.1 : -0.1), 0, 1));
  f.vx = r1((f.vx ?? 0) * 0.8 + (go ? dx : 0) * 0.2); f.vy = r1((f.vy ?? 0) * 0.8 + (go ? dy : 0) * 0.2);
  f.px = p.x; f.py = p.y; f.x = round(p.x); f.y = round(p.y);
  if (!p.power && state.landed !== 'Fathom') { p.strung = true; p.floatY = round(f.up * SEW.high + f.run * abs(sin(f.t * 0.24)) * 7); } // (in the sea you go on swimming)
}
function unstring(p) { delete p.strung; if (!p.power) delete p.floatY; }
/** The strings are cut: they curl up and fall, and you are on your feet again. */
function cutLoose(state, f, p) {
  f.life = f.t; f.gone = 1; unstring(p);
  fx(state, f, 'snap', p.x, p.y - 70, 30, { px: round(p.x), py: round(p.y - 4) });
  const k = kit(p), s = k.slots.indexOf('strings');
  if (s >= 0) k.cool[s] = max(k.cool[s], SEW.rest);
}
/** Down, and out of it for a moment. */
function stun(state, f, p) {
  const t = find(state, f.key);
  if (!t) { f.life = min(f.life, f.t); return; }
  t.hold?.(4);
  if (t.pull && hypot(t.x - f.x, t.y - f.y) < 60) { t.pull(f.x, f.y); t.x = f.x; t.y = f.y; } else { f.x = t.x; f.y = t.y; }
}

// ---- DOLL DOUBLE ----
export const DOLL = { hp: 9, lasts: 420, lure: 360, fall: 11 };
function doll(state, f, p) {
  if (!here(state, p)) { if (f.t > 20) stuffing(state, f, p); return; }
  if (f.wob > 0) f.wob--;
  if (f.arm > 0) f.arm--;
  if (f.t < DOLL.fall) return;
  if (f.t === DOLL.fall) fx(state, f, 'dust', f.x, f.y + 22, 20);
  const at = {};
  for (const t of all(state)) {
    if (!foe(t)) continue;
    const d = hypot(t.x - f.x, t.y - f.y), near = t.r * 0.6 + 34;
    if (d > (t.boss ? near : DOLL.lure)) continue;
    if (!t.boss && t.pull) { // it takes the doll for you
      const [x, y] = f.at[t.key] ?? [t.x, t.y], e = hypot(f.x - x, f.y - y) || 1;
      if (e > near) move(state, t, x + (f.x - x) / e * min(3, e - near), y + (f.y - y) / e * min(3, e - near), p); else if (hypot(t.x - x, t.y - y) < 40) move(state, t, x, y, p);
      at[t.key] = [r1(t.x), r1(t.y)];
    }
    if (d < near + 14 && f.t >= (f.hit[t.key] ?? 0)) { f.hit[t.key] = f.t + (t.boss ? 14 : 42); f.hp -= t.boss ? 2 : 1; f.wob = 14; f.from = r1(atan2(f.y - t.y, f.x - t.x)); fx(state, f, 'fluff', f.x, f.y - 20, 26, { n0: 4 }); }
  }
  f.at = at;
  if (f.t % 32 === 0) { // it flails back
    const near = [...all(state)].filter(t => foe(t) && hypot(t.x - f.x, t.y - f.y) < 66 + t.r);
    if (near.length) { f.arm = 14; for (const t of near) { hurt(state, p, t, f.x, f.y, 24, 'gold', 3); delete f.at[t.key]; } }
  }
  if (f.hp <= 0 || f.t >= f.life - 2) stuffing(state, f, p);
}
function stuffing(state, f, p) {
  f.life = f.t;
  fx(state, f, 'fluff', f.x, f.y - 14, 60, { n0: 34, big: 1 });
  bump(state, f, f.x, f.y);
  if (p && p.area === 'planet') for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < 118 + t.r) hurt(state, p, t, f.x, f.y, 120, 'gold', 7);
  if (!p?.kit) return;
  const s = p.kit.slots.indexOf('doll');
  if (s >= 0) p.kit.cool[s] = max(p.kit.cool[s], 130);
}

// ---- LODESTONE: MAGNET BURST drags them into a knot and slams it; SHARD STORM rings you with flying metal ----
export const MAGNET_MOVE = { reach: 280, pull: 45 }, STORM = { out: 92, lasts: 300 };
function magnet(state, f, p) {
  if (!here(state, p) || f.t > MAGNET_MOVE.pull) return;
  if (f.t < MAGNET_MOVE.pull) {
    for (const t of all(state)) {
      if (!foe(t)) continue;
      const d = hypot(t.x - f.x, t.y - f.y);
      if (d < MAGNET_MOVE.reach && d > 24) move(state, t, t.x + (f.x - t.x) / d * min(7, d - 24), t.y + (f.y - t.y) / d * min(7, d - 24), p);
    }
    return;
  }
  bump(state, f, f.x, f.y);
  fx(state, f, 'clang', f.x, f.y, 2);
  for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < 110 + t.r) hurt(state, p, t, f.x, f.y, 70, 'steel', 7);
}
function ironstorm(state, f, p) {
  if (!here(state, p)) return;
  f.x = round(p.x); f.y = round(p.y); f.lift = p.lift ?? 0;
  for (const t of [...all(state)]) {
    if (t.secret || hypot(t.x - f.x, t.y - f.y) > STORM.out + t.r || f.t < (f.hit[t.key] ?? 0)) continue;
    f.hit[t.key] = f.t + 24;
    hurt(state, p, t, f.x, f.y, 26, 'steel', 3);
  }
}
// ---- MOSSVALE: SPORE BLOOM is a cloud that gnaws and slows; ROOT SNARE holds them where they stand ----
export const BLOOM = { r: 130, lasts: 260 }, SNARE = { r: 160, at: 12, lasts: 200 };
function spores(state, f, p) {
  if (!here(state, p) || f.t % 30 !== 0) return;
  const r = min(BLOOM.r, 40 + f.t * 2);
  for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < r + t.r) { t.hold?.(10); hurt(state, p, t, f.x, f.y, 0, 'spore', 2); }
}
function roots(state, f, p) {
  if (!here(state, p) || f.t < SNARE.at) return;
  if (f.t === SNARE.at) {
    f.caught = [];
    for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < SNARE.r + t.r) { f.caught.push([t.key, round(t.x), round(t.y), round(t.r)]); hurt(state, p, t, f.x, f.y, 0, 'bark', 4); }
    bump(state, f, f.x, f.y);
    return;
  }
  for (const [key, x, y] of f.caught ?? []) { const t = find(state, key); if (t && !t.boss) { t.hold?.(2); move(state, t, x, y, p); } }
}
// ---- DERMA: BURROW takes you under the ground, quick and out of reach, and you burst up where you like ----
export const DIG = { lasts: 96, speed: 4 };
function burrow(state, f, p) {
  if (!here(state, p)) return void (f.life = f.t);
  const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, d = hypot(kx, ky);
  if (d) { if (ground(state, p.x + kx / d * DIG.speed, p.y, p)) p.x += kx / d * DIG.speed; if (ground(state, p.x, p.y + ky / d * DIG.speed, p)) p.y += ky / d * DIG.speed; }
  f.x = round(p.x); f.y = round(p.y);
  const last = (f.pts ??= [[f.x, f.y, f.t]]).at(-1); // (a game saved before there was a trail)
  if (hypot(f.x - last[0], f.y - last[1]) > 10) f.pts.push([f.x, f.y, f.t]);
  if (f.t < f.life - 2) return;
  f.life = f.t;
  if (f.hid) delete p.untouched;
  delete p.dug;
  bump(state, f, f.x, f.y);
  fx(state, f, 'erupt', f.x, f.y, 46, { pts: [...f.pts.slice(-26), [f.x, f.y, f.t]] });
  for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < 120 + t.r) hurt(state, p, t, f.x, f.y, 110, 'bone', 8);
}

// ---- hearts, wherever a place keeps them ----
/** One heart back, in whichever of them is short. False if you are whole. */
/** The store of hearts you are short in (this planet's), if any. */
function short(state, p) {
  const ws = state.worlds?.[state.landed] ?? {};
  const pools = [[p.worm, 'hp', () => WORM_HEARTS], [p.skin, 'hp', () => skinMost(ws)], [p.king, 'hp', () => KING_HEARTS], [p.cold, 'hp', () => COLD_HEARTS], [p.works, 'hp', () => WORKS_HEARTS], [p.fa, 'wp', () => seaMost(ws)], [p, 'vhp', () => veldtHearts(ws)]];
  return pools.find(([pool, field, cap]) => pool?.[field] != null && pool[field] > 0 && pool[field] < cap());
}
export function mend(state, p) {
  const s = short(state, p);
  if (s) s[0][s[1]]++;
  return !!s;
}
// ---- DERMA: GRAFTS are lumps of skin. They stick where they land, go after what would harm you, and mend whoever is hurt and touches one ----
export const GRAFT = { lasts: 720, sense: 190, most: 6, fly: 18 };
function graft(state, f, p) {
  if (f.gulp > 0) f.gulp--;
  if (f.s === 'fly') {
    const u = min(1, f.t / GRAFT.fly);
    f.x = r1(f.sx + (f.tx - f.sx) * u); f.y = r1(f.sy + (f.ty - f.sy) * u); f.z = round(sin(u * PI) * 60);
    if (u >= 1) { f.s = 'sit'; f.z = 0; f.gulp = 8; }
    return;
  }
  if (f.s === 'on') {
    const t = find(state, f.key);
    if (!t) { f.s = 'sit'; delete f.key; return; }
    f.x = r1(t.x + f.ox); f.y = r1(t.y + f.oy);
    if ((f.t - f.since) % (t.boss ? 50 : 36) === 18) { t.hold?.(10); hurt(state, p, t, f.x, f.y, 0, 'bone', 2); f.gulp = 10; }
    return;
  }
  for (const q of Object.values(state.players)) if (q.area === 'planet' && !q.deep && hypot(q.x - f.x, q.y - f.y) < 34 && mend(state, q)) { fx(state, f, 'splat', q.x, q.y - 14, 30); f.life = f.t; return; }
  delete f.hop;
  f.z = 0;
  const toYou = here(state, p) ? hypot(p.x - f.x, p.y - f.y) : Infinity;
  if (toYou < GRAFT.sense + 40 && short(state, p)) { // you are hurt: it comes hopping to you
    const x = f.x + (p.x - f.x) / (toYou || 1) * 3.4, y = f.y + (p.y - f.y) / (toYou || 1) * 3.4;
    if (!shut(state, x, y, p)) { f.x = r1(x); f.y = r1(y); f.hop = 1; f.z = round(abs(sin(f.t * 0.22)) * 20); }
    return;
  }
  let best = null, near = GRAFT.sense;
  for (const t of all(state)) if (foe(t)) { const e = hypot(t.x - f.x, t.y - f.y) - t.r; if (e < near) { near = e; best = t; } }
  if (!best) return;
  if (near < 14) { f.s = 'on'; f.key = best.key; f.since = f.t; f.ox = r1((f.x - best.x) * 0.35); f.oy = r1((f.y - best.y) * 0.35 - 6); f.gulp = 10; return; }
  const n = hypot(best.x - f.x, best.y - f.y) || 1, x = f.x + (best.x - f.x) / n * 4, y = f.y + (best.y - f.y) / n * 4;
  if (!shut(state, x, y, p)) { f.x = r1(x); f.y = r1(y); }
}
// ---- LODESTONE: SCRAP ARMOR snaps plates onto you; each takes a blow, and then they all fly off at once ----
export const SCRAP = { lasts: 480, plates: 6, up: 14 };
function doff(p) { if (p.plated?.hid && !p.dug && !p.bubbled) delete p.untouched; delete p.plated; }
function unbubble(p) { if (p.bubbled?.hid && !p.dug && !p.plated) delete p.untouched; delete p.bubbled; }
function scrap(state, f, p) {
  if (!here(state, p)) { f.life = f.t; doff(p); return; }
  f.x = round(p.x); f.y = round(p.y); f.lift = p.lift ?? 0;
  if (f.clank > 0) f.clank--;
  if (f.t >= SCRAP.up) for (const t of [...all(state)]) {
    if (f.plates <= 0) break;
    const dx = t.x - f.x, dy = t.y - f.y, d = hypot(dx, dy) || 1;
    if (!foe(t) || d > t.r + 40 || f.t < (f.hit[t.key] ?? 0)) continue;
    f.hit[t.key] = f.t + 40; f.plates--; f.clank = 12; f.from = r1(atan2(dy, dx));
    t.push?.(dx / d * 34, dy / d * 34);
    fx(state, f, 'impact', t.x, t.y - 14, 16, { col: 'steel' });
  }
  if (f.plates <= 0 || f.t >= f.life - 2) fling(state, f, p);
}
function fling(state, f, p) {
  const left = max(2, f.plates);
  f.life = f.t;
  doff(p);
  bump(state, f, f.x, f.y);
  fx(state, f, 'shrapnel', f.x, f.y - 14, 30, { n0: left });
  for (const t of [...all(state)]) if (!t.secret && hypot(t.x - f.x, t.y - f.y) < 180 + t.r) hurt(state, p, t, f.x, f.y, 90, 'steel', 3 + left);
  const s = p.kit?.slots.indexOf('scrap');
  if (s >= 0) p.kit.cool[s] = max(p.kit.cool[s], 220);
}
/** What you have just walked, and some of it again, as far as there is ground. True while you are going. */
function hasten(state, f, p, more, most) {
  const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, dx = p.x - (f.px ?? p.x), dy = p.y - (f.py ?? p.y), d = hypot(dx, dy), go = !!(kx || ky) && d > 0.2 && d < 26;
  if (go) {
    const k = min(more, most / d), ex = dx * k, ey = dy * k, n = max(1, Math.ceil(max(abs(ex), abs(ey)) / 5)), swum = wet(state, p.x, p.y) || p.power?.kind === 'float', open = (x, y) => !shut(state, x, y, p) && (swum || !wet(state, x, y));
    for (let i = 0; i < n; i++) { if (open(p.x + ex / n, p.y)) p.x += ex / n; if (open(p.x, p.y + ey / n)) p.y += ey / n; }
  }
  f.px = p.x; f.py = p.y;
  return go;
}
// ---- CORONA: BLOOD RUSH. Your heart pounds, you run and cut much faster, and what you hit goes up in a blood bubble until it ends ----
export const RUSH = { lasts: 360, more: 0.75, rise: 38, grace: 30 };
/** A blow struck in the rush: it is shut in a bubble and begins to rise. */
export function rushHit(state, p, t) {
  const f = mine(state, p, 'rush');
  if (!f || !foe(t) || t.boss || f.held.some(h => h.key === t.key)) return;
  f.held.push({ key: t.key, x: round(t.x), y: round(t.y), r: round(t.r), at: f.t });
}
function rush(state, f, p) {
  if (!here(state, p)) { f.life = f.t; delete p.rush; return; }
  hasten(state, f, p, RUSH.more, 7);
  f.x = round(p.x); f.y = round(p.y); f.lift = p.lift ?? 0;
  if (f.shield) { // the bubble about you takes the first thing to reach you, and throws back all that is near
    const close = (t, d) => foe(t) && !f.held.some(h => h.key === t.key) && hypot(t.x - p.x, t.y - p.y) < t.r + d;
    if ([...all(state)].some(t => close(t, 34))) {
      f.shield = 0; f.popped = f.t;
      for (const t of [...all(state)]) if (close(t, 110)) { const d = hypot(t.x - p.x, t.y - p.y) || 1; t.push?.((t.x - p.x) / d * 60, (t.y - p.y) / d * 60); }
      fx(state, f, 'bloodpop', p.x, p.y - 4, 60, { r: 34, fall: 0 });
    }
  } else if (p.bubbled && f.t > f.popped + RUSH.grace) unbubble(p);
  for (const h of f.held) {
    const t = find(state, h.key);
    if (!t) { h.gone = 1; continue; }
    const up = min(1, (f.t - h.at) / 30);
    t.hold?.(3);
    if (move(state, t, h.x, h.y - RUSH.rise * up + sin((f.t + h.at) * 0.09) * 4 * up, p)) h.moved = 1;
    h.now = [round(t.x), round(t.y)];
  }
  f.held = f.held.filter(h => !h.gone);
  if (f.t >= f.life - 2) burst(state, f, p);
}
function burst(state, f, p) {
  f.life = f.t;
  delete p.rush;
  unbubble(p);
  for (const h of f.held) {
    const t = find(state, h.key);
    if (!t) continue;
    fx(state, f, 'bloodpop', t.x, t.y - 14, 60, { r: h.r, fall: h.moved ? round(h.y - t.y) : 0 });
    if (h.moved) move(state, t, h.x, h.y, p);
    hurt(state, p, t, t.x, t.y - 30, 0, 'blood', 8);
  }
  f.held = [];
  bump(state, f, f.x, f.y);
  const s = p.kit?.slots.indexOf('bloodrush');
  if (s >= 0) p.kit.cool[s] = max(p.kit.cool[s], 300);
}
// ---- CORONA: MINI VEINSTRIDER. A small purple one carries you, and bites what is in its way ----
export const MOUNT = { lasts: 900, more: 0.9, seat: 12 };
function dismount(p) { delete p.mounted; if (!p.power && !p.strung) delete p.floatY; }
function strider(state, f, p) {
  if (!here(state, p) || p.power || p.vride) { f.life = f.t; dismount(p); return; }
  const go = hasten(state, f, p, MOUNT.more, 8);
  f.x = round(p.x); f.y = round(p.y); f.lift = p.lift ?? 0;
  if (go) { const a = atan2(p.keys.y, p.keys.x); f.a = r1(a); }
  const last = f.trail[0];
  if (hypot(f.x - last[0], f.y - last[1]) >= 5) { f.trail.unshift([f.x, f.y]); if (f.trail.length > 24) f.trail.pop(); }
  p.mounted = true;
  p.floatY = round(min(1, f.t / 10) * MOUNT.seat + (go ? abs(sin(f.t * 0.4)) * 3 : 0));
  const hx = f.x + cos(f.a) * 34, hy = f.y + sin(f.a) * 34;
  for (const t of [...all(state)]) if (foe(t) && hypot(t.x - hx, t.y - hy) < t.r + 22 && f.t >= (f.hit[t.key] ?? 0)) { f.hit[t.key] = f.t + 30; f.chomp = f.t; hurt(state, p, t, f.x, f.y, 40, 'blood', 3); }
  if (f.t >= f.life - 2) getDown(state, f, p);
}
function getDown(state, f, p) {
  f.life = f.t;
  dismount(p);
  fx(state, f, 'dust', f.x, f.y + 16, 20);
  fx(state, f, 'strdive', f.x, f.y, 28, { a: f.a, trail: f.trail.slice() });
  const s = p.kit?.slots.indexOf('strider');
  if (s >= 0) p.kit.cool[s] = max(p.kit.cool[s], 150);
}

export const STEPS = { graft, scrap, rush, strider, riptide, geyser, snowball, iceroad, quiet, bell, ring, strings, stun, doll, magnet, ironstorm, spores, roots, burrow };

/** A press while the power is already at work. True if that was all it meant. */
export function pressAgain(state, p, id, a, c, slot) {
  const k = kit(p);
  if (!here(state, p) || p.engrave) return false;
  if (id === 'snowball') { const f = mine(state, p, 'snowball'); if (f && f.t > BALL.hands + 2) crumble(state, f, p); return !!f; }
  if (id === 'quiet') { const f = mine(state, p, 'quiet'); if (f && f.t > 16) uncork(state, f, p); return !!f; }
  if (id === 'geyser') { const w = k.wells; if (!w || w.n <= 0 || state.tick > w.until || state.tick - w.at < 10) return !!w && state.tick <= w.until && w.n > 0; w.n--; w.at = state.tick; w.until = state.tick + 90; well(state, p, a); return true; }
  if (id === 'doll') { // you and it change places
    const f = mine(state, p, 'doll');
    if (!f) return false;
    if (f.t < DOLL.fall + 4 || f.t - (f.sw ?? 0) < 16 || p.hurl || p.power?.tide || !ground(state, f.x, f.y, p)) return true;
    const [x, y] = [p.x, p.y];
    fx(state, f, 'swap', x, y, 24, { tx: f.x, ty: f.y });
    p.x = f.x; p.y = f.y; f.x = r1(x); f.y = r1(y); f.sw = f.t; f.at = {}; f.wob = 10; f.face = p.face;
    delete p.coast;
    return true;
  }
  if (id === 'scrap') { const f = mine(state, p, 'scrap'); if (f && f.t > SCRAP.up + 6) fling(state, f, p); return !!f; }
  if (id === 'bloodrush') return !!mine(state, p, 'rush'); // (it runs its course)
  if (id === 'strider') { const f = mine(state, p, 'strider'); if (f && f.t > 16) getDown(state, f, p); return !!f; }
  if (id === 'strings') { const f = mine(state, p, 'strings'); if (f && f.t > SEW.up) cutLoose(state, f, p); return !!f; } // cut them yourself
  return false;
}
function well(state, p, a) {
  const t = a.t && !a.t.prop && a.t.max ? a.t : null, g = p.hurl, rest = g ? max(0, 1 - g.t / g.dur) : 0, rise = t ? WELL.rise : g ? max(9, g.dur - g.t + 1) : WELL.self; // in the air: where you are going to come down, just as you do
  add(state, { kind: 'geyser', who: p.id, on: state.landed, lift: p.lift ?? 0, key: t?.key ?? null, x: round(t ? t.x : p.x + (g ? g.dx * g.far * rest : 0)), y: round(t ? t.y : p.y + (g ? g.dy * g.far * rest : 0)), life: rise + WELL.blow, rise, self: !t && !g, up: [] });
}

/** The power itself. `a` is where it is aimed, `base` what every effect starts from. */
export function castNew(state, p, id, a, base, k, slot) {
  const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, d = hypot(kx, ky), put = (kind, more) => add(state, { ...base, kind, ...more });
  if (id === 'grafts') {
    const far = max(90, min(260, hypot(a.x - p.x, a.y - p.y))), to = atan2(a.dy, a.dx);
    for (const off of [-0.55, 0, 0.55]) {
      let x = p.x, y = p.y;
      for (let r = 8; r <= far; r += 8) { const nx = p.x + cos(to + off) * r, ny = p.y + sin(to + off) * r; if (shut(state, nx, ny, p)) break; x = nx; y = ny; }
      put('graft', { s: 'fly', sx: round(p.x), sy: round(p.y), x: round(p.x), y: round(p.y), tx: round(x), ty: round(y), z: 0, gulp: 0, life: GRAFT.lasts });
    }
    const out = state.moveFx.filter(f => f.kind === 'graft' && f.who === p.id && f.on === state.landed && f.t < f.life);
    for (const f of out.slice(0, max(0, out.length - GRAFT.most))) f.life = f.t;
    return;
  }
  if (id === 'scrap') { p.plated = { hid: !p.untouched }; p.untouched = true; put('scrap', { x: round(p.x), y: round(p.y), life: SCRAP.lasts, plates: SCRAP.plates, hit: {}, clank: 0 }); return; }
  if (id === 'bloodrush') { p.rush = true; p.bubbled = { hid: !p.untouched }; p.untouched = true; put('rush', { x: round(p.x), y: round(p.y), life: RUSH.lasts, held: [], px: p.x, py: p.y, shield: 1 }); return; }
  if (id === 'strider') { p.mounted = true; put('strider', { x: round(p.x), y: round(p.y), life: MOUNT.lasts, trail: [[round(p.x), round(p.y)]], a: r1(atan2(a.dy, a.dx)), hit: {}, px: p.x, py: p.y }); return; }
  if (id === 'riptide') { const dx = d ? kx / d : a.dx, dy = d ? ky / d : a.dy; delete p.coast; turnTo(p, dx, dy); put('riptide', { s: 'tear', a: atan2(dy, dx), v: 4, len: 0, life: 420, pts: [], riders: {}, left: {}, hit: {} }); }
  else if (id === 'magnet') put('magnet', { x: round(a.x), y: round(a.y), life: 70 });
  else if (id === 'shards') put('ironstorm', { x: round(p.x), y: round(p.y), life: STORM.lasts, hit: {} });
  else if (id === 'spores') put('spores', { x: round(a.x), y: round(a.y), life: BLOOM.lasts });
  else if (id === 'roots') put('roots', { x: round(a.x), y: round(a.y), life: SNARE.lasts });
  else if (id === 'burrow') { const hid = !p.untouched; p.untouched = true; p.dug = state.tick; put('burrow', { x: round(p.x), y: round(p.y), life: DIG.lasts, hid, pts: [[round(p.x), round(p.y), 0]] }); }
  else if (id === 'geyser') { k.wells = { n: 2, at: state.tick, until: state.tick + 90 }; well(state, p, a); }
  else if (id === 'snowball') {
    const track = add(state, { ...base, kind: 'snowtrack', life: 120, pts: [], warm: WARM.has(state.landed) }).n;
    k.aim = [a.x, a.y];
    put('snowball', { a: atan2(a.dy, a.dx), dx: a.dx, dy: a.dy, r: 4, v: 0, roll: 0, life: 9, stuck: [], hit: {}, track });
  } else if (id === 'quiet') put('quiet', { life: JAR.lasts + 20, ox: round(p.x), oy: round(p.y), at: {}, lost: {} });
  else if (id === 'bell') { const old = mine(state, p, 'bell'); if (old) { old.gone = 1; old.life = old.t; } put('bell', { x: round(a.x), y: round(a.y), key: a.t && !a.t.prop ? a.t.key : null, life: BELL.lasts, in: [], rung: 0, last: 0, wob: 0 }); }
  else if (id === 'strings') put('strings', { life: SEW.lasts, px: p.x, py: p.y, up: 0, run: 0, vx: 0, vy: 0 });
  else if (id === 'doll') {
    let x = p.x, y = p.y;
    for (let r = 0; r <= 96; r += 8) if (ground(state, p.x + a.dx * r, p.y + a.dy * r, p)) { x = p.x + a.dx * r; y = p.y + a.dy * r; } else break;
    put('doll', { sx: p.x, sy: p.y, x: round(x), y: round(y), hp: DOLL.hp, life: DOLL.lasts, face: p.face, wob: 0, arm: 0, from: 0, hit: {}, at: {}, outfit: p.outfit ?? 0 });
  }
}
