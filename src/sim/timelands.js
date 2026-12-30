// The land of Tempus: one planet, the way anybody might come upon it. The north is high country, laid down a layer at
// a time and cut by canyons. A river comes out of it, goes down slowly through dry grass, and ends in a lake. All the
// rest is sand that the wind has heaped up. Nothing is a patch of its own: it all follows from how high a place lies and
// how near to water. (How it looks: client/timeground.js and client/timethings.js.) No drawing.

import { hash, noise } from './tempusnoise.js';
import { cityDist, MOAT_IN, MOAT_W } from './ysmere.js';

export const STONE = 0, RIVER = 1, DUNES = 2;
export const VISITABLE = [STONE, RIVER, DUNES]; // (saved games count by this order: add only at the end)
export const BIOME_NAME = { [STONE]: 'THE OLD STONE', [RIVER]: 'THE SLOW RIVER', [DUNES]: 'THE LONG DUNES' };

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), wave = (x, y, long, s) => noise(x / long, y / long, s) - 0.5;
let exact = false;
/** Inside fn every place is worked out by itself: quicker for a few places, far apart. */
export const exactly = fn => { const was = exact; exact = true; try { return fn(); } finally { exact = was; } };
/** Something that changes slowly from place to place: worked out every `step` px, and read in between. */
function slow(fn, step = 24) {
  const blocks = new Map(); let was = NaN, b = null;
  return (x, y) => {
    if (exact) return fn(x, y);
    const u = x / step, v = y / step, i = Math.floor(u), j = Math.floor(v), key = (i >> 5) * 65536 + (j >> 5);
    if (key !== was) {
      b = blocks.get(key);
      if (!b) { b = new Float32Array(33 * 33); for (let n = 0; n < 33; n++) for (let m = 0; m < 33; m++) b[n * 33 + m] = fn(((i >> 5) * 32 + m) * step, ((j >> 5) * 32 + n) * step); if (blocks.size > 900) blocks.clear(); blocks.set(key, b); }
      was = key;
    }
    const k = (j & 31) * 33 + (i & 31), f = u - i, g = v - j; return (b[k] * (1 - f) + b[k + 1] * f) * (1 - g) + (b[k + 33] * (1 - f) + b[k + 34] * f) * g;
  };
}

// ---- the water
const RUN = [[7700, -500], [7600, 100], [7250, 800], [7750, 1500], [7250, 2300], [7600, 3150], [6900, 3900], [7150, 4750], [6250, 5350], [6550, 6150], [5650, 6700], [5900, 7550], [5000, 8050], [5150, 8850], [4500, 9500], [4300, 10300]];
const OUT = [[3900, 11800], [3700, 12500], [4150, 13100], [3750, 13700], [3900, 14600]];
/** The river's middle: [x, y, how far along], a point for about every 90 px of it. */
const course = P => { const out = []; let far = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 9; k++) { const t = k / 9, f = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t), x = f(0), y = f(1), was = out.at(-1); if (was) far += Math.hypot(x - was[0], y - was[1]); out.push([x, y, far]); } } return out; };
const REACHES = [course(RUN), course(OUT)].flatMap(l => l.slice(1).map((p, i) => [l[i], p])), near = new Map(), BIN = 300;
const seg = ([[ax, ay, as], [bx, by, bs]], x, y) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), as + (bs - as) * t, (x - ax) * dy - (y - ay) * dx]; };
/** The nearest bit of river: [how far to its middle, how far along it, which side]. */
export function stream(x, y) {
  const i = Math.floor(x / BIN), j = Math.floor(y / BIN), key = i * 4096 + j; let l = near.get(key);
  if (!l) { const u = (i + 0.5) * BIN, v = (j + 0.5) * BIN, all = REACHES.map(r => [r, seg(r, u, v)[0]]), least = Math.min(...all.map(r => r[1])); near.set(key, l = all.filter(r => r[1] < least + BIN * 1.42).map(r => r[0])); }
  let best = null; for (const r of l) { const d = seg(r, x, y); if (!best || d[0] < best[0]) best = d; } return best;
}
const LAKE = [[4250, 10800, 1300], [3050, 11650, 1150], [5450, 10650, 760], [2350, 12500, 640], [4300, 11950, 760]];
/** How far out in the water a place is, in px; below 0 it is dry land, that far from the shore. */
export const water = slow((x, y) => {
  const [d, along] = stream(x, y), half = 66 + wave(along, 3, 520, 711) * 56; let least = 1e9; for (const [a, b, r] of LAKE) { const q = Math.hypot(x - a, (y - b) * 1.12) - r; least = q < least - 260 ? q : q > least + 260 ? least : Math.min(q, least) - (260 - Math.abs(q - least)) ** 2 / 1040; }
  const lake = -least + wave(x, y, 620, 712) * 620 + wave(x, y, 210, 713) * 190; return Math.max(half - d, lake);
}, 18);
/** Too deep to wade. */
export const DEEP = 150;

// ---- the high country
/** How far inside it a place lies, in px: below 0 is the low country. */
export const inland = (x, y) => 4650 - x * 0.028 + wave(x, 7, 2600, 701) * 1500 + wave(x, y, 760, 702) * 700 - y;
const lie = slow((x, y) => {
  const up = inland(x, y); if (up <= -400) return 0;
  const n = noise(x / 2100, y / 2100, 703) * 0.7 + noise(x / 800, y / 800, 704) * 0.3, cut = Math.abs(n - 0.5) * 21, [d] = stream(x, y);
  return Math.max(0, Math.min(up / 190, cut, (d - 130) / 120, 7.4));
}, 18);
/** How high it is, in layers of stone, with every nook in its edges. */
export const height = (x, y) => { const h = lie(x, y); return h <= 0 ? 0 : h + wave(x, y, 96, 705) * 0.9 + wave(x, y, 34, 706) * 0.42; };
/** The same without its smallest nooks. */
export const bed = (x, y) => lie(x, y) + wave(x, y, 96, 705) * 0.9;
/** The tops of the layers. Between RIM - 1 and RIM lies the hard one: a cliff, wherever it has not come down. */
export const TOPS = [0.55, 1.15, 1.6, 2.7, 3.3, 4.6, 5.7];
export const RIM = 4;
/** How far the hard layer drops at a place, in dots of 6 px: 11 for a sheer wall, 3 where it has fallen in and you can climb it. */
export const drop = (x, y) => Math.round(Math.max(3, Math.min(11, 3 + (0.66 - noise(x / 430, y / 430, 707)) * 34)));
export const layerOf = h => { let n = 0; while (n < TOPS.length && h >= TOPS[n]) n++; return n; };
export const layerAt = (x, y) => layerOf(height(x, y));

// ---- the green
/** How much grows at a place: over 0.5 the grass closes, under 0.2 there is only sand. */
export const green = slow((x, y) => {
  const w = -water(x, y), up = inland(x, y); return clamp(1.02 - w / 2900) * 0.9 + clamp((3600 - x) / 5200, 0, 0.55) + wave(x, y, 900, 721) * 0.42 + wave(x, y, 260, 722) * 0.2 - clamp((up + 200) / 1500, 0, 0.6) - clamp((x - 8200) / 2600, 0, 1);
});
/** The country at a spot. */
export const biomeAt = (x, y) => (inland(x, y) > 0 ? STONE : green(x, y) > 0.34 ? RIVER : DUNES);

// ---- the sand
const SHIP = [10005, 7005], open = (x, y) => clamp((Math.hypot(x - SHIP[0], (y - SHIP[1]) * 1.3) - 430) / 800) * clamp((cityDist(x, y) - MOAT_IN - MOAT_W - 160) / 700);
/** How high the wind has heaped the sand: 0 is flat ground, 1 the tallest dunes. */
export const dune = slow((x, y) => clamp((noise(x / 1560, y / 1560, 731) - 0.36) * 3.4) * clamp((0.2 - green(x, y)) * 4) * clamp((-inland(x, y) - 260) / 900) * open(x, y));
/** Where the ground between them is flat, mud settled once and dried: over 0 you stand on such a pan of clay. */
export const pan = slow((x, y) => noise(x / 1000, y / 760, 736) * 0.64 + noise(x / 330, y / 260, 737) * 0.27 + noise(x / 110, y / 96, 738) * 0.09 - 0.6 - dune(x, y) * 0.7 - clamp(green(x, y)) * 0.5 - (1 - open(x, y)) * 0.4 - clamp((inland(x, y) + 800) / 600) * 0.4);

// ---- where you can go
/** Is there a wall of rock here that you cannot climb? (x, y): the foot of whoever wants to know. */
export function cliffAt(x, y) {
  if (inland(x, y) < 300) return false; const F = drop(x, y) * 6; if (F < 36) return false; const here = layerAt(x, y) >= RIM;
  for (const [a, b] of [[12, 0], [-12, 0], [0, 10], [0, -8]]) if ((layerAt(x + a, y + b) >= RIM) !== here) return true;
  if (!here) for (let k = 17; k <= F; k += 9) if (layerAt(x, y - k) >= RIM) return true;
  return false;
}
/** Dry ground with no cliff in it, `r` px each way: something may stand or lie here. */
export const firm = (x, y, r = 30) => [[0, 0], [r, 0], [-r, 0], [0, -r], [0, r]].every(([a, b]) => water(x + a, y + b) < -30 && !cliffAt(x + a, y + b));

// ---- the big things that stand about
/** What each one stands on: [how far from its middle, half its width, its depth], in px. You walk through under an arch. */
export const FEET = {
  butte: [[0, 204, 150]], mesa: [[0, 350, 214]], spires: [[0, 140, 64]], arch: [[-214, 64, 26], [216, 62, 26]],
  boulder: [[0, 80, 40]], fin: [[0, 206, 20]], log: [[0, 226, 22]], tree: [[0, 30, 18]], snag: [[0, 30, 18]],
};
const ROUND = { butte: 1, mesa: 1, spires: 1, boulder: 1 };
/** How high each one is, and how much of it to each side may hide something, in px. */
export const HIGH = { butte: 420, mesa: 450, spires: 370, arch: 300, boulder: 150, fin: 160, log: 90, tree: 480, snag: 310 };
export const WIDE = { butte: 220, mesa: 370, spires: 160, arch: 290, boulder: 100, fin: 240, log: 240, tree: 170, snag: 120 };
/** How much ground each wants for itself, and which of two goes first where both would stand. */
const ROOM = { butte: 520, mesa: 940, spires: 360, arch: 640, boulder: 190, fin: 430, log: 420, tree: 190, snag: 230 }, FIRST = { mesa: 5, arch: 4, butte: 3, spires: 2, fin: 1, log: 1 };
/** The feet of the landmarks, in their order: the lake has none, you walk through the gate, and through the half of the moon that is still in the past. */
export const MARK_FEET = [[], [[-144, 44, 26], [144, 44, 26]], [[0, 48, 24]], [[0, 232, 32]], [[0, 150, 32]], [[0, 176, 34]], [[-66, 130, 28]], [[0, 132, 32]]];
/** What belongs at a place, if anything: [what, its kind of stone or leaf]. r: a grain of chance. Rock falls from walls and is left over in front of them; trees follow the water, dead ones stand where it used to be. */
function belongs(x, y, r) {
  const dry = -water(x, y); if (dry < 54) return null; const up = inland(x, y), pick = list => { for (const [p, k, s] of list) { if (r < p) return [k, s ?? 0]; r -= p; } return null; }, bank = clamp(1.2 - dry / 560) * clamp((noise(x / 400, y / 400, 781) - 0.36) * 3.4);
  if (up > -40) {
    const l = layerAt(x, y); if (l < RIM && [60, 110, 170, 230].some(k => layerAt(x, y - k) >= RIM)) return pick([[0.4, 'boulder'], [0.13, 'spires'], [0.02, 'snag']]); // under a wall
    return l > 5 ? pick([[0.03, 'snag'], [0.03, 'boulder', 2], [0.04, 'spires'], [0.03, 'butte']]) : pick([[bank * 0.2, 'tree', 1], [0.05, 'boulder', l & 2], [0.025, 'snag'], [0.03, 'spires'], [0.012, 'log']]);
  }
  const g = green(x, y); if (g > 0.3) return pick([[bank * 0.44, 'tree', noise(x / 700, y / 700, 782) > 0.5 ? 0 : 1], [0.022, 'tree', g > 0.7 ? 0 : 2 + (noise(x / 500, y / 500, 783) > 0.5 ? 1 : 0)], [0.02, 'boulder', 1]]);
  if (up > -1900) { const near = 1 + up / 1900, left = clamp((noise(x / 1300, y / 1300, 784) - 0.34) * 3); const it = pick([[0.11 * near * left, 'butte'], [0.045 * near * left, 'mesa'], [0.03 * near, 'arch'], [0.04 * near * left, 'spires'], [0.05 * near, 'boulder']]); if (it) return it; }
  if (dune(x, y) > 0.1) return null; if (pan(x, y) > 0.015) return pick([[0.2, 'snag', 1], [0.01, 'log']]);
  return pick([[noise(x / 900, y / 700, 785) > 0.6 ? 0.18 : 0.008, 'fin'], [0.012, 'log'], [0.012, 'boulder'], [g > 0.12 ? 0.014 : 0, 'tree', 3]]);
}
const SITE = 150, FAR = Math.ceil(ROOM.mesa / SITE);
/** free(x, y, half its width, its height): may something stand here? */
export function giantsOf(free) {
  const maybe = new Map(), cells = new Map(), key = (i, j) => i * 4096 + j, chance = (i, j, s) => (hash(i, j, s) % 10000) / 10000;
  /** What would like to stand in this square, before anybody has asked the neighbours. */
  const wish = (i, j) => {
    let t = maybe.get(key(i, j)); if (t !== undefined) return t; t = null; const x = Math.round((i + 0.08 + chance(i, j, 71) * 0.84) * SITE / 6) * 6, y = Math.round((j + 0.08 + chance(i, j, 73) * 0.84) * SITE / 6) * 6, it = belongs(x, y, chance(i, j, 75));
    if (it) { const [k, s] = it, w = FEET[k][0][1] + Math.abs(FEET[k][0][0]), d = FEET[k][0][2], l = layerAt(x, y), even = FIRST[k] > 1; if ([[0, 0], [w, 0], [-w, 0], [0, -d], [w, -d], [-w, -d], [0, 24]].every(([a, b]) => water(x + a, y + b) < -24 && !cliffAt(x + a, y + b) && (!even || layerAt(x + a, y + b) === l)) && free(x, y, WIDE[k], HIGH[k])) t = { id: `${key(i, j)}`, k, s, x, y, v: hash(i, j, 77) % 4, flip: k === 'snag' && (hash(i, j, 78) & 8) > 0, // (the light must stay on the left)
       first: (FIRST[k] ?? 0) + chance(i, j, 79) }; }
    if (maybe.size > 40000) maybe.clear(); maybe.set(key(i, j), t); return t;
  };
  const cell = (i, j) => {
    let t = cells.get(key(i, j)); if (t !== undefined) return t; t = wish(i, j);
    if (t) for (let b = j - FAR; t && b <= j + FAR; b++) for (let a = i - FAR; a <= i + FAR; a++) { const o = (a !== i || b !== j) && wish(a, b); if (o && o.first > t.first && Math.hypot(o.x - t.x, (o.y - t.y) * 1.3) < (ROOM[o.k] + ROOM[t.k]) / 2) { t = null; break; } }
    if (cells.size > 40000) cells.clear(); cells.set(key(i, j), t); return t;
  };
  /** Everything whose foot is in this box. */
  const inside = (x0, y0, x1, y1) => { const out = []; for (let j = Math.floor(y0 / SITE); j <= Math.floor(y1 / SITE); j++) for (let i = Math.floor(x0 / SITE); i <= Math.floor(x1 / SITE); i++) { const t = cell(i, j); if (t && t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t); } return out; };
  /** Your feet (24 px below your middle) would be in one. */
  const blocks = (x, y) => inside(x - 370, y - 20, x + 370, y + 250).some(t => FEET[t.k].some(([at, half, deep]) => { const u = Math.abs(x - t.x - (t.flip ? -at : at)), v = y + 24 - t.y; return ROUND[t.k] ? (u / (half + 8)) ** 2 + ((v + deep / 2 - 2) / (deep / 2 + 8)) ** 2 < 1 : u < half + 10 && v > -deep && v < 6; }));
  return { inside, blocks };
}
