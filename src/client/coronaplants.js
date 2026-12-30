// Corona: what grows. Each country has its own: straps and gristle reeds on the muscle, lace and beads in the vein
// fields, pins and slabs on the scars, sagging caps in the bruise. Pictures only, 4 pixels a dot, painted once and kept.

import * as K from './dots.js';

const { tone, mix, hash, fbm, rnd, pick, int, dot, rect, line, poly, quad, lump, bar, get, picture } = K;
export const PIPE = ['#a8384a', '#7460bc', '#bc7c90', '#4c6094'];
const RED = ['#b84a3c', '#a83e38', '#c2583f'], GRISTLE = '#e4c0a2', BONE = '#e2c6ae', THREAD = '#625c8c', SOUR = '#a69e4a';

// ---- materials
export const grain = (x, y, c) => { const h = hash(x, y, 201); return h < 0.1 ? tone(c, -0.16) : h > 0.92 ? tone(c, 0.16) : c; };
/** Strands wound round: slanting cords, lit on top. */
export const wound = (p = 7, s = 0.6) => (x, y, c) => { const k = Math.floor(x * s + y + 400), m = k % p, h = hash(Math.floor(k / p), 3, 202); return m === 0 ? tone(c, -0.36) : m === 1 ? tone(c, 0.2) : h < 0.3 ? tone(c, -0.09) : (x * 3 + y * 5) % 23 < 2 ? tone(c, -0.14) : c; };
export const cords = (p = 5) => (x, y, c) => { const q = x + Math.round(Math.sin(y * 0.13) * 1.4) + 400, m = q % p, i = Math.floor(q / p), h = hash(i, Math.floor((y + i * 7) / 11), 203); return m === 0 ? tone(c, -0.32) : m === 1 ? tone(c, 0.18) : h < 0.24 ? tone(c, -0.12) : h > 0.85 ? tone(c, 0.09) : c; };
export const gristle = (x, y, c) => { const r = Math.floor(y / 5), h = hash(Math.floor((x + r * 5) / 9), r, 204); return y % 5 === 4 && h < 0.7 ? tone(c, -0.18) : y % 5 === 0 && h < 0.5 ? tone(c, 0.2) : h > 0.86 ? tone(c, -0.08) : c; };
export const rings = (p = 6) => (x, y, c) => { const m = (y + 400) % p; return m === 0 ? tone(c, -0.34) : m === 1 ? tone(c, 0.24) : hash(x >> 1, Math.floor(y / p), 205) < 0.2 ? tone(c, -0.12) : c; };
export const layers = (x, y, c) => { const q = y + Math.round(Math.sin(x * 0.11) * 1.2) + 400, r = Math.floor(q / 4), m = q % 4, h = hash(Math.floor((x + r * 9) / 14), r, 206); return m === 3 ? tone(c, h < 0.75 ? -0.32 : -0.12) : m === 0 ? tone(c, 0.18) : r % 3 === 0 ? tone(c, -0.12) : h > 0.8 ? tone(c, 0.08) : c; };
export const weave = (x, y, c) => { const i = Math.floor((x + 400) / 9), j = Math.floor((y + 400) / 6), f = (i + j) % 2, a = f ? (y + 400) % 6 : (x + 400) % 9, b = f ? (x + 400) % 9 : (y + 400) % 6; return a % 3 === 2 ? tone(c, -0.26) : b === 0 ? tone(c, -0.2) : a % 3 === 0 ? tone(c, 0.2) : c; };
/** Stepped bands of bruise from the top down. */
export const bands = (top, h, cols) => (x, y) => { const k = (y - top) / h * cols.length + (fbm(x, y, 9, 207) - 0.5) * 1.5 + Math.sin(x * 0.13) * 0.5, c = cols[Math.max(0, Math.min(cols.length - 1, Math.floor(k)))], n = fbm(x + 90, y * 1.5, 8, 209); return n > 0.64 ? tone(c, 0.08) : n < 0.36 ? tone(c, -0.08) : c; };

/** A flat shadow on the ground, w dots across, with its middle at (x, y) on the screen. */
const shades = new Map();
export function shade(ctx, x, y, w, cx = 0, cy = 0) {
  let c = shades.get(w); if (!c) { const h = w > 60 ? 9 : w > 24 ? 6 : 4; c = Object.assign(document.createElement('canvas'), { width: w + 6, height: h }); const k = c.getContext('2d'); k.fillStyle = 'rgba(32,6,30,0.4)'; for (let j = 0; j < h; j++) { const e = Math.round(Math.abs(j - h * 0.4) / h * w * 0.2 + hash(j, w, 208) * 3); k.fillRect(e + (j >> 1), j, w - e * 2, 1); } shades.set(w, c); }
  ctx.drawImage(c, Math.round((x - w * 2) / 4) * 4 - cx, Math.round((y - c.height * 2.6) / 4) * 4 - cy, c.width * 4, c.height * 4);
}
/** The same picture in other light (k below 0 is darker): for a cut growth, and for the beat. */
const lights = new Map();
export function lit(c, k) { const m = lights.get(c) ?? lights.set(c, {}).get(c); if (!m[k]) { const d = m[k] = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), g = d.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = k < 0 ? `rgba(40,10,36,${-k})` : `rgba(255,224,170,${k})`; g.fillRect(0, 0, c.width, c.height); } return m[k]; }

// ---- shapes used more than once
const drop = (x, y, w, h, c, o = {}) => { poly([[x - w * 0.35, y], [x + w * 0.35, y], [x + w * 0.8, y + h * 0.4], [x + w, y + h * 0.72], [x + w * 0.6, y + h], [x - w * 0.6, y + h], [x - w, y + h * 0.72], [x - w * 0.8, y + h * 0.4]], c, (q, r, k) => (r > y + h * 0.78 ? tone(k, -0.22) : k), { rag: 0, ...o }); if (w > 2.6) { rect(x - w * 0.5, y + h * 0.36, 2, 2, tone(c, 0.7)); } };
/** Branches that fork and thin; returns the tips. */
function fork(x, y, a, len, w, n, col, tex, tips = [], spread = 0.55) {
  const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, mx = (x + ex) / 2 + (rnd() - 0.5) * len * 0.24, my = (y + ey) / 2; if (n > 0) for (const s of w > 2.2 && rnd() < 0.4 ? [-1, 0.1, 1] : [-1, 1]) fork(ex, ey, a + s * (spread + rnd() * 0.25) - (a + 1.57) * 0.16, len * (0.66 + rnd() * 0.16), w * 0.62, n - 1, col, tex, tips, spread); else tips.push([ex, ey]);
  bar([[x, y, w], [mx, my, w * 0.86], [ex, ey, Math.max(0.7, w * 0.66)]], col, tex, { rag: w > 2 ? 0.2 : 0 }); return tips;
}
/** A crown of open lace: a ragged shape of thin mesh you can see through. */
function lace(cx, cy, rx, ry, c, sd = 0, hem = 0.2) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const a = Math.atan2(y, x), e = (Math.abs(x) / rx) ** 2.2 + (Math.abs(y) / ry) ** 2.2, k = 0.92 + hem * Math.sin(a * 6 + sd) * 0.7 + (hash(x >> 1, y >> 1, sd) - 0.5) * 0.24; if (e > k) continue;
    const Y = y + 300, row = Math.floor(Y / 5), X = x + 300 + (row % 2) * 4 + Math.round((fbm(x, y, 12, sd) - 0.5) * 6), u = ((X % 8) + 8) % 8, v = Y % 5, wire = v === 0 ? u > 1 && u < 7 : u === 0 || (v === 1 && (u === 1 || u === 7)), rim = e > k - 0.16; if (!wire && !(rim && hash(x, y, sd + 1) < 0.6)) continue;
    const l = -(x / rx * 0.6 + y / ry * 0.8), h = hash(Math.floor(X / 8), row, sd + 2); dot(cx + x, cy + y, l > 0.42 ? tone(c, 0.34) : l > 0.1 ? tone(c, 0.12) : l < -0.45 ? tone(c, -0.4) : h < 0.3 ? tone(c, -0.18) : c);
    if (v === 0 && u === 4 && h > 0.72) { rect(cx + x, cy + y, 2, 2, tone(c, 0.6)); }
  }
}

// ---- the tall growths, one kind a country (these are what you came for)
const TALL = [
  function lumps(x, b, v) { // a fist of knotted muscle on a twisted stem
    const h = [30, 42, 24, 36][v], c = ['#c0503e', '#96323a', '#d2664a', '#a83e3a'][v], d = v % 2 ? -1 : 1; for (const s of [-1, 1, 0.2]) bar([[x + s * 9, b + 1, 1.4], [x + s * 4, b - 5, 2.6], [x, b - 10, 3]], tone(c, -0.14), wound(5), { rag: 0.2 });
    bar([[x, b - 1, 5], [x + d * 3, b - h * 0.45, 4], [x - d, b - h + 4, 4.6]], c, wound(6, 0.9 * d), { rag: 0.25 });
    const y = b - h; if (v === 1) { bar([[x, b - 17, 2.6], [x + 9, b - 22, 2.4], [x + 13, b - 27, 2]], c, wound(5), { rag: 0.2 }); lump(x + 14, b - 30, 7, 6, tone(c, 0.05), wound(5, -0.5), { rag: 0.2, n: 2.6 }); quad(x + 12, b - 37, 5, 3, GRISTLE, null, { rag: 0 }); } for (const [a, e, r, q] of [[[-9 * d, 1, 7, 6], [9 * d, -2, 8, 7], [1, -7, 9, 8], [-4 * d, 4, 7, 5]], [[-7, 2, 7, 5], [2, -3, 8, 7]], [[-14, 2, 8, 6], [14, 1, 8, 7], [-5, -4, 9, 7], [6, -6, 9, 8], [0, 3, 9, 5]], [[7, 3, 6, 5], [-2, -5, 13, 9], [-9, 3, 6, 5]]][v]) lump(x + a, y + e, r, q, tone(c, e < -5 ? 0.12 : 0.02), wound(5, a > 0 ? -0.5 : 0.5), { rag: 0.2, k: 0.06, n: 2.6 });
    for (const [a, e] of [[[-10 * d, -4], [8 * d, -8], [1, -14]], [[1, -10], [-8, -3]], [[-16, -4], [14, -6], [4, -14]], [[-4, -14], [6, -11]]][v]) { quad(x + a - 2, y + e, 5, 3, GRISTLE, null, { rag: 0 }); }
  },
  function sacs(x, b, v) { // a forked vessel hung with full sacs
    const h = [24, 28, 21, 26][v], c = ['#7c54b4', '#6a58b8', '#8a50a8', '#6452b0'][v], p = ['#f0608c', '#e8587c', '#f47898', '#e05890'][v]; for (const s of [-1, 1]) bar([[x + s * 8, b + 1, 1.2], [x + s * 3, b - 4, 2]], c, rings(4), { rag: 0 });
    const tips = fork(x, b, -1.57 + [-0.08, 0.1, 0, -0.12][v], h, 3.6, 2, c, rings(5), [], 0.62).sort((a, e) => a[1] - e[1]); for (const [i, [tx, ty]] of tips.entries()) { if (i % 5 === 4) { line(tx, ty, tx, ty - 5, tone(c, 0.3)); continue; } const w = int(3, 5), l = int(2, 5); line(tx, ty, tx, ty + l, tone(c, -0.3)); drop(tx, ty + l, w, w * 2 + 1, i % 3 === 1 ? tone(p, 0.16) : p); }
  },
  function threads(x, b, v) { // a bone crook hung with loops of thread
    const h = [44, 38, 48, 41][v], d = v % 2 ? -1 : 1; lump(x, b - 2, 9, 4, '#c08a84', layers, { rag: 0.2, k: 0.06 });
    bar([[x, b - 2, 2.8], [x - d, b - h * 0.6, 2.3], [x + d * 3, b - h + 4, 2], [x + d * 11, b - h, 1.9], [x + d * 17, b - h + 6, 1.6], [x + d * 17, b - h + 13, 0.9]], BONE, gristle, { rag: 0 }); if (v > 1) bar([[x, b - h * 0.5, 1.9], [x - d * 9, b - h * 0.68, 1.5], [x - d * 12, b - h * 0.62, 1]], BONE, gristle, { rag: 0 });
    const t = (X, Y, w, l, c) => { const P = Array.from({ length: 13 }, (_, k) => [X - w + w * k / 6, Y + (1 - (k / 6 - 1) ** 2) * l]); for (let k = 1; k < 13; k++) line(P[k - 1][0] + 1, P[k - 1][1] + 1, P[k][0] + 1, P[k][1] + 1, tone(c, -0.5)); for (let k = 1; k < 13; k++) line(...P[k - 1], ...P[k], k % 3 ? c : tone(c, 0.4)); }; for (let i = 3; i >= 0; i--) t(x + d * (8 + i % 2), b - h + 3 + i, 7 - i % 2 * 2, 9 + i * 7 + v, i % 2 ? '#8680b4' : THREAD);
    for (let i = 0; i < 4; i++) { const y = b - h * 0.34 - i * 3; rect(x - 4, y, 8, 2, i % 2 ? '#8680b4' : THREAD); rect(x - 4, y + 2, 8, 1, '#2c2440'); } dot(x + d * 17, b - h + 14, '#fffaf0');
  },
  function jelly(x, b, v) { // slabs of jelly, one sagging over the next
    const n = [4, 3, 4, 3][v], C = ['#7a58a0', '#4c4c90', '#a8a050', '#64488c']; let y = b, o = 0; const W = [17, 14, 12, 8];
    for (let i = 0; i < n; i++) { const w = W[i] + int(-1, 1), h = [11, 11, 10, 9][i], c = C[(i + v) % 4], X = x + o; for (let k = -w + 2; k < w; k += int(3, 5)) { const l = int(1, 4); rect(X + k, y - 1, 2, l, tone(c, -0.3)); } poly([[X - w + 4, y - h], [X + w - 5, y - h - 1], [X + w - 1, y - h * 0.6], [X + w + 1, y - 2], [X + w - 3, y], [X - w + 2, y + 1], [X - w - 1, y - 3], [X - w + 1, y - h * 0.6]], c, (q, r, k) => (r > y - 4 ? tone(k, -0.18) : r < y - h + 3 ? tone(k, 0.12) : k), { rag: 0.16 }); rect(X - w + 5, y - h + 3, 5, 1, tone(c, 0.6)); rect(X - w + 4, y - h + 4, 2, 2, tone(c, 0.6)); y -= h - 1; o += int(-3, 3); }
    for (const a of [-3, 2]) { line(x + o + a, y, x + o + a * 2, y - 7, '#4c4c90'); rect(x + o + a * 2 - 1, y - 9, 3, 3, '#d8dc78'); }
  },
  function fat(x, b, v) { // butter-yellow cells heaped up in their skins
    const rows = [[5, 4, 3, 1], [4, 4, 2], [5, 3, 3, 2], [4, 3, 1]][v]; rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * 9 + (r % 2 ? 2 : -1), Y = b - 5 - r * 8, c = pick(['#ecd0a0', '#e2bc8c', '#f4e0b8']), R = 4.4 + rnd() * 1.8; lump(X + rnd() * 3 - 1.5, Y + rnd() * 2, R, R - 0.2, c, (q, k, e) => (q > X + 1 && k > Y + 1 ? tone(e, -0.14) : e), { rag: 0, n: 4, k: 0.04 }); rect(X - 3, Y - 3, 2, 2, '#fff6d8'); } }); for (const a of [-1, 1]) line(x + a * 9, b, x + a * 13, b - 6, '#b06c5c', 2);
  },
];
// ---- low things you can pick up
const LOW = [
  (x, b, v) => { for (const [a, r, q] of [[[-6, 5, 5], [5, 6, 6]], [[1, 8, 6]], [[-9, 4, 4], [8, 5, 5], [0, 6, 6]], [[-4, 7, 7], [7, 4, 4]]][v]) { lump(x + a, b - q, r, q, ['#8e2e3e', '#a23a42'][q % 2], wound(4), { rag: 0, k: 0.05 }); if (r > 5) rect(x + a - 1, b - q * 2 - 1, 4, 2, GRISTLE); } },
  (x, b, v) => { for (const [a, e, w, h] of [[[-9, 0, 9, 6], [1, 0, 8, 7], [-5, -6, 9, 6]], [[-6, 0, 11, 6]], [[-11, 0, 8, 5], [-2, 0, 11, 8]], [[-7, 0, 8, 9], [2, 0, 7, 5]]][v]) quad(x + a, b + e - h, w, h, '#7c2c60', (q, r, c) => ((r + e) % 3 === 0 ? tone(c, -0.2) : c), { rag: 0 }); rect(x - 3, b - 11, 3, 1, '#d8607c'); },
  (x, b, v) => { for (const [e, w] of [[0, 11], [-3, 8], [-6, 5]].slice(0, 2 + v % 2)) poly([[x - w + e % 2, b + e], [x - w - 1, b + e - 2], [x - w + 3, b + e - 4], [x + w - 4, b + e - 4], [x + w + 1, b + e - 2], [x + w - 2, b + e]], ['#8c4048', '#a05058', '#b86c6a'][-e / 3], grain, { rag: 0.2 }); },
  (x, b, v) => { lump(x, b - 5, 10 + v % 2 * 2, 6, '#8a8646', bands(b - 11, 12, ['#c4bc62', '#a29a4c', '#6e5a72']), { rag: 0.1, k: 0.05 }); rect(x - 5, b - 9, 4, 1, '#f4f0b4'); rect(x - 6, b - 8, 2, 1, '#f4f0b4'); },
  (x, b, v) => { for (const [a, r] of [[[-6, 4], [4, 6]], [[0, 5]], [[-8, 3], [1, 5], [9, 3]], [[-3, 6], [7, 3]]][v]) { lump(x + a, b - r, r, r, '#d8a878', null, { rag: 0, n: 3.4, k: 0.03 }); rect(x + a - 2, b - r - 2, 3, 3, '#fff2dc'); } },
];
function cilia(x, b, v, c) { for (let i = -8; i <= 8; i++) { const h = 5 + Math.floor(hash(i, v, 211) * 9) - Math.abs(i) * 0.4, t = i % 3 === 0 ? tone(c, 0.24) : i % 2 ? tone(c, -0.24) : c, k = (hash(i, v, 212) - 0.5) * 5; for (let j = 0; j < h; j++) dot(x + i + Math.round(k * (j / h) ** 2), b - j, j > h - 3 ? tone(t, 0.44) : t); } }

// ---- what each country grows for itself
const OWN = [
  [ // muscle
    function strap(x, b, v) { for (const [i, o] of [[0, -0.4], [1, 1], [2, -1.6], [3, 2.1], [4, -2.7], [5, 3]].slice(0, 4 + v)) { const s = Math.sign(o), L = 38 - Math.abs(o) * 8 + int(-2, 2), ex = x + o * 7, c = ['#e07a58', '#d0644e', '#e89070'][i % 3], d = Math.abs(o) > 0.5 ? int(5, 10) : 1; bar([[x + o, b, 2], [x + o * 2, b - L * 0.55, 3.2], [ex - s * 2, b - L, 3.1], [ex + s * 5, b - L + d, 2]], c, (q, r, k) => { const m = Math.round(q - x - (b - r) * o * 0.14 + 400) % 4; return m === 0 ? tone(k, -0.2) : m === 1 ? tone(k, 0.14) : k; }, { rag: 0.16 }); quad(ex + s * 5 - 2, b - L + d, 4, 3, GRISTLE, null, { rag: 0 }); } },
    function reeds(x, b, v) { for (let i = 0; i < 6 + v; i++) { const o = (i - 3) * 4 + int(-1, 1), h = int(14, 34 - Math.abs(i - 3) * 3), k = Math.round(o * 0.25), c = tone(GRISTLE, i % 2 ? -0.14 : 0); for (let j = 0; j <= h; j++) { const q = x + o + Math.round(k * j / h); dot(q - 1, b - j, tone(c, -0.55)); dot(q, b - j, j % 7 === 0 ? tone(c, -0.36) : tone(c, 0.2)); dot(q + 1, b - j, j % 7 === 0 ? tone(c, -0.36) : c); dot(q + 2, b - j, tone(c, -0.55)); } const q = x + o + k; quad(q - 1, b - h - 5, 3, 6, '#d2503e', null, { rag: 0 }); dot(q - 1, b - h - 5, '#ffb890'); } },
    function boulder(x, b, v) { // a hard knot, no two bound the same way
      const [w, h, k] = [[17, 9, 0.35], [12, 13, -0.6], [21, 10, -0.3], [15, 11, 0.8], [18, 7, 0.2]][v], c = ['#a83e3a', '#8e2e3a', '#b8483e', '#9a343a', '#c0543e'][v]; if (v === 2) lump(x + 12, b - 15, 9, 7, tone(c, 0.06), wound(5, 0.6), { rag: 0.2, n: 2.7 }); lump(x, b - h, w, h, c, wound(6, k), { rag: 0.24, k: 0.08, n: 2.7 });
      if (v === 0) poly([[x - 3, b - h * 2 + 1], [x + 6, b - h * 2], [x + 9, b - h], [x + 6, b - h + 3], [x + 2, b - h - 2]], GRISTLE, gristle, { rag: 0.2 }); if (v === 1) quad(x - 5, b - 27, 10, 5, GRISTLE, gristle, { rag: 0.2 }); if (v === 2) for (const a of [-9, 1]) quad(x + a, b - 20, 4, 20, GRISTLE, gristle, { rag: 0.16 });
      if (v === 3) { lump(x - 14, b - 5, 7, 5, tone(c, 0.12), wound(5, -0.5), { rag: 0.2 }); lump(x + 15, b - 4, 6, 4, tone(c, 0.1), wound(5, 0.5), { rag: 0.2 }); } if (v === 4) for (const [a, l] of [[-10, 9], [-6, 14], [-2, 11], [4, 13], [9, 8]]) { line(x + a, b - 13, x + a * 1.3, b - 13 - l, GRISTLE, 2); line(x + a + 2, b - 12, x + a * 1.3 + 2, b - 12 - l, '#7c4840'); }
    },    function cup(x, b, v) { const h = [12, 17, 9][v]; bar([[x, b, 2.4], [x + v - 1, b - h, 2]], RED[1], rings(4), { rag: 0 }); const y = b - h; poly([[x - 3, y], [x - 15, y - 8], [x - 13, y - 13], [x - 5, y - 9], [x, y - 3]], tone(GRISTLE, -0.1), gristle, { rag: 0.12 }); poly([[x + 3, y], [x + 15, y - 9], [x + 12, y - 14], [x + 4, y - 9], [x, y - 3]], tone(GRISTLE, -0.18), gristle, { rag: 0.12 }); poly([[x - 5, y - 2], [x - 6, y - 14], [x, y - 19], [x + 6, y - 14], [x + 5, y - 2], [x, y + 2]], GRISTLE, gristle, { rag: 0.12 }); line(x, y - 15, x, y - 4, '#c06858'); },
  ],
  [ // vein fields
    function lacebush(x, b, v) { const c = ['#a064cc', '#7a78d8', '#c45ca0'][v], h = [22, 27, 18][v]; lace(x + 1, b - h - 1, 17, 13, tone(c, -0.36), v); fork(x, b, -1.57, h * 0.5, 2.4, 2, '#5c4494', rings(4), [], 0.6); lace(x - 2, b - h, 18 - v, 13, c, v + 5); },
    function beads(x, b, v) { for (let i = 0; i < 4 + v; i++) { const d = i % 2 ? 1 : -1, L = 9 + i * 3, h = int(14, 26), c = i % 3 ? '#6e62c4' : '#9a5cc0'; let n = 0; for (let t = 0; t <= 1; t += 0.02) { const q = x + d * L * t * t, r = b - Math.sin(t * 2.3) * h; dot(q, r, c); dot(q + 1, r, tone(c, -0.4)); if (t > 0.3 && Math.floor(t * 7.2) > n) { n = Math.floor(t * 7.2); rect(q - 1, r - 1, 4, 4, '#3a1c50'); rect(q - 1, r - 1, 3, 3, n % 2 ? '#ff86a8' : '#d85c9c'); dot(q - 1, r - 1, '#ffe0e8'); } } } },
    function stubs(x, b, v) { for (const [o, h, w] of [[-9, 15, 4], [8, 11, 4.5], [0, 22, 5], [13, 6, 3.4], [-14, 7, 3]].slice(0, 3 + v)) { const c = pick(['#7a5cc0', '#8c4ca8', '#5e5cba']); quad(x + o - w, b - h, w * 2, h, c, rings(5), { rag: 0 }); lump(x + o, b - h, w + 1.4, 2.6, tone(c, 0.3), null, { rag: 0, k: 0 }); lump(x + o, b - h, w - 1.2, 1.3, '#c03058', null, { rag: 0, k: 0, edge: '#3c1030' }); } },
    function comb(x, b, v) { const h = [30, 24, 35][v], c = ['#5868c8', '#8c58c4', '#6a50b4'][v]; for (let j = 5; j < h; j += 4) { const w = (1 - Math.abs(j / h - 0.45) * 1.3) * 16; for (const d of [-1, 1]) { line(x, b - j, x + d * w, b - j - w * 0.5, tone(c, d < 0 ? 0.24 : -0.2)); line(x, b - j + 1, x + d * w, b - j - w * 0.5 + 1, tone(c, -0.44)); rect(x + d * w, b - j - w * 0.5 - 1, 2, 2, '#c89cf0'); } } bar([[x, b, 1.8], [x, b - h, 1]], '#4a3a88', rings(4), { rag: 0 }); },
  ],
  [ // scar plains
    function slab(x, b, v) { const [w, h] = [[18, 13], [13, 19], [22, 9], [16, 8], [19, 16]][v], c = ['#cc9c90', '#c08c88', '#d4a698', '#c49494', '#b88482'][v]; if (v === 3) poly([[x + 2, b - 12], [x + 4, b - 20], [x + 14, b - 21], [x + 17, b - 10]], tone(c, 0.05), layers, { rag: 0.3 }); if (v === 4) { rect(x - 9, b - 9, 14, 2, '#625c8c'); rect(x - 7, b - 5, 13, 2, '#625c8c'); } poly([[x - w, b], [x - w + 2, b - h * 0.6], [x - w * 0.5, b - h], [x + w * 0.7, b - h - 1], [x + w, b - h * 0.4], [x + w - 1, b]], c, layers, { rag: 0.3 }); poly([[x - w + 3, b - h * 0.62], [x - w * 0.5, b - h - 3], [x + w * 0.66, b - h - 4], [x + w - 2, b - h * 0.6], [x + w * 0.3, b - h * 0.45], [x - w * 0.4, b - h * 0.42]], '#e8c8b2', weave, { rag: 0.2 }); },
    function bristle(x, b, v) { lump(x, b - 4, 12, 5, '#c48c88', weave, { rag: 0.2, k: 0.05 }); for (let i = 0; i < 9 + v * 2; i++) { const o = (i - 4 - v) * 2.4, h = int(14, 28); const ex = x + o * 1.9; line(x + o * 0.7 + 1, b - 6, ex + 1, b - 6 - h, '#7c5450'); line(x + o * 0.7, b - 6, ex, b - 6 - h, i % 3 ? BONE : '#fff0dc'); } },
    function pins(x, b, v) { const P = [[-11, 26, 4], [0, 34, -3], [10, 22, 3]].slice(0, 2 + (v > 0)); let was = null; for (const [o, h, k] of P) { bar([[x + o, b, 1], [x + o + k, b - h, 1.5]], BONE, null, { rag: 0 }); quad(x + o + k - 3, b - h - 4, 6, 4, ['#b8586c', '#8a84b4', '#d8a868'][(v + o + 11) % 3], null, { rag: 0 }); if (was) for (let i = 0; i < 3; i++) { const y0 = b - 8 - i * 5, y1 = y0 - 3; line(was, y0 + 1, x + o + 2, y1 + 1, '#3c3658'); line(was, y0, x + o + 2, y1, '#8680b4'); } was = x + o + 1; } },
    function curl(x, b, v) { const w = [15, 11, 18][v]; poly([[x - w, b], [x - w + 1, b - 6], [x + w - 6, b - 8], [x + w, b - 3], [x + w - 2, b]], '#d8aa9c', weave, { rag: 0.2 }); lump(x + w - 6, b - 9, 6, 6, '#eed4be', (q, r, c) => { const d = Math.max(Math.abs(q - x - w + 6), Math.abs(r - b + 9)); return Math.floor(d) % 3 === 1 ? tone(c, -0.36) : c; }, { rag: 0, n: 3.4, k: 0.02 }); if (v !== 1) lump(x - w + 4, b - 7, 5, 5, '#e2c0ac', (q, r, c) => (Math.floor(Math.max(Math.abs(q - x + w - 4), Math.abs(r - b + 7))) % 3 === 1 ? tone(c, -0.36) : c), { rag: 0, n: 3.4, k: 0.02 }); },
  ],
  [ // bruise marsh
    function sag(x, b, v) { for (const [o, h, w] of [[-9, 14, 9], [9, 20, 11], [0, 30, 13]].slice(v === 1 ? 1 : 0)) { bar([[x + o * 0.5, b, 1.8], [x + o, b - h, 1.5]], '#8a7e88', grain, { rag: 0 }); const X = x + o, y = b - h; poly([[X - w, y + 9], [X - w - 1, y + 3], [X - w * 0.6, y - 4], [X + w * 0.3, y - 5], [X + w, y], [X + w + 1, y + 7], [X + w - 3, y + 4], [X + w * 0.4, y + 6], [X, y + 3], [X - w * 0.5, y + 6]], SOUR, bands(y - 5, 13, ['#b8b058', '#969048', '#6c5674', '#46407c']), { rag: 0.2 }); rect(X - w * 0.5, y - 2, 4, 1, '#ece8a4'); } },
    function drips(x, b, v) { for (let i = 0; i < 3 + v; i++) { const d = i % 2 ? 1 : -1, w = 8 + i * 3, h = 16 + i * 5, c = '#5a5088'; for (let t = 0; t <= 1; t += 0.03) rect(x + d * w * t, b - Math.sin(t * 1.9) * h, 2, 2, t > 0.5 ? tone(c, 0.2) : c); drop(x + d * w, b - h * 0.94, 3, 9, i % 2 ? '#3c4080' : '#b0a850'); } },
    function mould(x, b, v) { for (let i = -11; i <= 11; i++) { const h = (1 - (i / 13) ** 2) * (12 + v * 4) + int(-2, 2); for (let j = 0; j < h; j++) { const k = hash(x + i, j, 221 + v); dot(x + i, b - j, j > h - 2 ? '#d4d47c' : k < 0.2 ? '#5c5a34' : k > 0.75 ? '#a8a852' : j < h * 0.4 ? '#6c6a3c' : '#86843f'); } } for (const [a, h] of [[-6, 22], [3, 28], [8, 19]]) { line(x + a, b - 6, x + a, b - h, '#5c5a34'); rect(x + a - 1, b - h - 2, 3, 3, '#7c5c9c'); dot(x + a - 1, b - h - 2, '#c8a8e0'); } },
    function bubs(x, b, v) { for (const [a, r, q] of [[-9, 7, 6], [8, 8, 7], [0, 10, 9]].slice(v === 2 ? 1 : 0)) { lump(x + a, b - q, r, q, '#6a548c', bands(b - q * 2, q * 2, [['#8c78a8', '#6c5490', '#4a4280', '#343870'], ['#bcb45c', '#9a9448', '#746050', '#4c4070']][(v + r) % 2]), { rag: 0.1, k: 0.05, n: 2.7 }); rect(x + a - r * 0.5, b - q * 1.6, 3, 1, '#f0ecc8'); rect(x + a - r * 0.6, b - q * 1.6 + 1, 1, 2, '#f0ecc8'); } },
  ],
];
const SIZE = [66, 66];
/** A tall growth (kind 0 to 4), a low one (5 to 9) or cilia (10). */
export const growth = (kind, v, b) => picture(`corona grow ${kind} ${v} ${kind === 10 ? b : ''}`, ...(kind < 5 ? SIZE : [34, 24]), () => { if (kind < 5) TALL[kind](33, 62, v); else if (kind < 10) LOW[kind - 5](17, 21, v); else cilia(17, 21, v, ['#d0705c', '#9a74d8', '#e0bca4', '#8c8a4c'][b]); });
/** What a country grows for itself: kind 0 to 3, three of each. */
export const plant = (b, kind, v0) => { const v = (b === 0 && kind === 2) || (b === 2 && kind === 0) ? v0 % 5 : v0 % 3; return picture(`corona own ${b} ${kind} ${v}`, 56, 50, () => OWN[b][kind](28, 47, v)); };
/** A pulse tree with so many bulbs left. */
export const pulse = (bulbs, glow, b, v) => picture(`corona pulse ${bulbs} ${glow} ${b} ${v}`, 52, 60, () => {
  const x = 26, B = 57, d = v ? -1 : 1, c = PIPE[b]; for (const s of [-1, 1]) bar([[x + s * 9, B, 1.2], [x + s * 3, B - 5, 2]], c, rings(4), { rag: 0 });
  bar([[x, B, 3.4], [x - d * 4, B - 13, 2.8], [x + d * 3, B - 26, 2.5], [x - d, B - 38, 2]], c, rings(5), { rag: 0.1 });
  [[15, -24, 14], [-16, -31, 10], [2, -50, 20]].forEach(([a, e, from], i) => {
    const X = x + a * d, Y = B + e; bar([[x + (i === 0 ? -2 : 1) * d, B - from - 6, 1.7], [x + a * d * 0.7, Y + 11, 1.4], [X, Y + 6, 1.2]], c, rings(4), { rag: 0 }); if (i >= bulbs) { rect(X - 1, Y + 3, 3, 3, tone(c, -0.4)); return; }
    lump(X, Y, 5.6 + (glow ? 1 : 0), 5.6 + (glow ? 1 : 0), glow ? '#ffc860' : '#f09a48', (q, r, k) => (Math.abs(q - X) + Math.abs(r - Y) < 4 ? '#fff0b8' : k), { rag: 0, n: 3.6, k: 0.02, edge: '#6a2430' }); rect(X - 1, Y + 6, 3, 2, tone(c, -0.3));
  });
});
