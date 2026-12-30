// What Flesheng's land is made of: the blood sea, its biomes, the shok trees and the living ground. Always the same in
// the same place, so none of it is part of the shared state. No drawing, no input.

import { MASK_N, RUNS } from './fleshmask.js';
import { JavaRandom } from './rng.js';

export const MW = 115200, MH = 76800;

// ---- the sea ----

const mask = new Uint8Array(MASK_N * MASK_N);
{
  let at = 0, sea = 0;
  for (const run of RUNS.split(' ')) {
    const n = parseInt(run, 36);
    if (sea) mask.fill(1, at, at + n);
    at += n;
    sea ^= 1;
  }
}
const bit = (i, j) => mask[Math.max(0, Math.min(MASK_N - 1, j)) * MASK_N + Math.max(0, Math.min(MASK_N - 1, i))];
/** 0 on land to 1 well out in the blood, smoothed between the mask's cells. */
export function seaness(x, y) {
  const u = x * MASK_N / MW - 0.5, v = y * MASK_N / MH - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j;
  return (bit(i, j) * (1 - fx) + bit(i + 1, j) * fx) * (1 - fy) + (bit(i, j + 1) * (1 - fx) + bit(i + 1, j + 1) * fx) * fy;
}
export const isSea = (x, y) => seaness(x, y) >= 0.5;

// ---- where the ship comes down: open land, with the sea not far off ----

const landRect = (x0, y0, x1, y1, step = 180) => {
  if (x0 < 200 || y0 < 200 || x1 > MW - 200 || y1 > MH - 200) return false;
  for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) if (isSea(x, y)) return false;
  return true;
};
const seaWithin = (x, y, d) => {
  for (let k = 0; k < 32; k++) {
    const a = k * Math.PI / 16;
    if (isSea(x + Math.cos(a) * d, y + Math.sin(a) * d)) return true;
  }
  return false;
};
export const PAD = (() => {
  const spots = [];
  for (let x = 6000; x <= MW - 6000; x += 1100) for (let y = 4000; y <= MH - 4000; y += 900) spots.push([x, y]);
  spots.sort((a, b) => Math.hypot(a[0] - MW / 2, a[1] - MH / 2) - Math.hypot(b[0] - MW / 2, b[1] - MH / 2));
  const [x, y] = spots.find(([x, y]) => landRect(x - 4900, y - 2100, x + 3700, y + 2100) && (seaWithin(x, y, 5600) || seaWithin(x, y, 6800))) ?? spots[0];
  return { x, y, down: y };
})();

/** The ground the ship covers (it reaches south when `up`). */
export const underShip = (up, x, y) => x > PAD.x - 4900 && x < PAD.x + 3700 && y > PAD.y - (up ? 260 : 2000) && y < PAD.y + (up ? 2000 : 260);

// ---- the biomes ----

export const FOREST = 0, FIELD = 1, GROVE = 2, MARSH = 3, POOLS = 4, THICKET = 5, HOLLOW = 6;
export const BIOME_NAME = ['Flesh Forest', 'Flesh Fields', 'White Grove', 'Clot Marsh', 'Blood Pools', 'Sinew Thicket', 'Gall Hollow', null, 'Fat Country', 'Bone Country'];
export const GROVE_R = 3000, SAFE_R = 300, WHITE_R = 1000;

const mostlyLand = (x, y, r) => {
  let land = 0;
  for (let k = 0; k < 40; k++) {
    const a = k * 2.39996, d = r * Math.sqrt((k + 0.5) / 40);
    if (!isSea(x + Math.cos(a) * d, y + Math.sin(a) * d)) land++;
  }
  return land >= 37;
};

export const biomes = (() => {
  const out = [], r = new JavaRandom(20241124);
  const clash = (x, y, radius, gap) => out.some(b => Math.hypot(x - b.x, y - b.y) < radius + b.r + gap);
  // the white grove: a walk away from the rocket
  let grove = null;
  for (let ring = 7000; !grove && ring < 40000; ring += 1000) {
    for (let k = 0; k < 24 && !grove; k++) {
      const a = k * Math.PI / 12 + 0.13, x = PAD.x + Math.cos(a) * ring, y = PAD.y + Math.sin(a) * ring;
      if (x > 4000 && y > 4000 && x < MW - 4000 && y < MH - 4000 && landRect(x - 1100, y - 1100, x + 1100, y + 1100) && mostlyLand(x, y, GROVE_R)) grove = { x, y, r: GROVE_R, type: GROVE };
    }
  }
  out.push(grove ?? { x: PAD.x + 9000, y: PAD.y, r: GROVE_R, type: GROVE });
  const near = (type, radius, from, to) => { // one close to the rocket
    for (let t = 0; t < 4000; t++) {
      const a = r.nextDouble() * Math.PI * 2, d = from + r.nextDouble() * (to - from), x = PAD.x + Math.cos(a) * d, y = PAD.y + Math.sin(a) * d;
      if (x > 2000 && y > 2000 && x < MW - 2000 && y < MH - 2000 && !isSea(x, y) && !clash(x, y, radius, -radius * 0.35)) return out.push({ x, y, r: radius, type });
    }
    return null;
  };
  near(FOREST, 3200, 5200, 8000);
  near(FIELD, 2600, 5200, 9000);
  const scatter = (type, count, radius) => {
    let placed = 0;
    for (let t = 0; t < count * 200 && placed < count; t++) {
      const x = r.nextInt(MW), y = r.nextInt(MH);
      if (x < radius / 2 || y < radius / 2 || x > MW - radius / 2 || y > MH - radius / 2 || isSea(x, y)) continue;
      if (clash(x, y, radius, -radius * 0.35) || Math.hypot(x - PAD.x, y - PAD.y) < radius + 1500) continue;
      out.push({ x, y, r: radius, type });
      placed++;
    }
  };
  scatter(FOREST, 34, 6400);
  scatter(MARSH, 7, 1500);
  scatter(FIELD, 40, 5400);
  scatter(POOLS, 6, 1100);
  scatter(THICKET, 5, 1300);
  scatter(HOLLOW, 5, 1000);
  return out;
})();
export const grove = biomes[0];

const wobbly = (b, x, y, reach = 1) => {
  const dx = x - b.x, dy = y - b.y;
  if (Math.abs(dx) > b.r * 1.3 || Math.abs(dy) > b.r * 1.3) return false;
  const a = Math.atan2(dy, dx);
  return Math.hypot(dx, dy) < b.r * reach * (1 + 0.16 * Math.sin(3 * a + b.x * 0.01) + 0.09 * Math.sin(5 * a + b.y * 0.013));
};
export const biomeAt = (x, y) => biomes.find(b => wobbly(b, x, y))?.type ?? -1;

// ---- the shok trees ----

function hash(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
export const hash01 = (x, y, seed) => (hash(x, y, seed) & 65535) / 65535;

// the grove: white tissue trees in the clearing, a thick ring of red-and-white flesh trees round it
const groveTrees = (() => {
  const r = new JavaRandom(20241125), out = [];
  const tissues = Math.max(3, 1 + r.nextInt(5)); // (the notepad asks for three)
  const add = (kind, from, to, h, space, pic) => {
    const a = r.nextDouble() * Math.PI * 2, d = from + Math.sqrt(r.nextDouble()) * (to - from);
    const x = grove.x + Math.cos(a) * d, y = grove.y + Math.sin(a) * d;
    if (isSea(x, y) || out.some(t => Math.hypot(t.x - x, t.y - y) < space)) return false;
    out.push({ id: `g${out.length}`, x, y, h, kind, pic });
    return true;
  };
  for (let t = 0, made = 0; t < 800 && made < tissues; t++) if (add('white', 40, SAFE_R * 0.75, 150 + r.nextInt(70), t < 400 ? 60 : 40, 0)) made++;
  for (let t = 0, made = 0; t < 3000 && made < 150; t++) if (add('grove', SAFE_R + 40, WHITE_R - 40, 80 + r.nextInt(60), 56, r.nextInt(8))) made++;
  return out;
})();

// ---- the open land: muscle, with fat country and bone country in it ----

const soft = t => t * t * (3 - 2 * t);
/** Smooth noise, 0 to 1, over cells `c` px wide. */
export function drift(x, y, c, s) {
  x /= c; y /= c;
  const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j);
  return (hash01(i, j, s) * (1 - u) + hash01(i + 1, j, s) * u) * (1 - v) + (hash01(i, j + 1, s) * (1 - u) + hash01(i + 1, j + 1, s) * u) * v;
}
export const MUSCLE = 7, FAT = 8, BONE = 9;
// a few that are always there, a walk from the rocket: [x and y from the pad, how far they reach, which]
const SURE = [[-300, 3700, 1500, FAT], [2300, -3000, 1500, BONE]];
export function openLand(x, y) {
  const w = (drift(x, y, 700, 45) - 0.5) * 700;
  for (const [i, j, r, land] of SURE) if (Math.hypot(x - PAD.x - i, y - PAD.y - j) + w < r) return land;
  if (Math.hypot(x - PAD.x, y - PAD.y) < 2600) return MUSCLE;
  const n = drift(x, y, 5200, 41) * 0.72 + drift(x, y, 1900, 42) * 0.28;
  return n > 0.6 ? FAT : n < 0.4 ? BONE : MUSCLE;
}
/** Which of the ten countries this is (the sea aside). `among` is the biomes near by, if you have them. */
export const landAt = (x, y, among = biomes) => among.find(b => wobbly(b, x, y))?.type ?? openLand(x, y);
export const biomesNear = (x, y, r) => biomes.filter(b => Math.hypot(b.x - x, b.y - y) < b.r * 1.3 + r);

// ---- what stands on it: trees, bones and giants ----
// A thing: {id, k: what it is, v: which of its kind, c: its colours, flip, x, y: its foot, hw: half its foot's width and
// d: its depth (nobody walks there; hw 0 is open), h: how tall, w: half its width}. Things with a `kind` can be cut.

const STAKE = { x: 58280, y: 40998 };
const offLimits = (x, y, r = 0) => Math.hypot(x - PAD.x, y - PAD.y + 60) < 430 + r || (Math.abs(x - STAKE.x) < 660 + r && Math.abs(y - STAKE.y) < 430 + r) || Math.hypot(x - grove.x, y - grove.y) < WHITE_R + 60 + r;
/** [half width of the foot, its depth, how tall, half the whole width] in px, for a thing or for one of its kinds */
export const SIZE = {
  red: [26, 22, 400, 170], grove: [10, 14, 240, 90], white: [30, 22, 200, 80], tuft: [0, 0, 60, 40], bit: [0, 0, 60, 40], rib: [17, 18, 330, 130], stub: [15, 16, 110, 50], vert: [0, 0, 60, 90], vessel: [58, 44, 210, 80],
  elder: [92, 46, 690, 340], log: [196, 54, 140, 220], post: [30, 22, 350, 90], curtain: [0, 0, 330, 140], papilla: [54, 38, 150, 90], papilla1: [54, 24, 240, 90], papilla2: [76, 24, 210, 90], papilla3: [38, 28, 100, 60], leaf: [186, 22, 190, 200],
  mound: [176, 70, 240, 200], tallow: [100, 40, 300, 120], tooth: [50, 28, 220, 80], socket: [0, 0, 60, 70], femur: [44, 28, 440, 90], clot: [130, 70, 180, 150], basin: [170, 200, 200, 190], harp: [176, 14, 330, 200], knot: [120, 60, 170, 170],
  pit: [132, 160, 170, 150], sponge: [70, 38, 330, 90], fan: [18, 14, 250, 130], comb: [148, 24, 190, 160], shell: [112, 40, 130, 140], pile: [56, 16, 180, 80],
};
/** Things with a round foot: [x and y of its middle from the foot, half its width and height], all of them. */
const ROUND = { mound: [[0, -36, 176, 42]], clot: [[0, -34, 130, 42]], knot: [[0, -30, 120, 40]], pit: [[0, -80, 128, 72]], basin0: [[56, -134, 92, 52], [-40, -64, 124, 62]], basin1: [[-64, -130, 84, 48], [48, -68, 116, 62]], basin2: [[0, -82, 156, 74]] };
const CHUNK = 512, SITE = 1100, TREE = 168;
const put = (out, id, k, x, y, o = {}) => { const [hw, d, h, w] = SIZE[k + (o.v ?? 0)] ?? SIZE[k]; out.push({ id, k, v: 0, c: 0, flip: false, x: Math.round(x), y: Math.round(y), hw, d, h, w, ...o }); };

/** The giants: each is a few things that belong together. [how far it reaches sideways, and up and down, build(add, h)] */
const few = (k, at, kinds) => (add, h) => at.forEach(([x, y], i) => { const q = hash(i, 7, h & 4095); add(k, x * (h & 1 ? -1 : 1) + q % 31 - 15, y + (q >>> 6) % 31 - 15, { v: kinds[(q >>> 12) % kinds.length], flip: (q >>> 16) % 2 === 1 }); });
const GIANT = {
  ribs: [250, 330, (add, h) => { // a chest you can walk through like a hall
    const n = 6 + (h & 1);
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * 92 + 60, wide = 104 + 26 * Math.sin(Math.PI * (i + 0.5) / n);
      add('vert', 0, y - 26, { v: (h + i) % 3 });
      for (const s of [-1, 1]) { const q = hash(i, s, h & 1023), broken = q % 11 === 0; add(broken ? 'stub' : 'rib', s * wide, y + q % 13 - 6, { v: broken ? q % 2 : i === 0 || i === n - 1 ? 2 : (q >>> 4) % 2, flip: s > 0 }); }
    }
  }],
  vessel: [240, 90, few('vessel', [[-40, 40], [150, -50]], [0, 1, 2])],
  knot: [260, 100, few('knot', [[-110, -20], [150, 70]], [0, 1, 2])],
  elder: [150, 60, (add, h) => add('elder', 0, 20, { v: h & 1, flip: h % 4 > 1 })],
  log: [230, 60, (add, h) => add('log', 0, 20, { v: h & 1, flip: h % 4 > 1 })],
  veil: [320, 60, (add, h) => { for (const x of [-264, 0, 264]) add('post', x, 10, { v: (h + x) & 1 }); for (const x of [-132, 132]) add('curtain', x, 9, { v: x > 0 ? 1 : 0 }); }],
  buttons: [260, 170, few('papilla', [[-190, -70], [-40, -110], [120, -50], [-110, 60], [60, 90], [210, 60]], [0, 3, 0])],
  hooks: [260, 170, few('papilla', [[-190, -40], [-10, -110], [170, -60], [-90, 90], [110, 100]], [1, 2])],
  leaf: [270, 150, few('leaf', [[-60, -70], [70, 100]], [0, 1])],
  mounds: [420, 180, few('mound', [[-190, -60], [200, 60]], [0, 1, 2])],
  tallows: [280, 160, few('tallow', [[-170, 20], [40, -90], [190, 90]], [0, 1])],
  jaw: [500, 130, (add, h) => { const gap = h % 3 + 1; for (let i = 0; i < 8; i++) { const u = (i - 3.5) / 3.5, q = hash(i, 5, h & 1023), hole = i === gap || i === gap + 4; add(hole ? 'socket' : 'tooth', u * 448, 70 - u * u * 120, { v: hole ? 0 : [2, 0, 1, 1, 3, 1, 0, 2][i], flip: q % 2 === 1 }); } }],
  femurs: [220, 130, (add, h) => { add('femur', -100, 0, { v: h & 1 }); add('femur', 100, 70, { v: 1 - (h & 1), flip: true }); add('stub', 10, -90, { v: 1 }); }],
  clots: [330, 180, few('clot', [[-210, -50], [40, -120], [220, 10], [-40, 110]], [0, 1, 2])],
  basins: [380, 240, few('basin', [[-200, -30], [190, -60], [10, 190]], [0, 1, 2])],
  harps: [330, 170, few('harp', [[-120, -90], [130, 90]], [0])],
  pits: [330, 220, (add, h) => { few('pit', [[-170, 80], [160, -10]], [0, 1, 2])(add, h); few('sponge', [[0, -120], [-10, 170], [300, 120]], [0, 1, 2])(add, h); }],
  fans: [300, 180, few('fan', [[-200, -40], [-60, -120], [90, -60], [210, 60], [-30, 90]], [0, 1, 2])],
};
/** [how many squares in a hundred have a giant, which] */
const FOR = {
  [MUSCLE]: [58, 'ribs', 'vessel', 'knot'], [BONE]: [84, 'jaw', 'ribs', 'femurs'], [FOREST]: [78, 'elder', 'log', 'elder', 'veil', 'elder'], [FIELD]: [90, 'buttons', 'hooks', 'leaf'], [FAT]: [84, 'mounds', 'tallows', 'mounds'],
  [GROVE]: [90, 'fans'], [MARSH]: [100, 'clots'], [POOLS]: [100, 'basins'], [THICKET]: [100, 'harps', 'harps', 'knot'], [HOLLOW]: [100, 'pits'],
};
const dryAll = (x, y, rx, ry) => { for (let j = -1; j <= 1; j += 0.5) for (let i = -1; i <= 1; i += 0.5) if (isSea(x + i * rx, y + j * ry)) return false; return !isSea(x, y); };
// set out by hand: round the rocket, and on the ways to the shore and to the white grove
const HAND = [['ribs', 424, -40, 6], ['vessel', -690, -330, 2], ['elder', -760, 520, 0], ['knot', 1240, 330, 4], ['ribs', 3350, 420, 9], ['jaw', 1900, -2500, 4], ['mounds', -260, 3300, 3], ['tallows', 480, 4050, 2]].map(([type, x, y, h], i) => ({ id: `s${i}`, type, x: PAD.x + x, y: PAD.y + y, h }));
const HAND_THINGS = [['red', -372, -30, 0, 0], ['red', -478, 96, 2, 1], ['red', -300, -236, 1, 1], ['red', -452, -196, 4, 0], ['red', -388, 330, 3, 0], ['tuft', -318, 6, 0], ['tuft', -404, 128, 1], ['tuft', -236, -214, 2], ['tuft', -430, 6, 1]];
const sites = new Map();
function siteIn(gx, gy) {
  const key = gx * 4096 + gy;
  let s = sites.get(key);
  if (s !== undefined) return s;
  s = null;
  const h = hash(gx, gy, 97), x = Math.round((gx + 0.5) * SITE + (h % 301) - 150), y = Math.round((gy + 0.5) * SITE + ((h >>> 9) % 301) - 150);
  if (x > 700 && y > 700 && x < MW - 700 && y < MH - 700 && !isSea(x, y)) {
    const list = FOR[landAt(x, y)];
    if (list && (h >>> 18) % 100 < list[0]) {
      const type = list[1 + (h >>> 3) % (list.length - 1)], [rx, ry] = GIANT[type];
      if (!offLimits(x, y, Math.max(rx, ry)) && dryAll(x, y, rx + 60, ry + 60) && !HAND.some(o => Math.abs(o.x - x) < rx + GIANT[o.type][0] + 90 && Math.abs(o.y - y) < ry + GIANT[o.type][1] + 90)) s = { id: `${gx}_${gy}`, type, x, y, h: h >>> 4 };
    }
  }
  sites.set(key, s);
  return s;
}
const sitesNear = (x, y, r) => {
  const out = HAND.filter(s => Math.abs(s.x - x) < r + 560 && Math.abs(s.y - y) < r + 560);
  for (let j = Math.floor((y - r - 560) / SITE); j <= Math.floor((y + r + 560) / SITE); j++) for (let i = Math.floor((x - r - 560) / SITE); i <= Math.floor((x + r + 560) / SITE); i++) { const s = siteIn(i, j); if (s) out.push(s); }
  return out;
};
const inSite = (list, x, y, m) => list.some(s => Math.abs(x - s.x) < GIANT[s.type][0] + m && Math.abs(y - s.y) < GIANT[s.type][1] + m);
/** Would something here lie over ground that breathes? */
const onRaw = (x, y, r) => patchesIn(true, x - 200, y - 200, x + 200, y + 200).some(p => Math.hypot(p.x - x, p.y - y) < SHAPES[p.shape][1] * 0.92 + r);

/** How thick the trees stand, 0 to 1: groves with clearings between them. */
const thick = (land, x, y) => {
  const g = drift(x, y, 820, 51) * 0.7 + drift(x, y, 330, 52) * 0.3;
  if (land === FOREST) return g > 0.47 ? 0.34 : g > 0.41 ? 0.2 : 0.02;
  if (land === MUSCLE) return g > 0.66 ? 0.4 : 0.015;
  return land === GROVE ? (g > 0.5 ? 0.3 : 0.05) : land === THICKET ? 0.13 : land === MARSH || land === POOLS ? 0.04 : 0;
};
const LONE = { [FAT]: ['tallow', 2, 0.03], [BONE]: ['stub', 2, 0.04], [FIELD]: ['papilla', 4, 0.06], [MARSH]: ['clot', 3, 0.06], [HOLLOW]: ['sponge', 3, 0.05], [THICKET]: ['knot', 3, 0.03] }, BIT = { [BONE]: 0, [FAT]: 2, [FIELD]: 4, [MARSH]: 6 };
function growIn(out, gx, gy, near) {
  const h = hash(gx, gy, 71), x = gx * TREE + 24 + h % 120, y = gy * TREE + 24 + (h >>> 8) % 120, roll = ((h >>> 16) % 1000) / 1000, id = `${gx}.${gy}`, flip = (h >>> 13) % 2 === 0, s = seaness(x, y);
  if (x < 160 || y < 160 || x > MW - 160 || y > MH - 160 || offLimits(x, y)) return;
  if (s >= 0.5) { if (s < 0.8 && drift(x, y, 520, 55) > 0.6 && roll < 0.55) put(out, id, 'pile', x, y, { v: (h >>> 5) % 3, flip }); return; }
  if (s > 0.12) { if (roll < 0.13 && dryAll(x, y, 150, 40) && !inSite(near, x, y, 60)) put(out, id, h & 32 ? 'comb' : 'shell', x, y, { v: (h >>> 7) % 2, flip }); return; }
  const land = landAt(x, y), c = drift(x, y, 2600, 53) > 0.5 ? 1 : 0, lone = LONE[land], t = thick(land, x, y);
  if (roll < t) {
    if (land === GROVE) { if (!inSite(near, x, y, 10) && !onRaw(x, y, 30)) put(out, id, 'grove', x, y, { v: (h >>> 5) % 8, flip, kind: 'red' }); } else if (!inSite(near, x, y, 90)) put(out, id, 'red', x, y, { v: (h >>> 5) % 5, c: (h >>> 11) % 9 === 0 ? 2 : (h >>> 11) % 7 === 0 ? 1 - c : c, flip, kind: 'red' });
    return;
  }
  if (lone && roll < t + lone[2]) { if (!inSite(near, x, y, 170) && !onRaw(x, y, 56)) put(out, id, lone[0], x, y, { v: (h >>> 5) % lone[1], flip }); return; }
  if (drift(x, y, 420, 54) > 0.58 && (h >>> 20) % 6 === 0 && !inSite(near, x, y, 0) && !onRaw(x, y, 20)) { const b = BIT[land]; if (b !== undefined) put(out, `t${id}`, 'bit', x, y, { v: b === 6 ? 6 : b + (h >>> 6) % 2, flip }); else if (land === MUSCLE || land === FOREST || land === THICKET) put(out, `t${id}`, 'tuft', x, y, { v: (h >>> 6) % 4 }); }
}const chunks = new Map();
function chunk(i, j) {
  const key = i * 4096 + j;
  let c = chunks.get(key);
  if (c) return c;
  c = [];
  const x0 = i * CHUNK, y0 = j * CHUNK, near = sitesNear(x0 + CHUNK / 2, y0 + CHUNK / 2, CHUNK), all = [];
  for (let gy = Math.floor(y0 / TREE) - 1; gy <= Math.floor((y0 + CHUNK) / TREE); gy++) for (let gx = Math.floor(x0 / TREE) - 1; gx <= Math.floor((x0 + CHUNK) / TREE); gx++) growIn(all, gx, gy, near);
  for (const s of near) { let n = 0; const c = drift(s.x, s.y, 2600, 53) > 0.5 ? 1 : 0; GIANT[s.type][2]((k, dx, dy, o) => { const x = s.x + dx, y = s.y + dy, [hw] = SIZE[k]; n++; if (!isSea(x - hw, y) && !isSea(x + hw, y) && !isSea(x, y - 40) && !isSea(x, y + 30) && !onRaw(x, y, hw * 0.5 + 12)) put(all, `${s.id}:${n}`, k, x, y, { c, ...o }); }, s.h); }
  HAND_THINGS.forEach(([k, x, y, v, col = 0], n) => put(all, `h${n}`, k, PAD.x + x, PAD.y + y, { v, c: col, ...(k === 'red' ? { kind: 'red' } : {}) }));
  for (const t of groveTrees) put(all, t.id, t.kind, t.x, t.y, { v: t.pic || Math.round(t.x) % 4, kind: t.kind, flip: t.x % 2 < 1 });
  for (const t of all) if (t.x >= x0 && t.x < x0 + CHUNK && t.y >= y0 && t.y < y0 + CHUNK) c.push(t);
  if (chunks.size > 6000) chunks.clear();
  chunks.set(key, c);
  return c;
}
/** Everything whose foot is in this box. */
export function thingsIn(x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / CHUNK); j <= Math.floor(y1 / CHUNK); j++) for (let i = Math.floor(x0 / CHUNK); i <= Math.floor(x1 / CHUNK); i++) for (const t of chunk(i, j)) if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t);
  return out;
}
/** The things that can be cut. */
export const treesIn = (up, x0, y0, x1, y1) => thingsIn(x0, y0, x1, y1).filter(t => t.kind);
export const FOOT = 24; // from a walker's middle to the soles
export function blocked(x, y) {
  const f = y + FOOT;
  return thingsIn(x - 260, f - 10, x + 260, f + 220).some(t => {
    if (!t.hw || f <= t.y - t.d - 10 || Math.abs(x - t.x) >= t.hw + 24) return false;
    const round = ROUND[t.k + t.v] ?? ROUND[t.k];
    return round ? round.some(([i, j, a, b]) => ((x - t.x - (t.flip ? -i : i)) / (a + 9)) ** 2 + ((f - t.y - j) / (b + 7)) ** 2 < 1) : Math.abs(x - t.x) < t.hw + 11 && f > t.y - t.d && f < t.y + 8;
  });
}
// ---- the living ground (the shapes the pictures in assets/art/flesh were made from) ----

// [seed, radius, pale]
export const SHAPES = [[1101, 240, 0], [2203, 280, 0], [3307, 320, 0], [4409, 360, 0], [5501, 260, 0], [6607, 300, 0], [7703, 130, 0], [8807, 160, 0], [9901, 140, 1], [1213, 170, 1]];
const shaped = SHAPES.map(([seed, radius]) => {
  const rot = hash01(1, 1, seed) * Math.PI * 2;
  return {
    radius, cos: Math.cos(rot), sin: Math.sin(rot),
    la: hash01(2, 1, seed) * Math.PI * 2, lb: hash01(3, 1, seed) * Math.PI * 2, lc: hash01(4, 1, seed) * Math.PI * 2,
    lobes: 3 + Math.trunc(hash01(5, 1, seed) * 5),
  };
});
/** How far out (i, j) from its middle is in a patch of this shape: 0 is the middle, 1 its lobed outline. */
export function outward(shape, i, j) {
  const s = shaped[shape], nx = i / s.radius, ny = j / s.radius, u = nx * s.cos - ny * s.sin, v = nx * s.sin + ny * s.cos, a = Math.atan2(v, u);
  return Math.hypot(u, v) / Math.min(0.95, 0.76 + 0.09 * Math.sin(s.lobes * a + s.la) + 0.05 * Math.sin((s.lobes + 2) * a + s.lb) + 0.025 * Math.sin((s.lobes + 5) * a + s.lc));
}
/** Is (x, y) inside this patch's lobed outline? */
export const onPatch = (p, x, y) => outward(p.shape, x - p.x, y - p.y) < 1;
const snap = v => Math.round(v / 4) * 4;
// in the grove they lie round the white trees with ground between them
const groveGround = (() => {
  const out = [];
  for (let gy = -6; gy <= 6; gy++) {
    for (let gx = -6; gx <= 6; gx++) {
      const h = hash(gx + 50, gy + 50, 313), x = snap(grove.x + gx * 470 + h % 90 - 45), y = snap(grove.y + gy * 470 + (h >>> 9) % 90 - 45);
      const d = Math.hypot(x - grove.x, y - grove.y);
      if (d < 440 || d > GROVE_R - 150 || (h >>> 18) % 100 >= 62 || isSea(x, y)) continue;
      out.push({ x, y, shape: d < 1400 ? 8 + (h >>> 4) % 2 : 6 + (h >>> 4) % 2 });
    }
  }
  return out;
})();

const GROUND_CELL = 640;
const patches = new Map();
function patchIn(up, gx, gy) {
  const key = `${up ? 1 : 0},${gx},${gy}`;
  let p = patches.get(key);
  if (p !== undefined) return p;
  p = null;
  const h = hash(gx, gy, 911), x = snap(gx * GROUND_CELL + 160 + h % 320), y = snap(gy * GROUND_CELL + 160 + (h >>> 9) % 320);
  const b = biomes.find(o => wobbly(o, x, y, 0.9));
  if (b?.type === FIELD && (h >>> 18) % 100 < 62 && !isSea(x, y) && !isSea(x - 160, y) && !isSea(x + 160, y) && !isSea(x, y - 160) && !isSea(x, y + 160)
    && !underShip(up, x, y) && Math.hypot(x - PAD.x, y - PAD.y) > 600) p = { x, y, shape: (h >>> 4) % 6 };
  if (patches.size > 20000) patches.clear();
  patches.set(key, p);
  return p;
}
export function patchesIn(up, x0, y0, x1, y1) {
  const out = groveGround.filter(p => p.x > x0 - 200 && p.x < x1 + 200 && p.y > y0 - 200 && p.y < y1 + 200);
  for (let gy = Math.floor((y0 - 400) / GROUND_CELL); gy <= Math.floor((y1 + 400) / GROUND_CELL); gy++) {
    for (let gx = Math.floor((x0 - 400) / GROUND_CELL); gx <= Math.floor((x1 + 400) / GROUND_CELL); gx++) {
      const p = patchIn(up, gx, gy);
      if (p) out.push(p);
    }
  }
  return out;
}
export const patchAt = (up, x, y) => patchesIn(up, x - 20, y - 20, x + 20, y + 20).find(p => onPatch(p, x, y)) ?? null;
