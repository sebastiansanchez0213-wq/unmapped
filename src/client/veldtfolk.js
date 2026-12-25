// Veldt's animals. The weavers are gone; these walked in off the plain and stayed. Fifteen kinds, 4 px a dot like the
// town they stand in, each with three coats and four ways to be: standing, walking, eating, asleep. An animal that
// sleeps under an unpicked roof has gone pale. They all look to the right. Drawing only.

import { picture, tone, mix, hash, fbm, dot, get, rect, line, poly, quad, lump, bar, part, at, rough } from './dots.js';
import { band } from './veldthouses.js';

const { floor, round, abs, min, max, sin, cos, PI, hypot } = Math;
const INK = '#1c1018', IRON = '#3a2630', BONE = '#e0cfa8', S = { rag: 0 }, GOLD = '#ffc83c';
/** Shadow on the ground from x0 to x1: one dark row and a broken one. */
const under = (x0, x1, b) => { for (let x = x0; x <= x1; x++) { dot(x, b + 1, '#22141c'); if ((x & 1) === 0 && x > x0 + 1 && x < x1 - 1) dot(x, b + 2, '#2c1a22'); } };
const hair = (s = 3, k = 0.2) => (x, y, c) => { const h = hash(x, floor((y + hash(x, 1, s) * 7) / 4), s); return h < 0.26 ? tone(c, -k) : h > 0.82 ? tone(c, k * 0.9) : c; };
const curls = (x, y, c) => { const r = floor(y / 4), i = floor((x + r * 2 + 90) / 4), m = (x + r * 2 + 90) % 4, n = ((y % 4) + 4) % 4, h = hash(i, r, 12); return n === 3 && m !== 1 ? tone(c, -0.3) : n === 0 && m === 1 ? tone(c, 0.26) : h < 0.25 ? tone(c, -0.14) : h > 0.8 ? tone(c, 0.12) : c; };
const hide = (x, y, c) => { const h = hash(x >> 1, y >> 1, 21); return h < 0.13 ? tone(c, -0.18) : h > 0.9 ? tone(c, 0.14) : c; };
const rings = (x, y, c) => ((x + y * 2 + 60) % 5 < 2 ? tone(c, -0.3) : c);
/** Hair hanging down from an edge: y(x) is the edge. */
const fringe = (x0, x1, y, c, len, s) => { for (let x = x0; x <= x1; x++) { const n = round(hash(x, s, 31) * len), k = tone(c, hash(x, s, 32) < 0.4 ? -0.32 : -0.14); for (let i = 0; i < n; i++) dot(x, round(y(x)) + i, i === n - 1 ? tone(c, -0.5) : k); } };
const leg = (pts, c, foot = null) => { bar(pts, c, null, S); const [x, y, w] = pts.at(-1); if (foot) rect(x - w, y - 1, w * 2 + 2, 2, foot); };
const l2 = c => tone(c, 0.3), eye = (x, y, shut = false) => { if (shut) { dot(x - 1, y, INK); dot(x, y, INK); } else { dot(x, y, INK); dot(x, y - 1, tone('#c8b8a0', -0.1)); } };
/** The lamps the weavers left: on a horn, on a tail, round a neck. The gold thread keeps them lit. */
const lantern = (x, y) => { x = round(x); y = round(y); dot(x, y, GOLD); dot(x, y + 1, '#d8942c'); rect(x - 2, y + 2, 5, 1, IRON); rect(x - 3, y + 3, 7, 6, IRON); rect(x - 2, y + 3, 5, 5, '#ffb03c'); rect(x - 1, y + 4, 3, 3, '#ffe48a'); dot(x, y + 5, '#fffbe0'); };
const HATS = [['#b8483c', '#e0a838'], ['#3a5a7a', '#e8dcc0'], ['#5a3a5a', '#d87a4a'], ['#4a6a4a', '#e0a838']];
const hat = (x, y, v, tip = 0) => { const [c, r] = HATS[v % 4]; x = round(x); y = round(y); quad(x - 6, y - 2, 12, 2, c, null, S); poly([[x - 4, y - 2], [x - 3 + tip, y - 8], [x + 2 + tip, y - 9], [x + 3, y - 2]], c, hide, S); rect(x - 3, y - 4, 6, 1, r); };

const COAT = { // body, second colour, skin
  horner: [['#8c6a4c', '#c8a878', '#4a3238'], ['#6f7450', '#a8a870', '#3e3440'], ['#a08a78', '#d8c4a0', '#5a3c40']], loaf: [['#5f5a70', '#8a8498', '#a88a94'], ['#7a5a48', '#a88468', '#c09a88'], ['#566a58', '#849a74', '#a89c8c']], stilt: [['#4a6c86', '#c8b48a', '#c88a4a'], ['#8c5a5a', '#e0c090', '#a87a4a'], ['#5c6a5a', '#d8d0b0', '#b8705a']],
  shawl: [['#b8743c', '#3a2030', '#e8d8b8'], ['#5a7088', '#e0b060', '#d8ccc0'], ['#84506c', '#e8c890', '#e0d0b8']], trestle: [['#6a4a3c', '#a83440', '#c8a880'], ['#3f4a5a', '#c89a3c', '#9aa0a0'], ['#6c5a3c', '#2f6a6c', '#c8b080']], snail: [['#b84a50', '#e88a6a', '#8c8498'], ['#3f7f90', '#8ac0b8', '#9a8a80'], ['#c89438', '#f0d078', '#7c7a8c']],
  potcrab: [['#c8683c', '#b0603c', '#e8c878'], ['#4a7c80', '#a07048', '#c89a58'], ['#a8485a', '#b0844c', '#f0d078']], gulper: [['#5e7048', '#8a9a5a', '#c8b878'], ['#6a5470', '#94789a', '#c8a890'], ['#7c6440', '#b09058', '#d8c088']], bolster: [['#c8563c', '#e8d8b8', '#5a3038'], ['#3f6f78', '#e0b050', '#2a3040'], ['#7a5a8a', '#d8b8a0', '#3a2838']],
  reed: [['#b89464', '#8a4a3c', '#6a4a40'], ['#8a8a78', '#4a6a70', '#4a4248'], ['#c0a080', '#6a4a78', '#6a4c50']], nub: [['#e0b84c', '#f8e0a0', '#c86a3c'], ['#c86a5a', '#f0b498', '#7a4a3a'], ['#8098a0', '#c0d0c8', '#d09048']], rugback: [['#a83440', '#d8b46c', '#2f6a6c'], ['#2c5a7c', '#e8dcc0', '#dc9430'], ['#5a2c4a', '#e0b860', '#a85a3c']],
  broom: [['#c8a050', '#8a6430', '#6a4a44'], ['#a89870', '#6a5a48', '#584650'], ['#b88048', '#74422c', '#5a3c40']], hatstuck: [['#7c7088', '#a89ab0', '#544a60'], ['#8a6c58', '#b89a80', '#5c4440'], ['#66786c', '#98a890', '#48504c']], oldhorn: [['#7c5a42', '#b08a5c', '#40303a'], ['#7c5a42', '#b08a5c', '#40303a'], ['#7c5a42', '#b08a5c', '#40303a']],
};

/** Each kind: [wide, high, how(b, coat, o)]; b is the row its feet stand on. o: s(k) a leg's step, eat, lie, v, lamp(x, y). */
const MAKE = {
  // a barrel of wool with a face like a shoe, and horns it has to carry about
  horner: [38, 34, (b, [c, l, k], o) => {
    const up = o.lie ? 0 : 6, y = b - up, hy = y - 9 + (o.eat ? up + 4 : o.lie ? 6 : 2); under(4, 32, b);
    if (!o.lie) for (const [x, n] of [[9, 1], [22, 0]]) leg([[x, y - 2, 1.6], [x + o.s(n), b - 1, 1.2]], tone(k, -0.2), '#2a1a22');
    if (!o.lie) for (const [x, n] of [[6, 0], [25, 1]]) leg([[x, y - 2, 1.8], [x + o.s(n), b - 1, 1.3]], k, '#2a1a22');
    poly([[3, y - 2], [2, y - 9], [6, y - 14], [13, y - 15], [19, y - 18], [26, y - 16], [29, y - 8], [27, y - 1], [16, y], [7, y]], c, curls, { rag: 0.8 }); fringe(4, 27, () => y, c, o.lie ? 1 : 5, 2);
    for (let i = 0; i < 26; i++) { const x = 5 + floor(hash(i, 3, 9) * 20), q = y - 16 + floor(hash(i, 4, 9) * 5); if (get(x, q)) dot(x, q, l); } poly([[1, y - 8], [3, y - 11], [4, y - 6], [2, y - 3]], l, hair(4), S); bar([[5, y - 11, 1.7], [2, y - 15, 1.6], [4, y - 19, 1.3], [8, y - 18, 0.8]], tone(BONE, -0.12), rings, S);
    poly([[25, hy - 4], [31, hy - 2], [35, hy + 4], [35, hy + 8], [31, hy + 8], [27, hy + 5], [24, hy + 2]], k, hide, S); rect(33, hy + 5, 2, 1, tone(k, 0.3)); dot(34, hy + 6, INK); eye(29, hy + 1, o.lie); poly([[23, hy - 1], [26, hy - 1], [24, hy + 4], [21, hy + 3]], tone(k, 0.14), null, S);
    bar([[27, hy - 3, 2.3], [22, hy - 7, 2.2], [22, hy - 12, 1.9], [27, hy - 14, 1.6], [31, hy - 11, 1.3], [30, hy - 7, 0.8]], BONE, rings, S); o.lamp(31, hy - 9);
    if (o.v % 5 === 1) at(6, y - 14 - 11, () => MAKE.nub[2](12, COAT.nub[o.v % 3], { ...o, lie: true, bare: true })); if (o.v % 5 === 3) for (const [x, q] of [[8, -15], [12, -16], [10, -17]]) { line(x, y + q, x + 1, y + q - 4, '#7f8a44'); dot(x + 1, y + q - 5, '#e8c04a'); }
  }],
  // walks on its knuckles. There is a front; it is the end with the hose
  loaf: [48, 40, (b, [c, l, k], o) => {
    const q = o.lie ? 9 : 0, a = o.s(0), e = o.s(1); under(3, 40, b); if (!o.lie) bar([[26, b - 18, 3.4], [31 + e, b - 8, 2.8], [30 + e, b - 2, 2.8]], tone(c, -0.3), hair(5), S);
    const N = o.lie ? [[33, b - 14, 3.2], [40, b - 8, 2.4], [38, b - 1, 1.9], [30, b - 1, 1.6]] : o.eat ? [[33, b - 22, 3.4], [39, b - 14, 2.6], [40, b - 6, 2], [38, b - 1, 1.7]] : [[33, b - 23, 3.4], [40, b - 19, 2.7], [42, b - 11, 2], [45, b - 13, 1.6]], [nx, ny] = N.at(-1); bar(N, k, (x, y, g) => ((x + y + 90) % 3 === 0 ? tone(g, -0.24) : g), S); for (const [i, j] of [[-1, -2], [1, 0], [-1, 1]]) rect(nx + i, ny + j, 2, 1, tone(k, 0.3));
    poly([[3, b - 1], [2, b - 12 + q / 2], [7, b - 24 + q], [16, b - 32 + q], [26, b - 32 + q], [35, b - 25 + q], [37, b - 13 + q / 2], [32, b - 5], [14, b]], c, hair(6, 0.24), { rag: 0.9 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const x = 7 + i * 5 + (j >> 2), y = b - 28 + q + i % 3 * 2 + j; if (get(x, y) && get(x - 1, y - 2)) dot(x, y, tone(l, j > 6 ? -0.2 : 0)); }
    fringe(25, 36, x => b - 27 + q + (x - 25) * 0.3, tone(c, 0.12), 13, 14); for (const x of [29, 33]) { dot(x, b - 20 + q, INK); if (!o.lie) dot(x, b - 19 + q, INK); } for (const [x, h] of [[13, 5], [19, 7], [24, 4]]) { line(x, b - 32 + q, x - 2, b - 32 + q - h, tone(k, -0.2)); rect(x - 3, b - 33 + q - h, 2, 2, l); }
    if (o.lie) bar([[10, b - 6, 3], [18, b - 2, 2.6], [26, b - 2, 2.4]], tone(c, 0.05), hair(7), S); else { bar([[15, b - 22, 4.2], [18 + a, b - 10, 3.4], [16 + a, b - 3, 3.4]], tone(c, 0.05), hair(7, 0.24), S); for (let i = 0; i < 4; i++) rect(13 + a + i * 2, b - 1, 1, 2, tone(k, -0.4)); bar([[6, b - 6, 3], [7 + e, b - 1, 2.4]], tone(c, -0.12), hair(8), S); }
    o.lamp(42, b - 24 + q); if (o.v % 3 === 2) hat(18, b - 32 + q, o.v, -2);
  }],
  // a duster on five canes, with one neck for eating and one for worrying
  stilt: [50, 52, (b, [c, l, k], o) => {
    const y = o.lie ? b - 7 : b - 25; under(6, 34, b);
    if (!o.lie) for (const [x, n, d] of [[13, 1, -0.3], [25, 0, -0.3], [8, 0, 0], [18, 1, 0], [28, 0, 0]]) { const s = o.s(n), w = x < 16 ? -4 : 4; bar([[x, y + 2, 1.1], [x + w + s, b - 13, 0.9], [x + s * 1.4 + w / 2, b, 0.7]], tone(k, d), null, S); rect(x + w + s - 1, b - 14, 3, 3, tone(k, d + 0.2)); }
    const head = (hx, hy, up) => { if (up) { poly([[hx - 2, hy - 3], [hx + 3, hy - 3], [hx + 12, hy - 1], [hx + 12, hy + 1], [hx + 3, hy + 3], [hx - 2, hy + 2]], k, (x, y2, g) => (x > hx + 9 ? tone(g, -0.35) : g), S); line(hx + 3, hy + 1, hx + 11, hy, tone(k, -0.5)); for (let i = 0; i < 4; i++) line(hx - 1, hy - 3, hx - 5 + i, hy - 6 - (i % 2) * 2, i % 2 ? c : l); dot(hx + 1, hy - 1, INK); } else { poly([[hx - 2, hy - 2], [hx + 2, hy - 2], [hx + 2, hy + 4], [hx + 1, hy + 9], [hx - 1, hy + 9], [hx - 2, hy + 4]], k, (x, y2, g) => (y2 > hy + 6 ? tone(g, -0.35) : g), S); dot(hx, hy, INK); } };
    const two = o.lie ? [[[26, y + 1, 2], [33, y - 1, 1.6], [36, b - 3, 1.4]], [[24, y - 2, 2], [28, y - 8, 1.6], [34, y - 9, 1.4]]] : [[[27, y, 2.2], [34, y + 2, 1.7], [37, y + 9, 1.4], [36, b - 10, 1.4]], [[25, y - 3, 2.4], [30, y - 8, 1.8], [27, y - 15, 1.5], [31, y - 21, 1.5]]];
    bar(two[0], tone(l, -0.12), rings, S); if (o.lie) head(37, b - 2, true); else if (o.eat) head(36, b - 9, false); else head(37, b - 11, true); bar(two[1], l, rings, S);
    poly([[2, y - 3], [5, y - 8], [14, y - 10], [24, y - 8], [30, y - 1], [26, y + 4], [15, y + 6], [7, y + 4]], c, hair(9, 0.3), { rag: 1 }); for (let i = 0; i < 9; i++) { const x = 3 + i * 3, h = 3 + floor(hash(i, 5, 9) * 5); line(x, y - 2 + i % 3, x - 3, y + 1 + h, tone(c, i % 2 ? 0.2 : -0.3)); } for (let i = 0; i < 4; i++) line(5, y - 5 + i, 0, y - 6 + i * 3, i % 2 ? l : tone(c, -0.2)); const [hx, hy] = two[1].at(-1); head(hx, hy, true); o.lamp(o.lie ? 20 : 31, y - (o.lie ? 9 : 5));
  }],
  // wears its own wings like a shawl, and never seems to use them
  shawl: [40, 30, (b, [c, d, l], o) => {
    const y = b - (o.lie ? 0 : 3), p = band(0, o.v + 2, [c, d, l]), f = o.f ? 1 : 0; under(3, 33, b); if (!o.lie) for (let i = 0; i < 5; i++) line(8 + i * 5, y - 2, 7 + i * 5 + (o.f && (i + o.f) % 2 ? 2 : 0), b, i % 2 ? IRON : '#5a4048');
    lump(27, y - 7, 5, 6, l, hair(5, 0.26), { rag: 0, ph: 2 }); const body = (dy, k) => poly([[1, y - 1 - dy], [3, y - 9 - dy], [10, y - 17 - dy], [19, y - 19], [26, y - 14], [27, y - 6], [22, y - 1], [12, y + 1 - dy]], k, (x, q, e) => { const m = (((q - y + 60) + (x >> 2)) % 17 + 17) % 17, t = m < 11 ? p(x + 60, m) : null; return t ? mix(t, e, 0.18) : hash(x, q >> 1, 5) < 0.24 ? tone(e, -0.2) : e; }, { rag: 0.8 });
    if (f) body(2, tone(c, -0.2)); body(0, c); fringe(3, 22, x => y - (x < 6 ? 1 : 0), c, 4, 6);
    const hy = y - 7 + (o.eat || o.lie ? 3 : 0); poly([[28, hy - 4], [33, hy - 3], [35, hy + 1], [32, hy + 4], [28, hy + 4]], '#3a2830', hide, S); line(33, hy + 2, 35, hy + 4, '#6a4a50'); for (const [a, e] of [[-3, -9], [2, -7]]) { line(31, hy - 4, 34 + a, hy + e, l); line(34 + a, hy + e, 39 + a, hy + e - 1, l); for (let i = 0; i < 4; i++) dot(35 + a + i, hy + e + 1 + (i & 1), tone(l, -0.2)); } o.lamp(20, y - 19 - 1);
  }],
  // six knees higher than its back, and somebody's tablecloth still on it
  trestle: [58, 42, (b, [c, d, l], o) => {
    const y = o.lie ? b - 6 : b - 20, K = o.lie ? 15 : 13; under(6, 50, b); const L = (hx, kx, fx, n, k) => { const s = o.s(n); bar([[hx, y, 1.7], [kx + s / 2, y - K + 6, 1.4], [fx + s, b, 0.8]], k, null, S); rect(kx - 1 + round(s / 2), y - K + 5, 3, 2, tone(k, 0.2)); };
    for (const [h, k, f, n] of [[14, 11, 9, 1], [26, 27, 26, 0], [38, 43, 45, 1]]) L(h, k, f, n, tone(c, -0.3));
    poly([[7, y - 2], [10, y - 6], [40, y - 7], [45, y - 3], [43, y + 3], [36, y + 6], [16, y + 6], [9, y + 3]], c, (x, q, e) => (x % 6 === 0 ? tone(e, -0.34) : hide(x, q, e)), { rag: 0.4 }); poly([[17, y + 4], [34, y + 4], [30, y + 9], [21, y + 9]], l, hide, S);
    const p = band(0, o.v, ['#e8dcc0', d, '#d8a84a']); poly([[14, y - 8], [36, y - 9], [38, y + 2], [35, y + 5], [31, y + 2], [27, y + 6], [22, y + 3], [18, y + 6], [13, y + 2]], '#e8dcc0', (x, q, e) => p(x, q - y + 8) ?? e, { ...S, light: 0.12 });
    for (const [h, k, f, n] of [[10, 4, 2, 0], [24, 21, 19, 1], [41, 49, 52, 0]]) L(h, k, f, n, c);
    const hy = y + (o.lie ? 3 : o.eat ? 14 : 5); bar([[44, y - 1, 1.6], [48, hy - 2, 1.4]], tone(c, 0.1), null, S); poly([[46, hy - 3], [52, hy - 2], [54, hy + 3], [50, hy + 6], [46, hy + 4]], l, hide, S); for (const [x, q] of [[49, 0], [51, 1], [50, 2]]) dot(x, hy + q, INK); line(52, hy + 5, 54, hy + 8, IRON); line(49, hy + 6, 49, hy + 8, IRON); o.lamp(o.lie ? 49 : 4, y - K + 7); if (o.v % 4 === 0) { quad(20, y - 13, 6, 4, '#4a7c94', null, S); rect(26, y - 12, 2, 1, '#4a7c94'); }
  }],
  // it has wound itself a house and pulls the loose end behind it
  snail: [44, 34, (b, [c, l, k], o) => {
    under(3, 38, b); poly([[2, b], [5, b - 4], [24, b - 5], [29, b - 10], [35, b - 11], [38, b - 7], [37, b - 2], [33, b]], k, hide, S); rect(4, b, 32, 1, tone(k, -0.4)); for (let i = 0; i < 6; i++) dot(24 + i * 2, b - 3 - i, tone(k, 0.3));
    part((x, y) => { const u = (x - 16) / 13.5, v = (y - b + 15) / 12.5, e = (hash(floor(x / 2), floor(y / 2), 3) - 0.5) * 0.16; return abs(u) ** 2.5 + abs(v) ** 2.5 < 1 + e; }, [1, b - 29, 31, b - 2], c, (x, y, e) => { const a = floor(((x - 16) + (y - b + 15) * 1.2 + 80) / 13) % 3, t = a === 0 ? x + y * 2 : a === 1 ? x * 2 - y : x - y * 2 + 90, m = ((t % 5) + 5) % 5; return m === 0 ? tone(e, -0.4) : m === 2 ? (a === 1 ? l : tone(e, 0.2)) : e; }, S); line(14, b - 27, 20, b - 30, l); line(3, b - 6, 0, b - 3, c); line(0, b - 3, 3, b, l);
    if (!o.lie) for (const [x, h, d] of [[32, 9, -1], [36, 7, 1]]) { const q = o.eat ? 4 : 0; line(x, b - 11 + q / 2, x + d + (o.eat ? 2 : 0), b - 11 - h + q, k, 2); rect(x + d + (o.eat ? 2 : 0), b - 12 - h + q, 2, 2, INK); } if (o.eat) { line(37, b - 3, 41, b - 1, '#8a9a4a'); dot(41, b - 2, '#b8c86a'); } o.lamp(o.lie ? 30 : 31, b - 21); if (o.v % 4 === 2) hat(15, b - 26, o.v, 2);
  }],
  // moved into the kitchen, literally
  potcrab: [38, 30, (b, [c, p, l], o) => {
    under(5, 31, b); const s = o.s(0), e = o.s(1); if (!o.lie) for (const [x, kx, fx, n] of [[10, 4, 2, s], [12, 7, 7, e], [24, 29, 30, s], [22, 26, 25, e]]) { bar([[x, b - 5, 1.5], [kx, b - 8, 1.3], [fx + n, b, 0.8]], c, null, S); }
    const m = o.v % 3, y = b - (o.lie ? 0 : 3); if (m === 0) { poly([[8, y - 2], [6, y - 10], [9, y - 17], [13, y - 19], [22, y - 19], [26, y - 17], [28, y - 10], [26, y - 2]], p, (x, q, k) => ((y - q) % 8 === 5 ? l : (y - q) % 8 === 4 ? ((x >> 1) % 2 ? tone(k, -0.4) : k) : (y - q) % 8 === 3 ? l : hide(x, q, k)), S); quad(11, y - 21, 12, 3, tone(p, 0.15), null, S); line(24, y - 16, 22, y - 11, tone(p, -0.5)); line(22, y - 11, 24, y - 8, tone(p, -0.5)); }
    else if (m === 1) { poly([[7, y - 2], [5, y - 14], [29, y - 14], [27, y - 2]], p, (x, q, k) => ((floor(x / 3) + floor(q / 2)) % 2 ? tone(k, -0.24) : tone(k, 0.08)), S); quad(4, y - 16, 26, 3, l, null, S); for (const [x, h, k] of [[9, 4, '#b8443c'], [14, 6, '#e8dcc6'], [19, 5, '#d8a848'], [24, 4, '#4a8a8c']]) poly([[x - 2, y - 16], [x - 1, y - 16 - h], [x + 3, y - 16 - h], [x + 4, y - 16]], k, curls, S); }
    else { poly([[7, y - 2], [6, y - 9], [11, y - 15], [23, y - 15], [28, y - 9], [27, y - 2]], p, (x, q, k) => (q === y - 9 ? tone(k, -0.4) : hide(x, q, k)), S); quad(13, y - 18, 8, 3, l, null, S); bar([[27, y - 8, 1.6], [32, y - 13, 1.1]], p, null, S); line(9, y - 15, 12, y - 21, IRON, 2); line(12, y - 21, 22, y - 21, IRON, 2); line(23, y - 21, 26, y - 15, IRON, 2); }
    rect(10, y - 3, 15, 3, INK); if (!o.lie) { rect(14, y - 2, 1, 1, '#c8b8a0'); rect(20, y - 2, 1, 1, '#c8b8a0'); const q = o.eat ? 3 : 0; bar([[25, b - 4, 1.8], [31, b - 6 + q, 1.6]], c, null, S); poly([[30, b - 8 + q], [33, b - 13 + q], [36, b - 12 + q], [34, b - 9 + q], [37, b - 8 + q], [35, b - 4 + q], [31, b - 4 + q]], tone(c, 0.12), hide, S); } o.lamp(m === 2 ? 33 : 29, y - 14);
  }],
  // it swallowed the lamp. The lamp did not mind
  gulper: [40, 32, (b, [c, l, g], o) => {
    const q = o.lie ? 3 : 0, a = o.s(0); under(3, 32, b); bar([[7, b - 6, 3.4], [5 + a, b - 1, 2.2]], tone(c, -0.2), hide, S); for (let i = 0; i < 7; i++) { const x = 6 + i * 3, h = 4 + (i * 5) % 6, y = b - 16 - [0, 2, 4, 5, 5, 4, 3][i] + q; bar([[x, y + 2, 1.2], [x - 3 - (i & 1), y - h + 2, 0.8]], i % 2 ? l : tone(l, -0.24), null, S); dot(x - 4 - (i & 1), y - h + 1, g); }
    poly([[3, b - 2], [2, b - 9], [7, b - 16 + q], [15, b - 20 + q], [25, b - 20 + q], [31, b - 15 + q], [33, b - 9], [28, b - 1], [10, b]], c, (x, y, k) => { const h = hash(floor(x / 3), floor(y / 3), 8); return h < 0.2 && x % 3 === 1 && y % 3 === 1 ? l : h > 0.8 && y < b - 12 ? tone(k, 0.12) : hide(x, y, k); }, { rag: 0.5 });
    part((x, y) => { const u = (x - 22) / 9.6, v = (y - b + 6) / 6.6; return abs(u) ** 2.6 + abs(v) ** 2.6 < 1 + (hash(x >> 1, y >> 1, 5) - 0.5) * 0.16; }, [11, b - 14, 33, b + 1], '#f0a840', (x, y) => { const u = abs(x - 22), v = abs(y - b + 6); return u < 2 && v < 3 ? '#fffbe0' : u < 4 && v < 5 ? '#ffe48a' : u === 4 || v === 5 ? (u < 5 && v < 6 ? '#8a4a28' : '#f8b848') : (x * 2 + y) % 7 === 0 ? '#c87a34' : '#f0a840'; }, { ...S, light: 0.1, shade: 0.24 });
    line(13, b - 13 + q, 33, b - 12 + q, INK); line(13, b - 13 + q, 11, b - 15 + q, INK); for (const x of [20, 23, 27, 30]) { if (o.lie) dot(x, b - 15 + q, INK); else rect(x, b - 16 + q, 1, 2, INK); } bar([[10, b - 6, 2], [11 + o.s(1), b - 1, 1.8]], c, null, S); rect(9 + o.s(1), b, 6, 1, tone(c, -0.4)); if (o.eat) line(33, b - 12, 38, b - 3, '#c86a6a', 2);
  }],
  // neither end has made up its mind
  bolster: [58, 24, (b, [c, l, d], o) => {
    const y = b - (o.lie ? 3 : 6), w = i => (o.lie ? 0 : sin(i * 0.9 + (o.f || 0) * 1.6) * (o.f ? 1.6 : 0.8)), P = Array.from({ length: 9 }, (_, i) => [5 + i * 5.4, y + w(i), 4 - (i === 0 || i === 8 ? 1 : 0)]); if (!o.lie) { P[7][1] -= 1; P[8][1] -= o.eat ? -2 : 5; } under(4, 50, b);
    if (!o.lie) for (let i = 0; i < 8; i++) rect(7 + i * 5 + (o.f ? ((i + o.f) % 2 ? 1 : -1) : 0), y + 3, 2, b - y - 2, d); bar(P, c, (x, q, k) => { const n = floor((x + 2) / 5) % 3, m = (x + 2) % 5; return m === 0 ? tone(k, -0.35) : n === 1 ? (m === 2 ? tone(l, -0.12) : l) : (x + q) % 3 === 0 ? tone(k, -0.12) : k; }, S);
    for (let i = -2; i < 3; i++) line(2, y + w(0) + i, -1 + abs(i), y + w(0) + i * 2, i % 2 ? l : c); const [hx, hy] = P[8]; rect(hx, hy - 1, 4, 1, INK); rect(hx + 1, hy, 3, 2, '#c8606a'); for (let i = 0; i < 3; i++) line(hx + 1, hy - 3, hx + 3 + i, hy - 6 + i * 2, i % 2 ? c : l); if (o.eat) for (let i = 0; i < 4; i++) line(hx + 4, hy + 1, hx + 6, b - i, '#c8b05c'); o.lamp(7, y - 4);
  }],
  // grew towards the roofs, because that is where the taste is
  reed: [44, 66, (b, [c, d, k], o) => {
    const y = o.lie ? b - 7 : b - 19; under(3, 32, b); const spool = (x, q, e) => { const m = ((q % 7) + 7) % 7; return m < 2 ? d : m === 2 || m === 6 ? tone(e, -0.26) : (x + q) % 3 === 0 ? tone(e, 0.12) : e; };
    if (!o.lie) for (const [x, kx, fx, n, e] of [[16, 18, 17, 0, -0.3], [10, 2, 4, 1, 0], [22, 31, 29, 0, 0]]) { const s = o.s(n); bar([[x, y, 1.9], [kx + s, y - 5, 1.6], [fx + s * 1.4, b, 1]], tone(k, e + 0.1), null, S); rect(kx + s - 1, y - 7, 3, 3, tone(k, e + 0.34)); rect(fx + s * 1.4 - 1, b - 1, 5, 2, tone(k, e - 0.2)); }
    const n = o.lie ? [[19, y - 2, 3.6], [29, y - 5, 2.6], [33, b - 3, 2], [25, b - 1, 1.6]] : o.eat ? [[19, y - 4, 4], [14, y - 14, 3], [23, y - 21, 2.3], [31, y - 16, 1.8]] : [[18, y - 4, 4], [13, y - 15, 3.1], [21, y - 25, 2.4], [17, y - 36, 1.9], [23, y - 41, 1.6]], [hx, hy] = n.at(-1);
    poly([[4, y - 1], [6, y - 7], [14, y - 9], [23, y - 8], [27, y - 1], [22, y + 5], [9, y + 5]], c, spool, { rag: 0.6 }); fringe(6, 24, () => y + 4, c, 5, 15); bar(n, c, spool, S); line(4, y - 3, 0, y + 6, d); dot(0, y + 7, l2(d));
    const w = o.lie ? -1 : 1, H = (x, q) => [hx + x * w, hy + q]; poly([H(-3, -3), H(9, -4), H(13, -2), H(13, 1), H(8, 2), H(-2, 3)], tone(k, 0.12), hide, S); poly([H(1, 2), H(11, 2), H(9, 5), H(2, 5)], tone(k, -0.2), null, S); for (let i = 0; i < 5; i++) dot(hx + (2 + i * 2) * w, hy + 2, '#f0e8d0'); dot(hx, hy - 1, INK); dot(hx + 3 * w, hy - 2, INK); if (o.eat) for (let i = 0; i < 5; i++) line(hx + 9 + (i >> 1), hy + 3, hx + 10 + i, hy + 7 + (i & 1), i % 2 ? '#d8b45c' : '#a83440'); for (let i = 0; i < 6; i++) line(hx - 2 * w, hy - 2, hx - (4 + (i % 3)) * w, hy - 6 + i * 2, i % 2 ? d : c); o.lamp(o.lie ? 8 : 17, y - (o.lie ? 9 : 12));
  }],
  // comes in lines. Nobody has seen the front of one of those lines
  nub: [18, 20, (b, [c, l, k], o) => {
    const q = o.lie ? 0 : 2; if (!o.bare) under(3, 13, b); if (!o.lie) for (const [x, n] of [[6, 0], [10, 1]]) { rect(x + o.s(n) / 2, b - 2, 1, 3, k); rect(x + o.s(n) / 2, b, 2, 1, k); }
    part((x, y) => { const u = (x - 8) / 6.3, v = (y - b + 5 + q) / 5.4; return abs(u) ** 2.3 + abs(v) ** 2.3 < 1 + (hash(x, y >> 1, o.v + 3) - 0.5) * 0.55; }, [1, b - 12 - q, 15, b + 1 - q], c, (x, y, e) => (hash(x, y, 7) < 0.3 ? l : hash(x, y, 8) < 0.24 ? tone(e, -0.2) : e), S); const h = o.eat ? 2 : 0; if (o.lie) rect(10, b - 4, 3, 1, INK); else { rect(9, b - 6 - q + h, 5, 3, INK); dot(10, b - 6 - q + h, '#f0e8d0'); dot(12, b - 6 - q + h, '#f0e8d0'); if (o.eat) rect(12, b - 3, 4, 1, '#d8b45c'); } line(5, b - 11 - q, 2, b - 15 - q, k); rect(1, b - 16 - q, 2, 2, l); line(9, b - 11 - q, 10, b - 16 - q, k); rect(10, b - 17 - q, 2, 2, l); if (o.v % 4 === 3) o.lamp(3, b - 9);
  }],
  // lies down on floors on purpose
  rugback: [60, 26, (b, [c, l, d], o) => {
    const p = band(0, o.v * 2 + 1, [l, c, d]), t = b - 14, s = o.f ? 1 : 0; under(5, 50, b); if (!o.lie) for (const [x, n] of [[12, 0], [22, 1], [34, 0], [43, 1]]) { rect(x + o.s(n), b - 1, 4, 2, '#5a4048'); dot(x + o.s(n) + 3, b, BONE); }
    poly([[9, t - s], [43, t + s], [49, b - 1], [4, b - 1 - s]], c, (x, y, e) => { const q = y - t, u = x + (y - t) * 0.4; return q < 2 || q > 11 ? tone(c, -0.1) : u < 14 || u > 47 ? d : p(floor(u), q - 2) ?? e; }, { ...S, light: 0.16, shade: 0.24 }); for (let i = 0; i < 7; i++) { const y = t + 1 + i * 2, x = 8 - round(i * 0.7); line(x, y, x - 4, y + (i % 2), i % 2 ? l : tone(l, -0.24)); } for (let i = 0; i < 9; i++) if (hash(i, o.v, 4) < 0.6) dot(12 + i * 4, t - 1, l);
    const h = o.eat ? 2 : o.lie ? 2 : -1; poly([[45, t + 2 + h], [52, t + 2 + h], [57, t + 6 + h], [57, t + 9 + h], [51, t + 11 + h], [46, t + 9 + h]], tone(d, -0.1), hide, S); rect(52, t + 8 + h, 6, 1, INK); eye(51, t + 5 + h, o.lie); dot(56, t + 6 + h, INK); for (const y of [2, 4]) line(46, t + y + h, 42, t + y - 3 + h, l); o.lamp(8, t - 6);
  }],
  // things stay on it. It has stopped asking
  broom: [48, 36, (b, [c, d, k], o) => {
    const y = b - (o.lie ? 0 : 3); under(5, 40, b); if (!o.lie) for (const [x, n] of [[11, 0], [17, 1], [27, 0], [31, 1]]) { bar([[x, b - 4, 1.8], [x + o.s(n), b - 1, 1.3]], k, null, S); rect(x + o.s(n), b, 4, 1, BONE); }
    poly([[5, y - 2], [6, y - 11], [14, y - 18], [24, y - 18], [32, y - 11], [35, y - 5], [30, y], [12, y]], d, hair(4, 0.3), { rag: 0.8 }); for (let i = 0; i < 74; i++) { const u = hash(i, 1, 41), v = (i % 5) / 5, x = 31 - u * 24 - v * 3, q = y - 3 - v * 13 * (1 - abs(u - 0.45)), n = 7 + hash(i, 2, 41) * 5, k2 = hash(i, 3, 41), e = k2 < 0.3 ? tone(c, -0.26) : k2 > 0.75 ? tone(c, 0.24) : c; line(x, q, x - n * 0.72, q - n * (0.36 + 0.4 * (1 - u)), e); dot(x - n * 0.72 - 1, q - n * (0.36 + 0.4 * (1 - u)) - 1, '#5a3c24'); }
    const hy = y - 5 + (o.lie ? 2 : 0); poly([[29, hy - 6], [36, hy - 4], [42, hy + 1], [46, hy + 4], [45, hy + 6], [38, hy + 5], [30, hy + 4]], k, hide, S); rect(45, hy + 4, 2, 2, INK); eye(35, hy - 1, o.lie); poly([[30, hy - 7], [33, hy - 9], [34, hy - 5]], tone(k, 0.2), null, S);
    const X = 12, Q = y - 24; if (o.v % 4 === 0) { quad(X, Q, 6, 7, '#b8443c', (x, y2, e) => (y2 % 3 === 0 ? '#e8dcc0' : e), S); quad(X + 5, Q + 5, 5, 3, '#b8443c', null, S); } else if (o.v % 4 === 1) hat(X + 5, Q + 6, o.v, -3); else if (o.v % 4 === 2) { quad(X, Q + 1, 9, 6, '#f0e8d8', null, S); rect(X + 2, Q + 3, 5, 1, '#8a7a84'); rect(X + 2, Q + 5, 3, 1, '#8a7a84'); } else lump(X + 5, Q + 5, 4, 3.4, '#a8703c', (x, y2, e) => (x % 3 === 0 ? tone(e, -0.24) : e), { ...S, ph: 1 }); o.lamp(6, y - 17);
  }],
  // the hat was already there when it put its head in
  hatstuck: [46, 32, (b, [c, l, k], o) => {
    const up = o.lie ? 0 : 7, y = b - up; under(5, 34, b); if (!o.lie) for (const [x, n, e] of [[11, 1, -0.3], [25, 0, -0.3], [7, 0, 0], [22, 1, 0]]) leg([[x, y - 2, 2.2], [x + o.s(n), b - 1, 1.6]], tone(c, e), tone(k, e - 0.2));
    poly([[4, y - 2], [3, y - 9], [9, y - 14], [18, y - 13], [27, y - 15], [32, y - 9], [31, y - 2], [24, y + 1], [10, y + 1]], c, (x, q, e) => (x < 14 && q > y - 12 ? (hash(x >> 1, q >> 1, 6) < 0.12 ? l : tone(e, 0.12)) : (x * 2 + q) % 11 === 0 ? tone(e, -0.24) : hide(x, q, e)), { rag: 0.4 }); for (let i = 0; i < 9; i++) line(15 + i * 1.6, y - 13 - (i > 5 ? 1 : 0), 14 + i * 1.6, y - 16 - (i % 3), k); line(3, y - 8, 1, y - 3, c, 2); rect(0, y - 2, 3, 3, k);
    const h = o.eat ? 7 : o.lie ? 7 : 0, [a, r] = HATS[o.v % 4], T = y - 12 + h; for (const [x, q] of [[29, -5], [33, -6]]) poly([[x - 1, T + 1], [x - 2, T + q], [x + 2, T + q + 1], [x + 2, T + 1]], k, null, S);
    poly([[30, T - 4], [34, T - 6], [36, T + 11], [32, T + 11]], tone(a, 0.12), null, S); poly([[35, T - 2], [43, T], [44, T + 9], [35, T + 9]], a, hide, S); for (let i = 0; i < 9; i++) { dot(37, T - 0 + i, r); dot(38, T - 0 + i, r); } line(44, T + 1, 44, T + 8, tone(a, -0.4)); o.lamp(1, y - 10);
  }],
  // the oldest thing in town that is still breathing
  oldhorn: [92, 70, (b, [c, l, k], o) => {
    const up = o.lie ? 0 : 11, y = b - up, hy = y - 16 + (o.eat ? up + 6 : o.lie ? 13 : 4); under(6, 78, b);
    if (!o.lie) { for (const [x, n] of [[22, 1], [55, 0]]) leg([[x, y - 4, 4.4], [x + o.s(n) * 1.5, b - 2, 3.4]], tone(c, -0.4), '#2a1a22'); for (const [x, n] of [[13, 0], [63, 1]]) leg([[x, y - 4, 5], [x + o.s(n) * 1.5, b - 2, 3.8]], tone(c, -0.2), '#2a1a22'); }
    poly([[4, y - 2], [2, y - 16], [7, y - 29], [18, y - 36], [32, y - 38], [46, y - 44], [58, y - 42], [68, y - 30], [71, y - 14], [66, y - 1], [40, y + 1], [14, y + 1]], c, (x, q, e) => { const t = fbm(x * 1.6, q * 0.6, 5, 9), s = hash(x, floor((q + hash(x, 1, 2) * 9) / 6), 3); return q < y - 30 + sin(x * 0.4) * 3 && t > 0.44 ? (s < 0.4 ? '#7a8448' : s > 0.8 ? '#a8a85c' : '#8c9450') : s < 0.28 ? tone(e, -0.24) : s > 0.8 ? tone(e, 0.16) : t > 0.6 ? tone(e, 0.08) : e; }, { rag: 1 });
    fringe(6, 66, () => y - 1, c, o.lie ? 2 : 10, 4); fringe(8, 60, x => y - 14 + sin(x * 0.3) * 2, tone(c, 0.1), 7, 5); for (const [x, q, h] of [[14, -34, 6], [17, -36, 8], [21, -36, 5], [50, -43, 7], [54, -43, 5]]) { line(x, y + q, x + 1, y + q - h, '#8a9448'); dot(x + 1, y + q - h - 1, '#e8a03c'); dot(x + 2, y + q - h, '#ffd06a'); }
    for (let i = 0; i < 13; i++) line(29 + i, y - 39 + abs(i - 6) * -0.4, 27 + i + (i * 5) % 7, y - 42 + (i * 3) % 3, i % 2 ? '#8a6438' : '#c8a058'); quad(32, y - 45, 4, 4, '#f0e8d4', null, S); quad(37, y - 44, 4, 4, '#c8d8d0', null, S);
    poly([[62, hy - 10], [72, hy - 9], [80, hy + 1], [86, hy + 9], [87, hy + 15], [80, hy + 17], [71, hy + 13], [62, hy + 6]], k, hide, { rag: 0.4 }); poly([[60, hy - 11], [71, hy - 12], [76, hy - 5], [72, hy + 1], [66, hy - 2], [61, hy + 3]], c, hair(8, 0.26), { rag: 1 }); fringe(64, 74, () => hy - 1, c, 6, 8); rect(82, hy + 11, 3, 2, INK); line(79, hy + 16, 86, hy + 15, tone(k, 0.3)); fringe(72, 82, () => hy + 14, l, 7, 9);
    if (o.lie) { rect(74, hy + 3, 4, 1, INK); rect(73, hy + 2, 1, 1, INK); } else { rect(75, hy + 2, 2, 2, INK); rect(74, hy + 1, 4, 1, tone(k, 0.3)); }
    bar([[62, hy - 8, 3.6], [52, hy - 6, 3.6], [46, hy - 14, 3.4], [50, hy - 24, 3.1], [61, hy - 26, 2.7], [67, hy - 19, 2.1], [62, hy - 14, 1.2]], tone(BONE, -0.2), rings, S); bar([[70, hy - 9, 4], [62, hy - 3, 4], [54, hy - 9, 3.8], [55, hy - 20, 3.5], [66, hy - 25, 3], [75, hy - 19, 2.4], [72, hy - 12, 1.4]], BONE, (x, q, e) => ((x + q * 2 + 200) % 7 < 2 ? tone(e, -0.34) : (x * 3 + q) % 13 === 0 ? tone(e, -0.16) : e), S);
    if (o.string) for (const [x0, y0, x1, y1] of [[52, -13, 58, -10], [51, -16, 58, -14], [52, -20, 59, -17], [56, -10, 50, -1]]) line(x0, hy + y0, x1, hy + y1, '#ffc83c', 2); if (o.string) { line(50, hy - 1, 44, hy + 7, '#ffc83c', 2); line(44, hy + 7, 40, b, '#e0a030', 2); } o.lamp(77, hy - 16);
  }],
};
export const KINDS = Object.keys(MAKE);
const kept = new Map(), STEP = [[0, 0], [2, -1], [-1, 2]];
/** An animal: v picks its coat (and what is stuck on it), blank is one gone pale, f its step (0, 1, 2), then eat, lie, lamp. */
export function beast(kind, { v = 0, blank = false, f = 0, lamp = false, eat = false, lie = false, string = false } = {}) {
  if (!MAKE[kind]) kind = 'horner'; v = ((v % 60) + 60) % 60; const [w, h, how] = MAKE[kind], key = `veldtbeast ${kind} ${v} ${blank ? 1 : 0}${f}${lamp ? 1 : 0}${eat ? 1 : 0}${lie ? 1 : 0}${string ? 1 : 0}`; let c = kept.get(key); if (c) return c; const X = 3, T = lamp ? 2 : 0;
  c = picture(key, w + X * 2, h + T + 5, () => {
    const was = rough(0); let hang = null; at(X, T, () => how(h, COAT[kind][v % 3], { v, f, eat, lie, string, s: k => (lie ? 0 : STEP[f][k]), lamp: (x, y) => { hang = [x, y]; } })); rough(was);
    if (blank) for (let y = 0; y < h + T + 5; y++) for (let x = 0; x < w + X * 2; x++) { const q = get(x, y); if (q) { const g = [1, 3, 5].reduce((n, i, k) => n + parseInt(q.slice(i, i + 2), 16) * [0.3, 0.55, 0.15][k], 0) / 255, m = mix('#5c4e58', '#f2ead8', min(1, g * 1.35)); dot(x, y, mix(m, q, 0.12)); } }
    if (lamp && hang) at(X, T, () => lantern(...hang));
  }); kept.set(key, c); return c;
}
/** How high and wide a kind is, in pixels. */
export const tall = kind => (MAKE[kind] ?? MAKE.horner)[1] * 4;
export const wide = kind => (MAKE[kind] ?? MAKE.horner)[0] * 4;
export const sheet = () => Object.fromEntries([...KINDS.filter(k => k !== 'oldhorn').flatMap((k, i) => [[k, beast(k, { v: i })], [`${k} walks`, beast(k, { v: i + 1, f: 1 })], [`${k} eats`, beast(k, { v: i + 2, eat: true })], [`${k} sleeps`, beast(k, { v: i, lie: true })]]), ['oldhorn', beast('oldhorn')], ['oldhorn sleeps', beast('oldhorn', { lie: true, string: true, blank: true })], ['pale', beast('horner', { blank: true })], ['lamp', beast('reed', { lamp: true })]]);
