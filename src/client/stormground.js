// Stormloom's three islands: the ground you walk on and the torn rock under it. Grass laid flat by the wind in long
// swathes that overlap like combed hair, bare rock in low shelves, the edge of the island crumbling away in ledges;
// the marsh with its teal pools and boardwalks; the glass isle's dusk sand with sheets of lightning glass in it.
// 4 pixels a dot, painted in squares as you come to them (dots.js).

import { land, tone, mix, hash, fbm, noise, raw, get, rect, strip, pool } from './dots.js';
import * as S from '../sim/stormloom.js';

const N = 32; // dots in a square
const which = px => (px < 17400 ? S.MARSH : px < 22830 ? 0 : S.GLASS);
export const LAND = {
  grass: ['#547f50', '#64945a', '#7ba566'], rock: '#a49490', earth: '#a08a66',
  moss: ['#2f5a5a', '#3a6a62', '#517f68'], peat: '#4c4854', board: '#93806c',
  sand: ['#957c9c', '#a98ba0', '#bd9ca2'], pane: ['#7f9fc8', '#8a86c4', '#c08cb4', '#6fb4c0', '#d8a49c'],
};
const DARK = '#251a38', POND = ['#256f86', '#33899a', '#8fd4c8'], POOL = ['#17505f', '#22707a', '#74c4ac'];
const STRATA = [['#8c7684', '#76627c', '#a08078', '#6a5672', '#80687c', '#5c4a68'], ['#5c6a68', '#4c5864', '#6e6c5c', '#465062'], ['#a888a8', '#8a78a8', '#c49c9c', '#7a6c9c', '#94809c']]; // home, marsh, glass

// ---- the outline of the islands, in cells of two dots, a square of 16 by 16 at a time ----
const blocks = new Map(), A = N / 2, DEEP = 92;
/** One square: how far each cell is from the edge (in pixels, -1 is off the island), and, for the open air, how far below a lip it hangs. */
function block(ci, cj) {
  const key = ci * 100003 + cj; let b = blocks.get(key); if (b) return b;
  const edge = new Int16Array(A * A).fill(-1), i = which(ci * N * 4 + 64); let all = true, none = true;
  for (let v = 0; v < A; v++) for (let u = 0; u < A; u++) { const e = S.rim(i, (ci * A + u) * 8 + 4, (cj * A + v) * 8 + 4); if (e > 0) { edge[v * A + u] = Math.min(999, e); none = false; } else all = false; }
  blocks.set(key, b = { i, edge, all, none, drop: null }); if (blocks.size > 1400) blocks.delete(blocks.keys().next().value);
  return b;
}
function hang(ci, cj, b) {
  const drop = b.drop = new Int16Array(A * A), [ix, iy, rx] = S.ISLES[b.i];
  for (let u = 0; u < A; u++) {
    const x = (ci * A + u) * 8 + 4; let lip = null; // the last cell of solid ground above, if there is one near enough
    for (let q = 1, B = null; q <= DEEP && lip === null; q++) { const v = -q, w = ((v % A) + A) % A; if (!B || w === A - 1) { B = block(ci, cj + Math.floor(v / A)); if (B.none) { q += w; continue; } } if (B.edge[w * A + u] > 0) lip = v; }
    let deep = -1; for (let v = 0; v < A; v++) { if (b.edge[v * A + u] > 0) { lip = v; deep = -1; continue; } if (lip === null) continue; if (deep < 0) deep = 8 + (1 - Math.min(1, Math.abs(x - ix) / rx) ** 2) * ((cj * A + lip) * 8 > iy ? 74 : 26) * (0.35 + fbm(x / 8, 3, 9, 61) * 1.3) + hash(Math.floor(x / 24), 4, 62) * 9; if (v - lip <= Math.min(deep, DEEP)) drop[v * A + u] = v - lip; }
  }
}
let lastB = null, lastI = NaN, lastJ = NaN;
const cell = (x, y) => { const ci = Math.floor(x / N), cj = Math.floor(y / N); if (ci !== lastI || cj !== lastJ) { lastI = ci; lastJ = cj; lastB = block(ci, cj); } return ((y - cj * N) >> 1) * A + ((x - ci * N) >> 1); };
/** Pixels to the edge, below 0 is off the island. */
const edgeAt = (x, y) => { const k = cell(x, y); return lastB.edge[k]; };
const stoneAt = (x, y) => { const k = cell(x, y); if (lastB.edge[k] > 0) return true; if (!lastB.drop) hang(lastI, lastJ, lastB); return lastB.drop[k] > 0; };

// ---- the cliff: ledges of stone lying on one another, roots and grass hanging over the top ----
function cliff(x, y, q, i) {
  const st = STRATA[i === 0 ? 0 : i === S.MARSH ? 1 : 2], tuft = hash(x >> 1, i, 71), hang = 2 + Math.floor(tuft * tuft * 9 * (noise(x, i, 17, 72) > 0.4 ? 1.5 : 0.5));
  if (q <= hang) { const g = i === 0 ? LAND.grass : i === S.MARSH ? LAND.moss : null; if (g) { const c = g[hash(x >> 1, 9, 73) < 0.4 ? 0 : 1]; return q === hang ? tone(c, -0.4) : q === 1 ? tone(c, 0.16) : hash(x, q >> 1, 74) < 0.2 ? tone(c, -0.2) : c; } if (hash(x >> 1, 8, 73) < 0.45) return q === hang ? '#e8d4e4' : tone('#b8a4cc', q === 1 ? 0.4 : 0); }
  if (i !== S.GLASS) { const xx = x - Math.round(Math.sin(q * 0.19 + Math.floor(x / 15) * 1.9) * 1.5), r = hash(xx, 5, 77); if (r < 0.045 && q < 9 + r * 900) return r < 0.012 ? '#4a3848' : i === 0 ? '#a88870' : '#7c8464'; } // roots
  const lay0 = q + Math.floor(noise(x >> 2, 11, 9, 75) * 9), k = Math.floor(lay0 / 12), m = lay0 - k * 12, wide = 11 + (k * 5) % 9, bx = x + k * 23 + (hash(k, 2, 76) * 9 | 0), b = Math.floor(bx / wide), e = bx - b * wide, h = hash(b, k, 78), sunk = noise(x >> 2, k * 13, 7, 79) < 0.4;
  let c = st[(k + 60) % st.length]; c = h < 0.3 ? tone(c, -0.13) : h > 0.72 ? tone(c, 0.1) : c;
  if (sunk) c = tone(c, m < 3 ? -0.42 : -0.2); else if (m === 0) c = tone(c, 0.42); else if (m === 1) c = tone(c, 0.18); else if (m === 11) c = tone(c, -0.5); else if (m === 10) c = tone(c, -0.26);
  if (m > 1 && m < 10 && e === 0) c = tone(c, -0.3); else if (m > 1 && m < 9 && e === 1 && !sunk) c = tone(c, 0.1); else if (h > 0.6 && m === 6 && e > 2 && e < wide - 3) c = tone(c, -0.16);
  return mix(c, '#2a1a3a', Math.min(0.62, q / 230));
}

// ---- grass, laid over by the wind ----
/** The way the wind lies: across() counts the swathes, along() runs down the wind (to the right, and a little down). */
const across = (x, y) => y - x * 0.2 + (noise(x, y * 1.6, 88, 81) - 0.5) * 58, along = (x, y) => x + y * 0.2;
function grass(x, y) {
  const s = across(x, y), a = along(x, y); let k = Math.floor(s / 21); const u = s - k * 21, seen = noise(a, k * 37, 56, 82), show = seen > 0.36, t0 = Math.floor((a - u * 1.3) / 3), fringe = 2 + Math.floor(hash(t0, k, 83) * 6);
  let shade = 0, tip = false; if (show) { if (u < fringe) { k--; tip = u >= fringe - 1.4; } else if (u < fringe + 2) shade = -0.3; else if (u < fringe + 3.4 && hash(t0, k, 88) > 0.4) shade = -0.16; }
  const n = noise(a + hash(Math.floor(s / 3), 9, 89) * 34, k * 29, 104, 84) + (hash(k, 3, 85) - 0.5) * 0.3, c = LAND.grass[n < 0.37 ? 0 : n > 0.62 ? 2 : 1];
  if (tip) return tone(c, 0.24); if (shade) return tone(c, shade);
  // single locks, each a long stroke down the wind
  const r = Math.floor(s / 4), m = s - r * 4, q = a + hash(r, 1, 86) * 60, l = Math.floor(q / 19), e = q - l * 19, h = hash(l, r, 87);
  if (h < 0.42 && m >= 3 && e > 2 && e < 15) return tone(c, -0.14); if (h > 0.74 && m >= 1 && m < 2 && e > 3 && e < 14) return tone(c, 0.13); if (h > 0.9 && m >= 1 && m < 2 && e >= 14 && e < 17) return tone(c, 0.3);
  return h > 0.42 && h < 0.52 ? tone(c, -0.06) : c;
}
/** The top of a rock shelf: long flat tongues of stone, worn smooth down the wind. */
function stone(x, y, base) {
  const s = across(x, y) * 1.1 + 400, a = along(x, y), r = Math.floor(s / 9), m = s - r * 9, w = 34 + (r * 11) % 23, q = a + (r * 53) % 90, l = Math.floor(q / w), e = q - l * w, h = hash(l, r, 91), c = h < 0.3 ? tone(base, -0.09) : h > 0.7 ? tone(base, 0.09) : base;
  if ((m < 1 && e > w * 0.2) || (e < 1 && m > 2)) return tone(c, -0.24); if (m < 2 && e > w * 0.2) return tone(c, 0.14);
  return h > 0.6 && m > 4 && m < 5 && e > 8 && e < 18 ? tone(c, -0.12) : c;
}
function water(x, y, e, c) { // e: dots from the bank
  const w = fbm(x * 0.5, y * 1.5 - x * 0.16, 13, 47), s = y * 1 - x * 0.2, r = Math.floor(s / 5), q = x + hash(r, 2, 49) * 50, l = Math.floor(q / 17), h = hash(l, r, 48), k = q - l * 17;
  if (e < 1) return c[2]; if (e < 2) return tone(c[1], 0.24);
  const b = e < 9 ? c[1] : c[0]; return h < 0.17 && s - r * 5 < 1 && k < 4 + h * 50 ? tone(b, 0.34) : w > 0.6 ? tone(b, 0.09) : w < 0.38 ? tone(b, -0.12) : b;
}
/** The crust round a gas vent: terraces of mineral, ragged, one inside the other. */
function crust(px, py, x, y, v) {
  const dx = Math.abs(px - v.x) / 1.16, dy = Math.abs(py - v.y) * 1.36, d = (dx ** 2.6 + dy ** 2.6) ** (1 / 2.6) + (fbm(x, y, 9, 101) - 0.5) * 46; if (d > 168) return null;
  if (d < 40) return d < 26 ? '#33203e' : '#5a3a64'; const k = Math.floor((d - 40) / 32), m = (d - 40) - k * 32, c = ['#e2cfae', '#cfae94', '#b59aa0', '#98889a'][k], n = noise(x, y, 7, 102);
  if (m < 4.5) return tone(c, 0.36); if (m > 27) return tone(c, -0.42); if (m > 22) return tone(c, -0.18); return n > 0.7 ? tone(c, -0.1) : n < 0.24 ? tone(k === 0 ? '#c88a5c' : c, 0.06) : c;
}

let sq = null; // the square being painted
const MARG = 6;
function look(i, j) {
  const x0 = i * N, y0 = j * N, cx = x0 * 4 + 64, cy = y0 * 4 + 64, isle = which(cx), W = N / 2 + MARG, lv = new Int8Array(W * W);
  sq = { i, j, x0, y0, isle, W, lv, any: 0, path: false, pond: false, vent: null, boards: false };
  if (isle === S.GLASS) return;
  for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) { const px = (x0 + (a - 3) * 2) * 4 + 4, py = (y0 + (b - 4) * 2) * 4 + 4; sq.any |= lv[b * W + a] = isle === 0 ? S.shelf(px, py) : S.marshWet(px, py); }
  if (isle === 0) { sq.path = S.offPaths(cx, cy) < 190; sq.pond = Math.abs(cx - S.POND.x) < S.POND.rx * 1.2 + 80 && Math.abs(cy - S.POND.y) < S.POND.ry * 1.2 + 80; sq.vent = S.GEYSERS.find(v => Math.abs(cx - v.x) < 290 && Math.abs(cy - v.y) < 240); }
  else sq.boards = S.offBoards(cx, cy) < 170;
}
const lvl = (x, y) => sq.lv[(((y - sq.y0) >> 1) + 4) * sq.W + ((x - sq.x0) >> 1) + 3];

function home(x, y, px, py) {
  if (sq.vent) { const c = crust(px, py, x, y, sq.vent); if (c) return c; }
  if (sq.pond) { const p = S.pondAt(px, py); if (p < 0.92) {
    if (p < 0.74) return water(x, y, (0.74 - p) * 82, POND);
    const n = noise(x, y, 6, 103), m = (y * 2 + Math.floor(x / 7) * 3) % 5; return p < 0.76 ? '#6e5f68' : p > 0.89 ? tone(LAND.grass[0], -0.14) : n > 0.6 ? '#b3a18c' : m === 0 && hash(x >> 2, y, 104) > 0.4 ? '#8a7a7c' : '#a39184'; } }
  const L = sq.any ? lvl(x, y) : 0;
  if (sq.any) { // the front of a shelf, four dots high
    for (let q = 1; q <= 4; q++) { const h = lvl(x, y - q); if (h > L) { const b = Math.floor((x + h * 17) / (9 + h * 3)), e = (x + h * 17) % (9 + h * 3); return q === 4 ? tone('#5a4866', -0.3) : e === 0 ? '#54445e' : tone(q === 1 ? '#86708a' : '#6f5c78', hash(b, h, 92) < 0.4 ? -0.14 : 0.04); } }
    for (let q = 5; q <= 6; q++) if (lvl(x, y - q) > L) return L ? tone(stone(x, y, LAND.rock), -0.26) : tone(LAND.grass[0], -0.26);
  }
  if (L) {
    const base = tone(LAND.rock, (L - 1) * 0.09), hem = lvl(x, y + 2) < L || lvl(x, y + 1) < L; if (hem) return tone(base, 0.44);
    if (lvl(x - 2, y) < L || lvl(x, y - 2) < L) return tone(base, 0.26); if (lvl(x + 2, y) < L) return tone(base, -0.2);
    const g = noise(x - y * 0.3, y * 1.9, 24, 93) + (hash(x >> 1, y, 94) - 0.5) * 0.07; if (g > 0.8) return g < 0.825 ? tone(LAND.grass[0], -0.1) : grass(x, y); // grass that has crept up on to it
    return stone(x, y, base);
  }
  if (sq.path) { // worn by feet: earth in the middle, trampled grass beside it, and the wind laying long grass over both
    const s = across(x, y), a = along(x, y), r = Math.floor(s / 3), d = S.offPaths(px, py) / 4 + (fbm(x, y, 24, 95) - 0.5) * 15 + (noise(a, r * 7, 15, 98) - 0.5) * 11 + (noise(a, r * 5, 44, 99) > 0.68 ? 5 : 0);
    if (d < 5.4) { const l = Math.floor((a + r * 31) / 25), h = hash(l, r >> 1, 96), e = (a + (r >> 1) * 47) % 25, m = s - (r >> 1) * 6; return d > 4.2 && hash(r, l, 100) < 0.5 ? tone(LAND.earth, -0.24) : h < 0.13 && e > 3 && e < 12 && m > 1 ? tone(LAND.rock, m < 2 ? 0.3 : m > 4.4 ? -0.3 : 0.1) : hash(l, r, 97) < 0.3 && s - r * 3 >= 2 ? tone(LAND.earth, -0.12) : hash(l, r, 97) > 0.7 && s - r * 3 < 1 ? tone(LAND.earth, 0.12) : LAND.earth; }
    if (d < 9 && hash(r, Math.floor((a + r * 17) / 13), 106) < (d < 7 ? 0.6 : 0.3)) return s - r * 3 < 1 ? tone('#94985f', 0.12) : '#8a9460'; // trodden blades
  }  return grass(x, y);
}
/** Planks laid across the way you walk. Returns their colour, or null if there is no boardwalk here. */
function board(px, py) {
  let best = 99, s = 0, id = 0, low = false;
  for (const [n, w] of S.BOARDS.entries()) for (let i = 1; i < w.length; i++) { const [ax, ay] = w[i - 1], [bx, by] = w[i], vx = bx - ax, vy = by - ay, len = Math.hypot(vx, vy), t = ((px - ax) * vx + (py - ay) * vy) / len, u = Math.max(0, Math.min(len, t)), d = Math.hypot(px - ax - vx / len * u, py - ay - vy / len * u); if (d < best) { best = d; s = t; id = n * 31 + i; low = (px - ax) * vy - (py - ay) * vx < 0; } }
  if (best > 56) return null;
  const p = Math.floor(s / 17), m = s - p * 17, h = hash(p, id, 105), half = 36 + (h * 11 | 0); if (best > half) return best < half + 9 && low ? '#2a2c38' : best < half + 16 && low ? '#14404c' : null;
  if (h > 0.965) return m < 5 ? '#4a4048' : '#1c5560'; // one is missing
  const c = tone(LAND.board, h < 0.3 ? -0.14 : h > 0.7 ? 0.12 : 0); return m < 4.2 ? tone(c, -0.42) : m < 8.4 ? tone(c, 0.2) : best > half - 5 ? tone(c, -0.16) : Math.abs(best - 27) < 2.6 ? '#4a4048' : c;
}
function marsh(x, y, px, py) {
  if (sq.boards) { const c = board(px, py); if (c) return c; }
  const L = lvl(x, y);
  if (L) {
    for (let q = 1; q <= 3; q++) if (!lvl(x, y - q)) return q < 3 ? tone(LAND.peat, q === 1 ? -0.1 : -0.44) : '#123c4a'; // under the bank
    let e = 12; for (let q = 1; q <= 6; q++) if (!lvl(x + q, y) || !lvl(x - q, y) || !lvl(x, y + q)) { e = q - 1; break; } if (lvl(x, y - 4) === 0) e = 0;
    return water(x, y, L === 2 && e > 5 ? 12 : Math.min(e, 6), POOL);
  }
  if (lvl(x, y + 1) || lvl(x, y + 2)) return tone(LAND.moss[2], 0.2); if (lvl(x + 2, y) || lvl(x - 2, y)) return LAND.peat;
  // cushions of moss, thick in some places and gone in others
  const g = fbm(x, y * 1.4, 34, 111), r = Math.floor(y / 6), k = Math.floor((x + (r & 1) * 5 + hash(r, 3, 112) * 4) / 10), e = (x + (r & 1) * 5 + hash(r, 3, 112) * 4) - k * 10, m = y - r * 6, h = hash(k, r, 113), c = LAND.moss[g < 0.44 ? 0 : g > 0.6 ? 2 : 1];
  if (g > 0.52 && g < 0.7 && h > 0.25) return m >= 5 || (m >= 4 && (e < 1.5 || e > 8)) ? tone(c, -0.26) : m < 1 && e > 2 && e < 7 ? tone(c, 0.22) : h > 0.75 ? tone(c, 0.08) : c;
  const l = Math.floor((x + r * 17) / 21), q = (x + r * 17) - l * 21; return hash(l, r, 114) < 0.3 && m === 3 && q < 12 ? tone(c, -0.16) : hash(l, r, 114) > 0.84 && m === 1 && q < 8 ? tone(c, 0.18) : c;
}
/** Sheets of glass that lightning melted into the sand: [how far inside a pane (dots), which pane], or null on open sand. */
function pane(x, y) {
  const g = fbm(x, y * 1.35, 66, 121); if (g < 0.565) return null;
  const C = 25, i = Math.floor(x / C), j = Math.floor(y / 19); let a = 1e9, b = 1e9, id = 0;
  for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) { const d = Math.abs(x - (u + 0.15 + hash(u, v, 122) * 0.7) * C) + Math.abs(y - (v + 0.15 + hash(u, v, 123) * 0.7) * 19) * 1.3; if (d < a) { b = a; a = d; id = u * 71 + v * 13; } else if (d < b) b = d; }
  return [Math.min((b - a) / 1.7, (g - 0.565) * 260), id, g];
}
export const onPane = (px, py) => { const p = pane(Math.floor(px / 4), Math.floor(py / 4)); return !!p && p[0] > 1; };
function glass(x, y) {
  const p = pane(x, y), s = across(x, y), a = along(x, y);
  if (p) {
    const [d, id, g] = p; if (d < 1) return '#54466e'; const h = hash(id, 5, 124), n = noise(x + id, y, 30, 125), c = mix(LAND.pane[Math.floor(h * 5)], LAND.pane[Math.floor(n * 4.99)], 0.4); // each a little different, the colours of the evening
    const q = (x + y * 2 + id * 7) % 47, up = pane(x - 1, y - 1); if (d < 2) return !up || up[0] < 1 ? tone(c, 0.5) : tone(c, -0.26);
    return q < 3 && h > 0.4 ? tone(c, 0.3) : q > 5 && q < 7 && h > 0.4 ? tone(c, 0.18) : g < 0.585 ? tone(c, -0.12) : c;
  }
  const near = fbm(x, y * 1.35, 66, 121) > 0.545, k = Math.floor(s / 13), u = s - k * 13, n = noise(a + hash(Math.floor(s / 3), 9, 128) * 30, k * 23, 80, 126), c = LAND.sand[n < 0.36 ? 0 : n > 0.62 ? 2 : 1], w = noise(a, k * 11, 34, 127);
  if (near) return tone(LAND.sand[0], -0.2); if (w > 0.42) { if (u < 1) return tone(c, 0.24); if (u < 3 && w > 0.5) return tone(c, 0.1); if (u > 11) return tone(c, -0.16); } // ripples, long and low
  return c;
}
function colour(x, y) {
  const e = edgeAt(x, y); if (e < 0) { const k = cell(x, y); if (!lastB.drop) hang(lastI, lastJ, lastB); const q = lastB.drop[k], i = lastB.i; if (!q) return null; const c = Math.floor((q + hash(x >> 4, 1, 64) * 3) / 4); if (c) { const s = c * 3 + Math.floor(hash(c, 2, 65) * 5); if (!stoneAt(x - s, y) || !stoneAt(x + s, y)) return null; } return cliff(x, y, y - (((y >> 1) - q) * 2 + 1), i); } // (each ledge a little further in than the one over it)
  const i = Math.floor(x / N), j = Math.floor(y / N); if (!sq || sq.i !== i || sq.j !== j) look(i, j);
  const px = x * 4 + 2, py = y * 4 + 2;
  if (e < 130) { // the edge: the ground gives out, and a bare broken lip of stone sticks out of it
    const lip = STRATA[sq.isle === 0 ? 0 : sq.isle === S.MARSH ? 1 : 2][0];
    if (edgeAt(x, y + 1) < 0) return tone(lip, 0.62); if (edgeAt(x - 1, y) < 0 || edgeAt(x + 1, y) < 0 || edgeAt(x, y - 1) < 0) return tone(lip, -0.6); if (edgeAt(x, y + 2) < 0 || edgeAt(x, y - 2) < 0 || edgeAt(x - 2, y) < 0) return tone(lip, 0.46);
    const f = e - 26 - noise(along(x, y), across(x, y) * 2, 13, 131) * 50 - (hash(Math.floor(along(x, y) / 3), Math.floor(across(x, y) / 2), 132) - 0.5) * 16; if (f < 0) return f > -6 ? tone(lip, -0.34) : stone(x, y, tone(lip, 0.2));
  }
  return sq.isle === 0 ? home(x, y, px, py) : sq.isle === S.MARSH ? marsh(x, y, px, py) : glass(x, y);
}

// ---- small things on the ground, and the shadows of the tall ones ----
/** Long grass, every blade bent the same way. */
function tuft(x, y, w, h, c, seed, head) {
  for (let a = 0; a < w; a++) { const tall = 2 + Math.floor((0.45 + hash(x + a, y, 141) * 0.55) * h * (a < 2 || a > w - 3 ? 0.6 : 1)), t = tone(c, [-0.24, -0.05, 0.14, 0.24][Math.floor(hash(a, x + seed, 142) * 4)]); for (let b = 0; b < tall; b++) { const lean = Math.round(b * b / (h * 0.9) + b * 0.25); raw(x + a + lean, y - b, b >= tall - 1 ? tone(t, 0.34) : t); if (b >= tall - 2) raw(x + a + lean + 1, y - b, head && a % 3 === 0 ? head : t); } if (a < w - 1) raw(x + a, y + 1, tone(c, -0.44)); }
}
const WIDE = { sailG: 34, sail: 17, pine: 14, kite: 12, hook: 24, hookG: 50, ringG: 62, ring: 32, mesa: 52, mesaG: 92, mast: 12, chimG: 30, chim: 16, podG: 40, pod: 18, stilt: 34, fulgG: 34, fulg: 16, sheet: 32, spire: 20 };
function after(x0, y0, n) {
  const isle = which(x0 * 4 + 64), far = edgeAt(x0 + 16, y0 + 16); if (far < 0 && edgeAt(x0, y0) < 0 && edgeAt(x0 + 31, y0) < 0 && edgeAt(x0, y0 + 31) < 0 && edgeAt(x0 + 31, y0 + 31) < 0) return;
  for (let j = Math.floor(y0 / 17) - 1; j <= (y0 + n) / 17 + 1; j++) for (let i = Math.floor(x0 / 21) - 2; i <= (x0 + n) / 21; i++) {
    const x = i * 21 + Math.floor(hash(i, j, 143) * 17), y = j * 17 + Math.floor(hash(i, j, 144) * 13); if (x < x0 - 26 || y < y0 - 3 || x > x0 + n + 4 || y > y0 + n + 14) continue;
    const g = fbm(x, y * 1.3, 40, 145), k = hash(i, j, 146); if (k > (g > 0.56 ? 0.8 : 0.13)) continue; // in patches, with calm between
    const px = x * 4, py = y * 4; if (S.rim(isle, px + 20, py) < 70 || S.onBridge(px + 20, py)) continue;
    if (isle === 0) {
      if (S.offPaths(px + 16, py) < 56 || S.pondAt(px + 16, py) < 0.98 || S.GEYSERS.some(v => Math.hypot(v.x - px, v.y - py) < 200)) continue;
      if (S.shelf(px + 16, py) || S.shelf(px + 16, py - 26)) { if (k < 0.2 && S.shelf(px, py) === S.shelf(px + 44, py - 20)) for (const [a, b, w, h] of [[0, 0, 7, 4], [8, 2, 4, 3]]) { const c = tone(LAND.rock, 0.16); rect(x + a, y + b - h, w, h, c); rect(x + a, y + b - h, w - 1, 1, tone(c, 0.36)); rect(x + a + w - 1, y + b - h + 1, 1, h - 1, tone(c, -0.3)); rect(x + a, y + b, w + 1, 1, tone(LAND.rock, -0.46)); } continue; }
      const kind = noise(x, y, 60, 147); tuft(x, y, 7 + Math.floor(k * 14), 6 + Math.floor(hash(i, j, 148) * 6), LAND.grass[kind < 0.4 ? 0 : 2], i, kind > 0.56 ? '#efe0a4' : kind < 0.3 ? '#e79ab0' : null);
    } else if (isle === S.MARSH) {
      if (S.offBoards(px + 16, py) < 60) continue; const wet = S.marshWet(px + 16, py); if (S.marshWet(px + 40, py) !== wet || S.marshWet(px, py) !== wet) continue;
      if (wet) { if (k < 0.4) for (const [a, b, w] of [[0, 0, 9], [11, 3, 6], [5, 6, 5]]) { rect(x + a, y + b, w, 3, '#3a7a5c'); rect(x + a + 1, y + b - 1, w - 2, 1, '#5fa070'); rect(x + a + 1, y + b + 3, w - 1, 1, '#123c4a'); raw(x + a + (w >> 1), y + b + 2, '#123c4a'); raw(x + a + (w >> 1), y + b + 1, '#2a6450'); } else tuft(x, y, 9, 15, '#5d8a68', i, '#7a4e48'); }
      else tuft(x, y, 6 + Math.floor(k * 12), 5 + Math.floor(hash(i, j, 148) * 6), LAND.moss[1], i, k > 0.5 ? '#d8c890' : null);
    } else if (k < 0.34 && !pane(x, y) && !pane(x + 10, y)) { for (const [a, h] of [[0, 4], [3, 8], [6, 5], [9, 3]]) { for (let b = 0; b < h; b++) { raw(x + a + (b >> 2), y - b, b === h - 1 ? '#f4dce4' : '#8f86c0'); raw(x + a + 1 + (b >> 2), y - b, '#5e5290'); } rect(x + a, y + 1, 4, 1, '#6c587c'); } } // splinters of glass
  }
  for (const s of S.standsOf()) {
    const x = Math.round(s.x / 4), y = Math.round(s.y / 4), w = WIDE[s.k] ?? 10; if (x + w + 40 < x0 || x - w - 40 > x0 + n || y + 30 < y0 || y - 30 > y0 + n) continue;
    if (s.k === 'podG' || s.k === 'pod') pool(x + 2, y + 3, s.big ? 27 : 14, '#ffc060', 0.13);
    if (s.k === 'harp' || s.k === 'harpG' || s.k === 'archG') { const d = s.k === 'harp' ? 11 : s.k === 'harpG' ? 24 : 38, v = s.k === 'archG' ? 20 : 10; strip(x - d - (v >> 1) + 2, y - 1, v + 4); strip(x + d - (v >> 1) + 2, y - 1, v + 4); continue; }
    strip(x - (w >> 1) + 2, y - 1, w + 4); if (w > 22) { strip(x - (w >> 1) + 7, y + 2, w - 4, 0.24); }
  }
  for (const [bx, by] of S.BERRIES) strip(bx / 4 - 14, by / 4 - 1, 32);
}
const squares = land(colour, { n: N, keep: 460, after }), SIDE = N * 4, warm = new Set();
let spare = null;
/** The ground on the screen; and a square of it just off the screen, so that there is never much to paint at once. */
export function ground(ctx, cx, cy, w = 960, h = 640) {
  squares(ctx, cx, cy, w, h); if (w < 960) return;
  if (warm.size > 420) warm.clear();
  const i0 = Math.floor(cx / SIDE), i1 = Math.floor((cx + w) / SIDE), j0 = Math.floor(cy / SIDE), j1 = Math.floor((cy + h) / SIDE); let left = 1;
  for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) { const key = i * 100003 + j; if (i >= i0 && i <= i1 && j >= j0 && j <= j1) { warm.add(key); continue; } if (!left || warm.has(key)) continue; warm.add(key); left--; spare ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); squares(spare, i * SIDE, j * SIDE, 1, 1); }
}/** Is any of the ground on the screen? */
export const groundIn = (cx, cy) => S.ISLES.some(([x, y, rx, ry], i) => S.RIMMED(i) && x + rx * 1.26 > cx && x - rx * 1.26 < cx + 960 && y - ry * 1.27 < cy + 640 && y + ry * 1.27 + 1300 > cy);
