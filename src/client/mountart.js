// THE MOUNTS of Stormloom, drawn like the cloud people (aeroart.js folkArt) but simpler and cuter: a few big blunt,
// rounded-square lumps (not circles) in clean tones lit from the top left, a one-pixel outline in a darker shade of
// each colour, 3 px dots like the Mytochorpsis. Big eyes, little detail.

import { picture, DYE_COUNT } from './mytoart.js';

const S = 3;
const made = new Map();
const lot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A tiny grid-painter: `draw` gets put/line/heap and the result is cached as a canvas of w*S by h*S. */
function sprite(key, w, h, draw) {
  if (made.has(key)) return made.get(key);
  const grid = Array.from({ length: h }, () => Array(w).fill(null));
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) grid[y][x] = c; };
  const line = (x0, y0, x1, y1, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2 + 1; for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  const rect = (x, y, rw, rh, c) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) put(x + i, y + j, c); };
  /** A heap of blunt rounded-square lumps [x, y, across, down] (later ones lie on top), in tones T (light to dark) and an outline `ol`. */
  const heap = (puffs, T, ol, seed = 1) => {
    const L = puffs.map(([x, y, a, b], n) => [x + (lot(seed, n) - 0.5) * 0.8, y + (lot(n, seed) - 0.5) * 0.8, a, b]);
    const sq = (x, y, a, b) => (Math.abs(x / a) ** 3.2) + (Math.abs(y / b) ** 3.2);
    const at = (x, y) => { for (let n = L.length - 1; n >= 0; n--) { const [px, py, a, b] = L[n]; if (sq(x - px, y - py, a, b) <= 1) return n; } return -1; };
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const n = at(i, j);
      if (n < 0) { if (ol && (at(i + 1, j) >= 0 || at(i - 1, j) >= 0 || at(i, j + 1) >= 0 || at(i, j - 1) >= 0)) put(i, j, ol); continue; }
      const [px, py, a, b] = L[n], nx = (i - px) / a, ny = (j - py) / b, d = nx * nx + (ny + 0.3) ** 2;
      put(i, j, T[ny > 0.5 && d > 0.85 ? 3 : d < 0.3 ? 0 : d < 0.85 ? 1 : 2]);
    }
  };
  draw({ put, line, rect, heap, w, h });
  const c = Object.assign(document.createElement('canvas'), { width: w * S, height: h * S }), ctx = c.getContext('2d');
  grid.forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(x * S, y * S, S, S); } }));
  made.set(key, c);
  return c;
}
/** Draws a sprite with its anchor (ox, oy), in grid cells, at (x, y), mirrored to face left. */
const stamp = (ctx, c, x, y, ox, oy, flip) => {
  ctx.save(); ctx.translate(Math.round(x / S) * S, Math.round(y / S) * S); if (flip) ctx.scale(-1, 1); ctx.drawImage(c, -ox * S, -oy * S); ctx.restore();
};
const pixDisc = (ctx, cx, cy, r, c) => { ctx.fillStyle = c; for (let y = -r; y <= r; y += S) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) / S) * S; ctx.fillRect(Math.round((cx - w) / S) * S, Math.round((cy + y) / S) * S, w * 2 + S, S); } };
const DARK = '#2c1c40';
/** A big cute eye: a 2 by 3 block with a white glint at the top left. */
const eye = (put, x, y) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) put(x + i, y + j, DARK); put(x, y, '#ffffff'); put(x + 1, y + 2, '#7c5c9c'); };

// ---------------------------------------------------------------- the Wooldrake
const WOOL = [['#ffffff', '#faf4ff', '#e8def6', '#cdbde8'], '#8a76bc'];
const SKIN = [['#fff4e4', '#f8e0c4', '#e4c0a0', '#bc9070'], '#8a5c4c'];
const PINK = [['#ffe4f0', '#ffbcd8', '#f490b8', '#c85c8c'], '#8c3c64'];
const GOLD = [['#fff4cc', '#f6dc90', '#dcb460', '#a88040'], '#6c4c24'];
const GW = 54, GH = 44, AX = 27, AY = 40; // grid size and the anchor (between its feet)
function drakeBack(flap) { // two small cotton wings on the back
  return sprite('wd-back' + flap, GW, GH, ({ heap }) => {
    const up = flap ? -2 : 0;
    heap([[34, 7 + up, 4, 3.4]], PINK[0], PINK[1], 2); heap([[19, 7 + up, 4, 3.4]], PINK[0], PINK[1], 3);
  });
}
function drakeFront(step, blink) {
  return sprite('wd-front' + step + blink, GW, GH, ({ put, line, rect, heap }) => {
    for (const [x, off, sd] of [[19, step === 1 ? -1 : 0, 6], [34, step === 3 ? -1 : 0, 7]]) { // stubby legs
      heap([[x, 36 + off, 3.8, 4]], SKIN[0], SKIN[1], sd); rect(x - 3, 39 + off, 7, 1, '#4c3458');
    }
    heap([[4, 27, 3.6, 3.6]], PINK[0], PINK[1], 8); put(2, 25, '#ffffff'); put(3, 25, '#ffe4f0'); // a round pink tail
    // the fleece: one big blunt heap with a few bumps along the top
    heap([[26, 22, 18, 13], [11, 20, 6, 7], [41, 20, 6, 7], [26, 9, 9, 4.4], [17, 10, 5, 4], [35, 10, 5, 4], [26, 32, 13, 4]], WOOL[0], WOOL[1], 11);
    // the face: a small blunt cream head low on the front, big dark eyes, pink cheeks, a tiny nose and two little gold horns
    heap([[38, 15, 2.4, 2.6]], GOLD[0], GOLD[1], 3); heap([[47, 15, 2.4, 2.6]], GOLD[0], GOLD[1], 4);
    heap([[42, 26, 8, 7]], SKIN[0], SKIN[1], 9);
    if (blink) { line(38, 25, 40, 25, DARK); line(44, 25, 46, 25, DARK); } else { eye(put, 38, 23); eye(put, 45, 23); }
    rect(36, 28, 3, 2, PINK[0][1]); rect(46, 28, 3, 2, PINK[0][1]); put(41, 28, '#7c4c4c'); put(42, 28, '#7c4c4c'); line(41, 30, 43, 30, '#7c4c4c');
  });
}
/** A Wooldrake standing at (x, y) (between its feet), optionally with one of the people riding it (dye 0..). */
export function wooldrake(ctx, x, y, clock, flip = false, rider = -1, moving = false) {
  const step = moving ? Math.floor(clock / 8) % 4 : 0, bob = moving && step % 2 ? S : 0, flap = Math.floor(clock / 16) % 2, blink = clock % 220 > 212 ? 1 : 0;
  ctx.fillStyle = 'rgba(40,26,60,0.22)'; ctx.fillRect(Math.round(x - 48), Math.round(y - 6), 96, 9); ctx.fillRect(Math.round(x - 39), Math.round(y - 9), 78, 15);
  stamp(ctx, drakeBack(flap), x, y - bob, AX, AY, flip);
  if (rider >= 0) { // seated on top of the fleece, its legs hidden in the wool
    const img = picture(rider % DYE_COUNT, flap ? 2 : 1, 0, false, 1);
    ctx.save(); ctx.translate(Math.round(x / S) * S, Math.round((y - bob) / S) * S); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, (24 - AX) * S - 16 * S, (11 - AY) * S - 31 * S); ctx.restore();
  }
  stamp(ctx, drakeFront(step, blink), x, y - bob, AX, AY, flip);
}

// ---------------------------------------------------------------- the Cloudwing
const BLUE = [['#c4e6ff', '#78b8f0', '#4486d0', '#2c58a0'], '#1c3c80'];
const CLOUD = [['#ffffff', '#f0f5ff', '#d0dcf4', '#a4b4e0'], '#6c80b8'];
const FAR = [['#f0f4ff', '#dce4f8', '#bccaec', '#94a6d4'], '#6c80b0'];
const BW = 44, BH = 40, BX = 18, BY = 37;
function wingLobes(frame, x0, y0) { // four blunt lobes swept back from the shoulder: up, middle, down, or folded
  const rise = [4.4, 2.2, -0.6, 0.2][frame], out = [3.4, 4.4, 4.6, 4.2][frame], l = [];
  for (let i = 0; i < 4; i++) l.push([x0 - i * out - 1, y0 - i * rise, 5.6 - i * 0.8, 3.6 + (frame === 0 ? 1.6 : 0)]);
  return l;
}
function birdPart(part, frame, flying) {
  return sprite(`cw${part}${frame}${flying}`, BW, BH, ({ put, line, rect, heap }) => {
    if (part === 'back') {
      heap(wingLobes(frame, 20, 22).map(([x, y, a, b]) => [x + 3, y - 1.5, a * 0.9, b * 0.9]), FAR[0], FAR[1], 2);
      heap([[7, 26, 5.4, 3.6], [3, 29, 3.4, 2.8]], CLOUD[0], CLOUD[1], 6); // the cloud of a tail
      return;
    }
    if (!flying) for (const x of [15, 22]) { rect(x, 30, 2, 6, '#f0b058'); rect(x - 1, 36, 5, 1, '#c88030'); } // two short orange legs
    heap([[18, 25, 10, 6.4], [27, 21, 5.8, 5.4]], BLUE[0], BLUE[1], 3); // the body: a blunt blue lump
    heap([[27, 26, 5, 4.6], [18, 30, 6, 2.2]], CLOUD[0], CLOUD[1], 9); // a cloud chest and belly
    heap([[28, 14, 3.4, 4.6]], BLUE[0], BLUE[1], 5); // the neck, short and thick
    heap([[28, 8, 6, 5.2]], BLUE[0], BLUE[1], 8); // a blunt head
    heap([[35, 9, 2.6, 1.8]], [['#fff4d8', '#ffe8b8', '#f0d090', '#c8a058'][0], '#ffe8b8', '#f0d090', '#c8a058'], '#8c6c34', 2); // a small beak
    heap([[25, 2, 2.2, 2.4], [29, 1.4, 2.4, 2.6]], CLOUD[0], CLOUD[1], 4); // two tufts on top
    if (frame === 3 && (Math.floor(frame) === 3)) { /* eyes are always open */ }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) put(30 + i, 7 + j, DARK); put(30, 7, '#ffffff'); put(31, 9, '#6c8cc4'); rect(27, 10, 2, 1, '#ff9cb8');
    heap(wingLobes(frame, 22, 21), CLOUD[0], CLOUD[1], 4); // the near wing, on top
  });
}
/** The Cloudwing, anchored where its feet touch the ground (or would). `part`: 'back', 'front' or 'all'. */
export function cloudwing(ctx, x, y, t, flip, flying, part = 'all') {
  const frame = flying ? [0, 1, 2, 1][Math.floor(t / 5) % 4] : (Math.floor(t / 140) % 5 === 4 ? 1 : 3);
  const bob = flying ? Math.round(Math.sin(t * 0.12) * 1.4) * S + 6 : 0;
  if (!flying && part !== 'front') { ctx.fillStyle = 'rgba(30,20,50,0.28)'; ctx.fillRect(Math.round(x - 36), Math.round(y - 5), 72, 8); }
  if (part !== 'front') stamp(ctx, birdPart('back', frame, flying), x, y - bob, BX, BY, flip);
  if (part !== 'back') stamp(ctx, birdPart('front', frame, flying), x, y - bob, BX, BY, flip);
}

// ---------------------------------------------------------------- the Parade Dragon
// body ring: four tones light to dark, an outline, and a bright spine tuft
const RING = [
  [[['#fff0f6', '#ffc4da', '#f294ba', '#c05c8c'], '#7c3860'], '#ffe28c'], [[['#fff4e6', '#ffd6aa', '#f4a874', '#c47040'], '#7c4424'], '#ff9cc4'],
  [[['#fffce4', '#fff2a4', '#ecd05c', '#b0942c'], '#6c5a18'], '#bce8ff'], [[['#f2ffee', '#c4f4bc', '#86cc86', '#4c8860'], '#245238'], '#ffc4e0'],
  [[['#f2fdff', '#acecfa', '#70bee0', '#3c78a4'], '#1e4668'], '#fff0a0'], [[['#f8f4ff', '#d0c4ff', '#9c8cec', '#6450ac'], '#342874'], '#aef0d0'],
];
const BELLY = ['#ffffff', '#fff6ec', '#f8e6d8', '#dcc4b0'];
function ring(k, size) { // one blunt lump of body: a pale belly, three spine nubs, and sometimes a stubby leg
  const [[T, ol], tuft] = RING[k % RING.length], sz = [1, 0.86, 0.72, 0.58][size];
  return sprite(`pd-seg${k % RING.length}${size}${k % 4 === 2}`, 20, 24, ({ put, rect, heap }) => {
    const cx = 10, cy = 14;
    if (size < 3 && k % 4 === 2) { heap([[cx - 3, cy + 8 * sz, 2.4, 3]], T, ol, k); rect(cx - 5, cy + 10 * sz, 5, 1, '#4c3458'); }
    for (const dx of [-3, 0, 3]) { rect(cx + dx - 1, cy - 9 * sz - 2, 3, 3, tuft); rect(cx + dx - 1, cy - 9 * sz + 1, 3, 1, ol); }
    heap([[cx, cy, 8.6 * sz, 8 * sz]], T, ol, k + 2);
    heap([[cx + 1, cy + 5.6 * sz, 5.6 * sz, 1.8 * sz]], BELLY, null, 1);
    put(cx - 3 * sz, cy - 2 * sz, T[3]); put(cx + 2 * sz, cy - 3 * sz, T[3]);
  });
}
const HW = 42, HH = 36;
const PK = RING[0][0];
function headSprite(blink) {
  return sprite('pd-head' + blink, HW, HH, ({ put, line, rect, heap }) => {
    RING.slice(0, 5).forEach(([[T, ol]], i) => heap([[7 - Math.sin(i / 4 * Math.PI) * 2, 11 + i * 4, 4.6, 3.2]], T, ol, i)); // the mane behind: a fan of blunt blocks in the festival colours
    heap([[16, 11, 2.6, 4]], GOLD[0], GOLD[1], 3); heap([[24, 10, 2.6, 4.2]], GOLD[0], GOLD[1], 4); // two stubby horns
    heap([[19, 21, 11, 9.4], [29, 24, 7, 6]], PK[0], PK[1], 4); // the head: a blunt block with a blunt snout
    if (blink) { line(17, 19, 20, 19, DARK); line(24, 19, 27, 19, DARK); } else { eye(put, 17, 17); eye(put, 25, 17); }
    rect(13, 23, 3, 2, '#ff9cc0'); rect(29, 24, 3, 2, '#ff9cc0'); // pink cheeks
    put(34, 22, '#7c3860'); put(35, 22, '#7c3860'); line(25, 27, 33, 27, '#7c3860'); // a nostril and a smile
  });
}
/** The Parade Dragon: `x, y` is the middle of its head, `flip` faces left. `flying` makes it ripple; `rider` is a dye or -1. */
export function paradeDragon(ctx, x, y, clock, flip = false, flying = true, rider = -1) {
  const f = flip ? -1 : 1, N = 17, seg = [];
  for (let i = 0; i < N; i++) seg.push({ x: x - f * (i * 30 + 28), y: y + 6 + Math.sin(clock * 0.12 - i * 0.55) * (flying ? 15 : 3) * Math.min(1, 0.25 + i / 4) + i * 0.4, size: i < 4 ? 0 : i < 9 ? 1 : i < 14 ? 2 : 3 });
  if (!flying) { ctx.fillStyle = 'rgba(30,20,50,0.25)'; ctx.fillRect(Math.round(x - 80), Math.round(y + 44), 160, 10); }
  for (let i = N - 1; i >= 0; i--) stamp(ctx, ring(i, seg[i].size), seg[i].x, seg[i].y, 10, 14, flip); // tail first, head last
  const tail = seg[N - 1]; // a puff of tuft at the very end
  for (let k = 0; k < 3; k++) pixDisc(ctx, tail.x - f * (6 + k * 6), tail.y + Math.sin(clock * 0.2 + k) * 4, 6 - k, RING[(k + 1) % 6][0][0][1]);
  if (rider >= 0) { const s = seg[2], img = picture(rider % DYE_COUNT, 1, 0, false, 1); ctx.save(); ctx.translate(Math.round(s.x / S) * S, Math.round((s.y - 10) / S) * S); if (flip) ctx.scale(-1, 1); ctx.drawImage(img, -16 * S, -31 * S - 6); ctx.restore(); }
  stamp(ctx, headSprite(clock % 200 > 192 ? 1 : 0), x, y, 22, 23, flip);
  for (const k of [0, 1]) { // two long whiskers that trail and wave
    ctx.fillStyle = '#ffffff';
    for (let j = 0; j < 9; j++) ctx.fillRect(Math.round((x + f * (36 - j * 5)) / S) * S, Math.round((y + 9 + k * 7 + Math.sin(clock * 0.15 + j * 0.7 + k * 2) * 5 + j * 1.5) / S) * S, S, S);
  }
}

// ---------------------------------------------------------------- the Cloud Whale
const WH = [['#ffffff', '#e8f0fc', '#c4d4f0', '#94a8d8'], '#5a6ea8'];
const THROAT = ['#f8f4fc', '#ece4f6', '#d4c8ec', '#b0a0d4'];
const RIDGE = ['#ffffff', '#f6faff', '#dce8fa', '#b0c4e8'];
function whaleBody(flipper) {
  return sprite('whale' + flipper, 100, 52, ({ put, line, rect, heap }) => {
    heap([[8, 15, 6.4, 5.4], [5, 8, 4.4, 4.6]], WH[0], WH[1], 3); // the flukes
    heap([[24, 29, 11, 9], [46, 26, 22, 13], [72, 28, 16, 11], [86, 31, 9, 8]], WH[0], WH[1], 5);
    heap([[58, 37, 26, 4.4]], THROAT, null, 2); // the pale throat
    heap([[64, 39 + (flipper ? 2 : 0), 9, 3.2]], WH[0], WH[1], 7); // a flipper
    if (true) { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) put(82 + i, 25 + j, DARK); put(82, 25, '#ffffff'); rect(78, 29, 3, 2, '#ffa8c8'); }
    heap([[38, 14, 6, 3.8], [52, 12, 7, 3.6], [66, 14, 6, 3.8]], RIDGE, WH[1], 9); // a ridge of cloud along the back
  });
}
/** The Cloud Whale drifting: an easy ride for a few people. `riders` is a list of dyes. */
export function cloudWhale(ctx, x, y, clock, flip = false, riders = []) {
  const f = flip ? -1 : 1, bob = Math.sin(clock * 0.03) * 5, fl = Math.floor(clock / 24) % 2;
  stamp(ctx, whaleBody(fl), x, y + bob, 50, 26, flip);
  riders.forEach((r, i) => { const img = picture(r % DYE_COUNT, 1, 0, false, i % 3); ctx.save(); ctx.translate(Math.round(x + (-70 + i * 64)), Math.round(y + bob - 36)); ctx.drawImage(img, -48, -96 - 4); ctx.restore(); });
  for (let k = 0; k < 3; k++) { const u = ((clock * 0.5 + k * 40) % 120) / 120; pixDisc(ctx, x + f * (10 + k * 14), y + bob - 50 - u * 40, 6 * (1 - u) + 2, `rgba(244,249,255,${0.8 * (1 - u)})`); }
}
