// Corona: the big things. Cut columns of muscle, valve gates of pale gristle and knots as big as houses; vessel trees
// with crowns of lace; mesas of old scar and blisters that sag.
// Pictures only, 4 pixels a dot. Where they stand and what of them is solid: LANDMARKS in sim/corona.js.

import * as K from './dots.js';
import { grain, wound, cords, gristle, rings, layers, weave, bands } from './coronaplants.js';

const { tone, mix, hash, fbm, rnd, pick, int, dot, rect, line, poly, quad, lump, bar, get, picture } = K;
const RED = ['#b4463a', '#a43c36', '#be5440'], GRISTLE = '#e6c4a6', BONE = '#e4cab2';
/** The cut end of a muscle: red bundles, each in its pale skin. */
const cut = (cx, cy) => (x, y, c) => { let d1 = 99, d2 = 99, id = 0, lx = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = Math.floor((x - cx) / 7) + i, r = Math.floor((y - cy) / 5) + j, X = cx + (p + 0.25 + hash(p, r, 302) * 0.5) * 7, Y = cy + (r + 0.25 + hash(p, r, 303) * 0.5) * 5, d = Math.hypot(x - X, (y - Y) * 1.5); if (d < d1) { d2 = d1; d1 = d; id = hash(p, r, 304); lx = x - X + y - Y; } else if (d < d2) d2 = d; } return d2 - d1 < 1.25 ? '#dca890' : d2 - d1 < 2.6 && lx < 0 ? tone(c, 0.24) : id < 0.35 ? tone(c, -0.14) : id > 0.8 ? tone(c, 0.12) : d1 < 1.2 ? tone(c, -0.3) : c; };
const root = (x, b, d, l, w, c, t) => bar([[x, b - 7, w], [x + d * l * 0.6, b - 3, w * 0.8], [x + d * l, b + 1, w * 0.45]], c, t, { rag: 0.2 });

const DRAW = {
  stump: [76, 92, (x, b, v) => { // a column of muscle cut straight through
    const h = [58, 46, 66][v], w = [25, 28, 22][v], c = RED[v], y = b - h; for (const [d, l] of [[-1, 34], [1, 33], [-1, 24], [1, 22]]) root(x + d * w * 0.6, b, d, l - w * 0.6, 5, tone(c, -0.12), wound(5, 0.7 * d));
    poly([[x - w - 2, b], [x - w + 2, b - h * 0.4], [x - w, y], [x + w, y], [x + w - 3, b - h * 0.45], [x + w + 3, b], [x + w * 0.4, b + 2], [x - w * 0.4, b + 2]], c, cords(8), { rag: 0.3, shade: 0.36 });
    for (const [a, e] of [[-w * 0.5, 0.2], [w * 0.36, 0.42], [-w * 0.1, 0.68]]) bar([[x + a - 9, y + h * e + 4, 2.6], [x + a, y + h * e + 7, 3.2], [x + a + 11, y + h * e + 3, 2.4]], GRISTLE, gristle, { rag: 0.2 }); // old bands of gristle that hold it together
    lump(x, y, w + 5, 11, tone(GRISTLE, 0), null, { rag: 0.2, k: 0.05, n: 2.5 }); lump(x, y - 1, w + 2, 9, RED[(v + 2) % 3], cut(x, y), { rag: 0.1, k: 0.05, n: 2.5, light: 0.1, shade: 0.16 });
  }],
  gate: [104, 94, (x, b, v) => { // three leaves of gristle, shut, between two cords as thick as towers
    const h = [70, 62, 76][v], c = RED[v], y = b - h; poly([[x - 40, b], [x - 40, y + 8], [x + 40, y + 8], [x + 40, b]], '#3a0c1c', null, { rag: 0 });
    const L = [[-37, -11], [-12, 13], [11, 37]]; L.forEach(([a, e], i) => { const m = (a + e) / 2, low = b - [9, 2, 11][i]; poly([[x + a, y + 6], [x + e, y + 6], [x + e, low - 14], [x + e - 4, low - 6], [x + m + 1, low], [x + a + 4, low - 7], [x + a, low - 15]], tone(GRISTLE, [-0.06, 0.06, -0.16][i]), (q, r, k) => { const s = Math.abs(q - x - m) / 13; return Math.abs((q - x - m) % 6) < 1 && r > y + 16 && hash(Math.floor(q / 3), Math.floor(r / 13), 305) < 0.6 ? tone(k, -0.14) : r > low - 18 && (r - Math.floor(s * 5)) % 5 === 0 ? tone(k, -0.18) : gristle(q, r, k); }, { rag: 0.14, light: 0.24 }); });
    for (const [a, e] of [[-30, -14], [-18, -22], [-6, 0], [6, 2], [20, 22], [31, 16]]) { line(x + a, b - 9, x + e, b + 1, '#f4dcc4'); line(x + a + 1, b - 9, x + e + 1, b + 1, '#8c5a50'); } // the strings that hold them
    for (const [a, w] of [[-14, 6], [2, 5], [19, 6]]) lump(x + a, b, w, 4, tone(c, 0.05), wound(4), { rag: 0.1, k: 0.04 });
    for (const d of [-1, 1]) { const X = x + d * 43; root(X, b, d, 9, 5, tone(c, -0.12), wound(5, 0.6 * d)); bar([[X, b, 7.4], [X - d, b - h * 0.5, 6.2], [X, y, 7]], c, wound(8, 0.7 * d), { rag: 0.24, shade: 0.36 }); }
    bar([[x - 49, y + 3, 5.6], [x - 20, y - 5, 6.6], [x + 18, y - 6, 6.6], [x + 49, y + 2, 5.6]], tone(c, 0.05), (q, r, k) => { const m = (q + Math.floor(r * 0.7) + 400) % 9; return m === 0 ? tone(k, -0.36) : m === 1 ? tone(k, 0.22) : (q * 3 + r) % 19 < 2 ? tone(k, -0.12) : k; }, { rag: 0.24 });
    for (const a of [-34, -11, 12, 35]) quad(x + a - 3, y - 9 + Math.abs(a) * 0.12, 6, 15, GRISTLE, gristle, { rag: 0.14 });
  }],
  knot: [84, 72, (x, b, v) => { // cords as thick as you are tall, tied once and pulled tight
    const s = v % 2 ? -1 : 1, c = RED, X = a => x + a * s, t = (k, d = 1) => wound(6, k * s * d), o = { rag: 0.2 }, w = 7;
    bar([[X(-38), b, 4], [X(-28), b - 6, w], [X(-16), b - 18, w], [X(0), b - 24, w]], c[1], t(0.8), o); bar([[X(38), b, 4], [X(29), b - 5, w], [X(17), b - 14, w], [X(2), b - 20, w]], tone(c[1], -0.1), t(-0.8), o);
    bar([[X(-22), b - 30, w], [X(-19), b - 46, w], [X(-4), b - 55, w], [X(12), b - 50, w], [X(21), b - 34, w]], c[0], t(0.6), o); bar([[X(21), b - 34, w], [X(14), b - 20, w], [X(-4), b - 10, w], [X(-20), b - 5, w]], c[2], t(-0.7), o);
    bar([[X(-22), b - 30, w], [X(-10), b - 17, w], [X(8), b - 8, w], [X(24), b - 5, w - 1]], tone(c[0], 0.05), t(0.8), o); bar([[X(1), b - 60, 5], [X(4), b - 44, w], [X(0), b - 30, w], [X(-6), b - 18, w]], c[2], (q, r, k) => (r % 6 === 0 ? tone(k, -0.34) : r % 6 === 1 ? tone(k, 0.22) : k), o);
    lump(X(1), b - 62, 7, 4, GRISTLE, cut(x, b - 62), { rag: 0.1 }); quad(X(-24) - 6, b - 35, 12, 6, GRISTLE, gristle, { rag: 0.14 }); quad(X(21) - 6, b - 38, 12, 6, GRISTLE, gristle, { rag: 0.14 });
  }],
  crown: [104, 116, (x, b, v) => { // a tree of vessels wound together, its crown fine as lace
    const c = ['#7258bc', '#8a4cae', '#5e60c0'][v], h = [58, 64, 52][v], t = rings(6), L = ['#a468d0', '#c85ca4', '#7c80e0'][v]; const net = (X, Y, rx, ry, k, s) => { for (let y = -ry; y <= ry; y++) for (let q = -rx; q <= rx; q++) { const a = Math.atan2(y, q), e = (Math.abs(q) / rx) ** 2.3 + (Math.abs(y) / ry) ** 2.3, m = 0.9 + 0.13 * Math.sin(a * 7 + s) + (hash(q >> 1, y >> 1, s) - 0.5) * 0.2; if (e > m) continue; const Yy = y + 300, r = Math.floor(Yy / 5), Q = q + 300 + (r % 2) * 4 + Math.round((fbm(q, y, 12, s) - 0.5) * 7), u = Q % 8, z = Yy % 5, wire = z === 0 ? u > 1 && u < 7 : u === 0 || (z === 1 && (u === 1 || u === 7)); if (!wire && !(e > m - 0.13 && hash(q, y, s + 1) < 0.65)) continue; const l = -(q / rx * 0.6 + y / ry * 0.8), H = hash(Math.floor(Q / 8), r, s + 2); dot(X + q, Y + y, l > 0.42 ? tone(k, 0.36) : l > 0.1 ? tone(k, 0.14) : l < -0.45 ? tone(k, -0.4) : H < 0.3 ? tone(k, -0.18) : k); if (z === 0 && u === 4 && H > 0.76) rect(X + q, Y + y, 2, 2, '#ffb0cc'); } };
    net(x + 4, b - h - 12, 46, 30, tone(L, -0.5), 3 + v); for (const [d, l] of [[-1, 26], [1, 25], [-1, 14], [1, 15]]) root(x + d * 5, b, d, l, 4.4, c, rings(5));
    for (const [a0, a1, a2, w, k] of [[-5, 6, -3, 4.6, -0.14], [5, -6, 5, 4.6, 0], [0, 1, -1, 4, 0.12]]) bar([[x + a0, b, w + 1], [x + a1, b - h * 0.35, w], [x - a1 * 0.7, b - h * 0.66, w], [x + a2, b - h, w - 0.6]], tone(c, k), t, { rag: 0.16 });
    const arm = (a, y0, len, w, n) => { const q = x + (rnd() - 0.5) * 5; const go = (X, Y, A, l, W, m) => { const ex = X + Math.cos(A) * l, ey = Y + Math.sin(A) * l; if (m) for (const s of [-1, 1]) go(ex, ey, A + s * (0.42 + rnd() * 0.25), l * 0.72, W * 0.62, m - 1); bar([[X, Y, W], [ex, ey, Math.max(0.8, W * 0.62)]], tone(c, (3 - m) * 0.05), t, { rag: 0 }); }; go(q, b - y0, a, len, w, n); };
    for (const [a, y, l, w] of [[-2.75, h * 0.72, 17, 3], [-0.4, h * 0.78, 17, 3], [-2.2, h * 0.95, 16, 3], [-0.95, h * 0.95, 16, 3], [-1.57, h, 15, 3]]) arm(a, y, l, w, 2);
    net(x - 22, b - h - 8, 25, 18, L, 7 + v); net(x + 23, b - h - 5, 24, 17, tone(L, -0.08), 11 + v); net(x, b - h - 27, 32, 21, tone(L, 0.08), 17 + v);
  }],
  pipes: [70, 92, (x, b, v) => { // a stand of vessels, cut off at every height
    const P = [[-17, 62, 7], [4, 74, 8], [20, 50, 7], [-26, 34, 6], [28, 28, 6], [-8, 44, 8], [13, 30, 7], [-18, 18, 6], [2, 14, 7]]; for (const [i, [a, h0, w]] of P.entries()) {
      const h = h0 + [0, -8, 6][v] + int(-3, 3), c = ['#7458bc', '#a04496', '#5a5cba', '#b8406c'][(i + v) % 4], X = x + a, B = b - (i < 3 ? 6 : i < 5 ? 3 : i < 7 ? 1 : -1); quad(X - w, B - h, w * 2, h, c, (q, r, k) => { const m = (r - B + 700) % 17, l = (q - X) / w; return m === 0 ? tone(k, -0.4) : m < 3 ? tone(k, 0.26) : m === 3 ? tone(k, -0.28) : l < -0.5 ? tone(k, 0.14) : l > 0.55 ? tone(k, -0.22) : hash(Math.floor(q / 3), Math.floor(r / 7), i) < 0.16 ? tone(k, -0.1) : k; }, { rag: 0 });
      lump(X, B - h, w + 2, 3.8, tone(c, 0.3), null, { rag: 0, k: 0, n: 2.4 }); lump(X, B - h, w - 1.4, 2.1, '#5c1434', (q, r) => (r > B - h ? '#b82c50' : '#4a1030'), { rag: 0, k: 0, n: 2.4, edge: '#2c0a24' });
    }
  }],
  loop: [80, 78, (x, b, v) => { // a vessel that climbs out of the ground and dives back in
    const c = ['#7a58bc', '#b0447c', '#5a60be'][v], o = { rag: 0.08 }, T = (q, r, k) => { const a = Math.atan2(r - b + 26, q - x), m = Math.floor((a + 7) * 26) % 9; return m === 0 ? tone(k, -0.34) : m === 1 ? tone(k, 0.28) : hash(q >> 1, r >> 1, 306) < 0.12 ? tone(k, -0.1) : k; };
    for (const d of [-1, 1]) lump(x + d * 23, b - 1, 12, 4, '#4a2c6c', grain, { rag: 0.2 }); bar([[x - 23, b, 8], [x - 24, b - 24, 7.6], [x - 17, b - 46, 7.6], [x, b - 56, 7.8], [x + 17, b - 46, 7.6], [x + 24, b - 24, 7.6], [x + 23, b, 8]], c, T, o);
    for (const [q, r, w, h] of [[x - 5, b - 60, 13, 7], [x - 28, b - 32, 7, 13]]) { quad(q, r, w, h, '#2a1a52', null, { rag: 0, edge: '#d8c0f0' }); quad(q + 2, r + 1, 5, 5, '#e0484c', null, { rag: 0 }); if (h > 9) quad(q + 1, r + 8, 5, 4, '#e0484c', null, { rag: 0 }); }
    fork2(x + 21, b - 50, c); fork2(x - 16, b - 54, tone(c, 0.1));
  }],
  mesa: [116, 88, (x, b, v) => { // old scar that would not stop growing
    const c = ['#cc9a90', '#c8918c', '#d4a698'][v], T = (X, B, w, h, k) => { poly([[X - w, B], [X - w - 1, B - h * 0.5], [X - w + 4, B - h], [X + w - 5, B - h], [X + w + 1, B - h * 0.45], [X + w - 1, B], [X + w * 0.3, B + 2], [X - w * 0.5, B + 1]], tone(k, -0.06), layers, { rag: 0.3, shade: 0.36 }); poly([[X - w + 1, B - h + 3], [X - w + 7, B - h - 10], [X - w * 0.3, B - h - 14], [X + w * 0.5, B - h - 13], [X + w - 5, B - h - 7], [X + w - 1, B - h + 1], [X + w * 0.4, B - h + 6], [X - w * 0.45, B - h + 6]], tone(k, 0.26), weave, { rag: 0.2, light: 0.34, shade: 0.14 }); };
    T(x, b, 48, [21, 17, 24][v], c); T(x + [-9, 11, 4][v], b - [27, 24, 31][v], [29, 26, 31][v], [16, 20, 13][v], tone(c, 0.05)); if (v !== 2) T(x + [-16, 20, 0][v], b - [47, 48, 0][v], 18, 6, tone(c, 0.1));
    const X = x + [20, -24, 12][v]; for (let j = 0; j < 19; j++) { const q = X + Math.round(Math.sin(j * 0.5) * 1.6); rect(q - 1, b - j, 3, 1, '#7c2c40'); dot(q - 2, b - j, '#eccab6'); } for (const j of [4, 10, 16]) { rect(X - 8, b - j, 17, 3, '#625c8c'); rect(X - 8, b - j, 17, 1, '#948ec0'); rect(X - 8, b - j + 3, 17, 1, '#2c2440'); } // a split, sewn up
  }],
  needle: [84, 86, (x, b, v) => { // somebody's needle, left in
    const s = v % 2 ? -1 : 1, X = a => x + a * s, th = (pts, c = '#6a6496') => bar(pts, c, (q, r, k) => ((q + r + 400) % 4 === 0 ? tone(k, -0.4) : (q + r + 400) % 4 === 1 ? tone(k, 0.3) : k), { rag: 0 });
    lump(X(-28), b - 2, 11, 5, '#c48a88', weave, { rag: 0.2 }); lump(X(26), b - 1, 9, 4, '#c48a88', weave, { rag: 0.2 });
    th([[X(27), b, 2], [X(35), b - 18, 2], [X(31), b - 34, 2], [X(24), b - 46, 2]]); th([[X(24), b - 46, 2], [X(10), b - 30, 2], [X(4), b - 12, 2], [X(-6), b - 1, 2]]);
    bar([[X(-28), b - 2, 4.6], [X(-32), b - 26, 5], [X(-26), b - 50, 5], [X(-9), b - 68, 5], [X(12), b - 67, 4.6], [X(28), b - 50, 3.8]], BONE, (q, r, k) => gristle(q, r, k), { rag: 0.06, light: 0.44, shade: 0.4 }); poly([[X(18), b - 60], [X(23), b - 58], [X(27), b - 49], [X(23), b - 50]], '#6c4448', null, { rag: 0 });
    th([[X(24), b - 53, 2], [X(33), b - 58, 2], [X(37), b - 47, 2], [X(30), b - 44, 2]], '#7c76aa'); for (const j of [14, 18, 22]) quad(X(-31) - 7, b - j - 3, 14, 3, '#6a6496', null, { rag: 0 });
  }],
  bale: [76, 62, (x, b, v) => { // dead skin rolled up on itself
    const c = '#dab6a2', R = (X, B, w, r, k) => { poly([[X - w, B], [X - w, B - r * 2 + 3], [X - w + 4, B - r * 2], [X + w - 3, B - r * 2], [X + w, B - r * 2 + 3], [X + w, B]], tone(k, -0.05), (q, y, e) => { const m = (y - B + 400) % 8; return m === 0 ? tone(e, -0.32) : m === 1 ? tone(e, 0.24) : (q + Math.floor((y - B + 400) / 8) * 5 + 400) % 11 === 0 ? tone(e, -0.2) : hash(q >> 1, y >> 1, 307) < 0.1 ? tone(e, -0.08) : e; }, { rag: 0.18 }); lump(X - w, B - r, r * 0.8, r, tone(k, 0.14), (q, y, e) => { const d = Math.max(Math.abs(q - X + w) * 1.25, Math.abs(y - B + r)); return Math.floor(d) % 4 === 2 ? tone(e, -0.44) : Math.floor(d) % 4 === 3 ? tone(e, 0.12) : e; }, { rag: 0, n: 2.8, k: 0.03 }); rect(X - w - 1, B - r - 1, 2, 2, '#5c2c3c'); for (const a of [0.1, 0.62]) { quad(X - w + w * 2 * a + 8, B - r * 2 - 1, 4, r * 2 + 1, '#6a6496', (q, y, e) => ((q + y) % 4 === 0 ? tone(e, -0.3) : e), { rag: 0 }); } };
    if (v !== 1) R(x + 3, b - 19, 18, 10, tone(c, 0.05)); if (v === 2) R(x + 20, b - 4, 14, 9, '#cca092'); R(x - 2, b, 25, 12, c); if (v === 1) R(x + 8, b + 1, 20, 8, '#cca092');
  }],
  blister: [100, 74, (x, b, v) => { // a bubble gone slack
    const w = [38, 33, 41][v], h = [48, 56, 40][v], C = [['#c0b860', '#a49c4c', '#847c4a', '#6c5670', '#564684', '#3e3c78', '#2e3268'], ['#a890c0', '#8a70a8', '#6c5494', '#524684', '#3e3c78', '#343870', '#2a2c5c'], ['#c8c068', '#aca450', '#8a8448', '#746058', '#5c4a80', '#46407c', '#343870']][v];
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * w * 0.4; lump(x + a, b - 3, w * 0.28, 5, C[5 - i % 2], grain, { rag: 0.2 }); } // the slack skin at its foot
    poly([[x - w * 0.55, b - h], [x - w * 0.1, b - h - 3], [x + w * 0.45, b - h + 1], [x + w * 0.8, b - h * 0.72], [x + w, b - h * 0.4], [x + w + 3, b - h * 0.14], [x + w * 0.86, b - 1], [x + w * 0.3, b + 1], [x - w * 0.35, b], [x - w * 0.9, b - 1], [x - w - 3, b - h * 0.16], [x - w * 0.98, b - h * 0.44], [x - w * 0.82, b - h * 0.76]], C[2], bands(b - h - 2, h + 4, C), { rag: 0.2, shade: 0.34 });
    for (let i = 0; i < 4; i++) { const a = (i - 1.4) * w * 0.46, l = h * (0.2 + rnd() * 0.16); for (let j = 0; j < l; j++) dot(x + a + Math.round(Math.sin(j * 0.2 + i) * 1.4), b - 3 - j, tone(C[5], -0.3)); } // folds
    const q = x - w * 0.5, r = b - h * 0.84; rect(q, r, 13, 2, '#f6f2c4'); rect(q - 3, r + 2, 8, 3, '#f6f2c4'); rect(q - 5, r + 5, 4, 5, '#f6f2c4'); rect(q + 16, r, 3, 2, '#f6f2c4'); rect(q - 6, r + 13, 2, 3, '#f6f2c4');
  }],
  bags: [76, 96, (x, b, v) => { // a bent stalk that lets its bags hang
    const d = v % 2 ? -1 : 1, c = '#6a5a84', X = a => x + a * d; root(x, b, -1, 15, 4, c, grain); root(x, b, 1, 14, 4, c, grain); bar([[X(2), b, 5], [X(-7), b - 26, 4.2], [X(-3), b - 52, 3.6], [X(8), b - 72, 3], [X(22), b - 76, 2.2], [X(29), b - 68, 1.4]], c, (q, r, k) => (r % 9 === 0 ? tone(k, -0.3) : r % 9 === 1 ? tone(k, 0.2) : grain(q, r, k)), { rag: 0.2 });
    bar([[X(-5), b - 46, 2.8], [X(-18), b - 60, 2.2], [X(-27), b - 56, 1.4]], c, grain, { rag: 0.1 }); bar([[X(-6), b - 30, 2.4], [X(8), b - 42, 1.8], [X(15), b - 40, 1.2]], c, grain, { rag: 0.1 });
    for (const [a, y, l, w, h, k] of [[29, 68, 8, 9, 27, 0], [15, 75, 7, 7, 19, 1], [-27, 56, 6, 8, 23, 1], [-17, 60, 3, 6, 15, 0], [15, 40, 4, 7, 18, 2]]) { const Y = b - y + l, q = X(a), C = [['#c4bc62', '#a8a04e', '#8a844a', '#6c5670', '#463f7a'], ['#9a80b4', '#785e9c', '#5c4a88', '#46407c', '#34386e'], ['#aeb060', '#8c8a48', '#6c6446', '#54467a', '#3c3c78']][k]; rect(q, b - y, 1, l + 1, '#3c3454'); poly([[q - 2, Y], [q + 2, Y], [q + w * 0.7, Y + h * 0.4], [q + w, Y + h * 0.75], [q + w * 0.6, Y + h], [q - w * 0.6, Y + h + 1], [q - w, Y + h * 0.75], [q - w * 0.7, Y + h * 0.38]], C[1], bands(Y, h, C), { rag: 0.1 }); rect(q - w * 0.5, Y + h * 0.42, 2, 5, '#f4f0c0'); }
  }],
};
function fork2(x, y, c) { for (const [a, l] of [[-2, 11], [-1.2, 13], [-0.5, 10]]) { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; bar([[x, y, 1.8], [ex, ey, 1]], c, null, { rag: 0 }); rect(ex - 1, ey - 2, 3, 3, '#ff9ab8'); dot(ex - 1, ey - 2, '#ffe4ec'); } }

export const SHADE = { stump: 66, gate: 100, knot: 74, crown: 44, pipes: 62, loop: 60, mesa: 108, needle: 66, bale: 62, blister: 86, bags: 26 };
/** The picture of a landmark (null for a pool, which is part of the ground). */
export const giant = l => { const d = DRAW[l.k]; if (!d) return null; const v = l.v % 3; return picture(`corona ${l.k} ${v}`, d[0], d[1], () => d[2](Math.round(d[0] / 2), d[1] - 4, v)); };
