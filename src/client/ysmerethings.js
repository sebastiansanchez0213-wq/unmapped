// What else stands in Ysmere: the towers of its wall and the gate (the wall itself is in ysmerewall.js), and in the streets the stalls, wells,
// lamps, jars and trees. Six pixels to a dot, like the houses (ysmerehomes.js), and like them there is a ruin of each.

import { tone, mix, hash, noise, part, poly, quad, lump, bar, rect, raw, line } from './dots.js';
import { build, brick, tiles, planks, plaster, leaves, canopy, cone, knob, clock, decay, overgrown, faded, wheel, quarter, INK, SOFT, BRASS, SHINE, LAMP, LEAF, ROOFS, NIGHT, PALE, SILVER, STEEL, WHITE, COLD } from './ysmerehomes.js';

const STONE = '#b99d7c', WOOD = '#7c4a36';
const look = (n, old, extra = {}) => { const o = { n, old, C: '#dcc09a', S: STONE, W: WOOD, T: '#f0ddb4', R: '#b8503e', D: '#7a4a34', ...extra }; if (old) for (const k of 'CSWTRD') o[k] = faded(o[k]); return o; };

// ---- the towers and the gate
const rubble = (x0, x1, b, n, many) => { for (let k = 0; k < many; k++) { const x = x0 + hash(k, n, 101) * (x1 - x0), r = 1.6 + hash(k, n, 102) * 2.6; lump(x, b - 1 - hash(k, n, 103) * 4, r + 1.2, r, hash(k, n, 104) < 0.5 ? '#9a917c' : '#a89d85', null, { ...INK, n: 3.6, k: 0.05 }); } };
/** A tower on the wall: [left side, foot, wide, deep]. Number 8 is the gate's own, with a clock on it, and 9 the post on its other side. */
export function towerArt(era, k, [, , w]) {
  const old = era === 0, o = look(k * 53 + 11, old, { R: ROOFS[[0, 4, 5, 7, 1, 3, 6, 2, 4, 4][k] ?? k * 5 % 8][0] });
  if (k === 9) return build(`ysmere tower ${era} ${k}`, w + 10, 38, 34, old ? 0.12 : 0.03, b => { // a lantern as big as a Lusk
    const x = 5 + (w >> 1); quad(x - (w >> 1), b - 9, w, 9, o.S, brick(o.n), SOFT); quad(x - (w >> 1), b - 13, w, 5, tone(o.S, 0.14), null, INK); if (old) { rubble(6, w + 4, b, 5, 3); overgrown(4, w + 6, b, 5); rect(x, b - 20, 2, 8, '#6a5a4a'); return; }
    rect(x - 1, b - 18, 3, 7, '#4a3440'); quad(x - 4, b - 28, 9, 10, LAMP, (u, v, c) => (u === x ? '#8a5a30' : v > b - 22 ? '#ffe9a8' : c), { edge: '#4a3020', light: 0, shade: 0 }); poly([[x - 7, b - 28], [x, b - 34], [x + 1, b - 34], [x + 8, b - 28]], BRASS, null, INK);
  });
  const high = k === 8 ? 62 : 44, H = high + 8;
  return build(`ysmere tower ${era} ${k}`, w + 14, H, H - 4, old ? 0.14 : 0.04, b => {
    const x = 7 + (w >> 1), r = w >> 1, body = high - 18; quad(x - r, b - body, w, body, o.S, brick(o.n), SOFT); quad(x - r - 1, b - 5, w + 2, 5, tone(o.S, -0.06), brick(o.n + 1), INK);
    if (k === 8) { quad(x - r, b - body + 3, w, 17, o.C, plaster(o.n), SOFT); clock(x - 1, b - body + 12, 6, o); const c = o.R; poly([[x - 4, b - body + 22], [x + 4, b - body + 22], [x + 4, b - 8], [x, b - 12], [x - 4, b - 8]], c, (u, v, q) => (u === x - 4 || u === x + 3 ? tone(q, 0.26) : v % 6 === 0 ? tone(q, -0.12) : q), INK); }
    else { quad(x - 2, b - body + 9, 4, 6, NIGHT, null, { edge: tone(o.S, 0.24), light: 0, shade: 0 }); if (!old) rect(x - 1, b - body + 10, 2, 4, LAMP); }
    quad(x - r - 2, b - body - 3, w + 4, 5, tone(o.S, 0.14), null, INK); for (let u = x - r - 2; u < x + r; u += 6) quad(u, b - body - 6, 4, 4, tone(o.S, 0.06), null, INK);
    cone(x - 1, b - high, b - body - 3, r, o, 0); knob(x - 1, b - high + 1, o, 3); if (!old) poly([[x, b - high - 3], [x + 6, b - high - 1], [x, b - high + 1]], '#f0ddb4', null, INK);
    if (old) { decay(w + 14, H, b, o, false); overgrown(5, w + 9, b, k + 3); }
  });
}

// ---- what stands in the streets
const TREES = [[LEAF, [[-6, -17, 7, 6], [6, -18, 7.5, 6], [0, -24, 8, 6.5], [1, -14, 8, 5]]], [['#35442f', '#4d5e3c', '#69784a', '#8e9a60'], [[0, -13, 5.5, 7], [0, -21, 5, 7], [0, -29, 3.6, 6]]], [['#8c4a34', '#bd6e3c', '#dc9a4c', '#f2c878'], [[-6, -15, 6.5, 5.5], [5, -17, 7, 6], [-1, -22, 7, 6]]]];
const GOODS = [
  (x, y) => { for (const u of [-7, -1, 5]) { quad(x + u, y - 4, 4, 4, '#f6ecd0', null, { edge: BRASS, light: 0, shade: 0 }); raw(x + u + 1, y - 2, '#2a1822'); raw(x + u + 2, y - 3, '#2a1822'); } },
  (x, y) => { for (let u = -8; u < 9; u++) for (let v = 0; v < 3; v++) if (v < 2 || hash(u, v, x) < 0.5) raw(x + u, y - 1 - v, [['#e07a3c', '#f2b04a'], ['#7c8a4a', '#a5ab68'], ['#b8405a', '#e07884']][Math.floor((u + 9) / 6)][(u + v) & 1]); },
  (x, y) => { for (const [u, c] of [[-8, '#3f8ea4'], [-3, '#d8685a'], [2, '#e4b04c'], [6, '#7a5a9c']]) { rect(x + u, y - 4, 4, 4, c); rect(x + u, y - 4, 4, 1, tone(c, 0.35)); rect(x + u + 3, y - 3, 1, 3, tone(c, -0.3)); } },
  (x, y) => { for (const [u, c] of [[-7, '#e2b25e'], [-3, '#c86a4a'], [1, '#6f9cc0'], [5, '#e8dcc0']]) { rect(x + u, y - 4, 3, 4, '#bfe0e2'); rect(x + u, y - 2, 3, 2, c); rect(x + u + 1, y - 5, 1, 1, '#7a4a34'); } },
];
const MAKE = {
  tree: [34, 42, (x, b, n, o) => { const [tones, lobes] = o.old ? TREES[n % 3 === 1 ? 1 : 0] : TREES[n % 3], big = o.old ? 1.14 : 1; bar([[x, b, 1.9], [x + (n & 1 ? 1 : -1), b - 12 * big, 1.2]], '#6a4f38', (u, v, c) => (u > x ? tone(c, -0.24) : c), INK); leaves(lobes.map(([u, v, rx, ry]) => [x + 0.5 + u * big, b + v * big, rx * big, ry * big]), n * 7, tones, mix(tones[0], '#1c1420', 0.55)); if (o.old) overgrown(x - 9, x + 10, b, n); }],
  well: [24, 27, (x, b, n, o) => { // you wind the bucket up with a cog
    if (!o.old) { rect(x - 6, b - 17, 2, 12, o.W); rect(x + 5, b - 17, 2, 12, tone(o.W, -0.14)); rect(x - 4, b - 13, 9, 1, '#4a3024'); rect(x, b - 12, 1, 5, '#e8d8b0'); wheel(x + 8, b - 12, 4, n, BRASS, 8); }
    part((u, v) => ((u - x - 0.5) / 7.5) ** 2 + ((v - b + 7) / 3) ** 2 < 1 || Math.abs(u - x - 0.5) < 7.5 && v > b - 7 && v < b - 1 + (Math.abs(u - x) > 5 ? -1 : 0), [x - 8, b - 10, x + 9, b], o.S, brick(n), SOFT); part((u, v) => ((u - x - 0.5) / 5.5) ** 2 + ((v - b + 7) / 1.9) ** 2 < 1, [x - 6, b - 9, x + 7, b - 5], o.old ? '#3a4a34' : '#3f7f94', (u, v, c) => (v < b - 7 ? tone(c, -0.4) : u % 5 === 0 ? tone(c, 0.3) : c), { edge: INK.edge, light: 0, shade: 0 });
    if (o.old) { overgrown(x - 9, x + 10, b, n); return; } poly([[x - 9, b - 16], [x - 4, b - 23], [x + 5, b - 23], [x + 10, b - 16]], ROOFS[n % 8][0], tiles(n), INK); rect(x - 4, b - 24, 9, 1, tone(ROOFS[n % 8][0], 0.26)); }],
  stall: [32, 28, (x, b, n, o) => { rect(x - 11, b - 17, 23, 11, '#3a2428'); for (const u of [x - 11, x + 11]) rect(u, b - 18, 1, 17, '#5e3c2c'); quad(x - 11, b - 8, 23, 8, WOOD, planks, INK); rect(x - 11, b - 8, 23, 1, tone(WOOD, 0.3)); GOODS[n % 4](x, b - 8); canopy(x - 13, b - 24, 27, 9, ROOFS[n % 8][0], 0); if (n % 3 === 0) { quad(x + 9, b - 4, 5, 4, '#b98a52', planks, INK); raw(x + 10, b - 5, '#e07a3c'); raw(x + 12, b - 5, '#7ba04e'); } }],
  lamp: [13, 28, (x, b, n, o) => { if (o.old) { bar([[x, b, 1], [x + (n & 1 ? 2 : -2), b - 11 - n % 5, 0.8]], '#6a5a4a', null, INK); overgrown(x - 5, x + 6, b, n); return; } quad(x - 2, b - 3, 5, 3, STONE, null, INK); rect(x - 1, b - 17, 3, 14, INK.edge); rect(x, b - 17, 1, 14, '#6a4c58'); quad(x - 2, b - 23, 5, 6, LAMP, (u, v, c) => (v > b - 20 ? '#ffeeb8' : c), { edge: '#4a3020', light: 0, shade: 0 }); rect(x - 3, b - 24, 7, 1, BRASS); rect(x - 1, b - 25, 3, 1, SHINE); }],
  crystal: [30, 36, (x, b, n) => { // it was grown, not cut
    const [c, lt, dk] = [['#8fdcf2', '#e4fbff', '#4f9ccb'], ['#b3b0f2', '#eceaff', '#7470c4'], ['#96e8cc', '#e6fff6', '#4aa892']][n % 3], m = x + 0.5; bar([[m, b, 2], [m + (n % 2 ? 1 : -1), b - 12, 1.1]], SILVER, (u, v, q) => (u > x ? STEEL : q), COLD);
    for (const [a, l, w] of [[-1.1, 11, 2.6], [1.05, 12, 2.6], [-0.55, 15, 3], [0.6, 14, 3], [0, 18, 3.4]]) { const x0 = m + Math.sin(a) * 2, y0 = b - 11 - Math.cos(a) * 1, ux = Math.sin(a), uy = -Math.cos(a), px = -uy * w, py = ux * w; poly([[x0, y0], [x0 + ux * l * 0.55 - px, y0 + uy * l * 0.55 - py], [x0 + ux * l, y0 + uy * l], [x0 + ux * l * 0.55 + px, y0 + uy * l * 0.55 + py]], c, (u, v) => { const k = (u + 0.5 - x0) * -uy + (v + 0.5 - y0) * ux; return k < -0.4 ? lt : k < 0.8 ? c : dk; }, { edge: '#35507e', light: 0, shade: 0 }); }
  }],
  beam: [13, 30, (x, b) => { quad(x - 2, b - 3, 5, 3, SILVER, null, COLD); rect(x - 1, b - 17, 3, 14, COLD.edge); rect(x, b - 17, 1, 14, PALE); rect(x - 1, b - 18, 3, 1, STEEL); quad(x - 1, b - 25, 3, 5, '#a4ecff', (u, v, c) => (v < b - 22 ? WHITE : c), { edge: '#4a86b4', light: 0, shade: 0 }); }],
  jars: [16, 14, (x, b, n) => { for (const [u, v, r, h, c] of [[-3, -1, 2.6, 4, '#b0643e'], [3, -1, 2.4, 3.2, '#c88a52'], [0, 0, 2.8, 3.4, '#8f5644']].slice(0, 2 + n % 2)) { lump(x + u + 0.5, b + v - h, r, h, c, (p, q, k) => (Math.round(q - b - v + h) === -1 ? tone(k, 0.3) : k), { ...INK, n: 2.4, k: 0 }); quad(x + u - 1, b + v - h * 2 - 1, 3, 2, tone(c, 0.16), null, INK); } }],
};
/** How wide the picture of each is. */
export const SPAN = Object.fromEntries(Object.entries(MAKE).map(([what, [w]]) => [what, w]));
/** One of THINGS, in one age. */
export function thingArt(what, n, era) { const [w, h, paint] = MAKE[what], old = era === 0; return build(`ysmere ${what} ${n} ${era}`, w, h, h - 3, old ? 0.12 : 0.05, b => paint(w >> 1, b, n, look(n, old))); }
