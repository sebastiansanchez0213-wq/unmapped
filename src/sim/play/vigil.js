// VIGIL: gather levledge, feed a floater three and ride it, rest at a storm shrine.

import { things, floaterAt, beastHomes, underShip, FLOATERS } from '../vigil.js';
import { questPlay } from './questplay.js';

export function* vigil(h) {
  const ws = h.ws, T = things(ws.up), spots = list => list.map(([x, y]) => ({ x, y }));
  // give the hollowmaws a wide berth
  const maws = beastHomes.filter(b => b.kind === 'hollowmaw');
  h.avoid = (x, y) => maws.some(m => Math.abs(m.x - x) < 230 && Math.abs(m.y - y) < 230);
  function* gather(count) {
    for (let tries = 0; ws.bag < count && tries < 20; tries++) {
      const pods = T.food.map(([x, y], i) => ({ x, y, i })).filter(p => !(ws.food[p.i] > ws.clock));
      const pod = h.closest(pods), had = ws.bag;
      yield* h.work(pod, 70, () => ws.bag > had, 260);
    }
  }
  yield* gather(3);
  for (let tries = 0; !ws.rode && tries < 8; tries++) {
    const free = Array.from({ length: FLOATERS }, (_, i) => { const [x, y] = floaterAt(ws, i); return { x, y, i }; })
      .filter(f => !underShip(ws.up, f.x, f.y)); // one drifting over the ship cannot be walked to
    const fed = free.find(f => ws.floaters[f.i]?.fed > 0);
    const i = (fed ?? h.closest(free)).i;
    const needed = 3 - (ws.floaters[i]?.fed ?? 0);
    yield* gather(needed);
    const there = () => { const [x, y] = floaterAt(ws, i); return { x, y }; };
    for (let press = 0; press < 5 && !ws.rode; press++) {
      yield* h.walk(there, 55);
      yield* h.use();
    }
  }
  if (h.me.ride !== undefined && h.me.ride !== null) { // a short flight, then down
    for (let t = 0; t < 150; t++) { h.keys(0, 1); yield; }
    for (let tries = 0; h.me.ride !== null && tries < 20; tries++) {
      yield* h.use();
      for (let t = 0; t < 60 && h.me.ride !== null; t++) { h.keys(1, 1); yield; }
    }
  }
  for (let tries = 0; !ws.rested && tries < 8; tries++) yield* h.go(h.closest(spots(T.shrines)), 80);
  yield* questPlay(h, 'Vigil');
  h.avoid = null;
}