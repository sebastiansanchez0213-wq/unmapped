// The Auction Moon's pictures: a cobbled, littered market street between crowded buildings, and the Ouroth, each of
// whom is five small beings fitted together. Everything is in 3-dot pixels. Drawing only; no circles anywhere.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { MW, MH, HW, LINE, SHOPS, WALKERS, walkerAt, open, hash, START_MARKS } from '../sim/auction.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { apart } from './apart.js';
import { flatIcon } from './auctionicons.js';
import { inShop, paintRoom, standingRoom, shadeRoom } from './auctionextra.js';
import { ROOMS, roomOf } from '../sim/auction.js';

const P = 3;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length)];
const NEON = ['#4ab8f0', '#50e0e0', '#f0c860', '#7888f8', '#c878e0', '#60d0a0', '#90a8ff'];
const WALL = ['#1e2c66', '#1a3470', '#2a2868', '#162650', '#2c3470', '#1c4070', '#262e5c', '#202050'];
const AWNING = ['#2c5cb8', '#1c8098', '#4a48b0', '#2a3c90', '#3878c8', '#6040a0'];
const CREAM = '#b8c8f0', DARK = '#080c22', WOOD = '#2c3870', TRIM = '#4c64b0', GOLD = '#e8c060', GLASS = '#80e0e8';
const CRIES = ['FRESH! STILL HUMMING!', 'TWO FOR ONE DAY!', 'YOU LOOK HUNGRY!', 'NEVER USED, MOSTLY!', 'CHEAP! TOO CHEAP!', 'HOT NOODLES!', 'BOLTS! BEST BOLTS!',
  'COME, COME, COME!', 'I HAVE YOUR SIZE!', 'LAST ONE! (TEN LEFT)', 'AIR BY THE ARMFUL!', 'FIVE OF US SAY YES!'];

const painter = (ctx, s) => (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * s, Math.round(y) * s, Math.round(w) * s, Math.round(h) * s); };
// ---- the ground and the buildings, drawn once into squares and kept ----
const SIZE = 480, N = SIZE / P; // a square's side, on the planet and in its own pixels
const squares = new Map();

const smooth = (x, y, s, seed) => {
  const i = Math.floor(x / s), j = Math.floor(y / s), fx = x / s - i, fy = y / s - j, v = (a, b) => hash(a + seed, b - seed);
  return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy;
};

/** Night sand in the street, in soft violet ripples; slate roofs round about. Kept plain, so things on it show. */
function groundPixels(ctx, x0, y0) {
  const img = ctx.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = x0 + i * P, Y = y0 + j * P, r = hash(X, Y);
    let c;
    if (open(X, Y)) {
      const tone = smooth(X, Y, 210, 7), drift = smooth(X, Y, 90, 31), ripple = Math.sin(Y / 9 + Math.sin(X / 60) * 2 + drift * 8);
      let k = 0.92 + tone * 0.16 + (ripple > 0.9 && tone > 0.45 ? 0.07 : ripple < -0.94 && tone > 0.45 ? -0.05 : 0) + (r > 0.975 ? 0.12 : r < 0.02 ? -0.1 : 0);
      if (!open(X, Y - 15)) k *= 0.68; // the shadow under the wall
      c = [46, 56, 104].map(v => v * k);
    } else {
      const bx = Math.floor((X + smooth(0, Y, 200, 3) * 120) / 190), by = Math.floor(Y / 156);
      const base = [[18, 22, 56], [14, 30, 58], [24, 22, 56], [16, 24, 48]][Math.floor(hash(bx, by) * 4)];
      const k = Y % 156 < 6 || X % 190 < 6 ? 0.6 : Y % 18 < 3 ? 0.85 : 1;
      c = base.map(v => v * k);
    }
    img.data.set([c[0], c[1], c[2], 255], (j * N + i) * 4);
  }
  ctx.putImageData(img, 0, 0);
}

/** A few things lying about: pebbles, a mat, a glowing crystal, a dropped coin. */
function litter(R, ax, ay) {
  const x0 = ax * SIZE, y0 = ay * SIZE;
  for (let n = 0; n < 22; n++) {
    const h = k => hash(ax * 131 + n, ay * 57 + k), x = Math.floor(h(1) * N), y = Math.floor(h(2) * N);
    if (!open(x0 + x * P, y0 + y * P) || !open(x0 + x * P, y0 + (y - 10) * P)) continue;
    const kind = Math.floor(h(3) * 10), s = 2 + Math.floor(h(4) * 4);
    if (kind < 6) { R(x, y + 1, s + 1, s - 1, '#00000040'); R(x, y, s, s - 1, '#575092'); R(x, y, s - 1, 1, '#8078c0'); } // a pebble
    else if (kind === 6) { R(x, y, 2, 2, GOLD); R(x, y, 1, 1, '#fff0c0'); } // a coin
    else if (kind === 7 && h(5) < 0.3) { R(x, y, 10 + s * 2, 7 + s, '#4a3a80'); R(x + 1, y + 1, 8 + s * 2, 1, '#7a68b8'); R(x + 3, y + 3, 4 + s * 2, 1 + s, '#3a2c68'); } // a mat
    else if (kind === 8) { R(x - 2, y + 3, 8, 2, '#50c8e044'); R(x, y, 2, 4, GLASS); R(x + 2, y + 2, 2, 2, '#50a8d0'); R(x, y, 1, 1, '#ffffff'); } // a crystal
  }
}
/** Sign writing: little broken strokes, a script nobody here needs to read. */
function sign(R, seed, x, y, col) {
  const n = 3 + Math.floor(hash(seed, 8) * 4);
  for (let k = 0; k < n; k++) for (let b = 0; b < 15; b++) if (hash(seed + k * 7, b) < 0.55) R(x - n * 2 + k * 4 + (b % 3), y + Math.floor(b / 3), 1, 1, col);
}

/** A striped awning, w wide, with a scalloped hem. */
function awning(R, x, y, w, deep, col) {
  R(x - 1, y - 1, w + 2, deep + 2, DARK);
  for (let k = 0; k < w; k += 6) {
    const c = k % 12 ? CREAM : col, n = Math.min(6, w - k);
    R(x + k, y, n, deep, c); R(x + k + 1, y + deep + 1, n - 2, 2, c);
  }
  R(x, y, w, 1, '#ffffff55'); R(x, y + deep - 2, w, 2, '#00000022');
}

/** A building, each its own width, height and roof: the whole front on the far side, roof and awning on the near side. */
/** A shop you can walk into: tall, arched, lit from inside. */
function doorway(R, s, x, y) {
  const col = ROOMS[s.room][1], X = x - 36, top = y - 118;
  for (let k = 0; k < 4; k++) { R(X + 6 + k * 7, top - 4 - k * 4, 60 - k * 14, 5, DARK); R(X + 7 + k * 7, top - 3 - k * 4, 58 - k * 14, 3, k % 2 ? TRIM : col); }
  R(X, top - 1, 72, 119, DARK); R(X + 1, top, 70, 118, '#24347c'); R(X + 1, top, 70, 3, '#6a80e0'); R(X + 3, top + 6, 66, 1, col); R(X + 3, y - 62, 66, 1, col);
  for (const wx of [X + 8, X + 50]) { R(wx - 1, top + 13, 16, 24, DARK); R(wx, top + 14, 14, 22, '#f0c870'); R(wx + 6, top + 14, 2, 22, DARK); R(wx, top + 24, 14, 1, DARK); R(wx - 2, top + 37, 18, 2, CREAM); }
  R(X + 4, y - 78, 64, 14, DARK); R(X + 5, y - 77, 62, 12, col); R(X + 7, y - 75, 58, 8, DARK); sign(R, s.i, x, y - 73, '#ffffff');
  R(x - 19, y - 56, 38, 56, DARK); R(x - 17, y - 54, 34, 54, col); R(x - 13, y - 50, 26, 50, '#f8dc90'); R(x - 9, y - 46, 18, 46, '#fff4c8'); R(x - 1, y - 50, 2, 50, col);
  for (const wx of [X + 5, X + 56]) { R(wx, y - 44, 11, 30, DARK); R(wx + 1, y - 43, 9, 28, '#f0c87088'); for (let k = 0; k < 3; k++) { R(wx + 2, y - 36 + k * 9, 7, 1, TRIM); R(wx + 3 + k, y - 41 + k * 9, 3, 5, NEON[(s.i + k) % 7]); } }
  R(x - 24, y - 1, 48, 3, '#f8dc9066');
}

function front(R, s, x, y) {
  const i = s.i, w = s.w, X = x - Math.floor(w / 2), wall = pick(WALL, i, 1), col = pick(AWNING, i, 2);
  if (s.side < 0) {
    const tall = s.h, top = y - tall, roof = Math.floor(hash(i, 4) * 4);
    if (roof === 1) for (let k = 0; k < 4; k++) { R(X + k * 4 + 3, top - 4 - k * 3, w - 6 - k * 8, 4, DARK); R(X + k * 4 + 4, top - 3 - k * 3, w - 8 - k * 8, 3, '#3c2a68'); } // peaked
    if (roof === 2) for (const [dw, up] of [[w - 10, 4], [w - 18, 8], [w - 30, 11]]) if (dw > 4) { R(x - dw / 2 - 1, top - up - 1, dw + 2, 5, DARK); R(x - dw / 2, top - up, dw, 4, col); } // domed
    R(X, top - 1, w, tall + 1, DARK); R(X + 1, top, w - 2, tall, wall); R(X + 1, top, w - 2, 2, '#ffffff40'); R(X + w - 5, top + 2, 4, tall - 2, '#00000028');
    if (roof === 3) for (let k = 1; k < w - 5; k += 8) { R(X + k, top - 4, 5, 4, DARK); R(X + k + 1, top - 3, 3, 3, wall); } // battlements
    R(X - 1, top + 3, w + 2, 2, TRIM);
    const step = 16 + Math.floor(hash(i, 5) * 8), wide = 7 + Math.floor(hash(i, 6) * 5), tallw = 9 + Math.floor(hash(i, 7) * 5), across = Math.max(1, Math.floor((w - 6) / (wide + 5)));
    for (let fy = top + 10; fy < y - 40 - tallw; fy += step) for (let k = 0; k < across; k++) {
      const fx = X + Math.round((w - across * wide) / (across + 1) * (k + 1) + wide * k);
      R(fx - 1, fy - 1, wide + 2, tallw + 2, DARK); R(fx, fy, wide, tallw, hash(fx + i, fy) < 0.4 ? '#f0c870' : '#241c50'); R(fx + (wide >> 1), fy, 1, tallw, DARK);
      R(fx - 2, fy + tallw + 1, wide + 4, 2, CREAM);
      if (i % 2) R(fx + 1, fy - 3, wide - 2, 2, DARK); // an arch
    }
    R(X + 3, y - 38, w - 6, 9, DARK); sign(R, i, x, y - 36, CREAM);
    R(X + 3, y - 20, w - 6, 20, '#221848'); R(X + 5, y - 18, 10, 18, '#0c0820'); R(X + 12, y - 9, 1, 2, '#e8b838');
    R(X + 18, y - 17, w - 23, 12, '#f0c87066'); R(X + 17, y - 6, w - 21, 6, WOOD); R(X + 17, y - 6, w - 21, 1, TRIM);
    goods(R, s, X + w - 18, y - 14);
    awning(R, X, y - 27, w, 6, col);
  } else {
    const deep = 30 + (s.h >> 2);
    R(X, y - 1, w, deep + 2, DARK); R(X + 1, y + 10, w - 2, deep - 10, wall);
    for (let k = 16; k < deep - 2; k += 5) R(X + 1, y + k, w - 2, 1, '#00000030');
    awning(R, X + 1, y + 1, w - 2, 8, col);
    R(X + 4, y + 17, w - 8, 10, DARK); sign(R, i, x, y + 19, CREAM);
    if (i % 3 === 0 && deep > 40) { R(X + 6, y + deep - 12, 9, 9, '#4a4480'); R(X + 7, y + deep - 11, 7, 2, '#8880c0'); }
  }
}/** What lies on the counter. */
function goods(R, s, x, y) {
  if (s.kind === 'jobs') { for (let k = 0; k < 3; k++) { R(x + k * 4, y + 2 + (k % 2), 4, 6, '#c89a60'); R(x + k * 4 + 1, y + 2 + (k % 2), 1, 6, '#e04050'); } return; }
  if (s.kind === 'buyer') { R(x + 1, y + 7, 11, 1, '#ffd650'); R(x + 6, y + 2, 1, 6, '#ffd650'); R(x, y + 4, 4, 2, '#70d8e8'); R(x + 9, y + 4, 4, 2, '#e88ab0'); return; }
  flatIcon(R, s.good, x, y);
}

function square(ax, ay) {
  const key = `${ax},${ay}`;
  let c = squares.get(key);
  if (c) { squares.delete(key); squares.set(key, c); return c; }
  c = canvasOf(N, N);
  const ctx = c.getContext('2d'), x0 = ax * SIZE, y0 = ay * SIZE, R = painter(ctx, 1);
  groundPixels(ctx, x0, y0);
  litter(R, ax, ay);
  for (const door of [false, true]) for (const s of SHOPS) { // (the walk-in shops last, over their neighbours)
    if (s.stall || (s.kind === 'door') !== door || s.x < x0 - 150 || s.x > x0 + SIZE + 150 || s.y < y0 - 200 || s.y > y0 + SIZE + 480) continue;
    (door ? doorway : front)(R, s, Math.round((s.x - x0) / P), Math.round((s.y - y0) / P));
  }
  squares.set(key, c);
  if (squares.size > 36) squares.delete(squares.keys().next().value);
  return c;
}

export function paintAuction(g, ws, cx, cy) {
  if (inShop(cx)) return paintRoom(g, cx, cy);
  const ctx = g.ctx, was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  g.color(24, 18, 52); g.fill(0, 0, W, H);
  for (let ay = Math.floor(cy / SIZE); ay <= Math.floor((cy + H) / SIZE); ay++) for (let ax = Math.floor(cx / SIZE); ax <= Math.floor((cx + W) / SIZE); ax++) {
    if (ax < 0 || ay < 0 || ax * SIZE >= MW || ay * SIZE >= MH) continue;
    ctx.drawImage(square(ax, ay), ax * SIZE - cx, ay * SIZE - cy, SIZE, SIZE);
  }
  ctx.imageSmoothingEnabled = was;
}

// ---- THE OUROTH: five small beings that fit together into one ----
// Its left half, mirrored: 1 the crowned head, 2 a sail to each side (two beings), 4 the heart of it, 5 the trailing tail.
const HALF = [
  '...1...........', '..11...........', '..11...........', '.111...........', '.111...........', '.1111..........', '..1111.........', '..11111....1111',
  '...11111.111111', '....11111111111', '.....1111111111', '......111111111', '......111111111', '.......11111111', '........1111111', '..........11111',
  '.....22.....444', '...2222....4444', '..22222...44444', '.222222...44444', '.222222..444444', '222222...444444', '22222.....44444', '2222.......4444',
  '222.........444', '22...........44', '2..............', '..........55555', '.........555555', '.........55.555', '........55..55.', '........5...5..',
  '.........5...5.', '.........5.....'];
const MASK = HALF.map(r => r + [...r.slice(0, 14)].reverse().join('').replace(/2/g, '3'));
const SIZES = [0.8, 0.9, 1, 1.12], KINDS = SIZES.length * 3;
// outline, deep, shade, body, light, shine, and the glow of its markings
const COATS = [
  ['#04081c', '#142c78', '#2048a8', '#2e66d8', '#64a8ff', '#c8ecff', '#70fff0'],
  ['#030a18', '#0c3864', '#105888', '#1880b4', '#48c4ec', '#c0f8ff', '#fff080'],
  ['#08061e', '#26207c', '#3830ac', '#5046dc', '#8c84ff', '#e0dcff', '#ff90e0']];
let bodies = null;
function build() {
  bodies = Array.from({ length: KINDS }, (_, v) => {
    const z = SIZES[v % 4], coat = COATS[v % 3], GW = Math.round(29 * z), GH = Math.round(34 * z);
    const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? '.' : MASK[Math.floor((y + 0.5) / z)]?.[Math.floor((x + 0.5) / z)] ?? '.');
    const whole = canvasOf((GW + 2) * P, (GH + 2) * P), wctx = whole.getContext('2d');
    const back = canvasOf((GW + 2) * P, (GH + 2) * P), bkctx = back.getContext('2d');
    const parts = ['1', '2', '3', '4', '5'].map(id => {
      const cells = [];
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (at(x, y) === id) cells.push([x, y]);
      const set = new Set(cells.map(q => q.join())), has = (x, y) => set.has(x + ',' + y);
      // how deep inside each dot is: that makes it round, and the slope of it catches the light from up and left
      const deep = new Map();
      for (const [x, y] of cells) { let d = 1; while (d < 5 && [[d, 0], [-d, 0], [0, d], [0, -d]].every(([a, b]) => has(x + a, y + b))) d++; deep.set(x + ',' + y, d); }
      const D = (x, y) => deep.get(x + ',' + y) ?? 0;
      const x0 = Math.min(...cells.map(q => q[0])), y0 = Math.min(...cells.map(q => q[1])), x1 = Math.max(...cells.map(q => q[0])), y1 = Math.max(...cells.map(q => q[1]));
      const img = canvasOf((x1 - x0 + 3) * P, (y1 - y0 + 3) * P), ctx = img.getContext('2d');
      const R = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect((x - x0 + 1) * P, (y - y0 + 1) * P, P, P); };
      for (const [x, y] of cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + a, y + b)) R(x + a, y + b, coat[0]);
      for (const [x, y] of cells) {
        const slope = (D(x + 1, y) + D(x + 2, y) - D(x - 1, y) - D(x - 2, y)) + 1.4 * (D(x, y + 1) + D(x, y + 2) - D(x, y - 1) - D(x, y - 2));
        let tone = slope > 3 ? 5 : slope > 0.5 ? 4 : slope > -2 ? 3 : slope > -4.5 ? 2 : 1;
        if (tone === 5 && D(x, y) > 1) tone = 4;
        R(x, y, coat[tone]);
      }
      // its markings: a seam of light down the heart, spots on the sails, rings at the horns
      const mid = Math.round(14 * z);
      for (const [x, y] of cells) {
        if ((id === '4' && x === mid && y % 2 === 0) || ((id === '2' || id === '3') && D(x, y) >= 2 && (x + y * 2) % 7 === 0) || (id === '1' && y < 7 * z && y % 3 === 1 && D(x, y) === 1 && has(x + 1, y))) R(x, y, coat[6]);
      }
      wctx.drawImage(img, x0 * P, y0 * P);
      const behind = canvasOf(img.width, img.height), rctx = behind.getContext('2d');
      rctx.drawImage(img, 0, 0);
      const B = (x, y, col) => { rctx.fillStyle = col; rctx.fillRect((x - x0 + 1) * P, (y - y0 + 1) * P, P, P); };
      for (const [x, y] of cells) {
        const off = Math.abs(x - Math.round(14 * z));
        if (D(x, y) <= 1) continue;
        if (off === 0) B(x, y, y % 3 ? coat[1] : coat[6]); // the spine, and its lights
        else if (off < 6 && (y + off) % 4 === 0) B(x, y, coat[1]); // ribs off it
      }
      bkctx.drawImage(behind, x0 * P, y0 * P);
      return { img, x: (x0 - 1) * P, y: (y0 - 1) * P };
    });
    return { parts, whole, back, GW, GH, glow: coat[6], eye: { x: Math.round(14 * z) * P, y: Math.round(11.5 * z) * P } };
  });
}
/** The one eye: a dark hollow with a single ember loose in it. It shuts to a seam. */
function eye(ctx, x, y, clock, k) {
  const R = (gx, gy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + gx * P, y + gy * P, w * P, h * P); };
  if ((clock + k * 67) % 260 < 9) { R(-3, 0, 7, 1, '#140c26'); R(-1, 0, 3, 1, '#c8862a'); return; }
  [[-1, 3], [-2, 5], [-3, 7], [-2, 5], [-1, 3]].forEach(([dx, w], j) => R(dx, j - 2, w, 1, '#140c26'));
  const ex = Math.round(Math.sin(clock * 0.025 + k) * 1.6), ey = Math.round(Math.sin(clock * 0.041 + k * 2) * 0.8);
  R(ex - Math.sign(Math.cos(clock * 0.025 + k)), ey, 1, 1, '#a8501c'); // where it has just been
  R(ex, ey - 1, 1, 3, '#ffa428'); R(ex - 1, ey, 3, 1, '#ffa428'); R(ex, ey, 1, 1, '#fff6c0');
}
/** A whole one, its foot at (x, y). */
function whole(ctx, x, y, k, clock, away = false) {
  const b = bodies[k % KINDS], lift = P * (3 + Math.round(Math.sin(clock * 0.05 + k)));
  const X = Math.round((x - b.GW * P / 2) / P) * P, Y = Math.round((y - b.GH * P - lift) / P) * P;
  ctx.fillStyle = b.glow + '1e'; ctx.fillRect(X + 4 * P, Math.round(y) - 2 * P, (b.GW - 8) * P, 5 * P); ctx.fillRect(X + 7 * P, Math.round(y) - 3 * P, (b.GW - 14) * P, 7 * P);
  ctx.drawImage(away ? b.back : b.whole, X - P, Y - P);
  if (!away) eye(ctx, X + b.eye.x, Y + b.eye.y, clock, k); // (from behind there is no eye to see)
}
/** The five of one, gone their own ways. */
function scattered(ctx, x, y, k, clock) {
  const b = bodies[k % KINDS], spots = [[0, -40], [8, -2], [-30, -12], [30, -6], [-6, -16]];
  b.parts.forEach((p, i) => {
    const X = Math.round((x + spots[i][0] * 1.2 + Math.sin(clock * 0.03 + i * 2 + k) * 8 - p.img.width / 2) / P) * P;
    const Y = Math.round((y + spots[i][1] - p.img.height - Math.abs(Math.sin(clock * 0.1 + i + k)) * 9) / P) * P;
    ctx.drawImage(p.img, X, Y);
    if (i === 0) eye(ctx, X + b.eye.x - p.x, Y + b.eye.y - p.y, clock, k);
  });
}

// ---- the stands, and everyone ----
const stands = new Map();
/** Jars, a crate or a sack: the clutter round a stand. */
function clutter(R, seed, x, y) {
  const kind = Math.floor(hash(seed, 31) * 3), col = pick(NEON, seed, 32);
  if (kind === 0) { R(x - 1, y - 9, 9, 10, DARK); R(x, y - 8, 7, 8, WOOD); R(x, y - 8, 7, 1, TRIM); R(x, y - 4, 7, 1, DARK); R(x + 3, y - 8, 1, 8, '#2e2050'); R(x + 1, y - 11, 2, 2, col); R(x + 4, y - 11, 2, 2, col); }
  else if (kind === 1) { R(x, y - 11, 7, 12, DARK); R(x + 1, y - 10, 5, 10, '#3c78a8'); R(x + 1, y - 10, 1, 9, '#80c8e8'); R(x + 1, y - 13, 5, 3, DARK); R(x + 2, y - 12, 3, 2, GOLD); R(x + 2, y - 6, 3, 3, col); }
  else { R(x, y - 7, 9, 8, DARK); R(x + 1, y - 6, 7, 6, '#7868a8'); R(x + 2, y - 9, 5, 3, DARK); R(x + 3, y - 8, 3, 2, '#7868a8'); R(x + 2, y - 5, 1, 4, '#a898d8'); R(x + 3, y - 10, 1, 2, GOLD); }
}
/** A stand, its own width and height: on the far side a roofed stall, on the near side a low table (so nobody is hidden). */
function stand(s) {
  if (stands.has(s.i)) return stands.get(s.i);
  const far = s.side < 0, w = s.w, h = far ? s.h : 22 + (s.h - 46) / 2 | 0, c = canvasOf((w + 26) * P, (h + 8) * P);
  const R = painter(c.getContext('2d'), P), col = pick(AWNING, s.i, 9), col2 = pick(AWNING, s.i, 10), x = 13, table = far ? h - 17 : 5, low = far ? 17 : h - 6;
  if (far) {
    for (const sy of [22, 32]) { // shelves of jars
      if (sy > table - 6) break;
      for (const [from, to] of [[x + 3, x + 12], [x + w - 12, x + w - 3]]) {
        R(from, sy, to - from, 1, TRIM);
        for (let k = from + 1; k + 2 < to; k += 4) { const tall = 3 + Math.floor(hash(k, sy + s.i) * 3); R(k, sy - tall, 3, tall, pick(NEON, k + s.i, sy)); R(k, sy - tall, 1, tall, '#ffffff66'); R(k + 1, sy - tall - 1, 1, 1, CREAM); }
      }
    }
    for (const px of [x + 1, x + w - 3]) { R(px - 1, 8, 4, h - 8, DARK); R(px, 8, 2, h - 8, WOOD); R(px, 8, 1, h - 8, TRIM); }
    const roof = Math.floor(hash(s.i, 12) * 3);
    if (roof === 0) awning(R, x, 3, w, 9, col);
    else if (roof === 1) for (let k = 0; k < 3; k++) awning(R, x + 8 - k * 4, 2 + k * 3, w - 16 + k * 8, 3, col); // a peaked tent
    else { R(x - 1, 2, w + 2, 13, DARK); R(x, 3, w, 11, col); R(x + 1, 4, w - 2, 1, GOLD); R(x + 1, 12, w - 2, 1, GOLD); sign(R, s.i, x + (w >> 1), 6, CREAM); }
    for (let k = 1; k < w - 2; k += 4) { R(x + k, 15, 2, 1, GOLD); R(x + k, 16, 1, 1, GOLD); } // the fringe
    for (const lx of [x - 4, x + w - 2]) { R(lx + 2, 12, 1, 4, DARK); R(lx - 1, 15, 8, 10, '#f0a04022'); R(lx, 16, 6, 8, DARK); R(lx + 1, 17, 4, 6, lx % 2 ? '#f07888' : '#f0b860'); R(lx + 2, 18, 2, 3, '#fff2c0'); R(lx + 2, 24, 2, 3, GOLD); } // lanterns
    if (s.i % 2) for (let k = 14; k < w - 12; k += 10) { R(x + k, 16, 1, 4, DARK); R(x + k - 2, 20, 5, 6, DARK); R(x + k - 1, 21, 3, 4, pick(NEON, k, s.i)); R(x + k - 1, 21, 1, 2, '#ffffff88'); } // things hung up
  }
  R(x - 2, table - 1, w + 4, low + 2, DARK); R(x - 1, table, w + 2, 3, TRIM); R(x - 1, table, w + 2, 1, '#b090e0'); R(x, table + 3, w, low - 3, WOOD);
  for (let k = 6; k < w - 2; k += 7) R(x + k, table + 3, 1, low - 3, '#34245c');
  const cloth = low - 7;
  if (cloth > 2) { // a cloth over the front, hemmed and patterned
    const cw = Math.floor(w * 0.6), cx = x + ((w - cw) >> 1);
    R(cx - 1, table + 2, cw + 2, cloth + 2, DARK); R(cx, table + 3, cw, cloth, col2); R(cx, table + 3, cw, 1, GOLD); R(cx, table + 2 + cloth, cw, 1, GOLD);
    for (let k = 3; k < cw - 3; k += 7) { const my = table + 3 + (cloth >> 1); R(cx + k, my - 1, 1, 3, CREAM); R(cx + k - 1, my, 3, 1, CREAM); }
    for (let k = 1; k < cw; k += 4) R(cx + k, table + 3 + cloth, 2, 2, col2);
  }
  for (let k = 2, n = 0; k + 10 < w; k += 12 + Math.floor(hash(s.i, n + 20) * 3), n++) { // trays of goods, each with its price tag
    R(x + k, table - 3, 11, 4, DARK); R(x + k + 1, table - 2, 9, 2, '#6a4c98'); goods(R, s, x + k + 1, table - 9);
    R(x + k + 3, table, 5, 3, CREAM); R(x + k + 4, table + 1, 3, 1, DARK);
  }
  clutter(R, s.i, 2, h + 2);
  clutter(R, s.i + 5000, x + w + 3, h + 2);
  stands.set(s.i, c);
  return c;
}
const HOT = new Set(['au_noodle', 'au_pickle', 'au_balm']);
/** Steam off the pots. */
function steam(ctx, x, y, clock, k) {
  for (let n = 0; n < 3; n++) {
    const q = ((clock + n * 40 + k * 17) % 120) / 120;
    ctx.fillStyle = `rgba(200,190,240,${0.4 * (1 - q)})`;
    ctx.fillRect(Math.round((x + Math.sin(q * 6 + n + k) * 7) / P) * P, Math.round((y - q * 46) / P) * P, P * 2, P * 2);
  }
}
export function standingAuction(g, ws, cx, cy) {
  if (!bodies) build();
  if (inShop(cx)) return standingRoom(g, cx, cy, ws.clock, whole);
  const out = [], clock = ws.clock, ctx = g.ctx;
  const seen = (x, y) => x > cx - 130 && x < cx + W + 130 && y > cy - 60 && y < cy + H + 210;
  for (const s of SHOPS) {
    if (!s.stall || !seen(s.x, s.y)) continue;
    out.push({ id: `au shop ${s.i}`, y: s.y, draw: () => apart(`au shop ${s.i}`, () => {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy), img = stand(s), left = x - img.width / 2, hot = s.kind === 'shop' && HOT.has(s.good);
      if (s.side < 0) { whole(ctx, x, y - 16, s.i, clock); ctx.drawImage(img, left, y + 5 * P - img.height); if (hot) steam(ctx, x - s.w, y - 72, clock, s.i); }
      else { ctx.drawImage(img, left, y - 8 * P); if (hot) steam(ctx, x - s.w, y - 24, clock, s.i); whole(ctx, x + (s.i % 2 ? 1 : -1) * s.w * 0.4, y + 84, s.i, clock, true); } // the near keepers have their backs to you
    }) });
  }  for (let i = 0; i < WALKERS; i++) {
    const w = walkerAt(i, clock);
    if (!seen(w.x, w.y)) continue;
    const was = walkerAt(i, clock - 8), away = was.y - w.y > Math.abs(w.x - was.x); // walking off up the screen
    out.push({ id: `au walker ${i}`, y: w.y, draw: () => apart(`au walker ${i}`, () => (i % 5 === 2 ? scattered : whole)(ctx, w.x - cx, w.y - cy, i, clock, away)) });
  }
  return out;
}

/** Lanterns strung over the street, the traders calling, your purse, and the way to the door your parcel is for. */
export function shadeAuction(g, ws, x, y, clock, player) {
  const marks = `${player.marks ?? START_MARKS} MARKS`, mw = textWidth(marks, 2);
  const purse = () => {
    g.color(8, 12, 34); g.fill(Math.round(W / 2 - mw / 2) - 15, 11, mw + 30, 32);
    g.color(36, 48, 104); g.fill(Math.round(W / 2 - mw / 2) - 12, 14, mw + 24, 26);
    g.text(marks, Math.round(W / 2 - mw / 2), 20, 2, rgb(255, 214, 80));
  };
  if (roomOf(player.x) >= 0) { purse(); return shadeRoom(g, player); }
  const cx = player.x - x, cy = player.y - y, ctx = g.ctx;
  const R = (px, py, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(px / P) * P, Math.round(py / P) * P, w, h); };
  for (let n = 30; n < LINE.length; n += 90) { // a string of lanterns, across from wall to wall
    const [lx, ly, ux, uy] = LINE[n];
    if (lx < cx - 200 || lx > cx + W + 200 || ly < cy - 200 || ly > cy + H + 200) continue;
    for (let k = -HW; k <= HW; k += 3) {
      const sag = (1 - (k / HW) ** 2) * 22, px = lx - uy * k - cx, py = ly + ux * k - cy - 120 + sag;
      R(px, py, P, P, '#140c20');
      if ((k + HW) % 54 === 24) {
        const sway = Math.round(Math.sin(clock * 0.04 + n + k) * 2), col = (n + k) % 4 ? '#e04050' : '#ffb040';
        R(px - 6 + sway, py + 3, 15, 15, '#140c20'); R(px - 3 + sway, py + 6, 9, 9, col); R(px + sway, py + 9, 3, 3, '#fff0a0'); R(px + sway, py + 18, 3, 6, '#ffd650');
      }
    }
  }
  // which one is you, in all this
  const bob = Math.round(Math.sin(clock * 0.12) * 2) * P;
  for (const [w, up, col, grow] of [[7, 0, '#140c20', 3], [7, 0, '#ffe040', 0]]) for (let k = 0; k < 4; k++) R(x - (w - k * 2) * P / 2 - grow, y - 66 + bob + k * P - grow, (w - k * 2) * P + grow * 2, P + grow * 2, col);
  let calls = 0;
  for (const s of SHOPS) { // a few of them shouting at any one moment
    if (calls >= 4 || (s.i * 7 + Math.floor(clock / 150)) % 13 !== 0) continue;
    const px = s.x - cx, py = s.y - cy - (s.side < 0 ? 180 : 40);
    if (px < 80 || px > W - 80 || py < 70 || py > H - 40 || Math.hypot(px - x, py - y) < 90) continue;
    const t = CRIES[(s.i + Math.floor(clock / 1800)) % CRIES.length], tw = textWidth(t, 1) + 12;
    calls++;
    R(px - tw / 2 - 3, py - 3, tw + 6, 21, '#140c20'); R(px - tw / 2, py, tw, 15, '#f4f0fa'); R(px - 3, py + 18, 9, 6, '#f4f0fa');
    g.text(t, Math.round(px - tw / 2 + 6), Math.round(py + 4), 1, rgb(30, 16, 44));
  }
  for (const s of SHOPS) if (s.kind === 'door' && Math.abs(s.x - player.x) < 420 && Math.abs(s.y - player.y) < 330) g.label(ROOMS[s.room][0], s.x - cx, s.y - cy - 250, 2, rgb(255, 226, 140));
  purse();
  const job = ws.jobs[player.id];
  if (!job) return;
  const dx = job.x - player.x, dy = job.y - player.y, d = Math.hypot(dx, dy);
  if (d < 90) return void g.label('THE DOOR: E', x, y - 70, 2, rgb(255, 236, 170));
  for (let i = 0; i < 4; i++) { // a dotted arrow out from you
    const r = 70 + i * 16 + (clock % 20), s = 12 - i * 2;
    R(x + dx / d * r - s / 2 - 3, y + dy / d * r - s / 2 - 3, s + 6, s + 6, '#140c20');
    R(x + dx / d * r - s / 2, y + dy / d * r - s / 2, s, s, '#ffd650');
  }
}
