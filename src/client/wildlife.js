// The small wildlife of Lethe: plenty of it, each planet its own. None of it bites. Like the life of
// Derma it follows from the clock and fixed numbers, so nothing is saved; how it takes to you is drawn for the one
// looking.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PLACES } from '../sim/villages.js';
import { WORLDS } from '../sim/worlds.js';
import { spot, hash } from '../sim/smallplanet.js';
import { place } from './dermaswarm.js';
import { rgb } from './g.js';
import { sprite } from './planetdraw.js';

// a outline, b body, c light, d shade, e white, f black, g red, h yellow, i green, j blue, k brown, l grey, m pink, n orange, o purple
const pal = (b, c, d) => ['#14101a', b, c, d, '#f4f0e4', '#0c080c', '#d2384c', '#ffdc6e', '#7eae4c', '#62a8d8', '#7a5034', '#9a9ca0', '#f09cb0', '#e08c3c', '#8c60b0'];

// `on` (Mire only): 'water' lives in it, 'land' keeps off it, anything else goes anywhere.
export const WILD = {
};
const SIZE = {};
const SEED = {};
const CELL = 300, CHANCE = 0.62, NOBODY = { x: -9999, y: -9999 };

/** May something live here? */
function fits(name, ws, kind, x, y) {
  const [mw, mh] = SIZE[name];
  if (x < 80 || y < 80 || x > mw - 80 || y > mh - 80) return false;
  return !PLACES[name].villages.some(v => Math.hypot(x - v.x, y - v.y) < 360) && !WORLDS[name].solid(ws, x, y, NOBODY);
}

/** Everything wild near the view, to be drawn in turn with whoever stands about. */
export function standingWild(name, g, ws, cx, cy, clock, viewer, keep) {
  const kinds = WILD[name], seed = SEED[name], out = [];
  for (let j = Math.floor((cy - 220) / CELL); j <= Math.floor((cy + H + 240) / CELL); j++) {
    for (let i = Math.floor((cx - 220) / CELL); i <= Math.floor((cx + W + 220) / CELL); i++) {
      const home = spot(CELL, seed, CHANCE, i, j);
      if (!home) continue;
      const h = home[2];
      let kind = kinds[Math.floor(hash(i, j, seed + 1) * kinds.length)];
      if (!fits(name, ws, kind, home[0], home[1]) || keep?.touches(home[0], home[1], 100, 60)) continue;
      const big = kind.px >= 5 || kind.move === 'watch' || kind.move === 'duck';
      const herd = kind.move === 'swarm' ? 7 + Math.floor(hash(i, j, seed + 2) * 5) : big ? 1 : 1 + Math.floor(hash(i, j, seed + 2) * 3);
      for (let n = 0; n < herd; n++) {
        const c = place(kind, home, n, h, clock, viewer), rows = c.hidden ? null : kind.art[c.frame];
        if (!rows) continue; // gone into its hole, or under
        let { x: wx, y: wy } = c;
        const px = kind.px, wide = rows[0].length * px, tall = rows.length * px;
        const at = keep ? keep.out(wx, wy, wide / 2, tall + c.up) : { x: wx, y: wy };
        if (!at) continue;
        const x = Math.round((at.x - cx) / px) * px, y = Math.round((at.y - cy) / px) * px;
        if (x < -80 || y < -20 || x > W + 80 || y > H + 130) continue;
        out.push({
          y: at.y,
          id: `w${i},${j},${n}`, // (so a moved one stays moved as it wanders)
          draw: () => {
            if (kind.move !== 'swarm' && kind.on !== 'water') { g.color(0, 0, 0, 60); g.fill(x - wide / 2 + px, y - px, wide - px * 2, px * 2); }
            const up = Math.round(c.up / px) * px;
            if (kind.glow) { g.color(...kind.glow, 36); g.fill(x - wide, y - up - tall - px * 3, wide * 2, tall + px * 6); }
            sprite(g, rows, kind.pal, x, y - up, px, c.face < 0);
            if (kind.on === 'water') { g.color(110, 130, 90, 150); g.fill(x - wide / 2 - px * 2, y - px, wide + px * 4, px); }
          },
        });
      }
    }
  }
  return out;
}