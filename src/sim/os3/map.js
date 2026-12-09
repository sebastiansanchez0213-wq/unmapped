// The ground of the slice, built from data.js: routes, organic cities, outposts, interiors. Pure geometry.

import { CITIES, ROUTES, ROUTE_W } from './data.js';
import { RING } from '../osseon.js';

export const PAD = { x: 33900, y: 25300, down: 25300 };
export const ARENA_AT = RING; // the Soulmaw's ring of bones, where it has always been

const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

// ---- routes: arc length along each polyline ----
const centre = id => (id === 'ring' ? ARENA_AT : [CITIES.find(c => c.id === id).x, CITIES.find(c => c.id === id).y]);
for (const r of ROUTES) {
  let len = 0;
  const pts = [centre(r.from), ...r.pts, centre(r.to)], far = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  r.segs = pts.slice(1).map(([bx, by], i) => {
    const [ax, ay] = pts[i], l = Math.hypot(bx - ax, by - ay), s = { ax, ay, ux: (bx - ax) / l, uy: (by - ay) / l, l, at: len };
    len += l;
    return s;
  });
  const edge = id => (id === 'ring' ? 760 : (CITIES.find(c => c.id === id).r) * 1.12);
  const dist = (d, to) => { const q = r.segs.findLast(g => g.at <= d) ?? r.segs[0]; return Math.hypot(q.ax + q.ux * (d - q.at) - centre(to)[0], q.ay + q.uy * (d - q.at) - centre(to)[1]); };
  let a = 0, b = len;
  while (a < len && dist(a, r.from) < edge(r.from)) a += 50;
  while (b > a && dist(b, r.to) < edge(r.to)) b -= 50;
  r.lead = a;
  r.len = b - a;
}
export function pointAt(r, t) {
  const d = r.lead + t * r.len, s = r.segs.findLast(q => q.at <= d) ?? r.segs[0], k = d - s.at;
  return { x: s.ax + s.ux * k, y: s.ay + s.uy * k, ux: s.ux, uy: s.uy };
}
/** The nearest route to a spot: { r, d (off the middle), t (how far along) }. */
export function onRoute(x, y) {
  let best = null;
  for (const r of ROUTES) for (const s of r.segs) {
    const k = Math.max(0, Math.min(s.l, (x - s.ax) * s.ux + (y - s.ay) * s.uy)), d = Math.hypot(x - s.ax - s.ux * k, y - s.ay - s.uy * k);
    if (!best || d < best.d) best = { r, d, t: (s.at + k - r.lead) / r.len };
  }
  return best;
}

/** Is (x, y) within a building's walls or roof, give or take pad? */
export const inHouse = (h, x, y, pad = 0) => Math.abs(x - h.x) < h.w / 2 + 8 + pad && y > h.y - h.h / 2 - 8 - pad && y < h.y + h.h / 2 + 4 + pad;

// ---- cities: hundreds of buildings packed between crooked ring streets and bent spokes. Minutes to cross, no grid ----
//        kind     w    h    how far out (of the radius)
const KINDS = [['trial', 280, 230, 0.76], ['shop', 220, 190, 0.1], ['rest', 220, 190, 0.18], ['home', 200, 170, 0.36], ['shop', 220, 190, 0.55], ['rest', 220, 190, 0.6]];
const CELLS = 400, cell = (i, j) => i * 100000 + j;
/** How far (x, y) is from the nearest street of city c; nothing or less means on it. */
export function streetDist(c, x, y) {
  const dx = x - c.x, dy = y - c.y, p = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  let d = Math.min(p - 240, onRoute(x, y).d - 104); // the square, and the high road that runs through
  for (let k = 1; k <= 8; k++) d = Math.min(d, Math.abs(p - (k * 760 - 120 + 150 * Math.sin(a * 3 + c.seed * k) + 70 * Math.sin(a * 7 + k * 2))) - 46);
  for (let k = 0; k < 11; k++) {
    if (k % 3 && p < 1500) continue; // only a few spokes reach all the way in
    const off = a - (k * 6.2832 / 11 + c.seed + 0.2 * Math.sin(p / 480 + k * 2.3));
    d = Math.min(d, Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * p - 42);
  }
  return d;
}
/** The buildings of a town that touch a box. */
export function housesIn(t, x0, y0, x1, y1) {
  const found = new Set();
  for (let i = Math.floor(x0 / CELLS); i <= Math.floor(x1 / CELLS); i++) for (let j = Math.floor(y0 / CELLS); j <= Math.floor(y1 / CELLS); j++) for (const h of t.grid.get(cell(i, j)) ?? []) found.add(h);
  return [...found];
}
const hits = (t, x, y, pad = 0) => (t.grid.get(cell(Math.floor(x / CELLS), Math.floor(y / CELLS))) ?? []).some(h => inHouse(h, x, y, pad));
export const TOWNS = CITIES.map((c, ci) => {
  const t = { ...c, houses: [], doors: [], grid: new Map() };
  const free = (x, y, w, h) => {
    if (Math.hypot(x - c.x, y - c.y) > c.r - 110 || Math.hypot(x - PAD.x, y - PAD.y) < 460) return false;
    if (housesIn(t, x - w / 2 - 300, y - h / 2 - 300, x + w / 2 + 300, y + h / 2 + 300).some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 8 && Math.abs(o.y - y) < (o.h + h) / 2 + 4)) return false;
    if (t.doors.some(d => Math.abs(d.x - x) < (w + 90) / 2 && y - h / 2 < d.y + d.h / 2 + 90 && y + h / 2 > d.y)) return false; // doorsteps stay clear
    for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) if (streetDist(c, x + i * w, y + j * h) < 4) return false;
    return true;
  };
  const put = b => {
    t.houses.push(b);
    for (let i = Math.floor((b.x - b.w / 2 - 40) / CELLS); i <= Math.floor((b.x + b.w / 2 + 40) / CELLS); i++)
      for (let j = Math.floor((b.y - b.h / 2 - 40) / CELLS); j <= Math.floor((b.y + b.h / 2 + 40) / CELLS); j++) (t.grid.get(cell(i, j)) ?? t.grid.set(cell(i, j), []).get(cell(i, j))).push(b);
  };
  KINDS.forEach(([kind, w, h, out], i) => { // the ones you can go into, their doors on a street, spread right across town
    for (let n = 0; n < 4000; n++) {
      const a = c.seed + i * 2.4 + n * 0.17, far = c.r * out + (n % 90) * 7 - 300 * (out > 0.3), x = Math.round(c.x + Math.cos(a) * far), y = Math.round(c.y + Math.sin(a) * far);
      if (!free(x, y, w, h) || (n < 3000 && streetDist(c, x, y + h / 2 + 50) > 20)) continue;
      const b = { x, y, w, h, kind, city: ci, art: i };
      put(b); t.doors.push(b);
      break;
    }
  });
  // a neighbourhood is a stretch between two spokes and two rings; its houses are built alike
  const build = (x, y, w, h) => {
    const hood = Math.floor((Math.atan2(y - c.y, x - c.x) + c.seed) / 0.5712) * 7 + Math.floor((Math.hypot(x - c.x, y - c.y) + 120) / 760);
    put({ x, y, w, h, kind: 'deco', city: ci, art: Math.floor(rnd(hood, 8) * 9) * 4 + (rnd(x, y) < 0.75 ? 0 : 1 + Math.floor(rnd(y, x) * 3)) });
  };
  // terraces first: house against house along bending rows, broken only where a street cuts through
  for (let row = 0; row * 174 < c.r * 2; row++) for (let at = Math.round(c.x - c.r + rnd(row, c.seed) * 100); at < c.x + c.r;) {
    const w = 108 + Math.round(rnd(at, row) * 3) * 24, h = 132 + Math.round(rnd(row, at, 3) * 2) * 12, x = at + w / 2;
    const y = Math.round(c.y - c.r + row * 174 + Math.sin(x / 530) * 70 + rnd(row, at) * 10);
    if (free(x, y, w, h)) { build(x, y, w, h); at += w + 10; } else at += 18;
  }
  // then little ones into whatever gaps are left
  for (let n = 0; n < 60000; n++) {
    const a = rnd(c.seed, n) * 6.283, far = Math.sqrt(rnd(n, c.seed + 1)) * c.r, w = 84 + (n % 2) * 24, h = 96 + (n % 3) * 12;
    const x = Math.round(c.x + Math.cos(a) * far), y = Math.round(c.y + Math.sin(a) * far);
    if (free(x, y, w, h)) build(x, y, w, h);
  }
  t.walkers = [];
  for (let n = 0; n < 6000 && t.walkers.length < 160; n++) {
    const x = c.x + (rnd(n, c.seed, 5) - 0.5) * c.r * 1.7, y = c.y + (rnd(c.seed, n, 6) - 0.5) * c.r * 1.7, long = 120 + rnd(n, 7) * 220, across = n % 2;
    const road = [x, y, x + (across ? long : 0), y + (across ? 0 : long)];
    if (Math.hypot(x - c.x, y - c.y) < c.r - 400 && [0, 0.25, 0.5, 0.75, 1].every(k => streetDist(c, x + (road[2] - x) * k, y + (road[3] - y) * k) < 8 && !hits(t, x + (road[2] - x) * k, y + (road[3] - y) * k, 28))) t.walkers.push({ road, t: n * 977, say: c.folk[t.walkers.length % c.folk.length] });
  }
  return t;
});
export function walkerAt(w, clock) {
  const [ax, ay, bx, by] = w.road, len = Math.hypot(bx - ax, by - ay) || 1, phase = ((clock + w.t) * 0.8) % (len * 2), k = (phase < len ? phase : len * 2 - phase) / len;
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dx: (bx - ax) * (phase < len ? 1 : -1), dy: (by - ay) * (phase < len ? 1 : -1) };
}

const wob = (c, x, y) => { const a = Math.atan2(y - c.y, x - c.x); return c.r * (1 + 0.09 * Math.sin(a * 3 + c.seed) + 0.06 * Math.sin(a * 7 + c.seed * 2)); };
export const townAt = (x, y) => TOWNS.find(c => Math.abs(x - c.x) < c.r * 1.3 && Math.abs(y - c.y) < c.r * 1.3 && Math.hypot(x - c.x, y - c.y) < wob(c, x, y)) ?? null;
export function segDist(x, y, [ax, ay, bx, by]) {
  const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

// ---- what stands along the routes ----
export const OUTPOSTS = ROUTES.map((r, i) => {
  const p = pointAt(r, r.outpost.t);
  return { ...r.outpost, ...p, route: i, kind: 'outpost' };
});
export const GATES = ROUTES.flatMap((r, i) => r.gates.map(([t, need]) => ({ ...pointAt(r, t), need, route: i, t })));
export const ZONES = ROUTES.flatMap((r, i) => r.wild.map(([t, table]) => ({ ...pointAt(r, t), rad: 200, table, route: i })));
export const TRAINERS = ROUTES.flatMap((r, i) => r.trainers.map(([t, name, team, line], k) => {
  const p = pointAt(r, t), side = k % 2 ? 1 : -1;
  return { id: `t${i}${k}`, x: p.x - p.uy * 70 * side, y: p.y + p.ux * 70 * side, name, team, line, route: i };
}));

// ---- terrain ----
export const OUT = 0, SAND = 1, EDGE = 2, ACID = 3, FLOOR = 4, ROAD = 5, TUFT = 6, DARK = 7, WALK = 8;
export function terrain(x, y) {
  const town = townAt(x, y);
  if (town) {
    if (streetDist(town, x, y) < 0) return town.water ? WALK : ROAD;
    return town.water ? ACID : FLOOR;
  }
  const ring = Math.hypot(x - ARENA_AT[0], y - ARENA_AT[1]);
  if (ring < 760) return SAND;
  if (Math.hypot(x - PAD.x, y - PAD.y) < 360 || segDist(x, y, [PAD.x, PAD.y, TOWNS[0].x, TOWNS[0].y]) < 130) return SAND;
  const on = onRoute(x, y);
  const half = ROUTE_W / 2 + 22 * Math.sin(x / 190) * Math.cos(y / 160);
  if (on.d > half) return OUT;
  const { r, t } = on;
  if (r.sea && t >= r.sea[0] && t <= r.sea[1]) return ACID;
  if (r.dark && t >= r.dark[0] && t <= r.dark[1]) return DARK;
  if (ZONES.some(z => Math.hypot(x - z.x, y - z.y) < z.rad && on.d > 26)) return TUFT;
  return on.d > half - 34 ? EDGE : SAND;
}

// ---- interiors: rooms far to the south, one for every door in the world ----
export const ROOM_W = 620, ROOM_H = 400;
export const ROOMS = [...TOWNS.flatMap(t => t.doors), ...OUTPOSTS].map((b, i) => ({ ...b, id: i, rx: 3000 + (i % 8) * 1400, ry: 58000 + Math.floor(i / 8) * 1100, at: b }));
export const inRooms = y => y > 57000;
export const roomOf = (x, y) => ROOMS.find(r => x >= r.rx - 40 && x <= r.rx + ROOM_W + 40 && y >= r.ry - 40 && y <= r.ry + ROOM_H + 40) ?? null;

/** Walls of the slice. open(gate) says whether a gate has been opened. */
export function blocked(x, y, open, canGlide) {
  if (inRooms(y)) {
    const r = roomOf(x, y);
    if (!r || x < r.rx + 24 || x > r.rx + ROOM_W - 24 || y < r.ry + 90 || y > r.ry + ROOM_H - 12) return true;
    const lx = x - r.rx, ly = y - r.ry;
    if (Math.abs(lx - ROOM_W / 2) < 82 && ly < (r.kind === 'outpost' ? 212 : 207)) return true; // the keeper and the counter
    return r.kind === 'rest' && ly > 205 && ly < 360 && ((lx > 86 && lx < 204) || (lx > 426 && lx < 544)); // beds
  }
  const kind = terrain(x, y);
  if (kind === OUT) return true;
  if (kind === ACID && !canGlide) return true;
  const town = townAt(x, y);
  if (town && hits(town, x, y)) return true;
  if (OUTPOSTS.some(o => Math.abs(x - o.x) < 80 && Math.abs(y - o.y + 4) < 56)) return true;
  if (TRAINERS.some(t => Math.hypot(x - t.x, y - t.y) < 24)) return true;
  for (const g of GATES) {
    if (Math.abs(x - g.x) > 260 || Math.abs(y - g.y) > 260 || open(g)) continue;
    if (Math.abs((x - g.x) * g.ux + (y - g.y) * g.uy) < 26) return true;
  }
  for (const o of OUTPOSTS) { // a wall across the road: the way on is through the house
    if (Math.abs(x - o.x) > 260 || Math.abs(y - o.y) > 260) continue;
    if (Math.abs((x - o.x) * o.ux + (y - o.y) * o.uy) < 34) return true;
  }
  return false;
}
