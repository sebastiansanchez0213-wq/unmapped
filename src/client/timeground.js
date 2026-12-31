// The ground of Tempus, six pixels to a dot, painted a square at a time: layered stone with its edges and cliffs, sand in
// long dunes with pans of dry clay between them, grass that thins out as it leaves the water, a river and a lake.

import * as L from '../sim/timelands.js';
import { cityDist } from '../sim/ysmere.js';
import { land, tone, noise, hash, int32 } from './dots.js';

export const D = 6;
const ramp = c => [-0.52, -0.34, -0.17, 0, 0.15, 0.4].map(k => tone(c, k)), calm = c => [-0.5, -0.3, -0.1, 0, 0.09, 0.32].map(k => tone(c, k));
/** Every material from its deepest dot to its brightest. */
export const RAMP = {
  sand: ramp('#a67d57'), clay: ramp('#c4ab87'), soil: calm('#8a6c4e'), straw: calm('#a0905a'), grass: calm('#7f844f'), wet: ramp('#6f5a45'),
  water: ['#2a4042', '#34504e', '#456660', '#5d7f70', '#839f84', '#c0cfb0'],
  stone: ['#a98f6e', '#a46d50', '#b88663', '#c7ad89', '#946759', '#b28a60', '#a06849', '#8c5d4b'].map(ramp),
};
const INK = Object.fromEntries(Object.entries(RAMP).map(([k, v]) => [k, k === 'stone' ? v.map(r => Uint32Array.from(r, int32)) : Uint32Array.from(v, int32)]));
const at = (P, k) => P[k < 0 ? 0 : k > 5 ? 5 : k];
/** A grain of chance for one dot (the kit's own hash shows its pattern when it is used on every dot). */
const chance = (x, y, s) => { let h = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** Patches with torn edges, 0 to 1. */
const patch = (x, y, long, s) => noise(x * 0.8 + y * 0.6 + 900, y * 0.8 - x * 0.6, long, s) * 0.52 + noise(x * 0.94 - y * 0.34, y * 0.94 + x * 0.34, long / 2.3, s + 1) * 0.28 + noise(x, y, long / 5.5, s + 2) * 0.2;

const N = 48, UP = 16, SIDE = 3, W = N + SIDE * 2, H = N + UP + SIDE, lay = new Uint8Array(W * H), face = new Uint8Array(W * H), deep = new Uint8Array(W * H), from = new Uint8Array(W * H), wet = new Float32Array(W * H), lush = new Uint8Array(W * H);
/** How far along it is from the crest of one dune to the next. */
const wind = (x, y) => (x * 0.36 + y * 0.94) / 104 + (noise(x, y, 210, 732) - 0.5) * 1.5 + (noise(x, y, 74, 733) - 0.5) * 0.42 + (noise(x, y, 17, 734) - 0.5) * 0.05;
/** Small stones that lie about: [how light] of the dot, or 0 if there is none on it. */
function pebble(x, y, much, s) {
  const i = Math.floor(x / 11), j = Math.floor(y / 9), h = hash(i, j, s); if (h > much) return 0;
  const w = 2 + Math.floor(hash(i, j, s + 1) * 2.6), t = w > 3 ? 3 : 2, u = x - i * 11 - Math.floor(hash(i, j, s + 2) * (11 - w)), v = y - j * 9 - Math.floor(hash(i, j, s + 3) * (8 - t));
  if (u < 0 || v < 0 || u >= w || v > t || (w > 2 && v === 0 && (u === 0 || (w > 3 && u === w - 1)))) return 0;
  return v === t ? 1 : v === 0 || (u === 0 && v < t - 1) ? 5 : u === w - 1 ? 2 : 3;
}
/** Tufts: a few blades standing up out of the ground. 0 for nothing, else 1 dark, 2 middling, 3 light. */
const BLADES = [['..3..', '3.2.3', '22.22', '.121.'], ['.3...', '.2.3.', '.212.', '..1..'], ['3..3.', '2.32.', '.221.', '.11..'], ['...3', '3.2.', '2.2.', '.11.']];
function tuft(x, y, much, s) {
  const i = Math.floor(x / 13), j = Math.floor(y / 10); if (hash(i, j, s) > much) return 0;
  const T = BLADES[Math.floor(hash(i, j, s + 1) * 4)], u = x - i * 13 - Math.floor(hash(i, j, s + 2) * 9), v = y - j * 10 - Math.floor(hash(i, j, s + 3) * 7), c = T[v]?.[u]; return c > '0' ? +c : 0;
}
/** How much grows at a place, with what the old wells of Ysmere water round its walls. */
const grows = (X, Y) => { const d = cityDist(X, Y); return d > 620 ? L.green(X, Y) : Math.max(L.green(X, Y), 0.86 - d / 520 + (noise(X, Y, 340, 779) - 0.5) * 0.5); };
/** Mud that dried and split: true on a crack. */
function crack(x, y) {
  const n = 14; x += (noise(x, y, 9, 746) - 0.5) * 7; y += (noise(x, y, 9, 747) - 0.5) * 6; const i = Math.floor(x / n), j = Math.floor(y * 1.35 / n); let a = 1e9, b = 1e9;
  for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) { const d = Math.hypot((p + 0.1 + hash(p, q, 741) * 0.8) * n - x - 0.5, (q + 0.1 + hash(p, q, 742) * 0.8) * n - (y + 0.5) * 1.35); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return b - a < 1.05;
}
function sandy(x, y, g, X, Y) {
  const a = L.dune(X, Y), h = chance(x, y, 735);
  if (a < 0.1 + (noise(x, y, 11, 745) - 0.5) * 0.12) { // flat ground between the dunes: gravel, or a pan of clay
    const pan = L.pan(X, Y) + (patch(x, y, 24, 736) - 0.5) * 0.07; if (pan > 0) return at(INK.clay, 3 - (pan < 0.014 || (pan > 0.05 && crack(x, y)) ? 1 : 0) - (h < 0.012 ? 1 : 0));
    const p = pebble(x, y, patch(x, y, 70, 748) > 0.56 ? 0.12 : 0.022, 743); if (p) return at(INK.stone[4], p); return at(INK.sand, (g + (h * 3 % 1 - 0.5) * 0.12 < 0.05 && patch(x, y, 120, 739) + (h * 7 % 1 - 0.5) * 0.2 > 0.56 ? 3 : 2) + (h < 0.06 ? -1 : h > 0.95 ? 1 : 0));
  }
  const p = wind(x, y), t = p - Math.floor(p), slip = a < 0.24 ? 0 : 0.27 * a, rag = (h - 0.5) * 0.085;
  if (t < slip) { const q = t / slip + rag * 2; return at(INK.sand, q < 0.5 ? 1 : 2); } // the steep side, out of the light
  const up = (t - slip) / (1 - slip), lift = up * a; if (t > 1 - 0.018 && a > 0.25) return at(INK.sand, 5); // the crest
  const r = Math.sin(p * 118 + noise(x, y, 13, 740) * 5), rip = lift > 0.2 && lift < 0.8 && noise(x, y, 46, 744) > 0.58 && r > 0.8 && h > 0.25 ? -1 : 0; // the wind's small marks
  return at(INK.sand, (lift + rag > 0.62 ? 4 : lift + rag > 0.24 ? 3 : 2) + (h < 0.035 ? -1 : h > 0.975 ? 1 : 0) + rip);
}
function square(x0, y0, n) {
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), k = c.getContext('2d'), im = k.createImageData(n, n), out = new Uint32Array(im.data.buffer), X0 = x0 * D, Y0 = y0 * D, S = n * D;
  const stony = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S]].some(([a, b]) => L.inland(X0 + a, Y0 + b) > -260), watery = [[0, 0], [S, 0], [0, S], [S, S], [S / 2, S / 2]].some(([a, b]) => L.water(X0 + a, Y0 + b) > -330);
  // what lies where
  for (let v = -UP, q = 0; v < n + SIDE; v++) for (let u = -SIDE; u < n + SIDE; u++, q++) { const X = (x0 + u) * D + 3, Y = (y0 + v) * D + 3; lay[q] = stony ? L.layerAt(X, Y) : 0; wet[q] = watery ? L.water(X, Y) + (noise(x0 + u, y0 + v, 9, 751) - 0.5) * 26 : -999; }
  // the faces of the stone, looked for from the top of each column down
  if (stony) for (let u = 0; u < W; u++) { let high = 0, k0 = 0, top = 0; for (let v = 0; v < H; v++) { const q = v * W + u, was = v ? lay[q - W] : lay[q]; if (lay[q] < was) { let f = 0; for (let l = lay[q] + 1; l <= was; l++) f += l === L.RIM ? L.drop((x0 + u - SIDE) * D, (y0 + v - UP) * D) : 2 + (l & 1); high = Math.min(UP - 2, Math.max(0, high - k0) + f); k0 = 0; top = was; } else if (lay[q] > was) high = 0; k0++; face[q] = high && k0 <= high ? k0 : 0; deep[q] = high && k0 > high && k0 <= high + (high > 6 ? 3 : 1) ? 1 : 0; from[q] = high ? top * 16 + high : 0; } }
  else { face.fill(0); deep.fill(0); }
  // where grass grows
  for (let v = -1; v <= n; v++) for (let u = -1; u <= n; u++) { const x = x0 + u, y = y0 + v, g = grows(x * D + 3, y * D + 3), q = (v + UP) * W + u + SIDE; lush[q] = g < 0.08 || wet[q] > -16 ? 0 : g + (patch(x, y, 96, 761) - 0.5) * 0.7 + (noise(x, y, 4, 762) - 0.5) * 0.05 > 0.42 ? 1 : 0; }
  for (let v = 0, o = 0; v < n; v++) for (let u = 0; u < n; u++, o++) {
    const q = (v + UP) * W + u + SIDE, x = x0 + u, y = y0 + v, X = x * D + 3, Y = y * D + 3, w = wet[q], h = chance(x, y, 752), l = lay[q];
    if (w > 0) { out[o] = waters(x, y, q, w, h, X, Y); continue; }
    if (stony && (l || face[q] || deep[q] || L.inland(X, Y) > 60)) { out[o] = stone(x, y, q, l, h, X, Y); continue; }
    const g = grows(X, Y);
    if (lush[q]) {
      const rich = g + (patch(x, y, 120, 763) - 0.5) * 0.5 + (h - 0.5) * 0.02 > 0.8, P = rich ? INK.grass : INK.straw, thick = patch(x, y, 52, 765), b = tuft(x, y, thick > 0.58 ? 0.75 : 0.06, 766);
      if (!lush[q + W]) { out[o] = at(P, 1); continue; } // the edge of the turf
      out[o] = at(P, b ? [0, 1, 3, 4][b] : (thick + (h - 0.5) * 0.05 > 0.55 ? 2 : 3) + (h < 0.025 ? -1 : 0)); continue;
    }
    if (-w < 24 + noise(x, y, 40, 753) * 70) { const p = pebble(x, y, 0.3, 754); out[o] = p ? at(INK.stone[3], p) : at(-w < 13 ? INK.wet : INK.clay, -w < 13 ? 3 : 2 + (h > 0.88 ? 1 : h < 0.1 ? -1 : 0)); continue; } // the shore
    if (lush[q - W]) { out[o] = at(g > 0.2 ? INK.soil : INK.sand, 1); continue; }
    if (g > 0.24 + (patch(x, y, 40, 768) - 0.5) * 0.2 + (h * 5 % 1 - 0.5) * 0.09) { const p = pebble(x, y, 0.06, 769); out[o] = p ? at(INK.stone[0], p) : at(INK.soil, (patch(x, y, 50, 770) + (h * 7 % 1 - 0.5) * 0.16 > 0.55 ? 4 : 3) + (h < 0.06 ? -1 : h > 0.96 ? 1 : 0)); continue; }
    const b = g > 0.05 && tuft(x, y, 0.05 + g * 0.5, 771); out[o] = b ? at(INK.straw, [0, 1, 3, 4][b]) : sandy(x, y, g, X, Y);
  }
  k.putImageData(im, 0, 0); return c;
}
/** A dot of stone: on top of a layer, on its face, or in its shadow. */
function stone(x, y, q, l, h, X, Y) {
  const f = face[q];
  if (f) {
    const top = from[q] >> 4, high = from[q] & 15, P = INK.stone[top], turn = (face[q + 1] || (lay[q + 1] > l ? 0 : 15)) - (face[q - 1] || (lay[q - 1] > l ? 0 : 15)), lit = turn > 1 ? -1 : turn < -1 ? 1 : 0; // (which way this bit of the wall looks)
    if (high < 6) return at(P, (f === 1 ? 2 : 1) + (lit > 0 ? 1 : 0) - (h < 0.14 ? 1 : 0));
    const line = f + (noise(x, 3, 13, 755) - 0.5) * 2.4, B = line < 3 ? P : line < 4 ? null : line < 6.4 ? INK.stone[3] : line < 7.4 ? null : INK.stone[1], col = hash(x, Math.floor(y / 9), 756); if (!B) return at(INK.stone[4], 0); // the seams between beds
    return at(B, 2 + lit + (col < 0.15 ? -2 : col > 0.86 ? 1 : 0) - (f > high - 2 ? 1 : 0));
  }
  const P = INK.stone[l]; if (deep[q]) return at(P, 1);
  if (lay[q + W] < l) return at(P, 5); if (lay[q - 1] < l) return at(P, 4); if (lay[q + W] > l || lay[q - 1] > l) return at(P, 1); if (lay[q + 1] < l) return at(P, 2);
  const p = pebble(x, y, l ? 0.035 : 0.16, 757); if (p) return at(INK.stone[(l + 3) & 7], p);
  const t = l ? L.bed(X, Y) - L.TOPS[l - 1] : 1, thin = t > 0.3 && t < 0.35 && noise(x, y, 26, 758) > 0.45; // thinner beds, worn nearly level
  return at(P, (patch(x, y, 70, 759) > 0.55 ? 4 : 3) - (thin ? 1 : 0) - (h < 0.03 ? 1 : 0));
}
/** A dot of water: a bank over it, sand under it, and the way it runs. */
function waters(x, y, q, w, h, X, Y) {
  const P = INK.water; if (wet[q - W] <= 0) return at(noise(x, y, 26, 772) > 0.4 ? INK.soil : INK.clay, noise(x, y, 26, 772) > 0.4 ? 0 : 1); if (wet[q - W * 2] <= 0) return P[1];
  const [d, along] = L.stream(X, Y), run = d < 150, k = w < 14 ? 4 : w < 40 + noise(x, y, 18, 773) * 30 ? 3 : w < L.DEEP - 30 + (noise(x, y, 30, 774) - 0.5) * 90 ? 2 : 1;
  if (run && w < 100) { const f = noise(along / D * 0.045, d / D * 0.55 + 40, 1, 775) + (noise(x, y, 5, 777) - 0.5) * 0.12; return at(P, k + (f > 0.8 ? 1 : f < 0.17 ? -1 : 0)); }
  const f = noise(x * 0.05, y * 0.8, 1, 776); return at(P, k + (f > 0.84 ? 1 : 0));
}
export const timeGround = land(null, { d: D, n: N, keep: 90, maker: square });
