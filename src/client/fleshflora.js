// Flesheng: what grows. Trees with windpipes for trunks and frills, lungs, gills and lit skin for crowns, the white
// tissue of the grove, and the small stuff. Pictures only, 4 pixels a dot, each painted once and kept.

import * as K from './dots.js';

const { tone, mix, hash, dot, get, rect, line, picture, rnd, int, inPoly, segd } = K;
// The kit asks many times over whether a dot is inside a shape. Here every answer is kept, which makes the big ones quick.
const remember = (inside, box) => { const x0 = Math.floor(box[0]) - 7, y0 = Math.floor(box[1]) - 7, w = Math.ceil(box[2]) + 7 - x0, h = Math.ceil(box[3]) + 7 - y0, a = new Uint8Array(w * h); return (x, y) => { const i = Math.floor(x) - x0, j = Math.floor(y) - y0; if (i < 0 || j < 0 || i >= w || j >= h) return false; const k = j * w + i; if (!a[k]) a[k] = inside(x, y) ? 2 : 1; return a[k] === 2; }; };
export const part = (inside, box, c, tex, o) => K.part(remember(inside, box), box, c, tex, o);
const boxOf = (pts, r = () => 0) => [Math.min(...pts.map(p => p[0] - r(p))), Math.min(...pts.map(p => p[1] - r(p))), Math.max(...pts.map(p => p[0] + r(p))), Math.max(...pts.map(p => p[1] + r(p)))];
export const poly = (pts, c, tex, o) => part((x, y) => inPoly(pts, x, y), boxOf(pts), c, tex, o);
export const bar = (pts, c, tex, o) => part((x, y) => { for (let i = 1; i < pts.length; i++) { const [d, t] = segd(x, y, pts[i - 1], pts[i]); if (d <= pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t) return true; } return false; }, boxOf(pts, p => p[2]), c, tex, o);
export const lump = (cx, cy, rx, ry, c, tex, o = {}) => { const ph = o.ph ?? rnd() * 6, n = o.n ?? 3.1, k0 = o.k ?? 0.1; part((x, y) => { const a = Math.atan2(y - cy, x - cx), k = 1 + k0 * Math.sin(a * 5 + ph) + k0 * 0.7 * Math.sin(a * 3 + ph * 2); return (Math.abs(x - cx) / rx) ** n + (Math.abs(y - cy) / ry) ** n <= k; }, [cx - rx * 1.2, cy - ry * 1.2, cx + rx * 1.2, cy + ry * 1.2], c, tex, o); };
export const INK = '#241026';
/** The colours of a crown: frill, its other shade, the light behind the skin (dark to bright), the trunk. */
export const PAL = [
  { a: '#b9557c', b: '#a3466f', lit: ['#8c3a68', '#c4567a', '#e88a86', '#ffc49a'], bark: '#b3909a', root: '#8a5a78' },
  { a: '#8d4c94', b: '#7b3f86', lit: ['#5c2f76', '#94509c', '#d07cae', '#ffb8b4'], bark: '#94789e', root: '#6c4a80' },
  { a: '#d3a0ae', b: '#c48c9e', lit: ['#a0607e', '#d08a9a', '#f0b8a8', '#ffe2c4'], bark: '#cbb4b4', root: '#a07e90' },
];
const grain = (x, y, c) => { const h = hash(x, y, 31); return h < 0.07 ? tone(c, -0.2) : h > 0.94 ? tone(c, 0.24) : c; };
/** Rings of gristle round a pipe whose middle is at mid(y) and half width at wide(y). */
export const rings = (mid, wide, step = 7) => (x, y, c) => {
  const u = (x - mid(y)) / (wide(y) + 0.6), r = Math.round(y - (1 - u * u) * 3), m = ((r % step) + step) % step, k = Math.floor(r / step);
  const s = u > 0.45 ? -0.2 : u < -0.5 ? 0.1 : 0; return m === step - 1 ? tone(c, -0.52) : m === step - 2 ? tone(c, -0.3 + s / 2) : m === 0 ? tone(c, 0.26 + s) : tone(c, (hash(k, 5, 9) < 0.35 ? -0.1 : 0) + s);
};
/** A trunk from its foot (x, b) up h dots, with roots that grip. Gives back where its top is. */
export function trunk(x, b, h, top, foot, lean, bow, p, step = 7, roots = 6) {
  const mid = y => { const t = (b - y) / h; return x + lean * t + bow * Math.sin(Math.PI * t); }, wide = y => { const t = Math.max(0, (b - y) / h); return top + (foot - top) * (1 - t) ** 1.6 + 5 * Math.exp(-(b - y) / 4.5); };
  for (let i = 0; i < roots; i++) { // the ones behind first
    const s = i % 2 ? 1 : -1, n = i >> 1, far = [23, 18, 11][n] + int(-2, 3), down = [-1, 3, 5][n]; if (n === 2 && roots < 6) continue;
    bar([[x + s * foot * 0.5, b - 12 + n * 3, foot * 0.42], [x + s * (foot * 0.6 + far * 0.4), b - 6 + n * 2 + int(-1, 1), 2.6], [x + s * (foot * 0.4 + far * 0.8), b - 2 + down * 0.6, 1.9], [x + s * (foot * 0.4 + far), b + down * 0.8, 0.9]], p.root, (u, v, c) => ((u * 2 + v) % 9 === 0 ? tone(c, -0.24) : c), { rag: 0.2 });
  }
  part((u, v) => v <= b && v >= b - h && Math.abs(u - mid(v)) < wide(v), [x - foot - 8 - Math.abs(lean) - Math.abs(bow), b - h, x + foot + 8 + Math.abs(lean) + Math.abs(bow), b], p.bark, rings(mid, wide, step), { rag: 0.16 });
  return [mid(b - h), b - h];
}
/** One ruffled skirt, seen from a little above: pleats that fan out, a wavy hem, dark under it. */
export function ruffle(cx, cy, rx, ry, c, o = {}) {
  const ph = rnd() * 6, n = o.n ?? Math.round(rx / 2.6), hem = x => { const u = (x - cx) / rx; return cy + ry * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - u * u))) + 1.8 * Math.abs(Math.sin(x * 0.55 + ph)) + Math.sin(x * 0.21 + ph) * 1.4; }, crest = x => { const u = (x - cx) / rx; return cy - ry * 0.62 * Math.sqrt(Math.max(0, 1 - u * u)) + Math.sin(x * 0.3 + ph) * 0.8; };
  const at = (f, m = new Map()) => x => { let v = m.get(x); if (v === undefined) m.set(x, v = f(x)); return v; }, low0 = at(hem), top0 = at(crest);
  part((x, y) => Math.abs(x - cx) < rx && y > top0(x) && y < low0(x), [cx - rx, cy - ry, cx + rx, cy + ry + 4], c, (x, y, q) => {
    const a = Math.atan2((y - cy + ry * 0.9) * 1.5, x - cx) / Math.PI, k = a * n, f = k - Math.floor(k), low = low0(x) - y; let v = f < 0.24 ? -0.26 : f < 0.42 ? -0.08 : f > 0.7 ? 0.12 : 0; if (x > cx + rx * 0.45) v -= 0.1; if (low < 3) v += 0.14; if (y - top0(x) < 2.4) v += 0.1; return tone(q, Math.round(v * 50) / 50);
  }, { light: 0.24, shade: 0.24 });
}
/** Light behind skin: four flat steps from the hub to the hem, with dark struts in it. */
export function sail(hx, hy, tips, lit, dip = 5) {
  const pts = [[hx - 2, hy]]; tips.forEach((t, i) => { if (i) { const q = tips[i - 1], mx = (q[0] + t[0]) / 2, my = (q[1] + t[1]) / 2, d = Math.hypot(mx - hx, my - hy) || 1; pts.push([mx + (hx - mx) / d * dip, my + (hy - my) / d * dip]); } pts.push(t); }); pts.push([hx + 2, hy]);
  const R = Math.max(...tips.map(t => Math.hypot(t[0] - hx, t[1] - hy))), strut = (x, y) => { let m = 9; for (const t of tips) m = Math.min(m, K.segd(x, y, [hx, hy], t)[0]); return m; };
  poly(pts, lit[1], (x, y) => { const d = Math.hypot(x - hx, y - hy) / R + (hash(x >> 2, y >> 2, 21) - 0.5) * 0.12, s = strut(x, y); if (s < 0.8) return tone(lit[0], -0.3); if (s < 1.7) return tone(lit[0], 0.05); return lit[d < 0.34 ? 0 : d < 0.56 ? 1 : d < 0.82 ? 2 : 3]; }, { light: 0.12, shade: 0.1, edge: tone(lit[0], -0.5), rag: 0.1 });
}
/** Lungs: small round sacs in a bunch, each a little different. */
function bunch(cx, cy, r, n, c) { const a = []; for (let i = 0; i < n; i++) a.push([cx + (rnd() * 2 - 1) * r, cy + (rnd() * 2 - 1) * r * 0.62]); a.sort((p, q) => p[1] - q[1]).forEach(([x, y]) => lump(x, y, int(4, 6), int(4, 5), tone(c, [-0.1, 0, 0.08][int(0, 2)]), (u, v, q) => (u - x < -1 && v - y < -1 ? tone(q, 0.16) : q), { n: 2.5, k: 0.05 })); }

const CROWN = [
  (x, b, p) => { // frills in tiers
    const [tx, ty] = trunk(x, b, 66, 5.5, 8.5, int(-4, 4), int(-3, 3), p); const n = 4; for (let i = 0; i < n; i++) { const w = [31, 27, 20, 12][i], y = ty + 8 - i * 9; ruffle(tx + [2, -3, 2, 0][i], y, w, [11, 10, 9, 8][i], i % 2 ? p.b : p.a); } lump(tx, ty - 25, 4, 4, tone(p.a, 0.12), null, { n: 2.4 });
  },
  (x, b, p) => { // an umbrella of lit skin
    const [tx, ty] = trunk(x, b, 72, 4.5, 8, int(-5, 5), int(-4, 4), p, 6), T = [[-36, 22], [-27, 30], [-13, 34], [3, 36], [18, 33], [30, 28], [37, 18]].map(([a, q]) => [tx + a + int(-1, 1), ty + q - 14 + int(-1, 2)]);
    sail(tx, ty - 14, T, p.lit); ruffle(tx, ty - 11, 17, 7, p.a); ruffle(tx + 1, ty - 17, 10, 6, p.b); for (const t of T) { line(t[0], t[1], t[0], t[1] + int(2, 7), tone(p.lit[1], -0.2)); dot(t[0], t[1] + 8, p.lit[3]); }
  },
  (x, b, p) => { // windpipes that fork into lungs
    const [tx, ty] = trunk(x, b, 48, 6, 9, 0, int(-3, 3), p), E = [[-26, -14], [-15, -28], [1, -36], [17, -27], [27, -12]];
    for (const [i, [a, q]] of E.entries()) bar([[tx, ty + 6, 4.6], [tx + a * 0.4, ty - 4 + q * 0.32, 3.2], [tx + a, ty + q, 1.8]], i % 2 ? tone(p.bark, -0.12) : p.bark, (u, v, c) => (v % 5 === 0 ? tone(c, -0.4) : v % 5 === 1 ? tone(c, 0.2) : c));
    for (const [i, [a, q]] of [E[2], E[1], E[3], E[0], E[4]].entries()) bunch(tx + a, ty + q - 1, [13, 12, 12, 11, 11][i], 9, i % 2 ? p.b : p.a);
  },
  (x, b, p) => { // gills on shelves, up one side and the other
    const [tx, ty] = trunk(x, b, 84, 4.5, 8.5, int(-6, 6), int(-4, 4), p); for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, y = b - 22 - i * 10, w = [17, 20, 19, 18, 15, 13, 10][i], u = tx + (x - tx) * (b - y > 84 ? 0 : 1 - (b - y) / 84) + s * w * 0.72; ruffle(u, y, w, 6.5, i % 3 === 1 ? p.b : p.a, { n: Math.round(w / 1.8) }); } ruffle(tx, ty - 2, 9, 6, tone(p.a, 0.08));
  },
  (x, b, p) => { // bent over, with strips of lit skin hanging
    const s = 1, [tx, ty] = trunk(x, b, 62, 5, 9, -7, -5, p), A = [[tx, ty + 3, 5], [tx + 6 * s, ty - 9, 4.6], [tx + 19 * s, ty - 14, 3.8], [tx + 34 * s, ty - 10, 2.8], [tx + 43 * s, ty - 1, 1.6]];
    for (let i = 0; i < 9; i++) { const u = i / 8, hx = tx + 2 + u * 42, hy = ty - 13 + Math.abs(u - 0.42) * 16, L = [20, 29, 37, 32, 40, 30, 34, 22, 15][i], w = [4, 5, 4, 5, 5, 4, 5, 4, 3][i]; poly([[hx - w / 2, hy], [hx + w / 2, hy], [hx + w / 2 + 1, hy + L * 0.6], [hx + 0.5, hy + L], [hx - w / 2, hy + L * 0.7]], p.lit[1], (q, r) => { const t = (r - hy) / L; return (q + Math.floor(r / 3)) % 5 === 0 ? tone(p.lit[1], -0.24) : p.lit[t < 0.2 ? 0 : t < 0.5 ? 1 : t < 0.8 ? 2 : 3]; }, { light: 0.1, shade: 0.16, edge: tone(p.lit[0], -0.42) }); }
    bar(A, p.bark, (u, v, c) => (u % 6 === 0 ? tone(c, -0.44) : u % 6 === 1 ? tone(c, 0.22) : c), { rag: 0.16 }); ruffle(tx + 5, ty - 14, 14, 6.5, p.a); ruffle(tx + 20, ty - 18, 13, 6, p.b);
  },
];
/** Bled dry: the same picture, slack and dark. */
const drain = (w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = get(x, y); if (c) dot(x, y, tone(mix(c, '#5a4a5c', 0.5), -0.3)); } };
export const tree = (v, c, cut) => picture(`flesh tree ${v} ${c} ${!!cut}`, 100, 122, () => { K.rough(0.18); CROWN[v](50, 113, PAL[c]); K.rough(0); if (cut) drain(100, 122); });

/** The ring round the grove: red and white flesh, smaller, no two alike. */
export const ringTree = (v, cut) => picture(`flesh ring ${v} ${!!cut}`, 56, 70, () => {
  K.rough(0.18); const p = v % 2 ? { a: '#c2486a', b: '#ead8d4', bark: '#dcc6c8', root: '#b98a9c' } : { a: '#ead8d4', b: '#b83f62', bark: '#b05a78', root: '#8c4a6c' }, x = 28, b = 63, h = [30, 36, 26, 40][v >> 1], [tx, ty] = trunk(x, b, h, 3, 5, int(-4, 4), int(-2, 2), p, 5, 4);
  if (v < 4) for (let i = 0; i < 3; i++) ruffle(tx + int(-2, 2), ty + 3 - i * 7, [19, 15, 9][i], 7, i % 2 ? p.b : p.a); else bunch(tx, ty - 3, 13, 11, p.a), bunch(tx + int(-6, 6), ty - 9, 8, 5, p.b);
  K.rough(0); if (cut) drain(56, 70);
});
/** White tissue: pale folded coral, leaf round leaf, the brightest thing there is. Cut, only its seat is left. */
export const coral = (v, cut) => picture(`flesh coral ${v} ${!!cut}`, 68, 62, () => {
  const x = 34, b = 55; K.rough(0.12);
  for (const s of [-1, 1]) bar([[x + s * 6, b - 7, 5], [x + s * 17, b - 2, 3], [x + s * 24, b + 1, 1.2]], '#cdb4bc', null, { rag: 0.2 });
  const leaf = (a, w, h, lean, c, ph) => { // a sheet on edge, folded in and out, its rim frilled
    const rim = u => { const q = (u - x - a) / w; return b - 3 - h * (1 - Math.abs(q) ** 4 * 0.24) + Math.sin(u * 0.62 + ph) * 2 + Math.sin(u * 0.23 + ph * 2) * 1.6; }, broad = t => 0.34 + 0.66 * Math.sin(Math.min(1, t * 1.15) * 1.9) ** 0.8;
    part((u, y) => { const t = (b - y) / h, q = u - lean * t; return Math.abs(q - x - a) < w * broad(t) && y < b - 1 && y > rim(q); }, [x + a - w - 9, b - h - 6, x + a + w + 9, b], c, (u, y, k) => {
      const t = (b - y) / h, q = u - lean * t, s = (q - x - a) / broad(t) + Math.sin(y * 0.42 + ph) * 2.1 + Math.sin(y * 0.19 + ph * 3) * 2, m = ((s % 8) + 8) % 8, top = y - rim(q); if (top < 2.4) return '#fffaf4'; if (top < 3.6) return '#e8c2c8'; if (m < 1.1) return t < 0.55 ? '#b87c96' : '#d49cae'; if (m < 2.4) return t < 0.35 ? '#c999ab' : '#e6c8ce'; return m > 5.4 ? tone(k, 0.3) : t < 0.22 ? tone(k, -0.14) : k;
    }, { edge: '#7c4c6c', light: 0.4, shade: 0.2 });
  };
  if (cut) { lump(x, b - 6, 14, 6, '#d8c2c6', (u, y, c) => ((u + y) % 5 === 0 ? '#b06a80' : c)); lump(x, b - 9, 10, 3.6, '#b8506e', (u, y, c) => ((u * 3 + y) % 7 === 0 ? '#e08c98' : c)); K.rough(0); return; }
  const S = [[[-4, 13, 45, -3], [7, 12, 38, 5], [-14, 11, 30, -7], [15, 11, 27, 8], [0, 14, 25, 0], [-8, 9, 14, -3], [9, 9, 13, 3]], [[5, 14, 40, 4], [-9, 12, 42, -5], [17, 10, 26, 7], [-17, 10, 24, -7], [4, 13, 28, 2], [-6, 11, 18, -2], [11, 8, 12, 3]], [[0, 16, 36, 0], [-15, 11, 34, -6], [16, 11, 33, 6], [-4, 13, 26, -2], [8, 11, 19, 3], [-12, 8, 13, -4]], [[-6, 12, 48, -2], [10, 11, 32, 6], [-15, 9, 24, -6], [3, 13, 32, 1], [12, 9, 18, 5], [-5, 11, 17, -2]]][v % 4];
  S.forEach(([a, w, h, l], i) => leaf(a, w, h, l, i < 2 ? '#e6d8da' : i < 4 ? '#efe4e2' : '#f6eeea', i * 1.9 + v)); K.rough(0);
});/** Small things that nobody has to walk round. */
export const tuft = v => picture(`flesh tuft ${v}`, 30, 26, () => {
  const x = 15, b = 21; if (v < 2) for (let i = 0; i < 7; i++) { const k = [0, 6, 1, 5, 2, 4, 3][i] - 3, h = 15 - Math.abs(k) * 2.4 + int(-1, 2), c = ['#c39aa4', '#a97a90', '#d8b8b4'][i % 3]; let px = x + k * 1.4, py = b; for (let j = 1; j <= 5; j++) { const u = j / 5, qx = x + k * 1.4 + k * 1.9 * u * u * (v ? 1.3 : 0.8), qy = b - h * u; line(px + 1, py, qx + 1, qy, '#5a2a4a'); line(px, py, qx, qy, c); px = qx; py = qy; } dot(px, py, '#f4dccc'); dot(px, py - 1, '#f4dccc'); }  else for (const [i, s] of [[0, -1], [1, 1], [2, 0]]) { const p = PAL[(v + i) % 2], h = [9, 11, 14][i]; bar([[x + s * 2, b, 1.7], [x + s * 6, b - h * 0.6, 1.3], [x + s * 8, b - h, 1]], p.bark); ruffle(x + s * 8, b - h, 6, 3.6, p.a, { n: 5 }); }
});
