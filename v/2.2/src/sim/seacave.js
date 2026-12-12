// The sea cave (web only): a great round of black rock out in Osseon's acid sea. In the middle is the pool where
// Captain Inkbeard answers the Tide Conch; round it, ring within ring, winding passages with one way through each wall,
// a fall of rock that shuts one way round, and something left in each dead end. This is only its shape: a cave is
// {x, y, a}, its middle and the angle the pool's own opening faces. The outer mouth faces the other way.

export const INNER = 600, CORE = 900, OUTER = 2400, MOUTH = 150;
/** How far from the middle the conch will sound. */
export const CALL = 420;

// the walls round the pool's own, from the inside out: [near edge, far edge]. Wall k opens toward a + k half turns.
const WALLS = [[1200, 1360], [1660, 1820], [2120, 2380]];
// the passage inside wall k: how far out its middle is, which side of it the rock has fallen on, and how far round
const PASSAGES = [[1050, 1, 0.45], [1510, 1, 0.6], [1970, -1, 0.55]]; // how far round is in half turns from the way in
const FALL = 80; // half the thickness of a fall of rock

/** The jagged inner and outer walls of the pool at angle `b`. */
export const inner = b => INNER + 22 * Math.sin(b * 7) + 14 * Math.sin(b * 13 + 2);
export const outer = b => CORE + 40 * Math.sin(b * 5 + 1) + 24 * Math.sin(b * 11);

const gapped = (cave, dx, dy, way) => {
  const ux = Math.cos(way), uy = Math.sin(way), along = dx * ux + dy * uy, side = dy * ux - dx * uy;
  return along > 0 && Math.abs(side) < MOUTH + 18 * Math.sin(along / 60);
};

/** The angle of the fall of rock in passage k (0 is the innermost). */
const fallAngle = (cave, k) => cave.a + k * Math.PI + PASSAGES[k][1] * PASSAGES[k][2] * Math.PI;

/** Is this spot rock? */
export function rock(cave, x, y) {
  const dx = x - cave.x, dy = y - cave.y, d = Math.hypot(dx, dy);
  if (d < INNER - 40 || d > OUTER + 90) return false;
  const b = Math.atan2(dy, dx);
  if (d >= inner(b) && d <= outer(b)) return !gapped(cave, dx, dy, cave.a);
  const ragged = 18 * Math.sin(b * 23) + 12 * Math.sin(b * 41 + 1);
  for (let k = 0; k < WALLS.length; k++) {
    const [from, to] = WALLS[k];
    if (d >= from + ragged && d <= to + ragged) return !gapped(cave, dx, dy, cave.a + (k + 1) * Math.PI);
  }
  // the falls of rock across the passages
  for (let k = 0; k < PASSAGES.length; k++) {
    const [mid] = PASSAGES[k];
    if (Math.abs(d - mid) > 200) continue;
    const way = fallAngle(cave, k), off = Math.atan2(Math.sin(b - way), Math.cos(b - way));
    if (Math.abs(off) * d < FALL + 14 * Math.sin(d / 23)) return true;
  }
  return false;
}

const polar = (cave, r, b) => [Math.round(cave.x + Math.cos(b) * r), Math.round(cave.y + Math.sin(b) * r)];

/** A point `d` out from the middle, straight out of the pool's own opening. */
export const mouthward = (cave, d) => polar(cave, d, cave.a);

/** Just outside the one way in from the open sea. */
export const entrance = cave => polar(cave, OUTER + 160, cave.a + WALLS.length * Math.PI);

/** What lies in the dead ends: one beside each fall of rock, on the side you come to by going the wrong way. */
export const hoards = cave => PASSAGES.map(([mid, side], k) => polar(cave, mid, fallAngle(cave, k) + side * 190 / mid));

/** Just outside the pool's opening, where the sea throws you when he has beaten you. */
export const washed = cave => mouthward(cave, PASSAGES[0][0]);

/** A way through from the open sea to the pool, point by point. */
export function route(cave) {
  const out = [entrance(cave)];
  for (let k = PASSAGES.length - 1; k >= 0; k--) {
    const [mid, side] = PASSAGES[k], from = cave.a + (k + 1) * Math.PI;
    for (let i = 0; i <= 8; i++) out.push(polar(cave, mid, from + side * i * Math.PI / 8)); // round the side that is open
  }
  out.push(mouthward(cave, INNER - 80));
  return out;
}

export const within = (cave, x, y, r) => Math.hypot(x - cave.x, y - cave.y) < r;
