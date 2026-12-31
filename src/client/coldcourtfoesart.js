// What lives wild on Coldcourt, drawn: each creature in its few poses (all look to the right; they are turned round when
// they go left), what lies flat on the ground under them (ridges, shadows, cracks, and the marks that say where a blow
// will land), and the big ones' health. 4 px a dot. The rules are in sim/coldcourtfoes.js. Drawing only.

import { D, P, tone, mix, hash, fbm, dot, get, rect, line, poly, quad, lump, bar, picture, stamp, icicles, snowOn, knit, sow, int, rnd, rough, SNOW, SNOWLIT, GOLD, INK } from './coldcourtkit.js';
import { KINDS, HEARTS } from '../sim/coldcourtfoes.js';

const md = (a, n) => ((a % n) + n) % n, F4 = v => Math.round(v / 4) * 4;
const fur = (k = 0.16) => (x, y, c) => { const r = hash(x >> 1, y, 201); return md(y + (hash(x >> 1, 3, 202) * 4 | 0), 5) === 0 ? tone(c, -k) : r < 0.16 ? tone(c, k) : c; };
const plate = (x, y, c) => (md(x + y, 7) === 0 ? tone(c, 0.24) : md(x - y, 11) === 0 ? tone(c, -0.16) : c);
const glass = (x, y, c) => (md(x * 2 + y, 9) < 2 ? tone(c, 0.3) : c);
const leg = (pts, col, tex) => bar(pts, col, tex, { shade: 0.2 });

// ---- pictures. POSE: name -> how to paint it, in a box w by h with its feet at (x, b)
const ART = {
  burrow: { w: 44, h: 30, n: ['leap', 'flop', 'dig'], p(k, x, b) {
    const c = '#6c6aa8', up = k === 'leap' ? 6 : 0, claw = (u, v, s) => { for (let i = 0; i < 4; i++) bar([[u + i * 2 * s, v, 1.1], [u + (3 + i * 2.4) * s, v + 4 - (i === 0 || i === 3 ? 1 : 0), 0.7]], '#f0e4c8', null, { edge: '#4c3a58' }); };
    if (k === 'leap') { leg([[x - 12, b - 9, 2.4], [x - 19, b - 5, 1.6]], tone(c, -0.2)); claw(x - 21, b - 6, -0.6); } lump(x - 3, b - 9 - up, 14, k === 'dig' ? 6 : 8, c, fur(), { k: 0.05, edge: '#2a2450' }); snowOn(x - 16, x + 6, b - 24, b - 9 - up, 2, 3);
    lump(x + 10, b - 8 - up, 6, 5, tone(c, 0.12), fur(0.1), { k: 0.03, edge: '#2a2450' }); leg([[x + 4, b - 6 - up, 3], [x + 9, b - 2 - up, 3]], tone(c, -0.12)); claw(x + 8, b - 5 - up, 1);
    for (let i = 0; i < 7; i++) { const a = -1.4 + i * 0.46; line(x + 16, b - 9 - up, x + 16 + Math.cos(a) * 3.4, b - 9 - up + Math.sin(a) * 3.4, i % 2 ? '#f0a0b0' : '#d86c88'); } dot(x + 16, b - 9 - up, '#7c2c4c'); // a nose like a star, and no eyes at all
    if (k === 'flop') for (const [u, v] of [[-19, 3], [18, 2], [-10, 1], [12, 0]]) quad(x + u, b - v - 1, 4, 3, SNOW, null, { edge: '#7c88c8' });
  } },
  hound: { w: 46, h: 32, n: ['run0', 'run1', 'crouch', 'dash', 'skid'], p(k, x, b) {
    const c = '#8ccaea', e = { edge: '#1c3c74', shade: 0.24 }, low = k === 'crouch' ? 5 : k === 'dash' ? 4 : k === 'skid' ? 3 : 0, y = b - 15 + low, L = { run0: [[-11, -14], [-8, -3], [7, 12], [10, 4]], run1: [[-11, -8], [-8, -14], [7, 5], [10, 14]], crouch: [[-11, -14], [-8, -9], [7, 12], [10, 15]], dash: [[-11, -21], [-8, -17], [7, 19], [10, 21]], skid: [[-11, -6], [-8, -2], [7, 15], [10, 17]] }[k];
    L.forEach(([u, f], i) => bar([[x + u, y + 2, 1.6], [x + (u + f) / 2 + (i < 2 ? -2 : 1), (y + b) / 2 + 1, 1.1], [x + f, b - (k === 'dash' ? 4 : 1), 0.9]], tone(c, i % 2 ? -0.24 : 0), null, e));
    bar([[x - 13, y - 1, 1.4], [x - 21, y - 6, 1], [x - 24, y - 3, 0.6]], c, null, e); bar([[x - 11, y, 4], [x - 2, y + 1.6, 3], [x + 8, y - 1, 5]], c, glass, e);
    for (let i = 0; i < 4; i++) line(x - 1 + i * 3, y - 3, x - 2 + i * 3, y + 4, '#2c5c9c'); for (let i = 0; i < 5; i++) poly([[x - 11 + i * 5, y - 3], [x - 12 + i * 5, y - 7 - (i & 1)], [x - 8 + i * 5, y - 3]], '#dff6ff', null, { bare: true, light: 0, shade: 0 });
    const hx = x + 15, hy = y - (k === 'crouch' ? 1 : k === 'dash' ? 2 : 6); bar([[x + 9, y - 2, 2.4], [hx, hy, 2.6]], c, glass, e); poly([[hx - 3, hy - 3], [hx + 4, hy - 3], [hx + 9, hy - 1], [hx + 8, hy + 1], [hx - 2, hy + 1]], '#b4e4f8', null, e); poly([[hx - 1, hy + 2], [hx + 7, hy + (k === 'run0' || k === 'skid' ? 3 : 5)], [hx, hy + 5]], '#6cacd8', null, e);
    for (const u of [2, 4, 6]) { dot(hx + u, hy + 2, '#ffffff'); if (k !== 'run0') dot(hx + u - 1, hy + 4, '#ffffff'); } line(hx, hy - 1, hx + 2, hy - 1, '#142850'); poly([[hx - 3, hy - 3], [hx - 7, hy - (k === 'crouch' ? 4 : 8)], [hx, hy - 3]], '#8ccaea', null, e);
  } },
  jelly: { w: 32, h: 34, n: ['bob0', 'bob1', 'swell', 'drop', 'dizzy', 'cling'], p(k, x, b) {
    const c = '#a4dcf4', e = { k: 0.03, edge: '#4c7cc4', shade: 0.16 }, flat = k === 'dizzy' ? 5 : 0, big = k === 'swell' ? 3 : k === 'cling' ? -3 : 0, top = b - 19 + flat * 2, tex = (p, q, z) => { const d = Math.hypot(p - x, (q - top) * 1.2); return d < 4 + big * 0.5 ? '#5c4ca4' : d < 6 + big * 0.5 ? '#7c7ccc' : md(p * 2 + q, 11) < 2 ? '#e8fbff' : z; };
    if (k !== 'dizzy') for (let i = 0; i < 7; i++) { const u = x - 9 + i * 3, n = (k === 'drop' ? 12 : k === 'cling' ? 9 : 8) + (hash(i, k.length, 203) * 6 | 0); for (let j = 0; j < n; j++) dot(u + Math.round(Math.sin(j * 0.6 + i + (k === 'bob1' ? 1.6 : 0)) * (k === 'drop' ? 0.4 : 1.3)), top + 6 + j, j > n - 3 ? '#ffffff' : i % 2 ? '#7cb8e4' : '#c4ecfa'); }
    lump(x, top, 11 + big + flat, 8 + big - flat, c, tex, e); rect(x - 5 - big, top - 6 - big + flat, 5, 1, '#ffffff'); if (k === 'swell') for (const [u, v] of [[-13, -5], [12, -6], [-10, 6], [11, 5], [0, -13]]) { dot(x + u, top + v, '#ffffff'); dot(x + u + 1, top + v, '#dff6ff'); }
    if (k === 'dizzy') for (let i = 0; i < 6; i++) line(x - 12 + i * 5, b - 4, x - 14 + i * 5 + (i & 1) * 3, b - 1, '#7cb8e4');
  } },
  // a snowdrift that walks: a wave of hair with a winter lying on it, no face, a hollow under the crest to hear with, and a plough of ice in front
  tusker: { w: 74, h: 48, n: ['walk0', 'walk1', 'paw', 'charge', 'stuck'], p(k, x, b) {
    const c = '#6a4c74', E = { edge: '#241838', rag: 0.1 }, ICE = { edge: '#2a5490', rag: 0 }, run = k === 'charge', low = run || k === 'stuck' ? 4 : k === 'paw' ? 2 : 0, s = k === 'walk1' ? 2 : run ? 4 : 0, P = (p, col, tex, o) => poly(p.map(([u, v]) => [x + u, b + v]), col, tex, o);
    const strand = (p, q, z) => { const o = hash(p, 3, 202) * 12 | 0, r = hash(p, (q + o) / 12 | 0, 201), e = md(q + o, 12); return e === 0 ? tone(z, -0.36) : r < 0.34 ? tone(z, -0.24) : r > 0.84 && e < 8 ? tone(z, 0.24) : z; };
    for (const [u, d, far] of [[-9, s, 1], [8, -s, 1], [-19, -s, 0], [-1, s, 0], [13, k === 'paw' ? 4 : s, 0]]) { const up = k === 'paw' && u === 13 ? 4 : s && d > 0 && !far ? 1 : 0; P([[u + d, -9 - up], [u + d + 6, -9 - up], [u + d + 7, -up], [u + d - 1, -up]], tone(c, far ? -0.46 : -0.3), null, { ...E, rag: 0 }); }
    // the body: low behind, and rising to a crest that hangs over
    P([[-31, -4], [-29, -12], [-23, -19], [-15, -25], [-6, -30 + low * 0.4], [4, -34 + low * 0.7], [13, -35 + low], [19, -31 + low], [19, -24 + low], [16, -20 + low], [20, -14 + low], [18, -6], [-2, -5], [-18, -4]], c, strand, E);
    for (let u = -30; u < 19; u++) { const l = 1 + (hash(u >> 1, 1, 204) * 5 | 0), y = u > -4 ? -6 : -5; for (let j = 0; j < l; j++) dot(x + u - (run ? j >> 1 : 0), b + y + j, j === l - 1 ? '#241838' : tone(c, u & 1 ? -0.34 : -0.1)); }
    // the hollow, and the thin icicles in it that ring when anything moves
    P([[12, -29 + low], [18, -30 + low], [20, -24 + low], [18, -19 + low], [13, -20 + low]], '#241838', null, { bare: true, light: 0, shade: 0, rag: 0 }); [[13, 6], [15, 8], [17, 7], [19, 4]].forEach(([u, l], i) => line(x + u, b - 29 + low, x + u + (k === 'stuck' ? (i & 1) * 2 - 1 : run ? -1 : 0), b - 29 + low + l, i & 1 ? '#dff6ff' : '#8cccec'));
    // the snow on it, thick as a quilt, with a lip like a breaking wave
    P([[-30, -12], [-24, -20], [-16, -27], [-7, -33 + low * 0.4], [4, -38 + low * 0.7], [14, -39 + low], [21, -36 + low], [24, -31 + low], [22, -28 + low], [18, -31 + low], [13, -30 + low], [9, -26 + low], [5, -29 + low], [1, -24 + low * 0.7], [-3, -27 + low * 0.5], [-8, -21], [-12, -23], [-17, -16], [-21, -17], [-25, -10]], SNOW, (p, q, z) => { const v = md(p + q * 2 + Math.round(Math.sin(p / 5) * 2), 13); return v === 0 ? '#c4d4f0' : v === 1 ? '#ffffff' : z; }, { edge: '#7c88c8', rag: 0.1, light: 0.5, shade: 0.12 });
    // the plough
    const py = k === 'paw' ? -5 : run || k === 'stuck' ? 1 : 0, px = k === 'stuck' ? 2 : run ? 3 : 0, B = p => p.map(([u, v]) => [u + px, Math.min(v + py, 0)]);
    P(B([[8, -17], [14, -19], [18, -13], [18, -2], [11, -5]]), '#80bce4', plate, ICE); P(B([[14, -20], [21, -18], [27, -12], [32, -3], [33, 0], [22, 0], [15, -4], [13, -11]]), '#9cd4f0', plate, ICE);
    { const q = B([[20, -17], [26, -11], [31, -3], [15, -13], [21, -7], [24, -1]]).map(([u, v]) => [x + u, b + v]); line(...q[0], ...q[1], '#ffffff'); line(...q[1], ...q[2], '#ffffff'); line(...q[3], ...q[4], '#5c9cd0'); line(...q[4], ...q[5], '#5c9cd0'); }
    if (run) for (const [u, v, w] of [[33, -4, 3], [35, -9, 2], [31, -14, 2], [28, -1, 4], [-34, -2, 3], [-33, -7, 2]]) quad(x + u - 2, b + v, w, 2, SNOW, null, { edge: '#7c88c8' });
    if (k === 'paw') for (const [u, v] of [[24, -2], [28, -1], [12, -1]]) quad(x + u, b + v, 3, 2, SNOW, null, { edge: '#7c88c8' });
    if (k === 'stuck') for (let i = 0; i < 6; i++) quad(x + 27 + (i % 3) * 2, b - 15 + i * 3, 3, 3, i % 2 ? '#dff6ff' : '#8cccec', null, { edge: '#2a66a8' });
  } },
  nest: { w: 52, h: 36, n: ['sit', 'gape'], p(k, x, b) {
    sow(8); lump(x, b - 11, 21, 12, '#8c5c48', (p, q, c) => (md(q + (hash(p >> 2, 1, 205) * 3 | 0), 4) === 0 ? tone(c, -0.26) : hash(p, q, 206) < 0.14 ? '#d89858' : c), { k: 0.07, edge: '#3c2030' }); lump(x + 2, b - 22, 12, 8, '#a06a4c', (p, q, c) => (md(q, 4) === 0 ? tone(c, -0.26) : c), { k: 0.06, edge: '#3c2030' });
    for (const [u, v, r] of [[-11, 9, 3], [10, 8, 3.4], [-2, 14, 2.6], [15, 15, 2]]) { lump(x + u, b - v, r + 1, r, '#2c1428', null, { k: 0, bare: true, light: 0, shade: 0 }); dot(x + u, b - v, '#ff9c40'); dot(x + u + 1, b - v + 1, '#e85c30'); }
    if (k === 'gape') { lump(x + 2, b - 28, 9, 5, '#2c1428', null, { k: 0, edge: '#e8a058' }); lump(x + 2, b - 27, 5, 3, '#ff9c40', null, { k: 0, bare: true }); dot(x + 1, b - 28, '#fff0a0'); } else { lump(x + 2, b - 28, 6, 2.4, '#2c1428', null, { k: 0, edge: '#c88050' }); }
  } },
  scald: { w: 22, h: 18, n: ['hop', 'puff', 'dart', 'pant'], p(k, x, b) {
    const r = k === 'puff' ? 6.4 : k === 'pant' ? 4 : 5, c = k === 'puff' ? '#ffb04c' : '#e06a3c'; for (const s of [-1, 1]) for (const i of [0, 1, 2]) line(x + s * 3, b - 4, x + s * (6 + i), b - 1 - i * 2, '#5c2434'); lump(x, b - 5, r + 1, r * 0.86, c, (p, q, z) => (md(p, 4) === 0 ? tone(z, -0.3) : z), { k: 0.03, edge: '#54182c' }); bar([[x + 5, b - 5, 1], [x + 9, b - (k === 'dart' ? 5 : 8), 0.6]], '#ffe08a', null, { edge: '#54182c' }); dot(x - 1, b - 8, '#fff0c0'); if (k === 'puff') for (const u of [-7, -3, 3, 7]) dot(x + u, b - 13 + Math.abs(u) / 2, '#ffffff');
  } },
  eelhead: { w: 26, h: 20, n: ['shut', 'open'], p(k, x, b) {
    const c = '#3c6c94', e = { edge: '#0c1c40' }, o = k === 'open' ? 3 : 0; poly([[x - 11, b - 12], [x - 2, b - 15 - o], [x + 10, b - 11 - o], [x + 11, b - 9 - o], [x - 6, b - 7]], c, plate, e); poly([[x - 10, b - 6], [x + 9, b - 6 + o], [x + 2, b - 2 + o * 0.5], [x - 9, b - 2]], tone(c, -0.16), null, e); for (let i = 0; i < 5; i++) { dot(x - 3 + i * 3, b - 8 - (i > 1 ? o : 0), '#f4ffff'); dot(x - 2 + i * 3, b - 7 + (i > 1 ? o >> 1 : 0), '#f4ffff'); } line(x - 4, b - 12, x - 1, b - 12, '#a8f0e0'); for (let i = 0; i < 4; i++) line(x - 11 + i * 2, b - 13, x - 14 + i * 2, b - 17, '#8cd4e0');
  } },
  eelseg: { w: 16, h: 14, n: ['a', 'b'], p(k, x, b) { lump(x, b - 6, 6.4, 5.4, k === 'a' ? '#3c6c94' : '#34608a', (p, q, c) => (q > b - 5 ? '#a8c8d4' : md(p + q, 4) === 0 ? tone(c, 0.16) : c), { k: 0.02, edge: '#0c1c40' }); poly([[x - 1, b - 11], [x + 1, b - 14], [x + 3, b - 10]], '#8cd4e0', null, { bare: true }); } },
  crab: { w: 50, h: 38, n: ['stone', 'side0', 'side1', 'raise', 'jam'], p(k, x, b) {
    const c = '#54586e', e = { edge: '#1c1830' }, up = k === 'stone' ? 0 : 5, step = k === 'side1' ? 2 : 0;
    if (up) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bar([[x + s * (7 + i * 3), b - 8, 1.6], [x + s * (13 + i * 3 + (i % 2 ? step : -step)), b - 9 + i, 1.4], [x + s * (15 + i * 2 + (i % 2 ? step : -step)), b - 1, 0.8]], '#a8605c', null, e);
    const claw = (u, v, o) => { bar([[x + 10, b - 9, 1.8], [x + u - 3, v + 2, 1.6]], '#a8605c', null, e); lump(x + u, v, 5.6, 4.4, '#c87c68', (p, q, z) => (hash(p, q, 207) < 0.12 ? tone(z, -0.24) : z), { k: 0.03, ...e }); poly([[x + u + 2, v - 3 - o], [x + u + 9, v - 2 - o], [x + u + 3, v]], '#e8a088', null, e); poly([[x + u + 2, v + 3], [x + u + 9, v + 1 + o * 0.5], [x + u + 3, v + 1]], '#e8a088', null, e); };
    lump(x - 1, b - 9 - up, 15, 10, c, (p, q, z) => (fbm(p, q, 6, 208) > 0.58 ? tone(z, 0.14) : fbm(p, q, 6, 208) < 0.4 ? tone(z, -0.16) : z), { k: 0.05, ...e }); snowOn(x - 16, x + 14, b - 30, b - 10 - up, 2, 6); for (let i = 0; i < 5; i++) dot(x - 8 + i * 3, b - 3 - up, i % 2 ? '#7c9c6c' : '#96b080');
    if (k === 'raise') claw(17, b - 28, 3); else if (k === 'jam') { claw(17, b - 5, 0); for (const u of [10, 22, 24]) quad(x + u, b - 3, 3, 3, '#6c6480'); } else if (up) claw(15, b - 13, 1); if (up) for (const s of [3, 6]) line(x + s, b - 9, x + s + 2, b - 14, '#e8a088');
  } },
  bat: { w: 38, h: 30, n: ['hang', 'fall', 'jam', 'flap0', 'flap1'], p(k, x, b) {
    const c = '#a8dcf4', e = { edge: '#2c5c9c' };
    if (k === 'hang' || k === 'fall' || k === 'jam') { const t = k === 'jam' ? b - 20 : b - 24; if (k === 'jam') for (const s of [-1, 1]) poly([[x + s * 2, t + 5], [x + s * 13, t + 1], [x + s * 15, t + 9], [x + s * 9, t + 7], [x + s * 7, t + 12], [x + s * 2, t + 11]], '#6c78c4', glass, { edge: '#26305c' }); poly([[x - 5, t], [x + 5, t], [x + 4, t + 9], [x + 1, b], [x - 1, b], [x - 4, t + 9]], c, glass, e); rect(x - 5, t - 1, 10, 2, SNOWLIT); line(x - 2, t + 4, x + 2, t + 4, '#1c3464'); dot(x - 1, t + 6, '#ffffff'); dot(x + 1, t + 6, '#ffffff'); if (k === 'jam') for (const u of [-6, 5]) quad(x + u, b - 2, 3, 2, '#c4dcf4'); return; }
    const u = k === 'flap0' ? -9 : 7; for (const s of [-1, 1]) poly([[x + s * 2, b - 17], [x + s * 10, b - 17 + u], [x + s * 17, b - 14 + u * 0.7], [x + s * 12, b - 12 + u * 0.3], [x + s * 8, b - 9], [x + s * 2, b - 10]], '#6c78c4', glass, { edge: '#26305c' }); poly([[x - 4, b - 20], [x + 4, b - 20], [x + 3, b - 10], [x, b - 3], [x - 3, b - 10]], c, glass, e); line(x - 2, b - 16, x + 2, b - 16, '#1c3464'); dot(x - 1, b - 14, '#ffffff'); dot(x + 1, b - 14, '#ffffff');
  } },
  armour: { w: 54, h: 52, n: ['stand', 'walk0', 'walk1', 'lift', 'jam'], p(k, x, b) {
    const c = '#7c86b8', e = { edge: '#1e1a40' }, s = k === 'walk0' ? 2 : k === 'walk1' ? -2 : 0, lean = k === 'jam' ? 3 : k === 'lift' ? -2 : 0;
    for (const d of [-1, 1]) { quad(x + d * 5 - 3 + d * s, b - 13 - (d * s > 0 ? 2 : 0), 6, 10, tone(c, d < 0 ? -0.2 : -0.06), null, e); quad(x + d * 5 - 4 + d * s, b - 4 - (d * s > 0 ? 2 : 0), 9, 4, tone(c, 0.06), null, e); }
    poly([[x - 10 + lean, b - 31], [x + 10 + lean, b - 31], [x + 8, b - 12], [x - 8, b - 12]], c, (p, q, z) => (md(q - b, 6) === 0 ? tone(z, -0.26) : p === x + lean ? tone(z, 0.24) : z), e); rect(x - 7, b - 14, 15, 2, '#c89040'); quad(x - 1, b - 25, 5, 6, '#a83c50', null, e);
    lump(x - 10 + lean, b - 29, 4.4, 4, tone(c, 0.14), null, { k: 0, ...e }); lump(x + 11 + lean, b - 29, 4.4, 4, tone(c, 0.14), null, { k: 0, ...e });
    const hx = x + 1 + lean * 1.6, hy = b - 36; quad(hx - 5, hy - 5, 11, 10, tone(c, 0.08), null, e); quad(hx - 6, hy - 1, 13, 3, '#0e0a24', null, { edge: '#0e0a24', light: 0, shade: 0 }); rect(hx - 4, hy + 3, 9, 1, tone(c, -0.4)); bar([[hx, hy - 6, 1.6], [hx - 5, hy - 10, 2], [hx - 10, hy - 8, 1.2]], '#7a2c54', null, { edge: '#2c1030' }); // nobody is in there
    const sword = (x0, y0, x1, y1) => { bar([[x0, y0, 1.6], [x1, y1, 1]], '#d4e4fc', glass, { edge: '#3c4a88' }); }; const arm = (u, v) => bar([[x + 11 + lean, b - 28, 2.4], [x + u, b - v, 2.2]], tone(c, -0.06), null, e);
    if (k === 'lift') { sword(x + 8, b - 40, x - 12, b - 50); arm(9, 40); } else if (k === 'jam') { sword(x + 16, b - 14, x + 24, b - 1); arm(16, 16); for (const u of [19, 24]) quad(x + u, b - 3, 3, 2, '#9c98c8'); } else { sword(x + 15, b - 16, x + 21, b - 34); arm(15, 17); }
  } },
  mimic: { w: 64, h: 62, n: ['idle', 'creak', 'bite', 'hop'], p(k, x, b) {
    const c = '#8c5444', e = { edge: '#2c1428' }, wood = (p, q, z) => (md(p + (hash(q >> 3, 1, 209) * 5 | 0), 6) === 0 ? tone(z, -0.18) : z);
    for (const u of [-15, 11]) { quad(x + u, b - 5, 5, 5, '#5c3438', null, e); if (k !== 'idle') for (const i of [0, 2, 4]) dot(x + u + i, b, '#f0e4c8'); } quad(x - 18, b - 50, 36, 46, c, wood, e); quad(x - 20, b - 54, 40, 6, tone(c, 0.14), wood, e); quad(x - 5, b - 58, 10, 5, GOLD, null, e);
    if (k === 'idle' || k === 'hop') { for (const s of [-1, 1]) { quad(x + (s < 0 ? -15 : 1), b - 45, 14, 36, tone(c, 0.08), wood, e); quad(x + (s < 0 ? -12 : 4), b - 41, 8, 12, tone(c, -0.14), null, e); rect(x + s * 3, b - 27, 1, 3, '#ffe08a'); } if (k === 'hop') rect(x - 1, b - 44, 2, 34, '#1a0818'); return; }
    const o = k === 'bite' ? 13 : 5; quad(x - 15, b - 46, 30, 38, '#1a0818', null, { edge: '#1a0818', light: 0, shade: 0 }); if (k === 'bite') { poly([[x - 5, b - 22], [x + 5, b - 22], [x + 9, b - 7], [x + 4, b - 1], [x - 5, b - 3]], '#d84c68', (p, q, z) => (p === x + 1 ? tone(z, -0.24) : z), { edge: '#6c1838' }); quad(x - 10, b - 44, 5, 13, '#5c80c4', knit); quad(x + 5, b - 44, 6, 9, '#e0a03c', knit); }
    for (const s of [-1, 1]) { poly([[x + s * 16, b - 46], [x + s * (16 - 14 + o), b - 48 + o * 0.3], [x + s * (16 - 14 + o), b - 6 + o * 0.3], [x + s * 16, b - 9]], tone(c, 0.12), wood, e); for (let i = 0; i < 7; i++) { const u = x + s * (2 + o - 1), v = b - 43 + i * 5; poly([[u, v], [u - s * 5, v + 2], [u, v + 4]], '#f8f0e0', null, { edge: '#5c3048' }); } }
  } },
  lint: { w: 30, h: 28, n: ['hop', 'puff', 'roll0', 'roll1', 'fray'], p(k, x, b) {
    sow({ hop: 3, puff: 3, roll0: 5, roll1: 9, fray: 7 }[k]); const r = k === 'puff' ? 10 : k === 'fray' ? 6 : 8, c = '#8488b4'; lump(x, b - r, r + 1, r, c, (p, q, z) => { const h = hash(p, q, 210); return h < 0.2 ? '#b4bce0' : h > 0.84 ? '#5a5c90' : z; }, { k: 0.12, edge: '#34305c' }); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, L = r + int(1, 3); line(x + Math.cos(a) * r * 0.8, b - r + Math.sin(a) * r * 0.8, x + Math.cos(a) * L, b - r + Math.sin(a) * L, i % 2 ? '#dff2ff' : '#6c70a4'); }
    const a = { roll0: 1.2, roll1: 3.6 }[k] ?? 0; bar([[x + Math.cos(a) * 2, b - r + Math.sin(a) * 2, 1.8], [x + Math.cos(a) * (r - 1), b - r + Math.sin(a) * (r - 1), 1.8]], '#d8505c', knit); if (k === 'puff') for (const s of [-3, 0, 3]) dot(x + 5 + (s ? 0 : 1), b - r + s, '#ffffff');
  } },
  sock: { w: 14, h: 14, n: ['0', '1', '2', '3'], p(k, x, b) { const c = ['#d8505c', '#5c80c4', '#e0a03c', '#6cac84'][k]; lump(x, b - 6, 5.6, 5, c, (p, q, z) => (md(p, 4) < 2 ? '#f0ecfa' : z), { k: 0.04, edge: '#34204c' }); } },
  heap: { w: 72, h: 60, n: ['sit', 'leanl', 'leanr', 'squat', 'jump', 'open'], p(k, x, b) {
    rough(0); sow(21); const col = ['#d8505c', '#5c80c4', '#e0a03c', '#6cac84', '#8c5c9c', '#c8c0e0', '#e08ca4'], low = k === 'squat' ? 8 : 0, lx = k === 'leanl' ? -5 : k === 'leanr' ? 5 : 0, e = { edge: '#2c1c48' };
    if (k === 'open') { lump(x - 17, b - 9, 14, 9, col[1], knit, { k: 0.06, ...e }); lump(x + 18, b - 10, 13, 10, col[0], knit, { k: 0.06, ...e }); lump(x, b - 8, 11, 8, col[4], knit, { k: 0.06, ...e }); poly([[x - 9, b - 12], [x - 11, b - 24], [x - 2, b - 34], [x + 8, b - 27], [x + 10, b - 13], [x, b - 8]], '#6ce0f8', (p, q, z) => (Math.abs(p - x) + Math.abs(q - b + 20) < 7 ? '#ffffff' : md(p * 2 + q, 7) < 2 ? '#c8f8ff' : z), { edge: '#1c5cac' }); for (let i = 0; i < 9; i++) lump(x - 27 + i * 7, b - 4 - (i % 3), 4.4, 3, col[i % 7], (p, q, z) => (md(p, 4) < 2 ? tone(z, 0.4) : z), { k: 0.02, ...e }); return; }
    for (const [u, v, r, i] of [[-18, 11, 14, 0], [18, 11, 14, 1], [0, 12, 17, 2], [-10, 24, 12, 3], [11, 25, 12, 4], [0, 36, 11, 5]]) lump(x + u + lx * (v / 24), b - v + low * (v / 24), r, r * 0.8 - low * 0.2, col[(i + 1) % 7], i % 2 ? knit : (p, q, z) => (md(p + q, 8) < 3 ? tone(z, 0.42) : z), { k: 0.06, ...e });
    for (let i = 0; i < 13; i++) { const u = x - 26 + i * 4 + int(-1, 1), v = b - 4 - int(0, 22); if (get(u, v)) { bar([[u, v - 4, 2], [u, v, 2], [u + 4, v + 1, 1.8]], col[int(0, 6)], (p, q, z) => (md(q, 3) === 0 ? tone(z, 0.44) : z), e); } } snowOn(x - 30, x + 30, b - 52, b - 14, 3, 5); icicles(x - 20, x + 20, b - 26 + low, 6, 6);
    const my = b - 28 + low; quad(x - 9 + lx, my, 18, k === 'jump' || k === 'leanl' || k === 'leanr' ? 8 : 3, '#1c0c28', null, { edge: '#1c0c28', light: 0, shade: 0 }); for (let i = 0; i < 6; i++) quad(x - 8 + lx + i * 3, my, 2, 3, '#f0ecfa', null, { bare: true, light: 0, shade: 0 }); // pegs, for teeth
  } },
  kettle: { w: 80, h: 64, n: ['shut', 'boil0', 'boil1', 'run0', 'run1', 'dry'], p(k, x, b) {
    rough(0); const c = '#4c4a68', e = { edge: '#15102c' }, legs = k !== 'shut', up = legs && k !== 'dry' ? 9 : 0, s = k === 'run1' ? 3 : k === 'run0' ? -3 : 0;
    if (legs) for (let i = 0; i < 7; i++) { const u = -21 + i * 7, d = (i % 2 ? s : -s) + (k === 'dry' ? Math.sign(u) * 7 : 0); bar([[x + u * 0.8, b - 10 - up * 0.3, 2.2], [x + u + d * 0.6, b - 6, 1.9], [x + u + d, b - 1, 1.2]], i % 2 ? '#a8587c' : '#c06c88', null, { edge: '#3c1434' }); }
    const y = b - 22 - up; lump(x, y, 25, 17, c, (p, q, z) => (md(q - y, 9) === 0 ? tone(z, -0.24) : hash(p, q, 211) < 0.05 ? '#a8603c' : p < x - 12 && md(p + q, 13) < 2 ? tone(z, 0.24) : z), { k: 0, n: 2.6, ...e }); bar([[x + 21, y + 4, 4], [x + 29, y - 3, 3], [x + 34, y - 12, 2.4]], c, null, e); rect(x + 31, y - 15, 7, 2, '#2c2844'); bar([[x - 21, y - 9, 1.8], [x - 30, y - 15, 1.8], [x - 31, y - 2, 1.8], [x - 23, y + 6, 1.8]], '#6c6890', null, e);
    for (let i = 0; i < 7; i++) dot(x - 18 + i * 6, y + 9, '#8c88b0'); quad(x - 5, y - 2, 10, 9, '#8c2c4c', null, { edge: '#c89040' }); rect(x - 2, y + 1, 4, 3, '#e8b850');
    if (k === 'dry') { lump(x - 25, b - 5, 13, 4, tone(c, 0.12), null, { k: 0, ...e }); quad(x - 27, b - 11, 4, 3, '#e8b850', null, e); lump(x, y - 15, 15, 9, '#e08ca0', (p, q, z) => (hash(p >> 1, q >> 1, 212) < 0.24 ? tone(z, -0.18) : z), { k: 0.08, edge: '#6c2448' }); for (const u of [-9, -2, 6, 12]) bar([[x + u, y - 17, 1.4], [x + u * 1.5, y - 25 + Math.abs(u) * 0.4, 0.9]], '#f0b0b8', null, { edge: '#6c2448' }); return; }
    const lift = k === 'boil1' ? 5 : k === 'boil0' || k[0] === 'r' ? 2 : 0; if (lift) rect(x - 14, y - 16 - lift + 3, 28, lift, '#e08ca0'); lump(x, y - 16 - lift, 16, 4, tone(c, 0.14), null, { k: 0, ...e }); quad(x - 2, y - 23 - lift, 4, 4, '#e8b850', null, e); snowOn(x - 24, x - 12, y - 18, y, 2, 4);
  } },
  pike: { w: 92, h: 40, n: ['leap', 'stuck0', 'stuck1'], p(k, x, b) {
    rough(0); const c = '#c4d4e4', e = { edge: '#2c3c6c' }, skin = (p, q, z) => (q < b - 22 ? mix(z, '#5c7ca8', 0.55) : md(p + (q >> 1), 6) === 0 && q < b - 15 ? tone(z, -0.16) : z);
    if (k === 'leap') { poly([[x - 42, b - 30], [x - 32, b - 20], [x - 43, b - 8], [x - 26, b - 13]], '#7c94bc', glass, e); bar([[x - 32, b - 18, 4], [x - 14, b - 20, 9], [x + 10, b - 20, 9.6], [x + 26, b - 18, 6.4]], c, skin, e); poly([[x - 12, b - 28], [x - 4, b - 37], [x + 6, b - 28]], '#7c94bc', glass, e); poly([[x - 2, b - 12], [x - 8, b - 4], [x + 6, b - 11]], '#7c94bc', glass, e); poly([[x + 22, b - 25], [x + 44, b - 21], [x + 43, b - 18], [x + 22, b - 17]], c, skin, e); poly([[x + 22, b - 15], [x + 41, b - 9], [x + 24, b - 10]], '#a8bcd4', null, e); for (let i = 0; i < 7; i++) { dot(x + 26 + i * 2.4, b - 17, '#ffffff'); dot(x + 26 + i * 2.4, b - 16, '#ffffff'); if (i < 6) dot(x + 27 + i * 2.2, b - 14 + (i >> 1), '#ffffff'); } line(x + 26, b - 21, x + 29, b - 21, '#1c2450'); return; }
    const s = k === 'stuck1' ? 4 : -2; quad(x - 24, b - 7, 48, 7, '#0c1c44', null, { edge: '#a8d4f4', light: 0, shade: 0 }); for (let i = 0; i < 7; i++) poly([[x - 26 + i * 8, b - 3], [x - 23 + i * 8, b - 11 - (i % 3) * 2], [x - 18 + i * 8, b - 3]], '#a8d4f4', glass, { edge: '#2c5c9c' });
    bar([[x - 2, b - 7, 11], [x + 2, b - 17, 10], [x + 9 + s, b - 25, 8]], c, skin, e); poly([[x + 6 + s, b - 33], [x + 32 + s, b - 32], [x + 32 + s, b - 29], [x + 12 + s, b - 25]], c, skin, e); poly([[x + 11 + s, b - 23], [x + 29 + s, b - 20 + s], [x + 10 + s, b - 16]], '#a8bcd4', null, e); for (let i = 0; i < 6; i++) { dot(x + 16 + s + i * 3, b - 27, '#ffffff'); dot(x + 15 + s + i * 2.4, b - 23, '#ffffff'); } line(x + 13 + s, b - 30, x + 16 + s, b - 30, '#1c2450'); poly([[x - 12, b - 12], [x - 22, b - 20 - s], [x - 9, b - 20]], '#7c94bc', glass, e);
  } },
};
const pose = (k, n) => { const a = ART[k]; return picture(`ccfoe${k}${n}`, a.w, a.h, () => { rough(0); a.p(n, a.w >> 1, a.h - 2); }); };
/** Everything to paint in quiet moments, so that nothing is painted in the middle of a fight. */
export const POSES = Object.entries(ART).flatMap(([k, a]) => a.n.map(n => () => pose(k, n)));
export const SHEET = Object.entries(ART).map(([k, a]) => [k, a.n, a.w, a.h]);
const pale = new WeakMap();
/** The same picture, all white: for a moment, when it is hit. */
function white(c) { let w = pale.get(c); if (!w) { w = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); pale.set(c, w); } return w; }

// ---- flat on the ground
const box = (ctx, x, y, w, h, c, cx, cy) => { ctx.fillStyle = c; ctx.fillRect(F4(x) - cx, F4(y) - cy, w, h); };
/** Where a blow is going to land: a ragged ring that closes. k: 0 to 1. */
function mark(ctx, x, y, r, k, cx, cy, c = '#e8485c') { const n = Math.round(r * 0.34), dark = 'rgba(30,14,60,0.3)'; ctx.fillStyle = dark; for (let j = -r * k; j < r * k; j += 4) { const w = Math.sqrt(Math.max(0, 1 - (j / (r * k)) ** 2)) * r * k; ctx.fillRect(F4(x - w) - cx, F4(y + j * 0.78) - cy, F4(w * 2), 4); } for (let i = 0; i < n; i++) { const a = i / n * 6.283; box(ctx, x + Math.cos(a) * r - 4, y + Math.sin(a) * r * 0.78, i % 3 ? 4 : 8, 4, k > 0.75 ? '#ffffff' : c, cx, cy); } }
/** A line along which something will come. */
function lane(ctx, f, L, w, k, cx, cy) { for (let d = 30; d < L; d += 12) { const on = d < L * Math.min(1, k * 1.5); for (const s of [-1, 1]) box(ctx, f.x + f.dx * d - f.dy * w * s, f.y + f.dy * d + f.dx * w * s, on ? 8 : 4, 4, on ? (k > 0.75 ? '#ffffff' : '#e8485c') : 'rgba(30,14,60,0.4)', cx, cy); if (d % 36 === 30 && on) box(ctx, f.x + f.dx * d - 4, f.y + f.dy * d, 8, 4, 'rgba(232,72,92,0.7)', cx, cy); } }
const shadow = (ctx, x, y, w, cx, cy, a = 0.34) => { ctx.fillStyle = `rgba(26,16,64,${a})`; ctx.fillRect(F4(x - w) - cx, F4(y - 6) - cy, F4(w * 2), 12); ctx.fillRect(F4(x - w * 0.7) - cx, F4(y - 10) - cy, F4(w * 1.4), 20); };
const mound = v => picture('ccridge' + v, 14, 9, () => { const w = [6, 5, 4][v]; poly([[7 - w, 8], [7 - w + 2, 4], [6, 2 + (v & 1)], [9, 4], [7 + w, 8]], SNOW, null, { edge: '#6a78c0', light: 0.44, shade: 0.24 }); line(7, 3, 8 - (v & 1), 7, '#4c5498'); });
const gap = picture.bind(null, 'cceelhole', 26, 13, () => { lump(13, 7, 11, 5, '#081838', null, { k: 0.12, edge: '#d4ecff', light: 0, shade: 0 }); for (const [x, y] of [[2, 3], [22, 4], [5, 11], [20, 10]]) quad(x, y, 4, 2, '#a8d4f4', null, { bare: true }); });
const fishy = picture.bind(null, 'ccpikeshade', 84, 30, () => { bar([[14, 15, 4], [32, 15, 9], [54, 15, 9], [74, 15, 4]], '#0a1a44', null, { bare: true, light: 0, shade: 0 }); poly([[16, 15], [3, 4], [6, 15], [3, 26]], '#0a1a44', null, { bare: true, light: 0, shade: 0 }); });
const necky = picture.bind(null, 'cceelshade', 40, 14, () => { bar([[4, 7, 1.4], [14, 5, 3], [24, 9, 3.6], [35, 7, 4]], '#0a1a44', null, { bare: true, light: 0, shade: 0 }); });

export function floor(ctx, ws, cx, cy) {
  const W = ws.wild, t = ws.t ?? 0; if (!W) return;
  const seen = (f, m = 340) => f.x > cx - m && f.x < cx + 960 + m && f.y > cy - m && f.y < cy + 640 + m;
  for (const f of Object.values(W.on)) {
    if (!seen(f)) continue; const u = f.t ?? 0;
    if (f.k === 'burrow') { (f.tr ?? []).forEach(([x, y], i) => { if (f.st === 'under' || f.st === 'shake' || f.st === 'idle' || i > 2) stamp(ctx, mound(i % 3), x + (i % 2 ? 6 : -6), y + 8, cx, cy); }); if (f.z < 0) { const s = f.st === 'shake' ? ((t & 2) - 1) * 4 : 0; stamp(ctx, mound(0), f.x - 12 + s, f.y + 6, cx, cy); stamp(ctx, mound(1), f.x + 14 - s, f.y + 10, cx, cy); stamp(ctx, mound(0), f.x + s, f.y + 14, cx, cy); if (f.st === 'shake') for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; for (let d = 20; d < 26 + u * 0.8; d += 8) box(ctx, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.7, 4, 4, '#3c4488', cx, cy); } } if (f.st === 'shake' && u > 24) mark(ctx, f.ax, f.ay, 50, (u - 20) / 46, cx, cy); if (f.st === 'leap') { mark(ctx, f.ax, f.ay, 50, 0.44 + u / 24 * 0.56, cx, cy); shadow(ctx, f.x, f.y, 34, cx, cy); } }
    else if (f.k === 'hound') { shadow(ctx, f.x, f.y + 2, 34, cx, cy); if (f.st === 'crouch' && u > 8) lane(ctx, f, 230, 18, u / 36, cx, cy); }
    else if (f.k === 'jelly') { if (f.st !== 'cling') shadow(ctx, f.x, f.y, f.st === 'swell' ? 40 : 26, cx, cy); if ((f.st === 'swell' && u > 30) || f.st === 'drop') mark(ctx, f.ax, f.ay, 46, f.st === 'drop' ? 1 : (u - 20) / 30, cx, cy); }
    else if (f.k === 'tusker') { shadow(ctx, f.x, f.y + 2, 62, cx, cy); if (f.st === 'paw') lane(ctx, f, 440, 32, u / 48, cx, cy); }
    else if (f.k === 'scald') { shadow(ctx, f.x, f.y, 14, cx, cy); if (f.st === 'puff') lane(ctx, f, 130, 12, u / 30, cx, cy); } else if (f.k === 'nest') shadow(ctx, f.x, f.y + 2, 76, cx, cy);
    else if (f.k === 'eel') { if (f.z < 0) { ctx.globalAlpha = 0.75; stamp(ctx, necky(), f.x, f.y + 20 + Math.sin(t * 0.06) * 6, cx, cy, D, f.dx < 0); ctx.globalAlpha = 1; if (f.st === 'crack') for (let i = 0; i < 7; i++) { const a = i * 0.9; for (let d = 6; d < u * 1.5; d += 8) box(ctx, f.x + Math.cos(a) * d + ((d >> 3) % 2) * 4, f.y + Math.sin(a) * d * 0.7, 4, 4, '#f0faff', cx, cy); } } else stamp(ctx, gap(), f.x, f.y + 22, cx, cy); if (f.st === 'rise' && u > 12) lane(ctx, f, 262, 30, u / 52, cx, cy); }
    else if (f.k === 'crab') { shadow(ctx, f.x, f.y + 2, 46, cx, cy); if (f.st === 'raise') mark(ctx, f.x + f.dx * 58, f.y + f.dy * 48, 62, u / 42, cx, cy); }
    else if (f.k === 'bat') { if (f.st === 'shake') mark(ctx, f.x, f.y, 38, u / 38, cx, cy); else if (f.st !== 'idle') shadow(ctx, f.x, f.y, 20, cx, cy); }
    else if (f.k === 'armour') { shadow(ctx, f.x, f.y + 2, 40, cx, cy); if (f.st === 'lift') mark(ctx, f.x + f.dx * 74, f.y + f.dy * 62, 60, u / 50, cx, cy); }
    else if (f.k === 'mimic') { shadow(ctx, f.x, f.y + 2, 70, cx, cy); if (f.st === 'creak') lane(ctx, f, 170, 40, u / 46, cx, cy); } else if (f.k === 'lint') { shadow(ctx, f.x, f.y, 24, cx, cy); if (f.st === 'puff') lane(ctx, f, 260, 18, u / 36, cx, cy); }
    else if (f.k === 'heap') { shadow(ctx, f.x, f.y + 4, 130, cx, cy); if (f.st === 'lean') { const k = Math.min(1, u / 46); for (let i = 0; i < 26; i++) for (const r of [330, 210]) { const a = -1.4 + i * 0.112; box(ctx, f.x + f.side * Math.cos(a) * r, f.y + Math.sin(a) * r * 0.8, 8, 4, k > 0.75 ? '#ffffff' : '#e8485c', cx, cy); } } if (f.st === 'squat' || f.st === 'jump') mark(ctx, f.ax, f.ay, 104, f.st === 'jump' ? 1 : u / 60, cx, cy); }
    else if (f.k === 'kettle') { shadow(ctx, f.x, f.y + 4, 104, cx, cy); if (f.st === 'boil') for (const [x, y] of f.jets ?? []) { mark(ctx, x, y, 48, Math.min(1, u / 46), cx, cy, '#f0a046'); for (let i = 0; i < 4; i++) { const k = (t * 1.4 + i * 9) % 26; box(ctx, x - 16 + i * 10, y - k * 0.6, 4, 4, '#ffffff', cx, cy); } } if (f.st === 'whistle') lane(ctx, f, 400, 56, u / 50, cx, cy); }
    else if (f.k === 'pike') { if (f.z < 0) { ctx.globalAlpha = 0.72; stamp(ctx, fishy(), f.x, f.y + 46, cx, cy, D, f.dx < 0); ctx.globalAlpha = 1; } if (f.st === 'crack') { lane(ctx, f, 640, 40, u / 56, cx, cy); for (let d = 0; d < 640 * Math.min(1, u / 30); d += 8) box(ctx, f.x + f.dx * d + ((d >> 4) % 3 - 1) * 8, f.y + f.dy * d + ((d >> 3) % 3 - 1) * 4, 8, 4, '#f0faff', cx, cy); } if (f.st === 'breach') shadow(ctx, f.x, f.y, 120, cx, cy); }
  }
  for (const d of W.drops) if (seen(d, 40)) { const up = Math.abs(Math.sin((t - d.t) * 0.07)) * 6; shadow(ctx, d.x, d.y, 10, cx, cy); if (d.k === 'part') { for (const [a, b, w, h, c] of [[-14, -22, 28, 16, INK], [-12, -20, 24, 12, '#a8b4d8'], [-4, -26, 8, 24, INK], [-2, -24, 4, 20, '#d4e0f8'], [-4, -16, 8, 4, INK]]) box(ctx, d.x + a, d.y + b - up, w, h, c, cx, cy); } else for (const [a, b, w, h, c] of [[-12, -20, 24, 16, INK], [-8, -16, 16, 8, '#f0a046'], [-8, -16, 8, 4, '#fff0b0'], [-4, -24, 8, 4, INK]]) box(ctx, d.x + a, d.y + b - up, w, h, c, cx, cy); }
}

// ---- standing
const PICK = { // which pose now
  burrow: f => (f.z < 0 ? null : f.st === 'leap' ? 'leap' : f.t > 70 && f.st === 'flop' ? 'dig' : 'flop'), hound: (f, t) => (f.st === 'crouch' ? 'crouch' : f.st === 'dash' ? 'dash' : f.st === 'skid' ? 'skid' : (t >> 3) & 1 ? 'run0' : 'run1'),
  jelly: (f, t) => (f.st === 'swell' ? 'swell' : f.st === 'drop' ? 'drop' : f.st === 'dizzy' ? 'dizzy' : f.st === 'cling' ? 'cling' : (t >> 4) & 1 ? 'bob0' : 'bob1'), tusker: (f, t) => (f.st === 'paw' ? ((f.t >> 2) & 1 ? 'paw' : 'walk0') : f.st === 'charge' ? ((t >> 2) & 1 ? 'charge' : 'walk1') : f.st === 'stuck' ? 'stuck' : f.st === 'walk' && (t >> 3) & 1 ? 'walk1' : 'walk0'),
  nest: f => (f.st === 'gape' ? 'gape' : 'sit'), scald: f => (f.st === 'puff' ? 'puff' : f.st === 'dart' ? 'dart' : f.st === 'pant' ? 'pant' : 'hop'), crab: (f, t) => (f.st === 'idle' ? 'stone' : f.st === 'raise' ? 'raise' : f.st === 'snap' || f.st === 'jam' ? 'jam' : f.st === 'side' && (t >> 2) & 1 ? 'side1' : 'side0'),
  bat: (f, t) => (f.st === 'idle' || f.st === 'shake' ? 'hang' : f.st === 'drop' ? 'fall' : f.st === 'jam' ? 'jam' : (t >> 2) & 1 ? 'flap0' : 'flap1'), armour: (f, t) => (f.st === 'lift' ? 'lift' : f.st === 'chop' || f.st === 'jam' ? 'jam' : f.st === 'walk' ? ((t >> 3) & 1 ? 'walk0' : 'walk1') : 'stand'),
  mimic: f => (f.st === 'idle' ? 'idle' : f.st === 'creak' ? ((f.t >> 2) & 1 ? 'creak' : 'hop') : f.st === 'hop' ? 'hop' : 'bite'), lint: (f, t) => (f.st === 'puff' ? 'puff' : f.st === 'roll' ? ((t >> 2) & 1 ? 'roll0' : 'roll1') : f.st === 'fray' ? 'fray' : 'hop'),
  heap: f => (f.st === 'idle' ? 'sit' : f.st === 'lean' ? (f.side < 0 ? 'leanr' : 'leanl') : f.st === 'sweep' ? (f.side < 0 ? 'leanl' : 'leanr') : f.st === 'squat' ? 'squat' : f.st === 'jump' ? 'jump' : f.st === 'open' ? 'open' : 'sit'),
  kettle: (f, t) => (f.st === 'idle' ? 'shut' : f.st === 'dry' ? 'dry' : f.st === 'run' || f.st === 'back' ? ((t >> 2) & 1 ? 'run0' : 'run1') : (t >> 2) & 1 ? 'boil0' : 'boil1'), pike: (f, t) => (f.st === 'breach' ? 'leap' : f.st === 'stuck' ? ((t >> 3) & 1 ? 'stuck0' : 'stuck1') : null),
};
const EELN = 8;
function eel(ctx, f, cx, cy, t, hit) { // a neck out of a hole: up, leaning back, and then down along the line
  if (f.z < 0) return; const up = f.st === 'rise' ? Math.min(1, f.t / 14) : f.st === 'sink' ? Math.max(0, 1 - f.t / 20) : 1, fall = f.st === 'slam' ? Math.min(1, f.t / 5) : f.st === 'lie' ? 1 : f.st === 'sink' ? 0.3 : 0, back = f.st === 'rise' ? Math.min(1, Math.max(0, f.t - 14) / 26) : 0;
  let last = null; for (let i = 0; i <= EELN; i++) { const k = i / EELN, x = f.x + f.dx * (fall * 190 * k - back * 60 * k * k), y = f.y + f.dy * fall * 190 * k - (1 - fall) * k * 150 * up + Math.sin(k * 3 + t * 0.08) * 3 - fall * Math.sin(k * Math.PI) * 26, c = i === EELN ? pose('eelhead', f.st === 'rise' && f.t > 14 ? 'open' : 'shut') : pose('eelseg', i % 2 ? 'a' : 'b'); if (up < k * 0.5) break; last = [x, y]; stamp(ctx, hit ? white(c) : c, x, y + 26, cx, cy, D, f.dx < 0); } return last;
}
function sockArm(ctx, f, cx, cy, t) { // its long arm, sock tied to sock
  const s = f.side ?? 1, sweep = f.st === 'sweep' ? Math.min(1, f.t / 12) : 0, k = f.st === 'lean' ? Math.min(1, f.t / 30) : 1; for (let i = 0; i < 9; i++) { const r = 40 + i * 32 * k, a = f.st === 'lean' ? -1.9 + i * 0.06 : -1.6 + sweep * 2.6 + i * 0.03, x = f.x + s * Math.cos(a) * r, y = f.y + Math.sin(a) * r * 0.8 - (f.st === 'lean' ? 60 : 20); stamp(ctx, pose('sock', String(i % 4)), x, y + 26 + Math.sin(t * 0.3 + i) * (f.st === 'lean' ? 4 : 0), cx, cy); }
}
export function foesThings(ctx, ws, cx, cy, add, vis) {
  const W = ws.wild, t = ws.t ?? 0; if (!W) return;
  for (const f of Object.values(W.on)) {
    if (f.x < cx - 420 || f.x > cx + 1380 || f.y < cy - 420 || f.y > cy + 1100 || !vis(f)) continue;
    const hit = f.hurt > 0 && f.hurt % 4 > 1;
    if (f.k === 'eel') { add(f.y, () => eel(ctx, f, cx, cy, t, hit)); continue; }
    const n = PICK[f.k](f, t); if (!n) continue; const c = pose(f.k, n), jolt = f.jolt > 0 || (['shake', 'creak', 'gape', 'whistle', 'puff', 'swell'].includes(f.st) && f.t > 6) ? ((t & 2) - 1) * 4 : f.st === 'stuck' && f.t > 110 ? ((t & 2) - 1) * 4 : 0, z = Math.max(0, f.z ?? 0);
    add(f.k === 'jelly' && f.st === 'cling' ? f.y + 3 : f.y, () => { if (f.k === 'heap' && (f.st === 'lean' || f.st === 'sweep') && f.st === 'lean') sockArm(ctx, f, cx, cy, t); stamp(ctx, hit ? white(c) : c, f.x + jolt, f.y + 6 - z, cx, cy, D, (f.face ?? f.dx) < 0); if (f.k === 'heap' && f.st === 'sweep') sockArm(ctx, f, cx, cy, t); if (t - (f.clank ?? -99) < 8) for (const [a, b] of [[-28, -40], [24, -52], [-8, -64], [30, -24]]) box(ctx, f.x + a, f.y + b, 8, 4, '#fff6c8', cx, cy); });
    if (f.k === 'kettle' && f.st === 'spout') for (const [x, y] of f.jets) add(y + 1, () => { const u = f.t, h = u < 4 ? u * 40 : 150 - u * 3; for (let j = 0; j < h; j += 12) { const w = 12 + (j >> 3) + (hash(j, t >> 1, 5) * 12 | 0); box(ctx, x - w, y - j, w * 2, 12, j % 24 ? '#dff6f4' : '#a8e0e4', cx, cy); } box(ctx, x - 36, y - 4, 72, 8, '#ffffff', cx, cy); });
    if (['lie', 'stuck', 'open', 'dry', 'jam', 'gape', 'dizzy', 'skid', 'flop', 'fray', 'pant'].includes(f.st) && f.k !== 'scald') add(f.y + 2, () => { const big = KINDS[f.k].big ? 170 : 90, h = f.k === 'lint' || f.k === 'jelly' ? 60 : big; for (let i = 0; i < 3; i++) { const a = t * 0.1 + i * 2.1; box(ctx, f.x + Math.cos(a) * 26 - 4, f.y - h + Math.sin(a) * 8, 8, 8, i % 2 ? '#ffe08a' : '#ffffff', cx, cy); } }); // seeing stars: hit it now
  }
  for (const q of W.puffs) { const u = t - q.t; if (u > 40 || q.x < cx - 80 || q.x > cx + 1040) continue; add(q.y + 1, () => { const n = KINDS[q.k].big ? 26 : 12; for (let i = 0; i < n; i++) { const a = i * 2.4, r = (10 + hash(i, 1, 8) * (KINDS[q.k].big ? 130 : 56)) * Math.min(1, u / 14), s = u > 26 ? 4 : 8; box(ctx, q.x + Math.cos(a) * r, q.y - 20 + Math.sin(a) * r * 0.7 - u * 0.5, s, s, ['#ffffff', '#c4e4fa', '#8cb8e8'][i % 3], cx, cy); } }); }
}

/** Your hearts, while they matter, and the big one's health. */
export function foesHud(g, ws, p, H, t) {
  const c = p.cold, ctx = g.ctx, W = ws.wild; if (!c || !W) return; const hp = c.hp ?? HEARTS, fight = Object.values(W.on).find(f => KINDS[f.k].big && f.st !== 'idle' && Math.hypot(f.x - p.x, f.y - p.y) < 900), near = Object.values(W.on).some(f => f.st !== 'idle' && f.k !== 'nest' && Math.hypot(f.x - p.x, f.y - p.y) < 420);
  if (hp < H || near || fight) for (let i = 0; i < H; i++) { const x = 480 - H * 14 + i * 28, y = 560, on = i < hp, C = on ? (hp < 3 && (t >> 3) & 1 ? '#ffb0a0' : '#f05c5c') : '#3c3468'; ctx.fillStyle = INK; for (const [a, b, w, h] of [[0, 0, 24, 16], [4, -4, 8, 4], [12, -4, 8, 4], [4, 16, 16, 4], [8, 20, 8, 4]]) ctx.fillRect(x + a - (a ? 0 : 0), y + b, w, h); ctx.fillStyle = C; for (const [a, b, w, h] of [[4, 0, 8, 8], [12, 0, 8, 8], [4, 8, 16, 4], [8, 12, 8, 4]]) ctx.fillRect(x + a, y + b, w, h); if (on) { ctx.fillStyle = '#ffd0c8'; ctx.fillRect(x + 4, y, 4, 4); } }
  if (fight) { const k = Math.max(0, fight.hp / fight.max); g.label(KINDS[fight.k].big, 480, 42, 1, '#ffe08a'); ctx.fillStyle = INK; ctx.fillRect(316, 56, 328, 20); for (let i = 0; i < 20; i++) { ctx.fillStyle = i < Math.ceil(k * 20) ? '#8ad0f0' : '#3c3468'; ctx.fillRect(320 + i * 16, 60, 12, 12); } }
}
