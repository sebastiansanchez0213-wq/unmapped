// How the Works (sim/works.js) looks: riveted blue steel, fat pipes, glowing coolant and one great reactor, in the
// same big square pixels as the city above; and the cutscenes, the warnings and the arrow that points the way.

import { stormBoss } from './bosses3d.js';
import { toYou } from './model3d.js';
import { rounded } from './solid.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as K from '../sim/works.js';
import { SKYLINE } from '../sim/aero.js';
import * as V from './vesperart.js';

const P = 4;
const snap = v => Math.round(v / P) * P;
const fill = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(snap(x), snap(y), snap(w), snap(h)); };
const lot = (a, b) => { const h = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const disc = (ctx, x, y, rx, ry, c) => { for (let v = -ry; v < ry; v += P) { const half = rx * Math.sqrt(Math.max(0, 1 - ((v + P / 2) / ry) ** 2)); if (half >= P) fill(ctx, x - half, y + v, half * 2, P, c); } };
/** A pixel blob like the cloud people: a lumpy ellipse in fine square cells, shaded light to dark from the top left, speckled, with a dark outline. T = four tones, ol = outline, lump = how ragged (0 for smooth). */
const pix = (ctx, cx, cy, rx, ry, T, ol, lump = 0.11, seed = 0) => {
  const C = P / 2, x0 = snap(cx), y0 = snap(cy), sd = seed + rx * 0.37 + ry * 0.11;
  const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + sd) * 43758.5453; return v - Math.floor(v); };
  const inside = (i, j) => { const nx = i / rx, ny = j / ry, an = Math.atan2(ny, nx), l = 1 + lump * Math.sin(3 * an + sd) + lump * 0.7 * Math.sin(7 * an + sd * 2) + (lump ? (hs(Math.round(i / (2 * C)), Math.round(j / (2 * C))) - 0.5) * lump * 0.9 : 0); return nx * nx + ny * ny <= l * l; };
  for (let j = -Math.ceil(ry * 1.3 / C) * C; j <= ry * 1.3; j += C) for (let i = -Math.ceil(rx * 1.3 / C) * C; i <= rx * 1.3; i += C) {
    if (!inside(i, j)) continue;
    const edge = !inside(i + C, j) || !inside(i - C, j) || !inside(i, j + C) || !inside(i, j - C);
    if (edge && ol) { fill(ctx, x0 + i, y0 + j, C, C, ol); continue; }
    const nx = i / rx, ny = j / ry, d = (nx + 0.25) ** 2 + (ny + 0.3) ** 2, r = hs(i / C, j / C);
    let k = ny > 0.45 && d > 0.8 ? 3 : d < 0.25 ? 0 : d < 0.8 ? 1 : 2;
    if (lump > 0.05) k = Math.max(0, Math.min(3, k + (r < 0.16 ? 1 : r > 0.88 ? -1 : 0)));
    fill(ctx, x0 + i, y0 + j, C, C, T[k]);
  }
};/** The twister: a grid of big square pixels (26 wide), in the style of a classic pixel tornado: a flat wide top, bands of light and dark going down, narrowing to a tail that kicks to the right, with dust on the ground. Four pictures that shift the bands, so it churns. */
const TWISTERS = new Map();
const TWIST_PAL = ['#e9edf6', '#c3cfe8', '#8fa2c8', '#6376a6', '#475890']; // pale, light, mid, dark, darkest
const TWIST_W = 26, TWIST_H = 26, TWIST_TIP = 16;
function twisterSprite(cell, fr) {
  const key = cell + ':' + fr; if (TWISTERS.has(key)) return TWISTERS.get(key);
  const cv = document.createElement('canvas'); cv.width = TWIST_W * cell; cv.height = (TWIST_H + 1) * cell; const c = cv.getContext('2d'), body = new Set(); let rec = true;
  const px = (i, j, k) => { c.fillStyle = TWIST_PAL[k]; c.fillRect(i * cell, (j + 1) * cell, cell, cell); if (rec) body.add(i + ',' + j); };
  const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + fr * 9.7) * 43758.5453; return v - Math.floor(v); };
  for (let j = 0; j < 23; j++) {
    const u = j / 22, left = Math.round(2 + u * 11.5 + Math.sin(u * 5 + fr * 0.8) * 0.8), right = Math.round(23 - u * 6.5 + Math.sin(u * 4 + fr) * 0.6 + (u > 0.75 ? (u - 0.75) * 10 : 0));
    const bias = (j * 7 + fr * 3) % 5; // this row's mood: 0 dark ... 4 pale
    for (let i = left; i <= right; i++) {
      const nx = (i - left) / Math.max(1, right - left); // 0 at the left edge, 1 at the right
      let k = nx < 0.28 ? 3 : nx < 0.42 ? 2 : nx < 0.68 ? 1 : nx < 0.85 ? 2 : 3; // dark sides, pale middle
      k += bias < 1 ? 1 : bias > 3 ? -1 : 0;
      if (bias === 2 && nx > 0.4 && nx < 0.6) k = 0;
      if (hs(i, j) < 0.1) k += hs(j, i) < 0.5 ? 1 : -1;
      k = Math.max(0, Math.min(4, k));
      if (i === left || i === right || j === 0) k = Math.max(k, 3) + (j === 0 && i > left && i < right && nx > 0.3 && nx < 0.7 ? -1 : 0); // a darker edge all round
      if (j === 0 && nx > 0.3 && nx < 0.7) k = 1;
      px(i, j, Math.max(0, Math.min(4, k)));
    }
  }
  for (const [i, j, k] of [[13 + (fr % 2), 23, 3], [14 + (fr % 2), 23, 2], [15, 24, 3]]) px(i, j, k); // the tail's end, kicking out
  rec = false; // a dark grey outline all the way round the twister (not round the dust)
  for (let j = -1; j <= 24; j++) for (let i = -1; i <= TWIST_W; i++) if (!body.has(i + ',' + j) && (body.has((i + 1) + ',' + j) || body.has((i - 1) + ',' + j) || body.has(i + ',' + (j + 1)) || body.has(i + ',' + (j - 1)))) { c.fillStyle = '#3a3e48'; c.fillRect(i * cell, (j + 1) * cell, cell, cell); }
  const dust = [[[1, 25, 3], [2, 25, 3], [8, 25, 3], [9, 25, 3], [10, 25, 3], [20, 25, 3], [21, 25, 3], [22, 25, 3]], [[0, 25, 3], [1, 25, 3], [9, 25, 3], [10, 25, 3], [11, 25, 3], [21, 25, 3], [22, 25, 3], [23, 25, 3]], [[2, 25, 3], [3, 25, 3], [7, 25, 3], [8, 25, 3], [9, 25, 3], [19, 25, 3], [20, 25, 3], [21, 25, 3]], [[1, 25, 3], [2, 25, 3], [8, 25, 3], [9, 25, 3], [10, 25, 3], [22, 25, 3], [23, 25, 3], [24, 25, 3]]][fr % 4];
  for (const [i, j, k] of dust) px(i, j, k);
  for (const [i, j] of [[18 + fr % 3, 21 - fr % 2], [21 - fr % 2, 19 + fr % 3], [11 - fr % 3, 24 - fr % 2]]) px(i, j, 3); // flying bits
  TWISTERS.set(key, cv); return cv;
}/** The wind chime and its glass bubble, as grids of big square pixels with a dark grey outline. */
const CHIMES = new Map();
function chimeSprite(cell, fr) { // a plain tubular wind chime: a hook, a ring on top, four tubes, a cord down the middle to a round sail with a spiral on it
  const key = 'c' + cell + ':' + fr; if (CHIMES.has(key)) return CHIMES.get(key);
  const W = 21, H = 24, cv = document.createElement('canvas'); cv.width = W * cell; cv.height = H * cell; const c = cv.getContext('2d'), body = new Set();
  const COL = { w: '#f2f6fc', l: '#cfdcf0', m: '#97abd0', d: '#6a82b4', r: '#8e949f' };
  const px = (i, j, k) => { c.fillStyle = COL[k]; c.fillRect((i + 1) * cell, (j + 1) * cell, cell, cell); body.add((i + 1) + ',' + (j + 1)); };
  for (const [i, j] of [[9, 0], [10, 0], [11, 0], [11, 1], [9, 1], [10, 2]]) px(i, j, 'r'); // the hook
  px(9, 3, 'r');
  for (let i = 0; i < 19; i++) { px(i, 3 + (i > 0 && i < 18 ? 0 : 1), 'l'); px(i, 4, i % 3 === 0 ? 'm' : 'd'); } // the ring the tubes hang from


  const disc = [[2, 0], [3, 0], [4, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [2, 6], [3, 6], [4, 6]];
  const spiral = new Set(['3,3', '4,3', '4,4', '3,5', '2,5', '1,4', '1,3', '2,2', '3,2', '4,2', '5,3']);

  c.fillStyle = '#3a3e48';
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!body.has(i + ',' + j) && (body.has((i + 1) + ',' + j) || body.has((i - 1) + ',' + j) || body.has(i + ',' + (j + 1)) || body.has(i + ',' + (j - 1)))) c.fillRect(i * cell, j * cell, cell, cell);
  [14, 18, 16, 12].forEach((len, n) => { // four thin tubes of different lengths, pale with a darker blue edge, swinging a cell either way
    const L = [2, 6, 12, 16][n] + [0, 1, 0, -1][fr] * (n % 2 ? 1 : -1), put = (i, j, k) => { c.fillStyle = COL[k]; c.fillRect((i + 1) * cell, (j + 1) * cell, cell, cell); };
    for (let j = 5; j < 5 + len; j++) { put(L, j, j === 7 || j === 10 ? 'm' : 'w'); put(L + 1, j, j === 7 || j === 10 ? 'd' : 'm'); }
    put(L, 4 + len, 'm'); put(L + 1, 4 + len, 'd');
  });
  CHIMES.set(key, cv); return cv;
}
function bubbleSprite(cell, left, flash) { // the glass: baby blue and see-through, a lighter rim, a shine, and cracks for each hit it has taken (3 left = whole)
  const key = 'b' + cell + ':' + left + flash; if (CHIMES.has(key)) return CHIMES.get(key);
  const D = 45, cv = document.createElement('canvas'); cv.width = D * cell; cv.height = D * cell; const c = cv.getContext('2d'), mid = (D - 1) / 2;
  const put = (i, j, col) => { c.fillStyle = col; c.fillRect(i * cell, j * cell, cell, cell); };
  for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
    const d = Math.hypot(i - mid, j - mid); if (d > D / 2) continue;
    if (d > D / 2 - 1.1) put(i, j, flash ? '#ffffff' : '#5a98d8'); // the edge, a deeper baby blue
    else if (d > D / 2 - 2.2) put(i, j, flash ? 'rgba(255,255,255,0.7)' : 'rgba(214,238,255,0.5)'); // the lighter rim just inside
    else put(i, j, flash ? 'rgba(255,255,255,0.55)' : (i + j > D + 6 ? 'rgba(150,200,248,0.3)' : 'rgba(196,228,255,0.2)'));
  }
  for (let k = 0; k < 26; k++) { const an = 0.4 + k * 0.045, r = D / 2 - 2.6; put(Math.round(mid + Math.cos(an) * r), Math.round(mid + Math.sin(an) * r), 'rgba(255,190,225,0.5)'); put(Math.round(mid + Math.cos(an + 2.6) * r), Math.round(mid + Math.sin(an + 2.6) * r), 'rgba(190,255,215,0.45)'); } // soap-bubble colours: pink and green at the rim
  for (const [i, j] of [[8, 13], [9, 11], [10, 10], [11, 9], [13, 8], [8, 14], [14, 7], [10, 9]]) put(i, j, 'rgba(255,255,255,0.95)'); // the shine, up on the left
  const crack = (pts, dk) => { for (const [i, j] of pts) { put(i + 1, j + 1, 'rgba(60,110,180,0.7)'); } for (const [i, j] of pts) put(i, j, '#ffffff'); };
  const A = [[36, 10], [35, 11], [34, 11], [34, 12], [33, 13], [32, 13], [32, 14], [31, 15], [30, 15], [30, 16], [29, 17]];
  const B = [[8, 36], [9, 35], [9, 34], [10, 33], [11, 33], [11, 32], [12, 31], [13, 31], [13, 30]];
  if (left <= 2) crack(A); if (left <= 1) crack(B);
  CHIMES.set(key, cv); return cv;
}
const pring = (ctx, x, y, r, c) => { for (let a = 0; a < Math.PI * 2; a += Math.max(0.1, P / r)) fill(ctx, x + Math.cos(a) * r - 2, y + Math.sin(a) * r * 0.9 - 2, P, P, c); }; // a ring of square pixels
const onScreen = (x, y, m = 500) => x > -m && x < W + m && y > -m && y < H + m;

// ---- the cloud people of the story: puffs, painted once ----
const LOOKS = {
  nimbus: { tints: ['#ffffff', '#e4f0ff', '#bcd4f4', '#7898d0'], size: 1.15, hat: '#ffc030' },
  vesper: { tints: ['#d8a0ff', '#a050e8', '#6a2ca8', '#34145c'], size: 1.35, scarf: '#7cff40' },
  stiller: { tints: ['#b8c0d8', '#8890b0', '#606888', '#3c4260'], size: 1, lantern: '#ffc040' },
  wisp: { tints: ['#ffffff', '#f0fbff', '#d0ecff', '#90c0e8'], size: 0.6 },
  bulwark: { tints: ['#9cb0d0', '#687ca8', '#465884', '#28345c'], size: 2.1, lantern: '#ff5040' },
  squall: { tints: ['#ffffff', '#f0f6ff', '#d6e4f6', '#a8bcd8'], size: 1.75, scarf: '#c8ecff' },
  haze: { tints: ['#b4b8c4', '#868a98', '#5c606e', '#383b48'], size: 1.9, lantern: '#e8ecf8' },
  cirra: { tints: ['#eaf6ff', '#bfe0ff', '#8cc4f4', '#5a96d0'], size: 1.6, hat: '#eaf6ff' },
  volta: { tints: ['#fff8c8', '#ffe058', '#e8a818', '#905808'], size: 1.55, scarf: '#40e8ff' },
  crown: { tints: ['#d8a0ff', '#a050e8', '#6a2ca8', '#34145c'], size: 2.6, hat: '#7cff40', scarf: '#7cff40' },
  grunt: { tints: ['#b8c0d8', '#8890b0', '#606888', '#3c4260'], size: 0.65 },
  puff: { tints: ['#c8d0e4', '#98a0c0', '#6c7498', '#444a6c'], size: 0.65 },
  spitter: { tints: ['#c0e8e0', '#80c0b8', '#509090', '#285860'], size: 0.8 },
  zapper: { tints: ['#e8e0b0', '#b8b078', '#807850', '#504828'], size: 0.75, scarf: '#ffe040' },
  brute: { tints: ['#98a0b8', '#686e8c', '#484c68', '#2a2c44'], size: 1.55, lantern: '#ff8040' },
};
const made = new Map();
function person(kind) {
  let c = made.get(kind);
  if (c) return c;
  const L = LOOKS[kind], s = 0.62 * L.size, gw = Math.ceil(42 * s) + 6, gh = Math.ceil(39.5 * s) + 4;
  c = Object.assign(document.createElement('canvas'), { width: gw, height: gh });
  const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const puffs = [[-7, 12, 6, 5], [7, 11, 6, 6], [1, 6, 7, 6], [-2, 13, 10, 7], [9, 16, 5, 4], [-10, 17, 4, 4], [0, 21, 8, 6], [-6, 24, 5, 4], [6, 23, 5, 5], [1, 28, 5, 4], [-2, 33, 3.5, 3], [2, 37, 2.4, 2],
    [-14, 23, 2.6, 2.4], [15, 20, 3, 2.6], [-4, 3, 4, 3], [6, 4, 3, 2.6], [-4, 18, 5, 4], [5, 11, 5, 4]];
  const inside = (i, j) => { const x = (i - gw / 2) / s, y = (j - 3) / s; for (let n = puffs.length - 1; n >= 0; n--) { const [px, py, a, b] = puffs[n]; if (((x - px) / a) ** 2 + ((y - py) / b) ** 2 <= 1) return n; } return -1; };
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const n = inside(i, j);
    if (n < 0) { if (inside(i + 1, j) >= 0 || inside(i - 1, j) >= 0 || inside(i, j + 1) >= 0 || inside(i, j - 1) >= 0) R(i, j, 1, 1, '#101c40'); continue; }
    const [px, py, a, b] = puffs[n], nx = ((i - gw / 2) / s - px) / a, ny = ((j - 3) / s - py) / b, d = nx * nx + (ny + 0.3) ** 2;
    R(i, j, 1, 1, L.tints[ny > 0.5 && d > 0.85 ? 3 : d < 0.3 ? 0 : d < 0.85 ? 1 : 2]);
  }
  const mid = gw >> 1;
  if (L.hat) { R(mid - 6, 2, 12, 4, L.hat); R(mid - 8, 5, 16, 2, '#c88010'); R(mid - 2, 1, 4, 2, '#fff0a0'); }
  if (L.scarf) { const y = Math.round(3 + 15 * s); R(mid - 8, y, 16, 3, L.scarf); R(mid + 5, y + 3, 3, 8, L.scarf); R(mid - 8, y + 2, 16, 1, '#a02040'); }
  if (L.lantern) { const y = Math.round(3 + 18 * s); R(mid + 10, y - 4, 1, 4, '#101c40'); R(mid + 8, y, 5, 6, '#101c40'); R(mid + 9, y + 1, 3, 4, L.lantern); }
  c = rounded(c);
  made.set(kind, c);
  return c;
}
function drawPerson(ctx, kind, x, y, clock, k = 0, shadow = true) {
  const c = person(kind.replace(/\d+$/, '')), lift = P * (3 + Math.round(Math.sin(clock * 0.06 + k)));
  if (shadow) fill(ctx, x - c.width, y - 2 * P, c.width * 2, 3 * P, 'rgba(0,8,30,0.35)');
  ctx.drawImage(c, snap(x) - (c.width >> 1) * P, snap(y) - lift - c.height * P, c.width * P, c.height * P);
}

/** A boss of the storm, seen from whichever side you are on. It stands where drawPerson would put it. */
function drawStorm(ctx, b, x, y, clock, shadow) {
  const kind = K.BOSSES[b.id].look, flat = person(kind), lift = P * (3 + Math.round(Math.sin(clock * 0.06 + 1)));
  const c = stormBoss(kind, LOOKS[kind], toYou(`storm${b.n}`, x, y));
  if (shadow) fill(ctx, x - flat.width, y - 2 * P, flat.width * 2, 3 * P, 'rgba(0,8,30,0.35)');
  ctx.drawImage(c, snap(x) - (c.width >> 1) * P, snap(y) - lift - (c.height - 7) * P, c.width * P, c.height * P);
}

/** The floor, walls, water and pipes, under everyone. */
/** A lump of storm cloud, made of squares: a dark underside, a body, a lit top. */
function puff(ctx, x, y, r, dark, mid, light) {
  const q = 8, sx = Math.round(x / q) * q, sy = Math.round(y / q) * q;
  for (const [dx, dy, rr, c] of [[0, 0.22, 1, dark], [-0.55, 0.1, 0.62, mid], [0.55, 0.14, 0.58, mid], [0, -0.12, 0.82, mid], [-0.2, -0.42, 0.38, light], [0.34, -0.3, 0.26, light]]) {
    const R = r * rr;
    for (let v = -R * 0.62; v < R * 0.62; v += q) {
      const half = Math.round(R * Math.sqrt(1 - (v / (R * 0.62)) ** 2) / q) * q;
      fill(ctx, sx + Math.round(dx * r / q) * q - half, sy + Math.round((dy * r + v) / q) * q, half * 2, q, c);
    }
  }
}
/** The storm ring: a floor of hard cloud alone in a black sky, walled with thunderheads, the crowd looking over them. */
function paintRing(ctx, w, cx, cy, clock) {
  const X = K.RING.x - Math.round(cx), Y = K.RING.y - Math.round(cy), flash = clock % 190 < 5 || (clock % 190 > 11 && clock % 190 < 14);
  ['#0b0a1e', '#121030', '#1b1542', '#261b52', '#322262'].forEach((c, i) => fill(ctx, 0, i * H / 5 - 8, W + P, H / 5 + 16, c));
  if (flash) fill(ctx, 0, 0, W + P, H + P, 'rgba(190,170,255,0.25)');
  for (let k = 0; k < 90; k++) fill(ctx, (k * 173 + Math.floor(clock / 3) * (1 + k % 3)) % (W + 40) - 20, (k * 97 + clock * (6 + k % 4)) % (H + 40) - 20, 3, 14, 'rgba(150,170,255,0.25)'); // rain going past
  if (flash) for (const [x0, dir] of [[90, 1], [W - 110, -1]]) { let x = x0; for (let y = 0; y < 320; y += 16) { x += dir * (((y * 7 + Math.floor(clock / 190) * 13) % 48) - 18); fill(ctx, x, y, 10, 18, '#f4f0ff'); } }
  // the back wall of thunderheads, with faces over it
  for (let k = 0; k < 13; k++) puff(ctx, X - 570 + k * 95, Y - 250 + Math.sin(k * 2.1) * 18, 82, '#161235', '#2c2560', '#463c8a');
  for (let k = 0; k < 10; k++) {
    const x = X - 430 + k * 96 + Math.sin(k * 5) * 14, y = Y - 208 + Math.abs(Math.sin(clock * 0.07 + k * 1.3)) * -10;
    puff(ctx, x, y - 26, 30, '#5a5890', '#8c8cc0', '#c0c0e8');
    for (const e of [-10, 6]) fill(ctx, x + e, y - 30, 6, 6, '#14102c');
    fill(ctx, x - 6, y - 16, 12, 6 + (Math.floor(clock / 8 + k) % 3) * 2, '#14102c'); // shouting
  }
  // the floor
  for (let v = -200; v <= 290; v += 10) {
    const edge = 462 - Math.max(0, Math.abs(v - 45) - 190) * 1.4 + ((v * 7919) % 23);
    fill(ctx, X - edge - 14, Y + v, (edge + 14) * 2, 10, '#4a4488');
    fill(ctx, X - edge, Y + v, edge * 2, 10, v < 280 ? '#6c68ac' : '#3c3674');
  }
  for (let r = 0; r < 8; r++) for (let k = 0; k < 14; k++) fill(ctx, X - 434 + k * 62 + (r % 2) * 30, Y - 170 + r * 54, 54, 46, (k + r) % 3 ? '#7a76ba' : '#726eb2');
  // the mark in the middle, turning
  for (let k = 0; k < 64; k++) {
    const a = k / 64 * Math.PI * 2 + clock * 0.004, lit = (k + Math.floor(clock / 6)) % 8 < 2;
    fill(ctx, X + Math.cos(a) * 270 - 6, Y + 50 + Math.sin(a) * 135 - 6, 12, 12, lit ? '#e8d8ff' : '#9c90dc');
    if (k % 2) fill(ctx, X + Math.cos(-a * 1.6) * 130 - 4, Y + 50 + Math.sin(-a * 1.6) * 65 - 4, 8, 8, '#a8a0e0');
  }
  // the walls at the sides and the front, rolling
  for (const side of [-1, 1]) for (let k = 0; k < 6; k++) puff(ctx, X + side * (505 + Math.sin(clock * 0.03 + k * 2) * 8), Y - 130 + k * 84, 62, '#161235', '#332b6c', '#544a9c');
  for (let k = 0; k < 12; k++) puff(ctx, X - 500 + k * 92, Y + 322 + Math.sin(clock * 0.04 + k * 1.7) * 6, 56, '#120e2c', '#2a2358', '#453b86');
}
/** Being dragged off: arms of fog reach in from the edges, wrap you up and close over the screen, then blow away. */
function paintDrag(g, w, me, clock) {
  const ctx = g.ctx, [end, mid] = K.DRAG_FRAMES, t = w.drag.t, a = t < mid ? t / mid : 1 - (t - mid) / (end - mid);
  if (t < mid) for (let arm = 0; arm < 7; arm++) {
    const from = arm / 7 * Math.PI * 2 + 0.4, reach = Math.min(1, t / (mid * 0.6));
    for (let i = 0; i < 16 * reach; i++) {
      const u = i / 16, d = 620 * (1 - u) + 24, bend = from + u * 2.2 + Math.sin(clock * 0.2 + arm) * 0.15;
      puff(ctx, W / 2 + Math.cos(bend) * d, H / 2 + Math.sin(bend) * d * 0.7, 46 - u * 30, '#161235', '#3a3274', '#6a5cb8');
    }
  }
  ctx.fillStyle = `rgba(16,10,40,${Math.min(1, a * 1.25)})`;
  ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 90; k++) {
    const d = (1 - a) * 640 + (k * 53) % 420, turn = k * 2.4 + clock * 0.09;
    if (a > 0.15) puff(ctx, W / 2 + Math.cos(turn) * d, H / 2 + Math.sin(turn) * d * 0.7, 20 + a * 44 * ((k % 5) / 5 + 0.4), '#120e2c', '#2a2358', '#4a4090');
  }
  if (a > 0.55) {
    g.text(w.drag.who, W / 2 - w.drag.who.length * 12, H / 2 - 56, 4, '#ffffff');
    g.text('DRAGS YOU INTO THE STORM RING', W / 2 - 29 * 9, H / 2 + 4, 3, '#c0a8ff');
  }
}
export function paintWorks(ctx, ws, cx, cy, clock) {
  const w = K.grow(ws), smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (cy + H / 2 < K.RING.y + 1500) { paintRing(ctx, w, cx, cy, clock); paintMarks(ctx, ws, cx, cy, clock); ctx.imageSmoothingEnabled = smooth; return; }
  fill(ctx, 0, 0, W + P, H + P, '#0a1830');
  // the dark between the tunnels: great pipes running off into the deep
  for (let k = Math.floor(cy / 520); k <= Math.floor((cy + H) / 520) + 1; k++) { const y = k * 520 - cy; fill(ctx, 0, y, W, 44, '#142c50'); fill(ctx, 0, y + 8, W, 8, '#24487c'); for (let x = -(cx % 240); x < W; x += 240) fill(ctx, x, y - 4, 20, 52, '#1c3864'); }
  const px = snap(cx), py = snap(cy);
  const rects = K.FLOORS.map(([x0, y0, x1, y1]) => [x0 - px, y0 - py, x1 - x0, y1 - y0]).filter(([x, y, rw, rh]) => x < W + 80 && y < H + 180 && x + rw > -80 && y + rh > -80);
  // walls first, all of them, so that where rooms and tunnels meet the floor runs through
  for (const [x, y, rw, rh] of rects) {
    fill(ctx, x - 20, y - 132, rw + 40, rh + 152, '#24406c');
    fill(ctx, x - 20, y - 132, rw + 40, 12, '#6c98d0');
    for (let u = -((px + 40) % 96); u < rw; u += 96) if (u > -20) fill(ctx, x + u, y - 120, 8, 120, '#1a3058');
    fill(ctx, x - 8, y - 100, rw + 16, 24, '#3c78b0'); fill(ctx, x - 8, y - 96, rw + 16, 8, '#8cd0f0'); // a pipe along the wall
    fill(ctx, x - 8, y - 56, rw + 16, 16, '#b86830'); fill(ctx, x - 8, y - 52, rw + 16, 4, '#f0a860');
    fill(ctx, x - 20, y + rh, rw + 40, 20, '#10203c');
  }
  for (const [x, y, rw, rh] of rects) {
    fill(ctx, x, y, rw, rh, '#345c88');
    const ox = Math.floor((Math.max(x, -80) + px) / 80) * 80 - px, oy = Math.floor((Math.max(y, -80) + py) / 80) * 80 - py;
    for (let v = oy; v < Math.min(y + rh, H); v += 80) for (let u = ox; u < Math.min(x + rw, W); u += 80) {
      const l = Math.max(u, x), t = Math.max(v, y), r = Math.min(u + 80, x + rw), b = Math.min(v + 80, y + rh);
      if (r - l < 8 || b - t < 8) continue;
      fill(ctx, l, t, r - l, 4, '#4878a8'); fill(ctx, l, t, 4, b - t, '#4070a0'); fill(ctx, l, b - 4, r - l, 4, '#28486c');
      if (u >= x && v >= y && u + 16 < x + rw && v + 16 < y + rh) fill(ctx, u + 8, v + 8, 8, 8, '#78a8d0');
      const n = lot((u + px) / 80, (v + py) / 80);
      if (n < 0.05 && u >= x && u + 72 < x + rw && v >= y && v + 72 < y + rh) for (let s = 16; s < 64; s += 12) fill(ctx, u + 12, v + s, 56, 4, '#10243c');
    }
  }
  // coolant running along the foot of every wall
  for (const [x, y, rw, rh] of rects) {
    const hot = false, c = hot ? '#c86848' : '#20b8e8', light = hot ? '#ffb080' : '#b0f8ff';
    if (rw > rh * 1.4) { fill(ctx, x + 8, y + rh - 36, rw - 16, 28, c); for (let u = -((px - clock * 3) % 140); u < rw - 40; u += 140) if (u > 8) fill(ctx, x + u, y + rh - 28, 32, 4, light); }
    else if (rh > rw * 1.4) { fill(ctx, x + rw - 36, y + 8, 28, rh - 16, c); for (let v = -((py - clock * 3) % 140); v < rh - 40; v += 140) if (v > 8) fill(ctx, x + rw - 28, y + v, 4, 32, light); }
  }
  // the reactor's bed: rings of light round the Heart
  const R = K.REACTOR, rx = R.x - px, ry = R.y - py, glow = w.power / 100;
  if (onScreen(rx, ry, 700)) {
    disc(ctx, rx, ry + 80, R.rx + 90, R.ry + 70, '#1c3458');
    disc(ctx, rx, ry + 80, R.rx + 50, R.ry + 40, `rgba(90,240,255,${0.15 + glow * 0.3})`);
    disc(ctx, rx, ry + 80, R.rx + 10, R.ry + 6, '#14284a');
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) for (let k = 0; k < 12; k++) if ((k + Math.floor(clock / 4)) % 4 < 2) fill(ctx, rx + dx * (R.rx + 110 + k * 40) - 8, ry + 80 + dy * (R.ry + 90 + k * 30) - 8, 16, 16, glow > 0.4 ? '#80f8ff' : '#ff7060');
  }
  paintMarks(ctx, ws, cx, cy, clock);
  ctx.imageSmoothingEnabled = smooth;
}

/** Each boss's own ground: the thunderhead's storm floor, Squall's wind, Haze's fog, Cirra's ice and Volta's live wires. */
const THEMES = { west: 'wind', plaza: 'fog', north: 'ice', south: 'wire' };
function paintArenas(ctx, cx, cy, clock) {
  const px = snap(cx), py = snap(cy);
  for (const [name, kind] of Object.entries(THEMES)) {
    const [bx0, by0, bx1, by1] = K.ARENAS[name].box, x0 = Math.max(0, bx0 - px), y0 = Math.max(0, by0 - py), x1 = Math.min(W, bx1 - px), y1 = Math.min(H, by1 - py);
    if (x1 <= x0 || y1 <= y0) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    const T = clock * 0.06, ox = bx0 - px, oy = by0 - py, w = bx1 - bx0, h = by1 - by0;
    if (kind === 'storm') { // a dark floor of storm cloud, breathing, with cracks of light that come and go
      fill(ctx, x0, y0, x1 - x0, y1 - y0, 'rgba(18,16,48,0.62)');
      for (let k = 0; k < 26; k++) { const x = ox + ((k * 211 + clock * 0.4 * (1 + k % 3)) % w), y = oy + (k * 137) % h; fill(ctx, x - 44, y - 12, 88, 24, 'rgba(70,70,120,0.35)'); fill(ctx, x - 24, y - 24, 48, 16, 'rgba(90,90,140,0.3)'); }
      const f = Math.floor(clock / 40);
      for (let s = 0; s < 3; s++) { let x = ox + ((f * 389 + s * 331) % w), y = oy; if ((clock + s * 17) % 120 < 14) while (y < oy + h) { fill(ctx, x, y, 8, 20, '#fff8b0'); x += (((y * 7 + s * 13 + f) % 5) - 2) * 8; y += 20; } }
    } else if (kind === 'wind') { // streaks of wind rushing across, and the odd whirl
      fill(ctx, x0, y0, x1 - x0, y1 - y0, 'rgba(120,200,200,0.16)');
      for (let k = 0; k < 40; k++) { const x = ox + ((k * 173 - clock * (5 + k % 5) * 1.2) % w + w) % w, y = oy + (k * 61) % h; fill(ctx, x, y, 90 + (k % 4) * 40, 4, k % 3 ? 'rgba(235,255,255,0.45)' : 'rgba(150,230,230,0.5)'); }
      for (let k = 0; k < 4; k++) { const x = ox + ((k * 311 + clock * 2) % w), y = oy + 120 + k * (h - 200) / 4; for (let a = 0; a < 12; a++) fill(ctx, x + Math.cos(a * 0.9 + T * 3) * (10 + a * 3), y + Math.sin(a * 0.9 + T * 3) * (6 + a * 2), 8, 8, 'rgba(240,255,255,0.6)'); }
    } else if (kind === 'fog') { // thick fog drifting through, thinner and thicker
      for (let k = 0; k < 22; k++) { const x = ox + ((k * 257 + clock * (0.5 + k % 3 * 0.3)) % (w + 400)) - 200, y = oy + (k * 149) % h, s = 110 + (k % 4) * 40; fill(ctx, x - s, y - s / 4, s * 2, s / 2, 'rgba(235,235,245,0.11)'); fill(ctx, x - s / 2, y - s / 2.4, s, s / 1.2, 'rgba(245,245,255,0.08)'); }
    } else if (kind === 'ice') { // a frozen floor of pale plates, with snow coming down
      fill(ctx, x0, y0, x1 - x0, y1 - y0, 'rgba(150,215,245,0.35)');
      for (let k = 0; k < 18; k++) { const x = ox + (k * 97) % w, y = oy + (k * 61 + k * k * 7) % h; fill(ctx, x, y, 120, 4, 'rgba(235,252,255,0.7)'); fill(ctx, x + 40, y - 40, 4, 80, 'rgba(235,252,255,0.55)'); }
      for (let k = 0; k < 60; k++) fill(ctx, ox + (k * 83 + Math.sin(T + k) * 20 + w * 4) % w, oy + (k * 47 + clock * (1 + k % 3)) % h, 6, 6, 'rgba(255,255,255,0.8)');
    } else { // wire: a grid of live cable, and sparks running along it
      fill(ctx, x0, y0, x1 - x0, y1 - y0, 'rgba(40,30,0,0.35)');
      for (let gx = 0; gx < w; gx += 120) fill(ctx, ox + gx, y0, 4, y1 - y0, 'rgba(255,220,60,0.4)');
      for (let gy = 0; gy < h; gy += 120) fill(ctx, x0, oy + gy, x1 - x0, 4, 'rgba(255,220,60,0.4)');
      for (let k = 0; k < 14; k++) { const along = (clock * (4 + k % 4) + k * 150) % (w + h), onRow = k % 2; if (onRow) fill(ctx, ox + along % w, oy + (k * 120) % h, 20, 8, '#fffbd0'); else fill(ctx, ox + (k * 120) % w, oy + along % h, 8, 20, '#fffbd0'); }
    }
    ctx.restore();
  }
}
/** Frost on the floor, and the red rings and lines where a blow is about to land. */
export function paintMarks(ctx, ws, cx, cy, clock) {
  paintArenas(ctx, cx, cy, clock);
  const w = K.grow(ws), px = snap(cx), py = snap(cy);
  for (const f of w.patches) {
    const x = f.x - px, y = f.y - py;
    if (!onScreen(x, y, 250)) continue;
    if (f.poison) { V.poisonPool(ctx, x, y, f.r, f.t, clock); continue; } // (Vesper's: vesperart.js)
    const r = f.r * Math.min(1, (f.t + 40) / 40);
    disc(ctx, x, y, r, r / 1.5, f.poison ? 'rgba(140,50,210,0.55)' : 'rgba(150,230,255,0.55)');
    for (let k = 0; k < 14; k++) fill(ctx, x + Math.cos(k * 2.4) * r * (0.2 + (k % 5) * 0.16) - 4, y + Math.sin(k * 2.4) * r * 0.5 - 4, 8, 8, (k + Math.floor(clock / 10)) % 4 ? (f.poison ? '#c070ff' : '#e8ffff') : (f.poison ? '#7cff40' : '#60c8f0'));
  }
  if (w.whirl) { // the whirlpool of wind: arms of dark and pale squares turning round the middle of the ring
    const x = w.whirl.x - px, y = w.whirl.y - py;
    for (let arm = 0; arm < 4; arm++) for (let k = 0; k < 28; k++) {
      const a = clock * 0.05 + arm * 1.571 + k * 0.17, r = 40 + k * 22;
      fill(ctx, x + Math.cos(a) * r - 8, y + Math.sin(a) * r * 0.66 - 8, 16 - k * 0.3, 16 - k * 0.3, k % 3 ? 'rgba(70,96,140,0.55)' : 'rgba(210,226,248,0.7)');
    }
    disc(ctx, x, y, 34, 22, 'rgba(30,50,90,0.6)');
  }
  for (const q of w.winds ?? []) { // lanes of wind, white streaks racing along them
    const x = q.x - px, y = q.y - py;
    if (!onScreen(x, y, 1300)) continue;
    for (let v = -q.w; v <= q.w; v += 36) for (let u = -q.len; u < q.len; u += 120) {
      const o = q.t < 0 ? 0 : (u + clock * 18 + v * 3) % 120, bx = x + q.dx * (u + o) - q.dy * v, by = y + q.dy * (u + o) + q.dx * v;
      if (onScreen(bx, by, 60)) fill(ctx, bx - 14, by - 4, 28, 8, q.t < 0 ? 'rgba(230,240,255,0.25)' : (v % 72 ? '#6c86b0' : '#a8c0e0'));
    }
  }
  if (w.gust) { const x = w.gust.x - px, y = w.gust.y - py; for (let r = 40; r <= 160; r += 40) for (let k = 0; k < 10; k++) { const a = clock * 0.2 * (w.gust.pull ? -1 : 1) + k * 0.628 + r * 0.02; fill(ctx, x + Math.cos(a) * r - 6, y + Math.sin(a) * r * 0.6 - 6, 12, 12, r % 80 ? '#4c6a98' : '#9ab4d8'); } }
  for (const m of w.marks) {
    const x = m.x - px, y = m.y - py, k = Math.max(0, Math.min(1, m.t / 55)), edge = clock % 12 < 6 ? '#ff4050' : '#ffc0c0';
    if (m.c === 'v') { // Vesper's own: rune circles and beams of violet light (vesperart.js)
      if (m.line) V.beam(ctx, x, y, m.dx, m.dy, m.len, m.w, m.t, clock, (bx, by) => onScreen(bx, by, 100));
      else if (onScreen(x, y, 250)) V.runeBlast(ctx, x, y, m.r, m.t, clock);
      continue;
    }
    if (m.line) {
      for (let u = -m.len; u < m.len; u += 20) {
        const bx = x + m.dx * u, by = y + m.dy * u;
        if (!onScreen(bx, by, 100)) continue;
        if (m.t >= 55) { fill(ctx, bx - 24, by - 24, 48, 48, '#fff8a0'); fill(ctx, bx - 8 + Math.sin(u + clock) * 24, by - 8 + Math.cos(u * 2 + clock) * 24, 16, 16, '#ffffff'); continue; }
        for (const s of [-1, 1]) fill(ctx, bx - m.dy * s * m.w - 4, by + m.dx * s * m.w - 4, 8, 8, edge);
        for (let v = -m.w * k; v < m.w * k; v += 16) fill(ctx, bx - m.dy * v - 8, by + m.dx * v - 8, 16, 16, 'rgba(255,60,70,0.16)');
      }
      continue;
    }
    if (!onScreen(x, y, 250)) continue;
    disc(ctx, x, y, m.r, m.r / 1.5, m.t >= 55 ? 'rgba(255,240,220,0.9)' : 'rgba(255,50,60,0.28)');
    if (m.t < 55) disc(ctx, x, y, m.r * k, m.r * k / 1.5, 'rgba(255,60,70,0.45)');
    for (let a = 0; a < 6.28; a += 0.14) fill(ctx, x + Math.cos(a) * m.r - 4, y + Math.sin(a) * m.r / 1.5 - 4, 8, 8, edge);
  }
}
function reactor(ctx, w, x, y, clock) {
  const glow = w.power / 100, hot = glow < 0.4, core = hot ? '#ff6050' : '#50f0ff', pale = hot ? '#ffd0b0' : '#e8ffff';
  fill(ctx, x - 250, y - 90, 500, 130, '#3c6090'); fill(ctx, x - 250, y - 90, 500, 12, '#a0c8f0'); fill(ctx, x - 230, y - 20, 460, 40, '#28446c');
  for (let k = -2; k <= 2; k++) fill(ctx, x + k * 100 - 12, y - 60, 24, 24, (k + Math.floor(clock / 8) + 9) % 3 ? core : pale);
  disc(ctx, x, y - 260, 190, 200, '#24406c'); disc(ctx, x, y - 260, 170, 180, '#10305c');
  const beat = Math.sin(clock * (hot ? 0.25 : 0.08)) * 12;
  disc(ctx, x, y - 260, 120 + beat, 128 + beat, core); disc(ctx, x, y - 260, 70 + beat, 76 + beat, pale);
  for (let k = 0; k < 14; k++) { const a = clock * 0.05 * (k % 2 ? 1 : -1) + k * 1.7, r = 90 + (k % 4) * 24; fill(ctx, x + Math.cos(a) * r, y - 260 + Math.sin(a) * r * 0.9, 8, 8, '#ffffff'); }
  disc(ctx, x - 74, y - 344, 26, 40, 'rgba(255,255,255,0.55)');
  for (const s of [-1, 1]) { fill(ctx, x + s * 190 - 14, y - 430, 28, 350, '#5888c0'); fill(ctx, x + s * 190 - 14, y - 430, 8, 350, '#b0d8ff'); fill(ctx, x + s * 190 - 26, y - 446, 52, 24, '#e8f4ff'); }
}

function generator(ctx, g, w, i, x, y) {
  // y is the machine's foot: a tall silver casing with a great fan in its face, a lamp on top and a cable to the floor
  const [x0, , x1] = K.GENERATORS[i].box, bw = x1 - x0, on = !w.off[i], clock = w.clock, mid = x + bw / 2, top = y - 300;
  fill(ctx, x - 8, top - 8, bw + 16, 312, '#0c1c38');
  fill(ctx, x, top, bw, 300, '#a8c4e8'); fill(ctx, x, top, bw, 24, '#f4fbff'); fill(ctx, x, y - 44, bw, 44, '#5878a8');
  for (let u = 24; u < bw - 16; u += 48) fill(ctx, x + u, y - 28, 24, 8, '#203458');
  disc(ctx, mid, top + 148, 104, 104, '#203458'); disc(ctx, mid, top + 148, 88, 88, on ? '#10406c' : '#1c2030');
  for (let a = 0; a < 3; a++) for (let k = 3; k < 20; k++) { const t = (on ? clock * 0.12 : 0.6) + a * 2.094 + k * 0.05; fill(ctx, mid + Math.cos(t) * k * P - 8, top + 148 + Math.sin(t) * k * P - 8, 16, 16, on ? '#90f8ff' : '#7080a0'); }
  disc(ctx, mid, top + 148, 20, 20, '#f4fbff');
  for (const s of [-1, 1]) { const u = mid + s * (bw / 2 - 40); fill(ctx, u - 24, top + 48, 48, 180, '#44648c'); for (let k = 0; k < 7; k++) fill(ctx, u - 16, top + 60 + k * 24, 32, 12, on && (k + Math.floor(clock / 6)) % 7 ? '#60f080' : '#182840'); }
  disc(ctx, mid, top - 28, 36, 28, '#0c1c38'); disc(ctx, mid, top - 32, 28, 22, on ? '#50ff80' : clock % 30 < 15 ? '#ff4050' : '#801828');
  g.label(`${K.GENERATORS[i].name} GENERATOR`, mid, top - 72, 1, '#e8f4ff');
}
function ladder(ctx, g, x, y) {
  disc(ctx, x, y - 2, 56, 24, '#0c1830');
  for (const s of [-28, 20]) fill(ctx, x + s, y - 240, 8, 240, '#e8c860');
  for (let k = 0; k < 12; k++) fill(ctx, x - 24, y - 232 + k * 20, 48, 8, '#ffe890');
  g.label('UP TO THE CITY', x, y + 34, 1, '#ffe890');
}

const adder = (ctx, out, cx, cy) => (id, wx, wy, draw, m = 600) => { const x = wx - cx, y = wy - cy; if (onScreen(x, y, m)) out.push({ id, y: wy, draw: () => { const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; draw(x, y); ctx.imageSmoothingEnabled = was; } }); };
const SHOT = { mob: '#c0c8e0', bulwark: '#80b0ff', bulwark2: '#80b0ff', squall: '#ffffff', squall2: '#ffffff', haze: '#a0a4b0', haze2: '#a0a4b0', cirra: '#a8d8ff', cirra2: '#a8d8ff', volta: '#ffe040', vesper: '#b050ff' };
function mist(ctx, x, y, t) { for (let k = 0; k < 12; k++) disc(ctx, x + Math.cos(k * 2.3) * t * (1 + k % 3), y - 50 + Math.sin(k * 1.7) * t * (1 + k % 2), Math.max(4, 22 - t * 0.4), Math.max(4, 18 - t * 0.3), 'rgba(170,180,210,0.7)'); }

/** Who is standing about or fighting, wherever it is: in the Works or up in the city. */
export function standingFight(g, ws, cx, cy, clock) {
  const w = K.grow(ws), ctx = g.ctx, out = [], add = adder(ctx, out, cx, cy);
  const staged = w.scene && K.SCENES[w.scene.id][w.scene.i].actors;
  if (K.nimbusHome(w) && !w.bosses.length) add('dummy', ...K.DUMMY, (x, y) => { // a straw target on a post, with a painted ring; it jolts when hit
    const fl = w.dummy?.flash ?? 0, jx = fl ? (fl % 2 ? 3 : -3) : 0, S = 3, rect = (a, b, wd, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + jx + a * S), Math.round(y + b * S), wd * S, h * S); };
    rect(-1, -20, 2, 20, '#5a3a20'); rect(-9, 0, 18, 3, '#3a2814'); rect(-1, -20, 1, 20, '#7a5230'); // the post and its foot
    for (let r = 12; r >= 3; r -= 3) { const c = fl ? '#ffffff' : ['#d8c07a', '#b03030', '#e8dca0', '#b03030'][(12 - r) / 3]; rect(-r, -34 - r, r * 2, r * 2, '#2a1a0c'); rect(-r + 1, -34 - r + 1, r * 2 - 2, r * 2 - 2, c); } // the rings, square like everything else
    rect(-1, -35, 2, 2, '#2a1a0c'); g.label('TRY YOUR CLOUD ON ME', x, y + 20, 1, '#ffe890');
  });
  if (K.nimbusHome(w)) add('nimbus', ...K.NIMBUS, (x, y) => { drawPerson(ctx, 'nimbus', x, y, clock); g.label('NIMBUS', x, y + 20, 1, '#ffe890'); });
  if (staged) staged.forEach(([name, x0, y0, x1 = x0, y1 = y0], i) => {
    const u = Math.min(1, w.scene.t / 120), x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
    add(`actor${i}`, x, y, (sx, sy) => drawPerson(ctx, name, sx, sy, clock, name.length + i));
  });
  for (const [i, c] of (w.chimes ?? []).entries()) add(`chime${i}`, c.x, c.y, (x, y) => { // a wind chime, in a glass bubble until it has taken three hits
    const cell = 5, up = y - 40, spr = chimeSprite(8, Math.floor(clock / 14 + i) % 4);
    ctx.drawImage(spr, snap(x - spr.width / 2), snap(up - spr.height / 2 + (c.bub > 0 ? 0 : Math.round(Math.sin(clock * 0.1) * 2) * P)));
    if (c.bub > 0) {
      const bs = bubbleSprite(cell, c.bub, c.flash > 0 ? 1 : 0);
      const hit = c.flash > 0, bob = Math.round(Math.sin(clock * 0.05 + i) * 2) * 2, top = up - bs.height / 2 + bob; // a soap bubble: it stays round and breathes, the skin rippling slowly, and it shudders harder when hit
      for (let r = 0; r < bs.height / cell; r++) {
        const v = r / (bs.height / cell), k = hit ? 2.8 : 1, sl = Math.round((Math.sin(clock * 0.06 + v * 3.2 + i * 2) * 1.6 + Math.sin(clock * 0.04 - v * 5) * 1) * k), sw = 1 + (Math.sin(clock * 0.05 + v * 4 + i) * 0.03 + Math.sin(clock * 0.08 + i) * 0.015) * k, dw = Math.round(bs.width * sw);
        ctx.drawImage(bs, 0, r * cell, bs.width, cell, snap(x - dw / 2 + sl), top + r * cell, dw, cell);
      }
      g.label(c.bub === 1 ? 'ONE MORE' : 'HIT THE BUBBLE', x, up + bs.height / 2 + 8, 1, '#ffffff');
    } else {
      for (let k = 0; k < 3; k++) { const ph = (clock * 0.05 + k * 0.33) % 1; pring(ctx, x, up, 60 + ph * 50, 'rgba(255,240,160,' + (1 - ph).toFixed(2) + ')'); }
      g.label('RING IT', x, up + 100, 1, '#ffe890');
    }
  });
  for (const [i, q] of (w.twisters ?? []).entries()) add(`twister${i}`, q.x, q.y + 20, (x, y) => { // a grey twister: four little pictures playing in turn
    const form = Math.min(1, q.t / 40), R = q.r, cell = P * Math.max(2, Math.round(R / 50)), spr = twisterSprite(cell, Math.floor(clock / 5 + i) % 4), dh = spr.height * form;
    pix(ctx, x, y, R * 1.0, R * 0.45, q.t < 40 ? ['rgba(255,90,100,0.22)', 'rgba(255,90,100,0.22)', 'rgba(255,90,100,0.22)', 'rgba(255,90,100,0.22)'] : ['rgba(40,44,56,0.14)', 'rgba(40,44,56,0.14)', 'rgba(40,44,56,0.14)', 'rgba(40,44,56,0.14)'], null);
    ctx.drawImage(spr, snap(x - TWIST_TIP * cell), snap(y + cell - dh), spr.width, dh);
    for (let k = 0; k < 6; k++) { const a = clock * (0.2 + (k % 3) * 0.05) + k * 1.0, hh = (k * 37 + clock * 2) % 15, ww = R * (0.4 + hh / 14 * 0.8); fill(ctx, snap(x + Math.cos(a) * ww), snap(y - hh * R * 0.2 * form + Math.sin(a) * 8), P, P, k % 2 ? '#6c7490' : '#8a7a62'); }
    if (q.big) g.label('BIG TWISTER', x, y + 16, 1, '#ffffff');
  });
  for (const m of w.mobs) add(`mob${m.id}`, m.x, m.y, (x, y) => {
    if (m.t < 0) return mist(ctx, x, y, -m.t * 0.6);
    if (m.dash?.wait > 0) for (let k = 1; k < 10; k++) fill(ctx, x + m.dash.vx * 24 * k / 10 - 4, y - 30 + m.dash.vy * 24 * k / 10 - 4, 8, 8, '#ff4050');
    ctx.globalAlpha = m.hurt % 4 > 1 ? 0.35 : 1;
    drawPerson(ctx, m.k, x, y, m.hold > 0 ? 0 : clock, m.id);
    ctx.globalAlpha = 1;
    if (m.hp < m.max) { const top = y - person(m.k).height * P - 30; /* just over its head */ fill(ctx, x - 32, top, 64, 8, '#101828'); fill(ctx, x - 32, top, 64 * Math.max(0, m.hp / m.max), 8, '#ff5060'); }
  });
  for (const b of w.bosses) add(`boss${b.n}`, b.x, b.y, (x, y) => {
    if (b.dash?.wait > 0) for (let k = 1; k < 16; k++) fill(ctx, x + b.dash.vx * 34 * k / 16 - 8, y + b.dash.vy * 34 * k / 16 - 8, 16, 16, clock % 10 < 5 ? '#ff4050' : '#ffc0c0');
    ctx.globalAlpha = b.fade > 0 ? 0.08 : b.fake ? 0.5 + Math.sin(clock * 0.4) * 0.2 : b.hurt % 4 > 1 ? 0.35 : b.t < 0 ? 0.5 : 1;
    drawStorm(ctx, b, x + (b.dash?.wait > 0 ? (clock % 4 - 2) * 3 : 0), y, b.hold > 0 || b.open > 0 ? 0 : clock, !b.fake);
    ctx.globalAlpha = 1;
    if (b.reel > 0) { for (let k = 0; k < 4; k++) { const an = clock * 0.18 + k * 1.57; fill(ctx, x + Math.cos(an) * 80 - 8, y - 300 + Math.sin(an) * 22 - 8, 16, 16, '#ffffff'); } g.label('REELING! HIT HIM NOW', x, y + 24, 1, '#ffffff'); }
    if (b.open > 0) { for (let k = 0; k < 4; k++) { const an = clock * 0.12 + k * 1.57; fill(ctx, x + Math.cos(an) * 90 - 8, y - 300 + Math.sin(an) * 24 - 8, 16, 16, '#ffe040'); } g.label('WINDED! HIT HIM NOW', x, y + 24, 1, '#ffe890'); }
  });
  for (const [i, s] of w.shots.entries()) add(`shot${i}`, s.x, s.y + 30, (x, y) => {
    const c = SHOT[s.c] ?? '#c080ff', r = s.c === 'mob' ? 16 : 22, cy0 = y - 30, ang = Math.atan2(s.vy, s.vx), ca = Math.cos(ang), sa = Math.sin(ang);
    const along = (d, e, w, col) => fill(ctx, x + ca * d - sa * e - w / 2, cy0 + sa * d + ca * e - w / 2, w, w, col); // a square d ahead and e to the side
    if (s.c === 'squall') { // a white pinwheel of wind, spinning
      for (let k = 0; k < 4; k++) for (let d = 4; d < 26; d += 4) { const a = clock * 0.3 + k * 1.571 + d * 0.07; fill(ctx, x + Math.cos(a) * d - 4, cy0 + Math.sin(a) * d - 4, 8, 8, d < 14 ? '#ffffff' : '#c8dcf4'); }
      fill(ctx, x - 6, cy0 - 6, 12, 12, '#ffffff');
    } else if (s.c === 'haze') { // a grey puff of fog, ragged and breathing
      for (let k = 0; k < 9; k++) { const a = k * 2.4 + clock * 0.05; fill(ctx, x + Math.cos(a) * (10 + (k % 3) * 5) - 6, cy0 + Math.sin(a * 1.3) * (8 + (k % 2) * 6) - 6, 12, 12, k % 3 ? '#8c909c' : '#b4b8c4'); }
      fill(ctx, x - 8, cy0 - 8, 16, 16, '#5c606c');
    } else if (s.c === 'cirra') { // an ice shard, point first
      for (let d = -20; d <= 28; d += 4) { const h = d < 4 ? (d + 20) / 5 : (28 - d) / 4; for (let e = -h; e <= h; e += 4) along(d, e, 5, Math.abs(e) < 3 ? '#f4fbff' : '#8cc4f4'); }
    } else if (s.c === 'volta') { // a jagged bolt of light
      for (let d = -28; d <= 28; d += 4) { const e = (Math.floor((d + 28) / 8) % 2 ? 7 : -7); along(d, e, 7, '#ffe040'); along(d, e, 3, '#ffffff'); }
    } else if (s.c === 'vesper') { // poison: a dark purple orb, green at the heart, dripping
      ctx.save(); ctx.translate(x, cy0); ctx.scale(1.6, 1.6); V.stormBead(ctx, 0, 0, clock, Math.atan2(s.vy, s.vx)); ctx.restore(); // the storm bead, bigger (vesperart.js)
    } else {
      disc(ctx, x, cy0, r + 4, r + 2, '#101830'); disc(ctx, x, cy0, r - 2, r - 4, c); disc(ctx, x - 4, cy0 - 4, 8, 8, '#ffffff');
    }
  });
  for (const [i, f] of w.poofs.entries()) add(`poof${i}`, f.x, f.y, (x, y) => mist(ctx, x, y, f.t));
  return out;
}

/** Everything that stands in the Works, for the y-sort. */
export function standingWorks(g, ws, cx, cy, clock) {
  const w = K.grow(ws), ctx = g.ctx, out = standingFight(g, ws, cx, cy, clock), add = adder(ctx, out, cx, cy);
  add('reactor', K.REACTOR.x, K.REACTOR.y + 100, (x, y) => reactor(ctx, w, x, y, clock), 800);
  K.GENERATORS.forEach((q, i) => {
    add(`gen${i}`, q.box[0], q.box[3], (x, y) => generator(ctx, g, { off: w.off, clock }, i, x, y));
  });
  K.LADDERS.forEach(([x, y], u) => add(`ladder${u}`, x, y - 30, (sx) => ladder(ctx, g, sx, y - cy)));
  if (K.step(w).done) add('console', K.CONSOLE[0], K.CONSOLE[1] - 30, (x, y) => {
    fill(ctx, x - 56, y - 50, 112, 60, '#e8f4ff'); fill(ctx, x - 44, y - 42, 88, 36, '#10243c'); for (let k = 0; k < 6; k++) fill(ctx, x - 36 + k * 13, y - 30 + Math.sin(clock * 0.1 + k) * 8, 8, 8, '#60f0c0');
    g.label(w.night ? 'NIGHT SHIFT' : 'CALL A NIGHT SHIFT', x, y + 30, 1, '#a0ffe0');
  });
  return out;
}
/** The hatches in the city's deck, drawn with the ground. */
export function paintHatches(ctx, g, ws, cx, cy, clock) {
  const w = K.grow(ws);
  for (const h of K.HATCHES) {
    const x = h.x - cx, y = h.y - cy;
    if (!onScreen(x, y, 120)) continue;
    disc(ctx, x, y, 84, 52, '#2c6cb0'); disc(ctx, x, y - 4, 72, 42, '#c8d8e8'); disc(ctx, x, y - 4, 52, 30, '#10243c');
    for (let k = -2; k <= 2; k++) fill(ctx, x + k * 20 - 4, y - 30, 8, 52, '#7090b8');
    if (w.step >= 1 && clock % 60 < 30) disc(ctx, x, y - 4, 16, 10, '#ffd040');
    g.label('THE WORKS', x, y + 56, 1, '#0c4890');
  }
}

/** Darkness over the city or the Works: the power failing, a cutscene's lights, climbing a ladder. */
export function shadeWorks(g, ws, me, clock) {
  if (!me || me.y > SKYLINE || me.ride) return;
  const w = K.grow(ws), step = w.scene && K.SCENES[w.scene.id][w.scene.i], ctx = g.ctx;
  const wash = c => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
  let dark = K.fighting(w) || w.scene?.id === 'blackout' ? (100 - w.power) / 100 * 0.6 : 0;
  if (w.live && w.bosses.some(b => K.BOSSES[b.id].dark)) dark = Math.max(dark, 0.45); // the long night
  if (step?.fx === 'dark') dark = Math.min(0.72, w.scene.t / 90);
  if (step?.fx === 'flicker') dark = [0.6, 0.05, 0.45, 0, 0, 0.3][Math.floor(clock / 7) % 6];
  if (dark > 0.02) wash(`rgba(4,8,36,${dark})`);
  if (step?.fx === 'alarm' && clock % 40 < 20) wash('rgba(255,40,60,0.18)');
  if (w.ending === 'share' && !w.scene && !K.below(me.y)) wash('rgba(90,40,120,0.14)');
  if (step?.fx === 'born') for (let k = 0; k < 9; k++) { // new little clouds gathering out of nothing
    const t = Math.min(1, w.scene.t / (90 + k * 24)), x = 180 + k * 76 + Math.sin(k * 9) * 30, y = 220 + Math.sin(k * 2.6) * 90 - t * 30;
    for (const [dx, dy, r] of [[-18, 4, 16], [0, -8, 22], [18, 4, 16], [0, 8, 24]]) disc(ctx, x + dx * t, y + dy * t, r * t, r * t * 0.7, 'rgba(255,255,255,0.92)');
  }
  if (me.climb > 0) wash(`rgba(0,0,0,${Math.min(1, me.climb / 30)})`);
}

/** Cutscene bars and words, the power gauge and the arrow that points the way. */
export function hudWorks(g, ws, me, clock) {
  const w = K.grow(ws), ctx = g.ctx;
  if (!me || me.y > SKYLINE || me.ride) return false;
  if (w.scene) {
    const step = K.SCENES[w.scene.id][w.scene.i], shown = step.text.slice(0, Math.floor(w.scene.t * 0.9));
    g.color(2, 4, 14); g.fill(0, 0, W, 64); g.fill(0, H - 150, W, 150);
    g.color(90, 220, 255); g.fill(0, 64, W, 4); g.fill(0, H - 154, W, 4);
    if (step.who) {
      const c = { VESPER: '#d0a0ff', WISP: '#d0f0ff', BULWARK: '#90b0ff', SQUALL: '#ffffff', HAZE: '#b4b8c4', CIRRA: '#a8d8ff', VOLTA: '#ffe060' }[step.who] ?? '#ffd860';
      const face = person(step.who.toLowerCase());
      ctx.imageSmoothingEnabled = false;
      const cut = Math.ceil(face.height * 0.62), k = Math.min(3, 124 / face.width, 130 / cut);
      ctx.drawImage(face, 0, 0, face.width, cut, 84 - face.width * k / 2, H - 140, face.width * k, cut * k);
      g.text(step.who, 160, H - 134, 3, c);
    }
    const words = shown.split(' '), lines = [''];
    for (const word of words) { const last = lines[lines.length - 1]; if ((last + ' ' + word).length > 60 && last) lines.push(word); else lines[lines.length - 1] = last ? `${last} ${word}` : word; }
    lines.forEach((text, k) => g.text(text, step.who ? 160 : Math.max(30, W / 2 - step.text.length * 6), H - 100 + k * 24, 2, '#ffffff'));
    g.text('E: NEXT   Q: SKIP', W - 232, H - 24, 2, clock % 40 < 24 ? '#80e8ff' : '#406080');
    return true;
  }
  if (w.live && (w.bosses.length || w.mobs.length) || w.mobs.length || w.shots.length) {
    const hp = me.works?.hp ?? K.HEARTS, bars = w.bosses.filter(b => !b.fake);
    bars.forEach((b, i) => {
      const s = K.BOSSES[b.id], bw = bars.length > 1 ? 256 : 500, x = W / 2 - (bars.length * (bw + 8)) / 2 + i * (bw + 8);
      g.color(6, 12, 30, 225); g.fill(x, H - 62, bw, 46);
      g.label(`${s.name}, ${s.title}`, x + bw / 2, H - 52, 1, '#ffffff');
      g.color(40, 26, 40); g.fill(x + 14, H - 42, bw - 28, 16);
      g.color(...(b.open > 0 ? [255, 220, 60] : [255, 80, 100])); g.fill(x + 14, H - 42, Math.max(0, Math.round((bw - 28) * b.hp / b.max)), 16);
    });
    for (let k = 0, all = K.heartsOf(w); k < all; k++) {
      const x = W / 2 - all * 20 + k * 40, y = H - 104, c = k < hp ? '#ff4060' : '#402838';
      for (const [dx, dy, bw] of [[0, 4, 12], [20, 4, 12], [-4, 8, 40], [0, 16, 32], [4, 20, 24], [8, 24, 16], [12, 28, 8]]) fill(ctx, x + dx, y + dy, bw, 4 + (dy === 8 ? 4 : 0), c);
    }
  }
  if (w.drag) paintDrag(g, w, me, clock);
  if (w.whiteout) { // the whiteout: grey fog over everything but a small clearing round you
    const t = w.whiteout.t, a = Math.min(1, (240 - t) / 30, t / 30), mx = W / 2, my = H / 2 - 20, R = 230 + Math.sin(clock * 0.1) * 10;
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) {
      const f = Math.max(0, Math.min(1, (Math.hypot(x + 8 - mx, (y + 8 - my) * 1.3) - R * 0.6) / (R * 0.6)));
      if (f > 0) { ctx.fillStyle = 'rgba(150,154,166,' + (f * 0.96 * a).toFixed(2) + ')'; ctx.fillRect(x, y, 16, 16); }
    }
  }
  const to = K.guide(ws, me);  if (to) {
    const dx = to.x - me.x, dy = to.y - me.y, d = Math.hypot(dx, dy);
    if (d > 420) {
      const ux = dx / d, uy = dy / d, x = W / 2 + ux * 230, y = H / 2 + uy * 200;
      for (let k = 0; k < 7; k++) for (let s = -k; s <= k; s++) { const bx = x - ux * k * 5 - uy * s * 4, by = y - uy * k * 5 + ux * s * 4; fill(ctx, bx - 4, by - 4, 8, 8, '#ffd030'); }
      g.color(6, 12, 30, 210); g.fill(x - to.name.length * 3 - 30, y + 18, to.name.length * 6 + 60, 14);
      g.label(`${to.name}  ${Math.round(d / 100)}`, x, y + 25, 1, '#ffe890');
    }
  }
  return false;
}

/** The Works on the M sheet. */
export function worksMap(g, ws, me) {
  const w = K.grow(ws), s = 0.085, ox = W / 2, oy = H / 2 + 14, X = x => ox + (x - K.O.x) * s, Y = y => oy + (y - K.O.y) * s;
  g.color(6, 16, 40, 248); g.fill(140, 20, W - 280, H - 40);
  g.label('THE WORKS   (M CLOSES)', W / 2, 40, 2, '#ffffff');
  for (const [x0, y0, x1, y1] of K.FLOORS) { g.color(70, 130, 180); g.fill(X(x0), Y(y0), (x1 - x0) * s, (y1 - y0) * s); }
  g.color(90, 240, 255); g.fill(X(K.REACTOR.x) - 24, Y(K.REACTOR.y) - 18, 48, 36);
  g.label('THE HEART', X(K.REACTOR.x), Y(K.REACTOR.y) + 30, 1, '#ffffff');
  const dot = (x, y, c, r = 5) => { g.color(8, 12, 24); g.fill(X(x) - r - 2, Y(y) - r - 2, r * 2 + 4, r * 2 + 4); g.color(...c); g.fill(X(x) - r, Y(y) - r, r * 2, r * 2); };
  K.GENERATORS.forEach((q, i) => { dot(...q.lever, w.off[i] ? [255, 70, 80] : [80, 240, 130], 7); g.label(`${q.name}${w.off[i] ? ' OFF' : ''}`, X(q.lever[0]), Y(q.lever[1]) + 16, 1, w.off[i] ? '#ff9090' : '#c0ffd0'); });
  for (const [x, y] of K.LADDERS) dot(x, y, [255, 232, 140], 4);
  for (const m of w.mobs) if (K.below(m.y)) dot(m.x, m.y, [200, 90, 255], 4);
  for (const b of w.bosses) if (!b.fake && K.below(b.y)) dot(b.x, b.y, [255, 60, 200], 8);
  if (Math.floor(Date.now() / 350) % 2) dot(me.x, me.y, [240, 60, 60], 5);
  g.label('YELLOW: LADDERS', W / 2, H - 38, 1, '#a8e8ff');
}
