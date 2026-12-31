// What stands on Stormloom's islands. The wind has only ever blown one way here, so everything leans to the right:
// sail trees with ribbed leaves, plated pines, trees that grow kites, stones worn into hooks and rings, wind harps,
// mooring masts with torn cloth, mineral chimneys; pods with a light in them; trunks of lightning glass.
// Pictures only, 4 pixels a dot, painted once and kept (dots.js).

import * as K from './dots.js';

const { tone, mix, hash, noise, dot, rect, line, poly, quad, bar, part, segd, picture, stamp, get, rough } = K;
const of = (list, v) => list[((v % list.length) + list.length) % list.length];

// ---- what they are made of
const twist = (x, y, c) => { const k = (((x + y * 0.8) % 9) + 9) % 9; return k < 1 ? tone(c, -0.36) : k < 2 ? tone(c, 0.2) : hash(x >> 1, y >> 2, 11) < 0.16 ? tone(c, -0.14) : c; };
const COURSE = [0, 6, 13, 17, 25, 31, 36, 44];
/** Stone in courses, each a different height, the seams worn deep. */
const strata = (x, y, c) => {
  const q = y + Math.floor(noise(x, 3, 13, 12) * 4) + 440, a = ((q % 44) + 44) % 44; let k = 0; while (a >= COURSE[k + 1]) k++; const m = a - COURSE[k], id = k + Math.floor(q / 44) * 7, h = hash(id, 1, 13), t = tone(c, h < 0.3 ? -0.14 : h > 0.68 ? 0.1 : 0), w = 11 + (id * 5) % 8, e = (((x + id * 9) % w) + w) % w;
  return m === 0 ? tone(t, -0.36) : m === 1 ? tone(t, 0.22) : e === 0 && hash(Math.floor((x + id * 9) / w), id, 14) < 0.55 ? tone(t, -0.24) : m === 4 && e > 3 && e < 8 && h > 0.5 ? tone(t, -0.14) : t;
};
/** Needles combed flat: rows of strands, dark under each. */
const strands = (x, y, c) => { const s = Math.floor(y + 400 - x * 0.14), r = Math.floor(s / 4), m = s - r * 4, q = x + Math.floor(hash(r, 1, 15) * 40) + 300, l = Math.floor(q / 11), e = q - l * 11, h = hash(l, r, 16); return m === 3 && e > 1 ? tone(c, -0.34) : m === 0 && e > 2 && e < 8 ? tone(c, 0.26) : h < 0.26 ? tone(c, -0.12) : h > 0.8 ? tone(c, 0.1) : c; };
const crusty = (x, y, c) => { const r = Math.floor((y + 400 + (hash(x >> 2, 2, 17) * 2 | 0)) / 6), m = (y + 400 + (hash(x >> 2, 2, 17) * 2 | 0)) % 6, h = hash(Math.floor((x + r * 5) / 5), r, 18); return m === 5 ? tone(c, -0.38) : m === 0 ? tone(c, 0.34) : h < 0.24 ? tone(c, -0.13) : h > 0.84 ? tone(c, 0.14) : c; };

const BARK = ['#8c6a5c', '#7d6060', '#967460'], ROCK = ['#847292', '#7a6a80', '#8c7a8a'];
const SAIL = [['#c2604e', '#d17a58'], ['#a94a5c', '#c4686a'], ['#cf8450', '#dc9c60'], ['#b7565a', '#c97262'], ['#9c4a68', '#b86470']];
const PINE = ['#2f706c', '#387c6a', '#2a6474', '#43806a', '#347668'];

/** One leaf like a sail: a bent spar with a ribbed skin under it, torn at the end the wind leaves by. */
function sail(rx, ry, L, h, col, lit, sd) {
  const spar = [[rx, ry, 1.9], [rx + L * 0.2, ry - h * 0.62, 1.7], [rx + L * 0.52, ry - h * 0.95, 1.4], [rx + L * 0.86, ry - h * 0.84, 1.1], [rx + L * 1.04, ry - h * 0.6, 0.7]], cut = (k, a) => a * (0.8 + hash(k, sd, 21) * 0.4);
  const tail = [[rx + L * 1.04, ry - h * 0.6], [rx + L * 0.9, ry - h * cut(1, 0.42)], [rx + L * 0.98, ry - h * 0.24], [rx + L * 0.8, ry - h * cut(2, 0.12)], [rx + L * 0.84, ry + h * 0.07], [rx + L * 0.6, ry + h * cut(3, 0.06)], [rx + L * 0.5, ry + h * 0.2], [rx + L * 0.24, ry + h * 0.08]];
  for (const [n, [x, y]] of tail.entries()) if (n % 2 === 0) { // shreds that stream away
    const len = L * (0.12 + hash(n, sd, 22) * 0.2); for (let a = 0; a < len; a++) { const Y = y + Math.sin(a * 0.3 + n) * 1.6 + a * 0.12, w = a < len * 0.6 ? 2 : 1; rect(x + a - 3, Y, 1, w, a % 5 === 0 ? tone(col, -0.3) : lit); rect(x + a - 3, Y + w, 1, 1, tone(col, -0.55)); }
  }
  poly([...spar.map(p => [p[0], p[1]]), ...tail.slice(1)], col, (x, y, c) => {
    const d = Math.hypot(x - rx, (y - ry) * 1.1), a = (Math.atan2(y - ry, x - rx) + 1.42) / 1.72 * 6.5, f = a - Math.floor(a), i = Math.floor(a), wide = d * 0.26, m = Math.floor(d + hash(i, sd, 23) * 9) % 12;
    let t = d > L * 0.66 ? lit : i % 2 ? c : tone(c, -0.08); if (f * wide < 1.1) return tone(c, -0.42); if (f * wide < 2.2) return tone(t, 0.22);
    if (m === 0) return tone(t, -0.24); return hash(i, Math.floor((d + hash(i, sd, 23) * 9) / 12), 24) < 0.3 ? tone(t, -0.1) : t;
  }, { rag: 0.4, shade: 0.24 });
  bar(spar, BARK[0], (x, y, c) => (x % 7 === 0 ? tone(c, -0.36) : c));
}
/** A sail tree. s is its size, 1 is about four people tall. */
function sailTree(x, b, v, s) {
  const [col, lit] = of(SAIL, v), bark = of(BARK, v), r = rough(0.24), H = 60 * s, P = u => [x + (Math.sin(u * 5.2 + v) * 3.4 + u * u * 16) * s, b - u * H];
  const leaf = (u, L, h, n) => { const [a, c] = P(u); sail(a, c, L * s, h * s, n % 2 ? col : tone(col, -0.1), n % 2 ? lit : tone(lit, -0.06), v * 9 + n); };
  const plan = [[[0.42, 32, 17], [0.72, 36, 19], [0.98, 27, 18]], [[0.5, 36, 20], [0.95, 33, 21]], [[0.38, 27, 15], [0.62, 34, 17], [0.86, 32, 16], [1.04, 21, 13]], [[0.56, 30, 19], [0.8, 38, 18], [1.02, 23, 16]], [[0.46, 38, 18], [0.78, 28, 20], [1, 31, 15]]][v % 5];
  leaf(...plan[0], 0); if (plan[2]) leaf(...plan[2], 2);
  for (const [dx, w] of [[-12, 3], [10, 2.6], [-6, 2.2], [15, 1.8]]) bar([[x + dx * s, b, w * s * 0.6], [x + dx * 0.4 * s, b - 5 * s, w * s], [x, b - 13 * s, w * s]], tone(bark, -0.12), twist);
  const trunk = (off, w, c) => bar([0, 0.2, 0.4, 0.6, 0.8, 1].map(u => { const [a, y] = P(u); return [a + Math.sin(u * 7 + off * 3) * off * s, y, w * (1 - u * 0.62) * s]; }), c, twist);
  trunk(0, 5.4, bark); trunk(2.4, 2.6, tone(bark, 0.16));
  leaf(...plan[1], 1); if (plan[3]) leaf(...plan[3], 3);
  rough(r);
}
/** A pine the wind has shaved: bare on the side it blows from, all its plates streaming out behind. */
function pineTree(x, b, v) {
  const col = of(PINE, v), bark = tone(of(BARK, v + 1), -0.1), h = [62, 52, 70, 57, 47][v], lean = [20, 25, 16, 28, 22][v], r = rough(0.3), T = u => [x - 4 * Math.sin(u * 3) + lean * u * u, b - h * u];
  const n = [6, 5, 7, 5, 5][v], plate = (i, back) => { const u = 0.36 + i / (n - 1) * 0.62, [X, y] = T(u), L = (47 - i * 27 / n) * (0.76 + hash(i, v, 31) * 0.4), t = 5.4 - i * 0.4, dy = -L * 0.05, c = tone(col, back ? -0.2 : i % 2 ? 0.06 : -0.04);
    if ((i % 2 === 0) !== back) return; poly([[X - 5, y + 1], [X - 2, y - t * 0.8], [X + L * 0.3, y - t - 1], [X + L * 0.7, y - t + dy], [X + L, y - 2 + dy * 2], [X + L * 1.12, y + dy * 2], [X + L * 0.86, y + 1 + dy], [X + L * 0.9, y + 3], [X + L * 0.62, y + 2], [X + L * 0.56, y + 5], [X + L * 0.34, y + 3], [X + L * 0.22, y + 5], [X + 1, y + 3]], c, strands, { rag: 0.5 }); };
  for (let i = 0; i < n; i++) plate(i, true);
  bar([[...T(0), 4.6], [...T(0.24), 3.6], [...T(0.5), 2.8], [...T(0.76), 2.2], [...T(1), 1.2]], bark, twist); for (const d of [-9, 8]) bar([[x + d, b, 1.6], [x - 1, b - 8, 2.4]], bark, twist);
  for (const [u, L] of [[0.3, 8], [0.52, 7], [0.7, 5]]) { const [X, y] = T(u); bar([[X, y, 1.4], [X - L, y - 3, 0.7]], bark); } // dead stumps, on the side the wind comes from
  for (let i = 0; i < n; i++) plate(i, false);
  rough(r);
}
/** A leaf like a kite, on its own cord, with a knotted tail. */
function kiteLeaf(x, y, s, c, sd) {
  const a = [[x - 9 * s, y + s], [x - s, y - 9 * s], [x + 13 * s, y - 2 * s], [x + 2 * s, y + 9 * s]]; let q = x + 8 * s, w = y + 5 * s;
  for (let i = 0; i < 20 * s; i++) { const Y = w + Math.sin(i * 0.36 + sd) * 2.4 + i * 0.1; dot(q + i, Y, tone(c, -0.5)); if (i % 7 === 5) { rect(q + i - 1, Y - 2, 2, 2, tone(c, 0.3)); rect(q + i - 1, Y + 1, 2, 2, c); dot(q + i + 1, Y - 2, tone(c, -0.5)); dot(q + i + 1, Y + 2, tone(c, -0.5)); } }
  poly(a, c, (X, Y, k) => { const u = (X - x) * 0.3 - (Y - y), z = (X - x) + (Y - y) * 0.2; return Math.abs(u) < 0.8 || Math.abs(z) < 0.8 ? tone(k, -0.4) : (u > 0) === (z > 0) ? tone(k, 0.16) : Math.floor(Math.abs(u) + Math.abs(z)) % 6 === 0 ? tone(k, -0.16) : k; }, { rag: 0.2 });
}
function kiteTree(x, b, v) {
  const h = [52, 60, 46, 56, 64][v], bark = tone(of(BARK, v), 0.08), col = of(['#d9b866', '#e0c890', '#cfa75c', '#d8c07c', '#e2b978'], v), top = [x + 20, b - h];
  const T = [[x, b, 3.6], [x - 5, b - h * 0.34, 2.8], [x - 1, b - h * 0.68, 2.2], [x + 8, b - h * 0.92, 1.8], [top[0], top[1], 1.4], [x + 30, b - h + 5, 0.8]]; bar(T, bark, twist); for (const d of [-8, 7]) bar([[x + d, b, 1.2], [x - 1, b - 8, 1.8]], bark, twist);
  const spots = [[30, -h + 15, 1], [36, -h + 38, 0.86], [17, -h + 28, 0.8], [47, -h + 3, 0.92], [52, -h + 25, 0.7]].slice(0, 3 + (v % 3));
  for (const [dx, dy] of spots) line(x + 12 + dx * 0.2, b - h + 2, x + dx - 6, b + dy, tone(bark, -0.42)); spots.forEach(([dx, dy, s], i) => kiteLeaf(x + dx, b + dy, s, i % 2 ? tone(col, -0.08) : col, i + v));
}

// ---- stone
const lichen = (x, y, c, k, t) => (noise(x, y, 7, k) > 0.8 ? (hash(x, y, k) < 0.2 ? '#c4a86c' : '#ae9462') : t(x, y, c));
function skirt(x, b, w, c = '#6a9a5c') { for (let i = -w; i < w; i++) { const h = 1 + Math.floor(hash(i + x, b, 41) * 5 * (1 - Math.abs(i) / w * 0.4)); for (let j = 0; j < h; j++) dot(x + i + (j >> 1), b - j, j === h - 1 ? tone(c, 0.26) : hash(i, 2, 42) < 0.4 ? tone(c, -0.2) : c); } }
function hookStone(x, b, v, s) {
  const c = of(ROCK, v), r = rough(0.3), P = [[[-10, 0, 15], [-15, -17, 11.5], [-12, -33, 9], [-1, -46, 7.4], [13, -50, 6], [24, -45, 4.6], [28, -36, 2.6]], [[-6, 0, 14], [-9, -20, 11], [-4, -38, 8.4], [9, -47, 6.4], [21, -43, 4.4], [25, -35, 2.4]], [[-9, 0, 13], [-13, -24, 9.6], [-10, -46, 7.6], [-1, -58, 6], [10, -60, 4.6], [17, -53, 2.8]], [[-8, 0, 17], [-12, -14, 13], [-6, -28, 9], [8, -35, 6.6], [21, -32, 4.6], [26, -24, 2.6]], [[-5, 0, 12], [-7, -22, 9], [0, -40, 7], [11, -46, 5], [19, -39, 3]]][v % 5];
  if (v % 2) poly([[x - 28 * s, b], [x - 25 * s, b - 15 * s], [x - 17 * s, b - 20 * s], [x - 11 * s, b - 9 * s], [x - 8 * s, b]], tone(c, -0.12), strata);
  bar(P.map(([a, y, w]) => [x + a * s, b + y * s, w * s]), c, (X, Y, k) => lichen(X, Y, k, 43 + v, strata));
  if (v % 3 === 0) poly([[x + 8 * s, b], [x + 10 * s, b - 12 * s], [x + 20 * s, b - 15 * s], [x + 26 * s, b - 6 * s], [x + 27 * s, b]], tone(c, 0.05), strata);
  skirt(x - 2, b, Math.round(23 * s)); rough(r);
}
function ringStone(x, b, v, s) {
  const c = of(ROCK, v + 1), r = rough(0.26), W = 29 * s, H = [58, 48, 64, 52, 56][v % 5] * s, hx = x + 3 * s, hy = b - H * 0.55, hw = W * 0.47, hh = H * 0.25;
  const out = (X, Y) => { const u = (b - Y) / H, m = x + u * u * 9 * s, w = W * (u < 0.12 ? 1.06 : u < 0.8 ? 1 - Math.abs(u - 0.5) * 0.1 : 1 - (u - 0.8) * 2.7); return u >= 0 && u <= 1 && Math.abs(X - m) < w && !(u > 0.86 && X > m + W * 0.2); };
  part((X, Y) => out(X, Y) && Math.abs((X - hx - (hy - Y) * 0.22) / hw) ** 2.4 + Math.abs((Y - hy) / hh) ** 2.4 > 1, [x - W * 1.1, b - H, x + W * 1.4, b], c, (X, Y, k) => lichen(X, Y, k, 47 + v, strata));
  if (s > 1.2) for (let i = 0; i < 6; i++) { const X = hx - hw * 0.7 + i * hw * 0.3, y0 = hy - hh * 0.9 + Math.abs(i - 2) * 1.5, L = 8 + hash(i, v, 48) * 12; for (let j = 0; j < L; j++) { dot(X + j * j * 0.03, y0 + j, j % 3 ? '#5f8a5a' : '#7ba566'); dot(X + 1 + j * j * 0.03, y0 + j, '#466e4c'); } }
  poly([[x + W * 0.8, b], [x + W * 0.9, b - 10 * s], [x + W * 1.25, b - 12 * s], [x + W * 1.46, b - 4 * s], [x + W * 1.5, b]], tone(c, -0.08), strata); skirt(x, b, Math.round(W * 1.2)); rough(r);
}
/** Shelves of stone, each one lying on the last and pushed a little down the wind, with grass on the top. */
function mesaRock(x, b, v, s) {
  const c = of(ROCK, v), r = rough(0.28), n = [4, 3, 5, 4, 3][v % 5]; let y = b, w = 25 * s, m = x;
  for (let i = 0; i < n; i++) {
    const h = Math.round((7 + hash(i, v, 51) * 6) * s ** 0.7), w2 = w * (0.8 + hash(i, v, 52) * 0.14), jut = i % 2 ? 3 * s : 0, top = 5 * s ** 0.6;
    poly([[m - w - jut * 0.4, y], [m - w - 1, y - h * 0.6], [m - w + 2, y - h], [m + w - 2 + jut, y - h], [m + w + 1 + jut, y - h * 0.5], [m + w - 2, y]], tone(c, i * 0.04 - 0.05), strata, { shade: 0.36 });
    poly([[m - w + 2, y - h + 1], [m - w * 0.86, y - h - top], [m + w * 0.9 + jut, y - h - top - 1], [m + w - 1 + jut, y - h + 1]], tone(c, 0.2), i === n - 1 ? (X, Y, k) => strands(X, Y, '#6a9a5c') : (X, Y, k) => ((X + Y * 3) % 23 < 2 ? tone(k, -0.18) : k), { light: 0.2, shade: 0.12 });
    if (i === n - 1) for (let a = -w + 3; a < w + jut - 1; a++) { const q = 1 + Math.floor(hash(a, v, 53) * 6); for (let j = 0; j < q; j++) dot(m + a + (j >> 1), y - h + 1 + j, j === q - 1 ? '#3f6a48' : hash(a, 3, 54) < 0.4 ? '#547f50' : '#6a9a5c'); }
    y -= h + top * 0.35; m += (2 + hash(i, v, 55) * 3) * s; w = w2;
  }
  skirt(x, b, Math.round(25 * s)); rough(r);
}
function chimney(x, b, v, s) {
  const c = of(['#c9b096', '#b89c94', '#d2b890'], v), r = rough(0.36), one = (X, B, h, w, k) => {
    const col = tone(c, k); for (let i = 0, y = B; y > B - h; i++) { const q = Math.round((5 + hash(i, X, 61) * 4)), u = (B - y) / h, W = w * (1.12 - u * 0.5) * (0.88 + hash(i, X + 3, 62) * 0.26), m = X + u * u * w * 0.5; poly([[m - W, y], [m - W - 1, y - q + 1], [m - W * 0.86, y - q - 1], [m + W * 0.9, y - q - 1], [m + W + 1, y - q + 1], [m + W, y]], tone(col, u * 0.1), crusty, { rag: 0.4 }); y -= q; }
    const u = X + w * 0.5; rect(u - w * 0.44, B - h - 4, Math.round(w * 0.92), 3, '#33203e'); rect(u - w * 0.3, B - h - 3, Math.round(w * 0.66), 1, '#7a5286'); for (let i = 0; i < 4; i++) { const a = u - w * 0.5 + i * w * 0.34, L = 5 + hash(i, X, 63) * h * 0.3; for (let j = 0; j < L; j++) { const o = get(a, B - h + j); if (o) { dot(a, B - h + j, mix(o, '#b8683c', 0.5)); if (j < L * 0.6) dot(a + 1, B - h + j, mix(get(a + 1, B - h + j) ?? o, '#b8683c', 0.34)); } } } };
  one(x - 7 * s, b - 2, (30 + v % 3 * 6) * s, 6 * s, -0.12); one(x + 8 * s, b - 1, (22 + v % 2 * 8) * s, 5.4 * s, -0.04); one(x, b, (42 + (v % 3) * 7) * s, 7.4 * s, 0.05); if (s > 1.3) one(x - 15 * s, b, 15 * s, 4.6 * s, 0.02);
  skirt(x, b, Math.round(15 * s), '#8a9a68'); rough(r);
}

// ---- things somebody put up
const WOOD = '#8a6c58', ROPE = '#e4d2ac';
function harp(x, b, v, s) {
  const r = rough(0.14), W = 24 * s, H = 70 * s, c = of([WOOD, '#7c6660', '#94785c'], v);
  bar([[x - W, b, 3.4 * s], [x - W * 1.16, b - H * 0.34, 3 * s], [x - W * 1.02, b - H * 0.7, 2.5 * s], [x - W * 0.6, b - H * 0.98, 2 * s], [x - W * 0.3, b - H * 1.08, 1.2 * s]], c, twist); bar([[x + W, b, 3.4 * s], [x + W * 1.2, b - H * 0.32, 3 * s], [x + W * 1.3, b - H * 0.66, 2.4 * s], [x + W * 1.1, b - H * 0.96, 1.8 * s]], c, twist);
  const n = Math.round(4 + 4 * s); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, X = x - W * 0.86 + u * W * 1.92, y0 = b - H * (0.86 - u * 0.02), y1 = b - H * (0.3 + hash(i, v, 71) * 0.24); for (let y = y0; y < y1; y++) dot(X + (y - y0) * 0.05, y, Math.round(y) % 9 === 0 ? tone(ROPE, -0.3) : ROPE); const q = X + (y1 - y0) * 0.05, w = 1.6 * s + 0.6; poly([[q - w, y1], [q + w, y1], [q + w * 1.3, y1 + 6 * s], [q, y1 + 8.6 * s], [q - w * 1.3, y1 + 6 * s]], of(['#7f9fa8', '#b08c98', '#c8a878'], i), (X2, Y2, k) => ((Y2 | 0) % 4 === 0 ? tone(k, -0.3) : k)); }
  bar([[x - W * 1.3, b - H * 0.8, 1.8 * s], [x, b - H * 0.9, 2.3 * s], [x + W * 1.5, b - H * 0.86, 1.7 * s]], tone(c, 0.12), (X, Y, k) => ((X | 0) % 8 === 0 ? tone(k, -0.36) : (Y | 0) % 3 === 0 ? tone(k, -0.12) : k));
  for (const [d, h] of [[-1.03, 0.79], [1.24, 0.84]]) for (let j = -2; j < 3; j++) rect(x + W * d - 3 * s, b - H * h + j * 2, 6 * s, 1, j % 2 ? ROPE : tone(ROPE, -0.36));
  skirt(x - W, b, Math.round(7 * s)); skirt(x + W, b, Math.round(7 * s)); rough(r);
}
/** A length of torn cloth, flying from (x, y): f is the moment (0 to 3). */
function cloth(x, y, L, h, c, f, sd, band) {
  const Y = a => Math.sin(a * 0.17 - f * 1.571 + sd) * (0.4 + a * 0.06) - a * 0.03, end = j => L * (1 - (Math.floor(j / 5) % 2 ? 0.09 : 0) - hash(Math.floor(j / 4), sd, 81) * 0.12), slit = (a, j) => a > L * 0.5 && Math.abs(j - h * 0.6) < 0.8 + (a - L * 0.5) * 0.03;
  part((X, V) => { const a = X - x, j = V - y - Y(a); return a >= 0 && j >= 0 && j < h && a < end(j) && !slit(a, j); }, [x, y - L * 0.14 - 3, x + L, y + h + L * 0.14], c, (X, V, k) => { const a = X - x, j = V - y - Y(a), w = Math.cos(a * 0.17 - f * 1.571 + sd), q = j > h * 0.3 && j < h * 0.55 && band ? band : k; return j < 1.4 ? tone(q, -0.34) : Math.floor(a) % 11 === 0 && hash(Math.floor(a / 11), sd, 82) > 0.3 ? tone(q, -0.18) : w > 0.6 ? tone(q, 0.18) : w < -0.45 ? tone(q, -0.18) : q; }, { rag: 0.1 });
}function mast(x, b, v, f) {
  const r = rough(0.1), c = of([WOOD, '#7a6a68'], v), H = [104, 92][v % 2], cl = of(['#dcc9a4', '#a9566a'], v), c2 = of(['#a9566a', '#d8b878'], v);
  for (const [dx, dy] of [[-30, 1], [34, 2]]) { line(x + dx, b + dy, x, b - H * 0.74, tone(c, -0.5)); quad(x + dx - 1, b + dy - 5, 3, 6, tone(c, -0.1)); }
  bar([[x, b, 3.4], [x + 1, b - H * 0.5, 2.7], [x + 3, b - H, 1.8]], c, (X, Y, k) => { const q = Math.round(b - Y) % 23; return q === 0 || q === 3 ? '#3c3448' : q === 1 || q === 2 ? '#a08a94' : (X | 0) % 3 === 0 ? tone(k, -0.16) : k; });
  for (let i = 1; i < 9; i++) rect(x + (i % 2 ? -7 : 3), b - 12 - i * 7, 5, 2, i % 2 ? tone(c, 0.2) : tone(c, -0.3)); // rungs
  bar([[x - 17, b - H * 0.83, 1.4], [x + 2, b - H * 0.86, 1.8], [x + 23, b - H * 0.83, 1.4]], tone(c, 0.12), (X, Y, k) => ((X | 0) % 9 === 0 ? tone(k, -0.36) : k));
  cloth(x + 6, b - H * 0.82, 50, 24, cl, f, v + 1, c2); cloth(x + 5, b - H, 30, 8, c2, f, v + 4);
  quad(x - 3, b - H - 5, 9, 5, '#a08a94'); quad(x - 1, b - H - 9, 5, 4, '#c4a46c'); // the ring the ships tied up to
  part((X, Y) => { const d = Math.max(Math.abs(X - x + 12), Math.abs(Y - b + H * 0.72)); return d < 5.4 && d > 2.6; }, [x - 18, b - H * 0.72 - 6, x - 6, b - H * 0.72 + 6], '#8a7a8a');
  poly([[x - 11, b + 1], [x - 9, b - 8], [x - 2, b - 11], [x + 8, b - 9], [x + 12, b + 1]], ROCK[0], strata); skirt(x, b + 1, 11); rough(r);
}

// ---- the marsh
const glow = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i, j, h - 1 - j); dot(x + i, y + j, e < 1 ? '#c87038' : e < 2 ? '#f0a04c' : '#ffd982'); } };
function podHead(x, y, w, h, c, sd) { // a ribbed pod, slit open, a lamp inside
  const f = (X, Y) => { const u = (Y - y) / h, k = u < 0.2 ? 0.52 + u * 2.4 : u < 0.62 ? 1 : 1 - (u - 0.62) * 1.75; return u >= 0 && u <= 1 && Math.abs(X - x - (0.5 - u) * w * 0.16) < w * k; };
  part(f, [x - w - 3, y, x + w + 3, y + h], c, (X, Y, k) => { const a = (X - x) / w, q = Math.abs(a * 4.4 + (a > 0 ? 0.5 : -0.5)) % 1; return q < 0.2 ? tone(k, -0.36) : q < 0.42 ? tone(k, 0.14) : (Math.floor(Y - y + Math.abs(a) * 5) % 9) === 0 ? tone(k, -0.2) : k; }, { rag: 0.18 });
  const n = w > 8 ? 3 : 1, pw = Math.max(3, Math.floor(w * (n > 1 ? 0.42 : 0.8))); for (let i = 0; i < n; i++) { const X = Math.round(x + (i - (n - 1) / 2) * (pw + 2) - pw / 2), d = Math.abs(i - (n - 1) / 2) * 2; rect(X - 1, y + h * 0.24 + d - 1, pw + 2, Math.round(h * 0.46 - d * 2) + 2, '#3a2438'); glow(X, Math.round(y + h * 0.24 + d), pw, Math.round(h * 0.46 - d * 2)); }
  for (let i = -2; i <= 2; i++) poly([[x + i * w * 0.34 - 1.6, y + 2], [x + i * w * 0.42 + 1 + w * 0.2, y - 5 - (2 - Math.abs(i)) * 2], [x + i * w * 0.34 + 2.6, y + 2]], tone(c, i % 2 ? 0.2 : 0.06)); // its ragged crown
}
const leafy = (x, y, a, L, w, c) => { const ex = x + Math.cos(a) * L + L * 0.16, ey = y + Math.sin(a) * L * 0.8 + L * 0.2, mx = x + Math.cos(a) * L * 0.55, my = y + Math.sin(a) * L * 0.95; poly([[x - 1, y], [mx - w * 0.3, my - w * 0.7], [mx + (ex - mx) * 0.6, my + (ey - my) * 0.4 - w * 0.4], [ex, ey], [mx + (ex - mx) * 0.4, my + (ey - my) * 0.6 + w * 0.5], [mx, my + w * 0.6], [x + 1, y + 2]], c, (X, Y, k) => ((X + Y * 2) % 7 === 0 ? tone(k, -0.18) : hash(X, Y, 91) > 0.93 ? tone(k, 0.3) : k), { rag: 0.4 }); line(x, y, mx, my, tone(c, 0.36)); line(mx, my, ex - 2, ey - 1, tone(c, 0.3)); };
function podPlant(x, b, v, s) {
  const c = of(['#7a4a68', '#8a5458', '#66507c', '#7c5a4c', '#5c5470'], v), st = '#4c7a62', r = rough(0.26), big = s > 1.4;
  const heads = big ? [[-19, -46, 9.5, 21], [15, -60, 13.5, 30], [34, -34, 8, 18], [-2, -30, 7, 15]] : [[[5, -31, 8.6, 20], [-8, -17, 5.4, 12]], [[4, -39, 7.6, 18], [14, -20, 5.4, 12], [-8, -23, 5, 11]], [[6, -26, 9.4, 21]], [[-6, -31, 7.4, 17], [9, -24, 6.6, 15]], [[5, -44, 8, 19], [-7, -26, 5.6, 13]]][v % 5];
  for (const a of [-2.7, -0.4, -2.3]) leafy(x, b - 6, a, big ? 30 : 17, big ? 9 : 6, tone('#2f6f68', a < -2 ? -0.12 : 0));
  for (const [dx, dy, w, h] of heads) bar([[x + dx * 0.1, b, (big ? 4.6 : 2.4)], [x + dx * 0.3 - 3, b + dy * 0.4, (big ? 3.6 : 1.9)], [x + dx * 1.02 - 1, b + dy + h * 0.6, big ? 2.4 : 1.4]], st, (X, Y, k) => ((Y | 0) % 6 === 0 ? tone(k, -0.34) : (Y | 0) % 6 === 1 ? tone(k, 0.18) : k));
  heads.forEach(([dx, dy, w, h], i) => podHead(x + dx, b + dy - h * 0.4, w, h, i % 2 ? tone(c, 0.08) : c, i)); for (const a of [-2.95, -0.15, -2, -1.1]) leafy(x, b - 3, a, big ? 25 : 14, big ? 8 : 5, a < -1.5 && a > -2.5 ? '#3f8474' : '#38786c'); rough(r);
}
/** A tree on stilts, hung with long curtains of moss that the wind has drawn to one side. */
function stiltTree(x, b, v) {
  const c = of(['#5e5058', '#6c5c56', '#54505e'], v), r = rough(0.24), leaf = of(['#4d7a5e', '#5c8658', '#3f7068'], v);
  for (const [d, k] of [[-17, 0], [-10, 3], [-4, 1], [5, 3], [12, 1], [18, 0]]) bar([[x + d, b - k, 1.6], [x + d * 0.92, b - 12, 1.8], [x + d * 0.5, b - 22, 2.2], [x, b - 28, 2.8]], tone(c, k ? -0.16 : 0.04), twist);
  bar([[x, b - 25, 5], [x - 3, b - 40, 4], [x + 6, b - 56, 3]], c, twist); bar([[x - 1, b - 42, 2.4], [x - 13, b - 53, 1.8], [x - 17, b - 60, 1.2]], c, twist); bar([[x + 3, b - 50, 2.4], [x + 21, b - 60, 1.6]], c, twist);
  for (const [dx, y, w, h, k] of [[-14, -61, 15, 8, -0.1], [20, -62, 20, 9, -0.06], [3, -71, 22, 10, 0.05]]) { const X = x + dx, Y = b + y;
    for (let i = -w + 2; i < w + 3; i += 1) { const L = 6 + hash(i >> 1, dx, 95) * 26 * (1 - Math.abs(i) / w * 0.5), t = tone(leaf, [-0.3, -0.12, 0.06][(i + 60) % 3]); for (let j = 0; j < L; j++) dot(X + i + j * j * 0.012, Y + 2 + j, j > L - 2 ? tone(t, 0.3) : (j + (i >> 1) * 3) % 7 === 0 ? tone(t, -0.24) : t); }
    poly([[X - w, Y + 3], [X - w * 0.86, Y - h * 0.7], [X - w * 0.3, Y - h], [X + w * 0.5, Y - h * 0.94], [X + w * 1.04, Y - h * 0.3], [X + w * 1.2, Y + 2], [X + w * 0.6, Y + 5], [X, Y + 3], [X - w * 0.6, Y + 6]], tone(leaf, k), strands, { rag: 0.5 }); }
  rough(r);
}

// ---- lightning glass
/** One stroke of lightning that never went away: a forked, crusted trunk with a bright glass core. */
function bolt(x, y, a, L, w, c, n, sd) {
  const pts = [[x, y, w]]; let X = x, Y = y; const k = Math.max(3, Math.round(L / 9)); for (let i = 1; i <= k; i++) { const d = a + (i % 2 ? 0.42 : -0.46) * (0.6 + hash(i, sd, 101)); X += Math.cos(d) * L / k; Y += Math.sin(d) * L / k; pts.push([X, Y, w * (1 - i / k * 0.62)]); }
  if (n) for (const [u, t, q] of [[0.36, -0.86, 0.62], [0.6, 0.76, 0.6], [0.9, -0.34, 0.5]].slice(0, n > 1 ? 3 : 2)) { const p = pts[Math.max(1, Math.round(u * k))]; bolt(p[0], p[1], a + t * (0.8 + hash(sd, u * 9, 102) * 0.4), L * q, p[2] * 0.76, c, n - 1, sd * 3 + Math.round(u * 10)); }
  bar(pts, c, (px, py, q) => { let d = 99; for (let i = 1; i < pts.length; i++) d = Math.min(d, segd(px - 0.6, py, pts[i - 1], pts[i])[0]); const t = mix(q, w > 2.4 ? '#a8d4e4' : '#c4e4ec', Math.max(0, Math.min(0.72, (y - py) / 60 + (w > 2.4 ? 0 : 0.34)))), m = (px * 2 + py * 3) % 13; return d < 0.8 && w > 1.5 ? (w > 2.4 ? '#f2d2c4' : '#eef4fa') : d < 1.7 && w > 2.4 ? '#cc9ca8' : m < 2 ? tone(t, -0.26) : m === 4 ? tone(t, 0.26) : t; }, { rag: 0.3 });
}
const FULG = ['#8878b4', '#9c7ca8', '#7484b8', '#a8849c', '#8088bc'];
const crumbs = (x, b, w, c) => { for (const [d, h, q] of [[-w, 5, 4], [-w * 0.55, 8, 5], [w * 0.5, 7, 5], [w * 0.92, 4, 4]]) poly([[x + d - q, b], [x + d - q * 0.6, b - h], [x + d + q * 0.7, b - h * 0.8], [x + d + q, b]], tone(c, d < 0 ? 0.1 : -0.1), (X, Y, k) => ((X + Y) % 6 === 0 ? tone(k, 0.26) : k)); };
function fulgurite(x, b, v, s) { const c = of(FULG, v), L = [50, 60, 44, 56, 48][v % 5] * s, big = s > 1.4; bolt(x + 5 * s, b, -1.15, L * 0.62, 2.8 * s, tone(c, -0.12), 1, v + 21); bolt(x, b, [-1.72, -1.5, -1.62, -1.4, -1.8][v % 5], L, 4.4 * s, c, big ? 2 : 2, v + 3); if (big) bolt(x - 8 * s, b, -2.1, L * 0.5, 2.6 * s, tone(c, 0.06), 1, v + 31); crumbs(x, b, 12 * s, c); }
function glassArch(x, b, v) {
  const c = of(FULG, v + 1); bolt(x - 22, b - 60, -1.2, 40, 2.6, tone(c, 0.05), 1, 41 + v); bolt(x + 16, b - 74, -1.75, 34, 2.4, tone(c, -0.05), 1, 44 + v);
  for (const [P, k] of [[[[-44, 0, 7], [-38, -18, 6.4], [-42, -34, 6], [-30, -52, 5.6], [-26, -66, 5.4], [-8, -76, 5.2], [6, -72, 5], [18, -78, 4.6], [30, -62, 4.6], [28, -46, 4.8], [38, -30, 5.2], [35, -14, 5.6], [39, 0, 6.4]], 0], [[[-32, 0, 3.4], [-31, -20, 3], [-22, -36, 3], [-20, -54, 2.6], [-26, -66, 2.4]], 0.12], [[[45, 0, 3], [47, -22, 2.6], [36, -44, 2.4], [30, -60, 2]], -0.1]]) bar(P.map(([a, y, w]) => [x + a, b + y, w]), tone(c, k), (X, Y, q) => { let d = 99; for (let i = 1; i < P.length; i++) d = Math.min(d, segd(X - 1, Y + 1, [x + P[i - 1][0], b + P[i - 1][1]], [x + P[i][0], b + P[i][1]])[0]); const t = mix(q, '#a8d4e4', Math.max(0, Math.min(0.6, (b - Y) / 150))), m = (((X * 2 + Y * 3) | 0) % 17 + 17) % 17; return d < 1.1 && k === 0 ? '#f2d2c4' : d < 2.2 && k === 0 ? '#cc9ca8' : m < 2 ? tone(t, -0.28) : m === 5 || m === 6 ? tone(t, 0.24) : t; }, { rag: 0.3 });
  crumbs(x - 40, b, 12, c); crumbs(x + 40, b, 11, c);
}
const PANES = ['#86a8cc', '#9a8cc8', '#c892b8', '#78b8c4', '#d8a89c'];
const clear = sd => (X, Y, k) => { const q = (((X + Y * 1.6 + sd * 11) % 38) + 38) % 38; return q < 4 ? tone(k, 0.42) : q > 6 && q < 8 ? tone(k, 0.26) : q > 26 ? tone(k, -0.1) : k; };
function sheets(x, b, v) { // panes standing up out of the sand, leaning on one another
  const L = [[[-24, 15, 40, 3], [-9, 17, 56, 5], [10, 15, 34, 6], [-16, 13, 20, 2]], [[-20, 18, 30, 4], [2, 14, 52, 7], [15, 13, 38, 4]], [[-26, 13, 28, 2], [-14, 16, 46, 4], [4, 20, 38, 7], [18, 10, 22, 4]], [[-15, 22, 60, 6], [8, 16, 30, 5]], [[-22, 12, 34, 5], [-8, 13, 48, 4], [6, 13, 58, 7], [20, 11, 30, 5]]][v % 5];
  L.forEach(([dx, w, h, l], i) => poly([[x + dx, b - i % 2 * 2], [x + dx + l * 0.6, b - h * 0.7], [x + dx + l + 2, b - h], [x + dx + l + w * 0.6, b - h * 0.9], [x + dx + l + w * 0.8, b - h * 0.62], [x + dx + w + l * 0.7, b - h * 0.55], [x + dx + w, b - i % 2 * 2]], PANES[(v + i * 2) % 5], clear(v * 3 + i), { light: 0.55, rag: 0.16 })); crumbs(x + 2, b + 1, 22, '#a98ba0');
}
function spires(x, b, v) { for (const [i, [d, h, w]] of [[-12, 20, 4], [9, 26, 4.6], [-4, 38, 5.6], [15, 13, 3.6], [3, 18, 4.2]].slice(0, 3 + v % 3).entries()) { const c = PANES[(v + i) % 5], H = h * (0.8 + hash(v, i, 111) * 0.5), l = 2 + H * 0.12; poly([[x + d - w, b], [x + d - w + l * 0.7, b - H * 0.78], [x + d + l, b - H], [x + d + w + l * 0.7, b - H * 0.7], [x + d + w, b]], c, (X, Y, k) => (X - x - d - l * 0.4 > 0 ? tone(k, -0.2) : (X + Y) % 11 < 1 ? tone(k, 0.4) : k), { light: 0.5 }); } crumbs(x, b, 13, '#a98ba0'); }

// ---- [width, height, where the middle of the foot is, painter(x, base, variant, frame)]
const KIND = {
  sailG: [132, 146, 40, (x, b, v) => sailTree(x, b, v, 1.75)], sail: [84, 90, 24, (x, b, v) => sailTree(x, b, v, 1)], pine: [92, 82, 20, pineTree], kite: [92, 82, 18, kiteTree],
  hook: [66, 70, 32, (x, b, v) => hookStone(x, b, v, 0.92)], hookG: [130, 122, 60, (x, b, v) => hookStone(x, b, v, 1.9)], ring: [84, 58, 36, (x, b, v) => ringStone(x, b, v, 0.84)], ringG: [150, 118, 64, (x, b, v) => ringStone(x, b, v, 1.75)],
  mesa: [84, 76, 36, (x, b, v) => mesaRock(x, b, v, 1)], mesaG: [150, 124, 66, (x, b, v) => mesaRock(x, b, v, 1.8)], harp: [70, 66, 32, (x, b, v) => harp(x, b, v, 0.6)], harpG: [112, 88, 46, (x, b, v) => harp(x, b, v, 1.05)],
  mast: [98, 122, 38, mast], chim: [50, 72, 24, (x, b, v) => chimney(x, b, v, 0.8)], chimG: [84, 112, 40, (x, b, v) => chimney(x, b, v, 1.45)],
  pod: [66, 68, 32, (x, b, v) => podPlant(x, b, v, 1)], podG: [124, 92, 56, (x, b, v) => podPlant(x, b, v, 2)], stilt: [92, 92, 42, stiltTree],
  fulg: [96, 84, 48, (x, b, v) => fulgurite(x, b, v, 0.92)], fulgG: [170, 150, 86, (x, b, v) => fulgurite(x, b, v, 1.7)], archG: [128, 124, 62, glassArch], sheet: [76, 70, 36, sheets], spire: [50, 58, 24, spires],
};
const FRAMES = { mast: 4 };
/** The picture of a thing, and where its foot is in it. */
export function standPicture(k, v = 0, f = 0) { const [w, h, foot, fn] = KIND[k]; return picture(`storm-${k}-${v}-${f}`, w, h, () => fn(foot, h - 4, v, f)); }
export function putStand(ctx, s, cx, cy, clock, other = null) {
  const [w, , foot] = KIND[s.k], f = FRAMES[s.k] ? Math.floor(clock / 9 + s.x) % FRAMES[s.k] : 0;
  stamp(ctx, other ?? standPicture(s.k, s.v % 5, f), s.x + (w / 2 - foot) * 4, s.y + 12, cx, cy);
}
/** How far a thing reaches: [left, right, up] in pixels from its foot. */
export const reach = k => { const [w, h, foot] = KIND[k]; return [foot * 4, (w - foot) * 4, h * 4]; };

/** A skyberry bush, blown over; with its berries, or picked. */
export const berryBush = full => picture(`storm-berry-${full}`, 40, 26, () => {
  const b = 22, c = '#3f7a5c'; rough(0.3); for (const [x, y, w] of [[8, -4, 7], [13, -9, 9], [22, -7, 11], [16, -3, 12]]) poly([[x - w, b + y + 3], [x - w * 0.8, b + y - 5], [x, b + y - 8], [x + w * 0.9, b + y - 6], [x + w * 1.4, b + y - 1], [x + w, b + y + 4]], tone(c, y < -6 ? 0.08 : -0.04), strands, { rag: 0.5 });
  if (full) for (const [x, y] of [[8, 14], [14, 9], [21, 12], [17, 17], [27, 14], [25, 18], [10, 19], [31, 17]]) { rect(x, y, 3, 3, '#4c80e4'); rect(x, y, 2, 1, '#c4dcff'); dot(x + 2, y + 2, '#2c4ca4'); dot(x + 3, y + 1, '#1c2c5c'); dot(x + 1, y + 3, '#1c2c5c'); } rough(0);
});
