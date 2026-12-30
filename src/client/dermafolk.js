// What stands about on Derma to be used, picked up or petted: the six sights, the five curios, the finds and the four
// tame kinds. Called by folkart.js and curioart.js on Derma only. 4 pixels a dot (3 for what is small), all kept
// pictures; only breath and steam are drawn live. Nothing here has a face.

import * as S from '../sim/derma.js';
import * as K from './dots.js';
import { RAMP } from './dermaskin.js';
import { body, crease, flat, shaft, collar, strand, HAIR } from './dermaflora.js';
import { oval, path } from './dermabeastdots.js';

const { picture, stamp, tone, hash, noise, raw, rect, line, lump, poly } = K;
const M = 14; // rows kept free under the foot, for what lies in front of it
const pic = (key, w, h, f) => picture(`derma folk ${key}`, w, h, () => { K.rough(0); f(w >> 1, h - M); });
const mod = (a, b) => a - Math.floor(a / b) * b, run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const HORN = RAMP[S.NAIL], WET = RAMP[12], SORE = RAMP[9];
const GLASS = ['#7a3c48', '#a85c62', '#cc8480', '#e2a498', '#ecb8a8', '#f4cabb', '#fadccc', '#ffeede', '#ffffff'], AMBER = ['#6a3a2c', '#96603a', '#bc8848', '#d4a55c', '#e0b870', '#eaca88', '#f2dca6', '#faecc8', '#ffffff'];
const PEARL = ['#5a4450', '#7c626a', '#a08488', '#c0a6a4', '#d2bcb6', '#e0cec6', '#ecdfd6', '#f6eee6', '#ffffff'], THROAT = ['#a03a48', '#782434', '#541428', '#340a1c', '#180410'];
/** Creases that run out from (x, y). */
const rays = (x, y, n) => (i, j) => (mod(Math.atan2((j - y) * 1.6, i - x) * n + noise(i, j, 9, 4) * 0.8, 1) < 0.15 ? -1 : 0);
/** One fine hair from (x, y): a light thread with its dark side to the right. */
const fine = (x, y, L, reach, c, d) => { for (const [px, py] of run(L * 2, t => [x + reach * t ** 1.8, y - L * (t - 0.28 * t ** 3)])) { raw(px + 1, py, d); raw(px, py, c); } };
/** A block of salt, s dots wide, standing at (x, y). */
const salt = (x, y, s) => { rect(x - 1, y - s - 2, s + 3, s + 3, '#5c7688'); rect(x, y - s - 1, s + 1, s + 1, '#a4c2d0'); rect(x, y - s + 1, s - 1, s - 1, '#dcecf0'); rect(x, y - s - 1, s, 2, '#ffffff'); };

// ---- the sights
const lash = r => pic(`lash ${r}`, 172, 86, (x, b) => { // an eyelash, both ends down, with steps cut in the thick one
  const R = RAMP[r], arc = run(300, t => { const a = Math.PI * (0.03 + t * 0.94); return [x - 6 - Math.cos(a) * 62, b - 2 - Math.sin(a) ** 0.82 * 60, Math.max(0.9, 7.4 * (1 - t * 0.92) ** 0.66)]; });
  for (const [X, l] of [[x - 74, 34], [x + 52, 20]]) for (let k = 0; k < 4; k++) rect(X + k * 2, b + k, l - (k === 3 ? 8 : 0), 1, R[3]); // where the ends rest
  lump(x - 67, b - 4, 10.5, 8, '#e6c6ae', body(['#6a4450', '#94686a', '#b68c82', '#cfa898', '#dcb8a4', '#e6c6b0', '#f0d6c0', '#f8e6d4', '#fff6ea'], x - 67, b - 4, 10.5, 8, (i, j) => (mod(i + j * 0.4 + 60, 4) < 0.9 ? -1 : 0)), { ...flat, edge: '#5a3a44', n: 2.6, ph: 2 });
  shaft(arc, '#4c343e'); for (let k = 0; k < 9; k++) { const [px, py, w] = arc[20 + k * 14]; rect(px - w * 0.7, py - 2, w * 0.9 + 1, 3, '#1e121a'); rect(px - w * 0.7, py + 1, w * 0.9 + 1, 1, '#c09a80'); }
});
const bouncer = (r, k) => pic(`bouncer ${r} ${k}`, 88, 74, (x, b) => { // k: 0 full, 1 breathing, 2 trodden flat
  const R = RAMP[r], rx = [28, 29, 33][k], ry = [25, 23, 14][k], y = b - ry * 0.84 - 1; lump(x, b - 1, rx + 8, 8.6, R[5], body(R, x, b - 1, rx + 8, 9, rays(x, b - 4, 5)), { ...flat, edge: R[2], n: 2.6, ph: 1 });
  lump(x, y, rx, ry, GLASS[5], body(GLASS, x, y, rx, ry, (i, j) => (j > y + ry * 0.1 + Math.round(Math.sin(i * 0.2)) ? -1 : j > y + ry * 0.1 - 2 + Math.round(Math.sin(i * 0.2)) ? 1 : 0)), { ...flat, edge: GLASS[0], n: 2.6, k: 0.04, ph: 2 });
  rect(x - rx * 0.56, y - ry * 0.66, 9, 3, '#ffffff'); rect(x - rx * 0.7, y - ry * 0.4, 3, 5, '#ffffff'); for (const [i, j] of [[8, 4], [13, 8], [-6, 9]]) { rect(x + i, y + j * ry / 25, 3, 3, GLASS[7]); raw(x + i, y + j * ry / 25, '#ffffff'); }
});
const spring = (r, f) => pic(`spring ${r} ${f}`, 108, 62, (x, b) => { // hot water out of one deep pore
  const R = RAMP[r], y = b - 10; lump(x, y, 45, 21, R[5], body(R, x, y, 45, 21, rays(x, y, 4)), { ...flat, edge: R[2], n: 2.6, k: 0.09, ph: 3 });
  lump(x, y + 1, 34, 13.6, WET[4], (i, j) => { const q = Math.hypot((i - x) / 34, (j - y - 1) / 13.6), a = Math.atan2(j - y, i - x); if (q < 0.3) return WET[q < 0.2 ? 0 : 1]; if (q > 0.86) return WET[i - x + (j - y) * 2 > 8 ? 8 : 2]; return mod(q * 7 - f * 0.67, 2) < 0.42 && noise(a * 9 + 40, Math.floor(q * 3.5), 3, 6) > 0.42 ? WET[7] : WET[q < 0.5 ? 3 : 4]; }, { light: 0, shade: 0, edge: R[1], n: 2.5, k: 0.1, ph: 5 });
  for (const [i, j, s] of [[-39, 7, 5], [-33, 11, 4], [33, 10, 6], [40, 6, 4], [28, 14, 3]]) salt(x + i, y + j, s);
});
const splinter = r => pic(`splinter ${r}`, 104, 118, (x, b) => { // a board as high as a tower, half under
  const wood = (dk, k) => (i, j) => { const u = i - x - (b - j) * 0.2 + (noise(i, j, 14, 5) - 0.5) * 3, q = Math.hypot((i - x - 6) / 5, (j - b + 46) / 9); return tone('#a87a4c', k + (q < 1.5 ? (mod(q * 3, 1) < 0.35 ? -0.34 : -0.1) : mod(u, 6) < 1 ? -0.3 : mod(u, 6) < 2 ? 0.16 : dk && mod(u, 13) < 4 ? -0.1 : 0)); };
  for (let i = -20; i < 48; i++) rect(x + i, b + 2 + Math.floor(i * 0.12), 1, 4, RAMP[r][3]);
  poly([[x + 8, b], [x + 22, b - 78], [x + 28, b - 90], [x + 31, b - 74], [x + 19, b]], '#7c5434', wood(1, -0.36), { ...flat, edge: '#3a2420' });
  poly([[x - 16, b], [x - 4, b - 72], [x + 2, b - 98], [x + 6, b - 84], [x + 11, b - 101], [x + 14, b - 86], [x + 21, b - 92], [x + 23, b - 76], [x + 10, b]], '#a87a4c', wood(0, 0), { ...flat, edge: '#3a2420' });
  for (const [i, h, n] of [[1, 97, 9], [10, 99, 7], [20, 90, 8]]) line(x + i, b - h, x + i + 2, b - h - n, '#d4a870'); // torn fibres
  lump(x + 1, b + 1, 33, 8, SORE[5], body(SORE, x + 1, b + 1, 33, 8, rays(x, b - 4, 4)), { ...flat, edge: RAMP[r][2], n: 2.6, ph: 2 });
  for (const [i, j, s] of [[-30, 5, 7], [-22, 9, 5], [-35, 9, 4], [22, 7, 8], [31, 9, 5], [15, 11, 4]]) salt(x + i, b + j, s);
});
const tickle = (r, k) => pic(`tickle ${r} ${k}`, 104, 66, (x, b) => { // a bed of fine hair, all lying one way
  const R = RAMP[r], c = r === S.SCALP || r === S.FRECKLED || r === S.VEIN ? [['#dcb88c', '#6a4840'], ['#c89c70', '#5c3c38']] : [['#a86e48', '#6a3c34'], ['#8a5438', '#5a302e']];
  lump(x, b - 9, 44, 17, R[6], body(R, x, b - 9, 44, 17, rays(x, b - 9, 3), 6), { ...flat, bare: true, n: 2.6, k: 0.1, ph: 1 });
  for (let row = 0; row < 6; row++) for (let i = 0; i < 11 - (row % 2); i++) { const X = x - 37 + i * 7.4 + (row % 2) * 3.7 + hash(i, row, 3) * 2, Y = b - 22 + row * 5; if (Math.hypot((X - x) / 41, (Y - b + 9) / 16) > 1) continue; rect(X - 2, Y, 5, 2, R[3]); rect(X - 2, Y - 1, 4, 1, R[8]); for (const q of [0, 3]) fine(X + q - 1, Y - (q ? 1 : 0), 13 + hash(i, row, 5 + q) * 6, 8 + k * 6 + q, ...c[(i + row + (q ? 1 : 0)) % 2]); }
});
const drum = (r, f) => pic(`drum ${r} ${f}`, 104, 62, (x, b) => { // an eardrum lying in the ground, a little bone behind it
  const R = RAMP[r], y = b - 9; lump(x, y, 43, 20, R[5], body(R, x, y, 43, 20, crease), { ...flat, edge: R[2], n: 2.4, k: 0.05, ph: 3 }); lump(x, y, 36, 15.6, PEARL[5], body(PEARL, x, y, 36, 15.6, null, 6), { ...flat, edge: PEARL[0], n: 2.3, k: 0.03, ph: 3 });
  lump(x, y + 1, 31, 12.4, PEARL[4], (i, j) => { const q = Math.hypot((i - x) / 31, (j - y - 1) / 12.4), a = Math.atan2((j - y - 1) * 2.5, i - x); let l = q > 0.9 ? 2 : q > 0.72 ? 3 : 4; if (a > 0.5 && a < 1 && q > 0.12 && q < 0.84) l += 3; if (f && mod(q * 7 - f * 0.67, 2) < 0.5) l += 1; if (q > 0.55 && mod(a * 3.2 + Math.sin(q * 8) * 0.2, 1) < 0.07) return '#c4767a'; return PEARL[l]; }, { light: 0, shade: 0, edge: PEARL[1], n: 2.3, k: 0.03, ph: 3 });
  for (const [px, py, w] of path([[x - 9, y - 9, 2.4], [x - 4, y - 5, 1.8], [x + 1, y + 2, 1.4]])) rect(px - w, py - w * 0.6, w * 2, w * 1.3, PEARL[2]); rect(x - 11, y - 11, 5, 3, PEARL[7]);
});

// ---- the curios
const sneeze = (r, k) => pic(`sneeze ${r} ${k}`, 72, 60, (x, b) => { // k: 0 quiet, 1 drawing breath, 2 out with it
  const R = RAMP[r], h = [19, 24, 13][k], rx = [23, 22, 26][k], y = b - h * 0.5, top = b - h * 1.02; lump(x, b, rx + 5, 5, R[4], body(R, x, b, rx + 5, 5, null, 4), { ...flat, bare: true, n: 2.4, ph: 2 }); lump(x, y, rx, h * 0.64, R[5], body(R, x, y, rx, h * 0.64, rays(x, top, 4)), { ...flat, edge: R[0], n: 2.4, k: 0.05, ph: 1 });
  oval(x, top + 1, 11 + k, 5, (i, j) => (j < 0 ? R[6] : R[8])); oval(x, top + 1, 9 + k, 3.8, R[1]); oval(x, top + 1.6, 7.6 + k, 2.8, '#1a0a14'); for (let i = 0; i < 5; i++) { const d = (i - 2) / 2; shaft(strand(x + d * 9, top + 2 - (1 - d * d) * 3, k === 2 ? 12 : 9, 0.8, d * (k === 2 ? 11 : 3), 0.1), HAIR[r][0], { plain: 1 }); }
});
const mouth = (r, f) => pic(`mouth ${r} ${f}`, 88, 76, (x, b) => { // folds one inside the other, and a way down
  const R = RAMP[r]; lump(x, b, 38, 6, R[4], body(R, x, b, 38, 6, null, 4), { ...flat, bare: true, n: 2.4, ph: 2 });
  for (const [rx, ry, up, ph] of [[34, 28, 23, 1], [28, 23, 19, 2], [22, 18, 16, 4]]) lump(x, b - up, rx, ry, R[5], body(R, x, b - up, rx, ry, rays(x, b - 14, 3)), { ...flat, edge: R[1], n: 2.5, k: 0.06, ph });
  for (let k = 0; k < 5; k++) oval(x, b - 15 + k * 1.3, 17 - k * 3 + ((k + f) % 3 === 0 ? 1.4 : 0), 14.4 - k * 2.7 + ((k + f) % 3 === 0 ? 1 : 0), THROAT[k], 2.3);
  for (let k = 0; k < 9; k++) { const a = Math.PI * (1.04 + k * 0.115), px = x + Math.cos(a) * 15.4, py = b - 15 + Math.sin(a) * 12.4, n = 4 + (k % 3); for (let j = 0; j < n; j++) { const w = j < n - 2 ? 2 : 1; rect(px - w - 1 - Math.cos(a) * j, py + j, w * 2 + 2, 1, '#4a2834'); rect(px - w - Math.cos(a) * j, py + j, w * 2, 1, HORN[j < 1 ? 4 : 6]); } }
  lump(x, b - 1, 23, 5.4, R[6], body(R, x, b - 1, 23, 5.4, rays(x, b - 12, 3), 6), { ...flat, edge: R[1], n: 2.6, ph: 3 });
});
const blebs = (r, k) => pic(`blebs ${r} ${k}`, 76, 58, (x, b) => { // three blisters in a row, sharing a skin; k 2 is emptied
  const R = RAMP[r]; lump(x, b - 1, 31, 7, R[5], body(R, x, b - 1, 31, 7, rays(x, b - 4, 4)), { ...flat, edge: R[2], n: 2.6, ph: 1 });
  for (const [dx, dy, a, c] of [[-15, -4, 11, 12], [14, -3, 9.6, 9], [0, -1, 15, 18]]) { const ry = k === 2 ? c * 0.4 : c + (k ? 1 : 0), y = b + dy - ry * 0.8; lump(x + dx, y, a, ry, AMBER[5], body(AMBER, x + dx, y, a, ry, k === 2 ? (i, j) => (mod(i + j * 0.5 + 60, 4) < 1 ? -2 : 0) : (i, j) => (j > y + ry * 0.2 ? -1 : 0)), { ...flat, edge: AMBER[0], n: 2.6, k: 0.05, ph: dx }); if (k < 2) { rect(x + dx - a * 0.56, y - ry * 0.6, 4, 2, '#ffffff'); rect(x + dx - a * 0.68, y - ry * 0.3, 2, 3, '#ffffff'); } }
});
/** An old jointed digit whose nail has grown on for years, into a long ringed blade; it swings round to show the way. */
const digit = (r, s) => pic(`digit ${r} ${s}`, 128, 84, (x, b) => {
  const R = RAMP[r], X = x - s * 20; for (let i = 0; i < 58; i++) rect(X + s * i, b + 2 + Math.floor(i * 0.08), 1, 3, R[3]);
  let top = null; collar(R, X, b, 7, (u, v) => { const p = path([[u, v, 7.4], [u - s * 3, v - 15, 6.8], [u - s * 1, v - 21, 7.6], [u + s * 5, v - 35, 6.2], [u + s * 9, v - 40, 6.8], [u + s * 22, v - 44, 5]]); shaft(p, R[5], { plain: 1 }); top = [u, v]; });
  const [u, v] = top; for (const [i, j] of [[-2, -17], [-2, -20], [-1, -23], [5, -37], [8, -39]]) for (let q = -5; q <= 4; q++) { raw(u + s * i + q, v + j + (i > 2 ? q * s * 0.7 : Math.abs(q) * 0.2), R[2]); raw(u + s * i + q, v + j + 1 + (i > 2 ? q * s * 0.7 : Math.abs(q) * 0.2), R[7]); }
  shaft(path([[u + s * 19, v - 47, 3.6], [u + s * 34, v - 50, 3.8], [u + s * 50, v - 46, 3.2], [u + s * 60, v - 37, 2.2], [u + s * 64, v - 27, 0.8]]), '#d8c098', { ring: 4 }); for (let q = -4; q <= 3; q++) raw(u + s * 19, v - 46 + q, R[1]);
});
const yawner = (r, k) => pic(`yawner ${r} ${k}`, 80, 78, (x, b) => { // a heap of folds; k is how far the seam has opened
  const R = RAMP[r], ry = [18, 20, 24, 27][k], rx = [29, 28, 26, 25][k], y = b - ry * 0.86; lump(x, b, rx + 6, 5, R[4], body(R, x, b, rx + 6, 5, null, 4), { ...flat, bare: true, n: 2.4, ph: 2 });
  lump(x, y, rx, ry, R[5], body(R, x, y, rx, ry, (i, j) => { const q = mod(j - y - ((i - x) / 9) ** 2 * 0.9 + 70, 8); return q < 1 ? -2 : q < 2.2 ? 1 : 0; }), { ...flat, edge: R[0], n: 2.6, k: 0.07, ph: 3 });
  const h = [0, 4, 9, 13][k], m = y + 1; if (!h) for (let i = -26; i <= 26; i++) { const j = m - 5 + Math.round((i / 9) ** 2 * 0.9 + Math.sin(i * 0.4) * 0.6); rect(x + i, j - 3, 1, 2, R[7]); raw(x + i, j - 1, R[6]); raw(x + i, j, R[1]); rect(x + i, j + 1, 1, 2, R[3]); } else { oval(x, m, 18, h + 2, (i, j) => (j < 0 ? R[3] : R[8])); oval(x, m, 16, h, (i, j) => { const q = Math.hypot(i / 16, j / h); return q < 0.42 ? THROAT[4] : mod(Math.atan2(j * 16 / h, i) * 3.4, 1) < 0.2 ? THROAT[2] : THROAT[q < 0.68 ? 2 : j < 0 ? 1 : 0]; }); }
  for (let i = 0; i < 5; i++) shaft(strand(x - 12 + i * 6, y - ry * 0.9 + Math.abs(i - 2), 10 + (i % 2) * 4, 0.9, (i - 1.5) * 3, 0.2), HAIR[r][0], { plain: 1 });
});

// ---- the finds, 3 pixels a dot
const grains = v => pic(`grains ${v}`, 30, 30, (x, b) => { salt(x - 9, b - 2, 5 + v % 2); salt(x + 3, b - 3, 4); salt(x - 3, b, 6 - v % 2); if (v > 1) salt(x + 7, b, 3); });
const pouch = r => pic(`pouch ${r}`, 40, 46, (x, b) => { // a bag of skin, its neck tied off with a hair
  const R = RAMP[r]; rect(x - 13, b - 1, 27, 3, R[2]); lump(x, b - 9, 13, 10, SORE[5], body(SORE, x, b - 9, 13, 10, (i, j) => (mod(Math.atan2(j - b + 22, i - x) * 5, 1) < 0.16 ? -1 : 0)), { ...flat, edge: SORE[0], n: 2.6, ph: 2 }); poly([[x - 3, b - 17], [x - 8, b - 27], [x - 3, b - 24], [x, b - 28], [x + 3, b - 24], [x + 8, b - 27], [x + 3, b - 17]], SORE[6], (i) => SORE[mod(i, 3) ? 6 : 4], { ...flat, edge: SORE[0] });
  rect(x - 4, b - 20, 9, 1, '#6a4a46'); rect(x - 5, b - 19, 11, 2, '#2c1a24'); line(x + 4, b - 18, x + 10, b - 13, '#2c1a24'); line(x + 10, b - 13, x + 9, b - 8, '#2c1a24'); rect(x - 8, b - 14, 4, 2, SORE[8]);
});
const SCAB = ['#2c1018', '#46181e', '#622426', '#7c3430', '#8c403a', '#9c4e44', '#b06454', '#c88470', '#e2ac94'];
const scab = v => pic(`scab ${v}`, 60, 44, (x, b) => { lump(x, b - 1, 25, 6, SORE[5], body(SORE, x, b - 1, 25, 6), { ...flat, bare: true, n: 2.5, ph: 1 }); for (const [dx, dy, rx, ry, ph] of [[-8, -6, 17, 7, 1], [9, -8, 14, 7, 3], [0, -14, 13, 7, 5]]) lump(x + dx, b + dy, rx, ry, SCAB[4], body(SCAB, x + dx, b + dy, rx, ry, (i, j) => { const q = mod(i * 0.8 + j * 1.3 + noise(i, j, 8, v) * 7 + 90, 8); return q < 1 ? -3 : q < 2 ? 2 : 0; }), { ...flat, edge: SCAB[0], n: 3.4, k: 0.16, ph: ph + v }); });

// ---- the tame ones, 3 pixels a dot
const FLAKE = ['#6c4650', '#946a6a', '#b88e84', '#d2aa9a', '#deb8a6', '#e8c6b4', '#f0d4c4', '#f8e4d6', '#fff6ec'], DUST = ['#4c4048', '#6e6064', '#92847c', '#b0a292', '#beb0a0', '#cabeac', '#d6ccba', '#e6decc', '#f8f2e4'];
/** A skin moth: four curled flakes on a stem. */
const moth = f => pic(`moth ${f}`, 48, 54, (x, b) => {
  const up = f ? 5 : -9, vein = (i, j) => FLAKE[mod(Math.abs(i - x) * 0.8 + (j - b) * (f ? 0.3 : -0.5) + 60, 5) < 1 ? 3 : j < b - 13 ? 6 : 5];
  for (const s of [-1, 1]) { poly([[x + s, b - 14], [x + s * 9, b - 20 + up], [x + s * 18, b - 22 + up * 1.3], [x + s * 21, b - 16 + up], [x + s * 15, b - 11 + up * 0.5], [x + s * 5, b - 11]], FLAKE[5], vein, { ...flat, edge: FLAKE[0] }); poly([[x + s, b - 11], [x + s * 10, b - 9 + up * 0.4], [x + s * 14, b - 4 + up * 0.3], [x + s * 6, b - 3]], FLAKE[4], (i, j) => FLAKE[mod(i + j + 60, 5) < 1 ? 3 : 4], { ...flat, edge: FLAKE[0] }); fine(x + s, b - 17, 10, s * 7, '#a87870', '#6c4650'); }
  shaft(path([[x, b - 18, 1.6], [x, b - 10, 2.4], [x, b - 1, 1]]), '#a87870', { ring: 3 });
});
/** A pore worm, going along like a stitch. */
const worm = f => pic(`worm ${f}`, 58, 38, (x, b) => { const p = run(90, t => [x - (f ? 15 : 21) + t * (f ? 30 : 42), b - 3 - Math.sin(t * Math.PI) ** 1.4 * (f ? 15 : 5), 3.6 - Math.abs(t - 0.4) * 2.2]); shaft(p, '#b4707c', { ring: 4 }); for (const i of [30, 33, 36, 39, 42]) { const [px, py, w] = p[i]; for (let j = -w; j < w; j++) raw(px, py + j, j < -1 ? '#fbe0d4' : '#eab8b0'); } });
/** A dust mite: a felt of dust on eight short pins, long hairs trailing. */
const mite = f => pic(`mite ${f}`, 56, 48, (x, b) => {
  for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4, q = (k + f) % 2 ? 2 : 0; line(x + s * (4 + k * 3), b - 6, x + s * (8 + k * 4) + q, b - 1 + (k === 3 ? -2 : 0), DUST[0], 2); }
  for (let i = 0; i < 9; i++) { const d = (i - 4) / 4; fine(x + d * 11, b - 13 - (1 - d * d) * 5, 10 + (i % 3) * 4, d * 13, '#cabeac', DUST[1]); }
  lump(x, b - 11, 15, 9, DUST[5], body(DUST, x, b - 11, 15, 9, (i, j) => { const q = mod(i + Math.floor((j + 60) / 4) * 3 + 60, 7); return q < 1 ? -1 : q < 2 ? 1 : 0; }), { ...flat, edge: DUST[0], n: 2.6, k: 0.1, ph: 2 });
});
/** A fuzz hopper: a ball of down on one sprung toe. */
const hopper = (f, v) => pic(`hopper ${f} ${v}`, 48, 62, (x, b) => {
  const c = ['#b07a5a', '#94685a'][v], h = f ? 17 : 9, y = b - h - 9, C = [-0.62, -0.44, -0.28, -0.12, -0.05, 0, 0.14, 0.32, 0.5].map(k => tone(c, k)); for (let k = 0; k <= h; k++) rect(x - 2 + Math.round(Math.sin(k * (f ? 0.7 : 1.3)) * 3), b - 2 - k, 4, 1, k % 3 ? '#d89c8c' : '#7c4450'); rect(x - 6, b - 2, 12, 3, '#7c4450'); rect(x - 5, b - 2, 9, 1, '#f0bcaa');
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 10 + hash(i, v, 5) * 2; line(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, x + Math.cos(a + 0.2) * (r + 4), y + Math.sin(a + 0.2) * (r + 3), C[Math.sin(a) < -0.2 ? 6 : 2]); }
  lump(x, y, 11.4, 10, C[5], body(C, x, y, 11.4, 10, (i, j) => { const q = mod(i + (Math.floor((j + 60) / 4) % 2) * 3 + 60, 6), m = mod(j + 60, 4); return q === 0 && m < 3 ? -2 : q === 1 && m < 2 ? 1 : 0; }), { ...flat, bare: true, n: 2.4, k: 0.1, ph: v });
});

// ---- on the screen
const set = (ctx, p, x, y, cx, cy, d = 4, flip = false) => stamp(ctx, p, x, y + M * d, cx, cy, d, flip);
/** Breath or steam going up from (x, y) of the world: n puffs, `fast` a tick, thinning out by `high`. */
function breath(ctx, x, y, cx, cy, clock, n, fast, high, wide, col = '255,240,228') {
  for (let k = 0; k < n; k++) { const u = (clock * fast + k * high / n) % high, t = u / high, s = Math.round(1 + t * 3) * 4, X = Math.round((x + (hash(k, 2, 9) - 0.5) * wide * (0.6 + t) + Math.sin(t * 5 + k) * 8) / 4) * 4 - cx, Y = Math.round((y - u) / 4) * 4 - cy; ctx.fillStyle = `rgba(${col},${(0.5 * (1 - t)).toFixed(2)})`; ctx.fillRect(X - s, Y, s * 2, s); ctx.fillRect(X - s / 2 - 2, Y - 4, s + 4, s + 8); }
}
/** Half clear while the one who looks stands behind it. */
const through = (ctx, v, x, y, w, h, fn) => { const up = v ? y - v.y : 0; if (v && up > 10 && up < h - 34 && Math.abs(v.x - x) < w) { ctx.globalAlpha = 0.5; fn(); ctx.globalAlpha = 1; } else fn(); };

/** Is this sight only ground, so that whoever walks there is always in front of it? */
export const lies = i => i === 2 || i === 5;
export function drawSight(ctx, i, x, y, cx, cy, clock, moving, viewer) {
  const r = S.region(x, y), wave = Math.floor(clock / (moving ? 5 : 40)) % 4;
  if (i === 0) set(ctx, lash(r), x, y, cx, cy);
  else if (i === 1) through(ctx, viewer, x, y, 100, 170, () => set(ctx, bouncer(r, moving && wave % 2 ? 2 : wave === 1 ? 1 : 0), x, y, cx, cy));
  else if (i === 2) { set(ctx, spring(r, Math.floor(clock / 16) % 3), x, y, cx, cy); breath(ctx, x, y - 40, cx, cy, clock, 4, 0.7, 130, 130, '232,252,250'); }
  else if (i === 3) through(ctx, viewer, x + 20, y, 56, 390, () => set(ctx, splinter(r), x, y, cx, cy));
  else if (i === 4) set(ctx, tickle(r, moving ? [0, 1, 0, -1][wave] : wave === 1 ? 1 : 0), x, y, cx, cy);
  else set(ctx, drum(r, moving ? 1 + Math.floor(clock / 5) % 3 : 0), x, y, cx, cy);
}
/** How far over the foot of each curio its name goes. */
export const OVER = { launch: 142, door: 214, gift: 160, guide: 250, show: 190 };
export function drawCurio(ctx, sort, x, y, cx, cy, clock, on, viewer) {
  const r = S.region(x, y), slow = Math.floor(clock / 34) % 4;
  through(ctx, viewer, x, y, sort === 'guide' ? 40 : 84, OVER[sort] - 40, () => {
    if (sort === 'launch') { set(ctx, sneeze(r, on > 0 ? 2 : slow === 1 ? 1 : 0), x, y, cx, cy); breath(ctx, x, y - 80, cx, cy, clock, on > 0 ? 9 : 2, on > 0 ? 6 : 0.8, on > 0 ? 200 : 70, on > 0 ? 90 : 24); }
    else if (sort === 'door') set(ctx, mouth(r, Math.floor(clock / 18) % 3), x, y, cx, cy);
    else if (sort === 'gift') { set(ctx, blebs(r, on > 0 ? 2 : slow === 1 ? 1 : 0), x, y, cx, cy); if (on > 0) breath(ctx, x, y - 50, cx, cy, 150 - on, 5, 1, 150, 110, '250,222,150'); }
    else if (sort === 'guide') set(ctx, digit(r, on > 0 ? (Math.floor(clock / 14) % 2 ? 1 : -1) : hash(x, y, 4) < 0.5 ? 1 : -1), x, y, cx, cy);
    else { const k = on > 0 ? Math.round(1.5 - 1.5 * Math.cos(clock * 0.05)) : 0; set(ctx, yawner(r, k), x, y, cx, cy); if (k > 1) breath(ctx, x, y - 90, cx, cy, clock, 5, 1.6, 170, 60); }
  });
}
export function drawFind(ctx, t, cx, cy, clock, hit) {
  const v = Math.floor(t.h * 40) % 4; ctx.fillStyle = 'rgba(40,16,30,0.28)'; ctx.fillRect(Math.round(t.x) - cx - (t.what === 'coins' ? 30 : t.what === 'cache' ? 36 : 66), Math.round(t.y) - cy - 3, t.what === 'coins' ? 66 : t.what === 'cache' ? 84 : 144, 9);
  if (t.what === 'coins') { set(ctx, grains(v), t.x, t.y, cx, cy, 3); const k = Math.floor(clock / 9 + t.h * 90) % 16; if (k < 2) { ctx.fillStyle = '#ffffff'; const X = Math.round(t.x) - cx - 6 + v * 3, Y = Math.round(t.y) - cy - 21; ctx.fillRect(X, Y - 3, 3, 9); ctx.fillRect(X - 3, Y, 9, 3); } }
  else if (t.what === 'cache') set(ctx, pouch(S.region(t.x, t.y)), t.x, t.y, cx, cy, 3);
  else set(ctx, scab(v % 2), t.x + (hit ? Math.round(Math.sin(clock * 0.8)) * 3 : 0), t.y, cx, cy, 3);
}
export function drawTame(ctx, c, x, y, up, clock) { // (x, y) on the screen
  const f = Math.floor(clock / [7, 16, 9, 1][c.k]) % 2, p = c.k === 0 ? moth(f) : c.k === 1 ? worm(f) : c.k === 2 ? mite(f) : hopper(up > 4 ? 1 : 0, c.key.length % 2); set(ctx, p, x, y - up, 0, 0, 3, c.face < 0);
}
