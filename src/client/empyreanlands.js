// Empyrean: the wild lands. In the north banks of packed cloud with something grown over them (moss, gilded leaves, fallen
// petals, frosted glass), in the south broken rock (ash drifts, cooling crust, black glass) with lava in its cracks, and
// between them the line: a wound across the world, sewn shut with gold cord. Pictures only, 4 pixels a dot, painted once and kept.

import * as K from './dots.js';
import * as E from '../sim/empyrean.js';
import { noise as far } from '../sim/smallplanet.js';
import { prefs } from './prefs.js';

const { hash, noise, fbm, int32, tone, mix, bar, lump, poly, part, line, rect, raw, get } = K, D = K.D;
const { round, floor, ceil, abs, min, max, sin, cos, PI, hypot, sqrt } = Math;

// ---- which land a place is in
/** What the names on the screen go by: two slow swells across the world. */
export const landOf = (blessed, n, m) => (blessed ? (n < 0.4 ? 'golden' : n > 0.62 ? 'crystal' : m > 0.55 ? 'blossom' : 'meadow') : n < 0.44 ? 'ash' : n > 0.6 ? 'obsidian' : 'ember');
/** Noise laid askew, so that no shape follows the edges of its squares. */
const soft = (x, y, c, s) => noise(x * 0.82 + y * 0.57, y * 0.82 - x * 0.57, c, s);
/** The two swells at a dot of the ground. Its borders wander off the straight ones by up to a hundred steps or so. */
const swell = (x, y) => { const u = (x + (soft(x, y, 60, 710) - 0.5) * 66 + (soft(x, y, 27, 709) - 0.5) * 44 + (soft(x, y, 9, 711) - 0.5) * 9) * D, v = (y + (soft(x, y, 60, 712) - 0.5) * 66 + (soft(x, y, 27, 708) - 0.5) * 44) * D; return [far(u / 2300, v / 2300, 641), far(u / 1900, v / 1900, 642)]; };
/** The land whose ground is painted there: what grows goes by this. */
export const landHere = (ws, x, y) => landOf(E.heaven(ws, x, y), ...swell(x / D, y / D));

// ---- colours: each a row of flat tones from deep shade to the lit rim
const ink = list => Uint32Array.from(list.map(int32));
const CLOUD = ink(['#85779a', '#a093ac', '#bdafb9', '#d2c5bf', '#dfd4c4', '#e8dfcd', '#f5eedd']);
const MOSS = ink(['#68745c', '#838f6e', '#969f7b', '#a4ab86', '#b1b591', '#c9c9a6']);
const GILT = ink(['#785a3c', '#997443', '#b08a4e', '#bf9b59', '#cbaa68', '#e6cd8e']);
const ROSE = ink(['#84607a', '#a67f8c', '#ba9294', '#c7a39e', '#d2b2a8', '#ead0c0']);
const GLASS = ink(['#5b6b8b', '#7c8daa', '#90a2b8', '#9fb0c0', '#aebecb', '#dbe6e4']);
const ROCK = ink(['#170c18', '#251520', '#33202a', '#402a31', '#4f363a', '#6a4a48']);
const ASHES = ink(['#3b333a', '#524a4e', '#655d5e', '#716968', '#7d7572', '#968c85']);
const CRUST = ink(['#1f0e18', '#35191f', '#432327', '#4f2a2b', '#5c3432', '#7d4c43']);
const OBSI = ink(['#120b1c', '#1d152d', '#271d39', '#312645', '#3e3257', '#7a6899']);
const LAVA = ink(['#4d181d', '#8a2c20', '#c44f26', '#e6843a', '#f4bc62']);
const GOLD = ink(['#4e3324', '#94692f', '#c79a48', '#ecca84']);
const MEADOW = 1, GOLDEN = 2, BLOSSOM = 3, CRYSTAL = 4, ASH = 5, EMBER = 6, OBSIDIAN = 7, COVERS = [null, MOSS, GILT, ROSE, GLASS, ASHES, CRUST, OBSI];

/** Uneven cells: which one a dot lies in, and which one is next. Their middles are worked out once for the square being painted. */
function cells(x0, y0, x1, y1, w, h, s) {
  const i0 = floor(x0 / w) - 2, j0 = floor(y0 / h) - 2, nx = ceil(x1 / w) + 3 - i0, ny = ceil(y1 / h) + 3 - j0, X = new Float32Array(nx * ny), Y = new Float32Array(nx * ny), q = h / w;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { X[j * nx + i] = (i0 + i + 0.1 + hash(i0 + i, j0 + j, s) * 0.8) * w; Y[j * nx + i] = (j0 + j + 0.1 + hash(i0 + i, j0 + j, s + 1) * 0.8) * h; }
  const o = { X, Y, nx, i0, j0, next: 0, in: 0, name: k => (i0 + k % nx) * 7919 + j0 + floor(k / nx) };
  o.at = (x, y) => {
    const i = floor(x / w) - i0, j = floor(y / h) - j0; let a = 1e9, b = 1e9, k = 0, m = 0;
    for (let v = max(0, j - 1); v <= min(ny - 1, j + 1); v++) for (let u = max(0, i - 1); u <= min(nx - 1, i + 1); u++) { const c = v * nx + u, dx = (X[c] - x) * q, dy = Y[c] - y, d = dx * dx + dy * dy; if (d < a) { b = a; m = k; a = d; k = c; } else if (d < b) { b = d; m = c; } }
    o.next = m; o.in = sqrt(b) - sqrt(a); return k;
  };
  return o;
}

// ---- the lava: cracks that wander off through the rock, wide in the middle and thin at the ends
const CW = 300, CH = 230, cracks = new Map();
function crack(i, j) {
  const key = i * 4099 + j; let c = cracks.get(key); if (c) return c;
  let s = floor(hash(i, j, 721) * 2147483000) + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const x = (i + 0.2 + rnd() * 0.6) * CW, y = (j + 0.2 + rnd() * 0.6) * CH, land = landOf(false, ...swell(x, y)), segs = []; c = { segs, box: [1e9, 1e9, -1e9, -1e9] }; cracks.set(key, c);
  if (rnd() > { ash: 0.45, ember: 1, obsidian: 0.6 }[land]) return c;
  const run = (px, py, a0, steps, most, twigs) => {
    const wave = 0.5 + rnd() * 0.5, slow = 0.16 + rnd() * 0.14, off = rnd() * 6, wide = u => most * min(1, u * 5 + 0.2, (1 - u) * 3 + 0.12); // (it winds, but never back over itself)
    for (let k = 0; k < steps; k++) {
      const l = 6 + rnd() * 5, a = a0 + sin(k * slow + off) * wave + (rnd() - 0.5) * 1.1, qx = px + cos(a) * l, qy = py + sin(a) * l * 0.62;
      segs.push([px, py, wide(k / steps), qx, qy, wide((k + 1) / steps)]); c.box = [min(c.box[0], px, qx), min(c.box[1], py, qy), max(c.box[2], px, qx), max(c.box[3], py, qy)]; px = qx; py = qy;
      if (twigs && k > 2 && k < steps - 3 && rnd() < 0.16) run(px, py, a0 + (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.5), 4 + floor(rnd() * 7), most * 0.34, false);
    }
  };
  run(x, y, (rnd() - 0.5) * 1.9 + (rnd() < 0.5 ? 0 : PI), 16 + floor(rnd() * 18), land === 'ember' ? 2.6 + rnd() * 2.6 : 1.4 + rnd() * 1.6, true); return c;
}

// ---- the seam: gold cord through the hem of the cloud and the lip of the rock
const STITCH = 30, sewn = i => (i + 0.2 + hash(i, 3, 731) * 0.6) * STITCH, edgeOf = x => E.edge(x * D) / D;
/** Where the cloud ends over the rock: it bulges between one stitch and the next. */
function hem(x) {
  let i = floor(x / STITCH); while (sewn(i) > x) i--; while (sewn(i + 1) <= x) i++;
  const a = sewn(i), b = sewn(i + 1), u = (x - a) / (b - a) * 2 - 1; return edgeOf(x) + sqrt(max(0, 1 - u * u)) * min(8, (b - a) * 0.24) - 3 + (noise(x, 1, 5, 732) - 0.5) * 2;
}

// ---- what lies on the ground, dot by dot
/** Wide soft shapes with a torn edge. */
const patch = (x, y, c, s) => fbm(x * 0.88 + y * 0.6, y * 1.4 - x * 0.42, c, s) + (noise(x, y, 3.3, s + 1) - 0.5) * 0.09;
/** A small thing dropped here and there: which dot of it this is (0 to 24, over 5 by 5), or -1; `kind` is then a chance of its own. */
let kind = 0;
const dropped = (x, y, cw, ch, s, many) => { const i = floor(x / cw), j = floor(y / ch), h = hash(i, j, s); if (h > many) return -1; kind = hash(i, j, s + 1); const a = x - i * cw - floor(hash(i, j, s + 2) * (cw - 4)), b = y - j * ch - floor(hash(i, j, s + 3) * (ch - 3)); return a >= 0 && a < 5 && b >= 0 && b < 5 ? b * 5 + a : -1; };
const BLADES = new Set([1, 6, 11, 8, 13]), LEAF = [new Set([1, 2, 5, 6]), new Set([0, 1, 6, 7]), new Set([0, 5, 6])], PETAL = [new Set([0, 1]), new Set([0, 6]), new Set([1, 5])];
const moss = (x, y) => { const t = patch(x, y, 50, 740), q = dropped(x, y, 12, 9, 741, t > 0.5 ? 0.34 : 0.1); return q >= 0 && BLADES.has(q) ? MOSS[1] : MOSS[t > 0.6 ? 4 : t < 0.4 ? 2 : 3]; };
const litter = (x, y) => { const t = patch(x, y, 44, 742), q = dropped(x, y, 9, 7, 743, t > 0.55 ? 0.62 : t > 0.42 ? 0.3 : 0.12); return q >= 0 && LEAF[floor(kind * 3)].has(q) ? GILT[kind * 7 % 1 < 0.4 ? 5 : 1] : GILT[t > 0.6 ? 4 : t < 0.42 ? 2 : 3]; };
const petals = (x, y) => { const t = patch(x, y, 48, 744), q = dropped(x, y, 9, 7, 745, t > 0.55 ? 0.5 : 0.16); return q >= 0 && PETAL[floor(kind * 3)].has(q) ? ROSE[kind * 7 % 1 < 0.6 ? 5 : 1] : ROSE[t > 0.6 ? 4 : t < 0.42 ? 2 : 3]; };
const frosted = (x, y, near, seam, tilt) => { const t = patch(x, y, 60, 746) + tilt * 0.07, h = hash(seam, 3, 747); if (near < 0.8 && h < 0.2) return GLASS[h < 0.1 ? 5 : 1]; return GLASS[t > 0.6 ? 4 : t < 0.4 ? 2 : 3]; };
const ash = (x, y) => { const t = patch(x, y, 46, 748), r = sin(y * 0.85 + fbm(x, y, 30, 749) * 9); return ASHES[max(1, (t > 0.6 ? 4 : t < 0.4 ? 2 : 3) - (t > 0.5 && r > 0.88 ? 1 : 0))]; };
/** Between its plates the crust gapes here and there, and in the widest gaps it is still hot. */
const crust = (x, y, near, seam) => { const h = hash(seam, 3, 750), gape = h < 0.6 ? noise(x, y, 15, 751) * 4.4 - 1.5 : -1, t = patch(x, y, 38, 752); if (near < gape) return near < gape - 1.3 && h < 0.34 ? LAVA[near < gape - 1.9 ? 2 : 1] : CRUST[0]; return CRUST[near < gape + 0.8 || t < 0.4 ? 1 : t > 0.6 ? 3 : 2]; };
const obsidian = (x, y, near, seam, tilt) => { const t = patch(x, y, 30, 754); return near < 0.8 && hash(seam, 3, 753) < 0.24 ? OBSI[0] : OBSI[max(1, min(4, 2 + tilt + (t > 0.63 ? 1 : t < 0.35 ? -1 : 0)))]; };
/** How a flat broken face takes the light: a step darker or lighter towards its ends, each its own way. */
const facet = (dx, dy, who, w, h) => { const a = hash(who, 11, 727) * 6.28, v = dx / w * cos(a) + dy / h * sin(a) + (hash(who, 12, 727) - 0.5) * 0.5; return v > 0.3 ? 1 : v < -0.3 ? -1 : 0; };

// how many dots beyond its own square a dot may have to look; how high a step of rock is; and how high the ground lies (1 to 3)
const UP = 8, LOW = 16, SIDE = 9, STEP = 5, level = b => (b > 0.6 ? 3 : b > 0.42 ? 2 : 1);
/** One square of the ground, n by n dots, from (x0, y0). */
function ground(x0, y0, n, risen) {
  const w = n + SIDE * 2, h = n + UP + LOW + 3, X0 = x0 - SIDE, Y0 = y0 - UP, N = w * h, L = new Int8Array(N), A = new Uint8Array(N), C = new Uint8Array(N), P = new Int32Array(N), Q = new Int32Array(N), R = new Float32Array(N), T = new Int8Array(N), H = new Float32Array(w);
  // L how high, A which land, C what covers it, P which puff or plate, Q which seam is near, R how near, T how it tilts; H where the cloud ends
  const S = 4, gw = ceil(w / S) + 2, gh = ceil(h / S) + 2, I0 = floor(X0 / S), J0 = floor(Y0 / S), F = new Float32Array(gw * gh * 2); for (let j = 0, o = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const [a, b] = swell((I0 + i) * S, (J0 + j) * S); F[o++] = a; F[o++] = b; }
  for (let u = 0; u < w; u++) H[u] = risen ? 1e9 : hem(X0 + u);
  const top = min(...H), some = Y0 < max(...H), PW = 19, PH = 13, high = (o, s) => o.X.map((x, k) => level(fbm(x, o.Y[k] * 1.5, 185, s)));
  // cloud: heaps of puffs, each as high as the bank it belongs to; glass and rock: plates
  const puffs = some && cells(X0, Y0, X0 + w, Y0 + h, PW, PH, 703), tall = some && high(puffs, 701), size = some && puffs.X.map((_, k) => 0.86 + hash(puffs.name(k), 4, 704) * 0.24), panes = some && cells(X0, Y0, X0 + w, Y0 + h, 58, 36, 705), paneHigh = some && high(panes, 701);
  const hell = Y0 + h > top, slabs = hell && cells(X0 - 8, Y0 - 8, X0 + w + 8, Y0 + h + 8, 48, 31, 707), slabHigh = hell && high(slabs, 719), own = o => o.X.map((x, k) => swell(x, o.Y[k])[0]), paneIn = some && own(panes), slabIn = hell && own(slabs); // (a plate is wholly one land or the other)
  for (let v = 0, k = 0; v < h; v++) for (let u = 0; u < w; u++, k++) {
    const x = X0 + u, y = Y0 + v, gx = x / S - I0, gy = y / S - J0, i = floor(gx), j = floor(gy), fx = gx - i, fy = gy - j, o = (j * gw + i) * 2, p = o + gw * 2;
    const nn = (F[o] * (1 - fx) + F[o + 2] * fx) * (1 - fy) + (F[p] * (1 - fx) + F[p + 2] * fx) * fy, mm = (F[o + 1] * (1 - fx) + F[o + 3] * fx) * (1 - fy) + (F[p + 1] * (1 - fx) + F[p + 3] * fx) * fy;
    if (y < H[u]) {
      const q = nn > 0.55 ? panes.at(x, y) : -1, land = q >= 0 && paneIn[q] > 0.62 ? CRYSTAL : nn < 0.4 ? GOLDEN : mm > 0.55 ? BLOSSOM : MEADOW, off = land === GOLDEN ? 0.4 - nn : land === CRYSTAL ? paneIn[q] - 0.62 : min(nn - 0.4, max(0, 0.635 - nn), land === BLOSSOM ? mm - 0.55 : 0.55 - mm), thin = max(0, 1 - off / 0.022, risen ? 0 : 1 - (H[u] - y - 16) / 26); A[k] = land; // (what covers the cloud thins out towards its borders)
      if (land === CRYSTAL) { P[k] = panes.name(q); Q[k] = P[k] + panes.name(panes.next); R[k] = panes.in; C[k] = hash(P[k], 1, 714) > 0.05 + thin * 0.8 ? CRYSTAL : 0; L[k] = C[k] ? paneHigh[q] : 0; T[k] = facet(x - panes.X[q], y - panes.Y[q], P[k], 58, 36); continue; }
      const I = floor(x / PW) - puffs.i0, J = floor(y / PH) - puffs.j0; let up = 0, who = 0, near = 9, last = 0;
      for (let b = J - 1; b <= J + 1; b++) for (let a = I - 1; a <= I + 1; a++) { const c = b * puffs.nx + a, dx = (puffs.X[c] - x) / PW, dy = (puffs.Y[c] - y) / PH, d = (dx * dx + dy * dy) / (size[c] * size[c]); if (d < 1 && (tall[c] > up || (tall[c] === up && puffs.Y[c] > puffs.Y[who]))) { up = tall[c]; who = c; } if (d < near) { near = d; last = c; } }
      if (!up) { up = tall[last]; who = last; } L[k] = up; P[k] = who; C[k] = soft(x, y * 1.3, 40, 714 + land) * 0.72 + soft(x, y, 13, 718) * 0.28 > [0, 0.36, 0.26, 0.32][land] + thin * 0.34 ? land : 0;
    } else {
      const bend = max(2, min(9, 9 - (nn - 0.57) * 230)), q = slabs.at(x + (noise(x, y, 11, 726) - 0.5) * bend, y + (noise(x, y, 11, 728) - 0.5) * bend), land = nn < 0.44 ? ASH : slabIn[q] > 0.6 ? OBSIDIAN : EMBER, off = land === ASH ? 0.44 - nn : min(nn - 0.44, abs(slabIn[q] - 0.6)), thin = max(0, 1 - off / 0.02, 1 - (y - H[u] - 12) / 24); L[k] = slabHigh[q] - 4; P[k] = slabs.name(q); Q[k] = P[k] + slabs.name(slabs.next); R[k] = slabs.in; A[k] = land; T[k] = facet(x - slabs.X[q], y - slabs.Y[q], P[k], 48, 31);
      C[k] = land === ASH ? (soft(x, y * 1.4, 36, 720) * 0.72 + soft(x, y, 11, 715) * 0.28 > 0.26 + thin * 0.34 ? ASH : 0) : hash(P[k], 2, 714) > thin * 0.95 ? land : 0;
    }
  }
  if (some) for (const [lines, long, over, step] of [[w, h, 1, w], [h, w, w, 1]]) for (const t of [2, 3]) for (let a = 0; a < lines; a++) { // no pinholes and slits between the puffs: they are filled up
    let last = -99; for (let b = 0; b < long; b++) if (L[a * over + b * step] >= t && A[a * over + b * step] !== CRYSTAL) { if (b - last > 1 && b - last < 6) for (let q = last + 1; q < b; q++) { const k = a * over + q * step; if (L[k] > 0 && A[k] !== CRYSTAL) L[k] = t; } last = b; }
  }
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), im = g.createImageData(n, n), out = new Uint32Array(im.data.buffer);
  /** How many dots further down (or down and a little aside) the bank ends at whose edge this dot lies; 0 is not near. */
  const brink = k => { const l = L[k]; for (let q = 1; q <= LOW; q++) { const s = min(4, q >> 1), a = k + q * w; if ((L[a] < l && L[a + w] < l) || (L[a - s] < l && L[a - s + w] < l) || (L[a + s] < l && L[a + s + w] < l) || A[a] === CRYSTAL) return q; } return 0; };
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
    const x = x0 + u, y = y0 + v, k = (v + UP) * w + u + SIDE, l = L[k], land = A[k], cov = C[k], edge = y - H[u + SIDE], lit = (L[k - w] < l || L[k - 1] < l) && noise(x, y, 14, 719) > 0.46; let col = 0;
    if (edge < 0 && land !== CRYSTAL) { // cloud: its lower rim is round and in shade, and now and then what covers it hangs over
      const f = brink(k), lip = 3 + noise(x, y, 25, 724) * 14 + (hash(x >> 1, 2, 725) - 0.5) * 2, foot = L[k - w] > l || L[k - 2 * w] > l;
      if (cov && (!f || f > lip)) col = foot ? COVERS[cov][1] : C[k - w] !== cov || lit ? COVERS[cov][5] : (cov === MEADOW ? moss : cov === GOLDEN ? litter : petals)(x, y);
      else if (cov && f + 1 > lip) col = COVERS[cov][1]; // the thickness of what lies on it
      else if (f && f < 8) col = CLOUD[max(0, (f < 2 ? 0 : f < 4 ? 1 : f < 6 ? 2 : 3) - (f < 7 && P[k - 1] !== P[k] ? 1 : 0))];
      else col = foot || L[k - 3 * w] > l ? CLOUD[2] : C[k - w] && !lit && !f ? COVERS[C[k - w]][1] : lit || (f > 8 && f < 11) ? CLOUD[6] : CLOUD[patch(x, y, 54, 722) > 0.56 ? 5 : 4];
    } else if (edge < 0) { // a sheet of frosted glass, with its broken edge
      let f = 0; for (let q = 1; q <= 4 && !f; q++) if (L[k - q * w] > l) f = q;
      col = f ? (A[k - f * w] === CRYSTAL ? GLASS[f < 2 ? 5 : f < 4 ? 1 : 0] : CLOUD[2]) : cov ? (lit ? GLASS[5] : frosted(x, y, R[k], Q[k], T[k])) : CLOUD[patch(x, y, 54, 722) > 0.56 ? 5 : 4];
    } else if (edge < 4) col = ROCK[0]; // the shadow under the hem
    else {
      let f = 0; for (let q = 1; q <= STEP && !f; q++) if (L[k - q * w] > l && L[k - q * w] < 0) f = q;
      const over = f && COVERS[C[k - f * w]] || ROCK;
      if (f) col = f === STEP ? ROCK[0] : f === 1 ? over[land === OBSIDIAN ? 4 : 2] : over[(x + floor(hash(y >> 1, P[k], 729) * 3)) % 7 < 2 ? 0 : 1];
      else if (cov === ASH) col = C[k - w] !== ASH ? ASHES[5] : L[k - w] < l ? ASHES[4] : ash(x, y);
      else if (cov) col = lit ? COVERS[cov][5] : cov === EMBER ? crust(x, y, R[k], Q[k]) : obsidian(x, y, R[k], Q[k], T[k]);
      else col = C[k - w] === ASH || (R[k] < 0.8 && hash(Q[k], 1, 730) < 0.5) ? ROCK[1] : ROCK[lit ? 4 : patch(x, y, 40, 723) > 0.55 ? 3 : 2];
    }
    out[v * n + u] = col;
  }
  if (y0 + n > top) lava(out, x0, y0, n, H); if (y0 + n > top - 24 && y0 < top + 200) stitches(out, x0, y0, n);
  g.putImageData(im, 0, 0); return c;
}

/** The lava of one square, over the rock: its bed, the dark crust along it, the scorched ground beside it. */
function lava(out, x0, y0, n, H) {
  const M = 5, w = n + M * 2, S = new Float32Array(w * w).fill(99); let any = false;
  for (let j = floor(y0 / CH) - 2; j <= floor((y0 + n) / CH) + 2; j++) for (let i = floor(x0 / CW) - 2; i <= floor((x0 + n) / CW) + 2; i++) {
    const c = crack(i, j); if (c.box[0] > x0 + n + 14 || c.box[2] < x0 - 14 || c.box[1] > y0 + n + 14 || c.box[3] < y0 - 14) continue;
    for (const [ax, ay, r0, bx, by, r1] of c.segs) {
      const r = max(r0, r1) + 6, dx = bx - ax, dy = by - ay, u0 = max(0, floor(min(ax, bx) - r) - x0 + M), u1 = min(w - 1, ceil(max(ax, bx) + r) - x0 + M), v0 = max(0, floor(min(ay, by) - r) - y0 + M), v1 = min(w - 1, ceil(max(ay, by) + r) - y0 + M);
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const x = u + x0 - M - ax, y = v + y0 - M - ay, t = max(0, min(1, (x * dx + y * dy) / (dx * dx + dy * dy))), d = hypot(x - dx * t, (y - dy * t) * 1.3) - r0 - (r1 - r0) * t; if (d < S[v * w + u]) { S[v * w + u] = d; any = true; } }
    }
  }
  if (!any) return;
  for (let v = 0; v < w; v++) for (let u = 0; u < w; u++) if (S[v * w + u] < 9) S[v * w + u] += (noise(u + x0, v + y0, 4, 761) - 0.5) * 2.4;
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
    const k = (v + M) * w + u + M, s = S[k], x = x0 + u, y = y0 + v; if (s > 4.4 || y < H[u + SIDE] + 9) continue;
    if (s < 0) out[v * n + u] = S[k - w] >= 0 ? LAVA[0] : S[k - 2 * w] >= 0 ? LAVA[1] : s < -1 && noise(x, y, 5, 762) > 0.66 ? CRUST[1] : LAVA[s < -2.2 ? 4 : s < -1.1 ? 3 : 2]; // (skins of crust float on it)
    else if (s < 2.6) out[v * n + u] = CRUST[S[k - w - 1] >= 2.6 ? 4 : S[k + w] < 0 || S[k + w + 1] >= 2.6 ? 0 : 1]; else if (s < 3.4 || hash(x >> 1, y, 763) < 0.4) out[v * n + u] = ROCK[1];
  }
}
/** The gold cord: one long slanting stitch after another, pulled tight; here and there one has given way. */
function stitches(out, x0, y0, n) {
  const set = (x, y, c) => { x = round(x) - x0; y = round(y) - y0; if (x >= 0 && y >= 0 && x < n && y < n) out[y * n + x] = c; };
  for (let i = floor((x0 - 30) / STITCH) - 1; i <= ceil((x0 + n + 30) / STITCH); i++) {
    const x = round(sewn(i)), y = round(edgeOf(x)); if (x < x0 - 24 || x > x0 + n + 24 || y < y0 - 40 || y > y0 + n + 40) continue;
    const lean = 3 + floor(hash(i, 5, 731) * 6), up = 13 + floor(hash(i, 6, 731) * 4), down = 11 + floor(hash(i, 7, 731) * 5), broke = hash(i, 4, 731) < 0.16, l = up + down;
    for (const [a, b] of [[lean / 2, -up], [-lean / 2, down]]) for (let v = -1; v <= 1; v++) for (let u = -2; u <= 2; u++) if (abs(u) + abs(v) < 3) set(x + a + u, y + b + v, b < 0 ? CLOUD[v < 1 ? 1 : 3] : ROCK[0]);
    for (let k = 0; k <= l; k++) { const t = k / l, a = x + lean / 2 - lean * t, tw = (k + i) % 4; if (!(broke && t > 0.36 && t < 0.62)) for (let u = -2; u <= 2; u++) set(a + u, y - up + k, abs(u) === 2 ? GOLD[0] : tw === 0 || u === 1 ? GOLD[1] : u < 0 ? GOLD[3] : GOLD[2]); }
    if (broke) for (const [t, d] of [[0.34, 1], [0.64, -1]]) for (const [u, v] of [[-2, 1], [0, 2], [2, 1], [3, 2], [-3, 3]]) set(x + lean / 2 - lean * t + u, y - up + l * t + v * d, GOLD[2]);
  }
}

const lands = risen => K.land(null, { n: 32, keep: 320, maker: (x, y, n) => ground(x, y, n, risen) });
let before = null, after = null;
const isRisen = ws => ws.won && ws.after >= 1;
/** Only the ground, one screen of it with its top left at (cx, cy). */
export function bareLand(ctx, ws, cx, cy) { cx = round(cx); cy = round(cy); (isRisen(ws) ? (after ??= lands(true)) : (before ??= lands(false)))(ctx, cx, cy); }

// ---------------------------------------------------------------- what grows and stands there
// Every kind has a few looks (v), small to tall. Pictures stand FOOT dots above their lower edge.
export const FOOT = 4;
const ramp = c => [-0.56, -0.36, -0.18, 0, 0.16, 0.42].map(k => tone(c, k)), of = (P, k) => P[k < 0 ? 0 : k > 5 ? 5 : round(k)], S0 = { rag: 0 };
const made = (key, w, h, paint) => K.picture(`empyrean ${key}`, w, h, () => paint(w >> 1, h - FOOT, w, h));
const BARKS = { down: ramp('#8c7d78'), gilt: ramp('#7a5644'), plum: ramp('#6c4a58'), white: ramp('#cbbfb6'), glass: ramp('#7f8db0'), char: ramp('#4d4046'), pale: ramp('#8d8385'), coal: ramp('#46303a') };
const barky = P => (x, y, c) => { const h = hash(x, y >> 2, 801); return h < 0.24 ? P[1] : h > 0.88 ? P[4] : c; };
const limb = (pts, P, o = {}) => bar(pts, P[3], barky(P), { edge: P[0], light: 0.18, shade: 0.24, rag: 0, ...o });
const limbs = (list, x, b, P) => { for (const l of list) limb(l.map(([a, up, r]) => [x + a, b - up, r]), P); };
/** Roots that hold on to the cloud or the rock. */
const roots = (x, b, P, r) => { for (const [a, k] of [[-1, 0.5], [1, 0.6], [-0.45, 0.8], [0.5, 0.7]]) limb([[x + a * r, b + 1, k * 0.8], [x + a * r * 0.35, b - r * 0.5, k + 0.7]], P); };
/** A mass of leaves: boughs [x, y, rx, ry], each made of small bunches, lit at the upper left and open here and there. */
function leaves(boughs, P, s, w, h, { size = 3, flat = 0.68, rag = 0.7, hang = 0, tip = null, tex = null, up = false } = {}) {
  const g = new Array(w * h).fill(null), all = [], has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && g[y * w + x];
  boughs.forEach(([x, y, rx, ry], n) => { const m = max(3, round(rx * ry / (size * size * 0.82))); for (let i = 0; i < m; i++) { const a = i * 2.4 + hash(n, i, 802 + s), r = sqrt((i + 0.5) / m) * 0.88, z = size * (0.9 + hash(n, i, 803 + s) * 0.7); all.push([x + cos(a) * r * rx, y + sin(a) * r * ry, z, z * flat, (sin(a) * 0.8 + cos(a) * 0.4) * r]); } });
  all.sort((p, q) => p[1] - q[1]);
  for (const [x, y, rx, ry, low] of all) for (let v = floor(y - ry - 1); v <= y + ry + 1; v++) for (let u = floor(x - rx - 1); u <= x + rx + 1; u++) {
    const a = (u + 0.5 - x) / rx, b = (v + 0.5 - y) / ry; if (u < 0 || v < 0 || u >= w || v >= h || a * a + b * b > 1 + (hash(u, v, 804 + s) - 0.5) * rag) continue;
    const q = (low * 0.66 + (b * 0.8 + a * 0.4) * 0.7) * (up ? -1 : 1) + (hash(u, v, 805 + s) - 0.5) * 0.28; g[v * w + u] = tex?.(u, v, q) ?? of(P, q < -0.7 ? 5 : q < -0.2 ? 4 : q < 0.36 ? 3 : q < 0.74 ? 2 : 1);
  }
  if (hang) for (let u = 1; u < w - 1; u++) { if (hash(u >> 1, 1, 806 + s) > 0.62 || (u & 1 && hash(u, 2, 806 + s) < 0.6)) continue; let v = h - 1; while (v > 0 && !g[v * w + u]) v--; if (v <= 0) continue; const l = round(hang * (0.35 + hash(u >> 1, 3, 806 + s) * 0.75)); for (let k = 1; k <= l && v + k < h - 3; k++) g[(v + k) * w + u + round(sin(k * 0.35 + u) * 0.4)] = k > l - 2 && tip ? tip : of(P, (k * 5 + u) % 4 < 2 ? 3 : (k + u) % 3 ? 2 : 4); }
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const c = has(u, v); if (c) raw(u, v, c); else if (has(u, v - 1)) raw(u, v, P[0]); else if ((has(u - 1, v) || has(u + 1, v) || has(u, v + 1)) && hash(u, v, 807 + s) < 0.8) raw(u, v, P[1]); }
}
const put = (x, b, list) => list.map(([a, up, rx, ry]) => [x + a, b - up, rx, ry]);
/** A crook: a stem that ends in a tight roll, with a few stiff leaves down one side. (d: which way it rolls) */
const ROLL = ['..ooooo..', '.oaaabbo.', 'oaaooobbo', 'oao.ooabo', 'oao.obabo', 'oaaooabo.', '.oaaabbo.', '..ooooo..'];
function crook(x, b, dx, h, P, r, d) {
  const ex = x + dx, ey = b - h, bend = t => x + dx * t ** 1.8; for (let i = 1; i < 6; i++) { const t = i / 6.4, u = bend(t), v = b - h * t; leafOut(u, v, d < 0 ? 0.35 : PI - 0.35, (5.4 - i * 0.5) * (r > 1.2 ? 1.2 : 0.9), P); }
  bar(Array.from({ length: 8 }, (_, i) => [bend(i / 7), b - h * i / 7, r * (1.15 - i * 0.07)]), P[3], (u, v, c) => (v % 5 === 0 ? P[2] : c), { edge: P[0], light: 0.28, shade: 0.24, rag: 0 });
  ROLL.forEach((row, v) => [...row].forEach((c, i) => { if (c !== '.') raw(ex + d * (i - 1.4), ey - 5 + v, c === 'o' ? P[0] : c === 'a' ? P[4] : P[3]); }));
}
const leafOut = (x, y, a, l, P) => poly([[x, y], [x + cos(a) * l * 0.5 - sin(a) * 1.3, y + sin(a) * l * 0.5 + cos(a) * 1.3], [x + cos(a) * l, y + sin(a) * l], [x + cos(a) * l * 0.5 + sin(a) * 1.3, y + sin(a) * l * 0.5 - cos(a) * 1.3]], P[2], null, { edge: P[0], light: 0.24, shade: 0.2, rag: 0 });
/** A plume: one bent rib with stiff vanes that shorten towards its tip. */
function plume(x, b, dx, h, P, wide) {
  const n = 26, X = t => x + dx * t ** 1.5, Y = t => b - h * sin(t * 1.75) / sin(1.57), w = t => wide * sin(min(1, t * 1.12 + 0.06) * PI) ** 0.6 * (1 - t * 0.35);
  part((u, v) => { let best = 9, k = 0; for (let i = 0; i <= n; i++) { const d = hypot(u - X(i / n), (v - Y(i / n)) * 1.1); if (d < best) { best = d; k = i / n; } } return best < w(k) && !(best > w(k) - 1.6 && (floor(k * n) % 5) === 0); }, [min(x, x + dx) - wide - 2, b - h * 1.05 - wide, max(x, x + dx) + wide + 2, b + 1], P[3], (u, v, c) => { let best = 9, k = 0; for (let i = 0; i <= n; i++) { const d = hypot(u + 0.5 - X(i / n), v + 0.5 - Y(i / n)); if (d < best) { best = d; k = i; } } return best < 0.75 ? P[1] : k % 5 === 0 ? P[2] : v < Y(k / n) ? P[4] : c; }, { edge: P[0], light: 0.2, shade: 0.24, rag: 0 });
}

// ---- the cloud meadows
const DOWN = ['#7d7092', '#a698ac', '#c9bcbf', '#e4d9cc', '#efe7d8', '#fbf6ea'], SAGE = ramp('#87955f'), HUSK = ramp('#8e7050');
/** A burst seed: locks of down pushing out of a dry husk. */
function boll(x, y, r, s) {
  for (const [a, k] of [[-1, 1], [1, 1], [0, 1.25]]) poly([[x + a * r * 0.5 - 1.2, y + r * 0.2], [x + a * r * 0.5 + 1.4, y + r * 0.2], [x + a * r * 0.95, y + r * k]], HUSK[3], null, { edge: HUSK[0], ...S0 });
  for (const [a, e, q] of [[0, -0.5, 0.66], [-0.56, 0, 0.62], [0.56, 0.02, 0.6], [0.02, 0.24, 0.62]]) lump(x + a * r, y + e * r, r * q, r * q * 0.9, DOWN[3], (u, v, c) => (v - y - e * r > r * q * 0.35 ? DOWN[2] : c), { edge: DOWN[1], light: 0.34, shade: 0.26, k: 0.05, n: 2.3, ph: s, rag: 0 });
}
const leaflet = (x, y, a, l, P, w = 1.5) => poly([[x, y], [x + cos(a) * l * 0.5 - sin(a) * w, y + sin(a) * l * 0.5 + cos(a) * w], [x + cos(a) * l, y + sin(a) * l], [x + cos(a) * l * 0.5 + sin(a) * w, y + sin(a) * l * 0.5 - cos(a) * w]], P[3], null, { edge: P[0], light: 0.3, shade: 0.2, rag: 0 });
const COTTON = [ // [w, h, limbs, bolls [x, up, size], leaves [x, up, way]]
  [34, 30, [[[0, 0, 1.4], [-3, 7, 1], [-7, 13, 0.8]], [[0, 0, 1.4], [3, 8, 1], [6, 16, 0.8]], [[-1, 4, 1], [-10, 8, 0.7]]], [[-8, 17, 4.6], [6, 20, 5], [-12, 9, 3.6]], [[4, 8, -0.2], [-4, 9, 3.4], [7, 13, 0.3]]],
  [46, 42, [[[0, 0, 2.6], [1, 9, 2], [-2, 17, 1.6]], [[0, 12, 1.4], [9, 20, 1.1], [13, 26, 0.8]], [[-2, 16, 1.4], [-10, 22, 1], [-14, 24, 0.8]], [[-2, 16, 1.4], [1, 30, 0.8]]], [[-15, 27, 5], [13, 30, 5.4], [1, 33, 5.6], [17, 19, 3.8]], [[-6, 19, 3.6], [5, 16, 0.5], [9, 22, -0.7], [-1, 24, -2.4], [-11, 21, 2.2]]],
  [62, 60, [[[0, 0, 3.6], [-2, 13, 2.8], [2, 26, 2.2], [0, 36, 1.4]], [[-1, 17, 1.8], [-12, 27, 1.3], [-19, 33, 0.9]], [[1, 23, 1.8], [12, 31, 1.3], [19, 40, 0.9]], [[1, 30, 1.4], [-8, 42, 0.9]], [[-8, 23, 1], [-21, 24, 0.7]], [[10, 29, 1], [22, 28, 0.7]]], [[-21, 37, 5.6], [20, 44, 5.8], [-9, 47, 5.8], [5, 45, 5.2], [-24, 25, 4.2], [24, 30, 4.6]], [[-6, 21, 3.8], [6, 26, 0.4], [14, 33, -0.8], [-13, 29, -2.2], [2, 36, -0.6], [-4, 38, 3.9], [16, 28, 0.9]]],
];
const FERN = [[34, 28, [[-9, 11, -1], [9, 14, 1], [-3, 19, 1]]], [46, 40, [[-15, 13, -1], [15, 17, 1], [-9, 25, -1], [8, 27, 1], [-1, 32, 1]]]];
const PLUMES = [[44, 24, [[-17, 9, 2.4], [17, 10, 2.4], [-9, 17, 2.6], [10, 16, 2.5], [0, 20, 2.4]]], [62, 36, [[-25, 11, 3], [25, 13, 3], [-19, 21, 3.2], [18, 23, 3.2], [-7, 29, 3.2], [8, 28, 3]]]];
const MAKE = {
  cotton: v => { const [w, h, L, B, F] = COTTON[v]; return made(`cotton ${v}`, w, h, (x, b) => { const P = BARKS.down; roots(x, b, P, 3 + v * 2.4); limbs(L, x, b, P); for (const [a, up, t] of F) leaflet(x + a, b - up, t, 5 + v * 0.6, SAGE); for (const [i, [a, up, r]] of B.entries()) boll(x + a, b - up, r, i + v); }); },
  fern: v => { const [w, h, F] = FERN[v]; return made(`fern ${v}`, w, h, (x, b) => { for (const [i, [dx, up, d]] of F.entries()) crook(x + dx * 0.24, b + 1, dx * 0.7, up, i % 2 ? SAGE : ramp('#78875c'), 1.1 + v * 0.3, d); }); },
};

// ---- the golden wood
const AURUM = ['#4c2e26', '#865628', '#ad7a30', '#cb9a3e', '#dfb75c', '#f4dc94'], AMBER = ['#4a2a28', '#7c4a2a', '#a0672e', '#bd833a', '#d3a052', '#ecca84'];
const TIERS = [ // [w, h, limbs, pads]
  [44, 40, [[[0, 0, 2.4], [1, 12, 1.8], [-1, 24, 1.3], [0, 32, 0.8]], [[0, 11, 1.1], [-9, 15, 0.8]], [[0, 16, 1.1], [9, 21, 0.8]]], [[-9, 16, 10, 4], [9, 22, 10, 4], [-3, 29, 12, 4.6]]],
  [66, 56, [[[0, 0, 3.6], [-3, 13, 2.8], [2, 28, 2.1], [0, 44, 1.2]], [[-2, 16, 1.7], [-15, 22, 1.1]], [[1, 23, 1.6], [16, 30, 1]], [[1, 32, 1.2], [-9, 39, 0.8]]], [[-16, 23, 14, 5], [17, 31, 14, 5], [-9, 39, 15, 5.4], [5, 47, 13, 5]]],
  [80, 64, [[[2, 0, 3.6], [-7, 6, 3], [-7, 14, 2.6], [1, 21, 2.6]], [[2, 0, 3.6], [10, 7, 3], [9, 15, 2.6], [1, 21, 2.6]], [[1, 20, 3], [3, 31, 2.4], [8, 42, 1.6]], [[-6, 14, 1.6], [-17, 24, 1.3], [-25, 28, 0.9]], [[8, 15, 1.6], [23, 29, 1.1]], [[2, 28, 1.5], [-7, 42, 0.9]]], [[-24, 30, 14, 5], [23, 31, 13, 4.6], [-7, 43, 17, 6], [14, 46, 17, 6], [5, 54, 13, 4.4]]],
];
/** Leaves this tree has wound round itself, the way thread is wound on a spindle. */
function spindle(x, y0, y1, R, P, s) {
  const r = y => { const t = (y - y0) / (y1 - y0); return t <= 0 || t >= 1 ? 0 : R * sin(t ** 0.86 * PI) ** 0.72; };
  part((u, v) => abs(u - x - sin(v * 0.2 + s) * 0.5) < r(v) + (hash(floor(v / 2), u < x ? 1 : 2, 808 + s) - 0.4) * 1.5, [x - R - 2, y0, x + R + 2, y1], P[3], (u, v, c) => { const q = (u - x) / (R + 0.5), k = ((v * 2 + round((u - x) * 0.9) + 400) % 8), l = -q * 1.1 - (v - (y0 + y1) / 2) / (y1 - y0) * 0.8; return k < 2 ? of(P, 1 + l * 0.6) : of(P, 3 + l * 1.7 + (k < 4 ? 0.7 : 0) - (hash(u, v, 809 + s) < 0.12 ? 1 : 0)); }, { edge: P[0], light: 0.16, shade: 0.2, rag: 0 });
  for (let i = 0; i < 4; i++) { const v = y0 + (y1 - y0) * (0.25 + i * 0.17), d = hash(i, s, 810) < 0.5 ? -1 : 1, u = round(x + d * r(v)), l = 2 + floor(hash(i, s, 811) * 4); for (let k = 0; k < l; k++) raw(u + d * (k ? 1 : 0), round(v) + k, P[k === l - 1 ? 4 : 2]); }
}
const SPIN = [[26, 40, [[0, 8, 34, 6]]], [30, 56, [[0, 11, 51, 7.4]]], [50, 60, [[-10, 13, 36, 6], [11, 18, 46, 6.6], [1, 30, 56, 5.6]]]];
Object.assign(MAKE, {
  gilt: v => { const [w, h, L, F] = TIERS[v]; return made(`gilt ${v}`, w, h, (x, b) => { roots(x, b, BARKS.gilt, 4 + v * 2); limbs(L, x, b, BARKS.gilt); for (const [i, f] of F.entries()) leaves(put(x, b, [f]), AURUM, v * 9 + i, w, h, { size: 2.7, flat: 0.62, rag: 0.9, hang: 3, tip: AURUM[5] }); }); },
  spindle: v => { const [w, h, F] = SPIN[v]; return made(`spindle ${v}`, w, h, (x, b) => { roots(x, b, BARKS.gilt, 3 + v); if (F.length > 1) limbs([[[0, 0, 2.6], [0, 9, 2]], [[0, 8, 1.6], [-10, 15, 1]], [[0, 9, 1.6], [11, 20, 1]], [[0, 9, 1.5], [1, 32, 0.9]]], x, b, BARKS.gilt); else limb([[x, b, 2.4], [x, b - F[0][2] + 2, 1]], BARKS.gilt); for (const [i, [a, lo, hi, R]] of F.entries()) { spindle(x + a, b - hi, b - lo, R, AMBER, v * 5 + i); limb([[x + a, b - hi + 2, 0.8], [x + a + 1, b - hi - 3, 0.5]], BARKS.gilt); } }); },
  bracken: v => { const [w, h, F] = PLUMES[v]; return made(`bracken ${v}`, w, h, (x, b) => { for (const [i, [dx, up, r]] of F.entries()) plume(x, b, dx, up, i % 2 ? AMBER : AURUM, r); lump(x, b, 3, 2, AMBER[2], null, { edge: AMBER[0], k: 0, n: 2.4, rag: 0 }); }); },
});

// ---- the blossom orchard
const BLOOM = ['#5e3850', '#8d5366', '#ae6f7a', '#c78b8d', '#dcaca4', '#f3d8c8'], CREAM = ['#77607c', '#a48c9c', '#c9b5b2', '#e2d2c6', '#eee3d4', '#fdf7ea'];
const WEEP = [
  [46, 40, [[[0, 0, 2.4], [-3, 10, 1.9], [1, 20, 1.4], [6, 26, 0.9]], [[-2, 13, 1.1], [-10, 22, 0.8]]], [[-7, 25, 9, 5], [7, 27, 10, 5], [0, 30, 10, 5]], 9],
  [70, 56, [[[0, 0, 3.6], [-6, 12, 2.9], [-3, 25, 2.2], [6, 36, 1.4]], [[-5, 17, 1.8], [-16, 28, 1.2], [-21, 35, 0.8]], [[-2, 27, 1.6], [16, 34, 1]]], [[-19, 36, 13, 6], [0, 43, 17, 7.5], [18, 37, 14, 6]], 16],
  [84, 62, [[[0, 0, 4.2], [7, 12, 3.4], [4, 25, 2.6], [-6, 38, 1.6]], [[6, 16, 2], [20, 28, 1.3], [26, 36, 0.8]], [[3, 28, 1.8], [-18, 36, 1.1]]], [[25, 38, 14, 6], [-22, 39, 15, 6], [-2, 48, 20, 8], [12, 44, 12, 6]], 19],
];
const PLUM = [
  [40, 34, [[[0, 0, 2], [3, 8, 1.6], [-2, 16, 1.2], [2, 24, 0.8]], [[2, 10, 0.9], [11, 14, 0.7]], [[-1, 15, 0.9], [-10, 18, 0.7]]], [[11, 17, 7, 3.8], [-10, 21, 7, 3.6], [2, 26, 9, 4.6]]],
  [66, 54, [[[0, 0, 3.4], [-5, 9, 2.8], [3, 21, 2.2], [-3, 33, 1.6], [2, 42, 1]], [[1, 19, 1.5], [16, 22, 1.1], [23, 28, 0.7]], [[-1, 28, 1.4], [-15, 29, 1], [-22, 35, 0.7]], [[-4, 12, 1.2], [-14, 15, 0.8]]], [[22, 30, 10, 4.8], [-21, 37, 11, 5], [-15, 19, 7, 3.6], [3, 45, 13, 6]]],
];
Object.assign(MAKE, {
  weeping: v => { const [w, h, L, F, hang] = WEEP[v]; return made(`weeping ${v}`, w, h, (x, b) => { roots(x, b, BARKS.plum, 3 + v * 2); limbs(L, x, b, BARKS.plum); leaves(put(x, b, F), BLOOM, 30 + v, w, h, { size: 2.6, flat: 0.8, rag: 0.8, hang, tip: BLOOM[5], tex: (p, q) => (hash(p, q, 812) < 0.07 ? BLOOM[5] : null) }); }); },
  plum: v => { const [w, h, L, F] = PLUM[v]; return made(`plum ${v}`, w, h, (x, b) => { roots(x, b, BARKS.plum, 3 + v * 2.4); limbs(L, x, b, BARKS.plum); for (const [i, f] of F.entries()) leaves(put(x, b, [f]), CREAM, 40 + v * 5 + i, w, h, { size: 2.3, flat: 0.86, rag: 0.8, tex: (p, q, k) => (k > 0 && hash(p, q, 813) < 0.09 ? BLOOM[3] : null) }); }); },
  petal: v => made(`petal bush ${v}`, 34, 22, (x, b, w, h) => { limb([[x, b, 1.2], [x - 5, b - 6, 0.8]], BARKS.plum); limb([[x, b, 1.2], [x + 5, b - 6, 0.8]], BARKS.plum); leaves(put(x, b, v ? [[-6, 6, 7, 5], [6, 7, 7, 5], [0, 11, 8, 4.6]] : [[-3, 6, 9, 5], [7, 5, 6, 4], [-1, 11, 6, 4]]), v ? CREAM : BLOOM, 50 + v, w, h, { size: 2.4, flat: 0.8, tex: (p, q) => (hash(p, q, 814) < 0.1 ? (v ? BLOOM[3] : BLOOM[5]) : null) }); }),
});

// ---- the crystal grove
const ICE = ['#3f4f78', '#6680a8', '#86a2c0', '#a6c0d2', '#c9dce2', '#f2f8f0'], VIOLET = ['#46406e', '#6d649c', '#8d84b6', '#aca4cc', '#cbc6de', '#f1eef2'];
/** A crystal, six-sided: a light face, a plain one and a dark one under a cut point. (dx: how far its tip leans) */
function prism(x, b, h, r, dx, P, s = 0) {
  const cut = min(h * 0.4, r * 2.2), px = dx + (hash(s, 1, 815) - 0.5) * r, wide = z => (z < h - cut ? r * (0.86 + 0.14 * min(1, z / (h * 0.3))) : r * (h - z) / cut), mid = z => (z < h - cut ? dx * z / h : dx * (h - cut) / h + (px - dx * (h - cut) / h) * (z - h + cut) / cut);
  part((u, v) => { const z = b - v; return z >= -0.5 && z <= h && abs(u - x - mid(z)) <= wide(z) + 0.2; }, [x + min(0, dx, px) - r - 2, b - h, x + max(0, dx, px) + r + 2, b + 1], P[3], (u, v) => {
    const z = b - v - 0.5, q = (u + 0.5 - x - mid(z)) / (wide(z) + 0.3), tip = z > h - cut, crack = (z + round(q * 3) + s * 5) % 17 < 1 && q > -0.3; if (tip) return of(P, q < -0.2 ? 5 : q < 0.42 ? 4 : 2);
    if (z > h - cut - 1.2) return P[5]; if (abs(q + 0.34) < 0.6 / r) return P[5]; return of(P, (q < -0.34 ? 4 : q < 0.44 ? 3 : 1) - (crack ? 1 : 0) - (z < 3 ? 1 : 0));
  }, { edge: P[0], light: 0, shade: 0, rag: 0 });
}
const chips = (x, b, r, P, s, n = 5) => { for (let k = 0; k < n; k++) { const a = hash(k, s, 816) * PI, u = round(x + cos(a) * r), v = round(b + sin(a) * 3 - 1), z = 1 + floor(hash(k, s, 817) * 3); poly([[u, v + 1], [u + z + 1, v + 1], [u + 1, v - z - 0.6]], P[3], null, { edge: P[0], light: 0.3, shade: 0.2, rag: 0 }); } };
const CLUSTER = [ // [x, up, tall, half as wide, how far it leans]
  [34, 32, [[-7, 0, 15, 2.6, -5], [7, 0, 13, 2.4, 5], [0, -1, 24, 3.4, 1]]],
  [52, 50, [[-13, 1, 20, 3.2, -9], [13, 1, 24, 3.4, 9], [-6, 0, 33, 4, -5], [6, -1, 42, 4.6, 3], [-1, -3, 17, 3, -1], [16, -2, 11, 2.4, 5]]],
  [66, 58, [[-18, 1, 23, 3.4, -11], [19, 1, 27, 3.6, 11], [-10, 1, 39, 4.4, -8], [9, 0, 44, 4.6, 8], [0, -1, 52, 5.2, 1], [-7, -3, 20, 3.4, -3], [15, -3, 16, 3, 4]]],
];
Object.assign(MAKE, {
  crystal: (v, k = 0) => { const [w, h, C] = CLUSTER[v], P = k ? VIOLET : ICE; return made(`crystal ${v} ${k}`, w, h, (x, b) => { for (const [i, [a, up, z, r, dx]] of C.entries()) prism(x + (k ? -a : a), b - up, z, r, k ? -dx : dx, P, i + v * 7 + k * 3); chips(x, b + 1, w * 0.36, P, v + k * 4); }); },
  fan: v => made(`fan ${v}`, [40, 58][v], [30, 46][v], (x, b) => { const n = [7, 9][v], R = [22, 38][v]; for (const i of Array.from({ length: n }, (_, i) => i).sort((p, q) => abs(q - n / 2 + 0.5) - abs(p - n / 2 + 0.5))) { const a = (i / (n - 1) - 0.5) * 2.3, l = R * (1 - abs(a) * 0.24) * (0.82 + hash(i, v, 818) * 0.26), ux = sin(a), uy = -cos(a), r = 2 + v * 0.7; poly([[x + ux * 2, b - 1], [x + ux * l * 0.55 - uy * r, b + uy * l * 0.55 + ux * r], [x + ux * l, b + uy * l], [x + ux * l * 0.55 + uy * r, b + uy * l * 0.55 - ux * r]], i % 2 ? VIOLET[3] : VIOLET[2], (p, q, c) => { const side = (p + 0.5 - x) * uy - (q + 0.5 - b) * ux; return abs(side) < 0.5 ? VIOLET[5] : side > 0 ? tone(c, 0.24) : tone(c, -0.12); }, { edge: VIOLET[0], light: 0.1, shade: 0.12, rag: 0 }); } lump(x, b - 1, 5 + v * 2, 2.6, VIOLET[2], null, { edge: VIOLET[0], n: 2.4, k: 0.06, rag: 0 }); chips(x, b + 1, 12 + v * 6, VIOLET, v + 9, 4); }),
  /** A tree of glass: every arm bends over and hangs its leaves out like the drops of a lamp. */
  glass: v => made(`glass tree ${v}`, [44, 66][v], [42, 60][v], (x, b) => {
    const P = BARKS.glass, H = [30, 46][v], T = v ? [[0.34, 22], [0.58, 25], [0.82, 17]] : [[0.42, 15], [0.8, 13]]; roots(x, b, P, 3 + v * 2); limb([[x, b, 2 + v], [x - 1, b - H * 0.5, 1.4 + v * 0.5], [x + 1, b - H, 0.9]], P);
    for (const [k, r] of T) for (const d of [-1, 1]) { const y = b - H * k - (d > 0 ? 2 : 0), n = r > 16 ? 4 : 3; limb([[x, y + 2, 1.1], [x + d * r * 0.5, y - r * 0.24, 0.9], [x + d * r, y - r * 0.06, 0.7]], P); for (let i = 1; i <= n; i++) { const t = i / n, u = x + d * r * t, q = y + 2 - r * 0.24 * sin(t * PI * 0.8) * 1.05, l = 3 + floor(hash(i, k * 10 + d, 819) * 3) + v, C = (i + (d > 0 ? 1 : 0)) % 2 ? ICE : VIOLET; line(u, q, u, q + l, P[1]); poly([[u, q + l - 1], [u - 1.7, q + l + 3], [u, q + l + 6.4], [u + 1.9, q + l + 3]], C[3], (p, e, c) => (p + 0.5 < u ? C[4] : c), { edge: C[0], light: 0.3, shade: 0.24, rag: 0 }); } }
    prism(x + 1, b - H + 1, 9, 1.8, 0, ICE, 3);
  }),
});

// ---- the ash forest
const FLAKE = ['#3a3139', '#5d5359', '#817778', '#9f9590', '#b9b0a7', '#d6cec2'], GLOW = ['#6a221f', '#a8391f', '#d9632a', '#f0a042', '#fbd27c'];
/** A trunk that ends where it broke, not in a point. */
const broken = (x, y, r, a, P) => { for (let k = -r; k <= r; k++) { const l = 1 + floor(hash(k + 9, round(x), 820) * 4); for (let j = 0; j < l; j++) raw(x + k * cos(a) + j * sin(a), y - j * cos(a) + k * sin(a), j === l - 1 ? P[5] : P[4]); } };
/** Fire that is still in the wood: a thin lit crack. */
const hotLine = (pts, x, b, w = 1) => { for (let i = 1; i < pts.length; i++) line(x + pts[i - 1][0], b - pts[i - 1][1], x + pts[i][0], b - pts[i][1], GLOW[i % 2 ? 2 : 3], w); };
const CHAR = [ // [w, h, limbs, broken ends [x, up, half width, slant], a hot crack]
  [34, 36, [[[0, 0, 2.6], [1, 10, 2.1], [-2, 21, 1.6]], [[1, 11, 1.2], [8, 18, 0.9], [9, 26, 0.6]], [[-1, 17, 1], [-9, 22, 0.6]]], [[-2, 22, 1, -0.2]], null],
  [52, 56, [[[0, 0, 3.8], [-2, 13, 3], [1, 27, 2.3], [-1, 40, 1.7]], [[-1, 16, 1.8], [-11, 25, 1.4], [-13, 36, 1], [-19, 43, 0.6]], [[0, 24, 1.7], [12, 33, 1.2], [13, 44, 0.7]], [[-12, 30, 0.9], [-21, 31, 0.5]], [[12, 34, 0.8], [21, 38, 0.5]]], [[-1, 41, 1, 0.1]], [[-2, 3], [0, 8], [-2, 13], [-1, 18]]],
  [62, 60, [[[0, 0, 4.6], [4, 12, 3.6], [1, 24, 2.8], [6, 37, 2.1], [3, 47, 1.6]], [[3, 13, 2.2], [-9, 20, 1.6], [-15, 31, 1.2], [-12, 41, 0.7]], [[4, 32, 1.6], [16, 38, 1.1], [23, 47, 0.6]], [[-13, 28, 1], [-24, 31, 0.6]], [[15, 38, 0.9], [25, 36, 0.5]]], [[3, 48, 1, 0.15]], null],
];
const PALE = [
  [48, 44, [[[0, 0, 3], [-2, 11, 2.4], [2, 22, 1.8], [0, 32, 1]], [[-1, 12, 1.3], [-10, 21, 0.9]], [[1, 18, 1.2], [11, 26, 0.8]]], [[-10, 24, 9, 5], [10, 29, 10, 5], [-1, 35, 9, 4.6]]],
  [66, 60, [[[0, 0, 4], [3, 13, 3.2], [-2, 27, 2.4], [2, 41, 1.4]], [[2, 16, 1.8], [16, 26, 1.2], [21, 33, 0.8]], [[-1, 25, 1.7], [-15, 33, 1.1], [-23, 34, 0.7]]], [[19, 36, 12, 6], [-20, 38, 11, 5.5], [-3, 47, 14, 6.4], [9, 44, 9, 5]]],
];
Object.assign(MAKE, {
  charred: v => { const [w, h, L, B, hot] = CHAR[v]; return made(`charred ${v}`, w, h, (x, b) => { const P = BARKS.char; roots(x, b, P, 4 + v * 2); limbs(L, x, b, P); for (const [a, up, r, s] of B) broken(x + a, b - up, r, s, P); if (hot) hotLine(hot, x, b); }); },
  /** It burned standing, and the ash of its leaves has not yet let go. */
  ashen: v => { const [w, h, L, F] = PALE[v]; return made(`ashen ${v}`, w, h, (x, b) => { roots(x, b, BARKS.pale, 3 + v * 2.4); limbs(L, x, b, BARKS.pale); for (const [i, f] of F.entries()) leaves(put(x, b, [f]), FLAKE, 60 + v * 5 + i, w, h, { size: 2.2, flat: 0.8, rag: 1.5 }); for (let i = 0; i < 5 + v * 4; i++) { const u = x + (hash(i, v, 821) - 0.3) * w * 0.7, q = b - 2 - hash(i, v, 822) * h * 0.4; rect(u, q, 1 + (i % 2), 1, FLAKE[i % 3 ? 3 : 4]); } }); },
  snag: v => made(`snag ${v}`, 30, 22, (x, b) => { // what is left of a trunk: a hollow stump with a torn rim
    const P = BARKS.char, H = [11, 8][v]; roots(x, b, P, 6); poly([[x - 7, b], [x - 6, b - H * 0.6], [x - 5, b - H - 3], [x - 3, b - H + 1], [x, b - H - 1], [x + 2, b - H - 5 + v * 3], [x + 4, b - H], [x + 6, b - H - 1], [x + 6, b - H * 0.5], [x + 7, b]], P[3], barky(P), { edge: P[0], light: 0.24, shade: 0.26, rag: 0 });
    lump(x, b - H + 1, 4, 1.8, P[0], null, { edge: P[0], k: 0, n: 2.2, light: 0, shade: 0, rag: 0 }); if (!v) { rect(x - 1, b - H + 1, 3, 1, GLOW[1]); raw(x, b - H + 1, GLOW[2]); }
  }),
});

// ---- the ember fields
const COALS = ['#150a13', '#281724', '#3b2734', '#574350', '#7b686f', '#f0a042'];
/** Branches that fork and fork again; gives back where they end. */
function sprout(x, y, a, l, r, n, P, s, ends = []) {
  const ex = x + cos(a) * l, ey = y + sin(a) * l; if (n > 0) for (const d of [-1, 1]) sprout(ex, ey, a + d * (0.36 + hash(n, d + s, 823) * 0.34) - (a + PI / 2) * 0.2, l * (0.66 + hash(n, d + s, 824) * 0.2), r * 0.74, n - 1, P, s * 2 + d + 3, ends); else ends.push([ex, ey]);
  bar([[x, y, r], [ex, ey, max(0.7, r * 0.72)]], P[3], barky(P), { edge: P[0], light: 0.2, shade: 0.2, rag: 0 }); return ends;
}
/** A crown of coals: black on top, and on fire underneath. */
const coals = (boughs, s, w, h) => leaves(boughs, COALS, s, w, h, { size: 3, flat: 0.74, rag: 0.8, tex: (u, v, q) => (q < -0.66 ? COALS[4] : q < -0.16 ? COALS[3] : q < 0.3 ? COALS[2] : q < 0.58 ? COALS[1] : q < 0.88 ? GLOW[1] : hash(u, v, 825) < 0.5 ? GLOW[2] : GLOW[3]) });
const COALTREE = [
  [48, 46, [[[0, 0, 3], [5, 10, 2.5], [-3, 21, 2], [2, 32, 1.2]], [[2, 16, 1.2], [12, 24, 0.8]], [[-2, 20, 1.2], [-11, 26, 0.8]]], [[12, 27, 9, 5], [-11, 30, 9, 5], [1, 37, 11, 5.4]]],
  [66, 58, [[[0, 0, 4], [-7, 11, 3.3], [5, 24, 2.6], [-2, 38, 1.8]], [[0, 18, 1.8], [-16, 26, 1.2], [-21, 33, 0.8]], [[4, 26, 1.6], [18, 33, 1.1]]], [[-20, 36, 12, 6], [19, 37, 12, 6], [0, 46, 16, 7]]],
];
Object.assign(MAKE, {
  ember: v => { const [w, h, n, F] = [[36, 26, 2, [[-2, -2, 7], [1, -1.5, 9], [3, -1.05, 7]]], [54, 40, 2, [[-4, -2.35, 11], [-2, -1.8, 14], [2, -1.35, 13], [4, -0.85, 11]]]][v]; return made(`ember ${v}`, w, h, (x, b) => { const P = BARKS.coal; for (const [i, [a, t, l]] of F.entries()) for (const [ex, ey] of sprout(x + a, b, t, l, 1.8 + v * 0.7, n, P, v * 9 + i + 1)) { rect(ex - 1, ey - 1, 3, 3, GLOW[1]); rect(ex - 1, ey - 1, 2, 2, GLOW[3]); raw(ex - 1, ey - 1, GLOW[4]); } lump(x, b - 1, 5 + v * 2.6, 2.6, P[2], (p, q) => P[hash(p, q >> 1, 830) < 0.3 ? 1 : q < b - 2 ? 3 : 2], { edge: P[0], n: 2, k: 0.18, light: 0, shade: 0.16, rag: 0.7 }); roots(x, b, P, 6 + v * 3.4); }); },
  coal: v => { const [w, h, L, F] = COALTREE[v]; return made(`coal ${v}`, w, h, (x, b) => { roots(x, b, BARKS.coal, 4 + v * 2.4); limbs(L, x, b, BARKS.coal); for (const [i, f] of F.entries()) coals(put(x, b, [f]), 70 + v * 5 + i, w, h); }); },
  thorns: v => made(`thorns ${v}`, [30, 44][v], [22, 34][v], (x, b) => { for (const [i, [a, dx, up]] of [[[-6, -5, 10], [6, 6, 9], [-2, -2, 15], [3, 3, 13]], [[-9, -9, 14], [10, 9, 15], [-5, -4, 23], [6, 5, 20], [0, 1, 28]]][v].entries()) { const r = 1.8 + v * 0.7; bar([[x + a, b, r], [x + a + dx * 0.2, b - up * 0.5, r * 0.8], [x + a + dx, b - up, 0.3]], BARKS.coal[3], (p, q, c) => { const t = b - q, hot = 2 + up * 0.14 + (hash(p, i, 831) - 0.5) * 4; return t < hot * 0.4 ? GLOW[3] : t < hot * 0.75 ? GLOW[2] : t < hot ? GLOW[1] : (q + p) % 5 === 0 ? BARKS.coal[1] : c; }, { edge: BARKS.coal[0], light: 0.12, shade: 0.24, rag: 0 }); } for (let i = 0; i < 5 + v * 3; i++) { const p = round(x + (hash(i, v, 832) - 0.5) * (22 + v * 12)); rect(p, b - (i % 2), 2 + (i % 2), 2, BARKS.coal[1]); raw(p, b - (i % 2), BARKS.coal[3]); } }),
});

// ---- the obsidian crags
const BLACKGLASS = ['#0f0918', '#1d142c', '#2d2240', '#413357', '#6d5a92', '#b3a2d6'], SLATE = ['#1d1826', '#363040', '#4d4658', '#655d70', '#7f778b', '#aba4b4'];
/** A splinter of black glass: three rough faces, each split into flat chips, under a slanting break. */
function shard(x, b, h, r, dx, P, s) {
  const j = (k, m) => (hash(k, s, 826) - 0.5) * m, top = h * (0.86 + j(1, 0.1)), L = [[x - r, b], [x - r * 1.06 + dx * 0.3 + j(2, 2), b - h * 0.34], [x - r * 0.8 + dx * 0.68 + j(3, 2), b - h * 0.7], [x - r * 0.2 + dx, b - h]], R = [[x + r * 0.5 + dx, b - top], [x + r * 0.92 + dx * 0.6 + j(4, 2), b - h * 0.56], [x + r * 1.05 + dx * 0.2 + j(5, 2), b - h * 0.24], [x + r, b]], m = t => x + r * (0.1 - t * 0.12) + dx * t + sin(t * 9 + s) * r * 0.16;
  poly([...L, ...R], P[2], (u, v) => { const t = (b - v) / h, q = (u + 0.5 - m(t)) / r, cut = floor(t * 5 + q * 1.3 + hash(floor(t * 3), s, 827) * 1.6), k = hash(cut, q < -0.02 ? 1 : 2, 828 + s); if (abs(q + 0.02) < 0.55 / r) return P[t > 0.25 ? 5 : 4]; return q < 0 ? P[k < 0.3 ? 4 : k > 0.86 ? 2 : 3] : P[k < 0.26 ? 2 : 1]; }, { edge: P[0], light: 0.1, shade: 0.16, rag: 0 });
  line(...L[3], ...R[0], P[5]);
}
const vein = (x, b, pts) => { for (let i = 1; i < pts.length; i++) { const [a, p] = pts[i - 1], [c, q] = pts[i]; line(x + a, b - p, x + c, b - q, GLOW[1], 2); } for (let i = 1; i < pts.length; i++) { const [a, p] = pts[i - 1], [c, q] = pts[i]; line(x + a, b - p, x + c, b - q, i < pts.length - 1 ? GLOW[3] : GLOW[2]); } };
const CRAGS = [ // [w, h, splinters [x, up, tall, half as wide, lean], hot cracks]
  [36, 30, [[-6, 1, 14, 4, -4], [6, 1, 17, 4, 4], [0, 0, 23, 5, 0]], []],
  [58, 50, [[-15, 2, 22, 5.4, -7], [15, 2, 27, 5.6, 7], [3, 1, 43, 7, 3], [-7, 0, 32, 6.4, -4], [10, -1, 14, 5, 3]], [[[-8, 1], [-6, 7], [-9, 12], [-7, 17]]]],
  [72, 60, [[-20, 3, 29, 6.4, -9], [21, 3, 25, 6.4, 9], [8, 2, 42, 7.4, 6], [-5, 1, 53, 8.4, -3], [-14, -1, 17, 5.6, -5], [14, -1, 20, 6.4, 3]], [[[-4, 2], [-7, 9], [-3, 16], [-6, 24], [-4, 30]], [[15, 1], [13, 6], [16, 11]]]],
];
Object.assign(MAKE, {
  crag: v => { const [w, h, C, V] = CRAGS[v]; return made(`crag ${v}`, w, h, (x, b) => { for (const [i, [a, up, z, r, dx]] of C.entries()) shard(x + a, b - up, z, r, dx, BLACKGLASS, v * 7 + i); for (const p of V) vein(x, b, p); chips(x, b + 1, w * 0.38, BLACKGLASS, v + 20, 6); }); },
  /** Plates of slate, pushed up out of the ground and leaning on one another. */
  slate: v => made(`slate ${v}`, [40, 60][v], [30, 46][v], (x, b) => { const z = [0.62, 1][v]; for (const [i, [a, up, l, dx]] of [[-15, 2, 26, 12], [-6, 1, 38, 12], [4, 0, 31, 11], [13, -1, 20, 9]].entries()) { const X = x + a * z, B = b - up, r = 4.4 * z, H = l * z, e = dx * z; poly([[X - r, B], [X - r + e * 0.96, B - H], [X + r * 0.5 + e, B - H - 1.5], [X + r + e * 0.9, B - H + 3], [X + r, B]], SLATE[3], (p, q, c) => { const t = (b - q) / (H + 1), s = (p - X - e * t) / r; return s > 0.42 ? SLATE[1] : (q + floor(hash(i, 1, 829) * 5)) % 6 === 0 && hash(p >> 2, q, 830) < 0.6 ? SLATE[2] : hash(p >> 1, q >> 2, 831 + i) > 0.82 ? SLATE[4] : c; }, { edge: SLATE[0], light: 0.28, shade: 0.24, rag: 0 }); } chips(x, b + 1, 16 * z + 2, SLATE, v + 30, 5); }),
});

// ---- the things that stand about: what heaven built and let fall, what hell put up, the records of what you did, the vents
const MARBLE = ['#75688a', '#a596a8', '#c8bab8', '#ddd0c4', '#ebe1d2', '#fbf5e6'], BRASS = ['#4e3324', '#86602c', '#b98a3e', '#d6ac58', '#ecce86', '#fbf0c0'], IRON = ramp('#57495a'), HORN = ramp('#54343c');
const veined = s => (x, y, c) => (abs((x * 1.7 + sin(y * 0.33 + s) * 5 + y * 0.4 + 400) % 23 - 11) < 0.7 ? BRASS[2] : hash(x >> 1, y >> 1, 840 + s) < 0.1 ? MARBLE[2] : c);
/** A plume that rises from (x, y) and falls over: a rib, and vanes on both sides of it, split here and there. */
function fallen(x, y, dx, up, r, s) {
  const n = 22, X = t => x + dx * t, Y = t => y - up * sin(t * 2.5) + t ** 3 * abs(dx) * 0.42, near = (u, v) => { let best = 99, k = 0; for (let i = 0; i <= n; i++) { const d = hypot(u - X(i / n), v - Y(i / n)); if (d < best) { best = d; k = i; } } return [best, k]; }, w = k => r * min(1, k / n * 4 + 0.16) * (k > n * 0.72 ? 1 - (k - n * 0.72) / (n * 0.34) : 1);
  part((u, v) => { const [d, k] = near(u, v); return d < w(k) && !(d > w(k) * 0.55 && (k + s) % 6 === 0); }, [min(x, x + dx) - r - 2, y - up - r - 2, max(x, x + dx) + r + 2, y + abs(dx) * 0.42 + r + 2], DOWN[4], (u, v, c) => { const [d, k] = near(u + 0.5, v + 0.5), under = v + 0.5 > Y(k / n); return d < 0.7 ? DOWN[2] : (k + (under ? 1 : 0)) % 3 === 0 && d > r * 0.4 ? DOWN[under ? 2 : 3] : under ? DOWN[3] : c; }, { edge: DOWN[0], light: 0.3, shade: 0.24, rag: 0 });
}
Object.assign(MAKE, {
  /** A pillar of heaven, broken off: fluted, bound in brass, gold where the stone has healed. */
  pillar: v => made(`pillar ${v}`, 46, 54, (x, b) => {
    const H = [36, 24][v], flute = (p, q, c) => { const k = (p - x + 40) % 4, l = (p - x) / 7; return veined(v)(p, q, of(MARBLE, (k === 0 ? 1.6 : k === 1 ? 4.4 : 3.2) - l * 1.1)); };
    poly([[x - 12, b], [x - 12, b - 3], [x + 12, b - 3], [x + 12, b]], MARBLE[3], veined(3), { edge: MARBLE[0], light: 0.3, shade: 0.24, rag: 0 }); poly([[x - 10, b - 3], [x - 9, b - 7], [x + 9, b - 7], [x + 10, b - 3]], MARBLE[4], null, { edge: MARBLE[0], light: 0.3, shade: 0.26, rag: 0 });
    poly([[x - 6, b - 7], [x - 6, b - H - 5], [x - 3, b - H - 8], [x - 1, b - H - 3], [x + 2, b - H - 1], [x + 4, b - H + 3], [x + 7, b - H + 1], [x + 7, b - 7]], MARBLE[3], flute, { edge: MARBLE[0], light: 0.18, shade: 0.22, rag: 0 });
    for (const up of v ? [9, 18] : [9, 25]) { rect(x - 7, b - up - 3, 15, 1, BRASS[4]); rect(x - 7, b - up - 2, 15, 2, BRASS[2]); rect(x - 7, b - up, 15, 1, BRASS[0]); raw(x - 5, b - up - 2, BRASS[5]); rect(x + 5, b - up - 2, 3, 2, BRASS[1]); }
    lump(x + 16, b - 3, 5, 4, MARBLE[3], veined(7), { edge: MARBLE[0], light: 0.3, shade: 0.28, k: 0.05, n: 3, rag: 0.2 }); rect(x + 13, b - 4, 1, 3, MARBLE[1]); rect(x + 16, b - 5, 1, 4, MARBLE[1]); poly([[x - 19, b + 1], [x - 18, b - 3], [x - 15, b - 4], [x - 13, b + 1]], MARBLE[3], null, { edge: MARBLE[0], light: 0.3, shade: 0.24, rag: 0 });
  }),
  /** A white tree that carries feathers instead of leaves: a bent stem, and a few great plumes that fall away from its top. */
  feathered: v => made(`feathered ${v}`, [60, 82][v], [44, 62][v], (x, b) => {
    const P = BARKS.white, H = [21, 31][v], W = 5, F = v ? [[-31, 7, 4.2], [31, 9, 4.2], [-20, 17, 4.6], [22, 18, 4.4], [-5, 22, 4.4]] : [[-22, 5, 3.4], [22, 6, 3.4], [-13, 13, 3.6], [15, 13, 3.6], [-2, 16, 3.4]];
    roots(x, b, P, 5); limb([[x, b, 2.6 + v * 0.6], [x - 3, b - H * 0.4, 2.2 + v * 0.3], [x - 1, b - H * 0.75, 1.7], [x + 1, b - H, 1.4]], P); for (let i = 0; i < 6; i++) rect(x - 4 + (hash(i, v, 841) * 3), b - 4 - i * H / 6.6, 2 + (i % 2), 1, P[1]);
    for (const [i, [dx, up, r]] of F.entries()) fallen(x + 1, b - H + 1, dx, up, r * W / 5, i);
  }),
  /** A small cloud that has come loose and drifts over its own shadow. */
  cloudlet: v => made(`cloudlet ${v}`, [36, 46][v], [22, 26][v], (x, b) => { const y = b - 7; for (const [i, [a, up, r, q]] of [[[-9, 2, 6, 4.4], [9, 2, 6, 4.4], [-3, 6, 7, 5], [5, 5, 6, 4.4], [0, 1, 8, 4]], [[-13, 2, 7, 4.6], [13, 1, 7, 4.4], [-6, 7, 8, 6], [6, 6, 8, 5.4], [0, 11, 6, 4], [-2, 1, 10, 4.4]]][v].entries()) lump(x + a, y - up, r, q, DOWN[4], (p, e, c) => (e > y - up + q * 0.36 ? DOWN[2] : e > y - up - q * 0.1 ? DOWN[3] : c), { edge: DOWN[1], light: 0.3, shade: 0.28, k: 0.05, n: 2.3, ph: i, rag: 0 }); }),
  /** A horn of hell: it grew there. */
  spire: v => made(`spire ${v}`, [34, 42][v], [40, 56][v], (x, b) => {
    const H = [32, 48][v], d = v ? 1 : -1, ribs = (p, q, c) => { const m = (b - q + round(abs(p - x) * 0.4) + 40) % 5; return m === 0 ? HORN[1] : m === 1 ? HORN[4] : c; };
    for (const [a, dx, up, r] of [[-7, -5, 0.4, 2.6], [8, 5, 0.5, 2.8]]) bar([[x + a * 0.6, b, r + 1], [x + a, b - H * up * 0.5, r], [x + a + dx, b - H * up, 0.4]], HORN[2], ribs, { edge: HORN[0], light: 0.24, shade: 0.24, rag: 0 });
    bar([[x, b, 6 + v], [x + d * 2, b - H * 0.3, 4.6 + v], [x - d * 1, b - H * 0.62, 3], [x - d * 7, b - H * 0.86, 1.7], [x - d * 13, b - H, 0.4]], HORN[3], ribs, { edge: HORN[0], light: 0.26, shade: 0.28, rag: 0 }); vein(x, b, [[-1, 2], [1, 7], [-1, 12], [1, 17], [0, 21]].slice(0, 4 + v)); chips(x, b + 1, 12 + v * 3, HORN, v + 40, 5);
  }),
  /** An iron crook, a chain that hangs from it, and the shackle at its end, sprung open. */
  chain: v => made(`chain ${v}`, 40, 50, (x, b) => {
    const d = v ? -1 : 1, X = x - d * 9; bar([[X, b, 2.4], [X, b - 34, 1.8], [X + d * 3, b - 41, 1.6], [X + d * 10, b - 43, 1.5], [X + d * 16, b - 39, 1.2], [X + d * 17, b - 35, 0.9]], IRON[3], (p, q, c) => (hash(p, q >> 1, 843) < 0.16 ? '#7c4a38' : c), { edge: IRON[0], light: 0.3, shade: 0.26, rag: 0 }); lump(X, b - 1, 7, 3, HORN[2], null, { edge: HORN[0], n: 2.6, k: 0.07, rag: 0 });
    const cx = X + d * 17; for (let i = 0; i < 6; i++) { const y = b - 34 + i * 4; if (i % 2) { rect(cx - 1, y, 2, 5, IRON[0]); rect(cx, y, 1, 4, IRON[4]); } else { for (const [p, q, w1, h1] of [[-2, 0, 4, 1], [-2, 4, 4, 1], [-3, 1, 1, 3], [2, 1, 1, 3]]) rect(cx + p, y + q, w1, h1, IRON[0]); rect(cx - 2, y + 1, 1, 3, IRON[5]); rect(cx + 1, y + 1, 1, 3, IRON[2]); rect(cx - 1, y + 1, 2, 1, IRON[4]); rect(cx - 1, y + 3, 2, 1, IRON[2]); } }
    bar([[cx - 1, b - 10, 1.1], [cx - 5, b - 7, 1.1], [cx - 5, b - 3, 1]], IRON[3], null, { edge: IRON[0], light: 0.3, shade: 0.2, rag: 0 }); bar([[cx + 1, b - 10, 1.1], [cx + 6, b - 9, 1.1], [cx + 8, b - 5, 1]], IRON[3], null, { edge: IRON[0], light: 0.3, shade: 0.2, rag: 0 });
  }),
  /** The record of something you did. Good: a tall white stone, its writing still gold. Bad: a dark one, split, its writing still hot. */
  record: v => made(`record ${v}`, 38, 40, (x, b) => {
    if (v) {
      poly([[x - 13, b], [x - 12, b - 4], [x + 12, b - 4], [x + 13, b]], MARBLE[3], null, { edge: MARBLE[0], light: 0.3, shade: 0.26, rag: 0 }); poly([[x - 9, b - 4], [x - 10, b - 23], [x - 7, b - 30], [x, b - 34], [x + 7, b - 30], [x + 10, b - 23], [x + 9, b - 4]], BRASS[3], null, { edge: BRASS[0], light: 0.34, shade: 0.3, rag: 0 }); poly([[x - 6, b - 6], [x - 7, b - 22], [x - 5, b - 27], [x, b - 30], [x + 5, b - 27], [x + 7, b - 22], [x + 6, b - 6]], MARBLE[4], veined(11), { edge: BRASS[1], light: 0.2, shade: 0.2, rag: 0 });
      for (const [i, l] of [7, 9, 6, 8].entries()) for (let k = 0; k < l; k++) if ((k * 7 + i * 5) % 5 !== 3) raw(x - 4 + k, b - 17 + i * 3, BRASS[k % 3 ? 1 : 2]); for (const [p, q] of [[0, -26], [0, -25], [0, -24], [0, -23], [0, -22], [-1, -24], [1, -24], [-2, -24], [2, -24], [-2, -26], [2, -26], [-2, -22], [2, -22]]) raw(x + p, b + q, BRASS[p || q !== -24 ? 2 : 4]);
    } else {
      poly([[x - 13, b], [x - 10, b - 5], [x + 11, b - 4], [x + 14, b]], HORN[2], null, { edge: HORN[0], light: 0.24, shade: 0.26, rag: 0 }); poly([[x - 9, b - 4], [x - 12, b - 24], [x - 8, b - 32], [x - 2, b - 29], [x, b - 33], [x + 6, b - 31], [x + 8, b - 22], [x + 10, b - 4]], '#5f343a', (p, q, c) => (hash(p >> 1, q >> 2, 844) < 0.2 ? '#4c2a33' : c), { edge: '#1f0e18', light: 0.24, shade: 0.3, rag: 0.2 });
      for (const [i, l] of [8, 10, 7, 9].entries()) for (let k = 0; k < l; k++) if ((k * 5 + i * 3) % 6 !== 2) raw(x - 6 + k, b - 20 + i * 4, GLOW[k % 4 ? 1 : 2]); vein(x, b, [[-1, 32], [-3, 27], [1, 22], [-1, 16], [3, 11], [1, 5]]); poly([[x + 13, b + 1], [x + 14, b - 5], [x + 18, b - 3], [x + 18, b + 1]], '#5f343a', null, { edge: '#1f0e18', light: 0.24, shade: 0.24, rag: 0 });
    }
  }),
  /** A vent: a mouth in the rock with a broken rim. heat 0: banked, 1: it draws breath, 2: it burns. (Its middle is the middle of the picture.) */
  vent: heat => K.picture(`empyrean vent ${heat}`, 40, 24, () => {
    const x = 20, y = 12, r = (a, k) => 1 + (noise(a * 2.2 + 9, k, 1, 845) - 0.5) * 0.36, at = (u, v) => hypot((u + 0.5 - x) / 17, (v + 0.5 - y) / 9.4) / r(Math.atan2(v + 0.5 - y, u + 0.5 - x) + PI, 3);
    for (let v = 0; v < 24; v++) for (let u = 0; u < 40; u++) {
      const d = at(u, v), n = hash(u >> 1, v >> 1, 846), block = floor((Math.atan2(v - y, u - x) + PI) * 2.7 + noise(u, v, 5, 847)); if (d > 1.02) continue; const up = v < y;
      let c = d > 0.62 ? CRUST_[(d > 0.92 ? (up ? 4 : 1) : d > 0.72 ? (hash(block, 3, 848) < 0.4 ? 2 : 3) : up ? 1 : 4) + (n > 0.88 ? 1 : 0)] : up && d > 0.4 ? [CRUST_[0], GLOW[0], GLOW[1]][heat] : [n < 0.2 ? GLOW[0] : '#170a14', n < 0.24 ? GLOW[2] : GLOW[1], d < 0.3 ? GLOW[4] : n < 0.3 ? GLOW[2] : GLOW[3]][heat];
      if (d > 0.66 && d < 0.98 && abs(((Math.atan2(v - y, u - x) + PI) * 2.7 + noise(u, v, 5, 847)) % 1) < 0.14) c = heat ? GLOW[heat - 1] : CRUST_[0]; raw(u, v, c);
    }
    const line0 = []; for (let v = 0; v < 24; v++) for (let u = 0; u < 40; u++) if (!get(u, v) && (get(u - 1, v) || get(u + 1, v) || get(u, v - 1) || get(u, v + 1))) line0.push([u, v]); for (const [u, v] of line0) raw(u, v, CRUST_[0]);
  }),
  /** The fire out of a vent, frame f of 6: five tongues, each with its own beat. */
  flame: f => made(`flame ${f}`, 34, 38, (x, b) => {
    const T = [[-9, 13, 4.4, 0], [9, 14, 4.4, 2], [-4, 23, 5, 4], [5, 21, 5, 1], [0, 30, 5.6, 3]];
    for (const k of [0, 1, 2, 3]) for (const [a, h, r, p] of T) { const beat = sin((f + p) / 6 * PI * 2), H = (h + beat * 3) * [1, 0.76, 0.52, 0.3][k], R = r * [1, 0.72, 0.46, 0.26][k]; for (let j = 0; j <= H; j++) { const t = j / H, lick = sin(t * 5 + (f + p) / 6 * PI * 2) * t * 2.6, q = R * (1 - t) ** 0.7 * (0.75 + 0.25 * sin(t * PI)); for (let i = -Math.ceil(q); i <= Math.ceil(q); i++) if (abs(i) <= q) raw(x + a + lick + i, b - j, GLOW[k + 1]); } }
    for (const [i, a] of [-7, 3, 8].entries()) { const t = ((f + i * 2) % 6) / 6; rect(x + a + sin(t * 6 + i) * 2, b - 22 - t * 13, t < 0.6 ? 2 : 1, t < 0.6 ? 2 : 1, GLOW[t < 0.5 ? 3 : 2]); }
  }),
});
const CRUST_ = ['#1f0e18', '#35191f', '#432327', '#57302e', '#6c4038', '#8a5a4c'];

// ---------------------------------------------------------------- putting it down
// What grows in each land: [how many of a hundred, kind, look, more].
const GROWS = {
  meadow: [[16, 'cotton', 2], [20, 'cotton', 1], [16, 'cotton', 0], [24, 'fern', 1], [24, 'fern', 0]],
  golden: [[14, 'gilt', 2], [22, 'gilt', 1], [14, 'gilt', 0], [12, 'spindle', 2], [14, 'spindle', 1], [10, 'spindle', 0], [8, 'bracken', 1], [6, 'bracken', 0]],
  blossom: [[14, 'weeping', 2], [20, 'weeping', 1], [14, 'weeping', 0], [20, 'plum', 1], [14, 'plum', 0], [9, 'petal', 0], [9, 'petal', 1]],
  crystal: [[12, 'crystal', 2, 0], [17, 'crystal', 1, 0], [15, 'crystal', 0, 0], [7, 'crystal', 2, 1], [12, 'crystal', 1, 1], [9, 'crystal', 0, 1], [10, 'glass', 1], [6, 'glass', 0], [6, 'fan', 1], [6, 'fan', 0]],
  ash: [[16, 'charred', 2], [17, 'charred', 1], [15, 'charred', 0], [14, 'ashen', 1], [14, 'ashen', 0], [12, 'snag', 0], [12, 'snag', 1]],
  ember: [[19, 'ember', 1], [19, 'ember', 0], [16, 'coal', 1], [16, 'coal', 0], [14, 'thorns', 1], [16, 'thorns', 0]],
  obsidian: [[14, 'crag', 2], [20, 'crag', 1], [20, 'crag', 0], [18, 'slate', 1], [28, 'slate', 0]],
};
/** The picture of what grows in a land, for a chance h of 0 to 1: [picture, how wide its shadow is]. */
export function growth(land, h) { let k = h * 100; for (const [n, kind, v, more] of GROWS[land]) { if (k < n) { const c = MAKE[kind](v, more); return [c, round(c.width * (THIN.has(kind) ? 0.36 : 0.56))]; } k -= n; } return [MAKE[GROWS[land][0][1]](GROWS[land][0][2]), 20]; }
const THIN = new Set(['spindle', 'plum', 'glass', 'ashen', 'coal']);

const shadows = new Map();
/** The flat shadow under something w dots wide that stands at (x, y): a few rows of dots, thinner to the ends. */
export function shade(ctx, x, y, w, cx, cy, hell = false) {
  if (!prefs.shadows) return; w = max(5, round(w)); const key = w * 2 + (hell ? 1 : 0); let c = shadows.get(key);
  if (!c) { const h = w > 40 ? 7 : w > 20 ? 5 : 3, k = (c = Object.assign(document.createElement('canvas'), { width: w + 6, height: h })).getContext('2d'); k.fillStyle = hell ? 'rgba(14,4,16,0.42)' : 'rgba(66,44,88,0.3)'; for (let j = 0; j < h; j++) { const e = round(abs(j - (h - 1) * 0.42) / h * w * 0.3 + hash(j, w, 870) * 2.4); k.fillRect(e + (j >> 1), j, w - e * 2, 1); } shadows.set(key, c); }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, round((x - w * 2 + 4) / 4) * 4 - cx, round((y - c.height * 2.2) / 4) * 4 - cy, c.width * 4, c.height * 4);
}
/** Stand a picture with its foot at the world spot (x, y). Whoever walks behind something tall is seen through it. */
export function stand(ctx, c, x, y, cx, cy, viewer = null, flip = false) {
  const tall = (c.height - FOOT) * D, was = ctx.globalAlpha, over = viewer && tall > 70 && viewer.y + 26 < y - 2 && viewer.y + 26 > y - tall + 22 && abs(viewer.x - x) < c.width * 2 - 8;
  if (over) ctx.globalAlpha = was * 0.42; K.stamp(ctx, c, x, y + FOOT * D, cx, cy, D, flip); if (over) ctx.globalAlpha = was;
}
/** One thing of the land at the world spot (x, y): its shadow and its picture. */
export function thing(ctx, kind, v, x, y, cx, cy, viewer = null, flip = false, hell = false) { const c = MAKE[kind](v); shade(ctx, x, y, c.width * 0.6, cx, cy, hell); stand(ctx, c, x, y, cx, cy, viewer, flip); }

/** The mouth of a fire vent, on the ground, v being how high it burns (0 to 1). */
export const ventMouth = (ctx, x, y, v, cx, cy) => { const c = MAKE.vent(v > 0.6 ? 2 : v > 0.3 ? 1 : 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, round(x / 4) * 4 - 80 - cx, round(y / 4) * 4 - 48 - cy, 160, 96); };
/** And the fire out of it, for as long as it does harm. */
export const ventFire = (ctx, x, y, t, cx, cy) => K.stamp(ctx, MAKE.flame(floor(t / 5) % 6), x, y + 8 + FOOT * D, cx, cy, D);

// ---- where the land ends: in the north the cloud stops against the light, in the south the rock (or, once it has risen, the cloud) breaks off
const LIGHT = ink(['#e4d9ca', '#eee5d5', '#f5eddd', '#fbf6ea']), DARK = ink(['#0c0410', '#120715', '#1a0c1a', '#251322']);
/** How far the puffs along an edge bulge out at x: each about w dots wide. */
const bulge = (x, s, w) => { const i = floor(x / w); let best = 0; for (let k = i - 1; k <= i + 1; k++) { const m = (k + 0.5 + (hash(k, s, 873) - 0.5) * 0.6) * w, r = w * (0.6 + hash(k, s, 874) * 0.3), d = abs(x - m) / r; if (d < 1) best = max(best, sqrt(1 - d * d) * r * 0.6); } return best; };
const rim = (kind, x0, y0, n) => {
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), im = g.createImageData(n, n), out = new Uint32Array(im.data.buffer);
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
    const x = x0 + u, y = y0 + v; let col = 0;
    if (kind === 'top') { const e = -bulge(x, 1, 23) + 3; if (y < e - 1) { const w = noise(x, y * 6, 60, 875) * 0.7 + noise(x, y * 3, 17, 876) * 0.3; col = LIGHT[w > 0.62 ? 3 : w < 0.32 ? 0 : w < 0.44 ? 1 : 2]; } else if (y < e + 1) col = CLOUD[6]; else if (y < e + 4) col = CLOUD[5]; }
    else if (kind === 'cloud') { const e = bulge(x, 2, 26) - 4, f = bulge(x + 11, 3, 21) + 13; if (y >= e - 2 && y < e + 18) { const d = f - y; col = y < e ? CLOUD[6] : d > 9 ? CLOUD[4] : d > 6 ? CLOUD[3] : d > 3 ? CLOUD[2] : d > 0 ? CLOUD[1] : 0; } if (!col && y >= e) { const w = noise(x, y * 6, 60, 877) * 0.7 + noise(x, y * 3, 17, 878) * 0.3; col = LIGHT[w > 0.62 ? 3 : w < 0.32 ? 0 : w < 0.44 ? 1 : 2]; } }
    else { // the cliff: columns of rock, darker the deeper, and nothing under it
      const e = round((noise(x, 1, 9, 879) - 0.5) * 7 + (noise(x, 2, 31, 880) - 0.5) * 6), i = floor((x + (noise(x, y, 7, 881) - 0.5) * 3) / 7), l = 16 + hash(i, 4, 882) * 16, d = y - e; if (d < 0) continue;
      const a = ((x % 7) + 7) % 7, t = d / l; col = d < 1 ? ROCK[5] : t < 1 ? ROCK[max(0, (t < 0.3 ? 3 : t < 0.65 ? 2 : 1) - (hash(i, 5, 883) < 0.4 ? 1 : 0) + (hash(x, y >> 2, 884) > 0.93 ? 1 : 0))] : DARK[y < 34 + noise(x, 4, 12, 885) * 14 ? 2 : y < 64 + noise(x, 5, 20, 886) * 20 ? 1 : 0]; if (t < 1 && a === 0 && d > 2) col = ROCK[0];
    }
    out[v * n + u] = col;
  }
  g.putImageData(im, 0, 0); return c;
};
const rims = {}, rimOf = kind => (rims[kind] ??= K.land(null, { n: 32, keep: 160, maker: (x, y, n) => rim(kind, x, y, n) }));
/** What lies beyond the north and the south end of the land, over the ground. */
export function paintEnds(ctx, ws, cx, cy) {
  cx = round(cx); cy = round(cy); const a = round(E.top(ws) / 4) * 4, b = round(E.bottom(ws) / 4) * 4; if (cy < a + 24) rimOf('top')(ctx, cx, cy - a, 960, min(640, a + 24 - cy));
  if (cy + 640 > b - 32) { const y = max(cy, b - 32); ctx.save(); ctx.translate(0, y - cy); rimOf(isRisen(ws) ? 'cloud' : 'rock')(ctx, cx, y - b, 960, 640 - (y - cy)); ctx.restore(); }
}
export { MAKE };
