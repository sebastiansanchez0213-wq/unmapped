// The swimmer: you, in the water of Fathom. The helmet and everything worn on it is the astronaut's own picture
// (outfitart.js); keeping still you are that whole picture, treading water. Swimming, the suit is painted dot by dot in
// its own colours and sizes from a small figure in space (shoulders, elbows, hips, knees) that does the front crawl, so
// each of the eight ways is its own pose. Also your shadow far below, and your bubbles. Drawing only.

import { drawCrewMember } from './outfitart.js';
import { OUTFITS } from '../sim/crew.js';
import { drawCrab } from './crabart.js';
import { hash } from './dots.js';
import * as L from '../sim/fathomlay.js';

const U = 6, PAD = 8, S = (40 + PAD * 2) * U, CELL = 6, CELLS = 54, OUT = CELL * CELLS, WIDE = OUT / 4, MID = CELLS / 2, flo = Math.floor, TAU = Math.PI * 2, DEG = Math.PI / 180;
export const FRAMES = 12;
// where to cut the standing picture, on the 40 dots it is drawn on: neck line, sides of the body, where the arms and
// trousers end, between the legs; shoulders and hips to turn about
const CUT = {
  right: { neck: 16.7, l: 15.3, r: 24.7, arm: 28, hip: 28.4, mid: 19.8, sh: [[15, 20.3], [25, 20.5]], hips: [[17.6, 27], [22.2, 27]], cx: 20.2, up: 6.2 },
  left: { neck: 17.5, l: 15.8, r: 23.9, arm: 28.6, hip: 28.2, mid: 20.6, sh: [[15.3, 20.8], [24.4, 20.5]], hips: [[18, 27], [22.2, 27.2]], cx: 20, up: 6.2 },
  up: { neck: 17.9, l: 17, r: 24.4, arm: 29.4, hip: 28, mid: 20.3, sh: [[16.4, 21.4], [25, 21.4]], hips: [[18.7, 27], [22.7, 27.5]], cx: 20.8, up: 6.2 },
  down: { neck: 18.3, l: 15.9, r: 24.3, arm: 27, hip: 26.4, mid: 19.4, sh: [[15.6, 20.6], [24.8, 20.4]], hips: [[17.7, 26], [22, 26]], cx: 20.2, up: 6 },
};
const STEP = { right: 1, left: 0, up: 0, down: 0 };
const FACES = ['right', 'right', 'down', 'left', 'left', 'left', 'up', 'right']; // by eighths of a turn, from the right and clockwise
const cuts = new Map(), poses = new Map(), at = v => Math.round((v + PAD) * U);
const sheet = (w, read = false) => { const c = document.createElement('canvas'); c.width = c.height = w; const k = c.getContext('2d', { willReadFrequently: read }); k.imageSmoothingEnabled = false; return [c, k]; };

/** The land picture of an outfit; bare: without the extra it wears. */
function whole(outfit, face, frame, bare = false) {
  const [c, k] = sheet(S, true), o = OUTFITS[outfit], extra = o.extra;
  if (bare) o.extra = 'none';
  try { drawCrewMember(k, outfit, S / 2, S / 2, 40 * U, face, false, frame); } finally { o.extra = extra; }
  return c;
}
/** Keeps only the largest thing on a sheet, so that no crumbs of a neighbour stay on a piece. */
function clean(k) {
  const d = k.getImageData(0, 0, S, S), px = d.data, who = new Int32Array(S * S), todo = []; let best = 0, most = 0, n = 0;
  for (let i = 0; i < who.length; i++) { if (who[i] || px[i * 4 + 3] < 225) continue; let size = 0; who[i] = ++n; todo.push(i); while (todo.length) { const j = todo.pop(); size++; for (const m of [j - 1, j + 1, j - S, j + S]) if (m >= 0 && m < who.length && !who[m] && px[m * 4 + 3] >= 225) { who[m] = n; todo.push(m); } } if (size > most) { most = size; best = n; } }
  for (let i = 0; i < who.length; i++) px[i * 4 + 3] = who[i] === best ? 255 : 0;
  k.putImageData(d, 0, 0);
}
/** The pieces of the standing picture, each on a sheet of the same size, so that a dot keeps its place. */
function pieces(outfit, face) {
  const key = `${outfit} ${face}`; let q = cuts.get(key); if (q) return q;
  const o = OUTFITS[outfit], t = CUT[face], f = STEP[face], loose = o.extra === 'cape' || o.extra === 'scarf', bare = whole(outfit, face, f, true), full = loose ? bare : whole(outfit, face, f);
  const cut = (src, boxes, tidy = true) => { const [c, k] = sheet(S, true); for (const [x0, y0, x1, y1] of boxes) { const a = at(x0), b = at(y0), w = at(x1) - a, h = at(y1) - b; k.clearRect(a, b, w, h); k.drawImage(src, a, b, w, h, a, b, w, h); } if (tidy) clean(k); return c; };
  q = { ...t, all: whole(outfit, face, f), head: cut(full, [[-PAD, -PAD, 40 + PAD, t.neck]], false), body: cut(bare, [[13.4, t.neck - 0.4, 26.4, t.neck + 1.5], [t.l, t.neck + 1.5, t.r, t.hip]]),
    arms: [cut(bare, [[0, t.neck + 1.9, t.l + 0.3, t.arm]]), cut(bare, [[t.r - 0.3, t.neck + 1.9, 40, t.arm]])],
    legs: [cut(bare, [[t.l, t.hip - 1.6, t.mid, t.arm], [0, t.arm, t.mid, 40]]), cut(bare, [[t.mid, t.hip - 1.6, t.r, t.arm], [t.mid, t.arm, 40, 40]])] };
  if (loose) { const [c, k] = sheet(S); k.drawImage(q.all, 0, 0); k.globalCompositeOperation = 'destination-out'; k.drawImage(bare, 0, 0); q.worn = c; }
  if (o.extra === 'horns' && (face === 'left' || face === 'right')) { q.plain = cut(bare, [[-PAD, -PAD, 40 + PAD, t.neck]], false); const [w, h] = sheet(S), [c, k] = sheet(S), M = at(t.cx), D = 3 * U; h.drawImage(full, 0, 0); h.globalCompositeOperation = 'destination-out'; h.drawImage(bare, 0, 0); h.clearRect(0, at(t.neck - 10), S, S); k.drawImage(w, 0, 0, M, S, D, U, M, S); k.drawImage(w, M, 0, S - M, S, M - D, U, S - M, S); q.pair = c; }
  cuts.set(key, q); return q;
}
/** Lays turned pieces back on whole dots: each dot takes the middle one (dark to light) of the colours that fell on it, so no new colour is made. */
function regrid(raw, k) {
  const px = raw.getImageData(0, 0, OUT, OUT).data, got = [];
  for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) {
    got.length = 0; for (const v of [1, 3, 5]) for (const u of [1, 3, 5]) { const i = ((y * CELL + v) * OUT + x * CELL + u) * 4; if (px[i + 3] > 127) got.push([px[i] + px[i + 1] + px[i + 2], i]); }
    if (got.length < 4) continue; got.sort((a, b) => a[0] - b[0]); const i = got[got.length >> 1][1]; k.fillStyle = `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`; k.fillRect(x * CELL, y * CELL, CELL, CELL);
  }
}
let desk = null;
/** Keeping still: the standing picture itself, arms sculling out to the sides, legs pedalling a little. */
function tread(k, index, face, f) {
  const q = pieces(index, face), [, r] = desk ??= sheet(OUT, true), M = OUT / 2 - S / 2, ph = f / FRAMES * TAU, a = Math.sin(ph); r.clearRect(0, 0, OUT, OUT);
  const put = (p, j, by, up = 0) => { r.save(); r.translate(M + (j[0] + PAD) * U, M + (j[1] + PAD - up) * U); r.rotate(by * DEG); r.drawImage(p, -(j[0] + PAD) * U, -(j[1] + PAD) * U); r.restore(); };
  if (q.worn) k.drawImage(q.worn, M, M);
  for (const i of [0, 1]) { const s = i ? -1 : 1, b = Math.sin(ph + (i ? Math.PI : 0)); put(q.legs[i], q.hips[i], s * (4 + 5 * b), Math.max(0, b) * 1.4); }
  for (const i of [0, 1]) put(q.arms[i], q.sh[i], (i ? -1 : 1) * (40 + 17 * a));
  regrid(r, k); k.drawImage(q.body, M, M); if (q.worn && OUTFITS[index].extra === 'scarf') k.drawImage(q.worn, M, M); k.drawImage(q.head, M, M);
}

// ---- the crawl, in space: f ahead, r out to the side of that arm, h up; one round of an arm in eight steps
const HAND = [[22, 0.4, 0.6], [17.4, 1, -2.6], [6.5, 1, -8.6], [-1, 0.4, -9], [-8, 1, -6], [-10.5, 1.4, -0.6], [-4, 3, 4.6], [7.5, 2.4, 6]];
const ELBOW = [[11, 0.6, 0.6], [8.6, 1.2, -0.4], [5, 1.8, -3.4], [1.8, 2.2, -4.6], [-3, 2, -3.8], [-5.2, 2, 0], [-3.6, 3.6, 6.4], [2.6, 3, 6.6]];
const WIDEN = [1.6, 4, 6.6, 6.4, 4.4, 1.6, 3.4, 3]; // how much further out it goes, seen from ahead or behind
const between = (list, u) => { const n = list.length, i = flo(u * n) % n, k = u * n - flo(u * n), a = list[i], b = list[(i + 1) % n]; return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * k) : a + (b - a) * k; };
const GREY = { w: 244, l: 214, s: 162, d: 128 }, DARK = { g: '#5c5e70', k: '#33333c', b: '#17171c' };
const shades = new Map();
/** The greys of the suit, coloured as outfitart.js colours them. */
function suit(outfit, front) {
  const key = `${outfit}${front}`; let p = shades.get(key); if (p) return p; const hex = OUTFITS[outfit].suit, c = hex && [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); p = { ...DARK };
  for (const n in GREY) { const v = GREY[n] * (front ? 0.88 : 1); p[n] = c ? `rgb(${c.map(q => Math.min(255, Math.round(q * v / 205))).join(',')})` : `rgb(${Math.round(v * 0.985)},${Math.round(v * 0.98)},${Math.min(255, Math.round(v * 1.07))})`; } shades.set(key, p); return p;
}

/** One picture of a swimmer. way: 0 to 7, eighths of a turn from the right, clockwise; mode: 'swim', 'fast', 'glide' (let go), 'ride' (in a current), 'dash' or 'tread'; f: 0 to 11. */
export function pose(outfit, way, mode, f, face = null) {
  const index = OUTFITS[outfit] ? outfit : 0, o = OUTFITS[index], key = mode === 'tread' ? `${index} ${face ?? FACES[way]} ${f}` : `${index} ${way} ${mode} ${f}`; let c = poses.get(key); if (c) return c;
  let k; [c, k] = sheet(OUT); poses.set(key, c); if (poses.size > 240) poses.delete(poses.keys().next().value);
  if (mode === 'tread') { tread(k, index, face ?? FACES[way], f); return c; }
  const look = FACES[way], a = way * 45 * DEG, fx = Math.cos(a), fy = Math.sin(a), steep = Math.abs(fy), u = f / FRAMES, wave = Math.sin(u * TAU), pal = suit(index, look === 'down'), q = pieces(index, look), crawl = mode === 'swim' || mode === 'fast';
  const FY = way === 2 ? 0.66 : 0.74, HY = 0.86 - steep * 0.3, X0 = MID - fx * -1.8, Y0 = MID + 1 - fy * -3.6 * FY, roll = crawl ? wave : 0; // roll: the shoulders turn with every stroke
  const see = ([p, r, h]) => [X0 + p * fx - r * fy, Y0 + (p * fy + r * fx * 0.62) * FY - h * HY, p * fy + r * fx + h * 0.12]; // x, y in dots, and how near
  const grid = new Array(CELLS * CELLS).fill(null), jobs = [];
  /** A chunky limb from A to B: lit from above, r dots thick to each side; where it lies over the body it gets a dark edge. */
  const limb = (A, B, r0, r1, tint, o2 = {}) => { const [ax, ay] = A, [bx, by] = B, dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy || 1, R = Math.max(r0, r1) + 1;
    for (let y = flo(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++) for (let x = flo(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) { if (x < 0 || y < 0 || x >= CELLS || y >= CELLS) continue; const px = x + 0.5 - ax, py = y + 0.5 - ay, t = (px * dx + py * dy) / n, tt = Math.max(0, Math.min(1, t)), ex = px - dx * tt, ey = py - dy * tt, d = Math.hypot(ex, ey), r = r0 + (r1 - r0) * tt, i = y * CELLS + x; if (d <= r) grid[i] = tint((-ex * 0.42 - ey * 0.9) / r, tt, t); else if (d <= r + 0.9 && grid[i] && !o2.soft) grid[i] = pal.g; } };
  const cloth = far => (v, t) => { const z = v > 0.42 ? 0 : v > -0.4 ? 1 : 2; return pal[(far ? 'lsd' : 'wls')[z]]; }, sleeve = far => (v, t) => (t > 0.86 ? pal.s : cloth(far)(v, t)), glove = v => (v > 0.5 ? pal.g : pal.k), boot = v => (v > 0.45 ? pal.g : v > -0.5 ? pal.k : pal.b);
  const add = (near, draw) => jobs.push([near, draw]);
  // arms: s is -1 for your left, 1 for your right
  for (const s of [-1, 1]) {
    const v = (u + (s > 0 ? 0 : 0.5)) % 1, sh = [-1.2, s * 4.4, s * roll * -1.6]; let hand, elbow, out = 0;
    if (crawl) { hand = between(HAND, v); elbow = between(ELBOW, v); out = between(WIDEN, v) * steep; } else if (mode === 'glide') { hand = [-10.4, 1.2 + 0.6 * wave, -0.8]; elbow = [-5.2, 1.6, -0.2]; } else { hand = [22, -2.8, 0.4 + 0.3 * wave]; elbow = [11, -0.8, 0.5]; }
    const to = (p, w) => see([sh[0] + p[0], sh[1] + s * (p[1] + out * w), sh[2] + p[2]]), A = see(sh), E = to(elbow, 0.8), H = to(hand, 1), far = s * fx < -0.1, G = [H[0] + (H[0] - E[0]) * 0.32, H[1] + (H[1] - E[1]) * 0.32];
    add((A[2] + H[2]) / 2 + (s * fx) * 4 + (steep > 0.9 ? 0.5 : 0), () => { limb(A, E, 2.5, 2.2, cloth(far)); limb(E, H, 2.2, 2, sleeve(far), { soft: true }); limb(H, G, 2.1, 1.9, glove); });
  }
  // legs: straight behind, close together, kicking from the hip twice as fast as the arms go round
  for (const s of [-1, 1]) {
    let up, bend; if (mode === 'dash') { const e = Math.min(1, u * 1.9); up = e < 0.45 ? -26 * Math.sin(e / 0.45 * Math.PI / 2) : -26 * Math.cos((e - 0.45) / 0.55 * Math.PI / 2) + 12 * Math.sin((e - 0.45) / 0.55 * Math.PI); bend = e < 0.45 ? 70 * e / 0.45 : 70 * Math.max(0, 1 - (e - 0.45) / 0.3); } else { const amp = mode === 'fast' ? 17 : mode === 'swim' ? 12 : 4, w = Math.sin(u * TAU * 2 + (s > 0 ? 0 : Math.PI)); up = (mode === 'swim' || mode === 'fast' ? w : Math.sin(u * TAU) * 0.8) * amp; bend = Math.max(0, w) * amp * 0.9; }
    const hip = [-11, s * 1.9, 0], knee = [hip[0] - 5.2 * Math.cos(up * DEG), s * 1.9, hip[2] + 5.2 * Math.sin(up * DEG)], b = (up + bend) * DEG, foot = [knee[0] - 4.8 * Math.cos(b), s * 1.8, knee[2] + 4.8 * Math.sin(b)], toe = [foot[0] - 3 * Math.cos(b), s * 1.8, foot[2] + 3 * Math.sin(b) - 0.6], [A, K, F2, T] = [hip, knee, foot, toe].map(see), far = s * fx < -0.1;
    add((A[2] + T[2]) / 2 + s * fx, () => { limb(A, K, 2.5, 2.3, cloth(far)); limb(K, F2, 2.3, 2, sleeve(far), { soft: true }); limb(F2, T, 2.3, 1.9, boot); });
  }
  // the body, the chest box, the belt
  { const A = see([-1.8, 0, 0]), B = see([-9, 0, 0]), C = see([-11.6, 0, 0]), w = 4.3; add(-4 * fy, () => {
      limb(see([1, 0, 0]), see([-1.4, 0, 0]), 3.2, 3.2, v => (v > 0.3 ? pal.g : pal.k));
      limb(B, C, 3.7, 3.3, cloth(false)); limb(A, B, w, w - 0.4, (v, t, raw) => (raw > 0.84 && raw <= 1.02 ? pal.b : v < -0.72 ? pal.d : cloth(false)(v, t)));
      const bx = Math.round(A[0] * 0.36 + B[0] * 0.64) - 2, by = Math.round(A[1] * 0.36 + B[1] * 0.64 + (steep < 0.9 ? 0.4 + roll * 0.9 : -1.6)) - 2; for (let y = 0; y < 6; y++) for (let x = -1; x < 6; x++) { const i = (by + y) * CELLS + bx + x; if (grid[i]) grid[i] = x < 0 || x > 4 ? (y < 2 ? pal.s : pal.b) : y === 5 ? pal.b : y === 4 ? pal.s : x > 0 && x < 4 && y > 0 && y < 4 ? (x === 2 || y === 2 ? pal.g : pal.d) : pal.l; } }); }
  // what trails behind you in the water
  if (o.extra === 'cape') add(fy < -0.1 ? 30 : -4 * fy + 0.5, () => { let was = null; for (let j = 0; j <= 20; j++) { const t = j / 20, lift = 3.6 + t * 1.6 + Math.sin(u * TAU - t * 5) * 2 * t, wd = 3.4 + t * 3.6, P = see([-0.6 - t * 19, -wd, lift]), Q = see([-0.6 - t * 19, wd, lift]), n = Math.ceil(Math.hypot(Q[0] - P[0], Q[1] - P[1])) * 2; for (let i = 0; i <= n; i++) for (const m of was ? [0, 0.5] : [0]) { const e = i / n, x = flo((P[0] + (Q[0] - P[0]) * e) * (1 - m) + (was ? (was[0][0] + (was[1][0] - was[0][0]) * e) * m : 0)), y = flo((P[1] + (Q[1] - P[1]) * e) * (1 - m) + (was ? (was[0][1] + (was[1][1] - was[0][1]) * e) * m : 0)); if (x >= 0 && y >= 0 && x < CELLS && y < CELLS) grid[y * CELLS + x] = o.trim; } was = [P, Q]; } });
  if (o.extra === 'scarf') add(-4 * fy + 3.2, () => { limb(see([-0.6, -3, 0.4]), see([-0.6, 3, 0.4]), 1.9, 1.9, () => o.trim); let P = see([-1, 2.6, 2.6]); for (let j = 1; j <= 7; j++) { const t = j / 7, Q = see([-1 - t * 12, 2.6 + Math.sin(u * TAU - t * 4) * 1.4 * t, 3 + Math.sin(u * TAU - t * 5) * 1.8 * t]); limb(P, Q, 1.5, 1.5, () => o.trim, { soft: true }); P = Q; } });
  // the helmet, as it is; swimming to a side you look a little down, and it nods dot by dot, with whatever sits on it
  const [hx, hy] = see([steep > 0.9 ? 6 : 7, 0, 0.8 + roll * 0.4]), flush = () => { for (let i = 0; i < grid.length; i++) if (grid[i]) { k.fillStyle = grid[i]; k.fillRect((i % CELLS) * CELL, flo(i / CELLS) * CELL, CELL, CELL); grid[i] = null; } };
  add(fy < -0.1 ? -4 * fy + 0.1 : 5.6 * fy + 0.2, () => { flush(); const X = Math.round((hx - q.cx - PAD) * U), Y = Math.round((hy - q.neck + q.up - PAD) * U), nod = Math.abs(fx) < 0.1 ? 0 : fy < -0.1 ? -1 : 2; if (!nod) return k.drawImage(q.head, X, Y); const head = q.pair ? q.plain : q.head; if (q.pair) k.drawImage(q.pair, X, Y); for (let x = 0; x < S; x += U) { const v = (x / U - PAD - q.cx) * Math.sign(fx) / 8; k.drawImage(head, x, 0, U, S, X + x, Y + Math.round(v * nod) * U / 2, U, S); } });
  jobs.sort((m, n) => m[0] - n[0]).forEach(j => j[1]()); flush(); return c;
}
/** A pose, its middle at (x, y) on the screen, kept as sharp as the astronaut always is. */
export function draw(ctx, outfit, way, mode, f, x, y, face = null, k = 1) { if (outfit === 'crab') return drawCrab(ctx, x, y, 60 * k, face ?? FACES[way], Math.floor(f / 3), { mode: 'glide', t: f * 9 }); const was = ctx.imageSmoothingEnabled, q = ctx.imageSmoothingQuality; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; const w = WIDE * k; ctx.drawImage(pose(outfit, way, mode, f, face), Math.round(x - w / 2), Math.round(y - w / 2), w, w); ctx.imageSmoothingEnabled = was; ctx.imageSmoothingQuality = q; }

// ---- where everybody is going, worked out from where they were (so it holds for everyone, near or far, carried or not)
const kept = new Map(), air = []; let lastT = 0;
const bubble = (x, y, t, r, up = 0.9, life = 70) => { if (air.length > 240) air.shift(); air.push({ x, y, t, r, up, life: life * (0.7 + Math.random() * 0.6), s: Math.random() * 9 }); };
/** How high the thing under (x, y) stands, 0 to 1: a roof is close below you, the floor is far, the trench has no floor. */
export function below(ws, x, fy) {
  if (x > 16000) return 0; if (L.inTrench(x, fy) || L.rim(x, fy) < 0) return -1; if (L.inBoil(x, fy) || L.inGully(x, fy)) return -0.3; const s = L.stands(x, fy); if (!s) return 0; if (s.hw) return 1;
  return { boulder: 0.8, skull: 0.8, posts: 0.8, vent: 0.7, ribcage: 0.4, rocketshell: 0.6, stall: 0.6, tubes: 0.4, brain: 0.4, tooth: 0.6, barrel: 0.4, staghorn: 0.4, rock: 0.4, clam: 0.3, crates: 0.4 }[s.k] ?? 0.2;
}
/** What we know about a swimmer: heading, stroke, how high they hang. Kept up to date once a tick. */
export function track(o, ws) {
  const t = ws.t ?? 0, f = o.fa ?? {}; let s = kept.get(o.id); if (t < lastT - 5) air.length = 0; lastT = t;
  if (!s || t < s.t || t - s.t > 90 || Math.hypot(o.x - s.x, o.y - s.y) > 240) kept.set(o.id, s = { t, x: o.x, y: o.y, vx: 0, vy: 0, v: 0, a: { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[o.face] ?? 0, ph: 0, up: Math.max(-0.4, below(ws, o.x, o.y + L.FEET)), go: 0, burst: f.burst?.[0] ?? -1, kick: f.kick ?? -1 });
  const n = t - s.t; if (n <= 0) return s; const wx = (o.x - s.x) / n, wy = (o.y - s.y) / n, e = Math.min(1, 0.3 * n); s.vx += (wx - s.vx) * e; s.vy += (wy - s.vy) * e; s.v = Math.hypot(s.vx, s.vy); s.t = t; s.x = o.x; s.y = o.y;
  s.go += ((s.v > 0.9 ? 1 : 0) - s.go) * Math.min(1, 0.16 * n); // (upright again a moment after you stop)
  if (s.v > 0.7) { let d = Math.atan2(s.vy, s.vx) - s.a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.a += Math.max(-0.24 * n, Math.min(0.24 * n, d)); }
  s.up += (Math.max(-0.4, below(ws, o.x, o.y + L.FEET)) - s.up) * Math.min(1, 0.09 * n); s.carried = f.in === 'flow' || f.in === 'stream' || !!f.back; s.fast = !s.carried && (o.keys?.shift && o.moving && s.v > 4.4 || t - (f.burst?.[0] ?? -99) < 22); s.glides = !s.carried && !s.fast && o.moving === false && s.v < 2.6; const was = s.ph; s.ph += n * (s.go < 0.5 ? 0.075 : s.carried ? 0.07 : s.glides ? 0.05 : 0.045 + s.v * 0.031); const stroke = s.go > 0.5 && !s.carried && !s.glides && flo(s.ph / Math.PI) !== flo(was / Math.PI);
  // your breath, and what your feet stir up
  const [hx, hy] = middle(o, s), c = Math.cos(s.a), q = Math.sin(s.a); if (flo(t / 74) !== flo((t - n) / 74)) for (let i = 0; i < 4; i++) bubble(hx + (s.go > 0.5 ? c * 18 : 0) + Math.random() * 10 - 5, hy - 16 + Math.random() * 8 - i * 5, t, i ? 4 : 8, 1, 80);
  if (stroke) for (let i = 0; i < 3; i++) bubble(hx + c * 24 + Math.random() * 10 - 5, hy + q * 20 - 4 + Math.random() * 8 - i * 4, t, i ? 4 : 8, 0.9, 60);
  if (s.v > 1.2 && s.fast && Math.random() < n * 0.4) bubble(hx - c * 28 + Math.random() * 8 - 4, hy - q * 24 + Math.random() * 8 - 4, t, 4, 0.5, 44);
  if ((f.kick ?? -1) !== s.kick) { s.kick = f.kick ?? -1; for (let i = 0; i < 8; i++) bubble(hx - c * 28 + Math.random() * 20 - 10, hy - q * 24 + Math.random() * 14 - 7, t, i % 3 ? 4 : 8, 0.7, 50); }
  if ((f.burst?.[0] ?? -1) !== s.burst) { s.burst = f.burst[0]; const [, bx, by, dx, dy] = f.burst; for (let i = 0; i < 34; i++) { const u = Math.random() * 150, w = Math.random() * 30 - 15; bubble(bx + dx * u - dy * w, by - 14 + dy * u + dx * w, t, i % 4 ? 4 : i % 8 ? 8 : 12, 0.6, 60); } }
  if (f.high > 100 || f.back) for (let i = 0; i < 2; i++) bubble(hx + Math.random() * 40 - 20, hy + 24 + Math.random() * 20, t, i ? 4 : 8, 1.4, 34); return s;
}
const bob = (o, s) => Math.round(Math.sin(s.t / 24 + (o.id ?? 0) * 2) * (s.go > 0.5 ? 1.5 : 3.5));
const middle = (o, s) => [o.x, o.y - 15 - Math.max(0, s.up) * 12 - (o.lift ?? 0) - bob(o, s)];

/** Your shadow: ragged, two steps soft, and far below you; close under you over a roof; none where there is no floor. */
export function shadow(ctx, o, s, x, y) {
  if (s.up < -0.35) return; const far = Math.max(0, s.up), down = 40 - far * 26, k = Math.max(0.4, 1 - (o.lift ?? 0) / 260), flat = s.go > 0.5 ? Math.abs(Math.cos(s.a)) : 0.3, w = Math.round((26 + flat * 30) * k / 4) * 4, h = s.go > 0.5 ? Math.round((3 + (1 - flat) * 5) * k) : 3, off = (v, on) => on - (((Math.round(v) % 4) + 4) % 4), X = off(o.x, x), Y = off(o.y + down, y + Math.round(down));
  for (const [m, a] of [[8, 0.16], [0, 0.26]]) { ctx.fillStyle = `rgba(6,14,52,${a + far * 0.06})`; for (let j = -h; j <= h; j++) { const v = 1 - (j / (h + 0.6)) ** 2, W = Math.max(0, Math.round((w * Math.sqrt(v) * 0.5 + m + (hash(j, 3, 5) - 0.5) * 6) / 4) * 4); if (W && (m || Math.abs(j) < h)) ctx.fillRect(X - W, Y + j * 4, W * 2, 4); } }
}
/** Which picture it is now: [way, mode, frame]. */
function posed(o, s, t) {
  const way = ((Math.round(s.a / (Math.PI / 4)) % 8) + 8) % 8, f = ((flo(s.ph / TAU * FRAMES) % FRAMES) + FRAMES) % FRAMES, d = t - (o.fa?.burst?.[0] ?? -99);
  return s.go < 0.5 ? [6, 'tread', f] : d >= 0 && d < 24 ? [way, 'dash', flo(d / 2)] : [way, s.carried ? 'ride' : s.glides ? 'glide' : s.fast ? 'fast' : 'swim', f];
}
/** The player `o`, whose x, y is at (x, y) on the screen: shadow, then you. Gives back where your middle is. */
export function swimmer(ctx, ws, o, x, y) {
  const s = track(o, ws); shadow(ctx, o, s, x, y); const [mx, my] = middle(o, s), X = Math.round(x + mx - o.x), Y = Math.round(y + my - o.y), [way, mode, f] = posed(o, s, ws.t ?? 0);
  if (o.zapped > 0 && o.zapped % 6 < 3) ctx.globalAlpha = 0.5; if (o.fa?.back) draw(ctx, o.outfit, 6, 'tread', f, X, Y, ['down', 'left', 'up', 'right'][flo((ws.t ?? 0) / 4) % 4]); else draw(ctx, o.outfit, way, mode, f, X, Y, o.face); ctx.globalAlpha = 1; return [X, Y];
}
/** The figure once more and faintly, over the dark, so that you never lose yourself. */
export function again(ctx, ws, o, x, y, a = 0.55) { const s = track(o, ws), [mx, my] = middle(o, s), [way, mode, f] = posed(o, s, ws.t ?? 0); ctx.globalAlpha = a; draw(ctx, o.outfit, way, mode, f, Math.round(x + mx - o.x), Math.round(y + my - o.y), o.face); ctx.globalAlpha = 1; }
/** All the bubbles that are on their way up. */
export function rising(ctx, ws, cx, cy) {
  const t = ws.t ?? 0; for (let i = air.length - 1; i >= 0; i--) {
    const b = air[i], u = t - b.t; if (u > b.life || u < 0) { air.splice(i, 1); continue; } const x = Math.round((b.x + Math.sin(u / 9 + b.s) * 5) / 4) * 4 - Math.round(cx), y = Math.round((b.y - u * b.up) / 4) * 4 - Math.round(cy); if (x < -20 || y < -20 || x > 980 || y > 660) continue;
    const late = u > b.life * 0.8, r = late && b.r > 4 ? b.r - 4 : b.r; ctx.fillStyle = late ? '#8cc8f4' : '#e4f6ff'; ctx.fillRect(x, y, r, r); if (r > 4) { ctx.fillStyle = '#6cb0ec'; ctx.fillRect(x + 4, y + 4, r - 4, r - 4); }
  }
}
