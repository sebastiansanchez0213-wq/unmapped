// The wild one, waiting to be tamed: drawn where it stands, with its trust in square hearts, the feeding bar,
// and an arrow at the edge of the screen while it is out of sight.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { WILD_ON, TRUST, FEED_TICKS, HOP_TICKS } from '../sim/tame.js';
import { drawHelper } from './helperart.js';
import { drawShadowed, textWidth } from './pixeltext.js';

const wildHere = state => {
  const ws = state.worlds?.[state.landed], w = ws?.wild;
  return w && !w.done && WILD_ON[state.landed] ? w : null;
};
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function heart(ctx, x, y, colour) {
  ctx.fillStyle = colour;
  HEART.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') ctx.fillRect(x + i * 2, y + j * 2, 2, 2); }));
}

export function wildStanding(ctx, state, cx, cy, clock) {
  const w = wildHere(state);
  if (!w) return [];
  return [{
    id: 'tame',
    y: w.y,
    draw: () => {
      const lift = w.hop ? Math.round(Math.sin(w.hop / HOP_TICKS * Math.PI) * 70) : 0;
      const x = Math.round(w.x - cx), y = Math.round(w.y - cy) - lift;
      if (x < -60 || y < -80 || x > W + 60 || y > H + 80) return;
      drawHelper(ctx, WILD_ON[state.landed], x, y, 'down', w.hop > 0, clock);
      for (let i = 0; i < TRUST; i++) heart(ctx, x - 26 + i * 19, y - 56, i < w.trust ? '#ff6c8c' : 'rgba(20,16,30,0.7)');
      if (w.fed > 0) {
        ctx.fillStyle = '#14101e'; ctx.fillRect(x - 26, y - 70, 52, 8);
        ctx.fillStyle = '#a8f0b8'; ctx.fillRect(x - 24, y - 68, Math.round(48 * w.fed / FEED_TICKS), 4);
      } else if (!w.hop && Math.trunc(clock / 25) % 2) drawShadowed(ctx, 'HOLD E', x - textWidth('HOLD E') / 2, y - 70, 1, '#ffe27a');
    },
  }];
}

export function wildArrow(ctx, state, cx, cy) {
  const w = wildHere(state);
  if (!w) return;
  const x = w.x - cx, y = w.y - cy;
  if (x > 0 && y > 0 && x < W && y < H) return;
  const dx = x - W / 2, dy = y - H / 2, k = Math.min((W / 2 - 60) / Math.abs(dx || 1), (H / 2 - 60) / Math.abs(dy || 1));
  const px = Math.round(W / 2 + dx * k), py = Math.round(H / 2 + dy * k), a = Math.atan2(dy, dx);
  ctx.fillStyle = '#ff6c8c';
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) ctx.fillRect(Math.round(px - Math.cos(a) * i * 5 - Math.sin(a) * side * i * 4) - 3, Math.round(py - Math.sin(a) * i * 5 + Math.cos(a) * side * i * 4) - 3, 6, 6);
  }
  drawShadowed(ctx, 'WILD ALIEN', px - textWidth('WILD ALIEN') / 2, py + 18, 1, '#ffd0dc');
}