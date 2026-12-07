// The survey stations of the Long Haul (sim/haul.js) on screen: a pylon with a lamp that fills as it charges.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { WORLDS } from '../sim/worlds.js';
import * as Haul from '../sim/haul.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';

const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(x, y, w, h); };

export function standingHaul(name, g, ws, cx, cy, clock, viewer) {
  const spec = WORLDS[name], h = Haul.record(ws);
  if (!spec?.mapW || h.rank >= Haul.RANKS) return [];
  return Haul.stations(name, spec, ws, h.rank)
    .filter(s => !h.done[s.key] && s.x > cx - 80 && s.x < cx + W + 80 && s.y > cy - 20 && s.y < cy + H + 160)
    .map(s => ({
      id: `haul ${s.key}`,
      y: s.y,
      draw: () => {
        const x = Math.round(s.x - cx), y = Math.round(s.y - cy), fill = (h.prog[s.key] ?? 0) / Haul.holdTicks(h.rank);
        const live = viewer && Math.hypot(viewer.x - s.x, viewer.y - s.y) <= Haul.REACH;
        box(g, [0, 0, 0, 60], x - 24, y - 3, 48, 8);
        box(g, [58, 62, 74], x - 12, y - 12, 24, 12);
        box(g, [88, 94, 110], x - 6, y - 78, 12, 68);
        box(g, [58, 62, 74], x - 15, y - 84, 30, 9);
        for (let k = 0; k < 8; k++) box(g, k < Math.round(fill * 8) ? [120, 255, 170] : [30, 40, 46], x - 3, y - 70 + (7 - k) * 7, 6, 5); // the charge, bottom up
        box(g, live && clock % 24 < 12 ? [255, 236, 120] : [255, 120, 80], x - 5, y - 96, 10, 10);
        if (live) {
          const text = `SURVEY ${Math.floor(fill * 100)}%  (RANK ${h.rank + 1})`;
          box(g, [16, 10, 20, 200], x - textWidth(text) / 2 - 4, y - 118, textWidth(text) + 8, 13);
          g.text(text, x - textWidth(text) / 2, y - 115, 1, rgb(190, 255, 210));
        }
      },
    }));
}
