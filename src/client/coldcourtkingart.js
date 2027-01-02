// THE CROWN, drawn: a gold crown as big as a house on seven legs of ice, a red cushion bulging out of it, snow on its rim, and
// the very small King on top. 6 px a dot, all on one grid. The legs are two pieces and a knee, laid from the crown to where the
// point stands on the floor, so a foot that carries weight never slides. Leaning, spinning and tipping over are drawn again dot
// by dot, a step at a time. Rules in sim/coldcourtking.js.

import { crownBody } from './bosses3d.js';
import { toYou } from './model3d.js';
import { rounded } from './solid.js';
import { STAGE, FLOOR, HEARTS, HIP, NEAR, LOCK, STUCK, AIR, ALOCK, WIND, CAGE, LIFE, BAND, ROUNDS, PILES, INTRO, alive, weak } from '../sim/coldcourtking.js';
import { INK as NIGHT, picture, rough, dot } from './coldcourtkit.js';
import { drawMini } from './coldcourtstaffart.js';

const Z = 6, INK = '#1b2054', EDGE = '#4a2038', S0 = '#f3f8ff', S1 = '#c3d4f6', I0 = '#a9dcf2', I1 = '#6fa9de', I2 = '#456fb8', I3 = '#2b4590', G0 = '#ffdf84', G1 = '#e2a838', G2 = '#a06428', R0 = '#d8485c', R1 = '#a02c50', R2 = '#f07a78', HOLE = '#3a1c48';
const PI = Math.PI, round = Math.round, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- the grid: every shape is one layer with its own dark outline. (0, 0) is where the picture is hung up
let W, H, OX, OY, base, T, turn = null;
const kept = new Map();
/** A picture w by h dots with its own (0, 0) at (ox, oy); kept once drawn. */
function make(key, w, h, ox, oy, paint) {
  let c = kept.get(key); if (c) return c;
  W = w; H = h; OX = ox; OY = oy; base = new Array(w * h).fill(null); turn = null; paint(); turn = null;
  c = Object.assign(document.createElement('canvas'), { width: w, height: h }); const x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (base[j * w + i]) { x.fillStyle = base[j * w + i]; x.fillRect(i, j, 1, 1); }
  c.ox = ox; c.oy = oy; if (kept.size > 900) kept.clear(); kept.set(key, c); return c;
}
const layer = (fn, ink = INK) => { T = new Array(W * H).fill(null); fn(); const t = T; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (t[i]) base[i] = t[i]; else if ((x && t[i - 1]) || (x < W - 1 && t[i + 1]) || (y && t[i - W]) || (y < H - 1 && t[i + W])) base[i] = ink; } };
const poly = (pts, c, on) => {
  const p = pts.map(q => { const [a, b] = turn ? turn(q[0], q[1]) : q; return [a + OX, b + OY]; }), ys = p.map(q => q[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.max(...ys)); y++) {
    const Y = y + 0.5, xs = []; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [d, e] = p[(i + 1) % p.length]; if ((b <= Y) !== (e <= Y)) xs.push(a + (Y - b) / (e - b) * (d - a)); }
    xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x + 0.5 < xs[k + 1] && x < W; x++) if (!on || T[y * W + x]) T[y * W + x] = c;
  }
};
const box = (x, y, w, h, c, on) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, on);
/** Hang a picture up at (x, y), in dots from the middle of the hall. */
const hang = (ctx, c, x, y, cx, cy) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(c, STAGE.x + (round(x) - c.ox) * Z - cx, STAGE.y + (round(y) - c.oy) * Z - cy, c.width * Z, c.height * Z); };
/** Single dots, on the same grid. */
const dots = (ctx, x, y, w, h, c, cx, cy) => { ctx.fillStyle = c; ctx.fillRect(STAGE.x + round(x) * Z - cx, STAGE.y + round(y) * Z - cy, w * Z, h * Z); };

// ---- the crown itself. (0, 0): the middle of the lower edge of its band
const A = [26, 7.5], TOP = -10, E = (v, a0, a1, r = A, n = 22) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cos(a) * r[0], v + sin(a) * r[1]]; });
const SEAT = [0, -22], TINE = 13; // where the King sits; how long a gold point is
const tineAt = k => [HIP[k][0], k < NEAR ? [0, 4, 4, 1][k] : -3];
/** How the whole crown leans: lean in dots at its rim (a stair of whole dots), tip in degrees. */
const leaning = (lean, tip) => { const a = tip * PI / 180, c = cos(a), s = sin(a); return (u, v) => (tip ? [u * c - v * s, u * s + v * c] : [u, v + round(u * lean / 22)]); };
function tine(x, y, far, stump) {
  const w = far ? 9 : 11, [a, b, c] = far ? [G2, G2, '#70402c'] : [G0, G1, G2];
  if (stump) layer(() => { poly([[x - 3, y + 9], [x + 3, y + 9], [x + 3, y + 15], [x + 1, y + 13], [x - 1, y + 17], [x - 3, y + 14]], far ? I2 : I0); poly([[x, y + 9], [x + 3, y + 9], [x + 3, y + 15], [x + 1, y + 13], [x, y + 14]], far ? I3 : I2, 1); });
  layer(() => { poly([[x - w / 2, y], [x + w / 2, y], [x + w * 0.3, y + TINE - 3], [x, y + TINE], [x - w * 0.3, y + TINE - 3]], b); poly([[x + w * 0.15, y], [x + w / 2, y], [x + w * 0.3, y + TINE - 3], [x, y + TINE]], c, 1); if (!far) poly([[x - w / 2, y], [x - w * 0.28, y], [x - w * 0.16, y + TINE - 5], [x - w * 0.3, y + TINE - 3]], a, 1); }, EDGE);
}
/** lean, tip; way: the picture of the spin, 0 to 11, or -1; gone: a bit for every leg that is off; empty: its cushion has fallen out. */
function crown({ lean = 0, tip = 0, way = -1, gone = 0, empty = 0, rang = 0 } = {}) {
  return make(`crown ${lean} ${tip} ${way} ${gone} ${empty} ${rang}`, 84, 84, 42, 44, () => {
    turn = leaning(lean, tip); const g = rang ? ['#fff6d0', G0, G1] : [G0, G1, G2], S = pts => pts.map(([x, y]) => [(x - 44) * 0.68, (y - 42) * 0.68]);
    const ringed = way < 0 ? null : HIP.map((_, k) => (k + way * 7 / 12) * 2 * PI / 7);
    if (ringed) ringed.forEach(a => { if (sin(a) < -0.1) tine(cos(a) * 21, -3, 1); }); else for (let k = NEAR; k < HIP.length; k++) tine(...tineAt(k), 1, gone >> k & 1);
    layer(() => { poly(E(TOP, 0, 2 * PI), g[2]); poly(E(TOP, 0, 2 * PI, [23, 5.5]), HOLE, 1); }, EDGE);
    if (!empty) layer(() => { poly(S([[12, 31], [14, 21], [20, 13], [32, 9], [46, 8], [60, 11], [70, 17], [77, 25], [79, 31], [60, 37], [28, 37]]), R0); poly(S([[79, 31], [77, 25], [70, 17], [60, 11], [55, 10], [61, 20], [62, 37]]), R1, 1); poly(S([[20, 16], [32, 10], [35, 12], [25, 19], [20, 25], [16, 25]]), R2, 1); }, '#4a1440');
    if (ringed) ringed.forEach(a => { if (sin(a) >= -0.1) tine(cos(a) * 21, sin(a) * 5, 0); }); else for (let k = 0; k < NEAR; k++) tine(...tineAt(k), 0, gone >> k & 1);
    layer(() => { poly([...E(TOP, PI, 0), ...E(0, 0, PI)], g[1]); poly([...E(TOP, PI, 0.95), ...E(TOP + 3, 0.95, PI)], g[0], 1); poly([...E(TOP, 0.95, 0), ...E(0, 0, 0.95)], g[2], 1); poly([...E(-2.8, 0.95, PI), ...E(0, PI, 0.95)], g[2], 1); }, EDGE);
    // its stones, and the snow on its rim; they go round with it
    const jewel = (x, y) => layer(() => { poly([[x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]], '#62c8f0'); poly([[x, y - 5], [x, y], [x - 5, y]], S0, 1); poly([[x + 5, y], [x, y + 5], [x, y]], I2, 1); }, EDGE), ruby = (x, y) => layer(() => { box(x - 2, y - 2, 4, 5, R0); box(x - 2, y - 2, 2, 2, R2, 1); }, EDGE);
    if (way < 0) { jewel(0, 2); ruby(-15, 0); ruby(15, 0); } else [0, 1, 2].forEach(k => { const a = way * PI / 6 + k * 2 * PI / 3; if (sin(a) > 0.25) (k ? ruby : jewel)(round(cos(a) * 24), round(-6 + sin(a) * 8)); });
    const drift = (p, q) => layer(() => { poly(S(p), S0); poly(S(q), S1, 1); });
    if (way < 0 || way % 6 < 3) drift([[4, 30], [6, 23], [12, 19], [18, 19], [17, 25], [18, 32], [22, 38], [16, 39], [9, 36]], [[8, 35], [13, 33], [22, 38], [16, 39]]);
    if (way < 0 || way % 6 > 1) drift([[60, 37], [70, 32], [77, 22], [83, 24], [84, 31], [74, 38], [62, 41]], [[62, 41], [74, 35], [84, 28], [84, 31], [74, 38]]);
  });
}
/** One gold point by itself, without the band: to lay over a leg that stands far out in front. */
const point = (k, lean) => make(`point ${k} ${lean}`, 84, 84, 42, 44, () => { turn = leaning(lean, 0); tine(...tineAt(k), 0); const was = base.slice(); layer(() => poly([...E(TOP, PI, 0), ...E(0, 0, PI)], '#000000'), '#000000'); base = base.map((c, i) => (c === was[i] ? c : null)); });

// ---- a leg: from the crown at (0, 0) to its point at (dx, dy), with the knee pushed out to the side
const LONG = [[18, 23], [15, 21], [15, 21], [18, 23], [12, 16], [10, 14], [12, 16]];
function leg(k, dx, dy, o = {}) {
  dx = round(dx); dy = round(dy); const far = k >= NEAR, s = o.side ?? (Math.sign(HIP[k][0]) || 1), pad = 6, c = Math.max(3, Math.hypot(dx, dy)); let [a, b] = LONG[k];
  if (o.high) { a *= 1.25; b *= 1.2; } if (o.straight || c >= a + b) { const q = c / (a + b); a *= q; b *= q; } else if (c < b - a + 1) b = c + a - 1;
  const m = clamp((a * a + c * c - b * b) / (2 * c), -a, a), n = Math.sqrt(Math.max(0, a * a - m * m)), ux = dx / c, uy = dy / c; let px = -uy, py = ux; if (o.high ? py > 0 : px * s < 0 || (Math.abs(px) < 0.12 && py > 0)) { px = -px; py = -py; }
  const kx = ux * m + px * n, ky = uy * m + py * n, x0 = Math.min(0, dx, kx) - pad, y0 = Math.min(0, dy, ky) - pad, w = Math.ceil(Math.max(0, dx, kx) - x0 + pad), h = Math.ceil(Math.max(0, dy, ky) - y0 + pad);
  return make(`leg ${k} ${dx} ${dy} ${s} ${o.straight ? 1 : o.high ? 2 : 0} ${o.rang ? 1 : 0} ${o.cracked ? 1 : 0}`, w, h, -Math.floor(x0), -Math.floor(y0), () => {
    const [lit, mid, dim] = o.rang ? [S0, S0, I0] : far ? [I1, I2, I3] : [S0, I0, I2];
    const piece = (x1, y1, x2, y2, w1, w2, spur) => {
      const l = Math.hypot(x2 - x1, y2 - y1) || 1, vx = (x2 - x1) / l, vy = (y2 - y1) / l; let nx = -vy, ny = vx; if (nx > 0 || (nx === 0 && ny > 0)) { nx = -nx; ny = -ny; } // (nx, ny): towards the light
      const at = (x, y, r) => [x + nx * r, y + ny * r], tip = spur ? [[x1 - vx * spur, y1 - vy * spur]] : [];
      layer(() => { poly([at(x1, y1, w1), at(x2, y2, w2), at(x2, y2, -w2), at(x1, y1, -w1), ...tip], mid); poly([at(x1, y1, 0.2), at(x2, y2, 0), at(x2, y2, -w2 - 1), at(x1, y1, -w1 - 1), ...tip], dim, 1); if (!far || o.rang) poly([at(x1, y1, w1 + 1), at(x2 - vx * l * 0.3, y2 - vy * l * 0.3, w2 + 1.4), at(x1, y1, w1 * 0.45)], lit, 1); });
    };
    piece(0, 0, kx, ky, 2.6, 2, 0); piece(kx, ky, dx, dy, far ? 2.4 : 3, 0.55, n > 2.5 ? 3 : 1.5);
    if (o.cracked) { const x = kx + (dx - kx) * 0.4, y = ky + (dy - ky) * 0.4; T = base; poly([[x - 2, y - 1], [x + 1, y], [x, y + 2], [x + 2, y + 3], [x - 1, y + 3], [x - 1, y + 1], [x - 3, y]], I3, 1); }
  });
}
/** Small things of the same ice. */
const SMALL = {
  collar: [15, 7, 7, 4, () => { for (const [x, y, h] of [[-5, 1, 3], [4, 1, 4], [-2, 2, 3], [1, 2, 2]]) layer(() => { poly([[x - 1.6, y], [x + 0.5, y - h], [x + 2.4, y]], S0); poly([[x + 0.6, y - h], [x + 2.4, y], [x + 0.6, y]], I0, 1); }, I2); }],
  crack: [17, 9, 8, 4, () => { T = base; for (const [x, y, w] of [[-2, -1, 4], [-3, 0, 6], [-1, 1, 3], [-6, -1, 3], [-8, -2, 2], [3, -2, 3], [6, -3, 2], [3, 1, 3], [6, 2, 2], [-5, 2, 3], [-1, 2, 1], [0, 3, 1]]) box(x, y, w, 1, I3); box(-2, -1, 2, 1, S1); }],
  bits: [23, 9, 11, 7, () => { for (const [x, y, w, h] of [[-8, 0, 5, 3], [-2, 1, 4, 5], [5, 0, 6, 3], [1, -3, 3, 2]]) layer(() => { poly([[x - w / 2, y], [x - w / 4, y - h], [x + w / 2, y - h / 2], [x + w / 3, y]], I0); poly([[x, y], [x + w / 2, y - h / 2], [x + w / 3, y]], I2, 1); }); }],
  clump: [8, 8, 4, 4, () => { layer(() => { poly([[-3, -1], [-1, -3], [1, -3], [3, -1], [3, 1], [1, 3], [-1, 3], [-3, 1]], S0); poly([[3, 0], [3, 1], [1, 3], [-1, 3], [-2, 2], [1, 1], [2, -1]], S1, 1); }, I2); }],
  pile: [24, 11, 12, 9, () => { layer(() => { poly([[-10, 1], [-9, -3], [-5, -5], [-2, -8], [2, -8], [5, -5], [9, -4], [11, 1]], S0); poly([[-6, 1], [2, -1], [5, -5], [9, -4], [11, 1]], S1, 1); }, I2); }],
  cushion: [44, 20, 22, 17, () => { layer(() => { poly([[-16, 0], [-17, -6], [-13, -10], [-4, -12], [7, -12], [14, -9], [17, -5], [15, 0], [4, 2], [-7, 2]], R0); poly([[4, 2], [15, 0], [17, -5], [14, -9], [11, -10], [11, -4], [7, -1], [-10, 0], [-7, 2]], R1, 1); poly([[-13, -6], [-11, -9], [-3, -11], [-2, -9], [-9, -7], [-11, -4]], R2, 1); }, '#4a1440'); }],
  puddle: [21, 7, 10, 3, () => { T = base; for (const [x, y, w] of [[-6, -2, 11], [-9, -1, 18], [-10, 0, 20], [-8, 1, 17], [-4, 2, 8]]) box(x, y, w, 1, I1); box(-6, -1, 5, 1, S0); box(2, 0, 3, 1, I0); }],
};
const sm = k => { const [w, h, ox, oy, p] = SMALL[k]; return make(k, w, h, ox, oy, p); };
/** The gold string that fetches you. (4 px a dot, like the things of the castle.) */
const string = () => picture('ccstring', 4, 160, () => { rough(0); for (let j = 0; j < 160; j++) { dot(2, 159 - j, j % 5 ? '#ffd860' : '#fff6c0'); dot(3, 159 - j, '#b07820'); } });

/** How everything is held just now: how high the crown is (dots), how it leans, and what it does with its legs. */
function stance(f) {
  const { st, s, t } = f, sd = f.k >= 0 ? Math.sign(HIP[f.k][0]) || 1 : 1; let high = 36, lean = 0, tip = 0, way = -1, pose = 'idle', legs = 'floor';
  if (st === 'walk') { let l = 0, up = 0, jolt = 0; f.legs.forEach((q, k) => { if (q.gone) return; if (q.z > 20) { up++; l += Math.sign(HIP[k][0]) * (k < NEAR ? 2 : 1); } if (k < NEAR && t - (q.at ?? -99) < 5) jolt = 2; }); lean = clamp(l, -2, 2); high += (up ? 1 : -1) - jolt; } // up with a leg, down with the weight on it
  if (f.t < 0) { const u = clamp((f.t + INTRO - 20) / 60, 0, 1); high = 13 + round(23 * u); lean = u > 0 && u < 1 ? ((t >> 3) & 1 ? 1 : -1) : 0; pose = 'panic'; }
  if (st === 'raise') { lean = -sd * (s > 14 ? 3 : s > 6 ? 2 : 1); high += s > 10 ? 1 : 0; pose = 'cheer'; }
  if (st === 'stab' || st === 'pull') { lean = sd * 3; high -= 4; }
  if (st === 'stuck') { const pull = s > STUCK - 50 ? (t >> 2) & 1 : ((s % 60) > 34 ? (t >> 3) & 1 : 0); lean = sd * (pull ? 1 : 3); high -= pull ? 1 : 4; pose = 'panic'; }
  if (st === 'hurt') { lean = [3, 4, 2, -2, -3, -1, 1, 0][Math.min(7, s >> 3)]; high -= s < 40 ? 4 : 2; pose = 'panic'; }
  if (st === 'crouch') high -= Math.min(15, s);
  if (st === 'air') { legs = 'hang'; high = s < 30 ? 21 + ((s * s) >> 1) : s > AIR - 9 ? 27 + (AIR - s) * 14 : 400; pose = 'fall'; }
  if (st === 'cage') { legs = 'bars'; const q = f.in.length ? s % 130 : 0; high = s < 6 ? 25 : q > 122 ? 25 : 28; lean = q > 96 ? ((t >> 2) & 1 ? 1 : -1) : 0; pose = f.in.length ? 'cheer' : 'panic'; }
  if (st === 'wind') { legs = 'top'; way = Math.floor(s * s / 90) % 12; high = 36 - Math.min(6, s >> 2); lean = (s >> 3) & 1 ? 1 : -1; pose = 'panic'; }
  if (st === 'spin') { legs = 'top'; way = (t >> 1) % 12; high = 30; lean = t - (f.bump ?? -99) < 14 ? (f.vx > 0 ? -2 : 2) : 0; pose = 'panic'; }
  if (st === 'slow') { legs = 'top'; way = Math.floor(s < 50 ? s * 0.4 : 20 + (s - 50) * 0.14) % 12; high = s > 60 ? 28 : 30; lean = round(sin(s * 0.22) * (1 + s / 20)); pose = 'panic'; }
  if (st === 'down' || st === 'rise' || f.dying) { const u = clamp(f.dying ? 9 : st === 'down' ? s >> 2 : (46 - s) >> 3, 0, 6); tip = [0, 14, 32, 52, 72, 66, 72][u]; high = [28, 28, 28, 27, 26, 26, 26][u]; legs = tip ? 'air' : 'bars'; pose = 'hold'; }
  return { high, lean, tip, way, pose, x: round(f.x / Z), y: round(f.y / Z), legs };
}

/** Squares of floor, 12 px each, washed with a flat colour where inside(x, y) (from the middle of the hall). */
function wash(ctx, cx, cy, inside, colour) { ctx.fillStyle = colour; for (let y = Math.floor(FLOOR.y0 / 12) * 12; y < FLOOR.y1 + 24; y += 12) for (let x = FLOOR.x0 - 12; x < FLOOR.x1 + 12; x += 12) if (inside(x + 6, y + 6)) ctx.fillRect(STAGE.x + x - cx, STAGE.y + y - cy, 12, 12); }
const WARNING = 'rgba(255,84,96,0.62)', DARK = 'rgba(22,16,66,0.52)';

/** What lies flat on the floor during the fight. */
export function fightFloor(ctx, ws, cx, cy) {
  const f = ws.fight; if (!f?.legs) return;
  const { st, s, t } = f, a = stance(f), oval = (x, y, w, h, c) => wash(ctx, cx, cy, (i, j) => ((i - x) / w) ** 2 + ((j - y) / h) ** 2 < 1, c);
  for (const [x, y] of f.marks) hang(ctx, sm('crack'), x / Z, y / Z, cx, cy);
  if (st !== 'air' && !f.dying) for (const [j, w] of [[-3, 34], [-2, 46], [-1, 52], [0, 56], [1, 52], [2, 46], [3, 34]]) dots(ctx, a.x - w / 2, a.y + j, w, 1, 'rgba(22,16,66,0.4)', cx, cy);
  if (a.legs === 'floor') for (const k of alive(f)) { const l = f.legs[k]; dots(ctx, l.x / Z - 2, l.y / Z, l.z > 20 ? 3 : 5, 1, 'rgba(18,12,58,0.6)', cx, cy); }
  if (st === 'raise') oval(f.to[0], f.to[1], 30 + s * 0.42, 24 + s * 0.34, s >= LOCK && s & 4 ? WARNING : DARK);
  if (st === 'stab' && s < 8) oval(f.to[0], f.to[1], 50, 40, WARNING);
  if (st === 'air' && s > 14) { const u = 0.34 + 0.66 * Math.min(1, s / ALOCK); oval(f.to[0], f.to[1], CAGE[0] * u, CAGE[1] * u, s >= ALOCK && s & 4 ? WARNING : DARK); }
  if (st === 'wind') { const c = cos(f.dir), d = sin(f.dir); wash(ctx, cx, cy, (i, j) => { const u = (i - f.x) * c + (j - f.y) * d, v = Math.abs((j - f.y) * c - (i - f.x) * d); return u > 60 && u < 420 && v < 44 - ((u + 996 - t * 4) % 84) && (u + 996 - t * 4) % 84 < 40; }, s > WIND - 24 && s & 4 ? WARNING : 'rgba(255,84,96,0.42)'); }
  if (st === 'spin' || st === 'slow') for (let i = 0; i < 14; i++) { const q = i * 0.9 + t * 0.3, r = 0.8 + (i % 4) * 0.36; dots(ctx, a.x + cos(q) * 12 * r, a.y + sin(q) * 6 * r, 3, 1, i % 3 ? S1 : S0, cx, cy); }
  for (const q of f.snow) dots(ctx, q.x / Z - 3, q.y / Z + 3, 6, 1, 'rgba(18,12,58,0.5)', cx, cy);
  if (f.dying > 140) for (const [i, j] of [[-22, 3], [-8, 5]]) hang(ctx, sm('puddle'), a.x + i, a.y + j, cx, cy);
}
/** Everything upright in the fight, sorted later by its feet. */
export function fightThings(ctx, ws, cx, cy, alone = false) { // (alone: nobody else in the picture)
  const f = ws.fight, out = []; if (!f?.legs) return out;
  const { st, s, t } = f, a = stance(f), up = (y, draw) => out.push({ y: STAGE.y + y, draw }), put = (c, x, y) => hang(ctx, rounded(c), x, y, cx, cy), mini = (x, y, pose, o = {}) => up(y, () => drawMini(ctx, { job: 'bare', k: 0, t: t + 400, x: STAGE.x + x, y: STAGE.y + y, pose, dir: 'down', ...o }, cx, cy));
  const gone = f.legs.reduce((m, l, k) => m | (l.gone ? 1 << k : 0), 0), Y = a.y - a.high, lay = leaning(a.lean, a.tip), rang = t - (f.rang ?? -99) < 5 ? 1 : 0, left = alive(f), melt = f.dying ? clamp((f.dying - 110) / 90, 0, 1) : 0;
  // the legs, each by itself
  if (a.legs === 'top') left.forEach((_, i) => { const q = (i / left.length + a.way / 12) * 2 * PI, x = cos(q) * 18, far = sin(q) < 0, y = sin(q) * 5 + 8, [u, v] = lay(x, y); up(f.y + (far ? -8 : 8), () => put(leg(far ? 5 : 1, -x * 0.94, a.high - v + 1, { straight: 1, side: x < 0 ? -1 : 1 }), a.x + u, Y + v)); });
  else for (const k of left) {
    const l = f.legs[k], [x0, y0] = tineAt(k), [u, v] = lay(x0, y0 + 10), X = a.x + round(u), V = Y + round(v), o = { rang: t - (l.rang ?? -99) < 5, cracked: l.hp < LIFE * 0.55 }; let x = round(l.x / Z), y = round((l.y - l.z) / Z), foot = l.y;
    if (a.legs === 'hang') { x = X + round(HIP[k][0] * 0.12); y = V + 19; o.straight = 1; foot = f.y; }
    if (a.legs === 'bars') o.straight = 1;
    const high = st === 'raise' && k === f.k; if (high) { const e = HIP[k][0] < 0 ? -1 : 1, n = Math.min(14, s); if ((x - X) * e < n) x = X + e * n; o.high = 1; foot = Math.max(foot, f.y + 61); } // held up, the knee over the band
    if (a.legs === 'air') { if (melt >= 1) continue; const [p, q] = lay(HIP[k][0] * 1.25, y0 + 10 + 24 * (1 - melt * 0.94)), w = f.dying ? 0 : 2; x = a.x + round(p + sin(t * 0.16 + k * 2) * w); y = Y + round(q + cos(t * 0.2 + k) * w); foot = f.y - 2; o.side = -1; }
    up(Math.max(foot, k < NEAR ? f.y - 1 : 0), () => {
      put(leg(k, x - X, y - V, o), X, V); if ((st === 'stuck' && k === f.k) || st === 'cage') put(sm('collar'), x, round(l.y / Z));
      if (k < NEAR && foot > f.y + 60 && !a.tip && !high) put(point(k, a.lean), a.x, Y); // its gold point stays in front of it
      const n = t - (l.at ?? -99); if (a.legs !== 'air' && n >= 0 && n < 10 && t > 0) for (const [i, j, c] of [[-1, 0.9, S0], [1.1, 1.3, I0], [0.5, 1.9, S0], [-0.5, 1.6, I0]]) dots(ctx, x + i * (2 + n * 0.6), Math.min(y, y - n * j + n * n * 0.16), 1, 1, c, cx, cy); // chips of ice
    });
  }
  f.legs.forEach(l => { if (l.gone && t - l.broke < 110) up(l.y - 4, () => put(sm('bits'), l.x / Z, l.y / Z)); });
  // the crown, and him on it
  const off = f.dying > 6; up(f.y + (a.tip ? 0 : 60), () => {
    hang(ctx, crownBody({ yaw: toYou('crown', STAGE.x + a.x * Z - cx, STAGE.y + Y * Z - cy, 0.04), way: a.way, lean: a.lean, tip: a.tip, gone: a.way < 0 ? gone : 0, empty: off ? 1 : 0, rang, hips: HIP, near: NEAR }), a.x, Y, cx, cy);
    if (st === 'spin') for (let i = 0; i < 4; i++) dots(ctx, a.x + (t * 3 + i * 17) % 57 - 32, Y - 14 + i * 7, 7, 1, S0, cx, cy); // so fast that it leaves lines
    if (off) return; const [u, v] = lay(...SEAT); drawMini(ctx, { job: 'king', k: 1, x: STAGE.x + (a.x + round(u)) * Z, y: STAGE.y + (Y + round(v) + (a.tip > 40 ? 6 : 1)) * Z, pose: a.pose, dir: a.way >= 0 ? ['down', 'left', 'up', 'right'][(a.way >> 1) % 4] : 'down', t: t + 400 }, cx, cy, false);
  });
  for (const q of f.snow) up(q.y, () => put(sm('clump'), q.x / Z, q.y / Z));
  for (const b of f.balls) { const u = b.t / 20; up(f.y + 70, () => put(sm('clump'), (b.x + (f.x - b.x) * u) / Z, (b.y + (f.y - b.y) * u) / Z - 6 - sin(u * PI) * 14 - u * 20)); }
  if (t - (f.hitAt ?? -99) < 12) up(f.y + 62, () => { const n = t - f.hitAt; for (const [i, j] of [[-1, -1], [1, -1], [-1.4, 0.2], [1.4, 0.2], [0, -1.5]]) dots(ctx, a.x + i * (6 + n), Y - 6 + j * (5 + n * 0.6), 2, 2, S0, cx, cy); });
  // two of the staff, and what they do about it
  if (!alone) PILES.forEach(([x, y], k) => { if (f.phase === 2 && !f.dying) up(y, () => put(sm('pile'), x / Z, y / Z)); mini(x + (k ? 40 : -40), y + 10, f.pile[k] > 20 ? 'throw' : f.dying || st === 'hurt' || st === 'down' ? 'cheer' : st === 'spin' || st === 'air' || (st === 'raise' && s > LOCK) ? 'panic' : 'idle', { dir: k ? 'left' : 'right', k: k * 2, job: k ? 'cook' : 'guard' }); });
  if (off) { // the King, on his cushion on the floor, and somebody with soup
    const d = f.dying, u = clamp((d - 6) / 24, 0, 1), w = clamp((d - 16) / 30, 0, 1), x0 = f.x + 140, X = f.x + 246, V = f.y + 22;
    up(V, () => put(sm('cushion'), (x0 + (X - x0) * u) / Z, (V - (1 - u) * 150 - sin(u * PI) * 40) / Z));
    up(V + 1, () => drawMini(ctx, { job: 'king', k: 1, x: STAGE.x + x0 + (X - x0) * w, y: STAGE.y + V - 58 - (1 - w) * 130 - sin(w * PI) * 70, pose: d < 46 ? 'fall' : d < 175 ? 'shiver' : d < 270 ? 'feast' : 'cheer', dir: 'down', t: t + d }, cx, cy, false));
    if (d > 70 && !alone) mini(Math.max(X - 40, 480 - (d - 70) * 3), V + 34, X - 40 < 480 - (d - 70) * 3 ? 'walk' : 'cheer', { dir: 'left', job: 'cook', carry: d < 190 ? 'soup' : '', t: t + d });
  }
  return out;
}

/** Hearts, the legs it has left, and what E would do here. Drawn over everything. */
export function fightHud(g, ws, p) {
  const f = ws.fight, hp = p.king?.hp ?? 0, c = g.ctx; if (!f?.legs) return;
  c.fillStyle = 'rgba(26,18,58,0.78)'; c.fillRect(12, 580, 208, 48); c.fillRect(740, 564, 208, 64);
  for (let i = 0; i < HEARTS; i++) { const x = 28 + i * 36, y = 592, k = i < hp; c.fillStyle = NIGHT; c.fillRect(x, y + 4, 28, 12); c.fillRect(x + 4, y, 8, 24); c.fillRect(x + 16, y, 8, 24); c.fillRect(x + 8, y + 4, 12, 24); c.fillStyle = k ? '#e8485c' : '#4c4478'; c.fillRect(x + 4, y + 4, 8, 8); c.fillRect(x + 16, y + 4, 8, 8); c.fillRect(x + 4, y + 8, 20, 8); c.fillRect(x + 8, y + 16, 12, 4); c.fillRect(x + 12, y + 20, 4, 4); if (k) { c.fillStyle = '#ffb0b0'; c.fillRect(x + 4, y + 4, 4, 4); } }
  g.label('THE CROWN', 844, 576, 1, '#ffe08a'); const more = 1 + ((f.crowd ?? 1) - 1) * 0.4;
  if (f.phase === 2) { const n = f.dying ? 0 : (ROUNDS - f.round - (f.band > 0 ? 1 - Math.min(1, f.band / (BAND * more)) : 0)) / ROUNDS; c.fillStyle = NIGHT; c.fillRect(760, 594, 168, 20); for (let i = 0; i < 20; i++) { c.fillStyle = i < Math.ceil(n * 20) ? (f.st === 'down' ? '#fff0b0' : G1) : '#4c4478'; c.fillRect(764 + i * 8, 598, 8, 12); } } // the band
  else f.legs.forEach((l, k) => { const x = 758 + k * 25, u = l.gone ? 0 : l.hp / LIFE; c.fillStyle = NIGHT; c.fillRect(x, 590, 20, 12); c.fillRect(x + 4, 600, 12, 12); c.fillRect(x + 8, 610, 4, 8); c.fillStyle = u ? (f.k === k ? S0 : I0) : '#4c4478'; c.fillRect(x + 4, 594, 12, 8); c.fillRect(x + 8, 602, 4, 8); if (u && u < 0.6) { c.fillStyle = I2; c.fillRect(x + 12, 594, 4, 8); } });
  if (f.dying || f.t < 0 || p.king?.down > 0) return; const x = p.x - STAGE.x, y = p.y - STAGE.y, hit = weak(f).find(q => Math.hypot(x - q[0], y - q[1]) < q[2]);
  const text = hit ? (hit[3] < 0 ? 'E: HIT THE BAND' : 'E: HIT THE LEG') : ['spin', 'wind'].includes(f.st) && PILES.some(q => Math.hypot(x - q[0], y - q[1]) < 84) ? 'E: THROW A SNOWBALL' : ''; if (text) { c.fillStyle = 'rgba(26,18,58,0.78)'; c.fillRect(380, 596, 200, 28); g.label(text, 480, 610, 1, '#ffe08a'); }
}
export { sm, string, crown, leg, Z };
