// Where everything is aboard: one hauler, stern at the left, cockpit at the right, its rooms of all sizes strung
// along a passage in three crooked stretches. No drawing, no input.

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

// The plan, for a ship whose airlock is on the upper side (else it is built upside down): where each room lies, and
// inside it (from its own top left corner) the console and the place where things go wrong.
const PLAN = [
  { x: 4080, y: 680, w: 560, h: 520, at: [280, 250], bad: [280, 400] },   // bridge
  { x: 4680, y: 740, w: 460, h: 440, at: [140, 110], bad: [320, 350] },   // navigation, the cockpit
  { x: 3580, y: 1100, w: 460, h: 400, at: [320, 110], bad: [320, 280] },  // shields
  { x: 3380, y: 420, w: 460, h: 400, at: [300, 110], bad: [300, 270] },   // life support
  { x: 2880, y: 440, w: 460, h: 380, at: [110, 110], bad: [330, 250] },   // medbay
  { x: 240, y: 700, w: 600, h: 560, at: [150, 110], bad: [430, 440] },    // reactor
  { x: 880, y: 400, w: 480, h: 420, at: [330, 110], bad: [350, 290] },    // coolant
  { x: 940, y: 1120, w: 540, h: 400, at: [150, 110], bad: [180, 280] },   // fuel
  { x: 2980, y: 1100, w: 560, h: 440, at: [430, 110], bad: [300, 350] },  // greenhouse
  { x: 1400, y: 460, w: 420, h: 360, at: [300, 110], bad: [300, 250] },   // storage
];
const PASSAGE = [{ x: 880, y: 860, w: 900, h: 220 }, { x: 1820, y: 800, w: 1120, h: 220 }, { x: 2980, y: 860, w: 1060, h: 200 }];
const SIDE = [ // quarters, galley, laboratory, cargo hold, airlock
  { x: 2480, y: 1060, w: 460, h: 420, at: [350, 290] },
  { x: 2020, y: 1060, w: 420, h: 360, at: [130, 110] },
  { x: 1860, y: 420, w: 460, h: 340, at: [130, 110] },
  { x: 1520, y: 1120, w: 460, h: 360, at: [340, 110] },
  { x: 2360, y: 360, w: 480, h: 400, at: [100, 250] },
];
// ways through the 40 px between two rooms: which rooms (numbers in `walled`), the middle, and whether it stands
// upright. An arch has no door in it.
const WAYS = [
  { a: 0, b: 1, x: 1800, y: 940, up: true, arch: true }, { a: 1, b: 2, x: 2960, y: 940, up: true, arch: true },
  { a: 2, b: 9, x: 4060, y: 960, up: true, arch: true }, { a: 9, b: 3, x: 4660, y: 960, up: true },
  { a: 14, b: 0, x: 860, y: 970, up: true }, { a: 0, b: 15, x: 1000, y: 840 }, { a: 0, b: 18, x: 1520, y: 840 },
  { a: 0, b: 16, x: 1340, y: 1100 }, { a: 0, b: 7, x: 1660, y: 1100 }, { a: 1, b: 6, x: 2190, y: 780 }, { a: 1, b: 8, x: 2480, y: 780 },
  { a: 1, b: 5, x: 2320, y: 1040 }, { a: 1, b: 4, x: 2590, y: 1040 }, { a: 2, b: 13, x: 3130, y: 840 }, { a: 2, b: 12, x: 3490, y: 840 },
  { a: 2, b: 17, x: 3100, y: 1080 }, { a: 2, b: 11, x: 3690, y: 1080 },
];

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
  const rooms = PLAN.map(place), mains = PASSAGE.map(place), sides = SIDE.map(place);
  const stations = rooms.map((r, i) => within(r, PLAN[i].at)), faultAt = rooms.map((r, i) => within(r, PLAN[i].bad));
  // 0 to 2 the passage, 3 navigation, 4 to 8 the side rooms, 9 on the other systems in order
  const walled = [...mains, rooms[NAV], ...sides, ...rooms.filter((_, i) => i !== NAV)];
  // (WAYS counts those as 9 + the system, with navigation's own number left empty)
  const number = n => (n > 9 ? n - 1 : n);
  const doors = WAYS.map(d => {
    const y = up ? d.y : MAP_H - d.y, long = d.arch ? 120 : 160;
    return { ...(d.up ? { x: d.x - 44, y: y - long / 2, w: 88, h: long } : { x: d.x - long / 2, y: y - 44, w: long, h: 88 }), a: number(d.a), b: number(d.b), arch: !!d.arch };
  });
  const seat = within(rooms[NAV], [310, 215]);
  const spots = [...stations, ...sides.map((r, i) => within(r, SIDE[i].at)), within(rooms[SHIELDS], [120, 245])];
  const crops = [[80, 215], [190, 235], [300, 215], [410, 235]].map(c => within(rooms[GREEN], c));
  const wardrobe = within(sides[0], [260, 100]); // the lockers in the crew quarters
  deck = { rooms, stations, faultAt, mains, sides, walled, doors, seat, spots, crops, wardrobe, up };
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
