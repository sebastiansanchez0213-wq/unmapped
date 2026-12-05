// MIRE: three sunken lanterns, five glowstones, the engine. Keep walking over the mud.

import { LANTERN, ENGINE } from '../mire.js';

export function* mire(h) {
  const held = () => h.ws.lantern.filter(Boolean).length;
  for (let tries = 0; held() < 3 && !h.ws.fed && tries < 12; tries++) {
    const i = LANTERN.indexOf(h.closest(LANTERN.filter((l, k) => !h.ws.lantern[k])));
    yield* h.work(LANTERN[i], 80, () => h.ws.lantern[i], 400);
  }
  for (let tries = 0; h.ws.stones < 5 && !h.ws.fed && tries < 30; tries++) {
    const shard = h.closest(h.ws.shards);
    yield* h.go(shard, 70);
  }
  for (let tries = 0; !h.ws.fed && tries < 5; tries++) yield* h.go(ENGINE, 140);
}