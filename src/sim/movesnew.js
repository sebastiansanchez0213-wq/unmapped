// The powers of the four newest places, two to each, made out of what those places are:
//   Fathom     RIPTIDE (a wave path that carries you, and stays open a while) and GEYSER (hurls you, and what stands on it)
//   Coldcourt  SNOWBALL (rolls, grows, picks things up, bursts) and ICE SLIDE (a dash that leaves a road of ice)
//   Hush       BOTTLED QUIET (silence about you, then all the noise at once) and TUNING FORK (answers blows struck in time)
//   the town   PUPPET STRINGS (a creature fights for you) and DOLL DOUBLE (a rag doll of you, to be hit in your place)
// Plain state, no drawing (client/movesnewart.js). They only ever ask a creature for what movehits.js says it has: hit,
// and, where it has them, push, pull and hold. What cannot be pulled is struck, or yanked, or left where it is.

import { targets } from './movehits.js';
import { WORLDS } from './worlds.js';
import { shipPlace, inHull, solid as primerSolid } from './primer.js';
import { MOVES, kit, add, strike, bump, crew } from './moves.js';

export const NEW_MOVES = new Set(['riptide', 'geyser', 'snowball', 'iceslide', 'quiet', 'fork', 'strings', 'doll']);
/** While one of these is out, it wants to know where the mouse is. */
export const FOLLOWS = new Set(['snowball', 'strings', 'quiet']);
/** Where snow does not last. */
export const WARM = new Set(['Corona', 'Flesheng', 'Derma', 'Tempus', 'Circuitra', 'Lethe', 'Mire']);

const { hypot, atan2, sin, cos, min, max, PI, round, abs, sign } = Math;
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
export function shed(p) { if (p.jar) unjar(p); delete p.hurl; delete p.coast; if (p.power?.tide) { delete p.power; delete p.floatY; } }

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
    const last = f.pts.at(-1);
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
export const JAR = { r: 172, lasts: 100, most: 3, cone: 0.58, reach: 340 };
/** Everything thrown that is in the air on this planet: lists of { x, y, vx, vy }, wherever the planet keeps them. */
function thrown(state) {
  const ws = state.worlds?.[state.landed], out = [];
  if (!ws) return out;
  for (const o of [ws.works, ws.deep, ws]) if (Array.isArray(o?.shots)) out.push([o, o.shots]);
  return out;
}
function quiet(state, f, p) {
  if (!here(state, p)) { f.life = f.t; return; }
  f.x = p.x; f.y = p.y; f.lift = p.lift ?? 0;
  if (f.s === 'blow') return;
  if (!p.jar) { p.jar = { hid: !p.untouched }; p.untouched = true; }
  const R = JAR.r * min(1, f.t / 12), seen = {};
  const caught = (x, y) => { if (f.got.length >= JAR.most) return; f.got.push([round(x - p.x), round(y - p.y), f.t]); fx(state, f, 'hushed', x, y, 20, { tx: round(p.x), ty: round(p.y - 26) }); };
  for (const t of all(state)) {
    if (t.prop || t.secret) continue;
    const d = hypot(t.x - p.x, t.y - p.y);
    if (d > R + t.r * 0.5) continue;
    if (foe(t) && d < t.r * (t.boss ? 0.9 : 0.6) + 38 && f.t >= (f.hit[t.key] ?? 12) && f.got.length < JAR.most) { f.hit[t.key] = f.t + 34; caught(t.x + (p.x - t.x) * 0.5, t.y + (p.y - t.y) * 0.5 - 14); t.hold?.(20); if (t.pull) { f.at[t.key] = null; move(state, t, t.x + (t.x - p.x) / (d || 1) * 14, t.y + (t.y - p.y) / (d || 1) * 14, p); } }
    if (t.boss || !t.pull) continue;
    const was = f.at[t.key]; // all it does, it does very slowly
    if (was) { const x = was[0] + (t.x - was[0]) * 0.14, y = was[1] + (t.y - was[1]) * 0.14; if (hypot(t.x - was[0], t.y - was[1]) < 60) move(state, t, x, y, p); }
    seen[t.key] = [r1(t.x), r1(t.y)];
  }
  f.at = seen;
  for (const [o, shots] of thrown(state)) { // and what is flying stops in the air
    let took = 0;
    for (const s of shots) {
      if (!s || !Number.isFinite(s.x) || hypot(s.x - p.x, s.y - p.y) > R) continue;
      if (hypot(s.x - p.x, s.y - 20 - p.y) < 46 && f.got.length < JAR.most) { caught(s.x, s.y); s.gone = took = 1; continue; }
      if (Number.isFinite(s.vx)) { s.x -= s.vx * 0.92; s.y -= s.vy * 0.92; }
    }
    if (took) o.shots = shots.filter(s => !s.gone);
  }
  if (f.t >= JAR.lasts) uncork(state, f, p);
}
/** The cork flies, and all of it comes out at once. */
function uncork(state, f, p, at) {
  const aim = at ?? kit(p).aim, d = aim ? hypot(aim[0] - p.x, aim[1] - p.y) : 0;
  const face = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.face] ?? [0, 1], dx = d > 8 ? (aim[0] - p.x) / d : face[0], dy = d > 8 ? (aim[1] - p.y) / d : face[1];
  f.s = 'blow'; f.life = f.t + 12;
  turnTo(p, dx, dy);
  if (p.jar) unjar(p);
  fx(state, f, 'noise', p.x, p.y, 26, { dx: r1(dx * 10) / 10, dy: r1(dy * 10) / 10, got: f.got.length, hit: {} });
  coast(p, -dx, -dy, 3 + f.got.length * 2); // it kicks
}
function noise(state, f, p) {
  const front = f.t * 30, len = JAR.reach + f.got * 40, a = atan2(f.dy, f.dx);
  if (!p || front > len + 60) return;
  for (const t of [...all(state)]) {
    if (t.secret || f.hit[t.key]) continue;
    const d = hypot(t.x - f.x, t.y - f.y);
    if (d > min(front, len) + t.r || (d > 60 && abs(wrap(atan2(t.y - f.y, t.x - f.x) - a)) > JAR.cone + t.r / d * 0.6) || (d <= 60 && (t.x - f.x) * f.dx + (t.y - f.y) * f.dy < 0)) continue;
    f.hit[t.key] = 1;
    hurt(state, p, t, f.x, f.y, 60 + f.got * 30, 'hum', 7 + f.got * 5);
    if (f.got) t.hold?.(14 * f.got);
  }
}

// ---- TUNING FORK ----
export const FORK = { beat: 36, ear: 220, near: 8, lasts: 420 };
export const forkBeat = f => (f.t - (f.t0 ?? 0)) % FORK.beat;
function fork(state, f, p) {
  if (!p) return;
  if (f.s === 'fly') {
    for (let i = 0; i < 2; i++) {
      const d = hypot(f.tx - f.x, f.ty - f.y), s = min(12, d);
      if (d > 1) { f.x += (f.tx - f.x) / d * s; f.y += (f.ty - f.y) / d * s; }
      const t = p.area === 'planet' ? all(state).find(q => !q.secret && hypot(q.x - f.x, q.y - f.y) < q.r * 0.7 + 8) : null;
      if (t || d <= 12) {
        Object.assign(f, { s: 'stuck', t0: f.t, life: f.t + FORK.lasts, key: t && !t.prop ? t.key : null, ox: t ? round(clamp(f.x - t.x, -14, 14)) : 0 });
        bump(state, f, f.x, f.y);
        if (t) { hurt(state, p, t, p.x, p.y, 10, 'hum', 3); if (f.key) { f.x = t.x + f.ox; f.y = t.y; } }
        return;
      }
    }
    return;
  }
  if (f.key) { const t = find(state, f.key); if (t) { f.x = t.x + f.ox; f.y = t.y; } else f.key = null; } // what it stood in is gone: it stands in the ground
}
/** Every blow is heard by the forks near it (moves.js tells of each one). */
export function forkHears(state, p, x, y) {
  for (const f of state.moveFx ?? []) {
    if (f.kind !== 'fork' || f.s !== 'stuck' || f.on !== state.landed || hypot(x - f.x, y - f.y) > FORK.ear || state.tick - (f.last ?? -99) < 7) continue;
    const b = forkBeat(f), intime = b <= FORK.near || b >= FORK.beat - FORK.near;
    f.last = state.tick;
    f.n_ = intime ? (f.n_ ?? 0) + 1 : 0; // struck out of time, it forgets
    const n = f.n_, great = n >= 4, owner = f.who;
    add(state, { kind: 'ring', x: round(f.x), y: round(f.y), who: owner, lift: f.lift, on: f.on, life: great ? 40 : 14 + n * 4, far: great ? 380 : 100 + n * 46, dmg: great ? 12 : 1 + n * 2, k: n, great, hit: {} });
    if (great) { f.s = 'great'; f.life = f.t + 26; }
  }
}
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
export const SEW = { reach: 440, lasts: 350, tie: 160, snap: 460 };
function strings(state, f, p) {
  if (f.gone) { f.life = f.t; return; }
  if (!here(state, p)) { f.life = f.t; return; }
  if (f.s === 'fly') { // the needle, with the thread behind it
    const t = find(state, f.key);
    if (t) { f.tx = t.x; f.ty = t.y - 14; }
    const d = hypot(f.tx - f.x, f.ty - f.y);
    if (d > 26) { f.x += (f.tx - f.x) / d * 26; f.y += (f.ty - f.y) / d * 26; if (f.t > 40) f.s = 'back'; return; }
    if (!t) { f.s = 'back'; return; }
    f.x = t.x; f.y = t.y - 14; f.t0 = f.t;
    if (t.boss || !t.pull) { f.s = 'taut'; return; }
    Object.assign(f, { s: 'hold', life: f.t + SEW.lasts, px: t.x, py: t.y, r: round(t.r) });
    hurt(state, p, t, p.x, p.y, 0, 'gold', 2);
    return;
  }
  if (f.s === 'back') { const d = hypot(p.x - f.x, p.y - 20 - f.y); if (d < 40) f.life = f.t; else { f.x += (p.x - f.x) / d * 34; f.y += (p.y - 20 - f.y) / d * 34; } return; }
  if (f.s === 'taut') { // too heavy to be a doll: one good yank, and the thread goes
    const t = find(state, f.key);
    if (!t) { f.s = 'back'; return; }
    f.x = t.x; f.y = t.y - 14;
    p.frozen = max(p.frozen ?? 0, 2);
    if (f.t - f.t0 < 13) return;
    t.yank?.();
    t.hold?.(50);
    if (t.push) t.push((p.x - t.x) * 0.12, (p.y - t.y) * 0.12);
    hurt(state, p, t, p.x + (t.x - p.x) * 2, p.y + (t.y - p.y) * 2, 0, 'gold', 14);
    snapped(state, f, p, []);
    return;
  }
  const t = find(state, f.key);
  if (f.s === 'hold') {
    if (!t || hypot(t.x - p.x, t.y - p.y) > 760) return snapped(state, f, p, []);
    if (f.t >= f.life - 2) return snapped(state, f, p, [t]);
    second(state, f, p);
    if (f.s !== 'hold') return;
    // where it is wanted: at the one you point at, or else at whoever is nearest it
    const aim = kit(p).aim, others = all(state).filter(q => q.key !== f.key && foe(q));
    const by = (x, y, r) => others.map(q => [hypot(q.x - x, q.y - y) - q.r, q]).filter(([d]) => d < r).sort((a, b) => a[0] - b[0])[0]?.[1];
    const prey = (aim ? by(aim[0], aim[1], 110) : null) ?? by(f.px, f.py, aim ? 130 : 420), gx = prey ? prey.x : aim ? aim[0] : p.x + 90, gy = prey ? prey.y : aim ? aim[1] : p.y;
    const d = hypot(gx - f.px, gy - f.py) || 1, near = prey ? (prey.r + t.r) * 0.62 + 12 : 16, c = (f.t - f.t0) % 13;
    f.hop = 0;
    if (f.dash > 0) { f.dash--; const u = f.dash > 6 ? 1 : -0.8; if (!shut(state, f.px + f.ux * u * 6, f.py + f.uy * u * 6, p)) { f.px += f.ux * u * 6; f.py += f.uy * u * 6; } f.hop = 5; }
    else if (d > near && c < 9) { // jerked along: a hop, and a stop
      const v = min(d - near, 7.4);
      const ux = (gx - f.px) / d, uy = (gy - f.py) / d, side = [0, 0.7, -0.7, 1.3, -1.3].find(o => { const a = atan2(uy, ux) + o; return !shut(state, f.px + cos(a) * v, f.py + sin(a) * v, p); });
      if (side !== undefined) { const a = atan2(uy, ux) + side; f.px += cos(a) * v; f.py += sin(a) * v; f.w = r1(cos(a)); }
      f.hop = round(sin(c / 9 * PI) * 15);
    }
    if (prey && d <= near + 10 && f.t >= (f.cool ?? 0)) { // and it hits, with all it has
      f.cool = f.t + 25; f.dash = 12; f.ux = r1((gx - f.px) / d); f.uy = r1((gy - f.py) / d); f.blow = f.t;
      hurt(state, p, prey, f.px, f.py, 44, 'gold', 5);
      t.hit?.(p, crew(state), 1);
    }
    t.pull(r1(f.px), r1(f.py - f.hop)); t.x = f.px; t.y = f.py - f.hop;
    t.hold?.(4);
    f.x = f.px; f.y = f.py - f.hop - 14;
    return;
  }
  if (f.s === 'tied') { // two on one thread: what one feels, the other feels
    const o = find(state, f.key2);
    if (!t || !o) return snapped(state, f, p, [t ?? o]);
    if (f.t >= f.life - 2) return snapped(state, f, p, [t, o]);
    const d = hypot(o.x - t.x, o.y - t.y) || 1;
    if (d > SEW.snap) return snapped(state, f, p, [t, o]);
    if (d > SEW.tie) { const k = min(12, (d - SEW.tie) * 0.25) / d, both = (t.pull && !t.boss) && (o.pull && !o.boss) ? 0.5 : 1; if (t.pull && !t.boss) move(state, t, t.x + (o.x - t.x) * k * both, t.y + (o.y - t.y) * k * both, p); if (o.pull && !o.boss) move(state, o, o.x - (o.x - t.x) * k * both, o.y - (o.y - t.y) * k * both, p); }
    const lost = [f.hp[0] - t.hp, f.hp[1] - o.hp], n = max(0, lost[0]) || 0, m = max(0, lost[1]) || 0;
    f.x = t.x; f.y = t.y - 14; f.x2 = o.x; f.y2 = o.y - 14;
    if (n > 0.4) { o.hit?.(p, crew(state), max(1, round(n * 0.8))); f.run = [f.t, 1]; fx(state, f, 'impact', o.x, o.y - 14, 16, { col: 'gold' }); }
    if (m > 0.4) { t.hit?.(p, crew(state), max(1, round(m * 0.8))); f.run = [f.t, -1]; fx(state, f, 'impact', t.x, t.y - 14, 16, { col: 'gold' }); }
    if (n > 0.4 || m > 0.4) listAt = -1;
    const a = find(state, f.key), b = find(state, f.key2);
    f.hp = [a?.hp ?? 0, b?.hp ?? 0];
  }
}
/** The second needle, on its way to a second creature. */
function second(state, f, p) {
  const g = f.go;
  if (!g) return;
  const o = find(state, g.key);
  if (!o) { delete f.go; return; }
  const d = hypot(o.x - g.x, o.y - 14 - g.y);
  if (d > 26) { g.x = r1(g.x + (o.x - g.x) / d * 26); g.y = r1(g.y + (o.y - 14 - g.y) / d * 26); return; }
  const t = find(state, f.key);
  Object.assign(f, { s: 'tied', key2: g.key, life: f.t + SEW.lasts, t0: f.t, x2: o.x, y2: o.y - 14, hp: [t?.hp ?? 0, o.hp ?? 0], run: [f.t, 1] });
  delete f.go;
  fx(state, f, 'impact', o.x, o.y - 14, 16, { col: 'gold' });
}
function snapped(state, f, p, who) {
  f.life = f.t; f.gone = 1;
  fx(state, f, 'snap', f.x, f.y, 30, { px: round(p.x), py: round(p.y - 24), x2: f.x2, y2: f.y2 });
  for (const t of who) if (t && t.pull && !t.boss) fx(state, f, 'stun', t.x, t.y, 80, { key: t.key, doll: 1 });
  const k = kit(p), s = k.slots.indexOf('strings');
  if (s >= 0) k.cool[s] = max(k.cool[s], 60);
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

export const STEPS = { riptide, geyser, snowball, iceroad, quiet, noise, fork, ring, strings, stun, doll };

/** A press while the power is already at work. True if that was all it meant. */
export function pressAgain(state, p, id, a, c, slot) {
  const k = kit(p);
  if (!here(state, p) || p.engrave) return false;
  if (id === 'snowball') { const f = mine(state, p, 'snowball'); if (f && f.t > BALL.hands + 2) crumble(state, f, p); return !!f; }
  if (id === 'quiet') { const f = mine(state, p, 'quiet'); if (f?.s === 'hush' && f.t > 10) uncork(state, f, p, Number.isFinite(c.ax) ? [c.ax, c.ay] : null); return !!f; }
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
  if (id === 'strings') {
    const f = mine(state, p, 'strings');
    if (!f) return false;
    if (f.s === 'hold' && f.t - f.t0 > 10 && !f.go) {
      const ax = Number.isFinite(c.ax) ? c.ax : a.x, ay = Number.isFinite(c.ay) ? c.ay : a.y, o = all(state).filter(q => q.key !== f.key && foe(q)).map(q => [hypot(q.x - ax, q.y - ay) - q.r, q]).filter(([d]) => d < 110).sort((g, h) => g[0] - h[0])[0]?.[1]; // the one you point at, even with your puppet in front of it
      if (o) f.go = { key: o.key, x: r1(p.x), y: r1(p.y - 20) }; else snapped(state, f, p, [find(state, f.key)]);
    } else if (f.s === 'tied' && f.t - f.t0 > 16) snapped(state, f, p, [find(state, f.key), find(state, f.key2)]);
    return true;
  }
  return false;
}
function well(state, p, a) {
  const t = a.t && !a.t.prop && a.t.max ? a.t : null, g = p.hurl, rest = g ? max(0, 1 - g.t / g.dur) : 0, rise = t ? WELL.rise : g ? max(9, g.dur - g.t + 1) : WELL.self; // in the air: where you are going to come down, just as you do
  add(state, { kind: 'geyser', who: p.id, on: state.landed, lift: p.lift ?? 0, key: t?.key ?? null, x: round(t ? t.x : p.x + (g ? g.dx * g.far * rest : 0)), y: round(t ? t.y : p.y + (g ? g.dy * g.far * rest : 0)), life: rise + WELL.blow, rise, self: !t && !g, up: [] });
}

/** The power itself. `a` is where it is aimed, `base` what every effect starts from. */
export function castNew(state, p, id, a, base, k, slot) {
  const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, d = hypot(kx, ky), put = (kind, more) => add(state, { ...base, kind, ...more });
  if (id === 'riptide') { const dx = d ? kx / d : a.dx, dy = d ? ky / d : a.dy; delete p.coast; turnTo(p, dx, dy); put('riptide', { s: 'tear', a: atan2(dy, dx), v: 4, len: 0, life: 420, pts: [], riders: {}, left: {}, hit: {} }); }
  else if (id === 'geyser') { k.wells = { n: 2, at: state.tick, until: state.tick + 90 }; well(state, p, a); }
  else if (id === 'snowball') {
    const track = add(state, { ...base, kind: 'snowtrack', life: 120, pts: [], warm: WARM.has(state.landed) }).n;
    k.aim = [a.x, a.y];
    put('snowball', { a: atan2(a.dy, a.dx), dx: a.dx, dy: a.dy, r: 4, v: 0, roll: 0, life: 9, stuck: [], hit: {}, track });
  } else if (id === 'quiet') { k.aim = [a.x, a.y]; put('quiet', { s: 'hush', life: JAR.lasts + 20, got: [], hit: {}, at: {} }); }
  else if (id === 'fork') { const old = mine(state, p, 'fork'); if (old) old.life = old.t; put('fork', { s: 'fly', y: p.y - 6, tx: a.x, ty: a.y, dx: a.dx, dy: a.dy, life: 90 }); }
  else if (id === 'strings') { k.aim = [a.x, a.y]; const t = a.t?.prop && a.t.r > 30 ? null : a.t; put('strings', { s: 'fly', y: p.y - 20, key: t?.key ?? null, tx: t ? t.x : p.x + a.dx * min(SEW.reach, max(120, hypot(a.x - p.x, a.y - p.y))), ty: t ? t.y - 14 : p.y - 20 + a.dy * min(SEW.reach, max(120, hypot(a.x - p.x, a.y - p.y))), life: 500 }); }
  else if (id === 'doll') {
    let x = p.x, y = p.y;
    for (let r = 0; r <= 96; r += 8) if (ground(state, p.x + a.dx * r, p.y + a.dy * r, p)) { x = p.x + a.dx * r; y = p.y + a.dy * r; } else break;
    put('doll', { sx: p.x, sy: p.y, x: round(x), y: round(y), hp: DOLL.hp, life: DOLL.lasts, face: p.face, wob: 0, arm: 0, from: 0, hit: {}, at: {}, outfit: p.outfit ?? 0 });
  }
}
