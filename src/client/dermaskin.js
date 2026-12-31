// The skin of Derma, seen from above: nine kinds of it, each in nine flat tones of its own. A dot is a level in one of
// those rows of tones; folds, veins, scars, domes and plates lift or lower the level, so everything is lit alike from the
// upper left. Drawing only.

import * as K from './dots.js';
import * as S from '../sim/derma.js';

const { land, raw, noise, fbm, hash } = K;
/** Dark to light; 5 is the plain skin of that place. */
export const RAMP = [
  ['#663a42', '#8a5250', '#aa6f62', '#c28872', '#cf977b', '#d8a386', '#dfae91', '#eac2a4', '#f6d9ba'], // fair
  ['#3f2b38', '#5e4048', '#7c5856', '#936d64', '#a07a6e', '#ab8677', '#b59182', '#c8a693', '#dcbfa8'], // scalp
  ['#663a42', '#8a5250', '#a86c60', '#bd826e', '#cb9378', '#d6a184', '#e0b093', '#ecc6a8', '#f7dcbe'], // whorl
  ['#3e2428', '#5e3830', '#7c4e3c', '#936047', '#a06c50', '#aa7658', '#b48263', '#c89a78', '#dcb692'], // freckled
  ['#544058', '#76596e', '#977686', '#b0909a', '#bd9ea4', '#c8aaae', '#d2b7b8', '#e2ccca', '#f2e2dc'], // goosebumps
  ['#5c2c40', '#803e4e', '#a45a62', '#ba7272', '#c67f7c', '#cf8b86', '#d69992', '#e6b9ae', '#f6dcce'], // scar country
  ['#4c3034', '#6e4a44', '#8e6c5c', '#a48672', '#b0947e', '#baa08a', '#c5ae98', '#d8c6b0', '#ece0cc'], // the dry quarter
  ['#3a3260', '#544a7c', '#746898', '#8d80aa', '#998db3', '#a499bb', '#b0a6c5', '#c6bed6', '#dfdae8'], // the thin blue place
  ['#4e4050', '#74626a', '#988684', '#b4a294', '#c3b19e', '#cfbea9', '#dacbb6', '#e8dcc8', '#f8f0de'], // nail
  ['#5a1f34', '#842f42', '#a64a50', '#bc6058', '#c76e62', '#d07a6b', '#d88a78', '#e8aa92', '#f6cdb2'], // swollen red
  ['#2c2c64', '#3c4482', '#4c5a9c', '#5a6cae', '#6478b8', '#6f84c2', '#7f95cc', '#9fb2dc', '#c6d4ee'], // 10 vein
  ['#6c4450', '#96646a', '#c08c88', '#d8aca2', '#e2bab0', '#eac6ba', '#f0d2c6', '#f8e4d8', '#fff6ec'], // 11 scar tissue
  ['#28505c', '#3a6c74', '#4e868a', '#62999a', '#6ea5a4', '#7ab0ac', '#8abcb6', '#b0d6cc', '#eafaec'], // 12 sweat
  ['#1e1626', '#2c2230', '#3e3040', '#54424e', '#6a5660', '#7e6a70', '#948086', '#b0a0a0', '#cabcb8'], // 13 thread
];
const N = 64, A = 13, B = 8.5, WHORL = S.ODD[0];

// ---- cells of the skin: the diamonds between its creases
const cells = new Map();
let red = 800; // how far the swelling round the valve reaches
export const swell = on => { const r = on ? 360 : 800; if (r === red) return; red = r; cells.clear(); ground.forget(); };
function cell(i, j) {
  const key = i * 100003 + j; let c = cells.get(key); if (c) return c;
  const x = (i + j + 1) / 2 * A * 4, y = (i - j) / 2 * B * 4, d = Math.hypot(x - S.VALVE.x, (y - S.VALVE.y) * 1.3) + (noise(x, y, 170, 5) - 0.5) * 420;
  const r = d < red ? 9 : S.region(x, y), p = fbm(x, y, 330, 21); // patches of a tone, cut along the creases
  c = { r, k: p > 0.6 ? 1 : p < 0.36 ? -1 : 0, h: hash(i, j, 3), calm: noise(x, y, 420, 12) };
  if (cells.size > 30000) cells.clear();
  cells.set(key, c); return c;
}

// ---- long things that wander over the map: folds, veins and scars, as strings of [x, y, half width, how far along] in dots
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
  if (pts.length < 5) return null;
  pts.forEach((p, i) => { const t = i / (pts.length - 1); p[2] = Math.max(0.6, w * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, kind === 'vein' ? 0.5 + t * 0.5 : t))) * (kind === 'fold' ? 1.25 : 2.2)) * (0.88 + 0.24 * hash(i, seed, 42))); });
  const l = { kind, pts, seed }; lines.push(l); return l;
}
function lay() {
  lines = [];
  const spread = (px, seed, chance, f) => { for (let j = 0; j < S.MH / px; j++) for (let i = 0; i < S.MW / px; i++) if (hash(i, j, seed) < chance) { const x = (i + 0.1 + hash(i, j, seed + 1) * 0.8) * px, y = (j + 0.1 + hash(i, j, seed + 2) * 0.8) * px; f(x, y, S.region(x, y), hash(i, j, seed + 3), i * 131 + j * 17); } };
  spread(1050, 51, 0.8, (x, y, r, h, s) => { // folds, one to three lying side by side
    if (![S.FAIR, S.SCALP, S.FRECKLED, S.VEIN, S.SCAR].includes(r) || Math.hypot(x - S.NAVEL.x, y - S.NAVEL.y) < 700) return;
    const a = (noise(x, y, 3000, 55) - 0.5) * 2.2, w = 12 + h * 17, many = r === S.SCAR || r === S.VEIN ? 1 : 1 + Math.floor(hash(s, 2, 56) * 3);
    for (let k = 0; k < many; k++) walk('fold', x / 4 - Math.sin(a) * k * w * 1.9 + k * 22, y / 4 + Math.cos(a) * k * w * 1.9, a - 0.2, (110 + h * 190) * (1 - k * 0.22), w * (1 - k * 0.16), 0.5, -1, s);
  });
  spread(780, 61, 0.85, (x, y, r, h, s) => { if (r === S.SCAR) walk(h < 0.7 ? 'sewn' : 'scar', x / 4, y / 4, (hash(s, 1, 62) - 0.5) * 2.4, 90 + h * 170, 5 + hash(s, 3, 62) * 5, 0.55, S.SCAR, s); });
  spread(1150, 71, 0.9, (x, y, r, h, s) => { // a vein, its branches and theirs
    if (r !== S.VEIN) return;
    const w = 9 + h * 7, t = walk('vein', x / 4, y / 4, hash(s, 1, 72) * 6.28, 330 + h * 200, w, 0.5, S.VEIN, s); if (!t) return;
    for (let k = 3; k < t.pts.length - 3; k += 5 + Math.floor(hash(k, s, 73) * 4)) {
      const [px, py] = t.pts[k], [qx, qy] = t.pts[k + 1], side = hash(k, s, 74) < 0.5 ? -1 : 1;
      const b = walk('vein', px, py, Math.atan2(qy - py, qx - px) + side * (0.6 + hash(k, s, 75) * 0.5), 90 + hash(k, s, 76) * 130, w * 0.5, 0.7, S.VEIN, s + k);
      if (b) for (const m of [3, 6, 9]) if (b.pts[m + 1]) { const [ax, ay] = b.pts[m], [cx, cy] = b.pts[m + 1]; walk('vein', ax, ay, Math.atan2(cy - ay, cx - ax) - side * 0.8, 40 + hash(m, s + k, 77) * 60, w * 0.24, 0.9, S.VEIN, s + k + m); }
    }
  });
  for (const l of lines) for (let i = 1; i < l.pts.length; i++) {
    const [ax, ay, aw] = l.pts[i - 1], [bx, by, bw] = l.pts[i], m = Math.max(aw, bw) * 1.7 + 8;
    for (let j = Math.floor((Math.min(ay, by) - m) / N); j <= Math.floor((Math.max(ay, by) + m) / N); j++) for (let k = Math.floor((Math.min(ax, bx) - m) / N); k <= Math.floor((Math.max(ax, bx) + m) / N); k++) { const key = k * 100003 + j; let list = byTile.get(key); if (!list) byTile.set(key, list = []); list.push(l, i); }
  }
}
const F = N * N, far = new Float32Array(F), nor = new Float32Array(F), along = new Float32Array(F), wide = new Float32Array(F), who = new Uint16Array(F), lit = new Float32Array(F), last = new Float32Array(F);
/** For every dot of a tile the nearest string of one sort: how far across (n / half width, + is the shaded side) and along. */
function trace(x0, y0, list, sort) {
  far.fill(9); let any = false;
  for (let q = 0; q < list.length; q += 2) {
    const l = list[q]; if (!sort.includes(l.kind)) continue;
    any = true;
    const a = l.pts[list[q + 1] - 1], b = l.pts[list[q + 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, len = Math.sqrt(L), m = Math.max(a[2], b[2]) * 1.7 + 8;
    let nx = -dy / len, ny = dx / len; const k = nx * 0.5 + ny * 0.86, sg = k < 0 ? -1 : 1; nx *= sg; ny *= sg;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - m - y0)); y < Math.min(N, Math.max(a[1], b[1]) + m - y0); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - m - x0)); x < Math.min(N, Math.max(a[0], b[0]) + m - x0); x++) {
      const px = x + x0 - a[0], py = y + y0 - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / L)), w = a[2] + (b[2] - a[2]) * t, ex = px - dx * t, ey = py - dy * t, d = Math.hypot(ex, ey) / w, i = y * N + x;
      if (d < far[i]) { far[i] = d; nor[i] = d * (ex * nx + ey * ny < 0 ? -1 : 1); along[i] = a[3] + (b[3] - a[3]) * t; wide[i] = w; who[i] = l.seed & 65535; lit[i] = Math.abs(k); last[i] = l.pts[l.pts.length - 1][3]; }
    }
  }
  return any;
}
const level = new Int8Array(F), mat = new Uint8Array(F), dim = new Int8Array(F);

// ---- the marks each kind of skin has of its own: each gives a level to add
const mod = (a, b) => a - Math.floor(a / b) * b;
/** Low domes in staggered rows, cut square. */
function domes(x, y) {
  const j = Math.floor(y / 13), sx = x + (j & 1) * 9, i = Math.floor(sx / 18), h = hash(i, j, 81); if (h < 0.26 || noise(i * 18, j * 13, 70, 82) < 0.4) return 0;
  const r = 0.62 + h * 0.4, u = (mod(sx, 18) - 9) / 8 / r, v = (mod(y, 13) - 6) / 5.4 / r, d = Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6; if (d > 1) return u > 0 && v > -0.2 && d < 1.9 ? -1 : 0;
  const l = u * 0.5 + v * 0.86; return l < -0.55 ? 2 : l < -0.1 ? 1 : l < 0.45 ? 0 : -1;
}
/** Dry skin in plates that curl up at the edge, with raw skin deep in the cracks. */
function plates(x, y) {
  const W = 25, H = 18, wx = x + (noise(x, y, 11, 84) - 0.5) * 7, wy = y + (noise(x, y, 11, 85) - 0.5) * 6, ci = Math.floor(wx / W), cj = Math.floor(wy / H); let a = 1e9, b = 1e9, dx = 0, dy = 0, k = 0;
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const px = (i + 0.15 + 0.7 * hash(i, j, 86)) * W, py = (j + 0.15 + 0.7 * hash(i, j, 87)) * H, ex = wx - px, ey = (wy - py) * 1.3, d = Math.max(Math.abs(ex), Math.abs(ey)) * 0.6 + Math.hypot(ex, ey) * 0.4; if (d < a) { b = a; a = d; dx = ex; dy = ey; k = hash(i, j, 88); } else if (d < b) b = d; }
  const e = b - a, up = dx * 0.5 + dy * 0.86 < 0; if (e < 1.5) return -9; if (e < 3) return up ? 2 : -3; if (e < 4.4) return up ? 1 : -2;
  const step = e > 7.4 && e < 8.6 && k > 0.4 ? (up ? 1 : -1) : 0; return (k < 0.24 ? -1 : k > 0.76 ? 1 : 0) + step;
}
/** Great plates of horn that lie over one another like shingle, ridged lengthways, pale at the root. */
function horn(x, y) {
  const wy = y + (noise(x, y, 90, 91) - 0.5) * 26, j = Math.floor(wy / 40), wx = x + hash(j, 1, 92) * 54 + (noise(x, y, 60, 93) - 0.5) * 8, i = Math.floor(wx / 54), u = mod(wx, 54) / 54, v = mod(wy, 40), h = hash(i, j, 94), end = 40 - 9 * Math.abs(u * 2 - 1) ** 3.4;
  if (v > end) { const g = v - end; return g < 1.6 ? -5 : g < 5 ? -3 : -2; } // its free edge, and the shadow under it
  if (v < 3) return -2;
  const edge = Math.min(u, 1 - u) * 54; if (edge < 1.3) return u < 0.5 ? 1 : -4; if (edge < 3 && u > 0.5) return -2;
  if (v > end - 2) return 2;
  if (v < 11 - 6 * Math.abs(u * 2 - 1) ** 2) return 2; // the pale moon at its root
  const rib = Math.floor(u * 54 / 5), q = mod(u * 54, 5), t = hash(rib + i * 13, j, 95);
  return (q < 1 ? -1 : q < 2 && t > 0.4 ? 1 : 0) + (h < 0.22 ? -1 : h > 0.8 ? 1 : 0) + (u < 0.28 ? 1 : u > 0.8 ? -1 : 0);
}
/** The ridges of a finger, running down to a point, with their pores. */
function ridges(x, y) {
  const dx = x - WHORL.x / 4, dy = (y - WHORL.y / 4) * 1.25, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) + (noise(x, y, 120, 97) - 0.5) * 60 * Math.min(1, Math.hypot(dx, dy) / 90) + a / (2 * Math.PI) * 13, q = mod(r, 13), ring = Math.floor(r / 13);
  const up = dx * 0.5 + dy * 0.86 < 0; if (hash(ring, Math.floor(a * r / 24), 98) < 0.035) return -1; // a ridge breaks off
  if (q > 10.4) return -3; if (q > 9) return up ? -2 : -1; if (q < 2) return up ? 1 : -2; if (q < 4) return up ? 2 : -1;
  return q > 5 && q < 7.2 && mod(a * r + ring * 7, 21) < 2.2 ? -2 : 0;
}
/** Freckles: flat brown islands with ragged coasts, in crowds. */
function freckles(x, y) {
  let out = 0;
  for (const [s, seed, big] of [[46, 101, 15], [27, 105, 7]]) {
    const wx = x + (noise(x, y, 7, 103) - 0.5) * 7, wy = y + (noise(x, y, 7, 104) - 0.5) * 6, i = Math.floor(wx / s), j = Math.floor(wy / s), h = hash(i, j, seed); if (h > 0.62 || noise(i * s, j * s, 130, 106) < 0.44) continue;
    const r = big * (0.45 + h * 0.9), px = (i + 0.3 + 0.4 * hash(i, j, seed + 1)) * s, py = (j + 0.3 + 0.4 * hash(i, j, seed + 2)) * s, d = Math.hypot(wx - px, (wy - py) * 1.35) / r; if (d < 1) out = Math.min(out, d < 0.62 ? -3 : -2);
  }
  return out;
}

function tile(x0, y0) {
  if (!lines) lay();
  const list = byTile.get(x0 / N * 100003 + y0 / N) ?? [], px = x0 * 4, py = y0 * 4;
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) {
    const gx = x0 + x, gy = y0 + y, wx = gx + (noise(gx, gy, 34, 1) - 0.5) * 13, wy = gy + (noise(gx, gy, 34, 2) - 0.5) * 11, u = wx / A + wy / B, v = wx / A - wy / B, i = Math.floor(u), j = Math.floor(v), c = cell(i, j), r = c.r, a = u - i < 0.15, b = v - j < 0.15;
    let l = 5 + c.k;
    const edge = a && cell(i - 1, j).r !== r || b && cell(i, j - 1).r !== r;
    if (r === S.DRY) { const p = plates(gx, gy); if (p === -9) { const raws = c.calm > 0.62; mat[q] = raws ? 9 : r; level[q] = 1; continue; } l = 5 + p; }
    else if (r === S.NAIL) l = 5 + horn(gx, gy);
    else if (r === S.WHORL) l = 5 + ridges(gx, gy);
    else {
      const line = (a && hash(i, j, 7) > 0.34) || (b && hash(i, j, 8) > 0.34);
      if (r === S.GOOSE) { const d = domes(gx, gy); l += d || (line && c.calm > 0.6 ? -1 : 0); }
      else if (r === S.SCALP) { const s = gx - gy * S.lean(gx * 4, gy * 4) * 0.7, k = Math.floor(s / 5); if (mod(s, 5) < 1 && mod(gy + hash(k, 3, 9) * 40, 21) < 9 && c.calm > 0.4) l -= 1; else if (line && c.calm < 0.4) l -= 1; }
      else if (line && c.calm > (r === S.SCAR ? 0.55 : 0.33)) l -= 1;
      if (r === S.FRECKLED) l += freckles(gx, gy);
    }
    mat[q] = r; level[q] = edge ? l - 2 : l;
  }
  if (list.length) strings(x0, y0, list);
  water(x0, y0, px, py);
  shadows(x0, y0, px, py);
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) { const l = level[q] + dim[q]; raw(x0 + x, y0 + y, RAMP[mat[q]][l < 0 ? 0 : l > 8 ? 8 : l]); }
}
function strings(x0, y0, list) {
  if (trace(x0, y0, list, ['fold'])) for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) if (far[q] < 1.8) {
    const m = mat[q]; if (m === S.DRY || m === S.NAIL || m === S.WHORL) continue;
    const w = wide[q], t = nor[q] + (noise(x0 + x, y0 + y, 8, 44) - 0.5) * 0.2, d = nor[q] * w;
    level[q] += t < -1.5 ? 0 : t < -1.15 ? 1 : t < -0.98 ? (w > 13 ? 2 : 1) : t < -0.8 ? (w > 15 && noise(x0 + x, y0 + y, 26, 45) > 0.42 ? 3 : 2) : t < -0.5 ? 1 : t < -0.32 ? 0 : t < -0.17 ? -1 : t < -0.07 ? -2 : d < 0 ? -3 : d < 1.6 ? -5 : t < 0.2 ? -2 : t < 0.44 ? -1 : 0;
  }
  if (trace(x0, y0, list, ['vein'])) for (let q = 0; q < F; q++) if (far[q] < 9 && mat[q] === S.VEIN) {
    const t = nor[q], w = wide[q], d = Math.abs(t) * w; if (d > w + 1.4) { if (t > 0 && w > 4 && d < w + 4) level[q] -= 1; continue; }
    mat[q] = 10; if (w < 3) { level[q] = 4; continue; }
    level[q] = d > w - 0.6 ? 2 : t < -0.62 ? 6 : t < -0.24 ? (lit[q] > 0.3 ? 7 : 6) : t < 0.2 ? 5 : t < 0.6 ? 4 : 3; if (t < -0.3 && t > -0.5 && w > 8 && mod(along[q], 46) < 26) level[q] = 8;
  }
  if (trace(x0, y0, list, ['sewn', 'scar'])) for (let q = 0; q < F; q++) if (far[q] < 9 && mat[q] === S.SCAR) {
    const t = nor[q], w = wide[q], d = Math.abs(t) * w, s = along[q], m = mod(s, 19);
    if (d < w + 1) { mat[q] = 11; level[q] = d > w ? 1 : t < -0.7 ? 6 : t < -0.2 ? 7 : t < 0.35 ? 5 : t < 0.72 ? 4 : 3; if (t < -0.25 && t > -0.62 && mod(s + who[q] * 5, 38) < 22) level[q] = 8; } else if (d < w + 4 && t > 0) level[q] -= 1;
    if (w < 3 || who[q] % 10 > 6 || s < 16 || s > last[q] - 16) continue; // black thread over it, a hole at each end
    if (d < w + 6 && m < 3) { mat[q] = 13; level[q] = m < 1 ? 3 : m < 2 ? 1 : 0; } else if (d < w + 6 && m < 4.6 && t > -0.5) level[q] -= 2; else if (d >= w + 6 && d < w + 9 && (m < 4 || m > 18)) level[q] = 1;
  }
}
/** Sweat standing in the hollows: a bright rim, a dark far side, slow light on it. */
function water(x0, y0, px, py) {
  for (const p of S.poolsIn(px, py, px + 256, py + 256)) for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) {
    const X = px + x * 4 + 2, Y = py + y * 4 + 2, e = S.wet(p, X, Y); if (e > 1.36) continue;
    const up = (X - p.x) / p.rx * 0.5 + (Y - p.y) / p.ry * 0.86;
    if (e >= 1) { level[q] += e < 1.05 ? -3 : e < 1.16 ? (up < 0 ? -2 : 1) : e < 1.27 ? (up < 0 ? -1 : 1) : up < 0 ? 0 : -1; continue; }
    mat[q] = 12; const g = Math.floor((y0 + y) / 3), k = hash(g, Math.floor((x0 + x + g * 11) / 19), 113);
    level[q] = e > 0.95 ? (up < 0 ? 3 : 8) : up < -0.1 && e > 0.84 ? 2 : up > 0 && e > 0.88 ? 7 : e > 0.72 ? 4 : e > 0.45 ? 3 : 2; if (e < 0.8 && k > 0.8 && mod(y0 + y, 3) === 0 && mod(x0 + x + g * 11, 19) < 6 + k * 8) level[q] += k > 0.93 ? 5 : 2;
  }
}
const THIN = { bristle: [26, 2], hair: [58, 4], elder: [84, 7], tag: [40, 5], braid: [74, 8], nits: [60, 5], crag: [60, 6] };
/** What stands here throws a flat shadow to the lower right: a hair a long thin one, a giant a square-cut one. */
function shadows(x0, y0, px, py) {
  dim.fill(0);
  for (const t of S.things(px - 420, py - 420, px + 420, py + 330)) {
    const bx = t.x / 4 - x0, by = t.y / 4 - y0, [hw, hh] = S.KIND[t.kind], thin = THIN[t.kind]; if (t.kind === 'staple' || t.kind === 'arch') continue;
    if (thin) { const [L, w0] = thin; for (let s = 0; s < L; s++) { const w = w0 * (1 - s / L) + 0.8, x = Math.floor(bx + s * 0.94), cy = by - 2 + s * 0.3 + (s / L) ** 2 * 7; if (x >= 0 && x < N) for (let y = Math.max(0, Math.floor(cy - w * 0.6)); y <= Math.min(N - 1, cy + w * 0.6); y++) dim[y * N + x] = -2; } }
    const rx = hw / 4 * 1.16, ry = hh / 4 * 1.25, cx = bx + hw / 4 * 0.2, cy = by - hh / 4 * 0.8;
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(N, cy + ry + 1); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(N, cx + rx + 1); x++) { const e = Math.abs((x - cx) / rx) ** 3 + Math.abs((y - cy) / ry) ** 3 + (noise(x0 + x, y0 + y, 7, 115) - 0.5) * 0.5; if (e < 1) dim[y * N + x] = Math.min(dim[y * N + x], e < 0.8 ? -2 : -1); }
  }
}
const blank = () => null;
export const ground = land(blank, { n: N, keep: 200, after: tile });
/** Paint one square beforehand round what you see, so that no step is slow. */
const spare = document.createElement('canvas').getContext('2d'), RING = [];
for (let i = -1; i <= 5; i++) RING.push([i, -1], [i, 4]);
for (let j = 0; j <= 3; j++) RING.push([-1, j], [5, j]);
let turn = 0;
export function ahead(cx, cy) { const s = N * 4, [i, j] = RING[turn = (turn + 1) % RING.length]; ground(spare, (Math.floor(cx / s) + i) * s, (Math.floor(cy / s) + j) * s, 4, 4); }

/** The beat in the veins: they brighten together, twice, and rest. Kept as a thin layer of its own over the ground. */
const glows = new Map();
/** One square of it, trimmed: { c, x, y } in dots, or null where no vein runs. */
function glow(i, j) {
  const key = i * 100003 + j; if (glows.has(key)) return glows.get(key);
  if (glows.size > 400) glows.clear();
  if (!lines) lay();
  const x0 = i * N, y0 = j * N, list = byTile.get(key), on = []; let a = N, b = N, c = -1, d = -1;
  if (list && trace(x0, y0, list, ['vein'])) for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) if (far[q] < 0.62 && wide[q] > 3 && S.region((x0 + x) * 4, (y0 + y) * 4) === S.VEIN) { on.push([x, y, nor[q] < 0.05 ? '#d4dcff' : '#a892e8']); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  let o = null;
  if (on.length) { const p = Object.assign(document.createElement('canvas'), { width: c - a + 1, height: d - b + 1 }), g = p.getContext('2d'); for (const [x, y, col] of on) { g.fillStyle = col; g.fillRect(x - a, y - b, 1, 1); } o = { c: p, x: x0 + a, y: y0 + b }; }
  glows.set(key, o); return o;
}
export function pulse(ctx, cx, cy, clock) {
  if (![[0, 0], [960, 0], [0, 640], [960, 640], [480, 320]].some(([a, b]) => S.region(cx + a, cy + b) === S.VEIN)) return;
  const t = clock % 130, k = t < 14 ? t / 14 : t < 30 ? 1 - (t - 14) / 16 * 0.7 : t < 42 ? 0.3 + (t - 30) / 12 * 0.5 : t < 80 ? 0.8 * (1 - (t - 42) / 38) : 0;
  const a = Math.round(k * 4) / 4 * 0.5; if (a < 0.05) return;
  ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; const s = N * 4;
  for (let j = Math.floor(cy / s); j * s < cy + 640; j++) for (let i = Math.floor(cx / s); i * s < cx + 960; i++) { const o = glow(i, j); if (o) ctx.drawImage(o.c, o.x * 4 - cx, o.y * 4 - cy, o.c.width * 4, o.c.height * 4); }
  ctx.globalAlpha = 1;
}
