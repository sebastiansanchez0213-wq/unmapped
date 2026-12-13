// The Auction Moon's pictures: a cobbled, littered market street between crowded buildings, and the Ouroth, each of
// whom is five small beings fitted together. Everything is in 3-dot pixels. Drawing only; no circles anywhere.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { MW, MH, HW, LINE, SHOPS, WALKERS, walkerAt, open, hash, START_MARKS } from '../sim/auction.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { apart } from './apart.js';

const P = 3;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length)];
const NEON = ['#ff5ab4', '#5af0dc', '#ffd650', '#9682ff', '#ff8250', '#82ff8c', '#ff4a4a'];
const WALL = ['#5a3a70', '#2e5c68', '#7a424c', '#465084', '#78603a', '#3e6a52', '#6a3a5c', '#4a4a5e'];
const WARM = ['#ffe28c', '#ffc46a', '#a8f0ff', '#ff9ac0'];
const CRIES = ['FRESH! STILL HUMMING!', 'TWO FOR ONE DAY!', 'YOU LOOK HUNGRY!', 'NEVER USED, MOSTLY!', 'CHEAP! TOO CHEAP!', 'HOT NOODLES!', 'BOLTS! BEST BOLTS!',
  'COME, COME, COME!', 'I HAVE YOUR SIZE!', 'LAST ONE! (TEN LEFT)', 'AIR BY THE ARMFUL!', 'FIVE OF US SAY YES!'];

// ---- the things for sale: letter pictures, 8 across ----
const ICONS = {
  au_noodle: ['..w..w..', '...w..w.', '..w..w..', 'yyyyyyyy', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '........'],
  au_syrup: ['...ww...', '...kk...', '..pppp..', '.pppppp.', '.pwpppp.', '.pppppp.', '.pppppp.', '..pppp..'],
  au_drops: ['...y....', '..yy..y.', '.yyyy.yy', '.ywyy.yy', 'yyyyyy..', 'yyyyyy..', '.yyyy...', '........'],
  au_seed: ['.....gg.', '....gg..', '...oo...', '..oooo..', '.oowooo.', '.oooooo.', '..oooo..', '...oo...'],
  au_fuel: ['..kkkk..', '..k..k..', '.rrrrrr.', '.rwrrrr.', '.rryyrr.', '.rryyrr.', '.rrrrrr.', '.rrrrrr.'],
  au_air: ['..cccc..', '.cwcccc.', 'ccccccwc', 'cccwcccc', '.cccccc.', '...gg...', '..gg....', '...gg...'],
  au_putty: ['........', '..wwww..', '.kkkkkk.', '.bbbbbb.', '.bwbbbb.', '.bbbbbb.', '.kkkkkk.', '........'],
  au_salt: ['...kk...', '..kkkk..', '..cccc..', '.cwcccc.', '.cccccc.', '.cccwcc.', '.cccccc.', '..cccc..'],
  au_pickle: ['......y.', '.....yy.', '...ggg..', '..ggggg.', '.ggwggg.', '.ggggg..', '..ggg...', 'y.......'],
  au_balm: ['........', '.kkkkkk.', '.pppppp.', 'pppwwppp', 'ppwwwwpp', 'pppwwppp', '.pppppp.', '........'],
  au_bolts: ['.kkkkkk.', 'kbbbbbbk', 'k.w..w.k', 'kwwwwwwk', 'k.ww.wwk', 'kbbbbbbk', 'kbbbbbbk', '.kkkkkk.'],
};
const INKS = { w: '#f4f0fa', k: '#3a2c4a', y: '#ffd650', r: '#d8404a', p: '#d060c0', g: '#6ac860', o: '#c88850', c: '#70d8e8', b: '#5a70d0' };
/** `R` paints one of its own pixels: (x, y, w, h, colour). */
const icon = (R, id, x, y) => ICONS[id].forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') R(x + i, y + j, 1, 1, INKS[c]); }));
const painter = (ctx, s) => (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * s, Math.round(y) * s, Math.round(w) * s, Math.round(h) * s); };
const urls = {};
/** The picture of a thing from the market, for the bag and for where it lies (null for anything else). */
export function goodPicture(id) {
  if (!ICONS[id]) return null;
  if (!urls[id]) { const c = canvasOf(32, 32); icon(painter(c.getContext('2d'), 4), id, 0, 0); urls[id] = c.toDataURL(); }
  return urls[id];
}

// ---- the ground and the buildings, drawn once into squares and kept ----
const SIZE = 480, N = SIZE / P; // a square's side, on the planet and in its own pixels
const squares = new Map();

const STONES = [[92, 74, 104], [82, 68, 96], [104, 80, 100], [74, 72, 100], [98, 78, 84], [70, 80, 96], [110, 92, 110]];
/** The nearest two of the jittered stones round (X, Y). */
function cobble(X, Y) {
  const gx = Math.floor(X / 27), gy = Math.floor(Y / 24);
  let d1 = 1e9, d2 = 1e9, ix = 0, iy = 0, ox = 0, oy = 0;
  for (let j = gy - 1; j <= gy + 1; j++) for (let i = gx - 1; i <= gx + 1; i++) {
    const px = (i + 0.15 + hash(i, j) * 0.7) * 27 + (j & 1) * 12, py = (j + 0.15 + hash(j + 99, i) * 0.7) * 24, d = Math.hypot(X - px, Y - py);
    if (d < d1) { d2 = d1; d1 = d; ix = i; iy = j; ox = X - px; oy = Y - py; } else if (d < d2) d2 = d;
  }
  return { gap: d2 - d1, i: ix, j: iy, ox, oy };
}
const smooth = (x, y, s, seed) => {
  const i = Math.floor(x / s), j = Math.floor(y / s), fx = x / s - i, fy = y / s - j, v = (a, b) => hash(a + seed, b - seed);
  return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy;
};

function groundPixels(ctx, x0, y0) {
  const img = ctx.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = x0 + i * P, Y = y0 + j * P, r = hash(X, Y);
    let c;
    if (open(X, Y)) {
      const s = cobble(X, Y), wet = smooth(X, Y, 90, 7), dirt = smooth(X, Y, 55, 31), moss = smooth(X, Y, 130, 53);
      c = STONES[Math.floor(hash(s.i + 5, s.j + 9) * STONES.length)];
      let k = 0.9 + hash(s.j, s.i) * 0.25;
      if (s.gap < 3) { c = moss > 0.66 ? [52, 92, 66] : [34, 24, 46]; k = 1; } else if (s.ox + s.oy < -9) k += 0.22; else if (s.ox + s.oy > 9) k -= 0.18;
      k *= 0.86 + dirt * 0.3 + (r > 0.93 ? 0.16 : r < 0.07 ? -0.16 : 0);
      c = c.map(v => v * k);
      if (wet > 0.7) { // a puddle, with the signs in it
        const t = smooth(X, Y * 5, 46, 77), glow = [[255, 90, 180], [90, 240, 220], [255, 214, 80]][Math.floor(smooth(X, Y, 150, 5) * 3) % 3];
        c = wet < 0.72 ? [30, 22, 44] : t > 0.64 ? glow.map(v => v * 0.75) : [46 + r * 8, 40 + r * 8, 72 + r * 10];
      }
      if (!open(X, Y - 12)) c = c.map(v => v * 0.55); // the shadow under the wall
    } else {
      // roofs: every patch its own colour, tiled in rows, with ridges
      const bx = Math.floor((X + smooth(0, Y, 200, 3) * 90) / 132), by = Math.floor(Y / 114);
      const base = [[66, 44, 82], [42, 66, 76], [84, 48, 58], [52, 56, 90], [80, 66, 48], [46, 72, 62]][Math.floor(hash(bx, by) * 6)];
      const tile = (Math.floor(Y / 9) + Math.floor((X + (Math.floor(Y / 9) % 2) * 9) / 18)) % 2;
      let k = 0.8 + tile * 0.14 + (Y % 9 < 3 ? -0.18 : 0) + (r > 0.9 ? 0.15 : 0);
      if (Y % 114 < 6 || X % 132 < 4) k = 0.45;
      c = base.map(v => v * k);
    }
    img.data.set([c[0], c[1], c[2], 255], (j * N + i) * 4);
  }
  ctx.putImageData(img, 0, 0);
}

/** The odd things lying about. */
function litter(R, ax, ay) {
  const x0 = ax * SIZE, y0 = ay * SIZE;
  for (let n = 0; n < 150; n++) {
    const h = k => hash(ax * 131 + n, ay * 57 + k), x = Math.floor(h(1) * N), y = Math.floor(h(2) * N);
    if (!open(x0 + x * P, y0 + y * P) || !open(x0 + x * P, y0 + (y - 6) * P)) continue;
    const kind = Math.floor(h(3) * 12), c = pick(NEON, n, x);
    if (kind === 0) { R(x, y, 4, 3, '#d8d0c0'); R(x + 1, y + 1, 2, 1, '#8a8478'); } // paper
    else if (kind === 1) { R(x, y, 3, 1, c); R(x + 1, y - 1, 1, 3, c); } // a scrap
    else if (kind === 2) { R(x, y, 2, 2, '#ffd650'); R(x, y, 1, 1, '#fff6c0'); } // a coin
    else if (kind === 3 && n % 4 === 0) { R(x, y, 9, 7, '#1c1428'); for (let k = 1; k < 9; k += 2) R(x + k, y + 1, 1, 5, '#6a6080'); } // a drain
    else if (kind === 4) for (let k = 0; k < 8; k++) R(x + k, y + Math.floor(h(4 + k) * 3 + k / 3), 1, 1, '#241a34'); // a crack
    else if (kind === 5) { R(x, y, 3, 2, '#e0a040'); R(x + 3, y + 1, 2, 1, '#e0a040'); R(x + 1, y - 1, 1, 1, '#6ac860'); } // peel
    else if (kind === 6 && n % 3 === 0) { R(x, y, 7, 3, c + '99'); R(x + 2, y - 1, 3, 5, c + '99'); R(x + 9, y + 2, 2, 1, c + '99'); } // a spill
    else if (kind === 7 && n % 5 === 0) { R(x, y, 8, 7, '#7a5236'); R(x, y, 8, 1, '#a87a50'); R(x, y + 6, 8, 1, '#4a3020'); R(x + 1, y + 3, 6, 1, '#4a3020'); } // a crate
    else if (kind === 8) for (let k = 0; k < 14; k++) R(x + k, y + Math.round(Math.sin(k / 2 + n) * 1.5), 1, 1, '#1c1428'); // a cable
    else if (kind === 9) { R(x, y, 1, 2, '#2a1e3a'); R(x + 3, y + 3, 1, 2, '#2a1e3a'); R(x + 6, y, 1, 2, '#2a1e3a'); } // tracks
    else R(x, y, 1, 1, h(5) < 0.5 ? '#c8b8e0' : '#20182e'); // grit
  }
}

/** Sign writing: little broken strokes, a script nobody here needs to read. */
function sign(R, seed, x, y, col) {
  const n = 3 + Math.floor(hash(seed, 8) * 4);
  for (let k = 0; k < n; k++) for (let b = 0; b < 15; b++) if (hash(seed + k * 7, b) < 0.55) R(x - n * 2 + k * 4 + (b % 3), y + Math.floor(b / 3), 1, 1, col);
}

/** A shop built into the wall: the whole front on the far side; roof, awning and sign on the near side. */
function front(R, s, x, y) {
  const i = s.i, wall = pick(WALL, i, 1), neon = pick(NEON, i, 2), w = 29, X = x - 14;
  if (s.side < 0) {
    const tall = 46 + Math.floor(hash(i, 4) * 26), top = y - tall;
    R(X, top - 1, w + 1, tall + 1, '#140c20'); R(X + 1, top, w - 1, tall, wall); R(X + 1, top, w - 1, 3, '#ffffff2a'); R(X + w - 4, top + 3, 3, tall - 3, '#00000040');
    for (let k = 0; k < tall / 4; k++) R(X + 2 + Math.floor(hash(i, k) * (w - 6)), top + 4 + Math.floor(hash(k, i) * (tall - 8)), 3, 1, '#00000030'); // worn brick
    for (let fy = top + 6; fy < y - 44; fy += 14) for (let fx = X + 4; fx < X + w - 8; fx += 10) {
      const lit = hash(fx + i, fy) < 0.55;
      R(fx - 1, fy - 1, 8, 10, '#140c20'); R(fx, fy, 6, 8, lit ? pick(WARM, i, fx) : '#241a38'); R(fx + 3, fy, 1, 8, '#140c20'); R(fx, fy + 3, 6, 1, '#140c20');
      if (hash(fy, fx) < 0.3) { R(fx - 1, fy + 8, 8, 1, '#c8b8a0'); for (let k = 0; k < 8; k += 2) R(fx - 1 + k, fy + 9, 1, 2, '#8a7a68'); } // a balcony
      if (hash(fx, fy + i) < 0.18) { R(fx - 1, fy + 8, 2, 4, pick(NEON, fx, fy)); R(fx + 2, fy + 9, 3, 3, '#e8e0f0'); } // washing
    }
    R(X + 1, y - 34, w - 1, 9, '#140c20'); sign(R, i, x, y - 32, neon);
    for (let k = 0; k < w - 1; k += 4) { R(X + 1 + k, y - 25, 4, 6, k % 8 ? neon : '#f4f0fa'); R(X + 2 + k, y - 19, 2, 1, k % 8 ? neon : '#f4f0fa'); }
    R(X + 2, y - 18, w - 3, 18, '#1c1230'); R(X + 4, y - 16, 8, 16, '#0e0818'); R(X + 10, y - 9, 1, 2, '#ffd650');
    R(X + 13, y - 16, 13, 9, '#ffc46a55');
    R(X + 12, y - 8, 15, 8, '#6a4a3a'); R(X + 12, y - 8, 15, 2, '#a87a50');
    goods(R, s, X + 15, y - 16);
    R(X + 1, y - 17, 1, 3, '#140c20'); R(X - 1, y - 14, 4, 5, '#e04050'); R(X, y - 13, 2, 3, '#ffb060'); // a lantern
    if (i % 4 === 0) { R(X + w - 6, top + 4, 6, 26, '#140c20'); R(X + w - 5, top + 5, 4, 24, neon); for (let k = 0; k < 5; k++) R(X + w - 4, top + 7 + k * 4, 2, 2, '#140c20'); } // a hanging sign
    if (i % 7 === 0) for (let k = top + 2; k < y - 20; k++) R(X + 2, k, 1, 1, '#9a9ab0'); // a pipe
  } else {
    R(X, y - 1, w + 1, 38, '#140c20'); R(X + 1, y + 12, w - 1, 24, wall);
    for (let k = 14; k < 34; k += 4) R(X + 1, y + k, w - 1, 1, '#00000040');
    for (let k = 0; k < w - 1; k += 4) { R(X + 1 + k, y + 3, 4, 8, k % 8 ? neon : '#f4f0fa'); R(X + 2 + k, y + 2, 2, 1, k % 8 ? neon : '#f4f0fa'); }
    R(X + 2, y - 1, w - 3, 4, '#6a4a3a'); goods(R, s, X + 9, y - 8);
    R(X + 2, y + 16, w - 3, 9, '#140c20'); sign(R, i, x, y + 18, neon);
    if (i % 3 === 0) { R(X + 5, y + 27, 7, 6, '#4a4a5e'); R(X + 6, y + 28, 5, 1, '#9a9ab0'); }
    if (i % 5 === 0) { R(X + 19, y + 28, 1, 6, '#9a9ab0'); R(X + 17, y + 27, 5, 1, neon); }
  }
}
/** What lies on the counter. */
function goods(R, s, x, y) {
  if (s.kind === 'jobs') { for (let k = 0; k < 3; k++) { R(x + k * 4, y + 2 + (k % 2), 4, 6, '#c89a60'); R(x + k * 4 + 1, y + 2 + (k % 2), 1, 6, '#e04050'); } return; }
  if (s.kind === 'buyer') { R(x + 1, y + 7, 11, 1, '#ffd650'); R(x + 6, y + 2, 1, 6, '#ffd650'); R(x, y + 4, 4, 2, '#70d8e8'); R(x + 9, y + 4, 4, 2, '#e88ab0'); return; }
  icon(R, s.good, x, y);
}

function square(ax, ay) {
  const key = `${ax},${ay}`;
  let c = squares.get(key);
  if (c) { squares.delete(key); squares.set(key, c); return c; }
  c = canvasOf(N, N);
  const ctx = c.getContext('2d'), x0 = ax * SIZE, y0 = ay * SIZE, R = painter(ctx, 1);
  groundPixels(ctx, x0, y0);
  litter(R, ax, ay);
  for (const s of SHOPS) {
    if (s.stall || s.x < x0 - 60 || s.x > x0 + SIZE + 60 || s.y < y0 - 140 || s.y > y0 + SIZE + 240) continue;
    front(R, s, Math.round((s.x - x0) / P), Math.round((s.y - y0) / P));
  }
  squares.set(key, c);
  if (squares.size > 36) squares.delete(squares.keys().next().value);
  return c;
}

export function paintAuction(g, ws, cx, cy) {
  const ctx = g.ctx, was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  g.color(24, 16, 36); g.fill(0, 0, W, H);
  for (let ay = Math.floor(cy / SIZE); ay <= Math.floor((cy + H) / SIZE); ay++) for (let ax = Math.floor(cx / SIZE); ax <= Math.floor((cx + W) / SIZE); ax++) {
    if (ax < 0 || ay < 0 || ax * SIZE >= MW || ay * SIZE >= MH) continue;
    ctx.drawImage(square(ax, ay), ax * SIZE - cx, ay * SIZE - cy, SIZE, SIZE);
  }
  ctx.imageSmoothingEnabled = was;
}

// ---- THE OUROTH: five small beings that fit together into one ----
const SC = 0.5, GW = 21, GH = 30;
const PARTS = [
  [[2, 2], [6, 0], [8, 8], [14, 13], [20, 14], [26, 13], [32, 8], [34, 0], [38, 2], [37, 12], [30, 19], [22, 21], [18, 21], [10, 19], [3, 12]],
  [[18, 21], [22, 21], [24, 28], [24, 36], [21, 42], [19, 42], [16, 36], [16, 28]],
  [[10, 19], [18, 21], [16, 28], [16, 36], [19, 42], [12, 40], [6, 34], [0, 37], [4, 30], [6, 24]],
  [[30, 19], [22, 21], [24, 28], [24, 36], [21, 42], [28, 40], [34, 34], [40, 37], [36, 30], [34, 24]],
  [[12, 40], [19, 42], [21, 42], [28, 40], [25, 45], [28, 53], [24, 50], [23, 46], [22, 56], [20, 49], [18, 55], [17, 46], [14, 52], [12, 51], [15, 45]]];
const inside = (p, x, y) => { let h = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) h = !h; } return h; };
let bodies = null;
/** Six individuals: each a whole body and its five pieces, with their own ridges and freckles. */
function build() {
  const taken = new Set(), cells = PARTS.map(p => {
    const c = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!taken.has(x + ',' + y) && inside(p, (x + 0.5) / SC, (y + 0.5) / SC)) { taken.add(x + ',' + y); c.push([x, y]); }
    return c;
  });
  bodies = [0, 1, 2, 3, 4, 5].map(v => {
    const [edgeC, litC, lowC, dimC, baseC, ribC] = [['#241a52', '#a594f4', '#453794', '#5646aa', '#6a58c8', '#8474dc'], ['#1a2450', '#8cacf0', '#34488c', '#4258a2', '#506cc0', '#6c88d4'], ['#38184c', '#cc90ea', '#642e86', '#78409c', '#9050b8', '#a86acc']][v % 3];
    const parts = cells.map((c, n) => {
      const x0 = Math.min(...c.map(q => q[0])), y0 = Math.min(...c.map(q => q[1])), x1 = Math.max(...c.map(q => q[0])), y1 = Math.max(...c.map(q => q[1]));
      const set = new Set(c.map(q => q.join())), has = (x, y) => set.has(x + ',' + y);
      const img = canvasOf((x1 - x0 + 3) * P, (y1 - y0 + 3) * P), ctx = img.getContext('2d');
      const R = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect((x - x0 + 1) * P, (y - y0 + 1) * P, P, P); };
      for (const [x, y] of c) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + dx, y + dy)) R(x + dx, y + dy, edgeC);
      for (const [x, y] of c) {
        const lit = !has(x, y - 1) || !has(x - 1, y - 1), low = !has(x, y + 1) || !has(x + 1, y + 1) || !has(x + 2, y + 1), h = hash(x * 31 + v, y * 17 + n);
        let col = lit ? litC : low ? lowC : (x - x0) > (x1 - x0) * 0.6 && (x + y) % 2 ? dimC : baseC;
        const rib = (y + Math.round(Math.abs(x - 10) * (0.4 + (v % 3) * 0.3))) % (4 + (v % 2)) === 0; // ridges bent round the middle
        if (!lit && !low && rib) col = ribC;
        if (!lit && !low && !rib && h < 0.07) col = '#c8bcff'; // freckles
        if (!lit && !low && h > 0.93) col = '#362878'; // pores
        R(x, y, col);
      }
      return { img, x: (x0 - 1) * P, y: (y0 - 1) * P };
    });
    const whole = canvasOf((GW + 2) * P, (GH + 2) * P), ctx = whole.getContext('2d');
    for (const p of parts) ctx.drawImage(p.img, p.x + P, p.y + P);
    return { parts, whole };
  });
}
/** The one eye: a dark hollow with a single ember loose in it. It shuts to a seam. */
function eye(ctx, x, y, clock, k) {
  const R = (gx, gy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + gx * P, y + gy * P, w * P, h * P); };
  if ((clock + k * 67) % 260 < 9) { R(-3, 0, 7, 1, '#241a52'); R(-1, 0, 3, 1, '#c8862a'); return; }
  [[-1, 3], [-2, 5], [-3, 7], [-2, 5], [-1, 3]].forEach(([dx, w], j) => R(dx, j - 2, w, 1, '#140c26'));
  const ex = Math.round(Math.sin(clock * 0.025 + k) * 1.6), ey = Math.round(Math.sin(clock * 0.041 + k * 2) * 0.8);
  R(ex - Math.sign(Math.cos(clock * 0.025 + k)), ey, 1, 1, '#a8501c'); // where it has just been
  R(ex, ey - 1, 1, 3, '#ffa428'); R(ex - 1, ey, 3, 1, '#ffa428'); R(ex, ey, 1, 1, '#fff6c0');
}
const EYE = { x: 10 * P, y: 8 * P };
/** A whole one, its foot at (x, y). */
function whole(ctx, x, y, k, clock) {
  const b = bodies[k % 6], lift = P * (3 + Math.round(Math.sin(clock * 0.05 + k)));
  const X = Math.round((x - 10 * P) / P) * P, Y = Math.round((y - GH * P - lift) / P) * P;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X + 3 * P, Math.round(y) - P, 14 * P, 2 * P);
  ctx.drawImage(b.whole, X - P, Y - P);
  eye(ctx, X + EYE.x, Y + EYE.y, clock, k);
}
/** The five of one, gone their own ways. */
function scattered(ctx, x, y, k, clock) {
  const b = bodies[k % 6], spots = [[0, -40], [8, -2], [-30, -12], [30, -6], [-6, -16]];
  b.parts.forEach((p, i) => {
    const X = Math.round((x + spots[i][0] * 1.2 + Math.sin(clock * 0.03 + i * 2 + k) * 8 - p.img.width / 2) / P) * P;
    const Y = Math.round((y + spots[i][1] - p.img.height - Math.abs(Math.sin(clock * 0.1 + i + k)) * 9) / P) * P;
    ctx.drawImage(p.img, X, Y);
    if (i === 0) eye(ctx, X + EYE.x - p.x, Y + EYE.y - p.y, clock, k);
  });
}

// ---- the stands, and everyone ----
const stands = new Map();
function stand(s) {
  const key = `${s.kind === 'shop' ? s.good : s.kind}|${s.i % 7}|${s.side}`;
  if (stands.has(key)) return stands.get(key);
  const c = canvasOf(34 * P, 52 * P), R = painter(c.getContext('2d'), P), neon = NEON[s.i % 7];
  const far = s.side < 0, roof = far ? 0 : 42, table = far ? 37 : 30;
  for (const px of [1, 31]) R(px, far ? 6 : 34, 2, far ? 40 : 14, '#2a1c3a');
  for (let k = 0; k < 8; k++) { R(1 + k * 4, roof, 4, 6, k % 2 ? neon : '#f4f0fa'); R(2 + k * 4, roof + 6, 2, 2, k % 2 ? neon : '#f4f0fa'); }
  R(1, roof, 32, 1, '#ffffff66');
  R(1, table, 32, 13, '#140c20'); R(2, table + 1, 30, 11, '#6a4a3a'); R(2, table + 1, 30, 2, '#a87a50');
  for (let k = 4; k < 30; k += 5) R(k, table + 3, 1, 9, '#4a3020');
  R(3, table + 5, 3, 3, neon); R(27, table + 6, 4, 2, '#e8d8a0');
  goods(R, s, 6, table - 7);
  goods(R, s, 19, table - 6);
  stands.set(key, c);
  return c;
}

export function standingAuction(g, ws, cx, cy) {
  if (!bodies) build();
  const out = [], clock = ws.clock, ctx = g.ctx;
  const seen = (x, y) => x > cx - 90 && x < cx + W + 90 && y > cy - 40 && y < cy + H + 170;
  for (const s of SHOPS) {
    if (!s.stall || !seen(s.x, s.y)) continue;
    out.push({ id: `au shop ${s.i}`, y: s.y, draw: () => apart(`au shop ${s.i}`, () => {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy), top = y - (s.side < 0 ? 150 : 118);
      if (s.side < 0) { whole(ctx, x, y - 14, s.i, clock); ctx.drawImage(stand(s), x - 17 * P, top); }
      else { ctx.drawImage(stand(s), x - 17 * P, top); whole(ctx, x, y + 56, s.i, clock); }
    }) });
  }
  for (let i = 0; i < WALKERS; i++) {
    const w = walkerAt(i, clock);
    if (!seen(w.x, w.y)) continue;
    out.push({ id: `au walker ${i}`, y: w.y, draw: () => apart(`au walker ${i}`, () => (i % 5 === 2 ? scattered : whole)(ctx, w.x - cx, w.y - cy, i, clock)) });
  }
  return out;
}

/** Lanterns strung over the street, the traders calling, your purse, and the way to the door your parcel is for. */
export function shadeAuction(g, ws, x, y, clock, player) {
  const cx = player.x - x, cy = player.y - y, ctx = g.ctx;
  const R = (px, py, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(px / P) * P, Math.round(py / P) * P, w, h); };
  for (let n = 30; n < LINE.length; n += 46) { // a string of lanterns, across from wall to wall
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
    const px = s.x - cx, py = s.y - cy - (s.side < 0 ? 140 : 40);
    if (px < 80 || px > W - 80 || py < 70 || py > H - 40 || Math.hypot(px - x, py - y) < 90) continue;
    const t = CRIES[(s.i + Math.floor(clock / 1800)) % CRIES.length], tw = textWidth(t, 1) + 12;
    calls++;
    R(px - tw / 2 - 3, py - 3, tw + 6, 21, '#140c20'); R(px - tw / 2, py, tw, 15, '#f4f0fa'); R(px - 3, py + 18, 9, 6, '#f4f0fa');
    g.text(t, Math.round(px - tw / 2 + 6), Math.round(py + 4), 1, rgb(30, 16, 44));
  }
  const marks = `${player.marks ?? START_MARKS} MARKS`, mw = textWidth(marks, 2);
  g.color(20, 14, 32); g.fill(Math.round(W / 2 - mw / 2) - 15, 11, mw + 30, 32);
  g.color(48, 34, 68); g.fill(Math.round(W / 2 - mw / 2) - 12, 14, mw + 24, 26);
  g.text(marks, Math.round(W / 2 - mw / 2), 20, 2, rgb(255, 214, 80));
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
