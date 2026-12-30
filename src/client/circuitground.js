// Circuitra's ground, 4 px a dot: lacquered board in panels, dunes of rust, drifts of ash, broken display glass, black
// sand combed round the magnets; the coolant lakes in their crust of salt, and the electric sea. Painted in squares as
// you come to them (dots.js `land`); what moves on it (light in the copper, sparks on the water, the haze) is drawn on top.

import { land, tone, mix, hash, noise, fbm, raw, get } from './dots.js';
import * as C from '../sim/circuitra.js';
import { MINT, PALE, night } from './circuitkit.js';

const N = 32, HD = C.MH / 4, WD = C.MW / 4;
export const SAND = '#504e82', ASH = '#8e8b98', GLASS = '#4f9a9e', RUST = '#b26c42', BOARD = '#2f7658';
/** The plain colour of each country's ground, by its number. */
export const FLOOR = [SAND, ASH, GLASS, RUST, BOARD];
const SALT = '#dfe6d8', WATER = '#35b2ca', WEAVE = ['#8a8f5c', '#7f8654'];

let F = false, X0 = 0, Y0 = 0, stale = true; // is this planet mirrored; the square being painted
const U = y => (F ? HD - 1 - y : y); // a row of dots, unmirrored
const ZW = N / 2 + 12, zones = new Uint8Array(ZW * ZW), ACROSS = WD / 2 + 12, known = [null, null]; // which country each 2 by 2 dots belong to, once worked out
let wet = false, near = [];
function look(x0, y0) {
  X0 = x0; Y0 = y0;
  for (let b = 0; b < ZW; b++) for (let a = 0; a < ZW; a++) {
    const x = x0 - 12 + a * 2, y = y0 - 12 + b * 2, at = (y / 2 + 6) * ACROSS + x / 2 + 6, all = known[+F] ??= new Uint8Array(ACROSS * (HD / 2 + 40));
    zones[b * ZW + a] = (all[at] ||= 1 + C.regionAt((x + (hash(x >> 3, y >> 1, 41) - 0.5) * 6) * 4, U(y) * 4)) - 1;
  }
  const ux = x0 * 4 + N * 2, uy = U(y0 + N / 2) * 4; // the magnets whose lines come this far, and is there a lake
  wet = C.LAKES.some(([a, b, rx, ry]) => Math.abs(ux - a) < rx * 1.7 + 200 && Math.abs(uy - b) < ry * 1.9 + 200);
  near = C.giantsIn(ux - 700, uy - 700, ux + 700, uy + 700).filter(o => o.k === 'shoe' || o.k === 'rod').map(o => ({ x: o.x / 4, y: C.Y({ flip: F }, o.y) / 4 - 4, a: o.k === 'shoe' ? 22 : 11, up: o.k === 'rod' }));
}
const zone = (x, y) => zones[((y - Y0 + 12) >> 1) * ZW + ((x - X0 + 12) >> 1)];

// ---- what each country is made of
function board(x, y) {
  let q = 0; for (let k = 1; k < 6 && !q; k++) if (zone(x, y + k) !== 4) q = k;
  if (q) return q === 1 ? '#2c2a30' : q === 5 ? '#62b48c' : q === 4 ? '#1f5540' : hash(x >> 2, q, 42) < 0.3 ? '#8c7e50' : '#a4965e'; // its cut edge: lacquer, fibre, shadow
  if (zone(x - 1, y) !== 4 || zone(x, y - 1) !== 4) return '#5aa882';
  const w = fbm(x, y, 46, 43); // where the lacquer has come off: woven fibre
  if (w > 0.77) return WEAVE[((x >> 1) + (y >> 1)) & 1];
  if (w > 0.762) return '#205842';
  const r = Math.floor(y / 47), k = Math.floor((x + r * 29) / 71), a = x + r * 29 - k * 71, b = y - r * 47, h = hash(k, r, 44);
  if ((b === 0 || a === 0) && hash(x >> 3, y >> 3, 45) > 0.2) return '#256349';
  if (b === 1 || a === 1) return '#36805f';
  const c = h < 0.3 ? '#2b6f52' : h > 0.72 ? '#347e5e' : BOARD;
  if (h > 0.55 && h < 0.7 && a > 5 && a < 13 && b > 5 && b < 12) { const e = Math.max(Math.abs(a - 9), Math.abs(b - 8.5)); return e > 3 ? '#205842' : e > 1.6 ? '#c0a874' : '#1b3a34'; } // a mounting hole
  return fbm(x, y, 34, 46) > 0.6 ? tone(c, 0.05) : c;
}
function rust(x, y) {
  const d = fbm(x * 0.5 + y * 0.25, y * 1.15, 58, 47) * 4.6, f = d - Math.floor(d), n = fbm(x, y, 21, 48);
  const c = Math.floor(d) & 1 ? '#aa653d' : RUST;
  if (f > 0.95) return '#d29058';
  if (f < 0.12) return f < 0.03 ? '#844832' : f < 0.075 ? '#965436' : '#a05c3a';
  if (n > 0.6) { // plates that show through, coming off in flakes
    const r = Math.floor(y / 7), q = x + (r & 1) * 8, k = Math.floor(q / 16), a = q - k * 16, b = y - r * 7, h = hash(k, r, 49);
    if (h < 0.18) return tone(c, -0.07);
    return b === 6 && a > 1 && a < 14 ? '#844832' : a === 0 ? '#8e5036' : b === 0 ? '#cc8a5a' : h > 0.8 ? '#c47c48' : h < 0.42 ? '#a05c3a' : '#b87046';
  }
  return n < 0.38 ? tone(c, 0.06) : c;
}
function ash(x, y) {
  const d = fbm(x * 0.5, y * 1.15, 52, 50) * 5, l = Math.floor(d), f = d - l;
  if (f > 0.9) return '#aca9b4';
  if (f < 0.1) return '#73707f';
  if (f < 0.2 && (x + y) % 2 === 0) return '#7f7c8a';
  return hash(x >> 2, y >> 1, 51) < 0.01 ? '#66626f' : l & 1 ? '#8a8794' : ASH;
}
function glass(x, y) {
  const S = 27, gx = Math.floor(x / S), gy = Math.floor(y / S); let d1 = 1e9, d2 = 1e9, id = 0, bx = 0, by = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = gx + i, b = gy + j, px = (a + 0.1 + hash(a, b, 52) * 0.8) * S, py = (b + 0.1 + hash(a, b, 53) * 0.8) * S, d = Math.abs(x - px) * 0.9 + Math.abs(y - py) * 1.1 + Math.max(Math.abs(x - px), Math.abs(y - py)) * 0.5; if (d < d1) { d2 = d1; d1 = d; id = hash(a, b, 54); bx = px; by = py; } else if (d < d2) d2 = d; }
  const e = d2 - d1, up = (y - by) + (x - bx) < 0;
  if (e < 1.7) return '#2f6a78';
  if (id < 0.1) { const m = ((x % 6) + 6) % 6; return e < 4 ? '#3a5a70' : y % 5 === 0 ? '#33506a' : m < 2 ? '#5a5676' : m < 4 ? '#3f7478' : '#3d5f8c'; } // the pane is gone: rows of dead dots
  if (e < 4 && up) return '#8ed0c8';
  const c = id < 0.34 ? '#48908f' : id < 0.6 ? GLASS : id < 0.84 ? '#57a5a4' : '#4a92a4';
  if (id > 0.93 && Math.abs(y - Math.round(by)) < 1 && hash(x >> 2, y, 55) > 0.2) return '#a4f8d4'; // a line that is still lit
  return id > 0.4 && ((x + y) % 40 + 40) % 40 < 5 ? tone(c, 0.08) : c;
}
function sand(x, y) {
  const n = fbm(x * 0.5, y * 1.3, 30, 56); let c = n > 0.6 ? '#585690' : n < 0.4 ? '#494778' : SAND, best = null, rr = 1e9;
  for (const m of near) { const dx = x - m.x, dy = (y - m.y) * 1.35, r1 = m.up ? Math.hypot(dx, dy - m.a) : Math.hypot(dx - m.a, dy), r2 = m.up ? Math.hypot(dx, dy + m.a) : Math.hypot(dx + m.a, dy); if (r1 * r2 < rr) { rr = r1 * r2; best = [dx, dy, m]; } }
  if (best && rr < 11500) { // the lines of the field, from pole to pole, with a groove and a crest to each
    const [dx, dy, m] = best, s = Math.PI / 9, psi = m.up ? Math.atan2(dx, dy - m.a) - Math.atan2(dx, dy + m.a) : Math.atan2(dy, dx - m.a) - Math.atan2(dy, dx + m.a);
    const t = psi / s, off = (t - Math.round(t)) * s * rr / (2 * m.a), kept = rr < 7000 || hash(x >> 2, y >> 2, 57) > (rr - 7000) / 4500;
    if (kept && off > -0.9 && off <= 0.6) return '#3f3d6a';
    if (kept && off > 0.6 && off < 1.8) return '#7471b0';
  } else if (n > 0.52 && n < 0.535) c = '#6663a0'; // long low dunes elsewhere
  return c;
}
const COUNTRY = [sand, ash, glass, rust, board];
/** As seen in the dark, where `night` would light it by mistake or lose it: the panes of the glass country are deep teal, the black sand has its dunes. */
const SEEN = {
  '#48908f': '#122e2e', [GLASS]: '#173939', '#57a5a4': '#1c4443', '#4a92a4': '#1a414d', [tone(GLASS, 0.08)]: '#234b49', [tone('#57a5a4', 0.08)]: '#285755', [tone('#4a92a4', 0.08)]: '#265462', [tone('#48908f', 0.08)]: '#1b3f3e', '#8ed0c8': '#3f8478', '#2f6a78': '#071012',
  [SAND]: '#1d2133', '#585690': '#23283d', '#494778': '#181b2a', '#3f3d6a': '#10121d', '#7471b0': '#3a4260', '#6663a0': '#2e344c',
}, dim = (c, key) => SEEN[c] ?? warm(c, night(c, key));
/** Rust and copper keep their warmth in the dark: c as it is, n as the night leaves it. */
function warm(c, n) { const v = (s, i) => parseInt(s.slice(i, i + 2), 16); return c[0] === '#' && n[0] === '#' && v(c, 1) > v(c, 3) * 1.3 && v(c, 3) > v(c, 5) ? '#' + [v(n, 1) * 1.36, v(n, 3) * 0.95, v(n, 5) * 0.84].map(q => Math.min(255, Math.round(q)).toString(16).padStart(2, '0')).join('') : n; }

function lake(x, y, l, px) {
  for (let k = 1; k < 7; k++) if (C.lakeAt(px, U(y - k) * 4 + 2) <= 0) return k < 3 ? '#a8b8ac' : k === 3 ? '#7c9c9c' : k < 6 ? '#8ab0a8' : '#1f7f9c'; // the far bank stands over the water: strata of salt
  if (l < 2.2) return '#b4f4ec';
  const w = fbm(x * 0.45, y * 1.5, 15, 58), c = l < 9 ? '#4cc4d4' : w > 0.6 ? '#46c0d2' : w < 0.38 ? '#2a9fbe' : WATER;
  if (l > 5 && y % 5 === 0) { const q = x + y * 7, s = hash(Math.floor(q / 13), y, 59); if (s < 0.13 && ((q % 13) + 13) % 13 < 8) return '#8ae6e6'; }
  return c;
}
function sea(x, y, e) {
  if (e < 2 + noise(x, y, 5, 60) * 2) return '#b0e8f0';
  if (e < 5) return '#5c86cc';
  const w = fbm(x * 0.42, y * 1.6, 17, 61), deep = e < 16 ? '#3f60b2' : e < 46 ? '#3650a4' : '#2f4596';
  if (y % 6 === 0) { const q = x + y * 5, s = hash(Math.floor(q / 17), y, 62); if (s < 0.14 && ((q % 17) + 17) % 17 < 11) return '#6d90d8'; }
  return w > 0.62 ? tone(deep, 0.16) : w < 0.36 ? tone(deep, -0.12) : deep;
}

function colour(x, y) {
  const x0 = Math.floor(x / N) * N, y0 = Math.floor(y / N) * N; if (x0 !== X0 || y0 !== Y0 || stale) { stale = false; look(x0, y0); }
  if (x < 0 || y < 0 || x >= WD || y >= HD) return '#1b1a30';
  const px = x * 4 + 2, uy = U(y) * 4 + 2, sea0 = (uy - C.shoreAt(px)) / 4, e = sea0 < -14 || sea0 > 14 ? sea0 : sea0 + (noise(x, y, 7, 63) - 0.5) * 5;
  if (e > 0) return sea(x, y, e);
  if (wet) {
    const l = C.lakeAt(px, uy) / 4;
    if (l > 0) return lake(x, y, l, px);
    const s = l + (noise(x, y, 6, 64) - 0.5) * 5; // salt, laid down in steps
    if (s > -3.5) return SALT; if (s > -4.6) return '#a9b4ac'; if (s > -8) return hash(x >> 1, y >> 1, 65) < 0.12 ? SALT : '#c4cdc0'; if (s > -9) return '#8a9890';
  }
  const z = zone(x, y); let c = COUNTRY[z](x, y);
  if (z === 0 && e > -9) c = e > -3 ? '#37355e' : tone(c, -0.14); // wet sand
  if (z !== 4) for (let k = 1; k < 4; k++) if (zone(x, y - k) === 4) return mix(c, '#191438', k < 3 ? 0.44 : 0.24); // what the board's edge throws
  return z !== 4 && (zone(x + 1, y) !== z || zone(x, y + 1) !== z) ? tone(c, -0.12) : c;
}

// ---- on top of the lacquer: bundles of thin lines, turned at 45 degrees, each ending in a ringed pad
const inSq = (x, y) => x >= X0 && y >= Y0 && x < X0 + N && y < Y0 + N;
const dry = (x, y) => !wet || C.lakeAt(x * 4, U(y) * 4) < -44; // (no copper in the salt)
const lacquer = (x, y) => zone(x, y) === 4 && dry(x, y) && zone(x, y + 5) === 4 && !WEAVE.includes(get(x, y));
const ring = (x, y, c = '#c79a62') => { for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (inSq(x + i, y + j) && zone(x + i, y + j) === 4 && dry(x, y)) { const e = Math.max(Math.abs(i), Math.abs(j)); raw(x + i, y + j, e === 0 ? '#16302c' : e === 1 ? (i + j < 0 ? tone(c, 0.24) : c) : i + j < -2 ? '#3d8a68' : '#205842'); } };
const GW = 132, GH = 96;
function bundle(i, j) {
  const r = n => hash(i, j, 70 + n); if (r(0) < 0.4) return;
  const many = 2 + Math.floor(r(1) * 5), sx = r(2) < 0.5 ? 1 : -1, sy = r(3) < 0.5 ? 1 : -1, up = r(4) < 0.3, L = up ? GH : GW, M = up ? GW : GH;
  const a = 8 + Math.floor(r(5) * 14), one = Math.floor(L * (0.2 + r(6) * 0.25)), slope = Math.floor(Math.min(M - 30 - many * 4, 12 + r(7) * 40)), end = L - a - 8;
  const spot = (p, q) => [i * GW + (up ? (sx > 0 ? q : GW - q) : sx > 0 ? p : GW - p), j * GH + (up ? (sy > 0 ? p : GH - p) : sy > 0 ? q : GH - q)];
  const put = (p, q, c) => { const [x, y] = spot(p, q); if (inSq(x, y) && lacquer(x, y)) raw(x, y, c); };
  for (let n = 0; n < many; n++) {
    let u = a + Math.floor(hash(i * 9 + n, j, 78) * 9), v = 12 + n * 4; const from = spot(u, v), turn = one - n * 4 * (r(8) < 0.5 ? 1 : 0) + 16, stop = end - Math.floor(hash(i * 9 + n, j, 79) * 26);
    while (u < stop) { put(u, v, '#4a9c76'); put(u, v + 1, '#3f8c69'); u++; if (u > turn && u <= turn + slope) v++; }
    ring(...from); ring(...spot(u, v));
  }
}
/** The bare copper that runs from the terminal to each machine: its corners, in dots. */
let ways = null;
export const copper = () => ways ??= C.traceMap(true).paths.filter(p => p.kind < 5).map(p => ({ kind: p.kind, pts: (p.kind === 4 ? [...p.pts.slice(0, -1), [p.pts.at(-1)[0], C.PLACE.cpu[1] / 10 + 2]] : p.pts).map(([a, b]) => [Math.round(a * 2.5 + 1), Math.round(b * 2.5 + 1)]) }));
const RIB = ['#5e3a30', '#eab478', '#c98850', '#c07c44', '#b87440', '#8c5434', '#5e3a30'];
function trace(p) {
  for (let s = 1; s < p.pts.length; s++) {
    const [ax, a0] = p.pts[s - 1], [bx, b0] = p.pts[s], ay = U(a0), by = U(b0), n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)), dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
    if (Math.max(ax, bx) < X0 - 5 || Math.min(ax, bx) > X0 + N + 5 || Math.max(ay, by) < Y0 - 5 || Math.min(ay, by) > Y0 + N + 5) continue;
    for (let k = 0; k <= n; k++) {
      const x = ax + dx * k, y = ay + dy * k; if (x < X0 - 5 || y < Y0 - 5 || x > X0 + N + 5 || y > Y0 + N + 5) continue;
      for (let w = -3; w < 4; w++) for (let t = 0; t < (dx && dy ? 2 : 1); t++) {
        const X = dx ? x + (t ? dx : 0) : x + w, Y = dx ? y + w : y;
        if (!inSq(X, Y) || (zone(X, Y) !== 4 && fbm(X, Y, 10, 66) > 0.6)) continue; // (off the board, sand has blown over some of it)
        raw(X, Y, k % 23 === 0 && Math.abs(w) < 3 ? '#a4683c' : RIB[w + 3]);
      }
    }
  }
}
function after(x0, y0) {
  for (let j = Math.floor(y0 / GH); j * GH < y0 + N; j++) for (let i = Math.floor(x0 / GW); i * GW < x0 + N; i++) bundle(i, j);
  for (const p of copper()) trace(p);
  const uy = U(y0 + N / 2) * 4;
  for (const [x, y, w, d] of MACHINES) if (Math.abs(x - x0 * 4 - N * 2) < 480 && Math.abs(y - uy) < 420) throwShade(Math.round(x / 4 - w / 2), Math.round((C.Y({ flip: F }, y) + 30) / 4), w, d);
  for (const o of C.giantsIn(x0 * 4 - 260, uy - 300, x0 * 4 + N * 4 + 260, uy + 300)) { const [w, d] = C.BIG[o.k][o.v]; throwShade(Math.round(o.x / 4 - w / 2), Math.round(C.Y({ flip: F }, o.y) / 4), w, d); }
}
const P = C.PLACE, MACHINES = [[...P.term, 32, 9], [...P.core, 34, 12], [...P.mem, 70, 12], [...P.ant, 32, 12], [...P.cpu, 122, 22], [...P.vault, 36, 14], ...C.SERVERS.map(p => [...p, 18, 9])];
/** What a big thing throws on the ground, down and to the right of its foot. */
function throwShade(a, f, w, d) {
  for (let y = -d + 5; y < 4; y++) for (let x = 2 - Math.min(0, y); x < w + 9 - Math.max(0, y) * 3 - (y < -d + 9 ? (-d + 9 - y) * 2 : 0); x++) if (inSq(a + x, f + y)) { const c = get(a + x, f + y); if (c) raw(a + x, f + y, mix(c, '#191438', 0.42)); }
}
const lands = [null, null];
export function ground(ctx, flip, cx, cy, w = 960, h = 640) {
  if (F !== flip) { F = flip; stale = true; }
  (lands[+flip] ??= land(colour, { n: N, after, keep: 560, tint: dim, calm: 1 }))(ctx, cx, cy, w, h);
}
const S = N * 4, done = [new Map(), new Map()];
let blank = null;
/** A little of what lies just out of sight, so that no step has to wait for its ground: at most `ms` a frame. True if there is nothing left to do. */
export function ahead(flip, cx, cy, ms, left = 1e9) {
  blank ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d');
  const t0 = performance.now(), all = done[+flip], a = Math.floor(cx / S), b = Math.floor(cy / S), c = Math.floor((cx + 959) / S), d = Math.floor((cy + 639) / S);
  const had = (i, j) => { const k = i * 1000 + j, was = all.delete(k); all.set(k, 1); if (all.size > 500) all.delete(all.keys().next().value); return was; };
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) had(i, j);
  for (let m = 1; m < 4; m++) for (let j = b - m; j <= d + m; j++) for (let i = a - m; i <= c + m; i++) {
    if ((i !== a - m && i !== c + m && j !== b - m && j !== d + m) || i < 0 || j < 0 || i * S >= C.MW || j * S >= C.MH || had(i, j)) continue;
    ground(blank, flip, i * S, j * S, 1, 1);
    if (--left <= 0 || performance.now() - t0 > ms) return false;
  }
  return true;
}

// ---- what moves
const snap = v => Math.round(v / 4) * 4;
/** Green life under the whole planet: clusters of sparks that flicker, and here and there a lit patch, on every kind of dry ground. */
const LIT = 150, sparky = new Map(), GREENS = ['#1f8f54', '#2fc474', '#4cf09a'];
function sparks(ctx, ws, cx, cy, clock) {
  for (let j = Math.floor(cy / LIT) - 1; j * LIT < cy + 640; j++) for (let i = Math.floor(cx / LIT) - 1; i * LIT < cx + 960; i++) {
    const r = hash(i, j, 191); if (r > 0.62) continue;
    const x0 = snap((i + hash(i, j, 192) * 0.7) * LIT), y0 = snap((j + hash(i, j, 193) * 0.7) * LIT), key = (i * 1009 + j) * 2 + (ws.flip ? 1 : 0); let ok = sparky.get(key);
    if (ok === undefined) { const u = C.Y(ws, y0); if (sparky.size > 6000) sparky.clear(); sparky.set(key, ok = u < C.shoreAt(x0) - 70 && C.lakeAt(x0, u) < -40); }
    if (!ok) continue;
    if (r < 0.05) { // a lit patch: light coming up through a crack, wider in the middle
      const breath = Math.floor(clock / 14 + r * 900) % 9 < 7 ? 1 : 0;
      for (let k = 0; k < 4; k++) { const w = 12 + Math.floor(hash(i, j, 200 + k) * 6) * 4 + (k === 1 || k === 2 ? 20 : 0), o = snap((hash(i, j, 210 + k) - 0.5) * 16); ctx.fillStyle = GREENS[k === 1 ? 1 + breath : k === 2 ? 1 : 0]; ctx.fillRect(x0 + o - (w >> 3) * 4 - cx, y0 + k * 4 - cy, w, 4); }
      continue;
    }
    const n = 2 + Math.floor(r * 9), pace = 9 + Math.floor(hash(i, j, 194) * 24);
    for (let k = 0; k < n; k++) {
      const on = hash(i * 31 + k, j, 220 + Math.floor((clock + k * 11) / pace) % 97); if (on < 0.34) continue;
      ctx.fillStyle = GREENS[on > 0.86 ? 2 : on > 0.6 ? 1 : 0]; const big = hash(i, j, 230 + k) > 0.82 ? 8 : 4;
      ctx.fillRect(x0 + snap(hash(i, j, 240 + k) * 52) - cx, y0 + snap(hash(i, j, 250 + k) * 36) - cy, big, 4);
    }
  }
}
export function lively(ctx, ws, cx, cy, clock) {
  sparks(ctx, ws, cx, cy, clock);
  const lit = [0, ws.coreOn, ws.memOn, ws.antOn, ws.rebooted], Fy = y => (ws.flip ? HD - 1 - y : y) * 4 - cy;
  for (const p of copper()) { // light in the copper of what is awake
    if (!lit[p.kind]) continue;
    let run = 0;
    for (let s = 1; s < p.pts.length; s++) {
      const [ax, a0] = p.pts[s - 1], [bx, b0] = p.pts[s], x0 = ax * 4 - cx, y0 = Fy(a0), x1 = bx * 4 - cx, y1 = Fy(b0), n = Math.max(Math.abs(bx - ax), Math.abs(b0 - a0)), sx = Math.sign(x1 - x0) * 4, sy = Math.sign(y1 - y0) * 4;
      if (Math.max(x0, x1) > -8 && Math.min(x0, x1) < 968 && Math.max(y0, y1) > -8 && Math.min(y0, y1) < 648) {
        ctx.fillStyle = '#58dca0';
        if (sx && sy) { for (let k = 0; k < n; k++) { const x = x0 + sx * k; if (x > -8 && x < 968) ctx.fillRect(x, y0 + sy * k, 4, 8); } } else ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || 4, Math.abs(y1 - y0) || 4);
        ctx.fillStyle = PALE;
        for (let k = (((Math.floor(clock / 2) - run) % 46) + 46) % 46; k < n; k += 46) { const x = x0 + sx * k, y = y0 + sy * k; if (x > -20 && x < 970 && y > -20 && y < 650) { ctx.fillRect(x - 4, y - 4, 12, 12); ctx.fillRect(x - sx * 3, y - sy * 3, 4, 4); } }
      }
      run += n;
    }
  }
  const slot = Math.floor(clock / 9); // crooked lightning lying on the sea, glints on the coolant
  for (let k = 0; k < 26; k++) {
    const t = slot + k * 7, born = Math.floor(t / 5), a = Math.floor(cx / 960) + (hash(k, 1, 80) < 0.5 ? 0 : 1), b = Math.floor(cy / 640) + (hash(k, 2, 80) < 0.5 ? 0 : 1);
    let x = snap((a + hash(k + a * 31, born, 81)) * 960), y = snap((b + hash(k + b * 17, born, 82)) * 640); const u = C.Y(ws, y);
    if (x < cx - 90 || x > cx + 960 || y < cy - 30 || y > cy + 660) continue;
    if (u > C.shoreAt(x) + 60) {
      if (t % 5 > 2 || k % 3) continue; ctx.fillStyle = t % 5 === 0 ? PALE : MINT;
      const n = 5 + Math.floor(hash(k, born, 83) * 8); for (let i = 0; i < n; i++) { const w = 8 + Math.floor(hash(i + k * 40, born, 84) * 4) * 4, h = (Math.floor(hash(i + k * 40, born, 85) * 5) - 2) * 4; ctx.fillRect(x - cx, y - cy, w, 4); if (h) ctx.fillRect(x + w - 4 - cx, Math.min(y, y + h) - cy, 4, Math.abs(h) + 4); x += w; y += h; }
    } else if (C.lakeAt(x, u) > 40 && t % 5 < 3) { ctx.fillStyle = '#d8fcf4'; ctx.fillRect(x - cx, y - cy, t % 5 === 1 ? 12 : 4, 4); }
  }
}
/** The haze that creeps in off the sea, in flat bands, and what crackles in it. */
export function haze(ctx, ws, cx, cy, clock) {
  const k = C.hazeAt(clock); if (k <= 0) return;
  for (let c = Math.floor(cx / 16); c * 16 < cx + 960; c++) {
    const x = c * 16, s = C.shoreAt(x), deep = k * 250 * (0.75 + 0.25 * C.noise(Math.floor(x / 10) / 30, 9.5, 61)); if (deep < 8) continue;
    for (const [share, alpha] of [[1, 0.26], [0.72, 0.24]]) { const from = snap(C.Y(ws, s - deep * share)), to = snap(C.Y(ws, s + 24)), y = Math.min(from, to); if (y > cy + 640 || Math.max(from, to) < cy) continue; ctx.globalAlpha = alpha; ctx.fillStyle = '#9ce8dc'; ctx.fillRect(x - cx, y - cy, 16, Math.abs(to - from)); }
    ctx.globalAlpha = 1;
    if (hash(c, Math.floor(clock / 5), 86) < 0.06) { ctx.fillStyle = PALE; const y = C.Y(ws, s - deep * hash(c, Math.floor(clock / 5), 87)); ctx.fillRect(x - cx, snap(y) - cy, 8, 4); ctx.fillRect(x + 4 - cx, snap(y) + 4 - cy, 4, 8); }
  }
}
