// How the sea cave looks (sim/seacave.js): black wet rock round a dim pool, a wreck against the back wall, a few cold
// growths, and the dark that closes round whoever goes in. The rock is painted once on a small picture and blown up.

import * as Cave from '../sim/seacave.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { apart } from './apart.js';

const B = 8, PAD = 200; // screen px to a block, and how far the shade reaches past the rock
const REACH = Cave.OUTER + 90 + PAD, N = Math.ceil(REACH * 2 / B);
let painted = null;

const noise = (i, j) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function picture(cave) {
  if (painted) return painted;
  painted = Object.assign(document.createElement('canvas'), { width: N, height: N });
  const m = painted.getContext('2d');
  const put = (i, j, colour, w = 1, h = 1) => { m.fillStyle = colour; m.fillRect(i, j, w, h); };
  const solid = (i, j) => Cave.rock(cave, cave.x - REACH + (i + 0.5) * B, cave.y - REACH + (j + 0.5) * B);
  const ROCK = ['#0b0d16', '#10131f', '#151927', '#1c2132'];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const dx = (i + 0.5) * B - REACH, dy = (j + 0.5) * B - REACH, d = Math.hypot(dx, dy);
      if (solid(i, j)) {
        const big = noise(i >> 2, j >> 2), fine = noise(i, j);
        let colour = ROCK[Math.min(3, Math.floor(big * 3 + (fine > 0.8 ? 1 : 0)))];
        if (!solid(i, j - 1)) colour = '#38435c'; // lit lip
        else if (!solid(i, j + 1)) colour = '#05060b';
        else if (!solid(i - 1, j) || !solid(i + 1, j)) colour = '#242c42';
        put(i, j, colour);
      } else if (d < Cave.OUTER) { // the dim water inside
        put(i, j, `rgba(1,4,16,${d < Cave.INNER - 140 ? 0.52 : 0.68})`);
      } else if (d < REACH) { // the rock's shadow on the sea round it
        const a = 0.55 * (1 - (d - Cave.OUTER) / (REACH - Cave.OUTER));
        put(i, j, `rgba(2,6,20,${Math.round(a * 8) / 8})`);
      }
    }
  }
  // cold growths along the wall
  for (let k = 0; k < 46; k++) {
    const b = k * 2.399, r = Cave.inner(b) + 20 + noise(k, 3) * 60;
    if (!Cave.rock(cave, cave.x + Math.cos(b) * r, cave.y + Math.sin(b) * r)) continue;
    const i = Math.round((REACH + Math.cos(b) * r) / B), j = Math.round((REACH + Math.sin(b) * r) / B);
    put(i - 1, j - 1, 'rgba(40,190,170,0.18)', 4, 4);
    put(i, j, '#2fae9c', 2, 1); put(i, j + 1, '#14564f', 1, 2); put(i, j, '#a8ffe8');
  }
  // and here and there down the passages, so that there is something to steer by
  for (let k = 0; k < 260; k++) {
    const b = k * 2.399, r = Cave.CORE + noise(k, 5) * (Cave.OUTER - Cave.CORE);
    const wx = cave.x + Math.cos(b) * r, wy = cave.y + Math.sin(b) * r;
    if (Cave.rock(cave, wx, wy) || !Cave.rock(cave, wx + Math.cos(b) * 40, wy + Math.sin(b) * 40)) continue;
    const i = Math.round((wx - cave.x + REACH) / B), j = Math.round((wy - cave.y + REACH) / B);
    put(i - 1, j - 1, 'rgba(40,190,170,0.18)', 4, 4);
    put(i, j, '#2fae9c', 2, 1); put(i, j, '#a8ffe8');
  }
  // an old wreck against the wall opposite the mouth: ribs, a snapped mast and a rag of sail
  const back = cave.a + Math.PI, wi = Math.round((REACH + Math.cos(back) * (Cave.INNER - 70)) / B), wj = Math.round((REACH + Math.sin(back) * (Cave.INNER - 70)) / B);
  const wood = '#2a1c18', woodL = '#443028';
  put(wi - 16, wj + 6, wood, 33, 3); put(wi - 16, wj + 6, woodL, 33, 1); put(wi - 13, wj + 9, wood, 26, 2);
  for (let k = -14; k <= 14; k += 7) { put(wi + k, wj - 3, wood, 2, 10); put(wi + k + (k < 0 ? -1 : 1), wj - 5, woodL, 2, 3); }
  put(wi - 2, wj - 22, wood, 3, 28); put(wi - 2, wj - 22, woodL, 1, 28); put(wi - 10, wj - 17, wood, 20, 2);
  for (let k = 0; k < 9; k++) put(wi - 9, wj - 15 + k, k % 3 === 2 ? '#26303c' : '#3a4654', 7 - (k >> 1), 1);
  return painted;
}

const near = (cave, camX, camY) => camX + W > cave.x - REACH && camX < cave.x + REACH && camY + H > cave.y - REACH && camY < cave.y + REACH;

// a chest on a ledge in a wrong turning: shut and winking, or open and empty
function chest(g, x, y, open, clock) {
  g.color(2, 4, 14, 150); g.fill(x - 30, y + 14, 60, 8);
  g.color(70, 42, 26); g.fill(x - 26, y - 8, 52, 24);
  g.color(108, 68, 40); g.fill(x - 26, y - (open ? 32 : 20), 52, 12);
  if (open) { g.color(8, 6, 10); g.fill(x - 22, y - 8, 44, 8); }
  g.color(170, 140, 64); g.fill(x - 18, y - 8, 4, 24); g.fill(x + 14, y - 8, 4, 24);
  if (open) return;
  g.fill(x - 4, y - 10, 8, 10);
  const t = clock % 90;
  if (t < 24) { const s = t < 12 ? t : 24 - t; g.color(255, 236, 160); g.fill(x + 12 - s, y - 22, s * 2 + 4, 4); g.fill(x + 12, y - 22 - s, 4, s * 2 + 4); }
}

export function paintCave(g, cave, camX, camY, clock, opened) {
  if (!near(cave, camX, camY)) return;
  const smooth = g.ctx.imageSmoothingEnabled;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(picture(cave), Math.round(cave.x - REACH - camX), Math.round(cave.y - REACH - camY), N * B, N * B);
  Cave.hoards(cave).forEach(([hx, hy], i) => apart(`hoard ${i}`, () => chest(g, Math.round(hx - camX), Math.round(hy - camY), !!opened?.includes(i), clock + i * 31)));
  // drips falling into the pool
  for (let k = 0; k < 14; k++) {
    const t = (clock + k * 53) % 160, round = Math.floor((clock + k * 53) / 160);
    const b = noise(k, round) * Math.PI * 2, r = Math.sqrt(noise(round, k + 7)) * (Cave.INNER - 60);
    const x = Math.round(cave.x + Math.cos(b) * r - camX), y = Math.round(cave.y + Math.sin(b) * r - camY);
    if (t < 20) { g.color(150, 220, 230, 150); g.fill(x, y - (20 - t) * 8, 4, 8); }
    else if (t < 50) {
      const s = (t - 20) * 1.4;
      g.color(120, 200, 210, Math.round(130 * (1 - (t - 20) / 30)));
      g.fill(x - s, y - s / 2, s * 2, 4); g.fill(x - s, y + s / 2, s * 2, 4); g.fill(x - s - 4, y - s / 2, 4, s); g.fill(x + s, y - s / 2, 4, s);
    }
  }
  g.ctx.imageSmoothingEnabled = smooth;
}

let lamp = null;
/** Darkness with a hole of light in it, in square steps. */
function mask() {
  if (lamp) return lamp;
  const c = 8, w = Math.ceil(W * 2 / c), h = Math.ceil(H * 2 / c);
  lamp = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const m = lamp.getContext('2d');
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const d = Math.hypot((i + 0.5) * c - W, (j + 0.5) * c - H);
      const a = Math.max(0, Math.min(1, (d - 90) / 270));
      m.fillStyle = `rgba(0,1,8,${Math.round(a * 10) / 10})`;
      m.fillRect(i, j, 1, 1);
    }
  }
  return lamp;
}

/**
 * The dark over everything, with light round the player at screen (x, y). It deepens as you go in. `lift` (0 to 1)
 * eases it while something has to be seen. Returns how dark it is (0 to 1).
 */
export function darken(g, cave, player, x, y, lift = 0) {
  const d = Math.hypot(player.x - cave.x, player.y - cave.y);
  const deep = Math.max(0, Math.min(1, (Cave.OUTER + 260 - d) / 380));
  if (!deep) return 0;
  const smooth = g.ctx.imageSmoothingEnabled, was = g.ctx.globalAlpha;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.globalAlpha = was * deep * (0.95 - 0.35 * lift);
  g.ctx.drawImage(mask(), Math.round(x - W), Math.round(y - H), W * 2, H * 2);
  g.ctx.globalAlpha = was;
  g.ctx.imageSmoothingEnabled = smooth;
  return deep;
}