// TESSERON (Tesseron.java), the 4D world. Everything goes on in one more direction, W (0 to 100): you only touch the
// slice at your own W, and each of the crew has their own (player.w; Z and X slide it). Bring the four W-shards to
// the hypercube. Extras: relics, glimmerwings, tumblers, the Great Fold, the Sliced Temple and the Tesseract Warden.
// No drawing, no input. The world is built the same on every screen from fixed seeds; only what changes is state.
//
// The Java map is shifted east by SX so the grounded ship stays on it, and the pad moved south of the maze. When the
// ship's airlock faces the other way the whole planet is mirrored north to south (`ws.flip`).

import { JavaRandom, nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';
import * as Life from './tesslife.js';

export const SX = 3400, W0 = 16000, MW = W0 + SX, MH = 12000;
const CPAD = [1600, 2500];
export const PAD = { x: CPAD[0] + SX, y: CPAD[1], down: MH - CPAD[1] };
export const BK = 400, FB = 400, FOLD = 14, TEMPLE_R = 460, ARENA_R = 620;
export const HOUSES = 16, MOTHS = 30, HOPPERS = 18, RELICS = 24, MOTHS_NEEDED = 5, FRUIT_NEEDED = 3;
const BW = Math.floor(MW / BK) + 1, BH = Math.floor(MH / BK) + 1;

export const BIOME = ['CORAL REACH', 'AMBER FLATS', 'LIME FIELDS', 'PRISM MEADOW', 'SKY GLASS', 'VIOLET MARSH', 'ROSE DUNES', 'FROST LATTICE'];
export const BCOL = [[104, 150, 170], [118, 148, 196], [92, 164, 160], [128, 136, 200], [100, 170, 190], [140, 128, 196], [96, 140, 176], [122, 160, 210]];
const BIOME_SONG = ['coral', 'amber', 'lime', 'prism', 'sky', 'violet', 'rose', 'frost'];
const RELIC_NAME = ['A FLAT SHADOW', 'A KLEIN BOTTLE', 'A TESSERACT KEY', 'A FOLDED MAP', "A SPHERE'S SLICE", 'A MOBIUS RIBBON', 'A HYPERCUBE DIE', 'A 4D FEATHER',
  'AN INSIDE-OUT CUP', 'A LINE THAT ENDS TWICE', 'A STAIR THAT GOES ROUND', 'A WRONG-SIDED COIN'];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const count = list => list.filter(Boolean).length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tenth = v => Math.round(v * 10) / 10;

/** How much of a thing `reach` thick along W is in a slice `d` away from its middle: 0..1, or -1 for none. */
export const frac = (d, reach) => (Math.abs(d) >= reach ? -1 : Math.sqrt(1 - (d / reach) ** 2));

// ---- slices of shapes ----

export const shapeW = (s, tick) => (s.drift > 0 ? clamp(s.base + Math.sin(tick * 0.004 + s.spin * 3) * s.drift, 0, 100) : s.base);
export function sliceSize(s, w, at) {
  const d = w - at, f = frac(d, s.reach);
  if (f < 0) return 0;
  if (s.t === 0) return s.size * f;
  if (s.t === 1) return s.size * (0.8 + 0.2 * f);
  if (s.t === 2) return s.size * 1.7 * (d + s.reach) / (2 * s.reach);
  return s.size * (0.65 + 0.35 * f);
}
export const ringInner = (s, w, at) => { const f = frac(w - at, s.reach); return f < 0 ? 0 : s.size * (0.65 - 0.35 * f); };
export const cubeAngle = (s, w, at) => s.spin + (w - at) * 0.05;
function shapeHits(s, x, y, w, tick) {
  if (!s.solid) return false;
  const at = shapeW(s, tick), z = sliceSize(s, w, at);
  if (z <= 0) return false;
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
  if (s.t === 0) return d < z + 4;
  if (s.t === 1) {
    const a = -cubeAngle(s, w, at);
    return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < z + 4 && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < z + 4;
  }
  if (s.t === 2) return d < z * 0.45 + 4;
  return d < z + 4 && d > ringInner(s, w, at) - 4;
}

export const poolR = (pl, w) => pl.r * (0.45 + 0.55 * (0.5 + 0.5 * Math.cos((w - pl.phase) * 0.05)));

// ---- the world, built once in the Java map's own numbers ----

const SHARDS = [[2900, 1200, 30], [1600, 380, 40], [420, 1200, 60], [3030, 2000, 95]];
const underShip = (x, y, m = 0) => x < 5200 + m && y > 2420 - m && y < 4450 + m;

function canonical() {
  const walls = [], items = [], houses = [], monos = [], pools = [], flora = [], shapes = [], moths = [], hoppers = [], blooms = [], grazers = [], cats = [], relics = [], bseed = [];
  const wall = (x0, y0, x1, y1, w0 = 0, w1 = 100, door = -1) => walls.push([x0, y0, x1, y1, w0, w1, door]);
  const box = (x0, y0, x1, y1) => { wall(x0, y0, x1, y0 + 24); wall(x0, y1 - 24, x1, y1); };
  const CUBE = [1600, 1200], SQ = [1440, 2080], SHRINE = [12600, 9000], TEMPLE = [9000, 6000], PHANT = [6000, 8600];
  const PLATES = [[1450, 860, 40, 30, 45, 0], [960, 1010, 40, 10, 25, 1], [960, 1390, 40, 70, 85, 1]];

  // EAST: the phase walls
  box(2400, 900, 3080, 1500); wall(3056, 900, 3080, 1500);
  wall(2400, 900, 2424, 1140); wall(2400, 1260, 2424, 1500);
  wall(2400, 1140, 2424, 1260, 0, 60);
  wall(2700, 924, 2724, 1476, 55, 100);
  // NORTH: the plate (its front wall has the door in the middle)
  wall(1250, 150, 1950, 174); wall(1250, 150, 1274, 700); wall(1926, 150, 1950, 700);
  wall(1250, 676, 1540, 700); wall(1660, 676, 1950, 700); wall(1540, 676, 1660, 700, 0, 100, 0);
  // WEST: the two plates
  box(120, 900, 800, 1500); wall(120, 900, 144, 1500);
  wall(776, 900, 800, 1140); wall(776, 1260, 800, 1500); wall(776, 1140, 800, 1260, 0, 100, 1);
  // SOUTH: the W-maze
  box(2200, 1700, 3100, 2300); wall(3076, 1700, 3100, 2300);
  wall(2200, 1700, 2224, 1940); wall(2200, 2060, 2224, 2300);
  wall(2400, 1724, 2424, 2276, 0, 40);
  wall(2600, 1724, 2624, 2276, 50, 100);
  wall(2800, 1724, 2824, 2276, 0, 20); wall(2800, 1724, 2824, 2276, 60, 100);
  wall(2950, 1724, 2974, 2276, 0, 88);
  // the cubes and the shards
  items.push([0, 1760, 870, 75, -1], [0, 1120, 1120, 50, -1], [0, 1120, 1300, 50, -1]);
  SHARDS.forEach(([x, y, w], k) => items.push([1, x, y, w, k]));

  const nearHouse = (x, y) => houses.some(h => x > h[0] - 300 && x < h[0] + h[2] + 300 && y > h[1] - 300 && y < h[1] + h[3] + 300);

  // hyperhouses, the Sliced Temple, monoliths and the fliers
  let r = new JavaRandom(321);
  for (let k = 0; k < HOUSES; k++) {
    let x, y, t = 0;
    const w = 260 + r.nextInt(160), h = 200 + r.nextInt(120);
    do {
      x = 600 + r.nextDouble() * (W0 - 1400);
      y = 600 + r.nextDouble() * (MH - 1400);
    } while ((Math.hypot(x - CPAD[0], y - CPAD[1]) < 1800 || Math.hypot(x - TEMPLE[0], y - TEMPLE[1]) < 1000 || Math.hypot(x + w / 2 - SHRINE[0], y + h / 2 - SHRINE[1]) < ARENA_R + 500
      || (x < 3400 && y < 2600) || underShip(x, y, 500) || nearHouse(x, y)) && ++t < 300);
    const pw = 10 + r.nextInt(70);
    houses.push([x, y, w, h, pw]);
    wall(x, y, x + w, y + 20);
    wall(x, y, x + 20, y + h); wall(x + w - 20, y, x + w, y + h);
    wall(x, y + h - 20, x + w / 2 - 50, y + h); wall(x + w / 2 + 50, y + h - 20, x + w, y + h);
    wall(x + w / 2 - 50, y + h - 20, x + w / 2 + 50, y + h, pw - 8, pw + 8);
    wall(x + 20, y + h / 2 - 10, x + w * 0.6, y + h / 2 + 10, Math.max(0, pw - 40), Math.min(100, pw + 40));
  }
  {
    const [tx, ty] = TEMPLE, R = TEMPLE_R;
    const bands = [[10, 20], [35, 45], [60, 70], [85, 95]];
    wall(tx - R, ty - R, tx - 60, ty - R + 24); wall(tx + 60, ty - R, tx + R, ty - R + 24);
    wall(tx - R, ty + R - 24, tx - 60, ty + R); wall(tx + 60, ty + R - 24, tx + R, ty + R);
    wall(tx - R, ty - R, tx - R + 24, ty - 60); wall(tx - R, ty + 60, tx - R + 24, ty + R);
    wall(tx + R - 24, ty - R, tx + R, ty - 60); wall(tx + R - 24, ty + 60, tx + R, ty + R);
    const gaps = [[tx - 60, ty - R, tx + 60, ty - R + 24], [tx + R - 24, ty - 60, tx + R, ty + 60], [tx - 60, ty + R - 24, tx + 60, ty + R], [tx - R, ty - 60, tx - R + 24, ty + 60]];
    gaps.forEach((g, k) => { wall(g[0], g[1], g[2], g[3], 0, bands[k][0]); wall(g[0], g[1], g[2], g[3], bands[k][1], 100); });
    wall(tx - 160, ty - 160, tx + 160, ty - 136); wall(tx - 160, ty + 136, tx + 160, ty + 160);
    wall(tx - 160, ty - 160, tx - 136, ty + 160); wall(tx + 136, ty - 160, tx + 160, ty - 40); wall(tx + 136, ty + 40, tx + 160, ty + 160);
    wall(tx + 136, ty - 40, tx + 160, ty + 40, 0, 100, 2);
  }
  for (let k = 0; k < 90; k++) {
    const x = 500 + r.nextDouble() * (W0 - 1000), y = 500 + r.nextDouble() * (MH - 1000);
    if (Math.hypot(x - CPAD[0], y - CPAD[1]) < 700 || Math.hypot(x - TEMPLE[0], y - TEMPLE[1]) < 700 || Math.hypot(x - SHRINE[0], y - SHRINE[1]) < ARENA_R + 200
      || (x < 3400 && y < 2600) || underShip(x, y, 100) || nearHouse(x, y)) continue;
    monos.push([r.nextInt(4), x, y, 40 + r.nextInt(50)]);
  }
  for (let k = 0; k < MOTHS; k++) {
    const a = r.nextDouble() * 6.28, d = 1500 + r.nextDouble() * 6000;
    moths.push([clamp(CPAD[0] + 3000 + Math.cos(a) * d, 300, W0 - 300), clamp(CPAD[1] + 2000 + Math.sin(a) * d * 0.7, 300, MH - 300), r.nextDouble() * 100, r.nextDouble() * 6]);
  }
  for (let k = 0; k < HOPPERS; k++) {
    hoppers.push([1000 + r.nextDouble() * (W0 - 2000), 1000 + r.nextDouble() * (MH - 2000), r.nextDouble() * 100]);
    r.nextInt(200);
  }

  const biomeAt = (x, y) => biomeIn(bseed, x, y);
  const monoHit = (x, y) => monos.some(m => Math.hypot(x - m[1], (y - m[2]) * 1.4) < m[3] * 0.7);
  const wallHit = (x, y, w) => walls.some(l => w >= l[4] && w <= l[5] && x > l[0] - 4 && x < l[2] + 4 && y > l[1] - 4 && y < l[3] + 10);
  const clearSpot = (x, y, m) => {
    if (Math.hypot(x - SHRINE[0], y - SHRINE[1]) < ARENA_R + 80 + m || underShip(x, y, m)) return false;
    if (Math.hypot(x - TEMPLE[0], y - TEMPLE[1]) < TEMPLE_R + 200 + m || nearHouse(x, y) || Math.hypot(x - PHANT[0], y - PHANT[1]) < 500 + m) return false;
    if (monos.some(o => Math.hypot(x - o[1], y - o[2]) < o[3] + 60 + m)) return false;
    const keep = [[2400, 900, 3080, 1500], [1250, 150, 1950, 700], [120, 900, 800, 1500], [2200, 1700, 3100, 2300]];
    if (keep.some(k => x > k[0] - m && x < k[2] + m && y > k[1] - m && y < k[3] + m)) return false;
    if (Math.hypot(x - CUBE[0], y - CUBE[1]) < 260 + m || Math.hypot(x - CPAD[0], y - CPAD[1]) < 220 + m || Math.hypot(x - SQ[0], y - SQ[1]) < 100 + m) return false;
    if (PLATES.some(p => Math.hypot(x - p[0], y - p[1]) < 90 + m) || items.some(it => Math.hypot(x - it[1], y - it[2]) < 60 + m)) return false;
    if (Math.abs(y - CUBE[1]) < 70 + m * 0.3 && x > 760 && x < 2440) return false; // a clear road east and west
    return !(Math.abs(x - CUBE[0]) < 70 + m * 0.3 && y > 680); // and north and south
  };

  // biomes, blooms and grazers, flora, riftcats
  r = new JavaRandom(77);
  const order = [3, 1, 2, 0, 4, 5, 6, 7, 2, 0, 5, 3, 1, 6, 7, 4];
  for (let k = 0; k < 16; k++) {
    const x = k === 0 ? 1600 : 600 + r.nextDouble() * (W0 - 1200), y = k === 0 ? 1800 : 600 + r.nextDouble() * (MH - 1200);
    bseed.push([x, y, order[k]]);
  }
  for (let k = 0; k < 1600; k++) {
    let x, y, t = 0;
    do {
      x = 200 + r.nextDouble() * (W0 - 400);
      y = 200 + r.nextDouble() * (MH - 400);
    } while ((wallHit(x, y, 50) || monoHit(x, y) || nearHouse(x, y)) && ++t < 40);
    blooms.push([x, y]);
  }
  for (let k = 0; k < 56; k++) {
    const b = blooms[r.nextInt(blooms.length)];
    grazers.push([b[0] + 40, b[1], r.nextDouble() * 100]);
  }
  const grows = [[6, 1, 2, 1], [4, 1, 3, 1], [0, 1, 1, 2], [0, 3, 1, 6], [5, 1, 2, 3], [6, 6, 1, 0], [3, 3, 1, 4], [4, 0, 1, 5]];
  for (let k = 0; k < 120; k++) {
    const x = 800 + r.nextDouble() * (W0 - 1600), y = 800 + r.nextDouble() * (MH - 1600);
    if (wallHit(x, y, 50) || monoHit(x, y) || nearHouse(x, y) || underShip(x, y, 150) || Math.hypot(x - SHRINE[0], y - SHRINE[1]) < ARENA_R + 300
      || Math.hypot(x - TEMPLE[0], y - TEMPLE[1]) < TEMPLE_R + 300 || (x < 3400 && y < 2600)) continue;
    pools.push([x, y, 50 + r.nextInt(70)]);
  }
  for (let placed = 0, tries = 0; placed < 16000 && tries++ < 80000;) {
    const x = 150 + r.nextDouble() * (W0 - 300), y = 150 + r.nextDouble() * (MH - 300);
    const b = biomeAt(x, y);
    let kind = grows[b][r.nextInt(4)];
    if (pools.some(p => Math.abs(x - p[0]) < p[2] + 60 && Math.abs(y - p[1]) < p[2] + 60)) {
      if (pools.some(p => Math.hypot(x - p[0], (y - p[1]) * 1.4) < p[2])) continue;
      kind = 5;
    }
    const m = kind === 0 ? 60 : kind === 4 ? 50 : 20;
    if (!clearSpot(x, y, m) || nearHouse(x, y) || Math.hypot(x - SHRINE[0], y - SHRINE[1]) < ARENA_R + 60) continue;
    const size = kind === 0 ? 30 + r.nextInt(30) : kind === 4 ? 16 + r.nextInt(28) : 8 + r.nextInt(12);
    flora.push([kind, x, y, size, r.nextInt(1 << 16)]);
    placed++;
  }
  for (let k = 0; k < 600; k++) r.nextInt(2); // (the veilbirds are drawn from the clock, on each screen)
  for (let k = 0; k < 12; k++) {
    let x = 1500 + r.nextDouble() * (W0 - 3000);
    const y = 1500 + r.nextDouble() * (MH - 3000);
    if (Math.hypot(x - CPAD[0], y - CPAD[1]) < 1500) x += 3000;
    cats.push([x, y, r.nextDouble() * 100]);
  }

  r = new JavaRandom(77);
  for (let k = 0; k < RELICS; k++) {
    let x, y, t = 0;
    do {
      x = 300 + r.nextDouble() * (W0 - 600);
      y = 300 + r.nextDouble() * (MH - 600);
    } while ((Math.hypot(x - CPAD[0], y - CPAD[1]) < 1500 || !clearSpot(x, y, 40)) && ++t < 200);
    relics.push([x, y, 5 + r.nextDouble() * 90]);
  }

  // the open shapes: balls, cubes, pyramids and rings, each only there for part of the scale
  r = new JavaRandom(41);
  const grid = new Map();
  for (let tries = 0; shapes.length < 6000 && tries++ < 200000;) {
    const x = 120 + r.nextDouble() * (W0 - 240), y = 120 + r.nextDouble() * (MH - 240);
    const size = 14 + r.nextDouble() * r.nextDouble() * 70;
    if (!clearSpot(x, y, size + 50)) continue;
    const bx = Math.floor(x / BK), by = Math.floor(y / BK);
    let near = false;
    for (let j = by - 1; j <= by + 1 && !near; j++) {
      for (let i = bx - 1; i <= bx + 1; i++) if (grid.get(j * 1000 + i)?.some(s => Math.hypot(s.x - x, s.y - y) < s.size + size + 30)) near = true;
    }
    if (near) continue;
    const drift = size < 28 && r.nextInt(3) === 0;
    const w = r.nextDouble() * 100;
    const t = r.nextInt(4), reach = 8 + r.nextDouble() * 18, spin = r.nextDouble() * 6;
    const s = { t, x, y, base: w, reach, size, solid: size > 28, spin, drift: drift ? 15 + r.nextDouble() * 35 : 0 };
    shapes.push(s);
    const key = by * 1000 + bx;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(s);
  }
  return { walls, items, houses, monos, pools, flora, shapes, moths, hoppers, blooms, grazers, cats, relics, bseed, CUBE, SQ, SHRINE, TEMPLE, PHANT, PLATES };
}

/** Which biome a place (in the Java map's numbers) is in; the borders wobble. */
function biomeIn(bseed, x, y) {
  const wx = x + Math.sin(y * 0.0021) * 340 + Math.sin(y * 0.0093 + 1) * 90, wy = y + Math.sin(x * 0.0017) * 340 + Math.sin(x * 0.0081 + 2) * 90;
  let best = 0, bd = Infinity;
  for (const b of bseed) {
    const d = (wx - b[0]) ** 2 + (wy - b[1]) ** 2;
    if (d < bd) { bd = d; best = b[2]; }
  }
  return best;
}

let base = null;
const made = [];
/** The fixed things, shifted onto this map and mirrored when the ship faces the other way. */
export function geo(flip) {
  const have = made[flip ? 1 : 0];
  if (have) return have;
  const c = (base ??= canonical());
  const X = x => x + SX, Y = y => (flip ? MH - y : y);
  const at = ([x, y]) => [X(x), Y(y)];
  const point = p => [X(p[0]), Y(p[1]), ...p.slice(2)];
  const bucket = (list, xy, size) => {
    const cells = new Array(BW * BH);
    for (const o of list) {
      const [x, y] = xy(o);
      (cells[Math.floor(y / size) * BW + Math.floor(x / size)] ??= []).push(o);
    }
    return cells;
  };
  const shapes = c.shapes.map(s => ({ ...s, x: X(s.x), y: Y(s.y) }));
  const flora = c.flora.map(f => [f[0], X(f[1]), Y(f[2]), f[3], f[4]]);
  return made[flip ? 1 : 0] = {
    flip,
    X, Y,
    walls: c.walls.map(l => [X(l[0]), flip ? MH - l[3] : l[1], X(l[2]), flip ? MH - l[1] : l[3], l[4], l[5], l[6]]),
    items: c.items.map(i => [i[0], X(i[1]), Y(i[2]), i[3], i[4]]),
    houses: c.houses.map(([x, y, w, h, pw]) => [X(x), flip ? MH - y - h : y, w, h, pw]),
    chests: c.houses.map(([x, y, w, h]) => [X(x + w * 0.7), flip ? MH - y - h * 0.7 : y + h * 0.3]),
    monos: c.monos.map(m => [m[0], X(m[1]), Y(m[2]), m[3]]),
    pools: c.pools.map(([x, y, rad]) => ({ x: X(x), y: Y(y), r: rad, phase: x % 100 })),
    shapes: bucket(shapes, s => [s.x, s.y], BK),
    flora: bucket(flora, f => [f[1], f[2]], FB),
    moths: c.moths.map(point),
    hoppers: c.hoppers.map(point),
    blooms: c.blooms.map(point),
    grazers: c.grazers.map(point),
    cats: c.cats.map(point),
    relics: c.relics.map(point),
    shards: SHARDS.map(point),
    sockets: [[1710, 1200], [1600, 1090], [1490, 1200], [1600, 1310]].map(at),
    plates: c.PLATES.map(point),
    cube: at(c.CUBE), sq: at(c.SQ), shrine: at(c.SHRINE), temple: at(c.TEMPLE), phant: at(c.PHANT),
    maze: at([2250, 2000]),
    biome: (x, y) => biomeIn(c.bseed, x - SX, flip ? MH - y : y),
  };
}

export const bucketsIn = (cells, size, x0, y0, x1, y1) => {
  const out = [];
  for (let by = Math.max(0, Math.floor(y0 / size)); by <= Math.min(BH - 1, Math.floor(y1 / size)); by++) {
    for (let bx = Math.max(0, Math.floor(x0 / size)); bx <= Math.min(BW - 1, Math.floor(x1 / size)); bx++) {
      const list = cells[by * BW + bx];
      if (list) for (const o of list) out.push(o);
    }
  }
  return out;
};

// ---- things that move on their own, from the clock ----

/** One body of the Great Fold: x, y, its W, how far along W it reaches, its size. */
export function foldSeg(G, i, tick) {
  const phA = tick * 0.004, hx = G.phant[0] + Math.cos(phA) * 420, hy = G.phant[1] + Math.sin(phA * 1.3) * 260;
  const a = phA * 2 + i * 0.32;
  return [hx + Math.cos(a) * i * 26, hy + Math.sin(a * 1.4) * i * 12, 4 + i * 7 + Math.sin(phA * 3 + i) * 3, 6, 40 - i * 1.6];
}
/** The three W-wisps of the maze: x, y, W. */
export function wisp(G, k, tick) {
  const [x, y, p0] = [[2500, 1800, 0], [2700, 2150, 2], [2880, 1900, 4]][k], p = p0 + tick * 0.012;
  return [G.X(x + Math.sin(p * 1.3) * 60), G.Y(clamp(y + Math.sin(p * 0.9 + 1) * 200, 1760, 2240)), 50 + Math.sin(p * 0.7) * 50];
}

// ---- what is solid ----

export const doorShut = (ws, l) => l[6] >= 0 && !ws.doorOpen[l[6]];

function solidAt(ws, x, y, w, tick) {
  if (x < 60 || y < 60 || x > MW - 60 || y > MH - 60) return true;
  const G = geo(ws.flip);
  for (const l of G.walls) {
    const there = l[6] >= 0 ? doorShut(ws, l) : w >= l[4] && w <= l[5];
    if (there && x > l[0] - 4 && x < l[2] + 4 && y > l[1] - 4 && y < l[3] + 10) return true;
  }
  const bx = Math.floor(x / BK), by = Math.floor(y / BK);
  for (let j = by - 1; j <= by + 1; j++) {
    for (let i = bx - 1; i <= bx + 1; i++) {
      if (i < 0 || j < 0 || i >= BW || j >= BH) continue;
      const shapes = G.shapes[j * BW + i];
      if (shapes) for (const s of shapes) if (Math.abs(x - s.x) < s.size * 2 && Math.abs(y - s.y) < s.size * 2 && shapeHits(s, x, y, w, tick)) return true;
      const flora = G.flora[j * BW + i];
      if (flora) {
        for (const f of flora) {
          if (f[0] === 0 && Math.abs(x - f[1]) < 10 && Math.abs(y - f[2]) < 8) return true;
          if (f[0] === 4 && Math.abs(x - f[1]) < f[3] * 0.9 && Math.abs(y - f[2]) < f[3] * 0.5) return true;
        }
      }
    }
  }
  for (const p of G.pools) if (Math.abs(x - p.x) < p.r && Math.hypot(x - p.x, (y - p.y) * 1.4) < poolR(p, w) - 6) return true;
  if (Math.hypot(x - G.cube[0], (y - G.cube[1]) * 1.3) < 66) return true;
  for (const m of G.monos) if (Math.abs(x - m[1]) < m[3] && Math.abs(y - m[2]) < m[3] && Math.hypot(x - m[1], (y - m[2]) * 1.4) < m[3] * 0.7) return true;
  for (let i = 0; i < FOLD; i++) {
    const f = foldSeg(G, i, tick), fr = frac(w - f[2], f[3]);
    if (fr > 0.3 && Math.hypot(x - f[0], y - f[1]) < f[4] * fr * 0.8) return true;
  }
  return Math.hypot(x - G.temple[0], (y - G.temple[1]) * 1.5) < 30;
}

const solid = (ws, x, y, player) => solidAt(ws, x, y, player?.w ?? 50, ws.now);

// ---- state ----

function create(state) {
  const flip = !farSideUp(airlockRoom(state.aboard.layout));
  const G = geo(flip);
  const round = list => list.map(p => p.map(tenth));
  return {
    flip, now: state.tick, learned: false, done: false, talkStep: -1,
    socketed: [false, false, false, false], doorOpen: [false, false, false], pressed: [false, false, false],
    items: G.items.map(([t, x, y, w, s]) => ({ t, x, y, w, s, by: 0 })),
    moths: round(G.moths.map(m => [m[0], m[1], m[2], m[3], 0])), mothsCaught: 0,
    hoppers: round(G.hoppers.map(h => [h[0], h[1], h[2], 0, 0])),
    grazers: round(G.grazers.map(z => [z[0], z[1], z[2], 0, -1, 200])), cats: round(G.cats.map(c => [c[0], c[1], c[2], 0, -1, 0])),
    eaten: {}, grazersSaved: 0,
    chests: new Array(HOUSES).fill(false), relics: new Array(RELICS).fill(false),
    fed: 0, fruit: 0, templeKey: false, altarLit: false, hasTess: false, wardenBeaten: false, boss: null,
  };
}

// ---- the ecosystem ----

/** Moves a creature unless something solid at its W is in the way. */
function move(state, ws, a, dx, dy) {
  const nx = clamp(a[0] + dx, 80, MW - 80), ny = clamp(a[1] + dy, 80, MH - 80);
  if (!solidAt(ws, nx, a[1], a[2], state.tick)) a[0] = tenth(nx);
  if (!solidAt(ws, a[0], ny, a[2], state.tick)) a[1] = tenth(ny);
}
const nearestOf = (players, x, y) => {
  let p = null, d = Infinity;
  for (const o of players) {
    const to = Math.hypot(o.x - x, o.y - y);
    if (to < d) { d = to; p = o; }
  }
  return [p, d];
};

function ecosystem(state, ws, out) {
  const G = geo(ws.flip), tick = state.tick;
  if (tick % 50 === 0) for (const k of Object.keys(ws.eaten)) if (ws.eaten[k] <= tick) delete ws.eaten[k];
  ws.grazers.forEach((z, i) => {
    if (z[3] > 0) {
      if (--z[3] === 0) {
        const b = G.blooms[Math.floor(nextRandom(state) * G.blooms.length)];
        Object.assign(z, [tenth(b[0] + 30), tenth(b[1]), z[2], 0, -1, 200]);
      }
      return;
    }
    // only the ones somebody could see are alive enough to move
    if (nearestOf(out, z[0], z[1])[1] > 2000) return;
    let fx = 0, fy = 0, fear = false;
    for (const c of ws.cats) {
      const d = Math.hypot(z[0] - c[0], z[1] - c[1]);
      if (d < 320 && d > 0 && c[3] <= 0) { fx += (z[0] - c[0]) / d; fy += (z[1] - c[1]) / d; fear = true; }
    }
    if (fear) {
      const n = Math.max(0.01, Math.hypot(fx, fy)), speed = z[5] > 0 ? 2.4 : 1.3;
      z[5] = Math.max(0, z[5] - 1);
      move(state, ws, z, fx / n * speed, fy / n * speed);
      z[4] = -1;
      return;
    }
    z[5] = Math.min(200, z[5] + 0.5);
    if (z[4] < 0 || ws.eaten[z[4]]) {
      if ((tick + i) % 30 === 0) {
        let bd = 500;
        z[4] = -1;
        G.blooms.forEach((b, k) => {
          const d = Math.abs(b[0] - z[0]) + Math.abs(b[1] - z[1]);
          if (d < bd && !ws.eaten[k]) { bd = d; z[4] = k; }
        });
      } else move(state, ws, z, Math.cos(tick * 0.01 + i) * 0.4, Math.sin(tick * 0.013 + i * 2) * 0.4);
    } else {
      const b = G.blooms[z[4]], d = Math.hypot(b[0] - z[0], b[1] - z[1]);
      if (d < 14) {
        ws.eaten[z[4]] = tick + 1800 + Math.floor(nextRandom(state) * 1200);
        z[4] = -1;
      } else move(state, ws, z, (b[0] - z[0]) / d * 0.8, (b[1] - z[1]) / d * 0.8);
    }
    z[2] = tenth((z[2] + Math.sin(tick * 0.004 + i) * 0.05 + 100) % 100);
  });
  ws.cats.forEach((c, i) => {
    const [p, pd] = nearestOf(out, c[0], c[1]);
    if (!p || pd > 2200) return;
    if (pd < 130 && c[5] <= 0) { // you scare them off: walk up to one that's hunting and it bolts
      c[5] = 240;
      c[3] = 600;
      if (c[4] >= 0) say(p, `THE RIFTCAT BOLTS! YOU SAVED A GRAZER (${++ws.grazersSaved})`);
      c[4] = -1;
    }
    if (c[5] > 0) { c[5]--; move(state, ws, c, (c[0] - p.x) / Math.max(1, pd) * 3.2, (c[1] - p.y) / Math.max(1, pd) * 3.2); return; }
    if (c[3] > 0) { c[3]--; move(state, ws, c, Math.cos(tick * 0.006 + i * 3) * 0.5, Math.sin(tick * 0.008 + i) * 0.5); return; }
    if (c[4] < 0 || ws.grazers[c[4]][3] > 0) {
      c[4] = -1;
      if ((tick + i) % 40 === 0) {
        let bd = 750;
        ws.grazers.forEach((z, k) => {
          if (z[3] > 0) return;
          const d = Math.hypot(z[0] - c[0], z[1] - c[1]);
          if (d < bd) { bd = d; c[4] = k; }
        });
      } else move(state, ws, c, Math.cos(tick * 0.005 + i) * 0.7, Math.sin(tick * 0.007 + i * 2) * 0.7);
    } else {
      const z = ws.grazers[c[4]], d = Math.hypot(z[0] - c[0], z[1] - c[1]);
      move(state, ws, c, (z[0] - c[0]) / Math.max(1, d) * 2, (z[1] - c[1]) / Math.max(1, d) * 2);
      c[2] = tenth(c[2] + clamp(z[2] - c[2], -0.4, 0.4));
      if (d < 16) { z[3] = 1500; c[3] = 1200; c[4] = -1; }
      if (d > 1100) c[4] = -1;
    }
  });
}

/** Whether (dx, dy) from the mark is on one of the crossing lines: straight ones, and slanting too once it is furious. */
export const crossed = (dx, dy, phase) => Math.abs(dx) < CROSS_W || Math.abs(dy) < CROSS_W || (phase >= 3 && (Math.abs(dx - dy) < CROSS_W || Math.abs(dx + dy) < CROSS_W));

/** Where wildlife may make its home: away from the rocket's pad and the shrine's arena. */
const wild = G => (x, y) => Math.hypot(x - G.shrine[0], y - G.shrine[1]) > ARENA_R + 400 && Math.hypot(x - PAD.x, y - (G.flip ? PAD.down : PAD.y)) > 700;

// ---- the Tesseract Warden ----

export { summon as wardenSummon }; // hovermode calls it up too
export const WARDEN_HP = 10, SAFE_R = 90, CROSS_W = 34;
export const ARM_W = 24, GAP_W = 10; // half a spinning blade; half the hole in a wall, along W
export const armsOf = b => Array.from({ length: wardenPhase(b) + 1 }, (_, k) => b.angle + k * Math.PI * 2 / (wardenPhase(b) + 1));
/** How angry it is: 1, then 2, then 3. */
export const wardenPhase = b => (b.hp > 7 ? 1 : b.hp > 4 ? 2 : 3);
function summon(state, ws, player) {
  const [x, y] = geo(ws.flip).shrine;
  ws.boss = { x, y: y - 260, w: player.w, wTo: player.w, hp: WARDEN_HP, state: 0, t: 0, stabs: [], lings: [], turn: 0, atk: 'stab', r: 0 };
  for (const p of Object.values(state.players)) Object.assign(p, { wardenHp: 5, hurtT: 0 });
  tell(player, 'The Hollow Tesseract turns inside out. Out climbs THE TESSERACT WARDEN.',
    'When it stops, get close, match its W (red mark on the scale) and press E. Red things hurt: step out of them, or slide to another W (SHIFT is faster).',
    'Green means safe: the green circle, and the green gap on the scale when walls come.');
}

function hurt(state, ws, player, fromX, fromY) {
  if (player.hurtT > 0 || !ws.boss || (player.hover?.on || player.untouched)) return;
  player.wardenHp = (player.wardenHp ?? 5) - 1;
  player.hurtT = 60;
  player.zapped = (player.zapped ?? 0) + 1;
  const G = geo(ws.flip), [sx, sy] = G.shrine;
  const d = Math.max(1, Math.hypot(player.x - fromX, player.y - fromY));
  const nx = player.x + (player.x - fromX) / d * 70, ny = player.y + (player.y - fromY) / d * 70;
  if (Math.hypot(nx - sx, ny - sy) < ARENA_R && !solidAt(ws, nx, ny, player.w, state.tick)) Object.assign(player, { x: nx, y: ny });
  if (player.wardenHp <= 0) {
    Object.assign(player, { x: sx, y: sy + ARENA_R + 200, wardenHp: 5 });
    say(player, 'THE WARDEN THROWS YOU OUT OF ITS SLICE. E AT THE SHRINE TO TRY AGAIN');
  }
}

function warden(state, ws, out) {
  const b = ws.boss;
  if (!b) return;
  const G = geo(ws.flip), [sx, sy] = G.shrine;
  const inside = out.filter(p => Math.hypot(p.x - sx, p.y - sy) <= ARENA_R + 160);
  if (inside.length === 0) {
    ws.boss = null;
    for (const p of out) say(p, 'THE WARDEN FOLDS AWAY (E AT THE SHRINE TO TRY AGAIN)');
    return;
  }
  const [p, d] = nearestOf(inside, b.x, b.y);
  const phase = wardenPhase(b);
  const random = () => nextRandom(state);
  b.t++;
  if (b.state === 0) { // stalking: it walks at you, and drifts along W after you
    if (d > 150) {
      const speed = 1.1 + phase * 0.55;
      b.x += (p.x - b.x) / d * speed;
      b.y += (p.y - b.y) / d * speed;
    }
    b.w += clamp(p.w - b.w, -0.2 * phase, 0.2 * phase);
    if (b.t > 100 - phase * 22) {
      const moves = [['stab', 'cross', 'stab', 'spin'], ['stab', 'wall', 'ring', 'spin', 'cross'], ['stab', 'wall', 'sweep', 'spin', 'ring', 'cross']][phase - 1];
      Object.assign(b, { state: 1, t: 0, stabs: [], walls: [], hold: 0, r: 0, atk: moves[(b.turn = (b.turn ?? 0) + 1) % moves.length] });
      b.mark = [tenth(p.x), tenth(p.y), tenth(p.w)];
      if (b.atk === 'spin') { // you start between two of its blades
        b.dir = random() < 0.5 ? -1 : 1;
        b.angle = Math.atan2(p.y - b.y, p.x - b.x) + Math.PI / (phase + 1);
        for (const o of inside) say(o, 'SPINNING BLADES: GET TO ANOTHER W, OR RUN WITH THEM');
      } else if (b.atk === 'wall') { // one after another, each with a hole at its own W
        let gap = p.w;
        for (let k = 0; k <= phase; k++) {
          gap = gap > 55 ? gap - 22 - random() * 22 : gap < 45 ? gap + 22 + random() * 22 : gap + (random() < 0.5 ? -30 : 30);
          b.walls.push({ x: sx - ARENA_R - k * 520, gap: tenth(clamp(gap, 8, 92)) });
        }
        for (const o of inside) say(o, 'WALLS: PUT YOUR W IN THE GREEN GAP BEFORE EACH ONE REACHES YOU');
      } else if (b.atk === 'stab') {
        for (let k = 0; k < phase + 1; k++) {
          const a = random() * Math.PI * 2, r = k === 0 ? 0 : 90 + random() * 110;
          b.stabs.push([tenth(p.x + Math.cos(a) * r), tenth(p.y + Math.sin(a) * r), tenth(k === 0 ? p.w : clamp(p.w + (random() - 0.5) * 30, 0, 100))]);
        }
      } else if (b.atk === 'sweep') { // one place to stand, near enough to reach
        const a = random() * Math.PI * 2, x = clamp(p.x + Math.cos(a) * 220, sx - ARENA_R + 110, sx + ARENA_R - 110);
        b.mark = [tenth(x), tenth(clamp(p.y + Math.sin(a) * 220, sy - ARENA_R + 110, sy + ARENA_R - 110)), b.mark[2]];
        for (const o of inside) say(o, 'THE WHOLE SLICE IS CLOSING: GET TO THE GREEN CIRCLE');
      }
    }
  } else if (b.state === 1) { // winding up: what is coming is marked on the floor
    const wait = { stab: 62 - phase * 8, cross: 66 - phase * 6, ring: 48, sweep: 140 - phase * 10, spin: 55, wall: 60 }[b.atk ?? 'stab'];
    if (b.t > wait) {
      const [mx, my, mw] = b.mark ?? [b.x, b.y, b.w];
      if (b.atk === 'spin') Object.assign(b, { state: 5, t: 0 });
      else if (b.atk === 'wall') Object.assign(b, { state: 6, t: 0 });
      else if (b.atk === 'cross') {
        for (const o of inside) if (crossed(o.x - mx, o.y - my, phase) && Math.abs(o.w - mw) < 11) hurt(state, ws, o, mx, my - 10);
        Object.assign(b, { state: 2, t: 0, w: mw, flash: state.tick });
      } else if (b.atk === 'ring') {
        Object.assign(b, { state: 4, t: 0, r: 0, w: mw, from: [b.x, b.y] });
      } else if (b.atk === 'sweep') {
        for (const o of inside) if (Math.hypot(o.x - mx, o.y - my) > SAFE_R) hurt(state, ws, o, mx, my);
        Object.assign(b, { state: 2, t: 0, flash: state.tick });
      } else {
        for (const o of inside) {
          for (const [x, y, w] of b.stabs) if (Math.hypot(o.x - x, o.y - y) < 70 && Math.abs(o.w - w) < 10) hurt(state, ws, o, x, y - 10);
        }
        const [x, y, w] = b.stabs[0];
        Object.assign(b, { x, y: y - 40, w, state: 2, t: 0, flash: state.tick });
      }
    }
  } else if (b.state === 5) { // the pinwheel
    b.angle += b.dir * (0.008 + phase * 0.0025);
    for (const o of inside) {
      const dx = o.x - b.x, dy = o.y - b.y, far = Math.hypot(dx, dy);
      if (far > 40 && Math.abs(o.w - b.w) < 11 && armsOf(b).some(a => Math.cos(a) * dx + Math.sin(a) * dy > 0 && Math.abs(Math.sin(a) * dx - Math.cos(a) * dy) < ARM_W)) hurt(state, ws, o, b.x, b.y);
    }
    if (b.t > 170 + phase * 30) Object.assign(b, { state: 2, t: 0, hold: 130 });
  } else if (b.state === 6) { // the walls going over
    const speed = 6 + phase;
    for (const wall of b.walls) {
      wall.x += speed;
      for (const o of inside) if (Math.abs(wall.x - o.x) <= speed / 2 + 4 && Math.abs(o.w - wall.gap) > GAP_W) hurt(state, ws, o, wall.x - 100, o.y);
    }
    b.walls = b.walls.filter(wall => wall.x < sx + ARENA_R);
    if (!b.walls.length) Object.assign(b, { state: 2, t: 0, hold: 130 });
  } else if (b.state === 4) { // the ring spreading out
    const was = b.r, [fx, fy] = b.from;
    b.r += 5 + phase;
    for (const o of inside) {
      const far = Math.hypot(o.x - fx, o.y - fy);
      if (far >= was && far < b.r && Math.abs(o.w - b.w) < 13) hurt(state, ws, o, fx, fy);
    }
    if (b.r > ARENA_R) Object.assign(b, { state: 2, t: 0, r: 0 });  } else if (b.state === 2) { // stuck: its legs are in the ground and its core is open
    if (b.t > (b.hold || 90 - phase * 12)) {
      Object.assign(b, { state: 3, t: 0, wTo: clamp(b.w + (random() - 0.5) * 50, 0, 100) });
    }
  } else { // folding away along W
    b.w += (b.wTo - b.w) * 0.08;
    if (b.t > 45) Object.assign(b, { state: 0, t: 0 });
  }
  b.x = tenth(clamp(b.x, sx - ARENA_R + 60, sx + ARENA_R - 60));
  b.y = tenth(clamp(b.y, sy - ARENA_R + 60, sy + ARENA_R - 60));
  b.w = tenth(b.w);
  // its little ones creep after you, and bite when they're in your slice
  for (let i = b.lings.length - 1; i >= 0; i--) {
    const l = b.lings[i], [o, od] = nearestOf(inside, l[0], l[1]), ld = Math.max(1, od);
    l[0] = tenth(l[0] + (o.x - l[0]) / ld * 1.7);
    l[1] = tenth(l[1] + (o.y - l[1]) / ld * 1.7);
    l[2] = tenth(l[2] + clamp(o.w - l[2], -0.12, 0.12));
    if (ld < 22 && Math.abs(o.w - l[2]) < 6) { b.lings.splice(i, 1); hurt(state, ws, o, l[0], l[1]); continue; }
    if (--l[3] <= 0) b.lings.splice(i, 1);
  }
}

function strike(state, ws, player) {
  const b = ws.boss, [sx, sy] = geo(ws.flip).shrine;
  const phase = wardenPhase(b);
  b.hp--;
  b.hit = state.tick;
  player.zapped = (player.zapped ?? 0) + 1;
  if (b.hp <= 0) {
    ws.boss = null;
    ws.wardenBeaten = true;
    tell(player, "The Warden's diamond body cracks along all four of its directions at once, and falls apart into sixteen glowing corners that fade away along W.",
      'THE TESSERACT WARDEN IS BEATEN.');
    return;
  }
  say(player, b.hp === 7 || b.hp === 4 ? `A HIT! (${b.hp} LEFT)  IT UNFOLDS FURTHER: SOMETHING NEW IS COMING` : `A HIT! (${b.hp} LEFT)  IT FOLDS AWAY ALONG W: FOLLOW IT ON THE SCALE`);
  Object.assign(b, { state: 3, t: 0, wTo: (b.w + 35 + nextRandom(state) * 30) % 100 });
  if (phase >= 2) {
    for (let k = 0; k < phase; k++) {
      const a = nextRandom(state) * Math.PI * 2;
      b.lings.push([tenth(sx + Math.cos(a) * ARENA_R * 0.7), tenth(sy + Math.sin(a) * ARENA_R * 0.7), tenth(nextRandom(state) * 100), 900]);
    }
  }
}

// ---- using things ----

const heldBy = (ws, player) => ws.items.find(i => i.by === player.id);

function inReach(state, ws, player) {
  const G = geo(ws.flip), list = [], tick = state.tick, W = player.w ?? 50;
  const add = (x, y, reach, what, up, px = x, py = y) => {
    const d = Math.hypot(player.x - px, player.y - py);
    if (d < reach) list.push({ ...what, d, x, y: y - up });
  };
  const held = heldBy(ws, player), [cx, cy] = G.cube;
  add(G.sq[0], G.sq[1], 80, { squire: true }, 40, G.sq[0], G.sq[1] + 20);
  if (held?.t === 1) add(cx, cy, 150, { hyper: true }, 110);
  if (!held) ws.items.forEach((it, i) => { if (!it.by && !it.gone && Math.abs(it.w - W) <= 10) add(it.x, it.y, 55, { item: i }, 40); });
  ws.moths.forEach((m, k) => { if (!m[4] && Math.abs(m[2] - W) < 6) add(m[0], m[1], 60, { moth: k }, 30); });
  ws.hoppers.forEach((h, k) => { if (!h[4] && Math.abs(h[2] - W) < 9) add(h[0], h[1], 60, { hopper: k }, 30); });
  for (let i = 0; i < FOLD; i++) {
    const f = foldSeg(G, i, tick);
    if (Math.abs(f[2] - W) < f[3]) add(f[0], f[1], 150, { fold: i }, 60);
  }
  G.chests.forEach(([x, y], k) => { if (!ws.chests[k]) add(x, y, 60, { chest: k }, 30); });
  const [tx, ty] = G.temple;
  if (!ws.altarLit || !ws.hasTess) add(tx, ty, 80, { altar: true }, 60, tx, ty + 30);
  const [sx, sy] = G.shrine;
  if (!ws.boss && !ws.wardenBeaten) add(sx, sy, 90, { shrine: true }, 70, sx, sy + 20);
  const b = ws.boss;
  if (b && b.state === 2 && Math.abs(W - b.w) < 7) add(b.x, b.y, 120, { strike: true }, 80);
  G.relics.forEach(([x, y, w], k) => { if (!ws.relics[k] && Math.abs(w - W) <= 8) add(x, y, 55, { relic: k }, 40); });
  if (!list.length) { // nothing to do here but watch what lives here
    const beast = Life.watchable(ws, player);
    if (beast) add(beast[0], beast[1], 95, { beast }, 40);
  }
  return list.sort((a, c) => a.d - c.d);
}

function squire(ws, player) {
  const n = count(ws.socketed), step = ++ws.talkStep, north = ws.flip ? 'south' : 'north';
  if (ws.mothsCaught >= MOTHS_NEEDED && step % 2 === 0 && !(n >= 4 && ws.fed >= FRUIT_NEEDED && ws.altarLit)) {
    return tell(player, `SQUIRE SQUARE: Glimmerwings! ${ws.mothsCaught} of them! My lantern will shine in every dimension at once. Thank you!`,
      `Still to do? ${n < 4 ? 'The shards for the hypercube. ' : ''}${ws.fed < FRUIT_NEEDED ? 'The Great Fold is hungry (W-fruit grows in the hyperhouses). ' : ''}${ws.altarLit ? '' : 'And the altar in the middle of the Sliced Temple.'}`);
  }
  if (ws.done) tell(player, 'SQUIRE SQUARE: You saw it! The whole of it! Where I come from we only have two directions. I may never sleep again.', 'Come back whenever you like. Bring more directions.');
  else if (n === 0 && step % 3 === 0) tell(player, "SQUIRE SQUARE: Hello, hello! I'm a square. From a FLAT world. This place has a direction more than even you have: W.", "That bar at the bottom is the W-SCALE: your switch. Hold X to slide up W, Z to slide down. Try it and watch the shapes!");
  else if (n === 0 && step % 3 === 1) tell(player, 'SQUIRE SQUARE: A ball in 4D is a circle that grows and shrinks as you slide past it. A cube just turns and turns and then is gone.', "And you can't slide into W where something solid already is. Step out of the way first!");
  else if (n === 0) tell(player, `SQUIRE SQUARE: Four W-SHARDS are hidden in the four wings. Bring them to THE HYPERCUBE, straight ${north} of here.`, "Start EAST: two walls there are never both solid at once. And if you put something down, it stays at THAT W.");
  else tell(player, `SQUIRE SQUARE: ${n} of 4! Stuck? Things near your W show as ghosts with their number, and as dots on the scale.`, 'The PLATES only exist at some W, so whatever presses them must be left at that W. And mind the wisps in the maze: they drift along W too.');
}

function use(state, ws, player) {
  const held = heldBy(ws, player), t = inReach(state, ws, player)[0], G = geo(ws.flip);
  const W = player.w ?? 50, southEast = ws.flip ? 'north-east' : 'south-east';
  if (!t) {
    if (!held) return;
    Object.assign(held, { by: 0, x: tenth(player.x), y: tenth(player.y + 4), w: tenth(W) });
    return say(player, `YOU LEAVE IT AT W ${Math.round(W)}. SLIDE AWAY AND IT LEAVES YOUR PLANE`);
  }
  if (t.squire) squire(ws, player);
  else if (t.beast) say(player, Life.watch(ws, t.beast));
  else if (t.hyper) {
    ws.socketed[held.s] = true;
    Object.assign(held, { by: 0, gone: true });
    const n = count(ws.socketed);
    if (n >= 4) {
      ws.done = true;
      tell(player, 'The fourth shard clicks home. THE HYPERCUBE turns once, all the way through W, and unfolds: eight cubes, opening like a flower.', "For a moment you can see the whole of Tesseron at once, every slice of it. Then it folds itself up again, perfectly still. Thank you, pilot.");
    } else tell(player, 'The shard slots into the HYPERCUBE. It turns a little further into W than before.', `${4 - n} to go.`);
  } else if (t.item !== undefined) {
    const it = ws.items[t.item];
    it.by = player.id;
    say(player, it.t === 1 ? 'A W-SHARD! TAKE IT TO THE HYPERCUBE IN THE MIDDLE' : 'A W-CUBE. IT WILL SLIDE ALONG W WITH YOU. E TO PUT IT DOWN');
  } else if (t.moth !== undefined) {
    ws.moths[t.moth][4] = 1;
    ws.mothsCaught++;
    say(player, ws.mothsCaught >= MOTHS_NEEDED ? `GLIMMERWING CAUGHT (${ws.mothsCaught}): ENOUGH FOR SQUIRE'S LANTERN! TELL HIM` : `A GLIMMERWING! (${ws.mothsCaught}/${MOTHS_NEEDED})  CATCH THEM WHEN THEIR BODY IS IN YOUR SLICE`);
  } else if (t.hopper !== undefined) {
    ws.hoppers[t.hopper][4] = player.id;
    say(player, `THE TUMBLER SLOWS, AND ROLLS ROUND YOUR FEET (${ws.hoppers.filter(h => h[4]).length} FRIENDS). IT FOLLOWS YOU NOW`);
  } else if (t.fold !== undefined) {
    if (ws.templeKey) say(player, 'THE GREAT FOLD HUMS, SOMEWHERE ALONG W, AND THE PIECE YOU CAN SEE LEANS AGAINST YOU');
    else if (ws.fruit > 0) {
      ws.fruit--;
      if (++ws.fed >= FRUIT_NEEDED) {
        ws.templeKey = true;
        tell(player, 'A mouth opens in the slice of THE GREAT FOLD you can see, takes the last W-fruit, and closes. Then, from somewhere else along W, a little folded KEY drops into your slice.', "It's the key to the SANCTUM of the Sliced Temple, in the middle of Tesseron. The ring gate in there will open for you now.");
      } else say(player, `A MOUTH OPENS IN THE PIECE YOU CAN SEE, AND TAKES THE W-FRUIT. IT WANTS MORE (${ws.fed}/${FRUIT_NEEDED})`);
    } else say(player, 'THE GREAT FOLD NOTICES YOU (THE PIECE YOU CAN SEE SHIVERS). IT WANTS W-FRUIT: THE HYPERHOUSES GROW IT');
  } else if (t.chest !== undefined) {
    ws.chests[t.chest] = true;
    ws.fruit++;
    say(player, `A W-FRUIT! (CARRYING ${ws.fruit})  THE GREAT FOLD LOVES THESE`);
  } else if (t.altar) {
    if (!ws.altarLit) {
      ws.altarLit = true;
      ws.hasTess = true;
      tell(player, 'You touch the altar. Every W at once lights up: for a moment you see the temple from all sides, inside and out. A HOLLOW TESSERACT, a cube inside a cube, drops into your hands.', `Far to the ${southEast} stands the SHRINE OF FOLDING. Set the Hollow Tesseract on it and something will come through. Something with a lot of legs.`);
    } else {
      ws.hasTess = true;
      say(player, `THE ALTAR GIVES YOU A HOLLOW TESSERACT. TAKE IT TO THE SHRINE FAR TO THE ${southEast.toUpperCase()}`);
    }
  } else if (t.shrine) {
    if (!ws.hasTess) say(player, "A SOCKET SHAPED LIKE A CUBE INSIDE A CUBE. THE TEMPLE'S ALTAR MIGHT HAVE WHAT FITS");
    else summon(state, ws, player);
  } else if (t.strike) strike(state, ws, player);
  else if (t.relic !== undefined) {
    ws.relics[t.relic] = true;
    say(player, `RELIC: ${RELIC_NAME[t.relic % RELIC_NAME.length]} (${count(ws.relics)}/${RELICS})`);
  }
}

export const tesseron = {
  name: 'Tesseron',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  solid,

  arrive(state, ws, player) {
    Object.assign(player, { w: 50, wVel: 0, wKey: 0, zapT: 0, blockedT: 0, wardenHp: 5, hurtT: 0, biome: -1 });
    tell(player, "TESSERON: the 4D world. Everything here goes on in one more direction than you're used to: W.",
      'You only see one slice of it at a time. Hold X to slide up the W-SCALE, Z to slide down. A little square by the rocket is waving at you.');
  },

  walked(state, ws, player) {
    const G = geo(ws.flip);
    player.w ??= 50;
    if (player.zapT > 0) player.zapT--;
    if (player.blockedT > 0) player.blockedT--;
    if (player.hurtT > 0) player.hurtT--;
    // the W-scale
    const speed = player.keys?.shift ? 1.3 : 0.55;
    player.wVel = (player.wVel ?? 0) + (((player.wKey ?? 0) * speed) - (player.wVel ?? 0)) * 0.3;
    if (Math.abs(player.wVel) > 0.01) {
      const nw = clamp(player.w + player.wVel, 0, 100);
      if (solidAt(ws, player.x, player.y, nw, state.tick)) {
        player.wVel = 0;
        if (!player.blockedT) say(player, 'SOMETHING SOLID IS THERE, FURTHER ALONG W. STEP ASIDE FIRST.');
        player.blockedT = 40;
      } else {
        player.w = nw;
        if (!ws.learned && Math.abs(nw - 50) > 8) {
          ws.learned = true;
          say(player, 'YOU SLID ALONG W. WATCH THE SHAPES CHANGE AS YOU DO.');
        }
      }
    }
    const held = heldBy(ws, player);
    if (held) Object.assign(held, { x: tenth(player.x), y: tenth(player.y), w: tenth(player.w) });
    const biome = G.biome(player.x, player.y);
    if (biome !== player.biome) {
      if (player.biome >= 0) say(player, BIOME[biome]);
      player.biome = biome;
    }
    // the W-wisps of the maze
    for (let k = 0; k < 3 && !player.zapT; k++) {
      const [x, y, w] = wisp(G, k, state.tick);
      if (!(player.hover?.on || player.untouched) && Math.abs(w - player.w) < 10 && Math.hypot(player.x - x, player.y - y) < 34 * frac(w - player.w, 10) + 8) {
        if (held) {
          held.by = 0;
          if (held.t === 1) {
            const [hx, hy, hw] = G.shards[held.s];
            Object.assign(held, { x: hx, y: hy, w: hw });
          }
        }
        player.zapped = (player.zapped ?? 0) + 1;
        Object.assign(player, { zapT: 60, x: G.maze[0], y: G.maze[1], w: 50, wVel: 0, frozen: 30 });
        say(player, "A W-WISP! IT THROWS YOU BACK TO THE MAZE'S DOOR. WATCH THEIR DOTS ON THE SCALE");
      }
    }
  },

  command(state, ws, player, c) {
    if (c.type !== 'wslide') return false;
    player.wKey = c.v === 1 ? 1 : c.v === -1 ? -1 : 0;
    return true;
  },

  tick(state, ws, out) {
    ws.now = state.tick;
    const G = geo(ws.flip), tick = state.tick;
    // someone who goes aboard leaves what they carry where they stood
    for (const it of ws.items) if (it.by && !out.some(p => p.id === it.by)) it.by = 0;
    if (out.length === 0) return;
    // plates and doors
    G.plates.forEach((pl, k) => {
      ws.pressed[k] = ws.items.some(it => !it.by && !it.gone && Math.abs(it.x - pl[0]) < pl[2] && Math.abs(it.y - pl[1]) < pl[2] && it.w >= pl[3] && it.w <= pl[4]);
    });
    ws.doorOpen[2] = ws.templeKey;
    for (let d = 0; d < 2; d++) {
      const all = G.plates.every((pl, k) => pl[5] !== d || ws.pressed[k]);
      if (all === ws.doorOpen[d]) continue;
      if (!all && out.some(p => G.walls.some(l => l[6] === d && p.x > l[0] - 10 && p.x < l[2] + 10 && p.y > l[1] - 16 && p.y < l[3] + 16))) continue; // never shuts on top of you
      ws.doorOpen[d] = all;
      for (const p of out) say(p, all ? 'A DOOR HUMS AND FOLDS AWAY INTO W' : 'A DOOR UNFOLDS BACK INTO PLACE');
    }
    // glimmerwings: shy little 4D fliers
    ws.moths.forEach((m, k) => {
      if (m[4]) return;
      const [p, d] = nearestOf(out, m[0], m[1]);
      if (d > 2000) return;
      m[3] += 0.02;
      m[0] += Math.cos(m[3] * 1.7) * 1.2 + Math.sin(tick * 0.05 + k) * 0.6;
      m[1] += Math.sin(m[3] * 1.3);
      m[2] = (m[2] + Math.sin(m[3] * 0.4) * 0.15 + 100) % 100;
      if (d < 140 && d > 0 && Math.abs(m[2] - p.w) < 12) { m[0] += (m[0] - p.x) / d * 1.3; m[1] += (m[1] - p.y) / d * 1.3; }
      for (let i = 0; i < 4; i++) m[i] = Math.round(m[i] * 100) / 100;
    });
    // tumblers: rings that roll along W; a friend rolls after you
    ws.hoppers.forEach((h, k) => {
      h[3] = Math.round((h[3] + 0.05) * 100) / 100;
      const friend = h[4] && out.find(p => p.id === h[4]);
      if (friend && Math.hypot(friend.x - h[0], friend.y - h[1]) < 1500) {
        const dx = friend.x + 60 - h[0], dy = friend.y + 30 - h[1], d = Math.hypot(dx, dy);
        if (d > 40) { h[0] += dx / d * 2.6; h[1] += dy / d * 2.6; }
        h[2] += (friend.w - h[2]) * 0.03 + Math.sin(h[3]) * 0.4;
      } else {
        if (nearestOf(out, h[0], h[1])[1] > 2000) return;
        h[2] = (h[2] + 0.35 + 100) % 100;
        h[0] += Math.cos(h[3] * 0.3 + k) * 0.8;
        h[1] += Math.sin(h[3] * 0.23 + k) * 0.6;
      }
      h[0] = tenth(h[0]); h[1] = tenth(h[1]); h[2] = tenth(h[2]);
    });
    ecosystem(state, ws, out);
    Life.tickLife(state, ws, G, out, move, wild(G));
    warden(state, ws, out);
  },

  target(state, ws, player) {
    return inReach(state, ws, player)[0] ?? null;
  },

  use,

  objectives(ws) {
    const n = count(ws.socketed);
    const wings = ['EAST: THE PHASE WALLS', `${ws.flip ? 'SOUTH' : 'NORTH'}: THE PLATE`, 'WEST: THE TWO PLATES', `${ws.flip ? 'NORTH' : 'SOUTH'}: THE W-MAZE`];
    return [
      [n >= 4 ? 'THE HYPERCUBE IS WHOLE' : `BRING 4 W-SHARDS TO THE HYPERCUBE (${n}/4)`, n >= 4],
      ...wings.map((text, k) => [`  ${text}`, ws.socketed[k]]),
      ['SLIDE ALONG W WITH Z AND X: THINGS APPEAR AND VANISH', n >= 4, true], // a hint: it counts once the hypercube is whole
    ];
  },

  music(ws, player) {
    if (!player) return 'tesseron';
    const G = geo(ws.flip);
    if (ws.boss && Math.hypot(player.x - G.shrine[0], player.y - G.shrine[1]) < ARENA_R + 160) return 'tesseron_warden';
    if (Math.abs((player.w ?? 50) - 50) > 30) return 'tesseron_far';
    return Math.hypot(player.x - PAD.x, player.y - (ws.flip ? PAD.down : PAD.y)) > 1400 ? `tesseron_${BIOME_SONG[G.biome(player.x, player.y)]}` : 'tesseron';
  },
};
