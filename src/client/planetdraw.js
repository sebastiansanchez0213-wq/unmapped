// SmallPlanet's drawing helpers (zoom 1): chunky ground, things scattered cell by cell, letter-art sprites.
// (cx, cy) is the world point at the top left of the view.

import { prefs } from './prefs.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { spot } from '../sim/smallplanet.js';

/** Shadows.draw */
export function shadow(g, x, y, w) {
  if (!prefs.shadows) return;
  const h = Math.max(4, Math.trunc(w * 2 / 5));
  g.color(0, 0, 0, 45); g.oval(x - w / 2, y - h / 2, w, h);
  g.color(0, 0, 0, 55); g.oval(x - w / 3, y - h / 3, w * 2 / 3, h * 2 / 3);
}

/** The ground as big square pixels, `cell` world pixels wide, coloured by f(column, row). */
export function pixels(g, cell, cx, cy, f) {
  const ctx = g.ctx;
  for (let j = Math.floor(cy / cell); j <= Math.floor((cy + H) / cell) + 1; j++) {
    for (let i = Math.floor(cx / cell); i <= Math.floor((cx + W) / cell) + 1; i++) {
      ctx.fillStyle = f(i, j);
      ctx.fillRect(Math.floor(i * cell - cx), Math.floor(j * cell - cy), cell, cell);
    }
  }
}

const kept = new Map();

/** pixels() for ground that never changes: each cell's colour is worked out once. `key` names the look. */
export function cachedPixels(g, key, cell, cx, cy, f) {
  let cells = kept.get(key);
  if (!cells || cells.size > 80000) kept.set(key, cells = new Map());
  pixels(g, cell, cx, cy, (i, j) => {
    const at = i * 65536 + j;
    let colour = cells.get(at);
    if (colour === undefined) cells.set(at, colour = f(i, j));
    return colour;
  });
}

/** SmallPlanet.holdBar over the thing at screen (x, y); `done` is 0 to 1. */
export function holdBar(g, x, y, done) {
  if (done <= 0) return;
  g.color(0, 0, 0, 180); g.fill(x - 24, y - 52, 48, 7);
  g.color(150, 255, 160); g.fill(x - 23, y - 51, Math.floor(46 * done), 5);
}

/** Calls t(x, y, h, cellX, cellY) for every scattered thing near the view, top row first. */
export function scatter(cell, seed, chance, pad, cx, cy, t) {
  for (let j = Math.floor((cy - pad) / cell); j <= Math.floor((cy + H + pad) / cell); j++) {
    for (let i = Math.floor((cx - pad) / cell); i <= Math.floor((cx + W + pad) / cell); i++) {
      const s = spot(cell, seed, chance, i, j);
      if (s && s[0] - cx > -pad && s[1] - cy > -pad && s[0] - cx < W + pad && s[1] - cy < H + pad) t(s[0], s[1], s[2], i, j);
    }
  }
}

/** A sprite from rows of letters ('a' is pal[0]), standing with its feet at screen (x, y). */
export function sprite(g, rows, pal, x, y, px, flip = false) {
  const wide = Math.max(...rows.map(r => r.length));
  const left = Math.floor(x) - Math.trunc(wide * px / 2), top = Math.floor(y) - rows.length * px;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = row.charCodeAt(i) - 97;
      if (c < 0 || c >= pal.length) continue;
      g.ctx.fillStyle = pal[c];
      g.ctx.fillRect(left + (flip ? wide - 1 - i : i) * px, top + j * px, px, px);
    }
  });
}
