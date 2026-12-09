// The ground of the slice, built from data.js: routes, organic cities, outposts, interiors. Pure geometry.

import { CITIES, ROUTES, ROUTE_W } from './data.js';
import { RING } from '../osseon.js';

export const PAD = { x: 33500, y: 29100, down: 29100 };
export const ARENA_AT = RING; // the Soulmaw's ring of bones, where it has always been

const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

// ---- routes: arc length along each polyline ----
const centre = id => (id === 'ring' ? ARENA_AT : [CITIES.find(c => c.id === id).x, CITIES.find(c => c.id === id).y]);
for (const r of ROUTES) {
  let len = 0;
  const pts = [centre(r.from), ...r.pts, centre(r.to)], far = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  r.lead = far(pts[0], pts[1]);
  r.segs = pts.slice(1).map(([bx, by], i) => {
    const [ax, ay] = pts[i], l = Math.hypot(bx - ax, by - ay), s = { ax, ay, ux: (bx - ax) / l, uy: (by - ay) / l, l, at: len };
    len += l;
    return s;
  });
  r.len = len - r.lead - far(pts.at(-2), pts.at(-1));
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
export const inHouse = (h, x, y, pad = 0) => Math.abs(x - h.x) < h.w / 2 + 12 + pad && y > h.y - h.h / 2 - 8 - pad && y < h.y + h.h / 2 + 4 + pad;

// ---- cities: no grid. The special buildings round a crooked ring, homes wherever there is room, bent streets to each ----
const KINDS = [['trial', 280, 230], ['shop', 220, 190], ['rest', 220, 190], ['home', 200, 170]];
export const TOWNS = CITIES.map((c, ci) => {
  const houses = [], roads = [], doors = [];
  const free = (x, y, w, h) => !houses.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 56 && Math.abs(o.y - y) < (o.h + h) / 2 + 80)
    && onRoute(x, y).d > ROUTE_W / 2 + w / 2 - 10 && Math.hypot(x - c.x, Math.max(0, Math.abs(y - c.y) - h / 2)) > w / 2 + 70 && Math.hypot(x - PAD.x, y - PAD.y) > 460;
  const street = (x, y) => { // from the square to a door, through a bend
    const mx = (c.x + x) / 2 + (rnd(x, y) - 0.5) * 220, my = (c.y + y) / 2 + (rnd(y, x) - 0.5) * 220;
    roads.push([c.x, c.y, mx, my], [mx, my, x, y]);
  };
  KINDS.forEach(([kind, w, h], i) => { // the four you can go into, close round the square
    for (let n = 0; n < 600; n++) {
      const a = i * 1.7 + c.seed + n * 0.43, far = 250 + (n / 600) * c.r * 0.6, x = Math.round(c.x + Math.cos(a) * far), y = Math.round(c.y + Math.sin(a) * far * 0.85);
      if (!free(x, y, w, h)) continue;
      const b = { x, y, w, h, kind, city: ci, art: i };
      houses.push(b); doors.push(b); street(x, y + h / 2 + 30);
      break;
    }
  });
  // then as many houses as will fit, nearest the middle first, so that they stand wall to wall
  for (let n = 0; n < 2600; n++) {
    const a = rnd(c.seed, n) * 6.283, far = 180 + (n / 2600) * (c.r - 200) * (0.7 + rnd(n, 2) * 0.3);
    const w = 132 + Math.round(rnd(n, c.seed) * 3) * 24, h = 132 + Math.round(rnd(c.seed, n, 3) * 2) * 24;
    const x = Math.round(c.x + Math.cos(a) * far), y = Math.round(c.y + Math.sin(a) * far * 0.9);
    if (Math.hypot(x - c.x, y - c.y) > c.r - 90 || !free(x, y, w, h)) continue;
    houses.push({ x, y, w, h, kind: 'deco', city: ci, art: Math.floor(rnd(x, y) * 60) });
    if (houses.length % 4 === 0) street(x, y + h / 2 + 24);
  }
  const walkers = [], clear = (x, y) => !houses.some(h => inHouse(h, x, y, 28));
  for (let n = 0; n < 900 && walkers.length < 7; n++) {
    const x = c.x + (rnd(n, c.seed, 5) - 0.5) * c.r * 1.3, y = c.y + (rnd(c.seed, n, 6) - 0.5) * c.r * 1.1, across = n % 2, long = 120 + rnd(n, 7) * 200;
    const road = [x, y, x + (across ? long : 0), y + (across ? 0 : long)];
    if (Array.from({ length: 33 }, (_, k) => k / 32).every(k => clear(road[0] + (road[2] - x) * k, road[1] + (road[3] - y) * k)) && Math.hypot(x - c.x, y - c.y) < c.r - 150) walkers.push({ road, t: n * 977, say: c.folk[walkers.length % c.folk.length] });
  }
  return { ...c, houses, roads, doors, walkers };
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
    if (Math.hypot(x - town.x, y - town.y) < 150 || onRoute(x, y).d < 64 || town.roads.some(s => segDist(x, y, s) < (town.water ? 44 : 36))) return town.water ? WALK : ROAD;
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
  if (town && town.houses.some(h => inHouse(h, x, y))) return true;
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
