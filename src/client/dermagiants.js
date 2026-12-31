// The giants of Derma, two or three to each kind of skin. GIANT[kind](thing) gives [key, width, height, paint] in dots,
// its foot in the middle of the lower edge (four dots up).

import * as K from './dots.js';
import * as S from '../sim/derma.js';
import { RAMP } from './dermaskin.js';
import { body, smooth as crease, flat, shaft, strand, collar, sunk, HAIR } from './dermaflora.js';

const { tone, hash, noise, raw, rect, lump, poly, inPoly, part } = K;
const mk = (name, w, h, f) => t => [`derma ${name} ${t.v} ${t.r} ${Math.sign(t.lean)}`, w, h, () => f(w >> 1, h - 4, t, RAMP[t.r], Math.sign(t.lean) || 1)];
const mod = (a, b) => a - Math.floor(a / b) * b;
/** A cut-square oval of one colour (or of c(i, j)). */
const oval = (x, y, rx, ry, c, n = 2.6) => { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if (Math.abs(i / rx) ** n + Math.abs(j / ry) ** n <= 1) { const v = typeof c === 'string' ? c : c(i, j); if (v) raw(x + i, y + j, v); } };
/** The near lip of a hole: skin that stands up in front of what comes out of it. */
const lip = (x, y, rx, ry, R) => { for (let i = -Math.ceil(rx); i <= rx; i++) { const Y = y + Math.round(ry * Math.sqrt(Math.max(0, 1 - (i / (rx + 0.6)) ** 2))); raw(x + i, Y, i < rx * 0.3 ? R[8] : R[7]); raw(x + i, Y + 1, i < rx * 0.6 ? R[7] : R[5]); raw(x + i, Y + 2, i < 0 ? R[5] : R[4]); } };
/** Points along a smooth curve through the given [x, y, half width]. */
function curve(p) {
  const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.4); for (let k = 0; k < n; k++) { const t = k / n, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); out.push([f(0), f(1), Math.max(0.6, f(2))]); } } return out;
}
/** A flat shape with a thickness: copies of it stepping back by (dx, dy), then its face. side(k), face(x, y): colours. */
function slab(pts, n, dx, dy, side, face, edge) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)), w = x1 - x0 + 1, m = new Uint8Array(w * (y1 - y0 + 1)), is = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && m[(y - y0) * w + x - x0];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inPoly(pts, x + 0.5 + (hash(x >> 1, 1, 9) < 0.12 ? 1 : 0), y + 0.5)) m[(y - y0) * w + x - x0] = 1;
  const put = (ox, oy, f, e) => { for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (is(x, y)) { if (f) raw(x + ox, y + oy, f(x, y)); } else if (e && (is(x - 1, y) || is(x + 1, y) || is(x, y - 1) || is(x, y + 1))) raw(x + ox, y + oy, e); };
  put(n * dx, n * dy, null, edge); put(0, 0, null, edge); for (let k = n; k > 0; k--) { put(k * dx, k * dy, null, edge); } for (let k = n; k > 0; k--) put(k * dx, k * dy, () => side(k));
  put(0, 0, face, edge); return is;
}

/** Rolls of skin heaped on each other, the far one highest. */
const rolls = mk('rolls', 132, 84, (x, b, t, R, s) => {
  const set = [[[24, -47, 32, 15], [-22, -42, 36, 16], [20, -27, 38, 14], [-26, -18, 32, 15], [12, -11, 45, 11]], [[-24, -46, 30, 16], [20, -40, 38, 17], [-12, -26, 46, 13], [30, -17, 26, 14], [-20, -11, 38, 11]], [[-4, -52, 40, 14], [32, -36, 26, 16], [-28, -31, 30, 17], [16, -20, 42, 14], [-22, -10, 36, 10]], [[28, -38, 28, 17], [-14, -40, 42, 16], [-32, -17, 26, 15], [14, -17, 44, 15]]][t.v];
  // one body: where a nearer roll begins, the one behind it goes dark, without a line between
  const col = HAIR[t.r][0], E = set.map(([dx, dy, rx, ry], k) => ({ X: x + dx * s, Y: b + dy, rx, ry, k })), sits = (e, i, j) => Math.abs((i - e.X) / e.rx) ** 2.6 + Math.abs((j - e.Y - Math.sin(i * 0.09 + e.k * 2) * 1.6) / e.ry) ** 2.6 <= 1;
  const front = (i, j) => { for (let k = E.length - 1; k >= 0; k--) if (sits(E[k], i, j)) return E[k]; return null; };
  for (const q of [-0.4, 0.3]) shaft(strand(E[1].X + q * E[1].rx, E[1].Y - E[1].ry * 0.6, 27, 1.8, s * 9, 0.2), col);
  part((i, j) => !!front(i, j), [x - 62, b - 72, x + 62, b + 2], R[5], (i, j) => {
    const e = front(i, j); if (!e) return R[5];
    const l = (i - e.X) / e.rx * 0.5 + (j - e.Y) / e.ry * 0.86 + (noise(i, j, 7, 3) - 0.5) * 0.24; let v = 5 + (l < -0.8 ? 3 : l < -0.5 ? 2 : l < -0.15 ? 1 : l < 0.3 ? 0 : l < 0.62 ? -1 : -2) + crease(i, j);
    for (const [n, d] of [[1, 4], [3, 3], [6, 1]]) { const o = front(i, j + n); if (o && o.k > e.k) { v = Math.min(v, 5 - d); break; } }
    return R[clamp(v)];
  }, { ...flat, edge: R[0] });
});const WAX = ['#6a5030', '#a8884e', '#cdb274', '#e6d49c', '#f6eccc'];
/** A pore pushed up like a chimney, with a curl of old wax coming out. */
const pore = mk('pore', 86, 62, (x, b, t, R, s) => {
  const top = b - 32, tex = body(R, x, b - 16, 38, 20, crease);
  poly([[x - 38, b], [x - 35, b - 8], [x - 27, b - 14], [x - 21, b - 27], [x - 15, b - 33], [x + 15, b - 33], [x + 20, b - 26], [x + 27, b - 13], [x + 36, b - 7], [x + 38, b]], R[5], tex, { ...flat, edge: R[1], rag: 0.2 });
  oval(x, top, 14, 4.4, (i, j) => (j < -1 ? R[2] : j < 1 ? R[1] : R[0]));
  const p = []; for (let i = 0; i <= 60; i++) { const u = i / 60; p.push([x + s * (Math.sin(u * 5.2) * 9 * u + u * 5), top + 2 - u * 24 + Math.max(0, u - 0.7) * 30, 4.4 - u * 1.6]); }
  for (const [X, Y, w] of p) rect(X - w - 1, Y - w - 1, 2 * w + 2, 2 * w + 2, WAX[0]);
  p.forEach(([X, Y, w], i) => { rect(X - w, Y - w, 2 * w, 2 * w, i % 9 < 2 ? WAX[1] : WAX[2]); rect(X - w, Y - w, w, w, i % 9 < 2 ? WAX[2] : WAX[3]); }); const [X, Y] = p[60]; raw(X - 2, Y - 2, WAX[4]); raw(X - 1, Y - 2, WAX[4]);
  lip(x, top, 16, 4.6, R);
});
/** One very old hair, as thick as a tower, split at the end. */
const elder = mk('elder', 150, 166, (x, b, t, R, s) => {
  const col = HAIR[t.r][t.v % HAIR[t.r].length], q = x - s * 26;
  collar(R, q, b, 10.5, (X, Y) => {
    const a = strand(X, Y, 150, 10.5, s * 66, 0.1, 0, 0.62), [ex, ey, ew] = a[a.length - 1];
    for (const [dx, dy, n, k] of [[0.86, 0.5, 46, 0.6], [0.5, 0.96, 60, 0.74], [-0.04, 0.9, 40, 0.5]]) { const p = []; for (let i = 0; i <= n; i++) { const u = i / n; p.push([ex + s * (dx * i + u * u * 6), ey - dy * i + u * u * (dx > 0.8 ? 14 : 3), Math.max(0.7, ew * k * (1 - u))]); } shaft(p, col); }
    shaft(a, col);
  });
  collar(R, q + s * 30, b - 3, 4, (X, Y) => shaft(strand(X, Y, 52, 4, s * 26, 0.3), col));
});

// ---- the scalp
/** Three hairs that somebody plaited. Nobody says who. */
const braid = mk('braid', 70, 154, (x, b, t, R, s) => {
  const col = HAIR[t.r][t.v % 3], cols = [col, tone(col, 0.1), tone(col, -0.14)], H = 118, P = 48;
  collar(R, x, b, 11, (X, Y) => {
    const at = (h, k) => { const u = h / H, a = h / P * Math.PI * 2 + k * 2.094; return [X + Math.sin(a) * (7.6 - u * 3.2) + s * 9 * u * u, Y - h, 5.4 - u * 1.9, Math.cos(a)]; };
    const parts = []; for (let k = 0; k < 3; k++) { let run = null; for (let h = 0; h <= H; h++) { const p = at(h, k), front = p[3] > -0.15; if (run && run.front === front && h < H) run.p.push(p); else { if (run) { run.p.push(p); parts.push(run); } run = { front, k, p: [p] }; } } }
    parts.sort((m, n) => m.front - n.front || n.p[0][1] * -1 + m.p[0][1]); for (const q of parts) if (q.p.length > 2) shaft(q.p, cols[q.k]);
    const [ex, ey] = [X + s * 9, Y - H]; for (const [d, l, k] of [[-1, 20, 0], [1.1, 24, 1], [0.1, 30, 2]]) shaft(strand(ex + d * 2, ey, l, 3, d * 13 + s * 5, 0.22), cols[k]);
    for (let j = 0; j < 9; j++) for (let i = -8; i <= 8; i++) raw(ex + i, ey + 1 + j + Math.round(2 - (i / 8) ** 2 * 2), Math.abs(i) === 8 || j === 0 || j === 8 ? '#28505c' : j % 3 === 0 ? '#3a6c74' : i < -3 ? '#b0d6cc' : i < 3 ? '#7ab0ac' : '#4e868a'); // the band that holds it
  });
});
/** A hair with pale eggs glued to it; some have hatched. */
const nits = mk('nits', 92, 122, (x, b, t, R, s) => {
  const col = HAIR[t.r][(t.v + 1) % 3], q = x - s * 12, E = ['#5a4a3a', '#9a8458', '#c8b27c', '#e4d6a6', '#fbf6da'];
  collar(R, q, b, 6, (X, Y) => {
    const p = strand(X, Y, 106, 6, s * 38, 0.14); shaft(p, col);
    for (let k = 0; k < 7; k++) {
      const n = Math.floor(p.length * (0.2 + k * 0.105)), [px, py, w] = p[n], d = k % 2 ? 1 : -1, ex = px + d * (w + 4), ey = py - 5;
      lump(px + d * (w + 1), py + 3, 4.4, 2.6, WAX[1], null, { edge: WAX[0], n: 2.6, ph: 1 });
      lump(ex, ey, 5, 8, E[2], body(E.concat(E.slice(3), ['#ffffff', '#ffffff']), ex, ey, 5, 8, (i, j) => (mod(j, 4) === 0 ? -1 : 0), 2), { ...flat, edge: E[0], n: 2.6, k: 0.02, ph: k });
      oval(ex, ey - 6, 3.4, 1.6, E[4]); raw(ex - 2, ey - 2, '#ffffff'); raw(ex - 2, ey - 1, '#ffffff');
    }
  });
});
/** A giant hair cut through long ago: bark outside, wood inside, a dark pith. */
const stump = mk('stump', 74, 60, (x, b, t, R) => {
  const col = HAIR[t.r][t.v % 3], c = [tone(col, -0.62), tone(col, -0.3), col, tone(col, 0.2), tone(col, 0.4), tone(col, 0.6)], top = b - 38;
  lump(x, b - 6, 33, 9, R[5], body(R, x, b - 6, 33, 9), { ...flat, edge: R[1], ph: t.v });
  for (let y = top; y <= b - 5; y++) { const w = 21 + Math.round((y - top) / 34 * 3), bow = i => Math.round(5 * Math.sqrt(Math.max(0, 1 - (i / w) ** 2))); for (let i = -w - 1; i <= w + 1; i++) { const Y = y + bow(i) - 2, u = i / w, m = mod(Y + Math.round(Math.abs(mod(i + 60, 14) - 7) * 0.8), 9); raw(x + i, Y, Math.abs(i) > w ? c[0] : m < 1 ? c[0] : m < 2 && u < 0.4 ? c[4] : u < -0.7 ? c[3] : u < -0.3 ? c[3] : u < 0.35 ? c[2] : c[1]); } }
  oval(x, top - 1, 23, 8, c[0]); oval(x, top - 2, 21.4, 7, (i, j) => { const d = Math.hypot(i / 21.4, j / 7) + (noise(i + 40, j * 3 + 40, 6, t.v) - 0.5) * 0.1; return d < 0.2 ? '#241824' : d < 0.28 ? c[1] : mod(d, 0.155) < 0.045 ? c[2] : hash(Math.floor(Math.atan2(j * 3, i) * 9), 3, t.v) < 0.12 ? c[2] : i + j * 2 < -6 ? c[5] : c[4]; });
  lip(x, b - 9, 25, 7, R);
});

// ---- the freckled quarter
const MOLE = ['#24141c', '#3c2226', '#522e2c', '#683e34', '#764838', '#825240', '#90604c', '#ab7d66', '#caa288'];
const cobble = (x, y) => { // knobs of every size, crowded together
  const ci = Math.floor(x / 11), cj = Math.floor(y / 8); let a = 1e9, b = 1e9, dx = 0, dy = 0, h = 0;
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const ex = x - (i + 0.1 + 0.8 * hash(i, j, 32)) * 11, ey = (y - (j + 0.1 + 0.8 * hash(i, j, 33)) * 8) * 1.25, d = Math.max(Math.abs(ex), Math.abs(ey)) * 0.5 + Math.hypot(ex, ey) * 0.5; if (d < a) { b = a; a = d; dx = ex; dy = ey; h = hash(i, j, 31); } else if (d < b) b = d; }
  const e = b - a, l = dx * 0.5 + dy * 0.86; return e < 1.3 ? -2 : (l < -1.2 && e < 4.4 ? 1 : l > 1.4 && e < 3.4 ? -1 : 0) + (h < 0.24 ? -1 : h > 0.8 ? 1 : 0);
};
/** A mole as big as a house, cobbled all over, with hairs of its own. */
const mole = mk('mole', 116, 100, (x, b, t, R, s) => {
  const [W, H, d] = [[48, 27, 0], [44, 31, 6], [49, 24, -8], [41, 29, 4]][t.v];
  lump(x, b - 7, 51, 10, R[5], body(R, x, b - 7, 51, 10, crease), { ...flat, edge: R[1], ph: t.v });
  for (const [dx, l] of [[-0.3, 34], [0.12, 40], [0.45, 28]]) shaft(strand(x + dx * W, b - H * 1.6, l, 2.6, s * l * 0.4, 0.2), '#4a2a22');
  if (t.v % 2) lump(x + d * 3, b - H * 0.8 - 8, W * 0.66, H * 0.8, MOLE[5], body(MOLE, x + d * 3, b - H - 6, W * 0.7, H, cobble), { ...flat, edge: MOLE[0], ph: 2, n: 2.8 });
  lump(x, b - H - 3, W, H, MOLE[5], body(MOLE, x, b - H - 3, W, H, cobble), { ...flat, edge: MOLE[0], ph: t.v * 2, n: 2.7, k: 0.07 });
  for (let i = -W + 2; i < W - 1; i++) { const y = b - 4 + Math.round(4 * Math.sqrt(Math.max(0, 1 - (i / W) ** 2))) - 2; raw(x + i, y, i < 0 ? R[7] : R[5]); raw(x + i, y + 1, i < 0 ? R[6] : R[4]); if (hash(i >> 1, 1, 33) < 0.5) raw(x + i, y - 1, R[3]); }
});
/** A flat brown mole you could hold a dance on, with a beaded rim. */
const flatmole = mk('flat', 108, 52, (x, b, t, R) => {
  const M = MOLE.map(c => K.mix(c, '#8a3a24', 0.22));
  lump(x, b - 7, 48, 10, R[5], body(R, x, b - 7, 48, 10, crease), { ...flat, edge: R[1], ph: t.v });
  lump(x, b - 14, 43, 13, M[3], body(M, x, b - 14, 43, 13, (i, j) => (mod(i, 6) < 1 ? -1 : 0), 3), { ...flat, edge: M[0], ph: t.v, n: 3, k: 0.05 });
  lump(x, b - 24, 41, 13, M[6], (i, j) => { const e = Math.abs((i - x) / 41) ** 2.8 + Math.abs((j - b + 24) / 13) ** 2.8; return e > 0.72 ? M[mod(i + j * 2, 7) < 1.2 ? 3 : i - x + (j - b + 24) * 2 < 0 ? 8 : 6] : M[clamp(5 + Math.round((noise(i, j, 14, t.v + 8) - 0.5) * 5))]; }, { ...flat, edge: M[0], ph: t.v, n: 3, k: 0.05 });
});
const clamp = v => (v < 0 ? 0 : v > 8 ? 8 : v);
/** A tag of skin: a bag that hangs from its own thin stalk. */
const tag = mk('tag', 76, 96, (x, b, t, R, s) => {
  const furrow = (i, j) => (mod(i + Math.round((noise(i, j, 12, 3) - 0.5) * 5), 8) < 1 ? -2 : mod(i, 8) < 3 ? 1 : 0);
  collar(R, x - s * 6, b, 5, (X, Y) => {
    const p = curve([[X, Y, 5], [X - s * 3, Y - 26, 3.6], [X, Y - 52, 4], [X + s * 10, Y - 70, 6], [X + s * 20, Y - 68, 9]]); shaft(p, R[4], { plain: 1 });
    const cx = X + s * 17, cy = Y - 46; lump(cx, cy, 16, 25 + t.v * 1.5, R[5], body(R, cx, cy, 16, 26, furrow), { ...flat, edge: R[0], n: 2.6, ph: t.v, k: 0.06 });
    oval(cx - 6, cy - 12, 3, 4, R[8]); oval(cx + 1, Y - 69, 9, 4, R[7]);
  });
});

// ---- the goosebump fields
const foot = (x, y, l) => (l > 0.42 && mod(x + Math.round(noise(x, y, 9, 4) * 4), 7) < 1 ? -2 : crease(x, y));
function dome(x, b, w, h, R, s, k, hair) {
  lump(x, b - 6, w * 1.12, 8, R[5], body(R, x, b - 6, w * 1.12, 8), { ...flat, edge: R[1], ph: k });
  if (hair) shaft(strand(x + s * 2, b - h * 1.86, hair, 3.4, s * hair * 0.5, 0.2), HAIR[S.GOOSE][k % 3]);
  lump(x, b - h - 1, w, h, R[5], body(R, x, b - h, w, h, foot), { ...flat, edge: R[0], n: 4.2, k: 0.05, ph: k });
  if (hair) { oval(x + s * 2, b - h * 1.8, 7, 2.6, R[2]); lip(x + s * 2, b - h * 1.8, 7, 2, R); shaft(strand(x + s * 2, b - h * 1.8, hair, 3.4, s * hair * 0.5, 0.2, 0, 0.3), HAIR[S.GOOSE][k % 3]); lip(x + s * 2, b - h * 1.8, 7, 2, R); }
}
/** A goosebump: a dome cut square, with its hair standing on end. */
const bump = mk('bump', 78, 96, (x, b, t, R, s) => dome(x, b, 29 + t.v, 21 + t.v * 2, R, s, t.v, 40 + t.v * 5));
const bumps = mk('bumps', 118, 104, (x, b, t, R, s) => { dome(x + s * 5, b - 17, 27, 25, R, s, 1, 44); dome(x - s * 28, b - 5, 20, 15, R, s, 2, t.v % 2 ? 26 : 0); dome(x + s * 25, b, 23, 17 + t.v, R, s, 3, t.v % 2 ? 0 : 30); });
/** One that has come to a head: a cap of old wax, running over. */
const wax = mk('wax', 84, 76, (x, b, t, R) => {
  dome(x, b, 32, 24, R, 1, t.v, 0);
  const drip = [5, 11, 7, 16, 9, 13, 6]; lump(x, b - 48, 19, 9, WAX[2], body([WAX[0], WAX[0], WAX[1], WAX[1], WAX[2], WAX[2], WAX[3], WAX[3], WAX[4]], x, b - 46, 19, 13), { ...flat, edge: WAX[0], n: 3.4, k: 0.06, ph: t.v });
  drip.forEach((d, i) => { const X = x - 18 + i * 5.4, l = d + (hash(i, t.v, 5) * 5 | 0); for (let j = 0; j < l; j++) { const w = j > l - 3 ? 4 : 3; rect(X - (w - 3), b - 44 + j, w + 1, 1, WAX[0]); rect(X, b - 44 + j, w - 1, 1, WAX[2]); raw(X, b - 44 + j, WAX[3]); } rect(X - 1, b - 44 + l, 5, 1, WAX[0]); });
  rect(x - 11, b - 54, 7, 2, WAX[4]); rect(x - 13, b - 52, 3, 2, WAX[4]);
});

// ---- scar country
const STEEL = ['#23243a', '#3c4056', '#5a6076', '#7a8296', '#98a2b2', '#b4bec8', '#ccd4da', '#e4eaea', '#ffffff'];
/** A surgeon's staple, tall enough to walk under. */
const staple = mk('staple', 94, 82, (x, b, t, R) => {
  for (const d of [-34, 34]) { lump(x + d, b - 4, 9, 5.5, R[3], body(R, x + d, b - 4, 9, 5.5, null, 4), { ...flat, edge: R[0], ph: d }); oval(x + d, b - 6, 6, 2.6, R[0]); }
  const lit = (i, j) => { const h = b - j; return (h < 22 && noise(i, j, 5, 6) > 0.35 + h / 40 ? ['#6a3a34', '#8a5040', '#a86850'][Math.floor(hash(i >> 1, j >> 1, 3) * 3)] : null); };
  for (const d of [-34, 34]) for (let j = b - 62; j <= b - 5; j++) for (let i = -5; i <= 5; i++) raw(x + d + i, j, Math.abs(i) === 5 ? STEEL[0] : lit(x + d + i, j) ?? STEEL[i < -2 ? 7 : i < 1 ? 5 : i < 3 ? 4 : 2]);
  for (let j = -7; j <= 7; j++) for (let i = -40; i <= 40; i++) { const c = Math.max(0, Math.abs(i) - 34) + Math.max(0, 7 - (7 - Math.abs(j))) * 0.4; if (c > 6.4) continue; const e = Math.abs(j) === 7 || c > 5.4; raw(x + i, b - 64 + j, e ? STEEL[0] : j < -4 ? STEEL[8] : j < 0 ? (mod(i + j, 31) < 9 ? 7 : 6) && STEEL[mod(i - j, 31) < 9 ? 8 : 6] : j < 4 ? STEEL[4] : STEEL[2]); }
  for (const d of [-34, 34]) lip(x + d, b - 6, 7, 2.6, R);
});
const THREAD = '#453a54';
/** Scar that never stopped growing: pale, shining lobes with the old stitches sunk in. */
const keloid = mk('keloid', 112, 66, (x, b, t, R, s) => {
  const M = RAMP[11], set = [[[-20, -30, 24, 16], [16, -36, 27, 17], [-32, -14, 20, 13], [30, -15, 22, 14], [0, -17, 30, 16]], [[8, -38, 30, 15], [-24, -26, 24, 17], [28, -20, 24, 16], [-8, -13, 38, 12]], [[-6, -34, 36, 17], [30, -22, 20, 17], [-32, -17, 20, 15], [4, -13, 34, 12]], [[-18, -40, 20, 13], [14, -31, 30, 17], [-26, -20, 26, 16], [22, -13, 30, 12]]][t.v];
  set.forEach(([dx, dy, rx, ry], k) => { const X = x + dx * s, Y = b + dy; lump(X, Y, rx, ry, M[5], body(M, X, Y, rx, ry, (i, j, l) => (l < -0.3 && l > -0.62 && mod(i + k * 9, 23) < 12 ? 3 : 0), 4), { ...flat, edge: M[0], n: 2.7, k: 0.06, ph: k + t.v }); });
  for (const [dx, y0, y1] of [[-16, -34, -8], [4, -40, -6], [23, -33, -7]]) { for (let j = y0; j <= y1; j++) { const X = x + dx * s + Math.round(Math.sin((j - y0) / (y1 - y0) * Math.PI) * 4); rect(X - 1, b + j, 4, 1, '#1e1626'); raw(X, b + j, j % 3 ? '#6a5660' : '#3e3040'); raw(X + 1, b + j, j % 3 ? '#54424e' : '#2c2230'); } oval(x + dx * s + 1, b + y1 + 1, 4, 2, M[1]); }
});
/** The knot at the end of somebody's sewing: two loops and two cut ends, as high as a house. */
const loop = mk('loop', 84, 96, (x, b, t, R, s) => {
  const o = { ply: 1 }, y = b - 44;
  for (const d of [-14, 14]) { lump(x + d, b - 4, 10, 5.5, R[4], body(R, x + d, b - 4, 10, 5.5, null, 4), { ...flat, edge: R[1], ph: d }); oval(x + d, b - 6, 6, 2.4, R[0]); }
  shaft(curve([[x - 14, b - 5, 4], [x - 13, b - 22, 4], [x - 4, y + 5, 4]]), THREAD, o); shaft(curve([[x + 14, b - 5, 4], [x + 12, b - 20, 4], [x + 4, y + 5, 4]]), THREAD, o);
  shaft(curve([[x + s * 2, y, 3.6], [x + s * 12, y - 22, 3.6], [x + s * 22, y - 40, 3.4], [x + s * 32, y - 44, 3]]), THREAD, o);
  shaft(curve([[x - 3, y, 4], [x - 18, y - 20, 4], [x - 33, y - 22, 4], [x - 36, y - 6, 4], [x - 24, y + 4, 4], [x - 4, y + 1, 4]]), THREAD, o); shaft(curve([[x + 3, y, 4], [x + 16, y - 17, 4], [x + 31, y - 18, 4], [x + 35, y - 2, 4], [x + 22, y + 7, 4], [x + 4, y + 2, 4]]), THREAD, o);
  shaft(curve([[x - s * 2, y, 3.6], [x - s * 6, y - 20, 3.6], [x - s * 3, y - 36, 3.2]]), THREAD, o);
  lump(x, y, 9, 8, tone(THREAD, 0.08), (i, j, c) => (mod(i + j, 5) < 1 ? tone(c, -0.5) : mod(i + j, 5) < 2 && i < x + 2 ? tone(c, 0.3) : c), { edge: '#1e1626', n: 3, ph: 1 });
  for (const d of [-14, 14]) lip(x + d, b - 6, 7, 2.4, R);
});

// ---- the dry quarter
const strata = R => k => R[[3, 6, 5, 2, 7, 5, 4, 2, 6, 5, 3][k % 11]];
/** A sheet of dead skin peeling up and over like a wave of slate. */
const curl = mk('curl', 104, 84, (x, b, t, R, s) => {
  const F = [[-34, 0], [-33, -22], [-26, -42], [-12, -56], [6, -60], [22, -54], [31, -42], [31, -31], [24, -25], [16, -29], [19, -36], [14, -43], [4, -46], [-8, -42], [-16, -32], [-20, -18], [-19, 0]].map(([p, q]) => [x + s * p + s * 6, b + q * (0.92 + t.v * 0.05)]);
  const f2 = [[-6, 0], [-4, -12], [4, -24], [15, -29], [24, -24], [25, -17], [19, -14], [15, -18], [9, -13], [6, 0]].map(([p, q]) => [x + s * p + s * 17, b + q]);
  slab(F, 11, -s * 2, -1.1, strata(R), (i, j) => { const e = noise(i, j, 9, 5); return R[clamp(6 + (mod(Math.hypot(i - x - s * 4, (j - b + 22)) + e * 2, 6) < 1 ? -3 : e > 0.62 ? 1 : 0))]; }, R[0]);
  slab(f2, 6, -s * 2, -1, strata(R), (i, j) => R[mod(Math.hypot(i - x - s * 28, j - b + 10), 5) < 1 ? 3 : 7], R[0]);
  for (let i = -38; i < 40; i++) if (hash(i >> 1, 2, t.v) < 0.5) raw(x + i, b + 1, R[2]);
});
/** Flakes that have come loose and lie in a heap, one on the other. */
const flakes = mk('flakes', 84, 78, (x, b, t, R, s) => {
  let y = b - 7; const n = 6 + t.v % 2;
  for (let k = 0; k < n; k++) {
    const rx = 30 - k * 3 + (hash(k, t.v, 21) - 0.5) * 9, ry = 7.5 - k * 0.4, X = x + s * (hash(k, t.v, 22) - 0.5) * 13 + s * k, th = 4 + Math.floor(hash(k, t.v, 23) * 3), tilt = (hash(k, t.v, 24) - 0.5) * 0.22;
    const inn = (i, j) => { const u = Math.abs((i - X) / rx), v = Math.abs((j - y - (i - X) * tilt) / ry); return u ** 3 + v ** 2.4 + (noise(i, j, 6, k) - 0.5) * 0.4 <= 1; };
    for (let j = Math.floor(y - ry - 8); j <= y + ry + 8 + th; j++) for (let i = Math.floor(X - rx - 3); i <= X + rx + 3; i++) {
      if (inn(i, j)) { raw(i, j, !inn(i - 1, j - 1) ? R[8] : R[clamp((k === n - 1 ? 6 : 5) + (noise(i, j, 11, k + 9) > 0.6 ? 1 : 0) + (mod(i * 0.3 + j + k * 3, 9) < 0.8 ? -1 : 0))]); continue; }
      let q = 0; for (let m = 1; m <= th; m++) if (inn(i, j - m)) { q = m; break; }
      if (q) raw(i, j, q === th ? R[0] : [R[7], R[4], R[5], R[3], R[4], R[2]][q - 1]); else if (inn(i + 1, j) || inn(i - 1, j) || inn(i, j + 1)) raw(i, j, R[1]);
    }
    y -= th + 1.6;
  }
});
/** Dead grey hair, broken off at every height. */
const crag = mk('crag', 100, 116, (x, b, t, R, s) => {
  const G = HAIR[S.DRY];
  for (const [dx, dy, L, w, q, to, k] of [[-13, -7, 120, 5.4, -30, 0.55, 1], [11, -8, 130, 6, 34, 0.7, 2], [0, -4, 150, 7, 12, 0.66, 0], [-20, 0, 100, 4.4, -44, 0.42, 2], [18, 0, 110, 5, 50, 0.38, 1]]) collar(R, x + s * dx, b + dy, w, (X, Y) => shaft(strand(X, Y, L, w, s * q, 0.02, 0, to + (t.v % 2) * 0.05), G[k], { cut: k + t.v + 1 }));
});

// ---- the thin blue place
const V = RAMP[10];
const tube = (p, c = V[5]) => shaft(curve(p), c, { plain: 1, shine: V[8] });
/** Veins knotted up out of the skin. */
const knot = mk('knot', 104, 78, (x, b, t, R, s) => {
  lump(x, b - 6, 42, 9, R[5], body(R, x, b - 6, 42, 9), { ...flat, edge: R[1], ph: t.v });
  sunk(() => b - 5, () => {
  tube([[x - s * 34, b - 4, 5], [x - s * 32, b - 30, 5.4], [x - s * 14, b - 52, 6], [x + s * 10, b - 58, 6], [x + s * 28, b - 44, 6], [x + s * 27, b - 20, 6], [x + s * 10, b - 10, 5]], V[4]);
  tube([[x + s * 36, b - 3, 4.4], [x + s * 41, b - 22, 5], [x + s * 24, b - 36, 6], [x - s * 6, b - 36, 6.6], [x - s * 24, b - 22, 6], [x - s * 18, b - 6, 5]]);
  tube([[x - s * 4, b - 2, 5], [x - s * 8, b - 18, 6], [x + s * 6, b - 30, 6.4], [x + s * 18, b - 20, 6], [x + s * 16, b - 2, 5]], V[6]);
  tube([[x - s * 26, b - 40, 2.4], [x - s * 37, b - 49, 2], [x - s * 43, b - 40, 1.4], [x - s * 45, b - 24, 1]], '#8a62a8');
  });
  for (const d of [-34, 36, -18, 13]) lip(x + s * d, b - 7, 7, 2.6, R);
});
/** A blister as wide as a room. Something lies curled up in the water. */
const blister = mk('blister', 94, 60, (x, b, t, R, s) => {
  const B = RAMP[12].map(c => K.mix(c, '#a89cd8', 0.42)), cy = b - 25;
  lump(x, b - 7, 41, 10, R[5], body(R, x, b - 7, 41, 10), { ...flat, edge: R[1], ph: t.v });
  const p = curve([[x + s * 14, cy + 9, 2], [x + s * 17, cy - 3, 4.4], [x + s * 5, cy - 8, 5.4], [x - s * 8, cy - 1, 5], [x - s * 7, cy + 9, 4], [x + s * 3, cy + 10, 2.6], [x + s * 5, cy + 4, 1]]);
  lump(x, cy, 37, 23, B[5], (i, j) => { const l = (i - x) / 37 * 0.5 + (j - cy) / 23 * 0.86, e = Math.abs((i - x) / 37) ** 3 + Math.abs((j - cy) / 23) ** 3; let c = 5 + (l < -0.5 ? 1 : l > 0.5 ? 1 : l > 0.2 ? 0 : -1); if (e > 0.8) c = l < 0 ? 7 : 3; for (const [px, py, w] of p) if (Math.hypot(i - px, j - py) < w) { c = Math.hypot(i - px + 1, j - py + 1.4) < w * 0.5 ? 3 : 2; break; } return B[c]; }, { ...flat, edge: B[0], n: 3, k: 0.04, ph: t.v });
  for (const [dx, dy, w, h] of [[-23, -13, 12, 3], [-27, -10, 4, 6], [-6, -16, 5, 2], [24, 11, 6, 2]]) rect(x + dx, cy + dy, w, h, '#f4f8ff');
  for (let i = -38; i <= 38; i++) { const y = b - 9 + Math.round(6 * Math.sqrt(1 - (i / 39) ** 2)); raw(x + i, y, i < 8 ? R[8] : R[6]); raw(x + i, y + 1, i < 0 ? R[6] : R[4]); if (mod(i + 60, 6) < 1) raw(x + i, y + 2, R[3]); }
});
/** A vein that leaves the skin and dives back in: a gate. */
const arch = mk('arch', 100, 92, (x, b, t, R, s) => {
  for (const d of [-35, 35]) { lump(x + d, b - 5, 13, 7, R[5], body(R, x + d, b - 5, 13, 7), { ...flat, edge: R[1], ph: d }); oval(x + d, b - 8, 9, 3, R[1]); }
  tube([[x + s * 6, b - 72, 3], [x + s * 18, b - 84, 2.6], [x + s * 32, b - 84, 2], [x + s * 43, b - 70, 1.6], [x + s * 45, b - 52, 1]], V[6]);
  sunk(() => b - 6, () => tube([[x - 35, b - 7, 7.6], [x - 35, b - 34, 7.2], [x - 24, b - 62, 7.6], [x, b - 73, 8.2], [x + 24, b - 62, 7.6], [x + 35, b - 34, 7.2], [x + 35, b - 7, 7.6]]));
  tube([[x - s * 27, b - 58, 2.4], [x - s * 40, b - 62, 2], [x - s * 45, b - 48, 1.6], [x - s * 42, b - 34, 1]], '#8a62a8');
  for (const d of [-35, 35]) lip(x + d, b - 8, 10, 3.4, R);
});

// ---- the nail coast
const H = RAMP[S.NAIL], SKIN = RAMP[S.FAIR];
const quick = (x, b, w, t) => { lump(x, b - 6, w, 9, SKIN[4], body(SKIN, x, b - 6, w, 9, crease), { ...flat, edge: SKIN[0], ph: t.v }); lump(x + 3, b - 2, w * 0.86, 5, SKIN[5], body(SKIN, x + 3, b - 2, w * 0.86, 5), { ...flat, edge: SKIN[1], ph: t.v + 2 }); };
/** A nail standing up out of its bed, ridged, chipped at the top, a moon at its root. */
const nail = mk('nail', 90, 108, (x, b, t, R, s) => {
  const w = 27 + t.v % 2 * 3, h = 86 + t.v * 3, l = s * 9, chip = [[-0.35, 6], [0.1, 1], [0.3, 8], [-0.1, 4]][t.v];
  const P = [[x - w, b - 4], [x - w + l * 0.4, b - h * 0.5], [x - w * 0.94 + l, b - h * 0.84], [x - w * 0.6 + l, b - h * 0.97], [x + chip[0] * w - 4 + l, b - h], [x + chip[0] * w + l, b - h + chip[1]], [x + chip[0] * w + 5 + l, b - h - 1], [x + w * 0.6 + l, b - h * 0.96], [x + w * 0.95 + l, b - h * 0.82], [x + w + l * 0.4, b - h * 0.5], [x + w, b - 4]];
  slab(P, 5, s * 1.4, -0.8, k => H[k === 1 ? 7 : k % 2 ? 3 : 4], (i, j) => {
    const up = (b - j) / h, c = (i - x - l * up * 1.05) / w, rib = mod((c + 1) * w, 6), k = Math.floor((c + 1) * w / 6);
    if (up < 0.27 - c * c * 0.16) return H[c < -0.4 ? 8 : c < 0.5 ? 8 : 7]; if (up > 0.9 && noise(i, j, 7, 2) > 0.35) return H[c < 0.4 ? 8 : 6];
    return H[clamp(5 + (c < -0.72 ? 2 : c < -0.3 ? 1 : c < 0.3 ? 0 : c < 0.7 ? -1 : -2) + (rib < 1 ? -1 : rib < 2 && hash(k, 2, t.v) > 0.4 ? 1 : 0) + (mod(j + Math.round(c * c * 7), 29) < 1 && hash(k, j >> 3, 5) < 0.7 ? -1 : 0))];
  }, H[0]);
  quick(x, b, 34, t);
});
/** A nail nobody ever cut: it has grown round and round like a ram's horn. */
const horn = mk('horn', 100, 96, (x, b, t, R, s) => {
  const p = [], cx = x + s * 6, cy = b - 50; p.push([x - s * 30, b - 5, 12], [x - s * 33, b - 24, 12]);
  for (let k = 0; k <= 13 + t.v; k++) { const a = Math.PI * (1.04 + k * 0.17), r = 35 - k * 2.1; p.push([cx + s * Math.cos(a) * r, cy + Math.sin(a) * r * 0.92, 11.6 - k * 0.72]); }
  shaft(curve(p), '#b8946c', { ring: 6 }); quick(x - s * 26, b, 22, t);
  collar(SKIN, x + s * 24, b, 5, (X, Y) => shaft(curve([[X, Y, 6], [X + s * 3, Y - 13, 5], [X + s * 11, Y - 22, 3], [X + s * 20, Y - 22, 1]]), '#b8946c', { ring: 5 }));
});
/** Hangnails: a row of horn thorns out of one raw ridge. */
const spikes = mk('spikes', 100, 86, (x, b, t, R, s) => {
  lump(x, b - 9, 38, 9, SKIN[4], body(RAMP[9], x, b - 9, 38, 9, crease), { ...flat, edge: SKIN[0], ph: t.v });
  for (const [dx, L, w, q] of [[-22, 46, 6, 14], [16, 60, 7, 26], [-4, 74, 8.6, 20], [28, 38, 5.6, 22], [-31, 27, 4.6, 6], [8, 32, 5, 16]].slice(0, 5 + t.v % 2)) { const X = x + s * dx, Y = b - 9 + Math.abs(dx) % 5; sunk(() => Y + 1, () => shaft(strand(X, Y, L, w, s * q, 0.16, 0, 1, 0.8), ['#a8837c', '#b8946c', '#9c7a80', '#c0a078'][t.v], { ring: 7 })); lip(X, Y - 1, w + 2, 2.6, SKIN); }
});

// ---- where you land
/** An ear, as tall as a house of four floors, standing in the skin and listening. */
const ear = mk('ear', 112, 122, (x, b, t, R, s) => {
  const o = { plain: 1, shine: R[8] }, P = p => curve(p.map(([a, c, w]) => [x + s * a, b + c, w]));
  lump(x - s * 2, b - 6, 34, 9, R[5], body(R, x, b - 6, 34, 9, crease), { ...flat, edge: R[1], ph: 2 });
  const out = [[-16, -6], [-25, -30], [-32, -56], [-34, -80], [-25, -101], [-6, -112], [16, -109], [33, -94], [40, -72], [38, -50], [28, -34], [20, -20], [11, -5]].map(([a, c]) => [x + s * a, b + c]);
  poly(out, R[4], (i, j) => R[clamp(4 + (noise(i, j, 16, 5) > 0.6 ? 1 : 0) + crease(i, j) - ((i - x) * s > 8 ? 1 : 0))], { ...flat, edge: R[0], rag: 0.1 }); // the shell of it
  lump(x - s * 3, b - 50, 19, 23, R[2], (i, j) => { const l = (i - x) / 19 * 0.4 + (j - b + 50) / 23 * 0.8; return R[l < -0.5 ? 1 : l < 0 ? 2 : l < 0.4 ? 3 : 4]; }, { bare: true, light: 0, shade: 0, n: 2.4, k: 0.05, ph: 1 }); // the bowl
  oval(x - s * 8, b - 49, 8, 11, (i, j) => (i * s + j < -4 ? '#3a1c2a' : '#24121e'));
  for (const [dx, dy, L, q] of [[-9, -44, 24, 17], [-5, -47, 19, 22], [-12, -46, 17, 6]]) shaft(strand(x + s * dx, b + dy, L, 1.5, s * q, 0.42), '#5c3a34', { plain: 1 }); // hair in the canal
  shaft(P([[27, -92, 3], [13, -88, 5], [4, -79, 5.6], [9, -66, 6], [21, -58, 6], [23, -42, 5.4], [11, -29, 5], [-3, -25, 4]]), R[5], o); // the inner ridge
  shaft(P([[14, -100, 2.4], [6, -92, 4], [3, -82, 5]]), R[5], o);
  shaft(P([[-13, -62, 3], [-25, -72, 5.6], [-29, -88, 6.4], [-17, -103, 6.8], [2, -109, 7], [21, -103, 7], [34, -88, 7], [38, -67, 6.6], [34, -46, 6], [27, -32, 5], [22, -22, 4]]), R[5], o); // the rolled rim
  lump(x - s * 20, b - 47, 7.4, 11, R[6], body(R, x - s * 20, b - 47, 7.4, 11, crease), { ...flat, edge: R[1], n: 2.4, ph: 3 }); // the flap before the hole
  lump(x + s * 3, b - 15, 16, 14, R[5], body(R, x + s * 3, b - 15, 16, 14, crease), { ...flat, edge: R[1], n: 2.5, ph: 4 }); // the lobe
  for (const [a, w] of [[-16, 11], [3, 13], [18, 9]]) lip(x + s * a, b - 7, w, 3, R);
});

export const GIANT = { ear, rolls, pore, elder, braid, nits, stump, mole, flat: flatmole, tag, bump, bumps, wax, staple, keloid, loop, curl, flakes, crag, knot, blister, arch, nail, horn, spikes };
