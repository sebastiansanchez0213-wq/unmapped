// Corona: the ground. Four countries of a living heart, each its own material: sheets of muscle laid over one another
// with braids as thick as walls, cushions of plum tissue, scar woven like basketwork and pulled shut with stitches,
// and a bruise in slow bands. The great vessels lie over all of them. 4 pixels a dot, painted in squares as you come.

import { land, tone, mix, hash, noise, fbm, raw, get, rect, picture, D } from './dots.js';
import * as M from '../sim/coronamap.js';
import * as C from '../sim/corona.js';

const N = 32, PAD = 6, W2 = N / 2 + PAD, WIDE = M.MW / 4, TALL = M.MH / 4, DARK = '#22081e';
const mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** The great vessels' wall in each country. */
const PIPE = ['#a03044', '#6a58b8', '#b87488', '#44588c'], GLASS = '#2a1a52';

// ---- lines that wander across the whole map: arcs from edge to edge of big squares, pulled about
const bend = { v: 0, u: 0, a: 0, nx: 0, ny: 0, k: 0 };
function wander(x, y, S, seed, pull, lo) {
  const k = clamp((fbm(x, y, S * 0.9, seed + 5) - lo) * 9, 0, 1); bend.k = k; if (k < 0.12) return null;
  const X = x + (noise(x, y, S * 0.42, seed) - 0.5) * pull, Y = y + (noise(x, y, S * 0.42, seed + 1) - 0.5) * pull, i = Math.floor(X / S), j = Math.floor(Y / S), turned = hash(i, j, seed + 2) > 0.5;
  let a = X - i * S, b = Y - j * S; const sx = turned ? S - a : a, first = sx + b < S; a = first ? (turned ? a - S : a) : turned ? a : a - S; b = first ? b : b - S;
  const r = Math.hypot(a, b) || 1, R = S / 2; bend.v = r - R; bend.a = Math.atan2(Math.abs(b), Math.abs(a)); bend.u = bend.a * R; bend.nx = a / r; bend.ny = b / r; return bend;
}

// ---- the countries
const UP = '#ae3a3a', LOW = '#922c36', ROPE = ['#c04a40', '#b4403c', '#a63638'], STEP = [0, 11, 26, 35, 48, 64];
function muscle(x, y, q) {
  const top = q.m(x, y) > 0.5, calm = q.c(x, y) > 0.45, sway = (noise(x, y, 74, 21) - 0.5) * 40;
  const v = top ? y * 0.92 + x * 0.36 + sway : y * 0.84 - x * 0.52 - sway, u = top ? x * 0.92 - y * 0.36 : x * 0.84 + y * 0.52, base = top ? UP : LOW;
  const o = Math.floor(v / 64), r = v - o * 64; let k = 0; while (r >= STEP[k + 1]) k++; const t = r - STEP[k], w = STEP[k + 1] - STEP[k], id = o * 5 + k, h = hash(id, 3, 22);
  let c = h < 0.3 ? tone(base, -0.07) : h > 0.7 ? tone(base, 0.07) : base;
  const row = Math.floor(t / 2), s = hash(Math.floor((u + row * 9) / 15), id * 9 + row, 23);
  if (t < 1) c = tone(base, calm ? -0.1 : -0.26); else if (t < 2) c = tone(c, calm ? 0.04 : 0.13); else if (t > w - 2.4) c = tone(c, calm ? -0.04 : -0.11); else if (s < 0.13) c = tone(c, calm ? -0.05 : -0.11); else if (s > 0.93) c = tone(c, calm ? 0.05 : 0.11);
  if (top) { if (q.m(x - 2, y - 2) <= 0.5) c = tone(base, 0.3); else if (q.m(x + 2, y + 2) <= 0.5) c = tone(base, -0.4); } else if (q.m(x - 1, y - 2) > 0.5) c = mix(c, DARK, 0.46); else if (q.m(x - 2, y - 5) > 0.5) c = mix(c, DARK, 0.24);
  // a braid of three thick cords
  const b = wander(x, y, 176, 31, 90, 0.47); if (!b || Math.abs(b.v) > 21) return c;
  const A = 8.5 * b.k, hw = 5.6 * b.k; let best = -9, rel = 0, which = 0, near = 99;
  for (let i = 0; i < 3; i++) { const th = b.a * 12 + i * 2.0944, d = b.v - A * Math.sin(th), z = Math.sin(2 * th); if (Math.abs(d) < hw) { if (z > best) { best = z; rel = d / hw; which = i; } } else near = Math.min(near, Math.abs(d) - hw); }
  const lam = -(b.nx * 0.6 + b.ny * 0.8);
  if (best > -9) { const l = lam * rel, col = ROPE[which], f = Math.floor((rel + 1) * hw / 2.4); return Math.abs(rel) > 1 - 1.05 / hw ? tone(col, -0.58) : l > 0.34 ? tone(col, 0.26) : l < -0.42 ? tone(col, -0.24) : hash(Math.floor((b.u + f * 5) / 8), f + which * 7, 24) < 0.26 ? tone(col, -0.12) : col; }
  if (Math.abs(b.v) < A) return tone(LOW, -0.55);
  return near < 1.2 ? tone(LOW, -0.5) : lam * b.v < 0 && near < 5 ? mix(c, DARK, 0.4) : c;
}

const PLUM = ['#6c3f80', '#643c80', '#5a3f86', '#50408a'];
function veins(x, y, q) { // cushions, sewn down between fine blue threads
  const g = q.m(x, y), calm = q.c(x, y) > 0.54, base = PLUM[clamp(Math.floor((g - 0.3) * 10), 0, 3)], S = 17, i = Math.floor(x / S), j = Math.floor(y / S * 1.25);
  let d1 = 1e9, d2 = 1e9, id = 0, lx = 0, ly = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = i + a, r = j + b, X = (p + 0.15 + hash(p, r, 41) * 0.7) * S, Y = (r + 0.15 + hash(p, r, 42) * 0.7) * S / 1.25, d = Math.hypot(x - X, (y - Y) * 1.25); if (d < d1) { d2 = d1; d1 = d; id = hash(p, r, 43); lx = x - X; ly = y - Y; } else if (d < d2) d2 = d; }
  const e = d2 - d1; let c = id < 0.28 ? tone(base, -0.07) : id > 0.74 ? tone(base, 0.07) : base;
  if (e < 1.7) c = tone(base, calm ? -0.1 : -0.27); else if (e < 3.8 && lx + ly < 0) c = tone(c, calm ? 0.05 : 0.15); else if (e < 4.6 && lx + ly > 0) c = tone(c, calm ? -0.03 : -0.1);
  const t = wander(x, y, 46, 51, 30, 0.5); if (t && Math.abs(t.v) < 1.1 * t.k + 0.2) c = hash(Math.floor(t.u / 9), 3, 44) > 0.2 ? '#8a5cc4' : tone('#8a5cc4', -0.2); else if (t && t.v > 0 && t.v < 2.2 * t.k) c = tone(c, -0.16);
  const s = wander(x, y, 158, 61, 80, 0.44); if (s && Math.abs(s.v) < 17) { // the lesser vessels
    const w = 9.5 * s.k, r = Math.abs(s.v) / w, l = -(s.nx * 0.6 + s.ny * 0.8) * s.v / w, col = '#8a4aa4';
    if (r <= 1) { const n = mod(s.u, 30); return r > 1 - 1.1 / w ? tone(col, -0.6) : n < 1.2 ? tone(col, -0.3) : n < 3 ? tone(col, 0.2) : l > 0.45 ? tone(col, 0.32) : l > 0.12 ? tone(col, 0.12) : l < -0.5 ? tone(col, -0.28) : l < -0.2 ? tone(col, -0.12) : col; }
    if (l < 0 && Math.abs(s.v) < w + 5) c = mix(c, DARK, 0.36);
  }
  return c;
}

const ROSE = '#bc7e80', BONE = '#c8948a';
function scar(x, y, q) { // strands in threes, over and under; long seams held shut with thread
  const calm = q.c(x, y) > 0.47, g = q.m(x, y), base = g > 0.55 ? BONE : g < 0.44 ? '#b07278' : ROSE, X = Math.floor(x * 0.95 + y * 0.31 + (noise(x, y, 90, 71) - 0.5) * 36), Y = Math.floor(y * 0.95 - x * 0.31 + (noise(x, y, 90, 72) - 0.5) * 36);
  const i = Math.floor(X / 15), j = Math.floor(Y / 15), flat = (i + j) % 2 === 0, a = mod(flat ? Y : X, 15), b = mod(flat ? X : Y, 15), t = a % 5, h = hash(i * 3 + (a - t) / 5, j, 73);
  let c = h < 0.3 ? tone(base, -0.05) : h > 0.75 ? tone(base, 0.07) : base;
  if (t === 4) c = tone(base, calm ? -0.07 : -0.24); else if (t === 0) c = tone(c, calm ? 0.04 : 0.17); else if (b === 0 || b === 14) c = tone(c, calm ? -0.05 : -0.2); else if ((b === 1 || b === 13) && !calm) c = tone(c, -0.09);
  const s = wander(x, y, 196, 81, 110, 0.43); if (!s || Math.abs(s.v) > 32) return c;
  const v = s.v, av = Math.abs(v), l = -(s.nx * 0.6 + s.ny * 0.8) * Math.sign(v), u = mod(s.u, 25.66), du = u - 12.8, skew = du + v * 0.12, open = 3.4 * s.k, reach = 15 + 3 * hash(Math.floor(s.u / 25.66), 5, 82);
  if (av < reach && Math.abs(skew) < 2.9) return av > reach - 1.2 || Math.abs(skew) > 1.9 ? '#2c2440' : skew < -0.4 ? '#8a84b4' : skew > 1 ? '#4c4670' : Math.floor(v / 2) % 3 === 0 ? '#5a5480' : '#6c668e'; // the thread
  if (av < reach + 3 && Math.abs(skew) < 3.6) return '#7c3444';
  if (Math.abs(skew + 1.4 - 5) < 2 && av < reach) return mix(av < open ? '#6c2438' : c, DARK, 0.34); // and its shadow
  if (av < open) return av < open - 1.3 ? '#7c2c40' : '#9c4454';
  if (av < open + 4.5) return l > 0 ? tone(ROSE, 0.3) : tone(ROSE, -0.2); if (av < open + 6) return tone(ROSE, -0.28);
  const pk = Math.abs(du) - (av - reach) * 0.28; if (av > reach + 3 && av < reach + 13 * s.k && Math.abs(pk) < 0.8) return tone(c, -0.22); // puckers
  return c;
}

const SOUR = ['#262a58', '#34356e', '#46407c', '#5c4a80', '#6e5a72', '#7c7252', '#8c8a48', '#a09a50'];
function bruise(x, y, q) { // slow bands, sour at the rim, ink in the middle
  const g = q.m(x, y) + (noise(x, y, 11, 91) - 0.5) * 0.022, f = (g - 0.27) / 0.058, k = clamp(Math.floor(f), 0, 7), r = f - Math.floor(f), n = fbm(x, y * 1.4, 20, 92), base = SOUR[k];
  const up = q.m(x - 2, y - 2) > q.m(x + 2, y + 2); let c = n > 0.6 ? tone(base, 0.06) : n < 0.4 ? tone(base, -0.07) : base;
  if (k > 0 && k < 7) { if (r < 0.08) c = tone(base, up ? -0.16 : 0.17); else if (r > 0.9) c = tone(base, up ? 0.07 : -0.06); }
  const h = hash(x >> 1, y >> 1, 93); if (h > 0.994) c = tone(base, k > 4 ? -0.3 : 0.2);
  return c;
}
const LANDS = [muscle, veins, scar, bruise];

// ---- one square of ground: what there is to know about it, worked out once
const squares = new Map();
M.vessels.pieces.forEach((s, i) => { s.i = i; s.len = Math.hypot(s[2] - s[0], s[3] - s[1]); }); M.sewers.pieces.forEach((s, i) => { s.i = i; s.len = Math.hypot(s[2] - s[0], s[3] - s[1]); });
const nearTubes = (tubes, px, py, room) => tubes.pieces.length ? [...new Set([[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([a, b]) => tubes.buckets.get(Math.floor((py + b * N * 4) / 600) * 1000 + Math.floor((px + a * N * 4) / 600)) ?? []))].filter(s => { const cx = px + N * 2, cy = py + N * 2, t = clamp(((cx - s[0]) * (s[2] - s[0]) + (cy - s[1]) * (s[3] - s[1])) / (s.len * s.len), 0, 1); return Math.hypot(cx - s[0] - (s[2] - s[0]) * t, cy - s[1] - (s[3] - s[1]) * t) < s[4] + room + N * 3; }) : [];
function look(i, j) {
  const key = j * 1000 + i; let q = squares.get(key); if (q) return q;
  const x0 = i * N, y0 = j * N, px = x0 * 4, py = y0 * 4, half = new Float32Array(W2 * W2), still = new Float32Array(W2 * W2), lands = new Int8Array(W2 * W2);
  const some = [-240, 64, 368].flatMap(a => [-240, 64, 368].map(b => M.biome(clamp(px + a, 0, M.MW - 1), clamp(py + b, 0, M.MH - 1)) % 4)), one = some.every(b => b === some[0]) ? some[0] : -1;
  for (let b = 0; b < W2; b++) for (let a = 0; a < W2; a++) {
    const x = x0 - PAD + a * 2, y = y0 - PAD + b * 2, k = b * W2 + a;
    lands[k] = one >= 0 ? one : M.biome(clamp(x * 4 + (fbm(x, y, 46, 11) - 0.5) * 560 + (hash(x, y, 12) - 0.5) * 14, 0, M.MW - 1), clamp(y * 4 + (fbm(x, y, 46, 13) - 0.5) * 560 + (hash(x, y, 14) - 0.5) * 14, 0, M.MH - 1)) % 4;
    half[k] = fbm(x, y, lands[k] === 3 ? 150 : 104, 15 + lands[k]); still[k] = fbm(x, y, 66, 19);
  }
  const x1 = x0 - PAD, y1 = y0 - PAD, at = (x, y) => ((y - y1) >> 1) * W2 + ((x - x1) >> 1);
  q = { one, m: (x, y) => half[at(x, y)], c: (x, y) => still[at(x, y)], b: (x, y) => lands[at(x, y)], pipes: nearTubes(M.vessels, px, py, 40), mouth: M.mouths.find(m => Math.abs(m[0] - px - 64) < 300 && Math.abs(m[1] - py - 64) < 300), pools: C.landmarksIn(px - 260, py - 40, px + 388, py + 380).filter(l => l.k === 'pool') };
  squares.set(key, q); if (squares.size > 40) squares.delete(squares.keys().next().value); return q;
}
/** The nearest great vessel: how far from its middle, which way out, how far along it, which piece. */
const pipe = { d: 0, nx: 0, ny: 0, t: 0, v: 0, s: null };
function piped(list, px, py) {
  let bd = 1e9; for (const s of list) { const dx = s[2] - s[0], dy = s[3] - s[1], t = clamp(((px - s[0]) * dx + (py - s[1]) * dy) / (s.len * s.len), 0, 1), ox = px - s[0] - dx * t, oy = py - s[1] - dy * t, d = Math.hypot(ox, oy); if (d < bd) { bd = d; pipe.d = d; pipe.nx = ox / (d || 1); pipe.ny = oy / (d || 1); pipe.t = t; pipe.v = (ox * -dy + oy * dx) / s.len; pipe.s = s; } }
  return pipe;
}
/** Windows in the vessels: pieces of wall gone clear. */
const HALF = 100, HIGH = 62;
const lone = s => { const x = s[0] + (s[2] - s[0]) / 4, y = s[1] + (s[3] - s[1]) / 4; return !(M.vessels.buckets.get(Math.floor(y / 600) * 1000 + Math.floor(x / 600)) ?? []).some(o => { if (Math.abs(o.i - s.i) < 2) return false; const t = clamp(((x - o[0]) * (o[2] - o[0]) + (y - o[1]) * (o[3] - o[1])) / (o.len * o.len || 1), 0, 1); return Math.hypot(x - o[0] - (o[2] - o[0]) * t, y - o[1] - (o[3] - o[1]) * t) < 250; }); };
const windowed = s => s.win ??= s.len > 330 && lone(s) && hash(s.i, 7, 101) < (M.biome(clamp(s[0], 0, M.MW - 1), clamp(s[1], 0, M.MH - 1)) === M.VEINS ? 0.6 : 0.14);
const inWindow = (u, v) => Math.max(Math.abs(u) - HALF, Math.abs(v) - HIGH, (Math.abs(u) + Math.abs(v) - HALF - HIGH + 34) * 0.72);
function vessel(x, y, c, q) {
  const px = x * 4 + 2, py = y * 4 + 2, p = piped(q.pipes, px, py), d = p.d + (hash(x >> 1, y >> 1, 102) - 0.5) * 3, l = -(p.nx * 0.6 + p.ny * 0.8) * p.d / 120;
  if (d > 120) return l < 0 && d < 146 ? mix(c, DARK, d < 138 ? 0.42 : 0.22) : l > 0 && d < 125 ? tone(c, -0.2) : c;
  const s = p.s, col = PIPE[q.b(x, y)]; if (d > 115) return tone(col, -0.62);
  const along = p.t * s.len; if (windowed(s)) { const w = inWindow(along - s.len / 4, p.v); if (w < 0) return through(x, y, w); if (w < 5) return tone(col, -0.55); if (w < 13) return l > 0.05 ? tone(col, 0.44) : tone(col, 0.2); if (w < 17) return tone(col, -0.3); }
  const ring = Math.min(mod(along, s.len / 2), s.len / 2 - mod(along, s.len / 2)); if (ring < 11) return tone(col, ring < 7 ? (l > 0.2 ? 0.34 : l < -0.4 ? 0 : 0.16) : -0.34);
  const band = Math.floor((p.v + 120) / 14), n = hash(Math.floor((along + band * 37) / 58), s.i * 20 + band, 103), o = l > 0.62 ? 0.26 : l > 0.3 ? 0.11 : l < -0.66 ? -0.28 : l < -0.36 ? -0.13 : 0; let k = o ? tone(col, o) : col;
  if (mod(p.v + 120, 14) < 4 && n < 0.45) k = tone(k, -0.11); else if (n > 0.93) k = tone(k, 0.07);
  return k;
}
const through = (x, y, w) => (w > -7 ? '#1a1038' : hash(Math.floor((x + y) / 9), y >> 1, 104) < 0.16 ? tone(GLASS, 0.12) : GLASS);

/** A cave mouth: three pale leaves drawn back from the dark. */
function mouth(x, y, c, m) {
  const dx = x * 4 + 2 - m[0], dy = (y * 4 + 2 - m[1]) * 1.3, d = Math.hypot(dx, dy) + (hash(x >> 1, y >> 1, 105) - 0.5) * 5, a = Math.atan2(dy, dx) + 0.5, third = mod(a, 2.0944) / 2.0944, l = -(dx * 0.6 + dy * 0.8) / (d || 1), wall = m[2] === 0 ? '#b03a40' : '#6c4c9c';
  if (d > 178) return d < 186 ? tone(wall, -0.55) : l < 0 && d < 206 ? mix(c, DARK, 0.4) : c;
  if (d > 140) { const r = Math.floor(a * 20 / 6.2832 * 2); return d > 170 ? tone(wall, l > 0 ? 0.3 : 0.06) : d < 146 ? tone(wall, -0.5) : mod(a * 20 / 6.2832 * 2, 1) < 0.12 ? tone(wall, -0.4) : hash(r, 1, 106) < 0.4 ? tone(wall, -0.1) : wall; }
  const lip = 52 + 34 * Math.abs(Math.sin(third * Math.PI)) ** 0.7, pale = '#e2bca4'; // the leaves
  if (d > lip) return third < 0.03 || third > 0.97 ? '#5a1c2c' : d < lip + 7 ? tone(pale, 0.34) : d > 134 ? tone(pale, -0.36) : Math.floor((d - lip) / 15) % 2 ? (l > 0 ? tone(pale, -0.08) : tone(pale, -0.2)) : l > 0 ? pale : tone(pale, -0.12);
  return d > lip - 9 ? '#4a1020' : d > 34 ? '#2a0814' : '#16040c';
}

// ---- the deep: walls of dark flesh in courses, and the stream between them
const BLOOD = ['#5c0c1e', '#7c1426', '#941c2c', '#ac2834', '#c23a40'], WALL = ['#2c0a18', '#380e1e', '#441426', '#1e0612'];
function deep(x, y) {
  const px = x * 4 + 2, py = y * 4 + 2 - C.DY, i = Math.floor(x / N), j = Math.floor(y / N), key = -(j * 1000 + i); let list = squares.get(key); if (!list) { squares.set(key, list = nearTubes(M.sewers, i * N * 4, j * N * 4 - C.DY, 220)); if (squares.size > 40) squares.delete(squares.keys().next().value); }
  const p = list.length ? piped(list, px, py) : null, d = p ? p.d - p.s[4] + (hash(x >> 1, y >> 1, 111) - 0.5) * 6 : 999, l = p ? -(p.nx * 0.6 + p.ny * 0.8) : 0;
  if (p && d < 0) {
    const along = p.t * p.s.len + p.s.i * 40, row = Math.floor((p.v + 130) / 12), h = hash(Math.floor((along + hash(row, 2, 112) * 400) / 74), row, 113), k = clamp(Math.floor(-d / 30), 0, 4); let c = BLOOD[k];
    if (d > -8) return l < 0 ? '#3c0614' : '#4c0a18'; if (h < 0.17) c = BLOOD[Math.min(4, k + 1)]; else if (h > 0.86) c = BLOOD[Math.max(0, k - 1)]; if (h < 0.05 && mod(p.v + 130, 12) < 4) c = '#e8686a'; return c;
  }
  if (d < 8) return '#f0b4a8'; if (d < 26) return l < 0 ? '#d07a78' : '#a84a54'; if (d < 32) return '#5a1828';
  const Y = y + Math.floor(noise(x, y, 60, 117) * 34 + noise(x, y, 17, 118) * 5), b = Math.floor(Y / 9), m = mod(Y, 9), h = hash(Math.floor((x + b * 17) / 38), b, 115), c = d < 90 ? tone(WALL[1], 0.08) : fbm(x, y, 70, 116) > 0.52 ? WALL[1] : WALL[0]; // long folds, one over the next
  if (m === 0) return h < 0.8 ? WALL[3] : c; return m === 1 && h < 0.5 ? tone(c, 0.1) : h < 0.25 ? tone(c, -0.12) : h > 0.86 ? tone(c, 0.06) : c;
}

function colour(x, y) {
  if (y * 4 > C.DY - 1000) return deep(x, y);
  x = mod(x, WIDE); y = mod(y, TALL); const q = look(Math.floor(x / N), Math.floor(y / N)), b = q.b(x, y); let c = null;
  if (q.mouth && Math.hypot(x * 4 - q.mouth[0], (y * 4 - q.mouth[1]) * 1.3) < 150) return mouth(x, y, '#000000', q.mouth);
  c = LANDS[b](x, y, q);
  if (q.one < 0) { const up = q.b(x - 2, y - 2), dn = q.b(x + 2, y + 2); if (dn !== b && dn < b) c = tone(c, -0.42); else if (up !== b && up < b) c = mix(c, DARK, 0.4); else if (up !== b) c = tone(c, 0.26); else if (dn !== b) c = tone(c, -0.3); } // one tissue lies over the next
  for (const l of q.pools) c = pool(x, y, c, l);
  if (q.pipes.length) c = vessel(x, y, c, q);
  return q.mouth ? mouth(x, y, c, q.mouth) : c;
}
/** A dark pool in the bruise, with a stained rim. */
function pool(x, y, c, l) {
  const k = C.inPool(l, x * 4 + 2, y * 4 + 2) + (hash(x >> 1, y >> 1, 121) - 0.5) * 0.05; if (k > 1.5) return c; if (k > 1.32) return tone(c, -0.12); if (k > 1.12) return '#6a5a3c'; if (k > 1) return '#b0a04c'; if (k > 0.94) return '#14122c';
  const n = noise(x * 0.5, y * 1.6, 9, 122); return k > 0.78 ? '#2c2a5c' : y % 5 === 0 && hash(Math.floor((x + y * 3) / 9), y, 123) < 0.24 ? '#5c5aa0' : n > 0.6 ? '#24244e' : '#1c1a40';
}

/** Small things that lie on the ground, in groups. */
function after(x0, y0, n) {
  if (y0 * 4 > C.DY - 1000) return;
  for (let j = Math.floor(y0 / 12) - 1; j <= (y0 + n) / 12; j++) for (let i = Math.floor(x0 / 15) - 1; i <= (x0 + n) / 15; i++) {
    const x = i * 15 + Math.floor(hash(i, j, 131) * 12), y = j * 12 + Math.floor(hash(i, j, 132) * 9), k = hash(i, j, 133); if (x < x0 - 9 || y < y0 - 8 || x > x0 + n + 6 || y > y0 + n + 8 || k > (fbm(x, y, 34, 134) > 0.6 ? 0.55 : 0.012)) continue;
    const wx = clamp(x * 4, 0, M.MW - 1), wy = clamp(y * 4, 0, M.MH - 1), v = M.vessels.at(wx, wy); if ((v && v[1] < 40) || M.mouths.some(m => Math.hypot(m[0] - wx, m[1] - wy) < 230)) continue;
    const b = M.biome(wx, wy) % 4, c = get(x, y) ?? get(x + 2, y + 1); if (!c) continue;
    if (b === 0) { if (k > 0.2) continue; const w = 6 + Math.floor(k * 24); for (let a = 0; a < w; a++) { const h = 2 + Math.floor(hash(x + a, y, 135) * 5), t = a % 3 === 1 ? '#e8b49c' : a % 3 ? '#d0705c' : '#8c2c30'; for (let e = 0; e < h; e++) raw(x + a, y - e, e === h - 1 ? tone(t, 0.3) : t); raw(x + a, y + 1, tone(c, -0.4)); } } // short bristle
    else if (b === 1) { for (let a = 0; k < 0.2 && a < 3; a++) { const p = x + Math.floor(hash(x, a, 136) * 10), s = y + Math.floor(hash(y, a, 137) * 6), t = a ? '#a06cd8' : '#ff9ab0'; rect(p, s, 2, 2, t); raw(p, s, tone(t, 0.4)); rect(p, s + 2, 2, 1, tone(c, -0.4)); } } // beads
    else if (b === 2) { if (k > 0.24) continue; const w = 4 + Math.floor(k * 6), t = '#e8ccb8'; rect(x, y - 2, w, 3, t); rect(x, y - 2, w - 1, 1, tone(t, 0.4)); rect(x + w - 2, y - 1, 2, 2, tone(t, -0.24)); rect(x, y + 1, w + 1, 1, tone(c, -0.46)); if (k < 0.3) { rect(x + w + 2, y, 3, 2, t); rect(x + w + 2, y + 2, 3, 1, tone(c, -0.46)); } } // flakes
    else { rect(x, y, 5, 2, tone(c, -0.26)); rect(x + 1, y - 1, 3, 1, tone(c, 0.3)); if (k < 0.3) { rect(x + 7, y + 2, 3, 2, tone(c, -0.26)); raw(x + 7, y + 1, tone(c, 0.3)); } } // little sags
  }
}
export const ground = land(colour, { n: N, keep: 520, after });

/** One more square a frame, made before you get there. */
const nowhere = { drawImage() {}, imageSmoothingEnabled: false }; let ring = 0, seen = new Set();
export function ahead(cx, cy) {
  const s = N * D, w = 11, h = 8, i0 = Math.floor(cx / s) - 1, j0 = Math.floor(cy / s) - 1;
  for (let k = 0; k < 2 * (w + h); k++) { ring = (ring + 1) % (2 * (w + h)); const r = ring, i = i0 + (r < w ? r : r < 2 * w ? r - w : r < 2 * w + h ? 0 : w - 1), j = j0 + (r < w ? 0 : r < 2 * w ? h - 1 : r < 2 * w + h ? r - 2 * w : r - 2 * w - h), key = `${i},${j}`; if (seen.has(key)) continue; if (seen.size > 400) seen = new Set(); seen.add(key); ground(nowhere, i * s + 1, j * s + 1, 1, 1); return; }
}

// ---- the cells that roll past the windows
const CELLS = [['#e0484c', '#a82438'], ['#d63c4a', '#981e36'], ['#f0dcd0', '#b89aa4']];
const cell = k => picture(`corona cell ${k}`, 28, 28, () => {
  const [c, d] = CELLS[k % 3], turn = k >= 3; for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const a = Math.abs(x - 12.5), b = Math.abs(y - 12.5), e = Math.max(a, b, (a + b) * 0.72), f = turn ? Math.max(a * 0.8, b * 1.2) : Math.max(a * 1.2, b * 0.8); if (e > 12.6) continue; raw(x + 1, y + 1, e > 11.4 ? '#4a0c20' : f < 5 ? (f > 3.9 && x + y < 25 ? tone(d, -0.3) : d) : x + y < 15 ? tone(c, 0.3) : x + y > 34 ? tone(c, -0.26) : c); }
});
export function windows(ctx, cx, cy, clock) {
  const seenW = new Set();
  for (let j = Math.floor((cy - 100) / 600); j <= Math.floor((cy + 740) / 600); j++) for (let i = Math.floor((cx - 100) / 600); i <= Math.floor((cx + 1060) / 600); i++) for (const s of M.vessels.buckets.get(j * 1000 + i) ?? []) {
    if (seenW.has(s.i) || !windowed(s)) continue; seenW.add(s.i); const dx = (s[2] - s[0]) / s.len, dy = (s[3] - s[1]) / s.len, x = s[0] + dx * s.len / 4, y = s[1] + dy * s.len / 4; if (x < cx - 220 || y < cy - 220 || x > cx + 1180 || y > cy + 860) continue;
    const run = 3 * 172; for (let k = 0; k < 3; k++) { const u = mod(clock * 1.5 + s.i * 71 + k * 172, run) - run / 2; if (Math.abs(u) > HALF + 54) continue; const c = cell((s.i + k * 2) % 3 + (Math.floor((u + 999) / 52) % 2 ? 3 : 0)), v = (hash(s.i, k, 107) - 0.5) * 12, X = Math.round((x + dx * u - dy * v) / 4) * 4 - 56 - cx, Y = Math.round((y + dy * u + dx * v) / 4) * 4 - 56 - cy; ctx.drawImage(c, X, Y, 112, 112); }
    const R = 54, X0 = Math.round(x / 4) - R, Y0 = Math.round(y / 4) - R; // the wall again, over whatever is not behind the glass
    const cover = picture(`corona window ${s.i}`, R * 2, R * 2, () => { for (let b = 0; b < R * 2; b++) for (let a = 0; a < R * 2; a++) { const wx = X0 + a, wy = Y0 + b, ox = wx * 4 + 2 - x, oy = wy * 4 + 2 - y, u = ox * dx + oy * dy, v = -ox * dy + oy * dx, w = inWindow(u, v); if (w >= 0) { if (Math.abs(u) < HALF + 116 && Math.abs(v) < 76) raw(a, b, colour(wx, wy)); } else { const g = u + v * 0.9; if (w < -9 && w > -64 && ((g > -52 && g < -40) || (g > -30 && g < -25)) && v < 30) raw(a, b, '#cfc2f0'); } } });
    ctx.drawImage(cover, X0 * 4 - cx, Y0 * 4 - cy, R * 8, R * 8);
  }
}

/** The beat: two bands of lighter tone that cross the whole country, one just behind the other. */
const GAP = 2300, PACE = 9;
export const beating = (x, y, clock) => { const p = mod(x * 0.86 + y * 0.44 - clock * PACE, GAP); return p > GAP - 230 && (p < GAP - 100 || p > GAP - 52); };
export function beat(ctx, cx, cy, clock) {
  for (let y = Math.floor(cy / 16) * 16; y < cy + 640; y += 16) {
    const w = (noise(y, 5, 90, 141) - 0.5) * 190 + (hash(y >> 4, 1, 142) - 0.5) * 22;
    for (const [off, wide, k] of [[-230, 150, 0.07], [-205, 100, 0.07], [-62, 74, 0.06]]) {
      const x0 = (clock * PACE + off - y * 0.44) / 0.86 + w, step = GAP / 0.86, x = Math.floor((cx - wide + mod(x0 - cx + wide, step)) / 4) * 4; if (x > cx + 960) continue; ctx.fillStyle = `rgba(255,214,150,${k})`; ctx.fillRect(x - cx, y - cy, Math.round(wide / 0.86 / 4) * 4, 16);
    }
  }
}
