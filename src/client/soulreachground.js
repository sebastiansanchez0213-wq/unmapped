// Soulreach underfoot, laid into Osseon's sand by bonelandart.js: old flagstone streets that wander and break off, paths
// trodden along the doors, garden beds in the wide yards, and the stones of a wall that sank long ago. Nothing here
// blocks anyone; the houses do that. One dot is 4 px, and everything is counted in dots from the city's corner.

import { HOUSES } from '../sim/osseon.js';
import { hash, noise, fbm } from './dots.js';

const X0 = 8350, Y0 = 10400, CELL = 10, CW = 540, CH = 300;
/** Which cells of ten dots are city, row by row: how many rows alike, then where the city begins and ends in them. */
const RUNS = '16:|4:42-4i 4m-5a 5e-6e 6m-76|4:3i-7q 82-8i|4:3a-92|4:36-9q|4:2q-a6|4:2q-aq|4:2i-b6|4:2i-ba|4:22-bu|4:22-by|4:1y-ca|4:1y-cq|4:1y-cy|8:1y-d2|4:1u-da|4:1q-de|4:1q-di|4:1q-dm|k:1u-dq|4:1y-dy|4:1y-9y a2-e2|4:1y-9u ae-e2|4:1y-9u ai-e2|4:1y-9q ae-e6|4:2a-9q ae-e6|8:2a-9m ae-e6|4:26-9m ae-dy|4:22-9q aa-dy|4:22-9u a6-du|8:22-du|4:26-du|4:2a-du|4:2a-c6 ci-di|4:2a-bu cq-di|4:2a-bq cu-de|4:2a-bq cy-de|4:2a-bq|8:2a-bm|4:2a-2u 32-bi|4:36-7m 8a-be|4:3a-7m 8i-ba|4:3q-7i 8m-ai|4:46-7e|4:4e-7e|4:4i-6y|4:4m-6e|4:4u-5e|12:';
let town = null;
function outline() { // softened, so that the edge of the city bends instead of going in steps
  let a = new Float32Array(CW * CH), j = 0;
  for (const part of RUNS.split('|')) { const [n, row] = part.split(':'); for (let k = parseInt(n, 36); k > 0; k--, j++) for (const r of row.split(' ')) if (r) { const [p, q] = r.split('-').map(t => parseInt(t, 36)); a.fill(1, j * CW + p, j * CW + q); } }
  for (const step of [1, CW, 1, CW]) { const b = new Float32Array(a.length); for (let i = 4 * CW; i < a.length - 4 * CW; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += a[i + k * step]; b[i] = s / 9; } a = b; }
  return a;
}
/** 1 well inside the city, 0 outside, 0.5 on its edge. */
function within(u, v) {
  const x = u / CELL - 0.5, y = v / CELL - 0.5, i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i >= CW - 1 || j >= CH - 1) return 0;
  town ??= outline(); const f = x - i, g = y - j, k = j * CW + i;
  return (town[k] * (1 - f) + town[k + 1] * f) * (1 - g) + (town[k + CW] * (1 - f) + town[k + CW + 1] * f) * g;
}

// ---- the houses, by the square of ground they stand on
const yards = new Map(), at = (u, v) => Math.floor((u - 100) / 200) * 1000 + Math.floor((v - 100) / 200);
for (const [x, y, , w, h] of HOUSES) { const u = x / 4 - X0, v = y / 4 - Y0; if (u < 0 || v < 0 || u > CW * CELL || v > CH * CELL) continue; const k = at(u, v); if (!yards.has(k)) yards.set(k, { list: [], beds: null }); yards.get(k).list.push({ u, v, w: w / 8, h: h / 8 }); }
/** Garden beds beside a house that has a yard to itself: [middle, half breadth, half height]. */
function bedsOf(k, y) {
  if (y.beds) return y.beds; y.beds = []; if (y.list.length !== 1) return y.beds;
  const [t] = y.list, bu = Math.floor(k / 1000) * 200 + 200, bv = (((k % 1000) + 1000) % 1000) * 200 + 200;
  for (let n = 0; n < 7; n++) { const a = bu + (hash(k, n, 611) - 0.5) * 120, b = bv + (hash(k, n, 612) - 0.5) * 120, w = 15 + hash(k, n, 613) * 11, h = 7 + Math.floor(hash(k, n, 614) * 3) * 3.5;
    if (Math.abs(a - t.u) < t.w + w + 7 && b + h > t.v - t.h - 8 && b - h < t.v + t.h + 20) continue; if (y.beds.some(q => Math.abs(q[0] - a) < q[2] + w + 5 && Math.abs(q[1] - b) < q[3] + h + 5)) continue; y.beds.push([a, b, w, h]); if (y.beds.length > 2) break; }
  return y.beds;
}

// ---- the streets: they keep to the lanes the houses leave free, but wander in them
const lane = t => 100 + Math.round((t - 100) / 200) * 200, broad = c => ((c - 100) % 600 + 600) % 600 === 0;
let pave = 0, tread = 0;
function street(c, along, off, s) {
  const big = broad(c), d = Math.abs(off - (noise(along, c, 74, s) - 0.5) * (big ? 38 : 22)), lot = hash(Math.floor((along - 100) / 200), c, s + 5); // every stretch between two corners has its own fate
  if (big) { pave = Math.max(pave, 1.5 - d / 19); tread = Math.max(tread, 1.5 - d / 29); }
  else if (lot < 0.3) { pave = Math.max(pave, 1.5 - d / 10); tread = Math.max(tread, 1.5 - d / 15); }
  else if (lot < 0.8) tread = Math.max(tread, 1.5 - d / 10);
}
const square = (u, v) => Math.max((Math.abs(u - 2700) - 200) / 200, Math.abs(v - 1500) / 200) + (noise(u, v, 40, 620) - 0.5) * 0.05;
function strength(u, v) {
  pave = tread = 0; const a = lane(u), b = lane(v); street(a, v, u - a, 601); street(b, u, v - b, 602);
  const near = yards.get(at(u, v)); if (near) for (const t of near.list) { const side = Math.round((t.u - 100) / 200) * 200 + 100, l = Math.min(t.u - 9, side), r = Math.max(t.u + 9, side), e = u < l ? l - u : u > r ? u - r : 0, d = Math.hypot(e, v - t.v - t.h - 6 - (noise(u, t.v, 26, 619) - 0.5) * 9) / (Math.abs(u - t.u) < 14 ? 8 : 6); if (d < 1.5) tread = Math.max(tread, 1.5 - d); } // from the door to the nearest street
  const worn = fbm(u, v, 64, 603); if (worn > 0.56) pave -= (worn - 0.56) * 5; // here the sand has won
  if (square(u, v) < 1) pave = 1.6;
  const edge = (within(u, v) - 0.55) * 6; pave = Math.min(pave, edge + 0.4); tread = Math.min(tread, edge + 0.6);
}

// ---- the dots
const JOINT = '#271d1f', STONE = [['#40332f', '#4c3d37', '#5a4a41'], ['#463833', '#54443c', '#625147'], ['#3c3034', '#483a3d', '#56474a']], PALE = ['#6d5d4e', '#8a7863', '#a3917a'];
const TROD = ['#2f2422', '#3d302c', '#463732', '#51413a'], SOIL = ['#1c1416', '#271c1c'], LEAF = ['#2c6a68', '#4f9a92', '#8fd0c0'];
const kept = new Map();
/** Is this flagstone still there? Asked once for each. */
function there(key, u, v, big) { let s = kept.get(key); if (s !== undefined) return s; if (kept.size > 9000) kept.clear(); strength(u, v); s = big || pave + (hash(key, 1, 605) - 0.5) * 0.5 > 0.62; kept.set(key, s); return s; }
/** The dot at x, y of Osseon (in dots): `sand` as it would be, light: its place among the sand's tones, h: its grain. */
export function floorDot(x, y, sand, light, h) {
  const u = x - X0, v = y - Y0; if (u < 0 || v < 0 || u >= CW * CELL || v >= CH * CELL) return sand; const m = within(u, v) + (noise(u, v, 13, 606) - 0.5) * 0.07; if (m < 0.36) return sand;
  const q = square(u, v), big = q < 1, R = big ? 14 : 8, P = big ? 44 : 26, uu = u + (noise(u, v, 19, 607) - 0.5) * 4, vv = v + (noise(u, v, 23, 608) - 0.5) * 5;
  const r = Math.floor(vv / R), off = hash(r, big ? 2 : 1, 609) * P * 2, p = Math.floor((uu + off) / P), cut = Math.floor(P * (0.36 + hash(p, r, 610) * 0.28)), a = uu + off - p * P, two = a >= cut, i = Math.floor(two ? a - cut : a), j = Math.floor(vv - r * R), w = two ? P - cut : cut;
  const key = ((r * 2 + (two ? 1 : 0)) * 4096 + p) * 2 + (big ? 1 : 0), cu = p * P - off + (two ? cut : 0) + w / 2, cv = r * R + R / 2, ring = m < 0.5;
  if (ring ? hash(key, 3, 605) < 0.62 && within(cu, cv) > 0.4 && within(cu, cv) < 0.5 : there(key, cu, cv, big)) { // a flagstone, or one of the sunken wall's
    if (i <= 0 || j <= 0 || ((i === 1 || i >= w - 1) && (j === 1 || j === R - 1))) return JOINT;
    const f = hash(key, 7, 605), T = ring || (big && (q > 0.955 || (q > 0.8 && q < 0.84))) ? PALE : STONE[Math.floor(f * 3)]; if (hash(key, 5, 605) < 0.2 && noise(u, v, 6, 615) > 0.5) return sand; // half under
    if (f > 0.9 && Math.abs(i - w * 0.4 - (j - R / 2) * (f > 0.95 ? 1 : -0.7)) < 0.7) return JOINT; // cracked
    return T[j === 1 || i === 1 ? 2 : j >= R - 1 ? 0 : h > 0.95 ? 2 : h < 0.05 ? 0 : 1];
  }
  if (ring) return sand; const y0 = yards.get(at(u, v));
  if (y0) for (const [bu, bv, bw, bh] of bedsOf(at(u, v), y0)) { const s = Math.abs(u - bu) - bw - (hash(Math.floor(v / 2), bu, 616) - 0.5) * 3, t = Math.floor(v - bv + bh); if (s > 0 || t < 0 || t >= bh * 2) continue; const n = t % 7, c = Math.floor(u / 5), up = hash(c, Math.floor(t / 7) + bv, 617) > 0.2, o = ((u % 5) + 5) % 5; // rows of soul sprouts
    return up && ((n < 5 && o === 2) || (n === 1 && o === 1) || (n === 2 && o === 3) || (n === 3 && o === 1)) ? LEAF[n < 2 ? 2 : n < 4 ? 1 : 0] : up && n === 5 && o > 0 && o < 4 ? SOIL[0] : n === 6 ? TROD[1] : SOIL[h > 0.9 ? 0 : 1]; }
  strength(u, v); if (tread + (noise(u, v, 9, 618) - 0.5) * 0.3 + (h - 0.5) * 0.12 > 0.6) return TROD[Math.max(0, Math.min(3, light - (h > 0.5 && light === 3 ? 1 : 0)))];
  return sand;
}

/** What the M map shows at x, y of Osseon (world px): the wall's line, the square, a broad street or the ground; null outside the city. */
export function mapSoul(x, y) {
  const u = x / 4 - X0, v = y / 4 - Y0, m = u < 0 || v < 0 || u > CW * CELL || v > CH * CELL ? 0 : within(u, v), off = t => Math.abs(t - 100 - Math.round((t - 100) / 600) * 600); if (m < 0.42) return null;
  return m < 0.56 ? '#cdbb98' : square(u, v) < 1 ? '#a48c70' : Math.min(off(u), off(v)) < 30 ? '#8d735c' : '#4a3830';
}
