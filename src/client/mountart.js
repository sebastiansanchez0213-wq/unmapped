// THE MOUNTS of Stormloom: the Wooldrake (a cotton-wool sheep-dragon the Mytochorpsis ride), the Parade Dragon (a long
// pastel festival dragon that flies in ripples) and the Cloud Whale. Same style as the cloud people: big square pixels,
// lumpy outlines that are a darker shade of the thing's own colour, light from the top left, speckle.

import { picture, DYE_COUNT } from './mytoart.js';

const made = new Map();
/** A tiny grid-painter: `draw` gets put/oval/cluster and the result is cached as a canvas of w*S by h*S. */
function sprite(key, w, h, S, draw) {
  if (made.has(key)) return made.get(key);
  const grid = Array.from({ length: h }, () => Array(w).fill(null));
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) grid[y][x] = c; };
  const oval = (cx, cy, rx, ry, c) => { for (let y = Math.max(0, Math.floor(cy - ry - 1)); y <= Math.min(h - 1, cy + ry + 1); y++) for (let x = Math.max(0, Math.floor(cx - rx - 1)); x <= Math.min(w - 1, cx + rx + 1); x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) grid[y][x] = c; };
  // a bunch of round lobes as one lumpy shape: rim all of them, fill all, shade low and right, light high and left
  const cluster = (lobes, fill, light, shade, edge, squash = 1) => {
    for (const [x, y, r] of lobes) oval(x, y, (r + 1) , (r + 1) * squash, edge);
    for (const [x, y, r] of lobes) oval(x, y, r, r * squash, fill);
    for (const [x, y, r] of lobes) oval(x + r * 0.28, y + r * 0.3 * squash, r * 0.6, r * 0.55 * squash, shade);
    for (const [x, y, r] of lobes) oval(x - r * 0.18, y - r * 0.28 * squash, r * 0.62, r * 0.55 * squash, fill);
    for (const [x, y, r] of lobes) oval(x - r * 0.3, y - r * 0.4 * squash, r * 0.4, r * 0.34 * squash, light);
  };
  draw({ put, oval, cluster, grid });
  const c = Object.assign(document.createElement('canvas'), { width: w * S, height: h * S }), ctx = c.getContext('2d');
  grid.forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(x * S, y * S, S, S); } }));
  made.set(key, c);
  return c;
}
const flipped = (ctx, c, x, y, ox, oy, flip) => { // draws a sprite with its anchor (ox, oy) at (x, y), mirrored for facing left
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1); ctx.drawImage(c, -ox, -oy); ctx.restore();
};

// ---------------------------------------------------------------- the Wooldrake
const W = { fill: '#fbf5ec', light: '#ffffff', shade: '#e8dcec', edge: '#a898bc', hoof: '#7a6a90', horn: '#f2d48c', hornEdge: '#a8804c', wing: '#f6d6f0', wingL: '#fff0fb', wingS: '#e2bce0', wingE: '#a884b8', blush: '#ffb4cc' };
function drakeBack(flap) { // the little cotton wings behind the rider
  return sprite('wd-back' + flap, 50, 40, 3, ({ cluster }) => {
    const up = flap ? -2 : 1;
    cluster([[17, 19 + up, 3.6], [21, 16 + up * 2, 4.2], [26, 15 + up * 2, 3.8], [30, 17 + up, 3.2]], W.wing, W.wingL, W.wingS, W.wingE);
  });
}
function drakeFront(step) {
  return sprite('wd-front' + step, 50, 40, 3, ({ put, oval, cluster }) => {
    // legs first (the far pair a shade darker), little hooves
    for (const [x, off, far] of [[17, step === 1 ? -1 : 0, 1], [31, step === 3 ? -1 : 0, 1], [13, step === 2 ? -1 : 0, 0], [27, step === 0 ? -1 : 0, 0]]) {
      const bot = 33 + off;
      oval(x, (22 + bot) / 2, 2.6, (bot - 22) / 2 + 1.4, W.edge); oval(x, (22 + bot) / 2, 1.6, (bot - 22) / 2 + 0.6, far ? W.shade : W.fill);
      oval(x, bot, 2.4, 1.3, W.hoof);
    }
    // the fleece: lumpy cotton, big lobes in the middle, small ones round the edge
    cluster([[13, 19, 4.4], [18, 16, 5.6], [25, 15, 6], [31, 16, 5.2], [35, 19, 4], [18, 21, 5], [25, 21, 5.4], [31, 22, 4.4], [10, 22, 3.2]], W.fill, W.light, W.shade, W.edge);
    // a tail: a thin dragon tail ending in a pink wool tuft
    for (let i = 0; i < 9; i++) { const tx = 8 - i * 0.9, ty = 24 + i * 0.7 + Math.sin(i * 0.7) * 1.5; oval(tx, ty, 2, 1.6, W.edge); oval(tx, ty, 1.2, 1, W.fill); }
    cluster([[0, 30, 2.8], [2, 28, 2.4], [-1, 33, 2]].map(([a, b, r]) => [a + 3, b, r]), '#ffc8dc', '#ffeaf3', '#f0a4c4', '#b06c90');
    // the neck climbs on the right in fluff, and the head: a smooth cream dragon head with a pink cheek
    cluster([[37, 15, 4], [40, 11, 3.6], [41, 7, 3.2]], W.fill, W.light, W.shade, W.edge);
    oval(44, 5, 6.6, 5.2, W.edge); oval(44, 5, 5.6, 4.2, '#f8e8e0'); oval(43, 4, 4, 2.8, '#fff8f4');
    oval(49, 7, 3.4, 2.8, W.edge); oval(49, 7, 2.5, 2, '#f8e8e0'); put(50, 6, W.hoof); put(51, 7, W.hoof);
    oval(45, 3, 1.3, 1.6, '#2c1c40'); put(44, 2, '#ffffff'); put(45, 2, '#ffffff');
    for (const x of [44, 45, 46, 47]) put(x, 8, W.blush); put(45, 9, W.blush); put(46, 9, W.blush);
    // a curled ram's horn, and two soft ears
    [[44, 1], [43, 0], [41, 0], [40, 1], [40, 3], [41, 4], [42, 3]].forEach(([x, y]) => { put(x, y, W.hornEdge); });
    [[44, 1], [43, 0], [41, 0], [41, 1], [41, 3]].forEach(([x, y]) => put(x, y, W.horn));
    oval(48, 1, 1.4, 2, W.wingE); oval(48, 1, 0.8, 1.4, W.wing);
    // pink tufts down the spine
    for (const [x, y] of [[22, 11], [27, 11], [32, 13], [38, 16]]) { oval(x, y, 1.8, 1.6, W.wingE); oval(x, y, 1.1, 1, '#ffc8dc'); }
  });
}
/** A Wooldrake standing at (x, y) (its feet), optionally with one of the people riding it (dye 0..). */
export function wooldrake(ctx, x, y, clock, flip = false, rider = -1, moving = false) {
  const step = moving ? Math.floor(clock / 8) % 4 : 0, bob = moving && step % 2 ? 3 : 0, flap = Math.floor(clock / 14) % 2;
  ctx.fillStyle = 'rgba(40,26,60,0.22)'; ctx.fillRect(Math.round(x - 36), Math.round(y - 5), 72, 8); ctx.fillRect(Math.round(x - 28), Math.round(y - 8), 56, 14);
  flipped(ctx, drakeBack(flap), x, y - bob, 25 * 3, 33 * 3 + 3, flip);
  if (rider >= 0) { // seated on the back: its legs go behind the wool
    const img = picture(rider % DYE_COUNT, 1, 0, false, 1);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y - bob)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -2 * 3 - 16 * 3 + 3, -(31 + 14) * 3 + 6 * 3 - 6); ctx.restore();
  }
  flipped(ctx, drakeFront(step), x, y - bob, 25 * 3, 33 * 3 + 3, flip);
}

// ---------------------------------------------------------------- the Parade Dragon
const PARADE = [['#ffb4cc', '#ffe0ec', '#e890b4', '#9c5478'], ['#ffd2a8', '#ffeed8', '#f0b080', '#9c6a44'], ['#fff0a0', '#fffbd8', '#e8d070', '#8c7c34'], ['#bdf0b8', '#e6ffe2', '#92d48c', '#4a7c50'], ['#a8e4f4', '#e0f8ff', '#7cc4de', '#40708c'], ['#c4bcff', '#eae6ff', '#a098e8', '#58508c']];
function pixDisc(ctx, cx, cy, r, c) { // a round of big square pixels, 4 to a side
  const q = 4; ctx.fillStyle = c;
  for (let y = -r; y <= r; y += q) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) / q) * q; if (w >= 0) ctx.fillRect(Math.round((cx - w) / q) * q, Math.round((cy + y) / q) * q, w * 2 + q, q); }
}
/** The Parade Dragon, flying left to right across (x, y) (the head), rippling. `rider` is a dye or -1. */
export function paradeDragon(ctx, x, y, clock, flip = false, flying = true, rider = -1) {
  ctx.save(); ctx.translate(Math.round(x / 6) * 6, Math.round(y / 6) * 6); ctx.scale(1.5, 1.5); dragon(ctx, 0, 0, clock, flip, flying, rider); ctx.restore();
}
function dragon(ctx, x, y, clock, flip, flying, rider) {
  const f = flip ? -1 : 1, N = 17, seg = [];
  for (let i = 0; i < N; i++) seg.push({ x: x - f * i * 19, y: y + Math.sin(clock * 0.12 - i * 0.6) * (flying ? 12 : 3) * Math.min(1, 0.3 + i / 5) + i * 0.5, r: 13 - i * 0.42 });
  if (!flying) ctx.fillStyle = 'rgba(30,20,50,0.25)', ctx.fillRect(Math.round(x - 70), Math.round(y + 30), 140, 8);
  for (let i = N - 1; i >= 0; i--) { // tail first, head last: each ring a pastel, rimmed darker, lit from the top left
    const s = seg[i], c = PARADE[i % PARADE.length], r = Math.max(5, s.r) * 1.0;
    if (i % 4 === 2) { // small legs and a tuft on the back
      pixDisc(ctx, s.x - 4, s.y + r + 6, 5, c[3]); pixDisc(ctx, s.x - 4, s.y + r + 5, 3, c[1]);
    }
    pixDisc(ctx, s.x, s.y, r + 3, c[3]); pixDisc(ctx, s.x, s.y, r, c[0]); pixDisc(ctx, s.x + 2, s.y + 3, r * 0.65, c[2]); pixDisc(ctx, s.x - 1, s.y - 2, r * 0.6, c[0]); pixDisc(ctx, s.x - 3, s.y - 4, r * 0.32, c[1]);
    const pc = PARADE[(i + 3) % PARADE.length]; // a bright tuft along the spine
    pixDisc(ctx, s.x - 2, s.y - r - 3, 5, c[3]); pixDisc(ctx, s.x - 2, s.y - r - 3, 3, pc[0]);
  }
  // a rider sits on the neck behind the head
  if (rider >= 0) { const s = seg[2], img = picture(rider % DYE_COUNT, 1, 0, false, 1); ctx.save(); ctx.translate(Math.round(s.x), Math.round(s.y - 4)); if (flip) ctx.scale(-1, 1); ctx.drawImage(img, -16 * 3, -31 * 3 - 10); ctx.restore(); }
  // the head: bigger, with a snout, a pink cheek, two horns, whiskers, a golden mane
  const h = seg[0], hx = h.x + f * 6, hy = h.y - 2, c = PARADE[0];
  for (let k = 0; k < 6; k++) { const mc = PARADE[(k + 2) % PARADE.length]; pixDisc(ctx, h.x - f * (6 + k * 6), h.y - 18 - Math.sin(clock * 0.2 + k) * 2, 6, mc[3]); pixDisc(ctx, h.x - f * (6 + k * 6), h.y - 18 - Math.sin(clock * 0.2 + k) * 2, 4, mc[0]); }
  pixDisc(ctx, hx, hy, 19, c[3]); pixDisc(ctx, hx, hy, 16, '#ffd2e0'); pixDisc(ctx, hx - 3, hy - 3, 11, '#ffecf3'); pixDisc(ctx, hx + 4, hy + 5, 8, '#f6a8c4');
  pixDisc(ctx, hx + f * 17, hy + 5, 10, c[3]); pixDisc(ctx, hx + f * 17, hy + 5, 7, '#ffd2e0'); pixDisc(ctx, hx + f * 17, hy + 2, 4, '#ffecf3');
  ctx.fillStyle = '#3c2848'; ctx.fillRect(Math.round(hx + f * 20 - 2), Math.round(hy + 3), 4, 4); ctx.fillRect(Math.round(hx + f * 20 + f * 6), Math.round(hy + 6), 4, 4); // nostrils
  ctx.fillStyle = '#3c2848'; ctx.fillRect(Math.round(hx + f * 5 - 4), Math.round(hy - 6), 8, 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(hx + f * 5 - 4 + (f > 0 ? 4 : 0)), Math.round(hy - 6), 4, 4); // an eye
  ctx.fillStyle = '#ffb0c8'; ctx.fillRect(Math.round(hx + f * 8 - 4), Math.round(hy + 6), 8, 4); // a blush
  for (const [dx, dy] of [[-6, -22], [4, -24]]) { // two horns, curving back
    ctx.fillStyle = '#9c7c3c'; ctx.fillRect(Math.round(hx + f * dx - 4), Math.round(hy + dy - 8), 12, 16); ctx.fillRect(Math.round(hx + f * (dx - 8) - 4), Math.round(hy + dy - 14), 8, 8);
    ctx.fillStyle = '#ffe49c'; ctx.fillRect(Math.round(hx + f * dx - 2), Math.round(hy + dy - 6), 8, 12); ctx.fillRect(Math.round(hx + f * (dx - 8) - 2), Math.round(hy + dy - 12), 4, 4);
  }
  for (const k of [0, 1]) { // two whiskers that trail and wave
    ctx.fillStyle = '#ffffff';
    for (let j = 0; j < 9; j++) ctx.fillRect(Math.round(hx + f * (22 + j * 5)), Math.round(hy + 10 + k * 6 + Math.sin(clock * 0.15 + j * 0.7 + k * 2) * 5 + j * 1.2), 4, 4);
  }
}

// ---------------------------------------------------------------- the Cloud Whale
const WH = { fill: '#cfe0f6', light: '#f4f9ff', shade: '#a2b8e0', edge: '#5a6e9e', belly: '#f2f0fa' };
function whaleBody(flipper) {
  return sprite('whale' + flipper, 100, 52, 3, ({ put, oval, cluster }) => {
    // tail fluke, long body, belly stripe, a big kind eye, a fin: all soft round lumps
    cluster([[7, 14, 5], [12, 17, 5.4], [5, 8, 4], [10, 10, 3]], WH.fill, WH.light, WH.shade, WH.edge);
    cluster([[20, 28, 8], [30, 26, 12], [44, 25, 14], [58, 25, 14], [72, 27, 12], [84, 30, 9], [26, 32, 8]], WH.fill, WH.light, WH.shade, WH.edge);
    oval(58, 36, 24, 6, '#e6dcf2'); oval(60, 37, 20, 4, WH.belly);
    for (let i = 0; i < 6; i++) { put(50 + i * 5, 38, '#c4b4de'); put(50 + i * 5, 39, '#c4b4de'); }
    oval(86, 28, 2.6, 2.6, '#1c2444'); put(85, 27, '#ffffff'); put(86, 27, '#ffffff'); put(84, 32, '#ffa8c8'); put(85, 32, '#ffa8c8');
    oval(66, 38 + (flipper ? 2 : 0), 8, 3, WH.edge); oval(66, 38 + (flipper ? 2 : 0), 6.6, 2, WH.fill);
    for (const [x, y] of [[34, 15], [46, 13], [58, 13], [70, 16]]) cluster([[x, y, 4.4], [x + 5, y + 1, 3.4]], '#ffffff', '#ffffff', '#e4ecfa', '#aebddc');
  });
}
/** The Cloud Whale drifting: an easy ride for a few people. `riders` is a list of dyes. */
export function cloudWhale(ctx, x, y, clock, flip = false, riders = []) {
  const f = flip ? -1 : 1, bob = Math.sin(clock * 0.03) * 5, fl = Math.floor(clock / 24) % 2;
  flipped(ctx, whaleBody(fl), x, y + bob, 50 * 3, 26 * 3, flip);
  riders.forEach((r, i) => { const img = picture(r % DYE_COUNT, 1, 0, false, i % 3); ctx.save(); ctx.translate(Math.round(x + (-70 + i * 64)), Math.round(y + bob - 36)); ctx.drawImage(img, -48, -96 - 4); ctx.restore(); });
  for (let k = 0; k < 3; k++) { // little puffs rising off its back
    const u = ((clock * 0.5 + k * 40) % 120) / 120;
    pixDisc(ctx, x + f * (10 + k * 14), y + bob - 50 - u * 40, 6 * (1 - u) + 2, `rgba(244,249,255,${0.8 * (1 - u)})`);
  }
}
