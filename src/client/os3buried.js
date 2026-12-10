// What lies in Osseon's earth: faces of the dead pressing up through it, hands, skulls, ribs and old roots. They are
// painted straight into the ground tiles as light and shadow on the dirt itself, so they are always there.

import * as M from '../sim/os3/map.js';

const CELL = 4, N = 64;
const GX = 92, GY = 78; // one thing at most to each patch of this many ground squares
const rnd = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };

// tone: below nothing is shadow, above is earth catching the light
function mark(ctx, x, y, tone) {
  ctx.fillStyle = tone < 0 ? `rgba(0,0,0,${Math.min(0.85, -tone)})` : `rgba(128,98,68,${Math.min(0.8, tone)})`;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}
const oval = (ctx, cx, cy, rx, ry, tone) => {
  for (let y = Math.floor(-ry); y <= ry; y++) for (let x = Math.floor(-rx); x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) mark(ctx, cx + x, cy + y, tone);
};
const stroke = (ctx, ax, ay, bx, by, tone, wide = 1) => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay)) || 1;
  for (let i = 0; i <= n; i++) for (let w = 0; w < wide; w++) mark(ctx, ax + (bx - ax) * i / n + w, ay + (by - ay) * i / n, tone);
};

/** A face. `mood`: 0 screaming, 1 asleep, 2 half sunk, 3 staring. */
function face(ctx, cx, cy, mood, seed) {
  const lean = (rnd(seed, 1, 2) - 0.5) * 0.35;
  for (let y = -17; y <= 17; y++) for (let x = -13; x <= 13; x++) {
    if (mood === 2 && y > 3 + Math.sin(x * 0.6 + seed) * 2) continue; // the rest is under
    const u = x - y * lean, wide = y > 4 ? 12 - (y - 4) * 0.45 : 12, e = (u / wide) ** 2 + (y / 16) ** 2;
    if (e > 1) { if (e < 1.35 && u + y > 0) mark(ctx, cx + x, cy + y, -0.4); continue; }
    if (e > 0.72 && rnd(x + seed, y, 3) < (e - 0.72) * 2.6) continue; // dirt over its edges
    mark(ctx, cx + x, cy + y, 0.26 - (u * 0.5 + y * 0.35) / 60);
  }
  const at = (x, y) => [cx + x + y * lean, cy + y];
  for (const s of [-1, 1]) {
    stroke(ctx, ...at(s * 9, -7), ...at(s * 2, -8), 0.38, 1); // the brow
    stroke(ctx, ...at(s * 9, -6), ...at(s * 2, -7), 0.3, 1);
    oval(ctx, ...at(s * 5, -3), 3.8, 2.8, -0.55);
    if (mood === 1) { stroke(ctx, ...at(s * 8, -3), ...at(s * 5, -2), 0.3); stroke(ctx, ...at(s * 5, -2), ...at(s * 2, -3), 0.3); }
    else oval(ctx, ...at(s * 5, -3), 2, 1.6, -0.85);
    if (mood === 3) mark(ctx, ...at(s * 5, -3), 0.8);
    stroke(ctx, ...at(s * 9, 2), ...at(s * 6, 8), -0.35, 2); // hollow cheeks
  }
  if (mood === 2) return;
  stroke(ctx, ...at(0, -5), ...at(0, 3), 0.42, 1); stroke(ctx, ...at(1, -4), ...at(1, 3), -0.4, 1);
  mark(ctx, ...at(-2, 4), -0.7); mark(ctx, ...at(2, 4), -0.7);
  if (mood === 0) {
    oval(ctx, ...at(0, 10), 4.5, 5, -0.85);
    for (let x = -3; x <= 3; x += 2) { mark(ctx, ...at(x, 6), 0.7); mark(ctx, ...at(x, 14), 0.45); }
  } else {
    stroke(ctx, ...at(-5, 9), ...at(0, 8), -0.65); stroke(ctx, ...at(0, 8), ...at(5, 9), -0.65);
    stroke(ctx, ...at(-3, 11), ...at(3, 11), 0.3);
  }
}

function hand(ctx, cx, cy, seed) {
  const side = rnd(seed, 2, 5) < 0.5 ? -1 : 1;
  oval(ctx, cx, cy + 5, 6, 5, 0.26);
  for (const [dx, dy, from] of [[-8, -9, -4], [-3, -13, -2], [3, -13, 1], [8, -9, 4], [11, 3, 5]]) {
    const bx = cx + from * side, tx = cx + dx * side, ty = cy + dy, mx = (bx + tx) / 2 + side * 2, my = (cy + 3 + ty) / 2 - 1;
    stroke(ctx, bx + 1, cy + 4, mx + 1, my + 1, -0.45, 2); stroke(ctx, mx + 1, my + 1, tx + 1, ty + 1, -0.45, 2);
    stroke(ctx, bx, cy + 3, mx, my, 0.34, 2); stroke(ctx, mx, my, tx, ty, 0.3, 2);
    mark(ctx, mx, my, 0.65); mark(ctx, tx, ty, 0.6);
  }
  stroke(ctx, cx - 8, cy + 10, cx + 9, cy + 11, -0.5, 1);
}

function skull(ctx, cx, cy) {
  oval(ctx, cx + 1, cy + 1, 10, 9, -0.45);
  oval(ctx, cx, cy, 9, 8, 0.46);
  for (let y = 6; y <= 12; y++) stroke(ctx, cx - 5, cy + y, cx + 5, cy + y, 0.36);
  oval(ctx, cx - 4, cy + 1, 3, 3, -0.85); oval(ctx, cx + 4, cy + 1, 3, 3, -0.85);
  mark(ctx, cx, cy + 5, -0.85); stroke(ctx, cx - 1, cy + 6, cx + 1, cy + 6, -0.85);
  for (let x = -4; x <= 4; x += 2) stroke(ctx, cx + x, cy + 9, cx + x, cy + 12, -0.7);
  stroke(ctx, cx + 2, cy - 8, cx - 1, cy - 4, -0.7);
}

function ribs(ctx, cx, cy, seed) {
  for (let i = 0; i < 6; i++) {
    const y = cy - 15 + i * 6, long = 13 - Math.abs(i - 2) * 1.6;
    oval(ctx, cx, y, 2, 2, 0.46); mark(ctx, cx, y + 3, -0.6);
    for (const s of [-1, 1]) {
      if (rnd(seed + i, s, 7) < 0.18) continue; // one broken off
      let px = cx + s * 3, py = y;
      for (let k = 1; k <= long; k++) { const nx = cx + s * (3 + k), ny = y + (k / long) ** 2 * 7; stroke(ctx, px, py + 1, nx, ny + 1, -0.45); stroke(ctx, px, py, nx, ny, 0.34); px = nx; py = ny; }
    }
  }
}

function roots(ctx, cx, cy, seed) {
  for (let b = 0; b < 5; b++) {
    let x = cx, y = cy, a = b * 1.26 + rnd(seed, b, 9);
    const long = 12 + rnd(seed, b, 10) * 20;
    for (let k = 0; k < long; k++) {
      a += (rnd(seed + k, b, 11) - 0.5) * 0.8;
      x += Math.cos(a); y += Math.sin(a) * 0.8;
      mark(ctx, x, y, -0.65); mark(ctx, x, y - 1, k < long * 0.6 ? 0.2 : 0);
      if (k < long * 0.3) mark(ctx, x + 1, y, -0.55);
    }
  }
}

const open = (x, y) => {
  const k = M.terrain(x, y);
  return !M.townAt(x, y) && (k === M.WILD || k === M.SAND || k === M.EDGE || k === M.DARK);
};
const found = new Map();
/** What is buried in this patch, if anything: { x, y } in ground squares, and which. */
function buried(gx, gy) {
  const key = gx * 100000 + gy;
  let thing = found.get(key);
  if (thing !== undefined) return thing;
  thing = null;
  if (rnd(gx, gy, 1) < 0.6) {
    const x = gx * GX + 24 + Math.floor(rnd(gx, gy, 2) * (GX - 48)), y = gy * GY + 22 + Math.floor(rnd(gx, gy, 3) * (GY - 44));
    if ([[0, 0], [-18, 0], [18, 0], [0, -20], [0, 20]].every(([dx, dy]) => open((x + dx) * CELL, (y + dy) * CELL))) thing = { x, y, what: rnd(gx, gy, 4), seed: Math.floor(rnd(gx, gy, 5) * 900) };
  }
  found.set(key, thing);
  return thing;
}

/** Paint whatever is buried under tile (tx, ty) into it. */
export function bury(ctx, tx, ty) {
  for (let gy = Math.floor((ty * N - 26) / GY); gy <= (ty * N + N + 26) / GY; gy++) for (let gx = Math.floor((tx * N - 26) / GX); gx <= (tx * N + N + 26) / GX; gx++) {
    const t = buried(gx, gy);
    if (!t) continue;
    const x = t.x - tx * N, y = t.y - ty * N, w = t.what;
    if (w < 0.48) face(ctx, x, y, Math.floor(w / 0.12), t.seed);
    else if (w < 0.62) hand(ctx, x, y, t.seed);
    else if (w < 0.75) skull(ctx, x, y);
    else if (w < 0.87) ribs(ctx, x, y, t.seed);
    else roots(ctx, x, y, t.seed);
  }
}
