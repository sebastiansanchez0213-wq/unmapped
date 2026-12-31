// Derma.paint: the skin (dermaskin.js), what lies in it (dermaodd.js) and the beasts that lie flat. Hairs, giants,
// small life and the beasts that stand are drawn in turn with the crew (standingBeasts in dermabeastart.js).

import { ground, ahead, swell } from './dermaskin.js';
import { paintOdd } from './dermaodd.js';
import { paintBeasts, hudBeasts } from './dermabeastart.js';
import { storyFloor, fightFloor, fightHud } from './parasiteart.js';

export function paintDerma(g, ws, cx, cy, clock) {
  swell(ws.valve); // (the redness round the valve goes down once it is open)
  ground(g.ctx, cx, cy); ahead(cx, cy);
  paintOdd(g.ctx, ws, cx, cy, clock);
  storyFloor(g.ctx, ws, cx, cy, clock);
  if (ws.worm) fightFloor(g.ctx, ws, cx, cy, clock); else paintBeasts(g, ws, cx, cy, clock);
}

/** What the things in the skin are doing to you. */
export function shadeDerma(g, ws, px, py, clock, player) { if (ws.worm) fightHud(g, ws, player); else hudBeasts(g, ws, player, clock); }
