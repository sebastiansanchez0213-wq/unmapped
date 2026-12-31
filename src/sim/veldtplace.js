// Where the town lies in Empyrean: on a great woven cloth, spread over the clouds east of the rocket. The town counts in
// its own numbers (its rooms and stages far off to the right of it); everything here goes from the one to the other.

import { WOOD_ONLY, fbm } from './veldtmap.js';

const { max, min } = Math;
export const OX = 15100, OY = 9070, FARX = 43000, FAR = 17000; // (a room is past FAR in the town's own numbers)
/** The cloth, in the town's own numbers. */
export const WHOLE = { x0: 1900, y0: 1150, x1: 13000, y1: 8900 }, CLOTH = WOOD_ONLY ? { x0: 1900, y0: 3640, x1: 7720, y1: 8700 } : WHOLE; // (WHOLE: with all four quarters)
/** How far in from its box the cloth's edge lies at a spot along a side (1 left, 2 right, 3 top, 4 bottom): with only the
 *  Wood it is no box but an uneven round piece, whole only where the carpet comes in. */
export function worn(s, at) {
  if (!WOOD_ONLY) return 0; const [lo, hi] = s < 3 ? [CLOTH.y0, CLOTH.y1] : [CLOTH.x0, CLOTH.x1], u = max(0, 1 - max(0, min(at - lo, hi - at)) / 1700), still = s === 1 ? min(1, max(0, Math.abs(at - 6000) - 260) / 700) : 1;
  return still * (980 * u * u + 330 * min(1, max(0, (fbm(at, s * 900, 620, 61) - 0.24) * 1.7)));
}
const within1 = (x, y, m) => x > CLOTH.x0 + worn(1, y) - m && x < CLOTH.x1 - worn(2, y) + m && y > CLOTH.y0 + worn(3, x) - m && y < CLOTH.y1 - worn(4, x) + m;
export const toWorld = (x, y) => [x + (x >= FAR - 400 ? FARX : OX), y + OY];
export const toTown = (x, y) => [x - (x >= FAR + FARX - 400 ? FARX : OX), y - OY];
/** Is this spot of Empyrean in the town: on its cloth, or in one of its rooms? `m`: how far past the hem still counts. */
export const inTown = (x, y, m = 0) => x >= FAR + FARX - 400 || (x > OX + CLOTH.x0 - m && x < OX + CLOTH.x1 + m && y > OY + CLOTH.y0 - m && y < OY + CLOTH.y1 + m && (!WOOD_ONLY || within1(x - OX, y - OY, m)));
/** Do something with people counted in the town's own numbers, and put them back. */
export function within(people, f) {
  const them = people.filter(Boolean); for (const p of them) [p.x, p.y] = toTown(p.x, p.y);
  try { return f(); } finally { for (const p of them) [p.x, p.y] = toWorld(p.x, p.y); }
}
/** How far inside the hem a spot of the town is (less than 0: off the cloth). */
export const hem = (x, y) => min(x - CLOTH.x0 - worn(1, y), CLOTH.x1 - worn(2, y) - x, y - CLOTH.y0 - worn(3, x), CLOTH.y1 - worn(4, x) - y);
export const nearest = (x, y) => [max(CLOTH.x0 + 60, min(CLOTH.x1 - 60, x)), max(CLOTH.y0 + 60, min(CLOTH.y1 - 60, y))];
