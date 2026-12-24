// Veldt's ground, a 4-pixel dot at a time: golden grass, four kinds of street, the stream and its banks. Drawing only.

import { land, tone, mix, hash, fbm, rect, dot, get, picture, quad, line, rnd } from './dots.js';
import { stone, brick, planks } from './veldthouses.js';
import { LANES, SQUARES, BRIDGES, DYE, SITE, PEN, bank, quarterAt } from '../sim/veldtmap.js';
import { wetNear } from '../sim/veldttown.js';
import { PATTERNS } from '../sim/veldtplan.js';

const { floor, round, abs, min, max, hypot, sin, PI } = Math;
const EARTH = '#b98350', GRASS = '#8c8a44', GOLD = '#b09a4c', STRAW = '#c4a462', FLAG = '#b6a898', COB = '#8d7b86', LOAM = '#8c7268', CLAY = '#b29a80';
const SEGS = LANES.flatMap(([q, w, ...p]) => { let u = 0; return p.slice(1).map((b, i) => { const a = p[i], n = hypot(b[0] - a[0], b[1] - a[1]), s = { q, w, ax: a[0], ay: a[1], dx: (b[0] - a[0]) / n, dy: (b[1] - a[1]) / n, n, u }; u += n; return s; }); });
const CELL = 160, cells = new Map();
/** What could matter in this patch: streams, lanes, squares, and the quarter (null in the grass, 0 where it changes). */
function patch(X, Y) {
  const i = floor(X / CELL), j = floor(Y / CELL), k = i * 1000 + j; let c = cells.get(k); if (c) return c; const mx = (i + 0.5) * CELL, my = (j + 0.5) * CELL, R = 170;
  const qs = [[0, 0], [-120, -120], [120, -120], [-120, 120], [120, 120], [0, -130], [0, 130], [-130, 0], [130, 0]].map(([a, b]) => quarterAt(mx + a, my + b));
  c = { wet: wetNear(mx, my) ?? null, lanes: SEGS.filter(s => { const t = max(0, min(s.n, (mx - s.ax) * s.dx + (my - s.ay) * s.dy)); return hypot(mx - s.ax - s.dx * t, my - s.ay - s.dy * t) < s.w + R; }), sq: SQUARES.filter(([, x, y, r]) => hypot(mx - x, my - y) < r + R + 40), q: qs.every(q => q === qs[0]) ? qs[0] : 0 };
  cells.set(k, c); return c;
}
const WET = [['#265f84', '#2c6c90', '#4089a4', '#4d9ab0'], ['#2a5a84', '#6a4a80', '#4a86a0', '#8a7aa0']];
const blob = (x, y, c, s = 20, k = 0.09) => { const n = fbm(x, y, 17, s); return n > 0.57 ? tone(c, k) : n < 0.43 ? tone(c, -k) : c; };
const STAIN = ['#c23c62', '#3f6aa8', '#dc9430', '#7a4a90', '#3f8a7a'];
function water(x, y, d, dye) { // d: dots in from the edge
  const w = fbm(x, y, 12, 47), P = WET[0]; let c = d > 5.5 ? (w > 0.55 ? P[1] : P[0]) : w > 0.55 ? P[3] : P[2]; const r = hash(x, y, 23);
  if (dye) { const t = fbm(x * 0.6, y, 15, 71); if (t > 0.6) c = mix(c, STAIN[floor(fbm(x, y, 60, 72) * 4.9)], d > 5.5 ? 0.42 : 0.5); }
  if (d < 1.3) return r < 0.6 ? '#b8e4d8' : '#78bcc4'; const s = hash(floor((x + y * 5) / 9), y, 48); return y % 6 === 0 && s < 0.24 && (x + y * 5) % 9 < 6 ? (d > 5.5 ? '#5aa4bc' : '#a8dcd8') : c;
}
function paved(q, x, y, u, v, half) { // a street's own stuff: u along it, v across it, in dots
  if (q === 'gate') {
    const n = floor(u / 5), h = min(half - 2, 8) + floor(hash(n, 4, 3) * 3) - 1, d = abs(v), out = hash(floor(n / 7), 9, 2) < 0.16 || hash(n, 9, 2) < 0.05;
    if (!out && d < h) { const m = ((floor(u) % 5) + 5) % 5, k = hash(n, 1, 7), col = '#a8764a'; let c = k < 0.3 ? tone(col, -0.12) : k > 0.78 ? tone(col, 0.12) : col; return m === 4 ? tone(col, -0.36) : m === 0 ? tone(c, 0.12) : d > h - 1.6 ? tone(c, -0.2) : m === 2 && abs(d - h + 3) < 0.7 ? tone(col, -0.4) : c; }
    return !out && d < h + 1.2 ? tone(EARTH, -0.34) : blob(x, y, '#c79460', 24, 0.07);
  }
  if (q === 'dye') { let c = stone(x, y, blob(x, y, FLAG, 9, 0.06)); const t = fbm(x, y, 11, 61); if (t > 0.66) c = mix(c, STAIN[floor(hash(floor(x / 40), floor(y / 30), 62) * 5)], 0.34); return c; }
  if (q === 'loom') { const k = round(v), P = PATTERNS[[0, 1, 4, 7][floor(u / 160) % 4 & 3]], w = P[0].length; if (abs(k) <= 4 && half > 8 && hash(floor(u / 40), 3, 9) > 0.16) { if (abs(k) === 4) return '#5c4a5e'; const p = P[k + 3][((floor(u) % w) + w) % w], z = hash(x, y, 5) < 0.06; return z ? '#8d7b86' : p === '1' ? '#d0a860' : p === '2' ? '#a8505a' : '#665268'; } return brick(x, y, blob(x, y, COB, 9, 0.07)); }
  if (q === 'wool') { const c = blob(x, y, STRAW, 24, 0.08), h = hash(floor((x + y * 3) / 5), y, 8); return h < 0.05 ? tone(c, 0.26) : h > 0.965 ? tone(c, -0.2) : c; }
  return blob(x, y, EARTH, 20, 0.09);
}
function colour(x, y) {
  const X = x * 4 + 2, Y = y * 4 + 2, C = patch(X, Y), r = hash(x, y, 23); let q = C.q; if (q === 0) q = quarterAt(X + (fbm(x, y, 18, 91) - 0.5) * 150, Y + (fbm(x, y, 18, 92) - 0.5) * 150);
  if (C.wet) {
    const d = bank(X, Y, C.wet) / 4 + (hash(x >> 1, y >> 1, 32) - 0.5) * 1.5, dye = Y > 3300 && Y < 9000 && X > 6300;
    if (d < 0) return water(x, y, -d, dye); if (q === 'dye' || (q === 'loom' && d < 7)) { if (d < 1) return '#4a3e4c'; if (d < 6) return stone(x, y, d < 2 ? '#d0c4b0' : '#a89c94'); if (d < 7) return '#5e505a'; }
    else { if (d < 1) return tone(EARTH, -0.5); if (d < 4.5) return r > 0.94 ? tone(EARTH, -0.12) : tone(EARTH, 0.3); if (d < 5.5) return tone(q ? EARTH : GRASS, -0.2); }
  }
  let best = 1e9, at = null, u = 0, v = 0; const fray = (fbm(x, y, 8, 3) - 0.5) * 30 + (hash(x >> 1, y >> 1, 6) - 0.5) * 6;
  for (const s of C.lanes) { const a = X - s.ax, b = Y - s.ay, t = a * s.dx + b * s.dy, T = max(0, min(s.n, t)), side = b * s.dx - a * s.dy, d = (t === T ? abs(side) : hypot(a - s.dx * T, b - s.dy * T)) - s.w; if (d < best) { best = d; at = s; u = (s.u + T) / 4; v = side / 4; } }
  let sq = null; for (const s of C.sq) { const d = max(abs(X - s[1]) * 0.8, abs(Y - s[2]) * 1.15) * 0.6 + hypot(X - s[1], (Y - s[2]) * 1.3) * 0.5 - s[3]; if (d + fray * 0.5 < 0 && d < best + 60) { sq = s; best = min(best, d); } }
  if (sq && sq[0] !== 'field') { const a = (X - sq[1]) / 4, b = (Y - sq[2]) / 4 * 1.3; if (sq[0] === 'loom' || sq[0] === 'dye') { const m = abs(a) + abs(b), n = floor(m / 6), on = m < sq[3] / 5.4 && n % 3 !== 2; if (on) { const c = sq[0] === 'loom' ? ['#c89c5c', '#6a5268', '#a8505a', '#665268'][(n * 2 + (floor((a - b + 400) / 6) % 2)) % 4] : ['#d0c4b0', '#6a90a0', '#c8b49a', '#b8788a'][(n * 2 + (floor((a - b + 400) / 6) % 2)) % 4]; return (floor(a + b + 600) % 6 === 0 || floor(a - b + 600) % 6 === 0) ? tone(c, -0.2) : blob(x, y, c, 9, 0.06); } } return sq[0] === 'gate' ? stone(x, y, blob(x, y, '#b8987a', 9, 0.06)) : paved(sq[0], x, y, 0, 99, 0); }
  if (at && best + fray < 0) { if (at.q === 'field' || best > -14 && at.q !== 'dye' && at.q !== 'loom') { if (at.q === 'field') return blob(x, y, '#c08c56', 20, 0.08); } return paved(at.q, x, y, u, v, at.w / 4); }
  if (at && best + fray < 5 && at.q !== 'field') return tone(q === 'dye' ? CLAY : q === 'loom' ? LOAM : EARTH, -0.22);
  const g = fbm(x + 50, y, 24, 37) + (hash(x >> 1, y, 38) - 0.5) * 0.05; let base;
  if (q === 'gate') base = g > 0.6 ? GRASS : EARTH; else if (q === 'wool') base = g > 0.52 ? '#94904a' : g < 0.34 ? EARTH : '#a89850'; else if (q === 'dye') base = g > 0.66 ? '#7f8c5a' : CLAY; else if (q === 'loom') base = g > 0.62 ? '#6f7650' : LOAM; else base = g > 0.6 ? GRASS : g < 0.33 ? EARTH : GOLD;
  const c = blob(x, y, base); return r < 0.0022 ? tone(base, 0.22) : r > 0.9978 ? tone(base, -0.22) : c;
}
const MARKS = [[[0, 0, -1], [1, 0, -1], [2, -1, -1], [1, -1, 1]], [[0, 0, -1], [0, -1, 1], [1, 1, -1]], [[0, 0, -1], [1, 0, -1], [2, 0, -1], [0, -1, 1], [1, -1, 1]], [[0, 0, 1], [1, 1, -1], [2, 1, -1]]];
/** Grass blades, pebbles and small dents, a few to a patch. */
function marks(x0, y0, n) {
  for (let j = floor(y0 / 14) - 1; j * 14 < y0 + n + 8; j++) for (let i = floor(x0 / 18) - 1; i * 18 < x0 + n; i++) {
    const x = i * 18 + floor(hash(i, j, 53) * 14), y = j * 14 + floor(hash(i, j, 54) * 10), X = x * 4, Y = y * 4; if (x > x0 + n || x + 10 < x0 || y - 8 > y0 + n || y + 4 < y0) continue; const C = patch(X, Y), q = C.q === 0 ? quarterAt(X, Y) : C.q; if (C.wet && bank(X, Y, C.wet) < 34) continue; const k = hash(i, j, 55), lane = C.lanes.some(s => { const a = X - s.ax, b = Y - s.ay, t = max(0, min(s.n, a * s.dx + b * s.dy)); return hypot(a - s.dx * t, b - s.dy * t) < s.w + 18; }) || C.sq.some(s => hypot(X - s[1], (Y - s[2]) * 1.3) < s[3] + 20);
    if (lane) { if ((q === 'gate' || !q) && k < 0.12) { rect(x, y, 3, 2, '#a08c80'); rect(x, y - 1, 2, 1, '#c8b4a4'); rect(x, y + 2, 4, 1, '#8a6040'); } continue; }
    if (k < (q === null ? 0.72 : q === 'wool' ? 0.6 : 0.32)) { const cs = q === 'loom' ? ['#9aa060', '#667044', '#4c4a38'] : ['#d8c872', '#9a9448', '#6c6234'], big = q === null && k < 0.3; for (const [a, h] of big ? [[0, 4], [2, 7], [4, 3], [6, 6], [8, 4]] : [[0, 3], [2, 5], [4, 2], [6, 4]]) { for (let p = 0; p < h; p++) dot(x + a, y - p, p === h - 1 ? cs[0] : cs[1]); dot(x + a + 1, y, cs[2]); } }
    else if (k < 0.8) { rect(x, y, 3, 2, '#a08c80'); rect(x, y - 1, 2, 1, '#c8b4a4'); rect(x, y + 2, 4, 1, '#6a5648'); } else for (const [a, b, s] of MARKS[floor(k * 40) % 4]) { const c = get(x + a, y + b); if (c) dot(x + a, y + b, tone(c, s < 0 ? -0.22 : 0.2)); }
  }
}
export const N = 32, SIDE = N * 4;
export const ground = land(colour, { n: N, keep: 460, after: marks });
const made = new Set(), nowhere = document.createElement('canvas').getContext('2d');
/** Paint a few squares just outside the window, so that none is missing when you get there. */
export function ahead(cx, cy, budget = 2) {
  const i0 = floor(cx / SIDE), j0 = floor(cy / SIDE); if (made.size > 420) made.clear();
  for (const r of [0, 1, 2]) for (let j = j0 - r; j <= j0 + 5 + r; j++) for (let i = i0 - r; i <= i0 + 8 + r; i++) if ((j === j0 - r || j === j0 + 5 + r || i === i0 - r || i === i0 + 8 + r || r === 0) && want(i, j) && r && --budget <= 0) return;
}const want = (i, j) => { const k = i * 1000 + j; if (made.has(k)) return false; made.add(k); ground(nowhere, i * SIDE + 1, j * SIDE + 1, 1, 1); return true; };

// ---- bridges: planks over the water, rope rails on both sides
const ROPE = '#d8bc88', WOOD = '#8a5a38';
export const BRIDGE = BRIDGES.map((b, k) => {
  const x0 = min(b.ax, b.bx), y0 = min(b.ay, b.by), W = round(abs(b.bx - b.ax) / 4), H = round(abs(b.by - b.ay) / 4), up = b.up, w = W + 30, h = H + 42;
  const deck = () => picture(`veldtbridge ${k}`, w, h, () => {
    const n = up ? H : W, A = [(b.ax - x0) / 4 + 15, (b.ay - y0) / 4 + 22], B = [(b.bx - x0) / 4 + 15, (b.by - y0) / 4 + 22]; const at = i => [A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n];
    for (let i = -3; i <= n + 3; i++) { const [x, y] = at(i).map(round), m = ((i % 5) + 5) % 5, z = hash(floor(i / 5), k, 3), c = z < 0.3 ? '#8a5c3a' : z > 0.7 ? '#b8845a' : '#a07048', H2 = 7 + floor(hash(floor(i / 5), 4, k) * 2); for (let j = -H2; j <= H2; j++) { const v = m === 4 ? tone(c, -0.45) : abs(j) === H2 ? tone(c, -0.6) : m === 0 ? tone(c, 0.2) : j > 4 ? tone(c, -0.2) : c; if (up) dot(x + j, y, v); else { dot(x, y + j, v); if (j === H2) { dot(x, y + j + 1, '#3a2424'); dot(x, y + j + 2, '#1c3a52'); } } } }
    const sides = up ? [-9, 9] : [-9]; for (const o of sides) for (let i = 0; i <= n; i++) { const [x, y] = at(i).map(round), X = up ? x + o : x, Y = up ? y : y + o, sag = round(sin(i / n * PI) * 3); rect(X, Y - 9 + sag, up ? 2 : 1, 1, i % 3 === 2 ? tone(ROPE, -0.4) : ROPE); dot(X, Y - 8 + sag, tone(ROPE, -0.66)); if (i % 9 === 4) quad(X - 1, Y - 9 + sag, 2, 9 - sag, WOOD, null, { rag: 0 }); }
    for (const i of [0, n]) for (const o of sides) { const [x, y] = at(i).map(round); quad(up ? x + o - 1 : x - 1, (up ? y : y + o) - 14, 4, 15, WOOD, null, { rag: 0 }); }
  });
  const rail = up ? null : () => picture(`veldtrail ${k}`, w, 40, () => { const n = W, sl = (b.by - b.ay) / 4 / n, y0b = b.by > b.ay ? 22 : 22 + abs(b.by - b.ay) / 4; for (let i = 0; i <= n; i++) { const x = 15 + i, y = round(y0b + sl * i) + 0, sag = round(sin(i / n * PI) * 3); dot(x, y - 9 + sag, i % 3 === 2 ? tone(ROPE, -0.4) : ROPE); dot(x, y - 8 + sag, tone(ROPE, -0.66)); if (i % 9 === 4) quad(x - 1, y - 9 + sag, 2, 9 - sag, WOOD, null, { rag: 0 }); } for (const i of [0, n]) quad(14 + i, round(y0b + sl * i) - 14, 4, 16, WOOD, null, { rag: 0 }); });
  return { ...b, x0, y0, w, h, deck, rail, left: floor((x0 - 60) / 4) * 4, top: floor((y0 - 88) / 4) * 4, foot: max(b.ay, b.by) + 36 };
});
