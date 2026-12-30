// The great clocks of Tempus (seven kinds of them), its landmarks and ruins, the sundials and bloomclocks, and what grows
// from a time seed. Six pixels to a dot, like all the rest of the planet.

import * as T from '../sim/tempus.js';
import { stamp, noise, tone, mix, get, hash, bar, lump, poly, quad, rect, raw, part } from './dots.js';
import { shade } from './bonelandart.js';
import { apart } from './apart.js';
import { D, FOOT, made, at, STONES, BARK, LEAF, EDGE, stage, set, turned, wall, worn, lines, block, scatter, limb, crown } from './timethings.js';
import { RAMP } from './timeground.js';

const TAU = Math.PI * 2, snap = v => Math.round(v / D) * D, INKED = { edge: '#22151e' }, PALE = '#e2d4b4';
const brick = (u, v, c) => { const r = Math.floor(v / 5), k = (u + (r % 2) * 3 + 70) % 7; return v % 5 === 0 || k === 0 ? tone(c, -0.24) : hash(Math.floor((u + (r % 2) * 3 + 70) / 7), r, 23) < 0.28 ? tone(c, -0.1) : c; };
const board = (u, v, c) => (u % 4 === 0 ? tone(c, -0.24) : hash(u, v >> 2, 24) < 0.14 ? tone(c, -0.12) : c);
/** A clock's face with its rim; the dot in its middle is (x, y). */
export function face(x, y, r, rim, c = PALE) {
  lump(x + 0.5, y + 0.5, r + 2.6, r + 2.6, rim, null, { ...INKED, n: 2.4, k: 0 }); lump(x + 0.5, y + 0.5, r + 0.6, r + 0.6, c, null, { edge: tone(rim, -0.45), n: 2.3, k: 0, light: 0, shade: 0.12 });
  for (let k = 0; k < 12; k++) if (k % 3 === 0 || r > 6) rect(x + Math.round(Math.cos(k / 12 * TAU) * (r - 0.6)), y + Math.round(Math.sin(k / 12 * TAU) * (r - 0.6)), 1, 1, k % 3 ? '#a08a78' : '#4a3040');
}
/** One of its hands, dot by dot. (x, y): the corner of the middle dot on the screen. */
const hand = (ctx, x, y, a, l, c) => { ctx.fillStyle = c; for (let t = 0; t <= l; t += 0.5) ctx.fillRect(x + Math.round(Math.cos(a) * t) * D, y + Math.round(Math.sin(a) * t) * D, D, D); };
const heap = (x0, x1, b, high, [dk, c, lt], s) => { for (let x = Math.round(x0); x <= x1; x++) { const t = (x - x0) / (x1 - x0), h = Math.round(high * Math.sin(t * Math.PI) ** 0.6 * (0.6 + noise(x, s, 7, 26) * 0.7)); for (let v = 0; v < h; v++) rect(x, b - v, 1, 1, v === h - 1 ? lt : hash(x, v, s) < 0.2 ? dk : c); } };
const EARTH = { [T.STONE]: [STONES[0][1], STONES[0][3], STONES[0][4]], [T.RIVER]: [RAMP.straw[1], RAMP.straw[3], RAMP.straw[4]], [T.DUNES]: [RAMP.sand[1], RAMP.sand[3], RAMP.sand[4]] };

// ---- the great clocks: [how big the face is, how far its middle is over the foot]
const FACE = [
  (h, r) => [r, [r + 4, r + 17, 27][h]], // a pocket watch: propped up, on a block, or hung from a crook
  (h, r) => [r, 28 + h * 5 + r], // a grandfather clock
  (h, r) => [r, [15, 23, 31][h] + r], // a station clock on its post
  (h, r) => [r, [17, 22, 29][h] + r], // a cuckoo's house
  (h, r) => [r, [r + 4, r + 17, r + 27][h]], // an alarm clock
  (h, r) => [r, 18 + h * 7 + r], // a stone turret
  (h, r) => [r + 4, r], // a tower's face, sunk in the ground
];
const faceOf = c => FACE[c.kind](c.height, 5 + (c.scale + 1 >> 1));
const plinth = (x, b, w, h) => { quad(x - w / 2 + 0.5, b - h, w, h + 1, '#9a8a78', brick, INKED); quad(x - w / 2 - 1.5, b - h - 2, w + 4, 4, '#b4a28c', null, INKED); quad(x - w / 2 - 1.5, b - 3, w + 4, 4, '#84745f', null, INKED); };
const CLOCK = [
  (x, b, r, y, h) => { const G = '#b98a42';
    if (h === 2) { bar([[x - 9, b, 1.8], [x - 9, b - 34, 1.6], [x - 6, b - 40, 1.4], [x, b - 41, 1.4]], '#6a4a3a', null, INKED); for (let v = y - r - 5; v > b - 41; v -= 2) raw(x, v, '#e0b050'); } else if (h) plinth(x, b, 17, 12); else { lump(x + 8, b - 3, 5, 5, '#96897a', null, INKED); }
    quad(x - 1, y - r - 5, 3, 4, tone(G, -0.1), null, INKED); lump(x + 0.5, y - r - 6, 3, 2.2, G, null, { ...INKED, k: 0 }); face(x, y, r, G); if (!h) for (let k = 0; k < 13; k++) raw(x - 6 - k, b + Math.round(Math.sin(k * 0.8) * 1.2), k % 2 ? '#e0b050' : '#a8742c'); },
  (x, b, r, y) => { const c = '#8a5230', w = r + 3; quad(x - w + 2, y + r + 3, w * 2 - 3, b - y - r - 7, c, board, INKED); quad(x - w - 1, b - 6, w * 2 + 3, 7, tone(c, -0.08), board, INKED); quad(x - w, y - r - 3, w * 2 + 1, r * 2 + 7, tone(c, 0.05), board, INKED);
    poly([[x - w - 2, y - r - 3], [x - w + 2, y - r - 6], [x - 2, y - r - 6], [x + 0.5, y - r - 9], [x + 3, y - r - 6], [x + w - 1, y - r - 6], [x + w + 3, y - r - 3]], tone(c, 0.12), null, INKED); quad(x - 3, y + r + 6, 7, b - y - r - 16, '#241822', null, { edge: '#c08e40', light: 0, shade: 0 }); face(x, y, r, '#c08e40'); },
  (x, b, r, y) => { const c = '#4f5f54'; quad(x - 1, y, 3, b - y, c, null, INKED); quad(x - 5, b - 3, 11, 4, tone(c, -0.1), null, INKED); quad(x - 3, b - 8, 7, 3, c, null, INKED); bar([[x - 3, y + r + 4, 0.7], [x - r - 1, y + r - 1, 0.7]], c, null, INKED); bar([[x + 4, y + r + 4, 0.7], [x + r + 2, y + r - 1, 0.7]], c, null, INKED); face(x, y, r, c); poly([[x - 4, y - r - 3], [x + 0.5, y - r - 8], [x + 5, y - r - 3]], c, null, INKED); },
  (x, b, r, y) => { const w = r + 3; quad(x - 1.5, y + r, 4, b - y - r, '#6a4a3a', board, INKED); for (const [s, l] of [[-1, 6], [1, 9]]) { const u = x + s * (r - 1); for (let v = 0; v < l; v++) raw(u, y + r + 4 + v, '#c8a860'); lump(u + 0.5, y + r + 6 + l, 1.8, 3, '#6a4028', null, { ...INKED, k: 0 }); }
    quad(x - w, y - r - 2, w * 2 + 1, r * 2 + 5, '#94704e', board, INKED); poly([[x - w - 1, y - r - 1], [x + 0.5, y - r - 11], [x + w + 2, y - r - 1]], '#94704e', board, INKED); poly([[x - w - 5, y - r + 2], [x + 0.5, y - r - 15], [x + w + 6, y - r + 2], [x + w + 1, y - r + 2], [x + 0.5, y - r - 10], [x - w, y - r + 2]], '#7b5a4c', (u, v, q) => (v % 3 === 0 ? tone(q, -0.2) : q), INKED); face(x, y, r, '#6a4028'); rect(x - 1, y - r - 8, 3, 4, '#2a1820'); },
  (x, b, r, y, h) => { const c = '#93594a'; if (h) plinth(x, b, h > 1 ? 13 : 17, h > 1 ? 22 : 12); const f = y + r + 4; for (const s of [-1, 1]) bar([[x + 0.5 + s * (r - 1), f - 4, 1.2], [x + 0.5 + s * (r + 1), f, 1]], tone(c, -0.16), null, INKED);
    for (const s of [-1, 1]) lump(x + 0.5 + s * (r - 0.5), y - r - 3, 3.6, 2.8, '#b8944e', null, { ...INKED, k: 0 }); quad(x - 0.5, y - r - 6, 2, 4, '#7a5a40', null, INKED); face(x, y, r, c); },
  (x, b, r, y) => { const c = '#a6937c', w = r + 4; quad(x - w + 1, y - r - 4, w * 2 - 1, b - y + r + 5, c, brick, INKED); quad(x - w - 1, y - r - 7, w * 2 + 3, 5, tone(c, 0.1), null, INKED); for (const a of [-w - 1, -2.5, w - 3]) quad(x + a, y - r - 11, 5, 5, c, null, INKED); quad(x - w - 1, b - 3, w * 2 + 3, 4, tone(c, -0.12), null, INKED); poly([[x - 2, b - 1], [x + 3, b - 1], [x + 3, b - 7], [x + 0.5, b - 10], [x - 2, b - 7]], '#2c2028', null, { edge: tone(c, -0.4), light: 0 }); face(x, y, r, '#c89a48'); },
  (x, b, r, y, h, land) => { const c = '#95877a'; lump(x + 0.5, y + 0.5, r + 5, r + 5, c, brick, { ...INKED, n: 2.4, k: 0.01 }); face(x, y, r, tone(c, 0.12)); for (let v = b - 1; v < b + 8; v++) rect(x - r - 9, v, r * 2 + 20, 1, null); heap(x - r - 9, x + r + 10, b + 1, 6, EARTH[land], 3); },
];
/** Nobody has looked after them for a very long time: the dust of the country lies on them, and they have sunk into it. */
function weather(w, h, b, land, s) { const [dk, c] = EARTH[land]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = get(x, y); if (q) raw(x, y, mix(q, noise(x, y, 3, s) > 0.6 ? dk : c, Math.min(0.66, 0.16 + Math.max(0, 1 - (b - y) / 15) * 0.34 + (noise(x, y, 6, s + 1) > 0.6 ? 0.18 : 0)))); } }
const clockOf = c => { const [r, up] = faceOf(c), land = T.biomeAt(c.x + 35, c.y + 66), k = c.kind, wide = [c.height ? 13 : 11, r + 7, 9, 7, r + 6, r + 8, 0][k]; return made(`clock ${k} ${c.height} ${r} ${land}`, 48, 66, (x, b, w, h) => { CLOCK[k](x, b, r, b - up, c.height, land); weather(w, h, b, land, k * 5 + r); if (wide) heap(x - wide, x + wide + 1, b + 1, 4, EARTH[land], k + 3); }); };
export function drawClock(g, c, X, Y, ws) {
  const ctx = g.ctx, [r, up] = faceOf(c), shaking = c.kind === 4 && (ws.clock + c.i * 97) % 760 < 46 && ws.clock % 6 < 3 ? D : 0, x = snap(c.x + 35) + shaking, y = snap(c.y + 66), t = ws.clock + c.i * 31;
  shade(ctx, x, y, c.kind === 2 || c.kind === 3 || (c.kind === 0 && c.height === 2) ? 72 : r * 15, X, Y); stamp(ctx, clockOf(c), x, y + FOOT * D, X, Y, D);
  const winding = Object.values(ws.time).find(q => q.clock === c.i && q.held > 0), forward = Object.values(ws.time).some(q => q.fwd === c.i), fx = x - X, fy = y - up * D - Y, red = '#e0524e', ink = winding ? red : '#2c2030';
  if (c.kind === 1) { const n = Math.floor((28 + c.height * 5 - 3) / 2), a = Math.round(Math.sin(t * 0.06) * 2); ctx.fillStyle = '#c89a48'; ctx.fillRect(fx + Math.round(a / 2) * D, fy + (r + 7) * D, D, (n - 4) * D); ctx.fillRect(fx + (a - 1) * D, fy + (r + n + 3) * D, 3 * D, 3 * D); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(fx + (a - 1) * D, fy + (r + n + 3) * D, D, D); } // its pendulum
  if (c.kind === 3 && t % 900 < 80) { const out = t % 900 < 8 || t % 900 > 72 ? 0 : 1; ctx.fillStyle = '#f0c84a'; ctx.fillRect(fx - D * out, fy - (r + 8 + out) * D, 3 * D, 3 * D); if (out) { ctx.fillStyle = '#e0662e'; ctx.fillRect(fx + 2 * D, fy - (r + 8) * D, D, D); ctx.fillStyle = '#2a1820'; ctx.fillRect(fx + D, fy - (r + 9) * D, D, D); } } // out comes the bird
  // the hands run down; winding creeps them back, or sends them racing on
  const turn = (((c.i * 0.137 - (winding ? winding.held * 0.0008 : 0) + (forward ? ws.clock * 0.0006 : 0)) % 1) + 1) % 1, hour = turn * TAU - Math.PI / 2;
  hand(ctx, fx, fy, hour, Math.max(2, r - 4), ink); hand(ctx, fx, fy, hour * 12, r - 1.6, ink);
  const say = winding ? `REWIND ${Math.floor(winding.held / 50)}s` : forward ? 'WINDING FORWARD' : ''; if (say) g.shadowed(say, fx + 3 - say.length * 3, fy - r * D - 60, 1, red);
}

// ---- the landmarks
const ROCKY = '#b9a07e', arch = (x, b, whole, w, H, c) => { // two pillars and, if it was ever finished, what goes over them
  for (const s of [-1, 1]) { const h = whole || s < 0 ? H : H * 0.55; quad(x + s * w - 5, b - h, 10, h, c, brick, INKED); quad(x + s * w - 7, b - 4, 14, 5, tone(c, -0.1), null, INKED); if (whole || s < 0) quad(x + s * w - 7, b - h - 3, 14, 5, tone(c, 0.1), null, INKED); }
};
const WATER = RAMP.water, QUARTZ = ['#5e5a56', '#8d877c', '#aaa491', '#c4c0ab', '#dcd8c4', '#f2eedd'];
/** A crystal: [how far from the middle, how high, half as wide, how far it leans]. */
const crystal = (x, b, [a, h, w, l]) => { poly([[x + a - w, b + 1], [x + a + w, b + 1], [x + a + w * 0.8 + l, b - h * 0.82], [x + a + l * 1.1, b - h], [x + a - w * 0.8 + l, b - h * 0.78]], QUARTZ[3], (u, v, c) => { const m = x + a + l * (b - v) / h; return u > m + w * 0.25 ? QUARTZ[2] : u > m - w * 0.1 ? QUARTZ[4] : hash(u, v >> 2, 71) < 0.1 ? QUARTZ[2] : c; }, { edge: QUARTZ[0], light: 0.2, shade: 0.12 }); };
const LAND = [
  () => made('still lake', 100, 66, (x, b) => { // flat stones that lead out into it, and stop
    for (const [n, [u, v, r, e]] of [[41, -52, 9, 0], [24, -42, 7, 1], [8, -35, 9, 2], [-9, -24, 7, 3], [-22, -14, 8, 4], [-36, -4, 6, 5]].entries()) {
      const X0 = x + u, Y0 = b + v, j = (k, m) => (hash(k, e, 53) - 0.5) * m, P = STONES[n % 2 ? 7 : 0], side = [[-r + j(0, 2), -1], [-r * 0.5 + j(1, 3), -4 + j(2, 1)], [r * 0.45 + j(3, 3), -4 + j(4, 1)], [r + j(5, 2), -1 + j(6, 1)], [r * 0.55 + j(7, 3), 2], [-r * 0.6 + j(8, 3), 2]];
      if (n) for (let i = -r - 3; i <= r + 3; i++) if (hash(i, n, 51) < 0.7) raw(X0 + i, Y0 + 5 - (Math.abs(i) > r - 2 ? 1 : 0) - (Math.abs(i) > r ? 1 : 0), WATER[4]);
      poly(side.map(([p, q]) => [X0 + p, Y0 + q + 2]), P[1], null, { edge: EDGE, light: 0, shade: 0.1 }); poly(side.map(([p, q]) => [X0 + p, Y0 + q]), P[4], (p, q, c) => (hash(p, q, 52) < 0.12 ? P[3] : noise(p, q, 4, 54) > 0.62 ? P[5] : c), { bare: true, light: 0, shade: 0 });
    } }),
  () => made('unfinished gate', 74, 66, (x, b) => { arch(x, b, true, 24, 42, ROCKY);
    for (const [a, h, r] of [[-24, 48, 0], [-19, 54, 1], [24, 48, 0], [20, 54, 1]]) lump(x + a, b - h, 6, 4.4, tone(ROCKY, r * 0.08), null, { ...INKED, n: 3.4, k: 0.04 }); // its arch was never closed
    bar([[x - 11, b, 1], [x - 11, b - 56, 1]], BARK[3], null, INKED); bar([[x + 9, b, 1], [x + 9, b - 56, 1]], BARK[3], null, INKED); for (const h of [18, 36, 52]) bar([[x - 15, b - h, 0.9], [x + 13, b - h - 1, 0.9]], BARK[4], null, INKED); lump(x + 1, b - 57, 5, 4, ROCKY, null, INKED); }), // the last stone waits on the scaffold
  () => made('clock orchard', 96, 86, (x, b, w, h) => { for (const [a, r] of [[-13, 1.2], [12, 1.4], [-5, 2], [6, 1.8]]) limb([[x + a, b + 1, r * 0.6], [x + a * 0.3, b - 7, r + 1.4]], BARK); limb([[x, b, 5.4], [x - 1, b - 22, 4.2], [x + 2, b - 40, 3]], BARK); limb([[x, b - 30, 3], [x - 22, b - 48, 1.6]], BARK); limb([[x + 1, b - 33, 3], [x + 23, b - 49, 1.6]], BARK);
    crown([[-24, 52, 16, 8], [25, 53, 16, 8], [0, 54, 17, 7], [-13, 65, 17, 8], [14, 66, 17, 8], [1, 75, 14, 6]].map(([a, up, rx, ry]) => [x + a, b - up, rx, ry]), LEAF[0], 80, w, h);
    for (const [a, up, r] of FRUIT) { for (let v = 0; v < 5; v++) raw(x + a, b - up - r - 2 - v, BARK[1]); face(x + a, b - up, r, '#b98a42'); } }),
  () => made('hollow choir', 92, 76, (x, b, w, h) => { // the wind wore holes in these, and it sings in them
    const s = stage(w, h), L = [[-6, 9, 8, 54], [10, 8, 7, 46], [-22, 5, 7, 40], [25, 4, 7, 36], [-35, 1, 6, 25], [37, 0, 5, 22], [2, 1, 6, 26]], beds = [[5, 4], [4, 3], [7, 2], [4, 3], [8, 1], [3, 5], [9, 2]];
    for (const [n, [a, up, R, Z]] of L.entries()) turned(s, x + a, b - up, Z, lines([[0, R + 4], [4, R + 1], [Z * 0.5, R - 1], [Z - 7, R - 2], [Z - 5, R], [Z, R - 2]]), worn(n + 31, 0.24, 0.07), wall(beds, Z, n + 31), (u, v, r) => at(STONES[4], r > 0.9 ? 5 : r < 0.55 ? 0 : 4), 0.4);
    set(s, EDGE, b - 8); for (const [a, up, r] of [[-7, 40, 2.4], [-4, 24, 2], [9, 33, 2.2], [-23, 28, 2], [24, 24, 2], [2, 15, 1.8], [11, 17, 1.6], [-35, 14, 1.6]]) { lump(x + a, b - up, r, r * 1.3, '#38222c', null, { bare: true, light: 0, shade: 0, k: 0.05 }); rect(x + a - 1, b - up + Math.round(r * 1.3), 3, 1, STONES[3][4]); } scatter(x, b, 40, 60, STONES[1], 9); }),
  () => made('glass spire', 70, 96, (x, b, w, h) => { const s = stage(w, h); block(s, x - 12, b, 15, 9, STONES[7], 90); block(s, x + 12, b + 1, 17, 8, STONES[7], 92); set(s, EDGE, b - 2); for (const c of [[-9, 52, 6, -5], [12, 44, 6, 6], [1, 84, 8, 2], [-19, 24, 5, -5], [21, 25, 5, 5], [-4, 28, 5, -2], [9, 21, 4, 2]]) crystal(x, b - 5, c); scatter(x, b, 26, 61, STONES[7], 6); }),
  () => made('root sphere', 80, 72, (x, b) => { const c = '#7a5c44', y = b - 34; for (const [a, m] of [[-34, -20], [-24, -10], [33, 18], [25, 9], [-8, -5], [12, 6]]) limb([[x + a, b + 1, 1], [x + (a + m) / 2, b - 5, 2], [x + m, b - 14, 3]], BARK);
    lump(x, y, 27, 26, '#4a362c', null, { ...INKED, n: 2.3, k: 0.02 }); lump(x + 2, y + 2, 11, 12, '#241a1c', null, { bare: true, n: 2.3, k: 0.05, light: 0, shade: 0 }); lump(x + 2, y + 5, 5, 6, '#5c5a38', null, { bare: true, light: 0, shade: 0 }); rect(x + 1, y + 2, 3, 5, '#cfc98c'); // what it keeps
    for (let k = 0; k < 11; k++) { const s = hash(k, 54) * TAU, p = []; for (let i = 0; i <= 6; i++) { const a = s + (i / 6) * (2.2 + hash(k, 55)), r = 15 + hash(k, i, 56) * 11; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.96, 1.5 + hash(k, 57)]); } bar(p, k % 3 ? c : '#92745a', null, { edge: '#2c1a14' }); } }),
  () => made('split moon', 86, 62, (x, b) => { const y = b - 28, c = '#b8a48c', pit = (u, v, q) => { for (const [a, h, r] of [[-22, -10, 5], [-14, 9, 6], [-27, 6, 3], [18, -8, 5], [26, 8, 4], [14, 13, 4]]) { const d = Math.hypot(u - x - a, v - y - h) / r; if (d < 0.8) return tone(q, -0.2); if (d < 1.1) return tone(q, 0.2); } return hash(u >> 1, v >> 1, 58) < 0.1 ? tone(q, -0.08) : q; };
    const half = s => (u, v) => Math.hypot(u - x - s * 5, (v - y - (s > 0 ? 3 : 0))) < 26 && (u - x) * s > 5 + Math.sin(v * 0.7) * 1.6; part(half(-1), [x - 34, y - 28, x, y + 28], c, pit, INKED);
    const past = half(1); for (let v = y - 26; v < y + 32; v++) for (let u = x; u < x + 34; u++) if (past(u + 0.5, v + 0.5) && (u + v) % 2 === 0) raw(u, v, pit(u, v, '#d8c8ac')); // the half that is still in the past
    for (let v = y - 22; v < y + 23; v++) raw(x - 6 + Math.round(Math.sin(v * 0.7) * 1.6), v, '#e6d8b8'); heap(x - 34, x + 4, b + 1, 5, EARTH[T.DUNES], 5); }),
  () => made('sunken cage', 70, 64, (x, b) => { const c = '#7a5f4e', e = { edge: '#2c1c1e' }, k = 0.12, P = (a, h) => [x + a + h * k, b - h]; for (let u = -30; u <= 30; u++) if (hash(u >> 1, 1, 59) < 0.8) raw(x + u, b + (Math.abs(u) > 24 ? 0 : 2), WATER[4]); lump(...P(1, 20), 6, 8, WATER[3], null, { bare: true, light: 0, shade: 0 }); lump(...P(1, 20), 3, 4, WATER[5], null, { bare: true, light: 0, shade: 0 }); // the lost seconds hum in there
    for (const a of [-19, -11, -3, 5, 13, 20]) bar([[...P(a, 0), 1.2], [...P(a, 36), 1.2], [...P(a * 0.3, 48), 1]], c, null, e); for (const h of [6, 34]) bar([[...P(-20, h), 1.4], [...P(21, h), 1.4]], tone(c, -0.1), null, e); lump(...P(0, 51), 4.6, 4, c, null, { ...e, k: 0 }); rect(P(0, 51)[0] - 1, b - 52, 3, 3, '#2c1c1e');
    for (let u = -27; u <= 27; u++) { const h = 1 + Math.floor(hash(u, 3, 59) * 4); rect(x + u, b + 1 - h, 1, h, hash(u, 4, 59) < 0.5 ? WATER[2] : hash(u, 5, 59) < 0.4 ? RAMP.grass[2] : WATER[3]); } }),
];
const FRUIT = [[-27, 41, 4], [-13, 47, 3], [9, 42, 4], [28, 43, 3], [-3, 60, 4], [19, 61, 3]];
const ruin = whole => made(`ruin ${whole}`, 62, 58, (x, b) => { const c = '#b0987a'; arch(x, b, whole, 18, whole ? 32 : 26, c);
  if (whole) { for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 + k / 8); lump(x + Math.cos(a) * 18, b - 35 + Math.sin(a) * 14, 4.6, 4.2, tone(c, (k % 2) * 0.1), null, { ...INKED, n: 3.4, k: 0.03 }); } for (let k = 0; k < 26; k++) raw(x + Math.round((hash(k, 61) - 0.5) * 22), b - Math.floor(hash(k, 62) * 34), k % 2 ? '#c9d8c4' : '#f2f2dc'); } else for (const [a, h, r] of [[-2, 2, 5], [6, 1, 3.6], [-9, 1, 3], [25, 1, 3.4]]) lump(x + a, b - h, r, r * 0.8, c, null, { ...INKED, n: 3.4, k: 0.05 }); });
const MARK_HIGH = [0, 380, 480, 420, 540, 390, 340, 360], MARK_WIDE = [0, 390, 120, 500, 340, 400, 330, 0]; // (the cage stands in the water)

// ---- sundials and bloomclocks
const dialOf = whole => made(`dial ${whole}`, 42, 34, (x, b) => { const c = '#b8a88c';
  if (whole) { quad(x - 5, b - 8, 11, 9, tone(c, -0.14), brick, INKED); lump(x + 0.5, b - 11, 15, 6.4, c, null, { ...INKED, n: 2.2, k: 0 }); lump(x + 0.5, b - 12, 12.4, 4.4, '#e4d8bc', null, { edge: '#c89a48', n: 2.2, k: 0, light: 0, shade: 0.1 }); for (let k = 0; k < 12; k++) raw(x + Math.round(Math.cos(k / 12 * TAU) * 10), b - 12 + Math.round(Math.sin(k / 12 * TAU) * 3.4), '#5a4030'); poly([[x - 1, b - 11], [x + 2, b - 11], [x + 2, b - 22]], '#d8a23c', null, INKED); return; }
  poly([[x - 16, b - 6], [x - 6, b - 11], [x - 2, b - 5], [x - 5, b - 1], [x - 13, b]], c, null, INKED); poly([[x + 1, b - 9], [x + 11, b - 8], [x + 15, b - 3], [x + 6, b - 1], [x + 2, b - 4]], tone(c, -0.1), null, INKED); poly([[x - 4, b + 1], [x + 3, b], [x + 8, b + 2], [x + 1, b + 4]], tone(c, 0.06), null, INKED); poly([[x + 9, b - 9], [x + 12, b - 9], [x + 16, b - 20]], '#a8782e', null, INKED); for (const [a, h] of [[-12, 5], [-8, 8], [6, 6], [11, 4]]) raw(x + a, b - h, '#5a4030'); });
const bloomOf = (open, big) => made(`bloom ${open} ${big}`, 38, 44, (x, b) => { const leaf = '#727c4a', e = { edge: '#33301f' }; bar([[x, b, 1.2], [x + 1, b - 10, 1.2], [x, b - 18, 1]], leaf, null, e); poly([[x, b - 4], [x - 9, b - 9], [x - 11, b - 5], [x - 5, b - 2]], leaf, null, e); poly([[x + 1, b - 7], [x + 9, b - 13], [x + 11, b - 9], [x + 5, b - 5]], tone(leaf, 0.12), null, e);
  if (open) { for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * TAU; lump(x + 0.5 + Math.cos(a) * 10, b - 23 + Math.sin(a) * 9, 3.6, 3.4, k % 2 ? '#ffc070' : '#eadcf6', null, { edge: k % 2 ? '#a85a28' : '#7a68a4', k: 0 }); } face(x, b - 23, 5, '#d29a3a'); return; }
  const s = 5 + big; part((u, v) => Math.abs(u - x - 0.5) < s * Math.sin(Math.min(1, Math.max(0, (v - b + 18 + s * 2.4) / (s * 2.4))) * Math.PI * 0.86) + 0.4, [x - s - 1, b - 18 - s * 2.4, x + s + 2, b - 17], '#c89446', (u, v, c) => ((u + v + 90) % 4 === 0 ? tone(c, -0.3) : c), { edge: '#4a2c1c' }); raw(x, b - 19 - Math.round(s * 2.4), '#ffec9c'); });

/** Everything of this kind that stands, as { id, y, draw }. */
export function standingMarks(g, ws, X, Y, clock, see) {
  const ctx = g.ctx, out = [], near = (x, y, w = 280) => x > X - w && x < X + 960 + w && y > Y - 40 && y < Y + 1200, put = (id, y, draw) => out.push({ id, y: y - 24, draw });
  T.landmarks.forEach(([x0, y0], k) => { if (!k || !near(x0, y0)) return; const x = snap(x0), y = snap(y0); put(`landmark ${k}`, y, () => {
    if (MARK_WIDE[k]) shade(ctx, x + 12, y, MARK_WIDE[k], X, Y); ctx.globalAlpha = see(x, y, 200, MARK_HIGH[k]); stamp(ctx, LAND[k](), x, y + FOOT * D, X, Y, D);
    if (k === 2) FRUIT.forEach(([a, h, r], i) => { const t = (i % 2 ? -1 : 1) * clock * [0.004, 0.02, 0.05, 0.011, 0.09, 0.002][i] + i; hand(ctx, x + a * D - X, y - h * D - Y, t, r - 1, '#2c2030'); hand(ctx, x + a * D - X, y - h * D - Y, t * 0.2 + 2, r - 2, '#2c2030'); }); // every one at its own speed
    ctx.globalAlpha = 1; }); });
  T.RUINS.forEach(([x0, y0], k) => { if (near(x0, y0)) put(`ruin ${k}`, y0, () => { const x = snap(x0), y = snap(y0); shade(ctx, x, y, 270, X, Y); ctx.globalAlpha = see(x, y, 150, 320); stamp(ctx, ruin(!!(ws.ruinSeen[k] || ws.ruinOpen[k])), x, y + FOOT * D, X, Y, D); ctx.globalAlpha = 1; }); });
  T.relics.dials.forEach(([x0, y0], k) => { if (near(x0, y0, 120)) put(`dial ${k}`, y0, () => { const x = snap(x0), y = snap(y0), done = ws.dial?.[k]; shade(ctx, x, y, 170, X, Y); stamp(ctx, dialOf(done !== undefined), x, y + FOOT * D, X, Y, D);
    if (done !== undefined) { const a = ws.clock * 0.002 + k; ctx.fillStyle = 'rgba(70,46,40,0.6)'; for (let s = 2; s < 8; s++) ctx.fillRect(x - X + Math.round(Math.cos(a) * s) * D, y - 12 * D - Y + Math.round(Math.sin(a) * s * 0.4) * D, D, D); } else if ((Math.floor(ws.clock / 40) + k) % 6 === 0) { ctx.fillStyle = '#a8e2ff'; ctx.fillRect(x - X, y - snap(90 + (ws.clock % 40)) - Y, D, D); } }); });
  T.relics.blooms.forEach(([x0, y0], k) => { if (near(x0, y0, 120)) put(`clock bloom ${k}`, y0, () => { const x = snap(x0), y = snap(y0), open = ws.bloom?.[k] !== undefined; shade(ctx, x, y, 90, X, Y); stamp(ctx, bloomOf(open, open ? 0 : Math.round((ws.grow?.[k] ?? 0) * 4)), x, y + FOOT * D, X, Y, D);
    if (open) { hand(ctx, x - X, y - 23 * D - Y, ws.clock * 0.01, 3.4, '#2c2030'); hand(ctx, x - X, y - 23 * D - Y, ws.clock * 0.001, 2, '#2c2030'); } else if ((Math.floor(ws.clock / 30) + k) % 5 === 0) { ctx.fillStyle = '#ffe29a'; ctx.fillRect(x + 5 * D - X, y - snap(150 + ws.clock % 30) - Y, D, D); } }); });
  for (const pl of ws.plots ?? []) if (near(pl[0], pl[1], 100)) put(`plot ${pl[0]},${pl[1]}`, pl[1] + 4, () => plot(g, pl, X, Y, clock));
  return out;
}
/** The Still Lake lies flat, and a landmark you have not found yet has a shine about it. */
export function flatMarks(g, ws, X, Y, shine) {
  const ctx = g.ctx; T.landmarks.forEach(([x0, y0], k) => { const x = snap(x0), y = snap(y0); if (x < X - 320 || x > X + 1280 || y < Y - 200 || y > Y + 900) return; if (!k) apart('landmark 0', () => stamp(ctx, LAND[0](), x - 41 * D, y + 58 * D, X, Y, D));
    if (!ws.found[k]) shine(x, y); });
}

// ---- what grows from a time seed
const grown = st => made(`plot ${st}`, 36, 46, (x, b) => { const s = '#5f6b44', e = { edge: '#2c2e1c' }, leaf = '#8a9558'; lump(x + 0.5, b, 7, 2.6, '#6e523e', null, { edge: '#2c1c18', k: 0.04 }); if (!st) { rect(x, b - 3, 1, 2, '#f0d080'); return; }
  const H = [0, 6, 13, 20, 20, 17][st]; bar([[x + 0.5, b - 1, 1], [x + (st > 1 ? 2 : 0), b - H * 0.5, 0.9], [x + 0.5, b - H, 0.8]], s, null, e); for (let k = 0; k < Math.min(4, st + 1); k++) { const d = k % 2 ? 1 : -1, v = b - 2 - (k + 1) * H / 6; poly([[x + 0.5, v], [x + d * 7, v - 4], [x + d * 8, v - 1], [x + d * 4, v + 1]], st === 5 ? '#8a8464' : leaf, null, e); }
  if (st === 2) lump(x + 0.5, b - H - 2, 2.8, 3.8, '#cdb4ec', null, { edge: '#5a4482', k: 0 }); if (st === 3 || st === 4) { for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; lump(x + 0.5 + Math.cos(a) * 7, b - H - 5 + Math.sin(a) * 6.6, 3, 3, k % 2 ? '#ccb4ec' : '#ebdcf8', null, { edge: '#6a5496', k: 0 }); } face(x, b - H - 5, 3, '#d29a3a'); } if (st === 5) lump(x + 0.5, b - H - 2, 4, 3, '#9c8f72', null, { edge: '#4a4030' }); });
function plot(g, pl, X, Y, clock) {
  const ctx = g.ctx, x = snap(pl[0]), y = snap(pl[1]), st = T.plotStage(pl); stamp(ctx, grown(st), x, y + FOOT * D, X, Y, D); if (st === 3 || st === 4) hand(ctx, x - X, y - 25 * D - Y, clock * 0.02, 2, '#2c2030'); if (st !== 4) return;
  const gx = x + 7 * D - X, gy = y - 14 * D - Y, big = Math.floor(clock / 20) % 2; ctx.fillStyle = 'rgba(255,226,130,0.16)'; for (const r of [8 + big, 5 + big]) { ctx.fillRect(gx - r * D, gy - (r - 2) * D, (r * 2 + 1) * D, (r * 2 - 3) * D); ctx.fillRect(gx - (r - 2) * D, gy - r * D, (r * 2 - 3) * D, (r * 2 + 1) * D); } // the Glowling
  ctx.fillStyle = '#5f6b44'; ctx.fillRect(gx, gy - 4 * D, D, 3 * D); ctx.fillStyle = '#8a5a1c'; ctx.fillRect(gx - 2 * D, gy - 2 * D, 5 * D, 5 * D); ctx.fillStyle = '#ffd65c'; ctx.fillRect(gx - D, gy - 2 * D, 3 * D, 4 * D); ctx.fillStyle = '#fff4c0'; ctx.fillRect(gx - D, gy - 2 * D, D, 2 * D);
}
/** For the test page: a picture of every one. */
export const SHEET = [...CLOCK.flatMap((_, kind) => [0, 1, 2].map(height => ['sand', `clock ${kind} ${height}`, () => { const [r, up] = FACE[kind](height, 5 + height); return [made(`sheet ${kind} ${height}`, 48, 66, (x, b) => CLOCK[kind](x, b, r, b - up, height, T.DUNES))]; }])), ...LAND.map((f, k) => [['water', 'sand', 'straw', 'clay', 'sand', 'grass', 'clay', 'water'][k], `mark ${k}`, () => [f()]]), ['sand', 'ruin', () => [ruin(false)]], ['sand', 'ruin whole', () => [ruin(true)]], ['sand', 'dial', () => [dialOf(false)]], ['sand', 'dial whole', () => [dialOf(true)]], ['sand', 'bloom', () => [bloomOf(false, 0)]], ['sand', 'bloom open', () => [bloomOf(true, 0)]], ...[0, 1, 2, 3, 4, 5].map(s => ['sand', `plot ${s}`, () => [grown(s)]])];
