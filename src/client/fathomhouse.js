// Fathom's buildings, dot by dot: coral block, shell plate, woven kelp, whale ribs, netted stone, all laid in courses you
// can count, with big uneven steps where a slope would be. Doors sit high, because people swim up to them; a ramp or a net
// hangs down for anyone who walks. One family of colours for each district (DISTRICT). Drawing only.

import { tone, mix, hash, fbm, dot, get, rect, line, poly, quad, lump, bar, part, picture, rough } from './dots.js';
// the dark of the water under a house: a flat, slightly uneven strip
const under = (x, w, b) => { x = Math.round(x); for (let j = 0; j < 5; j++) { const l = -4 + j + flo2(hash(j, x, 51) * 3), r = w + 5 - j - flo2(hash(j, w, 52) * 3); for (let i = l; i < r; i++) dot(x + i, b + j, j < 2 ? '#050e2c' : '#0a1a42'); } }, flo2 = Math.floor;

export const BONE = '#8fb2e6', INK = '#060f2c', ROPE = '#5a84c8', LIT = '#dcf0ff', GLOW = '#40b0fa', CORAL = '#8c6ae6', GOLD = '#f0b840';
/** wall, second wall, roof, trim, curtain, the thing that pops, what grows on it. */
export const DISTRICT = [
  { wall: '#4672b6', wall2: '#3a5fa2', roof: '#143a72', trim: '#98bcee', cur: '#38b4f0', pop: '#58c0ff', weed: '#1b4f92' }, // 0 the Ribs: old bone in blue water, dark kelp
  { wall: '#2a4fba', wall2: '#3862ca', roof: '#152478', trim: '#88acf0', cur: '#6888f4', pop: '#8a78f0', weed: '#1a4690' }, // 1 the Coral Steps: cobalt
  { wall: '#5680c8', wall2: '#456cb6', roof: '#204ca2', trim: '#aeccf8', cur: '#2a42a2', pop: '#a872ea', weed: '#2a60a4' }, // 2 the Shell Market: the palest there is
  { wall: '#2b4c86', wall2: '#375c98', roof: '#10285a', trim: '#789fda', cur: '#48b8f4', pop: '#f4a458', weed: '#184a84' }, // 3 Net Row: slate and navy
  { wall: '#3a36a6', wall2: '#4a48be', roof: '#1e1766', trim: '#9ca4f4', cur: '#58b0ff', pop: '#78ccff', weed: '#28469c' }, // 4 Lamp Hill: ultramarine
];

// ---- laid courses
const flo = Math.floor;
/** A material laid in courses s dots tall from row y0 down. how: block, plate, slat or thatch. Right of xr it lies in shade. */
export const laid = (y0, s, how = 'block', { xr = 1e9, weed = null, wk = 0.06 } = {}) => (x, y, c) => {
  const k = flo((y - y0) / s), m = y - y0 - k * s, sh = hash(k, 3, 71), base = x > xr ? tone(c, -0.15) : c; let q = sh < 0.3 ? tone(base, -0.07) : sh > 0.7 ? tone(base, 0.07) : base;
  if (how === 'thatch') { const i = (x + k * 3 + 300) % 5, h = hash(flo((x + k * 3 + 300) / 5), k, 74); return m === s - 1 && i !== 2 ? tone(q, -0.4) : m === s - 2 && (i === 0 || i === 4) ? tone(q, -0.4) : i === 4 ? tone(q, -0.18) : h > 0.8 ? tone(q, 0.12) : h < 0.2 ? tone(q, -0.1) : m === 0 && i === 1 ? tone(q, 0.16) : q; }
  const L = how === 'plate' ? 8 : how === 'slat' ? 19 : 9 + flo(hash(k, 5, 75) * 6), u = x + flo(hash(k, 6, 76) * L) + (how === 'plate' ? (k % 2) * 4 : 0) + 400, n = flo(u / L), i = u - n * L, h = hash(n, k, 72);
  if (weed && m < s - 1 && hash(n * 3 + (i >> 2), k, 73) < wk) return hash(x >> 1, k, 77) < 0.3 ? tone(weed, 0.16) : weed;
  if (h < 0.2) q = tone(q, -0.1); else if (h > 0.82) q = tone(q, 0.09);
  if (how === 'plate') { if ((m === s - 1 && i > 1 && i < 7) || (m === s - 2 && (i < 2 || i === 7))) return tone(q, -0.42); return m === 0 && h > 0.35 ? tone(q, 0.16) : i === 4 && m < s - 1 && h > 0.6 ? tone(q, -0.12) : q; }
  if (m === s - 1) return tone(q, -0.32); if (i === 0) return tone(q, -0.24); return m === 0 && h > 0.45 ? tone(q, 0.13) : q;
};
/** A shape cut in courses: every s rows its edge jumps, a little unevenly. pts must be one piece across every row. */
export function crag(pts, col, tex, o = {}) {
  const ys = pts.map(p => p[1]), xs = pts.map(p => p[0]), y0 = Math.round(o.y0 ?? Math.min(...ys)), y1 = Math.max(...ys), s = o.s ?? 5, j = o.j ?? 1, sd = flo(xs[0] * 7 + ys[0] * 3), rows = new Map();
  const edge = k => { let r = rows.get(k); if (r === undefined) { const y = Math.min(y1 - 0.01, Math.max(Math.min(...ys) + 0.01, y0 + (k + 0.5) * s)), c = []; for (let i = 0, q = pts.length - 1; i < pts.length; q = i++) { const [ax, ay] = pts[i], [bx, by] = pts[q]; if (ay > y !== by > y) c.push((bx - ax) * (y - ay) / (by - ay) + ax); } r = c.length ? [Math.round(Math.min(...c) + (hash(k, 1, sd) - 0.5) * 2.4 * j), Math.round(Math.max(...c) + (hash(k, 2, sd) - 0.5) * 2.4 * j)] : null; rows.set(k, r); } return r; };
  part((x, y) => { if (y < Math.min(...ys) || y > y1) return false; const r = edge(flo((y - y0) / s)); return !!r && x >= r[0] && x <= r[1]; }, [Math.min(...xs) - 3, Math.min(...ys), Math.max(...xs) + 3, y1], col, tex, { rag: 0, ...o });
}
const ringed = (x, y, c) => (y % 5 === 0 ? tone(c, -0.26) : y % 5 === 1 ? tone(c, 0.14) : c);
export const rock = (x, y, c) => { const r = flo(y / 8), L = 11 + flo(hash(r, 4, 45) * 5), u = x + flo(hash(r, 1, 45) * L) + 300, i = u % L, n = flo(u / L), m = y % 8, h = hash(n, r, 46); return m === 7 || i === 0 ? tone(c, -0.4) : m === 6 || i === L - 1 ? tone(c, -0.16) : (m === 0 || i === 1) && h > 0.3 ? tone(c, 0.15) : h < 0.25 ? tone(c, -0.09) : h > 0.78 ? tone(c, 0.08) : c; };
const netted = (x, y, c) => { const a = (x + y + 400) % 11, b = (x - y + 400) % 11; if (a === 0 || b === 0) return a === 0 && b === 0 ? tone(ROPE, 0.3) : tone(ROPE, -0.08); return a === 1 || b === 10 ? tone(rock(x, y, c), -0.3) : rock(x, y, c); };
const weave = (x, y, c) => { const u = flo(x / 5), v = flo(y / 4), a = x % 5, b = y % 4, h = hash(u, v, 78); return (u + v) % 2 ? (b === 3 ? tone(c, -0.36) : b === 0 && h > 0.4 ? tone(c, 0.15) : c) : a === 4 ? tone(c, -0.36) : a === 0 ? tone(c, 0.05) : tone(c, -0.12); };

// ---- parts
/** A wall in courses, darker on its right, with a shadow under the eaves. */
export const wall = (x, b, w, h, col, L, how = 'block', s = 5) => { quad(x, b - h, w, h, col, laid(b - h, s, how, { xr: x + w * 0.74, weed: L.weed }), { rag: 0 }); rect(x + 1, b - h + 1, w - 2, 2, tone(col, -0.46)); };
/** A hole in the wall with cold light in it and a pale sill; shut ones are dark. */
export function eye(x, y, w = 8, h = 9, rim = BONE, lit = true) {
  x = Math.round(x); y = Math.round(y); const F = tone(rim, -0.62); rect(x, y - 2, w, h + 4, F); rect(x - 2, y, w + 4, h, F); rect(x - 1, y - 1, w + 2, h + 2, F);
  const W = hash(x, y, 57) < 0.13 ? ['#fff0c0', '#ffcc6c', '#e89a40'] : [LIT, '#8cceff', GLOW]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!((i === 0 || i === w - 1) && (j === 0 || j === h - 1))) dot(x + i, y + j, lit ? W[j < h * 0.4 ? 0 : j < h * 0.75 ? 1 : 2] : j < h / 2 ? '#13306a' : '#0b1f4a'); // (one in eight has a warm lamp behind it)
  if (w > 5) rect(x + (w >> 1) - (w % 2 ? 0 : 1), y, w % 2 ? 1 : 2, h, F); rect(x, y + Math.round(h * 0.55), w, 1, F); rect(x - 3, y + h + 1, w + 6, 2, rim); rect(x - 3, y + h + 1, w + 6, 1, tone(rim, 0.2)); rect(x - 2, y + h + 3, w + 5, 1, tone(rim, -0.66)); rect(x, y - 3, w, 1, tone(rim, -0.2));
}
/** Small lights in a bunch, like barnacles. */
export function bunch(x, y, n, s) { for (let i = 0; i < n; i++) { const a = x + (i % 3) * 5 + flo(hash(i, s, 3) * 2), b = y + flo(i / 3) * 5 + flo(hash(i, s, 4) * 3); rect(a - 1, b - 1, 5, 5, '#112841'); rect(a, b, 3, 3, i % 4 === 3 ? '#183b5e' : GLOW); if (i % 4 !== 3) { rect(a, b, 2, 1, LIT); dot(a, b + 1, LIT); } } }
/** A door up on the wall: x is its middle, b the sill; cold light inside, a curtain. */
export function hatch(x, b, w, h, cur, rim = BONE) {
  x = Math.round(x - w / 2); const F = tone(rim, -0.62); rect(x - 3, b - h, w + 6, h + 1, F); rect(x - 2, b - h - 3, w + 4, 3, F); rect(x - 2, b - h, 2, h, rim); rect(x + w, b - h, 2, h, tone(rim, -0.18)); rect(x - 1, b - h - 2, w + 2, 2, tone(rim, 0.12)); for (let j = 4; j < h; j += 5) { rect(x - 2, b - h + j, 2, 1, F); rect(x + w, b - h + j, 2, 1, F); }
  for (let j = 0; j < h; j++) rect(x, b - h + j, w, 1, j < 2 ? '#0a1c46' : j < h * 0.35 ? '#163f8c' : j < h * 0.65 ? '#3a92e8' : '#9cd6ff'); rect(x, b - h, 2, h, '#163f8c'); rect(x + w - 2, b - h, 2, h, '#10306e');
  for (let i = 0; i < 3; i++) { const n = h - 2 - i * 4; rect(x + i, b - h, 1, n, i % 2 ? tone(cur, 0.18) : cur); rect(x + w - 1 - i, b - h, 1, n - 2, i % 2 ? tone(cur, -0.1) : tone(cur, -0.3)); } rect(x, b - h, w, 2, tone(cur, 0.24)); rect(x - 4, b, w + 8, 2, tone(rim, 0.12)); rect(x - 4, b + 2, w + 8, 1, tone(rim, -0.6));
}
/** Boards from a high door to the ground, widening in steps. */
export function ramp(x, y, b, w, col = '#273e6c') { for (let j = 0; y + j <= b; j++) { const k = flo(j / 4), e = Math.round(w / 2) + (k > 1 ? 2 : k), m = j % 4; for (let i = -e; i < e; i++) dot(x + i, y + j, i === -e || i === e - 1 ? tone(col, -0.6) : m === 3 ? tone(col, -0.4) : m === 0 ? tone(col, 0.2) : i > e * 0.5 ? tone(col, -0.12) : col); } }
/** A net to climb. */
export function ladder(x, y, b, w) { x = Math.round(x - w / 2); for (let j = 0; y + j <= b; j++) for (let i = 0; i <= w; i++) { const k = i % 4 === 0, r = j % 5 === 4; if (k || r) dot(x + i, y + j, k && r ? tone(ROPE, 0.3) : r ? ROPE : tone(ROPE, -0.2)); } }
export function shells(x0, y0, x1, y1, sag, cols = ['#4e7bd4', CORAL, '#2e70da', GLOW]) { // a line hung with shells
  const n = Math.max(2, Math.round(Math.abs(x1 - x0))); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag; dot(x, y, i % 3 ? ROPE : tone(ROPE, -0.4)); if (i % 7 === 3) { const c = cols[(i / 7 | 0) % cols.length], X = Math.round(x), Y = Math.round(y); rect(X - 1, Y + 1, 3, 2, c); dot(X, Y + 3, tone(c, -0.3)); dot(X - 1, Y + 1, tone(c, 0.4)); dot(X + 1, Y + 2, tone(c, -0.35)); } }
}
/** A grainy clump of weed: thick, ragged, light and dark dots in it. */
export function tuft(x, b, h, c, s, w = 7) { for (let i = 0; i < w; i++) { const k = Math.round(h * (0.45 + hash(i, s, 6) * 0.6) * (1 - Math.abs(i - w / 2) / w)); let px = x + i; for (let j = 0; j < k; j++) { if (hash(i, j, s) < 0.2) px += hash(j, i, s + 1) < 0.5 ? 1 : -1; const r = hash(px, j, s + 2); dot(px, b - j, r < 0.3 ? tone(c, -0.3) : r > 0.76 ? tone(c, 0.3) : c); } } }
const grown = (x, b, w, s, L) => { for (let i = 1; i < w - 4; i += 6) { const h = hash(i, s, 7); if (h < 0.2) { rect(x + i, b - 2, 3, 2, '#3c67bc'); dot(x + i + 1, b - 2, '#1b3148'); dot(x + i, b - 3, '#3c67bc'); } else if (h < 0.42) tuft(x + i - 1, b, 6 + flo(h * 12), L.weed, s + i, 6); } };
const branch = (x, y, h, c, s) => { bar([[x, y, 1.6], [x + s * 2, y - h * 0.5, 1.3], [x + s, y - h, 1]], c); line(x + s, y - h * 0.4, x - s * 5, y - h * 0.8, c, 2); line(x + s * 2, y - h * 0.55, x + s * 6, y - h * 0.95, tone(c, 0.2), 2); rect(x - s * 5, y - Math.round(h * 0.8) - 2, 2, 2, tone(c, 0.5)); rect(x + s, y - h - 1, 2, 1, tone(c, 0.5)); };
/** An eave: a slab that stands out past the wall, unevenly. */
export const eave = (x, y, w, col, h = 3) => { quad(x, y, w, h, col, (i, j, c) => (hash(flo((i + 3) / 11), y, 79) < 0.35 ? tone(c, -0.1) : c), { rag: 0 }); rect(x + 1, y, w - 2, 1, tone(col, 0.3)); };
/** A roof in courses. x0..x1 the eaves, y the lowest row, d how deep, t0..t1 the ridge. */
export const roof = (x0, x1, y, d, t0, t1, col, how = 'plate', s = 5, L = {}) => { crag([[x0, y], [t0, y - d], [t1, y - d], [x1, y]], col, laid(y - d, s, how, { xr: x0 + (x1 - x0) * 0.72, weed: L.weed, wk: 0.05 }), { s, j: 1.4 }); };
const pot = (x, b, c) => { rect(x, b - 5, 5, 5, c); rect(x + 1, b - 6, 3, 1, tone(c, 0.3)); rect(x + 4, b - 4, 1, 4, tone(c, -0.3)); rect(x - 1, b, 7, 1, tone(c, -0.66)); };

// ---- the houses. Each: [wide, tall] in dots, and paint(cx, b, L, v): cx the middle, b the ground line, v 0 to 3.
export const HOUSE = {
  // three rooms piled one on the other, each shifted
  coral: [56, 92, (cx, b, L, v) => {
    const w = 46, x = cx - 23, s = v % 2 ? -1 : 1; under(x, w, b); wall(x, b, w, 34, L.wall, L); eave(x - 3, b - 37, w + 6, L.trim); quad(x + 1, b - 43, w - 2, 7, tone(L.wall2, 0.1), laid(b - 43, 4, 'plate'), { rag: 0 });
    const x2 = cx - 18 + s * 4, b2 = b - 40; wall(x2, b2, 34, 20, L.wall2, L); eave(x2 - 3, b2 - 22, 40, L.trim); const x3 = cx - 10 - s * 5; wall(x3, b2 - 21, 20, 13, L.wall, L); roof(x3 - 5, x3 + 25, b2 - 32, 13, x3 + 3, x3 + 16, L.roof, 'plate', 4, L);
    eye(x3 + 7, b2 - 31, 6, 6, L.trim); eye(x2 + 5, b2 - 16, 8, 9, L.trim, v !== 1); eye(x2 + 20, b2 - 16, 8, 9, L.trim, v !== 2); hatch(cx - s * 8, b - 12, 11, 15, L.cur, L.trim); if (v < 2) ramp(cx - s * 8, b - 9, b + 2, 11); else ladder(cx - s * 8, b - 9, b + 1, 12);
    if (v % 2) eye(cx + s * 11 - 4, b - 25, 8, 9, L.trim); else bunch(cx + s * 9 - (s < 0 ? 8 : 0), b - 26, 5, v); branch(x + (s > 0 ? 4 : w - 5), b - 42, 12, L.pop, s); if (v === 0) shells(x2 + 1, b2 - 18, x + (s > 0 ? w - 1 : 1), b - 36, 3); grown(x, b, w, v + 3, L);
  }],
  // two storeys under one big roof of plates
  lodge: [66, 84, (cx, b, L, v) => {
    const w = 48, x = cx - 24, s = v % 2 ? -1 : 1; under(x, w, b); wall(x, b, w, 42, L.wall, L, v > 1 ? 'slat' : 'block'); for (const p of [x - 1, x + w - 3]) quad(p, b - 42, 4, 42, L.trim, ringed); rect(x + 2, b - 21, w - 4, 2, L.trim); rect(x + 2, b - 19, w - 4, 1, tone(L.wall, -0.5));
    hatch(cx - s * 9, b - 5, 11, 13, L.cur, L.trim); ramp(cx - s * 9, b - 2, b + 2, 11); eye(cx + s * 9 - 4, b - 15, 9, 9, L.trim); eye(cx - 16, b - 36, 8, 9, L.trim, v !== 3); eye(cx - 4, b - 36, 8, 9, L.trim); eye(cx + 8, b - 36, 8, 9, L.trim, v !== 1);
    roof(x - 7, x + w + 7, b - 39, 32, x + 9, x + w - 10, L.roof, 'plate', 5, L); eave(x - 8, b - 41, w + 16, tone(L.roof, 0.12)); quad(x + 8, b - 73, w - 17, 4, tone(L.roof, 0.24), null, { rag: 0 });
    const q = cx + (v % 2 ? -13 : 3); wall(q, b - 45, 13, 13, L.wall2, L); eye(q + 3, b - 54, 7, 7, L.trim); roof(q - 4, q + 17, b - 56, 9, q + 3, q + 10, tone(L.roof, 0.1), 'plate', 3); if (v < 2) branch(x + 13, b - 72, 9, L.pop, 1); else { quad(x + w - 17, b - 83, 8, 14, L.wall2, laid(b - 83, 4)); eave(x + w - 19, b - 85, 12, L.trim, 2); } grown(x, b, w, v + 9, L);
  }],
  // whale ribs over a hull of thatch
  rib: [70, 78, (cx, b, L, v) => {
    const c = tone(L.roof, v * 0.05); under(cx - 28, 56, b); crag([[cx - 27, b], [cx - 29, b - 26], [cx - 23, b - 48], [cx - 11, b - 64], [cx + 11, b - 64], [cx + 23, b - 48], [cx + 29, b - 26], [cx + 27, b]], c, laid(b - 64, 6, 'thatch', { xr: cx + 14 }), { s: 6, j: 0.6 });
    crag([[cx - 14, b], [cx - 14, b - 26], [cx - 8, b - 36], [cx + 8, b - 36], [cx + 14, b - 26], [cx + 14, b]], L.wall2, laid(b - 36, 4, 'slat', { xr: cx + 8 }), { s: 4, j: 0 }); hatch(cx, b - 11, 12, 16, L.cur, L.trim); if (v % 2) ladder(cx, b - 8, b + 1, 12); else ramp(cx, b - 8, b + 2, 12); eye(cx - 4, b - 53, 9, 8, L.trim, v !== 2);
    for (const s of [-1, 1]) for (const i of [0, 1, 2]) bar([[cx + s * (3 + i * 3), b - 68 + i, 1.8], [cx + s * (16 + i * 5), b - 60 + i * 5, 2.4], [cx + s * (21 + i * 5), b - 34 + i, 2.6], [cx + s * (19 + i * 6), b - 1, 1.8]], i === 1 ? L.trim : tone(L.trim, -0.1), (x, y, q) => (flo(y / 5) % 4 === i ? tone(q, -0.12) : y % 10 === i * 3 ? tone(q, -0.26) : q));
    for (let i = -3; i <= 3; i++) quad(cx + i * 5 - 2, b - 71 - (3 - Math.abs(i)), 5, 6, L.trim, null, { rag: 0 }); for (const s of [-1, 1]) { line(cx + s * 24, b - 30, cx + s * 24, b - 21, ROPE); rect(cx + s * 24 - 3, b - 21, 7, 8, '#112841'); rect(cx + s * 24 - 2, b - 20, 5, 6, GLOW); rect(cx + s * 24 - 2, b - 20, 3, 2, LIT); } grown(cx - 25, b, 50, v + 14, L);
  }],
  // a great whelk, stood on its lip
  whelk: [58, 94, (cx, b, L, v) => {
    const s = v % 2 ? -1 : 1, X = d => cx + d * s; under(cx - 22, 44, b); const W = [23, 20, 16, 11, 7, 4], H = [30, 18, 15, 12, 9, 7], C = [L.wall2, L.wall, tone(L.wall2, 0.08), L.wall, tone(L.wall2, 0.12), L.trim]; let y = b;
    W.forEach((w, i) => { const h = H[i], o = Math.round(i * 1.4) * s; crag([[cx - w + o, y], [cx - w - 1 + o, y - h * 0.5], [cx - w + 4 + o, y - h], [cx + w - 4 + o, y - h], [cx + w + 1 + o, y - h * 0.5], [cx + w + o, y]], C[i], (a, q, k) => { const u = (a * s + q * 2 + 600) % 14, sh = a > cx + w * 0.45 ? tone(k, -0.14) : k; return u < 1 ? tone(sh, -0.26) : u < 3 ? tone(sh, 0.1) : q < y - h + 2 ? tone(sh, 0.2) : q > y - 3 && i ? tone(sh, -0.24) : hash(a >> 2, q >> 2, 80) < 0.035 ? L.weed : sh; }, { s: 4, j: 1 }); if (i < 4) for (let a = -w + 5; a < w - 4; a += 9) { rect(cx + a + o, y - h - 2, 4, 3, L.trim); rect(cx + a + o + 1, y - h - 4, 2, 2, tone(L.trim, 0.2)); rect(cx + a + o + 3, y - h - 2, 1, 3, tone(L.trim, -0.3)); } y -= h - 1; });
    const d = X(8); crag([[d - 12, b], [d - 13, b - 18], [d - 7, b - 28], [d + 7, b - 28], [d + 13, b - 18], [d + 12, b]], L.roof, laid(b - 28, 4, 'slat'), { s: 4, j: 0.5 }); hatch(d, b - 7, 12, 14, L.cur, L.trim); ramp(d, b - 4, b + 2, 12); eye(X(-12) - 4, b - 20, 7, 8, L.trim); eye(X(-2) - 3, b - 43, 7, 8, L.trim); eye(X(4) - 3, b - 58, 6, 6, L.trim, v < 2); grown(cx - 21, b, 42, v + 21, L);
  }],
  // two baskets of kelp, one on the other, tied down
  basket: [54, 80, (cx, b, L, v) => {
    const c = [L.wall2, tone(L.wall2, -0.1), L.wall, tone(L.wall, 0.08)][v]; under(cx - 20, 40, b); crag([[cx - 19, b], [cx - 23, b - 14], [cx - 22, b - 28], [cx - 18, b - 34], [cx + 18, b - 34], [cx + 22, b - 28], [cx + 23, b - 14], [cx + 19, b]], c, (x, y, k) => weave(x, y, x > cx + 11 ? tone(k, -0.13) : k), { s: 4, j: 0.6 }); eave(cx - 23, b - 37, 46, L.trim); crag([[cx - 15, b - 36], [cx - 18, b - 46], [cx - 15, b - 54], [cx + 15, b - 54], [cx + 18, b - 46], [cx + 15, b - 36]], tone(c, 0.1), (x, y, k) => weave(x + 2, y, x > cx + 7 ? tone(k, -0.13) : k), { s: 4, j: 0.6 });
    roof(cx - 24, cx + 24, b - 51, 21, cx - 6, cx + 6, L.roof, 'thatch', 5); eave(cx - 25, b - 53, 50, tone(L.roof, 0.14)); quad(cx - 5, b - 76, 10, 5, L.trim, null, { rag: 0 }); hatch(cx - 7, b - 13, 11, 14, L.cur, L.trim); ladder(cx - 7, b - 10, b + 1, 12); eye(cx + 6, b - 26, 8, 9, L.trim); eye(cx - 11, b - 48, 7, 7, L.trim, v !== 0); eye(cx + 4, b - 48, 7, 7, L.trim);
    for (const s of [-1, 1]) { line(cx + s * 18, b - 57, cx + s * 25, b + 1, ROPE); quad(cx + s * 25 - 2, b - 3, 5, 5, '#273169', null, { rag: 0 }); } grown(cx - 19, b, 38, v + 30, L);
  }],
  // boulders held by a net, a garden on them, and a hut on the garden
  netrock: [68, 80, (cx, b, L, v) => {
    const c = [L.wall, L.wall2, tone(L.wall, -0.08), tone(L.wall2, 0.06)][v], s = v % 2 ? -1 : 1; under(cx - 27, 54, b); const hx = cx + s * 8; wall(hx - 13, b - 42, 26, 17, L.wall2, L, 'slat', 4); eye(hx - 9, b - 54, 7, 8, L.trim); eye(hx + 3, b - 54, 7, 8, L.trim, v !== 1); roof(hx - 18, hx + 18, b - 56, 18, hx - 7, hx + 7, L.roof, 'plate', 4, L);
    crag([[cx - 27, b], [cx - 30, b - 16], [cx - 25, b - 32], [cx - 15, b - 42], [cx + 15, b - 42], [cx + 25, b - 32], [cx + 30, b - 16], [cx + 27, b]], c, (x, y, k) => netted(x, y, x > cx + 14 ? tone(k, -0.13) : k), { s: 5, j: 1.6 }); crag([[cx - 26, b - 32], [cx - 17, b - 43], [cx + 17, b - 43], [cx + 26, b - 32]], L.weed, (x, y, k) => { const n = hash(x >> 1, y >> 1, 81); return n > 0.8 ? tone(k, 0.24) : n < 0.25 ? tone(k, -0.24) : k; }, { s: 3, j: 2 });
    for (let i = 0; i < 5; i++) tuft(cx - 25 + i * 9 + (s > 0 ? 0 : 4), b - 38 - (i % 3) * 2, 10 + (i * 5 + v) % 6, [L.weed, L.pop, tone(L.weed, 0.16)][(i + v) % 3], i + v * 7, 7); const d = cx - s * 9; hatch(d, b - 9, 11, 15, L.cur, L.trim); if (v < 2) ramp(d, b - 6, b + 2, 12); else ladder(d, b - 6, b + 1, 12); eye(cx + s * 11 - 4, b - 23, 8, 9, L.trim);
    for (const [i, j] of [[-30, -7], [25, -5], [-27, -27]]) { rect(cx + i, b + j, 6, 6, tone(L.cur, -0.6)); rect(cx + i + 1, b + j + 1, 4, 4, L.cur); rect(cx + i + 1, b + j + 1, 2, 2, tone(L.cur, 0.4)); } grown(cx - 26, b, 52, v + 40, L);
  }],
  // two thin towers, and a net between them
  twin: [70, 98, (cx, b, L, v) => {
    const s = v % 2 ? -1 : 1, one = (x, h, w, c, how, r) => { under(x, w, b); wall(x, b, w, h, c, L, how); eave(x - 3, b - h - 1, w + 6, L.trim); roof(x - 5, x + w + 5, b - h, 22, x + w / 2 - 3, x + w / 2 + 3, r, 'plate', 4, L); quad(x + w / 2 - 2, b - h - 26, 4, 6, L.trim, null, { rag: 0 }); };
    const a = s > 0 ? cx - 31 : cx + 9, c = s > 0 ? cx + 9 : cx - 31; one(a, 66, 22, L.wall, 'block', L.roof); one(c, 44, 22, L.wall2, v > 1 ? 'slat' : 'block', tone(L.roof, 0.1));
    for (let i = 0; i <= 18; i++) { const x = cx - 9 + i, y = b - 32 + Math.round(Math.sin(i / 18 * Math.PI) * 4); dot(x, y - 7, i % 3 ? ROPE : tone(ROPE, -0.4)); for (let j = 0; j < 3; j++) dot(x, y + j, i % 5 === 4 ? '#142037' : j ? '#273e6c' : '#304e87'); if (i % 5 === 1) rect(x, y - 6, 1, 6, tone(ROPE, -0.3)); }
    eye(a + 7, b - 60, 8, 9, L.trim); eye(a + 7, b - 44, 8, 9, L.trim, v !== 3); hatch(a + 11, b - 14, 11, 14, L.cur, L.trim); ladder(a + 11, b - 11, b + 1, 12); eye(c + 7, b - 38, 8, 9, L.trim, v !== 0); eye(c + 7, b - 20, 8, 9, L.trim); if (v < 2) bunch(c + 3, b - 7, 3, v); grown(c, b, 22, v + 50, L); grown(a, b, 8, v + 55, L);
  }],
  // under the back of a crab that no longer needs it
  crab: [78, 90, (cx, b, L, v) => {
    const c = [L.roof, tone(L.roof, 0.12), L.wall, tone(L.roof, 0.06)][v], u0 = b - 40; under(cx - 25, 50, b); wall(cx - 25, b, 50, 38, L.wall2, L); for (const x of [-26, 22]) quad(cx + x, b - 38, 4, 38, L.trim, ringed); rect(cx - 22, b - 19, 44, 2, L.trim); hatch(cx + (v % 2 ? 9 : -9), b - 4, 11, 13, L.cur, L.trim); ramp(cx + (v % 2 ? 9 : -9), b - 1, b + 2, 11); eye(cx + (v % 2 ? -13 : 5), b - 14, 8, 8, L.trim, v !== 1); for (const x of [-18, -4, 10]) eye(cx + x, b - 34, 8, 9, L.trim, x !== -4 || v < 2);
    for (const s of [-1, 1]) { for (const [i, j] of [[29, 2], [31, 10], [27, 18]]) quad(cx + s * i - 4 + s * 2, u0 - j - 4, 8, 5, tone(c, 0.1), null, { rag: 0 }); // spines, then a claw laid over the corner post
      quad(cx + s * 30 - 3, b - 38, 6, 13, tone(c, -0.08), laid(b - 38, 4, 'slat'), { rag: 0 }); crag([[cx + s * 30 - 5, b - 12], [cx + s * 30 - 7, b - 20], [cx + s * 30 - 4, b - 27], [cx + s * 30 + 4, b - 27], [cx + s * 30 + 7, b - 20], [cx + s * 30 + 5, b - 12]], tone(c, 0.1), null, { s: 3, j: 0 }); rect(cx + s * 30 - 1, b - 16, 2, 5, tone(c, -0.66)); }
    for (const s of [-1, 1]) { quad(cx + s * 8 - 2, u0 - 38, 4, 10, tone(c, 0.06), ringed, { rag: 0 }); eye(cx + s * 8 - 3, u0 - 44, 6, 6, tone(c, 0.3), v !== 2 || s > 0); }
    crag([[cx - 31, u0 + 4], [cx - 33, u0 - 8], [cx - 28, u0 - 20], [cx - 17, u0 - 30], [cx + 17, u0 - 30], [cx + 28, u0 - 20], [cx + 33, u0 - 8], [cx + 31, u0 + 4]], c, (x, y, k) => { const q = Math.abs(x - cx), n = fbm(x + 30, y, 9, 3 + v), z = x > cx + 15 ? tone(k, -0.13) : k; return y > u0 ? tone(z, -0.26) : Math.abs(q - 10 + (u0 - y) * 0.12) < 1 && y < u0 - 2 ? tone(z, -0.34) : Math.abs(q - 22) < 1 && y > u0 - 18 ? tone(z, -0.28) : n > 0.62 ? tone(z, 0.14) : n < 0.36 ? tone(z, -0.1) : (x >> 1) % 7 === 2 && (y >> 1) % 6 === 1 ? tone(z, 0.32) : z; }, { s: 5, j: 1 });
    eave(cx - 32, u0 + 1, 64, tone(c, -0.1)); grown(cx - 25, b, 50, v + 60, L);
  }],
  // a clam, propped open and moved into, with a room on top
  clam: [70, 76, (cx, b, L, v) => {
    const c = [L.wall2, L.wall, tone(L.wall, 0.12), tone(L.wall2, 0.1)][v], fl = (x, y, k) => { const u = Math.round((x - cx) / (0.7 + Math.abs(y - b + 26) * 0.012)) + 400, z = x > cx + 15 ? tone(k, -0.13) : k; return u % 9 === 0 ? tone(z, -0.28) : u % 9 === 1 ? tone(z, 0.16) : (y + (flo(u / 9) % 3) * 3) % 10 === 0 ? tone(z, -0.12) : z; }, s = v % 2 ? -1 : 1;
    under(cx - 26, 52, b); rect(cx - 25, b - 35, 50, 22, '#121139'); rect(cx - 21, b - 31, 42, 14, '#174470'); rect(cx - 18, b - 27, 37, 10, GLOW); rect(cx - 13, b - 23, 29, 6, '#3690e4'); for (const x of [-18, 14]) quad(cx + x, b - 34, 4, 19, L.trim, ringed);
    wall(cx + s * 5 - 12, b - 52, 24, 13, L.wall, L, 'slat', 4); eye(cx + s * 5 - 8, b - 62, 6, 7, L.trim); eye(cx + s * 5 + 3, b - 62, 6, 7, L.trim, v !== 2); roof(cx + s * 5 - 16, cx + s * 5 + 16, b - 62, 11, cx + s * 5 - 6, cx + s * 5 + 6, L.roof, 'plate', 4, L);
    crag([[cx - 31, b - 15], [cx + 31, b - 15], [cx + 28, b - 5], [cx + 17, b], [cx - 17, b], [cx - 28, b - 5]], c, fl, { s: 3, j: 0.8 }); for (let x = -28; x < 27; x += 9) { rect(cx + x, b - 19, 5, 4, c); rect(cx + x, b - 19, 5, 1, tone(c, 0.3)); rect(cx + x + 4, b - 18, 1, 3, tone(c, -0.4)); }
    crag([[cx - 33, b - 33], [cx - 29, b - 45], [cx - 18, b - 54], [cx + 18, b - 54], [cx + 29, b - 45], [cx + 33, b - 33]], tone(c, 0.05), fl, { s: 4, j: 1 }); for (let x = -32; x < 30; x += 9) { rect(cx + x, b - 33, 6, 4, tone(c, -0.1)); rect(cx + x, b - 29, 6, 1, tone(c, -0.6)); } hatch(cx - 1, b - 11, 11, 14, L.cur, L.trim); ladder(cx - 1, b - 8, b + 1, 12); grown(cx - 23, b, 46, v + 70, L);
  }],
  // a narrow house in front of its own sea fan
  fan: [70, 92, (cx, b, L, v) => {
    const c = v % 2 ? tone(L.pop, -0.14) : L.pop; for (const a of [-1.28, -0.86, -0.46, -0.1, 0.28, 0.66, 1.08]) { const e = [cx + Math.sin(a) * 35, b - 42 - Math.cos(a) * 46], m = [cx + Math.sin(a) * 16, b - 40 - Math.cos(a) * 22]; bar([[cx, b - 36, 3], [m[0], m[1], 2], [e[0], e[1], 1.2]], c, (x, y, k) => (hash(x, y, 82) > 0.8 ? tone(k, 0.3) : hash(x, y, 83) < 0.15 ? tone(k, -0.25) : k)); for (const k of [0.5, 0.66, 0.82, 0.96]) for (const s of [-1, 1]) { const px = cx + (e[0] - cx) * k, py = b - 36 + (e[1] - b + 36) * k; line(px, py, px + Math.sin(a + s * 0.8) * 7, py - Math.cos(a + s * 0.8) * 7, tone(c, s > 0 ? -0.2 : 0.14)); dot(px + Math.sin(a + s * 0.8) * 7, py - Math.cos(a + s * 0.8) * 7, tone(c, 0.5)); } }
    under(cx - 18, 36, b); wall(cx - 18, b, 36, 48, L.wall, L, v % 2 ? 'slat' : 'block'); rect(cx - 16, b - 27, 32, 2, L.trim); roof(cx - 24, cx + 24, b - 46, 17, cx - 11, cx + 11, L.roof, 'plate', 4, L); eave(cx - 25, b - 48, 50, tone(L.roof, 0.14)); quad(cx - 11, b - 65, 22, 3, tone(L.roof, 0.26), null, { rag: 0 });
    hatch(cx - 6, b - 13, 11, 12, L.cur, L.trim); ladder(cx - 6, b - 10, b + 1, 12); eye(cx + 5, b - 21, 7, 9, L.trim); eye(cx - 12, b - 42, 8, 9, L.trim); eye(cx + 3, b - 42, 8, 9, L.trim, v !== 2); grown(cx - 18, b, 36, v + 80, L);
  }],
  // ---- the public buildings, one of each
  market: [120, 92, (cx, b) => {
    const c = '#2850b4'; under(cx - 48, 96, b); quad(cx - 46, b - 44, 92, 38, '#173347', laid(b - 44, 5), { rag: 0 }); rect(cx - 45, b - 18, 90, 12, '#0d2734'); for (let i = 0; i < 4; i++) bunch(cx - 36 + i * 20, b - 36, 3 + (i % 2) * 3, i);
    for (const [x, d] of [[-43, '#2a4a9c'], [-14, '#34348e'], [15, '#245a94']]) { quad(cx + x, b - 15, 28, 15, d, laid(b - 15, 4, 'slat'), { rag: 0 }); eave(cx + x - 2, b - 18, 32, '#3f71d0'); for (let i = 0; i < 6; i++) { const g = [CORAL, GLOW, '#f0c060', '#2e70da', '#2b74a8', '#372db0'][(i * 5 + x + 60) % 6]; rect(cx + x + 1 + i * 5, b - 21 - (i % 2), 4, 3 + (i % 2), g); rect(cx + x + 1 + i * 5, b - 21 - (i % 2), 2, 1, tone(g, 0.5)); } }
    for (const x of [-51, -18, 13, 46]) quad(cx + x, b - 44, 5, 45, BONE, ringed);
    crag([[cx - 57, b - 38], [cx - 52, b - 56], [cx - 38, b - 72], [cx - 16, b - 80], [cx + 16, b - 80], [cx + 38, b - 72], [cx + 52, b - 56], [cx + 57, b - 38]], c, (x, y, k) => { const u = (x - cx) / Math.max(0.3, (y - b + 96) / 58) + 400, m = flo(u) % 11, r = flo((y - b + 80) / 7) % 2 ? tone(k, 0.07) : k, z = x > cx + 24 ? tone(r, -0.13) : r; return m === 0 ? tone(k, -0.42) : m === 1 ? '#3971dc' : m === 2 ? tone(z, 0.2) : m > 8 ? tone(z, -0.16) : (y - b + 80) % 7 === 6 ? tone(z, -0.2) : z; }, { s: 5, j: 0.5 });
    for (let x = -56; x < 54; x += 11) { rect(cx + x, b - 38, 9, 3, c); rect(cx + x + 1, b - 35, 7, 2, tone(c, -0.14)); rect(cx + x + 1, b - 33, 7, 1, tone(c, -0.66)); rect(cx + x, b - 38, 2, 3, '#3971dc'); } crag([[cx - 15, b - 79], [cx - 8, b - 89], [cx + 8, b - 89], [cx + 15, b - 79]], '#255bbb', laid(b - 89, 4, 'plate'), { s: 4 }); for (const s of [-1, 1]) shells(cx + s * 45, b - 31, cx + s * 18, b - 31, 5);
  }],
  school: [112, 88, (cx, b) => {
    const L = DISTRICT[1]; under(cx - 49, 98, b); wall(cx - 49, b, 98, 38, '#3458b8', L); for (const [x, w, h, y] of [[-43, 8, 9, 30], [-30, 6, 12, 31], [-18, 9, 7, 28], [13, 6, 10, 30], [25, 9, 8, 29], [38, 6, 13, 32]]) eye(cx + x, b - y, w, h, L.trim, x !== -30); hatch(cx, b - 8, 14, 18, '#1f4871', L.trim); ramp(cx, b - 5, b + 2, 16);
    roof(cx - 57, cx + 57, b - 36, 24, cx - 44, cx + 44, '#1d3f6f', 'plate', 5, L); eave(cx - 58, b - 38, 116, '#29508a'); quad(cx - 44, b - 62, 88, 3, '#2b579b', null, { rag: 0 }); wall(cx - 11, b - 58, 22, 18, '#2b57a3', L); rect(cx - 6, b - 72, 12, 13, '#0d2736'); rect(cx - 5, b - 63, 10, 2, '#e8b860'); rect(cx - 4, b - 67, 8, 4, '#9cd6ff'); rect(cx - 3, b - 70, 6, 3, '#9cd6ff'); rect(cx + 2, b - 69, 2, 6, '#204791'); rect(cx - 1, b - 61, 2, 2, INK); roof(cx - 17, cx + 17, b - 74, 12, cx - 5, cx + 5, '#1d3f6f', 'plate', 4); quad(cx - 2, b - 91, 4, 6, L.trim, null, { rag: 0 });
    for (let i = 0; i < 9; i++) { const k = [L.pop, '#f0c060', GLOW][i % 3]; if (Math.abs(i * 10 - 42) < 14) continue; rect(cx - 45 + i * 10, b - 13 - (i * 7) % 4, 4, 4, k); rect(cx - 45 + i * 10, b - 13 - (i * 7) % 4, 2, 1, tone(k, 0.4)); } grown(cx - 48, b, 96, 91, L);
  }],
  loom: [92, 100, (cx, b) => {
    const L = DISTRICT[0]; under(cx - 40, 80, b); wall(cx - 33, b, 66, 44, '#304f82', L, 'slat'); roof(cx - 41, cx + 41, b - 42, 22, cx - 24, cx + 24, L.roof, 'thatch', 5); hatch(cx - 20, b - 11, 11, 15, '#7a62e0', L.trim); ladder(cx - 20, b - 8, b + 1, 12); eye(cx + 21, b - 20, 8, 9, L.trim);
    for (const s of [-1, 1]) for (let j = 0; j < 90; j += 6) quad(cx + s * (39 - (j > 60 ? (j - 60) * 0.2 : 0)) - 3, b - j - 6, 6, 6, tone(BONE, hash(j, s, 84) * 0.12 - 0.06), null, { rag: 0 }); eave(cx - 42, b - 92, 84, '#2a4578', 5);
    for (const [i, w, h, c] of [[-31, 12, 56, '#7a62e0'], [-17, 10, 40, '#5aa0f0'], [-5, 15, 66, '#1e4366'], [12, 9, 46, '#2c67c6'], [23, 11, 58, '#2f296e']]) { quad(cx + i, b - 87, w, h, c, (x, y, k) => { const r = flo((y - b + 187) / 5), m = (y - b + 187) % 5, d = (x - cx - i + r * 2) % 6; return m === 4 ? tone(k, -0.26) : r % 3 === 0 && (d === 1 || d === 2) ? tone(k, 0.4) : r % 3 === 1 ? tone(k, 0.08) : k; }, { rag: 0 }); for (let q = 0; q < w; q += 3) rect(cx + i + q, b - 86 + h, 2, 3 + (q % 2), tone(c, -0.24)); } grown(cx - 36, b, 72, 95, L);
  }],
  healer: [78, 92, (cx, b) => {
    const L = DISTRICT[2]; under(cx - 26, 52, b); for (let i = 0; i < 13; i++) { const a = -1.32 + i * 0.22, r = 30 + (i % 2) * 9; bar([[cx + Math.sin(a) * 14, b - 46 - Math.cos(a) * 12, 2.2], [cx + Math.sin(a) * r, b - 46 - Math.cos(a) * r, 1]], i % 2 ? '#2a2976' : '#34318a', (x, y, k) => (flo((x + y) / 4) % 3 === 0 ? tone(k, -0.18) : k)); } wall(cx - 26, b, 52, 44, '#3968ba', L);
    crag([[cx - 33, b - 40], [cx - 31, b - 50], [cx - 22, b - 62], [cx - 12, b - 68], [cx + 12, b - 68], [cx + 22, b - 62], [cx + 31, b - 50], [cx + 33, b - 40]], '#1f2060', (x, y, k) => { const r = flo((y - b + 68) / 5), m = (y - b + 68) % 5, u = (x + r * 4 + 300) % 9, z = x > cx + 14 ? tone(k, -0.13) : k; return m === 4 ? tone(z, -0.3) : u === 2 && m < 2 ? '#3d39c4' : z; }, { s: 5, j: 1.2 }); eave(cx - 34, b - 42, 68, '#2a2976'); hatch(cx, b - 9, 12, 16, '#245481', L.trim); ramp(cx, b - 6, b + 2, 13); eye(cx - 20, b - 32, 8, 9, L.trim); eye(cx + 12, b - 32, 8, 9, L.trim); eye(cx - 20, b - 15, 7, 7, L.trim, false); eye(cx + 13, b - 15, 7, 7, L.trim);
    for (const s of [-1, 1]) { const x = cx + s * 30; line(x, b - 38, x, b - 29, ROPE); rect(x - 4, b - 27, 9, 6, '#112841'); rect(x - 2, b - 29, 5, 2, '#112841'); rect(x - 3, b - 27, 7, 5, '#2384e1'); rect(x - 1, b - 28, 3, 2, LIT); for (const k of [-3, -1, 1, 3]) rect(x + k, b - 21, 1, 4 + (k & 2), '#23609b'); }
  }],
  // the Hall of Names: a stepped front, and a small lamp in the wall for everyone alive
  hall: [140, 122, (cx, b) => {
    const L = DISTRICT[4], c = '#283776', T = '#406cbd'; under(cx - 62, 124, b); wall(cx - 62, b, 124, 42, c, L); eave(cx - 66, b - 45, 132, T); quad(cx - 60, b - 52, 120, 8, tone(T, -0.12), laid(b - 52, 4, 'plate'), { rag: 0 }); wall(cx - 44, b - 48, 88, 23, tone(c, 0.06), L); eave(cx - 48, b - 74, 96, T); quad(cx - 42, b - 80, 84, 7, tone(T, -0.12), laid(b - 80, 4, 'plate'), { rag: 0 }); wall(cx - 25, b - 76, 50, 15, tone(c, 0.12), L); eave(cx - 29, b - 94, 58, T);
    const lamps = (n, r0, x0, y0, s) => { for (let r = 0; r < r0; r++) for (let i = 0; i < n; i++) { const x = x0 + i * 8, y = y0 + r * 10; if (y > b - 44 && Math.abs(x + 2 - cx) < 20) continue; rect(x - 1, y - 2, 6, 8, tone(c, -0.62)); rect(x - 1, y + 6, 6, 1, T); const on = hash(i, r, s) > 0.12; rect(x + 1, y + 1, 2, 4, on ? GLOW : '#16294b'); if (on) { rect(x, y + 2, 4, 2, GLOW); rect(x + 1, y + 1, 2, 2, LIT); } } }; lamps(15, 3, cx - 58, b - 36, 12); lamps(10, 1, cx - 39, b - 64, 13);
    for (const x of [-64, -23, 17, 58]) quad(cx + x, b - 45, 6, 45, BONE, ringed); hatch(cx, b - 9, 18, 24, '#7a62e0', L.trim); ramp(cx, b - 6, b + 2, 24); let y = b - 95; [[15, 12], [11, 9], [7, 7], [3, 5]].forEach(([w, h], i) => { quad(cx - w + i, y - h, w * 2, h, i % 2 ? '#5048b8' : '#6c78e0', (a, q, k) => ((a + q * 2 + 400) % 11 === 0 ? tone(k, -0.26) : a > cx + w * 0.5 ? tone(k, -0.13) : k), { rag: 0 }); rect(cx - w + i + 1, y - h, w * 2 - 2, 1, '#457dda'); y -= h; }); shells(cx - 58, b - 41, cx - 25, b - 42, 4); shells(cx + 25, b - 42, cx + 58, b - 41, 4); grown(cx - 60, b, 40, 90, L); grown(cx + 24, b, 36, 97, L);
  }],
  // the net loft, on its legs, with everything it makes hung out
  loft: [96, 110, (cx, b) => {
    const L = DISTRICT[3]; under(cx - 33, 66, b); for (const x of [-33, -11, 9, 29]) quad(cx + x, b - 40, 5, 40, L.trim, ringed); for (const s of [-1, 1]) line(cx + s * 28, b - 6, cx + s * 10, b - 34, '#213659', 3); eave(cx - 42, b - 46, 84, '#384697', 6); wall(cx - 33, b - 46, 66, 30, L.wall, L, 'slat', 5); hatch(cx - 14, b - 49, 12, 17, L.cur, L.trim); eye(cx + 4, b - 66, 9, 10, L.trim); eye(cx + 19, b - 66, 8, 10, L.trim);
    roof(cx - 42, cx + 42, b - 74, 27, cx - 26, cx + 26, L.roof, 'plate', 5, L); eave(cx - 43, b - 76, 86, tone(L.roof, 0.14)); quad(cx - 26, b - 104, 52, 4, tone(L.roof, 0.26), null, { rag: 0 }); ladder(cx - 14, b - 40, b + 1, 13);
    for (const [x, w, h] of [[2, 25, 30], [27, 16, 22], [-43, 14, 26]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = Math.round(Math.sin(i / w * Math.PI) * 5); if (j > h - 6 + q) continue; if ((i + j) % 6 === 0 || (i - j + 60) % 6 === 0) dot(cx + x + i, b - 40 + j, (i + j) % 6 === 0 && (i - j + 60) % 6 === 0 ? tone(ROPE, 0.4) : tone(ROPE, x === 2 ? 0 : -0.2)); }
    for (const [i, j, c] of [[4, -13, L.pop], [14, -9, '#4774bb'], [23, -14, L.pop], [31, -21, GLOW], [-38, -18, L.pop]]) { rect(cx + i - 1, b + j - 1, 6, 6, INK); rect(cx + i, b + j, 4, 4, c); rect(cx + i, b + j, 2, 1, tone(c, 0.4)); }
  }],
  // the lamp house: the tallest thing in Lull, and every light in it cold
  lamp: [64, 130, (cx, b) => {
    const L = DISTRICT[4]; under(cx - 23, 46, b); crag([[cx - 24, b], [cx - 21, b - 42], [cx + 21, b - 42], [cx + 24, b]], L.wall, laid(b - 42, 5, 'block', { xr: cx + 10, weed: L.weed }), { s: 5, j: 0.4 }); eave(cx - 26, b - 46, 52, L.trim, 4); crag([[cx - 18, b - 46], [cx - 15, b - 80], [cx + 15, b - 80], [cx + 18, b - 46]], L.wall2, laid(b - 80, 5, 'block', { xr: cx + 7, weed: L.weed }), { s: 5, j: 0.4 }); eave(cx - 21, b - 84, 42, L.trim, 4); quad(cx - 13, b - 105, 26, 21, '#0d2736', null, { rag: 0 });
    for (let i = 0; i < 9; i++) { const x = cx - 11 + (i % 3) * 8, y = b - 103 + flo(i / 3) * 6; rect(x, y, 6, 4, GLOW); rect(x, y, 4, 2, LIT); rect(x + 1, y + 4, 1, 2, '#23609b'); rect(x + 4, y + 4, 1, 1, '#23609b'); } for (const x of [-14, -5, 3, 12]) quad(cx + x, b - 106, 2, 22, L.trim, null, { rag: 0 }); roof(cx - 21, cx + 21, b - 104, 17, cx - 7, cx + 7, L.roof, 'plate', 4); eave(cx - 22, b - 106, 44, tone(L.roof, 0.2)); quad(cx - 3, b - 128, 6, 8, L.trim, null, { rag: 0 });
    hatch(cx, b - 9, 12, 18, '#5aa0f0', L.trim); ramp(cx, b - 6, b + 2, 13); eye(cx - 19, b - 34, 7, 9, L.trim); eye(cx + 12, b - 34, 7, 9, L.trim); eye(cx - 5, b - 72, 9, 10, L.trim); bunch(cx - 10, b - 56, 3, 2); bunch(cx + 2, b - 57, 3, 5); grown(cx - 22, b, 44, 99, L);
  }],
};
export const KINDS = Object.keys(HOUSE);
/** The picture of a building: its kind, its district 0 to 4 and which of four it is. The ground line is 8 dots above the bottom edge. */
export function house(kind, d = 1, v = 0) { const [w, h, f] = HOUSE[kind]; return picture(`fathom:${kind}${d}${v}`, w + 8, h + 10, () => { const was = rough(0), k = v === 1 ? 0.06 : v === 3 ? -0.07 : 0, L = k ? { ...DISTRICT[d], wall: tone(DISTRICT[d].wall, k), wall2: tone(DISTRICT[d].wall2, -k), roof: tone(DISTRICT[d].roof, k) } : DISTRICT[d]; f((w >> 1) + 4, h + 2, L, v); rough(was); }); }
export { branch, ringed, netted, weave, pot };
