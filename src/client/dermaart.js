// Derma.paint: the skin (dermaskin.js), what lies in it (dermaodd.js) and the beasts that lie flat. Hairs, giants,
// small life and the beasts that stand are drawn in turn with the crew (standingBeasts in dermabeastart.js).

import { ground, pulse, ahead, swell } from './dermaskin.js';
import { paintOdd } from './dermaodd.js';
import { paintBeasts, hudBeasts } from './dermabeastart.js';

export function paintDerma(g, ws, cx, cy, clock) {
  swell(ws.valve); // (the redness round the valve goes down once it is open)
  ground(g.ctx, cx, cy); pulse(g.ctx, cx, cy, clock); ahead(cx, cy);
  paintOdd(g.ctx, ws, cx, cy, clock);
  paintBeasts(g, ws, cx, cy, clock);
}

/** What the things in the skin are doing to you. */
export function shadeDerma(g, ws, px, py, clock, player) { hudBeasts(g, ws, player, clock); }
