// Where everything is aboard: the layout from ShipInterior.java. The same seed gives the same ship as the
// Java game. No drawing, no input.

import { JavaRandom } from './rng.js';

export const MAP_W = 6360, MAP_H = 1980;
export const RW = 560, RH = 520, MAIN_W = 1760, MAIN_H = 700, SIDE_W = 480, SIDE_H = 400;

// systems
export const BRIDGE = 0, NAV = 1, SHIELDS = 2, LIFE = 3, MED = 4, REACTOR = 5, COOLANT = 6, FUEL = 7, GREEN = 8, STORE = 9;
export const ROOM = ['BRIDGE', 'NAVIGATION', 'SHIELD CONTROL', 'LIFE SUPPORT', 'MEDBAY',
  'REACTOR', 'COOLANT PLANT', 'FUEL BAY', 'GREENHOUSE', 'STORAGE'];
export const MAIN_NAME = ['ENGINEERING', 'COMMAND DECK', 'HABITAT'];
export const MAIN_BAYS = [[REACTOR, COOLANT, FUEL], [STORE, BRIDGE, SHIELDS], [LIFE, MED, GREEN]];
export const SIDE_NAME = ['CREW QUARTERS', 'GALLEY', 'LABORATORY', 'CARGO HOLD', 'AIRLOCK'];
// spots: 0 to 9 are the system consoles, then the side rooms' own, then hull repair
export const QUARTERS = 10, GALLEY = 11, LAB = 12, CARGO = 13, AIRLOCK = 14, HULL = 15;

export const inside = (r, inset, x, y) => x >= r.x + inset && x <= r.x + r.w - inset && y >= r.y + inset && y <= r.y + r.h - inset;

/** Java's Collections.shuffle. */
function shuffle(list, r) {
  for (let i = list.length; i > 1; i--) {
    const j = r.nextInt(i);
    [list[i - 1], list[j]] = [list[j], list[i - 1]];
  }
  return list;
}

const built = new Map();

/** Three halls in a row in any order, NAVIGATION at the right-hand end, side rooms above and below. */
export function deckLayout(seed) {
  let deck = built.get(seed);
  if (deck) return deck;
  const r = new JavaRandom(seed);
  const rooms = [], stations = [], faultAt = [], mains = [], sides = [], walled = [], doors = [];
  const bay = (system, x, y) => {
    rooms[system] = { x, y, w: RW, h: RH };
    stations[system] = { x: x + RW / 2, y: y + 390 };
    faultAt[system] = { x: x + RW / 2, y: y + 252 };
  };
  // a doorway through the 40 px between two rooms, joining walled rooms a and b
  const door = (upright, first, second, a, b) => doors.push(upright
    ? { x: first - 24, y: second - 80, w: 88, h: 160, a, b }
    : { x: first - 80, y: second - 24, w: 160, h: 88, a, b });

  const order = shuffle([0, 1, 2], r);
  const at = [];
  for (let place = 0; place < 3; place++) {
    const m = order[place], x = 200 + place * (MAIN_W + 40), y = 640;
    at[place] = m;
    mains[m] = { x, y, w: MAIN_W, h: MAIN_H };
    for (let k = 0; k < 3; k++) bay(MAIN_BAYS[m][k], x + 20 + k * 580, y + 110);
  }
  for (let m = 0; m < 3; m++) walled.push(mains[m]);
  bay(NAV, 200 + 3 * (MAIN_W + 40), 730);
  walled.push(rooms[NAV]);
  const seat = { x: rooms[NAV].x + RW / 2, y: rooms[NAV].y + 250 };
  faultAt[NAV] = { x: rooms[NAV].x + RW - 100, y: rooms[NAV].y + 310 };
  for (let place = 0; place < 2; place++) door(true, mains[at[place]].x + MAIN_W, 990 + r.nextInt(301) - 150, at[place], at[place + 1]);
  door(true, mains[at[2]].x + MAIN_W, 990, at[2], 3);
  const slots = shuffle([0, 1, 2, 3, 4, 5], r);
  for (let s = 0; s < 5; s++) {
    const place = Math.floor(slots[s] / 2), above = slots[s] % 2 === 0;
    const x = mains[at[place]].x + 80 + r.nextInt(MAIN_W - SIDE_W - 160);
    const y = above ? 640 - 40 - SIDE_H : 640 + MAIN_H + 40;
    sides[s] = { x, y, w: SIDE_W, h: SIDE_H };
    walled.push(sides[s]);
    door(false, x + SIDE_W / 2, above ? y + SIDE_H : 640 + MAIN_H, at[place], walled.length - 1);
  }

  const spots = stations.slice(0, 10);
  for (let i = 0; i < 5; i++) {
    const s = sides[i], n = i + 10;
    spots[n] = { x: s.x + (n === CARGO ? 210 : n === AIRLOCK ? 70 : 240), y: s.y + (n === GALLEY ? 340 : 300) };
  }
  spots[HULL] = { x: rooms[SHIELDS].x + 165, y: rooms[SHIELDS].y + 260 };
  const crops = [0, 1, 2, 3].map(i => ({ x: rooms[GREEN].x + (i % 2 === 0 ? 84 : RW - 84), y: rooms[GREEN].y + (i < 2 ? 171 : 349) }));
  const wardrobe = { x: sides[0].x + 240, y: sides[0].y + 130 }; // the lockers in the crew quarters

  deck = { rooms, stations, faultAt, mains, sides, walled, doors, seat, spots, crops, wardrobe };
  built.set(seed, deck);
  return deck;
}

export function walkable(deck, doorOpen, x, y) {
  return deck.walled.some(r => inside(r, 20, x, y)) || deck.doors.some((d, i) => doorOpen[i] && inside(d, 0, x, y));
}

/** Which system's bay (x, y) counts as, or -1. */
export function bayAt(deck, x, y) {
  for (let i = 0; i < 10; i++) if (inside(deck.rooms[i], 0, x, y)) return i;
  for (let m = 0; m < 3; m++) {
    if (inside(deck.mains[m], 0, x, y)) return MAIN_BAYS[m][Math.max(0, Math.min(2, Math.trunc((x - deck.mains[m].x - 20) / 580)))];
  }
  return -1;
}

/** Which walled room (x, y) is in or just beside, or -1. */
export const roomAt = (deck, x, y) => deck.walled.findIndex(r => inside(r, -20, x, y));

export const whereIs = spot => (spot < 10 ? ROOM[spot] : spot === HULL ? ROOM[SHIELDS] : SIDE_NAME[spot - 10]);

/** The airlock room of this layout, and whether its outer wall is the far (upper) one. */
export const airlockRoom = layout => deckLayout(layout).sides[AIRLOCK - 10];
export const farSideUp = room => room.y < 640; // the outer wall is the one away from the door
