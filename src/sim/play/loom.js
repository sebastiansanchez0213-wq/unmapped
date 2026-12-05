// LOOM: for each gap, work out the pulls that make a way across, pull them, fetch the spool, and weave.

import { GAPS, COLS, LOOM, slid, across } from '../loom.js';

/** The fewest pulls of each winch that join the cloth up from how it lies now. */
export function solve(k, at) {
  const winches = GAPS[k].links.length;
  let best = null, cost = Infinity;
  for (let n = 0; n < COLS ** winches; n++) {
    const pulls = Array.from({ length: winches }, (_, i) => Math.floor(n / COLS ** i) % COLS);
    const sum = pulls.reduce((a, b) => a + b, 0);
    if (sum >= cost) continue;
    const more = slid(k, pulls);
    if (across(k, at.map((v, r) => (v + more[r]) % COLS))) { best = pulls; cost = sum; }
  }
  return best;
}

export function* loom(h) {
  for (let k = 0; k < GAPS.length; k++) {
    const g = GAPS[k];
    for (let tries = 0; !h.ws.spool[k] && tries < 4; tries++) {
      const pulls = solve(k, h.ws.at[k]);
      if (!pulls) return;
      for (let i = 0; i < pulls.length; i++) {
        if (!pulls[i]) continue;
        yield* h.far(g.winches[i], 40);
        for (let n = 0; n < pulls[i]; n++) yield* h.use();
      }
      yield* h.far(g.spool, 60);
      yield* h.use();
      yield* h.far({ x: g.winches[0].x, y: g.bottom + 200 }, 60); // back over
    }
  }
  for (let tries = 0; !h.ws.woven && tries < 4; tries++) {
    yield* h.far({ x: LOOM.x, y: LOOM.y + 70 }, 60);
    yield* h.use();
  }
}
