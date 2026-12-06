// Loom on screen: ground woven over and under, the unwoven gaps with their strips of cloth, the winches (each marked
// with the colours of the strips it drags), spools, the Great Loom, and the loose threads going up. Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as L from '../sim/loom.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { sprite, pixels } from './planetdraw.js';

const GROUND = [[196, 168, 128], [176, 148, 110], [214, 190, 150], [150, 80, 72], [78, 110, 128], [130, 112, 84]].map(c => rgb(...c));
const STRIP = [[196, 72, 66], [76, 128, 190], [222, 176, 70], [96, 150, 96], [156, 96, 170]];
const SPOOL_C = [[210, 66, 60], [74, 130, 220], [240, 196, 70]];
const SPOOL = ['aaaaaaa', '.bbbbb.', '.ccccc.', '.bbbbb.', '.ccccc.', '.bbbbb.', 'aaaaaaa'];

export function paintLoom(g, ws, cx, cy, clock) {
  // over and under: each little square shows the warp or the weft, with wide dyed stripes running through
  pixels(g, 8, cx, cy, (i, j) => {
    const over = ((i >> 1) + (j >> 1)) & 1, across = over ? i : j;
    if (i % 2 === 0 && j % 2 === 0 && hash(i, j, 931) > 0.9) return GROUND[5];
    const band = Math.floor((over ? j : i) / 46), dyed = hash(band, over, 932);
    if (dyed > 0.86) return GROUND[dyed > 0.93 ? 3 : 4];
    return GROUND[(across & 1) ? 1 : noise(i / 20, j / 20, 933) > 0.62 ? 2 : 0];
  });
  const box = (x, y, w, h, colour) => { g.color(...colour); g.fill(Math.round(x - cx), Math.round(y - cy), w, h); };
  const on = (x0, y0, x1, y1) => x1 > cx && y1 > cy && x0 < cx + W && y0 < cy + H;

  L.GAPS.forEach((gap, k) => {
    if (!on(gap.left - 100, gap.top - 100, gap.left + L.WIDE + 100, gap.bottom + 200)) return;
    const { left, top, bottom, rows } = gap, mouth = top + L.LEDGE;
    box(left - L.MOAT, top - L.MOAT, L.WIDE + L.MOAT * 2, bottom - top + L.MOAT, [20, 14, 38]);
    for (let i = 0; i < 90; i++) { // threads hanging in the dark
      const x = left + hash(i, k, 934) * L.WIDE, y = mouth + hash(i, k, 935) * (rows * L.TILE - 60);
      box(x, y, 3, 24 + hash(i, k, 936) * 40, [90, 80, 130, 140]);
    }
    box(left, top, L.WIDE, L.LEDGE, [186, 156, 118]); // the far side
    for (let x = 0; x < L.WIDE; x += 16) box(left + x, mouth - 8, 8, 18 + (x % 48 ? 6 : 0), [186, 156, 118]);
    const since = ws.pulled && ws.pulled.k === k ? ws.ticks - ws.pulled.t : 99;
    for (let r = 0; r < rows; r++) {
      const y = mouth + r * L.TILE, colour = STRIP[r];
      box(left - L.MOAT, y + L.TILE / 2 - 3, L.WIDE + L.MOAT * 2, 6, [...colour, 120]); // the thread the strip runs on
      box(left - L.MOAT - 34, y + L.TILE / 2 - 14, 28, 28, colour);
      const slide = since < 10 && ws.pulled.rows.includes(r) ? -L.TILE * (1 - since / 10) : 0;
      for (let c = 0; c < L.COLS; c++) {
        if (!L.cloth(k, ws.at[k], r, c)) continue;
        const x = left + c * L.TILE + (c === 0 && slide ? 0 : slide);
        box(x, y, L.TILE, L.TILE, [26, 18, 30]);
        box(x + 4, y + 4, L.TILE - 8, L.TILE - 8, colour);
        for (let a = 12; a < L.TILE - 12; a += 16) {
          box(x + a, y + 8, 6, L.TILE - 16, [255, 255, 255, 40]);
          box(x + 8, y + a, L.TILE - 16, 6, [0, 0, 0, 40]);
        }
      }
    }
    if (ws.woven) for (let x = 0; x < L.WIDE; x += 20) box(left + x, mouth, 4, rows * L.TILE, [240, 220, 180, 70]);
    gap.winches.forEach((w, i) => {
      box(w.x - 26, w.y - 40, 52, 46, [60, 40, 30]);
      box(w.x - 20, w.y - 34, 40, 34, [140, 100, 62]);
      for (let a = 0; a < 3; a++) box(w.x - 20, w.y - 30 + a * 11, 40, 4, [196, 160, 110]);
      const side = since < 14 ? 8 : -8;
      box(w.x + 26, w.y - 26 + side, 14, 8, [40, 28, 20]);
      gap.links[i].forEach((row, n) => box(w.x - gap.links[i].length * 13 + n * 26 + 2, w.y + 14, 22, 22, STRIP[row]));
    });
    g.label(gap.name, left + L.WIDE / 2 - cx, bottom + 160 - cy, 2, '#fff2d8');
    if (!ws.spool[k]) sprite(g, SPOOL, [[110, 80, 50], SPOOL_C[k], [255, 236, 210]].map(c => rgb(...c)), gap.spool.x - cx, gap.spool.y - cy + Math.round(Math.sin(clock * 0.08 + k) * 3) * 2, 8);
  });

  const { x, y } = L.LOOM;
  if (on(x - 220, y - 360, x + 220, y + 60)) {
    box(x - 150, y - 300, 26, 300, [96, 60, 36]);
    box(x + 124, y - 300, 26, 300, [96, 60, 36]);
    box(x - 170, y - 320, 340, 26, [126, 82, 48]);
    box(x - 170, y - 60, 340, 22, [126, 82, 48]);
    const have = ws.spool.filter(Boolean).length;
    for (let i = 0; i < 24; i++) {
      const lit = ws.woven || i % 3 < have;
      box(x - 118 + i * 10, y - 294, 4, 234, lit ? SPOOL_C[i % 3] : [90, 76, 60, 90]);
    }
    if (ws.woven) for (let r = 0; r < 20; r++) box(x - 120, y - 290 + r * 11 + (Math.floor(clock / 6 + r) % 2) * 2, 240, 5, SPOOL_C[r % 3]);
  }
  L.ENDS.forEach((e, i) => { // from the ground up out of sight
    if (!on(e.x - 60, e.y - H, e.x + 60, e.y + 40)) return;
    const sway = Math.round(Math.sin(clock * 0.03 + i * 2) * 3) * 3;
    for (let k = 0; k < 40; k++) box(e.x + Math.round(sway * k / 14), e.y - 20 - k * 24, 4, 24, [255, 214, 90, 230 - k * 4]);
    box(e.x - 10, e.y - 20, 22, 16, [255, 196, 60]);
    box(e.x - 4, e.y - 14, 10, 6, [255, 245, 190]);
    if (!ws.end[i]) box(e.x - 3, e.y - 56 - (Math.floor(clock / 10) % 2) * 4, 8, 8, [255, 255, 255]);
  });
}
