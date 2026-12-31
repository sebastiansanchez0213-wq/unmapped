// What the Puppet Master throws at you on his own stage: stakes through the boards, the big saw, a beam out of the roof; and `cut`,
// which draws a flat piece of any stuff with a dark edge. Drawing only. (He himself is in puppetart.js.)

import { picture, tone, hash, rect, dot, poly, bar, rough, inPoly } from './dots.js';

const { round, floor, sin, min, max, hypot, ceil } = Math;
const WOOD = '#a4683e', INK = '#1c0a1c', EDGE = '#3a1424', ROSE = '#8c5248', S = { rag: 0 };
const pic = (key, w, h, f) => picture('lord ' + key, w, h, () => { const was = rough(0); f(); rough(was); });
const along = (x, y, c) => ((y * 2 + ((x / 7) | 0) * 3) % 7 === 0 && x % 11 < 8 ? tone(c, -0.24) : c);
/** A flat piece cut out of one stuff: its colour, a shade `s` dots wide down its right side, and a dark edge. */
export const cut = (pts, c, s = 2, edge = EDGE) => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), has = (x, y) => inPoly(pts, x + 0.5, y + 0.5), low = tone(c, -0.27);
  for (let y = floor(min(...ys)) - 1; y <= max(...ys) + 1; y++) for (let x = floor(min(...xs)) - 1; x <= max(...xs) + 1; x++) {
    if (has(x, y)) dot(x, y, s && !has(x + s, y) ? low : c); else if (edge && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) dot(x, y, edge);
  }
};

/** Stakes up through the boards: three great pegs of oak, shod with iron, 6 pixels a dot. r: how wide the spot is. `foot` is the row they stand on. */
export const stakes = r => { const k = max(5, round(r / 6)), w = k * 2 + 6, foot = round(k * 2.3) + 2, h = foot + 5; return Object.assign(pic(`stakes ${r}`, w, h, () => {
  const m = k + 3; cut([[m - k - 1, foot - 1], [m - k + 1, foot - 3], [m + k - 1, foot - 3], [m + k + 1, foot - 1], [m + k - 1, foot + 3], [m - k + 1, foot + 3]], INK, 0, '#6c3c34');
  for (const [x, y, tall, half] of [[-k * 0.62, 0, k * 1.35, 1.5], [k * 0.62, 0, k * 1.1, 1.5], [0, 2, k * 2.1, 2]]) { const a = round(m + x - half), b = a + half * 2, t = round(foot + y - tall), n = half + 1; cut([[a, foot + y], [a, t + n + 1], [b, t + n + 1], [b, foot + y]], WOOD, 1); cut([[a, t + n + 1], [a, t + n - 1], [a + half - 0.5, t], [a + half + 0.5, t], [b, t + n - 1], [b, t + n + 1]], '#c4c2d0', 1); }
}), { foot }); };
/** The scene-builders' big saw, standing on end: teeth on the side it comes from, a handle at each end. w, long in pixels. */
export const saw = (w, long) => { const b = ceil(w / 3), n = ceil(long / 3); return pic(`saw ${b} ${n}`, b + 20, n + 12, () => {
  const x0 = 7, x1 = x0 + b; for (const [y, d] of [[4, -1], [n + 7, 1]]) { bar([[x0 + 1, y - d * 4, 2.4], [x0 + b * 0.5, y, 2.8], [x0 + b - 1, y + d, 2.2]], ROSE, along, S); }
  for (let y = 11, i = 0; y < n; y += 7, i++) { const l = 6 + (i * 5 % 4); poly([[x1 - 2, y - 4], [x1 + l, y + 1], [x1 + 1, y + 4], [x1 - 2, y + 4]], '#dcdcea', (p, q, c) => (q > y + 1 ? tone(c, -0.34) : c), S); }
  poly([[x0, 8], [x1 - 1, 5], [x1, n * 0.5], [x1 - 1, n + 7], [x0 + 1, n + 4], [x0 + 2, n * 0.5]], '#9c9cb4', (p, q, c) => { const h = hash(p >> 1, q >> 2, 5); return h < 0.1 ? '#8a5440' : p > x1 - 4 ? tone(c, 0.3) : (q * 3 + p) % 31 === 0 ? tone(c, -0.22) : c; }, S);
  for (let y = 18; y < n - 6; y += 22) { rect(x0 + 3, y, 3, 4, INK); rect(x0 + 3, y + 4, 3, 1, '#dcdcea'); }
}); };
/** A beam out of the roof, slammed down along a line: old oak, square, banded, two broken ropes on it. `q` paints polygons in 3-dots. */
export function timber(q, x1, y1, x2, y2, w, clock) {
  const L = hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux, s = ny < 0 ? -1 : 1, h = w / 2, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const slab = (a, b, lo, hi, c, bite = 0) => { q.color(...hex(c)); q.poly([x1 + ux * a + nx * lo * s, x1 + ux * (b + bite) + nx * lo * s, x1 + ux * b + nx * hi * s, x1 + ux * (a - bite) + nx * hi * s], [y1 + uy * a + ny * lo * s, y1 + uy * (b + bite) + ny * lo * s, y1 + uy * b + ny * hi * s, y1 + uy * (a - bite) + ny * hi * s]); };
  slab(-6, L + 6, -h - 5, h + 9, '#1c0c1a'); slab(0, L, -h, h, '#9a6240', 5); slab(0, L, -h, -h + w * 0.3, '#c08a58', 3); slab(0, L, h - w * 0.26, h, '#5e3430');
  for (let a = 22, i = 0; a < L - 50; a += 46 + (i * 17 % 31), i++) slab(a, a + 26 + (i % 3) * 9, -h * 0.1 + (i % 3) * 4 - 3, -h * 0.1 + (i % 3) * 4, '#6e4030');
  for (const t of [0.08, 0.34, 0.66, 0.92]) { slab(L * t - 9, L * t + 9, -h - 3, h + 3, '#2c1a2c'); slab(L * t - 6, L * t + 6, -h - 1, h + 1, '#767088'); slab(L * t - 6, L * t + 6, -h - 1, -h + 4, '#b4b0c6'); slab(L * t - 2, L * t + 2, -2, 2, '#1c0c1a'); }
  for (const t of [0.21, 0.79]) { for (let k = -8; k < 9; k += 6) slab(L * t + k, L * t + k + 4, -h - 2, h + 2, k ? '#c8a468' : '#ecd08c'); const bx = x1 + ux * L * t, by = y1 + uy * L * t - h; q.color(...hex('#ecd08c')); for (let k = 0; k < 9; k++) q.fill(bx + sin(k * 0.7 + clock * 0.2) * 6 - 2, by - k * 7, 4, 7); }
}
