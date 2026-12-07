// The ground the landed ship covers. Nothing alive that lives on a planet may walk, crawl or fly into it.
// A creature is a box about its feet: `half` to either side, `tall` upward.

import { shipPlace, HULL_EDGE } from './primer.js';
import { deckLayout } from './deck.js';

const HALF = 34, TALL = 70, FOOT = 10;

/** The walled rooms of the parked ship, as places on the planet, grown by the hull; null if no ship is down. */
function boxes(state) {
  if (!state.landed || !state.aboard) return null;
  const place = shipPlace(state);
  return deckLayout(state.aboard.layout).walled.map(r => ({
    x0: place.x + r.x - HULL_EDGE, y0: place.y + r.y - HULL_EDGE, x1: place.x + r.x + r.w + HULL_EDGE, y1: place.y + r.y + r.h + HULL_EDGE,
  }));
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