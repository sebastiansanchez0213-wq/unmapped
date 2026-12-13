// The sky round the floating city (sim/auction.js): blue air with the far ground under it and two layers of clouds
// going by, and the decks' edges, the walls and rock under them. The underworks have no sky, only dark and pipes.
// Square pixels only. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { hash, deckAt, bridgeAt } from '../sim/auction.js';

const wrap = (v, m) => ((v % m) + m) % m;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / 12) * 12, Math.round(y / 12) * 12, w, h); };
/** A blocky cloud: three or four slabs heaped up, lighter on top. */
function cloud(ctx, x, y, s, top, side) {
  for (const [dx, dy, w, h] of [[0, 24, 168, 36], [24, 0, 96, 36], [60, -24, 60, 36], [132, 12, 72, 36]]) {
    box(ctx, x + dx * s, y + dy * s + 12, Math.round(w * s / 12) * 12, Math.round(h * s / 12) * 12, side);
    box(ctx, x + dx * s, y + dy * s, Math.round(w * s / 12) * 12, Math.round((h - 12) * s / 12) * 12, top);
  }
}
export function drawSky(ctx, cx, cy, clock, q) {
  if (q === 4) { // under the city: the dark, great pipes going by, and the core's glow on them
    box(ctx, 0, 0, W, H, '#141826');
    for (let k = -1; k < 8; k++) {
      const x = k * 168 - wrap(cx * 0.4, 168);
      box(ctx, x, 0, 48, H, '#232a40'); box(ctx, x + 12, 0, 12, H, '#323c58');
      for (let y = -wrap(cy * 0.4, 144); y < H; y += 144) { box(ctx, x - 12, y, 72, 24, '#3c4668'); box(ctx, x + 12, y + 72, 24, 12, Math.floor(clock / 20 + k + y / 144) % 3 ? '#2890a0' : '#70f0f0'); }
    }
    return;
  }
  const BANDS = ['#4c90e8', '#5ca0ec', '#70b0f0', '#84c0f4', '#98ccf6', '#acd8f8', '#c0e2fa', '#d4ecfc'];
  BANDS.forEach((col, k) => box(ctx, 0, k * H / 8 - 6, W, H / 8 + 24, col));
  // the country far below: little fields and a river, hardly moving
  for (let j = -1; j < 9; j++) for (let i = -1; i < 13; i++) {
    const gx = i + Math.floor(cx * 0.08 / 96), gy = j + Math.floor(cy * 0.08 / 96), h = hash(gx, gy + 900);
    if (h < 0.45) box(ctx, i * 96 - wrap(cx * 0.08, 96), j * 96 - wrap(cy * 0.08, 96), 72 + Math.floor(h * 4) * 12, 60, ['#8cc4a040', '#b8d09040', '#78b0c840', '#a0c89040'][Math.floor(h * 9) % 4]);
  }
  for (const [par, step, s, top, side, drift] of [[0.25, 420, 0.7, '#e4f0fc', '#bcd4f0', 0.15], [0.55, 660, 1.3, '#ffffff', '#cfe0f6', 0.35]]) {
    const ox = cx * par - clock * drift, oy = cy * par;
    for (let j = Math.floor(oy / step) - 1; j <= Math.floor((oy + H) / step); j++) for (let i = Math.floor(ox / step) - 1; i <= Math.floor((ox + W) / step); i++) {
      if (hash(i + s * 10, j) < 0.35) continue;
      cloud(ctx, i * step - ox + hash(i, j) * step * 0.6, j * step - oy + hash(j, i) * step * 0.6, s, top, side);
    }
  }
}

// each district's deck: the wall under its floor, its shadow line, the rock under that, and the rail round the top
const EDGES = [
  { wall: [214, 204, 188], line: [150, 130, 110], rock: [128, 136, 170], rail: [226, 190, 80] },
  { wall: [150, 120, 88], line: [96, 72, 52], rock: [112, 128, 116], rail: [240, 236, 214] },
  { wall: [150, 158, 178], line: [88, 96, 118], rock: [100, 108, 140], rail: [250, 190, 40] },
  { wall: [210, 150, 120], line: [140, 90, 80], rock: [132, 120, 160], rail: [250, 250, 250] },
  { wall: [88, 98, 124], line: [50, 56, 80], rock: [56, 62, 88], rail: [250, 130, 40] },
];
const solidAt = (x, y) => deckAt(x, y) || bridgeAt(x, y);
/** The colour at (X, Y) off the deck: rail, wall, rock, or null for open sky. */
export function rimColour(q, X, Y) {
  const E = EDGES[q], x = X + 6, y = Y + 6;
  if (solidAt(x - 24, y) || solidAt(x + 24, y) || solidAt(x, y + 24)) return Math.floor((X + Y) / 24) % 2 ? E.rail : E.line;
  let k = 0;
  for (let d = 12; d <= 216; d += 12) if (solidAt(x, y - d)) { k = d; break; }
  if (!k) return null;
  if (k <= 24) return E.rail;
  if (k <= 84) return X % 96 < 12 || k > 72 ? E.line : k > 36 && k <= 60 && X % 96 >= 36 && X % 96 < 72 ? [255, 232, 160] : E.wall; // a lit window now and then
  if (k > 96 + Math.floor(hash(Math.floor(X / 36), 5) * 10) * 12) return null; // the underside hangs in ragged points
  return E.rock.map(v => v * (1 - (k - 96) / 300) * (hash(Math.floor(X / 36), Math.floor(Y / 24)) < 0.25 ? 0.82 : 1));
}
