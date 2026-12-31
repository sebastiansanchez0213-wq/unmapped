// Derma.paint: the skin (dermaskin.js), what lies in it (dermaodd.js) and the beasts that lie flat. Hairs, giants,
// small life and the beasts that stand are drawn in turn with the crew (standingBeasts in dermabeastart.js).

import { ground, pulse, ahead, swell } from './dermaskin.js';
import { paintOdd } from './dermaodd.js';
import { paintBeasts, hudBeasts } from './dermabeastart.js';

export function paintDerma(g, ws, cx, cy, clock) {
  swell(ws.valve); // (the redness round the valve goes down once it is open)
  ground(g.ctx, cx, cy); pulse(g.ctx, cx, cy, clock); ahead(cx, cy);
  paintOdd(g.ctx, ws, cx, cy, clock);

  // parasite lump
  if (ws.parasite?.infected && ws.parasite.lump && !ws.parasite.lump.dead) {
    const l = ws.parasite.lump;
    const d = Math.hypot(l.x - cx - W / 2, l.y - cy - H / 2);
    if (d < 700) {
      const pulse = 1 + 0.3 * Math.sin(clock * 0.1);
      g.color(200, 60, 60, 120 + 60 * Math.sin(clock * 0.15));
      g.fill(Math.floor(l.x - cx - 14 * pulse), Math.floor(l.y - cy - 14 * pulse), Math.trunc(28 * pulse), Math.trunc(28 * pulse));
      g.color(255, 200, 200, 90);
      g.fill(Math.floor(l.x - cx - 8 * pulse), Math.floor(l.y - cy - 8 * pulse), Math.trunc(16 * pulse), Math.trunc(16 * pulse));
    }
  }

  // parasite boss holes
  if (ws.parasite?.boss) {
    const b = ws.parasite.boss;
    if (b.hole) {
      const pulse = 1 + 0.4 * Math.sin(clock * 0.2);
      g.color(120, 30, 30, 150);
      g.fill(Math.floor(b.hole.x - cx - 30 * pulse), Math.floor(b.hole.y - cy - 30 * pulse), Math.trunc(60 * pulse), Math.trunc(60 * pulse));
      g.color(255, 100, 100, 100);
      g.fill(Math.floor(b.hole.x - cx - 18 * pulse), Math.floor(b.hole.y - cy - 18 * pulse), Math.trunc(36 * pulse), Math.trunc(36 * pulse));
    }
  }

  paintBeasts(g, ws, cx, cy, clock);
}

/** What the things in the skin are doing to you. */
export function shadeDerma(g, ws, px, py, clock, player) {
  const me = player?.parasite;
  if (me && me.grabbed > 0) {
    g.color(255, 80, 80, 40 + 40 * Math.sin(clock * 0.2));
    g.fill(0, 0, W, H);
  } else if (ws.parasite?.infected) {
    g.color(255, 200, 190, 12 + 8 * Math.sin(clock * 0.05));
    g.fill(0, 0, W, H);
  } else {
    g.color(255, 200, 190, 16);
    g.fill(0, 0, W, H);
  }
  hudBeasts(g, ws, player, clock);
}
