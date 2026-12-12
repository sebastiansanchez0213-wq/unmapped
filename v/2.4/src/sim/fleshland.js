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
export const BIOME_NAME = ['Flesh Forest', 'Flesh Fields', 'White Grove', 'Clot Marsh', 'Blood Pools', 'Sinew Thicket', 'Gall Hollow'];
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

const TREE_CELL = 224;
const trees = new Map();
function treeIn(up, gx, gy) {
  const key = `${up ? 1 : 0},${gx},${gy}`;
  let t = trees.get(key);
  if (t !== undefined) return t;
  t = null;
  const h = hash(gx, gy, 71), x = gx * TREE_CELL + 30 + h % 164, y = gy * TREE_CELL + 30 + (h >>> 8) % 164;
  const roll = ((h >>> 16) % 1000) / 1000;
  if (x > 60 && y > 100 && x < MW - 60 && y < MH - 60 && !underShip(up, x, y) && Math.hypot(x - PAD.x, y - PAD.y) > 420 && Math.hypot(x - grove.x, y - grove.y) > GROVE_R) {
    const b = biomes.find(o => wobbly(o, x, y));
    const chance = !b ? 0.09 : b.type === FOREST ? 0.78 : b.type === FIELD ? (Math.hypot(x - b.x, y - b.y) > b.r * 0.75 ? 0.14 : 0) : b.type === THICKET ? 0.5 : 0.08;
    if (roll < chance && !isSea(x, y) && !isSea(x - 40, y) && !isSea(x + 40, y) && !isSea(x, y + 20)) t = { id: `${gx}.${gy}`, x, y, h: 65 + (h >>> 5) % 100, kind: 'red' };
  }
  if (trees.size > 60000) trees.clear();
  trees.set(key, t);
  return t;
}
export function treesIn(up, x0, y0, x1, y1) {
  const out = groveTrees.filter(t => t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1);
  for (let gy = Math.floor(y0 / TREE_CELL); gy <= Math.floor(y1 / TREE_CELL); gy++) {
    for (let gx = Math.floor(x0 / TREE_CELL); gx <= Math.floor(x1 / TREE_CELL); gx++) {
      const t = treeIn(up, gx, gy);
      if (t && t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t);
    }
  }
  return out;
}
/** A tree's half-width as drawn. */
export const treeHalf = t => (t.kind === 'grove' ? t.h * 0.25 : t.h * 0.137);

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
/** Is (x, y) inside this patch's lobed outline? */
export function onPatch(p, x, y) {
  const s = shaped[p.shape], nx = (x - p.x) / s.radius, ny = (y - p.y) / s.radius;
  const u = nx * s.cos - ny * s.sin, v = nx * s.sin + ny * s.cos, d = Math.hypot(u, v);
  if (d > 0.95) return false;
  const a = Math.atan2(v, u);
  return d < 0.76 + 0.09 * Math.sin(s.lobes * a + s.la) + 0.05 * Math.sin((s.lobes + 2) * a + s.lb) + 0.025 * Math.sin((s.lobes + 5) * a + s.lc);
}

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
