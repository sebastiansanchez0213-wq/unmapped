// LETHE: light the candles, carry three names from where the bone is to the shrine, then remember your own.

import { CANDLE, SHRINE } from '../lethe.js';
import { deeperMain } from './deeper.js';

export function* lethe(h) {
  for (let tries = 0; h.ws.candle.includes(false) && tries < 12; tries++) {
    const next = h.closest(CANDLE.filter((c, k) => !h.ws.candle[k])), i = CANDLE.indexOf(next);
    yield* h.work(next, 80, () => h.ws.candle[i], 400);
  }
  const door = { x: SHRINE.x, y: SHRINE.y + 60 };
  for (let tries = 0; h.ws.name.includes(false) && tries < 30; tries++) {
    if (h.ws.carry < 0) {
      yield* h.walk(() => h.ws.bone, 30, () => h.ws.carry >= 0);
      if (h.ws.carry < 0) yield* h.use();
    } else {
      const carried = h.ws.carry;
      yield* h.walk(door, 60, () => h.ws.carry < 0);
      if (h.ws.carry === carried) yield* h.use();
    }
  }
  for (let tries = 0; !h.ws.self && tries < 6; tries++) yield* h.work(door, 60, () => h.ws.self, 400);
  yield* deeperMain(h, 'Lethe');
}