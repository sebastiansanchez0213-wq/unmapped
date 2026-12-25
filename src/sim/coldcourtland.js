// The lie of Coldcourt's land outside the castle: six places that have nothing in common but the cold. Which one you are
// in, how far the sea is, the lake, the cracks in the glacier, the hot pools, and the warm spots where nothing wild
// comes. Every border wanders. Plain numbers; no drawing, no input.

import { fbm, hash } from './smallplanet.js';

export const MW = 19200, MH = 13000;
/** How far inside the coast (x, y) is; under 0 is sea (or, in the north, the glacier's own wall). */
export function coast(x, y) {
  const a = x - 620, b = 18560 - x, c = 12080 - y, d = y - 470, e = Math.min(a, b, c, d);
  if (e > 1100) return e;
  const u = Math.max(0, 1200 - Math.min(a, b)), v = Math.max(0, 1200 - Math.min(c, d)); // rounded corners
  return 1200 - Math.hypot(u, v) + (fbm(x, y, 900, 5) - 0.5) * 520 + (fbm(x, y, 190, 6) - 0.5) * 120;
}
/** The frozen lake: under 1 is ice you can walk out on, with something under it. */
export const BAY = [11150, 9350, 1500, 560], LAKE = [12900, 10250, 2300, 980];
const oval = ([a, b, c, d], x, y) => { const u = (x - a) / c, v = (y - b) / d; return u * u + v * v; };
export const onBay = (x, y) => { const k = Math.min(oval(BAY, x, y), oval(LAKE, x, y)); return k > 1.7 ? 9 : k + (fbm(x, y, 260, 8) - 0.5) * 0.7; };

/** Where you are: 'fields' (the snow round the village), 'wood', 'glacier', 'springs', 'lake' or 'shore'. */
export function biome(x, y) {
  if (onBay(x, y) < 1.1) return 'lake';
  const wx = x + (fbm(x, y, 760, 51) - 0.5) * 1300 + (fbm(x, y, 150, 52) - 0.5) * 190, wy = y + (fbm(x, y, 760, 53) - 0.5) * 1300 + (fbm(x, y, 150, 54) - 0.5) * 190;
  if (wy > 8300 && coast(x, y) < 640 + (fbm(x, y, 500, 55) - 0.5) * 420) return 'shore';
  if (wx < 3720 && wy < 7900) return 'wood';
  if ((wx > 12000 && wy < 4600) || (wy < 760 && wx > 4300)) return 'glacier';
  if (wx > 12300 && wy < 8500) return 'springs';
  return 'fields';
}
export const BIOMES = ['fields', 'wood', 'glacier', 'springs', 'lake', 'shore'];
export const TITLES = { fields: 'THE SNOWFIELDS', wood: 'THE BLACK PINES', glacier: 'THE GLACIER', springs: 'THE HOT SPRINGS', lake: 'THE FROZEN LAKE', shore: 'THE STONY SHORE' };

/** Cracks in the glacier: over 0 is a hole (and more is deeper). Each is one long wandering split with two ends, so you can always walk round it. No road runs into one. */
export function crack(x, y, road) {
  if (road < 70 || quiet(x, y) < 280) return 0;
  const u = x + (fbm(x, y, 120, 74) - 0.5) * 130, v = y + (fbm(x, y, 90, 76) - 0.5) * 110, I = Math.floor(u / 820), J = Math.floor(v / 430); let k = 0;
  for (let j = J - 1; j < J + 2; j++) for (let i = I - 1; i < I + 2; i++) {
    if (hash(i, j, 71) > 0.6) continue; const a = (hash(i, j, 72) - 0.5) * 1.7, L = 170 + hash(i, j, 73) * 190, dx = u - (i + 0.25 + hash(i, j, 77) * 0.5) * 820, dy = v - (j + 0.25 + hash(i, j, 78) * 0.5) * 430, t = (dx * Math.cos(a) + dy * Math.sin(a)) / L;
    if (Math.abs(t) < 1) k = Math.max(k, 1 - Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) / ((20 + hash(i, j, 79) * 28) * (1 - t * t) + 4));
  }
  return k;
}
/** The hot pools: over 0 is warm water, ankle deep, more is further in; just under 0 are the coloured rims. */
export const heat = (x, y, road) => (road < 40 ? -1 : (fbm(x, y * 1.35, 520, 75) - 0.62) * 9 - Math.max(0, 430 - quiet(x, y)) / 90);
export const hot = (x, y, road) => Math.max(0, heat(x, y, road));

/** Where the big wild ones live out here, each with open ground round it. */
export const DENS = [[16700, 6900], [13300, 10350]];
/** Warm spots: a little stove and somewhere to sit. Nothing wild comes near, and here is where they carry you if you fall. */
export const WARM = [[2560, 5560], [2700, 3340], [13240, 3420], [16260, 2860], [14460, 6180], [16900, 7600], [8420, 10700], [15300, 11240], [10250, 8960]];
/** Two quiet corners, kept clear, a little out of the way: one outside, one in the castle. */
export const NOOKS = [[17620, 1560], [4850, 5630]];
/** How far the nearest place is that must stay open and dry. */
const OPEN = [...WARM, ...NOOKS, DENS[0], [12900, 2960]], quiet = (x, y) => { let d = 1e9; for (const [a, b] of OPEN) d = Math.min(d, Math.hypot(a - x, b - y)); return d; };