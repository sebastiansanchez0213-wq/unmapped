// The skin of Derma, seen from above: one healthy body everywhere, plain and flat. 6 pixels a dot, two or three tones of
// skin to a place, and a few marks: folds, freckles, goose bumps, stubble, scars. Drawing only.

import * as K from './dots.js';
import * as S from '../sim/derma.js';

const { land, raw, noise, fbm, hash } = K;
/** Dark to light; 5 is the plain skin of that place. (Everything that grows on the skin is painted out of these as well.) */
export const RAMP = [
  ['#6e4040', '#94584e', '#b67866', '#cb8f78', '#d99f85', '#e4ae93', '#ecbca2', '#f4cdb4', '#fbe2cc'], // fair
  ['#6a4642', '#8e6458', '#ae8472', '#c8a08a', '#d6b19b', '#e0beaa', '#e8cab8', '#f0d8c8', '#f8e8dc'], // scalp
  ['#6e4040', '#94584e', '#b67866', '#cb8f78', '#d89c82', '#e4ae93', '#ecbca2', '#f4cdb4', '#fbe2cc'], // the fingertip
  ['#6a4034', '#8a543c', '#a86c4c', '#bc8260', '#d69e7c', '#e0ad8a', '#e8bb99', '#f1ccac', '#fae0c6'], // freckled
  ['#6c4244', '#925c58', '#b47c72', '#cc9486', '#daa698', '#e4b4a4', '#ecc2b2', '#f4d2c4', '#fbe6da'], // goose bumps
  ['#6a343c', '#904e50', '#b06c66', '#c5827a', '#d3928a', '#dea097', '#e6afa4', '#f0c6b8', '#f9e0d2'], // scar country
  ['#6a4238', '#8c5c4a', '#ac7c62', '#c49478', '#d2a487', '#dcb195', '#e5bfa4', '#efd0b7', '#f8e3cf'], // creased
  ['#6e4444', '#925e58', '#b48070', '#cc9884', '#daa994', '#e4b6a2', '#ecc4b0', '#f4d4c2', '#fbe6d8'], // thin skin, veins under it
  ['#6e4a44', '#96705e', '#b8937c', '#d0ae94', '#dcbda2', '#e6cab0', '#eed7bf', '#f6e5d0', '#fcf2e2'], // nail
  ['#6e2e34', '#96484a', '#b8645c', '#cc7a6e', '#d6877a', '#de9486', '#e6a494', '#f0bca8', '#f9d8c6'], // flushed
  ['#5c4458', '#7a5c70', '#987886', '#ae8c94', '#bc9a9e', '#c8a8a8', '#d4b8b4', '#e4ccc4', '#f4e4da'], // 10 vein
  ['#6c4450', '#96646a', '#c08c88', '#d8aca2', '#e2bab0', '#eac6ba', '#f0d2c6', '#f8e4d8', '#fff6ec'], // 11 scar tissue
  ['#94605a', '#b07c70', '#c49284', '#d2a596', '#dcb4a6', '#e4c2b4', '#ecd2c6', '#f6e6dc', '#fffaf4'], // 12 sweat
  ['#1e1626', '#2c2230', '#3e3040', '#54424e', '#6a5660', '#7e6a70', '#948086', '#b0a0a0', '#cabcb8'], // 13 thread
  ['#4a2e28', '#5c3a30', '#6e483a', '#805646', '#9a705c', '#b48c78', '#c8a490', '#dcbca8', '#ecd2c0'], // 14 stubble
];
const D = 6, N = 44, SIDE = N * D, U = D / 4, WHORL = S.ODD[0], NAILS = S.NAIL; // (the long marks are measured in steps of 4 px: U of them to a dot)
const mod = (a, b) => a - Math.floor(a / b) * b;

let red = 800; // how far the flush round the valve reaches
export const swell = on => { const r = on ? 360 : 800; if (r === red) return; red = r; ground.forget(); };
/** Which skin is under a spot: nails only grow out of fair skin, they are no ground of their own. */
function skinAt(x, y) {
  const far = Math.hypot(x - S.VALVE.x, (y - S.VALVE.y) * 1.3);
  if (far < red + 220 && far + (noise(x / 4, y / 4, 60, 5) - 0.5) * 420 < red) return 9;
  const r = S.region(x, y); return r === NAILS ? S.FAIR : r;
}

// ---- long things that wander over the map: folds, veins and scars, as strings of [x, y, half width, how far along]
let lines = null;
const byTile = new Map();
function walk(kind, x, y, turn, len, w, bend, stay, seed) {
  const pts = []; let a = turn;
  for (let s = 0; s <= len; s += 10) {
    if (stay === S.SCAR && S.ODD.some(o => Math.abs(o.x - x * 4) < 380 && Math.abs(o.y - y * 4) < 190)) break; // (not through an oddity)
    if (stay >= 0 && s % 30 === 0 && s > 40 && S.region(x * 4, y * 4) !== stay) break;
    pts.push([x, y, w, s]); a += (hash(s, seed, 41) - 0.5) * bend; if (kind === 'fold') a = Math.max(-1.1, Math.min(1.1, a));
    x += Math.cos(a) * 10; y += Math.sin(a) * 10;
  }
  if (pts.length < 5) return;
  pts.forEach((p, i) => { const t = i / (pts.length - 1); p[2] = Math.max(0.6, w * Math.min(1, Math.sin(Math.PI * t) * (kind === 'fold' ? 1.25 : 2.2)) * (0.88 + 0.24 * hash(i, seed, 42))); });
  lines.push({ kind, pts, seed });
}
function lay() {
  lines = [];
  const spread = (px, seed, chance, f) => { for (let j = 0; j < S.MH / px; j++) for (let i = 0; i < S.MW / px; i++) if (hash(i, j, seed) < chance) { const x = (i + 0.1 + hash(i, j, seed + 1) * 0.8) * px, y = (j + 0.1 + hash(i, j, seed + 2) * 0.8) * px; f(x, y, S.region(x, y), hash(i, j, seed + 3), i * 131 + j * 17); } };
  spread(1050, 51, 0.55, (x, y, r, h, s) => { // folds; in creased skin two or three side by side, like a palm
    if ([S.WHORL, S.GOOSE, S.DRY].includes(r) || Math.hypot(x - S.NAVEL.x, y - S.NAVEL.y) < 700) return;
    walk('fold', x / 4, y / 4, (noise(x, y, 3000, 55) - 0.5) * 2.2 - 0.2, 100 + h * 150, 10 + h * 12, 0.5, -1, s);
  });
  spread(560, 57, 0.95, (x, y, r, h, s) => { if (r === S.DRY) for (let k = 0; k <= (h > 0.5 ? 1 : 0); k++) walk('fold', x / 4 + k * 16, y / 4 + k * 34, (hash(s, 1, 58) - 0.5) * 1.8, 90 + h * 130, 7 + h * 6, 0.6, S.DRY, s); });
  spread(780, 61, 0.85, (x, y, r, h, s) => { if (r === S.SCAR) walk(h < 0.7 ? 'sewn' : 'scar', x / 4, y / 4, (hash(s, 1, 62) - 0.5) * 2.4, 90 + h * 170, 5 + hash(s, 3, 62) * 5, 0.55, S.SCAR, s); });
  spread(1000, 71, 0.8, (x, y, r, h, s) => { if (r === S.VEIN || (r === S.FAIR && h < 0.14)) walk('vein', x / 4, y / 4, hash(s, 1, 72) * 6.28, 150 + h * 200, 4 + h * 4, 0.6, r, s); });
  const T = SIDE / 4;
  for (const l of lines) for (let i = 1; i < l.pts.length; i++) {
    const [ax, ay, aw] = l.pts[i - 1], [bx, by, bw] = l.pts[i], m = Math.max(aw, bw) * 1.7 + 12;
    for (let j = Math.floor((Math.min(ay, by) - m) / T); j <= Math.floor((Math.max(ay, by) + m) / T); j++) for (let k = Math.floor((Math.min(ax, bx) - m) / T); k <= Math.floor((Math.max(ax, bx) + m) / T); k++) { const key = k * 100003 + j; let list = byTile.get(key); if (!list) byTile.set(key, list = []); list.push(l, i); }
  }
}
const F = N * N, far = new Float32Array(F), nor = new Float32Array(F), along = new Float32Array(F), wide = new Float32Array(F), who = new Uint16Array(F), last = new Float32Array(F);
/** For every dot of a tile the nearest string of one sort: how far across (in half widths, + is the shaded side) and along. */
function trace(x0, y0, list, sort) {
  far.fill(9); let any = false;
  for (let q = 0; q < list.length; q += 2) {
    const l = list[q]; if (!sort.includes(l.kind)) continue; any = true;
    const a = l.pts[list[q + 1] - 1], b = l.pts[list[q + 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, len = Math.sqrt(L), m = Math.max(a[2], b[2]) * 1.7 + 12;
    let nx = -dy / len, ny = dx / len; if (nx * 0.5 + ny * 0.86 < 0) { nx = -nx; ny = -ny; }
    for (let y = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m) / U - y0)); y < Math.min(N, (Math.max(a[1], b[1]) + m) / U - y0); y++) for (let x = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m) / U - x0)); x < Math.min(N, (Math.max(a[0], b[0]) + m) / U - x0); x++) {
      const px = (x + x0 + 0.5) * U - a[0], py = (y + y0 + 0.5) * U - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / L)), w = a[2] + (b[2] - a[2]) * t, ex = px - dx * t, ey = py - dy * t, d = Math.hypot(ex, ey) / w, i = y * N + x;
      if (d < far[i]) { far[i] = d; nor[i] = d * (ex * nx + ey * ny < 0 ? -1 : 1); along[i] = a[3] + (b[3] - a[3]) * t; wide[i] = w; who[i] = l.seed & 65535; last[i] = l.pts[l.pts.length - 1][3]; }
    }
  }
  return any;
}
const level = new Int8Array(F), mat = new Uint8Array(F), dim = new Int8Array(F);

// ---- the marks each kind of skin has of its own
/** Goose bumps: three dots of light over two of shade, scattered in crowds. */
function domes(x, y) {
  const j = Math.floor(y / 7), sx = x + (j & 1) * 4, i = Math.floor(sx / 9); if (hash(i, j, 81) < 0.34 || noise(i * 9, j * 7, 46, 82) < 0.42) return 0;
  const u = mod(sx, 9) - Math.floor(hash(i, j, 83) * 3), v = mod(y, 7) - Math.floor(hash(i, j, 84) * 2); return v === 1 && u > 1 && u < 5 ? 2 : v === 2 && u > 0 && u < 6 ? 1 : v === 3 && u > 0 && u < 6 ? -1 : v === 4 && u > 1 && u < 6 ? -2 : 0;
}
/** The ridges of a fingertip, round and round. */
function ridges(x, y) {
  const dx = x - WHORL.x / D, dy = (y - WHORL.y / D) * 1.25, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), q = mod(r + (noise(x, y, 80, 97) - 0.5) * 40 * Math.min(1, r / 60) + a / (2 * Math.PI) * 9, 9);
  return q > 6.4 && hash(Math.floor(r / 9), Math.floor(a * r / 20), 98) > 0.05 ? -2 : 0;
}
/** Freckles: a few flat brown dots, in crowds. */
function freckles(x, y) {
  const i = Math.floor(x / 8), j = Math.floor(y / 7), h = hash(i, j, 101); if (h > 0.5 || noise(i * 8, j * 7, 70, 106) < 0.46) return 0;
  const u = mod(x, 8) - Math.floor(hash(i, j, 102) * 5), v = mod(y, 7) - Math.floor(hash(i, j, 103) * 4), w = h < 0.12 ? 4 : h < 0.3 ? 3 : 2; return u >= 0 && v >= 0 && u < w && v < w - 1 && !(w > 3 && u === 0 && v === 0) ? (w > 3 ? -2 : -3) : 0;
}
/** Stubble in short leaning strokes, thin where the hair is parted. */
function stubble(x, y, part) {
  if (part < 0.035) return false; const j = Math.floor(y / 5), sx = x + j * 3, i = Math.floor(sx / 6); if (hash(i, j, 91) > (part < 0.07 ? 0.25 : 0.6)) return false;
  const v = mod(y, 5), s = S.lean(x * D, y * D) < 0 ? -1 : 1; return v < 2 && mod(sx, 6) === 2 + Math.floor(hash(i, j, 92) * 2) + (v ? 0 : s);
}
/** A pore, now and then a small mole. */
const pore = (x, y) => { const i = Math.floor(x / 15), j = Math.floor(y / 12), h = hash(i, j, 111), u = mod(x, 15) - 2 - Math.floor(hash(i, j, 112) * 10), v = mod(y, 12) - 2 - Math.floor(hash(i, j, 113) * 8); return h < 0.03 ? (u >= 0 && u < 3 && v >= 0 && v < 2 ? -3 : 0) : h < 0.3 && u >= 0 && u < 2 && v === 0 ? -1 : 0; };

function tile(x0, y0) {
  if (!lines) lay();
  const list = byTile.get(x0 / N * 100003 + y0 / N) ?? [], px = x0 * D, py = y0 * D; let r = 0;
  const kinds = []; for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) kinds.push(skinAt(px + x * D + 6, py + y * D + 6));
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) {
    const gx = x0 + x, gy = y0 + y, p = fbm(gx, gy, 120, 21) + (noise(gx >> 1, gy >> 1, 3, 22) - 0.5) * 0.05; r = kinds[(y >> 1) * (N >> 1) + (x >> 1)];
    let l = 5 + (p > 0.61 ? 1 : p < 0.38 ? -1 : 0); mat[q] = r; // wide soft hollows and swells
    if (r === S.SCALP) { const part = Math.abs(noise(gx, gy, 90, 12) - 0.5); if (stubble(gx, gy, part)) { mat[q] = 14; l = 3; } else if (part < 0.035) l = 7; }
    else if (r === S.WHORL) l += ridges(gx, gy);
    else if (r === S.GOOSE) l += domes(gx, gy);
    else if (r === S.FRECKLED) l += freckles(gx, gy);
    else l += pore(gx, gy);
    level[q] = l;
  }
  if (list.length) strings(x0, y0, list);
  water(px, py);
  shadows(x0, y0, px, py);
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) { const l = level[q] + dim[q]; raw(x0 + x, y0 + y, RAMP[mat[q]][l < 0 ? 0 : l > 8 ? 8 : l]); }
}
function strings(x0, y0, list) {
  if (trace(x0, y0, list, ['fold'])) for (let q = 0; q < F; q++) if (far[q] < 1.3) { // a swell, a dark line, a shade under it
    const t = nor[q], d = t * wide[q]; if (mat[q] === 14) { mat[q] = S.SCALP; level[q] = 5; }
    if (d >= -0.8 && d < 0.8) level[q] = 2; else if (t > 0 && t < 0.42) level[q] = 4; else if (t < -0.12 && t > -0.62) level[q] = 7; else if (t < 0 && t > -1) level[q] = 6;
  }
  if (trace(x0, y0, list, ['vein'])) for (let q = 0; q < F; q++) if (far[q] < 9 && far[q] * wide[q] < Math.max(0.9, wide[q] * 0.7) && (mat[q] === S.VEIN || mat[q] === S.FAIR) && level[q] > 3) { mat[q] = 10; level[q] = 6; } // (it only shows through)
  if (trace(x0, y0, list, ['sewn', 'scar'])) for (let q = 0; q < F; q++) if (far[q] < 9 && mat[q] === S.SCAR) {
    const t = nor[q], w = wide[q], d = Math.abs(t) * w, s = along[q], m = mod(s, 21);
    if (d < w) { mat[q] = 11; level[q] = t < 0.1 ? 7 : 5; } else if (d < w + 1.5) level[q] = t > 0 ? 2 : 3;
    if (w < 3 || who[q] % 10 > 6 || s < 16 || s > last[q] - 16) continue; // black thread over it
    if (d < w + 6 && m < 2.4) { mat[q] = 13; level[q] = 2; }
  }
}
/** Sweat standing in the hollows of the skin: only a wet shine, with a pale rim. */
function water(px, py) {
  for (const p of S.poolsIn(px, py, px + SIDE, py + SIDE)) for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) {
    const X = px + x * D + 3, Y = py + y * D + 3, e = S.wet(p, X, Y); if (e > 1.2) continue;
    const up = (X - p.x) / p.rx * 0.5 + (Y - p.y) / p.ry * 0.86 < 0; if (mat[q] === 14) mat[q] = S.SCALP;
    if (e >= 1) { level[q] = up ? 3 : 7; continue; }
    const g = Math.floor(Y / D / 4), k = hash(g, Math.floor((X / D + g * 7) / 15), 113), s = mod(Math.floor(X / D) + g * 7, 15);
    mat[q] = 12; level[q] = e > 0.9 ? (up ? 1 : 8) : e > 0.62 ? 4 : 3; if (e < 0.8 && k > 0.72 && mod(Math.floor(Y / D), 4) === 0 && s < 3 + k * 5) level[q] = 8;
  }
}
const THIN = { bristle: [26, 2], hair: [58, 4], elder: [84, 7], tag: [40, 5], braid: [74, 8], nits: [60, 5], crag: [60, 6] };
/** What stands here throws a flat shadow to the lower right: a hair a long thin one, a giant a square-cut one. */
function shadows(x0, y0, px, py) {
  dim.fill(0);
  for (const t of S.things(px - 420, py - 420, px + 420, py + 330)) {
    if (t.kind === 'staple' || t.kind === 'arch') continue;
    const bx = t.x / D - x0, by = t.y / D - y0, [hw, hh] = S.KIND[t.kind], thin = THIN[t.kind];
    if (thin) { const L = thin[0] / U; for (let s = 0; s < L; s++) { const w = thin[1] / U * (1 - s / L) + 0.6, x = Math.floor(bx + s * 0.94), cy = by - 1 + s * 0.3 + (s / L) ** 2 * 5; if (x >= 0 && x < N) for (let y = Math.max(0, Math.floor(cy - w * 0.6)); y <= Math.min(N - 1, cy + w * 0.6); y++) dim[y * N + x] = -2; } }
    const rx = hw / D * 1.16, ry = hh / D * 1.25, cx = bx + hw / D * 0.2, cy = by - hh / D * 0.8;
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(N, cy + ry + 1); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(N, cx + rx + 1); x++) if (Math.abs((x - cx) / rx) ** 3 + Math.abs((y - cy) / ry) ** 3 + (hash(x0 + x, y0 + y, 115) - 0.5) * 0.3 < 1) dim[y * N + x] = -2;
  }
}
export const ground = land(() => null, { n: N, d: D, keep: 200, after: tile });
/** Paint one square beforehand round what you see, so that no step is slow. */
const spare = document.createElement('canvas').getContext('2d'), RING = [];
for (let i = -1; i <= 5; i++) RING.push([i, -1], [i, 4]);
for (let j = 0; j <= 3; j++) RING.push([-1, j], [5, j]);
let turn = 0;
export function ahead(cx, cy) { const [i, j] = RING[turn = (turn + 1) % RING.length]; ground(spare, (Math.floor(cx / SIDE) + i) * SIDE, (Math.floor(cy / SIDE) + j) * SIDE, 4, 4); }
