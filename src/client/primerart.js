// PRIMER, where new pilots learn: a mown clearing in a violet thicket, the path everyone has walked, and the training things.
// Four pixels a dot, the sparkbot, the cube and the flowers three. Drawing only: where things are is in sim/primer.js. Whoever
// stands at (x, y) has their feet at y + 28, so everything here stands that much lower than its spot in the plans.

import * as P from '../sim/primer.js';
import { land, picture, stamp, hash, noise, fbm, tone, mix, part, poly, quad, lump, bar, line, rect, raw, rough, boards, fig } from './dots.js';
import { textWidth } from './pixeltext.js';
import { apart } from './apart.js';
import { JavaRandom } from '../sim/rng.js';

const FEET = 28;
// ---- the ground
const GRASS = ['#3b6b46', '#477a4b', '#538850', '#639a58', '#86b86c'], TRAIL = ['#7d6446', '#94784f', '#a98b5e', '#bb9f70', '#d3ba8a'], CLAY = ['#46434e', '#575360', '#676370', '#77727e', '#918b96'];
const WOOD = [['#1b1732', '#2a2349', '#383060', '#4a4079', '#655a94'], ['#241734', '#38214e', '#4b2d61', '#623e78', '#805a92']], BUD = ['#c987a6', '#d9b6c8', '#a8c6c0'], BURNT = ['#3c3432', '#4d4440', '#5f544c'];
const NORTH = 110, SOUTH = 251, WEST = 36, EAST = 664, YARD = [P.YARD_X0 / 4, P.GATE_X / 4], BERTH = [75, 74, 292]; // (dots: the clearing's edges, the yard, and where ships come down north and south of it)
/** Burnt ground where ships stand: above 0 inside. */
const berth = (x, y) => Math.max(1 - ((x - BERTH[0]) / 44) ** 2 - ((y - BERTH[1]) / 30) ** 2, 1 - ((x - BERTH[0]) / 44) ** 2 - ((y - BERTH[2]) / 34) ** 2) + (noise(x, y, 7, 611) - 0.5) * 0.3;
const lane = (x, y) => y > 60 && y < 300 && Math.abs(x - BERTH[0]) < 16; // the way in from there
// the thicket: crowns one behind the other, each its own size
const CW = 14, CH = 9, crowns = new Map();
const crown = (i, j) => {
  const key = i * 4096 + j; let c = crowns.get(key); if (c !== undefined) return c;
  const x = (i + 0.5 + (hash(i, j, 601) - 0.5) * 0.6) * CW + (j & 1 ? 7 : 0), y = (j + 0.5 + (hash(i, j, 602) - 0.5) * 0.6) * CH, rx = 8 + hash(i, j, 603) * 4, ry = rx * 0.74;
  c = (y + ry < NORTH || y - ry > SOUTH || x + rx < WEST || x - rx > EAST) && berth(x, y) < -0.25 && !lane(x, y) ? { x, y, rx, ry, w: WOOD[noise(x, y, 60, 604) > 0.56 ? 1 : 0], bud: hash(i, j, 605) < 0.16 ? BUD[Math.floor(hash(i, j, 606) * 3)] : null, i, j } : null;
  crowns.set(key, c); return c;
};
/** The crown in front at this dot: [crown, across, down, how near its rim], or null. */
function over(x, y) {
  let best = null; const j0 = Math.floor(y / CH), i0 = Math.floor(x / CW);
  for (let j = j0 + 2; j >= j0 - 2 && !best; j--) for (let i = i0 - 2; i <= i0 + 1; i++) {
    const c = crown(i, j); if (!c || best && best[0].y > c.y) continue; const u = (x - c.x) / c.rx, v = (y - c.y) / c.ry, a = Math.atan2(v, u), d = u * u + v * v + Math.sin(a * 5 + c.i * 2.1 + c.j) * 0.1 + (hash(x, y, 607) - 0.5) * 0.16;
    if (d < 1) best = [c, u, v, d];
  }
  return best;
}
const near = (x, y) => y < NORTH + 5 || y > SOUTH - 12 || x < WEST + 5 || x > EAST - 5;
const leaves = (x, y, [c, u, v, d]) => {
  const l = -u * 0.5 - v * 0.8, W = c.w; if (d > 0.8 && v > 0) return W[0]; let k = d > 0.82 && v < -0.2 ? 4 : l > 0.42 ? 3 : l > -0.18 ? 2 : 1;
  const b = Math.floor(y / 3), z = x + c.i + (b & 1) * 2, a = Math.floor(z / 5), h = hash(a, b, 608), m = ((z % 5) + 5) % 5, n = ((y % 3) + 3) % 3; // small leaves, lit on one side
  if (h < 0.5) { if (n === 0 && m > 0 && m < 3) k++; else if (n === 1 && m < 4 && (m === 0 || m === 3)) k--; else if (n === 2 && m > 0 && m < 3) k--; }
  if (c.bud && h > 0.86 && n === 0 && m < 2 && l > -0.2) return m ? tone(c.bud, -0.2) : c.bud;
  return W[Math.max(0, Math.min(4, k))];
};
const trail = (x, y) => { const c = 172.5 + (noise(x, 3, 46, 612) - 0.5) * 9, half = 12 + (noise(x, 9, 24, 613) - 0.5) * 5; return Math.max(half - Math.abs(y - c), Math.min(13 - Math.abs(x - 75 + (noise(y, 4, 20, 614) - 0.5) * 6), y - 78, 288 - y)) - Math.max(0, 62 - x) - Math.max(0, x - 652) + (noise(x, y, 5, 615) - 0.5) * 5; };
const SCORCH = [[540, 128], [551, 156], [543, 187], [550, 214], [541, 240]];
function colour(x, y) {
  const wild = near(x, y) || Math.abs(x - 75) < 60 && (y < 122 || y > 238), o = wild ? over(x, y) : null; if (o) return leaves(x, y, o);
  const h = hash(x, y, 616), b = wild ? berth(x, y) : -9, t = trail(x, y);
  const dark = wild && [1, 2, 3].some(k => over(x - (k >> 1), y - k)); // the thicket's shadow on the grass
  let c;
  if (b > 0) c = BURNT[h < 0.12 ? 0 : noise(x, y, 9, 617) > 0.55 ? 2 : 1];
  else if (x > YARD[0] + (noise(4, y, 9, 618) - 0.5) * 5 && x < YARD[1] + (noise(8, y, 9, 619) - 0.5) * 5) { // the yard: clay, dried and cracked, burnt where the bot has been
    const n = fbm(x, y * 1.3, 34, 620), crack = Math.abs(noise(x, y, 13, 621) - 0.5) < 0.028 && noise(x, y, 40, 622) > 0.42; let k = n > 0.6 ? 3 : n < 0.38 ? 1 : 2; if (t > 1) k = Math.min(4, k + 1); if (crack) k = 0; else if (h > 0.965) k++; else if (h < 0.03) k--;
    c = CLAY[Math.max(0, Math.min(4, k))];
    for (const [sx, sy] of SCORCH) { const dx = x - sx, dy = (y - sy) * 1.5, d = Math.hypot(dx, dy); if (d > 14) continue; const r = 6 + 6 * noise(Math.atan2(dy, dx) * 4 + sx, sy, 1.3, 623); if (d < r * 0.55) c = '#2b2830'; else if (d < r) c = '#38343e'; }
  } else if (t > 0) { // the path
    const n = noise(x, y * 2, 22, 624); let k = t > 5 ? (n > 0.62 ? 3 : 2) : t > 1.6 ? 2 : 1; if (h > 0.96) k++; else if (h < 0.05) k--; c = TRAIL[Math.max(0, Math.min(4, k))];
    const i = Math.floor(x / 11), j = Math.floor(y / 8), q = hash(i, j, 625); if (q < 0.2) { const u = x - i * 11 - 2 - Math.floor(q * 25), v = y - j * 8 - 2; if (u >= 0 && u < 3 && v >= 0 && v < 2) c = v ? TRAIL[0] : u ? TRAIL[4] : TRAIL[3]; }
  } else {
    const n = fbm(x, y * 1.5, 52, 626); let k = n > 0.6 ? 3 : n < 0.4 ? 1 : 2; if (t > -2.5) k = Math.max(1, k - 1); c = GRASS[k];
    const i = Math.floor(x / 9), j = Math.floor(y / 6), q = hash(i, j, 627); // tufts, leaning with the wind
    if (q < 0.26) { const u = x - i * 9 - 2 - Math.floor(q * 15), v = y - j * 6 - 4; if (v === 0 && u >= 0 && u < 4) c = GRASS[Math.max(0, k - 1)]; else if (v < 0 && v > -4 && (u === 0 && v > -2 || u === 1 - (v < -2 ? -1 : 0) || u === 3 && v > -3)) c = GRASS[Math.min(4, k + 1)]; } else if (h > 0.985) c = GRASS[Math.min(4, k + 1)];
    if (t > -1.2 && h < 0.4) c = TRAIL[1];
  }
  return dark ? tone(c, -0.3) : c;
}
const lawn = land(colour, { keep: 260 });
export const ground = (g, cx, cy) => lawn(g.ctx, cx, cy);

// ---- flowers, three pixels a dot
const STALK = '#3c6a40', FIELD = [
  [['.a.a.', 'abaca', 'abbca', '.bbc.', '..g..', 'g.g..', '.gg.g', '..gg.', '..g..'], { a: '#dcae4c', b: '#c28a34', c: '#96642a' }], // a cup of gold
  [['..a..', '.aba.', 'abcba', '.aba.', '..a..', '..g..', 'g.g.g', '.ggg.', '..g..'], { a: '#c87c92', b: '#a85674', c: '#e8c8a0' }], // a rose star
  [['.ggg..', 'g...g.', 'a.g.a.', 'ab.gab', 'b...bb', '...g..', '..gg..', '..g...'], { a: '#dfe0d2', b: '#a9b8ae' }], // two pale bells
  [['a.a.a', 'aabaa', '.bbb.', '.gbg.', '..g..', '.gg..', '..gg.', '..g..'], { a: '#cf7f43', b: '#9e5230' }], // a rusty thistle
];
export const flower = kind => fig(FIELD[kind][0], { ...FIELD[kind][1], g: STALK }, true, '#294a37'), blooms = new Map();
const bloom = kind => { let c = blooms.get(kind); if (!c) blooms.set(kind, c = flower(kind)); return c; };
const random = new JavaRandom(7), FLOWERS = Array.from({ length: 160 }, () => [random.nextDouble() * P.MAP_W, random.nextDouble() * P.MAP_H, random.nextInt(4)])
  .filter(([x, y]) => x > 170 && y > 470 && x < P.MAP_W - 180 && y < 990 && Math.abs(y - 690) > 74 && (x < P.YARD_X0 - 16 || x > P.GATE_X + 20) && Math.abs(x - 300) > 80);

// ---- things that stand up: each picture has its foot in the middle of its bottom edge
/** A board on two posts, `wide` dots; lit while its lesson is on. */
export const board = (wide, lit, n) => picture(`primer board ${wide} ${lit} ${n}`, wide + 4, 21, () => {
  const c = lit ? '#cf9f60' : '#9a7550', w = wide, was = rough(0.2);
  for (const x of [5 + n % 3, w - 7 - n % 2]) { rect(x, 9, 3, 11, '#4a3426'); rect(x, 9, 1, 11, '#6d4f38'); rect(x - 1, 19, 5, 1, '#2f4a36'); }
  poly([[2, 5 + n % 2], [w + 1, 4], [w + 2 - n % 2, 14], [3, 15 - n % 2]], c, (x, y, k) => (y === 9 && x % 13 !== 4 ? tone(k, -0.22) : (x * 5 + y * 3) % 23 === 0 ? tone(k, -0.12) : k)); rough(was);
  for (const x of [6 + n % 3, w - 6 - n % 2]) { raw(x, 6, '#5d5a66'); raw(x, 13, '#4b4854'); }
  for (let x = 4; x < w * 0.4; x++) if (hash(x, n, 631) < 0.5) raw(x, 4, '#5f8a4c'); // moss
  for (const x of [3, w]) { rect(x - 1, 0, 3, 5, '#3a3440'); rect(x, 1, 1, 3, lit ? '#ffe9a8' : '#6d6878'); if (lit) { raw(x - 1, 2, '#e8a848'); raw(x + 1, 2, '#e8a848'); } } // a lamp at each end
});
export const flag = (green, f) => picture(`primer flag ${green} ${f}`, 19, 27, () => {
  const c = green ? '#a9dcc0' : '#b8443c'; lump(5, 24.5, 4, 2, '#77727e', null, { ph: 1 }); rect(4, 2, 2, 22, '#5a4030'); rect(4, 2, 1, 22, '#83624a'); rect(4, 0, 2, 2, '#d3ba8a');
  for (let x = 0; x < 12; x++) { const d = Math.round(Math.sin(x * 0.75 - f * Math.PI / 2) * (0.4 + x * 0.09)), h = x > 9 ? 7 - (x - 9) : 8, k = Math.cos(x * 0.75 - f * Math.PI / 2); for (let y = 0; y < h; y++) raw(6 + x, 3 + y + d, y === 0 || y === h - 1 || x === 11 ? tone(c, -0.42) : y > 4 ? tone(c, k > 0.3 ? -0.2 : -0.08) : k > 0.5 ? tone(c, 0.2) : k < -0.6 ? tone(c, -0.16) : c); }
});
export const crate = () => picture('primer crate', 21, 20, () => {
  const c = '#94693f', side = (x, y, k) => (y % 4 === 3 ? tone(k, -0.34) : (x * 7 + y * 5) % 19 === 0 ? tone(k, -0.14) : y % 4 === 0 ? tone(k, 0.1) : k);
  poly([[3, 2], [18, 2], [19, 7], [2, 7]], tone(c, 0.2), (x, y, k) => (x % 5 === 0 ? tone(k, -0.24) : k)); quad(2, 7, 17, 11, c, side);
  for (const x of [2, 16]) quad(x, 7, 3, 11, tone(c, -0.14), null, { bare: true }); line(6, 16, 15, 8, '#6f4c2e', 2); line(6, 15, 14, 8, tone(c, 0.14));
  for (const [x, y] of [[2, 7], [16, 7], [2, 15], [16, 15]]) { rect(x, y, 3, 3, '#5b5866'); raw(x, y, '#8a8696'); raw(x + 1, y + 1, '#33303c'); } // iron corners
  rect(9, 10, 3, 4, '#4b4854'); raw(9, 10, '#77727e'); raw(10, 12, '#1c1a24'); for (let x = 1; x < 20; x++) if (x % 2 || hash(x, 1, 632) < 0.6) raw(x, 19, '#2d4636');
});
/** One post of the fence, with its rails running down to the next. */
export const post = (n, last) => picture(`primer post ${n} ${last}`, 7, 26, () => {
  if (!last) { rect(1, 11, 2, 15, '#5a4030'); rect(1, 11, 1, 15, '#7d5d42'); rect(4, 11, 2, 15, '#4a3426'); rect(4, 11, 1, 15, '#6d4f38'); }
  const c = '#7a5a40', t = n % 3; poly([[1, 3 + (t >> 1)], [3.5, 1 + (t & 1)], [6, 3], [6, 12], [1, 12]], c, (x, y, k) => (x === 3 && y % 5 !== 2 ? tone(k, -0.2) : k)); rect(1, 5, 5, 1, '#b8a070'); rect(1, 6, 5, 1, '#6a5236'); rect(0, 12, 7, 1, '#2f4a36');
});
/** A pylon of the yard's gate: iron, wound with copper, its lamp red or green. */
export const pylon = (green, big) => picture(`primer pylon ${green} ${big}`, 11, big ? 29 : 24, () => {
  const h = big ? 29 : 24, c = '#6a6878'; poly([[2, h - 5], [9, h - 5], [10, h - 1], [1, h - 1]], '#575360'); poly([[3.5, 6], [7.5, 6], [8, h - 5], [3, h - 5]], c, (x, y, k) => (x === 7 ? tone(k, -0.2) : k));
  for (let y = 10; y < h - 7; y += 4) { rect(2, y, 7, 2, '#a86c40'); rect(2, y, 7, 1, '#cf9460'); raw(2, y + 1, '#6e4228'); raw(8, y + 1, '#6e4228'); }
  quad(3, 1, 5, 5, '#3a3844'); rect(4, 2, 3, 3, green ? '#7bd08a' : '#e0503e'); raw(4, 2, green ? '#d8ffd8' : '#ffc4a8'); raw(6, 4, green ? '#3f8a58' : '#8c2a2a');
});
export const cube = () => picture('primer cube', 14, 16, () => {
  poly([[7, 1], [13, 4.5], [7, 8], [1, 4.5]], '#a8ecd2', (x, y, k) => (x + y * 2 === 11 ? tone(k, 0.6) : k), { edge: '#1c5a4a' }); poly([[1, 4.5], [7, 8], [7, 15], [1, 11.5]], '#57bd97', (x, y, k) => ((x + y) % 7 === 0 ? tone(k, 0.2) : k), { edge: '#1c5a4a' }); poly([[7, 8], [13, 4.5], [13, 11.5], [7, 15]], '#358a70', null, { edge: '#1c5a4a' });
  raw(3, 8, '#d6fff0'); raw(3, 9, '#d6fff0'); raw(4, 9, '#a8ecd2');
});
/** The ring that takes you home: a kerb of old stones round a pool of light, with sparks going up. */
export const ring = f => picture(`primer ring ${f}`, 27, 24, () => {
  part((x, y) => ((x - 13) / 12.4) ** 2 + ((y - 16) / 6.8) ** 2 < 1, [0, 9, 26, 23], '#5f5c6c', (x, y, k) => { const a = Math.atan2((y - 16) * 1.8, x - 13), s = Math.floor(a * 2.4 + 20), m = a * 2.4 + 20 - s; return m < 0.16 ? tone(k, -0.4) : hash(s, 2, 633) < 0.4 ? tone(k, -0.12) : hash(s, 3, 633) < 0.3 ? tone(k, 0.14) : k; });
  part((x, y) => ((x - 13) / 8.6) ** 2 + ((y - 15.6) / 4.2) ** 2 < 1, [4, 11, 22, 20], '#1f7f78', (x, y, k) => { const d = Math.hypot((x - 13) / 8.6, (y - 15.6) / 4.2) * 4 - f * 0.66 + hash(x >> 1, y, 634) * 0.5, m = ((d % 2) + 2) % 2; return m < 0.6 ? '#9ff0d8' : m < 1.1 ? '#46bfa8' : k; }, { edge: '#143c40' });
  for (const [x, s] of [[8, 0], [13, 3], [17, 1], [11, 4], [19, 5]]) { const y = 14 - ((f + s) % 6) * 2.2; raw(x, y, (f + s) % 6 > 3 ? '#4aa898' : '#bffae4'); if ((f + s) % 6 < 3) raw(x, y + 1, '#46bfa8'); }
});

// ---- the sparkbot: a guard of riveted iron on one wheel, with a spark jumping between its horns
export const guard = f => picture(`primer guard ${f}`, 27, 32, () => {
  const c = '#75788c'; lump(13.5, 27.5, 4.6, 4, '#3a3844', (x, y, k) => ((x + f * 2) % 4 === 0 ? tone(k, 0.3) : k), { ph: 1, k: 0.02 }); rect(8, 22, 11, 3, '#4b4854');
  poly([[5, 12], [8, 9], [19, 9], [22, 12], [23, 19], [20, 23], [7, 23], [4, 19]], c, (x, y, k) => (y === 18 ? tone(k, -0.34) : y === 19 ? tone(k, 0.14) : x === 13 && y > 19 ? tone(k, -0.3) : (x * 3 + y) % 17 === 0 ? tone(k, -0.12) : k));
  quad(6, 12, 15, 4, '#24222c', null, { edge: '#33303c' }); const e = [8, 11, 14, 11][f % 4]; rect(e, 13, 4, 2, '#ff6a48'); rect(e, 13, 2, 1, '#ffd0b0'); // one slit, looking to and fro
  for (const x of [6, 9, 17, 20]) raw(x, 21, '#b4b6c4');
  for (const s of [-1, 1]) { const x = 13.5 + s * 5; bar([[x, 9, 1], [x + s * 2, 6, 1], [x + s * 1.5, 3, 0.8]], '#a86c40', (u, v, k) => (v % 2 ? tone(k, 0.24) : k)); }
  const z = [[0, 1, -1, 0, 1, 0, -1, 1], [1, -1, 0, 1, -1, 1, 0, 0], [0, -1, 1, -1, 0, -1, 1, 0], [-1, 0, 0, 1, -1, 0, 1, -1]][f % 4]; for (let i = 0; i < 12; i++) { const y = 3 + z[i % 8]; raw(8 + i, y, '#fff6c8'); raw(8 + i, y + 1, '#e8b040'); }
  for (const s of [-1, 1]) { poly(s < 0 ? [[1, 14], [4, 13], [4, 19], [2, 20]] : [[25, 14], [23, 13], [23, 19], [25, 20]], '#5a5c70'); }
});

// ---- putting them down
const WORDS = [['YOUR ROCKET', 536, [P.ROCKET, P.TOOLS]], ['NOTEPAD', 700, [P.NOTE]], ['SPRINT TRACK', 1180, [P.SPRINT]], ['PICK UP', 1404, [P.PICK]], ['BAG + ANALYSIS', 1584, [P.BAG, P.ANALYSE]], ['HOLD E', 1736, [P.CRATE]], ['DANGER YARD', 1878, [P.DANGER], 618], ['TELEPORT', 2520, [P.TELEPORT]]];
/** What each sign says, where its foot is and when it is lit. */
export const SIGNS = WORDS.map(([text, x, lit, y = 644], n) => ({ text, x, y, lit, n, wide: Math.ceil((textWidth(text, 2) + 30) / 4) }));
export function sign(g, s, lit, x, y) { stamp(g.ctx, board(s.wide, lit, s.n), x, y, 0, 0); g.text(s.text, x - textWidth(s.text, 2) / 2, Math.round(y / 4) * 4 - 52, 2, lit ? '#3a2418' : '#33221a'); }
const OPEN = [P.YARD_X0, [[446, 628], [828, 1010]]];
const beam = (ctx, x, y0, y1, t, faint) => { // red lightning between the pylons
  for (let y = Math.round(y0 / 4) * 4; y < y1; y += 4) { const k = Math.floor(y / 4), s = Math.round(Math.sin(k * 0.9 + t * 1.7) * 1.5 + (hash(k, t, 641) - 0.5) * 1.6) * 4; ctx.fillStyle = faint ? '#7a2a30' : '#c43a34'; ctx.fillRect(x + s - 4, y, 8, 4); if (!faint) { ctx.fillStyle = hash(k, t, 642) < 0.4 ? '#ffd0b0' : '#ff7a5a'; ctx.fillRect(x + s, y, 4, 4); } }
};
const seen = (x, y, cx, cy, r = 130) => x > cx - r && x < cx + 960 + r && y > cy - 60 && y < cy + 640 + 170;
/** What lies flat: the flowers and the ring. */
export function flat(g, p, cx, cy, clock) {
  const ctx = g.ctx, at = (c, x, y, d) => stamp(ctx, c, x, y, Math.round(cx), Math.round(cy), d);
  for (const [x, y, kind] of FLOWERS) if (seen(x, y, cx, cy)) apart(`flower ${x},${y}`, () => at(bloom(kind), x, y, 3));
  if (seen(P.RING.x, P.RING.y, cx, cy)) apart('ring', () => at(ring(Math.floor(clock / 7) % 6), P.RING.x, P.RING.y + FEET + 26, 4));
}
/** What stands up, back to front with the people: { id, y, draw }. */
export function standing(g, p, cx, cy, clock) {
  const ctx = g.ctx, X = Math.round(cx), Y = Math.round(cy), out = [], add = (id, x, y, draw) => { if (seen(x, y, cx, cy, 220)) out.push({ id, y: y - FEET, draw }); }, open = p.step >= P.DANGER;
  for (const s of SIGNS) add(`sign ${s.text}`, s.x, s.y, () => sign(g, s, s.lit.includes(p.step), s.x - X, s.y - Y));
  add('flag', P.FLAG.x, P.FLAG.y + 22, () => stamp(ctx, flag(p.step > P.SPRINT, Math.floor(clock / 9) % 4), P.FLAG.x + 14, P.FLAG.y + 22, X, Y));
  if (!p.crateBroken) add('crate', P.CRATE_AT.x, P.CRATE_AT.y + 30, () => {
    const x = P.CRATE_AT.x - X, y = P.CRATE_AT.y + 32 - Y; stamp(ctx, crate(), x + (p.crate > 0 && clock % 8 < 4 ? 4 : 0), y, 0, 0);
    if (p.crate > 0) { g.color(12, 10, 18, 220); g.fill(x - 32, y - 96, 64, 12); g.color(130, 220, 140); g.fill(x - 30, y - 94, Math.round(60 * p.crate / P.CRATE_TICKS / 4) * 4, 8); }
  });
  if (p.cubeOut) add('cube', P.CUBE.x, P.CUBE.y + 24, () => { const x = P.CUBE.x - X, y = P.CUBE.y + 24 - Y; ctx.fillStyle = 'rgba(28,30,52,0.34)'; ctx.fillRect(x - 15, y - 3, 30, 3); ctx.fillRect(x - 21, y, 42, 3); ctx.fillRect(x - 15, y + 3, 30, 3); stamp(ctx, cube(), x, y - 9 - Math.round((Math.sin(clock * 0.06) + 1) * 1.6) * 3, 0, 0, 3); });
  OPEN[1].forEach(([a, b]) => { const n = 3; for (let k = 0; k <= n; k++) { const y = Math.round(a + (b - a) * k / n); add('fence', P.YARD_X0, y, () => stamp(ctx, post(k % 5, k === n), P.YARD_X0, y + 52, X, Y)); } });
  // the gate: pylons with lightning between them. When it opens, the way through the middle is free
  const G = P.GATE_X, t = Math.floor(clock / 5), run = (a, b, n) => { for (let k = 0; k <= n; k++) { const y = Math.round(a + (b - a) * k / n), big = Math.abs(y - 628) < 3 || Math.abs(y - 828) < 3; add('gate', G, y, () => stamp(ctx, pylon(open && big, big), G, y, X, Y)); if (k < n) add('gate', G, y + 1, () => { beam(ctx, Math.round((G - X) / 4) * 4 - 4, y - 62 - Y, y - 62 + (b - a) / n - Y, t, false); beam(ctx, Math.round((G - X) / 4) * 4 + 4, y - 30 - Y, y - 30 + (b - a) / n - Y, t + 4, true); }); } };
  run(446, 628, 1); run(828, 1010, 1); if (!open) add('gate', G, 640, () => { beam(ctx, Math.round((G - X) / 4) * 4 - 4, 566 - Y, 766 - Y, t, false); beam(ctx, Math.round((G - X) / 4) * 4 + 4, 598 - Y, 798 - Y, t + 3, true); });
  return out;
}
export function bot(g, p, cx, cy, clock) {
  const x = P.BOT_X - Math.round(cx), y = Math.round(p.bot.y) + FEET - Math.round(cy); if (x < -100 || x > 1060 || y < -120 || y > 780) return; const ctx = g.ctx, t = Math.floor(clock / 6);
  for (let k = 0; k < 34; k++) { // how far its sparks reach
    if (hash(k, t >> 1, 651) < 0.22) continue; const a = k / 34 * Math.PI * 2, r = 78 + Math.round((hash(k, t >> 2, 652) - 0.5) * 3) * 4, u = Math.round((x + Math.cos(a) * r) / 4) * 4, v = Math.round((y + Math.sin(a) * r) / 4) * 4, w = hash(k, 5, 653) < 0.4 ? 8 : 4; ctx.fillStyle = hash(k, t, 654) < 0.3 ? '#fff2b8' : '#d8a03c'; ctx.fillRect(u, v, w, 4);
  }
  const a = hash(t, 1, 655) * Math.PI * 2; for (let k = 3; k < 19; k++) { const u = Math.round((x + Math.cos(a) * k * 4 + (hash(k, t, 656) - 0.5) * 14) / 4) * 4, v = Math.round((y - 20 + (20 + Math.sin(a) * 76) * k / 19 + (hash(t, k, 657) - 0.5) * 12) / 4) * 4; ctx.fillStyle = k % 3 ? '#e8b848' : '#fff6c8'; ctx.fillRect(u, v, 4, 4); } // and one that jumps
  ctx.fillStyle = 'rgba(24,20,34,0.4)'; ctx.fillRect(x - 24, y - 3, 48, 3); ctx.fillRect(x - 30, y, 60, 3); ctx.fillRect(x - 24, y + 3, 48, 3);
  stamp(ctx, guard(Math.floor(clock / 4) % 4), x, y + 3 - (Math.floor(clock / 8) % 2) * 3, 0, 0, 3);
}
