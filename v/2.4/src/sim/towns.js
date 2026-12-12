// Gloamhold and Tealmere, brought back whole from the old Osseon (sim/towns/), standing where today's map had its
// cities. This is all the rest of the game needs to know about them.

import * as M from './towns/map.js';

export const TOWNS = M.TOWNS;
const [GLOAM, TEAL] = TOWNS;

// Gloamhold's lanes were quiet: a crowd of Lacunari going to and fro wherever there is room to
{
  const clear = (x, y) => M.townAt(x, y) && !M.housesIn(GLOAM, x - 80, y - 80, x + 80, y + 80).some(h => M.inHouse(h, x, y, 12));
  const lot = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let x = GLOAM.x - 3200; x < GLOAM.x + 3200; x += 330) for (let y = GLOAM.y - 2400; y < GLOAM.y + 2400; y += 330) {
    const across = lot(x, y, 1) < 0.5, long = 120 + lot(x, y, 2) * 220, ex = x + (across ? long : 0), ey = y + (across ? 0 : long);
    if (lot(x, y, 3) < 0.7 && [0, 0.25, 0.5, 0.75, 1].every(q => clear(x + (ex - x) * q, y + (ey - y) * q))) GLOAM.walkers.push({ road: [x, y, ex, ey], t: Math.floor(lot(x, y, 4) * 9000) });
  }
}

/** The square of the map each one takes the place of, keyed by today's city number. */
export const RECTS = {
  0: [GLOAM.x - 3500, GLOAM.y - 2700, 7000, 5400],
  4: [TEAL.x - 3900, TEAL.y - 3100, 7800, 6200], // with a ring of water round it
};

export const townAt = (x, y) => M.townAt(x, y);
/** The bay Tealmere stands in: 0.5 and up is water. Its shore wanders like any other. */
export function bay(x, y) {
  const u = (x - TEAL.x) / 3900, v = (y - TEAL.y) / 3100, d = Math.hypot(u, v);
  if (d > 1.4) return 0;
  const a = Math.atan2(v, u), edge = 1 + 0.09 * Math.sin(a * 3 + 1) + 0.055 * Math.sin(a * 7 + 2) + 0.03 * Math.sin(a * 13) + 0.012 * Math.sin(x / 130 + y / 97) + 0.008 * Math.sin(y / 53 - x / 71);
  return Math.max(0, Math.min(1, 0.5 + (edge - d) * 6));
}
/** Tealmere's lanes are water: true off its sandbanks. */
export const townWet = (t, x, y) => !!t.water && M.bank(t, x, y) <= 0;
export function townHouse(x, y) {
  const t = M.townAt(x, y);
  return !!t && M.housesIn(t, x - 60, y - 60, x + 60, y + 60).some(h => M.inHouse(h, x, y));
}

/** Where the Exchange's counter is now: the doorstep of Tealmere's shop. */
const shop = TEAL.doors.find(d => d.kind === 'shop') ?? TEAL.doors[0];
export const EXCHANGE_AT = [shop.x, shop.y + shop.h / 2 + 40];

const LINES = [
  ['We Lacunari never let a lamp go out. It is bad manners.', 'The big bell has not rung since before my mother was young.', 'You walk very loudly for someone with so few arms.',
    'Tealmere is out east, on the water. You will want a ray.', 'Mind the lanes at night. They move. Not far.'],
  ['Hush. In Tealmere we speak no louder than the water.', 'We count our years in tides. I am about nine thousand.', 'My ray knows the way home better than I do.',
    'It is rude to be dry in somebody else\'s house.', 'The Exchange buys anything that washes up.'],
];

/** The Lacunari walking within `r` of a spot: { x, y, line }, or null. */
export function walkerNear(clock, x, y, r = 56) {
  for (let ti = 0; ti < TOWNS.length; ti++) {
    const t = TOWNS[ti];
    if (Math.abs(x - t.x) > 3600 || Math.abs(y - t.y) > 2800) continue;
    for (let i = 0; i < t.walkers.length; i++) {
      const at = M.walkerAt(t.walkers[i], clock);
      if (Math.hypot(at.x - x, at.y - y) < r) return { x: at.x, y: at.y, line: LINES[ti][i % LINES[ti].length] };
    }
  }
  return null;
}