const amount = () => 0, SEA = 4; // the open country round the towns belongs to osseon.js now
// The ground of the slice, built from data.js: routes, organic cities, outposts, interiors. Pure geometry.

import { CITIES, ROUTES, ROUTE_W } from './data.js';
import { SQUARE, ACROSS, DOWN, STREETS, LANES, SQUARES, DOORS, HOUSES, HOODS } from './gloamhold.js';
import * as RED from './redplan.js';
import { HOMES, furnitureOf } from './rooms.js';
import * as SALT from './saltmere.js';
import { GREENS, DUELISTS, parkAt } from './town.js';
import { SOUTH_GATE, SPOTS } from './story.js';
import { BRANCHES, MEADOWS, SITE, SITE_THINGS } from './wildroad.js';

export const PAD = { x: 63000, y: 14200, down: 14200 };
export const ARENA_AT = [28000, 23500]; // the Soulmaw's ring of bones, alone in the far north west

const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

// ---- routes: arc length along each polyline ----
const centre = id => (id === 'site' ? [SITE.x, SITE.y] : id === 'ring' ? ARENA_AT : [CITIES.find(c => c.id === id).x, CITIES.find(c => c.id === id).y]);
for (const r of ROUTES) {
  let len = 0;
  const pts = [centre(r.from), ...r.pts, centre(r.to)], far = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  r.segs = pts.slice(1).map(([bx, by], i) => {
    const [ax, ay] = pts[i], l = Math.hypot(bx - ax, by - ay), s = { ax, ay, ux: (bx - ax) / l, uy: (by - ay) / l, l, at: len };
    len += l;
    return s;
  });
  const edge = id => (id === 'site' ? 900 : id === 'ring' ? 760 : CITIES.find(c => c.id === id).edge ?? CITIES.find(c => c.id === id).r * 1.12);
  const dist = (d, to) => { const q = r.segs.findLast(g => g.at <= d) ?? r.segs[0]; return Math.hypot(q.ax + q.ux * (d - q.at) - centre(to)[0], q.ay + q.uy * (d - q.at) - centre(to)[1]); };
  let a = 0, b = len;
  while (a < len && dist(a, r.from) < edge(r.from)) a += 50;
  while (b > a && dist(b, r.to) < edge(r.to)) b -= 50;
  r.lead = a;
  r.len = b - a;
}
/** The wrong turnings, as straight pieces like the road's own. Each knows how far along the road it leaves it. */
export const FORKS = BRANCHES.flatMap(line => line.slice(1).map(([bx, by], i) => {
  const [ax, ay] = line[i], l = Math.hypot(bx - ax, by - ay);
  return { ax, ay, ux: (bx - ax) / l, uy: (by - ay) / l, l };
}));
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
  for (const s of FORKS) {
    const k = Math.max(0, Math.min(s.l, (x - s.ax) * s.ux + (y - s.ay) * s.uy)), d = Math.hypot(x - s.ax - s.ux * k, y - s.ay - s.uy * k);
    if (d < best.d) best = { r: ROUTES[0], d, t: 0.5 };
  }
  return best;
}

/** Is (x, y) within a building's walls or roof, give or take pad? */
export const inHouse = (h, x, y, pad = 0) => Math.abs(x - h.x) < h.w / 2 + 8 + pad && y > h.y - h.h / 2 - 8 - pad && y < h.y + h.h / 2 + 4 + pad;

// ---- cities: laid out from a drawing (gloamhold.js): hand-placed streets, and house against house everywhere else ----
const SIZES = { trial: [480, 360], shop: [390, 300], rest: [390, 300], civic: [520, 370] };
const CELLS = 400, cell = (i, j) => i * 100000 + j;
const corner = c => [c.x - ACROSS * SQUARE / 2, c.y - DOWN * SQUARE / 2];
const PLANS = { gloamhold: { STREETS, LANES, SQUARES, DOORS, HOODS }, saltmere: SALT, cinderwell: RED };
const planOf = c => PLANS[c.plan ?? c.id];
const lines = new Map(); // every straight piece of street, in paces
function streetsOf(c) {
  if (lines.has(c.id)) return lines.get(c.id);
  const [ox, oy] = corner(c), at = ([i, j]) => [ox + i * SQUARE, oy + j * SQUARE];
  const pieces = (list, half) => list.flatMap(s => s.slice(1).map((p, k) => [...at(s[k]), ...at(p), half])); // x, y, x, y, half its width
  // a water town has just its main roads, each wide enough for three rays abreast
  const all = c.water ? pieces(planOf(c).STREETS, 232) : [...pieces(planOf(c).STREETS, 74), ...pieces(planOf(c).LANES, 46), ...pieces(planOf(c).ALLEYS ?? [], 30)];
  lines.set(c.id, all);
  return all;
}
const sorted = new Map();
/** The pieces of street sorted by which squares of ground they pass near (anything within 420 paces). */
function nearStreets(c) {
  let grid = sorted.get(c.id);
  if (grid) return grid;
  sorted.set(c.id, grid = new Map());
  for (const s of streetsOf(c)) {
    const pad = s[4] + 420;
    for (let i = Math.floor((Math.min(s[0], s[2]) - pad) / CELLS); i <= Math.floor((Math.max(s[0], s[2]) + pad) / CELLS); i++)
      for (let j = Math.floor((Math.min(s[1], s[3]) - pad) / CELLS); j <= Math.floor((Math.max(s[1], s[3]) + pad) / CELLS); j++) (grid.get(cell(i, j)) ?? grid.set(cell(i, j), []).get(cell(i, j))).push(s);
  }
  return grid;
}
/** How far (x, y) is from the nearest street of city c; nothing or less means on it. */
export function streetDist(c, x, y) {
  let d = 999;
  for (const s of nearStreets(c).get(cell(Math.floor(x / CELLS), Math.floor(y / CELLS))) ?? []) d = Math.min(d, segDist(x, y, s) - s[4]);
  const [ox, oy] = corner(c);
  for (const [l, t, r, b] of planOf(c).SQUARES) {
    const dx = Math.max(ox + l * SQUARE - x, x - ox - r * SQUARE), dy = Math.max(oy + t * SQUARE - y, y - oy - b * SQUARE);
    d = Math.min(d, dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy));
  }
  return d;
}
/** Where you stand to use a house's door: face 0 looks at you, 1 away, 2 left, 3 right. */
export function doorstep(h) {
  if (h.face === 2) return [h.x - h.w / 2 - 30, h.y + h.h / 2 - 28];
  if (h.face === 3) return [h.x + h.w / 2 + 30, h.y + h.h / 2 - 28];
  if (h.face === 1) return [h.x, h.y - h.h / 2 - 30];
  return [h.x, h.y + h.h / 2 + 26];
}
/** The buildings of a town that touch a box. */
export function housesIn(t, x0, y0, x1, y1) {
  const found = new Set();
  for (let i = Math.floor(x0 / CELLS); i <= Math.floor(x1 / CELLS); i++) for (let j = Math.floor(y0 / CELLS); j <= Math.floor(y1 / CELLS); j++) for (const h of t.grid.get(cell(i, j)) ?? []) found.add(h);
  return [...found];
}
const hits = (t, x, y, pad = 0) => (t.grid.get(cell(Math.floor(x / CELLS), Math.floor(y / CELLS))) ?? []).some(h => inHouse(h, x, y, pad));
/** The city's outline: a sheet with its corners rounded off. */
const within = (c, x, y, k = 1) => {
  const u = (x - c.x) / (ACROSS * SQUARE / 2), v = (y - c.y) / (DOWN * SQUARE / 2);
  if ((u / k) ** 6 + (v / k) ** 6 >= 1) return false;
  if (c.red) { // the red city is a ragged blot, running out further along its roads
    const t = Math.atan2(v, u), rim = Math.max(0.76, 0.82 + 0.17 * Math.sin(4 * t + 2.1) + 0.11 * Math.sin(7 * t) + 0.05 * Math.sin(13 * t + 1));
    return Math.hypot(u, v) < rim * k || streetDist(c, x, y) < 260 * k;
  }
  if (c.id !== 'gloamhold') return true;
  // Gloamhold is no shape at all: it bulges here and is bitten into there, and trails off in fingers along its roads
  const a = Math.atan2(v, u), edge = Math.max(0.77, 0.8 + 0.2 * Math.sin(3 * a + 0.6) + 0.12 * Math.sin(5 * a + 2.3) + 0.06 * Math.sin(11 * a));
  return Math.hypot(u, v) < edge * k || streetDist(c, x, y) < 270 * k;
};
/** Which neighbourhood a spot on the city's sheet is in. */
const hoodOf = (hoods, i, j) => Math.max(0, hoods.findIndex(([, left, top, right, bottom]) => i >= left && i < right && j >= top && j < bottom));
export function hoodAt(x, y) {
  const t = townAt(x, y);
  if (!t) return null;
  const [ox, oy] = corner(t), hoods = planOf(t).HOODS, n = hoodOf(hoods, (x - ox) / SQUARE, (y - oy) / SQUARE);
  return { n, name: parkAt(x, y)?.name ?? hoods[n][0] };
}
/** Tealmere's piers: long walks out from its sides over open water, each ending in a platform. */
export const PIERS = (() => {
  const HX = ACROSS * SQUARE / 2, HY = DOWN * SQUARE / 2;
  return CITIES.filter(c => c.water).flatMap(c => [[0, -1, -1500], [0, -1, 1100], [0, 1, -1000], [0, 1, 1400], [-1, 0, -700], [-1, 0, 900], [1, 0, -900], [1, 0, 500]].flatMap(([dx, dy, off]) => {
    const from = (dx ? HX : HY) - 1100, to = (dx ? HX : HY) + 750, d = dx || dy;
    const rect = (a, b, half) => {
      const lo = (dx ? c.x : c.y) + Math.min(d * a, d * b), hi = (dx ? c.x : c.y) + Math.max(d * a, d * b), mid = (dx ? c.y : c.x) + off;
      return dx ? { x0: lo, x1: hi, y0: mid - half, y1: mid + half, flat: true } : { x0: mid - half, x1: mid + half, y0: lo, y1: hi, flat: false };
    };
    return [rect(from, to, 56), rect(to - 190, to, 150)];
  }));
})();
export const onPier = () => false; // no piers: out here you get about on the water

export const TOWNS = CITIES.map((c, ci) => {
  const t = { ...c, houses: [], doors: [], grid: new Map(), walkers: [], lamps: [] };
  const [ox, oy] = corner(c), { DOORS, HOODS } = planOf(c);
  const put = b => {
    t.houses.push(b);
    for (let i = Math.floor((b.x - b.w / 2 - 40) / CELLS); i <= Math.floor((b.x + b.w / 2 + 40) / CELLS); i++)
      for (let j = Math.floor((b.y - b.h / 2 - 40) / CELLS); j <= Math.floor((b.y + b.h / 2 + 40) / CELLS); j++) (t.grid.get(cell(i, j)) ?? t.grid.set(cell(i, j), []).get(cell(i, j))).push(b);
  };
  const dry = (x, y, w, h) => [-0.5, 0, 0.5].every(a => [-0.5, 0, 0.5, 0.75].every(b => streetDist(c, x + a * w, y + b * h) > 20));
  /** The nearest spot to (x, y) where a named building stands clear of the roads and of the other named ones. */
  const ashore = (x, y, w, h) => {
    for (let r = 0; r < 1600; r += 40) for (let a = 0; a < 6.28; a += r ? 60 / r : 7) {
      const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
      if (within(c, px, py, 0.9) && dry(px, py, w, h) && !t.doors.some(d => Math.abs(d.x - px) < (d.w + w) / 2 + 40 && Math.abs(d.y - py) < (d.h + h) / 2 + 130)) return [px, py];
    }
    return [x, y];
  };
  DOORS.forEach(([kind, i, j, name, look], n) => {
    const [w, h] = SIZES[kind], [bx, by] = ashore(Math.round(ox + i * SQUARE), Math.round(oy + j * SQUARE), w, h);
    const b = { x: bx, y: by, w, h, kind, name: ci > 1 ? name?.replace(/GLOAMHOLD|TEALMERE/, c.name) : name, look, city: ci, art: n * 3, face: 0 };
    put(b); t.doors.push(b);
  });
  const free = (x, y, w, h) => {
    if (!within(c, x, y, c.water ? 0.91 : 0.98) || Math.hypot(x - PAD.x, y - PAD.y) < 300) return false;
    if (!c.water && GREENS.some(p => x + w / 2 > p.x0 + 20 && x - w / 2 < p.x1 - 20 && y + h / 2 > p.y0 + 20 && y - h / 2 < p.y1 - 20)) return false;
    // neighbours may overlap a little: their roofs cover the join, and no yard is left between them
    if (housesIn(t, x - w / 2, y - h / 2, x + w / 2, y + h / 2).some(o => Math.abs(o.x - x) < (o.w + w) / 2 - (c.water ? 64 : 24) && Math.abs(o.y - y) < (o.h + h) / 2 - (c.water ? 108 : 34))) return false; // out at sea they crowd in closer still
    if (t.doors.some(d => Math.abs(d.x - x) < (w + d.w) / 2 && y - h / 2 < d.y + d.h / 2 + 110 && y + h / 2 > d.y)) return false; // doorsteps stay clear
    const across = Math.ceil(w / 56), down = Math.ceil(h / 56); // no part of it may stand on a path
    for (let i = 0; i <= across; i++) for (let j = 0; j <= down; j++) if (streetDist(c, x - w / 2 + w * i / across, y - h / 2 + h * j / down) < (c.water ? -14 : 0)) return false; // on the water, eaves may reach the shore
    return true;
  };
  const build = (x, y, kind, colour) => put({ x, y, w: kind.w, h: kind.h, kind: 'deco', city: ci, art: c.water ? Math.floor(rnd(x, y, 17) * 180) : (kind.art + colour + Math.floor(rnd(x, y, 21) * 3) * 13) % 36, face: 0, shape: kind.shape, hood: c.water ? 0 : (HOODS[hoodOf(HOODS, (x - ox) / SQUARE, (y - oy) / SQUARE)][7] + [0, 0, 3, 6][Math.floor(rnd(x, y, 23) * 4)]) % 9 });
  (planOf(c).LONE ?? []).forEach(([i, j], n) => { // a house or a shop all on its own
    if (c.water) return; // no loners out here: every house is on an island with the rest
    build(Math.round(ox + i * SQUARE), Math.round(oy + j * SQUARE), { w: 240 + (n % 3) * 24, h: 246 + (n % 2) * 30, art: 0, shape: 'gable' }, 0);
    Object.assign(t.houses.at(-1), { art: 200 + n * 7, lone: n % 3 !== 2 });
  });
  if (c.red) huddle();
  function huddle() {
    const gx = ox + RED.GATE[0] * SQUARE, gy = oy + RED.GATE[1] * SQUARE;
    for (const side of [-1, 1]) put({ x: gx + side * 216, y: gy - 100, w: 176, h: 200, kind: 'gatepost', city: ci, face: 0 });
    t.gate = { x: gx, y: gy };
    const BUILDS = { h: [112, 124], p: [208, 188], s: [152, 148], t: [160, 240], l: [300, 172], H: [232, 208], B: [200, 200], K: [200, 200], T: [200, 200] };
    const fits = (x, y, w, h) => {
      if (!within(c, x, y, 0.98) || (Math.abs(x - gx) < 360 + w / 2 && y + h / 2 > gy - 330)) return false;
      if (housesIn(t, x - w / 2 - 20, y - h / 2 - 20, x + w / 2 + 20, y + h / 2 + 20).some(o => Math.abs(o.x - x) < (o.w + w) / 2 - 12 && Math.abs(o.y - y) < (o.h + h) / 2 - 24)) return false;
      if (t.doors.some(q => Math.abs(q.x - x) < (w + q.w) / 2 + 12 && y - h / 2 < q.y + q.h / 2 + 90 && y + h / 2 > q.y - q.h / 2 - 20)) return false;
      const across = Math.ceil(w / 48), down = Math.ceil(h / 48);
      for (let i = 0; i <= across; i++) for (let j = 0; j <= down; j++) if (streetDist(c, x - w / 2 + w * i / across, y - h / 2 + h * j / down) < 4) return false;
      return true;
    };
    const spots = [];
    for (let y = oy; y < oy + DOWN * SQUARE; y += 24) for (let x = ox; x < ox + ACROSS * SQUARE; x += 24) {
      const px = Math.round((x + (rnd(x, y, 41) - 0.5) * 30) / 4) * 4, py = Math.round((y + (rnd(x, y, 42) - 0.5) * 30) / 4) * 4;
      spots.push([px, py, rnd(x, y, 43)]);
    }
    spots.sort((p, q) => p[2] - q[2]); // in no order at all, so nothing lines up
    const place = (x, y, kind, hood) => {
      const [w, h] = BUILDS[kind];
      if (!fits(x, y, w, h)) return false;
      put({ x, y, w, h, kind: 'deco', city: ci, face: 0, red: kind, hue: (hood[5] + (rnd(x, y, 45) < 0.2 ? 1 : 0)) % 3, art: 0, shape: 'gable' });
      return true;
    };
    const hoodFor = (x, y) => HOODS[hoodOf(HOODS, (x - ox) / SQUARE + Math.sin(y / 340) * 1.3, (y - oy) / SQUARE + Math.sin(x / 290) * 1.3)];
    for (const [x, y] of spots) { // first, whatever the neighbourhood likes, along the roads
      if (streetDist(c, x, y) > 190) continue;
      const hood = hoodFor(x, y), mix = hood[6];
      place(x, y, mix[Math.floor(rnd(x, y, 44) * mix.length)], hood);
    }
    for (const [x, y] of spots) { const hood = hoodFor(x, y), mix = hood[6].replace(/[BKT]/g, 'p'); place(x, y, mix[Math.floor(rnd(x, y, 46) * mix.length)], hood); } // then behind
    for (const kind of ['s', 'h']) for (const [x, y] of spots) place(x, y, kind, hoodFor(x, y)); // and a hut in every gap left
  }
  // row by row, each neighbourhood sets its houses down in its own order, shoulder to shoulder
  for (const [, left, top, right, bottom, colour, order] of c.red ? [] : HOODS) {
    for (let row = 0, y = oy + top * SQUARE + 130; y < oy + bottom * SQUARE; row++, y += c.water ? 172 : 218) {
      for (let x = ox + left * SQUARE, n = row * 5; x < ox + right * SQUARE;) {
        const bend = c.water ? Math.round(Math.sin(x / 330 + row * 0.9) * 105 + Math.sin(x / 140 + row * 2) * 35) : 0; // on the water the rows snake about
        const big = 1.05 + rnd(x, y, 9) * 0.45; // out here: good-sized houses, none of them poky
        const first = c.water ? { w: Math.round(205 * big / 6) * 6, h: Math.round(240 * (big * 0.75 + rnd(x, y, 13) * 0.35) / 6) * 6, art: 0, shape: 'gable' } : HOUSES[order[n % order.length]];
        const kind = (c.water ? [first, HOUSES.C, HOUSES.D, HOUSES.I] : [first, HOUSES.D, HOUSES.I]).find(k => x + k.w <= ox + right * SQUARE + 40 && free(x + k.w / 2, y + bend, k.w, k.h));
        if (kind) { build(x + kind.w / 2, y + bend, kind, colour); x += kind.w - 22; n++; } else x += 14;
      }
    }
  }
  // and sheds and lean-tos in every corner that is left
  for (const [w, h] of c.red ? [] : c.water ? [[216, 234], [192, 216], [176, 200], [150, 170]] : [[168, 200], [128, 150], [96, 112]]) for (let y = oy; y < oy + DOWN * SQUARE; y += 24) for (let x = ox; x < ox + ACROSS * SQUARE; x += 24) {
    if (!hits(t, x, y) && free(x, y, w, h)) build(x, y, { w, h, art: 3, face: 0, shape: ['dome', 'mushroom', 'gable'][(x + y) / 24 % 3] }, Math.floor((x - ox) / 1600) * 4);
  }
  // each house turns its door to whatever street it is nearest; the ones tucked in behind face any open side
  for (const h of t.houses) {
    if (h.kind !== 'deco' || h.red) continue; // the red city's doors are all painted facing you
    const open = [0, 2, 3, 1].map(face => { const [x, y] = doorstep({ ...h, face }); return { face, near: streetDist(c, x, y), free: !hits(t, x, y) }; }).filter(q => q.free);
    if (!open.length) { h.face = 0; continue; }
    const best = open.reduce((p, q) => (q.near < p.near ? q : p));
    h.face = best.near < 70 ? best.face : open[Math.floor(rnd(h.x, h.y, 3) * open.length)].face;
  }
  // lamps down the sides of the streets, and Lacunari walking up and down them
  streetsOf(c).forEach((s, k) => {
    if (s[4] < 40) return; // nothing stands about in an alley
    const [ax, ay, bx, by] = s, len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
    for (let d = 150, side = k % 2 ? 1 : -1; d < len; d += 430, side = -side) {
      const x = Math.round(ax + ux * d - uy * (s[4] - 12) * side), y = Math.round(ay + uy * d + ux * (s[4] - 12) * side);
      if (!hits(t, x, y, 8) && Math.hypot(x - PAD.x, y - PAD.y) > 200) t.lamps.push([x, y]);
    }
    if (len < 300) return;
    const road = [ax + ux * 60 - uy * 24, ay + uy * 60 + ux * 24, bx - ux * 60 - uy * 24, by - uy * 60 + ux * 24];
    if ([0, 0.25, 0.5, 0.75, 1].every(q => !hits(t, road[0] + (road[2] - road[0]) * q, road[1] + (road[3] - road[1]) * q, 24))) t.walkers.push({ road, t: k * 977, say: c.folk[t.walkers.length % c.folk.length] });
  });
  return t;
});
export function walkerAt(w, clock) {
  const [ax, ay, bx, by] = w.road, len = Math.hypot(bx - ax, by - ay) || 1, phase = ((clock + w.t) * 0.8) % (len * 2), k = (phase < len ? phase : len * 2 - phase) / len;
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dx: (bx - ax) * (phase < len ? 1 : -1), dy: (by - ay) * (phase < len ? 1 : -1) };
}

export const townAt = (x, y) => TOWNS.find(c => Math.abs(x - c.x) < ACROSS * SQUARE / 2 && Math.abs(y - c.y) < DOWN * SQUARE / 2 && within(c, x, y)) ?? null;

export function segDist(x, y, [ax, ay, bx, by]) {
  const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

// ---- what stands along the routes ----
export const OUTPOSTS = ROUTES.map((r, i) => {
  const p = pointAt(r, r.outpost.t);
  return { ...r.outpost, ...p, route: i, kind: 'outpost' };
});
for (const o of OUTPOSTS) SPOTS[o.name] = { x: o.x, y: o.y };
for (const d of TOWNS[1].doors) SPOTS[d.name] = { x: d.x, y: d.y + d.h / 2 + 40 };
export const GATES = [SOUTH_GATE, ...ROUTES.flatMap((r, i) => r.gates.map(([t, need]) => ({ ...pointAt(r, t), need, route: i, t })))];
export const ZONES = [...ROUTES.flatMap((r, i) => r.wild.map(([t, table]) => ({ ...pointAt(r, t), rad: 250, table, route: i }))),
  ...MEADOWS.map(([x, y, rad, table]) => ({ x, y, rad, table, route: 0 }))];
export const TRAINERS = [...DUELISTS, ...ROUTES.flatMap((r, i) => r.trainers.map(([t, name, team, line], k) => {
  const p = pointAt(r, t), side = k % 2 ? 1 : -1;
  return { id: `t${i}${k}`, x: p.x - p.uy * 70 * side, y: p.y + p.ux * 70 * side, name, team, line, route: i };
}))];

// ---- terrain ----
GATES.length = 0; // nothing is shut any more
TRAINERS.length = 0; // and nobody stands in the road wanting a bout
export const OUT = 0, SAND = 1, EDGE = 2, ACID = 3, FLOOR = 4, ROAD = 5, TUFT = 6, DARK = 7, WALK = 8, WILD = 9, SHORE = 10;
/** The ocean round Tealmere. */
export const OCEAN = { x: 16000, y: 49500, rx: 5300, ry: 4200 };
export const BEACH = 460;
/** How far (x, y) is from the waterline: below nothing is out at sea. */
export function coast(x, y) {
  return shoreOf(OCEAN, x, y);
}
/** Is (x, y) on Cinderwell's island: the big lump of land in the south east, all of it red rock. */
export const onIsle = (x, y) => ((x > 71000 && y > 48500) || (x > 82000 && y > 43000)) && y < 66000 && amount(SEA, x, y) < 0.5;
const ROCKY = 190, rocks = new Map();
/** The rock standing in one square of the island, if there is one: spires and boulders you must walk round, and rubble. */
export function rockAt(i, j) {
  const key = i * 100000 + j;
  let rock = rocks.get(key);
  if (rock !== undefined) return rock;
  const x = Math.round(i * ROCKY + rnd(i, j, 71) * 150), y = Math.round(j * ROCKY + rnd(i, j, 72) * 150), h = rnd(i, j, 73);
  const thick = swell(i / 5, j / 5); // they crowd together in some places and thin out in others
  rock = null;
  if (h < 0.45 + thick * 0.55 && onIsle(x, y) && onIsle(x - 130, y) && onIsle(x + 130, y) && onIsle(x, y + 60) && ![[0, 0], [-260, 0], [260, 0], [0, -260], [0, 300]].some(([a, b]) => townAt(x + a, y + b))) {
    const pick = rnd(i, j, 74), kind = pick < 0.14 ? 'spire' : pick < 0.4 ? 'boulder' : pick < 0.55 ? 'stack' : pick < 0.6 ? 'vent' : 'rubble';
    rock = { x, y, kind, look: Math.floor(rnd(i, j, 75) * 4), wide: { spire: 44, boulder: 62, stack: 50, vent: 0, rubble: 0 }[kind] };
  }
  rocks.set(key, rock);
  return rock;
}
export function rocksIn(x0, y0, x1, y1) {
  const found = [];
  for (let i = Math.floor(x0 / ROCKY) - 1; i <= x1 / ROCKY; i++) for (let j = Math.floor(y0 / ROCKY) - 1; j <= y1 / ROCKY; j++) { const rock = rockAt(i, j); if (rock) found.push(rock); }
  return found;
}
function shoreOf(sea, x, y) {
  const dx = (x - sea.x) / sea.rx, dy = (y - sea.y) / sea.ry, a = Math.atan2(dy, dx);
  return (Math.hypot(dx, dy) - 1 - 0.05 * Math.sin(a * 7) - 0.035 * Math.sin(a * 13 + 2) - 0.012 * Math.sin(a * 31)) * 4400;
}
/** Smooth lumpy noise, 0 to 1, the same every visit. */
function swell(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const at = (p, q) => { const n = Math.sin(p * 127.1 + q * 311.7) * 43758.5453; return n - Math.floor(n); };
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
/** How far inland (x, y) is in a water town, roughly; under nothing it is water. It is one broad sandbank with water
 *  roads cut through it, and no other holes; the tide has made the edges wander. */
export function bank(t, x, y) {
  const wx = x + (swell(x / 190, y / 190) - 0.5) * 120 + (swell(x / 64 + 7, y / 64) - 0.5) * 46 + (swell(x / 23, y / 23 + 3) - 0.5) * 14;
  const wy = y + (swell(x / 190 + 31, y / 190) - 0.5) * 120 + (swell(x / 64, y / 64 + 19) - 0.5) * 46 + (swell(x / 23 + 11, y / 23) - 0.5) * 14;
  const rim = (1 - ((wx - t.x) / (ACROSS * SQUARE * 0.47)) ** 6 - ((wy - t.y) / (DOWN * SQUARE * 0.47)) ** 6) * 260; // where the town gives out into the sea
  return Math.max(-60, Math.min(120, rim, (streetDist(t, wx, wy) + 40) * 1.3));
}const moorings = new Map();
/** The posts along a water town's south shores where people leave their rays and go ashore on their own feet. */
export function postsOf(t) {
  let list = moorings.get(t.id);
  if (list) return list;
  moorings.set(t.id, list = []);
  if (!t.water) return list;
  const [ox, oy] = corner(t);
  for (let y = oy + 120; y < oy + DOWN * SQUARE; y += 44) for (let x = ox + 60; x < ox + ACROSS * SQUARE; x += 52) {
    if (!within(t, x, y, 0.95) || list.some(p => Math.hypot(p.x - x, (p.y - y) * 1.4) < 390)) continue;
    const here = bank(t, x, y);
    if (here > 4 || here < -40 || bank(t, x, y - 56) < 6 || bank(t, x + 80, y + 40) > -6 || bank(t, x - 80, y + 40) > -6) continue; // sand behind it, water in front
    if (bank(t, x - 56, y - 50) < 10 || hits(t, x - 56, y - 50)) continue; // and somewhere dry for the rider to stand
    if (hits(t, x, y) || hits(t, x, y - 40) || hits(t, x + 80, y + 20) || hits(t, x - 80, y + 20)) continue;
    list.push({ x, y });
  }
  return list;
}
/** The waters of a water town, its piers' reach included: calm enough that your own ray can take you anywhere on them. */
export const lagoon = (x, y) => CITIES.some(c => c.water && Math.abs(x - c.x) < ACROSS * SQUARE / 2 + 900 && Math.abs(y - c.y) < DOWN * SQUARE / 2 + 900);
/** In a water town the water's edge is a wall: you go ashore, and come back off, only at a mooring post. */
export const crosses = (p, x, y) => !!townAt(x, y)?.water && (terrain(p.x, p.y) === ACID) !== (terrain(x, y) === ACID);
export function terrain(x, y) {
  if (onPier(x, y)) return WALK;
  const town = townAt(x, y);
  if (town) {
    if (town.water) return bank(town, x, y) > 0 ? FLOOR : ACID; // sandbanks under the houses, water everywhere else
    if (streetDist(town, x, y) < 0) return ROAD;
    if (parkAt(x, y) && streetDist(town, x, y) > 22) return TUFT;
    return FLOOR;
  }
  const shore = coast(x, y);
  if (shore < 0) return ACID;
  if (onIsle(x, y)) return WILD; // bare rock right to the edge
  if (shore < BEACH) return SHORE;
  return amount(SEA, x, y) >= 0.5 ? ACID : WILD; // bare open country, or a pool
}

// ---- interiors: rooms far to the south, one for every door in the world ----
export const ROOM_W = 620, ROOM_H = 400;
/** The six rooms the ordinary houses open into. */
const HOUSE_ROOMS = HOMES.map((_, variant) => ({ kind: 'home', variant, city: 0, x: -9999, y: -9999, w: 0, h: 0, shared: true }));
export const ROOMS = [...TOWNS.flatMap(t => t.doors), ...OUTPOSTS, ...HOUSE_ROOMS].map((b, i) => ({ ...b, id: i, rx: 3000 + (i % 24) * 1400, ry: 90000 + Math.floor(i / 24) * 1100, at: b }));
export const inRooms = y => y > 85000;
export const roomOf = (x, y) => ROOMS.find(r => x >= r.rx - 40 && x <= r.rx + ROOM_W + 40 && y >= r.ry - 40 && y <= r.ry + ROOM_H + 40) ?? null;

/** Walls of the slice. open(gate) says whether a gate has been opened. */
export function blocked(x, y, open, canGlide) {
  if (Math.abs(x - SITE.x) < 1000 && Math.abs(y - SITE.y) < 1000 && SITE_THINGS.some(o => Math.abs(x - o.x) < o.w / 2 + 8 && y > o.y - o.d && y < o.y + 6)) return true;
  if (inRooms(y)) {
    const r = roomOf(x, y);
    if (!r || x < r.rx + 24 || x > r.rx + ROOM_W - 24 || y < r.ry + 90 || y > r.ry + ROOM_H - 12) return true;
    const lx = x - r.rx, ly = y - r.ry;
    if (Math.abs(lx - ROOM_W / 2) < 82 && ly < (r.kind === 'outpost' ? 212 : 207)) return true; // the keeper and the counter
    return furnitureOf(r).some(([, fx, fy, fw, fh]) => lx > fx - 12 && lx < fx + fw + 12 && ly > fy - 4 && ly < fy + fh + 6);
  }
  const kind = terrain(x, y);
  if (kind === OUT) return true;
  if (kind === ACID && !canGlide) return true;
  const town = townAt(x, y);
  if (town && hits(town, x, y)) return true;
  if (!town && rocksIn(x - 80, y - 80, x + 80, y + 80).some(o => o.wide && Math.abs(x - o.x) < o.wide && y > o.y - o.wide * 0.7 && y < o.y + 12)) return true;
  if (OUTPOSTS.some(o => Math.abs(x - o.x) < 80 && Math.abs(y - o.y + 4) < 56)) return true;
  for (const g of GATES) {
    if (Math.abs(x - g.x) > 260 || Math.abs(y - g.y) > 260 || open(g)) continue;
    if (Math.abs((x - g.x) * g.ux + (y - g.y) * g.uy) < 26) return true;
  }
  return false;
}
