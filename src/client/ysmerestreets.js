// The streets of Ysmere, in dots of six pixels from the city's corner: a ring road round the square, crooked roads out to
// the wall, and lanes that join them up. Only the first city, four thousand years ago, was drawn with a ruler.

import { MID, NORTH, SOUTH, EAST, SEGS, near } from '../sim/ysmereshape.js';

export { MID };
export const O = [2333, 1133]; // the city's old corner on the planet, which everything in it is counted from
const TAU = Math.PI * 2;
const loop = (rx, ry, wob) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, k = 1 + wob * (Math.sin(a * 3 + 1) * 0.05 + Math.sin(a * 5 + 2) * 0.03); return [MID[0] + Math.cos(a) * rx * k, MID[1] + Math.sin(a) * ry * k]; });
/** Along the inside of the wall, all the way round, cutting its sharpest corners. */
const walk = SEGS.flatMap(s => { if (s.k % 3) return []; const u = s.x + s.dx / 2 - s.dy / s.len * 18, v = s.y + s.dy / 2 + s.dx / s.len * 18; return near(SEGS, u, v).off > 16.5 ? [[u, v]] : []; });

/** [half its width, does it close on itself, its bends]. The widest come first: where two meet, the first one's stones go on. */
const PLAN = [
  [
    [10, 0, [[-12, 245], [40, 246], [93, 255], [150, 253], [205, 246], [240, 247]]],
    [9, 1, loop(147, 111, 1)],
    [8.5, 0, [[344, 250], [388, 255], [440, 243], [493, 248], [548, 239], [600, 252], [646, 249]]],
    [8.5, 0, [[292, 210], [285, 168], [295, 127], [288, 78], [298, 36], [286, 2], [292, -38]]],
    [8.5, 0, [[292, 286], [298, 327], [287, 367], [295, 410], [284, 450], [297, 488], [291, 520]]],
    [6.5, 0, [[180, 180], [147, 143], [127, 102], [106, 70]]],
    [6.5, 0, [[403, 180], [432, 150], [450, 107], [493, 78], [546, 88], [588, 118], [628, 150]]],
    [6.5, 0, [[182, 317], [150, 347], [128, 382], [106, 424], [128, 470], [118, 518]]],
    [6.5, 0, [[402, 317], [440, 343], [470, 380], [512, 400], [530, 436], [556, 456]]],
    [5.5, 1, walk],
    [5, 0, [[290, 70], [247, 63], [197, 73], [150, 63], [118, 86]]],
    [5, 0, [[291, 87], [337, 73], [383, 63], [427, 63], [472, 93]]],
    [5, 0, [[118, 88], [87, 127], [100, 168], [66, 204], [76, 252]]],
    [5, 0, [[78, 250], [57, 293], [82, 330], [70, 368], [112, 408]]],
    [5, 0, [[472, 93], [498, 137], [480, 180], [502, 215], [493, 248]]],
    [5, 0, [[566, 100], [548, 146], [574, 190], [560, 244]]],
    [5, 0, [[510, 247], [520, 290], [484, 322], [470, 380]]],
    [5, 0, [[112, 408], [150, 418], [193, 403], [240, 423], [290, 413]]],
    [5, 0, [[292, 427], [337, 412], [382, 426], [428, 412], [470, 380]]],
    [5, 0, [[124, 468], [170, 482], [226, 466], [288, 480]]],
    [5, 0, [[210, 24], [250, 12], [292, 18], [340, 2], [392, 24], [430, 62]]],
    ...[[150, 63, 15], [383, 66, 16], [62, 292, 15], [518, 290, 16], [241, 422, 16], [427, 412, 14], [562, 172, 15], [196, 478, 15]].map(([x, y, r]) => [r, 2, [[x, y]]]), // little squares, with something in the middle
  ],
  [
    [11, 0, [[-12, 245], [110, 246], [230, 248]]], [11, 0, [[354, 248], [470, 246], [EAST + 13, 247]]], [11, 0, [[292, NORTH - 12], [292, 70], [292, 200]]], [11, 0, [[292, 296], [292, 420], [292, SOUTH + 12]]],
    [10, 1, loop(147, 111, 0)], [7, 1, loop(244, 190, 0)],
  ],
];
const smooth = (pts, closed) => { // through every bend, a point each ten dots or so
  const n = pts.length, at = i => (closed ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 10)); for (let k = 0; k < m; k++) { const t = k / m; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } }
  out.push(closed ? out[0] : pts[n - 1]); return out;
};
const drawn = [];
/** The streets of one plan (0: the city of the Lusk, and its ruin; 1: the first city), as pieces { a, b, dx, dy, half, from, len, n }. */
export function pieces(plan) {
  return (drawn[plan] ??= PLAN[plan].flatMap(([half, closed, pts], n) => { if (closed === 2) return [{ a: pts[0], b: pts[0], dx: 0, dy: 0, inv: 0, half, from: 0, len: 0, n }]; const line = smooth(pts, closed); let from = 0; return line.slice(1).map((b, i) => { const a = line[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), p = { a, b, dx, dy, inv: 1 / (len * len || 1), half, from, len, n }; from += len; return p; }); }));
}
/** Those that pass a square of the ground: from (x, y), n dots each way, with `more` round it. */
export const passing = (plan, x, y, n, more = 6) => pieces(plan).filter(p => { const m = p.half + more; return Math.max(p.a[0], p.b[0]) + m > x && Math.min(p.a[0], p.b[0]) - m < x + n && Math.max(p.a[1], p.b[1]) + m > y && Math.min(p.a[1], p.b[1]) - m < y + n; });
/** The street a dot is on or beside: how far inside its edge it lies (below 0: outside), how far along it is, and how far across. */
export function nearest(list, x, y) {
  let deep = -1e9, best = null, at = 0, bu = 0, bv = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i], ex = x - p.a[0], ey = y - p.a[1]; let t = (ex * p.dx + ey * p.dy) * p.inv; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const u = ex - p.dx * t, v = ey - p.dy * t, reach = p.half - deep - (best !== null && p.n > best.n ? 1.5 : 0), q = u * u + v * v; // the first street's stones go on where two meet
    if (reach > 0 && q < reach * reach) { deep = p.half - Math.sqrt(q); best = p; at = t; bu = u; bv = v; }
  }
  return best ? { deep, along: best.from + best.len * at, across: (bu * best.dy - bv * best.dx) / (best.len || 1), p: best } : { deep, along: 0, across: 0, p: null };
}
const ways = new Map();
/** Street number n as a list of places, one for every dot of the way. */
export function way(plan, n) { const key = plan * 100 + n; let w = ways.get(key); if (!w) { const len = Math.floor(lengthOf(plan, n)); ways.set(key, w = Array.from({ length: len }, (_, s) => stroll(plan, n, s))); } return w; }
export const streets = plan => PLAN[plan].map((_, n) => n).filter(n => PLAN[plan][n][1] !== 2), closes = (plan, n) => !!PLAN[plan][n][1];
/** The way along street number n, `s` dots from where it starts (there and back again, or round and round): [x, y, going right]. */
export function stroll(plan, n, s) {
  const list = pieces(plan).filter(p => p.n === n), all = list.reduce((a, p) => a + p.len, 0), closed = PLAN[plan][n][1]; let at = closed ? (s % all + all) % all : (s % (all * 2) + all * 2) % (all * 2), back = false; if (!closed && at > all) { at = all * 2 - at; back = true; }
  for (const p of list) if (at <= p.from + p.len) { const t = (at - p.from) / (p.len || 1); return [p.a[0] + (p.b[0] - p.a[0]) * t, p.a[1] + (p.b[1] - p.a[1]) * t, (p.b[0] > p.a[0]) !== back]; }
  const z = list[list.length - 1]; return [...z.b, true];
}
export const squares = plan => pieces(plan).filter(p => !p.len).map(p => [...p.a, p.half]);
export const lengthOf = (plan, n) => pieces(plan).filter(p => p.n === n).reduce((a, p) => a + p.len, 0);
