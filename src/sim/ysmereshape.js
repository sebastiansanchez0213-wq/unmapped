// The outline of Ysmere: where its wall goes. It was built a stretch at a time, round whatever stood there already, so no
// two sides of the city are alike. All in dots of six pixels, counted from the city's old corner (O in ysmere.js).

import { hash, noise } from './tempusnoise.js';

export const MID = [292, 248]; // the middle of the square
/** How far up, down and right the roads of the first city cross the wall; the west gate is at 0. */
export const NORTH = -56, SOUTH = 538, EAST = 664;
/** The corners of the wall, clockwise from the middle of the west gate: [x, y, 1: a tower stands there, 1: from here to the next it runs dead straight]. */
const CORNERS = [
  [0, 245, 0, 1], [0, 196, 1], [34, 150], [48, 92, 1], [98, 48, 1], [168, 40], [206, -2, 1], [238, NORTH, 1, 1], [344, NORTH, 1], [384, -8], [424, 14, 1], [488, 2], [560, 28, 1],
  [618, 74], [646, 132, 1], [638, 186], [EAST, 214, 0, 1], [EAST, 286, 1], [622, 332], [566, 352, 1], [560, 404], [580, 446, 1], [536, 486], [468, 490, 1], [410, 456], [366, 478, 1],
  [344, SOUTH, 1, 1], [240, SOUTH, 1], [176, 556], [112, 536, 1], [84, 486], [92, 436, 1], [50, 404], [14, 360, 1], [0, 300, 0, 1],
];
/** The box that the whole city fits in. */
export const LEFT = -12, TOP = NORTH - 14, RIGHT = EAST + 12, BOTTOM = 570;
/** How thick the wall is, and how far the gate reaches each way from its middle, its tower and its post with it. */
export const THICK = 8, GATE = 23;

const POINTS = CORNERS.flatMap(([ax, ay, , straight], i) => {
  const [bx, by] = CORNERS[(i + 1) % CORNERS.length], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / 10));
  return Array.from({ length: n }, (_, k) => { const t = k / n, w = straight ? 0 : (noise(i * 7.3 + t * len / 24, 1.7, 861) - 0.5) * 8 * Math.sin(t * Math.PI); return [ax + dx * t - dy / len * w, ay + dy * t + dx / len * w]; });
});
/** The outline in pieces of about ten dots: { k, x, y, dx, dy, len, from }. The city lies on their right hand. */
export const SEGS = POINTS.map(([x, y], k) => { const b = POINTS[(k + 1) % POINTS.length], dx = b[0] - x, dy = b[1] - y; return { k, x, y, dx, dy, len: Math.hypot(dx, dy), from: 0 }; });
/** How long the whole wall is. */
export const LONG = SEGS.reduce((a, s) => { s.from = a; return a + s.len; }, 0);

const hit = { off: 0, along: 0, ux: 0, uy: 0 };
/** The nearest place on the outline, of those pieces: how far inside it (u, v) lies (below 0: outside), how far along the wall, and which way the wall runs there. One object, used again and again. */
export function near(list, u, v) {
  let best = 1e18, on = null, at = 0;
  for (let i = 0; i < list.length; i++) { const s = list[i], ex = u - s.x, ey = v - s.y; let t = (ex * s.dx + ey * s.dy) / (s.len * s.len); t = t < 0 ? 0 : t > 1 ? 1 : t; const a = ex - s.dx * t, b = ey - s.dy * t, q = a * a + b * b; if (q < best) { best = q; on = s; at = t; } }
  if (!on) { hit.off = 1e9; return hit; }
  const d = Math.sqrt(best); hit.off = (v - on.y) * on.dx - (u - on.x) * on.dy >= 0 ? d : -d; hit.along = on.from + on.len * at; hit.ux = on.dx / on.len; hit.uy = on.dy / on.len; return hit;
}
/** The pieces that pass a square of the ground: from (x, y), n dots each way, with `more` round it. */
export const passing = (x, y, n, more) => SEGS.filter(s => Math.max(s.x, s.x + s.dx) + more > x && Math.min(s.x, s.x + s.dx) - more < x + n && Math.max(s.y, s.y + s.dy) + more > y && Math.min(s.y, s.y + s.dy) - more < y + n);

// ---- how far everything else is from it
const STEP = 8, FAR = 240, X0 = LEFT - FAR, Y0 = TOP - FAR, GW = Math.ceil((RIGHT - LEFT + FAR * 2) / STEP) + 2, GH = Math.ceil((BOTTOM - TOP + FAR * 2) / STEP) + 2;
let survey = null;
function measure() {
  const g = new Float32Array(GW * GH), n = SEGS.length;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const u = X0 + i * STEP, v = Y0 + j * STEP; let k0 = 0, best = 1e18; for (let k = 0; k < n; k += 3) { const a = SEGS[k].x - u, b = SEGS[k].y - v, q = a * a + b * b; if (q < best) { best = q; k0 = k; } }
    const few = []; for (let k = k0 - 5; k <= k0 + 5; k++) few.push(SEGS[(k + n) % n]); g[j * GW + i] = -near(few, u, v).off;
  }
  return g;
}
/** How many dots outside the wall a place is; below 0 inside it. */
export function edge(u, v) {
  survey ??= measure(); const a = (u - X0) / STEP, b = (v - Y0) / STEP, i = Math.floor(a), j = Math.floor(b);
  if (i < 0 || j < 0 || i >= GW - 1 || j >= GH - 1) return FAR + Math.hypot(Math.max(X0 - u, 0, u - X0 - (GW - 1) * STEP), Math.max(Y0 - v, 0, v - Y0 - (GH - 1) * STEP));
  const p = a - i, q = b - j, o = j * GW + i; return (survey[o] * (1 - p) + survey[o + 1] * p) * (1 - q) + (survey[o + GW] * (1 - p) + survey[o + GW + 1] * p) * q;
}
/** How far round the city a place lies, from the gate and back to it, in dots of wall: the way the sand of the moat runs. */
const turn = (u, v) => Math.atan2(v - MID[1], u - MID[0]), START = turn(...POINTS[0]), TURNS = SEGS.map(s => { const a = turn(s.x, s.y); return a < START ? a + Math.PI * 2 : a; });
export function round(u, v) {
  let a = turn(u, v); if (a < START) a += Math.PI * 2; let lo = 0, hi = TURNS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (TURNS[m] <= a) lo = m; else hi = m - 1; }
  const s = SEGS[lo], end = lo + 1 < TURNS.length ? TURNS[lo + 1] : START + Math.PI * 2; return s.from + s.len * Math.min(1, (a - TURNS[lo]) / (end - TURNS[lo] || 1));
}

// ---- the wall itself
/** How the wall is, this far along it: 0 it stands, 1 it is broken down, 2 it is gone, 3 the gate. Only the ruin (age 0) has lost any of it; the first city (age 2) had none. */
export function wallAt(era, along) {
  const a = Math.min(along, LONG - along); if (era === 2) return 2; if (a < GATE) return 3; if (era === 1 || a < 66) return 0;
  const h = hash(Math.floor(along / 38), 5, 862) % 100; return h < 36 ? 0 : h < 68 ? 1 : 2;
}
/** Every dot of ground under what still stands of the wall, to put(x, y). */
export function wallDots(era, put) {
  const n = SEGS.length; for (const s of SEGS) {
    const few = [-2, -1, 0, 1, 2].map(d => SEGS[(s.k + d + n) % n]), x0 = Math.floor(Math.min(s.x, s.x + s.dx)) - THICK, x1 = Math.ceil(Math.max(s.x, s.x + s.dx)) + THICK, y0 = Math.floor(Math.min(s.y, s.y + s.dy)) - THICK, y1 = Math.ceil(Math.max(s.y, s.y + s.dy)) + THICK;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const h = near(few, x + 0.5, y + 0.5); if (h.off >= 0 && h.off < THICK && wallAt(era, h.along) < 2) put(x, y); }
  }
}
/** The towers on its corners: [left side, foot, wide, deep]. */
export const TOWERS = CORNERS.flatMap(([x, y, tower], i) => {
  if (!tower) return []; const [ax, ay] = CORNERS[i - 1], [bx, by] = CORNERS[(i + 1) % CORNERS.length], u = Math.hypot(x - ax, y - ay), v = Math.hypot(bx - x, by - y), nx = -(y - ay) / u - (by - y) / v, ny = (x - ax) / u + (bx - x) / v, l = Math.hypot(nx, ny) || 1, w = i % 2 ? 20 : 18, deep = i % 2 ? 13 : 11;
  return [[Math.round(x + nx / l * THICK / 2 - w / 2), Math.round(y + ny / l * THICK / 2 + deep / 2), w, deep]];
});
