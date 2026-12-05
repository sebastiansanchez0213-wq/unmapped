// CORRIDOR: the three pages, locker 207, the office.

import { pagePos, LOCKER, OFFICE } from '../corridor.js';

export function* corridor(h) {
  for (let i = 0; i < 3; i++) if (!h.ws.page[i]) yield* h.walk(() => pagePos(i, h.state.tick), 60, () => h.ws.page[i]);
  if (!h.ws.bag) yield* h.go(LOCKER, 80);
  if (!h.ws.handed) yield* h.go(OFFICE, 90);
}