// Coldcourt's map: an island of snow, a village made of a giant's lost things, and the castle, room by room. Every spot
// is where feet stand. The castle is drawn like a plan with its back walls showing: a room's floor is a box, and the
// wall behind it stands WF high above that box on the screen. Plain numbers; no drawing, no input.

import { hash, fbm } from './smallplanet.js';
import { MW, MH, coast, onBay, biome, crack, hot, heat, WARM, NOOKS, DENS, BAY, LAKE, TITLES } from './coldcourtland.js';
import { HOMES, homeAt, homeSolid } from './coldcourthomes.js';
export { MW, MH, coast, onBay, biome, heat, WARM, NOOKS, DENS, BAY, LAKE, TITLES, HOMES, homeAt };
export const PAD = { x: 3000, y: 8640, down: 8700 };
export const WF = 144, CAP = 36; // how high an inside wall shows, and how thick its top is
export const CASTLE = [4232, 1236, 11228, 6680]; // everything in here is wall unless it is a floor
export const FACADE = 6400; // the front wall runs from here down to the castle's foot
export const MOAT = [3840, 860, 11620, 7120], BANK = [4112, 1116, 11348, 6840];
export const BRIDGE = [7690, 6830, 7910, 7130];

/** The rooms: [left, top, right, bottom] of the floor. */
export const ROOMS = {
  gate: [6800, 5640, 8800, 6360], yard: [6700, 3960, 8900, 5300], kitchen: [4360, 4800, 6500, 6360],
  wash1: [9100, 4000, 10036, 6360], wash2: [10160, 4000, 11096, 6360], gallery: [4360, 4000, 6500, 4460],
  bells: [4360, 1700, 5260, 3640], arms: [5460, 1700, 6660, 2760], bed: [5460, 3060, 6660, 3740],
  throne: [6860, 1760, 8740, 3640], crawl: [6740, 1460, 9260, 1560], staff: [9060, 1760, 11096, 3520],
};
/** Doorways: [name, floor, from, to, the step it opens at]. */
export const WAYS = [
  ['front', [7700, 6360, 7900, 6700], 'gate', 'out', 1],
  ['gateyard', [7700, 5300, 7900, 5640], 'gate', 'yard', 1],
  ['gatekitchen', [6500, 6000, 6800, 6160], 'gate', 'kitchen', 1],
  ['kitchenyard', [6500, 4980, 6700, 5140], 'kitchen', 'yard', 1],
  ['yardwash', [8900, 4300, 9100, 4460], 'yard', 'wash1', 2],
  ['wash12', [10036, 6080, 10160, 6240], 'wash1', 'wash2', 2],
  ['wash21', [10036, 4160, 10160, 4320], 'wash2', 'wash1', 3],
  ['yardgallery', [6500, 4180, 6700, 4340], 'yard', 'gallery', 3],
  ['gallerybells', [4440, 3640, 4600, 4000], 'gallery', 'bells', 4],
  ['bellsarms', [5260, 1900, 5460, 2060], 'bells', 'arms', 5],
  ['armsbed', [6320, 2760, 6480, 3060], 'arms', 'bed', 5],
  ['crawlstaff', [9140, 1560, 9260, 1760], 'crawl', 'staff', 6],
  ['staffthrone', [8740, 2300, 9060, 2460], 'staff', 'throne', 7],
  ['staffwash', [10500, 3520, 10660, 4000], 'staff', 'wash2', 7],
  ['yardthrone', [7680, 3640, 7920, 3960], 'yard', 'throne', 8],
];
export const inside = ([a, b, c, d], x, y) => x >= a && x < c && y >= b && y < d;
/** The name of the room whose floor (x, y) is on; a doorway's own name; or null. */
export function roomAt(x, y) {
  if (!inside(CASTLE, x, y)) return null;
  for (const k in ROOMS) if (inside(ROOMS[k], x, y)) return k;
  for (const w of WAYS) if (inside(w[1], x, y)) return w[0];
  return null;
}

// ---- the island


/** The moat's two edges wander (tables of offsets, one for each side, a number to every 4 px), but not where the bridge is. */
const WANDER = 4, edges = [];
const bend = (side, v, k, r) => { const q = edges[side] ??= Float32Array.from({ length: Math.ceil(Math.max(MW, MH) / WANDER) }, (_, i) => { const s = i * WANDER, calm = side % 4 === 3 ? Math.min(1, Math.max(0, (Math.abs(s - 7800) - 420) / 500)) : 1; return ((fbm(s, side * 977, r, 41) - 0.5) * 2 * k + (fbm(s, side * 977, 90, 42) - 0.5) * k * 0.4) * calm; }); return q[Math.max(0, Math.min(q.length - 1, Math.floor(v / WANDER)))]; };
const wanders = ([a, b, c, d], x, y, n, k, r, round) => {
  const l = x - a - bend(n, y, k, r), t = y - b - bend(n + 1, x, k, r), e = c - x + bend(n + 2, y, k, r), m = d - y + bend(n + 3, x, k, r), u = Math.min(l, e), v = Math.min(t, m);
  return u >= 0 && v >= 0 && (u >= round || v >= round || (round - u) ** 2 + (round - v) ** 2 < round * round);
};
export const inMoat = (x, y) => inside([MOAT[0] - 260, MOAT[1] - 260, MOAT[2] + 260, MOAT[3] + 260], x, y) && !inside([BANK[0] + 60, BANK[1] + 60, BANK[2] - 60, BANK[3] - 60], x, y) && wanders(MOAT, x, y, 0, 170, 700, 520) && !wanders(BANK, x, y, 4, 46, 420, 90);

// ---- the ways they walk, because somebody did

/** A street is never a ruler: long stretches sway, and every corner is rounded off. */
function smooth(pts, n) {
  let q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 240)); for (let k = 1; k <= m; k++) { const s = k === m ? 0 : (hash(n * 31 + i, k, 43) - 0.5) * Math.min(76, L * 0.16); q.push([a[0] + (b[0] - a[0]) * k / m - (b[1] - a[1]) / L * s, a[1] + (b[1] - a[1]) * k / m + (b[0] - a[0]) / L * s]); } }
  for (let r = 0; r < 2; r++) { const z = [q[0]]; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]]; z.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } z.push(q.at(-1)); q = z; }
  return q.map(p => p.map(Math.round));
}
export const ROADS = [ // [half width, points]
  [64, [[3000, 8740], [3080, 8850], [3560, 8860], [4150, 8720], [4800, 8540], [5500, 8400], [6200, 8320], [6800, 8250], [7150, 8230], [7480, 8100], [7740, 7820], [7800, 7500], [7800, 7110]]], // the one street: from the landing, over the square, to the castle
  [30, [[5480, 8410], [5440, 8640], [5500, 8860], [5760, 8960], [6040, 8940]]], // to the ice cutter
  [30, [[7300, 8180], [7700, 8290], [8100, 8310], [8430, 8230]]], // to the inn
  [30, [[6240, 8310], [6210, 8080], [6200, 7890]]], // to the bell mender
  [30, [[4760, 8540], [4680, 8300], [4640, 8080], [4700, 7970]]], // to the toy maker
  [30, [[3900, 8790], [3890, 8990], [4020, 9120]]], // to the wood yard
  [26, [[4150, 8700], [3940, 8420], [3860, 7900], [3560, 7040], [2820, 6200], [2660, 5000], [3080, 3800], [2560, 2620], [2300, 2360]]],
  [30, [[3260, 8860], [2760, 9060], [2700, 9380], [3500, 9560], [5200, 9500], [7000, 9480], [9000, 9360], [10100, 9250]]],
  [28, [[7800, 7560], [8300, 7660], [9000, 7800], [9600, 7820], [10800, 7700], [12050, 7380], [12820, 6500], [12960, 5400], [12560, 4200], [12900, 2900]]],
  [26, [[12820, 6500], [13800, 6560], [14700, 6060], [15700, 6480], [16500, 6240]]], // through the hot springs
  [26, [[12900, 2900], [13900, 2560], [15000, 2980], [16100, 2560], [17000, 2360]]], // over the glacier
  [26, [[7000, 9480], [7500, 10100], [8300, 10560], [9700, 11060], [11200, 11440], [13000, 11520], [14800, 11360], [15900, 10700], [16240, 9600], [15900, 8400], [15700, 6480]]], // along the shore, and up to the springs
].map(([half, pts], n) => [half, smooth(pts, n)]);
const CELL = 256, roads = new Map();
for (const [nr, [half, pts]] of ROADS.entries()) for (let i = 1; i < pts.length; i++) {
  const [a, b] = [pts[i - 1], pts[i]], m = half + 130;
  for (let y = Math.floor((Math.min(a[1], b[1]) - m) / CELL); y <= (Math.max(a[1], b[1]) + m) / CELL; y++) for (let x = Math.floor((Math.min(a[0], b[0]) - m) / CELL); x <= (Math.max(a[0], b[0]) + m) / CELL; x++) {
    const k = y * 1000 + x; if (!roads.has(k)) roads.set(k, []); roads.get(k).push([...a, ...b, half, nr]);
  }
}
/** How far from the edge of the nearest road (under 0 is on it), up to about 130. */
export function offRoad(x, y) {
  let best = 130;
  for (const [ax, ay, bx, by, half] of roads.get(Math.floor(y / CELL) * 1000 + Math.floor(x / CELL)) ?? []) {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - ax - dx * t, y - ay - dy * t) - half;
    if (d < best) best = d;
  }
  return best;
}
/** How far from the middle of the one big street, up to about 130. */
export function street(x, y) { if (y < 7000) return 130; let best = 130; for (const [ax, ay, bx, by, , nr] of roads.get(Math.floor(y / CELL) * 1000 + Math.floor(x / CELL)) ?? []) { if (nr) continue; const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < best) best = d; } return best; }
export const SQUARE = [7150, 8130, 190]; // the open place in the middle of the village, with the fire on it
export const FIRE = [7150, 8110], WOODYARD = [4060, 9150];
/** A hole in the glacier you would fall into, and warm water you can stand in. */
export const crevasse = (x, y) => (x > 11000 || y < 1300) && biome(x, y) === 'glacier' && coast(x, y) > 150 ? crack(x, y, offRoad(x, y)) : 0;
export const pool = (x, y) => (x > 11400 && biome(x, y) === 'springs' ? hot(x, y, offRoad(x, y)) : 0);

// ---- the frozen canals: 13 squares wide, 72 px a square. S: where the tub waits. E: the way out. '#': frozen washing
export const SQ = 72;
export const POOLS = [
  { x: 9100, y: 4560, room: 'wash1', rows: ['..#.....#S..#', '#......#.....', '......#......', '.............', '...#.........', '.#.......#...', '..#..#E....#.'] },
  { x: 9100, y: 5280, room: 'wash1', rows: ['.###.S...#...', '....#.#......', '.#...........', '.......#.....', '..#..#....#..', '...#.....#...', '#........#..#', '....#...#E...'] },
  { x: 10160, y: 5280, room: 'wash2', rows: ['....#E...#...', '..#.....###..', '#......#...#.', '..........#..', '.....#.##....', '.#.......#...', '....#..#....#', '..#.......S..'] },
];
export const poolSize = k => [POOLS[k].rows[0].length, POOLS[k].rows.length];
export const cellAt = (k, i, j) => { const [w, h] = poolSize(k); return i < 0 || j < 0 || i >= w || j >= h ? null : POOLS[k].rows[j][i]; };
export const find = (k, c) => { const j = POOLS[k].rows.findIndex(r => r.includes(c)); return [POOLS[k].rows[j].indexOf(c), j]; };
export const cellMid = (k, i, j) => [POOLS[k].x + (i + 0.5) * SQ, POOLS[k].y + (j + 0.5) * SQ];
export const poolRect = k => { const [w, h] = poolSize(k), q = POOLS[k]; return [q.x, q.y, q.x + w * SQ, q.y + h * SQ]; };
/** Where you stand to get in, and where you step out. */
export const dock = (k, end) => { const [i, j] = find(k, end ? 'E' : 'S'), [x] = cellMid(k, i, j), r = poolRect(k), top = j === 0; return [x, top ? r[1] - 24 : r[3] + 30]; };
export const PLANK = 12; // the column where the staff lay a plank across once you are over
export const poolAt = (x, y) => { for (let k = 0; k < 3; k++) if (inside(poolRect(k), x, y)) return k; return -1; };

// ---- the bell stairs: four floors, one above the other, with a drop of rock between them
export const FLOORS = [[3150, 3640], [2650, 3010], [2170, 2510], [1700, 2030]];
export const LIFTS = [ // the platform you stand on (it goes from floor k up to k + 1), the pan the staff stand on, how many it takes, who is about: [x, y, how many]
  { x: 5130, pan: [4560, 3300], need: 3, groups: [[4860, 3560, 2], [4530, 3520, 1], [5130, 3560, 4]] },
  { x: 4490, pan: [5080, 2800], need: 7, groups: [[4760, 2950, 5], [4960, 2950, 3], [5180, 2950, 1], [4640, 2790, 4]] },
  { x: 5130, pan: [4560, 2310], need: 11, groups: [[4460, 2460, 2], [4680, 2460, 6], [4860, 2300, 4], [5010, 2460, 5], [5190, 2460, 3]] },
];
export const liftY = (k, up) => FLOORS[k][0] + 34 + up * (FLOORS[k + 1][1] - 34 - FLOORS[k][0] - 34); // where the platform's middle is
export const onLift = (k, up, x, y) => Math.abs(x - LIFTS[k].x) < 66 && Math.abs(y - liftY(k, up)) < 40;

// ---- the armoury: nine suits, one of them the King's own: [x, y, plume, points on the crown, badge, patched knee, what is in it]
export const SUITS = [
  [5640, 1890, 'red', 5, 'fish', 1, 'socks'], [5850, 1880, 'gold', 5, 'moon', 0, 'snow'], [6060, 1890, 'red', 3, 'moon', 1, 'cards'], [6270, 1880, 'red', 5, 'moon', 0, 'moth'], [6480, 1890, 'blue', 5, 'moon', 1, 'spoons'],
  [5880, 2330, 'red', 5, 'sun', 1, 'nap'], [6090, 2350, 'blue', 3, 'fish', 0, 'socks'], [6300, 2330, 'red', 5, 'moon', 1, null], [6510, 2350, 'gold', 3, 'sun', 1, 'spoons'],
];
export const KINGS = 7;

// ---- the staff's pipes: spots, and which way each flap can send a spark
export const PIPES = {
  at: { in: [9290, 2700], a: [9560, 2700], b: [9560, 2250], c: [9900, 2250], d: [10240, 2250], e: [9900, 2700], f: [10240, 2700], g: [10240, 2480], h: [10560, 2700], x1: [9560, 3080], x2: [10240, 2020], x3: [9900, 3080], x4: [10560, 3080], s1: [10740, 2250], s2: [10740, 2480], s3: [10740, 2700] },
  go: { in: ['a'], a: ['x1', 'b', 'e'], b: ['c'], c: ['d', 'e'], d: ['x2', 's1'], e: ['x3', 'f'], f: ['g', 'h'], g: ['s2'], h: ['x4', 's3'] },
};
export const FLAPS = ['a', 'c', 'd', 'e', 'f', 'h'], RINGS = ['s1', 's2', 's3'];

// ---- people with something to say, and things to do off the path
export const FOLK = { guard: [7930, 6764], cook: [6250, 5090], peg: [9330, 4330], page: [6420, 4400], ringer: [4860, 3420], painter: [5740, 2690], mother: [9560, 1980] };
export const SPOTS = { ticket: [7560, 6790], bowl: [6330, 5080], hatch: [8560, 3990], boiler: [9250, 2740], heel: [6300, 2350], throne: [7800, 2120] };
export const TOYS = { snowman: [4180, 8290], sled: [12900, 2960], whale: [11300, 9300], fisher: [10420, 9180], tusker: [2240, 2330], bed: [6060, 3600] };
export const SLED_RUN = [[12900, 2960], [12600, 3600], [12500, 4200], [12960, 5000], [13010, 5600], [12830, 6480], [12300, 7120], [12000, 7360], [10900, 7660], [9800, 7760], [9000, 7900]];

// ---- everything that stands on the ground: { k: what, x, y: its feet, v: which design, f: turned round }


/** How much of each thing you cannot walk through: [half its width, depth]. 0: you walk over it. */
export const BODY = {
  gloom: [14, 14], dead: [10, 10], stump: [26, 18], cap: [0, 0], serac: [56, 34], blade: [20, 14], basalt: [44, 26], geyser: [28, 20], moss: [0, 0], reed: [0, 0], block: [36, 24], boulder: [34, 22], sitstone: [54, 26], driftwood: [50, 12], rib: [14, 12], kelp: [0, 0], nameplate: [0, 0],
  pine: [15, 16], rock: [38, 26], shard: [26, 20], berry: [0, 0], house: [44, 40], big: [76, 54], tower: [150, 96], lampost: [6, 6], barrel: [14, 12], sledge: [24, 12], home: [150, 90], board: [8, 8], firepit: [58, 30], woodpile: [84, 34], trestle: [34, 18], log: [30, 16], cart: [30, 20], well: [34, 26], stove: [46, 34], snowman: [20, 14], statue: [120, 70], pillar: [34, 28],
  cauldron: [104, 60], hearth: [300, 50], table: [0, 0], plates: [56, 36], sack: [48, 34], carrot: [150, 34], tubs: [70, 44], basket: [52, 34], bench: [170, 34], rack: [30, 24], machine: [36, 26], stand: [30, 22], suit: [74, 44], easel: [90, 24], shieldrack: [90, 28], bunk: [92, 36], ministove: [90, 50], boiler: [66, 40], crate: [26, 22], cask: [40, 30], minitable: [44, 24], throne: [170, 90], chair: [70, 50], candle: [22, 18], bed: [380, 210], mast: [16, 14], soap: [40, 28], sign: [60, 10], tusker: [96, 40], curtain: [30, 14], umbrella: [44, 30], cushion: [0, 0], snowbank: [0, 0], fence: [0, 0], fern: [0, 0],
};
const T = (k, x, y, v = 0, f = false) => ({ k, x, y, v, f });
const SET = [ // placed by hand
  // before the gate, and in the village
  T('lampost', 7630, 6800, 1), T('lampost', 7970, 6800, 1), T('stand', 7560, 6766), T('snowman', 4180, 8290), T('sledge', 12990, 2950, 0),
  // the village: seven houses, each with its picture on a board; a board at the mouth of each lane; the fire; the wood yard
  ...HOMES.map((h, i) => T('home', h.x, h.y, i)), T('board', 6860, 8162, 0), T('board', 6064, 8250, 1), T('board', 6400, 7880, 2), T('board', 5376, 8344, 3), T('board', 6236, 8896, 4), T('board', 8630, 8200, 5), T('board', 4910, 7946, 6),
  T('board', 6330, 8226, 2), T('board', 5610, 8710, 4), T('board', 7560, 8344, 5), T('board', 4650, 8450, 6), T('firepit', ...FIRE), T('sign', 3420, 8776, 5), T('sign', 7560, 7960, 3),
  T('woodpile', 4150, 9080, 0), T('woodpile', 3860, 9170, 1), T('trestle', 4010, 9200, 0), T('trestle', 4110, 9240, 1), T('log', 4270, 9130, 0),
  // what the King has written, for people who cannot read
  T('sign', 5400, 5300, 0), T('sign', 9520, 4120, 1), T('sign', 8030, 2010, 2), T('sign', 10640, 9040, 4),
  // the gatehouse
  T('bench', 7180, 5800), T('bench', 8420, 5800, 1), T('rack', 8650, 6240, 0), T('machine', 7420, 5790), T('umbrella', 6900, 5800), T('plates', 6900, 6330, 1), T('pillar', 7560, 5720), T('pillar', 8040, 5720), T('candle', 7620, 6270), T('candle', 7980, 6270), T('crate', 8240, 6260, 1), T('crate', 8310, 6290, 0), T('cask', 7060, 6300),
  // the kitchens
  T('hearth', 5200, 4880), T('cauldron', 4720, 5230, 0), T('cauldron', 5180, 5260, 1), T('cauldron', 5660, 5220, 2), T('plates', 6010, 4900, 0), T('plates', 6120, 4940, 1), T('sack', 4480, 5600, 0), T('sack', 4560, 5670, 1), T('sack', 4450, 5730, 2), T('stand', 6330, 5056, 1), T('cask', 4470, 4890), T('cask', 4570, 4900, 1), T('table', 5420, 5900), T('carrot', 5900, 6250, 0), T('crate', 6420, 5400, 1), T('crate', 6400, 5470, 0), T('crate', 6330, 5520, 2), T('basket', 4500, 6240, 2), T('basket', 4640, 6290, 0), T('candle', 6420, 5700), T('candle', 4440, 5420),
  // the yard
  T('statue', 7800, 4640), T('snowbank', 6810, 4060, 0), T('snowbank', 8800, 4060, 2), T('crate', 8790, 5120, 1), T('crate', 8850, 5150, 0), T('cask', 6760, 5210, 0), T('snowbank', 7180, 5270, 1), T('snowman', 7010, 4640), T('sledge', 8700, 5250, 1), T('candle', 7300, 4000), T('candle', 8160, 4000), T('lampost', 7150, 4300, 1), T('lampost', 8450, 4300, 1), T('lampost', 7150, 5040, 1), T('lampost', 8450, 5040, 1), T('rock', 6790, 4080, 1), T('snowbank', 8790, 5230, 1), T('snowbank', 6800, 5240, 0), T('snowbank', 7350, 4010, 2), T('snowbank', 8060, 4000, 1), T('shard', 8820, 4700, 2), T('barrel', 8330, 3990, 0), T('barrel', 8290, 4010, 1),
  // the laundry
  T('tubs', 9200, 4120, 0), T('tubs', 9390, 4110, 1), T('basket', 9170, 4520, 0), T('basket', 9760, 4100, 1), T('soap', 9620, 4110, 0), T('basket', 9180, 5230, 2), T('soap', 9920, 5180, 1), T('basket', 9180, 6300, 0), T('tubs', 9330, 6130, 1), T('soap', 9560, 6010, 2), T('basket', 9760, 6290, 2), T('basket', 10240, 6300, 1), T('tubs', 10980, 6190, 0), T('soap', 10800, 6290, 1),
  T('mast', 10230, 5160), T('mast', 11030, 5160), T('mast', 10230, 4860), T('mast', 11030, 4860), T('mast', 10230, 4560), T('mast', 11030, 4560), T('basket', 10700, 4120, 0), T('basket', 10860, 4160, 2), T('tubs', 11000, 4110, 1), T('soap', 10260, 4090, 0),
  // the gallery's curtains, the armoury, the bedroom
  T('curtain', 5970, 4040, 0), T('curtain', 5310, 4040, 1), T('easel', 5600, 2620), T('shieldrack', 5580, 2240, 0), T('shieldrack', 6560, 2700, 1), T('candle', 5510, 1800), T('candle', 6625, 2030), T('candle', 5930, 2720), T('snowbank', 6200, 2600, 1), T('crate', 6420, 2560, 1), T('crate', 6490, 2590, 0), T('cask', 6620, 2380, 1), T('rack', 6150, 2480, 1), T('bed', 6060, 3500), T('candle', 5530, 3140), T('candle', 6600, 3140), T('cushion', 5590, 3660, 0), T('cushion', 6560, 3690, 1),
  ...SUITS.map((s, i) => T('suit', s[0], s[1], i)),
  // the bell stairs
  T('candle', 5200, 3605), T('crate', 4720, 3622, 1), T('cask', 4400, 3300, 0), T('cask', 4410, 2990, 1), T('candle', 5225, 2990), T('crate', 4960, 2215, 2), T('cask', 4700, 2215, 0), T('candle', 4400, 2015), T('crate', 4780, 2015, 0), T('snowbank', 4900, 2990, 2), T('snowbank', 4700, 1760, 1),
  // the staff's own rooms
  T('ministove', 10880, 2560), T('boiler', 9170, 2690), T('crate', 9100, 1840, 0), T('crate', 9400, 1810, 1), T('cask', 9470, 1840, 0), T('cask', 11040, 3480, 1), T('crate', 10980, 3470, 2), T('candle', 9110, 2560), T('candle', 11060, 2160), T('candle', 9840, 3500), T('candle', 10900, 3480),
  ...[0, 1, 2, 3, 4].map(i => T('bunk', 9200 + i * 200, 3330 + (i % 2) * 24, i)), T('bunk', 9300, 3500, 2), T('bunk', 9520, 3490, 0), T('bunk', 9730, 3500, 4), T('bunk', 10800, 3320, 1), T('bunk', 10990, 3300, 3),
  T('minitable', 9820, 1900, 0), T('minitable', 9960, 1950, 1), T('minitable', 10110, 1890, 2), T('minitable', 10430, 1920, 0), T('minitable', 10580, 1880, 1), T('minitable', 10720, 1950, 2), T('minitable', 10900, 1900, 0),
  // the throne hall
  T('throne', 7800, 1960), T('candle', 7480, 1850, 1), T('candle', 8120, 1850, 1), T('pillar', 7060, 2100), T('pillar', 8540, 2100), T('pillar', 7060, 2620), T('pillar', 8540, 2620), T('pillar', 7060, 3140), T('pillar', 8540, 3140), T('table', 7800, 3060, 1),
  T('plates', 7000, 3330, 0), T('plates', 8600, 3350, 1), T('cask', 6930, 2380, 0), T('cask', 8670, 2560, 1), T('crate', 7010, 2430, 0), T('snowbank', 6960, 3000, 1), T('snowbank', 8650, 2880, 2), T('candle', 7440, 3500), T('candle', 8160, 3500), T('sack', 7240, 3560, 2), T('sack', 8380, 3570, 0),
  T('chair', 7300, 2780, 0), T('chair', 7560, 2770, 1), T('chair', 8040, 2770, 0), T('chair', 8300, 2780, 1), T('candle', 6930, 3560), T('candle', 8670, 3560),
  T('tusker', 2240, 2300),
  // round the hot stone, at the end of the springs: a broken ring of basalt that keeps the wind off it, open to the west and the south
  T('basalt', 16590, 6690, 1), T('basalt', 16760, 6650, 2), T('basalt', 16930, 6720, 0), T('basalt', 17010, 6860, 3), T('geyser', 16420, 6780, 0), T('geyser', 17020, 7030, 1), T('geyser', 16560, 7130, 1, true), T('moss', 16530, 6860, 0), T('moss', 16610, 6980, 2), T('moss', 16840, 6990, 1), T('moss', 16880, 6830, 3), T('moss', 16480, 6990, 3), T('cap', 16690, 6740, 2), T('cap', 16940, 6930, 0),
  // towers
  T('tower', 4300, 1560, 0), T('tower', 11160, 1560, 1), T('tower', 4300, 6690, 2), T('tower', 11160, 6690, 3), T('tower', 7470, 6700, 4), T('tower', 8130, 6700, 4, true),
];

/** Big tables: the top is drawn high above the floor, and only the legs are in the way: [middle, front, half width, depth, height]. */
export const TABLES = [[5420, 5900, 520, 250, 150], [7800, 3060, 620, 180, 150]];
/** The village: which part of it (x, y) is in, or -1. */
export function quarter(x, y) {
  const u = (x - 6900) / 2150, v = (y - 8110) / 960;
  if (u * u + v * v > 1.5 || u * u + v * v > 1.02 + (fbm(x, y, 620, 47) - 0.5) * 1.1) return -1; // (its edge wanders)
  return x < 6150 ? 0 : y < 7760 ? 1 : x > 7550 ? 3 : 2;
}

let made = null;
/** All of it, in squares of 512, each { all, solid }. */
export function things() {
  if (made) return made;
  const list = [...SET];
  // lamps down both sides of the street, a pair every so often, and heaps where they shovelled it: nothing else
  const st = ROADS[0][1], clear = (x, y, d) => !HOMES.some(h => Math.abs(h.x - x) < 190 + d && y < h.y + 70 + d && y > h.y - 380) && !list.some(t => ['board', 'sign', 'firepit', 'snowman'].includes(t.k) && Math.abs(t.x - x) < 60 + d && Math.abs(t.y - y) < 40 + d);
  let far = 0, lamp = 0; for (let i = 1; i < st.length; i++) {
    const [a, b] = [st[i - 1], st[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; far += L; if (far < 300 || b[1] < 7180) continue; far = 0; lamp++;
    for (const s of b[1] < 7900 ? [-1, 1] : [-1]) { const x = Math.round(b[0] - (b[1] - a[1]) / L * 90 * s), y = Math.round(b[1] + (b[0] - a[0]) / L * 90 * s); if (offRoad(x, y) > 14 && Math.hypot(x - FIRE[0], y - FIRE[1]) > 240 && !HOMES.some(h => Math.abs(h.x - x) < 180 && Math.abs(h.y - y) < 90) && clear(x, y, -200)) list.push(T('lampost', x, y, 1)); }
  }
  for (let j = 0; j < 26; j++) for (let i = 0; i < 50; i++) {
    const x = Math.round(4300 + i * 100 + hash(i, j, 71) * 70), y = Math.round(7200 + j * 78 + hash(i, j, 72) * 50), q = quarter(x, y), o = offRoad(x, y), r = hash(i, j, 73);
    if (q < 0 || o < 44 || !clear(x, y, 40) || Math.hypot((x - SQUARE[0]) / 1.5, y - SQUARE[1]) < SQUARE[2] + 40) continue;
    const edge = quarter(x + 260, y) < 0 || quarter(x - 260, y) < 0 || quarter(x, y + 190) < 0 || quarter(x, y - 190) < 0; // woods round the edge, open snow inside
    if (edge && r < 0.42 && street(x, y - 110) > 128 && street(x, y - 215) > 110) list.push(T('pine', x, y, [0, 1, 2, 0, 3, 5][Math.floor(hash(i, j, 74) * 6)], hash(i, j, 76) < 0.5)); else if (r > 0.93) list.push(T('snowbank', x, y, Math.floor(hash(i, j, 75) * 3)));
  }
  // the open land: each part has its own things, and room to walk between them
  for (const [x, y] of WARM) list.push(T('stove', x, y), T('log', x - 118, y + 34, 1), T('log', x + 118, y + 40, 2, true));
  const near = (x, y, l, r) => l.some(([a, b]) => Math.hypot(a - x, b - y) < r);
  for (let j = 0; j < 142; j++) for (let i = 0; i < 175; i++) {
    const x = Math.round(i * 110 + hash(i, j, 81) * 86), y = Math.round(j * 92 + hash(i, j, 82) * 70), c = coast(x, y); if (c < 90) continue;
    if (x > MOAT[0] - 190 && x < MOAT[2] + 190 && y > MOAT[1] - 130 && y < MOAT[3] + 310 && (y > MOAT[3] - 300 || inside(BANK, x, y) || [[0, 0], [60, 0], [-60, 0], [0, 40], [0, -40], [30, -90], [-30, -90]].some(([a, b]) => inMoat(x + a, y + b)))) continue;
    if (quarter(x, y) >= 0 || offRoad(x, y) < 40 || (Math.abs(x - PAD.x) < 230 && Math.abs(y - PAD.y - 10) < 250)) continue;
    if (Object.values(TOYS).some(([a, b]) => Math.hypot(a - x, b - y) < 210) || Math.hypot(x - 4560, (y - 8620) * 1.7) < 250 || near(x, y, WARM, 240) || near(x, y, NOOKS, 150) || near(x, y, DENS, 330)) continue;
    const kind = biome(x, y), wood = fbm(x, y, 1300, 21) + (fbm(x, y, 420, 22) - 0.5) * 0.7, r = hash(i, j, 83), v = hash(i, j, 84), flip = hash(i, j, 85) < 0.5, put = (k, n) => list.push(T(k, x, y, Math.floor(v * n), flip));
    if (kind === 'lake') { if (onBay(x, y) > 0.86 && r < 0.13) put('reed', 3); else if (onBay(x, y) < 0.8 && r > 0.972) put('block', 3); }
    else if (onBay(x, y) < 1.2) continue;
    else if (kind === 'wood') { if (r < (wood - 0.24) * 1.35) put('gloom', 4); else if (r > 0.955) put('dead', 3); else if (r > 0.925) put('stump', 2); else if (r > 0.86) put('cap', 3); }
    else if (kind === 'glacier') { if (crevasse(x, y) || crevasse(x + 60, y) || crevasse(x - 60, y) || crevasse(x, y - 50)) continue; if (r < (wood - 0.42) * 0.9) put('serac', 4); else if (r > 0.95) put('blade', 3); else if (r > 0.92) put('snowbank', 3); }
    else if (kind === 'springs') { const p = pool(x, y) || pool(x + 60, y) || pool(x - 60, y); if (p) { if (r > 0.93) put('geyser', 2); } else if (r < (wood - 0.42) * 0.8) put('basalt', 4); else if (r > 0.955) put('geyser', 2); else if (r > 0.80) put('moss', 4); }
    else if (kind === 'shore') { if (r < 0.05) put('boulder', 3); else if (r < 0.085) put('driftwood', 3); else if (r < 0.10) put('rib', 2); else if (r < 0.108) put('sitstone', 1); else if (r > 0.88) put('kelp', 3); }
    else if (r < (wood - 0.56) * 1.3) list.push(T('pine', x, y, [0, 1, 2, 0, 3, 5][Math.floor(v * 6)], flip)); else if (r > 0.972) put('rock', 5); else if (r > 0.95) put('berry', 3); else if (r > 0.90) put('fern', 4); else if (r > 0.87) put('snowbank', 3);
  }  made = new Map();
  const cell = (x, y) => { const k = Math.floor(y / 512) * 100 + Math.floor(x / 512); if (!made.has(k)) made.set(k, { all: [], solid: [] }); return made.get(k); };
  const block = box => { for (let b = Math.floor(box[1] / 512); b <= box[3] / 512; b++) for (let a = Math.floor(box[0] / 512); a <= box[2] / 512; a++) cell(a * 512, b * 512).solid.push(box); };
  for (const t of list) {
    cell(t.x, t.y).all.push(t);
    const b = BODY[t.k]; if (b?.[0]) block([t.x - b[0], t.y - b[1], t.x + b[0], t.y + 4]);
  }
  for (const [x, y, w, d] of TABLES) for (const s of [-1, 1]) for (const q of [0, 1]) block([x + s * (w - 40) - 24, y - q * (d - 24) - 22, x + s * (w - 40) + 24, y - q * (d - 24) + 4]);
  made.list = list;
  return made;
}
/** Everything standing in the box. */
export function thingsIn(x0, y0, x1, y1) {
  const m = things(), out = [];
  for (let b = Math.floor(y0 / 512); b <= Math.floor(y1 / 512); b++) for (let a = Math.floor(x0 / 512); a <= Math.floor(x1 / 512); a++) for (const t of m.get(b * 100 + a)?.all ?? []) if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t);
  return out;
}
const hits = (x, y) => { for (const b of things().get(Math.floor(y / 512) * 100 + Math.floor(x / 512))?.solid ?? []) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true; return false; };

/** Can feet not be here? (Somebody without a story, `ws` null, stands in no doorway either.) */
export function solid(ws, x, y) {
  if (y > MH) return homeSolid(x, y);
  if (x < 60 || y < 60 || x > MW - 60 || y > MH - 60) return true;
  if (inside(CASTLE, x, y)) {
    const r = roomAt(x, y);
    if (!r) return true;
    if (!ws) return poolAt(x, y) >= 0 || hits(x, y);
    const w = WAYS.find(q => q[0] === r);
    if (w) return ws.step < w[4];
    const k = poolAt(x, y);
    if (k >= 0) return !((ws.wash ?? 0) > k && x > POOLS[k].x + PLANK * SQ + 4);
    if (r === 'bells' && FLOORS.every(f => y < f[0] || y > f[1])) return !LIFTS.some((l, i) => onLift(i, ws.lift?.[i] ?? 0, x, y));
    return hits(x, y);
  }
  if (coast(x, y) < 12 && onBay(x, y) > 1.1) return true;
  if (crevasse(x, y) > 0.12) return true;
  if (inside(BRIDGE, x, y)) return x < BRIDGE[0] + 14 || x > BRIDGE[2] - 14;
  return hits(x, y);
}
