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
const WALL = ['#dcc49c', '#c08a6a', '#9aa88a', '#8aa4a0', '#d0a86a', '#ccb4a4', '#b89a80', '#e4d4b4'];
const AWNING = ['#b85a48', '#4a7a78', '#c89038', '#6a8454', '#a86a50', '#587088'];
const CREAM = '#f0e2c4', DARK = '#3a2418', WOOD = '#8a5a3c', TRIM = '#b0825a';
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

const smooth = (x, y, s, seed) => {
  const i = Math.floor(x / s), j = Math.floor(y / s), fx = x / s - i, fy = y / s - j, v = (a, b) => hash(a + seed, b - seed);
  return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy;
};

/** Sand in the street, soft ripples in it; old clay roofs, darker, round about. */
function groundPixels(ctx, x0, y0) {
  const img = ctx.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = x0 + i * P, Y = y0 + j * P, r = hash(X, Y);
    let c;
    if (open(X, Y)) {
      const tone = smooth(X, Y, 190, 7), drift = smooth(X, Y, 70, 31), ripple = Math.sin(Y / 8 + Math.sin(X / 55) * 2 + drift * 9);
      let k = 0.93 + tone * 0.13 + (ripple > 0.86 && tone > 0.4 ? 0.055 : ripple < -0.92 && tone > 0.4 ? -0.05 : 0) + (r > 0.965 ? 0.09 : r < 0.03 ? -0.1 : 0);
      if (!open(X, Y - 15)) k *= 0.72; // the shadow under the wall
      c = (drift > 0.6 ? [226, 196, 142] : drift < 0.35 ? [206, 170, 118] : [217, 183, 130]).map(v => v * k);
    } else {
      const bx = Math.floor((X + smooth(0, Y, 200, 3) * 120) / 190), by = Math.floor(Y / 156);
      const base = [[122, 82, 68], [104, 84, 70], [132, 98, 72], [94, 86, 82]][Math.floor(hash(bx, by) * 4)];
      const k = Y % 156 < 6 || X % 190 < 6 ? 0.6 : Y % 18 < 3 ? 0.88 : 1;
      c = base.map(v => v * k);
    }
    img.data.set([c[0], c[1], c[2], 255], (j * N + i) * 4);
  }
  ctx.putImageData(img, 0, 0);
}

/** A few things lying in the sand: pebbles, a pot, a mat, a dropped coin. */
function litter(R, ax, ay) {
  const x0 = ax * SIZE, y0 = ay * SIZE;
  for (let n = 0; n < 34; n++) {
    const h = k => hash(ax * 131 + n, ay * 57 + k), x = Math.floor(h(1) * N), y = Math.floor(h(2) * N);
    if (!open(x0 + x * P, y0 + y * P) || !open(x0 + x * P, y0 + (y - 10) * P)) continue;
    const kind = Math.floor(h(3) * 10), s = 2 + Math.floor(h(4) * 4);
    if (kind < 5) { R(x, y + 1, s + 1, s - 1, '#00000030'); R(x, y, s, s - 1, '#a88c68'); R(x, y, s - 1, 1, '#d0b890'); } // a pebble
    else if (kind === 5) { R(x, y, 2, 2, '#e8b838'); R(x, y, 1, 1, '#fff0b0'); } // a coin
    else if (kind === 6 && h(5) < 0.3) { R(x, y, 10 + s * 2, 7 + s, pick(AWNING, n, x)); R(x + 2, y + 2, 6 + s * 2, 3 + s, '#00000018'); R(x + 1, y + 1, 8 + s * 2, 1, CREAM); } // a mat
    else if (kind === 7 && h(5) < 0.4) { R(x, y + s + 3, s + 4, 2, '#00000038'); R(x, y, s + 2, s + 3, '#b06a48'); R(x, y, s + 2, 1, '#d89068'); R(x + 1, y - 1, s, 1, DARK); } // a pot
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
function front(R, s, x, y) {
  const i = s.i, w = s.w, X = x - Math.floor(w / 2), wall = pick(WALL, i, 1), col = pick(AWNING, i, 2);
  if (s.side < 0) {
    const tall = s.h, top = y - tall, roof = Math.floor(hash(i, 4) * 4);
    if (roof === 1) for (let k = 0; k < 4; k++) { R(X + k * 4 + 3, top - 4 - k * 3, w - 6 - k * 8, 4, DARK); R(X + k * 4 + 4, top - 3 - k * 3, w - 8 - k * 8, 3, '#8a5a48'); } // peaked
    if (roof === 2) for (const [dw, up] of [[w - 10, 4], [w - 18, 8], [w - 30, 11]]) if (dw > 4) { R(x - dw / 2 - 1, top - up - 1, dw + 2, 5, DARK); R(x - dw / 2, top - up, dw, 4, col); } // domed
    R(X, top - 1, w, tall + 1, DARK); R(X + 1, top, w - 2, tall, wall); R(X + 1, top, w - 2, 2, '#ffffff40'); R(X + w - 5, top + 2, 4, tall - 2, '#00000028');
    if (roof === 3) for (let k = 1; k < w - 5; k += 8) { R(X + k, top - 4, 5, 4, DARK); R(X + k + 1, top - 3, 3, 3, wall); } // battlements
    R(X - 1, top + 3, w + 2, 2, TRIM);
    const step = 16 + Math.floor(hash(i, 5) * 8), wide = 7 + Math.floor(hash(i, 6) * 5), tallw = 9 + Math.floor(hash(i, 7) * 5), across = Math.max(1, Math.floor((w - 6) / (wide + 5)));
    for (let fy = top + 10; fy < y - 40 - tallw; fy += step) for (let k = 0; k < across; k++) {
      const fx = X + Math.round((w - across * wide) / (across + 1) * (k + 1) + wide * k);
      R(fx - 1, fy - 1, wide + 2, tallw + 2, DARK); R(fx, fy, wide, tallw, hash(fx + i, fy) < 0.4 ? '#f8d888' : '#4a3848'); R(fx + (wide >> 1), fy, 1, tallw, DARK);
      R(fx - 2, fy + tallw + 1, wide + 4, 2, CREAM);
      if (i % 2) R(fx + 1, fy - 3, wide - 2, 2, DARK); // an arch
    }
    R(X + 3, y - 38, w - 6, 9, DARK); sign(R, i, x, y - 36, CREAM);
    R(X + 3, y - 20, w - 6, 20, '#4a2c22'); R(X + 5, y - 18, 10, 18, '#2a1810'); R(X + 12, y - 9, 1, 2, '#e8b838');
    R(X + 18, y - 17, w - 23, 12, '#f8d88866'); R(X + 17, y - 6, w - 21, 6, WOOD); R(X + 17, y - 6, w - 21, 1, TRIM);
    goods(R, s, X + w - 18, y - 14);
    awning(R, X, y - 27, w, 6, col);
  } else {
    const deep = 30 + (s.h >> 2);
    R(X, y - 1, w, deep + 2, DARK); R(X + 1, y + 10, w - 2, deep - 10, wall);
    for (let k = 16; k < deep - 2; k += 5) R(X + 1, y + k, w - 2, 1, '#00000030');
    awning(R, X + 1, y + 1, w - 2, 8, col);
    R(X + 4, y + 17, w - 8, 10, DARK); sign(R, i, x, y + 19, CREAM);
    if (i % 3 === 0 && deep > 40) { R(X + 6, y + deep - 12, 9, 9, '#8a7a70'); R(X + 7, y + deep - 11, 7, 2, '#c8b8a8'); }
  }
}/** What lies on the counter. */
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
    if (s.stall || s.x < x0 - 150 || s.x > x0 + SIZE + 150 || s.y < y0 - 200 || s.y > y0 + SIZE + 480) continue;
    front(R, s, Math.round((s.x - x0) / P), Math.round((s.y - y0) / P));
  }
  squares.set(key, c);
  if (squares.size > 36) squares.delete(squares.keys().next().value);
  return c;
}

export function paintAuction(g, ws, cx, cy) {
  const ctx = g.ctx, was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  g.color(94, 66, 56); g.fill(0, 0, W, H);
  for (let ay = Math.floor(cy / SIZE); ay <= Math.floor((cy + H) / SIZE); ay++) for (let ax = Math.floor(cx / SIZE); ax <= Math.floor((cx + W) / SIZE); ax++) {
    if (ax < 0 || ay < 0 || ax * SIZE >= MW || ay * SIZE >= MH) continue;
    ctx.drawImage(square(ax, ay), ax * SIZE - cx, ay * SIZE - cy, SIZE, SIZE);
  }
  ctx.imageSmoothingEnabled = was;
}

// ---- THE OUROTH: five small beings that fit together into one ----
const SIZES = [0.44, 0.5, 0.57, 0.64], KINDS = SIZES.length * 3;
const PARTS = [
  [[2, 2], [6, 0], [8, 8], [14, 13], [20, 14], [26, 13], [32, 8], [34, 0], [38, 2], [37, 12], [30, 19], [22, 21], [18, 21], [10, 19], [3, 12]],
  [[18, 21], [22, 21], [24, 28], [24, 36], [21, 42], [19, 42], [16, 36], [16, 28]],
  [[10, 19], [18, 21], [16, 28], [16, 36], [19, 42], [12, 40], [6, 34], [0, 37], [4, 30], [6, 24]],
  [[30, 19], [22, 21], [24, 28], [24, 36], [21, 42], [28, 40], [34, 34], [40, 37], [36, 30], [34, 24]],
  [[12, 40], [19, 42], [21, 42], [28, 40], [25, 45], [28, 53], [24, 50], [23, 46], [22, 56], [20, 49], [18, 55], [17, 46], [14, 52], [12, 51], [15, 45]]];
const inside = (p, x, y) => { let h = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) h = !h; } return h; };
let bodies = null;
/** Twelve individuals: four sizes in three colours, each a whole body and its five pieces, with their own markings. */
function build() {
  const cut = SC => {
    const GW = Math.ceil(42 * SC), GH = Math.ceil(58 * SC), taken = new Set();
    return { GW, GH, cells: PARTS.map(p => {
      const c = [];
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!taken.has(x + ',' + y) && inside(p, (x + 0.5) / SC, (y + 0.5) / SC)) { taken.add(x + ',' + y); c.push([x, y]); }
      return c;
    }) };
  };
  const cuts = SIZES.map(cut);  bodies = Array.from({ length: KINDS }, (_, v) => {
    const SC = SIZES[v % 4], { GW, GH, cells } = cuts[v % 4];
    const [edgeC, litC, lowC, dimC, baseC, ribC] = [['#1c0c48', '#b49cff', '#4a2cb0', '#5a38c8', '#7048e8', '#9478ff'], ['#08184c', '#90c4ff', '#1c44a8', '#2454c4', '#306ce4', '#5c98ff'], ['#3c0840', '#ff9ce8', '#8c1c90', '#a428a8', '#c838c8', '#ec6ce0']][v % 3];
    const parts = cells.map((c, n) => {
      const x0 = Math.min(...c.map(q => q[0])), y0 = Math.min(...c.map(q => q[1])), x1 = Math.max(...c.map(q => q[0])), y1 = Math.max(...c.map(q => q[1]));
      const set = new Set(c.map(q => q.join())), has = (x, y) => set.has(x + ',' + y);
      const img = canvasOf((x1 - x0 + 3) * P, (y1 - y0 + 3) * P), ctx = img.getContext('2d');
      const R = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect((x - x0 + 1) * P, (y - y0 + 1) * P, P, P); };
      for (const [x, y] of c) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + dx, y + dy)) R(x + dx, y + dy, edgeC);
      for (const [x, y] of c) {
        const lit = !has(x, y - 1) || !has(x - 1, y - 1), low = !has(x, y + 1) || !has(x + 1, y + 1) || !has(x + 2, y + 1), h = hash(x * 31 + v, y * 17 + n);
        let col = lit ? litC : low ? lowC : (x - x0) > (x1 - x0) * 0.6 && (x + y) % 2 ? dimC : baseC;
        const rib = (y + Math.round(Math.abs(x - GW / 2) * (0.4 + (v % 3) * 0.3))) % (4 + (v % 2)) === 0; // ridges bent round the middle
        if (!lit && !low && rib) col = ribC;
        if (!lit && !low && !rib && h < 0.07) col = '#c8bcff'; // freckles
        if (!lit && !low && h > 0.93) col = '#362878'; // pores
        R(x, y, col);
      }
      return { img, x: (x0 - 1) * P, y: (y0 - 1) * P };
    });
    const whole = canvasOf((GW + 2) * P, (GH + 2) * P), ctx = whole.getContext('2d');
    for (const p of parts) ctx.drawImage(p.img, p.x + P, p.y + P);
    return { parts, whole, GW, GH, eye: { x: Math.round(20 * SC) * P, y: Math.round(16 * SC) * P } };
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
/** A whole one, its foot at (x, y). */
function whole(ctx, x, y, k, clock) {
  const b = bodies[k % KINDS], lift = P * (3 + Math.round(Math.sin(clock * 0.05 + k)));
  const X = Math.round((x - b.GW * P / 2) / P) * P, Y = Math.round((y - b.GH * P - lift) / P) * P;
  ctx.fillStyle = 'rgba(60,30,10,0.35)'; ctx.fillRect(X + 3 * P, Math.round(y) - P, (b.GW - 6) * P, 3 * P);
  ctx.drawImage(b.whole, X - P, Y - P);
  eye(ctx, X + b.eye.x, Y + b.eye.y, clock, k);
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
/** A stand, its own width and height: on the far side a roofed counter, on the near side a low table (so nobody is hidden). */
function stand(s) {
  if (stands.has(s.i)) return stands.get(s.i);
  const far = s.side < 0, w = s.w, h = far ? s.h : 22 + (s.h - 46) / 2 | 0, c = canvasOf((w + 6) * P, (h + 6) * P);
  const R = painter(c.getContext('2d'), P), col = pick(AWNING, s.i, 9), x = 3, table = far ? h - 16 : 4, low = far ? 16 : h - 6;
  if (far) {
    for (const px of [x + 1, x + w - 3]) { R(px - 1, 8, 4, h - 8, DARK); R(px, 8, 2, h - 8, WOOD); }
    const roof = Math.floor(hash(s.i, 12) * 3);
    if (roof === 0) awning(R, x, 3, w, 9, col);
    else if (roof === 1) for (let k = 0; k < 3; k++) awning(R, x + 8 - k * 4, 2 + k * 3, w - 16 + k * 8, 3, col); // a peaked tent
    else { R(x - 1, 2, w + 2, 13, DARK); R(x, 3, w, 11, col); R(x, 3, w, 2, '#ffffff40'); sign(R, s.i, x + (w >> 1), 7, CREAM); }
    if (s.i % 2) for (let k = 8; k < w - 6; k += 11) { R(x + k, 14, 1, 4, DARK); R(x + k - 2, 18, 5, 6, DARK); R(x + k - 1, 19, 3, 4, k % 22 ? '#d86040' : '#e8b040'); } // things hung up
  }
  R(x - 1, table - 1, w + 2, low + 2, DARK); R(x, table, w, low, WOOD); R(x, table, w, 3, TRIM);
  for (let k = 7; k < w - 2; k += 8) R(x + k, table + 4, 1, low - 5, '#5a3828');
  R(x + 2, table + 6, w - 4, Math.max(2, low - 10), pick(AWNING, s.i, 10)); R(x + 2, table + 6, w - 4, 1, CREAM);
  for (let k = 3, n = 0; k + 9 < w; k += 11 + Math.floor(hash(s.i, n + 20) * 4), n++) { R(x + k - 1, table - 1, 10, 3, '#5a3828'); goods(R, s, x + k, table - 7); }
  stands.set(s.i, c);
  return c;
}
export function standingAuction(g, ws, cx, cy) {
  if (!bodies) build();
  const out = [], clock = ws.clock, ctx = g.ctx;
  const seen = (x, y) => x > cx - 130 && x < cx + W + 130 && y > cy - 60 && y < cy + H + 210;
  for (const s of SHOPS) {
    if (!s.stall || !seen(s.x, s.y)) continue;
    out.push({ id: `au shop ${s.i}`, y: s.y, draw: () => apart(`au shop ${s.i}`, () => {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy), img = stand(s), left = x - img.width / 2;
      if (s.side < 0) { whole(ctx, x, y - 16, s.i, clock); ctx.drawImage(img, left, y + 3 * P - img.height); }
      else { ctx.drawImage(img, left, y - 7 * P); whole(ctx, x + (s.i % 2 ? 1 : -1) * s.w, y + 44, s.i, clock); }
    }) });
  }  for (let i = 0; i < WALKERS; i++) {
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
