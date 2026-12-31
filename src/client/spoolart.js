// The stitchers of Empyrean, drawn: 3 pixels a dot. Where they are is in sim/spools.js.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { empyrean } from '../sim/empyrean.js';
import { CELL, herd, walk } from '../sim/spools.js';
import * as K from './dots.js';
import { flat } from './dermaflora.js';

const { picture, stamp, tone, raw, rect, line, lump } = K, P = 3, WIDE = 40;
const mod = (a, b) => a - Math.floor(a / b) * b;
const pic = (key, w, h, f) => picture(`empyrean ${key}`, w, h, () => { K.rough(0); f(w >> 1, h - 3); });

/** A stitcher: a bobbin on three steel pins with a needle in front, sewing at the ground. */
const stitcher = (v, f) => pic(`stitcher ${v} ${f}`, 62, 54, (x, b) => {
  const T = ['#5a4a70', '#7a3a4e', '#3c6a72'][v], pin = (a, c, d, e) => { line(a, c, d, e, '#23243a', 3); line(a, c, d, e, '#98a2b2', 2); line(a, c, d, e, '#e4eaea', 1); };
  const s = f === 1 ? 3 : f === 2 ? -2 : 0; pin(x - 6, b - 26, x - 13 + s, b - 1); pin(x + 1, b - 26, x + 2 - s, b); pin(x + 6, b - 27, x + 12 + s * 0.5, b - 2);
  lump(x - 1, b - 32, 11, 9, T, (i, j, c) => { const q = mod(i * 0.7 + j * 1.3 + (i > x ? 2 : 0), 4), l = (i - x) * 0.05 + (j - b + 32) * 0.09; return q < 1 ? tone(c, -0.44) : l < -0.4 ? tone(c, 0.36) : l < 0.1 ? tone(c, 0.12) : tone(c, -0.14); }, { ...flat, edge: tone(T, -0.7), n: 2.7, ph: v });
  for (const d of [-9, 7]) { rect(x + d - 1, b - 42, 4, 20, '#23243a'); rect(x + d, b - 41, 2, 18, '#b4bec8'); rect(x + d, b - 41, 1, 9, '#ffffff'); }
  const dip = f === 3 ? 14 : f === 0 ? 0 : 4; pin(x + 9, b - 33, x + 19, b - 28 + dip); pin(x + 19, b - 28 + dip, x + 25, b - 17 + dip); rect(x + 12, b - 33 + (dip >> 2), 3, 2, '#23243a');
  for (let i = 0; i < 20; i++) raw(x - 11 - i * 0.8, b - 30 + i * 1.4 + Math.sin(i * 0.5) * 2, i % 3 ? T : tone(T, 0.3));
});
/** One of the three colours at step f of four. */
export const spoolArt = (v, f) => stitcher(v % 3, f % 4);
/** One with its foot at (x, y) on the screen, for the hover menu. */
export function drawSpool(g, x, y, clock = 0, flip = false) { stamp(g.ctx, spoolArt(0, Math.floor(clock / 14)), Math.round(x), Math.round(y), 0, 0, P, flip); }
/** Those near the view, to be drawn in turn with whoever stands about; none while the Puppet Master is fought. */
export function standingSpools(ctx, ws, cx, cy, clock, viewer) {
  const out = [];
  if (viewer?.puppet || viewer?.gate) return out;
  const { solid } = empyrean;
  for (let j = Math.floor((cy - 420) / CELL); j <= Math.floor((cy + H + 480) / CELL); j++) for (let i = Math.floor((cx - 620) / CELL); i <= Math.floor((cx + W + 620) / CELL); i++) herd(ws, solid, i, j).forEach((o, n) => {
    const { x, y, face } = walk(ws, solid, o, n, clock, viewer);
    if (x < cx - 110 || x > cx + W + 110 || y < cy - 10 || y > cy + H + 200) return;
    out.push({ id: `spool ${i},${j},${n}`, y: y - 24, draw() {
      const X = Math.round((x - WIDE) / 3) * 3 - cx, Y = Math.round((y - 2) / 3) * 3 - cy;
      ctx.fillStyle = 'rgba(70,26,44,0.28)'; ctx.fillRect(X, Y, WIDE * 2, 6); ctx.fillRect(X + 9, Y + 6, WIDE * 2 - 18, 3);
      stamp(ctx, spoolArt(o.v, Math.floor(clock / 14 + n * 1.7) % 4), x, y + 6, cx, cy, P, face < 0);
    } });
  });
  return out;
}
