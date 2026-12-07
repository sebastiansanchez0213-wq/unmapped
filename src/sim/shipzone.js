// The ground the landed ship covers. Nothing alive that lives on a planet may walk, crawl or fly into it.
// A creature is a box about its feet: `half` to either side, `tall` upward.

import { shipPlace, hullRect } from './primer.js';

const HALF = 34, TALL = 70, FOOT = 10;

/** The compact hull of the parked ship, as a box on the planet; null if no ship is down. */
function boxes(state) {
  if (!state.landed || !state.aboard) return null;
  const r = hullRect(shipPlace(state));
  return [{ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }];
}

const hit = (b, x, y, half, tall) => x + half > b.x0 && x - half < b.x1 && y + FOOT > b.y0 && y - tall < b.y1;

/**
 * For one moment of one landing: `touches(x, y)` says whether a creature there would be in the ship, and
 * `out(x, y)` gives the nearest spot outside it ({x, y}), the same spot if it was never in, or null.
 */
export function shipKeep(state) {
  const all = boxes(state);
  const touches = (x, y, half = HALF, tall = TALL) => !!all && all.some(b => hit(b, x, y, half, tall));
  const out = (x, y, half = HALF, tall = TALL) => {
    if (!all) return { x, y };
    for (let tries = 0; tries < 4; tries++) {
      const b = all.find(r => hit(r, x, y, half, tall));
      if (!b) return { x, y };
      // out through the nearest side
      const ways = [[b.x0 - half - x - 1, 0], [b.x1 + half - x + 1, 0], [0, b.y0 - FOOT - y - 1], [0, b.y1 + tall - y + 1]];
      const [dx, dy] = ways.sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0];
      x += dx;
      y += dy;
    }
    return touches(x, y, half, tall) ? null : { x, y };
  };
  return { touches, out };
}
