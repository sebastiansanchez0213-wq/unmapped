// Flesheng: the ground. Muscle in long bundles with pale sinew between them, and one other material for each country:
// villi, papillae, folds, fat, bone, clots, scab, marrow. 4 pixels a dot, painted in squares as you come to them.

import { land, tone, hash, noise, fbm } from './dots.js';
import * as L from '../sim/fleshland.js';
import { gore, blood, splash } from './fleshgore.js';

const N = 32, D = 4, W = N + 6; // dots in a square; a square with its rim
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---- which way the flesh runs: bundles follow the level lines of this, so they curve round whatever swells
const PADX = L.PAD.x / D, PADY = (L.PAD.y - 90) / D;
const flow = (x, y) => {
  const p = Math.hypot(x - PADX, (y - PADY) * 1.3);
  return noise(x + 31, y + 7, 210, 61) * 8 + noise(x * 0.8 + y * 0.6, y * 0.8 - x * 0.6, 84, 62) * 2.6 + (p < 260 ? 2.6 * (1 - p / 260) ** 2 : 0);
};
const V = N + 2, run = { a: new Float64Array(V * V), x: 0, y: 0 }; // the flow over the square being painted, worked out once
const runs = (x0, y0) => { if (run.a[0] && run.x === x0 && run.y === y0) return; run.x = x0; run.y = y0; for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) run.a[j * V + i] = flow(x0 + i, y0 + j); };
/** Muscle: c is its colour, `pale` the share of seams that are sinew, `fine` how plainly the fibres show. */
function muscle(x, y, c, sinew, pale = 0.45, fine = 1) {
  const i0 = (y - run.y) * V + x - run.x, q = run.a[i0], gx = run.a[i0 + 2] - q, gy = run.a[i0 + 2 * V] - q, G = Math.hypot(gx, gy), g = G / 2 || 1e-6, b = Math.floor(q), f = q - b, e = Math.min(f, 1 - f) / g, k = f < 0.5 ? b : b + 1;
  const lit = (1 - 2 * f) * (gx + gy) / (G * 1.414 || 1), away = noise(x, y, 46, 65);
  if (away > 0.23) {
    if (hash(k, 3, 64) < pale) { const w = away > 0.62 ? 2.1 : 1.15; if (e < w) return lit > 0 ? sinew : tone(sinew, -0.2); if (e < w + 1.1) return tone(c, lit > 0 ? -0.34 : -0.16); } else if (e < 0.95) return tone(c, -0.36);
  }
  const wide = 1 / (5 * g), s = f * 5, i = Math.floor(s), h = hash(b * 9 + i, k, 66);
  let v = h < 0.24 ? -0.07 : h > 0.8 ? 0.06 : 0;
  if (wide > 2.6 && (s - i) * wide < 1 && noise(x, y, 12, 67) > 0.56 - 0.1 * fine) v -= 0.13 * fine;
  v += e < 14 ? (lit > 0.6 ? 0.15 : lit > 0.28 ? 0.07 : lit < -0.7 ? -0.22 : lit < -0.32 ? -0.1 : 0) : 0;
  return v ? tone(c, Math.round(v * 100) / 100) : c;
}
/** The nearest two of a crowd of cells about n dots wide: [distance to the seam between them, a number for the cell, lit side]. */
const cell = [0, 0, 0];
function cells(x, y, n, s, flat = 1) {
  y *= flat; const i = Math.floor(x / n), j = Math.floor(y / n); let a = 1e9, b = 1e9, id = 0, ox = 0, oy = 0;
  for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) { const px = (u + 0.15 + hash(u, v, s) * 0.7) * n, py = (v + 0.15 + hash(u, v, s + 1) * 0.7) * n, d = Math.max(Math.abs(x - px), Math.abs(y - py)) * 0.55 + Math.hypot(x - px, y - py) * 0.45; if (d < a) { b = a; a = d; id = hash(u, v, s + 2); ox = x - px; oy = y - py; } else if (d < b) b = d; }
  cell[0] = b - a; cell[1] = id; cell[2] = -(ox + oy) / n; return cell;
}
const VILLI = (x, y, c, k) => { const row = Math.floor(y / 4), m = y - row * 4, u = (((x + (row & 1) * 3) % 6) + 6) % 6; return m === 3 && (u === 0 || u === 5) ? tone(c, -0.26 * k) : m === 0 && u > 1 && u < 4 ? tone(c, 0.15 * k) : m === 3 && u > 0 && u < 5 ? tone(c, -0.12 * k) : c; };

const PAINT = {
  [L.MUSCLE]: (x, y) => muscle(x, y, '#7b3a5c', '#c39aa4', 0.6),
  [L.FOREST]: (x, y) => { const n = fbm(x, y, 30, 71); if (n > 0.55) return VILLI(x, y, n > 0.64 ? '#4a2a4e' : '#432546', n > 0.57 ? 1 : 0.6); return muscle(x, y, '#3c1e3e', '#7a5674', 0.2, 0.7); },
  [L.FIELD]: (x, y) => { const n = fbm(x, y, 34, 72); if (n < 0.53) return muscle(x, y, '#99607a', '#c096a4', 0.35, 0.8); const c = n > 0.6 ? '#ab7086' : '#a3677e', r = Math.floor(y / 5), m = y - r * 5, q = x + (r & 1) * 3 + 7000, u = q % 7; if (n < 0.54) return tone(c, -0.26); if (hash(Math.floor(q / 7), r, 73) < 0.14 || u > 3 || m > 3) return c; return m === 3 ? (u > 0 && u < 3 ? tone(c, -0.26) : c) : m === 0 ? (u > 0 && u < 3 ? tone(c, 0.2) : c) : u === 0 ? tone(c, 0.16) : u === 3 ? tone(c, -0.2) : tone(c, 0.06); },  [L.GROVE]: (x, y) => muscle(x, y, '#a78da6', '#cdbccb', 0.3, 0.6),
  [L.MARSH]: (x, y) => { const [e, id, l] = cells(x, y, 23, 74, 1.3); if (e < 1.3) return hash(x >> 2, y >> 1, 75) > 0.12 ? '#6d1c38' : '#a03048'; const c = id < 0.3 ? '#53263f' : id > 0.72 ? '#633049' : '#5b2b45'; return e < 2.6 ? tone(c, l > 0 ? 0.13 : -0.26) : l > 0.34 ? tone(c, 0.06) : hash(x >> 1, y >> 1, 85) > 0.985 ? '#7a2844' : c; },
  [L.POOLS]: (x, y) => { const n = fbm(x, y, 62, 76) * 6, i = Math.floor(n), f = n - i, c = i & 1 ? '#7f4a5e' : '#754459', far = noise(x, y, 30, 77); return f < 0.05 && far > 0.36 ? '#ae7f82' : f < 0.12 ? tone(c, 0.12) : f > 0.93 ? tone(c, -0.26) : cells(x, y, 26, 81, 1.4)[0] < 0.8 && far > 0.5 ? tone(c, -0.24) : c; },  [L.THICKET]: (x, y) => muscle(x, y, '#6c3a66', '#cbaaa8', 0.8, 1.2),
  [L.HOLLOW]: (x, y) => { const [e, id, l] = cells(x, y, 16, 78, 1.25), n = noise(x, y, 40, 96), w = 1.4 + n * 2.6; if (e < w) return e < 0.9 ? '#84605a' : l > 0 ? '#74524e' : '#664446'; if (id > 0.95) return e > w + 3 ? '#e8a048' : '#9a5630'; return e < w + 1.4 && l < 0.1 ? '#321829' : id > 0.4 ? '#472638' : '#50293e'; },  [L.FAT]: (x, y) => { // soft terraces of fat in big lobes, with a few thin veins
    const n = fbm(x, y, 86, 79) * 7, lift = Math.floor(n), f = n - lift, c0 = lift & 1 ? '#caa468' : '#c1995e', vein = Math.abs(fbm(x, y, 46, 100) - 0.5); if (f < 0.045) return '#e6cb95'; if (f < 0.1) return tone(c0, 0.18); if (f > 0.93) return tone(c0, -0.24); if (vein < 0.006 && noise(x, y, 40, 101) > 0.56) return '#ad6a58';
    const [e, id, l] = cells(x + (noise(x, y, 9, 97) - 0.5) * 7, y + (noise(x, y, 9, 98) - 0.5) * 7, 27, 80, 1.25), c = id < 0.3 ? tone(c0, -0.05) : id > 0.75 ? tone(c0, 0.06) : c0; return e < 0.9 ? tone(c, -0.17) : l > 0.4 && e > 2.5 ? tone(c, 0.13) : l < -0.5 ? tone(c, -0.08) : c;
  },  [L.BONE]: (x, y) => { const [e, id, l] = cells(x, y, 40, 82, 1.35), n = fbm(x, y, 24, 83), c = id < 0.35 ? '#93808e' : id > 0.75 ? '#a5929a' : '#9b8894'; if (n > 0.66) return muscle(x, y, '#77405f', '#b48c9a', 0.3); if (n > 0.645) return tone(c, -0.36); if (e < 1) return tone(c, -0.4); if (e < 2.2) return tone(c, l > 0 ? 0.2 : -0.14); return hash(x >> 1, y, 84) > 0.985 ? tone(c, -0.2) : n < 0.33 ? tone(c, 0.07) : c; },
};
/** Which country lies on top where two meet: its edge shows as a lip. */
const HIGH = { [L.GROVE]: 6, [L.FAT]: 7, [L.BONE]: 5, [L.FIELD]: 4, [L.FOREST]: 3, [L.THICKET]: 2, [L.MUSCLE]: 1, [L.POOLS]: 2, [L.MARSH]: 2, [L.HOLLOW]: 0 };
const LIP = { [L.GROVE]: '#c4aec2', [L.FAT]: '#dcbc80', [L.BONE]: '#b3a2a8', [L.FIELD]: '#b87c90', [L.FOREST]: '#7a4a80', [L.THICKET]: '#8a5a80', [L.MUSCLE]: '#8d4a6a', [L.POOLS]: '#b98a88', [L.MARSH]: '#6c3450', [L.HOLLOW]: '#94695e' };

// ---- the sea of blood, and the crust round it
const SEA = ['#7a0418', '#990a1c', '#b61020', '#d02026', '#ee4a40', '#ff9a84'], CRUST = ['#3a1226', '#50203a', '#652e4a', '#743a56'];
function sea(x, y, s, near) {
  const wave = Math.sin(y * 0.34 + noise(x * 0.032, y * 0.052, 1, 3) * 8 + x * 0.05); let k = 1 + Math.trunc((s - 0.5) * 3.2); if (wave > 0.84) k++; else if (wave < -0.88) k--;
  if (near < 1.5) return noise(x, y, 9, 86) > 0.36 ? '#ffb8a4' : SEA[4]; if (near < 4.5 && noise(x * 0.7, y, 7, 87) > 0.52) return SEA[5]; if (near < 7) k++;
  return SEA[cl(k, 0, 4)];
}

let sq = null;
const ids = new Uint8Array(W * W), wet = new Float32Array(W * W);
function look(i, j) {
  const x0 = i * N, y0 = j * N, near = L.biomesNear((x0 + N / 2) * D, (y0 + N / 2) * D, 400); let one = -1, shore = false;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const px = (x0 + N / 2 + a * 28) * D, py = (y0 + N / 2 + b * 28) * D, t = L.landAt(px, py, near); one = one === -1 || one === t ? t : -2; if (L.seaness(px, py) > 0.02) shore = true; }
  sq = { i, j, x0, y0, one: one === -2 ? null : one, shore }; if (![L.FAT, L.MARSH, L.POOLS, L.HOLLOW].includes(one)) runs(x0, y0);
  if (!sq.shore && sq.one !== null) return;
  for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) {
    const x = x0 + a - 3, y = y0 + b - 3, k = b * W + a;
    if (shore) wet[k] = L.seaness(x * D + 2, y * D + 2);
    if (sq.one === null) { const u = (noise(x, y, 30, 88) - 0.5) * 60 + (noise(x, y, 9, 89) - 0.5) * 16, v = (noise(x, y, 30, 90) - 0.5) * 60 + (noise(x, y, 9, 91) - 0.5) * 16; ids[k] = L.landAt((x + u) * D, (y + v) * D, near); }
  }
}
function colour(x, y) {
  const i = Math.floor(x / N), j = Math.floor(y / N); if (!sq || sq.i !== i || sq.j !== j) look(i, j);
  const k = (y - sq.y0 + 3) * W + x - sq.x0 + 3; let id = sq.one, c = null;
  if (sq.shore && wet[k] > 0) {
    const s = wet[k], g = Math.hypot(wet[k + 1] - wet[k - 1], wet[k + W] - wet[k - W]) / 2 + 0.0022, far = Math.abs(s - 0.5) / g;
    if (s >= 0.5) return sea(x, y, s, far);
    const wob = far * 1.25 + (noise(x, y, 26, 92) - 0.5) * 18 + (noise(x, y, 6, 93) - 0.5) * 5 + (s < 0.16 ? (0.16 - s) * 300 : 0);
    if (far < 1.3) return '#260816';
    if (wob < 44) { // the crust, dried on in steps
      const n = wob < 11 ? 0 : wob < 24 ? 1 : wob < 34 ? 2 : 3, a = wob - [-20, 11, 24, 34][n], b = CRUST[n], plate = cells(x, y, 15, 94, 1.4);
      if (n && a < 1.4) return tone(b, wet[k + W] > wet[k - W] ? 0.36 : -0.1); if (n && a < 2.6) return tone(b, -0.4);
      if (plate[0] < 0.9) return tone(b, -0.3); return n === 0 && noise(x, y, 8, 95) > 0.66 ? '#7c1a30' : plate[1] < 0.3 ? tone(b, 0.07) : b;
    }
    if (wob < 45.5) return tone(CRUST[3], -0.4);
  }
  if (id === null) {
    id = ids[k]; const up = HIGH[id], lo = q => HIGH[ids[q]] < up;
    if (lo(k + 1) || lo(k - 1) || lo(k + W) || lo(k - W)) c = lo(k + W) || lo(k + 1) ? tone(LIP[id], -0.42) : LIP[id];
    else if (lo(k + 2 * W) || lo(k + 2)) c = tone(LIP[id], -0.08);
    else if (HIGH[ids[k - W]] > up || HIGH[ids[k - 2 * W]] > up || HIGH[ids[k - 3 * W]] > up || HIGH[ids[k - 1]] > up) c = tone(PAINT[id](x, y), -0.34);
  }
  return blood(x, y, c ?? PAINT[id](x, y), id);
}
export const ground = land(colour, { n: N, keep: 420, after: splash, tint: gore, calm: 2 });

const seen = new Map(), S = N * D; let blank = null;
const old = (i, j) => { const k = i * 100003 + j; if (seen.has(k)) { seen.delete(k); seen.set(k, 1); return true; } return false; };
const paint = (ctx, i, j) => { ground(ctx, i * S, j * S, 1, 1); seen.set(i * 100003 + j, 1); if (seen.size > 400) seen.delete(seen.keys().next().value); };
/** The ground in view. Squares that nobody has seen yet are painted for up to `most` ms; the rest wait a frame in plain colour. */
export function lay(ctx, cx, cy, most = 30) {
  const until = performance.now() + most; ctx.imageSmoothingEnabled = false;
  for (let j = Math.floor(cy / S); j * S < cy + 640; j++) for (let i = Math.floor(cx / S); i * S < cx + 960; i++) {
    const X = i * S - cx, Y = j * S - cy; if (!old(i, j) && performance.now() > until) { const x = (i + 0.5) * S, y = (j + 0.5) * S; ctx.fillStyle = L.isSea(x, y) ? '#b61020' : MAPPED[L.landAt(x, y)]; ctx.fillRect(X, Y, S, S); continue; }
    ctx.translate(X, Y); paint(ctx, i, j); ctx.translate(-X, -Y);
  }
}
/** Paint a few squares just outside the view, so that walking never has to wait for them. */
export function ahead(cx, cy, until) {
  const a = Math.floor(cx / S), b = Math.floor(cy / S), c = Math.floor((cx + 959) / S), d = Math.floor((cy + 639) / S);
  blank ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d');
  for (let m = 1; m < 3; m++) for (let j = b - m; j <= d + m; j++) for (let i = a - m; i <= c + m; i++) if (i === a - m || i === c + m || j === b - m || j === d + m) { if (performance.now() > until) return; if (!old(i, j)) paint(blank, i, j); }
}/** One colour for each country, for the map. */
export const MAPPED = { [L.MUSCLE]: '#7b3a5c', [L.FOREST]: '#3c1e3e', [L.FIELD]: '#a86c80', [L.GROVE]: '#d8c8d6', [L.MARSH]: '#472036', [L.POOLS]: '#8f5a66', [L.THICKET]: '#8c5a86', [L.HOLLOW]: '#d08838', [L.FAT]: '#d2ad6e', [L.BONE]: '#a5929a' };
for (const id in MAPPED) MAPPED[id] = gore(MAPPED[id]);
