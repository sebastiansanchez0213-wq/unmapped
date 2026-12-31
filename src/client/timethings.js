// What stands about on Tempus: rocks the weather left over, trees by the water, dead ones where the water went, and the
// small things that grow or lie between them. Every rock is cut from the same beds as the ground. Six pixels to a dot.

import { picture, noise, tone, hash, bar, lump, poly, rect, raw, inPoly } from './dots.js';
import { RAMP } from './timeground.js';

export const D = 6, FOOT = 5; // (five dots are left free under the foot)
export const made = (key, w, h, paint) => picture(`time ${key}`, w, h, () => paint(w >> 1, h - FOOT, w, h));
export const at = (P, k) => P[k < 0 ? 0 : k > 5 ? 5 : Math.round(k)], ramp = c => [-0.52, -0.34, -0.17, 0, 0.15, 0.4].map(k => tone(c, k)), S = RAMP.stone;
export const BARK = ramp('#7b5f4c'), BONE = ramp('#a48d78'), BLACK = ramp('#5d473f'), LEAF = [ramp('#7c8148'), ramp('#6c7a48'), ramp('#8f8a4c'), ramp('#867d4e')], REED = ramp('#8a9152');

// ---- rock
export { S as STONES };
const SUN = 2.3; // where the light comes from, going round from the right (0) by the front to the left (pi)
/** A canvas of dots that knows what stands in front of what. */
export const stage = (w, h) => { const far = new Float32Array(w * h).fill(-1e9), dots = new Array(w * h).fill(null); return { w, h, put(x, y, d, c) { if (x >= 0 && y >= 0 && x < w && y < h && d >= far[y * w + x]) { far[y * w + x] = d; dots[y * w + x] = c; } }, dots }; };
/** Put it on the picture, with a dark line round it everywhere but along the ground. */
export function set(s, edge, low) {
  const is = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.dots[y * s.w + x];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = is(x, y); if (c) raw(x, y, c); else if (y < low && (is(x - 1, y) || is(x + 1, y) || is(x, y + 1))) raw(x, y, edge); }
}
/** A standing rock, as if turned on a wheel and then worn. prof(z): how far out it stands at each height; nook(a, z): the share of that which is worn away; look(a, z, lit): a dot's colour. */
export function turned(s, cx, b, Z, prof, nook, look, lid, flat = 0.36) {
  const y0 = b - flat * prof(0), out = (a, z) => prof(z) * (1 - nook(a, z));
  for (let z = 0; z <= Z; z += 0.5) {
    const n = Math.ceil(prof(z) * 5) + 8, z1 = Math.min(Z, z + 0.5), lean = Math.max(-0.6, Math.min(1.2, (prof(Math.max(0, z - 0.5)) - prof(z1)) / 1));
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, r = out(a, z), d = Math.sin(a) * r, na = a - Math.atan2((out(a + 0.05, z) - out(a - 0.05, z)) / 0.1, r), lit = Math.cos(na - SUN) * 0.95 + lean * 0.4 - 0.1, X = Math.round(cx + Math.cos(a) * r - 0.5), Y = Math.round(y0 - z + flat * d), Y1 = Math.round(y0 - z1 + flat * Math.sin(a) * out(a, z1)), c = look(a, z, lit); for (let v = Math.max(Y, Y1); v >= Math.min(Y, Y1); v--) s.put(X, v, d, c); }
  }
  const R = prof(Z) + 1; for (let v = Math.floor(y0 - Z - flat * R); v <= y0 - Z + flat * R; v++) for (let u = Math.floor(cx - R); u <= cx + R; u++) { const dx = u + 0.5 - cx, dy = (v + 0.5 - y0 + Z) / flat, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), e = out(a, Z); if (r <= e) s.put(u, v, dy, lid(u, v, r / e)); }
}
/** Its beds, from the top down: [how thick, which stone]. */
const BEDS = [[[3, 4], [4, 3], [2, 2], [7, 1], [3, 5], [6, 3], [9, 6], [5, 2], [9, 1]], [[4, 5], [2, 3], [6, 6], [3, 4], [5, 2], [3, 3], [8, 1], [4, 5], [9, 6]], [[2, 3], [6, 1], [2, 4], [4, 3], [8, 2], [3, 6], [5, 5], [9, 1]], [[5, 6], [2, 3], [4, 2], [2, 3], [7, 7], [4, 5], [6, 3], [9, 1]]];
/** A dot of a rock's wall: its bed, the seam under each bed, and the cracks that run down it. */
export const wall = (beds, Z, s) => (a, z, lit) => {
  let t = Z - z + (noise(a * 9, s, 3, 81) - 0.5) * 1.8 + Math.cos(a) * 0.9, k = 0; while (k < beds.length - 1 && t > beds[k][0]) { t -= beds[k][0]; k++; }
  const seam = t < 0.8 && k > 0, col = hash(Math.floor(a * 13 + noise(z, s, 9, 82) * 1.2), Math.floor(z / 11) + k, 83 + s); return at(S[beds[k][1]], seam ? 0.6 + lit * 0.6 : 2.4 + lit * 2 + (col < 0.13 ? -1.6 : col > 0.88 ? 0.7 : 0));
};
/** Loose stone at its foot, up to height t. */
export const skirt = (P, t, s, rest) => (a, z, lit) => { if (z > t + (noise(a * 6, s, 2, 84) - 0.5) * 5) return rest(a, z, lit); const h = hash(Math.floor(a * 16 + (Math.floor(z / 2) % 2) * 0.5), Math.floor(z / 2), 85 + s); return at(P, 2.6 + lit * 1.3 + (h < 0.24 ? -1.4 : h > 0.8 ? 1.2 : 0)); };
export const lines = P => z => { for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const [a, r] = P[i - 1], [b, q] = P[i]; return r + (q - r) * (z - a) / (b - a || 1); } return P.at(-1)[1]; };
export const worn = (s, much, fine = 0.05) => (a, z) => (noise(a * 5.2, s * 3, 1, 86) ** 1.5) * much + (noise(a * 14, z / 16 + s, 1, 87) - 0.4) * fine;
export const flatTop = (P, s) => (u, v, r) => at(P, r > 0.93 ? 5 : noise(u, v, 9, 88 + s) > 0.6 ? 4 : hash(u, v, 89) < 0.05 ? 2 : 3);
export const EDGE = '#45303a';

// ---- trees
/** A crown: boughs [x, y, rx, ry], each of them a good many small masses of leaves, with the light on their upper left and gaps where you see through. */
export function crown(boughs, P, s, w, h) {
  const g = new Array(w * h).fill(null), has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y * w + x], bunches = [];
  boughs.forEach(([x, y, rx, ry], n) => { const m = Math.max(3, Math.round(rx * ry / 7.5)); for (let i = 0; i < m; i++) { const a = hash(n, i, 91 + s) * 6.283, r = Math.sqrt((i + 0.5) / m) * 0.86; bunches.push([x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry, 3 + hash(n, i, 92 + s) * 2.6, 2 + hash(n, i, 93 + s) * 1.5, (Math.sin(a) * 0.75 + Math.cos(a) * 0.45) * r]); } });
  bunches.sort((p, q) => p[1] - q[1]); // (the lower ones hang in front)
  for (const [x, y, rx, ry, low] of bunches) for (let v = Math.floor(y - ry - 1); v <= y + ry + 1; v++) for (let u = Math.floor(x - rx - 1); u <= x + rx + 1; u++) {
    const a = (u + 0.5 - x) / rx, b = (v + 0.5 - y) / ry; if (u < 0 || v < 0 || u >= w || v >= h || a * a + b * b > 1 + (hash(u, v, 94 + s) - 0.5) * 0.7) continue;
    const q = low * 0.62 + (b * 0.8 + a * 0.42) * 0.72 + (hash(u, v, 95 + s) - 0.5) * 0.3; g[v * w + u] = at(P, q < -0.72 ? 5 : q < -0.22 ? 4 : q < 0.34 ? 3 : q < 0.72 ? 2 : 1);
  }
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const c = has(u, v); if (c) raw(u, v, c); else if (has(u, v - 1)) raw(u, v, P[0]); else if (has(u - 1, v) || has(u + 1, v) || has(u, v + 1)) { if (hash(u, v, 96 + s) < 0.7) raw(u, v, P[1]); } }
}
const bark = P => (u, v, c) => { const h = hash(u, v >> 2, 96); return h < 0.26 ? P[1] : h > 0.86 ? P[4] : c; };
export const limb = (pts, P) => bar(pts, P[3], bark(P), { edge: P[0], light: 0.16, shade: 0.22 });
/** Blades of grass against the foot of something. */
const blades = (x0, x1, b, P, s, n = 7) => { for (let k = 0; k < n; k++) { const x = Math.round(x0 + (k + hash(k, s, 97)) / n * (x1 - x0)), l = 2 + Math.floor(hash(k, s, 98) * 3); for (let v = 0; v < l; v++) raw(x + (v > 1 ? (k % 2 ? 1 : -1) : 0), b + 1 - v, at(P, 1 + v)); } };

const TREES = [ // [its limbs, its crown]
  [[[[0, 0, 4], [1, 14, 3.2], [-2, 26, 2.6]], [[0, 20, 2.4], [-12, 32, 1.6], [-20, 38, 1]], [[-1, 24, 2.4], [9, 35, 1.6], [19, 42, 1]], [[-2, 26, 2], [-1, 40, 1.2], [3, 50, 0.8]]], [[-21, 41, 12, 5], [-8, 40, 10, 4.5], [20, 45, 13, 5.5], [8, 43, 9, 4], [-10, 52, 13, 5.5], [9, 55, 14, 5.5], [0, 61, 11, 4.5]]],
  [[[[0, 0, 4.4], [-1, 12, 3.6], [2, 24, 3], [1, 34, 2.2]], [[1, 22, 2.4], [-11, 34, 1.6], [-15, 44, 1]], [[2, 26, 2.4], [13, 37, 1.6], [17, 48, 1]]], [[-16, 40, 10, 8], [16, 43, 11, 8], [0, 42, 12, 8], [-9, 54, 11, 8], [10, 57, 11, 8], [0, 66, 10, 7]]],
  [[[[0, 0, 3.8], [3, 12, 3.2], [9, 24, 2.6], [12, 34, 2]], [[6, 18, 2.2], [-4, 30, 1.6], [-12, 35, 1]], [[11, 32, 1.8], [22, 40, 1.2], [27, 44, 0.8]]], [[-14, 38, 11, 4.8], [-2, 36, 8, 4], [27, 47, 11, 5], [12, 42, 12, 5], [2, 49, 13, 5.5], [18, 56, 12, 5], [8, 60, 9, 4]]],
  [[[[0, 0, 3.6], [-1, 14, 3], [1, 28, 2.4], [0, 44, 1.6], [1, 58, 0.8]], [[0, 22, 1.8], [-9, 30, 1]], [[0, 28, 1.8], [10, 38, 1]]], [[-9, 33, 8, 6], [9, 38, 8, 6], [0, 41, 9, 7], [-7, 50, 8, 6.5], [7, 54, 8, 6.5], [0, 62, 8, 6.5], [1, 72, 6, 6]]],
];
const SNAGS = [
  [[[0, 0, 4], [-1, 12, 3], [3, 24, 2.4], [1, 36, 1.6], [4, 46, 0.7]], [[1, 18, 2], [-9, 27, 1.4], [-13, 38, 0.8], [-20, 42, 0.5]], [[2, 26, 1.8], [13, 34, 1.2], [15, 44, 0.6]], [[-9, 27, 1], [-18, 27, 0.6]], [[12, 33, 0.9], [21, 36, 0.5]]],
  [[[0, 0, 3.6], [2, 10, 3], [0, 20, 2.4], [-5, 31, 1.6], [-4, 40, 0.8]], [[1, 15, 2], [11, 23, 1.4], [20, 26, 0.7]], [[-2, 24, 1.6], [5, 33, 1], [6, 41, 0.5]], [[11, 23, 1], [15, 32, 0.6]], [[-5, 31, 1], [-14, 35, 0.6]]],
  [[[0, 0, 4.4], [1, 10, 3.6], [-1, 17, 3], [1, 22, 1.4]], [[0, 12, 2.2], [-10, 18, 1.4], [-17, 17, 0.8]], [[1, 15, 1.8], [9, 24, 1.1], [10, 32, 0.5]]],
];
const branches = (list, x, b, P) => { for (const l of list) limb(l.map(([a, h, w]) => [x + a, b - h, w]), P); };

/** Every big thing's picture: BIG[kind](which of its four looks). */
export const BIG = {
  butte: v => made(`butte ${v}`, 84, 80, (x, b, w, h) => {
    const [R, Z] = [[23, 40], [27, 34], [19, 47], [25, 43]][v], s = stage(w, h), prof = [lines([[0, R + 11], [5, R + 6], [10, R + 2], [11, R], [Z * 0.56, R - 1.4], [Z * 0.58, R - 4.5], [Z * 0.66, R - 6], [Z * 0.68, R - 7], [Z, R - 8]]), lines([[0, R + 9], [4, R + 5], [8, R + 1.5], [9, R], [Z - 9, R - 2], [Z - 8, R - 4], [Z, R - 5]]), lines([[0, R + 13], [7, R + 6], [14, R], [15, R - 2], [Z * 0.7, R - 4], [Z * 0.72, R - 7], [Z, R - 8.5]]), lines([[0, R + 11], [6, R + 5], [11, R + 1], [12, R - 1], [Z * 0.42, R - 2], [Z * 0.44, R - 5], [Z * 0.76, R - 7], [Z * 0.78, R - 10], [Z, R - 11]])][v];
    turned(s, x, b, Z, prof, worn(v + 2, 0.3), skirt(S[1], [8, 6, 12, 9][v], v, wall(BEDS[v], Z, v)), flatTop(S[BEDS[v][0][1]], v)); set(s, EDGE, b - 9); scatter(x, b, R + 12, v, S[1]);
  }),
  mesa: v => made(`mesa ${v % 2}`, 138, 76, (x, b, w, h) => {
    const s = stage(w, h), k = v % 2, Z = k ? 30 : 34, prof = k ? lines([[0, 60], [4, 55], [8, 51], [9, 49], [Z * 0.62, 47], [Z * 0.64, 43], [Z, 41]]) : lines([[0, 61], [6, 53], [11, 49], [12, 46], [Z * 0.5, 45], [Z * 0.52, 41], [Z * 0.8, 40], [Z * 0.82, 37], [Z, 36]]);
    turned(s, x, b, Z, prof, worn(v + 7, 0.24, 0.035), skirt(S[1], k ? 6 : 9, v + 4, wall(BEDS[k ? 3 : 0], Z, v + 4)), flatTop(S[BEDS[k ? 3 : 0][0][1]], v), 0.32); set(s, EDGE, b - 14); scatter(x, b, 58, v + 4, S[1]);
  }),
  spires: v => made(`spires ${v}`, 64, 70, (x, b, w, h) => { // each kept its hat, and the hat kept it
    const s = stage(w, h), L = [[[-15, 6, 5, 26], [9, 8, 6, 34], [-3, 2, 7, 46], [17, 1, 5, 22]], [[-8, 7, 6, 40], [8, 5, 7, 50], [18, 1, 5, 28], [-18, 1, 5, 20]], [[0, 5, 7, 38], [-13, 1, 6, 30], [13, 1, 6, 44]], [[-10, 5, 7, 48], [6, 3, 6, 32], [17, 0, 5, 24], [-20, 0, 4, 17]]][v];
    for (const [n, [a, up, R, Z]] of L.sort((p, q) => q[1] - p[1]).entries()) turned(s, x + a, b - up, Z, lines([[0, R + 4], [3, R + 2], [6, R], [Z * 0.4, R - 1.6], [Z * 0.55, R - 0.6], [Z - 8, R - 2.6], [Z - 6, R - 2.8], [Z - 5, R + 0.4], [Z - 2, R + 0.8], [Z, R - 2]]), worn(v * 5 + n, 0.22, 0.08), skirt(S[2], 3, n, wall([[6, 4], [4, 3], [6, 2], [4, 3], [8, 1], [3, 5], [9, 2]], Z, v * 4 + n)), flatTop(S[4], n), 0.4); // (the farther ones first)
    set(s, EDGE, b - 8); scatter(x, b, 22, v + 9, S[2]);
  }),
  arch: v => made(`arch ${v % 2}`, 104, 66, (x, b, w, h) => {
    const s = stage(w, h), m = v % 2 ? -1 : 1, look = wall(BEDS[v % 2 ? 1 : 0], 46, v + 3), hole = u => { const t = (u - x - 3 * m) / 25; return Math.abs(t) < 1 ? 30 * Math.sqrt(1 - t * t) ** 0.8 + (noise(u, v, 7, 99) - 0.5) * 3 : -1; }, roof = u => { const t = (u - x) * m; return 43 - (t < 0 ? (t / 42) ** 4 * 14 : (t / 44) ** 3 * 20) + (noise(u, v, 11, 100) - 0.5) * 4; }, side = z => 38 + (z < 9 ? (9 - z) * 0.9 : 0) - (z > 30 ? (z - 30) * 0.3 : 0);
    for (let u = 0; u < w; u++) for (let v0 = 0; v0 < h; v0++) { const z = b - v0, l = side(z) + (noise(z, u < x ? 1 : 2, 8, 101) - 0.5) * 5; if (z < 0 || z > roof(u) || Math.abs(u - x) > l) continue; const H = hole(u); if (z < H) { if (z > H - 4 && H > 6 && (u - x) * 1 < 12) s.put(u, v0, 0, at(S[7], z > H - 2 ? 0 : 1)); continue; } // you see a little of its underside
      const e = noise(u, 3 + v, 7, 102) - noise(u - 2, 3 + v, 7, 102), top = z > roof(u) - 1.4, lit = -(u - x) / 60 + e * 5 + (H > 0 && z < H + 1.6 ? -0.8 : 0); s.put(u, v0, 1, top ? at(S[BEDS[v % 2 ? 1 : 0][0][1]], 5) : z < 6 + (noise(u, 5, 5, 103) - 0.5) * 6 ? skirt(S[1], 99, v, null)(u / 9, z, lit) : look(u / 44, z, lit)); }
    set(s, EDGE, b - 3); scatter(x - 34, b, 14, v + 20, S[1]); scatter(x + 34, b, 14, v + 22, S[1]);
  }),
  boulder: (v, k = 0) => made(`boulder ${v} ${k}`, 44, 36, (x, b, w, h) => { const P = [S[2], ramp('#96897a'), S[7]][k], s = stage(w, h), L = [[[1, 1, 13, 17], [-12, 0, 5, 6]], [[-6, 2, 11, 14], [9, 0, 8, 8]], [[5, 2, 12, 12], [-9, 0, 8, 9], [15, 0, 4, 4]], [[-1, 0, 16, 11]]][v]; for (const [a, up, R, Z] of L) block(s, x + a, b - up, R, Z, P, v * 7 + a + 20); set(s, EDGE, b - 3); scatter(x, b, 15, v + 30, P, 3); if (k === 1) blades(x - 14, x + 14, b + 1, RAMP.straw, v, 6); }),
  fin: v => made(`fin ${v}`, 92, 40, (x, b, w, h) => { // stone the sand has blown over for so long that it has the shape of the wind
    const s = stage(w, h), m = v % 2 ? -1 : 1, Z = [20, 15, 24, 17][v], P = S[[2, 5, 1, 7][v]]; for (let u = -40; u <= 40; u++) { const t = (u * m + 40) / 80, H = Z * Math.max(0, t < 0.24 ? (t / 0.24) ** 0.5 : (1 - (t - 0.24) / 0.76) ** 1.15) + (noise(u + 90, v, 9, 104) - 0.5) * 3 * Math.sin(t * Math.PI); for (let z = 0; z <= H; z++) { const g = (z + u * 0.09 * m + (noise(u + 60, z, 12, 105) - 0.5) * 3) % 5, top = z > H - 1.3, face = z / (H + 1); s.put(x + u, b - z - Math.round(Math.sin(t * Math.PI) * -1), 1, at(P, top ? 5 : g < 1 ? 1 : 2.2 + face * 1.6 + (u * m < -22 ? 0.8 : 0) - (hash(u + 50, z >> 1, 106) < 0.08 ? 1 : 0))); } }
    set(s, EDGE, b - 1); for (let u = -44; u <= 44; u++) { const H = Math.round(2.4 * noise(u + 50, v, 11, 107) + (u * m > 14 ? 2.5 : 0)); for (let z = 0; z < H; z++) raw(x + u, b + 1 - z, at(RAMP.sand, z === H - 1 ? 4 : 3)); }
  }),
  tree: (v, k = 0) => made(`tree ${v} ${k}`, 84, 86, (x, b, w, h) => { const [B, L] = TREES[v]; for (const [a, r] of [[-8, 1], [7, 1.2], [-3, 1.8], [4, 1.6]]) limb([[x + a, b + 1, r * 0.6], [x + a * 0.3, b - 5, r + 1]], BARK); branches(B, x, b, BARK); crown(L.map(([a, up, rx, ry]) => [x + a, b - up, rx, ry]), LEAF[k], v * 7 + k, w, h); blades(x - 11, x + 11, b + 1, k > 1 ? RAMP.straw : RAMP.grass, v, 8); }),
  snag: (v, k = 0) => made(`snag ${v} ${k}`, 60, 58, (x, b) => { const P = [BONE, BLACK][k % 2]; for (const [a, r] of [[-8, 0.8], [8, 1], [-3, 1.6]]) limb([[x + a, b + 1, r * 0.5], [x + a * 0.3, b - 4, r + 0.8]], P); branches(SNAGS[v % 3], x, b, P); }),
  log: v => made(`log ${v}`, 84, 30, (x, b) => { // a tree that has been stone for longer than there have been clocks
    const m = v % 2 ? -1 : 1, P = S[[4, 7, 1, 4][v]], E = P[0], tex = (u, w, c) => { const h = hash(u >> 2, w, 108); return h < 0.24 ? P[2] : h > 0.86 ? P[4] : c; }; for (const [a, l, r, y] of [[-30, 15, 5.4, 2], [-10, 19, 6, 0], [14, 14, 5, 1], [32, 6, 4.4, 2]]) { const u = x + a * m, y1 = b - r - y * 0.4, y0 = y1 - 1.4 * m; bar([[u - l / 2, y0, r], [u + l / 2, y1 + 1, r * 0.96]], P[3], tex, { edge: E, light: 0.26, shade: 0.3 }); const e = u + l / 2 * (m > 0 ? 1 : -1), ey = m > 0 ? y1 + 1 : y0; lump(e, ey, r * 0.62, r, S[3][4], (p, q) => { const d = Math.hypot((p + 0.5 - e) / 0.62, q + 0.5 - ey) / r; return d < 0.25 ? S[6][2] : d < 0.45 ? S[3][5] : d < 0.62 ? S[5][3] : d < 0.8 ? S[4][3] : S[3][3]; }, { edge: E, n: 2.2, k: 0, light: 0, shade: 0.1 }); }
    scatter(x, b, 36, v + 40, P, 6); }),
};
/** A block of stone, broken off square: a flat top in the light, one side half in it, one side out of it. */
export function block(s, cx, b, R, Z, P, q) {
  const j = (k, much) => (hash(k, q, 110) - 0.5) * much, m = hash(9, q, 110) < 0.5 ? 1 : 0.86, p = (x, z) => [cx + x * R, b - z * Z];
  const A = p(-1 + j(0, 0.1), 0.16), B = p(-0.9 + j(1, 0.16), 0.6 + j(2, 0.16)), C = p(-0.44 + j(3, 0.3), 1), E = p(0.36 + j(4, 0.3), m), F = p(0.92 + j(5, 0.1), 0.52 + j(6, 0.2)), G = p(1 + j(7, 0.06), 0.14), H = p(0.5 + j(8, 0.2), -0.04), I = p(-0.55 + j(10, 0.2), -0.03), M = p(0.02 + j(11, 0.36), 0.5 + j(12, 0.16)), N = p(0.12 + j(13, 0.36), -0.05);
  const all = [A, B, C, E, F, G, H, N, I], top = [B, C, E, F, M], left = [A, B, M, N, I];
  for (let v = Math.floor(b - Z) - 1; v <= b + 1; v++) for (let u = Math.floor(cx - R) - 1; u <= cx + R + 1; u++) {
    const x = u + 0.5, y = v + 0.5; if (!inPoly(all, x, y)) continue; const h = hash(u, v, 111 + q), n = noise(u + 40, v * 1.7, 5, 112 + q), low = v > b - 2 ? 1 : 0;
    s.put(u, v, 1, inPoly(top, x, y) ? at(P, n > 0.62 ? 5 : h < 0.06 ? 3 : 4) : inPoly(left, x, y) ? at(P, 3 - low - (n < 0.26 || h < 0.05 ? 1 : 0)) : at(P, 2 - low - (n < 0.3 ? 1 : 0) + (h > 0.95 ? 1 : 0)));
  }
}
/** Stones that came off it, round its foot. */
export function scatter(x, b, r, s, P, n = 7) {
  for (let k = 0; k < n; k++) { const a = hash(k, s, 116) * Math.PI, w = 2 + Math.floor(hash(k, s, 117) * 3), h = w > 3 ? 3 : 2, u = Math.round(x + Math.cos(a) * r * (0.86 + hash(k, s, 118) * 0.3)), v = Math.round(b - 1 + (Math.sin(a) - 0.72) * 5); rect(u, v - h + 1, w, h, P[3]); rect(u, v - h + 1, w - 1, 1, P[5]); rect(u + w - 1, v - h + 1, 1, h, P[1]); rect(u, v, w, 1, P[1]); }
}

// ---- the small things, that can be cut or picked. SMALL[kind](which of three looks, is it in fruit); the kinds are those of sim/tempus.js
const shards = (x, b, l, P) => { for (const [a, h, k, w = 2] of l) { poly([[x + a - w, b + 1], [x + a + w, b + 1], [x + a + k + 0.6, b - h], [x + a + k - 0.6, b - h]], P[3], (u, v, c) => (u > x + a + k * 0.5 ? P[2] : c), { edge: P[0], light: 0.3, shade: 0.1 }); } };
const ICE = ramp('#a9bcbc'), GLASS = ramp('#c0b48e'), PALE = ramp('#c9cbbb'), CAP = ramp('#a08874'), POD = ramp('#86668a'), WAX = ramp('#a3a582');
export const SMALL = {
  0: v => made(`young ${v}`, 34, 42, (x, b, w, h) => { limb([[x, b, 1.4], [x + (v - 1), b - 10, 1.1], [x + (v - 1) * 2, b - 20, 0.8]], BARK); if (v < 2) limb([[x, b - 9, 0.9], [x - 6, b - 16, 0.5]], BARK); crown([[[-6, 18, 6, 4], [5, 20, 7, 4.4], [-1, 26, 7, 4.6]], [[-5, 17, 6, 4.4], [6, 21, 6, 4], [1, 28, 6, 4.4], [-2, 22, 6, 4]], [[4, 18, 7, 4], [-5, 21, 6, 4], [3, 26, 6, 4]]][v].map(([a, up, rx, ry]) => [x + a, b - up, rx, ry]), LEAF[v], v + 50, w, h); blades(x - 5, x + 5, b + 1, RAMP.straw, v + 3, 4); }),
  1: v => made(`caps ${v}`, 24, 18, (x, b) => { for (const [a, h, w] of [[[4, 4, 4], [-5, 6, 4.6], [0, 2, 3]], [[-3, 5, 5], [6, 3, 3.4]], [[-6, 3, 3.6], [1, 6, 4.4], [7, 3, 3]]][v]) { rect(x + a - 1, b - h, 2, h + 1, '#cbbba2'); rect(x + a, b - h, 1, h + 1, '#a08e7c'); lump(x + a, b - h - 0.5, w, w * 0.52, CAP[3], (u, y, c) => (y > b - h ? CAP[1] : u < x + a - w * 0.2 ? CAP[4] : c), { edge: CAP[0], k: 0, n: 2.2, light: 0.2 }); } }),
  2: v => made(`stones ${v}`, 30, 20, (x, b, w, h) => { const s = stage(w, h), P = v === 1 ? S[2] : ramp('#94857a'); for (const [a, up, R, Z] of [[[-5, 1, 6, 7], [5, 0, 5, 5]], [[0, 0, 7.4, 6], [-8, 0, 3.4, 3]], [[3, 1, 6, 8], [-6, 0, 4.4, 4]]][v]) block(s, x + a, b - up, R, Z, P, v * 5 + a); set(s, EDGE, b); }),
  3: v => made(`dune glass ${v}`, 24, 20, (x, b) => { shards(x, b, [[[-4, 6, -2, 1.6], [0, 11, 1, 2], [5, 7, 2, 1.6]], [[-2, 9, -2, 2], [3, 12, 2, 1.8]], [[-5, 5, -1, 1.4], [-1, 9, -1, 1.8], [4, 10, 2, 1.8]]][v], GLASS); for (let u = -9; u < 10; u++) if (hash(u, v, 119) < 0.7) raw(x + u, b + 1, RAMP.sand[4]); }),
  8: v => made(`frost ${v}`, 28, 22, (x, b, w, h) => { const s = stage(w, h); block(s, x + 1, b, 8, 4, S[7], v + 60); set(s, EDGE, b); shards(x, b - 3, [[[-4, 7, -2], [0, 12, 0, 2.4], [5, 8, 2]], [[-3, 10, -1, 2.4], [3, 9, 1], [7, 5, 2, 1.6]], [[-6, 5, -2, 1.6], [-1, 9, -1], [4, 12, 1, 2.4]]][v], ICE); }),
  9: v => made(`pale glass ${v}`, 30, 24, (x, b) => shards(x, b, [[[-8, 6, -3, 2], [-3, 12, -2, 2.8], [3, 15, 1, 3], [8, 8, 3, 2.4]], [[-5, 14, -2, 3], [2, 10, 0, 2.6], [7, 6, 3, 2]], [[-7, 8, -2, 2.4], [-1, 13, 0, 3], [5, 11, 2, 2.6]]][v], PALE)),
  10: (v, full) => made(`reeds ${v} ${full}`, 34, 36, (x, b) => { for (let k = 0; k < 13; k++) { const a = (k - 6) * 1.7 + (hash(k, v, 120) - 0.5) * 2, h = 13 + hash(k, v, 121) * 15, l = (hash(k, v, 122) - 0.4) * 7; for (let t = 0; t <= h; t++) raw(x + a + l * (t / h) ** 2, b + 1 - t, at(REED, (k % 3 === 0 ? 1 : 2.4) + t / h * 2)); if (k % 4 === 1) rect(x + a + l - 0.5, b - h - 2, 2, 5, '#7a4f38'); } if (full) for (const [a, h] of [[-6, 10], [5, 13], [0, 7]]) { rect(x + a - 1, b - h, 3, 3, '#5a3a34'); rect(x + a - 1, b - h, 2, 2, '#c9a06c'); } }),
  11: (v, full) => made(`echo pods ${v} ${full}`, 32, 30, (x, b) => { const P = LEAF[1]; for (const l of [[[0, 0, 1], [-6, 9, 0.8], [-10, 17, 0.5]], [[0, 0, 1.2], [1, 12, 0.9], [6, 21, 0.5]], [[0, 2, 1], [7, 8, 0.7], [12, 12, 0.5]]]) bar(l.map(([a, h, r]) => [x + a, b - h, r]), P[2], null, { edge: P[0], light: 0.2, shade: 0.1 }); for (const [a, h] of [[-9, 13], [-4, 9], [3, 17], [8, 11], [1, 10], [11, 14]]) { raw(x + a - 1, b - h, P[4]); rect(x + a, b - h - 1, 2, 2, P[3]); } if (full) for (const [a, h] of [[-10, 15], [6, 18], [12, 9]]) lump(x + a + 0.5, b - h + 3, 2.4, 3, POD[3], null, { edge: POD[0], k: 0, n: 2.2 }); }),
  14: v => made(`wax bush ${v}`, 30, 24, (x, b) => { for (let k = 0; k < 15; k++) { const a = (k - 7) * 1.1, l = a * 0.55 + (hash(k, v, 123) - 0.5) * 2, h = 9 + hash(k, v, 124) * 8 - Math.abs(a) * 0.35; for (let t = 0; t <= h; t++) raw(x + a + l * (t / h), b + 1 - t, at(WAX, (k % 2 ? 2 : 3) + (t > h - 2 ? 2 : 0) - (t < 3 ? 1 : 0))); } }),
};
/** The hourglass bush: a dusty shrub, and its seed cases, narrow in the middle, that hang on it until you pick them. */
export const bush = (land, full) => made(`bush ${land} ${full}`, 32, 28, (x, b, w, h) => { const P = LEAF[[3, 1, 2][land]]; limb([[x, b, 1.2], [x - 4, b - 7, 0.8]], BARK); limb([[x, b, 1.2], [x + 5, b - 7, 0.8]], BARK); crown([[-6, 8, 6, 4.4], [6, 8, 6.4, 4.4], [0, 12, 7, 5], [7, 13, 4, 3]].map(([a, up, rx, ry]) => [x + a, b - up, rx, ry]), P, land + 70, w, h); if (full) for (const [a, up] of [[-7, 7], [6, 6], [0, 12]]) { rect(x + a - 1, b - up - 3, 3, 2, '#d9ab5c'); raw(x + a, b - up - 1, '#8a5f34'); rect(x + a - 1, b - up, 3, 2, '#c08a42'); raw(x + a - 1, b - up - 3, '#f0d08a'); rect(x + a - 1, b - up + 2, 3, 1, '#4e3428'); } });
