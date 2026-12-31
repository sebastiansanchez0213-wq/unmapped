// What stands about outside on Coldcourt: ice pines, rocks, crystals, and the village, which nobody built: it is a heap
// of things the King threw out (boots, teapots, a mitten, drawers, hats), and the staff have gnawed holes in them to
// sleep in. Every picture: 4 px a dot, its foot in the middle of the bottom edge, `m` dots of shadow below it. Drawing only.

import { D, tone, mix, hash, fbm, dot, get, rect, line, poly, quad, part, bar, lump, stack, tier, snowOn, icicles, win, smoke, course, rows, tiles, knit, grain, steel, quilt, rough, sow, rnd, int, pick, pool, SNOW, SNOWLIT, FROST, RED, AMBER, GOLD, BRASS, WOOD, DARK, BONE, INK } from './coldcourtkit.js';

/** The violet shadow something stands in. */
export const shade = (x, w, b) => { x = Math.round(x); w = Math.round(w); for (let j = 0; j < 5; j++) for (let i = -4 + j; i < w + 5 - j; i++) if (j < 2 || (i + j) % 2 === 0) if (!get(x + i, b + j)) dot(x + i, b + j, '#37346f'); };
const bark = (x, y, c) => (((y % 5) + 5) % 5 === 0 ? tone(c, -0.36) : ((y % 5) + 5) % 5 === 1 ? tone(c, 0.2) : c);
const BARK = '#6a4a6c', TEAL = '#2f7488', BLUE = '#3c62a4', PLUM = '#64509c', ROSE = '#8c4c88', DEEP = '#24506c';

// ---- the woods
function needles(cx, y1, w, h, col, s, snow = 3) { // one ragged tier of needles with snow lying on it
  for (let k = -w; k <= w; k++) { const t = 1 + Math.floor(hash(k >> 1, s, 3) * 3.4) - (Math.abs(k) > w - 2 ? 1 : 0); for (let j = 0; j < t; j++) dot(cx + k, y1 + j, j === t - 1 ? tone(col, -0.7) : j ? tone(col, -0.44) : tone(col, -0.3)); }
  stack(cx, y1 - h, y1, Math.max(1, w * 0.22), w, col, grain, { h: 3, q: 2, p: 0.85, s, j: 1.4 });
  if (snow) snowOn(cx - w - 1, cx + w + 1, y1 - h - 1, y1 - 1, snow, s);
}
function pine(cx, b, { w, h, n, col, s, trunk = 6, lean = 0, snow = 3 }) {
  shade(cx - w * 0.7, w * 1.4, b); quad(cx - 2, b - trunk - 3, 5, trunk + 3, BARK, bark);
  const st = (h - trunk) / (n + 0.5);
  for (let i = 0; i < n; i++) needles(Math.round(cx + lean * i + (hash(i, s, 7) - 0.5) * 3), Math.round(b - trunk - i * st), Math.round(w * (1 - i / (n + 0.35)) + (hash(i, s, 8) - 0.5) * 2), Math.round(st * 1.55), tone(col, i * 0.035 - 0.05), s + i, snow);
}
const WOODS = [
  { w: 46, h: 62, p: (x, b) => pine(x, b, { w: 18, h: 54, n: 5, col: TEAL, s: 3 }) },
  { w: 54, h: 52, p: (x, b) => pine(x, b, { w: 22, h: 44, n: 3, col: BLUE, s: 14, snow: 4 }) },
  { w: 34, h: 66, p: (x, b) => pine(x, b, { w: 12, h: 58, n: 6, col: PLUM, s: 25, lean: 0.9, snow: 2 }) },
  { w: 62, h: 60, p: (x, b) => { pine(x + 12, b - 5, { w: 15, h: 48, n: 4, col: DEEP, s: 36 }); pine(x - 11, b, { w: 14, h: 38, n: 4, col: TEAL, s: 47 }); } },
  { w: 58, h: 56, p: (x, b) => { // bent right over by what lies on it
    shade(x - 12, 26, b); bar([[x - 8, b - 1, 3], [x - 7, b - 20, 2.6], [x - 1, b - 36, 2.2], [x + 10, b - 42, 1.8], [x + 18, b - 38, 1.4]], BARK, bark);
    needles(x - 9, b - 13, 13, 10, BLUE, 50, 3); needles(x - 7, b - 22, 12, 10, tone(BLUE, 0.06), 51, 3); needles(x - 3, b - 31, 11, 10, tone(BLUE, 0.1), 52, 3); needles(x + 8, b - 36, 11, 9, tone(BLUE, 0.13), 53, 4); needles(x + 18, b - 31, 7, 8, tone(BLUE, 0.16), 54, 3); icicles(x + 11, x + 25, b - 29, 5, 7);
  } },
  { w: 56, h: 58, p: (x, b) => { // bare, hung with ice
    shade(x - 10, 20, b); const B = (pts, w0, w1) => bar(pts.map(([a, c], i) => [x + a, b - c, w0 + (w1 - w0) * i / (pts.length - 1)]), '#7c6a9c', bark);
    B([[-1, 0], [0, 14], [-2, 28], [1, 46]], 3.2, 1.2); B([[0, 14], [-9, 24], [-18, 28], [-22, 38]], 1.9, 0.8); B([[-1, 22], [10, 30], [17, 32], [21, 44]], 1.9, 0.8); B([[-1, 32], [-9, 40], [-10, 50]], 1.4, 0.7); B([[0, 36], [7, 42], [9, 53]], 1.4, 0.7); B([[13, 31], [22, 30], [25, 35]], 1.1, 0.7);
    snowOn(x - 26, x + 27, b - 56, b - 10, 2, 9); for (const [a, c, k] of [[-19, 26, 3], [-12, 24, 6], [6, 27, 5], [13, 29, 4], [19, 28, 6], [-6, 36, 4], [5, 39, 3]]) icicles(x + a, x + a + 5, b - c, k, 8);
  } },
  { w: 52, h: 58, p: (x, b) => { // the lantern pine: something warm grows in it
    pine(x, b, { w: 19, h: 48, n: 4, col: ROSE, s: 61, snow: 3 }); for (const [a, c] of [[-13, 8], [9, 7], [-5, 18], [13, 19], [2, 29], [-8, 30], [5, 40]]) { rect(x + a, b - c - 4, 1, 2, '#4c2c58'); quad(x + a - 1, b - c - 2, 3, 4, '#f0a046'); dot(x + a, b - c - 1, '#fff0b0'); dot(x + a, b - c, '#ffd878'); }
  } },
];
const STONE = '#7c80bc';
function rock(x, b, w, h, s) {
  sow(s); shade(x - w / 2, w, b); stack(x, b - h, b, w * 0.2, w / 2, STONE, (p, q, c) => (fbm(p, q, 6, s) > 0.6 ? tone(c, 0.12) : fbm(p, q, 6, s) < 0.38 ? tone(c, -0.14) : c), { h: 4, q: 2, p: 0.62, s, j: 2 });
  const a = x - w * 0.1; poly([[x - w * 0.36, b - h * 0.5], [a, b - h + 2], [x + w * 0.16, b - h * 0.7], [x - 2, b - h * 0.42]], tone(STONE, 0.2), null, { bare: true, light: 0.16, shade: 0.1 }); line(x + w * 0.1, b - h * 0.45, x + w * 0.18, b - 3, tone(STONE, -0.4)); line(x - w * 0.22, b - h * 0.36, x - w * 0.18, b - 2, tone(STONE, -0.3)); snowOn(x - w / 2 - 1, x + w / 2 + 1, b - h - 2, b - h * 0.3, 3, s);
}
function shard(x, b, col, s, big = 1) { // ice that has pushed up out of the ground, in flat faces
  sow(s); shade(x - 9 * big, 18 * big, b); for (const [d, h, w] of [[-9, 13, 4], [9, 11, 4], [-4, 22, 5], [5, 18, 5], [0, 12, 5]]) { const e = x + (d + int(-1, 1)) * big, t = b - (h + int(0, 4)) * big, c = tone(col, rnd() * 0.24 - 0.12); poly([[x + d * 0.5 * big - w * 0.7, b], [e - w * big * 0.7, t + 5], [e - 1, t], [e + w * big * 0.6, t + 6], [x + d * 0.5 * big + w * 0.7, b]], c); poly([[x + d * 0.5 * big - w * 0.4, b - 1], [e - w * big * 0.5, t + 6], [e - 1, t + 2], [e, b - 2]], tone(c, 0.34), null, { bare: true, light: 0.2, shade: 0 }); }
}
function berry(x, b, s) { sow(s); shade(x - 8, 16, b); const c = [TEAL, PLUM, BLUE][s % 3]; for (const [d, w, h] of [[-5, 7, 9], [5, 7, 8], [0, 8, 12]]) stack(x + d, b - h, b, 2, w, c, grain, { h: 3, q: 2, p: 0.6, s: s + d, j: 1 }); snowOn(x - 13, x + 13, b - 14, b - 4, 2, s); for (let i = 0; i < 9; i++) { const u = x + int(-9, 8), v = b - int(1, 8); if (get(u, v)) { dot(u, v, '#e8485c'); dot(u, v - 1, '#ff9a94'); } } }
function fern(x, b, s) { sow(s); const c = ['#5a86c0', '#8a6cb8', '#4a98a8', '#a06a9c'][s % 4]; for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + i * 0.095), L = int(7, 12); let u = x, v = b - 1; for (let k = 0; k < L; k++) { u += Math.cos(a) * 1; v += Math.sin(a) * 0.95 + k * 0.055; dot(u, v, k > L - 3 ? '#e4f2ff' : tone(c, k * 0.05 - 0.1)); if (k % 2) dot(u, v + 1, tone(c, -0.36)); } } }
function bank(x, b, w, s) { stack(x, b - w * 0.34, b, w * 0.18, w / 2, SNOW, (p, q, c) => (fbm(p, q * 2, 8, s) > 0.55 ? mix(c, '#ffffff', 0.3) : fbm(p, q * 2, 8, s) < 0.4 ? mix(c, '#7480c8', 0.4) : c), { h: 2, q: 3, p: 0.6, s, j: 2, edge: '#7a88cc', shade: 0.12 }); }

// ---- what the King threw out, and who sleeps in it
/** A hole gnawed in the side of something, no two alike, with a candle stub in it, or in the dark a pair of eyes. */
function hole(x, y, w, h, lit = true) {
  const r = hash(x, y + w, 9); x = Math.round(x + (r < 0.3 ? 1 : 0)); y = Math.round(y + r * 4 - 2); if (w < 8) { w += r < 0.35 ? -1 : r > 0.75 ? 1 : 0; h += r > 0.6 ? -1 : r < 0.2 ? 1 : 0; } rect(x - 1, y, w + 2, h, INK); rect(x, y - 1, w, h + 2, INK);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const side = i === 0 || i === w - 1, end = j === 0 || j === h - 1; if (side && end && hash(x + i, y + j, 5) < 0.75 || (side || end) && hash(x + i, y + j, 6) < 0.14) continue; dot(x + i, y + j, lit ? (j < h / 2 ? '#ffd888' : '#f0a046') : '#2c2450'); }
  if (!lit && w > 3) for (const i of [0, 2]) dot(x + (w >> 1) - 1 + i, y + h - 2, '#ffffff');
}
/** Where they go in: a ragged hole, and a rag that got caught in it. */
function gap(x, b, w = 6, h = 9, col = RED) {
  x = Math.round(x); rect(x - 1, b - h + 1, w + 2, h - 1, INK); rect(x + 1, b - h, w - 2, 1, INK); rect(x, b - h + 1, w, h - 1, '#2c2450');
  for (let i = 0; i < Math.ceil(w * 0.6); i++) rect(x + i, b - h + 1, 1, h - 3 - Math.floor(hash(x + i, 3, 4) * 4), tone(col, i % 2 ? -0.18 : 0.14)); dot(x + w - 2, b - 4, '#ffffff'); dot(x + w - 4, b - 4, '#ffffff');
}
/** Somebody asleep: all you see is a head and a nightcap. */
const nap = (x, y, s) => { x = Math.round(x); const c = ['#8a78d0', '#6ca0d8', '#c88cc4', '#78b0b8'][s & 3], h = [RED, '#68b088', '#f0c050', '#d87c94'][s & 3]; rect(x - 3, y - 2, 7, 3, INK); rect(x - 2, y - 2, 5, 3, c); rect(x - 2, y - 3, 5, 1, tone(c, 0.24)); dot(x - 1, y - 1, INK); dot(x + 1, y - 1, INK); rect(x - 2, y - 4, 5, 1, h); rect(x, y - 5, 3, 1, h); rect(x + 3, y - 4, 2, 2, '#fbf6f0'); };
const weave = (p, r, k) => ((p >> 1) + (r >> 1)) % 2 ? tone(k, -0.2) : p % 6 === 0 ? tone(k, 0.18) : k;
const W = (x, b, w, h, col, t) => quad(x - w / 2, b - h, w, h, col, t ?? course({ h: 4, l: 7, k: 0.05, s: Math.round(w * 3 + h), frost: 0.2 }));
/** A stepped roof with overhanging eaves, snow on the ridge and ice under the edge. */
function roof(x, y0, y1, w0, w1, col, s, snow = 0.42, p = 1) { stack(x, y0, y1, w0, w1, col, tiles({ h: 4, w: 6, s, snow }), { h: 4, q: 2, p, s, j: 0.4 }); snowOn(x - w1 - 1, x + w1 + 1, y0 - 1, y0 + 4, 2, s); rect(x - w1, y1, w1 * 2 + 1, 1, tone(col, -0.62)); icicles(x - w1 + 1, x + w1, y1 + 1, s, 4); }
const beam = (x, y, w) => { rect(x - w / 2, y, w, 1, '#c2b6d8'); rect(x - w / 2, y + 1, w, 1, '#4a3458'); };
const lamp = (x, y) => { rect(x, y - 2, 1, 2, INK); quad(x - 1, y, 3, 3, AMBER); dot(x, y + 1, '#fff0b0'); };

const HOUSES = [
  (x, b, q) => { // 0: his left boot
    const c = ['#96505c', '#7a5088', '#8a5a48'][q], t = rows({ h: 5, k: 0.05, s: 3, l: 40 }); quad(x - 13, b - 3, 27, 3, '#4c3048', rows({ h: 3 }));
    poly([[x - 12, b - 2], [x - 12, b - 24], [x + 4, b - 24], [x + 4, b - 14], [x + 10, b - 12], [x + 14, b - 8], [x + 14, b - 2]], c, t); quad(x - 13, b - 28, 19, 5, tone(c, 0.24), rows({ h: 5 })); snowOn(x - 14, x + 7, b - 30, b - 25, 3, 5); snowOn(x + 5, x + 15, b - 16, b - 6, 2, 6);
    for (let i = 0; i < 4; i++) { line(x + 1, b - 21 + i * 3, x + 6, b - 22 + i * 3, '#f0d8b0'); } hole(x - 9, b - 21, 5, 4); hole(x - 8, b - 12, 4, 4, q !== 1); gap(x + 5, b - 2, 5, 8, '#f0a046');
  },
  (x, b, q) => { // 1: a teapot, with the kitchen in the spout
    const c = [BONE, '#9ab8dc', '#d8a8b8'][q], e = ['#4c6cb0', '#c8506c', '#5c4c98'][q]; bar([[x + 10, b - 8, 2.4], [x + 15, b - 12, 2], [x + 16, b - 19, 1.8]], c); bar([[x - 11, b - 19, 1.5], [x - 16, b - 17, 1.5], [x - 16, b - 9, 1.5], [x - 11, b - 6, 1.5]], c);
    stack(x, b - 23, b, 8, 12, c, (p, r, k) => ((r - b + 60) % 12 === 0 ? e : (r - b + 60) % 12 === 11 ? tone(e, 0.3) : (p * 3 + r * 5) % 23 === 0 && r < b - 5 ? e : k), { h: 4, q: 1, p: 0.4, s: 2, j: 0 }); quad(x - 7, b - 26, 14, 3, e); roof(x, b - 32, b - 25, 2, 9, e, 4, 0.5); quad(x - 1, b - 35, 3, 3, GOLD); hole(x - 7, b - 20, 5, 4); hole(x + 5, b - 11, 4, 4, q !== 1); gap(x - 6, b, 7, 9, e);
  },
  (x, b, q) => { // 2: a mitten somebody lives in, thumb and all
    const c = [RED, '#4c78ac', '#c8803c'][q]; stack(x + 11, b - 15, b - 4, 3, 4, c, knit, { h: 4, q: 1, s: 2, j: 0 }); snowOn(x + 6, x + 16, b - 17, b - 12, 2, 2);
    stack(x - 1, b - 27, b - 4, 5, 10, c, knit, { h: 4, q: 1, p: 0.45, s: 5, j: 0.4 }); quad(x - 13, b - 5, 25, 5, '#e8e0ee', (p, r, k) => (p % 3 === 0 ? tone(k, -0.24) : k)); snowOn(x - 12, x + 10, b - 29, b - 18, 3, 7); hole(x - 7, b - 16, 4, 4, q !== 0); hole(x + 2, b - 22, 5, 5); gap(x - 4, b, 6, 9, '#4c3048');
  },
  (x, b, q) => { // 3: a chest of drawers, and somebody in each
    const c = ['#9a6450', '#7c5a80', '#5a6ca4'][q], o = [[0, 1, 1], [1, 0, 1], [1, 1, 0]][q]; for (const k of [-11, 8]) quad(x + k, b - 3, 3, 3, tone(c, -0.3)); quad(x - 12, b - 32, 24, 30, c, grain);
    for (let i = 2; i >= 0; i--) { const y = b - 3 - i * 9; if (o[i]) { rect(x - 10, y - 8, 20, 5, i === 1 ? '#2c2450' : '#a85c40'); rect(x - 10, y - 8, 20, 1, INK); nap(x - 5 + i * 4, y - 4, i + q); if (i) nap(x + 4 - i * 4, y - 4, i + q + 1); quad(x - 11, y - 3, 22, 5, tone(c, 0.24), grain); } else quad(x - 10, y - 7, 20, 7, tone(c, 0.08), grain); for (const k of [-6, 4]) rect(x + k, y - (o[i] ? 1 : 4), 2, 2, GOLD); }
    quad(x - 13, b - 34, 26, 3, tone(c, 0.2)); snowOn(x - 14, x + 14, b - 36, b - 31, 3, 4 + q); icicles(x - 12, x + 12, b - 31, 5 + q, 3); quad(x + 7, b - 23, 4, 7, [RED, '#f0c050', '#d87c94'][q]); quad(x + 7, b - 17, 6, 3, [RED, '#f0c050', '#d87c94'][q]);
  },
  (x, b, q) => { // 4: a book, open on its face
    const c = ['#5a5cae', '#8c4c6c', '#3f7f90'][q]; W(x, b, 22, 11, '#d8d0e4', rows({ h: 2, k: 0.05, l: 60 })); poly([[x - 15, b - 8], [x - 12, b - 12], [x - 2, b - 24], [x + 2, b - 24], [x + 13, b - 12], [x + 16, b - 8]], c, rows({ h: 6, k: 0.04, l: 60 })); quad(x - 2, b - 25, 4, 4, tone(c, 0.2)); for (const k of [-9, 9]) line(x + k - 1, b - 14, x + k * 0.5, b - 20, GOLD, 2);
    snowOn(x - 16, x + 17, b - 27, b - 12, 2, 3); icicles(x - 14, x + 15, b - 7, 4, 4); hole(x - 9, b - 7, 4, 4); hole(x + 5, b - 7, 4, 4); gap(x - 3, b, 6, 8, tone(c, 0.2)); line(x + 5, b - 12, x + 7, b - 2, RED, 2);
  },
  (x, b, q) => { // 5: a nightcap on a drum
    const c = [RED, '#5c64b8', '#8a5cae'][q]; quad(x - 10, b - 13, 20, 13, '#c8a878', (p, r, k) => (p % 6 < 2 ? tone(k, -0.16) : k)); rect(x - 10, b - 2, 20, 1, '#8c5c50'); for (let i = 0; i < 6; i++) stack(x + [0, 0, 1, 2, 4, 6][i], b - 17 - i * 4, b - 12 - i * 4, [10, 9, 7, 5, 4, 2][i], [11, 10, 8, 7, 5, 3][i], i % 2 ? '#e8e0ee' : c, knit, { h: 5, q: 1, s: i, j: 0 }); quad(x - 12, b - 15, 25, 4, '#eef4ff', (p, r, k) => (hash(p, r, 4) < 0.3 ? tone(k, -0.16) : k)); lump(x + 9, b - 35, 3, 3, '#eef4ff', null, { k: 0 }); icicles(x - 11, x + 12, b - 11, 3, 3); hole(x - 7, b - 9, 4, 4); hole(x + 1, b - 24, 4, 4); gap(x + 1, b, 6, 9, c);
  },
  (x, b, q) => { // 6: a cup, upside down
    const c = ['#d8dcec', '#8ab4d0', '#dca4a4'][q], e = ['#c8506c', '#3c5c9c', '#7a4c90'][q]; bar([[x + 11, b - 19, 1.6], [x + 15, b - 17, 1.6], [x + 15, b - 10, 1.6], [x + 11, b - 8, 1.6]], c); stack(x, b - 24, b, 8, 13, c, (p, r, k) => { const v = b - r; return v > 4 && v < 7 ? e : v === 14 && p % 4 < 2 ? e : v === 15 && (p + 2) % 4 < 2 ? e : k; }, { h: 4, q: 1, p: 0.8, s: 3, j: 0 }); quad(x - 6, b - 27, 12, 4, tone(c, -0.1)); snowOn(x - 14, x + 14, b - 28, b - 14, 2, 8); hole(x - 3, b - 20, 5, 5, q > 0); hole(x + 7, b - 10, 4, 4); gap(x - 7, b, 7, 10, e);
  },
  (x, b, q) => { // 7: his pocket watch, stood on edge
    quad(x - 12, b - 9, 25, 9, ['#8c4460', '#5a5698', '#3c6c8c'][q], (p, r, k) => ((p + r) % 6 === 0 || (p - r + 90) % 6 === 0 ? tone(k, 0.2) : k)); rect(x - 13, b - 1, 27, 1, GOLD); part((p, r) => { const u = Math.abs(p - x), v = Math.abs(r - (b - 20)); return u <= 12 && v <= 12 && u + v <= 17; }, [x - 13, b - 33, x + 13, b - 7], [GOLD, '#b8bcd8', BRASS][q], null, { light: 0.4 }); part((p, r) => { const u = Math.abs(p - x), v = Math.abs(r - (b - 20)); return u <= 9 && v <= 9 && u + v <= 13; }, [x - 10, b - 30, x + 10, b - 10], '#ffe4a8', null, { shade: 0.1 });
    for (const [i, j] of [[0, -8], [0, 7], [-8, 0], [7, 0]]) rect(x + i, b - 20 + j, 1, 1, INK); line(x, b - 20, x, b - 26, INK); line(x, b - 20, x + 4, b - 18, INK); quad(x - 3, b - 36, 6, 4, GOLD); snowOn(x - 13, x + 13, b - 37, b - 24, 2, 4); gap(x - 3, b, 6, 8, RED); hole(x - 9, b - 7, 3, 3); hole(x + 6, b - 7, 3, 3);
  },
  (x, b, q) => { // 8: the visor of an old helmet
    const c = ['#8088b4', '#a87850', '#6c6cac'][q]; stack(x, b - 20, b, 6, 14, c, steel, { h: 4, q: 1, p: 0.5, s: 4, j: 0 }); rect(x - 10, b - 14, 20, 3, INK); for (const i of [-8, -3, 2, 6]) rect(x + i, b - 14, 3, 3, i % 2 ? '#f0a046' : '#ffd888'); quad(x - 1, b - 21, 3, 15, tone(c, 0.2)); quad(x - 2, b - 26, 5, 6, RED, grain); snowOn(x - 15, x + 15, b - 27, b - 12, 2, 6); gap(x + 5, b, 5, 8, RED); hole(x - 9, b - 7, 4, 3);
  },
  (x, b, q) => { // 9: a keg with a porch
    const c = ['#9a6450', '#7c5a7c', '#a87848'][q]; stack(x, b - 24, b, 10, 11, c, (p, r, k) => (p % 4 === 0 ? tone(k, -0.26) : p % 4 === 1 ? tone(k, 0.1) : k), { h: 6, q: 1, s: 1, j: 0 }); for (const v of [4, 12, 21]) { rect(x - 11, b - v - 2, 23, 2, '#7078a8'); rect(x - 11, b - v - 2, 23, 1, '#a8b0d4'); } rect(x - 9, b - 26, 19, 3, tone(c, 0.24)); rect(x - 7, b - 26, 15, 1, tone(c, -0.3)); snowOn(x - 12, x + 12, b - 28, b - 22, 3, 7); quad(x + 11, b - 8, 4, 2, BRASS); hole(x + 1, b - 19, 5, 5); hole(x + 6, b - 9, 4, 4, q !== 2); gap(x - 6, b, 7, 10, ['#3c7c9c', RED, '#5c4c98'][q]);
  },
  (x, b, q) => { // 10: a trunk that will not shut
    const c = ['#8a5a48', '#5a5698', '#7c4a74'][q]; poly([[x - 13, b - 12], [x - 13, b - 18], [x + 13, b - 23], [x + 13, b - 12]], '#a85c40', (p, r) => (r > b - 16 ? '#c87848' : '#2c2450')); for (const [i, s] of [[-8, 0], [0, 1], [8, 2]]) nap(x + i, b - 14, s + q); quad(x - 14, b - 13, 28, 13, c, grain); rect(x - 13, b - 11, 26, 1, tone(c, 0.3));
    poly([[x - 14, b - 17], [x + 14, b - 22], [x + 14, b - 28], [x + 10, b - 31], [x - 11, b - 27], [x - 14, b - 24]], tone(c, 0.14), grain); for (const k of [-9, 7]) { quad(x + k, b - 13, 3, 13, BRASS, grain); quad(x + k, b - 26 - (k > 0 ? 2 : 0), 3, 8, BRASS, grain); } quad(x - 2, b - 11, 5, 5, GOLD); rect(x, b - 9, 1, 2, INK);
    snowOn(x - 15, x + 15, b - 33, b - 24, 3, 4 + q); quad(x + 11, b - 15, 4, 9, RED); quad(x + 11, b - 7, 6, 3, RED); hole(x - 5 + q * 6, b - 6, 5, 4);
  },
  (x, b, q) => { // 11: a lantern, still lit
    const c = ['#5a5698', '#74587c', '#4c6890'][q]; quad(x - 11, b - 5, 22, 5, c, course({ h: 3, l: 6 })); quad(x - 9, b - 21, 18, 17, '#f0a046', (p, r) => (r < b - 14 ? '#ffd888' : r > b - 8 ? '#e08838' : '#f8b858')); for (const k of [-10, -4, 3, 8]) quad(x + k, b - 21, 2, 17, c); rect(x - 10, b - 13, 20, 1, tone(c, -0.4)); roof(x, b - 28, b - 20, 4, 12, c, 11, 0.44); quad(x - 2, b - 31, 5, 4, GOLD); for (const [i, j] of [[-7, 8], [5, 16]]) { rect(x + i, b - j - 3, 2, 3, '#6a3c48'); } gap(x - 3, b, 6, 9, RED);
  },
  (x, b, q) => { // 12: three hat boxes, each a little off the one below
    const C = [['#c8647c', '#7c88cc', '#e0b070'], ['#6c9cb8', '#c88cb4', '#8c78c4'], ['#d8a060', '#6c74b8', '#c85c6c']][q]; let y = b;
    for (const [i, [o, w, h]] of [[0, 24, 13], [2, 20, 11], [-1, 17, 9]].entries()) { const u = Math.round(x + o - w / 2); quad(u, y - h, w, h, C[i], (p, r, k) => ((p + (i === 1 ? r : 0)) % 5 < 2 ? tone(k, 0.26) : i === 2 && r % 4 === 0 ? tone(k, -0.2) : k)); quad(u - 1, y - h - 1, w + 2, 4, tone(C[i], -0.16)); rect(u, y - h - 1, w, 1, tone(C[i], 0.24)); y -= h; }
    hole(x - 7, b - 19, 5, 4, q !== 1); hole(x + 5, b - 20, 4, 4); hole(x - 3, b - 29, 5, 4, q !== 2); gap(x - 5 + q * 3, b, 7, 9, [RED, '#3c7c9c', '#c87c3c'][q]); snowOn(x - 13, x + 13, b - 37, b - 22, 2, 5 + q); quad(x - 6, y - 5, 5, 4, C[0]); quad(x + 1, y - 5, 5, 4, C[0]); quad(x - 2, y - 4, 4, 4, tone(C[0], 0.24));
  },
  (x, b, q) => { // 13: his best hat, on his other best hat
    const c = ['#4c4488', '#6c3c6c', '#35587c'][q], d = [RED, '#e0a03c', '#8ad0f0'][q]; quad(x - 9, b - 20, 18, 18, c, grain); quad(x - 13, b - 4, 26, 4, tone(c, 0.14)); rect(x - 12, b - 4, 24, 1, tone(c, 0.4)); quad(x - 9, b - 9, 18, 5, d, (p, r, k) => (r % 5 === 0 ? tone(k, -0.2) : k));
    poly([[x - 4, b - 22], [x + 9, b - 21], [x + 13, b - 37], [x - 2, b - 38]], tone(c, 0.08), grain); poly([[x - 4, b - 22], [x + 9, b - 21], [x + 10, b - 26], [x - 4, b - 27]], tone(d, 0.1)); quad(x - 9, b - 23, 23, 3, tone(c, 0.24)); snowOn(x - 14, x + 15, b - 40, b - 19, 3, 3 + q); snowOn(x - 14, x - 9, b - 6, b - 2, 2, 3); icicles(x - 8, x + 13, b - 20, 7, 3);
    hole(x + 2, b - 34, 5, 5); hole(x - 7, b - 17, 4, 4, q !== 1); hole(x + 3, b - 16, 4, 4); gap(x - 4, b - 1, 7, 9, tone(d, -0.1));
  },
];
const BIG = [
  (x, b) => { // his good boots, and a hat that somebody left on them
    for (const s of [-1, 1]) { const u = x + s * 14, c = s < 0 ? '#8c5060' : '#7c5490'; quad(u - 11, b - 4, 25, 4, '#4c3048', rows({ h: 2 })); poly([[u - 10, b - 3], [u - 10, b - 36], [u + 6, b - 36], [u + 6, b - 18], [u + 11, b - 14], [u + 13, b - 9], [u + 13, b - 3]], c, rows({ h: 6, k: 0.06, s: 3, l: 40 })); quad(u - 11, b - 40, 18, 7, tone(c, 0.24), rows({ h: 7 })); for (let i = 0; i < 5; i++) line(u + 1, b - 31 + i * 4, u + 8, b - 32 + i * 4, '#f0d8b0'); hole(u - 7, b - 29, 6, 5); hole(u + 3, b - 10, 6, 4, s > 0); snowOn(u + 6, u + 14, b - 21, b - 7, 2, 6); }
    hole(x - 21, b - 16, 5, 5); gap(x - 22 + 28, b, 8, 11, RED);
    quad(x - 26, b - 44, 51, 5, '#5a54a8', grain); rect(x - 25, b - 44, 49, 1, '#8c86d4'); stack(x - 2, b - 62, b - 44, 11, 16, '#6a62bc', grain, { h: 5, q: 1, s: 3, j: 0 }); quad(x - 17, b - 49, 31, 5, RED, (p, r, c) => (p % 6 === 0 ? tone(c, -0.22) : c)); hole(x - 6, b - 58, 7, 6); bar([[x + 11, b - 47, 1.4], [x + 16, b - 58, 2.6], [x + 13, b - 66, 2.2]], '#f0c050', grain); snowOn(x - 27, x + 26, b - 64, b - 42, 3, 5); icicles(x - 24, x + 24, b - 39, 9, 4);
  },
  (x, b) => { // his bread bin, and the loaf that would not go in
    quad(x - 20, b - 17, 40, 17, '#8a6a80', grain); quad(x - 21, b - 4, 42, 4, '#6c4c68'); for (const k of [-20, 16]) quad(x + k, b - 17, 4, 14, BRASS, grain); gap(x - 5, b - 1, 10, 12, '#e0a860');
    for (const s of [-1, 1]) { hole(x + s * 11 - 3, b - 13, 6, 6); nap(x + s * 23, b, s + 2); } for (const [i, j] of [[-9, 1], [8, 2], [12, 1], [-14, 2]]) rect(x + i, b - j, 2, 1, '#ecc88c');
    stack(x, b - 40, b - 16, 12, 25, '#c8925a', (p, r, c) => { const v = Math.floor((p - x + 60 + (r - b) * 0.5) / 9), u = ((p - x + 60 + (r - b) * 0.5) % 9 + 9) % 9; return u < 2 ? '#ecc88c' : u === 2 ? tone(c, -0.3) : hash(v, r >> 2, 3) < 0.3 ? tone(c, -0.12) : c; }, { h: 4, q: 2, p: 0.5, s: 9, j: 0.6 }); snowOn(x - 26, x + 26, b - 42, b - 28, 3, 4); icicles(x - 24, x + 25, b - 15, 7, 4);
  },
  (x, b) => { // the books he fell asleep over, and the bell he rings for them
    const bk = (y, w, h, c, o) => { quad(x + o - w / 2, y - h, w, h, c, null); quad(x + o - w / 2 + 3, y - h + 2, w - 3, h - 4, '#dcd4ea', rows({ h: 2, l: 90, k: 0.04 })); rect(x + o - w / 2 + 1, y - h + 1, 1, h - 2, tone(c, 0.4)); };
    bk(b, 46, 15, '#5c64b8', 0); bk(b - 14, 42, 13, RED, 2); bk(b - 26, 36, 12, '#3f8090', -2); snowOn(x - 24, x + 26, b - 42, b - 24, 3, 5); stack(x - 4, b - 50, b - 40, 3, 8, GOLD, grain, { h: 3, q: 1, s: 1, j: 0 }); quad(x - 13, b - 41, 18, 3, tone(GOLD, 0.2)); quad(x - 6, b - 54, 4, 5, '#8a5c50'); snowOn(x - 12, x + 4, b - 54, b - 44, 2, 3); nap(x + 11, b - 38, 1);
    for (const [i, j] of [[-15, 9], [10, 9], [16, 9], [-12, 22], [-3, 22], [8, 22], [14, 22], [-14, 34], [2, 34], [9, 34]]) hole(x + i, b - j - 2, 4, 4); gap(x - 5, b, 9, 10, '#f0a046'); line(x + 21, b - 26, x + 23, b - 8, AMBER, 2);
  },
  (x, b) => { // the clock from his bedroom: it has never once been right
    quad(x - 14, b - 20, 28, 20, '#8a5a50', grain); quad(x - 16, b - 22, 32, 3, '#b87c60'); quad(x - 16, b - 3, 32, 3, '#6c4448'); quad(x - 11, b - 43, 22, 22, '#9a6858', grain); quad(x - 13, b - 45, 26, 3, '#b87c60'); part((p, r) => { const u = Math.abs(p - x), v = Math.abs(r - (b - 33)); return u <= 9 && v <= 9 && u + v <= 13; }, [x - 10, b - 43, x + 10, b - 23], GOLD); part((p, r) => { const u = Math.abs(p - x), v = Math.abs(r - (b - 33)); return u <= 7 && v <= 7 && u + v <= 10; }, [x - 8, b - 41, x + 8, b - 25], '#ffe8b0');
    line(x, b - 33, x - 4, b - 37, INK); line(x, b - 33, x + 2, b - 28, INK); for (const [i, j] of [[0, -6], [0, 6], [-6, 0], [6, 0]]) dot(x + i, b - 33 + j, RED); quad(x - 14, b - 49, 28, 4, '#a87058', grain); quad(x - 10, b - 54, 8, 6, '#a87058', grain); quad(x + 2, b - 54, 8, 6, '#a87058', grain); quad(x - 2, b - 57, 5, 9, GOLD, grain); snowOn(x - 17, x + 17, b - 59, b - 44, 3, 4); snowOn(x - 17, x + 17, b - 24, b - 20, 2, 4); icicles(x - 13, x + 13, b - 45, 6, 4);
    gap(x - 5, b - 2, 9, 11, '#c87c3c'); hole(x - 12, b - 14, 5, 5); hole(x + 7, b - 14, 5, 5, false); for (const [i, s] of [[-9, 0], [-1, 2], [8, 1]]) nap(x + i, b - 23, s);
  },
  (x, b) => { // his armchair, with a kettle in it
    const c = '#8c4460', tuft = (p, r, k) => ((p + r) % 9 === 0 || (p - r + 90) % 9 === 0 ? tone(k, -0.2) : (p + r) % 9 === 4 && (p - r + 90) % 9 === 4 ? tone(k, 0.24) : k); for (const k of [-22, 18]) quad(x + k, b - 3, 5, 3, '#4c3048'); quad(x - 17, b - 50, 34, 34, c, tuft); quad(x - 19, b - 52, 38, 5, tone(c, 0.2)); quad(x - 16, b - 14, 32, 12, tone(c, -0.1), grain); quad(x - 16, b - 21, 32, 8, tone(c, 0.26), grain);
    for (const k of [-25, 15]) { quad(x + k, b - 27, 10, 25, c, grain); quad(x + k - 1, b - 30, 12, 6, tone(c, 0.24)); hole(x + k + 3, b - 19, 4, 4, k > 0); } lump(x - 3, b - 27, 9, 7, '#6c78a8', steel, { k: 0 }); bar([[x + 5, b - 27, 1.8], [x + 11, b - 33, 1.4]], '#6c78a8'); rect(x - 6, b - 35, 7, 2, INK); rect(x - 4, b - 37, 3, 2, BRASS); nap(x + 10, b - 21, 1); nap(x - 13, b - 21, 3); nap(x - 9, b - 52, 0); nap(x + 7, b - 52, 2);
    gap(x - 5, b - 2, 9, 10, '#3c7c9c'); snowOn(x - 20, x + 20, b - 54, b - 46, 3, 5); snowOn(x - 27, x - 14, b - 32, b - 27, 2, 3); snowOn(x + 14, x + 27, b - 32, b - 27, 2, 8);
  },
  (x, b) => { // his knitting, given up, basket and all
    quad(x - 18, b - 15, 36, 15, '#b08458', weave); quad(x - 20, b - 17, 40, 4, '#c89c6c', weave); for (const s of [-1, 1]) { line(x + s * 24, b - 48, x - s * 10, b - 18, '#e8d8b8', 2); quad(x + s * 24 - 1, b - 51, 4, 4, GOLD); }
    part((p, r) => { const u = Math.abs(p - x) / 19, v = Math.abs(r - (b - 26)) / 14; return u ** 2.6 + v ** 2.6 <= 1; }, [x - 20, b - 41, x + 20, b - 12], '#c04c64', (p, r, c) => { const a = Math.floor((p - x) / 11 + (r - b) / 15 + 20), k = a % 3 === 0 ? (p + r * 2) % 5 : a % 3 === 1 ? (p - r * 2 + 900) % 5 : (r + 900) % 4; return k === 0 ? tone(c, -0.32) : k === 1 ? tone(c, 0.18) : c; }); snowOn(x - 20, x + 20, b - 43, b - 32, 3, 3); roof(x, b - 17, b - 12, 19, 22, '#4f4a9a', 61, 0.5);
    hole(x - 14, b - 9, 7, 5); hole(x + 7, b - 9, 7, 5); gap(x - 4, b, 8, 10, '#5c4c98'); bar([[x + 19, b - 22, 0.8], [x + 24, b - 10, 0.8], [x + 20, b - 2, 0.8], [x + 27, b, 0.8]], '#c04c64', null, { light: 0, shade: 0 });
  },
];

// ---- the castle's towers: round once, now all corners; the tall ones have never been climbed
function tower(x, b, v) {
  const g = v === 4, w = g ? 62 : 74, H = [118, 96, 104, 122, 92][v], c = ['#7486cc', '#7c80c8', '#6f8ac8', '#7a86cc', '#8290d4'][v], r = ['#4f4a9a', '#64429c', '#35608c', '#74427c', '#8c3c5c'][v], t = course({ h: 8, l: 17, k: 0.06, s: 101 + v, frost: 0.4 });
  shade(x - w / 2 - 2, w + 4, b); stack(x, b - H, b, w / 2 - 3, w / 2, c, (p, q, k) => { const u = (p - x) / (w / 2), z = t(p, q, k); return u < -0.62 ? tone(z, 0.12) : u > 0.68 ? tone(z, -0.24) : u > 0.36 ? tone(z, -0.1) : z; }, { h: 14, q: 1, s: v, j: 0 }); quad(x - w / 2 - 2, b - 8, w + 4, 8, tone(c, -0.08), t); rect(x - w / 2 - 2, b - 9, w + 4, 1, SNOWLIT);
  const y = b - H; quad(x - w / 2 - 3, y - 6, w + 6, 8, tone(c, 0.1), t); for (let i = -w / 2; i < w / 2; i += 7) quad(x + i, y + 2, 4, 4, tone(c, -0.12)); for (let i = -w / 2 - 3; i < w / 2; i += 13) { quad(x + i, y - 14, 9, 9, tone(c, 0.06), t); rect(x + i, y - 15, 9, 2, SNOWLIT); } rect(x - w / 2 - 2, y - 6, w + 4, 1, tone(c, -0.5)); icicles(x - w / 2 - 2, x + w / 2 + 2, y + 6, 3 + v, 9);
  if (!g) { const h = [44, 30, 38, 50][v]; roof(x, y - 12 - h, y - 11, 2, w / 2 - 5, r, 111 + v, 0.42, [1, 0.7, 1.3, 1][v]); rect(x, y - 22 - h, 1, 10, GOLD); quad(x + 1, y - 22 - h, 13, 6, RED); rect(x + 1, y - 19 - h, 13, 1, tone(RED, -0.3)); }
  else { quad(x - 13, y + 20, 26, 44, RED, (p, q, k) => (p === Math.round(x - 11) || p === Math.round(x + 10) ? GOLD : (q % 9 === 0) ? tone(k, -0.14) : k)); poly([[x - 13, y + 64], [x + 13, y + 64], [x, y + 74]], RED); poly([[x - 7, y + 40], [x - 7, y + 32], [x - 4, y + 36], [x, y + 29], [x + 4, y + 36], [x + 7, y + 32], [x + 7, y + 40]], GOLD); rect(x - 15, y + 18, 30, 2, GOLD); quad(x - 6, y + 48, 12, 9, '#e8e0ee'); rect(x - 4, y + 51, 2, 2, INK); rect(x + 2, y + 51, 2, 2, INK); }
  for (const [i, j, w2, h2] of g ? [[-23, 24, 7, 13], [16, 24, 7, 13], [-23, 60, 7, 12], [16, 60, 7, 12]] : [[-4, 18, 9, 16], [-24, 50, 7, 13], [16, 44, 7, 13], [-5, 72, 9, 14]]) { if (j + h2 > H - 10) continue; quad(x + i - 2, y + j - 3, w2 + 4, h2 + 4, tone(c, 0.24)); win(x + i, y + j, w2, h2, (i + j + v) % 3 !== 0); icicles(x + i - 2, x + i + w2 + 2, y + j + h2 + 3, i + 40, 4); }
}

// ---- small things in the streets
const GLYPH = { A: ['.1.', '1.1', '111', '1.1', '1.1'], F: ['111', '1..', '11.', '1..', '1..'], G: ['.11', '1..', '1.1', '1.1', '.11'], H: ['1.1', '1.1', '111', '1.1', '1.1'], R: ['11.', '1.1', '11.', '1.1', '1.1'], B: ['11.', '1.1', '11.', '1.1', '11.'], D: ['11.', '1.1', '1.1', '1.1', '11.'], E: ['111', '1..', '11.', '1..', '111'], I: ['1', '1', '1', '1', '1'], K: ['1.1', '11.', '1..', '11.', '1.1'], L: ['1..', '1..', '1..', '1..', '111'], M: ['1...1', '11.11', '1.1.1', '1...1', '1...1'], N: ['1..1', '11.1', '1.11', '1..1', '1..1'], O: ['111', '1.1', '1.1', '1.1', '111'], P: ['11.', '1.1', '11.', '1..', '1..'], S: ['111', '1..', '111', '..1', '111'], T: ['111', '.1.', '.1.', '.1.', '.1.'], U: ['1.1', '1.1', '1.1', '1.1', '111'], V: ['1.1', '1.1', '1.1', '1.1', '.1.'], W: ['1...1', '1...1', '1.1.1', '1.1.1', '.1.1.'], Y: ['1.1', '1.1', '.1.', '.1.', '.1.'] };
const SMALL = {
  lampost: { w: 16, h: 40, n: 3, p(x, b, v) { if (v === 2) { shade(x - 4, 8, b); quad(x - 1, b - 30, 2, 30, '#4a4684', bark); quad(x - 3, b - 3, 6, 3, '#4a4684'); quad(x - 3, b - 36, 6, 6, '#28346c', (p, q) => (q < b - 33 ? '#48589c' : '#28346c')); quad(x - 4, b - 38, 8, 2, '#4a4684'); rect(x - 4, b - 39, 8, 1, SNOWLIT); icicles(x - 3, x + 3, b - 30, 5, 5); return; } shade(x - 4, 8, b); const h = v ? 30 : 15; quad(x - 1, b - h, 2, h, '#4a4684', bark); if (v) quad(x - 3, b - 3, 6, 3, '#4a4684'); quad(x - 3, b - h - 6, 6, 6, '#f0a046', (p, q) => (q < b - h - 3 ? '#ffe8a0' : '#f8b858')); quad(x - 4, b - h - 8, 8, 2, '#4a4684'); rect(x - 4, b - h - 9, 8, 1, SNOWLIT); } },
  barrel: { w: 16, h: 16, n: 4, p(x, b, v) { shade(x - 6, 12, b); const c = ['#9a6450', '#7c5a7c', '#5a7aa8', '#a87848'][v]; stack(x, b - 11, b, 4, 5, c, (p, q, k) => (p % 3 === 0 ? tone(k, -0.26) : k), { h: 4, q: 1, s: 1, j: 0 }); rect(x - 5, b - 4, 11, 1, '#a8b0d4'); rect(x - 5, b - 9, 11, 1, '#a8b0d4'); snowOn(x - 6, x + 6, b - 13, b - 8, v % 2 ? 2 : 1, v); if (v === 1) { rect(x - 2, b - 14, 2, 3, '#58a0c0'); rect(x + 1, b - 13, 2, 2, '#e8a03c'); } } },
  sledge: { w: 22, h: 16, n: 4, p(x, b, v) { shade(x - 9, 18, b); line(x - 9, b - 1, x + 7, b - 1, '#c8905c'); line(x + 7, b - 1, x + 9, b - 4, '#c8905c'); quad(x - 8, b - 5, 15, 2, WOOD, rows({ h: 2 })); for (const k of [-6, 3]) rect(x + k, b - 3, 1, 2, '#4c3048'); if (v < 3) { quad(x - 6, b - 11, 6, 6, ['#a84c5c', '#4c7a9c', '#c8803c'][v], quilt([['#a84c5c', '#c86c70'], ['#4c7a9c', '#6c9cbc'], ['#c8803c', '#e0a860']][v])); quad(x + 1, b - 9, 5, 4, '#8a6a58'); } snowOn(x - 9, x + 8, b - 13, b - 6, 1, v); } },
  log: { w: 24, h: 15, n: 4, p(x, b, v) { shade(x - 9, 18, b); for (const [i, j] of [[-6, 0], [0, 0], [6, 0], [-3, 4], [3, 4], [0, 8]].slice(0, 6 - (v % 3))) { quad(x + i - 3, b - j - 5, 6, 5, '#8a5c50'); quad(x + i - 1, b - j - 3, 2, 2, '#e0b080'); } snowOn(x - 10, x + 10, b - 14, b - 3, 2, v); } },
  fence: { w: 28, h: 9, n: 4, p(x, b, v) { for (let i = -12; i < 12; i += 4) { if (hash(i, v, 3) < 0.14) continue; quad(x + i, b - 5 - (i & 4 ? 0 : 1), 2, 5, WOOD); dot(x + i, b - 7 + (i & 4 ? 1 : 0), SNOWLIT); dot(x + i + 1, b - 7 + (i & 4 ? 1 : 0), SNOWLIT); } rect(x - 12, b - 4, 23, 1, tone(WOOD, 0.2)); } },
  cart: { w: 28, h: 20, n: 4, p(x, b, v) { shade(x - 11, 22, b); quad(x - 10, b - 10, 19, 6, ['#a84c5c', '#4c7a9c', '#8a5c50', '#6c5ca4'][v], rows({ h: 3, l: 9 })); lump(x - 5, b - 3, 3.4, 3.4, '#c8905c', null, { k: 0 }); dot(x - 5, b - 3, INK); lump(x + 5, b - 3, 3.4, 3.4, '#c8905c', null, { k: 0 }); dot(x + 5, b - 3, INK); line(x + 9, b - 8, x + 13, b - 5, WOOD); const f = [['#e0a03c', '#e8b858'], ['#58a0c0', '#8ac4dc'], ['#e8e0ee', '#c8c0dc'], ['#d85870', '#f08890']][v]; for (let i = 0; i < 6; i++) quad(x - 8 + i * 3, b - 13 - (i % 2) * 2, 3, 3, f[i % 2]); } },
  well: { w: 26, h: 34, n: 1, p(x, b) { shade(x - 9, 18, b); W(x, b, 18, 10, '#8f95cc'); rect(x - 7, b - 10, 14, 2, '#20204c'); for (const k of [-8, 6]) quad(x + k, b - 22, 2, 13, WOOD); roof(x, b - 31, b - 21, 2, 12, '#74427c', 5, 0.5); line(x, b - 20, x, b - 12, '#e8d8b8'); quad(x - 2, b - 14, 4, 3, BRASS); } },
  stove: { w: 34, h: 44, n: 1, p(x, b) { shade(x - 12, 24, b); for (const k of [-10, 7]) quad(x + k, b - 4, 3, 4, '#3c3460'); stack(x, b - 24, b - 3, 10, 12, '#5c5494', course({ h: 6, l: 30, k: 0.04 }), { h: 6, q: 1, s: 3, j: 0 }); quad(x - 7, b - 18, 14, 10, '#2c1c38'); for (let j = 0; j < 8; j++) rect(x - 6, b - 17 + j, 12, 1, ['#a83c30', '#d85c30', '#f08838', '#ffc058'][j >> 1]); for (const k of [-3, 1]) rect(x + k, b - 18, 1, 10, '#3c3460'); quad(x - 14, b - 27, 28, 3, '#7a70b0'); quad(x + 3, b - 40, 5, 13, '#5c5494'); quad(x + 1, b - 42, 9, 3, '#7a70b0'); quad(x - 10, b - 32, 9, 5, BRASS); } },
  sign: { w: 78, h: 38, n: 6, p(x, b, v) { // put up by the King, in his own big hand, for people who cannot read
    const rowsOf = [['DO NOT', 'LOOK DOWN'], ['NOT SOUP'], ['MINE'], ['THAT FIRE', 'IS MINE'], ['NO'], ['ALL WARM THINGS', 'TO THE KING']][v], wide = s => [...s].reduce((n, c) => n + (c === ' ' ? 3 : GLYPH[c][0].length + 1), -1), w = Math.max(...rowsOf.map(wide)) + 7, h = rowsOf.length * 7 + 4, x0 = Math.round(x - w / 2), top = b - 6 - h;
    shade(x0 + 2, w - 4, b); for (const k of [3, w - 6]) quad(x0 + k, b - 9, 3, 9, WOOD, bark); quad(x0, top, w, h, '#d8b080', rows({ h: 7, k: 0.05, s: v, l: 60 })); snowOn(x0 - 1, x0 + w, top - 2, top + 2, 2, v); icicles(x0 + 2, x0 + w - 2, top + h, v + 2, 3);
    rowsOf.forEach((s, j) => { let u = x0 + Math.round((w - wide(s)) / 2); [...s].forEach((c, i) => { if (c === ' ') { u += 3; return; } const g = GLYPH[c], y = top + 3 + j * 7 + Math.floor(hash(i, j + v * 3, 12) * 2.4) - 1; g.forEach((r, a) => [...r].forEach((q, k) => { if (q === '1') dot(u + k, y + a, '#4c2454'); })); u += g[0].length + 1; }); });
  } },
  snowman: { w: 24, h: 32, n: 1, p(x, b) { shade(x - 8, 16, b); const c = '#c6d6f2'; lump(x, b - 7, 8, 7, c, null, { k: 0, edge: '#6a78bc', shade: 0.16 }); lump(x, b - 17, 6, 5, c, null, { k: 0, edge: '#6a78bc', shade: 0.16 }); stack(x, b - 29, b - 20, 4, 5, '#8088b4', steel, { h: 3, q: 1, s: 1, j: 0 }); rect(x - 3, b - 26, 7, 4, '#20183c'); dot(x - 2, b - 26, '#8ab4e4'); line(x - 6, b - 17, x - 11, b - 20, WOOD); line(x + 6, b - 17, x + 10, b - 22, WOOD); quad(x + 9, b - 25, 3, 3, RED); quad(x - 13, b - 22, 3, 3, RED); rect(x - 2, b - 16, 1, 1, INK); rect(x + 1, b - 16, 1, 1, INK); rect(x - 2, b - 13, 4, 1, '#e8a03c'); } },
};

/** kind -> { w, h, m, n: how many designs, p(v) } */
export const NATURE = {
  pine: { n: 7, size: v => [WOODS[v].w, WOODS[v].h + 5], m: 5, p: (v, x, b) => { rough(0); WOODS[v].p(x, b); } },
  rock: { n: 5, size: () => [40, 36], m: 5, p: (v, x, b) => rock(x, b, [24, 28, 20, 30, 18][v], [20, 15, 24, 25, 13][v], 5 + v * 7) },
  shard: { n: 4, size: () => [40, 40], m: 5, p: (v, x, b) => shard(x, b, ['#6cb0dc', '#8c84d8', '#5cc0cc', '#7c9ce0'][v], 3 + v * 5, [1, 1.15, 0.8, 1.25][v]) },
  berry: { n: 3, size: () => [32, 22], m: 5, p: (v, x, b) => berry(x, b, 4 + v) }, fern: { n: 4, size: () => [30, 18], m: 3, p: (v, x, b) => fern(x, b, 4 + v) }, snowbank: { n: 3, size: () => [56, 22], m: 2, p: (v, x, b) => bank(x, b, [30, 40, 50][v], v + 3) },
  house: { n: 42, size: () => [44, 58], m: 5, p: (v, x, b) => { rough(0); shade(x - 11, 22, b); HOUSES[v % 14](x, b, Math.floor(v / 14)); } }, big: { n: 6, size: () => [62, 74], m: 5, p: (v, x, b) => { rough(0); shade(x - 20, 40, b); BIG[v](x, b); } },
  tower: { n: 5, size: () => [92, 212], m: 5, p: (v, x, b) => tower(x, b, v) },
  ...Object.fromEntries(Object.entries(SMALL).map(([k, s]) => [k, { n: s.n, size: () => [s.w, s.h + 5], m: 5, p: (v, x, b) => { rough(0); s.p(x, b, v); } }])),
};
/** On the castle's roofs. */
export const ROOFTOP = [
  (x, b) => { quad(x - 5, b - 20, 10, 20, '#6a6cb4', course({ h: 4, l: 7, k: 0.06, frost: 0.3 })); quad(x - 7, b - 23, 14, 3, '#8c90d0'); rect(x - 7, b - 24, 14, 1, SNOWLIT); for (const k of [-4, 1]) quad(x + k, b - 29, 4, 6, '#a4625c'); smoke(x - 1, b - 38, 1); },
  (x, b) => { quad(x - 8, b - 14, 16, 14, '#7c86cc', course({ h: 5, l: 8 })); win(x - 4, b - 11, 8, 8); roof(x, b - 25, b - 13, 2, 12, '#4f4a9a', 5, 0.5); },
  (x, b) => { quad(x - 11, b - 12, 22, 12, '#6a6cb4'); for (const k of [-9, -2, 5]) win(x + k, b - 10, 5, 7, k !== -2); rect(x - 12, b - 14, 24, 2, SNOWLIT); },
  (x, b) => { quad(x - 6, b - 17, 12, 17, '#8088c8', course({ h: 4, l: 6, frost: 0.3 })); win(x - 2, b - 13, 5, 7); roof(x, b - 38, b - 16, 1, 9, '#8c3c5c', 8, 0.4, 1.2); rect(x, b - 44, 1, 6, GOLD); quad(x + 1, b - 44, 6, 3, AMBER); },
  (x, b) => { quad(x - 4, b - 12, 8, 12, '#6a6cb4', course({ h: 4, l: 7 })); rect(x - 5, b - 14, 10, 2, SNOWLIT); quad(x - 2, b - 18, 4, 4, '#7078a8'); smoke(x + 1, b - 26, 2); },
];
export { W, roof, lamp, beam, TEAL, pine, GLYPH };
