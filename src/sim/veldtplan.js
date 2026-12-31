// Veldt: the shapes of its buildings on the ground. The rules (who can walk where) and the drawing both read these,
// so a wall is solid exactly where it is drawn. Sizes are in dots of 4 pixels; feet and doors come out in pixels.

export const DOT = 4;

/** Special buildings: [half width, how deep they stand, door along, how high the picture is] in dots. */
export const BIG = {
  market: [58, 24, 0, 84], dyeshed: [52, 26, 33, 78], barn: [54, 32, -2, 88], inn: [46, 26, -14, 98], school: [40, 26, 12, 94], clinic: [34, 26, 0, 76],
  bakery: [38, 24, -25, 80], bell: [20, 20, 0, 142], loomhall: [74, 40, 0, 160], tower: [21, 14, 0, 122], granary: [20, 18, 0, 66], wash: [36, 20, 14, 62], guild: [40, 28, 0, 104],
};
export const SLOPE = [0, 0.25, 0.5], SIDE = [0, 2, 1]; // how steeply the front and the side of a slanted house run

/** A slanted house: its near corner, and where its front and side end, in dots from its spot. dir 1: the front looks down-left. */
export function corners(b) {
  const n = Math.abs(b.sl), dir = Math.sign(b.sl), s = SLOPE[n], s2 = SIDE[n], L = b.w, D = b.rd, nx = dir > 0 ? L - (L + D) / 2 : (L + D) / 2 - L;
  return { n, dir, s, s2, L, D, nx, front: [nx - dir * L, -L * s], side: [nx + dir * D, -D * s2], far: [nx - dir * L + dir * D, -L * s - D * s2] };
}

/** Where a building stands: a polygon in pixels round its spot (its spot is the middle of its front, on the ground). */
export function footOf(b) {
  const big = BIG[b.k];
  if (b.sl) { const c = corners(b); return [[c.nx, 0], c.front, c.far, c.side].map(([x, y]) => [x * DOT, y * DOT]); }
  if (b.k === 'bell' || b.k === 'tower' || b.k === 'granary') { const [w, d] = big; return [[-w * 4, 0], [-w * 4, -d * 4], [w * 4, -d * 4], [w * 4, 0]]; }
  const w = big ? big[0] : b.w / 2 + 1, d = big ? big[1] : b.k === 'tent' ? 17 : Math.max(16, Math.min(28, Math.round((b.rd ?? 24) * 0.8)));
  return [[-w * 4, 0], [-w * 4, -d * 4], [w * 4, -d * 4], [w * 4, 0]];
}

/** The doorstep, in pixels from the building's spot, or null when it has no door on this side. */
export function doorOf(b) {
  const big = BIG[b.k];
  if (big) return [big[2] * 4, 0];
  if (b.door === null || b.door === undefined) return null;
  if (b.sl) { const c = corners(b), u = b.door; return [(c.nx - c.dir * u) * 4, -u * c.s * 4]; }
  return [b.door * 4, 0];
}

/** How tall and wide it is drawn, in pixels: [half width, height above the ground]. */
export function sizeOf(b) {
  const big = BIG[b.k];
  if (big) return [(big[0] + 6) * 4, big[3] * 4];
  if (b.sl) { const c = corners(b); return [((c.L + c.D) / 2 + 5) * 4, (b.h + Math.max(c.L * c.s, 0) + c.D * c.s2 / 2 + 18) * 4]; }
  if (b.k === 'tent') return [(b.w / 2 + 6) * 4, (b.h + 8) * 4];
  return [(b.w / 2 + 7) * 4, (b.h + (b.rd ?? 24) + 6) * 4];
}

export const inPoly = (pts, x, y) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) n = !n; } return n; };
export const segDist = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
/** Inside a polygon, or within `m` pixels of its edge? */
export function hits(pts, x, y, m = 0) {
  if (inPoly(pts, x, y)) return true;
  if (m > 0) for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (segDist(x, y, pts[j][0], pts[j][1], pts[i][0], pts[i][1]) < m) return true;
  return false;
}

// ---- the patterns: what a person remembers, as it is woven. '.' is the ground, 1 and 2 are threads.
export const PATTERNS = [
  ['.....1....', '....121...', '...12.21..', '..12...21.', '...12.21..', '....121...', '.....1....'],
  ['1111111.', '1.....1.', '1.111.1.', '1.121.1.', '1.1...1.', '1.11111.', '1.......'],
  ['..1.........', '.111...1....', '11.11.11.2..', '...11111.222', '....111...2.', '....1.1.....', '...1...1....'],
  ['1111....', '.1111..2', '..1111..', '...1111.', '....1111', '1....111', '11..2.11'],
  ['...1111...', '..1....1..', '.1..22..1.', '1..2222..1', '.1..22..1.', '..1....1..', '...1111...'],
  ['1.1.1.1.', '1.1.1.1.', '1111111.', '.11111..', '..111...', '...1..2.', '2222222.'],
  ['1.1...........', '.11.......1...', '1111......11..', '..1111111111..', '...11111111.2.', '...1.1..1.1...', '...1.1..1.1.22'],
  ['1...2...', '11.222.1', '1.1.2.11', '...111..', '1.1.2.11', '11.222.1', '1...2...'],
];
