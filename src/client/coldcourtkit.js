// Coldcourt's own box of tricks, on top of dots.js: walls and roofs built course by course, outlines that go in big
// uneven steps, snow that lies on things, icicles, lit windows, and squares of ground that are painted a little ahead
// of you. Drawing only.

import { D, tone, mix, hash, noise, fbm, grid, on, at, canvasOf, dot, get, rect, line, under, strip, pane, picture, stamp, rnd, segd, rough as ragged } from './dots.js';

// ---- shapes: the very same as in dots.js, dot for dot, but each place is asked only once whether it is inside, which
// ---- makes the huge things in this castle (a bed like a hill) four times quicker to paint
let RAG = 0, bits = new Uint8Array(1 << 16);
const rough = k => { RAG = k; return ragged(k); };
function part(inside, box, col, tex, o = {}) {
  const x0 = Math.floor(box[0]), y0 = Math.floor(box[1]), x1 = Math.ceil(box[2]), y1 = Math.ceil(box[3]), rg = Math.min(box[2] - box[0], box[3] - box[1]) < 7 ? 0 : o.rag ?? RAG, sd = (box[0] * 7 + box[1] * 13) | 0, off = (k, n) => { const h = hash(k, n, sd); return h < rg / 2 ? 1 : h > 1 - rg / 2 ? -1 : 0; }, li = o.light ?? 0.3, sh = o.shade ?? 0.3, ed = o.edge ?? tone(col, -0.66);
  const X = x0 - 2, Y = y0 - 3, w = x1 - x0 + 9, h = y1 - y0 + 10, sx = rg ? Array.from({ length: h }, (_, j) => off((Y + j) >> 1, 1)) : null; if (bits.length < w * h) bits = new Uint8Array(w * h * 2); const b = bits;
  for (let i = 0; i < w; i++) { const sy = rg ? off((X + i) >> 1, 2) : 0; for (let j = 0; j < h; j++) b[j * w + i] = inside(X + i + 0.5 + (rg ? sx[j] : 0), Y + j + 0.5 + sy) ? 1 : 0; }
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1, q = (y - Y) * w + x0 - 1 - X; x <= x1 + 1; x++, q++) {
    if (b[q]) { let c = tex ? tex(x, y, col) : col; if (!b[q - 1 - 2 * w] || !b[q - 1]) c = tone(c, li); else if (!b[q + 1 + 2 * w] || !b[q + 1]) c = tone(c, -sh); else if (!b[q + 4 + 4 * w]) c = tone(c, -sh / 2.2); dot(x, y, c); } else if (!o.bare && (b[q - 1] || b[q + 1] || b[q - w] || b[q + w])) dot(x, y, ed);
  }
}
const within = (pts, x, y) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], c = pts[j]; if (a[1] > y !== c[1] > y && x < (c[0] - a[0]) * (y - a[1]) / (c[1] - a[1]) + a[0]) n = !n; } return n; };
const poly = (pts, col, tex, o) => part((x, y) => within(pts, x, y), [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))], col, tex, o);
const quad = (x, y, w, h, col, tex, o) => part((a, b) => a > x && a < x + w && b > y && b < y + h, [x, y, x + w, y + h], col, tex, o);
const lump = (cx, cy, rx, ry, col, tex, o = {}) => { const ph = o.ph ?? rnd() * 6, n = o.n ?? 3.1, k0 = o.k ?? 0.1; part((x, y) => { const u = Math.abs(x - cx) / rx, v = Math.abs(y - cy) / ry, a = Math.atan2(y - cy, x - cx), k = 1 + k0 * Math.sin(a * 5 + ph) + k0 * 0.7 * Math.sin(a * 3 + ph * 2); return u ** n + v ** n <= k; }, [cx - rx * 1.2, cy - ry * 1.2, cx + rx * 1.2, cy + ry * 1.2], col, tex, o); };
const bar = (pts, col, tex, o) => part((x, y) => { for (let i = 1; i < pts.length; i++) { const [d, t] = segd(x, y, pts[i - 1], pts[i]); if (d <= pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t) return true; } return false; }, [Math.min(...pts.map(p => p[0] - p[2])), Math.min(...pts.map(p => p[1] - p[2])), Math.max(...pts.map(p => p[0] + p[2])), Math.max(...pts.map(p => p[1] + p[2]))], col, tex, o);

export const SNOW = '#a6b9e2', SNOWLIT = '#dfeafb', FROST = '#c9d9f4', ICE = '#7fb2dc', BLOCK = '#7488c8', SLATE = '#4c4790', VIOLET = '#5b4c9a', DEEP = '#2c2458', RED = '#c23a48', AMBER = '#f0a046', GOLD = '#e0a838', BRASS = '#c88a3c', WOOD = '#8a5a48', DARK = '#4c3048', BONE = '#e8e0d8', INK = '#1a1030';

// ---- materials: rows you can count, each a little different
const m = (a, n) => ((a % n) + n) % n;
/** Courses of block. h: how tall, l: about how long, k: how different, frost: how much rime lies along them. */
export const course = ({ h = 6, l = 13, k = 0.07, s = 1, frost = 0, joint = 0.24 } = {}) => (x, y, c) => {
  const r = Math.floor(y / h), v = m(y, h), len = l - 3 + Math.floor(hash(r, 1, s) * 7), off = Math.floor(hash(r, 2, s) * len), q = Math.floor((x + off) / len), a = m(x + off, len), u = hash(q, r, s + 4), t = (Math.floor(hash(r, 3, s) * 3) - 1) * k + (u < 0.2 ? k : u > 0.84 ? -k : 0);
  if (v === h - 1 || a === 0) return tone(c, t - joint);
  if (frost && v < 2 + (hash(x >> 2, r, s + 9) < 0.4 ? 1 : 0) && fbm(x, r * 7, 15, s + 11) > 1 - frost) return v ? mix(c, FROST, 0.6) : FROST;
  return v === 0 ? tone(c, t + 0.1) : tone(c, t);
};
/** Long boards or tiles in rows, no upright joints to speak of. */
export const rows = ({ h = 5, k = 0.09, s = 1, l = 17 } = {}) => (x, y, c) => { const r = Math.floor(y / h), v = m(y, h), t = (Math.floor(hash(r, 3, s) * 3) - 1) * k, len = l + Math.floor(hash(r, 4, s) * 9), a = m(x + Math.floor(hash(r, 5, s) * len), len); return v === h - 1 ? tone(c, t - 0.3) : a === 0 ? tone(c, t - 0.24) : v === 0 ? tone(c, t + 0.12) : tone(c, t); };
/** Roof tiles: rows, half a tile over each time, one row lighter, one darker; snow left lying in some of them. */
export const tiles = ({ h = 5, w = 8, s = 1, snow = 0 } = {}) => (x, y, c) => {
  const r = Math.floor(y / h), v = m(y, h), a = m(x + (r % 2) * (w >> 1), w), t = (Math.floor(hash(r, 6, s) * 3) - 1) * 0.08;
  if (snow && fbm(Math.floor((x + (r % 2) * (w >> 1)) / w) * w, r * h, 26, s + 5) > 1 - snow) return v === h - 1 && a > 0 && a < w - 1 ? tone(SNOW, -0.16) : v === 0 ? SNOWLIT : FROST;
  return v === h - 1 && a > 0 && a < w - 1 ? tone(c, t - 0.36) : v === h - 2 && (a === 0 || a === w - 1) ? tone(c, t - 0.36) : v === 0 ? tone(c, t + 0.16) : tone(c, t);
};
export const knit = (x, y, c) => { const v = m(y, 4), a = m(x + (Math.floor(y / 4) % 2) * 2, 4); return v === 3 ? tone(c, -0.28) : (a === 0 && v < 2) || (a === 3 && v === 2) ? tone(c, -0.18) : v === 0 && a === 1 ? tone(c, 0.2) : c; };
export const grain = (x, y, c) => { const r = hash(x, y, 7); return r < 0.13 ? tone(c, 0.26) : r > 0.84 ? tone(c, -0.26) : fbm(x, y, 7, 8) > 0.56 ? tone(c, 0.1) : c; };
export const steel = (x, y, c) => (m(y, 9) === 8 ? tone(c, -0.3) : m(y, 9) === 0 ? tone(c, 0.24) : m(x * 3 + y, 23) === 0 ? tone(c, 0.16) : c);
export const quilt = (cols) => (x, y) => { const a = Math.floor(x / 9), b = Math.floor(y / 8), c = cols[Math.floor(hash(a, b, 3) * cols.length)]; return m(x, 9) === 0 || m(y, 8) === 0 ? tone(c, -0.3) : (m(x, 9) + m(y, 8)) % 5 === 0 ? tone(c, 0.12) : c; };

// ---- shapes: silhouettes cut in courses, so that every slope is a stair
/** A stack of rows h dots tall, from half width w0 at the top to w1 at the bottom (p bends the slope), each a little off. */
export function tier(cx, y0, y1, w0, w1, { h = 4, q = 2, p = 1, s = 0, j = 1 } = {}) {
  const n = Math.max(1, Math.ceil((y1 - y0) / h)), W = Array.from({ length: n }, (_, i) => Math.max(1, Math.round((w0 + (w1 - w0) * ((i + 0.5) / n) ** p + (hash(i, s, 5) - 0.5) * 2 * j) / q) * q));
  const big = Math.max(...W); return [(x, y) => { const i = Math.floor((y - y0) / h); return i >= 0 && i < n && y < y1 && Math.abs(x - cx) <= W[i]; }, [cx - big, y0, cx + big, y1], W];
}
export const stack = (cx, y0, y1, w0, w1, col, tex, o = {}) => { const [f, b, W] = tier(cx, y0, y1, w0, w1, o); part(f, b, col, tex, { rag: 0, ...o }); return W; };
/** Snow lying on whatever is painted already: the top k dots under each open edge, from x0 to x1, above y1. */
export function snowOn(x0, x1, y0, y1, k = 3, s = 1) {
  for (let x = x0; x <= x1; x++) { let y = y0; while (y < y1 && !get(x, y)) y++; if (y >= y1) continue; const n = k + (hash(x >> 1, s, 41) < 0.35 ? 1 : 0) - (hash(x >> 2, s, 42) < 0.3 ? 1 : 0); dot(x, y, tone(SNOW, -0.5)); for (let j = 1; j <= n; j++) if (get(x, y + j)) dot(x, y + j, j === 1 ? SNOWLIT : j === n ? tone(SNOW, -0.14) : FROST); }
}
/** Icicles along an edge. */
export function icicles(x0, x1, y, s = 1, big = 5) { for (let x = Math.round(x0); x < x1; x++) { const k = hash(x >> 1, s, 43); if (k < 0.45) continue; const n = Math.floor((k - 0.45) / 0.55 * big) + 1 - (x % 2 ? 1 : 0); for (let j = 0; j < n; j++) dot(x, y + j, j === 0 ? '#ffffff' : j < n - 1 ? '#bfe0f6' : '#8ab4e4'); } }
/** A small warm window with a sill of snow. */
export function win(x, y, w, h, lit = true) { x = Math.round(x); y = Math.round(y); rect(x - 1, y - 1, w + 2, h + 2, '#33204a'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, (w > 4 && i === w >> 1) || (h > 5 && j === h >> 1) ? '#5a3040' : lit ? (j < h / 2 ? '#ffd888' : '#f0a046') : j < h / 2 ? '#4a4684' : '#332c62'); if (lit) dot(x, y, '#fff4c8'); rect(x - 2, y + h + 1, w + 4, 1, SNOWLIT); rect(x - 1, y + h + 2, w + 2, 1, tone(SNOW, -0.45)); }
/** A door for somebody eight dots tall. */
export function door(x, b, w = 6, h = 9, col = RED) { x = Math.round(x); quad(x - 1, b - h - 1, w + 2, h + 1, '#5a3040'); rect(x, b - h, w, h, col); for (let i = 0; i < w; i += 2) rect(x + i, b - h, 1, h, tone(col, i ? -0.16 : 0.2)); dot(x + w - 2, b - (h >> 1), '#ffe08a'); rect(x - 2, b - 1, w + 4, 1, SNOWLIT); rect(x - 1, b - h - 2, w + 2, 1, SNOWLIT); }
export const smoke = (x, y, s) => { for (const [i, j, r] of [[0, 0, 2], [2, -5, 3], [6, -10, 3]]) { rect(x + i - r, y + j - r + 1, r * 2, r * 2 - 1, '#b0b4dc'); rect(x + i - r + 1, y + j - r, r * 2 - 1, r, '#d4dcf4'); } };
export const chimney = (x, y, h = 9, w = 6) => { quad(x, y - h, w, h + 3, '#6a5690', course({ h: 3, l: 6 })); rect(x - 1, y - h - 2, w + 2, 2, SNOWLIT); rect(x - 1, y - h, w + 2, 1, tone('#6a5690', -0.5)); };

// ---- ground in squares, painted ahead of you: a bit every frame, all at once only when you arrive somewhere new
export const BUDGET = { left: 0, all: true };
const now = () => performance.now();
export function sheet(colour, { n = 32, keep = 900, soft = false } = {}) {
  const kept = new Map();
  const make = (i, j) => { const g = grid(n, n); let any = false; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = colour(i * n + x, j * n + y); if (v) { g.a[y * n + x] = v; any = true; } } return any ? canvasOf(g) : 'none'; };
  const have = (i, j) => { const k = i * 100003 + j; let c = kept.get(k); if (c) { kept.delete(k); kept.set(k, c); return c; } const t = now(); c = make(i, j); BUDGET.left -= now() - t; BUDGET.log?.('ground', now() - t); kept.set(k, c); if (kept.size > keep) kept.delete(kept.keys().next().value); return c; };
  const S = n * D;
  return {
    /** Draws what is in the box of the world (x0, y0, x1, y1), seen from (cx, cy). skip(i, j): leave that square out. */
    draw(ctx, cx, cy, x0 = cx, y0 = cy, x1 = cx + 960, y1 = cy + 640, skip = null) { ctx.imageSmoothingEnabled = false; for (let j = Math.floor(y0 / S); j * S < y1; j++) for (let i = Math.floor(x0 / S); i * S < x1; i++) { if (skip?.(i, j)) continue; const c = have(i, j); if (c !== 'none') ctx.drawImage(c, i * S - cx, j * S - cy, S, S); } },
    /** One more square, just outside the view, if there is time left this frame. */
    ahead(cx, cy) { for (let r = 1; r < 3; r++) for (let j = Math.floor(cy / S) - r; j <= Math.floor((cy + 640) / S) + r; j++) for (let i = Math.floor(cx / S) - r; i <= Math.floor((cx + 960) / S) + r; i++) { if (BUDGET.left <= 0) return; if (!kept.has(i * 100003 + j)) have(i, j); } },
    forget: () => kept.clear(), S,
  };
}
/** A picture, painted when there is time for it: null if there is none this frame (unless we have only just arrived). */
const done = new Set(), waiting = [];
export function pic(key, w, h, paint) { if (!done.has(key)) { if (!BUDGET.all && BUDGET.left <= 0) return null; const t = now(), c = picture(key, w, h, paint); BUDGET.left -= now() - t; BUDGET.log?.(key, now() - t); done.add(key); return c; } return picture(key, w, h, paint); }
/** Pictures to paint in the quiet frames. */
export const later = f => waiting.push(f);
export const warm = () => { while (waiting.length && BUDGET.left > 0) { const t = now(), left = BUDGET.left, f = waiting.shift(); f(); BUDGET.left = Math.min(BUDGET.left, left - (now() - t)); BUDGET.log?.('later ' + String(f).slice(0, 40), now() - t); } }; // (what it took counts, also when it painted without pic)
export { D, tone, mix, hash, noise, fbm, grid, on, at, canvasOf, dot, get, rect, line, poly, quad, part, bar, under, strip, pane, picture, stamp };
export { P, segd, sow, pick, int, pool, fig } from './dots.js';
export { lump, rnd, rough };
