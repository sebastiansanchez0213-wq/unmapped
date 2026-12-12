// LOOM: for each gap, work out the pulls that make a way across, pull them, fetch the spool, and weave.
// It looks again before every pull (you may be pulling too), and never pulls the cloth out from under you.

import { GAPS, COLS, LOOM, slid, across, gapAt } from '../loom.js';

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
  // somebody else out on gap k, whom a pull would carry off
  const busy = k => Object.values(h.state.players).some(p => p !== h.me && p.area === 'planet' && !p.hover?.on && gapAt(p.x, p.y) === k);
  let asked = false;
  for (let steps = 0; steps < 200; steps++) {
    const left = GAPS.map((_, k) => k).filter(k => !h.ws.spool[k]);
    if (!left.length) break;
    const k = left.find(i => !busy(i) || across(i, h.ws.at[i]));
    if (k === undefined) { // you are out there: it waits
      if (!asked) h.say?.('STEP OFF THE CLOTH AND I WILL PULL THE NEXT ONE.');
      asked = true;
      yield* h.wait(50);
      steps--;
      continue;
    }
    const g = GAPS[k];
    if (across(k, h.ws.at[k])) {
      yield* h.far(g.spool, 60);
      yield* h.use();
      yield* h.far({ x: g.winches[0].x, y: g.bottom + 200 }, 60); // back over
      continue;
    }
    const pulls = solve(k, h.ws.at[k]);
    if (!pulls) return;
    const i = pulls.findIndex(n => n > 0);
    yield* h.far(g.winches[i], 40);
    if (!busy(k) && Math.hypot(h.me.x - g.winches[i].x, h.me.y - g.winches[i].y) <= 70) yield* h.use();
  }
  for (let tries = 0; !h.ws.woven && tries < 4; tries++) {
    yield* h.far({ x: LOOM.x, y: LOOM.y + 70 }, 60);
    yield* h.use();
  }
}
