// Auto play on Null: meet Elder Marrow, lead the four little ones back to the spire, tell the Elder.

import { geo } from '../null.js';
import { questPlay } from './questplay.js';

export function* nullPlanet(h) {
  const ws = h.ws;
  const spire = () => { const [x, y] = geo(ws.flip).spire; return { x, y: y + 70 }; };
  yield* h.go(spire(), 40);
  yield* h.wait(30);
  for (let tries = 0; ws.kinHome.some(home => !home) && tries < 24; tries++) {
    const waiting = ws.kin.map((k, i) => i).filter(i => !ws.kinHome[i]);
    const mine = waiting.find(i => ws.kin[i].who === h.me.id);
    const i = mine ?? waiting.reduce((a, b) => (Math.hypot(ws.kin[a].x - h.me.x, ws.kin[a].y - h.me.y) <= Math.hypot(ws.kin[b].x - h.me.x, ws.kin[b].y - h.me.y) ? a : b));
    if (!ws.kin[i].who) {
      yield* h.walk(ws.kin[i], 24);
      yield* h.use();
      if (!ws.kin[i].who) continue;
    }
    yield* h.walk(spire(), 60, () => ws.kinHome[i] || !ws.kin[i].who);
    yield* h.wait(60); // it catches up
  }
  yield* h.go(spire(), 40);
  yield* h.wait(30);
  yield* questPlay(h, 'Null');
}
