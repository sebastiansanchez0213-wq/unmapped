// The other seven of the newest powers (see movesnewart.js, where the tools and Riptide are): GEYSER of Fathom, SNOWBALL and ICE
// SLIDE of Coldcourt, BOTTLED QUIET and BELL DROP of Hush, PUPPET STRINGS and DOLL DOUBLE of the town in Empyrean.

import { drawCrewMember } from './outfitart.js';
import { JAR, BELL, WELL, BALL, DOLL } from '../sim/movesnew.js';
import { GROUND, AIR, X0, Y0, hash, mod, ease, sn, bk, blob, path, begin, dotAt, end, u32, cells, FOAM } from './movesnewart.js';

const P = 3, { sin, cos, min, max, abs, floor, round, hypot, atan2, PI, sqrt } = Math;

// ---- small pictures: rows of letters, a pixel each ----
const kept = new Map();
export function spr(name, rows, pal) {
  let c = kept.get(name);
  if (c) return c;
  const r = rows.split('/');
  c = Object.assign(document.createElement('canvas'), { width: r[0].length * P, height: r.length * P });
  const x = c.getContext('2d');
  r.forEach((row, j) => [...row].forEach((l, i) => { if (pal[l]) { x.fillStyle = pal[l]; x.fillRect(i * P, j * P, P, P); } }));
  kept.set(name, c);
  return c;
}
/** Stood on (x, y) by the middle of its foot, or turned by whole quarters about its middle. */
function put(ctx, c, x, y, turn = 0) {
  const X = sn(x) - X0, Y = sn(y) - Y0;
  if (!turn) return ctx.drawImage(c, X - floor(c.width / 6) * P, Y - c.height);
  ctx.save(); ctx.translate(X, Y); ctx.rotate(turn * PI / 2); ctx.drawImage(c, -floor(c.width / 6) * P, -floor(c.height / 6) * P); ctx.restore();
}
/** Hush draws its sounds as rings that are nearly square. Where one of them is, at an angle. */
const sq = (a, r) => { const u = cos(a), v = sin(a), k = (abs(u) ** 3.2 + abs(v) ** 3.2) ** (-1 / 3.2); return [u * k * r, v * k * r * 0.78]; };
export function hoop(ctx, x, y, r, cols, seed, { w = 9, h = 6, gap = 0.2, from = 0, to = 2 * PI, edge = '#3a2650' } = {}) {
  if (r < 45 && to - from > 6) { w = max(3, min(w, floor(r / 9) * 3)); h = max(3, min(h, floor(r / 12) * 3)); } // small rings, small bits
  const n = max(6, round(r * (to - from) / (w * 1.25)));
  for (const pass of edge ? [0, 1] : [1]) for (let i = 0; i < n; i++) {
    if (hash(i, seed, 11) < gap) continue;
    const [ox, oy] = sq(from + (i + 0.5) / n * (to - from), r), [a, b] = abs(ox) > abs(oy) * 1.28 ? [h, w] : [w, h], j = (hash(i, seed, 12) - 0.5) * 4;
    if (pass) bk(ctx, x + ox + j, y + oy + j, a, b, cols[floor(hash(i, seed, 13) * cols.length)]); else bk(ctx, x + ox + j + P, y + oy + j + P, a + P, b + P, edge);
  }
}

// ---- SNOWBALL: Coldcourt's snow, with what the castle has lost in it ----
const SNOW = ['#ffffff', '#dfeafb', '#a6b9e2', '#3a3270'], ICY = ['#e8f6ff', '#a8d4f0', '#6a9cd0', '#2c2458'];
const RIME = ['#ffffff', '#eef4ff', '#d3e0f8', '#b4c5ec', '#93a6da', '#7486c4'].map(c => u32(c)), RIND = u32('#3a3270');
const BITS = [['#c23a48', '#7c2038'], ['#7488c8', '#4c4790'], ['#e0a838', '#8a5a48'], ['#8a5a48', '#4c3048'], ['#e8e0d8', '#8c84a8'], ['#7488c8', '#4c4790'], ['#c88a3c', '#5c3a28']];
function ball(ctx, f, r) {
  const y0 = f.y - r * 0.82, R = f.roll, cr = cos(R), sr = sin(R), n = Math.ceil(r / P) + 1, ix0 = round(f.x / P), iy0 = round(y0 / P);
  begin();
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const u = (i + 0.5) * P / r, v = (j + 0.5) * P / r, d2 = u * u + v * v, ang = floor(atan2(v, u) * 5 + R * 3), lump = 1 + (hash(ang, f.n) - 0.5) * 5 / r;
    if (d2 > lump * lump) continue;
    if (d2 > (lump - 3.4 / r) ** 2) { dotAt(ix0 + i, iy0 + j, RIND); continue; }
    const z = sqrt(max(0, 1 - d2)), al = u * f.dx + v * f.dy, side = v * f.dx - u * f.dy, a = al * cr - z * sr, b = al * sr + z * cr;
    const lit = (-u * 0.55 - v * 0.75 + z * 0.55) + (hash(floor(a * 3.5 + 9), floor(side * 3.5 + 9), floor(b * 3.5 + 9)) - 0.5) * 0.42;
    dotAt(ix0 + i, iy0 + j, RIME[lit > 0.78 ? 0 : lit > 0.45 ? 1 : lit > 0.14 ? 2 : lit > -0.2 ? 3 : lit > -0.55 ? 4 : 5]);
  }
  end(ctx);
  BITS.forEach(([c, e], i) => { // half a brick, a rag, a spoon: turning with it, and standing out at its edge
    if (r < 14 + i * 4) return;
    const th = i * 2.4 + f.n, si = (hash(i, 3, f.n) - 0.5) * 1.5, out = sqrt(1 - si * si), al = sin(th + R) * out, z = cos(th + R) * out;
    if (z < -0.12) return;
    const x = f.x + (f.dx * al - f.dy * si) * r * 1.02, y = y0 + (f.dy * al + f.dx * si) * r * 1.02, w = i % 3 === 0 ? 12 : 9, h = i % 2 ? 6 : 9;
    bk(ctx, x, y, w + 6, h, e); bk(ctx, x, y, w, h + 6, e); bk(ctx, x, y, w, h, c); bk(ctx, x - 1.5, y - h / 2 + 1.5, w - 3, 3, i % 2 ? '#dfeafb' : '#ffffff');
  });
}
function snowball(ctx, f) {
  const r = max(4, f.r), t = f.t;
  if (t <= BALL.hands) for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 0.2, d = (1 - t / 10) * 46 + 6; blob(ctx, f.x + cos(a) * d, f.y - 6 + sin(a) * d * 0.8, 1, SNOW); }
  else {
    for (let i = -5; i <= 5; i++) bk(ctx, f.x + i * r * 0.17, f.y + r * 0.1 + (hash(i, t >> 1) - 0.5) * 4, r * 0.4, 6, 'rgba(44,36,88,0.42)');
    for (let i = 0; i < 5 + r / 5; i++) { const T = 12, u = mod(t + i * 5, T), k = floor((t + i * 5) / T), s = i % 2 ? 1 : -1, a = 0.5 + hash(i, k, 2) * 1.5; blob(ctx, f.x - f.dx * (r * 0.5 + u * 2.6) - f.dy * s * (r * 0.5 + u * a), f.y - f.dy * (r * 0.4 + u * 2.2) + f.dx * s * (r * 0.3 + u * a) - u * 2.6 + u * u * 0.24, u < 5 && r > 22 ? 2 : 1, SNOW); }
  }
  ball(ctx, f, r);
}
function snowtrack(ctx, f) {
  if (f.pts.length < 2) return;
  const c = cells(f, 44), len = [0], left = f.life - f.t;
  for (let i = 1; i < f.pts.length; i++) len.push(len[i - 1] + hypot(f.pts[i][0] - f.pts[i - 1][0], f.pts[i][1] - f.pts[i - 1][1]));
  begin();
  let k = 1;
  for (let i = 0; i < c.x.length; i++) {
    const d = c.d[i]; if (d < len[k - 1] || d > len[k]) { k = 1; while (k < len.length - 1 && len[k] < d) k++; }
    const r = f.pts[k][2], age = f.t - f.pts[k][3], a = abs(c.v[i]), h = hash(c.x[i], c.y[i], 1), w = r * 0.72 + (hash(floor(d / 9), c.v[i] < 0 ? 1 : 2) - 0.5) * 6;
    if (a > w || h < (age - 78) / 40 || (left < 40 && h > left / 40)) continue;
    if (f.warm) dotAt(c.x[i], c.y[i], a > w - 5 && h < 0.4 ? TRACK.ridge : (c.x[i] + c.y[i] * 2) % 11 === 0 ? TRACK.wet2 : TRACK.wet);
    else dotAt(c.x[i], c.y[i], a > w - 4 ? (c.v[i] < 0 ? TRACK.ridge : TRACK.fall) : hash(floor(d / 12), floor(a / 6), 5) < 0.3 ? TRACK.in2 : TRACK.in1);
  }
  end(ctx);
}
const TRACK = { ridge: u32('#eef4ff'), fall: u32('#8496cc'), in1: u32('#93a6da', 210), in2: u32('#7f93cf', 210), wet: u32('#241c50', 74), wet2: u32('#a8c8f0', 90) };
function snowburst(ctx, f) {
  const t = f.t, u = t / f.life, r = f.r, R = 30 + r * 1.6;
  if (t < 4) for (let i = 0; i < 16; i++) { const a = i * 0.393 + 0.2, l = R * (0.45 + hash(i, 1, f.n) * 0.7) * (0.6 + t * 0.15); for (let d = 0; d < l; d += 9) { const w = max(3, sn((1 - d / l) * 30)); bk(ctx, f.x + cos(a) * d, f.y - r * 0.5 + sin(a) * d * 0.8, w, w, t < 2 ? '#ffffff' : '#dfeafb'); } }
  const n = 14 + r * 0.7;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + f.a, v = (0.35 + hash(i, 2, f.n) * 0.75) * R / 13, up = 2.6 + hash(i, 3, f.n) * 4.4, life = up * 2 / 0.4, s = min(t, life), x = f.x + cos(a) * v * s, y = f.y + sin(a) * v * s * 0.72, h = r * 0.5 * (1 - s / life) + up * s - 0.2 * s * s;
    if (u > 0.7 && hash(i, 4, f.n) < (u - 0.7) * 3.3) continue;
    if (i % 6 === 5 && r > 16) { const [c, e] = BITS[i % BITS.length]; bk(ctx, x, y - h, 15, 9, e); bk(ctx, x, y - h, 9, 15, e); bk(ctx, x, y - h, 9, 9, c); } else { const s = 1 + round(hash(i, 5, f.n) * (r > 22 ? 3 : 1.6)), c = i % 5 === 0 ? ICY : SNOW; blob(ctx, x, y - h, s, c); if (s > 1) { const o = i % 2 ? 1 : -1; blob(ctx, x + o * s * 2.6, y - h + s * 1.6, s - 1, c); if (s > 2) bk(ctx, x, y - h, s * 3, 3, c[1]); } }
  }
}
function puddle(ctx, f) {
  const k = min(1, f.t / 14, (f.life - f.t) / 40);
  for (let j = -5; j <= 5; j++) bk(ctx, f.x + (hash(j, f.n) - 0.5) * 6, f.y + j * 3, sqrt(1 - (j / 6) ** 2) * f.r * 2.1 * k, 3, j < -3 ? '#5c86c4' : '#38599c');
  if (k > 0.5) { bk(ctx, f.x - 6, f.y - 6, 12, 3, '#cfe6fb'); bk(ctx, f.x + 9, f.y + 3, 6, 3, '#8cb8e8'); if (f.t < 60) blob(ctx, f.x + 3, f.y - 3, 1, SNOW); }
}

// ---- ICE SLIDE: a road of the moat's own ice ----
const ICE = { edge: u32('#3a3270'), rim: u32('#ffffff'), rim2: u32('#c9d9f4'), a: u32('#7fb2dc'), b: u32('#74a6d4'), lit: u32('#b4dcf4'), shine: u32('#eef8ff'), crack: u32('#5a88c0'), cut: u32('#dff2ff') };
function iceroad(ctx, f) {
  if (f.pts.length < 2) return;
  const c = cells(f, 38), len = c.len, k = min(1, (f.life - f.t) / 40);
  begin();
  for (let i = 0; i < c.x.length; i++) {
    const d = c.d[i], v = c.v[i], a = abs(v), side = v < 0 ? 1 : 2, X = c.x[i], Y = c.y[i] - 0, tip = min(1, (d + 14) / 40, (len - d + 14) / 40);
    const w = 33 * sqrt(max(0, tip)) + (hash(floor(d / 12), side, f.n) - 0.5) * 9;
    if (a > w || (k < 1 && hash(floor(X / 4), floor(Y / 3), 8) > k)) continue;
    const lane = mod(X + Y * 2, 46);
    dotAt(X, Y + 7, a > w - 3 ? ICE.edge : a > w - 8 && hash(floor(d / 6), side, 9) < 0.72 ? (v < 0 || Y % 2 ? ICE.rim : ICE.rim2) : abs(a - 6) < 1.6 && hash(floor(d / 30), side, 3) < 0.8 ? ICE.cut : lane < 3 ? ICE.shine : lane < 9 ? ICE.lit : hash(floor(X / 5), floor(Y / 4), 2) < 0.07 && (X + Y) % 3 === 0 ? ICE.crack : lane < 26 ? ICE.a : ICE.b);
  }
  end(ctx);
}
function chips(ctx, f, state) { // thrown up from under the skate
  const p = state.players[f.who], over = f.t - (f.tail ?? 14);
  if (!p || over > 6) return;
  const q = f.pts.at(-1);
  for (let i = 0; i < 16; i++) { const T = 11, u = mod(f.t + i * 3, T), k = floor((f.t + i * 3) / T), s = i % 2 ? 1 : -1, v = 1.4 + hash(i, k, 1) * 2.6; if (over > 0 && u < over) continue; blob(ctx, q[0] - f.dx * u * v * 1.5 - f.dy * s * (8 + u * v), q[1] + 22 - f.dy * u * v * 1.2 + f.dx * s * (6 + u * v * 0.7) - u * 3.4 + u * u * 0.34, u < 4 ? 2 : 1, i % 3 ? SNOW : ICY); }
}

// ---- GEYSER ----
const POOL = ['#16337c', '#2452ac', '#2f6ad0', '#3f9cf0', '#a8d4ff', '#e8f6ff'].map(c => u32(c)), SPOUT = ['#16337c', '#2f6ad0', '#3f8ce4', '#6cb0f6', '#a8d4ff', '#ffffff'].map(c => u32(c));
function well(ctx, f) { // the ground trembles, and wells up
  const t = f.t, k = min(1, t / f.rise), out = t > f.rise ? 1 - max(0, (t - f.rise - 26) / 14) : 1, R = (14 + k * 36) * out;
  if (R < 6) return;
  const ix = round(f.x / P), iy = round((f.y + 16) / P), n = Math.ceil(R / P) + 1;
  begin();
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const x = i * P, y = j * P / 0.62, a = atan2(y, x), d = hypot(x, y) / (1 + (hash(floor(a * 4), f.n) - 0.5) * 0.24);
    if (d > R) continue;
    const s = mod(d + t * (t > f.rise ? 5 : 1.6), 17);
    dotAt(ix + i, iy + j, d > R - 4 ? POOL[0] : d > R - 9 ? POOL[hash(floor(a * 5), t >> 2) < 0.55 ? 5 : 4] : s < 3 ? POOL[4] : s < 7 ? POOL[3] : d < R * 0.4 ? POOL[0] : POOL[1 + ((i + j) & 1)]);
  }
  end(ctx);
  if (t >= f.rise) return;
  for (let i = 0; i < 7; i++) { const u = mod(t + i * 5, 13) / 13, a = hash(i, floor((t + i * 5) / 13), f.n) * 6.28; if (u < 0.75) blob(ctx, f.x + cos(a) * R * 0.6, f.y + 14 + sin(a) * R * 0.34 - u * 9, 1 + round(u * k * 2.4), FOAM); }
  for (let i = 0; i < 10; i++) { const u = mod(t * 1.3 + i * 4, 12), a = i * 0.63; bk(ctx, f.x + cos(a) * (R + 9), f.y + 16 + sin(a) * (R + 9) * 0.62 - abs(sin(u / 12 * PI)) * 9 * k, 6, 6, i % 2 ? '#4a94e8' : '#8cc4ff'); } // drops dancing on the ground about it
}
function column(ctx, f) {
  const t = f.t - f.rise;
  if (t < 0) return;
  const high = t < 5 ? t / 5 * 1.12 : t < 24 ? 1 + sin(t * 0.6) * 0.04 : max(0, 1 - ((t - 24) / (WELL.blow - 24)) ** 1.6), top = 196 * high, wide = 25 * min(1, 0.6 + t / 6) * (t > 24 ? max(0.35, 1 - (t - 24) / 26) : 1);
  const ix = round(f.x / P), base = round((f.y + 18) / P), n = floor(top / P);
  if (n > 1) {
    begin();
    for (let j = 0; j <= n; j++) {
      const h = j / n, w = wide * (1.25 - h * 0.55 + (h > 0.86 ? (h - 0.86) * 4.6 : 0) + (h < 0.08 ? (0.08 - h) * 6 : 0)) + (hash(floor((j - t * 5) / 4), 1, f.n) - 0.5) * 9, sway = round(sin(j * 0.09 - t * 0.5)), m = Math.ceil(w / P);
      for (let i = -m; i <= m; i++) { const a = abs(i * P) / w, s = hash(i + 40, floor((j - t * 6 + hash(i + 40, 2) * 60) / 9), f.n); dotAt(ix + i + sway, base - j, a > 0.93 ? SPOUT[0] : a > 0.8 ? (s < 0.6 ? SPOUT[5] : SPOUT[4]) : s < 0.2 ? SPOUT[5] : s < 0.42 ? SPOUT[4] : s < 0.66 ? SPOUT[3] : i < 0 ? SPOUT[2] : SPOUT[1]); }
    }
    end(ctx);
    for (let i = 0; i < 22; i++) { const a = i * 2.39996 + t * 0.05, r = wide * (0.3 + hash(i, 6, f.n) * 1.5) + hash(i, t >> 2, f.n) * 9, out = r / wide; blob(ctx, f.x + cos(a) * r, f.y + 8 - top + sin(a) * r * 0.4 + out * out * 7, 1 + round((1.9 - out) * 1.5 + hash(i, t >> 3, 7) * 0.9), FOAM); } // the crown on it, tumbling over
  }
  for (let i = 0; i < 26; i++) { const s = t - (i % 9) * 1.5, a = hash(i, 1, f.n) * 6.28, v = 1.2 + hash(i, 2, f.n) * 3, y = -150 - s * 3.5 + s * s * 0.42, g = i % 3 === 0 ? 9 : 6; if (s < 0 || y > -3) continue; bk(ctx, f.x + cos(a) * v * s, f.y + 21 + sin(a) * v * s * 0.5 + y, g, g, '#2f74d8'); bk(ctx, f.x + cos(a) * v * s, f.y + 18 + sin(a) * v * s * 0.5 + y, g, g - P, '#d8eeff'); }
  if (t < 16) for (let i = 0; i < 22; i++) { const a = i * 0.2856 + hash(i, 8, f.n) * 0.3, r = 24 + ease(t / 16) * (44 + hash(i, 9, f.n) * 34), s = 1 + round(hash(i, 10, f.n) * (t < 9 ? 2.4 : 1)); blob(ctx, f.x + cos(a) * r, f.y + 18 + sin(a) * r * 0.52 - sin(t / 16 * PI) * (6 + hash(i, 11, f.n) * 16), s, FOAM); }
}

// ---- BOTTLED QUIET ----
const LOUD = ['#ff9c70', '#ffd86a', '#ff6a8c', '#8ea4f0', '#7ce0cc', '#cdb8e8'];
const JARS = ['..OOOO../..OCCO../..OOOO../.OGGGGO./OGLGGGDO/OGLGGGDO/OGGGGGDO/OGGGGDDO/.ODDDDO./..OOOO..', { O: '#2a1a3c', C: '#c88a5c', G: 'rgba(150,130,190,0.72)', L: '#e8dcf8', D: 'rgba(98,78,140,0.8)' }];
const NOTES = ['.OOO/.OAO/.O.O/OO.O/AO.A', '..OO/..OA/..O./.OO./.OA.', 'OOOO/O..O/O..O/A..A'];
/** On Hush: your noise, trying to get away from you and going grey before it is an arm's length off. */
function bubble(ctx, f, p, by) {
  const t = f.t, R = 46 * ease(min(1, f.t / 14));
  hoop(ctx, p.x, by + 4, R, ['#e8dcf8', '#cdb8e8'], floor(t / 14), { gap: 0.5, w: 6, h: 3 });
  for (let k = 0; k < 3; k++) {
    const u = mod(t * 0.013 + k / 3, 1), a = -PI * (0.12 + 0.38 * k) - mod(floor(t * 0.013 + k / 3) * 0.21, 0.3), r = 24 + u * (R - 22), rows = NOTES[k % 3].split('/'), col = u < 0.35 ? LOUD[k % 6] : u < 0.65 ? '#b09cc8' : '#6e6088';
    if (u > 0.9) continue;
    rows.forEach((row, y) => [...row].forEach((q, x) => { if (q !== '.') bk(ctx, p.x + cos(a) * r + x * 3 - 6, by + sin(a) * r * 0.8 + y * 3 - 8, 3, 3, q === 'O' ? col : '#4c3a66'); }));
  }
}
/** Anywhere else: all there is of you is a thin line here and there, running round where you are. */
const EDGE = [[-9, -29], [0, -31], [9, -29], [13, -20], [13, -10], [15, 0], [15, 9], [9, 18], [8, 27], [0, 22], [-8, 27], [-9, 18], [-15, 9], [-15, 0], [-13, -10], [-13, -20]];
function outline(ctx, f, p, by) { for (let i = 0; i < 16; i++) { const s = mod(i * 5 - (f.t >> 2), 16); if (s < 7) bk(ctx, p.x + EDGE[i][0], by + EDGE[i][1], s < 2 ? 6 : 3, 3, s < 2 ? '#ffffff' : s < 5 ? '#cdb8e8' : '#8a7ca4'); } }
const ASK = ['.OOO.', 'O...O', '...OO', '..O..', '.....', '..O..'];
/** What was after you: it has lost you, and wonders. */
function lost(ctx, f) {
  for (const [x, y, since] of Object.values(f.lost ?? {})) {
    const u = f.t - since; if (u > 150 && u % 200 > 60) continue;
    const up = min(1, u / 8) * 16 + (u % 40 < 20 ? 0 : 3);
    for (const [dx, dy, c] of [[3, 0, '#2a1a3c'], [-3, 0, '#2a1a3c'], [0, 3, '#2a1a3c'], [0, -3, '#2a1a3c'], [0, 0, '#fff0a8']]) ASK.forEach((row, j) => [...row].forEach((q, i) => { if (q === 'O') bk(ctx, x - 6 + i * 3 + dx, y - up - 18 + j * 3 + dy, 3, 3, c); }));
  }
  if (f.t < 90) hoop(ctx, f.ox, f.oy + 20, 20 + f.t * 0.12, ['#cdb8e8', '#8a7ca4'], floor(f.t / 9), { gap: 0.25 + f.t / 140, w: 6, h: 3 }); // where it last had you
}
function jar(ctx, f, p, by) { // in your hand, emptying
  const late = f.t > JAR.lasts - JAR.late, x = p.x + 21 + (late && f.t % 4 < 2 ? 3 : 0), y = by + 21, left = Math.ceil((1 - f.t / JAR.lasts) * 6);
  put(ctx, spr('jar', ...JARS), x, y);
  for (let i = 0; i < left; i++) bk(ctx, x - 6, y - 6 - i * 3, 12, 3, i === left - 1 ? '#f4e8ff' : i % 2 ? '#b89ae0' : '#a888d4');
}
/** It wears off: the line round you comes apart and drifts up. */
function wornoff(ctx, f) { const u = f.t / f.life; for (let i = 0; i < 16; i++) if (hash(i, 3, f.n) > u) bk(ctx, f.x + EDGE[i][0] * (1 + u * 0.5), f.y + EDGE[i][1] - u * (14 + hash(i, 4) * 22), 3, 3, u < 0.4 ? '#cdb8e8' : '#8a7ca4'); }
// ---- BELL DROP ----
const BRONZE = { O: '#2a1418', W: '#ffedb8', A: '#ecb860', B: '#c98c3e', C: '#95602c', D: '#5e3820', T: '#63ab94' };
const BELLS = '..........OOO........../.........OABCO........./.........OAOCO........./.........OAOCO........./.........OABCO........./......OOOOBBBOOOO....../.....OWABBBBBBBCCO...../....OWAABBBBBBBBCCO..../...OWAAABBBBBBBBBCCO.../...OWAABBBBBBBBBBCCO.../...OWAABBBBBBBTBBCCO.../...OWAABBBBBBTTBBCCO.../...OAABBBBBBBTBBBCCO.../...ODDDDDDDDDDDDDDDO.../..OWAABBBBBBBBBBBBCCO../..OWAABBTBBBBBBBBBCCO../..OWAABBTTBBBBBBBBCCO../..OWAABBBTBBBBBBBBCCO../..OAABBBBBBBBBBBBBCCO../.ODDDDDDDDDDDDDDDDDDDO./.OWAABBBBBBBBBBBBBBCCO./OWAAABBBBBBBBBBBBBBBCCO/OAAABBBBBBBBBBBBBBBCCDO/ODDDDDDDDDDDDDDDDDDDDDO/.OOOOOOOOOOOOOOOOOOOOO.';
const HOT = [['#ffd98a', '#fff0c8'], ['#ffc85c', '#fff0a8'], ['#ffb040', '#ffe08a'], ['#ff8c50', '#ff6a8c'], ['#ffffff', '#ffe08a']];
/** Six pixels to a letter, the middle of its foot at (x, y), and the rope it hangs from, going up out of sight. */
function theBell(ctx, x, y, taut = 1) {
  const c = spr('bell', BELLS, BRONZE), X = sn(x) - X0 - 69, Y = sn(y) - Y0 - 150;
  for (let i = 0; i < 46; i++) if (hash(i, 7, 5) > i / 40 - 0.35) bk(ctx, x - 3 + (taut ? 0 : sin(i * 0.3) * 6), y - 150 - i * 6, 6, 6, i % 3 ? '#c9ac74' : '#8f7548');
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, X, Y, c.width * 2, c.height * 2);
}
function bellShadow(ctx, f) { const u = min(1, f.t / BELL.fall), w = 30 + floor(u * 8) * 15; ctx.globalAlpha = 0.25 + u * 0.25; for (const [k, y] of [[0.7, 12], [1, 18], [1, 24], [0.7, 30]]) bk(ctx, f.x - w * k / 2, f.y + y, w * k, 6, '#140a1c'); ctx.globalAlpha = 1; }
function bell(ctx, f) {
  if (f.t < BELL.fall) { const u = f.t / BELL.fall; if (u > 0.3) theBell(ctx, f.x, f.y + 30 - (1 - u * u) * 560); return; }
  const j = f.wob > 0 ? (f.wob % 4 < 2 ? 6 : -6) : f.in.length && f.t % 50 < 8 ? (f.t % 4 < 2 ? 3 : -3) : 0; // (somebody in there is knocking)
  theBell(ctx, f.x + j, f.y + 30, 0);
  for (let i = 1; i < f.rung; i++) { const [a, b] = [[-30, -54], [21, -88], [-12, -108]][i - 1] ?? [0, 0]; for (const [u, v] of [[0, 0], [3, 6], [-3, 12], [3, 18]]) bk(ctx, f.x + j + a + u, f.y + 30 + b + v, 6, 6, '#2a1418'); } // it cracks a little more every time
}
const bellup = (ctx, f) => theBell(ctx, f.x, f.y + 30 - f.t * f.t * 0.45);
function shards(ctx, f) { for (let i = 0; i < 18; i++) { const s = f.t, an = i * 0.35 + f.n, d = s * (2.4 + hash(i, 1, f.n) * 4.4), h = s * (5 + hash(i, 2, f.n) * 3) - s * s * 0.27, w = i % 3 ? 12 : 18, y = f.y - 20 + sin(an) * d * 0.6 - max(0, h); if (s > 32 && s % 4 < 2) continue; bk(ctx, f.x + cos(an) * d - 3, y - 3, w + 6, w, '#2a1418'); bk(ctx, f.x + cos(an) * d, y, w, w - 6, ['#ecb860', '#c98c3e', '#95602c', '#ffedb8'][i % 4]); } }
function ring(ctx, f) {
  const r = f.r ?? 0, u = f.t / f.life, cols = HOT[min(4, f.k)];
  if (r < 6) return;
  hoop(ctx, f.x, f.y + 8, r, cols, f.n, { w: 12 + f.k * 2, h: 6 + f.k * 1.5, gap: 0.06 + max(0, u - 0.6) * 2 });
  hoop(ctx, f.x, f.y + 8, r - 16, [cols[1]], f.n + 1, { w: 9, h: 6, gap: 0.35 + u * 0.5 });
  if (f.great) for (const [d, g] of [[30, 0.2], [48, 0.45], [70, 0.6]]) if (r > d + 10) hoop(ctx, f.x, f.y + 8, r - d, [LOUD[floor(d / 6) % 6], '#ffd86a'], f.n + d, { w: 15, h: 9, gap: g + u * 0.4 });
}
// ---- PUPPET STRINGS: the town's gold thread ----
/** A line of it: a dark side, gold, and a shine running along. sag: how far it hangs. */
function thread(ctx, ax, ay, bx, by, sag, t, w = 3) {
  const n = max(2, Math.ceil(hypot(bx - ax, by - ay) / P)), at = i => { const u = i / n; return [ax + (bx - ax) * u, ay + (by - ay) * u + sin(u * PI) * sag]; };
  ctx.fillStyle = '#5c3a28'; for (let i = 0; i <= n; i++) { const [x, y] = at(i); ctx.fillRect(sn(x) - X0, sn(y) - Y0 + P, w, w); }
  for (let i = 0; i <= n; i++) { const [x, y] = at(i), s = mod(i - t * 2, 34); ctx.fillStyle = s < 3 ? '#fff0a8' : s < 6 ? '#ffd85c' : s > 20 ? '#d8942c' : '#ffc83c'; ctx.fillRect(sn(x) - X0, sn(y) - Y0, w, w); }
}
function needle(ctx, x, y, dx, dy) { const d = hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; path(ctx, x - ux * 27, y - uy * 27 + P, x + ux * 6, y + uy * 6 + P, 6, '#5c3a28'); path(ctx, x - ux * 27, y - uy * 27, x, y, 6, '#ffc83c'); path(ctx, x - ux * 18, y - uy * 18, x + ux * 9, y + uy * 9, 3, '#fff0a8'); bk(ctx, x - ux * 24, y - uy * 24, 3, 3, '#5c3a28'); }
const CROSS = [[-6, -6], [-3, -3], [0, 0], [3, 3], [6, 6], [6, -6], [3, -3], [-3, 3], [-6, 6]];
const stitch = (ctx, x, y) => { for (const [i, j] of CROSS) bk(ctx, x + i, y + j + P, 3, 3, '#5c3a28'); for (const [i, j] of CROSS) bk(ctx, x + i, y + j, 3, 3, '#ffc83c'); };
const knot = (ctx, x, y, t) => { for (let i = 0; i < 16; i++) { const a = i * 0.393, s = mod(i - (t >> 1), 8); bk(ctx, x + cos(a) * 21, y + sin(a) * 8 + P, 3, 3, '#5c3a28'); bk(ctx, x + cos(a) * 21, y + sin(a) * 8, 3, 3, s < 2 ? '#fff0a8' : '#ffc83c'); } };
/** The cross over your head, its four strings to your hands and feet, and the two it hangs from itself, going up out of sight. */
function strings(ctx, f, state) {
  const p = state.players[f.who];
  if (!p) return;
  const t = f.t, up = f.up ?? 0, run = f.run ?? 0, by = p.y - (p.floatY ?? 0) - (p.lift ?? 0), lean = max(-20, min(20, (f.vx ?? 0) * 4)), cx = p.x + lean, top = by - 84 - (1 - up) * (1 - up) * 190 + sin(t * 0.17) * 2, beat = sin(t * 0.48) * run, tip = Math.round(beat * 2.4) * P;
  const back = hypot(f.vx ?? 0, f.vy ?? 0);
  if (run > 0.4 && back > 0.4) for (let i = 0; i < 7; i++) { // gold dashes, left behind
    const ux = f.vx / back, uy = f.vy / back, s = mod(t * 5 + i * 23, 78), o = ((i * 5) % 7 - 3) * 7; if (s > 62 * run) continue;
    const x = p.x - ux * (20 + s) - uy * o, y = by + 6 - uy * (20 + s) + ux * o * 0.8, l = 12 - s / 8;
    path(ctx, x, y, x - ux * l, y - uy * l, 3, s < 26 ? '#fff0a8' : s < 48 ? '#ffc83c' : '#d8942c');
  }
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) if (hash(i, s, 5) > i / 46 - 0.2) bk(ctx, cx + s * 6 + lean * 0.012 * i, top - 12 - i * P, 3, 3, mod(i + t * 2, 30) < 4 ? '#fff0a8' : i > 26 ? '#d8942c' : '#ffc83c');
  if (up > 0.7) for (const [ox, oy, hx, hy, k] of [[-27, -1, -13, 0, 1], [27, 1, 13, 0, -1], [-11, 0, -6, 21, -1], [11, 0, 6, 21, 1]]) thread(ctx, cx + ox, top + oy * tip, p.x + hx + beat * k * 2, by + hy + beat * k * 3, 0, t + ox);
  path(ctx, cx - 30, top - tip + P, cx + 30, top + tip + P, 9, '#4c3048'); path(ctx, cx - 30, top - tip, cx + 30, top + tip, 6, '#8a5a48'); path(ctx, cx - 27, top - tip - P, cx + 27, top + tip - P, 3, '#c08a60');
  path(ctx, cx, top - 12, cx, top + 9, 6, '#4c3048'); path(ctx, cx, top - 12, cx, top + 6, 3, '#b07858'); bk(ctx, cx - 3, top - 3, 6, 6, '#ffc83c'); bk(ctx, cx - 3, top - 3, 3, 3, '#fff0a8');
}
function snap(ctx, f) { // the ends curl up and fall
  const u = f.t / f.life, [ax, ay, bx, by] = f.x2 !== undefined ? [f.x, f.y, f.x2, f.y2] : [f.px, f.py, f.x, f.y];
  for (let s = 0; s < 6; s++) {
    if (u > 0.6 && hash(s, 3, f.n) < (u - 0.6) * 2.5) continue;
    const m = (s + 0.5) / 6, x = ax + (bx - ax) * m + (hash(s, 1, f.n) - 0.5) * 50 * u, y = ay + (by - ay) * m + (hash(s, 2, f.n) - 0.7) * 40 * u + u * u * 60, L = 15 * (1 - u * 0.4);
    for (let i = -L; i < L; i += P) { const c = sin(i * 0.2 + s + u * 6) * 9 * (0.3 + u); bk(ctx, x + i, y + c + P, 3, 3, '#5c3a28'); bk(ctx, x + i, y + c, 3, 3, i % 9 < 3 ? '#fff0a8' : '#ffc83c'); }
  }
}
function stun(ctx, f) { // seeing things: crumbs going round its head
  const c = f.doll ? ['#ffc83c', '#5c3a28'] : f.on === 'Coldcourt' ? ['#dfeafb', '#3a3270'] : ['#d8eeff', '#1c4494'];
  if (f.life - f.t < 12 && f.t % 4 < 2) return;
  for (let i = 0; i < 4; i++) { const a = f.t * 0.17 + i * 1.571, x = f.x + cos(a) * 24, y = f.y - 34 + sin(a) * 8; bk(ctx, x, y, 9, 9, c[1]); bk(ctx, x, y, i % 2 ? 3 : 6, i % 2 ? 3 : 6, c[0]); }
}

// ---- DOLL DOUBLE: you, run up out of cloth ----
const FLUFF = ['#ffffff', '#f4ead8', '#d8c4a4', '#7a5a48'];
function rag(outfit, face, frame) { // your own picture, in felt, with a seam, a button and gold stitches
  const key = `rag${outfit}${face}${frame}`, had = kept.get(key);
  if (had) return had;
  const S = 72, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = false;
  drawCrewMember(x, outfit, S / 2, S / 2, 60, face, false, frame);
  const d = x.getImageData(0, 0, S, S).data, at = (i, j) => ((j * 3 + 1) * S + i * 3 + 1) * 4, on = (i, j) => i >= 0 && j >= 0 && i < 24 && j < 24 && d[at(i, j) + 3] > 60;
  let any = false;
  x.clearRect(0, 0, S, S);
  for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) {
    if (!on(i, j)) continue;
    any = true;
    const q = at(i, j), edge = !on(i - 1, j) || !on(i + 1, j) || !on(i, j - 1) || !on(i, j + 1), weave = (i + j) % 2 ? 1 : 0.9;
    x.fillStyle = edge ? '#4a2c34' : `rgb(${[214, 176, 138].map((w, n) => { const v = d[q + n] * weave; return round(v * 0.66 + w * 0.34 * (0.35 + v / 255 * 0.75)); })})`;
    x.fillRect(i * 3, j * 3, 3, 3);
  }
  if (!any) return c;
  for (let j = 4; j < 21; j++) if (on(12, j) && on(11, j) && on(13, j)) { x.fillStyle = '#6a3e34'; x.fillRect(36, j * 3, 3, 3); if (j % 3 === 0) { x.fillStyle = '#ffc83c'; x.fillRect(33, j * 3, 9, 3); } }
  for (let i = 5; i < 19; i++) if (i % 2 && on(i, 13)) { x.fillStyle = '#ffc83c'; x.fillRect(i * 3, 39, 3, 3); }
  const b = face === 'right' ? 36 : 24; // the button, where an eye would be
  x.fillStyle = '#4a2c34'; x.fillRect(b, 15, 12, 18); x.fillRect(b - 3, 18, 18, 12); x.fillStyle = '#c23a48'; x.fillRect(b, 18, 12, 12); x.fillStyle = '#ff9c8c'; x.fillRect(b, 18, 9, 3); x.fillStyle = '#4a2c34'; x.fillRect(b + 3, 21, 3, 3); x.fillRect(b + 6, 24, 3, 3);
  kept.set(key, c);
  return c;
}
function doll(ctx, f) {
  const u = min(1, f.t / DOLL.fall), x = f.sx + (f.x - f.sx) * u, h = sin(u * PI) * 46, y = f.sy + (f.y - f.sy) * u, c = rag(f.outfit ?? 0, f.face ?? 'down', f.arm > 0 ? (f.t >> 2) % 2 : 0), X = sn(u < 1 ? x : f.x) - X0, Y = sn(u < 1 ? y : f.y) - Y0;
  ctx.fillStyle = 'rgba(30,20,40,0.34)'; ctx.fillRect(X - 18, Y + 24, 36, 6); ctx.fillRect(X - 12, Y + 21, 24, 12);
  if (u < 1) { ctx.save(); ctx.translate(X, Y - sn(h)); ctx.rotate(round(u * 4) * PI / 2); ctx.drawImage(c, -36, -36); ctx.restore(); return; }
  const lean = (f.wob > 0 ? cos(f.from ?? 0) * f.wob * 1.7 * abs(sin(f.wob)) : 0) + sin(f.t * 0.09) * 3 + (f.arm > 0 ? sin(f.t * 0.9) * 9 : 0), sag = f.hp < 3 ? 6 : 3;
  for (let j = 0; j < 24; j++) ctx.drawImage(c, 0, j * P, 72, P, X - 36 + round(lean * max(0, (20 - j) / 20) ** 1.4 / P) * P, Y - 36 + j * P + (j < 10 ? sag : 0), 72, P); // nothing holds it up inside: it leans, a row at a time
  for (let i = 0; i < 8; i++) bk(ctx, f.x + 15 + sin(i * 0.8 + f.t * 0.12) * i * 0.8 + sin(f.t * 0.16) * i, f.y + 6 + i * 3, 3, 3, i === 7 ? '#7a4a1c' : '#ffc83c'); // the loose thread
  if (f.hp < 6) for (let i = 0; i < 7 - f.hp; i++) blob(ctx, f.x - 9 + hash(i, 1, f.n) * 18, f.y - 3 + hash(i, 2, f.n) * 18, 1, FLUFF); // coming apart
  if (f.arm > 0) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = f.t * 0.75 * s + i * 0.22 * s; bk(ctx, f.x + s * 14 + cos(a) * 27, f.y - 3 + sin(a) * 22, 6, 6, i > 3 ? '#ffffff' : i > 1 ? '#e8d4b8' : '#b89c80'); }
}
function fluff(ctx, f) {
  const t = f.t, u = t / f.life, big = !!f.big;
  if (big && t < 5) for (let i = 0; i < 20; i++) { const a = i * 2.39996, r = (8 + t * 14) * (0.4 + hash(i, 5, f.n) * 0.9); blob(ctx, f.x + cos(a) * r, f.y + sin(a) * r * 0.8, max(1, 6 - t - round(hash(i, 6, f.n) * 3)), FLUFF); }
  for (let i = 0; i < f.n0; i++) {
    if (u > 0.75 && hash(i, 3, f.n) < (u - 0.75) * 4) continue;
    const a = i * 2.39996 + f.n, d = (0.5 + hash(i, 1, f.n)) * (big ? 81 : 31) * (1 - 0.88 ** t), h = (4 + hash(i, 2, f.n) * (big ? 60 : 24)) * sin(min(1, u * 1.15) * PI), x = f.x + cos(a) * d + sin(t * 0.18 + i) * 6 * u, y = f.y + 14 * u + sin(a) * d * 0.7 - h;
    if (big && i % 9 === 4) { bk(ctx, x, y, 12, 9, '#4a2c34'); bk(ctx, x, y, 9, 12, '#4a2c34'); bk(ctx, x, y, 6, 6, i > 20 ? '#c23a48' : '#ffc83c'); } else blob(ctx, x, y, big ? 1 + round(hash(i, 4, f.n) * 2.4) : 1, FLUFF);
  }
}
function dust(ctx, f) { for (let i = 0; i < 10; i++) { const a = i * 0.63, r = 8 + ease(f.t / f.life) * 34; if (hash(i, 1, f.n) < 1 - f.t / f.life) blob(ctx, f.x + cos(a) * r, f.y + sin(a) * r * 0.45, f.t < 8 ? 2 : 1, ['#f4ead8', '#d8c4a4', '#b89c80', '#5c4a58']); } }
function swap(ctx, f) { // two threads, pulled through
  const u = ease(f.t / f.life), back = max(0, u * 1.6 - 0.6), on = min(1, u * 1.4);
  for (const s of [-1, 1]) { const [ax, ay, bx, by] = s > 0 ? [f.x, f.y, f.tx, f.ty] : [f.tx, f.ty, f.x, f.y], dx = bx - ax, dy = by - ay; thread(ctx, ax + dx * back, ay + dy * back, ax + dx * on, ay + dy * on, s * 28, f.t * 2); if (u < 0.75) needle(ctx, ax + dx * on, ay + dy * on, dx, dy); }
}

/** What stands about as you do: behind you when it is further up, in front when it is nearer. */
const behind = (f, me) => f.y < (me?.y ?? f.y + 1);
Object.assign(GROUND, {
  geyser: well, snowtrack, puddle, iceroad, dust,
  bell: bellShadow,
  doll(ctx, f, state, clock, me) { if (f.t >= DOLL.fall && behind(f, me)) doll(ctx, f); },
});
Object.assign(AIR, {
  geyser: column, snowball, snowburst, wornoff, bell, bellup, shards, ring, strings, snap, stun, fluff, swap, iceroad: chips,
  quiet(ctx, f, state) { const p = state.players[f.who]; if (!p) return; const by = p.y - (p.floatY ?? 0) - (p.lift ?? 0); (state.landed === 'Hush' ? bubble : outline)(ctx, f, p, by); jar(ctx, f, p, by); lost(ctx, f); },
  doll(ctx, f, state, clock, me) { if (f.t < DOLL.fall || !behind(f, me)) doll(ctx, f); },
});
