// A pet's own legs: it trots after whoever it belongs to, eases up as it gets there, and while they stand still it
// potters about, sniffing here and there and sitting for a bit. Drawing only, so each screen walks its own.

const pets = new Map();
const chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const seedOf = key => [...key].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);

/** Where the pet `key` is now, given where its owner is (tx, ty): { x, y, left, moving }. */
export function roam(key, tx, ty, clock, { keep = 56, spread = 90 } = {}) {
  let p = pets.get(key);
  if (!p || Math.hypot(p.x - tx, p.y - ty) > 600 || clock < p.at) {
    const seed = seedOf(key);
    pets.set(key, p = { x: tx - keep, y: ty + 8, gx: tx - keep, gy: ty + 8, tx, ty, dx: 1, dy: 0, at: clock, wait: 40, n: 0, seed, left: false, moving: false });
  }
  const dt = Math.min(6, clock - p.at);
  if (!dt) return p;
  p.at = clock;
  const mx = tx - p.tx, my = ty - p.ty, went = Math.hypot(mx, my);
  p.tx = tx; p.ty = ty;
  if (went > 0.5) { // on the move: a little way behind, weaving
    p.dx += (mx / went - p.dx) * 0.12; p.dy += (my / went - p.dy) * 0.12;
    const weave = Math.sin(clock * 0.031 + p.seed) * 24 + Math.sin(clock * 0.013 + p.seed * 2) * 14;
    p.gx = tx - p.dx * keep - p.dy * weave; p.gy = ty - p.dy * keep + p.dx * weave;
    p.wait = 30 + (p.seed % 50);
  } else if ((p.wait -= dt) <= 0) { // standing about: off to look at something close by
    const n = ++p.n, a = chance(p.seed, n) * Math.PI * 2, r = 34 + chance(p.seed, n + 60) * (spread - 34);
    p.gx = tx + Math.cos(a) * r; p.gy = ty + Math.sin(a) * r * 0.6;
    p.wait = 70 + chance(p.seed, n + 120) * 200;
  }
  const gx = p.gx - p.x, gy = p.gy - p.y, d = Math.hypot(gx, gy);
  p.moving = d > 3;
  if (p.moving) {
    const step = Math.min(d, (went > 0.5 ? 0.6 + d * 0.09 : Math.min(1.6, 0.4 + d * 0.04)) * dt); // brisk behind you, an amble otherwise
    p.x += gx / d * step; p.y += gy / d * step;
    if (Math.abs(gx) > 2) p.left = gx < 0;
  }
  return p;
}
