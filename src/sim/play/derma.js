// DERMA: six oddities, the pressure valve, then listen at the navel.

import { ODD, VALVE, NAVEL } from '../derma.js';
import { deeperMain } from './deeper.js';

export function* derma(h) {
  const found = () => h.ws.odd.filter(Boolean).length;
  for (let tries = 0; found() < 6 && tries < 20; tries++) {
    yield* h.go(h.closest(ODD.filter((o, k) => !h.ws.odd[k])), 100);
    yield* h.wait(60); // read what it is
  }
  if (!h.ws.valve) yield* h.go(VALVE, 130);
  for (let tries = 0; !h.ws.listened && tries < 5; tries++) yield* h.go({ x: NAVEL.x, y: NAVEL.y - 170 }, 60);
  yield* deeperMain(h, 'Derma');
}