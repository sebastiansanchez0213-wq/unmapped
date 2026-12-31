// Veldt's buildings, painted a dot at a time with dots.js and kept. Every ordinary house gets its own mix of shape,
// walls, roof and woven band from its seed, within the few colours of its quarter. Roofs and walls are built in rows
// you can count, and their edges go in uneven steps. `bare` paints a house with its pattern pulled out. Drawing only.

import * as K from './dots.js';
import { BIG, corners, PATTERNS } from '../sim/veldtplan.js';

const { tone, mix, hash, fbm, grid, on, sow, rnd, pick, int, dot, raw, get, rect, line, poly, quad, lump, bar, part, cloth, felt, strip, pane } = K;
export const WOOD = '#8a5a38', DARK = '#4e3230', PALE = '#d0a870', ROPE = '#d8bc88', BRASS = '#e0a838', BONE = '#e4d4b4', INK = '#24121a', RAW = '#b9aa94';
export const FOOT = 9; // rows under the ground line, for the shadow
const { floor, round, abs, min, max, ceil } = Math;

// ---- materials: rows of blocks of uneven length, each a little different, and quiet
const rowsOf = new Map();
/** Which block of its row a dot is in: [row, block, dots from its left end, its length, how far down the row]. */
function run(x, y, ch, a, b, s) {
  const r = floor(y / ch), key = ((r % 23) + 23) % 23 + s * 64 + a * 4096 + b * 131072; let t = rowsOf.get(key);
  if (!t) { t = []; for (let k = 0, i = 0; k < 60; i++) { const n = min(60 - k, a + floor(hash(i, key, 7) * (b - a + 1))); for (let q = 0; q < n; q++) t.push([i, q, n]); k += n; } rowsOf.set(key, t); }
  const u = ((x + r * 7) % 60 + 60) % 60, [i, q, n] = t[u]; return [r, i + floor((x + r * 7) / 60) * 20, q, n, y - r * ch];
}
const tint = (c, h, k = 0.09) => (h < 0.22 ? tone(c, -k) : h > 0.8 ? tone(c, k) : c);
const courses = (ch, a, b, s, joint, drop) => (x, y, c) => { const [r, i, q, , v] = run(x, y, ch, a, b, s), h = hash(i, r, s); return v === ch - 1 ? tone(c, h < 0.86 ? drop : drop * 0.4) : q === 0 && v > 0 ? tone(c, joint) : v === 0 && h > 0.45 ? tone(tint(c, h), 0.1) : tint(c, h); };
export const stone = courses(5, 7, 14, 1, -0.17, -0.17), brick = courses(4, 6, 9, 2, -0.2, -0.17), boards = courses(5, 17, 30, 3, -0.24, -0.26), shingle = courses(5, 5, 9, 4, -0.2, -0.36), tile = courses(4, 4, 7, 5, -0.22, -0.34), slate = courses(6, 5, 8, 6, -0.2, -0.36);
export const planks = (x, y, c) => { const k = floor(x / 6), h = hash(k, 3, 5), m = ((x % 6) + 6) % 6; return m === 0 ? tone(c, -0.26) : m === 1 && h > 0.4 ? tone(c, 0.09) : (y * 7 + k * 13) % 41 === 0 ? tone(c, -0.26) : tint(c, h, 0.08); };
export const logs = (x, y, c) => { const m = ((y % 6) + 6) % 6, r = floor(y / 6), h = hash(floor((x + r * 9) / 15), r, 8); return m === 5 ? tone(c, -0.4) : m === 0 ? tone(c, 0.15) : m === 4 ? tone(c, -0.14) : tint(c, h, 0.07); };
export const plaster = (x, y, c) => { const n = fbm(x, y, 11, 13); return n > 0.6 ? tone(c, 0.07) : n < 0.38 ? tone(c, -0.07) : c; };
export const thatch = (x, y, c) => { const j = floor(hash(x >> 1, 5, 3) * 3), r = floor((y + j) / 7), m = (((y + j) % 7) + 7) % 7, h = hash(x >> 1, r, 4), t = hash(floor((x + r * 5) / 11), r, 9); const d = tint(c, t, 0.09); return m === 6 ? tone(d, -0.34) : m === 0 ? tone(d, 0.16) : h < 0.2 ? tone(d, -0.12) : h > 0.88 ? tone(d, 0.13) : d; };
export const locks = (x, y, c) => { const r = floor(y / 6), k = (((x + r * 3) % 7) + 7) % 7, m = ((y % 6) + 6) % 6, t = hash(floor((x + r * 3) / 7), r, 8), d = tint(c, t, 0.1); return m === 5 && (k < 2 || k > 4) ? tone(d, -0.38) : m === 4 && (k === 0 || k === 6) ? tone(d, -0.38) : m === 2 && (k === 2 || k === 3) ? tone(d, 0.18) : d; };
export const wattle = (x, y, c) => { const k = (floor(x / 5) + floor(y / 2)) % 2; return x % 5 === 0 ? tone(c, k ? -0.3 : -0.08) : y % 2 ? tone(c, k ? -0.16 : 0.02) : k ? tone(c, 0.11) : c; };
export const stripes = (a, b, n = 6) => (x, y) => { const c = floor((x + 600) / n) % 2 ? a : b, m = (x + 600) % n; return m === 0 ? tone(c, -0.2) : c; };
/** Moss or stains in little blocks along the rows of another material. */
const grown = (tex, col, much, s, ch = 5) => (x, y, c) => { const r = floor(y / ch), k = floor((x + r * 3) / 3); return hash(k, r, s) < much * (0.4 + 1.2 * noiseAt(k, r, s)) ? (((y % ch) + ch) % ch === ch - 1 ? tone(col, -0.34) : hash(k, r, s + 1) < 0.4 ? tone(col, 0.14) : col) : tex(x, y, c); };
const noiseAt = (k, r, s) => (fbm(k * 3, r * 5, 14, s) > 0.52 ? 1 : 0);
/** Runs of old dye down a pale wall. */
const stained = (tex, list, top) => (x, y, c) => { const t = floor((x + 90) / 6), h = 4 + floor(hash(t, 2, 19) * 10), k = (x + 90) % 6; return k > 0 && k < 4 && y >= top && y < top + h && hash(t, 3, 19) < 0.42 ? list[floor(hash(t, 4, 19) * list.length)] : tex(x, y, c); };

/** A woven band: 11 rows of pattern n, in [ground, thread, thread]. */
export const band = (y0, n, [a, b, c]) => { const P = PATTERNS[n % PATTERNS.length], w = P[0].length; return (x, y) => { const v = y - y0; if (v < 0 || v > 10) return null; if (v === 0 || v === 10) return tone(b, -0.3); if (v === 1 || v === 9) return a; const k = P[v - 2][(x + 840) % w]; return k === '1' ? b : k === '2' ? c : a; }; };
/** A zigzag, as on the first roofs. */
export const weave = (y0, a, b, c) => (x, y) => { const v = y - y0; if (v < 0 || v > 8) return null; if (v === 0 || v === 8) return tone(a, -0.3); if (v === 1 || v === 7) return a; const z = abs((x + 400) % 10 - 5); return v - 2 === 4 - z || v - 2 === z ? b : v - 2 > 4 - z && v - 2 < z ? c : a; };
/** Where a band was: a paler strip, with the needle holes and a few loose ends. */
const unpicked = y0 => (x, y, c) => { const v = y - y0; if (v < 0 || v > 10) return null; if ((v === 1 || v === 9) && x % 3 === 0) return tone(c, -0.45); if (v === 5 && x % 6 < 2) return tone(c, -0.36); return tone(c, 0.16); };

// ---- shapes in steps
/** A roof seen from the front: rows of `ch` dots, each row wider than the one above by an uneven step. */
export function stepped(tl, tr, bl, br, top, bot, ch, col, tex, seed = 1, o = {}) {
  const n = max(1, ceil((bot - top) / ch)), ends = []; for (let r = 0; r < n; r++) { const t = n < 2 ? 1 : r / (n - 1), j = k => (r === n - 1 || r === 0 ? 0 : floor(hash(r, k, seed) * 3) - 1); ends.push([round((tl + (bl - tl) * t) / 2) * 2 + j(1), round((tr + (br - tr) * t) / 2) * 2 + j(2)]); }
  part((x, y) => { if (y < top || y >= bot) return false; const e = ends[min(n - 1, floor((y - top) / ch))]; return x > e[0] && x < e[1]; }, [min(tl, bl) - 2, top, max(tr, br) + 2, bot], col, tex, { rag: 0, light: 0.16, shade: 0.2, ...o }); return ends;
}
export function fringe(x0, x1, y, col) { for (let x = x0; x <= x1; x++) { const k = (x - x0) % 6, n = [1, 2, 3, 3, 2, 0][k]; for (let j = 0; j < n; j++) dot(x, y + j, j === n - 1 ? tone(col, -0.5) : tone(col, -0.2)); dot(x, y + n, INK); } }
export const horns = (x, y, s, k = 1) => { bar([[x, y, 2], [x + s * 6 * k, y - 3 * k, 1.8], [x + s * 10 * k, y - 9 * k, 1.3], [x + s * 9 * k, y - 15 * k, 0.6]], BONE, (i, j, c) => (j % 4 === 0 ? tone(c, -0.22) : c), { rag: 0 }); };
/** The board under an eave: it sticks out past the wall, a bit further at one end. */
const eave = (x, y, w, c) => { const a = 1 + (x * 7 + y) % 3; quad(x - a, y, w + a + 2, 3, c, null, { rag: 0 }); rect(x + 1, y + 4, w - 2, 1, '#2a161e'); };
export function doorway(x, b, w, h, cur) { quad(x - 2, b - h - 2, w + 4, h + 2, '#4a2a20', null, { rag: 0 }); rect(x, b - h, w, h, '#1e0f18'); rect(x + 1, b - h + 3, w - 2, h - 3, '#b8622c'); rect(x + 2, b - h + 6, w - 4, h - 6, '#f0a046'); if (h > 12) rect(x + 3, b - h + 10, w - 6, h - 10, '#ffc46c'); for (let i = 0; i < 4; i++) { const n = h - 3 - i * 2; rect(x + i, b - h, 1, n, i % 2 ? tone(cur, 0.16) : cur); rect(x + w - 1 - i, b - h, 1, n, i % 2 ? tone(cur, -0.12) : tone(cur, -0.3)); } rect(x, b - h, w, 2, tone(cur, 0.3)); rect(x - 4, b - h - 4, w + 8, 2, PALE); rect(x - 4, b - h - 2, w + 8, 1, '#3a201c'); rect(x - 4, b - 1, w + 8, 2, PALE); rect(x - 4, b + 1, w + 8, 1, tone(PALE, -0.55)); }
/** A plank door, shut. */
export function shutDoor(x, b, w, h, col) { quad(x - 2, b - h - 2, w + 4, h + 2, '#3a201c', null, { rag: 0 }); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) dot(x + i, b - h + j, i % 4 === 3 ? tone(col, -0.3) : i < 3 ? tone(col, 0.1) : col); rect(x + w - 3, b - (h >> 1) - 1, 2, 2, '#ffc04a'); rect(x - 4, b - h - 4, w + 8, 2, tone(PALE, -0.1)); rect(x - 4, b - 1, w + 8, 2, PALE); rect(x - 4, b + 1, w + 8, 1, tone(PALE, -0.55)); }
export const under = (x, w, base, k = 7) => { x = round(x); for (let j = 0; j < k; j++) for (let i = -5 + j; i < w + 6 - j; i++) if (j < 3 || (i + j) % 2 === 0) dot(x + i, base + j, '#140c14'); };
/** A window: a dark frame, four panes, and a sill that catches the light. */
export function win(x, y, w, h, lit) {
  x = round(x); y = round(y); quad(x - 1, y - 1, w + 2, h + 2, '#3e2422', null, { rag: 0, light: 0, shade: 0 }); const mx = w >> 1, my = h >> 1;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) dot(x + i, y + j, (w > 4 && i === mx) || (h > 5 && j === my) ? '#4a2c20' : lit ? (j < my - 1 ? '#fff2a4' : j < my + 2 ? '#ffd65c' : '#f0b03c') : i < mx ? '#3c2c3c' : '#32242e');
  rect(x - 2, y + h + 1, w + 4, 2, PALE); rect(x - 2, y + h + 3, w + 4, 1, '#2a161e'); if (h > 7) rect(x - 1, y - 3, w + 2, 1, tone(PALE, -0.25));
}

// ---- each quarter keeps to a few colours that belong together, and one or two that shout
const CURTAIN = { gate: ['#2f8a86', '#d8a040', '#2f8a86'], dye: ['#c23c62', '#e0a030', '#c23c62'], wool: ['#a8443a', '#e8dcc0', '#a8443a'], loom: ['#c8403c', '#e0a838', '#c8403c'] };
const LOOK = {
  gate: { wall: [['#98694a', boards], ['#a87a56', stone], ['#8a5c46', planks], ['#a88462', plaster], ['#8e6048', boards]], roof: ['#a8463a', '#94403a', '#b45a3c', '#a04a3e'], accent: '#2f7c78', often: 0.26, rtex: shingle, trim: '#c0683c', moss: '#6f8246', sill: '#7c6a64',
    bands: [['#d8b46c', '#8a2c3c', '#2f6a6c'], ['#e0bc74', '#5a2c50', '#2f7c78'], ['#d8b46c', '#a83440', '#5c2c50']] },
  dye: { wall: [['#bcae9c', stone], ['#b0a49a', stone], ['#c4b49c', plaster], ['#a8a09c', brick]], roof: ['#2f6f80', '#2c6474', '#387c86', '#336a8c'], accent: '#dc9430', often: 0.16, rtex: tile, trim: '#c89850', moss: '#4a8a68', sill: '#7a7c84',
    bands: [['#e8dcc0', '#c23c62', '#e0a030'], ['#1f3c58', '#e8c878', '#e0704a'], ['#e8c878', '#2c4a8c', '#c23c62']] },
  wool: { wall: [['#86623e', logs], ['#947048', logs], ['#a48258', wattle], ['#7c5a40', boards]], roof: ['#c6a566', '#b8945a', '#cdb07a', '#b08a50'], accent: '#a04a3a', often: 0.2, rtex: thatch, trim: '#8a4e38', moss: '#8a9448', sill: '#8a7a68',
    bands: [['#8c3c34', '#f0e0bc', '#e0a030'], ['#f0e4c8', '#8c3c34', '#5a6a3c'], ['#6a4a34', '#f0e0bc', '#d8703c']] },
  loom: { wall: [['#80707e', stone], ['#8c7a82', stone], ['#74626e', brick], ['#a08c88', plaster], ['#6a5662', stone]], roof: ['#5c4070', '#4e3c6c', '#6a4470', '#54456e'], accent: '#a03c48', often: 0.14, rtex: slate, trim: '#b88a4c', moss: '#66704c', sill: '#5c4c5a',
    bands: [['#2e2244', '#ffc04a', '#d8604a'], ['#e0b860', '#5a2450', '#2f6a7c'], ['#3c1e3c', '#e8c878', '#58b0a0']] },
};
/** Everything about a house that its seed decides. */
export function lookOf(b, bare) {
  sow(b.seed); const L = LOOK[b.q] ?? LOOK.gate, [wall, wt] = pick(L.wall), odd = rnd() < L.often, shag = odd && b.q !== 'dye' && rnd() < 0.85, s = b.seed % 97, moss = rnd() < 0.7 ? 0.13 : 0.03;
  const rt = shag ? locks : L.rtex, o = { wall: tone(wall, rnd() * 0.12 - 0.06), wtex: rnd() < 0.5 && wt !== wattle ? grown(wt, L.moss, 0.05, s + 3) : wt, roof: odd ? L.accent : pick(L.roof), rtex: grown(rt, L.moss, moss, s, rt === thatch ? 7 : rt === tile ? 4 : rt === slate ? 6 : 5), shag, horn: shag || rnd() < 0.08, cur: pick(CURTAIN[b.q] ?? CURTAIN.gate), band: pick(L.bands), pat: int(0, 7), zig: rnd() < 0.3, stack: rnd() < 0.55, dorm: rnd() < 0.55, ropes: shag || rnd() < 0.12, timber: wt === plaster && b.q !== 'dye', box: rnd() < 0.3, shutter: rnd() < 0.22 ? pick(CURTAIN[b.q] ?? CURTAIN.gate) : null, rug: rnd() < 0.3, awn: rnd() < 0.25, trim: L.trim, sill: L.sill, r: b.seed, q: b.q, open: b.in, banded: rnd() < 0.86, lit: b.q === 'loom' ? 0.6 : 0.45 };
  if (b.q === 'dye' && rnd() < 0.55) o.wtex = stained(o.wtex, ['#c2486a', '#3f6aa8', '#d89a3c'], 0); o.stain = b.q === 'dye';
  if (bare) Object.assign(o, { roof: RAW, rtex: rt, bare: true, ropes: false, awn: false, rug: false });
  return o;
}
const wovenOn = (o, y) => (!o.banded && !o.bare ? null : o.bare ? unpicked(y) : o.zig ? weave(y, ...o.band) : band(y, o.pat, o.band));
/** Threads left hanging off an eave. */
const ends = (o, x0, x1, y) => { if (o.bare) for (let i = 0; i < 6; i++) { const x = x0 + floor(hash(i, o.r, 22) * (x1 - x0)), n = 4 + floor(hash(i, o.r, 23) * 10); for (let j = 0; j < n; j++) dot(x + (j > 5 ? (j >> 2) % 2 : 0), y + j, j % 3 === 2 ? '#a08a50' : '#ecd48c'); } };

/** One wall: lighter to the left, darker to the right in steps; sill stones, windows and door, floor by floor. door: dots from its left, or null. */
function wall(x, y, w, h, o, { door = null, floors = 1, gable = 0, small = false, plain = false } = {}) {
  const zone = (i, j, c) => { const u = (i - x + floor(hash(floor(j / 5), 4, o.r) * 5) - 2) / w; return o.wtex(i, j, small ? c : u < 0.26 ? tone(c, 0.07) : u > 0.76 ? tone(c, -0.13) : c); }, wt = o.stain ? (i, j, c) => zone(i, j - y, c) : zone;
  if (gable) part((i, j) => i > x && i < x + w && j < y + h && j > y - max(0, gable - floor(abs(i - x - w / 2) / 4) * 4 * gable / (w / 2)), [x, y - gable, x + w, y + h], o.wall, wt, { rag: 0, light: 0.14, shade: 0.18 }); else quad(x, y, w, h, o.wall, wt, { rag: 0, light: 0.14, shade: 0.18 });
  const fh = h / floors, beam = o.timber ? '#5a3c3c' : tone(o.wall, -0.3);
  if (o.timber) { for (let f = 0; f < floors; f++) { const t = round(y + f * fh); if (f) rect(x, t - 1, w, 2, beam); for (let i = 14; i < w - 8; i += 15) if (door === null || f < floors - 1 || abs(i - door) > 10) rect(x + i, t, 2, round(fh), beam); } }
  else for (let f = 1; f < floors; f++) { rect(x, round(y + f * fh) - 1, w, 2, tone(o.wall, 0.16)); rect(x, round(y + f * fh) + 1, w, 1, tone(o.wall, -0.34)); }
  quad(x - 1, y + h - 5, w + 2, 5, o.sill, stone, { rag: 0, light: 0.12, shade: 0.18 });
  const ww = small ? 4 : 8, wh = small ? 8 : 10, seed = o.r;
  if (!plain) for (let f = 0; f < floors; f++) {
    const t = round(y + h - (f + 1) * fh) + max(5, round(fh / 2 - wh / 2) - (floors > 1 ? 0 : 1)), n = max(1, floor((w - 4) / (ww + 7))), gap = (w - 4 - n * ww) / n;
    for (let i = 0; i < n; i++) {
      const px = round(x + 2 + gap / 2 + i * (ww + gap)); if (f === 0 && door !== null && abs(px + ww / 2 - x - door) < ww / 2 + 9) continue;
      const k = hash(i, f, seed); if (k < 0.1) continue;
      if (o.rug && f === floors - 1 && k > 0.72 && !small) { const p = band(t - 1, o.pat, o.band); quad(px - 1, t - 2, ww + 2, 12, BONE, (a, c2) => p(a, c2) ?? BONE, { rag: 0, light: 0, shade: 0.2 }); rect(px - 2, t - 3, ww + 4, 1, DARK); for (let q = 0; q < ww; q += 2) dot(px + q, t + 11, BONE); continue; }
      win(px, t, ww, wh, !o.bare && k < 0.1 + o.lit);
      if (o.shutter && !small && gap > 7) for (const s of [px - 5, px + ww + 2]) { rect(s, t - 1, 3, wh + 2, o.shutter); rect(s, t + (wh >> 1), 3, 1, tone(o.shutter, -0.36)); }
      if (o.box && !small && !o.bare) { quad(px - 1, t + wh + 1, ww + 2, 3, '#6e4634', null, { rag: 0 }); for (let q = -1; q < ww + 1; q++) { const v = hash(q, i, seed); dot(px + q, t + wh, v < 0.3 ? '#d8506a' : v < 0.45 ? '#ffd65c' : '#6f8246'); if (v > 0.6) dot(px + q, t + wh - 1, '#8aa050'); } }
    }
  }
  if (gable > 13) win(x + round(w / 2) - 3, y - floor(gable * 0.3), 6, 7, !o.bare);
  if (door !== null) {
    const dh = min(20, round(fh) - 5), dx = round(x + door) - 5; if (o.open) doorway(dx, y + h, 11, dh, o.cur); else shutDoor(dx, y + h, 11, dh, '#8a5630');
    if (o.awn && !small) { const a = stripes(o.cur, BONE, 4); for (let j = 0; j < 6; j++) for (let i = -4 - (j >> 1); i < 15 + (j >> 1); i++) if (!(j === 5 && (i + 40) % 4 < 2)) dot(dx + i, y + h - dh - 7 + j, j === 5 ? tone(a(dx + i), -0.3) : a(dx + i)); rect(dx - 5, y + h - dh - 1, 21, 1, INK); }
    if (o.open && !small) { const lx = dx + 14; quad(lx, y + h - dh, 4, 6, '#3a2630', null, { rag: 0 }); rect(lx + 1, y + h - dh + 1, 2, 4, o.bare ? '#5a4a50' : '#ffd65c'); if (!o.bare) rect(lx + 1, y + h - dh + 1, 1, 2, '#fff6cc'); }
  }
}
const stackAt = (s, t, c = '#7e6a68', h = 15) => { quad(s, t - h + 6, 9, h, c, stone, { rag: 0 }); quad(s - 1, t - h + 2, 11, 4, tone(c, -0.12), null, { rag: 0 }); rect(s + 1, t - h + 2, 7, 1, '#1e141c'); };
let extra = {};
const smokeAt = (x, y, W, H) => { (extra.smoke ??= []).push([x - W / 2, y - (H - FOOT)]); };
const doorIn = (b, w) => (b.door === null || b.door === undefined ? null : b.door + w / 2), levels = h => (h > 60 ? 3 : h > 38 ? 2 : 1);
/** A roof over a wall that starts at row y: rows, band, eave board and ridge. */
function cover(o, x, y, w, d, seed = 1) {
  const t = y - d, by = wovenOn(o, t + max(4, round((d - 11) * 0.42))), ch = o.rtex === undefined ? 5 : 5;
  stepped(x + 3, x + w - 3, x - 6, x + w + 6, t, y + 3, ch, o.roof, (i, j, c) => (d > 17 ? by?.(i, j, c) : null) ?? o.rtex(i, j, i > x + w * 0.74 ? tone(c, -0.1) : c), seed);
  if (o.shag) fringe(x - 6, x + w + 5, y + 3, o.roof); else eave(x - 7, y + 2, w + 13, o.bare ? tone(RAW, -0.3) : o.trim);
  quad(x + 2, t - 3, w - 4, 4, tone(o.roof, 0.18), null, { rag: 0 }); ends(o, x - 4, x + w + 4, y + 6); return t;
}
const dormer = (o, q, t) => { quad(q, t + 9, 15, 15, o.wall, plaster, { rag: 0 }); win(q + 4, t + 12, 7, 8, !o.bare); stepped(q + 4, q + 11, q - 4, q + 19, t - 1, t + 9, 3, tone(o.roof, 0.07), o.rtex, 3); rect(q - 4, t + 9, 23, 2, tone(o.trim, -0.06)); rect(q - 3, t + 11, 21, 1, INK); };

/** The long way on: eaves toward you, one to three floors. */
function lodge(b, o, W, H) {
  const w = b.w, h = b.h, rd = b.rd, x = round(W / 2 - w / 2), base = H - FOOT, y = base - h, t = y - rd, sx = x + (o.r % 2 ? w - 18 : 9); under(x, w, base);
  wall(x, y, w, h, o, { door: doorIn(b, w), floors: levels(h) }); if (o.stack) { stackAt(sx, t + 1); smokeAt(sx + 4, t - 12, W, H); }
  cover(o, x, y, w, rd, o.r); if (o.stack) stackAt(sx, t + 5, '#8a746e', 10);
  if (o.horn) { horns(x + 4, t - 2, -1); horns(x + w - 5, t - 2, 1); }
  if (o.ropes) for (const r of [round(w * 0.2), round(w * 0.78)]) { for (let j = 0; j < rd + 5; j++) dot(x + r + round((j / rd) * (r - w / 2) * 0.16), t + j, j % 3 === 2 ? tone(ROPE, -0.45) : ROPE); quad(x + r - 2 + round((r - w / 2) * 0.18), y + 4, 4, 4, '#8a8494', null, { rag: 0 }); }
  if (o.dorm && !o.shag && rd > 20) { dormer(o, x + (o.r % 2 ? 6 : w - 22), t + 2); if (w > 56 && o.r % 3) dormer(o, x + (o.r % 2 ? 26 : w - 42), t + 2); }
}
/** Two skirts of roof, one over the other, with a row of small windows between. */
function tier(b, o, W, H) {
  const w = b.w, h = b.h, rd = b.rd, x = round(W / 2 - w / 2), base = H - FOOT, y = base - h, d1 = round(rd * 0.4), w2 = w - 18, y2 = y - d1 - 11; under(x, w, base); wall(x, y, w, h, o, { door: doorIn(b, w), floors: levels(h) });
  cover({ ...o, banded: false, bare: false, roof: o.roof }, x, y, w, d1, o.r); quad(x + 9, y2, w2, 12, tone(o.wall, 0.05), o.wtex, { rag: 0 }); for (let i = 4; i < w2 - 8; i += 11) win(x + 9 + i, y2 + 5, 6, 4, !o.bare && hash(i, 1, o.r) > 0.4);
  const t = cover({ ...o, banded: true }, x + 9, y2, w2, round(rd * 0.66), o.r + 1); if (o.horn || o.shag) { horns(x + 13, t - 2, -1); horns(x + w - 14, t - 2, 1); }
}
/** A broad ground floor with a smaller block on it, then a pointed roof. */
function setback(b, o, W, H) {
  const w = b.w, x = round(W / 2 - w / 2), base = H - FOOT, h1 = min(28, b.h - 16), h2 = b.h - h1, w2 = round(w * 0.62), x2 = x + (o.r % 2 ? 4 : w - w2 - 4), y = base - h1; under(x, w, base);
  const top = { ...o, wall: tone(o.wall, 0.07), r: o.r + 5, box: false }; wall(x2, y - h2, w2, h2 + 4, top, { floors: levels(h2 + 8) }); const t = cover({ ...top, dorm: false, banded: true }, x2, y - h2, w2, b.rd, o.r); if (o.stack) { stackAt(o.r % 2 ? x + w - 13 : x + 5, y - 2, '#7e6a68', 20); smokeAt(o.r % 2 ? x + w - 9 : x + 9, y - 22, W, H); }
  wall(x, y, w, h1, o, { door: doorIn(b, w) }); eave(x - 4, y - 3, w + 7, o.trim); for (let i = 0; i < w; i += 1) if (hash(floor(i / 4), 2, o.r) < 0.3 && !(x + i > x2 - 2 && x + i < x2 + w2 + 2)) dot(x + i, y - 5, i % 4 ? '#6f8246' : '#8aa050'); if (o.horn) { horns(x2 + 4, t - 2, -1, 0.8); horns(x2 + w2 - 5, t - 2, 1, 0.8); }
}
/** The gable toward you: two slopes running back from the point over the door. */
function gable(b, o, W, H) {
  const w = b.w - b.w % 2, h = b.h, rb = b.rd, g = round(w * 0.44), x = round(W / 2 - w / 2), cx = x + w / 2, base = H - FOOT, y = base - h, k = g / (w / 2), front = v => y - g - 3 + floor(v / 4) * 4 * k; under(x, w, base);
  if (o.stack) { stackAt(cx + (o.r % 2 ? 8 : -17), y - g - rb + 13); smokeAt(cx + (o.r % 2 ? 12 : -13), y - g - rb - 1, W, H); }
  const by = wovenOn(o, 0); for (const s of [-1, 1]) part((i, j) => { const v = (i - cx) * s; if (v < 0 || v > w / 2 + 6) return false; const f = front(v); return j < f + 3 && j > f - rb; }, [s < 0 ? x - 6 : cx, y - g - rb - 4, s < 0 ? cx : x + w + 6, y + 8], tone(o.roof, s < 0 ? 0.07 : -0.14), (i, j, c) => { const v = floor(abs(i + 0.5 - cx)), u = floor(j - front(v)), q = w > 34 ? by?.(u + 400, v - 6, c) : null; return (q && (s < 0 ? q : tone(q, -0.18))) ?? o.rtex(u + 203, v, c); }, { rag: 0, light: 0.14, shade: 0.18 });
  quad(cx - 2, y - g - 4 - rb, 4, rb + 1, tone(o.roof, 0.2), null, { rag: 0 });
  wall(x, y, w, h, o, { door: doorIn(b, w), gable: g, floors: levels(h) });
  for (const s of [-1, 1]) for (let v = 0; v < w / 2 + 6; v++) { const f = round(front(v)), X = s < 0 ? cx - 1 - v : cx + v; rect(X, f, 1, 4, o.bare ? tone(RAW, s < 0 ? 0 : -0.24) : tone(o.trim, s < 0 ? 0.14 : -0.16)); dot(X, f + 4, INK); dot(X, f - 1, tone(o.trim, -0.6)); }
  quad(cx - 2, y - g - 7, 5, 6, BRASS, null, { rag: 0 }); if (o.horn) { horns(cx - 2, y - g - 5, -1, 0.7); horns(cx + 3, y - g - 5, 1, 0.7); } ends(o, x - 4, x + w + 4, y + 8);
}
/** A little square house under a pointed roof. */
function hut(b, o, W, H) {
  const w = b.w, h = b.h, rd = b.rd, x = round(W / 2 - w / 2), cx = round(W / 2), base = H - FOOT, y = base - h, t = y - rd, by = wovenOn(o, y - 14); under(x, w, base); wall(x, y, w, h, o, { door: doorIn(b, w), floors: levels(h) });
  stepped(cx - 4, cx + 5, x - 7, x + w + 7, t, y + 3, 5, o.roof, (i, j, c) => by?.(i, j, c) ?? o.rtex(i, j, i > cx + (j - t) * 0.4 ? tone(c, -0.12) : c), o.r); if (o.shag) fringe(x - 6, x + w + 5, y + 3, o.roof); else eave(x - 7, y + 2, w + 13, o.trim);
  quad(cx - 4, t - 4, 9, 5, tone(o.roof, 0.18), null, { rag: 0 }); quad(cx - 1, t - 10, 3, 7, WOOD, null, { rag: 0 }); quad(cx - 3, t - 13, 7, 4, o.bare ? RAW : BRASS, null, { rag: 0 }); ends(o, x - 4, x + w + 4, y + 6);
}
/** A long house with a wing toward you. */
function ell(b, o, W, H) {
  const s = b.seed % 2 ? 1 : -1, wing = { ...b, w: round(b.w * 0.42), h: b.h - 4, rd: b.rd - 6, door: null };
  K.at(0, -7, () => lodge(b, { ...o, dorm: false }, W, H)); K.at(s * round(b.w * 0.28), 0, () => gable(wing, { ...o, horn: false, stack: false, banded: false }, W, H));
}

/** Lay a sheet of dots down leaning: s, how far it drops for each dot to the right (in steps of `st` dots); k, how far it leans right for each row up. */
function lay(g, x, y, s = 0, k = 0, st = 4) { for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const c = g.a[j * g.w + i]; if (c) { const X = i + round((g.h - 1 - j) * k); raw(x + X, y + j + round(floor(X / st) * st * s), c); } } }
const sheet = (main, w, h, fn) => { const g = grid(w, h); fn(); on(main); return g; };
/** A house standing at a slant, two of its walls in sight. */
function corner(b, o, W, H, main) {
  const c = corners(b), { dir, s, s2, L, D } = c, h = b.h, base = H - FOOT, Nx = round(W / 2 + c.nx), hip = c.n === 2 && b.seed % 3 === 0, R = round(D * (c.n === 1 ? 1.1 : 0.7)) + 5, floors = levels(h), lit = dir > 0 ? 0.02 : -0.13, st = 4, st2 = 1;
  for (let i = 0; i < L + D; i++) for (let j = 0; j < 7; j++) { const X = dir > 0 ? Nx - L + i : Nx + L - 1 - i, y0 = i < L ? base - round((L - 1 - i) * s) : base - round((i - L) * s2); if ((j < 3 || (X + j) % 2 === 0) && i >= j - 1) raw(X, y0 + j, '#140c14'); }
  const o1 = { ...o, wall: tone(o.wall, lit) }, o2 = { ...o, wall: tone(o.wall, dir > 0 ? -0.2 : 0.05), box: false, shutter: null, rug: false, sill: tone(o.sill, dir > 0 ? -0.2 : 0) }, roof = tone(o.roof, dir > 0 ? 0.04 : -0.1);
  const sw = sheet(main, D + 3, h + R + 2, () => { if (!hip) poly([[1, R + 2], [1 + D / 2, 2], [D + 2, R + 2]], o2.wall, o.wtex, { rag: 0, light: 0.1, shade: 0.1 }); wall(1, R + 1, D + 1, h, o2, { small: true, floors }); if (!hip) rect(2, R, D, 3, o2.wall); });
  lay(sw, dir > 0 ? Nx - 1 : Nx - D - 1, dir > 0 ? base - h - R - 1 : base - h - R - 1 - round((D + 1) * s2), dir > 0 ? -s2 : s2, 0, hip ? st2 : 1);
  if (!hip) { const ax = Nx + dir * D / 2, ay = base - h - round(D / 2 * s2) - R, ex = Nx + dir * (D + 2), ey = base - h - round((D + 2) * s2) + 2, tc = tone(o.trim, dir > 0 ? -0.22 : 0.05); line(ax, ay - 1, ex, ey - 1, INK, 4); line(ax, ay, ex, ey, tc, 3); line(ax, ay, Nx, base - h + 2, tc, 3); }
  const fw = sheet(main, L + 2, h + 2, () => wall(1, 1, L, h, o1, { door: b.door === null || b.door === undefined ? null : dir > 0 ? L - b.door : b.door, floors }));
  lay(fw, dir > 0 ? Nx - L - 1 : Nx - 1, dir > 0 ? base - h - 1 - round(L * s) : base - h - 1, dir > 0 ? s : -s, 0, st);
  const Q = max(12, round(R + (D / 2) * (s2 + s))), k = (dir * D / 2) / Q, ov = 5, by = wovenOn(o, max(3, round((Q - 11) * 0.4))), rw = L + ov * 2, rf = sheet(main, rw + 2, Q + ov + 4, () => {
    const cut = hip ? round(D * 0.42) : 0, a = 1 + (dir < 0 ? cut : 0), z = 1 + rw - (dir > 0 ? cut : 0); stepped(a, z, 1, 1 + rw, 1, Q + ov, 5, roof, (i, j, q) => (Q > 15 ? by?.(i, j, q) : null) ?? o.rtex(i, j, q), o.r); rect(a, 1, z - a, 2, tone(roof, 0.24)); rect(1, Q + ov - 2, rw, 3, o.bare ? tone(RAW, -0.3) : tone(o.trim, dir > 0 ? 0 : -0.14)); rect(1, Q + ov + 1, rw, 1, INK); });
  if (hip) { const hs = sheet(main, D + 8, R + 8, () => { stepped(1 + (D + 6) * (dir > 0 ? 0.36 : 0.5), 1 + (D + 6) * (dir > 0 ? 0.5 : 0.64), 1, D + 7, 1, R + 6, 4, tone(o.roof, dir > 0 ? -0.2 : 0.1), o.rtex, 2); rect(1, R + 4, D + 6, 2, tone(o.trim, -0.2)); }); lay(hs, dir > 0 ? Nx - 3 : Nx - D - 4, dir > 0 ? base - h - R - 1 + round(3 * s2) : base - h - R - 1 - round((D + 4) * s2), dir > 0 ? -s2 : s2, 0, st2); }
  lay(rf, (dir > 0 ? Nx - L : Nx) - ov - 1, dir > 0 ? base - h - Q - 1 - round((L + ov) * s) : base - h - Q - 1 + round(ov * s), dir > 0 ? s : -s, k, st);
  if (o.stack) { const px = Nx + round(dir * (D / 2 - L * 0.55)), py = base - h - R - round(D / 2 * s2) - round(L * 0.55 * s); stackAt(px - 4, py + 5); smokeAt(px, py - 8, W, H); }
}
function tent(b, o, W, H) {
  const w = b.w, h = b.h, cx = round(W / 2), base = H - FOOT, x = round(cx - w / 2), s = base - round(h * 0.52), t = base - h, col = pick(['#d8b888', '#c8a890', '#cdb488']), bd = o.bare ? null : o.band; under(x, w, base);
  for (const [i, j] of [[-3, -9], [0, -12], [4, -8]]) line(cx + i * 0.3, t + 4, cx + i * 1.5, t + j + 2, WOOD, 2);
  stepped(cx - 5, cx + 6, x + 2, x + w - 2, t, s, 5, col, (i, j, c) => ((i - cx) * 12 / (6 + (j - t) * 0.62) | 0) % 5 === 0 ? tone(c, -0.2) : ((j - t) % 10) === 9 ? tone(c, -0.24) : c, o.r); stepped(x + 2, x + w - 2, x - 2, x + w + 2, s, base, 7, col, felt, o.r + 1);
  if (bd) { const p = band(s - 3, o.pat, bd); for (let j = s - 3; j < s + 8; j++) for (let i = x + 2; i < x + w - 1; i++) { const c = p(i, j); if (c && get(i, j)) dot(i, j, i < x + 4 ? tone(c, 0.25) : i > x + w - 6 ? tone(c, -0.3) : c); } fringe(x + 2, x + w - 3, s + 8, bd[0]); }
  for (let q = 0; q < 2; q++) { const i = q ? w - 13 : 5, j = int(12, 19), c = o.bare ? RAW : pick(['#a85c4a', '#5a7a8a', '#8a6a3a']); quad(x + i, base - j, 8, 7, c, null, { rag: 0 }); for (let k = 0; k < 8; k += 2) { dot(x + i + k, base - j - 1, BONE); dot(x + i + k, base - j + 7, BONE); } }
  poly([[cx - 7, base], [cx - 5, base - 19], [cx + 5, base - 19], [cx + 7, base]], '#3a1a20'); rect(cx - 4, base - 16, 8, 16, '#b8622c'); rect(cx - 3, base - 13, 6, 13, '#f0a046'); rect(cx - 2, base - 9, 4, 9, '#ffcf7c');
  poly([[cx - 5, base - 20], [cx - 1, base - 20], [cx - 6, base - 8], [cx - 7, base - 1], [cx - 11, base - 1], [cx - 9, base - 10]], tone(col, 0.1), cloth); poly([[cx + 1, base - 20], [cx + 5, base - 20], [cx + 9, base - 10], [cx + 11, base - 1], [cx + 7, base - 1], [cx + 6, base - 8]], tone(col, -0.12), cloth);
}

// ---- the ones with names
const Q0 = { rag: 0 }, flag = (x, y, h, c, c2) => { line(x, y - h, x, y, DARK, 1); poly([[x + 1, y - h], [x + 15, y - h + 3], [x + 10, y - h + 6], [x + 15, y - h + 9], [x + 1, y - h + 8]], c, cloth, Q0); if (c2) rect(x + 3, y - h + 3, 5, 2, c2); };
const board = (x, y, w, c, art) => { quad(x + 1, y - 3, w - 2, 3, DARK, null, Q0); line(x + 2, y, x + 2, y + 3, ROPE); line(x + w - 3, y, x + w - 3, y + 3, ROPE); quad(x, y + 3, w, 11, c, null, Q0); art(x + (w >> 1), y + 8); };
const ladder = (x, y0, y1, lean = 2) => { for (const s of [0, 7]) line(x + s + lean, y0, x + s, y1, PALE); for (let y = y0 + 2; y < y1; y += 4) { const q = x + round(lean * (1 - (y - y0) / (y1 - y0))); rect(q, y, 7, 1, tone(PALE, 0.2)); rect(q, y + 1, 7, 1, tone(PALE, -0.55)); } };
const post = (x, y, h) => quad(x, y, 4, h, WOOD, (p, q, c) => (q % 9 === 0 ? tone(c, -0.26) : c), Q0);
export const lampOn = (x, y) => { quad(x, y, 6, 8, '#3a2630', null, Q0); rect(x + 1, y + 2, 4, 5, '#ffc04a'); rect(x + 1, y + 2, 2, 3, '#fff6cc'); };
export const vatAt = (x, y, w, c) => { strip(x - 1, y - 1, w + 4); quad(x, y - 11, w, 11, '#8a5c3c', planks, Q0); rect(x, y - 9, w, 1, '#c8a468'); rect(x, y - 3, w, 1, '#c8a468'); for (let j = 0; j < 7; j++) for (let i = 0; i < w; i++) if (!((j === 0 || j === 6) && (i < 3 || i > w - 4))) dot(x + i, y - 17 + j, j === 0 || i === 0 ? '#5a3a28' : i === w - 1 || j === 6 ? '#a8784a' : j === 1 ? tone(c, -0.35) : (i * 3 + j * 5) % 11 < 2 ? tone(c, 0.3) : c); };
const railing = (x, y, w) => { for (let i = 0; i <= w; i += 5) rect(x + i, y, 1, 6, tone(PALE, i % 2 ? 0 : -0.2)); rect(x - 1, y - 1, w + 3, 1, PALE); rect(x - 1, y, w + 3, 1, tone(PALE, -0.5)); };

const SPECIAL = {
  market(b, o, W, H) { // an open hall: posts, striped awnings, and goods on show
    const cx = round(W / 2), base = H - FOOT, x = cx - 58, y = base - 26; under(x, 116, base); quad(x, y, 116, 26, '#5a3a34', planks, Q0); rect(x + 2, y + 2, 112, 24, '#2c1a24'); o = { ...o, banded: true, shag: false };
    const goods = ['#c84a4a', '#e8b84a', '#4a8a8c', '#e0885a', '#d8c8a0']; for (let s = 0; s < 4; s++) { const q = x + 4 + s * 28; for (let j = 0; j < 3; j++) { rect(q, y + 5 + j * 5, 22, 1, '#8a5a38'); for (let i = 0; i < 5; i++) { const c = goods[(s * 2 + j + (i >> 1)) % 5]; rect(q + 1 + i * 4, y + 2 + j * 5, 3, 3, c); dot(q + 1 + i * 4, y + 2 + j * 5, tone(c, 0.35)); } } quad(q - 1, base - 9, 24, 9, '#a8764a', boards, Q0); for (let i = 0; i < 6; i++) lump(q + 2 + i * 4, base - 10, 2.2, 2, goods[(s + (i >> 1)) % 5], null, { ph: i, rag: 0 }); }
    for (let i = 0; i < 5; i++) post(x + i * 28 - 1, y, 26);
    for (let s = 0; s < 4; s++) { const a = o.bare ? stripes(RAW, tone(RAW, 0.2), 5) : stripes(s % 2 ? '#2f7c78' : '#b8443c', BONE, 5), q = x + s * 28 - 2; stepped(q + 4, q + 27, q, q + 31, y - 8, y + 6, 3, BONE, (i, j) => { const v = a(i, j); return j > y + 2 ? tone(v, -0.16) : v; }, s); for (let i = 0; i < 31; i++) { const n = [2, 3, 3, 2, 0][i % 5]; for (let j = 0; j < n; j++) dot(q + i, y + 6 + j, tone(a(q + i, 0), -0.12)); dot(q + i, y + 6 + n, INK); } }
    quad(x + 4, y - 18, 108, 11, o.wall, boards, Q0); for (let i = 8; i < 100; i += 13) win(x + 4 + i, y - 16, 6, 5, !o.bare && i % 3 !== 1); const t = cover(o, x + 2, y - 18, 112, 25, 5); quad(cx - 9, t - 14, 18, 13, o.wall, boards, Q0); win(cx - 4, t - 11, 8, 6, !o.bare); stepped(cx - 5, cx + 5, cx - 14, cx + 14, t - 24, t - 13, 4, tone(o.roof, 0.08), o.rtex, 2); flag(cx, t - 24, 12, '#2f8a86', BRASS);
  },
  dyeshed(b, o, W, H) { // open under a long roof, with steaming vats and dripping cloth
    const cx = round(W / 2), base = H - FOOT, x = cx - 52, y = base - 30; under(x, 104, base); quad(x, y, 104, 30, '#6a4a44', planks, Q0); rect(x + 3, y + 3, 64, 27, '#241824'); quad(x + 68, y, 36, 30, '#c4b49c', stained(stone, ['#c2486a', '#3f6aa8', '#d89a3c'], y), Q0); doorway(x + 79, base, 12, 20, '#c23c62'); win(x + 96, y + 9, 5, 9, !o.bare); o = { ...o, banded: true, shag: false };
    for (const [i, c] of [[7, '#c8323c'], [27, '#e8b428'], [47, '#2c62b4']]) { quad(x + i + 2, y + 4, 11, 8, o.bare ? RAW : c, cloth, Q0); vatAt(x + i, base - 1, 16, o.bare ? '#8a8078' : c); } for (const i of [-1, 22, 43, 65, 101]) post(x + i, y, 30);
    const t = y - 30; for (const [i, h] of [[12, 24], [34, 30], [78, 22]]) { stackAt(x + i, t + 12, '#a0705c', h); smokeAt(x + i + 4, t + 10 - h, W, H); } cover(o, x, y, 104, 30, 3);
  },
  barn(b, o, W, H) { // for wool: a great thatch, a hoist and a loft full of fleece
    const cx = round(W / 2), base = H - FOOT, w = 100, x = cx - 50, y = base - 36, g = 28, rb = 22; under(x, w, base); o = { ...o, roof: o.bare ? RAW : '#c6a566', wall: '#94483a', wtex: planks, rtex: grown(thatch, '#8a9448', 0.1, 4, 7), banded: true, zig: false, pat: 6, band: ['#8c3c34', '#f0e0bc', '#e0a030'] };
    const front = v => y - g - 4 + floor(v / 5) * 5 * (g + 4) / 52, by = wovenOn(o, 0); for (const s of [-1, 1]) part((i, j) => { const v = (i - cx) * s; if (v < 0 || v > 57) return false; const f = front(v); return j < f + 4 && j > f - rb; }, [s < 0 ? cx - 57 : cx, y - g - rb - 6, s < 0 ? cx : cx + 57, y + 10], tone(o.roof, s < 0 ? 0.05 : -0.14), (i, j, c) => { const v = floor(abs(i + 0.5 - cx)), u = floor(j - front(v)), q = by(u + 400, v - 22, c); return (q && (s < 0 ? q : tone(q, -0.18))) ?? o.rtex(u + 300, v, c); }, { rag: 0, light: 0.14, shade: 0.18 }); quad(cx - 2, y - g - 5 - rb, 5, rb + 1, tone(o.roof, 0.2), null, Q0);
    wall(x, y, w, 36, { ...o, trim: '#e0d0b0' }, { gable: g, plain: true }); for (const s of [-1, 1]) for (let v = 0; v < 57; v++) { const X = s < 0 ? cx - 1 - v : cx + v; rect(X, round(front(v)), 1, 5, tone('#e0cca4', s < 0 ? 0 : -0.16)); dot(X, round(front(v)) + 5, INK); } for (const p of [x, x + 29, x + w - 33, x + w - 4]) rect(p, y + 2, 3, 29, '#e0cca4'); rect(x, y - 1, w, 2, '#e0cca4');
    quad(cx - 21, base - 27, 38, 27, '#3a1a20', null, Q0); rect(cx - 19, base - 25, 34, 25, '#4a2c28'); for (let i = 0; i < 5; i++) lump(cx - 15 + i * 7, base - 7 - (i % 2) * 6, 5, 5, '#efe2cc', locks, { ph: i, rag: 0 }); rect(cx - 19, base - 3, 34, 3, '#c89a52'); for (const s of [cx - 34, cx + 18]) { quad(s, base - 26, 12, 26, '#a4553f', planks, Q0); line(s + 1, base - 25, s + 10, base - 2, '#e0cca4', 2); }
    quad(cx - 9, y - 15, 18, 14, '#3a1a20', null, Q0); lump(cx - 3, y - 5, 5, 4, '#efe2cc', locks, { ph: 1, rag: 0 }); lump(cx + 4, y - 4, 4, 3, '#d8b4a8', locks, { ph: 2, rag: 0 }); quad(cx - 2, y - g - 11, 4, 12, WOOD, null, Q0); line(cx, y - g - 9, cx + 13, y - g - 6, WOOD, 2); line(cx + 13, y - g - 4, cx + 13, y - 8, ROPE); lump(cx + 14, y - 6, 4, 3.4, '#efe2cc', locks, { ph: 4, rag: 0 }); win(x + 10, y + 10, 10, 10, true); win(x + w - 20, y + 10, 10, 10, true); horns(cx - 3, y - g - 8, -1); horns(cx + 5, y - g - 8, 1);
  },
  inn(b, o, W, H) { // three floors, a balcony, a lamp in every window
    const cx = round(W / 2), base = H - FOOT, x = cx - 46, y = base - 50; under(x, 92, base); o = { ...o, wall: '#b08a68', wtex: plaster, timber: true, cur: '#2f8a86', open: 'inn', box: true, shutter: null, awn: true, lit: 0.85, banded: true, shag: false, rug: false }; wall(x, y, 92, 50, o, { door: 32, floors: 2 }); quad(x - 4, base - 27, 60, 4, '#a8764a', planks, Q0); railing(x - 3, base - 33, 56); for (const i of [-3, 53]) post(x + i, base - 23, 23);
    const t = y - 32; stackAt(x + 20, t + 2, '#8a6c60', 20); smokeAt(x + 24, t - 16, W, H); cover(o, x, y, 92, 32, 7); stackAt(x + 76, t + 5); for (const q of [x + 10, x + 38, x + 66]) dormer(o, q, t + 6); quad(x + 92, base - 44, 10, 2, '#3a2630', null, Q0); board(x + 93, base - 42, 13, '#6a3a2c', (i, j) => { rect(i - 4, j - 2, 6, 5, '#ffd65c'); rect(i + 2, j - 1, 2, 3, '#ffd65c'); rect(i - 4, j - 3, 6, 1, '#fff2d8'); });
  },
  school(b, o, W, H) { // a slate wall, a low tower for looking out of the window, and small coats
    const cx = round(W / 2), base = H - FOOT, x = cx - 40, y = base - 28; under(x, 80, base); o = { ...o, wall: '#a87a56', wtex: stone, cur: '#d8a040', open: 'school', roof: o.bare ? RAW : '#94403a', rtex: shingle, banded: true, zig: false, pat: 2, shag: false, timber: false, rug: false }; wall(x + 2, base - 62, 26, 62, { ...o, r: 3, lit: 0.9 }, { floors: 3, plain: true }); win(x + 6, base - 56, 6, 10, !o.bare); win(x + 17, base - 56, 6, 10, false); stepped(x + 12, x + 18, x - 4, x + 34, base - 82, base - 62, 5, tone(o.roof, 0.05), o.rtex, 3); eave(x - 4, base - 63, 37, o.trim); flag(x + 15, base - 82, 11, '#e0a838');
    wall(x, y, 80, 28, o, { door: 52, plain: true }); quad(x + 5, y + 6, 26, 14, '#3a4a4c', null, Q0); rect(x + 4, y + 21, 28, 2, PALE); for (const [i, j, w] of [[8, 9, 8], [19, 9, 6], [8, 13, 4], [15, 13, 11], [8, 17, 14]]) rect(x + i, y + j, w, 1, '#c8d4c8'); ['#a83440', '#e0a030', '#2f7c78', '#a83440'].forEach((c, i) => { quad(x + 65 + (i % 2) * 7, y + 6 + (i >> 1) * 9, 4, 6, c, null, Q0); }); const t = cover(o, x + 30, y, 50, 26, 8); eave(x - 3, y - 2, 34, o.trim); dormer(o, x + 52, t + 2);
  },
  clinic(b, o, W, H) { // white felt, wrapped round and round like a bad knee
    const cx = round(W / 2), base = H - FOOT, x = cx - 34, y = base - 28; under(x, 68, base); const white = o.bare ? RAW : '#e4dccb'; o = { ...o, wall: '#cfc2b0', wtex: stone, cur: '#4a9a8a', open: 'clinic', timber: false, rug: false, lit: 0.9 }; wall(x, y, 68, 28, o, { door: 34 }); let w = 80, q = y + 3; for (let i = 0; i < 5; i++) { const h = 9, a = round(cx - w / 2); quad(a, q - h, w, h, tone(white, i * 0.04), (p, r, c) => ((r + (p >> 5) + 90) % 3 === 0 ? tone(c, -0.11) : c), Q0); if (i % 2 === 0 && !o.bare) rect(a + 1, q - 4, w - 2, 2, '#4a9a8a'); q -= h; w -= 14 + (i % 2) * 4; }
    quad(cx - 7, q - 11, 14, 12, '#cfc2b0', felt, Q0); rect(cx - 1, q - 9, 3, 8, '#c23c4c'); rect(cx - 4, q - 7, 9, 3, '#c23c4c'); lampOn(x - 6, y + 5); lampOn(x + 69, y + 5);
  },
  bakery(b, o, W, H) { // the oven is bigger than the shop
    const cx = round(W / 2), base = H - FOOT, x = cx - 38; under(x, 76, base); o = { ...o, wall: '#a88462', wtex: plaster, timber: true, cur: '#d8a040', open: 'bakery', roof: o.bare ? RAW : '#a8463a', rtex: shingle, awn: true, banded: true, zig: false, pat: 4, shag: false, lit: 0.9 }; wall(x, base - 28, 46, 28, o, { door: 13, plain: true }); quad(x + 25, base - 18, 17, 9, '#2c1a20', null, Q0); for (let i = 0; i < 4; i++) lump(x + 28 + i * 4, base - 11, 2.4, 2, '#d8944a', null, { ph: i, rag: 0 }); quad(x + 23, base - 9, 21, 3, PALE, null, Q0); const y = base - 28; cover(o, x, y, 46, 25, 2); dormer(o, x + 16, y - 22);
    stackAt(x + 57, base - 44, '#a06c54', 26); smokeAt(x + 61, base - 68, W, H); stepped(x + 53, x + 69, x + 44, x + 78, base - 41, base, 5, '#b07c5c', brick, 5); quad(x + 53, base - 17, 16, 17, '#3a1a18', null, Q0); rect(x + 55, base - 15, 12, 15, '#c8502c'); rect(x + 56, base - 11, 10, 11, '#f0a046'); rect(x + 58, base - 6, 6, 6, '#ffe890'); board(x + 24, y - 2, 20, '#6a3a2c', (i, j) => { rect(i - 6, j - 1, 12, 4, '#e0a050'); rect(i - 5, j - 2, 10, 1, '#ffe0a0'); for (const q of [-4, 0, 4]) dot(i + q, j, '#8a4a28'); });
  },
  bell(b, o, W, H) { // where a clock would go there is a square of plain wood; nobody here has asked for one
    const cx = round(W / 2), base = H - FOOT; under(cx - 20, 40, base); const wt = grown(stone, '#66704c', 0.12, 7); quad(cx - 20, base - 30, 40, 30, '#8a7a80', (i, j, c) => wt(i, j, i > cx + 9 ? tone(c, -0.14) : i < cx - 9 ? tone(c, 0.07) : c), Q0); quad(cx - 17, base - 77, 34, 48, '#92828a', (i, j, c) => wt(i, j, i > cx + 7 ? tone(c, -0.14) : i < cx - 8 ? tone(c, 0.07) : c), Q0); eave(cx - 21, base - 32, 41, '#b88a4c'); doorway(cx - 6, base, 12, 21, '#d8a040'); win(cx - 4, base - 46, 8, 9, true); quad(cx - 10, base - 71, 20, 18, '#7a5038', planks, Q0); rect(cx - 1, base - 63, 3, 3, '#3a2424');
    eave(cx - 21, base - 81, 41, '#b88a4c'); quad(cx - 17, base - 106, 34, 26, '#241824', null, Q0); for (const s of [-18, -7, 5, 15]) post(cx + s - 1, base - 106, 26); stepped(cx - 7, cx + 8, cx - 24, cx + 25, base - 126, base - 104, 5, o.bare ? RAW : '#a03c48', slate, 4); eave(cx - 24, base - 105, 48, '#b88a4c'); quad(cx - 7, base - 129, 15, 4, o.bare ? tone(RAW, 0.2) : '#b85a5c', null, Q0); horns(cx - 5, base - 128, -1, 0.7); horns(cx + 6, base - 128, 1, 0.7);
  },
  tower(b, o, W, H) { // the watch room, on legs as tall as a house
    const cx = round(W / 2), base = H - FOOT, w = 16; under(cx - 20, 40, base); for (const s of [-1, 1]) line(cx + s * 12, base - 72, cx + s * 14, base - 5, tone(WOOD, -0.5), 3); for (const s of [-1, 1]) post(cx + s * (w + 2) - 2, base - 74, 74); for (const [a, z] of [[8, 34], [40, 66]]) { line(cx - 16, base - a, cx + 14, base - z, DARK, 2); line(cx + 14, base - a, cx - 16, base - z, DARK, 2); quad(cx - 18, base - z - 4, 37, 3, WOOD, null, Q0); }
    quad(cx - 24, base - 78, 48, 6, '#a8764a', planks, Q0); quad(cx - 17, base - 101, 34, 23, '#8a5c46', boards, Q0); win(cx - 13, base - 95, 9, 10, true); win(cx + 4, base - 95, 9, 10, true); railing(cx - 23, base - 84, 46); stepped(cx - 8, cx + 9, cx - 25, cx + 26, base - 118, base - 98, 5, '#a8463a', shingle, 6); eave(cx - 25, base - 99, 50, '#c0683c'); quad(cx - 8, base - 121, 17, 4, '#c0604c', null, Q0); ladder(cx - 4, base - 77, base + 1);
  },
  granary(b, o, W, H) { // on stone toes, away from the goats
    const cx = round(W / 2), base = H - FOOT; under(cx - 18, 36, base); for (const s of [-15, -3, 10]) { quad(cx + s, base - 9, 6, 9, '#8a7c78', stone, Q0); quad(cx + s - 2, base - 11, 10, 3, '#a8989c', null, Q0); } quad(cx - 17, base - 36, 34, 25, o.wall, logs, Q0); shutDoor(cx - 4, base - 12, 9, 15, '#8a5a3a'); const t = base - 62, by = wovenOn(o, t + 11); stepped(cx - 6, cx + 7, cx - 24, cx + 24, t, base - 33, 5, o.roof, (i, j, c) => by?.(i, j, c) ?? o.rtex(i, j, c), 2); eave(cx - 24, base - 34, 48, o.trim); quad(cx - 6, t - 3, 13, 4, tone(o.roof, 0.18), null, Q0); ladder(cx - 4, base - 12, base + 1, 0);
  },
  wash(b, o, W, H) { // a roof on posts over the washing stones
    const cx = round(W / 2), base = H - FOOT, x = cx - 36; under(x, 72, base); quad(x, base - 23, 72, 23, '#5a4a54', stone, Q0); rect(x + 3, base - 20, 66, 13, '#2a3a4c'); for (let i = 0; i < 5; i++) quad(x + 6 + i * 13, base - 19, 7, 10, ['#e8dcc6', '#c23c62', '#e0a030', '#e8dcc6', '#c23c62'][i], cloth, Q0); quad(x, base - 9, 72, 9, '#9a948e', stone, Q0); rect(x + 3, base - 8, 66, 3, '#5ab0c0'); rect(x + 9, base - 8, 14, 1, '#c8f0ea'); rect(x + 40, base - 7, 18, 1, '#c8f0ea'); for (const i of [-1, 22, 46, 69]) post(x + i, base - 32, 32); cover({ ...o, banded: true, shag: false }, x, base - 32, 72, 24, 3);
  },
  guild(b, o, W, H) { // the spinners' guild: a tall front with a great spindle on it
    const cx = round(W / 2), base = H - FOOT, x = cx - 40, y = base - 50, g = 32, rb = 18; under(x, 80, base); o = { ...o, open: 'guild', timber: false, wtex: grown(stone, '#66704c', 0.06, 5), wall: '#8c7a82', banded: true, shag: false, lit: 0.8, rug: false }; const front = v => y - g - 3 + floor(v / 5) * 5 * (g + 3) / 44;
    for (const s of [-1, 1]) part((i, j) => { const v = (i - cx) * s; if (v < 0 || v > 47) return false; const f = front(v); return j < f + 3 && j > f - rb; }, [s < 0 ? cx - 47 : cx, y - g - rb - 4, s < 0 ? cx : cx + 47, y + 8], tone(o.roof, s < 0 ? 0.07 : -0.14), (i, j, c) => { const v = floor(abs(i + 0.5 - cx)); return slate(floor(j - front(v)) + 200, v, c); }, { rag: 0, light: 0.14, shade: 0.18 }); quad(cx - 2, y - g - 4 - rb, 4, rb + 1, tone(o.roof, 0.2), null, Q0); wall(x, y, 80, 50, o, { door: 40, floors: 2, gable: g - 1 }); for (const s of [-1, 1]) for (let v = 0; v < 47; v++) { const X = s < 0 ? cx - 1 - v : cx + v; rect(X, round(front(v)), 1, 4, tone(o.trim, s < 0 ? 0.14 : -0.16)); dot(X, round(front(v)) + 4, INK); }
    const by = wovenOn(o, y - 5); for (let j = y - 5; j < y + 6; j++) for (let i = x + 2; i < x + 78; i++) dot(i, j, by(i, j, '#b9aa94')); quad(cx - 5, y - g + 5, 11, 22, '#6a5662', stone, Q0); quad(cx - 1, y - g + 4, 3, 24, BONE, null, Q0); stepped(cx - 2, cx + 3, cx - 7, cx + 8, y - g + 7, y - g + 15, 2, o.bare ? RAW : '#c8403c', (i, j, c) => ((i + j * 2 + 90) % 5 === 0 ? tone(c, -0.3) : c), 1); stepped(cx - 7, cx + 8, cx - 2, cx + 3, y - g + 15, y - g + 23, 2, o.bare ? RAW : '#c8403c', (i, j, c) => ((i + j * 2 + 90) % 5 === 0 ? tone(c, -0.3) : tone(c, -0.1)), 1); lampOn(x + 24, base - 19); lampOn(x + 50, base - 19);
  },
  loomhall(b, o, W, H) { // the oldest roof in town, and the warp strung between its towers
    const cx = round(W / 2), base = H - FOOT, x = cx - 74, y = base - 44, R = o.bare ? RAW : '#4e3a74', G = ['#e8c060', '#8a2c48', '#2f7078'], wt = grown(stone, '#66704c', 0.08, 9), rt = grown(slate, '#66704c', 0.05, 8, 6), wz = (a, w) => (i, j, c) => wt(i, j, i > a + w * 0.74 ? tone(c, -0.14) : i < a + w * 0.26 ? tone(c, 0.07) : c); under(x, 148, base);
    for (const s of [-1, 1]) { const q = cx + s * 58 - 14; quad(q, base - 108, 28, 108, '#7a6876', wz(q, 28), Q0); quad(q - 2, base - 40, 32, 40, '#6e5c6a', wz(q - 2, 32), Q0); eave(q - 4, base - 43, 34, '#b88a4c'); for (const j of [24, 60, 88]) win(q + 10, base - j - 10, 8, 11, !o.bare); stepped(q + 9, q + 19, q - 7, q + 35, base - 132, base - 105, 5, R, rt, 5 + s); eave(q - 7, base - 106, 41, '#b88a4c'); quad(q + 8, base - 135, 12, 4, tone(R, 0.2), null, Q0); horns(q + 10, base - 134, -1, 0.9); horns(q + 18, base - 134, 1, 0.9); }
    quad(cx - 46, y - 10, 92, 54, '#85727e', wz(cx - 46, 92), Q0); quad(cx - 47, base - 6, 94, 6, '#5a4a5a', stone, Q0);
    const w3 = { ...o, banded: true, zig: false }, t1 = y - 38, by = wovenOn({ ...w3, pat: 0, band: G }, t1 + 8), by2 = wovenOn({ ...w3, pat: 7, band: ['#3c1e3c', '#ffc04a', '#58b0a0'] }, t1 + 23); stepped(cx - 38, cx + 38, cx - 53, cx + 53, t1, y - 2, 6, R, (i, j, c) => by(i, j, c) ?? by2(i, j, c) ?? rt(i, j, c), 4); eave(cx - 53, y - 3, 106, '#b88a4c'); quad(cx - 32, t1 - 16, 64, 17, '#85727e', wz(cx - 32, 64), Q0); for (let i = 0; i < 4; i++) win(cx - 27 + i * 15, t1 - 13, 8, 9, !o.bare);
    const t2 = t1 - 46, by3 = wovenOn({ ...w3, pat: 4, band: G }, t2 + 14); stepped(cx - 12, cx + 12, cx - 41, cx + 41, t2, t1 - 13, 6, tone(R, 0.05), (i, j, c) => by3(i, j, c) ?? rt(i, j, c), 9); eave(cx - 41, t1 - 14, 82, '#b88a4c'); quad(cx - 12, t2 - 4, 24, 5, tone(R, 0.22), null, Q0); horns(cx - 10, t2 - 3, -1, 1.2); horns(cx + 10, t2 - 3, 1, 1.2);
    for (let i = 0; i < 9; i++) { const c = o.bare ? '#d8c8a0' : ['#c8403c', '#ffc85a', '#4a9a94'][i % 3]; line(cx - 43, base - 98 + i * 4, cx - 24, t1 - 12 + i, c); line(cx + 43, base - 98 + i * 4, cx + 24, t1 - 12 + i, c); }
    for (const s of [-1, 1]) for (const q of [20, 34]) { const p = cx + s * q - 4; win(p, y + 9, 8, 11, !o.bare); quad(p - 1, y + 24, 10, 15, o.bare ? RAW : s < 0 ? '#a83440' : '#2f7078', cloth, Q0); }
    stepped(cx - 7, cx + 8, cx - 15, cx + 16, base - 38, base, 5, '#3a2230', null, 1); quad(cx - 10, base - 30, 21, 30, '#6a4430', planks, Q0); rect(cx, base - 30, 1, 30, '#1e1018'); for (const s of [-3, 3]) rect(cx + s, base - 15, 1, 4, BRASS); for (const j of [24, 8]) rect(cx - 10, base - j, 21, 2, BRASS); for (let i = 0; i < 3; i++) quad(cx - 16 - i * 2, base - 2 + i * 2, 33 + i * 4, 3, tone('#a8989c', -i * 0.08), null, Q0);
  },
};

const done = new Map(), MAKE = { lodge, tier, setback, gable, hut, ell, tent, corner };
/** The picture of a building (bare: with its pattern pulled out). Its ground line is FOOT rows from the bottom; .smoke lists chimneys. */
export function building(b, bare = false) {
  const key = `veldt ${b.k} ${b.q} ${b.seed} ${b.w} ${b.h} ${b.rd} ${b.sl} ${b.door} ${bare ? 1 : 0}`; let c = done.get(key); if (c) return c;
  const big = BIG[b.k], was = K.rough(0.12); extra = {};
  let W = big ? (big[0] + 12) * 2 : b.sl ? corners(b).L + corners(b).D + 26 : b.w + 26; W += W % 2; const H = big ? big[3] + FOOT + 6 : b.k === 'gable' ? b.h + round(b.w * 0.44) + b.rd + 28 : b.k === 'tent' ? b.h + FOOT + 14 : b.sl ? b.h + 64 + round(b.w * 0.5) + b.rd : b.h + b.rd + 40 + FOOT;
  c = K.picture(key, W, H, () => { const o = lookOf(b, bare); if (big) SPECIAL[b.k](b, o, W, H); else MAKE[b.k](b, o, W, H, b.sl ? grid(W, H) : null); });
  c.smoke = extra.smoke ?? []; K.rough(was); done.set(key, c); return c;
}
export const painted = (b, bare = false) => done.has(`veldt ${b.k} ${b.q} ${b.seed} ${b.w} ${b.h} ${b.rd} ${b.sl} ${b.door} ${bare ? 1 : 0}`);
