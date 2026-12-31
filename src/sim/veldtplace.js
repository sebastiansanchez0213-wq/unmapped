// Where the town lies in Empyrean: on a great woven cloth, spread over the clouds east of the rocket. The town counts in
// its own numbers (its rooms and stages far off to the right of it); everything here goes from the one to the other.

const { max, min } = Math;
export const OX = 15100, OY = 9070, FARX = 43000, FAR = 17000; // (a room is past FAR in the town's own numbers)
/** The cloth, in the town's own numbers. */
export const CLOTH = { x0: 1900, y0: 1150, x1: 13000, y1: 8900 };
export const toWorld = (x, y) => [x + (x >= FAR - 400 ? FARX : OX), y + OY];
export const toTown = (x, y) => [x - (x >= FAR + FARX - 400 ? FARX : OX), y - OY];
/** Is this spot of Empyrean in the town: on its cloth, or in one of its rooms? `m`: how far past the hem still counts. */
export const inTown = (x, y, m = 0) => x >= FAR + FARX - 400 || (x > OX + CLOTH.x0 - m && x < OX + CLOTH.x1 + m && y > OY + CLOTH.y0 - m && y < OY + CLOTH.y1 + m);
/** Do something with people counted in the town's own numbers, and put them back. */
export function within(people, f) {
  const them = people.filter(Boolean); for (const p of them) [p.x, p.y] = toTown(p.x, p.y);
  try { return f(); } finally { for (const p of them) [p.x, p.y] = toWorld(p.x, p.y); }
}
/** How far inside the hem a spot of the town is (less than 0: off the cloth). */
export const hem = (x, y) => min(x - CLOTH.x0, CLOTH.x1 - x, y - CLOTH.y0, CLOTH.y1 - y);
export const nearest = (x, y) => [max(CLOTH.x0 + 60, min(CLOTH.x1 - 60, x)), max(CLOTH.y0 + 60, min(CLOTH.y1 - 60, y))];
