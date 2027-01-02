// Where everything is aboard: a small ship, the airlock behind and navigation at the front. No drawing, no input.

import { JavaRandom } from './rng.js';

export const MAP_W = 5360, MAP_H = 1900;
// systems
export const BRIDGE = 0, NAV = 1, SHIELDS = 2, LIFE = 3, MED = 4, REACTOR = 5, COOLANT = 6, FUEL = 7, GREEN = 8, STORE = 9;
export const ROOM = ['BRIDGE', 'NAVIGATION', 'SHIELD CONTROL', 'LIFE SUPPORT', 'MEDBAY',
  'REACTOR', 'COOLANT PLANT', 'FUEL BAY', 'GREENHOUSE', 'STORAGE'];
export const MAIN_NAME = ['AFT PASSAGE', 'MID PASSAGE', 'FORE PASSAGE'];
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

// The ship is two rooms: the airlock, and navigation beside it with one door between. The other names above are of
// rooms it used to have; each is an empty place far off, so the numbering (and old saves) still make sense. The
// airlock lies where it always did: where the ship stands on a planet is worked out from it.
const AIR = { x: 2360, y: 360, w: 480, h: 400, at: [100, 250] };
const COCKPIT = { x: 2880, y: 340, w: 460, h: 440, at: [140, 110], bad: [320, 350] };
const WAY = { x: 2860, y: 560 }; // the middle of the door
/** Whether this ship's airlock is on the upper side, drawn from its seed as it always was: planets in old saves lie that way round. */
function airlockUp(seed) {
  const r = new JavaRandom(seed);
  shuffle([0, 1, 2], r); r.nextInt(301); r.nextInt(301);
  return shuffle([0, 1, 2, 3, 4, 5], r)[4] % 2 === 0;
}

export function deckLayout(seed) {
  let deck = built.get(seed);
  if (deck) return deck;
  const up = airlockUp(seed);
  const place = r => ({ x: r.x, y: up ? r.y : MAP_H - r.y - r.h, w: r.w, h: r.h, up });
  const within = (r, [x, y]) => ({ x: r.x + x, y: r.y + y });
  const air = place(AIR), cockpit = place(COCKPIT), gone = { x: -9000, y: -9000, w: 0, h: 0, up };
  const rooms = ROOM.map((_, i) => (i === NAV ? cockpit : gone)), mains = [], sides = SIDE_NAME.map((_, i) => (i === AIRLOCK - 10 ? air : gone));
  const stations = rooms.map(r => within(r, r === gone ? [0, 0] : COCKPIT.at)), faultAt = rooms.map(r => within(r, r === gone ? [0, 0] : COCKPIT.bad));
  const walled = [air, cockpit];
  const doors = [{ x: WAY.x - 44, y: (up ? WAY.y : MAP_H - WAY.y) - 80, w: 88, h: 160, a: 0, b: 1, arch: false }];
  const seat = within(cockpit, [310, 215]);
  const spots = [...stations, ...sides.map(r => within(r, r === gone ? [0, 0] : AIR.at)), within(gone, [0, 0])];
  const wardrobe = within(air, [up ? 210 : 260, 105]); // by the suits
  deck = { rooms, stations, faultAt, mains, sides, walled, doors, seat, spots, crops: [], wardrobe, up };
  built.set(seed, deck);
  return deck;
}

export function walkable(deck, doorOpen, x, y) {
  return deck.walled.some(r => inside(r, 20, x, y)) || deck.doors.some((d, i) => (d.arch || doorOpen[i]) && inside(d, 0, x, y));
}

/** Which system's room (x, y) is in, or -1. */
export function bayAt(deck, x, y) {
  for (let i = 0; i < 10; i++) if (inside(deck.rooms[i], 0, x, y)) return i;
  return -1;
}
/** Which walled room (x, y) is in or just beside, or -1. */
export const roomAt = (deck, x, y) => deck.walled.findIndex(r => inside(r, -20, x, y));

export const whereIs = spot => (spot < 10 ? ROOM[spot] : spot === HULL ? ROOM[SHIELDS] : SIDE_NAME[spot - 10]);

/** The airlock room of this layout, and whether its outer wall is the far (upper) one. */
export const airlockRoom = layout => deckLayout(layout).sides[AIRLOCK - 10];
export const farSideUp = room => room.up; // the outer wall is the one away from the door
