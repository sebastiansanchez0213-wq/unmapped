// Coldcourt underfoot, a dot at a time: snow and heath, sea and glacier, the frozen moat, the village streets, and the
// castle as a plan with its back walls standing up behind each floor; and, as a second layer, the roofs that lie on it
// all until you walk in. One dot is 4 px of the world. Drawing only.

import * as M from '../sim/coldcourtmap.js';
import { D, tone, mix, hash, noise, fbm, course, rows, tiles, sheet, SNOW, SNOWLIT, FROST, GOLD, RED, INK } from './coldcourtkit.js';
import { part, lake, GROUND, PATHS } from './coldcourtwilds.js';

const { ROOMS, WAYS, CASTLE, WF, CAP, FACADE } = M;
const px = a => a.map(v => v / D);
const FACE = WF / D, TOP = CAP / D;
const md = (a, n) => ((a % n) + n) % n;

// ---- snow, heath, ice, sea
const STREET = '#a8909c', HEATH = '#6a5ca4', PATH = '#8f88c0', COBBLE = '#827ab8', WATER = '#2c5aa4', CLIFF = '#7088cc';
const lit = (c, k) => mix(c, '#f2f9ff', k); // cold light
export function snow(x, y, base = SNOW) {
  const n = fbm(x, y, 17, 1), r = hash(x, y, 2); let c = n > 0.58 ? lit(base, 0.26) : n < 0.42 ? mix(base, '#7480c8', 0.42) : base;
  const X = Math.floor(x / 3) * 3, K = 0.6, w = fbm(X, y * 2.4, 40, 3), up = fbm(X, (y - 1) * 2.4, 40, 3); // the wind has laid it in long low steps
  if (w > K && up <= K) c = lit(base, 0.62); else if (w > K && fbm(X, (y - 2) * 2.4, 40, 3) <= K) c = lit(base, 0.36); else if (w <= K && up > K) c = mix(base, '#6470bc', 0.6); else if (w <= K && fbm(X, (y - 3) * 2.4, 40, 3) > K) c = mix(base, '#7480c8', 0.5);
  if (r < 0.0022) c = '#f4faff'; else if (r > 0.9984) c = mix(base, '#5a60a8', 0.6);
  return c;
}
function heath(x, y) {
  const n = fbm(x, y, 14, 5), r = hash(x, y, 6); let c = n > 0.57 ? tone(HEATH, 0.1) : n < 0.42 ? tone(HEATH, -0.13) : HEATH;
  if (r < 0.006) c = tone(HEATH, 0.3); else if (r > 0.994) c = tone(HEATH, -0.3); return c;
}
export function ice(x, y, base = '#7db0dc') {
  const n = fbm(x, y * 1.5, 22, 11), s = md(x + y * 2 + Math.floor(fbm(x, y, 9, 12) * 5), 58); let c = n > 0.56 ? lit(base, 0.2) : n < 0.42 ? mix(base, '#4a74c0', 0.36) : base;
  if (n > 0.5 && s < 5) c = lit(c, s === 0 || s === 4 ? 0.2 : 0.4); // light lying across it
  const z = Math.floor(x / 2) * 2, k = Math.abs(noise(z, y, 40, 13) - 0.5), m = noise(x, y, 60, 19); if (m > 0.52 && k < 0.012) c = mix(base, '#3a5cac', 0.5); else if (m > 0.52 && k < 0.03 && noise(z, y, 40, 13) > 0.5) c = lit(base, 0.42);
  if (hash(x, y, 14) < 0.0014) c = '#eefaff'; return c;
}
function sea(x, y, c) {
  const w = fbm(x, y * 1.4, 19, 15); let k = w > 0.56 ? '#346ab4' : WATER; if (c > -46) k = w > 0.5 ? '#5aa2d4' : '#4a90c8';
  if (y % 5 === 0 && hash(Math.floor((x + y * 7) / 11), y, 16) < 0.2 && md(x + y * 7, 11) < 7) k = lit(k, 0.3);
  const f = fbm(x, y * 1.5, 24, 17); if (c < -60 && f > 0.655) k = f < 0.668 ? tone(SNOW, -0.4) : fbm(x, (y - 1) * 1.5, 24, 17) <= 0.655 ? SNOWLIT : SNOW; // floes
  return k;
}
/** Bits of life on open snow: tracks, tufts, pebbles. One to a cell of 18 by 14 dots. */
function marks(x, y, c, kind) {
  const i = Math.floor(x / 18), j = Math.floor(y / 14), u = x - i * 18 - Math.floor(hash(i, j, 21) * 13), v = y - j * 14 - Math.floor(hash(i, j, 22) * 10); if (u < -1 || u > 6 || v < -3 || v > 3) return c;
  const k = hash(i, j, 23);
  if (kind === 'heath') { if (k < 0.5) return (u === 0 && v <= 0 && v > -3) || (u === 2 && v <= 0 && v > -2) || (u === 4 && v <= 0 && v > -3) || (u === 3 && v === 0) ? (v === -2 ? '#c86a84' : '#8a4c80') : v === 1 && u >= 0 && u < 5 ? tone(HEATH, -0.3) : c; return k < 0.7 && v === 0 && u >= 0 && u < 3 ? tone(HEATH, 0.34) : k < 0.7 && v === 1 && u >= 0 && u < 3 ? tone(HEATH, -0.36) : c; }
  if (k < 0.2) return (md(u, 3) === 0 && v === (u % 2 ? 1 : 0)) && u >= 0 && u < 6 ? mix(SNOW, '#5a60a8', 0.7) : c; // small feet went by
  if (k < 0.4) return ((u === 0 || u === 3) && (v === 0 || v === -1)) || (u === 1 && v === -2) || (u === 1 && v <= 0) ? '#6a78bc' : c;
  if (k < 0.5) return v === 0 && u >= 0 && u < 3 ? '#7a7ab8' : v === -1 && u >= 0 && u < 3 ? '#b8bce4' : v === 1 && u >= 0 && u < 4 ? mix(SNOW, '#5a60a8', 0.6) : c;
  return c;
}
const flag = course({ h: 7, l: 11, k: 0.06, s: 31, joint: 0.2 }), cob = course({ h: 5, l: 7, k: 0.07, s: 33, joint: 0.2 });

/** Where the glacier ends at the sea: a line that wanders, in dots. Below it stands its broken front. */
const iceEnd = x => Math.round((1290 + (fbm(x, 7, 170, 61) - 0.5) * 760 + (fbm(x, 9, 34, 62) - 0.5) * 150) / D) + Math.floor(hash(x >> 3, 4, 63) * 5);

function land(x, y) {
  const X = x * D + 2, Y = y * D + 2, c = M.coast(X, Y), b = M.onBay(X, Y);
  if (b < 1.1 && c > 12) return lake(x, y, b);
  const where = Y > 7100 || X < 3860 || X > 11580 || Y < 900 ? part(x, y) : 'fields', beach = Y > 8300 && c < 12;
  if (c < 12) {
    const end = iceEnd(x), low = y - end, tall = 26 + Math.floor(hash(x >> 3, 6, 64) * 7);
    if (low >= 0 && low < tall && c < 4) { // its front, straight down into the water
      const m = md(x, 8), s = hash(x >> 3, Math.floor((low + hash(x >> 3, 5, 24) * 9) / 9), 25); if (low < 2) return tone(SNOW, 0.5); if (low < 4) return tone(CLIFF, 0.42);
      if (low > tall - 4) return low === tall - 1 ? '#dff4fc' : mix(CLIFF, '#3c3c88', 0.62); let z = m === 0 ? mix(CLIFF, '#3c3c88', 0.6) : s < 0.3 ? tone(CLIFF, -0.14) : s > 0.72 ? tone(CLIFF, 0.13) : CLIFF; if (m === 1) z = tone(z, 0.24); return z;
    }
    if (low < 0) { // the wall of the glacier: tall facets, dark cracks, light along the top
      const j = Math.round((12 - c) / D), k = Math.floor((x + Math.floor(hash(x >> 3, 1, 24) * 3)) / 8), m = md(x + Math.floor(hash(x >> 3, 1, 24) * 3), 8), h = 34 + Math.floor(hash(k, 2, 24) * 6);
      if (j > h + 1) return snow(x, y, '#b4c4ea'); if (j > h - 2) return j > h ? tone(SNOW, 0.5) : tone(CLIFF, 0.42);
      if (j < 4) return mix(CLIFF, '#3c3c88', 0.6); const s = hash(k, Math.floor((j + hash(k, 5, 24) * 9) / 9), 25); let z = m === 0 ? mix(CLIFF, '#3c3c88', 0.6) : s < 0.3 ? tone(CLIFF, -0.14) : s > 0.72 ? tone(CLIFF, 0.13) : CLIFF; if (m === 1) z = tone(z, 0.24); if (md(j + Math.floor(hash(k, 5, 24) * 9), 9) === 0 && m) z = tone(z, -0.2); return z;
    }
    if (beach) { const w = c + (fbm(x, y * 1.6, 13, 91) - 0.5) * 26; return w > 2 ? '#eef8ff' : w > -7 ? '#84b4dc' : (w > -30 && w < -25) || (w > -62 && w < -58) ? '#b8d8f0' : w > -34 ? '#4a86bc' : sea(x, y, c); }
    let up = 0; for (let k = 1; k <= 6; k++) if (M.coast(X, Y - k * D) >= 12) { up = k; break; }
    if (up && c > -60) return up === 1 ? mix(CLIFF, '#3c3c88', 0.35) : up < 6 ? (md(x, 7) === 0 ? mix(CLIFF, '#3c3c88', 0.5) : hash(Math.floor(x / 7), up >> 1, 26) < 0.3 ? tone(CLIFF, 0.14) : CLIFF) : '#dff4fc';
    return c > 2 ? '#dff4fc' : sea(x, y, c);
  }
  const q = M.quarter(X, Y), o = M.offRoad(X, Y) + (fbm(x, y, 9, 19) - 0.5) * 30 + Math.max(0, fbm(x, y * 1.6, 24, 44) - 0.53) * (q >= 0 ? 90 : 250), sq = q >= 0 ? Math.hypot((X - M.SQUARE[0]) / 1.5, Y - M.SQUARE[1]) + (fbm(x, y, 12, 20) - 0.5) * 40 : 999;
  if (M.inMoat(X, Y)) {
    let up = 99; for (let k = 1; k < 12; k++) if (!M.inMoat(X, Y - k * D)) { up = k - 0.5; break; } const s = 6 + Math.floor(fbm(x, y, 7, 28) * 5) * D, side = M.inMoat(X - s, Y) && M.inMoat(X + s, Y) && M.inMoat(X, Y + s);
    if (up < 9) return up < 1 ? tone(SNOW, 0.4) : up < 2 ? tone(CLIFF, 0.3) : md(x + (up > 5 ? 4 : 0), 9) === 0 || up >= 5 && up < 6 ? mix(CLIFF, '#3c3c88', 0.55) : up > 7.9 ? mix(CLIFF, '#3c3c88', 0.4) : hash(Math.floor((x + (up > 5 ? 4 : 0)) / 9), up > 5 ? 1 : 0, 27) < 0.4 ? tone(CLIFF, 0.1) : CLIFF;
    if (up < 11) return mix(ice(x, y), '#3c4ca0', 0.4); if (!side) return tone(SNOW, 0.2); return ice(x, y);
  }
  const st = Y > 7100 ? M.street(X, Y) + (fbm(x, y, 9, 19) - 0.5) * 22 : 130;
  if (st < 64 && sq > M.SQUARE[2]) { // the street: trodden down to the stones, with a dirty edge and what they shovelled off it
    if (st > 60) return SNOWLIT; if (st > 54) return tone(STREET, -0.34); const w = Math.abs(st - 32); return w < 9 && hash(x >> 1, y >> 1, 47) < 0.34 ? tone(STREET, -0.2) : fbm(x, y, 11, 29) > 0.74 ? snow(x, y, '#9aa6d8') : cob(x, y, st > 46 ? tone(STREET, -0.1) : STREET);
  }
  if (sq < M.SQUARE[2]) { const k = flag(x, y, PATH); return sq > M.SQUARE[2] - 7 ? tone(PATH, -0.3) : fbm(x, y, 11, 29) > 0.66 ? snow(x, y) : k; }
  if (where !== 'fields' && q < 0) {
    if (o < 0) { const n = fbm(x, y, 13, 30), a = PATHS[where] ?? PATH; return o > -5 ? tone(a, -0.22) : hash(x >> 1, y >> 1, 34) < 0.03 ? tone(a, -0.16) : n > 0.57 ? tone(a, 0.1) : n < 0.43 ? tone(a, -0.08) : a; }
    return GROUND[where](x, y, X, Y, c);
  }
  if (o < 0) {
    if (o > -5) return mix(snow(x, y), '#6468b4', 0.5);
    if (q >= 0 || Y < 7300) { const k = cob(x, y, COBBLE); return fbm(x, y, 11, 29) > 0.64 ? snow(x, y, '#9aa6d8') : k; }
    const n = fbm(x, y, 13, 30), e = Math.abs(M.offRoad(X, Y) + 15 + (fbm(x, y, 11, 40) - 0.5) * 22); return e < 3 ? tone(PATH, -0.24) : e < 6 ? tone(PATH, 0.16) : n > 0.57 ? tone(PATH, 0.1) : n < 0.43 ? tone(PATH, -0.1) : hash(x, y, 34) < 0.005 ? tone(PATH, 0.3) : PATH;
  }
  if (q >= 0) { const n = fbm(x, y, 26, 35) + (hash(x >> 1, y >> 1, 39) - 0.5) * 0.03, b = '#8f94cc'; return n > 0.55 ? marks(x, y, snow(x, y), 'snow') : n > 0.53 ? mix(SNOW, '#6468b4', 0.5) : marks(x, y, n < 0.4 ? tone(b, -0.1) : n > 0.48 ? lit(b, 0.12) : b, 'snow'); }
  const h = fbm(x + 90, y * 1.4, 30, 36) + (fbm(x, y, 120, 37) - 0.5) * 0.3 + (hash(x >> 1, y >> 1, 38) - 0.5) * 0.034 + (noise(x, y, 5, 38) - 0.5) * 0.07 - (c < 120 ? 0.14 : 0) - Math.max(0, 0.36 - Math.max(0, 3840 - X, X - 11620, Y - 7120, 860 - Y) / 1100);
  if (h > 0.635) return h < 0.644 ? mix(SNOW, '#5058a4', 0.75) : marks(x, y, heath(x, y), 'heath'); if (h > 0.626) return tone(SNOW, 0.42);
  return marks(x, y, snow(x, y), 'snow');
}

// ---- the castle's floors
const F = {
  flags: course({ h: 9, l: 17, k: 0.05, s: 51, joint: 0.18 }), slab: course({ h: 12, l: 24, k: 0.05, s: 52, joint: 0.22 }), plank: rows({ h: 6, k: 0.06, s: 53, l: 22 }), small: rows({ h: 4, k: 0.07, s: 54, l: 13 }),
};
const checker = (x, y, a, b, w, h, k = 0.05) => { const i = Math.floor(x / w), j = Math.floor(y / h), c = md(i + j, 2) ? a : b, u = md(x, w), v = md(y, h), t = (Math.floor(hash(i, j, 55) * 3) - 1) * k; return v === h - 1 || u === w - 1 ? tone(c, t - 0.2) : v === 0 || u === 0 ? tone(c, t + 0.1) : tone(c, t); };
const edge = (x, y, [a, b, c, d]) => Math.min(x - a, c - 1 - x, y - b, d - 1 - y); // dots to the edge of a box
const RUN = px([4360, 4176, 6500, 4400]), CARPET = px([7700, 1980, 7900, 3640]), RUG = px([5620, 3560, 6500, 3730]), MATS = [[9640, 1880, 11040, 2100, '#b0485c'], [9300, 3300, 9800, 3420, '#4c7a9c'], [10700, 2600, 11060, 2800, '#c8803c']].map(r => [...px(r.slice(0, 4)), r[4]]);
const GOLDEN = (x, y, n) => (md(x + y, 4) < 2 ? GOLD : tone(GOLD, n ? 0.3 : -0.2));
const POOL = M.POOLS.map((_, k) => px(M.poolRect(k)));
/** Snow gets in everywhere: it lies along the walls and in the corners of the big halls, and rime spreads from it. */
const drift = (x, y, c, room, k = 0) => { const e = edge(x, y, px(ROOMS[room])), n = fbm(x, y * 1.5, 23, 71) + (fbm(x, y, 6, 72) - 0.5) * 0.14 + Math.max(0, 14 - e) * 0.008 - (e > 40 ? 0.05 : 0) + k; return n > 0.66 ? snow(x, y) : n > 0.645 ? mix(SNOW, '#5a62b0', 0.55) : n > 0.58 ? mix(c, FROST, 0.3) : n > 0.555 ? mix(c, FROST, 0.14) : c; };
const FLOOR = {
  gate(x, y) { const n = fbm(x, y, 30, 56), c = F.flags(x, y, '#8284bc'); return drift(x, y, n < 0.4 ? tone(c, -0.1) : c, 'gate', 0.02); },
  kitchen(x, y) { const warm = Math.max(0, 1 - Math.hypot((x - 1300) / 1.7, y - 1218) / 100), c = checker(x, y, '#b87a64', '#a2645c', 15, 10); return warm > 0.62 ? mix(c, '#ffb858', 0.34) : warm > 0.36 ? mix(c, '#ffb858', 0.18) : fbm(x, y, 26, 57) < 0.36 ? tone(c, -0.12) : c; },
  yard(x, y) { const e = edge(x, y, px(ROOMS.yard)) + (fbm(x, y, 13, 58) - 0.5) * 22; return e < 4 ? marks(x, y, snow(x, y), 'snow') : e < 5 ? mix(SNOW, '#5a68b4', 0.6) : ice(x, y); },
  wash1(x, y) { return wash(x, y, '#aec6e6', '#98b4dc'); }, wash2(x, y) { return wash(x, y, '#b8bce8', '#a2a8dc'); },
  gallery(x, y) { const e = edge(x, y, RUN); if (e >= 0) return e === 0 || e === 4 ? tone('#7a2440', -0.3) : e < 4 ? GOLDEN(x, y, 0) : (md(x, 30) + Math.abs(y - 1072) * 1.0 | 0) % 30 < 2 ? tone('#a8344c', 0.2) : fbm(x, y, 12, 59) > 0.56 ? tone('#a8344c', 0.06) : '#a8344c'; const i = Math.floor(x / 12), t = md(i, 2) ? md(x + y, 6) : md(x - y, 6), c = '#553a74'; return md(x, 12) === 0 ? tone(c, -0.3) : t === 0 ? tone(c, -0.24) : t === 1 ? tone(c, 0.12) : hash(i, Math.floor((md(i, 2) ? x + y : x - y) / 6), 60) < 0.3 ? tone(c, -0.08) : c; },
  bells(x, y) {
    const Y = y * D, f = M.FLOORS.findIndex(q => Y >= q[0] && Y < q[1]);
    if (f < 0) { const k = M.FLOORS.findIndex((q, i) => i && Y >= q[1] && Y < M.FLOORS[i - 1][0]); if (k < 0) return '#241e50'; const j = y - M.FLOORS[k][1] / D; return j < 1 ? tone('#8492d4', 0.4) : j < 4 ? tone('#7484cc', j < 2 ? 0.2 : 0) : j < 5 ? '#2c2a66' : j > 31 ? mix(wallOf.bells(x, 35 - j), '#241e50', 0.45) : wallOf.bells(x, 35 - j); }
    const c = checker(x, y, ['#6470b8', '#5c74b4', '#6468b4', '#6c6cb8'][f], ['#5662ac', '#5068a8', '#585ca8', '#6060ac'][f], 18, 11, 0.04), a = Math.min(y - M.FLOORS[f][0] / D, M.FLOORS[f][1] / D - y); return a >= 4 && a < 6 ? GOLDEN(x, y, 0) : drift(x, y, c, 'bells', 0.01);
  },
  arms(x, y) { const i = Math.floor(x / 20), j = Math.floor(y / 14), u = md(x, 20), v = md(y, 14), c = md(i * 2 + j, 3) ? '#53598c' : '#4b4f82', t = (hash(i, j, 61) - 0.5) * 0.1; return drift(x, y, u === 0 || v === 13 ? tone(c, -0.34) : (u === 3 || u === 17) && (v === 2 || v === 10) ? tone(c, 0.4) : v === 0 ? tone(c, 0.14) : tone(c, Math.round(t * 20) / 20), 'arms', -0.01); },
  bed(x, y) { const e = edge(x, y, RUG); if (e >= 0) return e < 2 ? GOLDEN(x, y, 1) : e < 4 ? '#7a2c58' : md(x + (md(Math.floor(y / 5), 2) * 5), 10) < 2 && md(y, 5) < 2 ? '#f0b8c4' : '#a84470'; const n = fbm(x, y, 5, 62); return n > 0.6 ? '#9a72b4' : n < 0.4 ? '#7a589c' : '#8a64a8'; },
  throne(x, y) {
    const e = edge(x, y, CARPET); if (e >= 0) return e === 0 ? tone(RED, -0.5) : e < 4 ? (e === 2 ? tone(GOLD, 0.2) : GOLDEN(x, y, 0)) : md(x - 1925 + (md(Math.floor(y / 9), 2) * 7), 14) < 2 && md(y, 9) < 3 ? tone(GOLD, -0.1) : fbm(x, y, 14, 63) > 0.55 ? tone('#b0344c', 0.07) : '#b0344c';
    const w = 28, h = 20, u = md(x, w), v = md(y, h), a = md(Math.floor(x / w) + Math.floor(y / h), 2), c = a ? '#6a5cb0' : '#84a8e0', t = (hash(Math.floor(x / w), Math.floor(y / h), 64) - 0.5) * 0.12; if ((u < 2 || u === w - 1) && (v < 2 || v === h - 1)) return GOLD;
    return drift(x, y, u === 0 || v === 0 ? tone(c, 0.2) : u === w - 1 || v === h - 1 ? tone(c, -0.3) : !a && md(x + y * 2, 41) < 4 ? tone(c, 0.26) : tone(c, Math.round(t * 16) / 16), 'throne', y < 640 ? -0.05 : 0);
  },
  crawl(x, y) { return fbm(x, y, 9, 65) > 0.66 ? tone('#6a5080', 0.12) : F.plank(x, y, '#7a5458'); },
  staff(x, y) { for (const r of MATS) { const e = edge(x, y, r); if (e >= 0) return e === 0 ? tone(r[4], -0.4) : e < 3 ? (md(x, 4) < 2 ? tone(r[4], 0.4) : tone(r[4], -0.2)) : md(x + y, 8) === 0 || md(x - y, 8) === 0 ? tone(r[4], 0.2) : r[4]; } const c = F.small(x, y, '#9c6c58'), h = Math.hypot((x - 2720) / 1.6, y - 645); return h < 34 ? mix(c, '#ffb858', 0.22) : fbm(x, y, 28, 66) < 0.38 ? tone(c, -0.14) : c; },
};
function wash(x, y, a, b) {
  for (let k = 0; k < 3; k++) { const e = edge(x, y, POOL[k]); if (e < -3) continue; if (e < 0) return e === -3 ? tone('#7a86c4', -0.1) : e === -1 ? '#e8f4fc' : '#c8dcf4'; const top = y - POOL[k][1]; if (top < 5) return top === 4 ? '#3c4ca0' : md(x, 8) === 0 ? '#4a5cac' : '#5c74c0'; const c = ice(x, y, '#78b4dc'), i = md(x - POOL[k][0], 18), j = md(y - POOL[k][1], 18); return i === 0 || j === 0 ? tone(c, md(x + y, 3) ? 0.1 : 0.24) : c; }
  const c = checker(x, y, a, b, 10, 7, 0.03); return fbm(x, y, 16, 67) > 0.66 ? tone(c, 0.24) : c;
}

// ---- the back walls: j is how many dots above the floor
const WALLS = { gate: ['#6c7cc0', 7, 15], kitchen: ['#a4625c', 6, 12], yard: ['#7890d0', 8, 17], wash1: ['#8cacd8', 6, 10], wash2: ['#9098d4', 6, 10], gallery: ['#64407c', 0, 0], bells: ['#5060ac', 7, 16], arms: ['#565c98', 8, 18], bed: ['#a8688c', 0, 0], throne: ['#6654ac', 9, 20], crawl: ['#6c4a5c', 5, 14], staff: ['#a87458', 5, 16] };
const TEX = Object.fromEntries(Object.entries(WALLS).map(([k, [, h, l]], i) => [k, h ? course({ h, l, k: 0.06, s: 70 + i, frost: ['gate', 'yard', 'bells', 'throne'].includes(k) ? 0.4 : 0 }) : null]));
const wallOf = {};
for (const k in WALLS) wallOf[k] = (x, j) => {
  const c0 = WALLS[k][0], up = FACE - 1 - j; let c = c0;
  if (up === 0) return tone(c0, 0.5); if (up < 3) return tone(c0, 0.26); if (up === 3) return tone(c0, -0.5); if (up === 4) return tone(c0, -0.2);
  if (j === 0) return tone(c0, -0.56); if (j < 4) return k === 'gallery' ? (j === 3 ? GOLD : '#402454') : k === 'staff' ? tone('#6c4448', j === 3 ? 0.2 : 0) : tone(c0, j === 3 ? 0.06 : -0.22);
  if (k === 'gallery') { const u = md(x, 24); if (j === 11) return GOLD; if (j === 10) return '#402454'; return j < 10 ? (u === 0 || u === 21 || j === 9 || j === 5 ? tone(c0, -0.28) : u === 1 ? tone(c0, 0.2) : c0) : md(x, 12) === 0 ? tone(c0, -0.12) : md(x + (md(Math.floor(j / 6), 2) * 6), 12) === 6 && md(j, 6) === 2 ? tone(c0, 0.3) : c0; }
  if (k === 'bed') { if (j === 12) return GOLD; return j < 12 ? tone('#8a4c7c', md(x, 9) === 0 ? -0.2 : 0) : md(x, 14) < 5 ? tone(c0, 0.14) : md(x, 14) === 9 && md(j, 8) < 2 ? '#f4d0d0' : c0; }
  if (k === 'throne') { const u = md(x - 1950, 44); if (u < 5) return u === 0 ? tone(GOLD, 0.3) : u === 4 ? tone(GOLD, -0.4) : j === 8 || j === 26 ? tone(GOLD, -0.4) : GOLD; }
  if (k.startsWith('wash') && j > 12 && j < 16) return j === 13 ? tone('#d87c94', -0.2) : '#d87c94';
  c = TEX[k](x, 200 - j, c0); return j < 8 ? tone(c, -0.1) : c;
};
/** The great front wall, 70 dots high. */
const ft = course({ h: 9, l: 19, k: 0.06, s: 91, frost: 0.36 });
function front(x, y) {
  const X = x * D, j = CASTLE[3] / D - 1 - y, up = y - FACADE / D, u = md(x - 1058, 74), b = '#7a8cce', gap = Math.min(Math.abs(X - 7800), 999);
  if (up < 2) return up ? FROST : SNOWLIT; if (up < 6) return tone(b, up === 2 ? 0.1 : 0.2); if (up === 6) return tone(b, -0.5); if (up < 12) return md(x, 9) < 4 ? tone(b, up === 11 ? -0.3 : 0.06) : tone(b, -0.5);
  if (j < 2) return tone(SNOW, 0.3); if (j < 9) return j === 8 ? SNOWLIT : j === 7 ? tone(b, 0.24) : tone(ft(x, y, b), -0.16);
  if (u < 13 && gap > 420) return u === 0 ? tone(b, 0.34) : u === 12 ? tone(b, -0.46) : u > 8 ? tone(ft(x, y, b), -0.2) : tone(ft(x, y, b), 0.1); if (u === 13 || u === 14) return tone(ft(x, y, b), -0.26);
  if (j > 38 && j < 42) return j === 41 ? SNOWLIT : j === 40 ? tone(b, 0.2) : tone(b, -0.5);
  return ft(x, y, b);
}

// ---- putting the castle together, with only what is near this square looked at
const BOXES = [...Object.entries(ROOMS).map(([name, box]) => ({ name, box, room: true })), ...WAYS.map(w => ({ name: w[0], box: w[1], wall: w[2] === 'gate' && w[0] === 'front' ? 'gate' : w[2] === 'yard' ? 'yard' : w[2] === 'out' ? 'gate' : w[2] }))].map(b => ({ ...b, d: px(b.box) }));
const WAYFLOOR = { front: 'gate', gateyard: 'gate', gatekitchen: 'gate', kitchenyard: 'kitchen', yardwash: 'wash1', wash12: 'wash1', wash21: 'wash2', yardgallery: 'gallery', gallerybells: 'bells', bellsarms: 'arms', armsbed: 'arms', crawlstaff: 'crawl', staffthrone: 'staff', staffwash: 'staff', yardthrone: 'throne' };
let sqx = 1e9, sqy = 1e9, close = [];
function castle(x, y) {
  const a = x >> 6, b = y >> 6; if (a !== sqx || b !== sqy) { sqx = a; sqy = b; const x0 = a * 64, y0 = b * 64; close = BOXES.filter(({ d }) => d[0] - TOP - 2 < x0 + 64 && d[2] + TOP + 2 > x0 && d[1] - FACE - TOP - 2 < y0 + 64 && d[3] + TOP + 2 > y0); }
  let face = null, near = 1e9, cap = null;
  for (const q of close) {
    const [l, t, r, d] = q.d;
    if (x >= l && x < r) {
      if (y >= t && y < d) { let c = (q.room ? FLOOR[q.name] : FLOOR[WAYFLOOR[q.name]] === FLOOR.wash1 || FLOOR[WAYFLOOR[q.name]] === FLOOR.wash2 ? (u, v) => checker(u, v, '#aec6e6', '#98b4dc', 10, 7, 0.03) : FLOOR[WAYFLOOR[q.name]] === FLOOR.bells ? (u, v) => checker(u, v, '#6470b8', '#5662ac', 18, 11, 0.04) : FLOOR[WAYFLOOR[q.name]] === FLOOR.gallery ? (u, v) => F.plank(u, v, '#553a74') : FLOOR[WAYFLOOR[q.name]])(x, y); const s = y - t; if (s < 5 && !close.some(o => o !== q && x >= o.d[0] && x < o.d[2] && t - 1 >= o.d[1] && t - 1 < o.d[3])) c = mix(c, '#1e1848', s < 3 ? 0.42 : (x + y) % 2 ? 0.42 : 0.1); if (x - l < 2 && !close.some(o => o !== q && y >= o.d[1] && y < o.d[3] && l - 1 >= o.d[0] && l - 1 < o.d[2])) c = mix(c, '#1e1848', 0.3); return c; }
      if (y < t && y >= t - FACE && t - y < near) { near = t - y; face = q; }
    }
    if (x >= l - TOP && x < r + TOP && y >= t - FACE - TOP && y < d + TOP) cap = q;
  }
  if (y >= FACADE / D) return front(x, y);
  if (face) return wallOf[face.room ? face.name : face.wall](x, near - 1);
  const b0 = '#5a62ac'; if (cap) { const c = course({ h: 6, l: 9, k: 0.05, s: 95, joint: 0.2 })(x, y, b0); return fbm(x, y, 12, 96) > 0.6 ? FROST : c; }
  return '#2c2860';
}
export const ground = sheet((x, y) => (M.inside(CASTLE, x * D, y * D) ? castle(x, y) : land(x, y)), { keep: 900 });

// ---- the roofs
const Z = (b, w) => [b[0] - CAP, b[1] - WF - CAP, b[2] + CAP, b[3] + CAP];
/** The part of the roof that goes when you are in this room or doorway. */
export const ZONES = { ...Object.fromEntries(Object.entries(ROOMS).map(([k, b]) => [k, Z(b)])), ...Object.fromEntries(WAYS.map(w => [w[0], w[1][3] - w[1][1] > w[1][2] - w[1][0] ? [w[1][0] - CAP, w[1][1], w[1][2] + CAP, w[1][3]] : [w[1][0], w[1][1] - WF - CAP, w[1][2], w[1][3] + CAP]])) };
ZONES.crawl[3] = ZONES.throne[1]; ZONES.front = [7664, 6360, 7936, 6400];
const LOOK = { gate: ['#57509c', 2], kitchen: ['#7c4a78', 4], gallery: ['#5c4694', 2], bells: ['#46589c', 5], arms: ['#514c90', 3], bed: ['#8a5088', 2], throne: ['#64429c', 5], crawl: ['#4c4a90', 1], staff: ['#4e5aa0', 4], wash1: ['#4c6cac', 6], wash2: ['#5a64ac', 6] };
const RZ = Object.entries(LOOK).map(([k, [c, n]], i) => { const [a, b, r, d] = px(ZONES[k]).map(Math.round), m = [Math.min(...Object.keys(LOOK).map(() => a)), b, r, d]; return { k, c, n, box: m, t: tiles({ h: 6, w: 10, s: 40 + i, snow: 0.44 }), t2: tiles({ h: 4, w: 10, s: 60 + i, snow: 0.5 }) }; });
let rq = null;
function roofs(x, y) {
  const X = x * D, Y = y * D; if (!M.inside(CASTLE, X, Y) || Y >= FACADE || M.inside(ZONES.yard, X, Y)) return null;
  if (Y >= FACADE - 28) { const u = md(x, 17), j = y - (FACADE / D - 7); return u < 10 ? (j === 0 ? SNOWLIT : j === 1 ? FROST : u === 0 ? tone('#7a8cce', 0.3) : u === 9 ? tone('#7a8cce', -0.4) : tone('#7a8cce', j > 4 ? -0.06 : 0.06)) : j > 4 ? tone('#7a8cce', -0.3) : '#2c2860'; }
  if (!rq || x < rq.box[0] || x >= rq.box[2] || y < rq.box[1] || y >= rq.box[3]) rq = RZ.find(z => x >= z.box[0] && x < z.box[2] && y >= z.box[1] && y < z.box[3]) ?? null;
  if (!rq) { const c = course({ h: 6, l: 11, k: 0.05, s: 97, joint: 0.22 })(x, y, '#6a74bc'); return fbm(x, y, 13, 98) > 0.52 ? snow(x, y) : c; } // the walks between them
  const { c, n, box: [a, b, r, d] } = rq, h = Math.ceil((d - b) / n), v = md(y - b, h), i = Math.floor((y - b) / h), e = Math.min(x - a, r - 1 - x), N = Math.round(h * 0.26);
  if (e < 3) return e === 0 ? tone(c, -0.6) : e === 1 ? FROST : tone(c, -0.3); if (v === 0) return tone(c, -0.66);
  if (v < N) { const k = rq.t2(x, y, tone(c, -0.2)); return v < 4 ? tone(k, -0.24) : k; }
  if (v < N + 4) return v === N ? '#eef6ff' : v === N + 3 ? tone(SNOW, -0.3) : md(x, 23) === 0 ? tone(SNOW, -0.2) : FROST; // snow along the ridge
  if (v >= h - 5) return v === h - 5 ? tone(c, -0.5) : v === h - 1 ? '#231c50' : v === h - 2 ? tone(c, -0.5) : hash(x >> 2, i, 99) < 0.6 ? FROST : tone(c, 0.2);
  return rq.t(x, y, c);
}
export const roof = sheet(roofs, { keep: 600 });
/** Chimneys, dormers and skylights: [x, y, which], the same every time. */
export const ROOFTOPS = RZ.flatMap(({ n, box: [a, b, r, d] }, z) => { const h = Math.ceil((d - b) / n), out = []; for (let i = 0; i < n; i++) for (let x = a + 34; x < r - 30; x += 62 + Math.floor(hash(x, i, z) * 40)) { const k = hash(x, i, z + 7); if (k < 0.86) out.push([x * D, (b + i * h + Math.round(h * (0.5 + hash(x, i, z + 9) * 0.24))) * D, Math.floor(k / 0.86 * 5)]); } return out; });
export { INK };
