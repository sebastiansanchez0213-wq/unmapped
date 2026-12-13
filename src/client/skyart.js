// The sky round the floating city (sim/auction.js): blue air with the far ground under it and two layers of clouds
// going by.
// Square pixels only. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { hash } from '../sim/auction.js';

const wrap = (v, m) => ((v % m) + m) % m;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / 12) * 12, Math.round(y / 12) * 12, w, h); };
/** A blocky cloud: three or four slabs heaped up, lighter on top. */
function cloud(ctx, x, y, s, top, side) {
  for (const [dx, dy, w, h] of [[0, 24, 168, 36], [24, 0, 96, 36], [60, -24, 60, 36], [132, 12, 72, 36]]) {
    box(ctx, x + dx * s, y + dy * s + 12, Math.round(w * s / 12) * 12, Math.round(h * s / 12) * 12, side);
    box(ctx, x + dx * s, y + dy * s, Math.round(w * s / 12) * 12, Math.round((h - 12) * s / 12) * 12, top);
  }
}
export function drawSky(ctx, cx, cy, clock) {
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

