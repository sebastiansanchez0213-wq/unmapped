// The stitchers of Empyrean: spools of thread on steel needle legs, in small groups in the country round the Wood
// quarter and by ones and twos in its streets. They harm nobody and only step out of your way. Where each one is follows
// from the clock and fixed numbers, so nothing is saved. How they look is in client/spoolart.js.

import { spot, hash } from './smallplanet.js';
import { quarterAt } from './veldtmap.js';
import { toTown } from './veldtplace.js';
import { DOOR } from './puppetcity.js';

export const CELL = 940;
const SEED = 7400, ROAM = 80, WIDE = 120, SPEED = 0.009, SHY = 130, FROM = { x: 19300, y: 14500, w: 5200, h: 4200 };
const inWood = (x, y) => quarterAt(...toTown(x, y)) === 'gate';
/** Nothing in the way of its feet there (a planet's solid() is asked about the middle of a body, 24 above them). */
const free = (ws, solid, x, y) => [-34, 0, 34].every(d => !solid(ws, x + d, y - 24)) && !solid(ws, x, y - 44);
/** Room for its whole stroll. (And none before the great hall: that square is his.) */
const roomy = (ws, solid, x, y) => [-ROAM, -ROAM / 2, 0, ROAM / 2, ROAM].every(a => [-32, 0, 32].every(b => free(ws, solid, x + a, y + b)));

const herds = new Map();
/** The group of one square of the map: [{ x, y, v, h }], often none. */
export function herd(ws, solid, i, j) {
  const key = `${i},${j}`;
  let all = herds.get(key);
  if (all) return all;
  all = [];
  const s = spot(CELL, SEED, 0.7, i, j), near = s && ((s[0] - FROM.x) / FROM.w) ** 2 + ((s[1] - FROM.y) / FROM.h) ** 2 < 1;
  if (near) {
    const [x, y, h] = s, town = inWood(x, y), n = town ? 1 + Math.floor(h * 2) : 3 + Math.floor(h * 2), wide = town ? 330 : WIDE; // (in the streets it looks further for a clear place)
    for (let q = 0; q < n * (town ? 14 : 4) && all.length < n; q++) {
      const a = hash(i + q * 7, j, SEED + 2) * 6.28, d = Math.sqrt(hash(i, j + q * 5, SEED + 3)) * wide, X = x + Math.cos(a) * d * 1.25, Y = y + Math.sin(a) * d * 0.72;
      if (all.every(o => Math.abs(o.x - X) > 60 || Math.abs(o.y - Y) > 26) && Math.hypot(X - DOOR[0], Y - DOOR[1]) > 640 && roomy(ws, solid, X, Y)) all.push({ x: X, y: Y, v: Math.floor(hash(i + q, j, SEED + 4) * 3), h: hash(i, j + q, SEED + 5) });
    }
  }
  if (herds.size > 2000) herds.clear();
  herds.set(key, all);
  return all;
}
/** Where one of them is now: { x, y, face }. It keeps out of a viewer's way, but never steps into a wall or water. */
export function walk(ws, solid, o, n, clock, viewer) {
  const t = clock * SPEED + o.h * 40;
  let x = o.x + Math.sin(t) * ROAM, y = o.y + Math.sin(t * 0.73 + n) * ROAM * 0.4;
  const d = viewer ? Math.hypot(x - viewer.x, y - viewer.y) : 9999;
  if (d < SHY) {
    const p = (SHY - d) * 0.8, a = x + (x - viewer.x) / (d || 1) * p, b = y + (y - viewer.y) / (d || 1) * p * 0.7;
    if (free(ws, solid, a, b)) { x = a; y = b; }
  }
  return { x, y, face: Math.cos(t) >= 0 ? 1 : -1 };
}
