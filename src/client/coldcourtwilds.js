// The six parts of Coldcourt's land, each with its own ground and its own things standing on it: dark needles under black
// pines, blue ice with holes in it, warm rock with moss and coloured pools, black lake ice, wet shingle. (The snowfields
// round the village are in coldcourtground.js.) One dot is 4 px. Drawing only.

import * as M from '../sim/coldcourtmap.js';
import { D, tone, mix, hash, noise, fbm, dot, rect, line, poly, quad, lump, bar, stack, snowOn, sow, int, rnd, rough, SNOW, SNOWLIT, BONE } from './coldcourtkit.js';
import { pine, shade } from './coldcourtdots.js';

const md = (a, n) => ((a % n) + n) % n;

// ---- which part of the land a dot belongs to: asked once for every eight dots, and dot by dot only along a border
const near = new Map(), C = 8;
const corner = (i, j) => { const k = i * 100003 + j; let v = near.get(k); if (!v) { if (near.size > 60000) near.clear(); near.set(k, v = M.biome(i * C * D, j * C * D)); } return v; };
export function part(x, y) {
  const i = Math.floor(x / C), j = Math.floor(y / C), a = corner(i, j); if (a === corner(i + 1, j) && a === corner(i, j + 1) && a === corner(i + 1, j + 1)) return a;
  return M.biome(x * D + 2 + (hash(x >> 1, y >> 1, 101) - 0.5) * 74, y * D + 2 + (hash(x >> 1, y >> 1, 102) - 0.5) * 60);
}

/** Plates that fit together: [how far from a joint, which plate, which joint]. n: how big, in dots. */
function plates(x, y, n, s, flat = 1.4) {
  y *= flat; const i = Math.floor(x / n), j = Math.floor(y / n); let a = 1e9, b = 1e9, p = 0, q = 0;
  for (let v = j - 1; v < j + 2; v++) for (let u = i - 1; u < i + 2; u++) { const h = hash(u, v, s), d = (u + 0.1 + h * 0.8) * n - x, e = (v + 0.1 + hash(u, v, s + 1) * 0.8) * n - y, r = Math.sqrt(d * d + e * e); if (r < a) { b = a; q = p; a = r; p = h; } else if (r < b) { b = r; q = h; } }
  return [b - a, p, (p * 7.3 + q * 7.3) % 1];
}
// ---- the ground
const NEEDLE = '#1d3a44', BLUE = '#8fd3e6', ROCK = '#5d5054', MOSS = '#6d983e', DEEPICE = '#1a3a72', PEBBLE = '#565066';
/** Under the black pines: needles, roots, and a little old snow the light does not reach. */
function wood(x, y) {
  const n = fbm(x, y * 1.4, 26, 111), i = Math.floor(x / 5), j = Math.floor(y / 3), r = hash(i, j, 112), u = md(x, 5), v = md(y, 3); let c = n > 0.6 ? tone(NEEDLE, 0.07) : n < 0.4 ? tone(NEEDLE, -0.16) : NEEDLE;
  if (n > 0.665) return n < 0.676 ? '#3a5a80' : hash(x, y, 113) < 0.05 ? '#a4c0e4' : fbm(x, y * 2, 9, 114) > 0.52 ? '#7898ca' : '#6484ba'; // old snow
  if (r < 0.2 && (r < 0.1 ? u === v + 1 : u === 3 - v)) c = tone(c, r < 0.05 ? 0.2 : 0.1); else if (r > 0.9 && v === 1 && u < 4) c = tone(c, -0.24);
  if (r > 0.985 && u === 2 && v === 1) c = '#b06a4c'; return c;
}
/** On the glacier: blue ice that has flowed, in long bands, and the cracks in it. */
function glacier(x, y, X, Y) {
  const k = M.crevasse(X, Y);
  if (k > 0.12) { // a hole: its far side is lit, the bottom is not
    let up = 0; for (let q = 1; q < 11; q++) if (M.crevasse(X, Y - q * D) <= 0.12) { up = q; break; }
    if (up) { const w = md(x + Math.floor(hash(x >> 2, 1, 115) * 3), 6), c = up < 2 ? '#f0fcff' : up < 4 ? '#96e0f2' : up < 7 ? '#46a8dc' : '#2a6cc0'; return w === 0 ? tone(c, -0.24) : up > 8 && hash(x, y, 116) < 0.4 ? '#123c8c' : c; }
    return k > 0.62 ? '#071a50' : hash(x >> 1, y >> 1, 117) < 0.12 ? '#123c8c' : '#0c2a70';
  }
  if (k > 0) return '#e6fbff';
  const a = fbm(x, y, 70, 118), s = md(Math.floor(y + x * 0.35 + a * 46), 17), n = fbm(x, y * 1.6, 24, 119); let c = n > 0.57 ? mix(BLUE, '#e4fbff', 0.42) : n < 0.41 ? mix(BLUE, '#4a9cd0', 0.36) : BLUE;
  if (s === 0) c = mix(c, '#3c8cc8', 0.44); else if (s === 1) c = mix(c, '#f4ffff', 0.55); else if (s === 9 && n > 0.5) c = mix(c, '#f4ffff', 0.3);
  const [z, , e] = plates(x + (fbm(x, y, 9, 120) - 0.5) * 7, y, 74, 120); if (z < 1.3 && e < 0.45) c = '#4694cc';
  if (fbm(x, y * 2.2, 30, 121) > 0.66) return fbm(x, (y + 2) * 2.2, 30, 121) > 0.66 ? '#e8f6fc' : '#aadcec';
  return hash(x, y, 122) < 0.0016 ? '#ffffff' : c;
}
/** The hot springs: bare warm rock, green moss, and pools with coloured rims, terrace by terrace. */
function springs(x, y, X, Y) {
  const h = M.heat(X, Y, M.offRoad(X, Y)) + (fbm(x, y, 7, 123) - 0.5) * 0.09;
  if (h > 0) { const w = fbm(x, y * 1.6, 14, 124), c = h > 0.62 ? '#1c8ea8' : h > 0.26 ? '#30b4bc' : '#6adcc8'; return y % 4 === 0 && hash(Math.floor((x + y * 3) / 9), y, 125) < 0.2 ? '#d8fff0' : w > 0.58 ? tone(c, 0.12) : w < 0.4 ? tone(c, -0.1) : c; }
  if (h > -0.5) { const s = Math.min(4, Math.floor(-h / 0.1)), c = ['#f6ecd2', '#f0c468', '#e08c3c', '#a85834', '#7a4a3c'][s], e = -h / 0.1 - s; return e < 0.16 ? tone(c, 0.3) : e > 0.86 ? tone(c, -0.26) : hash(x, y, 126) < 0.08 ? tone(c, -0.12) : c; }
  const m = fbm(x, y, 38, 127) + (fbm(x, y, 8, 128) - 0.5) * 0.12, r = hash(x, y, 129), n = fbm(x, y * 1.5, 16, 130);
  if (m > 0.52) { const t = fbm(x, y, 6, 131), v = md(y + (hash(x >> 1, 1, 132) * 3 | 0), 4); let c = m < 0.535 ? tone(MOSS, -0.4) : t > 0.58 ? tone(MOSS, 0.2) : t < 0.42 ? tone(MOSS, -0.2) : MOSS; if (v === 0 && r < 0.4) c = tone(c, 0.16); if (r > 0.997) c = '#f4e48c'; return c; }
  const g = md(Math.floor(y + fbm(x, y, 44, 133) * 30), 11); let c = n > 0.57 ? tone(ROCK, 0.1) : n < 0.41 ? tone(ROCK, -0.16) : ROCK; if (g === 0) c = tone(c, -0.26); else if (g === 1) c = tone(c, 0.14);
  return r < 0.004 ? '#c07848' : c;
}
/** The frozen lake: black ice you can see down into, white cracks, and blown snow. */
export function lake(x, y, b) {
  if (b > 1.05) return tone(SNOW, 0.3); if (b > 1.0) return '#5a8cc8';
  const o = b > 0.86 ? 0 : 0.03, d = fbm(x, y * 2, 34, 134) - o; if (d > 0.625) return fbm(x, (y + 1) * 2, 34, 134) - o <= 0.625 ? '#6c8cc8' : d < 0.64 ? '#a8c0ea' : '#c6d8f4';
  const n = fbm(x, y * 1.4, 30, 135); let c = b > 0.9 ? mix(DEEPICE, '#5a8cc8', 0.45) : n > 0.58 ? tone(DEEPICE, 0.08) : n < 0.4 ? '#132c5c' : DEEPICE;
  const [k, , e] = plates(x + (fbm(x, y, 8, 137) - 0.5) * 9, y + (fbm(x, y, 8, 138) - 0.5) * 7, 66, 136); if (e < 0.62) { if (k < 1.1) return e < 0.2 ? '#84b4e8' : '#d4ecff'; if (k < 3 && e > 0.2) c = '#4a7cc0'; }
  const i = Math.floor(x / 9), j = Math.floor(y / 7), u = md(x, 9), v = md(y, 7), r = hash(i, j, 139); if (r < 0.14 && ((u === 2 && v === 2) || (u === 5 && v === 4) || (r < 0.06 && u > 3 && u < 6 && v > 0 && v < 3))) c = '#5c94d4'; // bubbles, caught
  return c;
}
/** The shore: wet shingle, black sand, foam. */
function shore(x, y, X, Y, c0) {
  if (c0 < 22) return hash(x >> 1, y, 140) < 0.5 ? '#eef8ff' : '#a8ccea';
  const s = fbm(x, y * 1.7, 40, 141); if (s > 0.55) { const n = fbm(x, y * 3, 20, 142), a = '#3c3850'; return hash(x, y, 143) < 0.01 ? '#8c88a8' : s < 0.56 ? tone(a, -0.3) : n > 0.56 ? tone(a, 0.1) : n < 0.42 ? tone(a, -0.12) : c0 < 74 ? tone(a, -0.18) : a; }
  const big = fbm(x, y, 60, 144) > 0.52, [g, r] = plates(x, y, big ? 9 : 5.5, big ? 148 : 145, 1.5); let c = r < 0.14 ? '#8c839c' : r < 0.34 ? tone(PEBBLE, 0.13) : r > 0.9 ? '#46707c' : r > 0.66 ? tone(PEBBLE, -0.17) : PEBBLE;
  if (g < 1.1) c = '#2c2840'; else if (plates(x, y - 1, big ? 9 : 5.5, big ? 148 : 145, 1.5)[0] < 1.1) c = tone(c, 0.2); if (c0 < 74) c = mix(c, '#22304c', 0.3);
  return fbm(x, y * 1.5, 30, 146) > 0.665 ? (hash(x, y, 147) < 0.1 ? SNOWLIT : '#b4c6ea') : c;
}
export const GROUND = { wood, glacier, springs, shore, lake: (x, y, X, Y) => lake(x, y, M.onBay(X, Y)) };
/** What a path is made of, where it goes. */
export const PATHS = { wood: '#5a7098', glacier: '#e4f4f8', springs: '#9a8a7e', shore: '#90889c', lake: '#c6d8f4' };

// ---- what stands on it
const BLACK = '#1c4648', BLACKER = '#1a3548', bark = (x, y, c) => (md(y, 5) === 0 ? tone(c, -0.34) : md(y + (x & 1), 5) === 1 ? tone(c, 0.18) : c);
const face = (k = 0.1) => (x, y, c) => (md(x * 2 + y, 13) === 0 ? tone(c, k) : fbm(x, y, 8, 151) < 0.4 ? tone(c, -k) : c);
function serac(x, b, w, h, s) { // a tower of ice with flat faces: light, middle, dark
  sow(s); shade(x - w * 0.5, w, b); const lean = (hash(s, 1, 2) - 0.5) * 8, t = b - h, c = '#6cb8e0', q = rnd() * 0.2;
  poly([[x - w * 0.5, b], [x - w * 0.42 + lean * 0.5, t + h * 0.4], [x - w * 0.24 + lean, t + 5], [x + w * 0.06 + lean, t], [x + w * 0.34 + lean, t + 8], [x + w * 0.44 + lean * 0.4, t + h * 0.5], [x + w * 0.5, b]], c, face(0.1), { edge: '#245a9c' });
  poly([[x - w * 0.42, b - 2], [x - w * 0.34 + lean * 0.5, t + h * 0.42], [x - w * 0.18 + lean, t + 7], [x + w * 0.02 + lean, t + 3], [x + (q - 0.14) * w * 0.6, b - h * 0.5], [x + (q - 0.24) * w * 0.6, b - 2]], '#c4eef8', face(0.14), { bare: true, light: 0.3, shade: 0.06 });
  poly([[x + w * 0.2, b - 1], [x + w * 0.16 + lean * 0.4, t + h * 0.6], [x + w * 0.3 + lean, t + 12], [x + w * 0.4 + lean * 0.4, t + h * 0.55], [x + w * 0.44, b - 1]], '#3c84c4', face(0.08), { bare: true, light: 0.06, shade: 0.2 });
  for (let i = 0; i < 4; i++) { const y = b - int(4, h - 10), a = x - w * 0.3 + int(0, 6); line(a, y, a + int(4, 9), y - int(1, 4), '#2f74b8'); } snowOn(x - w * 0.4 + lean, x + w * 0.4 + lean, t - 2, t + h * 0.36, 3, s);
}
function blade(x, b, h, d) { shade(x - 7, 14, b); poly([[x - 7, b], [x - 4 + d * 2, b - h * 0.5], [x + d * 9, b - h], [x + 4 + d * 5, b - h * 0.45], [x + 7, b]], '#8cd8ee', face(0.12), { edge: '#2a66a8' }); poly([[x - 5, b - 1], [x - 3 + d * 2, b - h * 0.5], [x + d * 9, b - h + 3], [x + d * 3, b - h * 0.4], [x - 1, b - 1]], '#e6fbff', null, { bare: true, light: 0.1, shade: 0.06 }); }
function basalt(x, b, s) { // columns that cooled, broken off at different heights, moss on top
  sow(s); shade(x - 18, 36, b);
  for (const back of [1, 0]) for (let i = 0; i < 6; i++) { if (back && i % 2) continue; const u = x - 19 + i * 7 + (back ? 3 : 0), h = 12 + Math.floor(hash(i, s + back, 152) * 20) + (back ? 10 : 0), c = tone('#584a5c', (hash(i, s, 153) - 0.5) * 0.24 - (back ? 0.16 : 0)); quad(u, b - h, 7, h - (back ? 3 : 0), c, (p, q, k) => (p < u + 2 ? tone(k, 0.16) : p > u + 5 ? tone(k, -0.26) : hash(p, q, 154) < 0.06 ? tone(k, -0.18) : k)); const g = hash(i, s, 155) < 0.6 ? MOSS : '#8a7880'; quad(u, b - h - 2, 7, 3, g, null, { edge: '#33283c' }); if (g === MOSS) for (let k = 0; k < 3; k++) dot(u + 1 + k * 2, b - h + 1 + int(0, 2), tone(MOSS, -0.2)); }
}
function geyser(x, b, s) { shade(x - 13, 26, b); const c = '#e8d8b8'; stack(x, b - 12, b, 5, 14, c, (p, q, k) => (md(b - q, 4) === 0 ? '#c07c44' : md(b - q, 4) === 3 ? tone(k, 0.2) : hash(p, q, 156) < 0.14 ? '#e4a458' : k), { h: 4, q: 2, p: 0.9, s, j: 1.6, edge: '#5c3830' }); rect(x - 3, b - 12, 7, 2, '#3c2430'); rect(x - 2, b - 12, 5, 1, '#48c4c0'); }
function cushion(x, b, s) { sow(s); for (const [d, w, h] of [[-6, 6, 5], [6, 7, 6], [0, 8, 8]]) lump(x + d, b - h * 0.5, w, h * 0.62, tone(MOSS, (hash(d, s, 157) - 0.4) * 0.3), (p, q, c) => (hash(p, q, 158) < 0.2 ? tone(c, 0.2) : hash(p, q, 158) > 0.82 ? tone(c, -0.2) : c), { k: 0.06, edge: '#2f4a28' }); for (let i = 0; i < 4; i++) { const u = x + int(-10, 10), v = b - int(5, 9); dot(u, v, '#f0e080'); dot(u, v + 1, tone(MOSS, -0.3)); } }
function stick(x, b, pts, w0, w1, c) { bar(pts.map(([a, d], i) => [x + a, b - d, w0 + (w1 - w0) * i / (pts.length - 1)]), c, bark); }
export const COUNTRY = {
  gloom: { n: 4, size: v => [[48, 84], [42, 92], [54, 78], [38, 74]][v], m: 5, p: (v, x, b) => { rough(0); pine(x, b, [{ w: 18, h: 74, n: 6, col: BLACK, s: 71, trunk: 13, snow: 0 }, { w: 15, h: 84, n: 7, col: BLACKER, s: 82, trunk: 15, snow: 1, lean: 0.4 }, { w: 21, h: 68, n: 5, col: '#20405a', s: 93, trunk: 12, snow: 1 }, { w: 13, h: 64, n: 5, col: '#173c3c', s: 104, trunk: 14, snow: 0, lean: -0.5 }][v]); } },
  dead: { n: 3, size: () => [52, 66], m: 5, p: (v, x, b) => { rough(0); shade(x - 7, 14, b); const c = ['#3c3048', '#342c44', '#443448'][v], f = v === 1 ? -1 : 1, S = (pts, a, e) => stick(x, b, pts.map(([p, q]) => [p * f, q]), a, e, c); S([[0, 0], [1, 18], [-2, 34], [2, 56 - v * 5]], 3.6, 1.2); S([[1, 20], [12, 28], [18, 40]], 1.9, 0.7); S([[-2, 34], [-12, 40], [-20, 38]], 1.6, 0.7); S([[0, 42], [9, 48], [12, 58]], 1.4, 0.6); if (v !== 2) S([[12, 28], [21, 28], [24, 22]], 1.2, 0.6); for (const [a, d] of [[-18, 38], [-13, 39], [17, 34], [8, 47]]) for (let j = 0; j < 4 + (a & 3); j++) dot(x + a * f, b - d + 2 + j, j % 2 ? '#5c7c74' : '#486860'); } },
  stump: { n: 2, size: () => [28, 24], m: 5, p: (v, x, b) => { rough(0); shade(x - 8, 16, b); stack(x, b - 10, b, 6, 9, '#4a3848', bark, { h: 3, q: 1, p: 1, s: v, j: 1 }); quad(x - 6, b - 12, 12, 4, '#a07c6c', (p, q, c) => (md(p - x, 4) === 0 ? tone(c, -0.24) : c)); if (v) { rect(x - 2, b - 17, 1, 5, '#8894b8'); quad(x - 5, b - 19, 7, 4, '#a8b8dc'); } } },
  cap: { n: 3, size: () => [22, 18], m: 3, p: (v, x, b) => { sow(v + 4); for (const [d, h, w] of [[-5, 6, 3], [5, 5, 3], [0, 11, 4]].slice(v === 1 ? 1 : 0)) { rect(x + d, b - h, 2, h, '#7c98b4'); quad(x + d - w + 1, b - h - 3, w * 2, 4, ['#58d8d0', '#70b8f0', '#8ce8b0'][v], (p, q, c) => (hash(p, q, 159) < 0.2 ? '#e8fff8' : c), { edge: '#1c5468' }); } } },
  serac: { n: 4, size: () => [52, 74], m: 5, p: (v, x, b) => { rough(0); serac(x, b, [32, 40, 28, 36][v], [52, 44, 62, 34][v], v * 7 + 3); if (v === 1 || v === 3) serac(x + (v === 1 ? 14 : -14), b, 17, 24, v * 5 + 2); } },
  blade: { n: 3, size: () => [36, 44], m: 5, p: (v, x, b) => { rough(0); blade(x, b, [36, 28, 40][v], [1, -1, 0.5][v]); if (v === 1) blade(x + 9, b, 17, 1); } },
  basalt: { n: 4, size: () => [48, 50], m: 5, p: (v, x, b) => { rough(0); basalt(x, b, v * 3 + 2); } },
  geyser: { n: 2, size: () => [34, 20], m: 4, p: (v, x, b) => { rough(0); geyser(x, b, v + 3); } },
  moss: { n: 4, size: () => [32, 16], m: 3, p: (v, x, b) => { rough(0); cushion(x, b, v + 2); } },
  reed: { n: 3, size: () => [26, 32], m: 3, p: (v, x, b) => { sow(v + 9); for (let i = 0; i < 9; i++) { const u = x - 9 + i * 2 + int(0, 1), h = int(10, 22), d = (hash(i, v, 160) - 0.5) * 6; line(u, b - 1, u + d, b - h, i % 3 ? '#a08860' : '#7c6850'); if (i % 3 === 0) { rect(u + d, b - h - 4, 2, 5, '#5c3c3c'); dot(u + d, b - h - 5, '#eef8ff'); } else dot(u + d, b - h, '#d8ecff'); } for (let k = -10; k < 11; k++) if (hash(k, v, 161) < 0.7) dot(x + k, b - 1, SNOWLIT); } },
  block: { n: 3, size: () => [44, 34], m: 5, p: (v, x, b) => { rough(0); shade(x - 13, 26, b); const f = v === 1 ? -1 : 1; poly([[x - 15 * f, b], [x - 9 * f, b - 17 - v * 3], [x + 11 * f, b - 22], [x + 15 * f, b - 5], [x + 8 * f, b]], '#5c94d0', face(0.12), { edge: '#1c3c7c' }); poly([[x - 9 * f, b - 17 - v * 3], [x + 11 * f, b - 22], [x + 14 * f, b - 18], [x - 5 * f, b - 12 - v * 3]], '#d4ecff', null, { bare: true, light: 0.2, shade: 0.04 }); } },
  boulder: { n: 3, size: () => [40, 32], m: 5, p: (v, x, b) => { rough(0); sow(v + 3); shade(x - 13, 26, b); lump(x, b - 9, [15, 12, 17][v], [10, 9, 12][v], ['#5c566c', '#4c5870', '#6a5c68'][v], (p, q, c) => (fbm(p, q, 6, 162) > 0.58 ? tone(c, 0.14) : fbm(p, q, 6, 162) < 0.4 ? tone(c, -0.16) : c), { k: 0.05, edge: '#201c30' }); snowOn(x - 15, x + 15, b - 24, b - 9, 2, v); line(x - 5, b - 9, x - 1, b - 3, tone('#5c566c', -0.4)); for (let k = 0; k < 5; k++) dot(x + 4 + k, b - 3 - (k >> 1), '#7c9c6c'); } },
  driftwood: { n: 3, size: () => [48, 20], m: 4, p: (v, x, b) => { rough(0); shade(x - 17, 34, b); const c = '#b8a898', t = (p, q, k) => (md(q + (p >> 3), 3) === 0 ? tone(k, -0.22) : hash(p >> 2, q, 163) < 0.14 ? tone(k, 0.16) : k); bar([[x - 18, b - 3, 2.6], [x, b - 5, 3.4], [x + 17, b - 4 - v, 2]], c, t); if (v !== 1) bar([[x + 4, b - 5, 1.6], [x + 9, b - 13, 1]], c, t); if (v !== 2) bar([[x - 8, b - 5, 1.4], [x - 13, b - 11, 0.8]], c, t); rect(x - 20, b - 5, 2, 4, '#7c6860'); } },
  rib: { n: 2, size: () => [60, 52], m: 5, p: (v, x, b) => { rough(0); for (const d of v ? [-14, 2, 16] : [-16, 0]) { shade(x + d - 3, 6, b); bar([[x + d, b - 1, 2.8], [x + d - 5, b - 18, 2.4], [x + d + 1, b - 34, 1.9], [x + d + 12, b - 44 + Math.abs(d) * 0.3, 1.1]], BONE, (p, q, c) => (md(q, 7) === 0 ? tone(c, -0.16) : c), { edge: '#5c4c5c' }); } } },
  kelp: { n: 3, size: () => [34, 12], m: 2, p: (v, x, b) => { sow(v + 6); for (let i = 0; i < 7; i++) { let u = x + int(-11, 9), w = b - int(0, 6); const c = ['#7c5838', '#5c6838', '#8c4838'][(i + v) % 3], L = int(6, 12), d = rnd() < 0.5 ? 1 : -1; for (let k = 0; k < L; k++) { u += d; w += Math.round(Math.sin(k * 0.9 + i) * 0.8); if (w > b) w = b; dot(u, w, k % 4 === 3 ? tone(c, 0.34) : c); dot(u, w + 1, tone(c, -0.42)); } } } },
};
