// The floor of Ysmere, six pixels to a dot: worn stones laid along crooked streets, the ring road that is marked like the
// face of a clock, the plaza, the moat of running sand and its bridges, and what stands in the square. Each of the city's
// three ages has its own stone.

import * as Y from '../sim/ysmere.js';
import { thingArt } from './ysmerethings.js';
import { O, MID, passing, nearest, way, streets } from './ysmerestreets.js';
import { LEFT, TOP, RIGHT, BOTTOM, edge, round, passing as rim } from '../sim/ysmereshape.js';
import { shaded } from './ysmerewall.js';
import { noise as current } from '../sim/tempusnoise.js';
import { land, noise, hash, picture, part, lump, poly, line, rect, raw, tone, stamp } from './dots.js';

const D = 6, W = 960, H = 640, TAU = Math.PI * 2, snap = v => Math.round(v / D) * D;
/** From the joints to the brightest rim: the ruin, the Lusk's city, the first city. */
export const STONE = [
  ['#54432f', '#6e5a45', '#7f6a52', '#8f7a60', '#a48e71', '#c6b594'],
  ['#7a5f48', '#997e63', '#ab9073', '#bba182', '#cfb897', '#ecdcba'],
  ['#7f8aa6', '#a3aec6', '#b5c0d6', '#c5cfe1', '#dce4f1', '#ffffff'],
];
const INK = { edge: '#2a1c18' }, COLD = { edge: '#2b3454' }, GOLD = '#d29a3c', GOLD_LT = '#f2cc74', GLOW = '#9be8ff';

// ---- the ground between the houses, and the stones of the streets
/** What the ground is made of: trodden earth, what grows on it, the stones (joint, three tones, rim) and the brass let into them. */
const SOIL = [
  { earth: ['#7c674a', '#887252', '#947d5b'], grass: ['#5f683f', '#6e7746', '#7f844f'], stone: ['#6b604c', '#8b7f67', '#968a71', '#a2967c', '#b4a88d'], brass: ['#7a6a42', '#98864f'], bare: 0.55, worn: 0.5, green: 0.47 },
  { earth: ['#835b42', '#8e654a', '#997052'], grass: ['#6d763f', '#7a8646', '#8c9550'], stone: ['#87644a', '#a58260', '#b08d69', '#bc9973', '#cdad87'], brass: ['#c08c38', '#efca74'], bare: 0.16, worn: 0.82, green: 0.66 },
  { earth: ['#4f5f8a', '#586894', '#61719d'], grass: ['#4b7390', '#547f98', '#628f9f'], stone: ['#6e7ca4', '#8793b8', '#909dc1', '#9ba8ca', '#c4d0ea'], green: 0.68 },
];
const WIDTH = { tree: [6, 4, 6], well: [6, 5, 4], stall: [11, 5, 5], lamp: [1, 2, 5], jars: [4, 3, 3], crystal: [4, 3, 6], beam: [1, 2, 5] };
/** What throws a shadow on the ground: [left, back, right, front, how far to the right, how far down]. */
const SHADES = [0, 1, 2].map(era => [
  ...Y.housesOf(era).map(h => [h[1], h[2] - Y.kindOf(h).deep, h[1] + h[3], h[2], 9, 5]),
  ...Y.thingsOf(era).map(([what, x, foot]) => { const [w, d, r] = WIDTH[what]; return [x - w, foot - d, x + w + 1, foot, r, 2]; }),
  ...(era === Y.SILVER ? [] : [
    ...[...Y.GATE, ...Y.TOWERS].map(([x, foot, w, d]) => [x, foot - d, x + w, foot, 9, 5]),
  ]),
]);
/** Which stone of a street lies under a dot of the city (0: none), by its course and its place in it. */
function stoneAt(era, s, u, v) {
  const p = s.p, G = SOIL[era]; if (!p || s.deep < -5) return 0; let r, i, out;
  if (!p.len) { // a little square: laid cornerwise
    const a = u - p.a[0] + 300, b = v - p.a[1] + 300; r = Math.floor((a + b) / 11); i = Math.floor((a - b + 600) / 11);
    const c = (r + 0.5) * 11, d = (i + 0.5) * 11 - 600; out = p.half - Math.hypot((c + d) / 2 - 300, (c - d) / 2 - 300);
  } else { r = Math.floor(s.along / 7); const off = (r & 1) * 4.5; i = Math.floor((s.across + 90 + off) / 9); out = p.half - Math.abs((i + 0.5) * 9 - 90 - off); }
  const id = 1 + (p.n * 1021 + r) * 256 + i;
  return out < 0.5 || out < 4 && hash(id, 1, 955) < G.bare || noise(r * 7 + p.n * 97, i * 9, 30, 956) > G.worn ? 0 : id;
}
/** The brass that marks the minutes on the ring road: 0 none, 1 or 2 its shade and its shine. */
function minute(era, s, u, v) {
  if (s.p?.n !== 1 || s.deep < 1) return 0;
  const m = Math.atan2((v - MID[1]) / 111, (u - MID[0]) / 147) / TAU * 60, k = Math.round(m), big = k % 5 === 0; if (era === Y.RUIN && hash(k, 7, 957) < 0.4) return 0;
  const d = (m - k) * 13.5; return Math.abs(d) < (big ? 1.5 : 0.75) && Math.abs(s.across) < (big ? 6 : 2.5) ? (d < 0 ? 2 : 1) : 0;
}
const floor = [0, 1, 2].map(era => land(() => null, { d: D, n: 48, keep: 220, after(x0, y0, n) {
  const u0 = x0 - O[0], v0 = y0 - O[1]; if (u0 > RIGHT + 40 || v0 > BOTTOM + 40 || u0 + n < LEFT - 40 || v0 + n < TOP - 40) return;
  const G = SOIL[era], deep = era === Y.SILVER, wall = deep ? [] : rim(u0, v0, n, 26), list = passing(deep ? 1 : 0, u0 - 1, v0 - 1, n + 2, 14), m = n + 2, ids = new Int32Array(m * m), at = new Array(m * m);
  const dark = SHADES[era].filter(([a, b, c, d, r, w]) => a < u0 + n && c + r > u0 && b < v0 + n && d + w > v0);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const u = u0 + i - 1, v = v0 + j - 1, s = at[j * m + i] = nearest(list, u + 0.5, v + 0.5); ids[j * m + i] = deep ? 0 : stoneAt(era, s, u, v); }
  for (let j = 1; j <= n; j++) for (let i = 1; i <= n; i++) {
    const o = j * m + i, s = at[o], u = u0 + i - 1, v = v0 + j - 1, x = x0 + i - 1, y = y0 + j - 1, h = hash(x, y, 958), out = edge(u + 0.5, v + 0.5), inside = (deep && s.deep > 0 ? 12 : 0) - out;
    if (inside + (era ? 10 : 8 + (noise(x, y, 26, 951) - 0.5) * 44 + (noise(x, y, 6, 962) - 0.5) * 14) < 0) continue; // (up to the moat, when there is one)
    const q = noise(x, y, 30, 952) * 0.72 + noise(x, y, 7, 953) * 0.28; let c = G.earth[q < 0.36 ? 0 : q > 0.66 ? 2 : 1]; if (h < 0.03) c = tone(c, -0.14); else if (h > 0.985) c = tone(c, 0.12);
    const g = noise(x, y, 24, 954) * 0.75 + noise(x, y, 4, 959) * 0.25; if (g > G.green) c = G.grass[g > G.green + 0.12 ? 2 : h < 0.3 ? 0 : 1];
    if (deep) {
      if (s.deep > 0) { const k = Math.floor(s.along / 14), a = s.along - k * 14; c = s.deep < 1.4 ? G.stone[4] : s.deep < 2.6 ? G.stone[0] : a < 1 ? G.stone[1] : G.stone[hash(k, s.p.n, 960) < 0.3 ? 3 : 2]; }
      else if ((x + 1200) % 34 === 0 && y % 22 > 3 || (y + (Math.floor((x + 1200) / 34) & 1) * 11) % 22 === 0 && (x + 1200) % 34 > 3) c = tone(c, 0.07); // slabs as big as rooms
    } else {
      const id = ids[o];
      if (id) { const k = hash(id, 2, 961), dn = ids[o + m], rt = ids[o + 1], up = ids[o - m]; c = !dn || !rt ? tone(G.stone[0], -0.16) : dn !== id || rt !== id ? G.stone[0] : up !== id && h > 0.35 ? G.stone[4] : G.stone[k < 0.25 ? 1 : k > 0.78 ? 3 : 2]; if (h < 0.025) c = tone(c, -0.1); }
      const b = minute(era, s, u, v); if (b) c = G.brass[b - 1];
    }
    if (wall.length && out > -18 && out < 10 && shaded(era, wall, u, v) || dark.some(([a, b, e, d, r, w]) => Math.max(0, (u - e + 1) / r, (v - d + 1) / w) <= Math.min(1, (u - a) / r, (v - b) / w))) c = tone(c, deep ? -0.2 : -0.26);
    raw(x, y, c);
  }
} }));

// ---- the plaza, a dial with twelve sides
/** How far out a dot lies (1 is the rim), which of the twelve sides it is on, and how far along that (-0.5 to 0.5). */
const twelve = (u, v) => { const a = Math.atan2(v, u) / TAU * 12 + 0.5, n = Math.floor(a), k = a - n - 0.5; return [Math.hypot(u, v) * Math.cos(k * TAU / 12), ((n % 12) + 12) % 12, k]; };
const SIZE = [[118, 78], [118, 78], [164, 104]], RINGS = [[0.42, 0.68, 0.94], [0.42, 0.68, 0.94], [0.27, 0.42, 0.57, 0.72, 0.87, 0.98]];
const plaza = era => picture(`ysmere plaza ${era}`, ...SIZE[era], () => {
  const P = STONE[era], [w, h] = SIZE[era], R = RINGS[era], last = R.length - 1, deep = era === Y.SILVER;
  const lie = (x, y) => { const [d, n, k] = twelve((x + 0.5 - w / 2) / (w / 2 - 2), (y + 0.5 - h / 2) / (h / 2 - 2)), r = R.findIndex(q => d < q); return { d, n, k, r, s: r < 0 ? -1 : r === last ? n : deep ? 99 : n * 2 + (k > 0 ? 1 : 0) }; };
  const left = new Uint8Array((w + 2) * (h + 2)), at = (x, y) => left[(y + 1) * (w + 2) + x + 1]; // what is left of the stones; a joint whose stones are gone goes with them
  if (era === Y.RUIN) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = lie(x, y); left[(y + 1) * (w + 2) + x + 1] = o.r >= 0 && noise(x, y, 19, 931) * 0.72 + noise(x, y, 4, 932) * 0.28 <= 0.66 - o.d * 0.1 ? 1 : 0; }
  const whole = (x, y) => x > -2 && y > -2 && at(x, y) && at(x + 1, y) && at(x, y + 1) && at(x + 1, y + 1), buried = (x, y) => era === Y.RUIN && !(whole(x, y) || x > 0 && whole(x - 1, y) || y > 0 && whole(x, y - 1) || x > 0 && y > 0 && whole(x - 1, y - 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = lie(x, y); if (o.r < 0 || buried(x, y)) continue; const dn = lie(x, y + 1), rt = lie(x + 1, y), up = lie(x, y - 1), lf = lie(x - 1, y), q = hash(x, y, 933), t = o.r % 2 ? 2 : 3, front = y > h / 2;
    let c = q < 0.05 ? P[t - 1] : q > 0.97 ? P[t + 1] : P[t];
    if (deep && front && [1, 2, 3].some(a => { const z = lie(x, y - a); return z.r >= 0 && z.r < o.r; })) c = lie(x, y - 1).r < o.r ? P[5] : P[0]; // the front of a step
    else if (dn.r !== o.r || rt.r !== o.r) c = deep ? P[4] : dn.r < 0 || rt.r < 0 ? tone(P[0], -0.28) : P[0];
    else if (!deep && o.r > 0 && (dn.s !== o.s || rt.s !== o.s) || deep && o.r === last && rt.s !== o.s) c = P[0];
    else if (up.r !== o.r || lf.r !== o.r) c = P[t + 1];
    const mark = o.r === last && Math.abs(o.k) < (o.n % 3 ? 0.09 : 0.17) && o.d > R[last - 1] + 0.07 && o.d < R[last] - 0.06; if (mark) c = deep ? GLOW : era === Y.LUSK ? (q > 0.7 ? GOLD_LT : GOLD) : o.n % 4 ? tone(P[0], -0.3) : '#8a6a34'; // the hours
    raw(x, y, c);
  }
});

// ---- what stands in the square
const stones = P => (u, v, c) => { const r = Math.floor(v / 4), k = (u + (r % 2) * 4 + 80) % 8; return v % 4 === 0 || k === 0 ? P[1] : v % 4 === 1 ? P[4] : hash(Math.floor((u + (r % 2) * 4 + 80) / 8), r, 934) < 0.3 ? P[2] : c; };
/** The fountain, which never ran with anything but sand; in the first city it is the shrine's altar. */
const fountain = (era, f) => picture(`ysmere fountain ${era} ${f}`, 46, 52, () => {
  const P = STONE[era], x = 23, deep = era === Y.SILVER, rx = deep ? 21 : 18.5, ry = deep ? 11 : 9.6, high = 5, cy = 51 - 2 - high - ry, bowl = (u, v, g = 0) => twelve((u - x) / (rx - g), (v - cy) / (ry - g * 0.6))[0] < 0.97;
  part((u, v) => bowl(u, v) || bowl(u, v - high) || Math.abs(u - x) < rx * 0.95 && v > cy && v < cy + high, [x - 22, cy - ry - 1, x + 22, cy + ry + high + 1], P[3], (u, v, c) => (bowl(u + 0.5, v + 0.5) ? P[4] : stones(P)(u, v, c)), deep ? COLD : INK);
  if (deep) { part((u, v) => bowl(u, v, 4), [x - 20, cy - 10, x + 20, cy + 10], P[5], (u, v, c) => (hash(u, v, 935) < 0.06 ? P[4] : c), { edge: GLOW, light: 0, shade: 0 }); return; }
  part((u, v) => bowl(u, v, 3), [x - 18, cy - 9, x + 18, cy + 9], era ? '#b8782e' : '#7a4c30', (u, v, c) => { const q = hash(u, v, 936); return v < cy - ry + 5 ? tone(c, -0.24) : era ? (((u + v * 2 + f * 2) % 9 + 9) % 9 < 1.3 ? '#f2cc74' : q > 0.9 ? '#d8a04a' : c) : q > 0.86 ? '#b6824d' : q < 0.12 ? '#57321f' : c; }, { edge: P[0], light: 0, shade: 0 });
  const top = era ? cy - 25 : cy - 17; part((u, v) => Math.abs(u - x) < 2.6 && v > top + (era ? 0 : hash(u, 1, 937) * 3) && v < cy + 3, [x - 3, top - 1, x + 3, cy + 3], P[3], (u, v, c) => (u < x - 1 ? P[5] : u > x + 1 ? P[1] : v % 6 === 0 ? P[2] : c), INK);
  const dish = (a, b, r, lean = 0) => { poly([[a - r, b - 1.5 - lean], [a + r, b - 1.5 + lean], [a + r * 0.6, b + 2 + lean], [a - r * 0.6, b + 2 - lean]], era ? GOLD : '#8a6a34', (u, v, c) => (v < b - 0.4 ? (era ? '#f7de98' : '#a5854a') : hash(u, v, 938) < 0.14 ? tone(c, -0.2) : c), INK); };
  dish(x, cy - 7, 9); if (era) dish(x, cy - 17, 6); else { dish(x + 9, cy + 1, 5, 2); rect(x - 2, cy - 12, 3, 2, '#5d6a3a'); rect(x + 1, cy - 4, 2, 3, '#6f7c44'); }
  if (era) { // an hourglass on top, and what runs out of it over the dishes
    poly([[x - 4, cy - 34], [x + 4, cy - 34], [x + 1, cy - 29], [x + 4, cy - 24], [x - 4, cy - 24], [x - 1, cy - 29]], '#86bcc6', (u, v, c) => (v > cy - 27 ? '#e2b25e' : v < cy - 31 ? '#d6f2f6' : c), INK); rect(x - 5, cy - 36, 11, 2, GOLD_LT); rect(x - 5, cy - 24, 11, 2, GOLD);
    for (const [a, from, to] of [[-6, cy - 15, cy - 9], [6, cy - 15, cy - 9], [-9, cy - 5, cy + 1], [8, cy - 5, cy + 2]]) for (let v = Math.round(from); v < to; v++) if (((v - f * 2 + a) % 4 + 4) % 4 < 3) raw(x + a, v, (v + f) % 2 ? '#f2cc74' : '#d8a04a');
  }
});
const pillar = () => picture('ysmere pillar', 14, 36, () => { const P = STONE[2]; poly([[1, 35], [1, 31], [3, 30], [11, 30], [13, 31], [13, 35]], P[2], null, COLD); part((u, v) => u > 3 && u < 11 && v > 5 && v < 31, [3, 5, 11, 31], P[3], (u, v, c) => (v % 7 === 3 ? GLOW : u < 5 ? P[5] : u === 7 ? P[1] : u > 8 ? P[2] : c), COLD); poly([[2, 6], [1, 2], [13, 2], [12, 6]], P[4], (u, v, c) => (v < 4 ? P[5] : c), COLD); });
const brazier = () => picture('ysmere brazier', 11, 15, () => { const P = STONE[2]; poly([[2, 14], [3, 12], [8, 12], [9, 14]], P[1], null, COLD); rect(5, 6, 2, 6, P[3]); rect(4, 6, 1, 6, COLD.edge); rect(7, 6, 1, 6, COLD.edge); poly([[1, 2], [10, 2], [8, 7], [3, 7]], P[3], (u, v, c) => (v < 4 ? P[5] : c), COLD); rect(4, 1, 3, 2, GLOW); });
const lever = (era, key) => picture(`ysmere lever ${era} ${key}`, 14, 17, () => { // the switch of the ages
  poly([[1, 16], [1, 13], [3, 12], [11, 12], [13, 13], [13, 16]], '#6c5f52', null, INK); poly([[3, 13], [3, 6], [11, 6], [11, 13]], '#94836c', (u, v, c) => (v < 8 ? '#b3a184' : c), INK);
  rect(4, 8, 6, 2, '#2a1c18'); for (let n = 0; n < 3; n++) raw(4 + n * 2 + (n === 2 ? 1 : 0), 8, n === era ? '#ffeca0' : '#80602a'); rect(6, 11, 2, 1, key ? GLOW : '#2a1c18');
  const a = 6 + (era - 1) * 3; line(7, 6, a + 0.5, 3, GOLD, 2); rect(a - 1, 0, 4, 3, INK.edge); rect(a, 0, 2, 2, ['#78be6e', '#ffc85a', '#dcecff'][era]);
});
const stub = v => picture(`ysmere stub ${v}`, 13, 11, () => { poly(v ? [[1, 10], [2, 4], [4, 1], [5, 5], [8, 6], [9, 3], [11, 6], [12, 10]] : [[1, 10], [1, 5], [3, 6], [5, 2], [7, 1], [7, 6], [10, 5], [12, 10]], '#a8967c', (u, w, c) => (w > 8 ? '#7d6a55' : u + w < 9 ? '#c9b898' : c), INK); }); // what is left of the older city's spires

// ---- the moat, and its bridges
const RUN = { [Y.LUSK]: ['#b27c3c', '#c9944c', '#e0b266', '#643c22'], [Y.SILVER]: ['#97a1b7', '#b1bbce', '#d2dae8', '#667190'] }, N = 40, banks = new Map();
/** A piece of the moat, N by N dots: how far each dot is from the bank (0 is outside), how far along the moat, and how far from the wall. */
function bank(i, j) {
  const key = i * 4096 + j; let b = banks.get(key); if (b) return b; b = { any: false, edge: new Float32Array(N * N), along: new Float32Array(N * N), out: new Float32Array(N * N), was: '' };
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const x = (i * N + u + 0.5) * D, y = (j * N + v + 0.5) * D; if (!Y.inMoat(x, y)) continue; const d = Y.cityDist(x, y), w = Y.moatWob(x, y); b.any = true; b.edge[v * N + u] = Math.max(0.1, Math.min(d - (Y.MOAT_IN + w * 0.35), Y.MOAT_IN + Y.MOAT_W + w - d)); b.along[v * N + u] = round(x / D - O[0], y / D - O[1]) * D; b.out[v * N + u] = d - w * 0.7; }
  if (b.any) b.c = Object.assign(document.createElement('canvas'), { width: N, height: N }); banks.set(key, b); return b;
}
function moat(ctx, era, X, Y1, clock) {
  const s = N * D; for (let j = Math.floor(Y1 / s); j * s < Y1 + H; j++) for (let i = Math.floor(X / s); i * s < X + W; i++) {
    const b = bank(i, j); if (!b.any) continue; const step = Math.floor((clock + (i * 5 + j * 3) % 6) / 6), now = `${era} ${step}`; // each piece moves on every sixth tick, never all at once
    if (b.was !== now) { b.was = now; const k = b.c.getContext('2d'), t = step * 6; k.clearRect(0, 0, N, N);
      for (let v = 0; v < N; v++) { let from = 0, had = -1; for (let u = 0; u <= N; u++) { let q = -1; const e = u < N ? b.edge[v * N + u] : 0;
        if (e) { if (e < 13) q = 3; else { const a = b.along[v * N + u] - t * 0.7, d = b.out[v * N + u], f = current(a / 170, d / 20, 891) * 0.62 + current((a - t * 0.5) / 64, d / 11, 893) * 0.38 - (e < 26 ? 0.16 : 0); q = f < 0.4 ? 0 : f < 0.63 ? 1 : 2; } }
        if (q !== had) { if (had >= 0) { k.fillStyle = RUN[era][had]; k.fillRect(from, v, u - from, 1); } from = u; had = q; } } } }
    ctx.drawImage(b.c, i * s - X, j * s - Y1, s, s);
  }
}
/** A bridge of long stones: along x when it lies `level`, else along y. */
function bridge(ctx, era, X, Y1, from, across, to, level) {
  const P = STONE[era], a = snap(Math.min(from, to)), len = snap(Math.abs(to - from)), mid = snap(across), box = (u, v, w, h, c) => { ctx.fillStyle = c; if (level) ctx.fillRect(u - X, v - Y1, w, h); else ctx.fillRect(v - X, u - Y1, h, w); };
  if (level) box(a, mid + 54, len, 12, 'rgba(40,18,16,0.36)'); box(a, mid - 54, len, 108, INK.edge); box(a, mid - 48, len, 96, P[3]);
  for (let u = 0, n = 0; u < len; u += 30, n++) { const h = hash(n, across, 941); if (h < 0.3) box(a + u, mid - 36, 24, 72, P[2]); box(a + u + 24, mid - 36, 6, 72, P[1]); }
  for (const v of [mid - 48, mid + 36]) { box(a, v, len, 12, P[4]); box(a, v + 6, len, 6, P[1]); for (let u = 12; u < len - 12; u += 90) { box(a + u - 6, v - 12, 24, 24, INK.edge); box(a + u, v - 6, 12, 12, P[5]); } }
}

const seen = (x, y, w, h) => x < W && y < H && x + w > 0 && y + h > 0;
/** Everything that lies flat in the city. */
export function paintFloor(g, s, camX, camY, clock) {
  const ctx = g.ctx, X = Math.round(camX), Y1 = Math.round(camY), reach = Y.MOAT_IN + Y.MOAT_W + 90, at = (c, x, y) => stamp(ctx, c, x, y, X, Y1, D); ctx.imageSmoothingEnabled = false;
  floor[s.era](ctx, X, Y1);
  if (s.era !== Y.RUIN) moat(ctx, s.era, X, Y1, clock);
  if (s.era !== Y.RUIN && !s.bridgeGone) bridge(ctx, s.era, X, Y1, Y.CITY_X - reach, Y.GATE_Y, Y.CITY_X + 30, true);
  else for (const [k, a, dy] of [[0, 62, -40], [1, 158, -52], [0, 338, -44], [1, 96, 56], [0, 262, 62]]) at(stub(k), Y.CITY_X - Y.MOAT_IN - a, Y.GATE_Y + dy); // what stood under the first bridge
  if (s.era === Y.SILVER) {
    bridge(ctx, s.era, X, Y1, Y.ENDS.north - reach, Y.FX, Y.ENDS.north + 30, false); bridge(ctx, s.era, X, Y1, Y.ENDS.south + reach, Y.FX, Y.ENDS.south - 30, false); bridge(ctx, s.era, X, Y1, Y.ENDS.east + reach, Y.GATE_Y, Y.ENDS.east - 30, true);
    const X0 = O[0] * D - X, Y0 = O[1] * D - Y1, go = clock * 0.45;
    for (const n of streets(1)) { // light, running along the avenues
      const w = way(1, n), len = w.length; for (let k = 0; k * 30 < len; k++) { const s = Math.floor((k * 30 + go) % len); if (!seen(X0 + w[s][0] * D - 18, Y0 + w[s][1] * D - 18, 36, 36)) continue; for (let q = 0; q < 3; q++) { const [u, v] = w[(s - q * 2 + len) % len]; ctx.fillStyle = ['#e6fbff', '#a8e4fb', '#92b6e0'][q]; ctx.fillRect(X0 + Math.round(u) * D, Y0 + Math.round(v) * D, D, D); } }
    }
  }
  const p = plaza(s.era), px = snap(Y.FX) - p.width * 3 - X, py = snap(Y.FY + 20) - p.height * 3 - Y1; if (seen(px, py, p.width * 6, p.height * 6)) ctx.drawImage(p, px, py, p.width * 6, p.height * 6);
}
/** What stands in the square and at the gate, as { id, y, draw } to be sorted with the people. */
export function standingFloor(g, s, camX, camY, clock, viewer) {
  const ctx = g.ctx, X = Math.round(camX), Y1 = Math.round(camY), out = [], at = (id, c, x, y, back = 24) => { if (seen(x - 150 - X, y - 330 - Y1, 300, 340)) out.push({ id, y: y - back, draw: () => { const hides = viewer && viewer.y + 24 < y - back && Math.abs(viewer.x - x) < c.width * 3 && viewer.y + 10 > y - c.height * 6; if (hides) ctx.globalAlpha *= 0.5; stamp(ctx, c, x, y, X, Y1, D); if (hides) ctx.globalAlpha *= 2; } }); };
  at('ys fountain', fountain(s.era, s.era === Y.LUSK ? Math.floor(clock / 7) % 18 : 0), Y.FX, Y.FY + 104, 84);
  at('ages switch', lever(s.era, !!s.gotKey), Y.SWITCH.x, Y.SWITCH.y + 6);
  if (s.era === Y.SILVER) for (const dy of [-60, 114]) at(`gate post ${dy}`, thingArt('beam', 0, s.era), Y.CITY_X - 6, Y.GATE_Y + dy);
  return out;
}
/** A pillar or a brazier of the first city, its foot at (x, y). */
export const silver = (g, variant, x, y, camX, camY) => stamp(g.ctx, variant ? brazier() : pillar(), x, y, Math.round(camX), Math.round(camY), D);
/** The dark of a hole, or a crack of the quake, in the same dots as the ground. */
export const speck = (g, x, y, camX, camY, c) => { g.ctx.fillStyle = c; g.ctx.fillRect(snap(x) - Math.round(camX), snap(y) - Math.round(camY), D, D); };
