// SmallPlanet.java's noise and scattering: the same numbers as the game, so every stain and stone is where
// it is in the game. No drawing, no input.

/** SmallPlanet.hash. Java works in 64 bits; only the low 45 bits ever matter, and the sum below is exact. */
export function hash(x, y, s) {
  const h = x * 374761393 + y * 668265263 + s * 1442695041;
  const mixed = Math.imul((h >>> 0) ^ (Math.floor(h / 8192) >>> 0), 1274126177) >>> 0;
  return ((mixed ^ (mixed >>> 16)) & 0xffff) / 65536;
}

/** Smooth noise, 0..1, about one bump per unit. */
export function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** Layered noise; size is the width of the biggest bumps in world pixels. */
export function fbm(x, y, size, s) {
  return noise(x / size, y / size, s) * 0.58 + noise(x / size * 2.1, y / size * 2.1, s + 1) * 0.28 + noise(x / size * 4.3, y / size * 4.3, s + 2) * 0.14;
}

/** One thing (or none) per cell of a big grid: [x, y, h], the same every visit. */
export function spot(cell, seed, chance, cx, cy) {
  if (hash(cx, cy, seed) >= chance) return null;
  return [(cx + 0.15 + 0.7 * hash(cx, cy, seed + 1)) * cell, (cy + 0.15 + 0.7 * hash(cx, cy, seed + 2)) * cell, hash(cx, cy, seed + 3)];
}

/** The scattered thing nearest (x, y) among the 9 cells round it, or null: [x, y, h, distance]. */
export function nearest(cell, seed, chance, x, y) {
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
  let best = null;
  for (let j = cy - 1; j <= cy + 1; j++) {
    for (let i = cx - 1; i <= cx + 1; i++) {
      const s = spot(cell, seed, chance, i, j);
      if (!s) continue;
      const d = Math.hypot(s[0] - x, s[1] - y);
      if (!best || d < best[3]) best = [s[0], s[1], s[2], d];
    }
  }
  return best;
}
