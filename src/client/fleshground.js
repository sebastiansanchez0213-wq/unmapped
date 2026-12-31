// Flesheng: the ground, six pixels to a dot, painted a square at a time. The whole planet is one old wound that has closed
// over: dry crust, cracked and crumbling, lying in sheets of angular chips one upon the other, with grit and loose flakes
// on it, raw red only at the bottom of the longest cracks, and here and there a thick dark pool.

import { land, mix, hash, noise, int32 } from './dots.js';
import * as L from '../sim/fleshland.js';
import { splash, lake, FROM, liquid } from './fleshgore.js';

const N = 32, D = 6, UP = 7, SIDE = 2, W = N + SIDE * 2, H = N + UP + SIDE, WH = W * H; // dots in a square, and its rim
const ramp = c => Uint32Array.from([-0.56, -0.36, -0.17, 0, 0.12, 0.3].map(k => (k < 0 ? mix(c, '#22070a', -k) : mix(c, '#ffc796', k))), int32), ramps = l => l.map(ramp), ink = new Map();
const dye = c => { let v = ink.get(c); if (v === undefined) ink.set(c, v = int32(c)); return v; };

// ---- the crusts. of: its sheets from the lowest up; at: how far the patches must swell for the next sheet to lie there;
// long: how wide those patches are; rough: how much single chips go their own way; crackle: how much of it is crazed (less is
// more); flakes and grit: how many lie about
const CRUST = {
  [L.MUSCLE]: { of: ramps(['#6b2e25', '#82402f', '#935039']), at: [0.45, 0.63], long: 74, rough: 0.09, crackle: 0.6, flakes: 0.05, grit: 0.05 }, // old brown scab
  [L.FOREST]: { of: ramps(['#562f27', '#6b3e31']), at: [0.52], long: 52, rough: 0.12, crackle: 0.7, flakes: 0.2, grit: 0.1 }, // crumbled to mould
  [L.FIELD]: { of: ramps(['#85402e', '#9b563b']), at: [0.5], long: 90, rough: 0.06, crackle: 0.63, flakes: 0.03, grit: 0.05 }, // rust, crazed in the open
  [L.GROVE]: { of: ramps(['#8f5648', '#b58877', '#c59a87']), at: [0.36, 0.6], long: 84, rough: 0.1, crackle: 0.64, flakes: 0.04, grit: 0.03 }, // nearly healed, peeling
  [L.MARSH]: { of: ramps(['#401c1d', '#502626', '#5e312c']), at: [0.38, 0.6], long: 34, rough: 0.16, crackle: 0.58, flakes: 0.03, grit: 0.03 }, // black clot crust
  [L.POOLS]: { of: ramps(['#5e2d25', '#70392c', '#814835', '#925941']), at: [0.4, 0.51, 0.62], long: 66, rough: 0.03, crackle: 0.66, flakes: 0.05, grit: 0.05 }, // dried down in steps
  [L.THICKET]: { of: ramps(['#562a2b', '#693632', '#7e453a']), at: [0.36, 0.68], long: 0, rough: 0.12, crackle: 0.7, flakes: 0.06, grit: 0.06 }, // splintered into ledges
  [L.HOLLOW]: { of: ramps(['#5a3022', '#845230', '#97633a']), at: [0.44, 0.62], long: 48, rough: 0.1, crackle: 0.72, flakes: 0.03, grit: 0.07, pits: 0.3 }, // yellow, eaten into holes
  [L.FAT]: { of: ramps(['#8f5739', '#b38355', '#c29263']), at: [0.38, 0.64], long: 100, rough: 0.06, crackle: 0.52, flakes: 0.03, grit: 0.04 }, // tallow, dried hard
  [L.BONE]: { of: ramps(['#74352a', '#ac8f7b', '#bfa38c']), at: [0.46, 0.57], long: 62, rough: 0.07, crackle: 0.7, flakes: 0.05, grit: 0.05 }, // bone coming through
};
const SHORE = { of: ramps(['#351517', '#451d1c']), crackle: 0.52, flakes: 0.06, grit: 0.05 };
/** Which country lies on top where two meet. */
const HIGH = { [L.HOLLOW]: 1, [L.MARSH]: 2, [L.POOLS]: 2, [L.MUSCLE]: 3, [L.THICKET]: 4, [L.FOREST]: 5, [L.FIELD]: 6, [L.BONE]: 7, [L.GROVE]: 8, [L.FAT]: 9 };

/** A grain of chance for one dot (the kit's own hash shows its pattern when it is used on every dot). */
const chance = (x, y, s) => { let h = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** Patches with torn edges, 0 to 1. */
const patch = (x, y, long, s) => noise(x * 0.8 + y * 0.6 + 900, y * 0.8 - x * 0.6, long, s) * 0.6 + noise(x * 0.94 - y * 0.34, y * 0.94 + x * 0.34, long / 2.4, s + 1) * 0.28 + noise(x, y, long / 6, s + 2) * 0.12;
/** Where the long cracks run: along the chips on whose two sides this has another sign. */
const rift = (x, y) => noise(x * 0.8 - y * 0.6 + 400, y * 0.8 + x * 0.6, 120, 415) * 0.7 + noise(x, y, 44, 416) * 0.3 - 0.5;

// ---- chips: everything is decided for a whole chip of crust at once, so that every edge breaks along them
const C = 7, FLAT = 1.25, CW = 12, CH = 15;
const px = new Float32Array(CW * CH), py = new Float32Array(CW * CH), high = new Int16Array(CW * CH), step = new Int8Array(CW * CH), group = new Float64Array(CW * CH), sort = new Array(CW * CH), crazed = new Uint8Array(CW * CH), split = new Int8Array(CW * CH), below = new Uint8Array(CW * CH);
let ci = 0, cj = 0;
function chip(k, i, j, one, near, shore) {
  const x = px[k] = (i + 0.04 + hash(i, j, 201) * 0.92) * C, y = py[k] = (j + 0.04 + hash(i, j, 202) * 0.92) * C / FLAT, X = x * D, Y = y * D;
  const id = one >= 0 ? one : L.landAt(X + (noise(x, y, 26, 88) - 0.5) * 230 + (noise(x, y, 9, 89) - 0.5) * 90, Y + (noise(x, y, 26, 90) - 0.5) * 230 + (noise(x, y, 9, 91) - 0.5) * 90, near), own = hash(i, j, 203); let S = CRUST[id], s = 0, top = HIGH[id] * 8;
  // two or three chips often hold together as one
  const to = hash(i, j, 204); group[k] = to < 0.3 ? (i + 1) * 9973 + j : to < 0.55 ? i * 9973 + j + 1 : i * 9973 + j;
  const sea = shore ? L.seaness(X, Y) : 0;
  if (sea > 0.02) { const g = Math.hypot(L.seaness(X + 24, Y) - L.seaness(X - 24, Y), L.seaness(X, Y + 24) - L.seaness(X, Y - 24)) / 8 + 0.002; if ((0.5 - sea) / g < 9 + own * 5) { S = SHORE; s = own > 0.6 ? 1 : 0; top = 4; } }
  if (S !== SHORE) {
    if (lake(x, y) + (own - 0.5) * 0.05 > FROM(id)) { S = null; s = -1; }
    else {
      let v; if (S.long) v = patch(x, y, S.long, 210); else { const t = (x * 0.42 + y * 0.9) / 30 + noise(x, y, 70, 211) * 2.2; v = t - Math.floor(t); if (noise(x, y, 30, 212) < 0.34) v = 0.5; } // (ledges: up in two steps, then down again)
      v += (own - 0.5) * S.rough; while (s < S.at.length && v > S.at[s]) s++;
    }
  }
  sort[k] = S; step[k] = s; high[k] = top + s; crazed[k] = S && patch(x, y, 58, 220) > S.crackle ? 1 : 0; split[k] = noise(x, y, 80, 221) > 0.5 ? Math.sign(rift(x, y)) : 0;
}

const a1 = new Uint8Array(WH), up = new Int16Array(WH), gap = new Uint8Array(WH), wet = new Float32Array(WH);
/** Loose flakes: how light this dot of one is, or 0 where there is none. */
function flake(x, y, much, s) {
  const i = Math.floor(x / 9), j = Math.floor(y / 7), h = hash(i, j, s); if (h > much) return 0;
  const w = 2 + Math.floor(hash(i, j, s + 1) * 2.6), t = w > 2 ? 2 : 1, u = x - i * 9 - Math.floor(hash(i, j, s + 2) * (10 - w)), v = y - j * 7 - Math.floor(hash(i, j, s + 3) * (7 - t)); // t: the dot of shadow under it
  if (u < 0 || v < 0 || u >= w || v > t || (w > 3 && v === 0 && u === (h * 97 < 1 ? 0 : 3))) return 0; return v === t ? 1 : v === 0 ? 5 : 4;
}
/** Holes eaten into it: 1 dark, 2 the wall in shade, 5 the lip that takes the light; 0 where there is none. */
function pit(x, y, much, s) {
  const i = Math.floor(x / 11), j = Math.floor(y / 9), h = hash(i, j, s); if (h > much) return 0;
  const w = 2 + Math.floor(hash(i, j, s + 1) * 4), t = w > 3 ? 3 : 2, u = x - i * 11 - Math.floor(hash(i, j, s + 2) * (11 - w)), v = y - j * 9 - Math.floor(hash(i, j, s + 3) * (8 - t)); if (u < 0 || u >= w || v < 0 || v > t) return 0;
  if (w > 3 && ((v === 0 && u === 0) || (v === t - 1 && u === w - 1))) return 0; return v === t ? 5 : v === 0 ? 1 : 2;
}
/** The sea of blood: bright, wide and slow, in flat pieces, with a broken line of foam where it meets the crust. */
const SEA = ['#8f0d18', '#a3121c', '#b71c21', '#cf3a30', '#f0a48e'].map(int32);
function sea(x, y, q, h) {
  const g = Math.hypot(wet[q + 1] - wet[q - 1], wet[q + W] - wet[q - W]) / 2 + 0.002, far = (wet[q] - 0.5) / g + (h - 0.5) * 0.7;
  if (far < 1) return SEA[4]; if (far < 2.4) return SEA[3]; if (far > 4.4 && far < 5.5 && noise(x, y, 9, 189) > 0.5) return SEA[3];
  const n = noise(x * 0.3, y * 0.95 + noise(x, y, 40, 196) * 14, 9, 190) * 0.66 + noise(x * 0.34, y, 4, 191) * 0.34; return SEA[n > 0.68 ? 2 : n < 0.3 ? 0 : 1];
}

function square(x0, y0, n) {
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), k = c.getContext('2d'), im = k.createImageData(n, n), out = new Uint32Array(im.data.buffer), mx = (x0 + n / 2) * D, my = (y0 + n / 2) * D, near = L.biomesNear(mx, my, 460); let one = -1, shore = false;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const t = L.landAt(mx + a * 150, my + b * 150, near); one = one === -1 || one === t ? t : -2; if (L.seaness(mx + a * 105, my + b * 105) > 0.01) shore = true; }
  ci = Math.floor((x0 - SIDE) / C) - 2; cj = Math.floor((y0 - UP) * FLAT / C) - 2;
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) chip(j * CW + i, ci + i, cj + j, one, near, shore);
  for (let j = 1; j < CH - 1; j++) for (let i = 1; i < CW - 1; i++) { const q = j * CW + i; below[q] = high[q - 1] > high[q] || high[q - CW] > high[q] || high[q - CW - 1] > high[q] || high[q - CW + 1] > high[q] ? 1 : 0; }
  // whose chip each dot is, and how near the seam to the next
  for (let v = 0, q = 0; v < H; v++) for (let u = 0; u < W; u++, q++) {
    const x = x0 + u - SIDE, y = y0 + v - UP; if (shore) wet[q] = L.seaness(x * D + 3, y * D + 3);
    const fx = x + (noise(x, y, 4, 230) - 0.5) * 3 + (chance(x, y, 231) - 0.5) * 0.9, fy = y + (noise(x, y, 4, 232) - 0.5) * 3 + (chance(x, y, 233) - 0.5) * 0.9, i = Math.floor(fx / C) - ci, j = Math.floor(fy * FLAT / C) - cj; let a = 1e9, b = 1e9, A = 0, B = 0;
    for (let t = Math.max(0, j - 1); t <= j + 1 && t < CH; t++) for (let s = Math.max(0, i - 1); s <= i + 1 && s < CW; s++) { const p = t * CW + s, e = Math.hypot(px[p] - fx, (py[p] - fy) * FLAT); if (e < a) { b = a; B = A; a = e; A = p; } else if (e < b) { b = e; B = p; } }
    a1[q] = A; up[q] = high[A]; gap[q] = 0; if (shore && wet[q] >= 0.5) { up[q] = -50; continue; }
    if (high[A] === high[B] && sort[A]) { const e = b - a; if (split[A] * split[B] < 0) { if (e < 2.1) gap[q] = e < 1 ? 3 : 2; } else if (e < 1.05 && crazed[A] && crazed[B] && group[A] !== group[B]) gap[q] = 1; }
  }
  for (let v = 0, o = 0; v < n; v++) for (let u = 0; u < n; u++, o++) {
    const q = (v + UP) * W + u + SIDE, x = x0 + u, y = y0 + v, l = up[q], h = chance(x, y, 240), A = a1[q], S = sort[A]; let shade = 0, wall = null;
    for (let t = 1; t < UP; t++) { // the broken front of whatever lies higher, just above here, and its shadow
      const p = q - t * W; if (up[p] <= l) continue; const M = sort[a1[p]]; if (!M) continue;
      const tall = l === -50 ? 4 : up[p] - l > 4 ? 3 : up[p] - l > 1 ? 2 : 1 + (chance(x >> 2, y >> 2, 241) > 0.5 ? 1 : 0), P = M.of[step[a1[p]]];
      if (t <= tall) wall = h < 0.16 ? P[2] : t === 1 ? P[1] : P[0]; else if (t === tall + 1) shade = 1; break;
    }
    if (wall !== null) { out[o] = wall; continue; }
    if (l === -50) { out[o] = shade ? SEA[0] : sea(x, y, q, h); continue; }
    if (!S) { out[o] = dye(liquid(x, y, shade || up[q - 1] > l ? 1 : up[q + 1] > l || up[q + W] > l ? 0 : 0.5)); continue; }
    const P = S.of[step[A]], g = gap[q];
    if (g) { out[o] = g === 3 ? (h > 0.3 ? RAW[1] : RAW[0]) : g === 2 ? P[0] : P[1]; continue; }
    if (up[q + W] < l) { out[o] = h < 0.12 ? P[3] : P[5]; continue; } // its edge, in the light
    if (up[q - 1] < l) { out[o] = P[4]; continue; } if (shade || up[q - 1] > l) { out[o] = P[1]; continue; } if (up[q + 1] < l) { out[o] = P[2]; continue; }
    if (gap[q - W] && h > 0.35) { out[o] = P[4]; continue; } // the raised lip of a crack
    if (S.pits) { const p = pit(x, y, patch(x, y, 40, 242) > 0.5 ? S.pits * 1.6 : S.pits * 0.25, 243); if (p) { out[o] = p === 1 ? P[0] : P[p]; continue; } }
    const f = flake(x, y, below[A] ? 0.32 : S.flakes, 245); if (f) { const T = S.of[Math.min(S.of.length - 1, step[A] + 1)]; out[o] = f === 1 ? P[1] : T[f]; continue; }
    const dull = noise(x * 0.8 + y * 0.6 + 900, y * 0.8 - x * 0.6, 44, 246) * 0.7 + noise(x, y, 13, 247) * 0.3 + (chance(x, y, 247) - 0.5) * 0.1 > 0.58 ? 2 : 3; out[o] = P[h < S.grit ? dull - 1 : h > 1 - S.grit * 0.6 ? dull + 1 : dull];
  }
  splash(x0, y0, n, (x, y, c) => { const q = (y - y0 + UP) * W + x - x0 + SIDE; if (up[q] > 0 && sort[a1[q]] && !gap[q]) out[(y - y0) * n + x - x0] = dye(c); });
  k.putImageData(im, 0, 0); return c;
}
const RAW = ['#5a1518', '#8f2a24'].map(int32);
export const ground = land(null, { n: N, d: D, keep: 420, maker: square });

const seen = new Map(), S = N * D; let blank = null;
const old = (i, j) => { const k = i * 100003 + j; if (seen.has(k)) { seen.delete(k); seen.set(k, 1); return true; } return false; };
const paint = (ctx, i, j) => { ground(ctx, i * S, j * S, 1, 1); seen.set(i * 100003 + j, 1); if (seen.size > 400) seen.delete(seen.keys().next().value); };
/** The ground in view. Squares that nobody has seen yet are painted for up to `most` ms; the rest wait a frame in plain colour. */
export function lay(ctx, cx, cy, most = 30) {
  const until = performance.now() + most; ctx.imageSmoothingEnabled = false;
  for (let j = Math.floor(cy / S); j * S < cy + 640; j++) for (let i = Math.floor(cx / S); i * S < cx + 960; i++) {
    const X = i * S - cx, Y = j * S - cy; if (!old(i, j) && performance.now() > until) { const x = (i + 0.5) * S, y = (j + 0.5) * S; ctx.fillStyle = L.isSea(x, y) ? '#ad101b' : MAPPED[L.landAt(x, y)]; ctx.fillRect(X, Y, S, S); continue; }
    ctx.translate(X, Y); paint(ctx, i, j); ctx.translate(-X, -Y);
  }
}
/** Paint a few squares just outside the view, so that walking never has to wait for them. */
export function ahead(cx, cy, until) {
  const a = Math.floor(cx / S), b = Math.floor(cy / S), c = Math.floor((cx + 959) / S), d = Math.floor((cy + 639) / S);
  blank ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d');
  for (let m = 1; m < 3; m++) for (let j = b - m; j <= d + m; j++) for (let i = a - m; i <= c + m; i++) if (i === a - m || i === c + m || j === b - m || j === d + m) { if (performance.now() > until) return; if (!old(i, j)) paint(blank, i, j); }
}
/** One colour for each country, for the map. */
export const MAPPED = { [L.MUSCLE]: '#7c3b2c', [L.FOREST]: '#60362c', [L.FIELD]: '#944e37', [L.GROVE]: '#bd907f', [L.MARSH]: '#482121', [L.POOLS]: '#80402f', [L.THICKET]: '#6b3833', [L.HOLLOW]: '#895732', [L.FAT]: '#b8895a', [L.BONE]: '#b69984' };
