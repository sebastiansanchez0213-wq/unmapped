// Hush: everything that grows, and the rocks. Pictures only, 4 pixels a dot, each painted once and kept. Plants are
// ragged and grainy, stand on a flat strip of shadow (painted into the ground), and take their colours from their country.

import * as K from './dots.js';
import { VARIANTS } from '../sim/hushmap.js';

const { tone, mix, hash, fbm, sow, rnd, pick, int, dot, rect, line, poly, quad, bar, part, segd, picture } = K;
export const INK = '#1a0c28';
/** The few colours of each country: leaves, tiers, bark, stone, columns, twigs, and the one or two that pop. */
export const PAL = {
  meadow: { leaf: ['#2fae9c', '#28a494', '#38b09c', '#8a5cc0'], tier: ['#c0509a', '#b8488e', '#cc5ca0'], bark: '#5a3c68', rock: '#8478a4', comb: ['#2c9a90', '#38a898'], twig: ['#c87c4c', '#b8644c'], pop: '#f08ab0', cup: '#8a5cc0' },
  woods: { leaf: ['#24a08e', '#2a9486', '#34ac94'], tier: ['#d0589a', '#b84890', '#c8508c', '#a03c84'], bark: '#64405e', rock: '#84709c', comb: ['#2c9484'], twig: ['#a84a7c', '#c06878'], pop: '#ffb0dc', cup: '#b04a8c' },
  shore: { leaf: ['#48b494', '#3ca89c'], tier: ['#8a5cc0'], bark: '#5a4470', rock: '#8c80ac', comb: ['#4ca89c'], twig: ['#b87c5c'], pop: '#ffd0a0', cup: '#7a64b8' },
  marsh: { leaf: ['#2a90a0', '#34a4a4', '#4478b4'], tier: ['#5468b0'], bark: '#46406c', rock: '#6c74a0', comb: ['#2c84a0'], twig: ['#6a78b0'], pop: '#9ce8d8', cup: '#5470b8' },
  high: { leaf: ['#3c98a8', '#5a78c0', '#4888b4'], tier: ['#8a5cc8', '#7858c0'], bark: '#544470', rock: '#8484b4', comb: ['#5c74bc', '#4c84b4', '#6a6cc0'], twig: ['#d09850', '#c08450'], pop: '#ffd070', cup: '#6a68b8' },
  hollow: { leaf: ['#2a7488', '#34607c'], tier: ['#5a4498'], bark: '#3c3058', rock: '#5c5488', comb: ['#34648c'], twig: ['#5c5494'], pop: '#8cf0dc', cup: '#4c4890' },
  valley: { leaf: ['#34b89c', '#2caa94', '#48c0a0'], tier: ['#e07cac', '#d46aa4'], bark: '#6a4468', rock: '#9084ac', comb: ['#38a890'], twig: ['#d88c80'], pop: '#ffc0dc', cup: '#d06aa4' },
  strand: { leaf: ['#34a0a8', '#2c90a4'], tier: ['#6470b8'], bark: '#4c4470', rock: '#7c80ac', comb: ['#3c90a8', '#5080b4'], twig: ['#c08c6c'], pop: '#ffd8a0', cup: '#5c70b8' },
  bank: { leaf: ['#30a498', '#3c98a4'], tier: ['#8454b8', '#9860c0'], bark: '#54406c', rock: '#8078a8', comb: ['#3498a0'], twig: ['#b87c64'], pop: '#f0a0c8', cup: '#7c60b8' },
  violet: { leaf: ['#7a348c', '#5e2c80', '#8c4094', '#4c2c74'], tier: ['#a8468c'], bark: '#4a2050', rock: '#5c4478', comb: ['#5a4a9c'], twig: ['#8a4a8c'], pop: '#ffc8f0', cup: '#7c3c8c', trunk: ['#6c3470', '#5c2c68', '#7a3c74', '#643878'], hang: ['#5c8e94', '#4a7484', '#74a49c', '#6a6ca4'] },
  glass: { leaf: ['#78b4b8', '#8cc4bc', '#9cb0d0'], tier: ['#c890c0'], bark: '#7c6494', rock: '#a898c4', comb: ['#7ca8c8'], twig: ['#c894a4', '#a888b8'], pop: '#ffe0f0', cup: '#a884c0', glass: ['#a4e4e8', '#c0ccf8', '#f4c0e0', '#b0f0d4', '#e0d4fc'] },
  mute: { leaf: ['#7c8478', '#8a8a72'], tier: ['#b88890'], bark: '#6c5058', rock: '#8c7c84', comb: ['#8c8478'], twig: ['#a07c70'], pop: '#fff0d0', cup: '#a08078', cap: ['#c49a80', '#a87880', '#d8bc9c', '#8e7c94', '#b88c6c', '#9c6c74'], stalk: '#e8d8c4' },
};
const of = (list, v) => list[v % list.length];
/** Light and dark dots inside a leaf. */
const grain = (x, y, c) => { const h = hash(x, y, 31); return h < 0.11 ? tone(c, -0.3) : h > 0.91 ? tone(c, 0.4) : h > 0.82 ? tone(c, 0.18) : c; };
const barkT = (x, y, c) => (y % 6 === 0 ? tone(c, -0.36) : y % 6 === 1 ? tone(c, 0.2) : hash(x, y, 32) < 0.1 ? tone(c, -0.2) : c);

/** A jointed glass stalk from (x, y) up to (u, v): dark on one side, a line of light on the other, clear between. */
function glassy(x, y, u, v, w, c, k) {
  const n = Math.max(3, Math.round(y - v)), edge = tone(c, -0.5), dim = tone(c, -0.12), lit = tone(c, 0.62); for (let j = 0; j <= n; j++) { const t = j / n, q = Math.round(x + (u - x) * t), r = y - j, joint = (j + k * 3) % 13 === 0, W = Math.max(1, Math.round(w * (1 - t * 0.35) * 2)); dot(q - 1, r, edge); for (let i = 0; i < W; i++) dot(q + i, r, joint ? edge : i === 0 ? lit : i === W - 1 && W > 1 ? dim : c); dot(q + W, r, edge); if (joint) { dot(q - 2, r, edge); dot(q + W + 1, r, edge); } }
  const q = Math.round(u), r = v - 1; rect(q - 1, r - 3, 4, 4, c); rect(q - 1, r - 3, 2, 2, '#fffaf0'); for (let i = -2; i < 4; i++) { dot(q + i, r - 4, edge); } dot(q - 2, r - 3, edge); dot(q - 2, r - 2, edge); dot(q + 3, r - 3, edge); dot(q + 3, r - 2, edge); dot(q + 3, r - 1, edge);
}
const DRAW = {
  fan(x, b, v, p) { // broad drooping leaves off one ringed stem
    const h = [31, 38, 46, 34, 42][v], lean = [-4, 3, 0, 5, -2][v], tx = x + lean, ty = b - h, col = of(p.leaf, v);
    bar([[x, b, 3.4], [x + lean * 0.3, b - h * 0.5, 2.3], [tx, ty, 1.9]], p.bark, barkT);
    for (const a of [-2.95, -0.2, -2.45, -0.7, -1.95, -1.2, -1.57]) {
      const L = int(15, 21), w = int(5, 8), ex = tx + Math.cos(a) * L * 1.12, ey = ty + Math.sin(a) * L * 0.8 + 8, mx = tx + Math.cos(a) * L * 0.6, my = ty + Math.sin(a) * L * 0.95 - 2, c = tone(col, a > -1 || a < -2.8 ? -0.16 : rnd() * 0.12);
      poly([[tx - 1, ty - 1], [mx - w * 0.3, my - w * 0.75], [mx + (ex - mx) * 0.6, my + (ey - my) * 0.45 - w * 0.5], [ex, ey], [mx + (ex - mx) * 0.4, my + (ey - my) * 0.6 + w * 0.6], [mx, my + w * 0.7], [tx + 1, ty + 2]], c, grain, { rag: 0.44 });
      line(tx, ty, mx, my, tone(col, 0.42)); line(mx, my, ex + (mx - ex) * 0.25, ey + (my - ey) * 0.25, tone(col, 0.42));
    }
  },
  stack(x, b, v, p) { // flat tiers with a ragged underside
    const n = [3, 2, 4, 3, 3][v], col = of(p.tier, v), W = [21, 16, 11, 6]; quad(x - 3, b - 15, 6, 16, p.bark, barkT); let y = b - [13, 10, 13, 16, 11][v];
    for (let i = 0; i < n; i++) {
      const w = W[i] + int(-1, 2), o = int(-3, 3), c = tone(col, i * 0.07); if (i < n - 1) quad(x + o - 2, y - 12, 4, 7, p.bark); else quad(x + o - 3, y - 11, 6, 5, tone(c, 0.08)); // the stem between two tiers; leaves at the very top
      for (let k = -w + 1; k < w; k++) { const t = [2, 3, 5, 3, 1, 4, 2][(k + 42) % 7]; for (let j = 0; j < t; j++) dot(x + o + k, y + j, j === t - 1 ? tone(col, -0.72) : j ? tone(col, -0.46) : tone(col, -0.32)); }
      poly([[x + o - w - 1, y + 1], [x + o - w + 3, y - 4], [x + o - w * 0.55, y - 8], [x + o + w * 0.4, y - 9], [x + o + w - 3, y - 5], [x + o + w + 1, y + 1]], c, (q, r, k) => { const m = fbm(q, r * 1.6, 6, v + 3); return grain(q, r, m > 0.6 ? tone(k, 0.26) : m < 0.38 ? tone(k, -0.2) : k); }, { rag: 0.4 }); y -= 11;
    }
    if (v === 2) { rect(x - 1, y + 1, 3, 3, p.pop); dot(x - 1, y + 1, '#ffffff'); }
  },
  hook(x, b, v, p) { // a bent stem hung with lamp pods
    const d = v % 2 ? -1 : 1, k = 0.86 + v * 0.12, X = q => x - d * 8 + d * q, Y = q => b - q * k;
    bar([[X(0), b, 3.2], [X(-2), Y(18), 2.4], [X(3), Y(33), 2], [X(13), Y(39), 1.6], [X(21), Y(33), 1.2]], '#4a5a8c', barkT);
    for (const [i, h, l] of [[7, 38, 7], [14, 39, 11], [21, 33, 6]]) { const px = X(i), py = Y(h); line(px, py, px, py + l, '#2a2850'); poly([[px - 2, py + l], [px + 3, py + l], [px + 4, py + l + 6], [px + 1, py + l + 9], [px - 3, py + l + 6]], '#58dcc4', (q, r, c) => (r > py + l + 5 ? '#c8ffe8' : c), { rag: 0 }); }
  },
  coil(x, b, v, p) { // a zigzag stem with a plate at every bend, and a curl on top
    const n = 3 + v % 3, col = of(p.leaf, v + 1); let y = b, q = x, d = v % 2 ? 1 : -1; const plates = [];
    for (let i = 0; i < n; i++) { const nx = x + d * int(4, 6), ny = y - int(9, 11); bar([[q, y, 3.1 - i * 0.4], [nx, ny, 2.7 - i * 0.4]], p.bark, barkT); plates.push([nx, ny, d, 15 - i * 2.4]); q = nx; y = ny; d = -d; }
    bar([[q, y, 1.6], [q + d * 2, y - 8, 1.5], [q + d * 8, y - 11, 1.4], [q + d * 11, y - 7, 1.3], [q + d * 8, y - 4, 1.2]], tone(col, 0.1), grain); rect(q + d * 7, y - 5, 2, 2, p.pop);
    for (const [a, c, e, w] of plates) { for (let k = 0; k < w; k++) { const m = a + e * k - (e < 0 ? 0 : 1), t = [2, 4, 1, 3, 2][(k + 5) % 5]; for (let j = 0; j < t; j++) dot(m, c + 1 + j, tone(col, j === t - 1 ? -0.7 : -0.44)); } poly([[a - e * 4, c + 1], [a - e * 3, c - 3], [a + e * w * 0.5, c - 5], [a + e * (w - 2), c - 3], [a + e * w, c + 1]], col, grain, { rag: 0.4 }); }
  },
  cup(x, b, v, p) { // two stems wound together under a bowl of rain
    const h = [22, 28, 18, 25][v], w = [13, 11, 14, 12][v], col = p.cup, y = b - h;
    for (let i = 0; i < 3; i++) bar([[x + (i - 1) * 3, b, 1.7], [x - (i - 1) * 3, b - h * 0.5, 1.4], [x + (i - 1) * 4, y + 1, 1.6]], tone(p.bark, i * 0.1), barkT);
    poly([[x - w, y - 10], [x + w, y - 10], [x + w - 3, y - 3], [x + w - 7, y + 2], [x - w + 7, y + 2], [x - w + 3, y - 3]], col, (q, r, c) => (r % 4 === 0 ? tone(c, -0.26) : grain(q, r, c)), { rag: 0.2 });
    poly([[x - w - 1, y - 11], [x - w + 4, y - 14], [x + w - 4, y - 14], [x + w + 1, y - 11], [x + w - 4, y - 8], [x - w + 4, y - 8]], tone(col, 0.24), null, { rag: 0 }); rect(x - w + 4, y - 12, w * 2 - 8, 3, '#2fa4b2'); rect(x - w + 6, y - 13, w * 2 - 12, 1, '#2fa4b2'); rect(x - w + 6, y - 12, 5, 1, '#8ceee0'); rect(x + 2, y - 10, 4, 1, '#8ceee0');
    for (let k = -w; k <= w; k += 4) { const l = int(4, 9); poly([[x + k - 1, y - 9], [x + k + 3, y - 9], [x + k + 2, y - 9 + l], [x + k, y - 8 + l]], tone(p.pop, -0.1), null, { rag: 0 }); }
  },
  veil(x, b, v, p) { // a dark crown trailing long threads with a light at the end of some
    const h = [40, 34, 46, 38, 43][v], w = [17, 20, 16, 21, 18][v], y = b - h, col = mix('#54469c', of(p.leaf, v), 0.25);
    bar([[x - 2, b, 4], [x + int(-3, 3), b - h * 0.4, 2.8], [x, y, 2.4]], p.bark, barkT);
    for (let k = -w; k <= w; k += 2) { const l = int(12, 27) - Math.abs(k) * 0.3 + (k % 4 ? 0 : 5), c = tone(col, pick([-0.3, -0.12, 0.08, 0.2])); for (let j = 0; j < l; j++) dot(x + k + Math.round(Math.sin(j * 0.3 + k)), y + 2 + j, j % 5 === 4 ? tone(c, -0.3) : c); if ((k + 40) % 6 === 0) { rect(x + k - 1 + Math.round(Math.sin(l * 0.3 + k)), y + 2 + l, 2, 2, '#8cf0dc'); } }
    poly([[x - w - 2, y + 4], [x - w, y - 3], [x - w * 0.6, y - 8], [x - w * 0.1, y - 11], [x + w * 0.5, y - 9], [x + w, y - 3], [x + w + 2, y + 4], [x + w * 0.4, y + 2], [x - w * 0.3, y + 3]], col, (q, r, c) => { const m = fbm(q, r, 6, v); return grain(q, r, m > 0.58 ? tone(c, 0.18) : m < 0.4 ? tone(c, -0.2) : c); }, { rag: 0.5 });
  },
  knuckle(x, b, v, p) { // a pile of blocks that grew
    const n = [3, 4, 3, 5][v], col = tone('#d08c4c', v * 0.04); let y = b, o = 0; const W = [14, 12, 10, 8, 6];
    for (let i = 0; i < n; i++) { const w = W[i] + int(-1, 1), h = 9 - i; quad(x + o - w, y - h, w * 2, h, tone(col, i * 0.06), (q, r, c) => (r === y - 1 ? tone(c, -0.4) : r === y - h ? tone(c, 0.2) : (q + i * 5) % 8 === 0 ? tone(c, -0.26) : grain(q, r, c)), { rag: 0.3 }); if (i % 2 === 0) rect(x + o - w + 3, y - 3, int(3, 6), 2, '#4c8c98'); y -= h; o += int(-3, 3); }
    for (const k of [-3, 1, 4]) line(x + o + k, y, x + o + k + int(-1, 1), y - int(3, 6), tone(col, -0.4)); rect(x + o - 2, y - 5, 4, 3, p.pop); dot(x + o - 1, y - 4, '#ffffff');
  },
  comb(x, b, v, p) { // a ribbed column with its arms up
    const h = [30, 38, 24, 34, 42][v], col = of(p.comb, v), rib = (q, r, c) => { const m = ((q - x) % 3 + 3) % 3, k = hash(q, r, 33); return m === 0 ? tone(c, k < 0.3 ? -0.48 : -0.3) : m === 1 && k > 0.55 ? tone(c, 0.42) : k < 0.1 ? tone(c, -0.3) : c; };
    const arm = (d, at, out, up) => bar([[x + d * 2, b - at, 2], [x + d * out, b - at - 1, 2.1], [x + d * (out + 1), b - at - up, 1.8]], tone(col, d > 0 ? -0.1 : 0.05), rib, { rag: 0.5 });
    if (v !== 2) arm(-1, h * 0.36, 8, [9, 14, 0, 11, 12][v]); if (v !== 3) arm(1, h * 0.55, 7, [8, 10, 6, 0, 13][v]); if (v === 4) arm(-1, h * 0.7, 7, 6);
    bar([[x, b, 3.3], [x + (v % 2 ? 1 : -1), b - h * 0.6, 3.6], [x, b - h, 2.6]], col, rib, { rag: 0.5 });
    for (const [q, r] of [[0, h + 4], [-2, h + 3], [2, h + 3]]) { rect(x + q - 1, b - r, 2, 2, p.pop); } dot(x - 1, b - h - 4, '#ffffff');
  },
  rock(x, b, v, p) { // laid down in uneven courses, with moss in the cracks
    const [w, h] = [[24, 17], [30, 22], [20, 12], [27, 28], [34, 16], [18, 22], [25, 14]][v], a = int(-4, 4), c0 = p.rock, moss = mix('#2c8488', of(p.leaf, 0), 0.4), course = (q, r, c) => { const row = Math.floor((b - r) / 5), m = (b - r) % 5, k = hash(Math.floor((q + row * 7) / 9), row, 34 + v); return m === 0 ? tone(c, -0.3) : m === 4 ? tone(c, 0.16) : (q + row * 7) % 9 === 0 && k < 0.7 ? tone(c, -0.24) : k < 0.3 ? tone(c, -0.1) : k > 0.76 ? tone(c, 0.12) : c; };
    const s = [[x - w / 2, b], [x - w / 2 - 1, b - h * 0.5], [x - w / 2 + 2, b - h * 0.52], [x - w / 2 + 3, b - h * 0.84], [x - w * 0.24, b - h * 0.86], [x - w * 0.16, b - h], [x + w * 0.16 + a, b - h], [x + w * 0.2 + a, b - h * 0.9], [x + w / 2 - 5, b - h * 0.86], [x + w / 2 - 4, b - h * 0.56], [x + w / 2 + 1, b - h * 0.5], [x + w / 2, b]];
    poly(s, c0, course, { rag: 0.3 });
    for (let i = 0; i < 5; i++) { const q = x + int(-w / 2 + 2, w / 2 - 7), r = b - 1 - 5 * int(0, Math.floor(h / 7)); if (r > b - h * 0.7) { rect(q, r - 2, int(3, 7), 2, moss); rect(q, r - 3, int(1, 3), 1, tone(moss, 0.34)); dot(q + 1, r, tone(moss, -0.4)); } }
    for (const [q, l] of [[-3, 4], [-1, 6], [1, 3], [3, 5]].slice(0, v % 3 ? 0 : 4)) for (let j = 0; j < l; j++) dot(x + q + a * 0.4 + (j > 3 ? 1 : 0), b - h - j, j === l - 1 ? tone(moss, 0.6) : tone(moss, 0.2));
  },
  thorn(x, b, v) { thorns(x, b, [50, 44, 56, 48][v], 9); },
  spade(x, b, v, p) {
    const col = of(p.leaf, v); for (const [d, h, w] of [[-9, 8, 4], [8, 8, 4], [-4, 14, 4.5], [4, 12, 4.5], [0, 8, 4]]) { const e = x + d + int(-1, 1), t = b - h - int(0, 3) - (v % 2); poly([[x, b], [e - w, t + h * 0.5], [e - 1, t], [e + w, t + h * 0.5], [x + 1, b]], tone(col, rnd() * 0.3 - 0.15), grain, { rag: 0.4 }); line(e, t + 2, x, b - 1, tone(col, 0.42)); }
    if (v === 3) for (const [q, r] of [[-3, 17], [5, 15]]) { rect(x + q, b - r, 2, 3, p.pop); dot(x + q, b - r, '#ffffff'); }
  },
  twig(x, b, v, p) { // a dry bush, all forks
    const col = of(p.twig, v), n = [9, 7, 11, 8, 10][v], C = [tone(col, -0.42), tone(col, -0.16), col, tone(col, 0.26)];
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.1 + 0.8 * (i + rnd() * 0.6) / n); let px = x, py = b, d = a; const L = int(12, 21); for (let j = 0; j < L; j++) { dot(px, py, C[Math.min(3, (j < 3 ? 0 : 1) + Math.floor(rnd() * 3))]); if (j < 4) dot(px + 1, py, C[0]); px += Math.cos(d) * 0.95; py += Math.sin(d) * 0.8; if (j % 5 === 4) { const f = d + pick([-0.8, 0.8]); for (let k = 1; k < int(3, 6); k++) dot(px + Math.cos(f) * k, py + Math.sin(f) * k * 0.8, C[Math.floor(rnd() * 3) + 1]); d += rnd() * 0.5 - 0.25; } } if (i % 3 === v % 3) rect(px, py - 1, 2, 2, p.pop); }
    rect(x - 2, b - 1, 5, 2, C[0]);
  },
  blade(x, b, v, p) { // tall grass, light at the tips
    const col = of(p.leaf, v + 1), n = 8 + v * 2; for (let i = 0; i < n; i++) { const e = int(-7, 7), h = int(8, 19), q = x + Math.round((i - n / 2) * 1.5), c = pick([tone(col, -0.3), col, tone(col, 0.2)]); for (let j = 0; j < h; j++) { const u = j / h, w = u < 0.6 ? 2 : 1; for (let k = 0; k < w; k++) dot(q + e * u * u + k, b - j, u > 0.85 ? tone(c, 0.6) : k ? tone(c, -0.26) : hash(i, j, 35) > 0.85 ? tone(c, 0.3) : c); } }
  },
  tongue(x, b, v, p) { // one great petal rolled out for the rain
    const c = v % 2 ? tone(p.pop, -0.24) : tone(p.pop, -0.1), d = v < 2 ? 1 : -1; for (const [q, w] of [[-9, 5], [8, 5], [-3, 4]]) poly([[x, b], [x + q - w * 0.3, b - 6], [x + q * 1.5, b - 3 - w], [x + q, b]], of(p.leaf, v), grain, { rag: 0.4 });
    poly([[x - 3, b], [x - 6 * d - 2, b - 9], [x - 5 * d, b - 17 - v], [x + 2 * d, b - 20 - v], [x + 9 * d, b - 17], [x + 13 * d, b - 11], [x + 9 * d, b - 10], [x + 5 * d, b - 13], [x + 3 * d, b - 7], [x + 3, b]], c, (q, r, k) => ((q * 3 + r * 5) % 11 === 0 ? tone(k, 0.5) : grain(q, r, k)), { rag: 0.3 });
    for (const [q, h] of [[0, 22], [3, 25]]) { line(x + q * d, b - 12, x + q * d, b - h, tone(c, -0.4)); rect(x + q * d - 1, b - h - 2, 2, 2, '#ffe08a'); }
  },
  fold(x, b, v, p, shut) { // spreads like a hand, and closes if you come too near
    const col = of(p.leaf, v); if (shut) { poly([[x - 3, b], [x - 4, b - 8], [x - 1, b - 14], [x + 2, b - 14], [x + 4, b - 7], [x + 3, b]], tone(col, -0.2), (q, r, c) => (q % 2 ? tone(c, -0.24) : c), { rag: 0 }); return; }
    for (const a of [-2.9, -0.25, -2.4, -0.75, -1.95, -1.2, -1.57]) { const L = 14 + (v % 2) * 2; poly([[x, b - 2], [x + Math.cos(a - 0.17) * L * 0.8, b - 2 + Math.sin(a - 0.17) * L * 0.8], [x + Math.cos(a) * L * 1.1, b - 2 + Math.sin(a) * L], [x + Math.cos(a + 0.17) * L * 0.8, b - 2 + Math.sin(a + 0.17) * L * 0.8]], tone(col, a < -1.6 ? 0.1 : -0.1), grain, { rag: 0.2 }); dot(x + Math.cos(a) * L * 1.05, b - 2 + Math.sin(a) * L * 0.95, p.pop); }
  },
  cap(x, b, v, p) { // a crowd of flat hats
    const col = v % 2 ? of(p.tier, v) : tone(p.pop, -0.16); for (const [q, h, w] of [[-7, 9, 6], [6, 7, 5], [0, 14 + v, 9], [-3, 4, 4], [9, 3, 3]]) { rect(x + q - 1, b - h + 1, 3, h, '#d8c4d8'); rect(x + q + 1, b - h + 1, 1, h, '#9a80a8'); poly([[x + q - w, b - h + 2], [x + q - w + 2, b - h - 2], [x + q - w * 0.3, b - h - 4], [x + q + w * 0.5, b - h - 4], [x + q + w, b - h + 2]], col, (s, r, c) => (hash(s >> 1, r >> 1, 36) > 0.84 ? tone(c, 0.6) : c), { rag: 0 }); for (let k = -w + 2; k < w - 1; k += 2) dot(x + q + k, b - h + 3, tone(col, -0.6)); }
  },
  // ---- the violet wood
  plum(x, b, v, p) { // a trunk like a tower, hung with old moss; its crown is mostly somewhere above you
    const h = [84, 92, 76, 96, 88, 80][v], w = [9, 11, 10, 8.5, 12, 9.5][v], lean = [-4, 3, 5, -2, -6, 1][v], col = of(p.trunk, v), y = b - h, plate = (q, r, c) => { const row = Math.floor((r + (Math.floor(q / 5) % 2) * 4) / 8), m = ((r + (Math.floor(q / 5) % 2) * 4) % 8 + 8) % 8, k = ((q % 5) + 5) % 5, n = hash(Math.floor(q / 5), row, 41 + v); return k === 0 ? tone(c, -0.42) : m === 0 ? tone(c, -0.34) : m === 1 && k > 1 ? tone(c, 0.18) : n < 0.24 ? tone(c, -0.16) : n > 0.86 ? tone(c, 0.12) : c; };
    const X = t => x + lean * t, top = [[-15, 3], [14, 7], [-9, 15], [17, 19], [5, 1]].slice(0, 4 + v % 2);
    const moss = (px, py, l, i) => { const c = tone(p.hang[i % p.hang.length], (i % 3) * 0.1 - 0.12); for (let j = 0; j < l; j++) { const o = Math.round(Math.sin(j * 0.22 + i) * 0.8); dot(px + o, py + j, j % 6 === 5 ? tone(c, -0.34) : j < 2 ? tone(c, 0.2) : c); if (j < l * 0.6 && i % 2) dot(px + o + 1, py + j, tone(c, -0.22)); } };
    for (const [q, r] of top) { const s = Math.sign(q), ex = X(0.9) + q * 1.7 + s * 5, ey = y + r - 3; bar([[X(0.85) + s * 3, y + r + 7, 3.2], [X(0.9) + q, y + r + 1, 2.3], [ex, ey, 1.3]], tone(col, -0.14), barkT); for (let k = 0; k < 7; k++) { const u = 0.35 + k * 0.1, l = int(9, 26) - Math.abs(k - 3) * 2; if (l > 3) moss(Math.round(X(0.9) + (ex - X(0.9)) * u), Math.round(y + r + 4 + (ey - y - r - 4) * u) + 1, l, k + v); } }
    for (const [d, l, dy] of [[-1, 11, 0], [1, 12, 1], [-1, 5, 3], [1, 6, 3]]) poly([[x + d * (w - 4), b - 15], [x + d * (w + l * 0.4), b - 5], [x + d * (w + l), b + dy - 1], [x + d * (w + l - 4), b + dy], [x + d * (w - 5), b - 1]], tone(col, d < 0 ? 0.04 : -0.12), plate, { rag: 0.3 });
    poly([[x - w, b], [x - w * 0.86, b - h * 0.2], [X(0.6) - w * 0.66, b - h * 0.6], [X(1) - w * 0.6, y], [X(1) + w * 0.6, y], [X(0.6) + w * 0.7, b - h * 0.6], [x + w * 0.9, b - h * 0.2], [x + w, b]], col, plate, { rag: 0.3 });
    if (v % 2) { const q = X(0.4) + (v === 1 ? -2 : 1), r = b - h * 0.42; poly([[q - 3, r + 7], [q - 4, r], [q - 1, r - 5], [q + 3, r - 3], [q + 4, r + 4], [q + 1, r + 8]], '#1c0c28', null, { light: 0, rag: 0 }); } // a hollow place
    for (let i = 0; i < 4; i++) { const r = b - int(6, h * 0.6), q = x - w * 0.8 + int(0, w); rect(q, r, int(3, 6), 2, p.hang[0]); rect(q, r - 1, 2, 1, tone(p.hang[0], 0.34)); }
    const leaf = of(p.leaf, v); for (const [q, r, rx, ry] of [[-15, 3, 13, 7], [14, 5, 12, 7], [0, -2, 15, 8], [-5, 5, 9, 5]]) { const a = X(1) + q, c = y + r; poly([[a - rx, c + 2], [a - rx + 2, c - 3], [a - rx * 0.4, c - ry], [a + rx * 0.5, c - ry + 1], [a + rx, c - 2], [a + rx - 1, c + 3], [a + rx * 0.3, c + ry - 2], [a - rx * 0.5, c + ry - 1]], tone(leaf, q ? -0.1 : 0.06), (s, t, k) => { const m = fbm(s, t * 1.4, 5, v + 5); return grain(s, t, m > 0.6 ? tone(k, 0.24) : m < 0.4 ? tone(k, -0.26) : k); }, { rag: 0.5 }); }
    for (let k = 0; k < 9; k++) { const q = X(1) - 24 + k * 6 + int(-1, 1); moss(q, y + 7 + (k % 3), int(6, 19), k + v * 3); }
  },
  drape(x, b, v, p) { // two thin trunks leaning together, with a curtain between them
    const w = [15, 18, 13, 16][v], h = [46, 52, 42, 56][v], col = of(p.trunk, v + 1), mid = x + [-3, 4, 0, 2][v], y = b - h; for (const d of [-1, 1]) bar([[x + d * w, b, 3.2], [x + d * w * 0.8, b - h * 0.5, 2.5], [mid, y, 1.9], [mid - d * 7, y - 6, 1.2]], tone(col, d < 0 ? 0 : -0.14), barkT);
    for (let k = -w + 3; k < w - 2; k += 2) { const top = b - h * (0.62 + 0.36 * (1 - Math.abs(k) / w)), l = int(8, 24) - Math.abs(k) * 0.3, c = tone(p.hang[(k + 40) % p.hang.length], [-0.24, 0, 0.14][(k + 40) % 3]); for (let j = 0; j < l; j++) dot(x + k + Math.round(Math.sin(j * 0.25 + k)), top + j, j % 5 === 4 ? tone(c, -0.3) : c); if ((k + 40) % 10 === 0) rect(x + k, top + l, 2, 2, p.pop); }
    poly([[mid - 13, y + 1], [mid - 11, y - 5], [mid - 3, y - 9], [mid + 7, y - 8], [mid + 13, y - 2], [mid + 9, y + 3], [mid - 4, y + 4]], of(p.leaf, v), grain, { rag: 0.5 });
  },
  knot(x, b, v, p) { // roots that came up for air and went down again
    const col = of(p.trunk, v); for (const [q, w, h, t] of [[-15, 11, 20, 3], [2, 15, 28, 4], [17, 9, 16, 2.6], [-6, 7, 11, 2.2]].slice(0, 3 + v % 2)) { bar([[x + q - w, b - 1, t + 1.4], [x + q - w * 0.8, b - h * 0.6, t], [x + q - w * 0.2, b - h, t], [x + q + w * 0.6, b - h * 0.76, t], [x + q + w, b, t + 1]], tone(col, q > 0 ? -0.08 : 0.06), barkT, { rag: 0.3 }); rect(x + q - 3, b - h - t, int(4, 8), 2, p.hang[0]); for (const k of [-0.4, 0, 0.3]) { const l = int(3, 8); for (let j = 0; j < l; j++) dot(x + q + w * k, b - h * 0.8 + t + j, p.hang[1]); } }
  },
  fern(x, b, v, p) { // long dark combs, pale at the tips
    const col = of(p.leaf, v), n = 5 + v; for (let i = 0; i < n; i++) { const a = -Math.PI * (0.08 + 0.84 * (i + 0.5) / n), L = int(13, 20); for (let j = 1; j < L; j++) { const u = j / L, q = x + Math.cos(a) * j, r = b - 1 + Math.sin(a) * j * 0.9 + u * u * 6, c = u > 0.8 ? tone(col, 0.44) : tone(col, (i % 3) * 0.1 - 0.16); dot(q, r, c); const l = Math.round((1 - u) * 5 * (j % 2)); for (let k = 1; k <= l; k++) { dot(q - k * 0.7, r + k * 0.8, tone(c, -0.2)); dot(q + k * 0.7, r + k * 0.8, k === l ? tone(c, 0.2) : c); } } }
    rect(x - 2, b - 1, 5, 2, tone(col, -0.5));
  },
  // ---- the glass
  glass(x, b, v, p) { // hollow stalks, jointed, thin as straw. They ring if you so much as lean on them
    const n = [5, 7, 4, 6, 8, 5][v], H = [58, 48, 66, 40, 54, 62][v]; for (let i = 0; i < n; i++) { const q = x - 14 + (i + 0.5) * 28 / n + int(-1, 1), h = H * (0.5 + 0.5 * hash(i, v, 42)), e = int(-4, 4), w = 1.4 + hash(v, i, 43) * 1.2, c = p.glass[(i + v) % p.glass.length], d = b - (i % 2) * 2; glassy(q, d, q + e, d - h, w, c, i); }
    for (const [q, h] of [[-13, 9], [12, 11], [3, 7]]) glassy(x + q, b, x + q + int(-2, 2), b - h, 1.1, p.glass[1], 3);
  },
  shard(x, b, v, p) { // a fallen pane, on its edge
    const c = p.glass[v % p.glass.length], W = [24, 20, 27, 18][v], h = [22, 30, 17, 26][v], face = (q, r, k) => { const m = (q + r * 2 + 90) % 17; return m < 2 ? tone(k, 0.5) : m === 3 ? tone(k, 0.24) : (q * 2 - r + 90) % 23 === 0 ? tone(k, -0.24) : k; };
    poly([[x - W, b], [x - W + 5, b - h * 0.6], [x - W * 0.3, b - h], [x + W * 0.24, b - h * 0.78], [x + W * 0.2, b - 3], [x - W * 0.5, b]], c, face, { rag: 0, edge: tone(c, -0.56) }); poly([[x - 2, b], [x + W * 0.2, b - h * 0.5], [x + W * 0.72, b - h * 0.72], [x + W, b - h * 0.2], [x + W - 3, b]], tone(c, -0.14), face, { rag: 0, edge: tone(c, -0.6) });
    for (const [q, r] of [[-W - 1, 1], [W - 6, 2], [-3, 2]]) poly([[x + q, b + r], [x + q + 2, b + r - 5], [x + q + 6, b + r - 1]], tone(c, 0.2), null, { rag: 0 });
  },
  glim(x, b, v, p) { const n = 6 + v; for (let i = 0; i < n; i++) { const q = x - 9 + i * 18 / n, e = int(-3, 3), h = int(5, 14), c = p.glass[(i + v) % p.glass.length]; line(q, b, q + e, b - h, tone(c, -0.3)); line(q + 1, b, q + e + 1, b - h, tone(c, 0.3)); if (i % 3 === 0) rect(q + e, b - h - 1, 2, 2, '#fffaf0'); } },
  // ---- the quiet flat
  bole(x, b, v, p) { // a cap as wide as a cart, felted over
    const w = [24, 19, 28, 21, 25, 17][v], h = [22, 32, 18, 27, 34, 24][v], d = [11, 9, 12, 10, 9, 8][v], col = of(p.cap, v), y = b - h, sk = p.stalk, o = [0, -2, 1, 2, -1, 0][v];
    poly([[x - 5, b], [x - 4, y], [x + 5, y], [x + 6, b], [x + 3, b + 1], [x - 3, b + 1]], sk, (q, r, c) => ((q - x + 40) % 3 === 0 ? tone(c, -0.22) : r % 7 === 0 ? tone(c, -0.12) : c), { rag: 0.2 }); poly([[x - 8, y + 6], [x + 9, y + 6], [x + 7, y + 11], [x - 6, y + 10]], tone(sk, 0.1), (q, r, c) => (q % 2 ? tone(c, -0.2) : c), { rag: 0.3 });
    poly([[x + o - w, y - 1], [x + o + w, y - 1], [x + o + w - 6, y + 5], [x + o - w + 6, y + 5]], tone(col, -0.56), (q, r, c) => (q % 2 ? tone(c, 0.18) : c), { rag: 0, light: 0 }); // gills
    poly([[x + o - w - 1, y], [x + o - w, y - 5], [x + o - w * 0.74, y - d], [x + o - w * 0.3, y - d - 4], [x + o + w * 0.34, y - d - 4], [x + o + w * 0.8, y - d + 1], [x + o + w, y - 4], [x + o + w + 1, y], [x + o + w * 0.6, y + 2], [x + o - w * 0.6, y + 2]], col, (q, r, c) => { const m = fbm(q, r * 1.7, 8, v + 11), k = hash((q + (r >> 1) * 3) >> 2, r >> 1, 44); return r > y - 1 ? tone(c, -0.18) : k > 0.9 ? tone(c, 0.42) : m > 0.58 ? tone(c, 0.13) : m < 0.4 ? tone(c, -0.13) : c; }, { rag: 0.3 });
    for (let k = -w + 4; k < w - 3; k += int(4, 7)) { const l = int(2, 6); for (let j = 0; j < l; j++) dot(x + o + k, y + 2 + j, tone(col, -0.3)); }
  },
  shelf(x, b, v, p) { // a stump with plates growing out of it, one above the other
    const h = [34, 28, 40, 24][v], col = of(p.cap, v + 1); poly([[x - 12, b], [x - 11, b - h], [x - 3, b - h - 4], [x + 8, b - h + 2], [x + 12, b]], p.bark, barkT, { rag: 0.4 });
    for (let i = 0; i < 4; i++) { const y = b - 5 - i * (h - 6) / 3.4, s = i % 2 ? 1 : -1, w = 21 - i * 3 - (v % 2) * 2; poly([[x - s * 9, y - 3], [x + s * w, y - 5], [x + s * (w + 3), y - 1], [x + s * w * 0.6, y + 3], [x - s * 7, y + 2]], tone(col, i * 0.06), (q, r, c) => (r > y ? tone(c, -0.36) : hash(q >> 1, r, 45) > 0.86 ? tone(c, 0.3) : c), { rag: 0.3 }); for (let k = 0; k < 4; k++) dot(x + s * (4 + k * 4), y + 4 + (k & 1), tone(col, -0.4)); }
    poly([[x - 9, b - h - 1], [x - 4, b - h - 6], [x + 6, b - h - 4], [x + 9, b - h + 1]], tone(p.stalk, -0.1), null, { rag: 0.4 });
  },
  puff(x, b, v, p) { for (const [q, w, h] of [[-10, 5, 7], [9, 4.5, 6], [-2, 7, 10], [4, 3, 4], [-15, 3, 4]].slice(0, 3 + v % 3)) { const c = tone(p.stalk, hash(q, v, 46) * 0.2 - 0.1); poly([[x + q - w, b - 1], [x + q - w, b - h * 0.6], [x + q - w * 0.5, b - h], [x + q + w * 0.5, b - h], [x + q + w, b - h * 0.6], [x + q + w, b - 1], [x + q + w * 0.5, b + 1], [x + q - w * 0.5, b + 1]], c, (s, r, k) => (hash(s >> 1, r >> 1, 47) > 0.84 ? tone(k, -0.18) : k), { rag: 0.2 }); rect(x + q - 1, b - h, 2, 1, tone(c, -0.44)); } },
  thread(x, b, v, p) { const c = tone(p.stalk, -0.06); for (let i = 0; i < 9 + v * 3; i++) { const a = x + int(-12, 12), l = int(2, 6); for (let j = 0; j < l; j++) dot(a + (j > 3 ? 1 : 0), b - j + (i % 3), j === l - 1 ? '#fff6e6' : tone(c, -0.1 * (i % 3))); } },
  reeds(x, b, v) { for (let i = 0; i < 6 + v; i++) { const h = int(9, 21), e = int(-2, 2), px = x - 7 + i * 2 + int(0, 1); line(px, b + (i % 2), px + e, b - h, i % 3 ? '#4ab49c' : '#7ee0b8'); if (i % 2 === 0) { quad(px + e - 1, b - h - 5, 2, 5, '#8a3c78'); } } },
};
/** A black thicket, `w` dots wide with `n` stems. */
export function thorns(x, b, w, n) {
  for (let i = 0; i < n; i++) { const a = x - w / 2 + 2 + i * (w - 4) / (n - 1), h = int(13, 27), e = a + int(-6, 6); bar([[a, b, 2.6], [a + (e - a) * 0.4, b - h * 0.55, 1.8], [e, b - h, 0.7]], i % 3 ? '#3a2050' : '#2c1a44', (q, r, c) => (hash(q, r, 37) > 0.9 ? tone(c, 0.3) : c), { rag: 0.3 }); for (const k of [0.35, 0.6, 0.8]) { const s = pick([-3, 3]); line(a + (e - a) * k, b - h * k, a + (e - a) * k + s, b - h * k - 3, '#7a4a90'); dot(a + (e - a) * k + s, b - h * k - 3, '#c08cc8'); } }
}
const SIZE = { fan: [58, 74], stack: [54, 66], hook: [58, 56], coil: [54, 64], cup: [44, 50], veil: [56, 66], knuckle: [40, 48], comb: [32, 52], rock: [46, 40], thorn: [72, 36], spade: [36, 28], twig: [44, 26], blade: [40, 26], tongue: [44, 36], fold: [44, 26], cap: [40, 28], reeds: [40, 32], plum: [92, 114], drape: [52, 72], knot: [70, 42], fern: [46, 30], glass: [46, 78], shard: [64, 38], glim: [30, 22], bole: [66, 56], shelf: [58, 54], puff: [44, 18], thread: [32, 14] };
/** The picture of a plant in a country's colours. Its foot is 3 dots above the bottom edge. */
export const plant = (k, v, c, shut = false) => { const [w, h] = SIZE[k]; return picture(`hush ${k} ${v} ${c}${shut ? ' shut' : ''}`, w, h, () => { sow(v * 31 + k.length * 7 + k.charCodeAt(0)); K.rough(0.24); DRAW[k](w >> 1, h - 4, v, PAL[c], shut); K.rough(0); }); };
export const FOOT_AT = 12; // stamp a plant this far below its spot
/** How wide a shadow each kind stands in, in dots. */
export const SHADE = { fan: 30, stack: 32, hook: 16, coil: 22, cup: 22, veil: 34, knuckle: 30, comb: 16, rock: 34, thorn: 52, spade: 18, twig: 16, blade: 18, tongue: 20, fold: 16, cap: 20, reeds: 14, plum: 46, drape: 38, knot: 52, fern: 20, glass: 30, shard: 48, glim: 16, bole: 34, shelf: 36, puff: 26, thread: 14 };
/** Everything that can be painted ahead of time. */
export const allPlants = countries => countries.flatMap(c => Object.keys(DRAW).flatMap(k => Array.from({ length: VARIANTS[k] }, (_, v) => [k, v, c])));

// ---- things the story needs
const kept = (name, w, h, f) => picture(`hush ${name}`, w, h, () => { K.rough(0.2); f(w >> 1, h - 4); K.rough(0); });
/** A fan tree heavy with fruit. */
export const fruitTree = (v, n) => kept(`fruit ${v} ${n}`, 62, 78, (x, b) => { sow(v + 5); DRAW.fan(x, b, [2, 4, 1][v % 3], PAL.woods); const [h, l] = [[46, 0], [42, -2], [38, 3]][v % 3]; for (const [i, j] of [[-5, 4], [4, 5], [0, 8], [-9, 8]].slice(0, n)) { quad(x + l + i - 2, b - h + j - 1, 5, 6, '#e8a03c'); rect(x + l + i - 1, b - h + j, 2, 2, '#ffe8a0'); } });
export const fruit = () => kept('fruit', 12, 13, (x, b) => { poly([[x - 4, b - 3], [x - 3, b - 7], [x + 3, b - 7], [x + 4, b - 3], [x + 2, b + 1], [x - 2, b + 1]], '#e8a03c', (q, r, c) => (q > x + 1 ? tone(c, -0.2) : c)); rect(x - 2, b - 6, 2, 2, '#ffe8a0'); line(x, b - 8, x + 2, b - 9, '#4ab49c'); });
/** Three seed bells on a bent stem. `s` is how they swing: -1, 0 or 1; `far` is a bigger one. */
export const bells = (s, known) => kept(`bells ${s} ${known}`, 48, 52, (x, b) => { const c = known ? '#a89078' : '#f0b04c'; bar([[x - 9, b, 2.8], [x - 11, b - 20, 2.1], [x - 6, b - 36, 1.8], [x + 5, b - 41, 1.4], [x + 13, b - 36, 1]], '#7a4a68', barkT); for (const [q, r, l] of [[-3, 38, 9], [5, 41, 14], [12, 36, 7]]) { const o = s * 3, px = x + q, py = b - r; line(px, py, px + o, py + l, '#3a2040'); poly([[px + o - 2, py + l], [px + o + 2, py + l], [px + o + 4 + s, py + l + 7], [px + o - 4 + s, py + l + 7]], c, (u, t, k) => (t === py + l + 5 ? tone(k, 0.5) : k), { rag: 0 }); rect(px + o - 1 - s, py + l + 8, 2, 2, known ? '#6a5a58' : '#fff0b0'); } });
/** A dry ribbed husk, full of air, with a spike at each end. */
const husk = (x, b) => { line(x + 2, b - 9, x + 3, b - 11, '#5c2c60'); poly([[x - 3, b], [x - 5, b - 3], [x - 4, b - 7], [x + 1, b - 9], [x + 4, b - 7], [x + 5, b - 3], [x + 2, b]], '#e87850', (p, q, c) => ((p - x + 30) % 3 === 0 ? tone(c, -0.3) : c), { rag: 0 }); dot(x - 2, b + 1, '#5c2c60'); };
export const podBush = n => kept(`pods ${n}`, 40, 28, (x, b) => { for (const [q, h] of [[-10, 7], [10, 6], [-5, 10], [6, 10], [0, 12]]) poly([[x, b], [x + q - 5, b - h * 0.7], [x + q, b - h - 2], [x + q + 5, b - h * 0.6], [x + 1, b]], '#7a3c88', grain, { rag: 0.4 }); for (const [q, r] of [[-8, 4], [1, 7], [8, 3]].slice(0, n)) { husk(x + q, b - r + 2); } });
export const pod = () => kept('pod', 13, 14, (x, b) => { husk(x, b + 1); });
/** The great lamp flowers of the hollow: shut, or 1 to 3 parts open. */
export const lamp = k => kept(`lamp ${k}`, 56, 58, (x, b) => {
  bar([[x, b, 3], [x - 3, b - 14, 2.4], [x, b - 26, 2.2]], '#3c5a80', barkT); for (const d of [-1, 1]) poly([[x - 1, b - 2], [x + d * 12, b - 8], [x + d * 17, b - 4], [x + d * 8, b - 1]], '#2a7488', grain, { rag: 0.4 });
  const y = b - 30, o = k / 3, c = k ? mix('#6a58b0', '#8cf0dc', o) : '#5a4a94';
  if (!k) { poly([[x - 6, y + 5], [x - 8, y - 4], [x - 3, y - 13], [x + 2, y - 15], [x + 7, y - 5], [x + 6, y + 5]], c, (q, r, t) => (q % 4 === 0 ? tone(t, -0.3) : t)); return; }
  for (const a of [-2.7, -0.45, -2.1, -1.05, -1.57]) { const L = 12 + o * 9; poly([[x - 2, y + 3], [x + Math.cos(a - 0.3) * L * 0.7, y + Math.sin(a - 0.3) * L * 0.7], [x + Math.cos(a) * L * (0.5 + o * 0.6), y + Math.sin(a) * L], [x + Math.cos(a + 0.3) * L * 0.7, y + Math.sin(a + 0.3) * L * 0.7], [x + 2, y + 3]], tone(c, a === -1.57 ? 0.2 : 0), null, { rag: 0.2 }); }
  poly([[x - 5, y + 5], [x - 5, y - 4], [x, y - 8], [x + 5, y - 4], [x + 5, y + 5]], '#eafff4', null, { edge: '#8cf0dc', rag: 0 });
});
/** A springy cap: 0 resting, 1 squashed. */
export const spring = s => kept(`spring ${s}`, 36, 24, (x, b) => { const h = s ? 5 : 10; rect(x - 4, b - h + 3, 8, h - 2, '#e0c8dc'); rect(x + 2, b - h + 3, 2, h - 2, '#a888b0'); poly([[x - 14 - s, b - h + 5], [x - 12 - s, b - h], [x - 6, b - h - 5 + s], [x + 6, b - h - 5 + s], [x + 12 + s, b - h], [x + 14 + s, b - h + 5]], '#e0588c', (q, r, c) => (hash(q >> 2, r >> 1, 38) > 0.74 ? '#ffd0e4' : c)); for (let k = -11; k < 12; k += 3) dot(x + k, b - h + 6, '#7a2c58'); });
/** The vines across the way out of the hollow: 1 is folded shut, 0 is open. */
export const vines = k => kept(`vines ${k}`, 34, 56, (x, b) => { const h = [10, 24, 50][k]; for (let i = 0; i < 6; i++) { const a = x - 13 + i * 5, e = a + int(-3, 3); bar([[a, b, 2.4], [e, b - h * 0.5, 2], [a + int(-3, 3), b - h + int(0, 6), 1.2]], i % 2 ? '#34608c' : '#44509c', grain, { rag: 0.4 }); if (k) for (const u of [0.3, 0.55, 0.8]) poly([[a, b - h * u], [a + 5, b - h * u - 4], [a + 8, b - h * u], [a + 4, b - h * u + 3]], '#2a8088', grain, { rag: 0.2 }); } });
/** Broken thorns, once the burl has been through. */
export const stubs = v => kept(`stubs ${v}`, 60, 14, (x, b) => { for (let i = 0; i < 9; i++) { const a = x - 26 + i * 6 + int(-1, 1), h = int(2, 7); bar([[a, b, 2], [a + int(-3, 3), b - h, 1.2]], '#3a2050'); dot(a, b - h - 1, '#c08cc8'); } });
export const wallThorn = v => kept(`wall ${v}`, 84, 44, (x, b) => { sow(v + 3); K.rough(0.3); thorns(x, b, 78, 13); thorns(x + 2, b - 1, 70, 9); });
export const nest = open => kept(`nest ${open}`, 76, 56, (x, b) => { // an egg as tall as you, in a ring of sticks
  for (let i = 0; i < 26; i++) { const a = i * 0.7, q = x + Math.cos(a) * 26, r = b - 8 + Math.sin(a) * 6; line(q - int(4, 8), r + int(-2, 2), q + int(4, 8), r + int(-3, 1), pick(['#8a5c54', '#6a4450', '#a87860'])); }
  if (open) { poly([[x - 14, b - 6], [x - 15, b - 14], [x - 9, b - 18], [x - 5, b - 13], [x, b - 19], [x + 6, b - 13], [x + 12, b - 17], [x + 15, b - 6], [x + 8, b - 1], [x - 8, b - 1]], '#a8dcd4', (q, r, c) => (fbm(q, r, 5, 3) > 0.58 ? '#5c8cb4' : c)); return; }
  poly([[x - 14, b - 5], [x - 16, b - 18], [x - 11, b - 34], [x - 4, b - 43], [x + 4, b - 43], [x + 11, b - 34], [x + 16, b - 18], [x + 14, b - 5], [x + 7, b], [x - 7, b]], '#a8dcd4', (q, r, c) => (fbm(q, r, 6, 3) > 0.58 ? '#5c8cb4' : fbm(q, r, 6, 3) > 0.54 ? '#7cb4c4' : c));
  for (let i = 0; i < 14; i++) line(x - 26 + i * 4, b - int(1, 4), x - 20 + i * 4, b - int(2, 7), pick(['#8a5c54', '#6a4450', '#a87860']));
});
export const peg = () => kept('old string', 40, 30, (x, b) => { poly([[x - 12, b], [x - 13, b - 7], [x - 8, b - 14], [x - 5, b - 22], [x + 1, b - 24], [x + 4, b - 15], [x + 9, b - 12], [x + 13, b - 5], [x + 12, b]], '#6a5890', (q, r, c) => ((q * 2 + r) % 9 === 0 ? tone(c, -0.3) : r % 6 === 0 ? tone(c, 0.14) : c), { rag: 0.4 }); for (const [h, w0, w1] of [[6, -13, 13], [10, -11, 11], [14, -8, 6], [17, -7, 5]]) for (let q = w0; q <= w1; q++) { const r = b - h + Math.round(Math.sin(q * 0.35 + h) * 1.4); dot(x + q, r, (q + h) % 4 < 2 ? '#e8b040' : '#fff0b0'); dot(x + q, r + 1, '#8a5a1c'); } for (const [q, l] of [[-9, 6], [5, 9], [10, 5]]) for (let k = 0; k < l; k++) dot(x + q + (k >> 2), b - 9 + k, k % 3 ? '#c8862c' : '#e8b040'); }); // a spike of rock, wound round with string that something spun
