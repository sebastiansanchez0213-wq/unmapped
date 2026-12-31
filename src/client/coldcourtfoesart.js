// What lives wild on Coldcourt, drawn: each creature in its few poses (all look to the right; they are turned round when
// they go left), what lies flat on the ground under them (shadows, cracks, and the marks that say where a blow will land),
// and the big one's health. 4 px a dot. The rules are in sim/coldcourtfoes.js. Drawing only.

import { D, P, tone, mix, hash, fbm, dot, get, rect, line, poly, quad, lump, bar, picture, stamp, icicles, snowOn, knit, sow, int, rnd, rough, SNOW, SNOWLIT, GOLD, INK } from './coldcourtkit.js';
import { HEARTS } from '../sim/coldcourtfoes.js';
import { DENS } from '../sim/coldcourtland.js';

const md = (a, n) => ((a % n) + n) % n, F4 = v => Math.round(v / 4) * 4;
const fur = (k = 0.16) => (x, y, c) => { const r = hash(x >> 1, y, 201); return md(y + (hash(x >> 1, 3, 202) * 4 | 0), 5) === 0 ? tone(c, -k) : r < 0.16 ? tone(c, k) : c; };
const plate = (x, y, c) => (md(x + y, 7) === 0 ? tone(c, 0.24) : md(x - y, 11) === 0 ? tone(c, -0.16) : c);
const glass = (x, y, c) => (md(x * 2 + y, 9) < 2 ? tone(c, 0.3) : c);
const leg = (pts, col, tex) => bar(pts, col, tex, { shade: 0.2 });
const RIM = '#1c2c6c';
/** A block: rows from the top, each [how many, from, up to] in dots right of the middle (x); its underside is v dots above
    b. Three flat tones [lit, plain, dark]: `top` dots of light under each open top edge, `side` dots of dark at the right. */
function form(x, b, v, rows, c, { top = 2, side = 2, edge = RIM } = {}) {
  const R = rows.flatMap(([n, l, r]) => Array(n).fill([l, r])), H = R.length, has = (u, j) => j >= 0 && j < H && u >= R[j][0] && u < R[j][1];
  R.forEach(([l, r], j) => { for (let u = l; u < r; u++) {
    let k = c[1]; if (!has(u - 1, j) || !has(u + 1, j) || !has(u, j - 1) || !has(u, j + 1)) k = edge; else { let open = false; for (let i = 1; i <= top + 1; i++) if (!has(u, j - i)) open = true; if (open && top) k = c[0]; else if (side && !has(u + side + 1, j)) k = c[2]; }
    dot(x + u, b - v - H + j, k);
  } });
}

// ---- pictures. POSE: name -> how to paint it, in a box w by h with its feet at (x, b)
const ART = {
  // a bellows that runs on skates: it squeezes itself together, and lets go. No head: a board at each end, and two long feelers
  hound: { w: 54, h: 34, n: ['run0', 'run1', 'crouch', 'dash', 'skid'], p(k, x, b) {
    const e = { edge: '#3a1630', rag: 0 }, BO = { edge: '#54363c', rag: 0 }, skin = '#cc7440', horn = '#f2e2c0', board = '#6a3a5c';
    const [ax, ay, ah, fx, fy, fh, n, arch] = { run0: [-13, -14, 5.4, 9, -15, 6.4, 5, 4], run1: [-15, -13, 5, 11, -14, 6, 5, 0], crouch: [-7, -15, 8.6, 6, -14, 9, 5, 0], dash: [-19, -11, 4, 14, -11, 4.6, 6, -1], skid: [-12, -16, 5.4, 8, -12, 7, 5, 2] }[k];
    const skate = (u, top, d, far) => { const c = far ? tone(horn, -0.34) : horn, w = far ? -2 : 0, t = d.tilt ?? 0; bar([[x + u, b + top, 1.7], [x + u + d.x * 0.5 - 1, b + top * 0.45 + w, 1.2], [x + u + d.x, b - 3 + w - (d.up ?? 0), 1]], far ? tone(board, -0.24) : board, null, e); const q = x + u + d.x, y = b - 1 + w - (d.up ?? 0); bar([[q - 7, y - t * 0.6, 0.7], [q + 4, y, 0.9], [q + 8, y - 2 + t * 0.3, 0.8], [q + 9, y - 5 + t * 0.3, 0.6]], c, null, BO); };
    const D4 = { run0: [{ x: -4 }, { x: 4, up: 1 }, { x: 5 }, { x: -2, up: 1 }], run1: [{ x: 3, up: 1 }, { x: -4 }, { x: -3, up: 1 }, { x: 5 }], crouch: [{ x: -4 }, { x: -8 }, { x: 1 }, { x: 6 }], dash: [{ x: -5, up: 2, tilt: 3 }, { x: -2, up: 1, tilt: 2 }, { x: 3, up: 1 }, { x: 5 }], skid: [{ x: 3, up: 1 }, { x: 7 }, { x: 8, tilt: 3 }, { x: 11, tilt: 3 }] }[k];
    skate(ax + 2, ay + 4, D4[0], true); skate(fx - 1, fy + 4, D4[2], true);
    const mid = t => ay + (fy - ay) * t - arch * Math.sin(t * Math.PI), hi = t => ah + (fh - ah) * t, top = [], low = []; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), h = hi(t) + (i % 2 ? 1.6 : -0.8); top.push([x + ax + (fx - ax) * t, b + mid(t) - h]); low.unshift([x + ax + (fx - ax) * t, b + mid(t) + h * 0.86]); }
    poly(top.concat(low), skin, (p, q, c) => { const v = ((p + 0.5 - x - ax) / (fx - ax) * n + 8) % 1; return v < 0.24 || v > 0.86 ? tone(c, -0.42) : v > 0.36 && v < 0.62 ? tone(c, 0.26) : c; }, { ...e, light: 0.16, shade: 0.24 });
    skate(ax, ay + 4, D4[1]); skate(fx, fy + 4, D4[3]);
    for (const [u, y, h] of [[ax, ay, ah + 2], [fx, fy, fh + 2.4]]) { poly([[x + u - 2, b + y - h], [x + u + 2, b + y - h + 1], [x + u + 3, b + y + h - 1], [x + u - 1, b + y + h]], board, null, e); dot(x + u, b + Math.round(y - h) + 2, '#e8b45c'); dot(x + u + 1, b + Math.round(y + h) - 3, '#e8b45c'); }
    const F = { run0: [[3, -4], [10, -8], [13, -4]], run1: [[3, -4], [10, -6], [13, -1]], crouch: [[3, -5], [8, -12], [13, -11]], dash: [[3, -2], [9, -3], [12, -1]], skid: [[3, -5], [7, -12], [5, -15]] }[k];
    for (const s of [1, 0]) bar([[x + fx + F[0][0] - 1, b + fy + F[0][1] + s * 5, 1.1], [x + fx + F[1][0], b + fy + F[1][1] + s * 6, 0.9], [x + fx + F[2][0], b + fy + F[2][1] + s * 7, 0.6]], s ? tone(horn, -0.2) : horn, null, BO);
    bar([[x + ax - 2, b + ay - 3, 1], [x + ax - 5, b + ay - 5, 0.9], [x + ax - 5, b + ay + 1, 0.8], [x + ax - 2, b + ay + 3, 0.8]], '#e8b45c', null, e);
    if (k === 'skid') for (const [u, v, w] of [[20, 4, 3], [23, 8, 2], [19, 10, 2], [24, 2, 3]]) quad(x + u, b - v, w, 2, SNOWLIT, null, { edge: '#7c88c8' });
    if (k === 'dash') for (const [u, v, w] of [[-26, 3, 3], [-24, 7, 2]]) quad(x + u, b - v, w, 2, SNOWLIT, null, { edge: '#7c88c8' });
  } },
  jelly: { w: 32, h: 34, n: ['bob0', 'bob1', 'swell', 'drop', 'dizzy', 'cling'], p(k, x, b) {
    const c = '#a4dcf4', e = { k: 0.03, edge: '#4c7cc4', shade: 0.16 }, flat = k === 'dizzy' ? 5 : 0, big = k === 'swell' ? 3 : k === 'cling' ? -3 : 0, top = b - 19 + flat * 2, tex = (p, q, z) => { const d = Math.hypot(p - x, (q - top) * 1.2); return d < 4 + big * 0.5 ? '#5c4ca4' : d < 6 + big * 0.5 ? '#7c7ccc' : md(p * 2 + q, 11) < 2 ? '#e8fbff' : z; };
    if (k !== 'dizzy') for (let i = 0; i < 7; i++) { const u = x - 9 + i * 3, n = (k === 'drop' ? 12 : k === 'cling' ? 9 : 8) + (hash(i, k.length, 203) * 6 | 0); for (let j = 0; j < n; j++) dot(u + Math.round(Math.sin(j * 0.6 + i + (k === 'bob1' ? 1.6 : 0)) * (k === 'drop' ? 0.4 : 1.3)), top + 6 + j, j > n - 3 ? '#ffffff' : i % 2 ? '#7cb8e4' : '#c4ecfa'); }
    lump(x, top, 11 + big + flat, 8 + big - flat, c, tex, e); rect(x - 5 - big, top - 6 - big + flat, 5, 1, '#ffffff'); if (k === 'swell') for (const [u, v] of [[-13, -5], [12, -6], [-10, 6], [11, 5], [0, -13]]) { dot(x + u, top + v, '#ffffff'); dot(x + u + 1, top + v, '#dff6ff'); }
    if (k === 'dizzy') for (let i = 0; i < 6; i++) line(x - 12 + i * 5, b - 4, x - 14 + i * 5 + (i & 1) * 3, b - 1, '#7cb8e4');
  } },
  // a gate that walks: one great slab of horn in front, with a comb along its foot, and behind it a net of embers on four stilts
  tusker: { w: 84, h: 62, n: ['walk0', 'walk1', 'paw', 'charge', 'stuck'], p(k, x, b) {
    const E = { edge: '#2c1230', rag: 0 }, SL = { edge: '#1c2248', rag: 0, light: 0.24, shade: 0.2 }, H = { edge: '#54363c', rag: 0 }, run = k === 'charge', st = k === 'stuck', s = k === 'walk1' ? 3 : k === 'walk0' ? -3 : 0, flesh = '#8a4260', slab = '#4f5f96', horn = '#efe0c4', low = run ? 4 : st ? 2 : 0, up = k === 'paw' ? 5 : 0;
    const stump = (u, d, far, lift = 0) => { const c = tone(flesh, far ? -0.44 : 0.04), y = b - lift, knee = u < 0 ? -5 : 4; bar([[x + u, b - 21 + low, 4.6], [x + u + knee + d * 0.5, b - 13 + low * 0.6 - lift * 0.4, 3], [x + u + d, y - 5, 1.9]], c, (p, q, z) => (md(q + (p >> 1), 6) === 0 ? tone(z, -0.24) : z), E); poly([[x + u + d - 3, y - 7], [x + u + d + 3, y - 7], [x + u + d + 1, y], [x + u + d - 1, y]], far ? tone(horn, -0.34) : horn, null, H); };
    stump(-13, run ? -8 : -s, true, run ? 2 : st ? 5 : 0); stump(8, run ? 5 : s, true, st ? 1 : 0);
    // the bag of embers, tied off at the top
    const bx = x - 18 + (run ? -4 : st ? 1 : 0), by = b - 31 + low + (st ? -3 : 0), r = st ? 15 : 13;
    poly([[bx - 4, by - r + 3], [bx - 6, by - r - 5], [bx - 1, by - r - 3], [bx + 2, by - r - 7], [bx + 5, by - r - 2], [bx + 4, by - r + 3]].map(([u, v]) => [u - (run ? 4 : 0), v + (run ? 2 : 0)]), '#b05c3c', null, E);
    lump(bx, by, r, r * 0.88, st ? '#f2a648' : '#e09040', (p, q, c) => { const v = Math.hypot((p - bx) / r, (q - by) / r), w = Math.round((p - bx) / Math.sqrt(Math.max(0.2, 1 - ((q - by) / r) ** 2)) * 0.9), y = q - Math.round(by) + 60; if (md(w + y, 9) === 0 || md(y - w, 9) === 0) return '#7c3440'; const g = hash(Math.floor((w + y) / 9), Math.floor((y - w + 90) / 9), 31); return g < 0.34 ? tone(c, -0.3) : g < 0.62 || v > 0.86 ? c : st || g > 0.84 ? '#fff0b0' : '#fbcf74'; }, { k: 0.02, ph: 1, n: 2.5, ...E });
    // the body: a thick strap of muscle from the bag to the gate
    poly([[x - 27, b - 20 + low], [x - 16, b - 25 + low], [x - 4, b - 31 + low], [x + 9, b - 38 + low - up * 0.5], [x + 15, b - 34 + low], [x + 15, b - 14 + low], [x + 2, b - 13 + low], [x - 10, b - 11 + low], [x - 24, b - 13 + low]], flesh, (p, q, c) => { const v = md(p + Math.round((q - b) * 0.5) + 60, 8); return v === 0 ? tone(c, -0.3) : v === 1 ? tone(c, 0.16) : c; }, E);
    stump(-19, run ? -9 : s, false, run ? 1 : st ? 7 : 0); stump(3, run ? 6 : k === 'paw' ? 6 : -s, false, k === 'paw' ? 6 : 0);
    // the gate
    const lean = run ? 7 : st ? 5 : k === 'paw' ? -2 : 1, gb = st ? 2 : -3 - up + (run ? 2 : 0), G = (u, v) => [x + u + lean * -v / 44, b + gb + v];
    poly([G(12, -45), G(17, -48), G(17, -2), G(12, -3)], tone(slab, -0.34), null, SL);
    poly([G(16, -48), G(24, -50), G(31, -46), G(34, -37), G(34, -4), G(16, -3)], slab, (p, q, c) => { const u = p - x - 25, v = q - b, z = md(Math.round(v + u * u * 0.05 + 80), 9); return z === 0 ? tone(c, -0.3) : z === 1 ? tone(c, 0.2) : c; }, SL);
    for (const [u, v, l] of [[34, -36, 6], [34, -26, 7], [34, -16, 6]]) { const [p, q] = G(u, v); poly([[p - 3, q - 3], [p + l, q + 1], [p - 3, q + 3]], horn, null, H); }
    if (!st) for (let i = 0; i < 4; i++) { const [p, q] = G(17 + i * 4.6, -4); poly([[p - 1, q], [p + 3, q], [p + 1.5, q + 6 + (i & 1)]], horn, null, H); }
    for (let i = 0; i < 17; i++) { const [p, q] = G(14 + i, -47 - (i > 2 && i < 13 ? 2 : 0) + (i > 13 ? 1 : 0)).map(Math.round); if (hash(i, 3, 66) < 0.8) dot(p, q, SNOWLIT); if (hash(i, 4, 66) < 0.5) dot(p, q + 1, '#c9d9f4'); }
    if (run) for (const [u, v, w] of [[37, 3, 4], [35, 8, 3], [38, 12, 2], [-32, 3, 4], [-35, 8, 2]]) quad(x + u, b - v, w, 3, SNOWLIT, null, { edge: '#7c88c8', rag: 0 });
    if (k === 'paw') for (const [u, v] of [[14, 2], [20, 3], [26, 1]]) quad(x + u, b - v, 3, 2, SNOWLIT, null, { edge: '#7c88c8', rag: 0 });
    if (st) for (const [u, h, w] of [[14, 6, 5], [20, 9, 6], [27, 7, 6], [34, 11, 5], [37, 5, 3]]) poly([[x + u - 2, b + 1], [x + u + (u > 24 ? 3 : -2), b - h], [x + u + w, b + 1]], '#a8dcf2', glass, { edge: '#2a5490', rag: 0 });
  } },
  // an umbrella nobody left behind: it hangs shut from the ceiling, drops on its point, and blows inside out
  bat: { w: 44, h: 38, n: ['hang', 'fall', 'jam', 'flap0', 'flap1'], p(k, x, b) {
    const skin = '#b23e5e', e = { edge: '#43102e', rag: 0 }, rib = '#f4dcb4', R = { edge: '#6a3040', rag: 0 }, seam = (u0, v0, u1, v1, c) => line(Math.round(u0), Math.round(v0), Math.round(u1), Math.round(v1), c);
    const spike = (y0, y1) => poly([[x - 2, y0], [x + 2, y0], [x + 0.5, y1], [x - 0.5, y1]], '#d8f2ff', null, { edge: '#2c5c9c', rag: 0 }), hook = (y, o) => bar([[x, y + 2, 1.2], [x, y - 2, 1.1], [x + 3 * o, y - 5, 1], [x + 1, y - 7, 0.9], [x - 3 * o, y - 5, 0.8]], rib, null, R);
    if (k === 'hang' || k === 'fall') { const f = k === 'fall', w = f ? 5 : 7, t = b - 27; hook(t, f ? 0.4 : 1); spike(b - 9, b + 1);
      poly([[x - 2, t], [x + 2, t], [x + w, t + 7], [x + w - 1, t + 13], [x + 2, b - 5], [x - 2, b - 5], [x - w + 1, t + 13], [x - w, t + 7]], skin, null, e);
      for (const s of [-1, 1]) { seam(x + s, t + 2, x + s * (w - 4), t + 9, rib); seam(x + s * (w - 4), t + 9, x + s, b - 8, rib); seam(x + s * (w - 1), t + 9, x + s * 3, b - 9, tone(skin, -0.44)); } seam(x, t + 4, x, b - 9, tone(skin, -0.44)); if (!f) { rect(x - 3, t, 3, 1, SNOWLIT); rect(x + 3, t + 3, 2, 1, SNOWLIT); } return; }
    if (k === 'jam') { spike(b - 12, b + 1); const y = b - 9; // inside out: a tulip, with its ribs in the air
      poly([[x - 2, y], [x + 2, y], [x + 9, y - 5], [x + 17, y - 15], [x + 12, y - 13], [x + 9, y - 18], [x + 4, y - 12], [x, y - 17], [x - 4, y - 12], [x - 9, y - 18], [x - 12, y - 13], [x - 17, y - 15], [x - 9, y - 5]], skin, (p, q, c) => (Math.abs(p - x) < 4 && q < y - 6 ? tone(c, -0.4) : c), e); for (const [u, v] of [[-19, -18], [-9, -21], [1, -20], [10, -21], [19, -18]]) seam(x, y - 1, x + u, y + v + 1, rib);
      for (const [u, h] of [[-6, 4], [4, 5], [8, 3]]) poly([[x + u - 2, b + 1], [x + u, b - h], [x + u + 3, b + 1]], '#c4dcf4', null, { edge: '#4c5ca0', rag: 0 }); return; }
    const o = k === 'flap0', w = o ? 18 : 10, y = o ? b - 10 : b - 6, t = b - 25 + (o ? 3 : 0); hook(t, 1); spike(y - 4, b + (o ? 0 : 1));
    const P = [[x, t], [x + w * 0.6, t + (o ? 3 : 5)], [x + w, y - 2]]; for (let i = 1; i < 5; i++) P.push([x + w - w * 2 * (i - 0.5) / 4, y - (o ? 5 : 4)], [x + w - w * 2 * i / 4, y - 2 + (i === 2 ? 2 : i === 4 ? 0 : 1)]); P.push([x - w * 0.6, t + (o ? 3 : 5)]);
    poly(P, skin, (p, q, c) => (md(Math.floor((p - x) / Math.max(2, (q - t) * w / (y - t)) * 2) + 40, 2) ? tone(c, -0.2) : c), e); for (const u of [-1, -0.5, 0, 0.5, 1]) { const mx = x + u * w * 0.7, my = (t + y) / 2 - (Math.abs(u) === 1 ? 2 : 0); seam(x, t + 1, mx, my, rib); seam(mx, my, x + u * w, y - 2 + (u ? 0 : 2), rib); }
  } },
  // a borer as long as a boat: a thread of pale horn round and round a red core, and a point
  // a stone that sits on the shore, and always has
  crab: { w: 50, h: 38, n: ['stone'], p(k, x, b) { const c = '#54586e', e = { edge: '#1c1830' }; lump(x - 1, b - 9, 15, 10, c, (p, q, z) => (fbm(p, q, 6, 208) > 0.58 ? tone(z, 0.14) : fbm(p, q, 6, 208) < 0.4 ? tone(z, -0.16) : z), { k: 0.05, ...e }); snowOn(x - 16, x + 14, b - 30, b - 10, 2, 6); for (let i = 0; i < 5; i++) dot(x - 8 + i * 3, b - 3, i % 2 ? '#7c9c6c' : '#96b080'); } },
  // a warm stone in a nest of moss, on ground the snow keeps away from
  hotstone: { w: 50, h: 34, n: ['full', 'empty'], p(k, x, b) {
    rough(0); sow(12); const o = { edge: '#2c2034', rag: 0 }, moss = (u, v, r) => lump(x + u, b - v, r + 1, r * 0.8, tone('#6d983e', (hash(u + 40, v, 3) - 0.5) * 0.3), (p, q, c) => { const h = hash(p, q, 158); return h < 0.18 ? tone(c, 0.24) : h > 0.84 ? tone(c, -0.24) : c; }, { k: 0.06, ph: u, edge: '#2f4a28' });
    poly([[x - 21, b - 5], [x - 15, b - 13], [x + 2, b - 16], [x + 17, b - 12], [x + 21, b - 5], [x + 12, b], [x - 13, b]], '#5a4a58', (p, q, c) => (md(p + q * 2, 13) === 0 ? tone(c, -0.26) : c), o);
    for (const [u, v, r] of [[-11, 13, 4], [-3, 16, 4], [6, 15, 4], [13, 12, 4]]) moss(u, v, r); lump(x + 1, b - 11, 9, 5, '#2c1c2c', null, { k: 0, ph: 0, edge: '#2c1c2c', light: 0, shade: 0 });
    if (k === 'full') { poly([[x - 7, b - 10], [x - 6, b - 18], [x - 1, b - 23], [x + 5, b - 22], [x + 9, b - 16], [x + 8, b - 9], [x + 2, b - 7], [x - 4, b - 7]], '#d8582c', (p, q, c) => (q > b - 11 ? '#f49a3c' : c), { edge: '#5c1828', rag: 0 }); for (const l of [[-4, 18, 0, 14], [0, 14, -2, 9], [0, 14, 6, 16], [3, 15, 4, 10], [1, 21, 3, 18]]) line(x + l[0], b - l[1], x + l[2], b - l[3], '#ffe07c'); rect(x - 3, b - 20, 3, 1, '#ffb878'); }
    for (const [u, v, r] of [[-14, 7, 4], [-6, 5, 4.4], [4, 5, 4], [12, 7, 4.4]]) moss(u, v, r); for (const [u, v] of [[-13, 11], [-4, 8], [13, 11], [6, 8]]) dot(x + u, b - v, '#f4e48c');
  } },
};
const pose = (k, n) => { const a = ART[k]; return picture(`ccfoe${k}${n}`, a.w, a.h, () => { rough(0); a.p(n, a.w >> 1, a.h - 2); }); };
/** Everything to paint in quiet moments, so that nothing is painted in the middle of a fight. */
export const POSES = Object.entries(ART).flatMap(([k, a]) => a.n.map(n => () => pose(k, n)));
export const SHEET = Object.entries(ART).map(([k, a]) => [k, a.n, a.w, a.h]);
/** The stone that sits on the shore, as a thing to stand about (coldcourtart.js). */
export const SITTING = { sitstone: { n: 1, size: () => [ART.crab.w, ART.crab.h], m: 2, p: (v, x, b) => { rough(0); ART.crab.p('stone', x, b); } } };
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
/** A piece of a rocket, frozen into a lump of ice: the bell of an engine, and its red band. */
const partpic = () => picture('ccshippart', 16, 16, () => { const x = 8, b = 15;
  form(x, b, 0, [[1, -4, 3], [2, -6, 6], [9, -7, 7], [2, -6, 7]], ['#f4fbff', '#a4d0f0', '#74a4dc'], { top: 1, side: 1, edge: '#2c4888' });
  rect(x - 2, b - 10, 4, 2, '#4c4a70'); rect(x - 3, b - 8, 6, 2, '#d8584c'); rect(x - 4, b - 6, 8, 3, '#4c4a70'); rect(x - 4, b - 6, 2, 3, '#8c90b8'); rect(x - 2, b - 10, 1, 2, '#8c90b8'); });

/** Bare warm ground round the hot stone: the snow keeps off it, most of all while the stone is there. */
function hearth(ctx, x, y, cx, cy, t, on) { (on ? [[172, 0.14], [128, 0.18], [84, 0.24 + ((t >> 4) & 1) * 0.04]] : [[140, 0.1]]).forEach(([r, a], n) => { ctx.fillStyle = `rgba(${on ? '255,140,50' : '60,30,40'},${a})`; for (let j = -r; j < r; j += 8) { const w = Math.sqrt(Math.max(0, 1 - (j / r) ** 2)) * r + (hash(j, n, 9) - 0.5) * 34; if (w > 6) ctx.fillRect(F4(x - w) - cx, F4(y + j * 0.5) - cy, F4(w * 2), 4); } }); }
export function floor(ctx, ws, cx, cy) {
  const W = ws.wild, t = ws.t ?? 0, [sx, sy] = DENS[0]; if (Math.abs(sx - cx - 480) < 700 && Math.abs(sy - cy - 320) < 560) hearth(ctx, sx, sy + 10, cx, cy, t, !ws.got?.stone); if (!W) return;
  const seen = (f, m = 340) => f.x > cx - m && f.x < cx + 960 + m && f.y > cy - m && f.y < cy + 640 + m;
  for (const f of Object.values(W.on)) {
    if (!seen(f)) continue; const u = f.t ?? 0;
    if (f.k === 'hound') { shadow(ctx, f.x, f.y + 2, 34, cx, cy); if (f.st === 'crouch' && u > 8) lane(ctx, f, 230, 18, u / 36, cx, cy); }
    else if (f.k === 'jelly') { if (f.st !== 'cling') shadow(ctx, f.x, f.y, f.st === 'swell' ? 40 : 26, cx, cy); if ((f.st === 'swell' && u > 30) || f.st === 'drop') mark(ctx, f.ax, f.ay, 46, f.st === 'drop' ? 1 : (u - 20) / 30, cx, cy); }
    else if (f.k === 'tusker') { shadow(ctx, f.x, f.y + 2, 62, cx, cy); if (f.st === 'paw') lane(ctx, f, 440, 32, u / 48, cx, cy); }
    else if (f.k === 'bat') { if (f.st === 'shake') mark(ctx, f.x, f.y, 38, u / 38, cx, cy); else if (f.st !== 'idle') shadow(ctx, f.x, f.y, 20, cx, cy); }
  }
  for (const d of W.drops) if (seen(d, 40)) { const up = Math.abs(Math.sin((t - d.t) * 0.07)) * 6; shadow(ctx, d.x, d.y, 10, cx, cy); if (d.k === 'part') { stamp(ctx, partpic(), d.x, d.y + 2 - up, cx, cy); } else for (const [a, b, w, h, c] of [[-12, -20, 24, 16, INK], [-8, -16, 16, 8, '#f0a046'], [-8, -16, 8, 4, '#fff0b0'], [-4, -24, 8, 4, INK]]) box(ctx, d.x + a, d.y + b - up, w, h, c, cx, cy); }
}

// ---- standing
const PICK = { // which pose now
  hound: (f, t) => (f.st === 'crouch' ? 'crouch' : f.st === 'dash' ? 'dash' : f.st === 'skid' ? 'skid' : (t >> 3) & 1 ? 'run0' : 'run1'),
  jelly: (f, t) => (f.st === 'swell' ? 'swell' : f.st === 'drop' ? 'drop' : f.st === 'dizzy' ? 'dizzy' : f.st === 'cling' ? 'cling' : (t >> 4) & 1 ? 'bob0' : 'bob1'), tusker: (f, t) => (f.st === 'paw' ? ((f.t >> 2) & 1 ? 'paw' : 'walk0') : f.st === 'charge' ? ((t >> 2) & 1 ? 'charge' : 'walk1') : f.st === 'stuck' ? 'stuck' : f.st === 'walk' && (t >> 3) & 1 ? 'walk1' : 'walk0'),
  bat: (f, t) => (f.st === 'idle' || f.st === 'shake' ? 'hang' : f.st === 'drop' ? 'fall' : f.st === 'jam' ? 'jam' : (t >> 2) & 1 ? 'flap0' : 'flap1'),
};
export function foesThings(ctx, ws, cx, cy, add, vis) {
  const W = ws.wild, t = ws.t ?? 0, near = (x, y) => x > cx - 120 && x < cx + 1080 && y > cy - 40 && y < cy + 760, [sx, sy] = DENS[0];
  if (near(sx, sy)) add(sy, () => { const on = !ws.got?.stone; stamp(ctx, pose('hotstone', on ? 'full' : 'empty'), sx, sy + 6, cx, cy, D); if (on) for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i * 17) % 96; box(ctx, sx - 24 + (i * 29) % 50 + Math.sin(k * 0.1 + i) * 8, sy - 84 - k, k > 60 ? 4 : 8, k > 60 ? 4 : 8, 'rgba(240,248,255,0.7)', cx, cy); } });
  if (!W) return;
  for (const f of Object.values(W.on)) {
    if (f.x < cx - 420 || f.x > cx + 1380 || f.y < cy - 420 || f.y > cy + 1100 || !vis(f)) continue;
    const hit = f.hurt > 0 && f.hurt % 4 > 1;
    const n = PICK[f.k]?.(f, t); if (!n) continue; const c = pose(f.k, n), jolt = f.jolt > 0 || (['shake', 'swell'].includes(f.st) && f.t > 6) ? ((t & 2) - 1) * 4 : f.st === 'stuck' && f.t > 110 ? ((t & 2) - 1) * 4 : 0, z = Math.max(0, f.z ?? 0);
    add(f.k === 'jelly' && f.st === 'cling' ? f.y + 3 : f.y, () => { stamp(ctx, hit ? white(c) : c, f.x + jolt, f.y + 6 - z, cx, cy, D, (f.face ?? f.dx) < 0); if (t - (f.clank ?? -99) < 8) for (const [a, b] of [[-28, -40], [24, -52], [-8, -64], [30, -24]]) box(ctx, f.x + a, f.y + b, 8, 4, '#fff6c8', cx, cy); });
    if (['stuck', 'jam', 'dizzy', 'skid'].includes(f.st)) add(f.y + 2, () => { const h = f.k === 'jelly' ? 60 : f.k === 'tusker' ? 220 : f.k === 'bat' ? 128 : f.k === 'hound' ? 110 : 90; for (let i = 0; i < 3; i++) { const a = t * 0.1 + i * 2.1; box(ctx, f.x + Math.cos(a) * 26 - 4, f.y - h + Math.sin(a) * 8, 8, 8, i % 2 ? '#ffe08a' : '#ffffff', cx, cy); } }); // seeing stars: hit it now
  }
  for (const q of W.puffs) { const u = t - q.t; if (u > 40 || q.x < cx - 80 || q.x > cx + 1040) continue; add(q.y + 1, () => { const n = 12; for (let i = 0; i < n; i++) { const a = i * 2.4, r = (10 + hash(i, 1, 8) * 56) * Math.min(1, u / 14), s = u > 26 ? 4 : 8; box(ctx, q.x + Math.cos(a) * r, q.y - 20 + Math.sin(a) * r * 0.7 - u * 0.5, s, s, ['#ffffff', '#c4e4fa', '#8cb8e8'][i % 3], cx, cy); } }); }
}

/** Your hearts, while they matter. */
export function foesHud(g, ws, p, H, t) {
  const c = p.cold, ctx = g.ctx, W = ws.wild; if (!c || !W) return; const hp = c.hp ?? HEARTS, near = Object.values(W.on).some(f => f.st !== 'idle' && Math.hypot(f.x - p.x, f.y - p.y) < 420);
  if (hp < H || near) for (let i = 0; i < H; i++) { const x = 480 - H * 14 + i * 28, y = 560, on = i < hp, C = on ? (hp < 3 && (t >> 3) & 1 ? '#ffb0a0' : '#f05c5c') : '#3c3468'; ctx.fillStyle = INK; for (const [a, b, w, h] of [[0, 0, 24, 16], [4, -4, 8, 4], [12, -4, 8, 4], [4, 16, 16, 4], [8, 20, 8, 4]]) ctx.fillRect(x + a - (a ? 0 : 0), y + b, w, h); ctx.fillStyle = C; for (const [a, b, w, h] of [[4, 0, 8, 8], [12, 0, 8, 8], [4, 8, 16, 4], [8, 12, 8, 4]]) ctx.fillRect(x + a, y + b, w, h); if (on) { ctx.fillStyle = '#ffd0c8'; ctx.fillRect(x + 4, y, 4, 4); } }
}
