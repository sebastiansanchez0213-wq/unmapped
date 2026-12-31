// Auto play on Tempus: the story of Ysmere from the first clock to the last jump, with the Pause half way (extras.js).

import * as Y from '../ysmere.js';
import { shipPlace } from '../primer.js';
import { ysmere } from './extras.js';

function* home(h) {
  const place = shipPlace(h.state), s = h.ws.ys;
  h.never = (x, y) => Y.sinking(s, x, y);
  yield* h.far({ x: place.doorX, y: place.ground + (place.up ? -60 : 60) }, 200);
}

export function* tempus(h) {
  yield* ysmere(h);
}
tempus.home = home;
