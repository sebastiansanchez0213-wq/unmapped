// Hush: the ground. Earth and moss in quiet patches, ledges laid in uneven courses, water with slow light on it, and
// the shadows of everything that stands on it. 4 pixels a dot, painted in squares as you come to them.

import { land, tone, mix, hash, fbm, raw, get, rect, strip, pool } from './dots.js';
import * as M from '../sim/hushmap.js';
import { SHADE } from './hushplants.js';

const N = 32; // dots in a square
/** Earth, moss, how much moss (lower is more), and the stone of the ledges, in each country. */
export const LAND = {
  meadow: ['#6a4c98', '#2c8488', 0.57, '#5a4284'], woods: ['#744c90', '#28807e', 0.6, '#643e78'], shore: ['#6e5298', '#2f8a88', 0.6, '#5c4684'], marsh: ['#584c94', '#2a7c94', 0.52, '#4a4280'],
  high: ['#7760a6', '#3a8c98', 0.63, '#625692'], hollow: ['#443670', '#1f5e6e', 0.62, '#40346c'], valley: ['#66509a', '#2f9288', 0.47, '#5a4888'], strand: ['#6a5a9e', '#2b7e96', 0.57, '#545086'], bank: ['#64509a', '#2c8488', 0.56, '#544686'],
  violet: ['#4a2658', '#613478', 0.49, '#44285a'], glass: ['#a08ac0', '#86b0c0', 0.58, '#8672ae'], mute: ['#8c7884', '#b09c98', 0.5, '#745e70'],
};
const SAND = '#b698cc', DARK = '#1e1432';

let sq = null; // the square being painted
function look(i, j) {
  const x0 = i * N, y0 = j * N, t = M.tile(x0 * 4 + 8, y0 * 4 + 8), W = N / 2 + 6, H = N / 2 + 20;
  sq = { i, j, x0, y0, t, W, lv: null, one: null, water: t.edge || t.river || t.pools.length > 0, mom: Math.abs(x0 * 4 + 64 - M.MOM.x) < 1700 && Math.abs(y0 * 4 + 64 - M.MOM.y) < 900 };
  if (t.flat === null) { sq.lv = new Int8Array(W * H); for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) sq.lv[b * W + a] = M.level((x0 - 6 + a * 2) * 4 + 4, (y0 - 34 + b * 2) * 4 + 4); }
  const c = [[0, 0], [N, 0], [0, N], [N, N], [N / 2, N / 2], [N / 2, 0], [0, N / 2], [N, N / 2], [N / 2, N]].map(([a, b]) => M.country((x0 + a) * 4, (y0 + b) * 4));
  if (c.every(q => q === c[0])) sq.one = LAND[c[0]];
}
const at = (x, y) => sq.lv[((y - sq.y0 + 34) >> 1) * sq.W + ((x - sq.x0 + 6) >> 1)];

/** The front of a ledge, j dots below its lip: courses of stone, no two alike, with moss hanging over the top. */
export function face(x, y, j, tall, stone, moss) {
  if (j < 2) return tone(stone, j ? 0.3 : 0.56);
  const hang = 3 + Math.floor(hash(x >> 2, 5, 61) * 7) * (hash(x >> 4, 6, 61) > 0.45 ? 1 : 0); if (j < hang) return j === hang - 1 ? tone(moss, -0.4) : hash(x, j, 62) > 0.8 ? tone(moss, 0.3) : j === 2 ? tone(moss, 0.18) : moss;
  const row = Math.floor((j - 2) / 5), m = (j - 2) % 5, wide = 9 + (row * 5) % 7, k = Math.floor((x + row * 6) / wide), e = (x + row * 6) - k * wide, h = hash(k, row, 63);
  if (j > tall - 3) return tone(stone, -0.5);
  if (m === 4) return tone(stone, -0.44); if (e === 0) return tone(stone, -0.36);
  if (h > 0.86 && m > 0) return hash(x >> 1, y >> 1, 64) > 0.35 ? tone(moss, -0.12) : tone(moss, 0.14);
  const c = h < 0.3 ? tone(stone, -0.16) : h > 0.66 ? tone(stone, 0.12) : stone; return m === 0 ? tone(c, 0.2) : e === 1 ? tone(c, 0.1) : c;
}
function water(x, y, e, dim) { // e: how many dots from the edge, below 0 is in it
  const w = fbm(x * 0.55, y * 1.5, 13, 47), deep = e < -58 ? '#125c80' : e < -26 ? '#17708e' : e < -7 ? '#1c80a0' : '#2c9fb0';
  let c = e > -1.6 ? '#8ceee0' : e < -7 ? (w > 0.6 ? tone(deep, 0.14) : w < 0.37 ? tone(deep, -0.12) : deep) : w > 0.55 ? '#38b4bc' : deep;
  if (e < -3 && y % 6 === 0) { const q = x + y * 5, s = hash(Math.floor(q / 11), y, 48); if (s < 0.18 && ((q % 11) + 11) % 11 < 7) c = e < -7 ? '#3fb0c4' : '#8ceee0'; }
  return dim ? mix(c, '#241a50', 0.42) : c;
}
function colour(x, y) {
  const i = Math.floor(x / N), j = Math.floor(y / N); if (!sq || sq.i !== i || sq.j !== j) look(i, j);
  const { t } = sq, px = x * 4 + 2, py = y * 4 + 2, r = hash(x, y, 44), [earth, moss, cut, stone] = sq.one ?? LAND[M.country(px, py)], u2 = (x >> 1) * 2 + (hash(3, y >> 1, 60) > 0.5 ? 1 : 0), v2 = (y >> 1) * 2, n = fbm(u2, v2, 16, 46);
  const L = sq.lv ? at(x, y) : t.flat, ramp = t.ramps.length ? M.inRamp(px, py, t) : null; let dark = 0, up = 0, k = 0;
  if (sq.lv) for (let q = 1; q <= 34; q++) { const h = at(x, y - q); if (h > L) { const tall = (h - L) * 15; if (q <= tall) { up = tall; k = q; } else if (q <= tall + 5) dark = q <= tall + 3 ? 0.42 : (x + y) % 2 ? 0.42 : 0; break; } }
  if (up && !ramp) return face(x, y, k - 1, up, stone, moss);
  const w = sq.water ? M.wet(px, py, t) / 4 : 99;
  if (w < 0) return water(x, y, w, earth === LAND.hollow[0] || earth === LAND.violet[0]);
  // moss and earth, in three close tones
  const way = t.trails.length ? M.trail(px, py, t) / 4 + (fbm(x, y, 9, 57) - 0.5) * 11 : 99, sy = Math.floor(y / 3), sx = Math.floor((x + hash(sy, 1, 59) * 4) / 4) * 4, m = fbm(sx + 42, sy * 3 + 1, 24, 45) + (hash(x >> 1, y >> 1, 59) - 0.5) * 0.034 + (w < 26 ? 0.08 : 0) - (L > 0 ? 0.05 * L : 0), green = way > 10 && m > cut, base = green ? moss : earth;
  let c = n > 0.57 ? tone(base, 0.09) : n < 0.43 ? tone(base, -0.12) : base;
  if (green && m < cut + 0.012) c = tone(moss, hash(x, y, 68) > 0.5 ? 0.24 : 0.08); else if (!green && way > 10 && m > cut - 0.012) c = tone(earth, -0.24);
  if (L > 0) c = tone(c, 0.08 * L);
  if (way < 9) { c = tone(earth, way < 6 ? 0.2 : 0.13); if (L > 0) c = tone(c, 0.05); if (n < 0.44) c = tone(c, -0.08); if (hash(x >> 1, y >> 1, 58) > 0.965) c = tone(c, -0.24); }
  if (r < 0.0018) c = tone(base, 0.32); else if (r > 0.9982) c = tone(base, -0.3);
  if (sq.mom) c = bed(x, y, c, n, r);
  const sand = earth === LAND.hollow[0] ? '#6a5c98' : earth === LAND.violet[0] ? '#7a5490' : SAND;
  if (w < 1) c = tone(sand, -0.5); else if (w < (t.edge ? 7 + n * 10 : 5.5)) c = r > 0.975 ? tone(sand, 0.3) : n > 0.5 ? sand : tone(sand, -0.1); else if (w < (t.edge ? 8 + n * 10 : 6.6)) c = tone(sand, -0.24);
  if (sq.lv) {
    if (up && ramp) { const s = (k - 1) % 5, a = Math.abs(px - ramp.x) > ramp.w / 2 - 8; c = tone(earth, a ? -0.3 : s === 0 ? -0.26 : s === 1 ? 0.3 : 0.14); }
    else if (!ramp) {
      if (at(x - 2, y) < L || at(x + 2, y) < L || at(x, y - 2) < L || at(x, y + 2) < L) c = r > 0.8 ? tone(moss, 0.2) : tone(earth, 0.44); // the lit lip
      else if (at(x - 2, y) > L || at(x + 2, y) > L || at(x, y + 2) > L) c = tone(stone, -0.62);
      else if (at(x - 6, y) > L || at(x, y + 4) > L) c = mix(c, DARK, 0.36);
      else if (dark) c = mix(c, DARK, dark);
    }
  }
  return c;
}
// ---- her body from above, in dots from her middle: [middle, half length, half width]
const LUMPS = [[150, -8, 196, 134], [-80, -2, 200, 120], [-190, 14, 118, 100]];
/** Above 0 is under her (a dot of the hill). */
export const mass = (x, y) => { let f = -9; for (const [a, b, u, v] of LUMPS) f = Math.max(f, 1 - (Math.abs(x - a) / u) ** 2.6 - (Math.abs(y - b) / v) ** 2.6); return f; };
/** Where she lay: the grass is pressed flat, pale and full of flowers, round a pool she kept warm. */
function bed(x, y, c, n, r) {
  const px = x * 4 + 2, py = y * 4 + 2, u = 1.16 - mass(x - M.MOM.x / 4, y - M.MOM.y / 4) + (fbm(x, y, 18, 65) - 0.5) * 0.24;
  if (u > 1) return u < 1.03 ? tone(c, -0.3) : c;
  const v = M.bedPool(px, py) + 1;
  if (v < 1) return water(x, y, (v - 1) * 18, false); if (v < 1.12) return '#e8d0ec'; if (v < 1.2) return tone(SAND, -0.24);
  const g = (x * 0.5 + y * 2 + fbm(x, y, 20, 67) * 30) % 7; const b = n > 0.55 ? '#58b898' : n < 0.44 ? '#3c9c8c' : '#48ac94';
  return r > 0.985 ? '#ffc0dc' : r > 0.972 ? '#fff0b0' : g < 1 ? tone(b, 0.24) : g < 2 ? tone(b, -0.14) : b;
}
/** Small things on the ground, and the shadows of the tall ones. */
function after(x0, y0, n) {
  const t = M.tile(x0 * 4 + 8, y0 * 4 + 8);
  for (let j = Math.floor(y0 / 11) - 1; j <= (y0 + n) / 11; j++) for (let i = Math.floor(x0 / 13) - 1; i <= (x0 + n) / 13; i++) {
    const x = i * 13 + Math.floor(hash(i, j, 53) * 11), y = j * 11 + Math.floor(hash(i, j, 54) * 9); if (x < x0 - 9 || y < y0 - 8 || x > x0 + n + 6 || y > y0 + n + 8) continue;
    const g = fbm(x, y, 30, 56), k = hash(i, j, 55), many = g > 0.52; if (k > (many ? 0.86 : 0.4)) continue; // in groups, with calm between
    const px = x * 4, py = y * 4, q = M.tile(px, py); if (M.wet(px, py, q) < 30 || (M.inMom(px, py) && M.bedPool(px, py) < 0.22) || (q.flat === null && (M.cliff(px, py) || M.cliff(px + 14, py + 8) || M.cliff(px, py - 16))) || (q.edge && M.rim(px, py) < 10)) continue;
    const land = M.country(px, py), c = get(x, y) ?? get(x + 2, y + 1) ?? LAND[land][0], way = M.trail(px, py, q) < 42, kind = Math.floor(fbm(x + 200, y, 22, 69) * 5.4 + hash(i, j, 70) * 1.6), POP = { high: '#ffd890', hollow: '#6ce0d0', marsh: '#a8f0e0', strand: '#ffd8a0', valley: '#ffc0dc', violet: '#e8a0f0', glass: '#fff0ff', mute: '#fff0d8' }[land] ?? '#ffb0dc';
    if (way) { if (k < 0.3) { const d = tone(c, -0.26); rect(x, y, 2, 2, d); rect(x + 5, y + 3, 2, 2, d); raw(x + 1, y - 1, d); raw(x + 6, y + 2, d); } else if (k < 0.4) { rect(x, y, 3, 1, tone(c, -0.28)); raw(x + 1, y - 1, tone(c, 0.26)); } } // footprints, two and two
    else if (kind <= 1) { // a tuft of grass, ragged, light at the tips
      const col = LAND[land][1], w = 5 + Math.floor(k * 9); for (let a = 0; a < w; a++) { const h = 2 + Math.floor(hash(x + a, y, 71) * (a > 1 && a < w - 2 ? 6 : 3)), t1 = tone(col, [-0.24, 0.06, 0.24][(a + i) % 3 < 0 ? 0 : (a + i) % 3]); for (let b = 0; b < h; b++) raw(x + a + (b > 3 && a & 1 ? 1 : 0), y - b, b === h - 1 ? tone(t1, 0.4) : t1); raw(x + a, y + 1, tone(c, -0.36)); }
    } else if (kind === 2) for (let a = 0; k < 0.55 && a < 4; a++) { const p = x + Math.floor(hash(x, a, 72) * 11), s = y + Math.floor(hash(y, a, 73) * 7); raw(p, s, a % 3 === 2 ? '#fff0b0' : POP); raw(p + 1, s, tone(POP, -0.2)); raw(p, s + 1, tone(c, -0.36)); raw(p, s - 1, tone(POP, 0.4)); }
    else if (kind === 3) { if (k > 0.3) continue; // stones, low and square
      const st = tone(LAND[land][3], 0.3); for (const [a, b, w, h] of [[0, 0, 5, 3], [6, 2, 3, 2], [2, 4, 4, 2]].slice(0, 1 + Math.floor(k * 4))) { rect(x + a, y + b - h, w, h, st); rect(x + a, y + b - h, w - 1, 1, tone(st, 0.34)); raw(x + a + w - 1, y + b - 1, tone(st, -0.3)); rect(x + a, y + b, w + 1, 1, tone(c, -0.42)); }
    } else if (kind === 4) { for (const [a, h] of [[0, 3], [2, 5], [4, 2], [6, 4]]) { for (let b = 0; b < h; b++) raw(x + a + (b > 2 ? 1 : 0), y - b, tone(c, b === h - 1 ? 0.5 : 0.24)); raw(x + a, y + 1, tone(c, -0.3)); } }
    else { rect(x, y, 3, 1, tone(c, -0.28)); raw(x + 1, y - 1, tone(c, 0.26)); raw(x + 5, y + 2, tone(c, 0.34)); raw(x + 5, y + 3, tone(c, -0.3)); }
  }
  for (let j = Math.floor(y0 / 130) - 1; j <= (y0 + n) / 130; j++) for (let i = Math.floor(x0 / 150) - 1; i <= (x0 + n) / 150; i++) { // light, where it gets down to the floor of the wood
    if (hash(i, j, 85) > 0.62) continue; const x = i * 150 + Math.floor(hash(i, j, 86) * 110), y = j * 130 + Math.floor(hash(i, j, 87) * 90), w = 20 + Math.floor(hash(i, j, 88) * 16), h = 15 + Math.floor(hash(i, j, 89) * 10); if (x + w < x0 - 14 || x - 14 > x0 + n || y > y0 + n || y + h < y0 || M.country(x * 4 + 40, y * 4 + 30) !== 'violet') continue;
    for (let b = 0; b < h; b++) { const s = Math.round(b * 0.5) + (hash(b >> 1, i, 90) > 0.5 ? 1 : 0); for (let a = -2; a < w + 2; a++) { const c = get(x + a - s, y + b); if (c) raw(x + a - s, y + b, mix(c, '#f0b8f0', a < 0 || a >= w || b < 2 || b > h - 3 ? 0.14 : (a * 2 + b) % 23 < 7 ? 0.2 : 0.32)); } }
  }
  for (const p of M.plantsIn(x0 * 4 - 170, y0 * 4 - 20, (x0 + n) * 4 + 170, (y0 + n) * 4 + 100)) {
    const x = p.x / 4, y = p.y / 4, w = SHADE[p.k]; strip(x - (w >> 1) + 1, y - 1, w); if (p.big && p.k !== 'thorn') strip(x - (w >> 1) + 5, y + 2, w - 6, 0.22);
    if (p.k === 'hook') pool(x + (p.v % 2 ? -10 : 12) * 0.6, y + 2, 12, '#7af0d8', 0.15);
  }
  for (const [x, y] of M.FRUIT_TREES) strip(x / 4 - 15, y / 4 - 1, 32);
  for (const [x, y] of M.BELLS.concat([M.FAR_BELL])) strip(x / 4 - 14, y / 4 - 1, 12);
  for (const [x, y] of M.PODS) strip(x / 4 - 9, y / 4 - 1, 20);
  for (const [x, y] of M.SPRINGS) strip(x / 4 - 12, y / 4 - 1, 25);
}
export const ground = land(colour, { n: N, keep: 460, after, calm: 1 });
