// The puppet guards of the town, 2 pixels a dot: carved oak, iron, horn and curtain cloth, all with a string. Drawing only.

import { picture, tone, rect, dot, quad, poly, lump, bar, line, rough } from './dots.js';
const { sin, abs } = Math;
const OAK = '#a06c44', DARK = '#5a3a34', IRON = '#6c687c', BRASS = '#d89c3c', HORN = '#e4d2ac', ROPE = '#d8bc88', RED = '#a02c40', PLUM = '#5c3358', INK = '#1e0f1a', S = { rag: 0 };
const pic = (key, w, h, f) => picture('vmark ' + key, w, h + 4, () => { const was = rough(0); f(h); rough(was); });
const shade = (x, b, w) => { for (let j = 0; j < 4; j++) for (let i = j * 2; i < w - j * 2; i++) if (j < 2 || (i + j) % 2 === 0) dot(x + i, b + j, '#1c1018'); };
const grain = (x, y, c) => ((x + ((y / 5) | 0) * 3) % 5 === 0 && y % 7 < 5 ? tone(c, -0.2) : c), wound = (x, y, c) => ((y + (x >> 2)) % 3 === 0 ? tone(c, -0.36) : (x + y) % 7 === 0 ? tone(c, 0.2) : c), fold = (x, y, c) => (x % 5 === 0 ? tone(c, -0.3) : x % 5 === 2 ? tone(c, 0.14) : c);
const joint = (x, y, r = 1) => { rect(x - r, y - r, r * 2 + 1, r * 2 + 1, tone(IRON, -0.5)); rect(x - r, y - r, r * 2, r * 2, IRON); dot(x - r, y - r, tone(IRON, 0.5)); };
const leg = (x, b, h, lift, c = OAK) => { bar([[x, b - h, 2], [x + 0.5, b - 5 - lift, 1.6]], c, grain, S); poly([[x - 3, b - 5 - lift], [x + 3, b - 5 - lift], [x + 5, b - 1 - lift], [x - 4, b - 1 - lift]], DARK, null, S); };

/** A guard behind a door: its shield is a stage door off its hinges, its helm a bell with bars of horn and nothing in it. */
const helm = (x, y, tilt = 0) => { poly([[x - 6, y + 9], [x - 5 + tilt, y + 1], [x - 2 + tilt, y - 3], [x + 3 + tilt, y - 3], [x + 6 + tilt, y + 1], [x + 7, y + 9]], IRON, (p, q, c) => (q === Math.round(y + 1) ? tone(c, 0.2) : c), S); rect(x - 4 + tilt, y + 3, 9, 5, INK); for (const i of [-3, 0, 3]) rect(x + i + tilt, y + 3, 1, 5, HORN); bar([[x + 1 + tilt, y - 3, 1.2], [x + 2 + tilt, y - 7, 0.9], [x + 5 + tilt, y - 9, 0.5]], HORN, null, S); };
const door = (x, y, w, h, t = 0) => { poly([[x + 1, y + 4], [x + w * 0.4, y], [x + w - 1, y + 2], [x + w, y + h - 3], [x + w * 0.55, y + h], [x, y + h - 1]], '#8a4a3c', (p, q, c) => ((p - x) % 6 === 0 ? tone(c, -0.38) : (p - x) % 6 === 1 ? tone(c, 0.14) : (p * 5 + q * 3) % 29 === 0 ? tone(c, -0.22) : c), S); for (const k of [6, h - 8]) { rect(x + 1, y + k, w - 1, 3, IRON); rect(x + 1, y + k, w - 1, 1, tone(IRON, 0.36)); for (let i = 3; i < w - 2; i += 6) dot(x + i, y + k + 1, INK); } if (t) return; const m = x + (w >> 1), n = y + (h >> 1); poly([[m - 5, n - 3], [m, n - 7], [m + 6, n - 2], [m + 3, n + 6], [m - 4, n + 5]], BRASS, null, S); rect(m - 1, n - 2, 3, 3, INK); rect(m, n + 1, 1, 3, INK); };
export const shieldArt = (dir, s, f) => pic(`shield ${dir} ${s} ${f}`, 44, 52, b => {
  const l = f === 1 ? 2 : 0, r = f === 2 ? 2 : 0, wind = s === 'wind', rest = s === 'rest', bob = f ? 1 : 0; shade(7, b, 30);
  if (rest) { // on its knees, the door fallen flat beside it
    door(1, b - 12, 22, 12, 1); bar([[30, b - 6, 3], [24, b - 2, 2]], OAK, grain, S); poly([[21, b - 24], [36, b - 22], [39, b - 6], [22, b - 5]], PLUM, fold, S); bar([[22, b - 20, 2], [17, b - 13, 1.8], [20, b - 6, 1.5]], OAK, grain, S); joint(17, b - 13); helm(26, b - 31, -2); quad(33, b - 23, 5, 9, RED, wound, S); return;
  }
  if (dir === 'side') { // it looks to the right
    leg(16, b, 14, l); leg(23, b, 14, r); poly([[11, b - 35 + bob], [25, b - 35 + bob], [27, b - 12], [9, b - 11]], PLUM, fold, S); quad(4, b - 33 + bob, 8, 14, RED, wound, S); rect(3, b - 34 + bob, 10, 2, OAK); rect(3, b - 19 + bob, 10, 2, OAK);
    helm(20, b - 46 + bob, 2); const x = wind ? 26 : 31; bar([[18, b - 32, 2.4], [24, b - 25, 2], [x + 1, b - 26, 1.8]], OAK, grain, S); joint(24, b - 25); poly([[x, b - 41], [x + 4, b - 43], [x + 7, b - 40], [x + 7, b - 4], [x + 3, b - 2], [x, b - 4]], '#8a4a3c', (p, q, c) => (q % 13 < 3 ? IRON : p > x + 4 ? tone(c, -0.2) : c), S); return;
  }
  leg(16, b, 14, l); leg(27, b, 14, r);
  if (dir === 'back') { // a fat bobbin laced to its back, and the string runs into it
    helm(21, b - 47 + bob); poly([[9, b - 34 + bob], [15, b - 38 + bob], [28, b - 38 + bob], [35, b - 33 + bob], [32, b - 11], [11, b - 10]], PLUM, fold, S); for (const x of [5, 36]) { bar([[x < 20 ? 10 : 33, b - 33, 2.6], [x, b - 24, 2.2], [x + (x < 20 ? 3 : -2), b - 15, 1.8]], OAK, grain, S); joint(x, b - 24); }
    quad(14, b - 34 + bob, 15, 17, RED, wound, S); quad(11, b - 37 + bob, 21, 3, OAK, null, S); quad(11, b - 17 + bob, 21, 3, OAK, null, S); line(21, b - 38, 23, b - 50, ROPE); return;
  }
  poly([[8, b - 33 + bob], [15, b - 38 + bob], [28, b - 38 + bob], [36, b - 33 + bob], [32, b - 11], [11, b - 10]], PLUM, fold, S); helm(21, b - 47 + bob, wind ? -1 : 0); const y = b - 36 + bob - (wind ? 4 : 0); door(9, y, 25, 33);
  for (const [x, k] of [[8, 14], [32, 17]]) { rect(x, y + k, 4, 5, OAK); rect(x, y + k, 4, 1, tone(OAK, 0.3)); rect(x, y + k + 2, 4, 1, tone(OAK, -0.4)); rect(x, y + k + 4, 4, 1, tone(OAK, -0.4)); }
});

// ---- the jack: no clown, only the lid of a box, with teeth, on a spring
const lid = (x, y, w, open, k = 0) => { // jaws seen from the front; open: how far
  poly([[x - w, y], [x - w + 3, y - 8], [x - 2, y - 10], [x + w - 2, y - 8], [x + w, y], [x + w - 2, y + 1], [x - w + 2, y + 1]], '#3e5a72', (p, q, c) => ((p - q + 60) % 9 < 2 ? tone(c, 0.2) : c), S);
  if (open) { poly([[x - w + 1, y + 1], [x + w - 1, y + 1], [x + w - 3, y + open + 1], [x - w + 3, y + open + 1]], '#3a0f1e', null, S); poly([[x - 3, y + open - 2], [x + 4, y + open - 3], [x + 3 + k, y + open + 5], [x - 1 + k, y + open + 6]], RED, null, S); }
  for (let i = -w + 2, n = 0; i < w - 1; i += 4, n++) { const h = 2 + (n * 5 % 3); poly([[x + i, y + 1], [x + i + 3, y + 1], [x + i + 1.5, y + 2 + h]], HORN, null, { ...S, edge: INK }); if (open > 5) poly([[x + i + 1, y + open + 2], [x + i + 4, y + open + 2], [x + i + 2.5, y + open - 1 - (n % 2)]], HORN, null, { ...S, edge: INK }); }
  rect(x - w, y - 1, w * 2, 2, BRASS); rect(x - w, y - 1, w * 2, 1, tone(BRASS, 0.4));
};
const coil = (pts, side = 0) => { for (const [x, y, w] of pts) { const [a, b] = side ? [[x, y - w], [x + 1, y + w]] : [[x - w, y + 1], [x + w, y - 1]]; line(a[0], a[1] + 1, b[0], b[1] + 1, '#2c2638', 2); line(a[0], a[1], b[0], b[1], '#c8c8d8'); dot(b[0], b[1], '#8e8a9e'); } };
const chest = (b, up) => { quad(4, b - 19 - up, 26, 19 + up, PLUM, (p, q, c) => (p < 7 || p > 26 ? BRASS : (p - 7) % 7 === 0 ? tone(c, -0.32) : (p * 3 + q * 5) % 23 === 0 ? tone(c, 0.16) : c), S); poly([[13, b - 15], [21, b - 16], [22, b - 6], [17, b - 3], [12, b - 7]], tone(PLUM, -0.3), null, S); for (const [x, y] of [[14, 13], [19, 12], [16, 9], [18, 7]]) rect(x, b - y, 2, 1, HORN); for (const x of [4, 27]) { rect(x, b - 3, 4, 3, IRON); rect(x, b - 20 - up, 4, 3, IRON); } };
export const boxArt = (f, warn) => pic(`jackbox ${f} ${warn}`, 34, 36, b => { shade(3, b, 28); const up = f ? 2 : 0; chest(b, 0); line(30, b - 11, 33, b - 11 + (f ? -4 : 3), IRON, 2); rect(31, b - 12 + (f ? -5 : 3), 3, 3, BRASS); if (warn) { rect(6, b - 24, 22, 5, INK); coil([[17, b - 20, 7], [16, b - 22, 7]]); lid(17, b - 25 - up, 14, 0); } else { rect(6, b - 21, 22, 2, INK); lid(17, b - 21 - (up >> 1), 14, 0); } });
export const jackArt = (pose, f) => pic(`jack ${pose} ${f}`, 40, 60, b => {
  if (pose === 'rest') { shade(2, b, 36); coil(Array.from({ length: 6 }, (_, i) => [3 + i * 3.4, b - 5 - abs(sin(i * 0.62)) * 9, 3]), 1); lid(27, b - 8 - (f ? 1 : 0), 12, 5, 3); return; }
  coil(Array.from({ length: 8 }, (_, i) => [19 + sin(i * 0.9 + f) * 3, b - 3 - i * 4, 5 - (i >> 2)])); poly([[10, b - 33], [29, b - 33], [33 - f * 2, b - 23], [27, b - 26], [22, b - 20 - f], [16, b - 26], [7 + f * 2, b - 22]], RED, fold, S); lid(20, b - 47, 16, 13, f ? 2 : -2);
});

// ---- the twins: one doll, sawn in two from top to toe. The cut side is on the right (the other twin is turned round).
export const twinArt = (n, s, f) => pic(`twin ${n} ${s} ${f}`, 30, 44, b => {
  const c = n ? '#3f8a80' : '#84509c', X = 20, rest = s === 'rest', wind = s === 'wind', y = rest ? 9 : f === 1 ? 1 : 0, raw = '#e0b47c'; shade(7, b, 17);
  const cut = (pts, col, tex) => poly(pts, col, (p, q, k) => (p >= X - 3 ? (((p + (q >> 2)) % 3 === 0) ? tone(raw, -0.3) : raw) : tex ? tex(p, q, k) : k), S); // new wood where the saw went
  if (rest) bar([[16, b - 9, 2], [9, b - 6, 1.8], [15, b - 2, 1.6]], OAK, grain, S); else { bar([[16, b - 14, 2.2], [16 + (f === 2 ? 2 : 0), b - 7, 1.7], [16, b - 3, 1.7]], OAK, grain, S); joint(16 + (f === 2 ? 2 : 0), b - 8); poly([[12, b - 4], [20, b - 4], [20, b], [9, b]], DARK, null, S); }
  cut([[13, b - 26 + y], [X, b - 26 + y], [X, b - 9 + y], [7, b - 10 + y], [9, b - 18 + y]], c, (p, q, k) => ((p - q + 90) % 7 < 2 ? tone(k, 0.24) : q > b - 13 + y ? tone(BRASS, -0.1) : k));
  cut([[X, b - 43 + y], [13, b - 41 + y], [10, b - 35 + y], [12, b - 29 + y], [16, b - 26 + y], [X, b - 26 + y]], HORN); for (const k of [0, 2]) rect(14 + k, b - 28 + y, 1, 2, INK); // half a jaw
  poly([[X, b - 44 + y], [17, b - 43 + y], [11, b - 38 + y], [8, b - 31 + y], [9, b - 29 + y], [16, b - 31 + y], [X, b - 31 + y]], tone(c, -0.26), (p, q, k) => (p >= X - 3 ? (((p + (q >> 2)) % 3 === 0) ? tone(raw, -0.3) : raw) : (p - q + 90) % 9 === 0 ? tone(k, -0.3) : k), S); rect(12, b - 37 + y, 3, rest ? 1 : 4, INK); if (!rest) rect(11, b - 36 + y, 1, 2, INK); // a hood with one hole in it, and nothing in the hole
  const h = wind ? [[10, b - 23, 1.8], [4, b - 30, 1.5], [9, b - 38, 1.3]] : rest ? [[10, b - 15, 1.8], [5, b - 9, 1.5], [3, b - 3, 1.3]] : [[10, b - 23 + y, 1.8], [4, b - 17 + y, 1.5], [6, b - 9 + y, 1.3]]; bar(h, OAK, grain, S); joint(h[1][0], h[1][1]); const [hx, hy] = h[2]; bar([[hx, hy, 0.9], [hx - 2, hy + (wind ? -4 : 4), 0.8], [hx + 2, hy + (wind ? -5 : 5), 0.5]], '#c8c8d8', null, { ...S, edge: '#3a3648' }); // a hook for a hand
  for (const k of [-38, -31, -22, -15]) rect(X, b + k + y, 2, 1, ROPE); // threads torn out of the cut
});

// ---- the spitter: a bobbin that hangs like a wasp, all legs of bent needle, with a funnel for a mouth
export const spitArt = (s, f) => pic(`spit ${s} ${f}`, 34, 42, b => {
  const NEED = { ...S, edge: '#3a3450' }, x = 17, wind = s === 'wind';
  if (s === 'rest') { shade(3, b, 28); for (const [a, c, d, e] of [[10, 12, 3, 1], [13, 8, 8, 0], [21, 8, 27, 0], [24, 12, 32, 2]]) bar([[a, b - c, 0.9], [(a + d) / 2, b - c - 6, 0.8], [d, b - e, 0.5]], '#c8c8d8', null, NEED); lump(17, b - 9, 9, 7, RED, wound, { ...S, ph: 1, k: 0.04 }); poly([[7, b - 14], [10, b - 15], [11, b - 4], [8, b - 3]], OAK, null, S); poly([[24, b - 14], [28, b - 16], [29, b - 3], [25, b - 5]], BRASS, null, S); rect(28, b - 13, 1, 8, INK); return; }
  const k = wind ? 2 : 0;
  for (const [a, c, d, e, h, i] of [[-6, -24, -14 + k, -28, -13 + k * 2, -12], [-5, -20, -11, -19, -9 + k * 2, -5], [6, -24, 14 - k, -29, 14 - k * 2, -13], [5, -20, 12, -20, 10 - k * 2, -4]]) bar([[x + a, b + c, 1], [x + d, b + e + f, 0.9], [x + h, b + i - f, 0.5]], '#c8c8d8', null, NEED);
  bar([[x + 1, b - 41, 0.7], [x - 2, b - 37, 1.2], [x + 2, b - 33, 1.4]], HORN, null, S); quad(x - 9, b - 34, 18, 4, OAK, grain, S); poly([[x - 7, b - 30], [x + 7, b - 30], [x + 9, b - 24], [x + 6, b - 17], [x - 6, b - 17], [x - 9, b - 24]], RED, wound, S); quad(x - 6, b - 17, 12, 3, OAK, null, S);
  poly([[x - 3, b - 14], [x + 3, b - 14], [x + (wind ? 7 : 5), b - 5], [x - (wind ? 7 : 5), b - 5]], BRASS, (p, q, c) => (q % 4 === 0 ? tone(c, -0.26) : c), S); rect(x - (wind ? 6 : 4), b - 5, wind ? 12 : 8, wind ? 3 : 2, INK); if (wind) { rect(x - 2, b - 6, 4, 7, '#ffd86a'); rect(x - 1, b - 4, 2, 6, '#fff6c0'); }
});

