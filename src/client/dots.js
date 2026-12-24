// The dot workshop: shapes that light, shade and outline themselves, painted a dot at a time, and kept as pictures.
// Ground, plants and buildings are 4 pixels a dot on one shared grid (D); people and small animals are 3 (P). Drawing only.

export const D = 4, P = 3;
const memo = new Map();
export const tone = (c, k) => { const key = c + k; let v = memo.get(key); if (v) return v; const t = k < 0 ? [34, 14, 48] : [255, 246, 214], a = Math.abs(k); v = '#' + [1, 3, 5].map((i, n) => { const x = parseInt(c.slice(i, i + 2), 16); return Math.round(x + (t[n] - x) * a).toString(16).padStart(2, '0'); }).join(''); memo.set(key, v); return v; };
export const mix = (a, b, k) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * k).toString(16).padStart(2, '0'); }).join('');
export const hash = (x, y, s = 0) => { let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = t => t * t * (3 - 2 * t);
export const noise = (x, y, c, s = 0) => { x /= c; y /= c; const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
export const fbm = (x, y, c, s = 0) => noise(x, y, c, s) * 0.68 + noise(x, y, c / 2.6, s + 9) * 0.32;
let G = null, seed = 7, OX = 0, OY = 0;
/** Paint with everything moved by (x, y): fn's dots land there. */
export const at = (x, y, fn) => { const a = OX, b = OY; OX += Math.round(x); OY += Math.round(y); fn(); OX = a; OY = b; };
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sow = n => { seed = n * 7919 + 1; }, pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
export const grid = (w, h) => (G = { w, h, a: new Array(w * h).fill(null) });
export const on = g => { G = g; };
export const raw = (x, y, c) => { x = Math.round(x) + OX; y = Math.round(y) + OY; if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.a[y * G.w + x] = c; };
export const get = (x, y) => { x = Math.round(x) + OX; y = Math.round(y) + OY; return x >= 0 && y >= 0 && x < G.w && y < G.h ? G.a[y * G.w + x] : null; };
export const dot = raw;
export const rect = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) raw(x + i, y + j, c); };
export const line = (x0, y0, x1, y1, c, t = 1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); };
let RAG = 0;
/** How rough outlines are: the share of 2-dot steps that stand out or sit in by one dot (0 is clean, 0.3 is well worn). */
export const rough = k => { const was = RAG; RAG = k; return was; };
/** A shaped part: lit at the upper left, shaded at the lower right, with its own dark tinted outline. */
export function part(inside, box, col, tex, o = {}) {
  const [x0, y0, x1, y1] = [Math.floor(box[0]), Math.floor(box[1]), Math.ceil(box[2]), Math.ceil(box[3])], rg = Math.min(box[2] - box[0], box[3] - box[1]) < 7 ? 0 : o.rag ?? RAG, sd = (box[0] * 7 + box[1] * 13) | 0, off = (k, n) => { const h = hash(k, n, sd); return h < rg / 2 ? 1 : h > 1 - rg / 2 ? -1 : 0; }, has = rg ? (x, y) => inside(x + 0.5 + off(y >> 1, 1), y + 0.5 + off(x >> 1, 2)) : (x, y) => inside(x + 0.5, y + 0.5), li = o.light ?? 0.3, sh = o.shade ?? 0.3, ed = o.edge ?? tone(col, -0.66);
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
    if (has(x, y)) {
      let c = tex ? tex(x, y, col) : col;
      if (!has(x - 1, y - 2) || !has(x - 1, y)) c = tone(c, li); else if (!has(x + 1, y + 2) || !has(x + 1, y)) c = tone(c, -sh); else if (!has(x + 4, y + 4)) c = tone(c, -sh / 2.2);
      raw(x, y, c);
    } else if (!o.bare && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) raw(x, y, ed);
  }
}
export const inPoly = (pts, x, y) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) n = !n; } return n; };
export const poly = (pts, col, tex, o) => part((x, y) => inPoly(pts, x, y), [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))], col, tex, o);
export const quad = (x, y, w, h, col, tex, o) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, tex, o);
/** A lumpy mass with cut corners: never a circle. */
export const lump = (cx, cy, rx, ry, col, tex, o = {}) => { const ph = o.ph ?? rnd() * 6, n = o.n ?? 3.1, k0 = o.k ?? 0.1; part((x, y) => { const u = Math.abs(x - cx) / rx, v = Math.abs(y - cy) / ry, a = Math.atan2(y - cy, x - cx), k = 1 + k0 * Math.sin(a * 5 + ph) + k0 * 0.7 * Math.sin(a * 3 + ph * 2); return u ** n + v ** n <= k; }, [cx - rx * 1.2, cy - ry * 1.2, cx + rx * 1.2, cy + ry * 1.2], col, tex, o); };
export const segd = (x, y, [a, b], [c, d]) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(x - a - dx * t, y - b - dy * t), t]; };
/** A bent bar: points [x, y, half width]. */
export const bar = (pts, col, tex, o) => part((x, y) => { for (let i = 1; i < pts.length; i++) { const [d, t] = segd(x, y, pts[i - 1], pts[i]); if (d <= pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t) return true; } return false; }, [Math.min(...pts.map(p => p[0] - p[2])), Math.min(...pts.map(p => p[1] - p[2])), Math.max(...pts.map(p => p[0] + p[2])), Math.max(...pts.map(p => p[1] + p[2]))], col, tex, o);
// ---- materials
export const planks = (x, y, c) => (x % 6 === 0 ? tone(c, -0.3) : x % 6 === 1 ? tone(c, 0.12) : (y * 7 + Math.floor(x / 6) * 13) % 37 === 0 ? tone(c, -0.34) : hash(Math.floor(x / 6), 3, 5) < 0.3 ? tone(c, -0.1) : c);
export const boards = (x, y, c) => { const r = Math.floor(y / 5), m = y % 5, j = (x + r * 11) % 26; return m === 4 ? tone(c, -0.38) : j === 0 ? tone(c, -0.38) : m === 0 ? tone(c, 0.16) : hash(Math.floor((x + r * 11) / 26), r, 6) < 0.35 ? tone(c, -0.12) : (x * 3 + r * 17) % 31 < 4 && m === 2 ? tone(c, -0.18) : c; };
export const shingle = (x, y, c) => { const row = Math.floor(y / 5), k = (x + (row % 2) * 4) % 8, m = y % 5; return (m === 4 && k > 0 && k < 7) || (m === 3 && (k === 0 || k === 7)) ? tone(c, -0.4) : m === 0 ? tone(c, 0.18) : (row * 3 + Math.floor((x + (row % 2) * 4) / 8)) % 5 === 0 ? tone(c, -0.14) : c; };
export const locks = (x, y, c) => { const row = Math.floor(y / 6), k = (x + row * 3 + 60) % 7, m = y % 6, t = hash(Math.floor((x + row * 3 + 60) / 7), row, 8); return m === 5 && (k < 2 || k > 4) ? tone(c, -0.42) : m === 4 && (k === 0 || k === 6) ? tone(c, -0.42) : m === 0 && k > 1 && k < 5 ? tone(c, -0.18) : m === 2 && (k === 2 || k === 3) ? tone(c, 0.24) : m === 3 && k === 2 ? tone(c, 0.24) : t < 0.25 ? tone(c, -0.13) : t > 0.85 ? tone(c, 0.1) : c; };
export const felt = (x, y, c) => (x % 13 === 0 ? (y % 3 ? tone(c, -0.36) : tone(c, 0.34)) : x % 13 === 1 ? tone(c, 0.1) : (x * 7 + y * 13) % 41 === 0 ? tone(c, -0.13) : c);
export const block = (x, y, c) => { const r = Math.floor(y / 6), k = (x + (r % 2) * 6) % 12; if (y % 6 === 0 || k === 0) return tone(c, -0.36); const h = (Math.floor((x + (r % 2) * 6) / 12) * 5 + r * 11) % 7; return h === 0 ? tone(c, 0.14) : h === 2 ? tone(c, -0.12) : y % 6 === 1 || k === 1 ? tone(c, 0.12) : c; };
export const cloth = (x, y, c) => (x % 7 < 2 ? tone(c, -0.26) : x % 7 === 4 ? tone(c, 0.18) : c);
/** The black shadow a house stands in: three solid rows, then a checkerboard, each a dot narrower. */
export const under = (x, w, base) => { x = Math.round(x); for (let j = 0; j < 7; j++) for (let i = -5 + j; i < w + 6 - j; i++) if (j < 3 || (i + j) % 2 === 0) dot(x + i, base + j, '#140c14'); };
/** The flat strip of shadow under a wild thing. */
export const strip = (x, y, w, k = 0.34) => { for (let j = 0; j < 3; j++) for (let i = (j === 1 ? 0 : 2); i < w - (j === 1 ? 0 : 2); i++) { const c = get(x + i, y + j); if (c) dot(x + i, y + j, mix(c, '#1e1432', k)); } };
/** Warm light lying on the ground, in two flat steps. */
export const pool = (cx, cy, r, c = '#ffc060', k = 0.2) => { for (let y = -r; y <= r; y++) for (let x = -r * 1.5; x <= r * 1.5; x++) { const d = Math.hypot(x / 1.5, y * 1.25) / r; if (d < 1) { const g = get(cx + x, cy + y); if (g) dot(cx + x, cy + y, mix(g, c, d < 0.55 ? k * 1.8 : k)); } } };
export function pane(x, y, w, h, trim, lit = true) {
  x = Math.round(x); y = Math.round(y); quad(x - 1, y - 1, w + 2, h + 2, '#4a2a20');
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) dot(x + i, y + j, i === w >> 1 || j === h >> 1 ? '#3a2018' : lit ? (j < h / 2 ? '#ffd27a' : '#f0a046') : j < h / 2 ? '#3a2c48' : '#241a2a');
  if (lit) { dot(x, y, '#fff2c0'); dot(x + 1, y, '#fff2c0'); }
  rect(x - 2, y + h + 1, w + 4, 1, trim); rect(x - 2, y + h + 2, w + 4, 1, tone(trim, -0.5));
}
// ---- from dots to pictures
const ints = new Map(), little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const int32 = c => { let v = ints.get(c); if (v === undefined) { const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); v = little ? (255 << 24 | b << 16 | g << 8 | r) >>> 0 : (r << 24 | g << 16 | b << 8 | 255) >>> 0; ints.set(c, v); } return v; };
/** A grid as a small canvas, one pixel a dot. */
export function canvasOf(g) { const c = Object.assign(document.createElement('canvas'), { width: g.w, height: g.h }), k = c.getContext('2d'), im = k.createImageData(g.w, g.h), u = new Uint32Array(im.data.buffer); for (let i = 0; i < u.length; i++) if (g.a[i]) u[i] = int32(g.a[i]); k.putImageData(im, 0, 0); return c; }
export function show(ctx, g, x, y, d) { ctx.imageSmoothingEnabled = false; ctx.drawImage(canvasOf(g), x, y, g.w * d, g.h * d); }
const kept = new Map();
/** The picture `key`, w by h dots, painted once by paint() and kept. Seeded, so it is the same every visit. */
export function picture(key, w, h, paint) { let c = kept.get(key); if (!c) { const was = [G, OX, OY]; OX = OY = 0; grid(w, h); sow([...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 99991, 7)); paint(); c = canvasOf(G); [G, OX, OY] = was; kept.set(key, c); } return c; }
/** Stamp a picture with its foot (middle of the bottom edge) at world spot (x, y), snapped to the shared dot grid. */
export function stamp(ctx, c, x, y, cx, cy, d = D, flip = false) { const w = c.width * d, h = c.height * d, X = Math.round((x - w / 2) / d) * d - cx, Y = Math.round((y - h) / d) * d - cy; if (X > 960 || Y > 640 || X + w < 0 || Y + h < 0) return; ctx.imageSmoothingEnabled = false; if (flip) { ctx.save(); ctx.translate(X + w, Y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, w, h); ctx.restore(); } else ctx.drawImage(c, X, Y, w, h); }
/**
 * Ground for a big map, painted in squares as you come to them. colour(x, y): one world dot's colour, '#rrggbb' or null.
 * after(x0, y0, n): more painting on top, in world dots (raw, rect, part...), called for the square starting at (x0, y0);
 * it is called for every square, so paint anything that touches it, also from outside. forget() after a story change.
 */
export function land(colour, { n = 64, d = D, keep = 120, after = null } = {}) {
  const squares = new Map();
  const square = (i, j) => { const key = i * 100003 + j; let c = squares.get(key); if (c) { squares.delete(key); squares.set(key, c); return c; }
    const was = [G, OX, OY]; grid(n, n); OX = -i * n; OY = -j * n; for (let y = j * n; y < (j + 1) * n; y++) for (let x = i * n; x < (i + 1) * n; x++) { const v = colour(x, y); if (v) G.a[(y - j * n) * n + x - i * n] = v; } after?.(i * n, j * n, n); c = canvasOf(G); [G, OX, OY] = was;
    squares.set(key, c); if (squares.size > keep) squares.delete(squares.keys().next().value); return c; };
  const draw = (ctx, cx, cy, w = 960, h = 640) => { const s = n * d; ctx.imageSmoothingEnabled = false; for (let j = Math.floor(cy / s); j * s < cy + h; j++) for (let i = Math.floor(cx / s); i * s < cx + w; i++) ctx.drawImage(square(i, j), i * s - cx, j * s - cy, s, s); };
  draw.forget = () => squares.clear();
  return draw;
}
/**
 * A person or animal written out dot by dot: rows of letters, `pal` gives each letter its colour ('.' is nothing).
 * Half a body is written and folded over, unless `whole`. Outline, light and shade come by themselves; letters in
 * pal.glow are left plain (eyes, lamps, deep shadow).
 */
export function fig(rows, pal, whole = false, edge = '#1a0e18') {
  const half = Math.max(...rows.map(r => r.length)), w = (whole ? half : half * 2) + 2, h = rows.length + 2, was = [G, OX, OY], g = grid(w, h), glow = pal.glow ?? '';
  const cell = (x, y) => { const c = (rows[y] ?? '')[whole || x < half ? x : half * 2 - 1 - x]; return c && c !== '.' && c !== ' ' ? c : null; };
  for (let y = -1; y <= rows.length; y++) for (let x = -1; x < w - 1; x++) {
    const k = cell(x, y); if (!k) { if (cell(x - 1, y) || cell(x + 1, y) || cell(x, y - 1) || cell(x, y + 1)) g.a[(y + 1) * w + x + 1] = edge; continue; }
    let c = pal[k] ?? '#ff00ff'; if (!glow.includes(k)) { if (!cell(x - 1, y) || !cell(x, y - 1)) c = tone(c, 0.22); else if (!cell(x + 1, y)) c = tone(c, -0.34); else if (x > (w - 2) * 0.62) c = tone(c, -0.16); }
    g.a[(y + 1) * w + x + 1] = c;
  }
  const c = canvasOf(g); [G, OX, OY] = was; return c;
}