// The ways through the town: from anywhere on a lane to anywhere else, along lanes and bridges. The glowing thread lies
// on them, the doll that shows the way walks them, and the doll of you races on them.

import { LANES, BRIDGES, SQUARES, long } from './veldtmap.js';

const { hypot, ceil } = Math;
const N = [], link = [];
/** The lanes as a net of knots, 40 pixels apart; knots near each other are joined. */
function net() {
  if (N.length) return; const add = (x, y) => N.push([x, y]);
  for (const [q, , ...p] of LANES) if (q !== 'field' && q !== 'main') for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = ceil(hypot(c - a, d - b) / 40); for (let k = i > 1 ? 1 : 0; k <= n; k++) add(a + (c - a) * k / n, b + (d - b) * k / n); }
  for (const b of BRIDGES) { const n = ceil(hypot(b.bx - b.ax, b.by - b.ay) / 40); for (let k = 0; k <= n; k++) add(b.ax + (b.bx - b.ax) * k / n, b.ay + (b.by - b.ay) * k / n); }
  for (let i = 0; i < N.length; i++) { link[i] = []; for (let j = 0; j < N.length; j++) if (i !== j) { const d = hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]); if (d < 62) link[i].push([j, d]); } }
}
const nearest = (x, y) => { let b = 0, d = 1e9; N.forEach(([a, c], i) => { const e = hypot(a - x, c - y); if (e < d) { d = e; b = i; } }); return b; };
const kept = new Map();
/** Points from one spot to another. Kept, so that asking again costs nothing. */
export function way([ax, ay], [bx, by]) {
  const key = `${Math.round(ax)},${Math.round(ay)} ${Math.round(bx)},${Math.round(by)}`; let r = kept.get(key); if (r) return r; net(); if (kept.size > 60) kept.clear();
  const s = nearest(ax, ay), e = nearest(bx, by), D = new Float64Array(N.length).fill(1e9), from = new Int32Array(N.length).fill(-1), open = new Set([s]); D[s] = 0;
  while (open.size) { let i = -1; for (const k of open) if (i < 0 || D[k] < D[i]) i = k; open.delete(i); if (i === e) break; for (const [j, d] of link[i]) if (D[i] + d < D[j]) { D[j] = D[i] + d; from[j] = i; open.add(j); } }
  const pts = []; for (let i = e; i >= 0; i = from[i]) pts.push(N[i]); pts.push([ax, ay]); pts.reverse(); pts.push([bx, by]);
  r = pts.filter((p, i) => i === 0 || i === pts.length - 1 || i % 3 === 0); r = r.map((p, i) => (i && i < r.length - 1 ? [(r[i - 1][0] + p[0] * 2 + r[i + 1][0]) / 4, (r[i - 1][1] + p[1] * 2 + r[i + 1][1]) / 4] : p)); // (fewer points, and softer corners)
  kept.set(key, r); return r;
}
/** How far along a way its nearest point to (x, y) is, and how far off that is. */
export function onWay(pts, x, y) { let u = 0, best = 0, off = 1e9; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = hypot(c - a, d - b) || 1, t = Math.max(0, Math.min(n, ((x - a) * (c - a) + (y - b) * (d - b)) / n)), e = hypot(x - a - (c - a) * t / n, y - b - (d - b) * t / n); if (e < off) { off = e; best = u + t; } u += n; } return [best, off]; }
export { long, SQUARES };
