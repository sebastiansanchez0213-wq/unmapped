// Hush: the sleeper. A hill among other hills, with ledges and trees and a trail over it, until she breathes. Drawing only,
// 4 pixels a dot. She is old and has no eyes: horn in overlapping plates, slits that breathe, feelers that turn to sounds.
// Her back is painted in squares (it is several screens long), once as the hill and once as what was under the earth.

import { land, tone, hash, fbm, grid, on, canvasOf, part, inPoly, rect, raw, get, line, segd, sow, int, rough, picture, stamp } from './dots.js';
import * as M from '../sim/hushmap.js';
import { plant, FOOT_AT } from './hushplants.js';
import { LAND, mass, face as courses } from './hushground.js';

const FUR = '#6f4a76', HORN = '#6a5a8a', WORN = '#a596b2', MOSS = '#2c8488', INK = '#1a0c28', EDGE = '#2c1838', BARK = '#5e4462', [EARTH, GREEN, , STONE] = LAND.valley;
/**
 * Shaggy hair. Locks of uneven width and length lie over each other like thatch, in clumps of close tones, each with a
 * light side and a dark side. Gives [how much lighter or darker, where this lock grows (x, y)]: colour a clump by where
 * the lock grows and its edge goes ragged by itself. `lean` combs it sideways.
 */
function shag(x, y, W = 7, H = 8, n = 0, lean = 0) {
  const r0 = Math.floor(y / H);
  for (let r = r0 - 2; r <= r0; r++) {
    const xx = x + Math.floor(hash(r, n, 110) * W * 4) - lean * (y - r * H), i = Math.floor(xx / W), yr = r * H + Math.floor(hash(i, r, 111) * H * 0.8) - 2, L = H * (1.05 + hash(i, r, 112) * 1.25), v = (y - yr) / L; if (v < 0 || v >= 1) continue;
    const u = xx / W - i - 0.5 + (hash(i, r, 114) - 0.5) * 0.3 * v, half = v < 0.4 ? 0.54 : 0.54 * (1 - ((v - 0.4) / 0.6) ** 1.4); if (Math.abs(u) > half) continue;
    const k = [-0.12, 0, 0.1][Math.floor(hash(i >> 1, r, 113) * 3)], e = 1.15 / W; return [u > half - e ? k - 0.15 : u < e - half && v > 0.15 ? k + 0.13 : v > 0.8 ? k - 0.06 : k, x + lean * (yr - y), yr];
  }
  return [-0.3, x, y]; // the dark between
}
/** Her hair where a lock grows: dirty mauves, near black where it is matted, green where moss has got into it. */
const coat = (x, y) => { const n = fbm(x, y, 17, 83), g = fbm(x + 60, y, 24, 85); return g > 0.62 ? '#3c6468' : n < 0.38 ? '#50365e' : n > 0.62 ? '#866a88' : n > 0.52 ? '#77567c' : FUR; };
const hairy = (x, y, W, H, n, lean = 0) => { const [s, a, b] = shag(x, y, W, H, n, lean); return [coat(a, b), s]; };

// ---- her parts are large, so the shape of each is worked out once, dot by dot, and then looked up
const shape = (inside, x0, y0, x1, y1, col, tex, o) => { const a = Math.floor(x0) - 6, b = Math.floor(y0) - 6, w = Math.ceil(x1) + 8 - a, h = Math.ceil(y1) + 8 - b, m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x + a + 0.5, y + b + 0.5)) m[y * w + x] = 1; part((x, y) => { const p = Math.floor(x) - a, q = Math.floor(y) - b; return p >= 0 && q >= 0 && p < w && q < h && m[q * w + p] === 1; }, [x0, y0, x1, y1], col, tex, o); };
const poly = (pts, col, tex, o) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]); shape((x, y) => inPoly(pts, x, y), Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), col, tex, o); };
const bar = (pts, col, tex, o) => shape((x, y) => { for (let i = 1; i < pts.length; i++) { const [d, t] = segd(x, y, pts[i - 1], pts[i]); if (d <= pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t) return true; } return false; }, Math.min(...pts.map(p => p[0] - p[2])), Math.min(...pts.map(p => p[1] - p[2])), Math.max(...pts.map(p => p[0] + p[2])), Math.max(...pts.map(p => p[1] + p[2])), col, tex, o);

// ---- the hill: shelves of stone one above the other, moss, earth, and the trail that goes over
/**
 * Paints ground whose height at a dot is level(x, y): 0 is nothing there, then one more for every shelf. bare: the earth
 * has come off, and what holds the shelves together is hair.
 */
function terrain(level, bare, step) {
  let at = null, none = true, si = 0, sj = 0; const N = 32, T = 24, W = N / 2 + 6, H = (N + T) / 2 + 4;
  const look = (i, j) => { si = i; sj = j; at = new Int8Array(W * H); none = true; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if ((at[b * W + a] = level(i * N - 6 + a * 2, j * N - T + b * 2))) none = false; };
  const L = (x, y) => at[((y - sj * N + T) >> 1) * W + ((x - si * N + 6) >> 1)];
  return (x, y) => {
    const i = Math.floor(x / N), j = Math.floor(y / N); if (!at || si !== i || sj !== j) look(i, j); if (none) return null;
    const l = L(x, y); let up = 0, k = 0, dark = 0; for (let q = 1; q <= 20; q++) { const h = L(x, y - q); if (h > l) { const t = step(x, l); if (q <= t) { up = t; k = q; } else if (q <= t + 3) dark = 1; break; } }
    if (!l && !up) return null; if (bare && !l) return fringe(x, y, k, up);
    const way = M.trail(M.MOM.x + x * 4, M.MOM.y + y * 4) / 4 + (fbm(x, y, 9, 57) - 0.5) * 11, broken = way < 9 || fbm(x + 40, y * 2, 26, 96) > 0.58; // here the shelf has crumbled to a bank you can walk up
    if (up) {
      if (way < 7) { const s = (k - 1) % 5; return tone(EARTH, s === 0 ? -0.26 : s === 1 ? 0.3 : 0.14); }
      if (k === up && !l) return EDGE; if (!broken) return courses(x, y, k - 1, up, bare ? '#5f4c7c' : STONE, GREEN);
      return tone(GREEN, shag(x, y, 4, 5, 3)[0] * 0.8 - 0.16 - (k > up / 2 ? 0.12 : 0));
    }
    const sy = Math.floor(y / 3), sx = Math.floor((x + 700 + hash(sy, 1, 59) * 4) / 4) * 4 - 700, n = fbm((x >> 1) * 2, (y >> 1) * 2, 16, 46), r = hash(x, y, 44), m = fbm(sx + 92, (sy * 3 + 1) * 1.1, 30, 85) + (hash(x >> 1, y >> 1, 59) - 0.5) * 0.034 - 0.02 * l, green = way > 10 && m > 0.485;
    let c;
    if (way < 9) { c = tone(EARTH, (way < 6 ? 0.2 : 0.13) - (n < 0.44 ? 0.08 : 0)); if (hash(x >> 1, y >> 1, 58) > 0.965) c = tone(EARTH, -0.1); }
    else if (green) c = tone(GREEN, m < 0.497 ? (hash(x, y, 68) > 0.5 ? 0.24 : 0.08) : (n > 0.57 ? 0.09 : n < 0.43 ? -0.12 : 0) + shag(x, y, 4, 5, 3)[0] * (bare ? 0.6 : 0.3) + l * 0.03);
    else if (bare) { const [h, s] = hairy(x, y, 7, 9, 0, 0.12); c = tone(h, s + l * 0.04 - (m > 0.473 ? 0.24 : 0)); }
    else c = tone(EARTH, m > 0.473 ? -0.24 : (n > 0.57 ? 0.09 : n < 0.43 ? -0.12 : 0) + shag(x, y, 6, 7, 1)[0] * 0.3 + l * 0.05);
    if (r < 0.0018) c = tone(c, 0.32); else if (r > 0.9982) c = tone(c, -0.3);
    if (green && fbm(Math.floor(x / 9), Math.floor(y / 9), 2.6, 122) > 0.62 && hash(x, y, 123) > 0.985) return hash(x, y, 124) > 0.5 ? '#d8a8c8' : '#d8d0e4';
    if (L(x - 2, y) < l || L(x + 2, y) < l || L(x, y - 2) < l || L(x, y + 2) < l) return l === 1 && (L(x - 1, y) < l || L(x + 1, y) < l || L(x, y - 1) < l) ? EDGE : broken ? tone(c, 0.12) : bare && way > 9 ? tone(HORN, 0.36) : r > 0.8 ? tone(GREEN, 0.2) : tone(EARTH, 0.44); // the lit lip
    if (L(x - 2, y) > l || L(x + 2, y) > l || L(x, y + 2) > l) return broken ? tone(c, -0.2) : tone(STONE, -0.5);
    return dark ? tone(c, -0.26) : c;
  };
}
/** Hair hanging down her side in points, with clods of earth still in it: k dots below where she stops, of t. */
function fringe(x, y, k, t) {
  const xx = x + Math.floor(hash(y >> 5, 5, 82) * 3), li = Math.floor(xx / 6), u = Math.abs(((xx % 6) + 6) % 6 - 2.5), long = t * (0.5 + hash(li, 3, 82) * 0.5) - u * (1 + hash(li, 4, 82) * 2);
  if (k > long + 1) return null; if (k > long) return EDGE; if (hash(li >> 1, y >> 3, 88) > 0.9) return tone(EARTH, hash(x >> 1, y >> 1, 88) > 0.5 ? 0.1 : -0.16);
  const [h, s] = hairy(x, y, 6, 11, 1); return tone(h, s - 0.1 - (k > long * 0.6 ? 0.14 : 0));
}
const wander = (x, y) => (fbm(x, y, 44, 87) - 0.5) * 0.62 + (hash(x >> 2, y >> 2, 81) - 0.5) * 0.012;
const hill = (x, y) => { const f = mass(x, y); if (f < -0.2 || f + (hash(x >> 2, y >> 2, 81) - 0.5) * 0.07 + (fbm(x, y, 20, 84) - 0.5) * 0.12 <= 0) return 0; const g = f + wander(x, y); return 1 + (g > 0.3) + (g > 0.62) + (g > 0.98); };
const step = (x, l) => (l ? 6 + (hash(Math.floor(x / 23), l, 86) > 0.5 ? 3 : 0) : 11), body = land(terrain(hill, false, step), { n: 32, keep: 420 }), risen = land(terrain(hill, true, (x, l) => (l ? step(x, l) : 20)), { n: 32, keep: 420 });

// ---- what lies round the hill: a long low spur (her tail) and two slabs (her feet)
const TAIL = [[318, 30, 26], [352, 86, 24], [318, 138, 21], [220, 160, 18], [110, 166, 15], [28, 158, 12]];
const PAWS = [[-206, 132, 50, 22], [96, 128, 62, 25]];
const spur = (x, y) => {
  const j = (hash(x >> 2, y >> 2, 89) - 0.5) * 0.16 + (fbm(x, y, 18, 90) - 0.5) * 0.5; let g = -9; for (const [a, b, u, v] of PAWS) g = Math.max(g, 1 - (Math.abs(x - a) / u) ** 2.8 - (Math.abs(y - b) / v) ** 2.8);
  for (let i = 1; i < TAIL.length; i++) { const [d, t] = segd(x, y, TAIL[i - 1], TAIL[i]); g = Math.max(g, 1 - d / (TAIL[i - 1][2] + (TAIL[i][2] - TAIL[i - 1][2]) * t)); } return g + j <= 0 ? 0 : g + j > 0.52 ? 2 : 1;
};
const lying = land(terrain(spur, false, (x, l) => (l ? 5 : 8)), { n: 32, keep: 160 });

export const land3 = { body, risen, lying }; // for measuring

// ---- pictures too large to paint between two frames are painted a part at a time
const slow = new Map();
/** The picture `key`, made of several parts: finished now if it is wanted now, else a part each time work() is called. */
function large(key, w, h, parts) { let s = slow.get(key); if (!s) slow.set(key, s = { g: grid(w, h), parts: [...parts], c: null }); return s; }
const doPart = s => { on(s.g); rough(0.24); s.parts.shift()(); rough(0); if (!s.parts.length) s.c = canvasOf(s.g); };
const wanted = s => { while (!s.c) doPart(s); return s.c; };

const furT = (W = 6, H = 9, n = 5, lean = 0, far = 0) => (x, y) => { const [h, s] = hairy(x, y, W, H, n, lean); return tone(h, s - far); };
/** Tufts of hair sticking out along a line, pointing (dx, dy): put down before the part they grow behind, or over its edge. */
const tufts = (x0, y0, x1, y1, dx, dy, n, long = 7, far = 0) => { const a = Math.atan2(dy, dx), nx = -Math.sin(a), ny = Math.cos(a); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, l = long * (0.5 + hash(i, x0, 126) * 0.9), w = 2.2 + hash(i, y0, 127) * 1.6; poly([[x - nx * w - dx * 3, y - ny * w - dy * 3], [x + dx * l + nx * (hash(i, 7, 128) - 0.5) * 7, y + dy * l + ny * (hash(i, 7, 128) - 0.5) * 7], [x + nx * w - dx * 3, y + ny * w - dy * 3]], tone(coat(x * 3, y * 3), [-0.12, 0, 0.08][i % 3] - far), null, { rag: 0, light: 0.12, shade: 0.2, edge: EDGE }); } };
/** Hair hanging in long uneven rags from a line; y0 and y1 are its two ends. */
const rags = (x0, y0, x1, y1, long, seed = 1, far = 0) => { for (let x = Math.round(x0); x <= x1; x++) { const y = Math.round(y0 + (y1 - y0) * (x - x0) / Math.max(1, x1 - x0)), li = Math.floor((x + hash(x >> 4, seed, 156) * 3) / 5), u = Math.abs(((x % 5) + 5) % 5 - 2), n = Math.round(long * (0.25 + hash(li, seed, 155) * 0.8) * (fbm(x, seed * 9, 14, 157) > 0.42 ? 1 : 0.5) - u * (1 + hash(li, seed, 158) * 3)); for (let k = -3; k < n; k++) { const [h, s] = hairy(x, y + k, 5, 11, 7); raw(x, y + k, tone(h, s - far - (k > n * 0.6 ? 0.18 : 0))); } if (n > 0) raw(x, y + n, EDGE); } };
/** A few blades of grass with their feet in moss. */
const blades = (x, y, n, tall = 11) => { for (let i = 0; i < n; i++) { const h = Math.round(tall * (0.45 + hash(i, x, 159) * 0.65)), a = (i - n / 2) * 0.35 + (hash(i, y, 159) - 0.5) * 3, q = x + i * 2 - n, c = tone(MOSS, [-0.16, 0, 0.16, 0.3][i % 4]); line(q + 1, y + 2, q + a + 1, y - h + 1, tone(MOSS, -0.45)); line(q, y + 2, q + a, y - h, c); } for (let i = -n - 3; i < n + 3; i++) { let q = y - 3; while (q < y + 9 && !get(x + i, q + 1)) q++; const d = 2 + Math.floor(hash(i >> 1, x, 158) * 5); for (let k = 0; k < d; k++) raw(x + i, q + k, tone(MOSS, k === d - 1 ? -0.35 : shag(x + i, q + k, 3, 5, 3)[0])); } };
/** Lichen in patches on whatever is painted, inside a box. */
const lichen = (x0, y0, x1, y1, seed, cut = 0.64) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (get(x, y) && fbm((x >> 1) * 2, y, 15, seed) + (hash(x >> 1, y >> 1, seed) - 0.5) * 0.06 > cut) raw(x, y, tone(MOSS, shag(x, y, 3, 5, 3)[0] - 0.1)); };
/** Horn: it grew in rings, one a year or one an age, and has cracked across them. (u, v) points along its growth. */
const horn = (seed, u = 0.93, v = -0.36, far = 0) => (x, y, c) => {
  const q = x * u + y * v + (fbm(x, y, 13, seed) - 0.5) * 8 + 400, r = Math.floor(q / 6), m = q - r * 6, h = hash(r, seed, 140); if (m < 1.1) return tone(c, -0.34 - far);
  const s = x * v - y * u + 990 + hash(r, seed, 142) * 33, a = Math.floor(s / 11); if (s - a * 11 < 1 && hash(a, r, seed) > 0.45) return tone(c, -0.28 - far);
  return tone(c, (h < 0.3 ? -0.13 : h > 0.7 ? 0.09 : 0) + (m < 2.2 ? 0.16 : 0) + (hash(x >> 1, y >> 1, seed) > 0.94 ? -0.12 : 0) - far);
};
/** Moss lying along the top of whatever is painted so far, from x0 to x1, hanging down in rags. */
const overgrown = (x0, x1, y1, seed, thick = 9) => { for (let x = x0; x <= x1; x++) { let y = 0; while (y < y1 && !get(x, y)) y++; if (y >= y1) continue; const g = fbm(x, seed, 15, 143); if (g < 0.4) continue; const n = Math.round((g - 0.36) * thick * 3.2 * (0.5 + hash(x >> 1, seed, 144) * 0.7)); if (hash(x, 3, 145) > 0.5) raw(x, y - 1, tone(MOSS, 0.3)); for (let k = 0; k < n; k++) raw(x, y + k, tone(MOSS, k > n - 2 ? -0.4 : shag(x, y + k, 3, 5, 3)[0] + (k < 2 ? 0.22 : 0))); } };

// ---- her head, looking west: a long blunt boulder. The ground it lies on is at row 172
export const HEAD = { w: 218, h: 190, foot: 172 };
const SLITS = [0, 1, 2, 3, 4, 5].map(i => [146 + i * 10, 104 - i * 2 + (i % 2) * 2, 22 + [2, 6, 7, 5, 3, 0][i]]);
/** Where her breath comes out, in dots from the head picture's corner. */
export const BREATH = SLITS.map(([x, y, h]) => [x, y + h / 2]);
/** Where a feeler grows, in dots from the head picture's corner, and which kind it is. */
export const FEELERS = [[22, 148, 1], [31, 156, 4], [44, 161, 2], [51, 165, 3], [63, 166, 0], [78, 169, 1], [84, 166, 4], [97, 169, 3], [104, 169, 2], [119, 168, 1], [127, 168, 4], [141, 167, 0], [153, 163, 3]];
/** mood: 'sleep' (a boulder), 'open' (listening), 'calm', 'roar'. */
function headParts(mood) {
  const gap = mood === 'roar' ? 15 : mood === 'open' ? 2 : 0, wide = { sleep: 0, calm: 1, open: 2, roar: 3 }[mood], J = (x, y) => [x, y + Math.round(gap * (1 - x / 180))];
  const P = [ // the plates, from the back of her head to the blunt end of it
    [[216, 104], [210, 70], [190, 47], [166, 38], [148, 46], [140, 84], [144, 122], [172, 144], [212, 138]], [[146, 78], [164, 56], [158, 38], [140, 29], [118, 35], [104, 52], [100, 86], [108, 116], [130, 128], [148, 112]],
    [[108, 80], [124, 62], [120, 46], [100, 45], [80, 57], [68, 74], [68, 102], [80, 126], [104, 130], [118, 108]], [[76, 90], [88, 74], [82, 60], [64, 66], [44, 78], [34, 92], [36, 116], [48, 134], [72, 136], [84, 116]], [[46, 104], [56, 92], [48, 78], [28, 88], [14, 102], [7, 116], [9, 130], [18, 138], [42, 139], [52, 124]],
  ], hid = mood === 'sleep', C = hid ? ['#52427e', '#5a4a88', '#625292', '#5c4c8a', '#665694'] : ['#5d4e7c', HORN, '#74648e', '#6c5c86', '#7d6e94'], top = (p, i) => { for (let x = Math.min(...p.map(q => q[0])) + 1; x < Math.max(...p.map(q => q[0])); x++) { let y = 20; while (y < 144 && !inPoly(p, x + 0.5, y + 0.5)) y++; if (y >= 144) continue; const g = fbm(x + i * 40, i, 13, 163), n = Math.round((g - 0.3) * 30 * (0.45 + hash(x >> 1, i, 164) * 0.8)); if (g < 0.34) { raw(x, y, tone(STONE, 0.5)); continue; } raw(x, y - 1, tone(GREEN, 0.26)); for (let k = 0; k < n; k++) if (get(x, y + k)) raw(x, y + k, k > n - 2 ? tone(GREEN, -0.42) : tone(GREEN, shag(x, y + k, 3, 5, 3)[0] + (k < 2 ? 0.16 : 0))); } };
  return [
    () => { if (hid) return; rags(146, 146, 214, 138, 38, 2); tufts(206, 70, 212, 134, 1, 0.8, 9, 9); },
    () => { if (gap > 4) { poly([J(16, 138), [60, 138], [120, 141], [170, 146], [170, 152], J(112, 146), J(60, 142), J(20, 140)], '#140a20', null, { light: 0, shade: 0, rag: 0 }); for (let x = 30; x < 140; x += 3) { const l = Math.round(gap * (1 - x / 180) * (0.5 + hash(x, 1, 146) * 0.45)); line(x, 137, x - 1, 137 + l, x % 2 ? '#8a7a96' : '#5e4c70'); } } // no teeth: a comb of horn
      poly([J(14, 139), J(60, 141), J(112, 145), [166, 150], [182, 158], [170, 169], J(130, 171), J(80, 171), J(40, 168), J(20, 158)], hid ? '#4c3d74' : '#54456f', horn(11, 0.3, -0.95), { edge: EDGE }); },
    () => { poly([[14, 118], [40, 84], [90, 56], [150, 40], [196, 56], [212, 100], [208, 140], [160, 149], [100, 143], [40, 139], [16, 137]], hid ? '#443468' : '#4a3a62', hid ? horn(12, 0.1, 0.98) : furT(5, 7, 6, 0.3), { edge: EDGE }); },
    ...P.map((p, i) => () => { poly(p, C[i], horn(20 + i, i === 0 ? 0.7 : 0.9, i === 0 ? -0.7 : -0.42), { light: 0.3, shade: 0.26, edge: EDGE }); for (let k = 3; k < 5; k++) { const [a, b] = [p[k], p[k + 1]]; if (!hid) line(a[0], a[1] + 1, b[0], b[1] + 1, WORN); } if (hid) top(p, i); }), // worn pale where the edge has rubbed
    () => { // the row of slits she breathes through
      for (const [x, y, h] of SLITS) for (let k = 0; k < h; k++) { const u = Math.round(k * 0.34), w = wide === 0 ? 1 : k < 2 || k > h - 3 ? 1 : wide + 1; rect(x + u - 1, y + k, 1, 1, tone(HORN, 0.34)); rect(x + u, y + k, w, 1, wide > 1 && k > 3 && k < h - 4 ? '#24344c' : INK); rect(x + u + w, y + k, 1, 1, tone(HORN, -0.36)); if (wide > 1 && k > 3 && k < h - 4) rect(x + u, y + k, 1, 1, INK); } },
    () => { // the seam of her mouth, old scars, and the grooves that rope has worn
      let y = 137, d = 0; for (let x = 13; x < 166; x++) { if (x % 4 === 0) { const to = 137 + (x - 10) * 0.075 + (fbm(x, 4, 17, 147) - 0.5) * 7; d = Math.abs(to - y) < 0.7 ? 0 : Math.sign(to - y); } y += d * (x % 2); rect(x, Math.round(y), 1, gap ? 1 : hash(x >> 2, 9, 147) > 0.35 ? 2 : 1, x > 140 && x % 5 === 0 ? tone(HORN, -0.4) : INK); if (hash(x >> 3, 6, 147) > 0.4) rect(x, Math.round(y) - 1, 1, 1, tone(HORN, 0.2)); if (hash(x, 7, 147) > 0.95) line(x, y, x + 3, y + 6, tone(HORN, -0.5)); }
      for (const [a, b, c, d] of [[62, 82, 80, 106], [68, 80, 87, 103], [75, 79, 92, 97], [120, 60, 134, 92], [186, 62, 200, 86]]) { line(a, b, c, d, WORN); line(a + 1, b, c + 1, d, tone(HORN, -0.4)); }
      for (const [x, w] of [[62, 3], [104, 2]]) for (let k = 0; k < 92; k++) { const q = x + Math.round(((k - 50) / 46) ** 2 * 13 + Math.sin(k * 0.16) * 1.2 - 6), p = 46 + k; if (!get(q, p) || p > 137 ) continue; rect(q, p, w, 1, k % 7 === 0 ? '#54446c' : '#43345a'); rect(q - 1, p, 1, 1, tone(HORN, 0.34)); if (hash(k >> 1, x, 149) > 0.93) rect(q, p, 2, 1, '#a87c34'); }
    }, () => { lichen(8, 60, 60, 136, 31, hid ? 0.58 : 0.66); lichen(60, 40, 212, 100, 33, hid ? 0.6 : 0.67); if (hid) lichen(60, 100, 212, 146, 37, 0.55); },
    () => { overgrown(18, 70, 120, 3, 7); overgrown(70, 208, 120, 5, 11); for (const [x, y, n, h] of [[86, 57, 9, 13], [116, 37, 7, 10], [176, 43, 11, 15], [205, 66, 7, 11], [42, 82, 8, 9], [150, 40, 5, 7]]) blades(x, y, n, h); },
    () => { if (hid) poly([[166, 150], [210, 136], [217, 150], [214, 166], [196, 171], [168, 170]], "#4c3d74", horn(13, 0.2, 0.98), { edge: EDGE }); else rags(158, 150, 210, 143, 26, 5); lichen(20, 140, 216, 170, 35, hid ? 0.52 : 0.6); for (let x = 24; x < 170; x += 1) if (fbm(x, 9, 9, 149) > 0.56) { let y = 150; while (y < 189 && get(x, y)) y++; const n = 2 + Math.floor(hash(x >> 1, 2, 149) * 7); for (let k = -3; k < n; k++) raw(x, y + k, tone(MOSS, k > n - 2 ? -0.42 : -0.2 + shag(x, k + 20, 3, 5, 3)[0])); } },
  ];
}
export const head = mood => large(`head ${mood}`, HEAD.w, HEAD.h, headParts(mood));

/** What grows from her brow: root or antler, nobody could say. Moss hangs from it and small trees stand on it. */
const antlerParts = far => {
  const c = far ? tone(BARK, -0.3) : BARK, wood = (x, y, k) => tone(k, ((x * 2 + y + Math.floor(fbm(x, y, 9, 150) * 12)) % 7 < 2 ? -0.24 : 0) + (hash(x >> 1, y >> 1, 151) > 0.9 ? 0.16 : 0)), m = far ? tone(MOSS, -0.28) : MOSS, o = { light: 0.26, shade: 0.24, edge: EDGE };
  const hang = (x, y, n) => { for (let i = 0; i < n; i++) { const l = 4 + Math.floor(hash(i, x, 152) * 11); for (let k = -2; k < l; k++) raw(x + i, y + k + Math.round(i * 0.2), tone(m, k < 0 ? 0.26 : k > l - 2 ? -0.4 : shag(x + i, y + k, 3, 5, 3)[0])); } };
  const tree = (x, y, h) => { line(x, y, x + 1, y - h, tone(c, -0.3), 2); const t = y - h, w = h * 0.55; for (const [d, k] of [[-1, -0.12], [1, -0.05], [0, 0.1]]) poly([[x + d * w * 0.3 - w * 0.5, t + 1], [x + d * w * 0.3, t - h * 0.34], [x + d * w * 0.4 + w * 0.5, t + 1], [x + d * w + w * 0.2, t + h * 0.42], [x + d * w, t + h * 0.18], [x + d * w - w * 0.3, t + h * 0.36], [x + d * w * 0.3 - w * 0.2, t + h * 0.12]], tone(m, k), (a, b, q) => tone(q, shag(a, b, 2, 7, 3)[0]), { edge: tone(m, -0.6), light: 0.2 }); };
  return [
    () => { bar([[52, 64, 3.4], [36, 50, 2.6], [40, 32, 1.6]], c, wood, o); bar([[50, 66, 2.6], [30, 68, 2], [16, 56, 1.2]], c, wood, o); bar([[100, 46, 2.8], [122, 40, 2.2], [136, 24, 1.3]], c, wood, o); bar([[94, 70, 2.6], [118, 72, 2], [138, 62, 1.1]], c, wood, o); bar([[95, 24, 1.8], [80, 13, 1.2]], c, wood, o); },
    () => { bar([[72, 112, 9], [77, 92, 7], [94, 72, 5.4], [102, 48, 4.4], [95, 26, 3], [106, 8, 1.4]], c, wood, o); bar([[76, 92, 5], [64, 76, 4], [50, 63, 3.2]], c, wood, o); },
    () => { hang(20, 66, 14); hang(56, 70, 9); hang(104, 45, 13); hang(110, 72, 16); hang(74, 100, 8); tree(37, 49, 19); tree(121, 40, 24); tree(97, 25, 14); tree(27, 68, 13); blades(66, 78, 5, 7); blades(96, 74, 4, 6); },
  ];
};
export const antler = far => large(`antler ${far}`, 146, 116, antlerParts(far));
const ROOT = 110;
/** Where the two of them stand, in dots from the head picture's corner. */
export const BROW = [[176, 50, true], [138, 40, false]];

/** One feeler, hanging from its top middle, knotted like a root. lean: -2 (reaching west) to 2 (reaching east). k: 0 to 4. */
export const feeler = (k, lean) => picture(`hush feeler ${k} ${lean}`, 84, 62, () => { const n = [46, 30, 58, 38, 22][k]; let x = 41, y = 1, a = [0.3, -0.4, 0.1, -0.2, 0.5][k]; for (let i = 0; i < n; i++) { const u = i / n, w = u < 0.22 && k !== 4 ? 3 : u < 0.62 ? 2 : 1; for (let q = -1; q <= w; q++) if ((q >= 0 && q < w) || !get(x + q, y)) raw(x + q, y, q < 0 || q === w ? EDGE : u > 0.9 ? '#9cc8c0' : tone('#75587a', (hash(i >> 1, k, 162) > 0.8 ? -0.3 : q === 0 ? 0.22 : 0) - u * 0.12)); if (i === (n >> 1) && k % 2 === 0) for (let j = 1; j < 9; j++) raw(x + (k ? -j : j), y + (j >> 1), j > 7 ? '#9cc8c0' : '#6a4e70'); a += lean * 0.03 * (0.3 + u * 1.5) + Math.sin(i * (0.24 + k * 0.05) + k * 2) * 0.13; const s = Math.max(-1.35, Math.min(1.35, a)); x += Math.sin(s); y += Math.max(0.3, Math.cos(s)); } });
// ---- the rest of her, for when she stands
const legParts = far => { const d = far ? 0.26 : 0, x = 32; return [
  () => { for (const s of [-1, 1]) tufts(x + s * 17, 8, x + s * 15, 60, s * 0.5, 1, 7, 12, d); poly([[x - 21, 0], [x + 21, 0], [x + 17, 30], [x + 16, 74], [x - 16, 74], [x - 17, 30]], FUR, furT(6, 11, 5, 0, d), { rag: 0.8, light: 0.12, shade: 0.24, edge: EDGE }); rags(x - 17, 66, x + 17, 66, 14, far ? 4 : 3, d); },
  () => { for (const [y, w, h, i] of [[96, 25, 14, 3], [86, 21, 13, 2], [76, 18, 13, 1], [66, 17, 12, 0]]) poly([[x - w, y + h], [x - w + 2, y + 2], [x - w * 0.4, y], [x + w * 0.5, y + 1], [x + w - 1, y + 3], [x + w, y + h - 1]], tone(['#5d4e7c', HORN, '#74648e', '#7d6e94'][i], -d), horn(40 + i, 0.2, 0.98), { light: 0.26, shade: 0.28, edge: EDGE }); for (const a of [-9, 6]) { rect(x + a, 100, 2, 11, EDGE); rect(x + a + 2, 101, 1, 9, tone(HORN, 0.2 - d)); } }, // shelf on shelf, and blunt stone toes
  () => { for (let k = -20; k < 21; k++) if (fbm(k + 50, far ? 3 : 7, 8, 153) > 0.5) { const n = 2 + Math.floor(hash(k, 1, 153) * 6); for (let q = 0; q < n; q++) { const y = 70 + (Math.abs(k) >> 3) + q; if (get(x + k, y)) raw(x + k, y, tone(MOSS, shag(x + k, y, 3, 5, 3)[0] - d - (q > n - 2 ? 0.3 : 0))); } } rags(x - 16, 60, x + 16, 60, 22, far ? 8 : 7, d); },
]; };
export const leg = far => large(`leg ${far}`, 64, 114, legParts(far));
const mane = (a, b, c, d, n, l) => rags(a, b, c, d, l * 1.5, n), scale = (x, y, w, s) => poly([[x - w, y + 6], [x - w * 0.6, y - 5], [x + w * 0.3, y - 8], [x + w, y - 1], [x + w * 0.8, y + 10], [x - w * 0.2, y + 12]], s % 2 ? HORN : '#74648e', horn(50 + s, 0.8, -0.6), { light: 0.3, edge: EDGE });
export const neck = () => large('neck', 124, 128, [() => { mane(16, 96, 118, 74, 13, 26); tufts(12, 66, 20, 96, -1, 0.7, 4, 8); }, () => bar([[106, 34, 42], [62, 64, 37], [46, 76, 35]], FUR, furT(6, 10, 5, 0.25), { rag: 0.8, light: 0.12, shade: 0.24, edge: EDGE }), () => { scale(112, 10, 17, 0); scale(88, 24, 17, 1); scale(66, 40, 16, 2); scale(46, 54, 14, 3); overgrown(20, 120, 90, 8, 6); mane(30, 84, 112, 66, 10, 16); }]);
/** Her neck reaching all the way down, for when she is up and her head is not. */
export const neckDown = () => large('neck down', 114, 162, [() => { tufts(28, 64, 24, 126, -0.8, 1, 7, 13); mane(40, 140, 96, 96, 9, 20); }, () => bar([[92, 26, 40], [62, 74, 35], [54, 128, 31]], FUR, furT(6, 10, 5, 0.15), { rag: 0.8, light: 0.12, shade: 0.24, edge: EDGE }), () => { scale(84, 12, 17, 0); scale(62, 32, 16, 1); scale(46, 58, 14, 2); scale(38, 86, 13, 3); overgrown(20, 110, 90, 8, 6); mane(36, 120, 90, 80, 8, 15); }]);
export const tailUp = s => large(`tail ${s}`, 96, 128, [() => { tufts(12, 34, 56, 40, 0.1, 1, 7, 13); tufts(76, 48, 68, 86, 0.8, 1, 5, 9); bar([[8, 22, 15], [44, 26 + s * 4, 13], [66, 58 + s * 8, 10], [60 + s * 10, 90, 7]], FUR, furT(6, 9, 5), { rag: 0.8, light: 0.12, shade: 0.24, edge: EDGE }); }, () => { scale(14, 12, 13, 0); scale(36, 16 + s * 2, 12, 1); scale(56, 32 + s * 5, 10, 2); scale(66, 54 + s * 8, 8, 3); overgrown(6, 74, 60, 4, 5); rags(52 + s * 12, 92, 70 + s * 12, 92, 40, 11); }]);

/** Pieces of her still to paint: call while there is time to spare. */
export const jobs = () => [head('sleep'), antler(false), antler(true), head('open'), leg(false), leg(true), neck(), neckDown(), head('calm'), head('roar'), tailUp(0), tailUp(1), tailUp(-1)];
let blank = null, next = 0; const BARE = [], IN = [0, 8, 16, 24, 32]; for (let j = -9; j < 10; j++) for (let i = -11; i < 13; i++) if (IN.some(a => IN.some(b => mass(i * 32 + a, j * 32 + b - 20) > -0.1 || mass(i * 32 + a, j * 32 + b) > -0.1))) BARE.push([i, j]);
/** soon: it will not be long before she stands up, so paint what is under the earth as well, a square at a time. */
export const work = soon => { const s = jobs().find(q => !q.c); if (s) { doPart(s); return true; } if (!soon || next >= BARE.length) return false; blank ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d'); const [i, j] = BARE[next++]; risen(blank, i * 128, j * 128, 1, 1); return true; };

const put = (ctx, c, x, y) => { ctx.imageSmoothingEnabled = false; if (x < 960 && y < 640 && x + c.width * 4 > 0 && y + c.height * 4 > 0) ctx.drawImage(c, x, y, c.width * 4, c.height * 4); };
const four = v => Math.round(v / 4) * 4;
/** The feelers under her jaw. toward: how far to the west (-1) or the east (1) the last sound was; beat makes them sway. */
function feelers(ctx, x, y, toward, beat, gap = 0) { FEELERS.forEach(([a, b, k], i) => { const l = Math.max(-2, Math.min(2, Math.round(toward * 2 + Math.sin(beat * 0.016 + i * 1.9) * 0.9))); put(ctx, feeler(k, l), x + (a - 41) * 4, y + (b + Math.round(gap * (1 - a / 180))) * 4); }); }
/** Her breath: flat rags of mist from each slit, u from 0 to 1 through the breath, drifting the way she lies. */
export function mist(ctx, x, y, u, big = 1) {
  if (u <= 0 || u >= 1) return; ctx.fillStyle = '#cfe4ea';
  for (let i = 0; i < 6; i++) for (let n = 0; n < 3; n++) { const a = u * 1.5 - i * 0.05 - n * 0.14; if (a <= 0 || a >= 1) continue; const [p, q] = BREATH[i], X = four(x + p * 4 - a * 190 * big - (hash(i, n, 160) - 0.5) * 40), Y = four(y + q * 4 + a * 60 * big + (hash(i, n, 161) - 0.5) * 70 * a), w = four((10 + a * 46) * big), h = four(4 + a * 10 * big); ctx.globalAlpha = a < 0.4 ? 0.55 : a < 0.72 ? 0.36 : 0.18; ctx.fillRect(X, Y, w, h); ctx.fillRect(X + 8, Y - h, four(w * 0.5), h); ctx.fillRect(X - 12, Y + h, four(w * 0.7), 4); }
  ctx.globalAlpha = 1;
}
/** How far south she goes at x, in dots from her middle. */
const RIM = []; for (let x = -340; x < 350; x += 2) { let y = 158; while (y > 0 && mass(x, y) <= 0) y -= 2; RIM.push(y); }
export const rimAt = x => RIM[Math.max(0, Math.min(RIM.length - 1, (x + 340) >> 1))];
export const AT = [-434, 162 - HEAD.foot]; // the corner of her head's picture while she lies, in dots from her middle
/**
 * Asleep, on the ground: the hill. `up` is how far this breath has lifted her, in pixels; `o`: { mood, toward, beat,
 * mist }. What stands on the boulder's brow is drawn by whoever sorts the standing things: see crown().
 */
export function asleep(ctx, cx, cy, up, o = {}) {
  const X = four(M.MOM.x) - cx, Y = four(M.MOM.y) - cy; if (X - 1800 > 960 || X + 1540 < 0 || Y - 700 > 640 || Y + 860 < 0) return;
  ctx.fillStyle = 'rgba(24,12,44,0.42)'; // her shadow, a flat stepped edge along the south
  for (let k = -84; k < 84; k++) { const x = k * 4; const y = rimAt(x + 2); if (y > 0) ctx.fillRect(X + x * 4, Y + y * 4 + 30, 16, 16 + (k & 1) * 4); }
  for (let k = 0; k < 40; k++) { const w = k < 2 || k > 37 ? 2 : 0; ctx.fillRect(X + (AT[0] + 16 + k * 4) * 4, Y + 640 + w * 4, 16, 28 - w * 6 - (k & 1) * 4); }
  lying(ctx, -X, -Y); body(ctx, -X, -Y + up); const hx = X + AT[0] * 4, hy = Y + AT[1] * 4 - (up >> 3) * 4; feelers(ctx, hx, hy, o.toward ?? 0, o.beat ?? 0); put(ctx, wanted(head(o.mood ?? 'sleep')), hx, hy); mist(ctx, hx, hy, o.mist ?? 0);
}
/** The roots on her brow while she lies: [picture, x, y of the foot in the world, y to sort by]. */
export const crown = up => BROW.map(([a, b, far]) => [wanted(antler(far)), M.MOM.x + (AT[0] + a) * 4, M.MOM.y + (AT[1] + b) * 4 - (up >> 3) * 4 + (116 - ROOT) * 4, M.MOM.y + (AT[1] + 90) * 4]);
/** Is a spot on her sleeping back? (In world pixels.) */
export const onBack = (x, y) => mass((x - M.MOM.x) / 4, (y - M.MOM.y) / 4) > 0;

export const LEGS = [[-196, 88, true], [152, 92, true], [-150, 128, false], [208, 130, false]]; // where each foot stands, in dots from her middle
/** Her shadow and her legs' feet, on the ground: for paint(). */
export function shadowOf(ctx, x, y, cx, cy) { const X = four(x) - cx, Y = four(y) - cy; if (X - 1500 > 960 || X + 1500 < 0 || Y - 600 > 640 || Y + 640 < 0) return; ctx.fillStyle = 'rgba(24,12,44,0.36)'; for (let k = -63; k < 66; k += 1) { const w = (1 - (Math.abs(k) / 68) ** 2.2) ** (1 / 2.2) * 330; ctx.fillRect(X + four((-w + (hash(k, 1, 94) - 0.5) * 12) * 4), Y + k * 8 + 40, four(w * 8), 8); } for (let i = -46; i < 46; i++) for (const [s, e] of [[-1, -63], [1, 66]]) { const h = Math.floor(hash(i, s, 96) * 5 * (1 - (i / 46) ** 2) + 0.5) * 8; if (h) ctx.fillRect(X + i * 16, Y + 40 + e * 8 - (s < 0 ? h : 0), 16, h); } }
/**
 * Standing up, as one tall thing. m: { x, y, lift, step, face (-1 looks west), mood, down, roar, toward, beat, mist }.
 * When whoever is looking is under her, only her legs are drawn.
 */
export function drawTall(ctx, m, cx, cy, under) {
  const Y0 = four(m.y) - cy, X0 = four(m.x) - cx; if (X0 - 1900 > 960 || X0 + 1900 < 0 || Y0 - m.lift - 1200 > 640 || Y0 + 760 < 0) return;
  ctx.save(); if (m.face > 0) { ctx.translate(2 * X0, 0); ctx.scale(-1, 1); }
  const go = m.step ?? 0, legs = () => LEGS.forEach(([a, b, far], i) => { const p = go * 0.05 + (i === 0 || i === 3 ? 0 : Math.PI), sw = go ? Math.sin(p) * 12 : 0, hi = go ? Math.max(0, Math.cos(p)) * 7 : 0, c = wanted(leg(far)), show = Math.min(111, Math.round(m.lift / 4) + 38); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 111 - show, 64, show + 3, X0 + four((a + sw - 32) * 4), Y0 + four((b - hi - show) * 4), 256, (show + 3) * 4); });
  legs(); const bob = go ? four(Math.abs(Math.sin(go * 0.05)) * 6) : 0, up = four(m.lift) + bob;
  if (!under) {
    put(ctx, wanted(tailUp(go ? Math.round(Math.sin(go * 0.04)) : 0)), X0 + 318 * 4, Y0 - up - 30 * 4); const d = m.down ?? 0; if (d <= 0.45) put(ctx, wanted(neck()), X0 - 324 * 4, Y0 - up - 34 * 4 + four(d * 60) * 4); risen(ctx, -X0, -Y0 + up);
    for (const p of M.ON_MOM) stamp(ctx, plant(p.k, p.v, p.c), M.MOM.x + p.x, M.MOM.y + p.y + FOOT_AT, M.MOM.x - X0, M.MOM.y - Y0 + up);
    const hy = (1 - d) * (-up / 4 - 72) + d * AT[1], tall = m.roar ? -8 : 0, x = X0 + four((AT[0] + 10 * (1 - d)) * 4), y = Y0 + four(hy * 4) + tall, A = ([a, b, far]) => put(ctx, wanted(antler(far)), x + (a - 73) * 4, y + (b - ROOT) * 4);
    if (d > 0.45) put(ctx, wanted(neckDown()), X0 - 340 * 4, Y0 - up + four((hy + up / 4 + 10) * 0.3) * 4 - 20 * 4);
    A(BROW[0]); feelers(ctx, x, y, (m.toward ?? 0) * -m.face, m.beat ?? 0, m.roar ? 15 : 0); put(ctx, wanted(head(m.mood ?? 'open')), x, y); A(BROW[1]); mist(ctx, x, y, m.mist ?? 0, m.roar ? 2 : 1.3);
  }
  ctx.restore();
}

// ---- the golden cords
/** Cord k with n strands left; `loose` shows only its cut ends. */
export function cord(k, n) {
  const [[ax, ay], [bx, by]] = M.CORDS[k], x0w = Math.min(ax, bx) - 200, h = Math.round((by - ay) / 4) + 16, w = Math.round((Math.abs(bx - ax) + 400) / 4), at = y => (M.cordX(k, Math.max(ay, Math.min(by, ay + (y - 8) * 4))) - x0w) / 4 + Math.sin(y * 0.047 + k * 2) * 1.6 + (n === 0 ? Math.sin(y * 0.3) * 4 : 0);
  return { x: x0w, y: ay - 32, c: picture(`hush cord ${k} ${n}`, w, h, () => {
    const G = ['#7a4a14', '#e8b040', '#fff0b0', '#c8862c'], wide = n > 1 ? 5 : 4, gone = y => n === 0 && y > h * 0.16 && y < h * 0.86;
    const peg = (x, y) => { poly([[x - 5, y - 9], [x + 3, y - 11], [x + 6, y - 7], [x + 5, y + 5], [x - 5, y + 6]], '#6a4256', (p, q, c) => (p % 4 === 0 ? tone(c, -0.3) : c)); rect(x - 4, y - 10, 7, 2, '#a8788c'); }; peg(Math.round(at(8)) + 2, 12); peg(Math.round(at(h - 9)) + 2, h - 10);
    for (let y = 5; y < h - 6; y++) {
      if (gone(y)) continue; const x = Math.round(at(y)), thick = wide + (hash(y >> 3, k, 97) > 0.8 ? 1 : 0); for (let q = 0; q < thick; q++) raw(x + q, y, q === 0 || q === thick - 1 ? G[0] : (y + q) % 6 < 2 ? G[2] : (y + q) % 6 < 4 ? G[1] : G[3]);
      if (hash(y, k, 95) > (n === 1 ? 0.72 : 0.93)) { const d = hash(y, k, 98) > 0.5 ? 1 : -1, s = d > 0 ? x + thick : x - 1, l = n === 1 ? 4 : 2; for (let q = 0; q < l; q++) raw(s + q * d, y + (q >> 1), q ? G[3] : G[1]); } // frayed hairs
    }
    const knot = y => { if (gone(y) || gone(y + 9)) return; const x = Math.round(at(y)); poly([[x - 3, y], [x + 7, y - 2], [x + 8, y + 5], [x - 2, y + 7]], '#e8b040', (p, q, c) => ((p + q * 2) % 5 < 2 ? '#fff0b0' : (p + q * 2) % 5 === 4 ? '#c8862c' : c), { edge: G[0], light: 0, shade: 0.2 }); for (const [d, l] of [[-1, 7], [1, 9]]) for (let q = 0; q < l; q++) { raw(x + 2 + d * (4 + (q >> 1)), y + 5 + q, G[1]); raw(x + 3 + d * (4 + (q >> 1)), y + 5 + q, G[0]); } };
    for (const y of [4, h - 20]) knot(y); for (const [bx2, by2] of M.BELLS) if (Math.abs(M.cordX(k, by2) + 40 - bx2) < 3) knot(Math.round((by2 - ay) / 4) + 2);
    if (n === 0) for (const y of [h * 0.16, h * 0.86]) for (let q = -4; q < 7; q += 2) { const x = at(y) + q; line(x, y, x + q * 0.4, y + (y < h / 2 ? 5 : -5), q % 4 ? G[1] : G[2]); }
  }) };
}
export const sheet = () => [['asleep', wanted(head('sleep')), 3], ['listening', wanted(head('open')), 3], ['roar', wanted(head('roar')), 3], ['antler', wanted(antler(false)), 3], ['far antler', wanted(antler(true)), 3], ['leg', wanted(leg(false)), 3], ['far leg', wanted(leg(true)), 3], ['neck', wanted(neck()), 3], ['neck down', wanted(neckDown()), 3], ['tail', wanted(tailUp(0)), 3], ...[-2, -1, 0, 1, 2].map((l, i) => [`feeler ${l}`, feeler(i % 3, l), 3])];
