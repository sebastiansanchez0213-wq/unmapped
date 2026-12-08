// SmallPlanet's drawing helpers (zoom 1): chunky ground, things scattered cell by cell, letter-art sprites.
// (cx, cy) is the world point at the top left of the view.

import { prefs } from './prefs.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { spot } from '../sim/smallplanet.js';

/** Shadows.draw */
export function shadow(g, x, y, w) {
  if (!prefs.shadows) return;
  const h = Math.max(4, Math.trunc(w * 2 / 5));
  // two stepped ovals in 3 px rows (no smooth edge)
  for (const [k, a] of [[1, 45], [2 / 3, 55]]) {
    g.color(0, 0, 0, a);
    const rx = w * k / 2, ry = h * k / 2;
    for (let dy = -Math.floor(ry / 3) * 3; dy < ry; dy += 3) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy + 1.5) * (dy + 1.5) / (ry * ry))) / 3) * 3;
      if (half > 0) g.fill(Math.round(x / 3) * 3 - half, Math.round(y / 3) * 3 + dy, half * 2, 3);
    }
  }
}

/** The ground as big square pixels, `cell` world pixels wide, coloured by f(column, row). */
export function pixels(g, cell, cx, cy, f) {
  const ctx = g.ctx;
  if (cell >= 6 && cell % 2 === 0) return fine(ctx, cell / 2, cell, cx, cy, f);
  for (let j = Math.floor(cy / cell); j <= Math.floor((cy + H) / cell) + 1; j++) {
    for (let i = Math.floor(cx / cell); i <= Math.floor((cx + W) / cell) + 1; i++) {
      ctx.fillStyle = f(i, j);
      ctx.fillRect(Math.floor(i * cell - cx), Math.floor(j * cell - cy), cell, cell);
    }
  }
}

/** Big ground cells drawn at half size: each cell's colour is split in four by Scale2x (its corners take the colour of two
 *  matching neighbours), so the ground has the player's fineness and rounded patches instead of blocks. */
function fine(ctx, half, cell, cx, cy, f) {
  const i0 = Math.floor(cx / cell) - 1, j0 = Math.floor(cy / cell) - 1;
  const cols = Math.floor((cx + W) / cell) + 3 - i0, rows = Math.floor((cy + H) / cell) + 3 - j0;
  const grid = new Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) grid[j * cols + i] = f(i0 + i, j0 + j);
  const at = (i, j) => grid[j * cols + i];
  for (let j = 1; j < rows - 1; j++) {
    for (const sub of [0, 1]) {
      const y = Math.floor((j0 + j) * cell - cy) + sub * half;
      if (y > H || y + half < 0) continue;
      let runStart = 0, runColour = null;
      const flush = end => { if (runColour !== null && end > runStart) { ctx.fillStyle = runColour; ctx.fillRect(Math.floor((i0 + 1) * cell - cx) + runStart * half, y, (end - runStart) * half, half); } };
      for (let i = 1; i < cols - 1; i++) {
        const p = at(i, j), a = at(i, j - 1), b = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1);
        const e = sub === 0
          ? [c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p]
          : [d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p];
        for (let s = 0; s < 2; s++) {
          const k = (i - 1) * 2 + s;
          if (e[s] !== runColour) { flush(k); runStart = k; runColour = e[s]; }
        }
      }
      flush((cols - 2) * 2);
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

// Every picture in the game is drawn at about the size of the player's own pixels. Letter art that was drawn with big pixels
// (4 or more across) is refined to half-size pixels first: Scale2x, which keeps its colours but rounds its steps, so it
// looks like it was drawn at the finer grid.
const refined = new WeakMap();
function refine(rows) {
  let out = refined.get(rows);
  if (out) return out;
  const wide = Math.max(...rows.map(r => r.length));
  const at = (i, j) => (j < 0 || j >= rows.length || i < 0 || i >= rows[j].length ? -1 : rows[j].charCodeAt(i) < 97 ? -1 : rows[j].charCodeAt(i));
  out = [];
  for (let j = 0; j < rows.length; j++) {
    let top = '', bottom = '';
    for (let i = 0; i < wide; i++) {
      const p = at(i, j), a = at(i, j - 1), b = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1);
      const put = v => (v < 0 ? '.' : String.fromCharCode(v));
      // (a transparent neighbour never spreads into a cell: an edge keeps its outline's shape)
      const e1 = c === a && c !== d && a !== b && p >= 0 && a >= 0 ? a : p;
      const e2 = a === b && a !== c && b !== d && p >= 0 && b >= 0 ? b : p;
      const e3 = d === c && d !== b && c !== a && p >= 0 && c >= 0 ? c : p;
      const e4 = b === d && b !== a && d !== c && p >= 0 && d >= 0 ? d : p;
      top += put(e1) + put(e2);
      bottom += put(e3) + put(e4);
    }
    out.push(top, bottom);
  }
  refined.set(rows, out);
  return out;
}

/** A sprite from rows of letters ('a' is pal[0]), standing with its feet at screen (x, y). */
export function sprite(g, rows, pal, x, y, px, flip = false) {
  if (px >= 4 && px % 2 === 0 && rows.length < 80) { rows = refine(rows); px /= 2; }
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
