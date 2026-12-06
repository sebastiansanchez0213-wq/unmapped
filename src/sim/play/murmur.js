// MURMUR: fetch the three tongues, then ring the bell. Caught, it simply sets out again.

import { TONGUES, BELL } from '../murmur.js';

export function* murmur(h) {
  for (let tries = 0; h.ws.tongue.includes(false) && tries < 30; tries++) {
    const next = h.closest(TONGUES.filter((t, i) => !h.ws.tongue[i]));
    yield* h.far(next, 60);
    yield* h.use();
  }
  for (let tries = 0; !h.ws.rung && tries < 20; tries++) {
    yield* h.far({ x: BELL.x, y: BELL.y + 80 }, 60);
    yield* h.use();
  }
}
