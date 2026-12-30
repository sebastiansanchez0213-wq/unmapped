// Flesheng: the giants. Bones you can walk through, stumps of great vessels, and what else the thing is made of.
// Pictures only, 4 pixels a dot, each painted once and kept.

import * as K from './dots.js';
import { PAL, trunk, ruffle, sail, rings, part, poly, bar, lump } from './fleshflora.js';

const { tone, hash, dot, rect, line, picture, rnd, int } = K;
const MADE = {};
export const giant = (k, v, c = 0) => { const [w, h, paint] = MADE[k]; return picture(`flesh ${k} ${v} ${c}`, w, h, () => { K.rough(0.2); paint(v, w >> 1, h - 8, c); K.rough(0); }); };

/** Old bone: long faint grain, a few cracks, warm where the light is. */
const bone = (x, y, c) => { const h = hash(x >> 1, y >> 3, 12); return h < 0.1 ? tone(c, -0.15) : h > 0.9 ? tone(c, 0.14) : (x * 5 + y * 3) % 47 === 0 ? tone(c, -0.34) : c; };
const BONE = '#d8c5ae', INKB = { edge: '#4a2a42' }, MEAT = '#86405f';
/** Meat that has climbed a bone from the ground up. */
const climb = (x, b, w, h) => { const s = int(0, 900), top = u => b - h * (0.28 + 0.72 * K.noise(u + s, 3, 4.2, 15)) * (1 - 0.5 * Math.abs(u - x) / w) ** 0.7; part((u, v) => Math.abs(u - x) < w + (v > b - 4 ? 3 : v > b - 8 ? 1 : 0) && v < b + 2 && v > top(u), [x - w - 3, b - h, x + w + 3, b + 2], MEAT, (u, v, c) => { const k = Math.floor((u + s + Math.sin(v * 0.3) * 1.2) / 3), m = (u + s + Math.sin(v * 0.3) * 1.2) / 3 - k; return m < 0.3 ? tone(c, -0.26) : hash(k, 1, 16) > 0.6 ? tone(c, 0.12) : c; }, { edge: '#43203a', rag: 0.1 }); };
MADE.rib = [80, 90, (v, x, b) => {
  const P = [[[38, 0, 5.6], [27, -14, 5.2], [18, -31, 5], [18, -49, 4.4], [27, -64, 3.6], [42, -74, 2.6], [55, -77, 1.1]], [[39, 0, 5.8], [29, -11, 5.4], [18, -26, 5.2], [14, -44, 4.6], [20, -61, 3.9], [34, -73, 2.9], [50, -79, 1.2]], [[39, 0, 5], [31, -10, 4.7], [24, -23, 4.4], [23, -38, 3.8], [30, -51, 3], [43, -59, 2.1], [52, -61, 1]]][v];
  bar(P.map(([a, q, w]) => [a, b + q, w]), BONE, bone, INKB); for (const [i, n] of [[2, 0], [3, 1], [4, 2]]) { const [a, q] = P[i]; line(a - 2 + n, b + q - 2, a + 1 + n, b + q - 1, tone(BONE, -0.38)); } climb(P[0][0], b, 7, 17);
}];
MADE.stub = [40, 36, (v, x, b) => { bar(v ? [[x, b, 5.6], [x - 6, b - 12, 5], [x - 9, b - 21, 4.4]] : [[x, b, 5.6], [x - 5, b - 14, 4.8]], BONE, bone, INKB); const t = v ? [x - 9, b - 22] : [x - 5, b - 15]; poly([[t[0] - 5, t[1] + 3], [t[0] - 5, t[1] - 3], [t[0] - 2, t[1]], [t[0], t[1] - 5], [t[0] + 2, t[1] - 1], [t[0] + 4, t[1] - 3], [t[0] + 5, t[1] + 3]], '#b8848a', (p, q, c) => ((p * 3 + q * 5) % 7 < 2 ? tone(c, -0.36) : c)); climb(x, b, 7, 11); }];
/** One bone of a spine, sunk in the ground: flat, walked over. They lie end to end. */
MADE.vert = [46, 40, (v, x, b) => {
  const c = '#bba598', y = b - 12, e = { edge: '#5a3450', light: 0.18, shade: 0.24, rag: 0.16 };
  poly([[x - 4, y - 14], [x + 4, y - 14], [x + 4, y + 15], [x - 4, y + 15]], '#8e6270', (u, w, q) => (w % 4 === 0 ? tone(q, -0.3) : q), { ...e, bare: true });
  for (const s of [-1, 1]) poly([[x + s * 7, y - 6], [x + s * 15, y - 10 + v * 2], [x + s * 20, y - 9 + v * 2], [x + s * 17, y - 3 + v], [x + s * 12, y + 2], [x + s * 7, y + 5]], tone(c, -0.1), bone, e);
  poly([[x - 6, y - 9], [x + 6, y - 9], [x + 9, y - 5], [x + 8, y + 6], [x + 5, y + 9], [x - 5, y + 9], [x - 8, y + 6], [x - 9, y - 5]], c, bone, e);
  rect(x - 2, y - 5, 4, 8, '#7a5662'); rect(x - 1, y - 5, 3, 2, '#4a2840'); rect(x - 5, y + 5, 10, 1, tone(c, -0.26));
}];
/** The cut end of a great vessel: a pipe in three coats, dark inside. */
MADE.vessel = [56, 66, (v, x, b) => {
  const h = [36, 44, 30][v], mid = y => x + (v - 1) * 3 * Math.sin((b - y) / h * 2.4), wide = y => 14.5 + 6 * Math.exp(-(b - y) / 5) + ((b - y) / h > 0.8 ? 1.4 : 0), c = '#a4506e', y0 = b - h;
  for (const s of [-1, 1]) for (const [a, q, w] of [[14, -5, 3.4], [9, 1, 2.8]]) bar([[x + s * a, b - 8, 4], [x + s * (a + 6), b + q * 0.5 - 2, w * 0.8], [x + s * (a + 11), b + q * 0.4 + 1, 1]], tone(c, -0.14), null, { rag: 0.2 });
  part((p, q) => q <= b && q >= y0 && Math.abs(p - mid(q)) < wide(q), [x - 22, y0, x + 22, b], c, rings(mid, wide, 8), { rag: 0.14 });
  const m = mid(y0), ring = (rx, ry, col) => part((p, q) => (Math.abs(p - m) / rx) ** 2.5 + (Math.abs(q - y0) / ry) ** 2.5 < 1, [m - rx, y0 - ry, m + rx, y0 + ry], col, (p, q, k) => (hash(p >> 1, q >> 1, 14) < 0.12 ? tone(k, -0.14) : k), { light: 0.26, shade: 0.12, rag: 0.12 });
  ring(17.5, 7.6, '#d8a0a6'); ring(14.5, 5.8, '#b85c78'); ring(11.5, 4.3, '#5c1c3c'); for (let i = -8; i <= 8; i++) for (let j = -1; j <= 3; j++) if ((Math.abs(i) / 9.5) ** 2.5 + (Math.abs(j) / 3.6) ** 2.5 < 1) dot(m + i, y0 + j, j > 1 ? '#3a0f2a' : '#22081c');
  for (let i = 0; i < 3; i++) { const q = m - 10 + i * 9, L = int(5, 13); line(q, y0 + 6, q, y0 + 6 + L, '#7c2446', 2); dot(q, y0 + 6 + L, '#e07a86'); }
}];

// ---- the forest
MADE.elder = [190, 176, (v, x, b, c) => { // a tree three trees big
  const p = PAL[c], h = 104, mid = y => x + (v ? -6 : 6) * Math.sin((b - y) / h * 2.6), wide = y => 12 + 7 * (1 - Math.min(1, (b - y) / h)) ** 1.4 + 9 * Math.exp(-(b - y) / 8);
  for (const [s, r, d, w] of [[-1, 62, -8, 6], [1, 58, -9, 6], [-1, 48, 3, 5.4], [1, 50, 4, 5.4], [-1, 28, 7, 5], [1, 26, 7, 5]]) bar([[x + s * 12, b - 22, w + 2.5], [x + s * r * 0.45, b - 11 + d * 0.4, w], [x + s * r * 0.75, b - 5 + d * 0.8, w * 0.62], [x + s * r, b + d * 0.6 - 1, 1.2]], p.root, (u, q, k) => ((u * 2 + q) % 11 === 0 ? tone(k, -0.28) : (u * 2 + q) % 11 === 1 ? tone(k, 0.14) : k));
  part((u, q) => q <= b && q >= b - h && Math.abs(u - mid(q)) < wide(q), [x - 34, b - h, x + 34, b], p.bark, rings(mid, wide, 10));
  for (const [s, y, L] of [[-1, 74, 40], [1, 82, 44], [-1, 92, 30]]) { const u = mid(b - y); bar([[u, b - y, 5.4], [u + s * L * 0.5, b - y - 12, 4], [u + s * L, b - y - 16, 2.4]], p.bark, (q, r, k) => (q % 7 === 0 ? tone(k, -0.42) : q % 7 === 1 ? tone(k, 0.2) : k)); }
  const under = (hx, hy, w, d) => sail(hx, hy, [-1, -0.74, -0.45, -0.14, 0.18, 0.48, 0.77, 1].map((q, i) => [hx + q * w + int(-1, 1), hy + d * (0.62 + 0.38 * Math.sqrt(1 - q * q)) + (i % 2) * 2]), p.lit, 6), top = mid(b - h), ty = b - h;
  under(x - 44, b - 92, 40, 30); ruffle(x - 44, b - 88, 27, 9, p.b); ruffle(x - 43, b - 96, 17, 8, p.a);
  under(x + 47, b - 100, 40, 31); ruffle(x + 47, b - 96, 28, 9, p.a); ruffle(x + 46, b - 104, 17, 8, p.b);
  under(top, ty - 16, 54, 40); ruffle(top, ty - 8, 42, 13, p.a); ruffle(top - 3, ty - 20, 31, 12, p.b); ruffle(top + 2, ty - 31, 21, 10, p.a); ruffle(top, ty - 40, 12, 8, p.b);
}];
MADE.log = [120, 52, (v, x, b, c) => { // a fallen windpipe, open at one end
  const p = PAL[c], y0 = b - 17, w = 46, lie = u => y0 + Math.sin((u - x) * 0.045 + v) * 2.5, r = u => 14 - (u - x + w) * 0.035;
  part((u, q) => u > x - w && u < x + w && Math.abs(q - lie(u)) < r(u), [x - w, y0 - 18, x + w, y0 + 18], p.bark, (u, q, k) => { const e = (q - lie(u)) / r(u), m = Math.round(u + (1 - e * e) * 3), i = ((m % 8) + 8) % 8, s = e > 0.4 ? -0.24 : e < -0.45 ? 0.12 : 0; return i === 7 ? tone(k, -0.5) : i === 6 ? tone(k, -0.26 + s / 2) : i === 0 ? tone(k, 0.22 + s) : tone(k, s); });
  part((u, q) => ((u - x + w) / 6.5) ** 2 + ((q - lie(x - w)) / 14.5) ** 2 < 1, [x - w - 7, y0 - 17, x - w + 7, y0 + 17], tone(p.bark, 0.16)); part((u, q) => ((u - x + w) / 4) ** 2 + ((q - lie(x - w)) / 11) ** 2 < 1, [x - w - 5, y0 - 13, x - w + 5, y0 + 13], '#2a0f28', null, { light: 0, shade: 0 });
  for (const [a, s] of [[-18, 7], [6, 9], [27, 7]]) ruffle(x + a + v * 3, y0 - 13, s, 4.6, a > 0 ? p.a : p.b, { n: 7 });
}];
MADE.post = [60, 96, (v, x, b, c) => { const p = PAL[c]; const [tx, ty] = trunk(x, b, 76, 5, 8.5, 0, v ? 3 : -3, p); ruffle(tx, ty + 1, 13, 7, p.a); ruffle(tx, ty - 6, 8, 5, p.b); }];
MADE.curtain = [84, 92, (v, x, b, c) => { // skin hung between two trunks, with light behind it
  const p = PAL[c], y0 = b - 76, sag = u => y0 + 8 * (1 - ((u - x) / 33) ** 2), hem = u => b - 34 + 9 * Math.abs(Math.sin((u - x) * 0.13 + v)) - 6 * (1 - ((u - x) / 33) ** 2) + (u % 5 === 0 ? 3 : 0);
  part((u, q) => Math.abs(u - x) < 33 && q > sag(u) && q < hem(u), [x - 33, y0, x + 33, b], p.lit[1], (u, q) => { const e = Math.hypot((u - x) / 30, (q - (y0 + 27)) / 24) + (hash(u >> 2, q >> 2, 22) - 0.5) * 0.14, n = Math.abs(K.noise(u, q, 13, 23 + v) - 0.5); return n < 0.035 ? tone(p.lit[0], -0.1) : p.lit[e < 0.42 ? 3 : e < 0.72 ? 2 : e < 1 ? 1 : 0]; }, { light: 0.1, shade: 0.12, edge: tone(p.lit[0], -0.5) });
  for (let u = -33; u < 33; u += 1) { rect(x + u, sag(x + u) - 2, 1, 3, u % 4 ? '#c9a8a8' : '#8a6078'); dot(x + u, sag(x + u) - 3, '#3a1a34'); }
}];
// ---- the fields
MADE.papilla = [60, 72, (v, x, b) => { // what a tongue is covered with, as tall as a house: buttons, and hooks that all lean one way
  if (v % 3 === 0) {
    const h = v ? 22 : 31, R = v ? 14 : 20, c = v ? '#a86688' : '#b56a86', y0 = b - h; part((u, q) => q <= b && q > y0 + 4 && Math.abs(u - x) < R * 0.66 + 5 * Math.exp(-(b - q) / 5), [x - R - 6, y0, x + R + 6, b], tone(c, -0.16), (u, q, k) => ((u + Math.round(Math.sin(q * 0.2) * 1.5)) % 5 === 0 ? tone(k, -0.26) : k));
    lump(x, y0 + 7, R, 9, c, (u, q, k) => { const r = Math.floor(q / 4), m = q - r * 4, a = (((u + (r & 1) * 3) % 6) + 6) % 6; return a < 3 && m < 3 ? (m === 0 ? tone(k, 0.26) : m === 2 || a === 2 ? tone(k, -0.12) : tone(k, 0.1)) : k; }, { n: 3, k: 0.05 }); for (let i = -R + 3; i < R - 2; i += 3) rect(x + i, y0 + 15 + ((i * 7) & 1), 1, 3, tone(c, -0.44)); return;
  }
  const hook = (a, h, w, c) => { const P = [[x + a, b, w], [x + a - 2, b - h * 0.32, w * 0.8], [x + a + 2, b - h * 0.62, w * 0.56], [x + a + 11, b - h * 0.86, w * 0.34], [x + a + 20, b - h, 0.8]]; bar(P, c, (u, q, k) => { const t = q + Math.round((u - x - a) * 0.5), r = ((t % 9) + 9) % 9; return b - q > h * 0.72 ? tone(k, 0.22) : r === 0 ? tone(k, -0.34) : r === 1 ? tone(k, 0.2) : k; }, { rag: 0.16 }); };
  if (v === 1) { hook(9, 34, 6, '#9a5678'); hook(-5, 58, 8, '#b0688a'); } else { hook(-14, 40, 6.4, '#9a5678'); hook(4, 50, 7, '#b0688a'); hook(12, 25, 5, '#a86080'); }
}];
MADE.leaf = [104, 60, (v, x, b) => { // a row of plates on edge, like a book left open
  for (let i = 0; i < 9; i++) { const u = x - 40 + i * 9.4, h = [24, 33, 40, 36, 43, 38, 41, 30, 21][v ? 8 - i : i], c = ['#b0688a', '#a05e80', '#ba7492'][(i * 2 + v) % 3], y = b - Math.round(Math.sin(i * 1.3 + v) * 1.5); poly([[u - 4, y], [u - 5, y - h * 0.55], [u - 1, y - h], [u + 6, y - h - 3], [u + 9, y - h * 0.6], [u + 5, y]], c, (p, q, k) => (p - u > 3.4 - (y - q) * 0.02 ? tone(k, -0.3) : (q + i * 3) % 8 === 0 ? tone(k, -0.16) : q < y - h + 4 ? tone(k, 0.2) : k)); }
  part((u, q) => Math.abs(u - x) < 47 && q <= b + 2 && q > b - 5 + 1.6 * Math.sin(u * 0.5), [x - 48, b - 8, x + 48, b + 2], '#8c4e70');
}];// ---- fat country
MADE.mound = [104, 70, (v, x, b) => { // soft terraces, one on another
  const n = [5, 4, 5][v]; let w = 44, y = b - 9; for (let i = 0; i < n; i++) { const a = x + [0, -4, 3, -2, 1][i] * (v === 1 ? -1 : 1), c = ['#b98f52', '#c69c5c', '#d2aa6a', '#dcb87a', '#e6c78c'][i]; lump(a, y, w, 10.5, c, (u, q, k) => { const g = (((u - a + i * 5 + Math.round((q - y) * 0.3)) % 13) + 13) % 13; return q > y + 5 && g === 0 ? tone(k, -0.26) : q > y + 5 && g === 1 ? tone(k, 0.14) : q < y - 5 ? tone(k, 0.12) : k; }, { n: 2.9, k: 0.05, edge: '#6a4430', light: 0.28, shade: 0.26 }); w -= [8, 9, 9, 8][i] ?? 0; y -= 9; }
}];
MADE.tallow = [72, 88, (v, x, b) => { // fat that ran down and set, in three stems grown together
  const S = [[-14, 42, 8], [13, 54, 8.5], [-2, 70, 9.5]], C = ['#c08f50', '#cb9f5e', '#d6ae6c'], S2 = v ? S.map(([a, h, w]) => [-a, h * 0.8, w]) : S;
  for (const [i, [a, h, w]] of S2.entries()) part((u, q) => { const t = (b - q) / h; return t >= 0 && t < 1 && Math.abs(u - x - a * (1 - t * 0.3)) < w * (1 - t * 0.45) + 8 * Math.exp(-(b - q) / 9) + 1.3 * Math.sin(q * 0.38 + i * 2); }, [x + a - 24, b - h, x + a + 24, b], C[i], (u, q, k) => { const j = Math.floor((u + 300) / 4), y = hash(j, i + v, 33) * h * 0.8, d = b - q - y; return d > 0 && d < 12 ? ((u + 300) % 4 < 1 ? tone(k, -0.3) : tone(k, 0.18)) : b - q > h - 8 ? tone(k, 0.3) : k; }, { edge: '#6a4430', rag: 0.12 });
  for (const [a, r] of [[-20, 7], [19, 8], [3, 9]]) lump(x + a, b - 3, r, 4.4, '#b98f52', null, { edge: '#6a4430', k: 0.06 });
}];// ---- bone country
MADE.tooth = [52, 64, (v, x, b) => {
  const T = [[[-10, 0], [-13, -14], [-12, -30], [-8, -38], [-4, -34], [0, -40], [5, -35], [9, -39], [12, -29], [13, -13], [10, 0]], [[-9, 0], [-11, -16], [-8, -32], [-2, -48], [3, -52], [6, -44], [9, -26], [10, -12], [9, 0]], [[-11, 0], [-14, -12], [-13, -24], [-9, -31], [-2, -28], [4, -32], [11, -30], [14, -20], [13, -10], [11, 0]], [[-8, 0], [-10, -12], [-8, -22], [-3, -20], [0, -27], [5, -19], [9, -21], [9, -9], [8, 0]]][v];
  poly(T.map(([a, q]) => [x + a, b + q]), '#dccdb2', (u, q, k) => { const g = b - q; if (g < 8 + ((u * 3) & 3)) return tone('#b99a86', hash(u, q, 17) < 0.2 ? -0.15 : 0); return (u * 5 + (q >> 2) * 3) % 23 === 0 ? tone(k, -0.14) : g > 24 && hash(u >> 1, q >> 1, 18) > 0.86 ? tone(k, 0.18) : k; }, { edge: '#4a2a42', light: 0.34, shade: 0.34 });
  if (v !== 1) line(x + 1, b - 30, x + 3, b - 18, '#8d7272');
  part((u, q) => Math.abs(u - x) < 17 - (b - q) * 0.4 && q <= b + 2 && q > b - 7 + 3 * Math.abs(Math.sin((u - x) * 0.32)), [x - 18, b - 8, x + 18, b + 2], '#a24a68', (u, q, k) => (hash(u >> 1, q >> 1, 19) > 0.8 ? tone(k, 0.16) : k), { edge: '#4a1c38' });
}];
/** Where a tooth was. */
MADE.socket = [40, 22, (v, x, b) => { part((u, q) => (Math.abs(u - x) / 15) ** 2.4 + (Math.abs(q - b + 6) / 7) ** 2.4 < 1, [x - 16, b - 14, x + 16, b + 2], '#a24a68', null, { edge: '#4a1c38' }); part((u, q) => (Math.abs(u - x) / 10) ** 2.4 + (Math.abs(q - b + 6) / 4) ** 2.4 < 1, [x - 11, b - 11, x + 11, b - 1], '#38102c', null, { light: 0, shade: 0, bare: true }); }];
MADE.femur = [56, 122, (v, x, b) => { // a leg bone on end
  const l = v ? -4 : 5; bar([[x, b - 8, 8], [x + l * 0.4, b - 24, 6.6], [x + l, b - 56, 6], [x + l * 0.6, b - 84, 7]], BONE, bone, INKB); for (const [a, q, r] of [[-7, -92, 9], [8, -96, 10]]) lump(x + l * 0.6 + a, b + q, r, r * 0.9, tone(BONE, a > 0 ? 0.06 : -0.06), bone, { n: 2.4, k: 0.04, ...INKB });
  line(x + l - 1, b - 40, x + l + 1, b - 62, '#8d7272'); line(x + l + 1, b - 62, x + l - 1, b - 70, '#8d7272'); climb(x, b, 12, 26);
}];
// ---- the clot marsh and the blood pools
const GLOSS = (cx, cy) => (u, q, k) => { const a = u - cx, d = q - cy; return a > -9 && a < -2 && d > -5 && d < -2 ? tone(k, 0.42) : a > -11 && a < 1 && d > -7 && d < 0 ? tone(k, 0.18) : hash(u >> 1, q >> 1, 24) > 0.93 ? tone(k, -0.14) : k; };
MADE.clot = [84, 58, (v, x, b) => { const L = [[[-17, -13, 18, 13], [16, -12, 18, 12], [0, -23, 18, 12], [-4, -8, 17, 9], [9, -33, 10, 8]], [[-12, -16, 16, 14], [15, -10, 17, 10], [-20, -7, 13, 8], [2, -8, 15, 8], [4, -25, 12, 9]], [[0, -14, 24, 14], [-18, -8, 15, 9], [19, -9, 14, 9], [-6, -28, 14, 9], [10, -26, 9, 8]]][v]; L.forEach(([a, q, r, s], i) => lump(x + a, b + q, r, s, ['#6c2040', '#7c294a', '#883454', '#762446', '#94405e'][i], GLOSS(x + a, b + q), { n: 2.6, k: 0.09, edge: '#260a1c' })); }];
MADE.ooze = [36, 72, (v, x, b) => { const h = v ? 40 : 56; bar([[x, b, 9], [x + 2, b - h * 0.4, 5.4], [x - 1, b - h * 0.75, 4], [x + 2, b - h, 1.6]], '#6a2240', (u, q, k) => (Math.floor(q / 6 + Math.sin(u) * 0.3) % 2 ? k : tone(k, -0.12))); for (let i = 0; i < 4; i++) lump(x + int(-3, 3), b - 8 - i * h * 0.21, 10 - i * 1.7, 4.4, i % 2 ? '#7e3450' : '#742a48', GLOSS(x, b - 8 - i * h * 0.21), { n: 2.4, k: 0.06, edge: '#260a1c' }); }];
MADE.basin = [100, 62, (v, x, b) => { // blood standing in a dish of its own crust
  const dish = (a, q, r, s) => { const cy = b + q, on = (e, d = 0) => (u, w) => (Math.abs(u - x - a) / (r - e)) ** 2.5 + (Math.abs(w - cy - d) / (s - e * 0.75)) ** 2.5 < 1 + 0.12 * Math.sin((u - x) * 0.4 + v * 2) * Math.cos(w * 0.5), box = [x + a - r - 3, cy - s - 3, x + a + r + 3, cy + s + 8]; part((u, w) => on(0)(u, w) || on(0)(u, w - 5), box, '#8c5662', (u, w, k) => { const g = Math.floor((w - cy) / 3); return !on(0)(u, w) ? ((u + g * 3) % 7 === 0 ? tone(k, -0.4) : tone(k, -0.24)) : k; }); part(on(1), box, '#cfa69c', (u, w, k) => ((u * 3 + w * 5) % 19 === 0 ? tone(k, -0.22) : k), { bare: true, shade: 0.2 }); part(on(4, 0.6), box, '#8a1428', (u, w, k) => { const m = K.noise(u, w * 2.2, 9, 25 + v); return m > 0.66 ? '#a81c30' : m < 0.3 ? '#701022' : k; }, { edge: '#4a0c22', light: -0.2, shade: 0 }); rect(x + a - r * 0.5, cy - s * 0.35, 6, 1, '#e07068'); rect(x + a - r * 0.5 + 8, cy - s * 0.35, 2, 1, '#e07068'); };
  for (const d of [[[14, -34, 24, 12], [-10, -17, 32, 14]], [[-16, -33, 22, 11], [12, -18, 30, 14]], [[0, -22, 40, 17]]][v]) dish(...d);
}];
// ---- the thicket
MADE.harp = [104, 92, (v, x, b) => { // cords strung from a horn to the ground
  const top = [x - 30, b - 74], P = [[x - 38, b - 5, 6.5], [x - 43, b - 26, 5.4], [x - 41, b - 54, 4.2], [x - 30, b - 74, 2.8], [x - 14, b - 82, 1.2]]; for (let i = 0; i < 7; i++) { const u = x - 24 + i * 10.2, y = b - 2 + (i & 1), a = [top[0] - 8 + i * 3.1, b - 50 - i * 4.8]; line(a[0], a[1], u, y, '#40203c', 3); line(a[0], a[1], u, y, i % 3 ? '#d8b4b0' : '#f0dccc', 1); line(a[0] + 1, a[1], u + 1, y, '#b48898', 1); lump(u, y, 3.4, 2.6, '#a24a68', null, { k: 0, edge: '#4a1c38' }); }
  bar(P, '#c4a0a0', (u, q, k) => (q % 6 === 0 ? tone(k, -0.32) : q % 6 === 1 ? tone(k, 0.18) : k), INKB); climb(x - 38, b, 8, 16);
}];
MADE.knot = [84, 58, (v, x, b) => { // a knot of muscle with its cords tied round it
  for (const s of [-1, 1]) bar([[x + s * 18, b - 14, 7], [x + s * 30, b - 5, 4], [x + s * 38, b + 1, 1.4]], '#c39aa4', (u, q, k) => ((u + q * 2) % 5 === 0 ? tone(k, -0.26) : k));
  const c = ['#8f4468', '#7d3f78', '#9c4a62'][v]; lump(x, b - 18, 31, 17, c, (u, q, k) => { const a = (u - x) / 31, m = q - b + 18 + (1 - a * a) * -9 * (v === 1 ? -1 : 1), r = Math.floor(m / 6), f = m - r * 6; return f < 1 ? tone(k, -0.34) : f < 2.2 ? tone(k, 0.2) : hash(r, 4, 26) < 0.3 ? tone(k, -0.1) : k; }, { n: 2.7, k: 0.05 });
  for (const a of [-9, 8]) part((u, q) => Math.abs(u - x - a - Math.sin((q - b) * 0.12) * 3) < 2.4 && q > b - 34 + Math.abs(a) * 0.2 && q < b - 1, [x - 20, b - 42, x + 20, b], '#d3aeb0', (u, q, k) => (q % 4 === 0 ? tone(k, -0.2) : k), { edge: '#5a2a48' });
}];
// ---- the marrow quarter
const GLOW = ['#7c3a26', '#b8642a', '#e8963a', '#ffcc6a'];
MADE.pit = [80, 52, (v, x, b) => { const cy = b - 20, on = e => (u, q) => (Math.abs(u - x) / (33 - e)) ** 2.6 + (Math.abs(q - cy) / (19 - e * 0.72)) ** 2.6 < 1 + 0.16 * Math.sin(Math.atan2(q - cy, u - x) * (4 + v) + v), box = [x - 38, cy - 23, x + 38, cy + 23]; part(on(0), box, '#a07a6a', (u, q, k) => (hash(u >> 1, q >> 1, 27) < 0.16 ? tone(k, -0.3) : k)); [[3.4, '#5a2c34'], [7, GLOW[0]], [11, GLOW[1]], [15.5, GLOW[2]]].forEach(([e, c]) => part(on(e), box, c, null, { light: -0.3, shade: -0.1, bare: true })); for (let i = 0; i < 9; i++) rect(x + int(-15, 13), cy + int(-5, 5), int(2, 4), 1, GLOW[3]); }];
MADE.sponge = [60, 96, (v, x, b) => { // bone like a sponge, with the marrow alight in it
  const h = [78, 60, 70][v], mid = y => x + 4 * Math.sin((b - y) * 0.05 + v * 2), wide = y => 12 + 5 * Math.sin((b - y) * 0.075 + v) ** 2 + 6 * Math.exp(-(b - y) / 6), hole = (u, q) => { const n = 9, j = Math.floor(q / 8), i = Math.floor((u + (j & 1) * 4.5) / n), cx = (i + 0.5) * n - (j & 1) * 4.5 + (hash(i, j, 28) - 0.5) * 3, cy = j * 8 + 4 + (hash(i, j, 29) - 0.5) * 2, r = 1.6 + hash(i, j, 30) * 2; return [Math.max(Math.abs(u - cx), Math.abs(q - cy)) + Math.min(Math.abs(u - cx), Math.abs(q - cy)) * 0.4 - r, hash(i, j, 31), q - cy]; };
  part((u, q) => q <= b && q > b - h + 3 * Math.sin(u * 0.7) && Math.abs(u - mid(q)) < wide(q), [x - 26, b - h - 3, x + 26, b], '#a88876', (u, q, k) => { const [d, i, y] = hole(u, q); return d < 0 ? (i > 0.42 ? (y < -1 ? GLOW[1] : i > 0.75 ? GLOW[3] : GLOW[2]) : y < 0 ? '#2e1424' : '#4a2430') : d < 1 && y > 0 ? tone(k, 0.26) : k; }, { edge: '#3a1a2c' });
}];
// ---- the white grove and the shore
MADE.fan = [124, 76, (v, x, b) => { // lace, thin as paper
  const c = ['#c4b2cc', '#b8a4c4', '#d0bccc'][v], h = [52, 42, 58][v]; bar([[x, b, 4], [x + 1, b - 10, 2.4]], '#8c7496'); part((u, q) => { const d = Math.hypot(u - x, (q - b + 6) * 1.02), a = Math.atan2(b - 6 - q, u - x); return a > 0.24 && a < 2.9 && d < h * (0.95 + 0.05 * Math.sin(a * 7 + v * 2)) * (0.72 + 0.28 * Math.sin(a) ** 0.6); }, [x - h, b - h - 8, x + h, b], c, (u, q, k) => { const d = Math.hypot(u - x, q - b + 6), a = Math.atan2(b - 6 - q, u - x), w = d < 18 ? 9 : d < 34 ? 17 : 29, f = a / Math.PI * w, r = Math.abs(f - Math.round(f)) * d * Math.PI / w; return r < 0.8 ? tone(k, 0.34) : Math.round(d + Math.sin(a * 7) * 1.5) % 7 === 0 ? tone(k, 0.16) : r > 2.4 ? tone(k, -0.4) : tone(k, -0.16); }, { edge: '#5c4470' });
}];
MADE.comb = [84, 60, (v, x, b) => { // a comb of bristle plates, cast up by the sea
  for (let i = 0; i < 11; i++) { const u = x - 32 + i * 6.2, h = 20 + 22 * Math.sin((i + 1.5) / 13 * Math.PI) - (hash(i, v, 32) > 0.8 ? 12 : 0); poly([[u - 2.6, b], [u - 3.4, b - h * 0.6], [u + 1.5, b - h], [u + 3.2, b - h * 0.5], [u + 2.4, b]], i % 3 === 1 ? '#a88a98' : '#bda0a4', (p, q, k) => (p % 2 ? tone(k, -0.14) : k), INKB); }
  part((u, q) => Math.abs(u - x) < 37 && q <= b + 1 && q > b - 8 + 2 * Math.sin(u * 0.3), [x - 38, b - 11, x + 38, b + 1], '#5c1c38', GLOSS(x - 8, b - 3), { edge: '#260a1c' });
}];
MADE.shell = [72, 48, (v, x, b) => { const c = ['#c08a86', '#9a7494'][v % 2]; part((u, q) => { const a = (u - x) / 28; return Math.abs(a) < 1 && q <= b && q > b - 28 * Math.sqrt(1 - a * a) - 2; }, [x - 28, b - 32, x + 28, b], c, (u, q, k) => { const a = Math.atan2(b + 6 - q, u - x) / Math.PI * 13, f = a - Math.floor(a), d = Math.hypot(u - x, b + 6 - q); return f < 0.16 ? tone(k, -0.42) : f < 0.34 ? tone(k, 0.22) : Math.floor(d / 5) % 2 ? tone(k, -0.1) : k; }, INKB); poly([[x - 9, b + 1], [x - 7, b - 8], [x + 6, b - 9], [x + 9, b + 1]], '#2a0f24', null, { light: 0, shade: 0 }); climb(x + 20, b, 6, 10); }];
MADE.pile = [44, 58, (v, x, b) => { for (const [a, h, w] of [[[-10, 34, 4.6], [9, 42, 5]], [[-9, 44, 5], [8, 28, 4.6]], [[0, 38, 6]]][v]) { const mid = () => x + a, wide = () => w; part((u, q) => Math.abs(u - x - a) < w && q <= b && q > b - h, [x + a - w, b - h, x + a + w, b], '#b09aa8', rings(mid, wide, 6), INKB); lump(x + a, b - h, w + 1.6, 3, '#cbb8c0', null, { k: 0, n: 2.4, ...INKB }); rect(x + a - w, b - 6, w * 2, 6, '#5c1c30'); rect(x + a - w - 1, b - 6, w * 2 + 2, 1, '#c84858'); } }];
/** Small litter of each country, walked over. */
MADE.bit = [32, 26, (v, x, b) => {
  if (v < 2) { for (const [a, h, l] of v ? [[-6, 11, -4], [1, 15, 3], [7, 7, 5]] : [[-5, 8, 3], [4, 12, -2]]) bar([[x + a, b, 2.2], [x + a + l, b - h, 0.8]], BONE, null, INKB); }
  else if (v < 4) for (const [a, q, r] of [[-7, -3, 5], [5, -3, 6], [-1, -7, 5]]) lump(x + a, b + q, r, r * 0.72, v === 2 ? '#d6b070' : '#c89e5e', null, { edge: '#6a4430', k: 0.06 });
  else if (v < 6) for (const [a, h] of [[-8, 7], [-1, 12], [6, 9]]) { bar([[x + a, b, 1.6], [x + a, b - h, 1.4]], '#94506e'); lump(x + a, b - h - 2, 3.4, 2.8, v === 4 ? '#c67c94' : '#b0688a', null, { k: 0 }); }
  else for (const [a, q, r] of [[-6, -3, 6], [6, -4, 7]]) lump(x + a, b + q, r, r * 0.6, '#6a2240', GLOSS(x + a, b + q), { edge: '#260a1c' });
}];