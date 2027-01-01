// The title screen's buttons, each a thing from space: a rocket, a satellite, an asteroid, a comet. Square dots.

import { drawText, textWidth } from './pixeltext.js';

const D = 4;
/** Where each one floats (they are not in a row, and are not meant to be). */
export const SPOTS = { PLAY: [96, 486, 300, 80], SETTINGS: [414, 538, 232, 56], TUTORIAL: [556, 450, 208, 72], UPDATES: [676, 546, 224, 56], 'TEST MODE': [398, 468, 148, 40] };

const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const shade = (hex, k) => `rgb(${[1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))).join(',')})`;

/** A lump of one colour from its shape: dark edge, lit from above, shaded below. */
function body(g, w, h, is, colour) {
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    if (!is(i, j)) { if (is(i - 1, j) || is(i + 1, j) || is(i, j - 1) || is(i, j + 1)) { g.fillStyle = '#07060e'; g.fillRect(i, j, 1, 1); } continue; }
    const k = !is(i, j - 1) ? 1.5 : !is(i, j - 2) ? 1.25 : !is(i, j + 1) ? 0.5 : !is(i, j + 2) || !is(i + 1, j) ? 0.68 : rnd(i, j) > 0.93 ? 0.9 : 1;
    g.fillStyle = shade(colour, k); g.fillRect(i, j, 1, 1);
  }
}
const box = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

const SHAPES = {
  PLAY(g, w, h, over, t) { // a rocket, lying on its side
    const mid = h / 2;
    for (let k = 0; k < (over ? 9 : 5); k++) { const len = 2 + rnd(k, Math.floor(t / 4)) * (over ? 7 : 4), y = 7 + k % 6; box(g, k % 3 ? '#ffb030' : '#fff0a0', 5 - len, y, len, 1); }
    body(g, w, h, (i, j) => (i >= 5 && i < 10 && j >= 6 && j < 14), '#6c7288'); // the nozzle
    body(g, w, h, (i, j) => (i >= 10 && i < 24 && ((j >= 0 && j < 3 && i < 15 + j * 4) || (j >= 17 && j < h && i < 15 + (h - 1 - j) * 4))), '#3f63c8'); // fins
    body(g, w, h, (i, j) => (i >= 10 && i < 58 && j >= 3 && j < 17) || (i >= 58 && Math.abs(j + 0.5 - mid) < 7 * Math.sqrt(Math.max(0, 1 - (i - 58) / 16))), over ? '#f4703c' : '#d9572c');
    box(g, '#f4ecd8', 15, 4, 3, 12); box(g, '#f4ecd8', 20, 4, 1, 12);
    box(g, '#07060e', 57, 6, 8, 8); box(g, '#6fe3ff', 58, 7, 6, 6); box(g, '#e8fcff', 59, 8, 2, 2); // the porthole
    return { x: 37, y: mid, scale: 4 };
  },
  SETTINGS(g, w, h, over, t) { // a satellite
    for (const x of [0, 45]) {
      body(g, w, h, (i, j) => i >= x && i < x + 13 && j >= 2 && j < h - 2, '#2b4a9a');
      for (let i = x + 4; i < x + 13; i += 4) box(g, '#0c1638', i, 2, 1, h - 4);
      box(g, '#0c1638', x, 6, 13, 1);
      box(g, '#9fd0ff', x + 1 + (Math.floor(t / 10) % 3) * 4, 3, 2, 2);
    }
    box(g, '#8a92ac', 13, 6, 3, 2); box(g, '#8a92ac', 42, 6, 3, 2);
    body(g, w, h, (i, j) => i >= 15 && i < 43 && j >= 0 && j < h && Math.min(i - 15, 42 - i) + Math.min(j, h - 1 - j) >= 2, over ? '#7c8ad8' : '#5d68ac');
    box(g, Math.floor(t / 18) % 2 ? '#ff6a4e' : '#6a2a24', 39, 2, 2, 2);
    return { x: 29, y: h / 2, scale: 2 };
  },
  TUTORIAL(g, w, h, over) { // an asteroid
    const is = (i, j) => {
      const u = (i + 0.5 - w / 2) / (w / 2), v = (j + 0.5 - h / 2) / (h / 2), a = Math.atan2(v, u);
      const lump = 0.86 + rnd(Math.floor((a + 4) * 3), 5) * 0.2 + rnd(Math.floor((a + 4) * 9), 6) * 0.06;
      return Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6 < lump ** 2.6;
    };
    body(g, w, h, is, over ? '#a8886c' : '#87705c');
    for (const [x, y, s] of [[7, 5, 4], [40, 11, 5], [36, 3, 3], [12, 13, 3]]) { box(g, '#4a3c34', x, y, s, s - 1); box(g, '#c2a488', x, y + s - 1, s, 1); box(g, '#2e2520', x, y, s - 1, 1); }
    return { x: w / 2, y: h / 2, scale: 2 };
  },
  UPDATES(g, w, h, over, t) { // a comet
    for (let k = 0; k < 46; k++) {
      const u = (rnd(k, 1) + t * (0.006 + rnd(k, 2) * 0.006)) % 1, x = 32 + u * 23, spread = (rnd(k, 3) - 0.5) * (h - 3) * (1 - u * 0.75), s = u < 0.35 ? 3 : u < 0.7 ? 2 : 1;
      box(g, u < 0.3 ? '#bff8ff' : u < 0.65 ? '#4fc4d8' : '#22607c', Math.round(x), Math.round(h / 2 + spread), s, s);
    }
    body(g, w, h, (i, j) => { const u = (i + 0.5 - 19) / 19, v = (j + 0.5 - h / 2) / (h / 2); return Math.abs(u) ** 3.2 + Math.abs(v) ** 3.2 < 1; }, over ? '#3fc0c8' : '#25929e');
    return { x: 19, y: h / 2, scale: 2 };
  },
  'TEST MODE'(g, w, h, over) { // a hatch nobody should open
    const is = (i, j) => i >= 0 && i < w && j >= 0 && j < h && Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) >= 2;
    body(g, w, h, is, '#c9a024');
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if (((i + j) >> 2) % 2) box(g, '#1c180c', i, j, 1, 1);
    body(g, w, h, (i, j) => i >= 3 && i < w - 3 && j >= 2 && j < h - 2, over ? '#6a5a2c' : '#3c341c');
    return { x: w / 2, y: h / 2, scale: 1 };
  },
};

const sheets = {};
/** Draws the button called `name` in its place. */
export function spaceButton(ctx, name, over, tick) {
  const [x, y, w, h] = SPOTS[name], W = Math.round(w / D), H = Math.round(h / D);
  const c = sheets[name] ??= Object.assign(document.createElement('canvas'), { width: W + 24, height: H + 4 });
  const g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate(12, 2);
  const at = SHAPES[name](g, W, H, over, tick);
  const lift = Math.round(Math.sin(tick * 0.035 + x) * 3) - (over ? 4 : 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x - 12 * D, y - 2 * D + lift, c.width * D, c.height * D);
  const tx = x + Math.round(at.x * D - textWidth(name, at.scale) / 2), ty = y + Math.round(at.y * D - 3.5 * at.scale) + lift;
  drawText(ctx, name, tx + at.scale, ty + at.scale, at.scale, '#10080c');
  drawText(ctx, name, tx, ty, at.scale, over ? '#fff6c0' : '#fff');
}
