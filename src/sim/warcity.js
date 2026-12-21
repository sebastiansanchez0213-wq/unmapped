// The two cities at war on Empyrean: AURELIA in the light and CINDERHOLD in the fire, on one plan, face to face across the front.
// A place in a city is (u, v): u across from the middle of its main gate, v inward from it. No drawing, no input.
//
// Inside the outer wall: an avenue from the main gate up to the citadel, a cross street between the two side gates with the great
// plaza where they meet, a ring road, and eight quarters: barracks and yard, market, houses, library, temple, foundry, garden, spires.

export const HALF = 1300, DEEP = 2000, WALL = 40;
export const CITIES = {
  up: { name: 'AURELIA', what: 'THE CITY OF LIGHT', x: 10400, gate: 13200, dir: -1 },
  down: { name: 'CINDERHOLD', what: 'THE CITY OF FIRE', x: 10400, gate: 16800, dir: 1 },
};
export const SIDES = ['up', 'down'];
export const other = side => (side === 'up' ? 'down' : 'up');
export const at = (side, u, v) => { const c = CITIES[side]; return [c.x + u, c.gate + c.dir * v]; };

/** The city round (x, y), and where in it: { side, u, v }, or null. `pad`: how far outside the wall still counts. */
export function cityAt(x, y, pad = 0) {
  for (const side of SIDES) {
    const c = CITIES[side], u = x - c.x, v = (y - c.gate) * c.dir;
    if (Math.abs(u) <= HALF + pad && v >= -pad && v <= DEEP + pad) return { side, u, v };
  }
  return null;
}

// ---- the gates ----  [name, u0, u1, v0, v1]
export const COURT = { u: 524, v0: 1216, v1: 1960 }; // inside the citadel
export const GATE = { main: [-120, 120, 0, WALL], left: [-HALF, -HALF + WALL, 700, 900], right: [HALF - WALL, HALF, 700, 900], citadel: [-90, 90, 1180, 1216] };

// ---- what stands there ----  { kind, u0, u1, v0, v1, n: which look }
const list = [];
const put = (kind, u0, u1, v0, v1, n = 0) => list.push({ kind, u0, u1, v0, v1, n });
const mid = (kind, u, v, w, d, n = 0) => put(kind, u - w / 2, u + w / 2, v - d / 2, v + d / 2, n);

// the outer wall, in pieces, and its towers
const along = (from, to, v, kind) => { const n = Math.max(1, Math.round((to - from) / 118)), w = (to - from) / n; for (let i = 0; i < n; i++) put(kind, from + i * w, from + (i + 1) * w, v, v + WALL, i); };
const inward = (u, from, to, kind) => { const n = Math.max(1, Math.round((to - from) / 120)), w = (to - from) / n; for (let i = 0; i < n; i++) put(kind, u, u + WALL, from + i * w, from + (i + 1) * w, i); };
for (const s of [-1, 1]) {
  along(s < 0 ? -HALF : 120, s < 0 ? -120 : HALF, 0, 'wall');
  along(s < 0 ? -HALF : 0, s < 0 ? 0 : HALF, DEEP - WALL, 'wall');
  const u = s < 0 ? -HALF : HALF - WALL;
  inward(u, WALL, 700, 'side');
  inward(u, 900, DEEP - WALL, 'side');
  mid('tower', s * 170, 24, 100, 70, 1);
  mid('tower', s * 730, 24, 100, 70);
  mid('tower', s * 1290, 24, 100, 70);
  mid('tower', s * 1290, 660, 84, 70);
  mid('tower', s * 1290, 940, 84, 70);
  mid('tower', s * 1290, DEEP - 24, 100, 70);
  mid('tower', s * 560, DEEP - 24, 100, 70);
  // the citadel's wall inside it
  along(s < 0 ? -560 : 90, s < 0 ? -90 : 560, 1180, 'inner');
  inward(s < 0 ? -560 : 520, 1220, DEEP - WALL, 'innerside');
  mid('tower', s * 134, 1198, 84, 60, 1);
  mid('tower', s * 552, 1198, 84, 60);
}
// the front left quarter: two barracks and the yard they drill in
mid('barracks', -985, 215, 270, 90); mid('barracks', -985, 515, 270, 90, 1);
for (const v of [230, 330, 430]) mid('butt', -730, v, 36, 20, v / 100 | 0);
// the market, inside the gate on the left
for (const [i, v] of [170, 310, 450].entries()) for (const [j, u] of [-500, -360, -220].entries()) mid('stall', u, v, 96, 40, i * 3 + j);
// houses, inside the gate on the right
let n = 0;
for (const v of [190, 370, 545]) for (const u of [215, 355, 495]) mid('house', u, v, 108, 66, n++);
// the library's quarter, front right
mid('library', 930, 215, 330, 110);
for (const u of [760, 910, 1060]) mid('house', u, 500, 108, 66, n++);
// along the cross street
for (const u of [-1130, -985, -840, 700, 845, 990, 1135]) mid('house', u, 655, 108, 60, n++);
mid('fountain', 0, 800, 150, 80);
for (const s of [-1, 1]) for (const v of [680, 930]) mid('statue', s * 230, v, 54, 34, v > 800 ? 1 : 0);
// behind it: the temple on the left, the foundry on the right
mid('temple', -930, 1010, 380, 120);
mid('forge', 930, 1010, 380, 120);
for (const s of [-1, 1]) for (const u of [400, 545]) mid('house', s * u, 1010, 108, 66, n++);
// back left, the garden (its pond is on the ground); back right, the spires
for (const [i, [u, v]] of [[-1170, 1240], [-1010, 1220], [-840, 1240], [-690, 1290], [-1190, 1430], [-680, 1520], [-1180, 1650], [-1020, 1760], [-850, 1740], [-690, 1720], [-1160, 1870], [-930, 1880], [-700, 1880]].entries()) mid('tree', u, v, 40, 26, i);
for (const [i, [u, v]] of [[720, 1300], [930, 1280], [1130, 1320]].entries()) mid('spire', u, v, 110, 80, i);
for (const [i, [u, v]] of [[720, 1520], [870, 1520], [1020, 1520], [1160, 1520], [720, 1690], [1160, 1690], [720, 1860], [870, 1860], [1020, 1860], [1160, 1860]].entries()) mid('house', u, v, 108, 66, n + i);
mid('well', 940, 1670, 60, 40);
// the citadel: the keep, and the old marshals in stone
mid('keep', 0, 1865, 440, 110);
for (const s of [-1, 1]) for (const v of [1330, 1520, 1710]) mid('statue', s * 440, v, 54, 34, v > 1400 ? 1 : 0);
// lamps up the avenue
for (const s of [-1, 1]) for (const v of [140, 290, 440, 590, 1080]) mid('lamp', s * 118, v, 18, 14);
export const POND = { u: -930, v: 1500, ru: 170, rv: 120 };

export const PLAN = list;

/** Every standing thing of a city in the world's own measures: { kind, n, x0, x1, y0, y1, x, y: its foot }. */
export const BUILT = Object.fromEntries(SIDES.map(side => [side, PLAN.map((b, id) => {
  const [x0, a] = at(side, b.u0, b.v0), [x1, c] = at(side, b.u1, b.v1), y0 = Math.min(a, c), y1 = Math.max(a, c);
  return { id, side, kind: b.kind, n: b.n, x0, x1, y0, y1, x: (x0 + x1) / 2, y: y1 };
})]));

// walking into them: kept by squares of 200, so that asking is cheap
const SQ = 200, squares = new Map();
for (const side of SIDES) for (const b of BUILT[side]) {
  for (let i = Math.floor((b.x0 - 10) / SQ); i <= Math.floor((b.x1 + 10) / SQ); i++) for (let j = Math.floor((b.y0 - 10) / SQ); j <= Math.floor((b.y1 + 10) / SQ); j++) {
    const k = i * 1000 + j;
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push(b);
  }
}
/** Is a wall, a building or a shut gate at (x, y)? `shut(side, gate)` says which gates are barred. */
export function solid(x, y, shut) {
  for (const b of squares.get(Math.floor(x / SQ) * 1000 + Math.floor(y / SQ)) ?? []) if (x > b.x0 - 8 && x < b.x1 + 8 && y > b.y0 - 4 && y < b.y1 + 6) return true;
  const c = cityAt(x, y, 12);
  if (!c) return false;
  if (((c.u - POND.u) / POND.ru) ** 2 + ((c.v - POND.v) / POND.rv) ** 2 < 1) return true;
  if (shut) for (const [name, [u0, u1, v0, v1]] of Object.entries(GATE)) if (c.u > u0 - 6 && c.u < u1 + 6 && c.v > v0 - 6 && c.v < v1 + 6 && shut(c.side, name)) return true;
  return false;
}

/** What is underfoot at (u, v). */
export function ground(u, v) {
  if (v < 0 || v > DEEP || Math.abs(u) > HALF) return null;
  const a = Math.abs(u);
  if (a < 560 && v > 1180) return a < 70 ? 'carpet' : 'court';
  const p = ((u - POND.u) / POND.ru) ** 2 + ((v - POND.v) / POND.rv) ** 2;
  if (p < 1) return 'pond';
  if (p < 1.35) return 'bank';
  if (a < 330 && v > 640 && v < 960) return ((u / 330) ** 2 + ((v - 800) / 160) ** 2) < 0.62 ? 'star' : 'plaza';
  if (a < 95) return a > 80 ? 'kerb' : 'road';
  if (v > 735 && v < 865) return v < 748 || v > 852 ? 'kerb' : 'road';
  if (a > 1200 || v < 130 || v > DEEP - 65 || (v > 1110 && v < 1175)) return 'road';
  if (u < -640 && u > -830 && v < 580) return 'yard';
  if (u < -600 && v > 1180) return 'garden';
  return 'pave';
}

// ---- the places the war is fought over ----
export const ENGINES = [[-430, -190], [430, -190]]; // the ward engines, before the main gate
export const STANDARDS = [[-600, 590, 'THE MARKET'], [-660, 1140, 'THE TEMPLE'], [640, 1140, 'THE FOUNDRY']];
export const STREETS = [[0, 250], [0, 520], [-600, 200], [620, 300], [-700, 800], [700, 800], [-1220, 500], [1220, 500], [-1220, 1100], [1220, 1100], [-300, 1140], [300, 1140], [-600, 1500], [600, 1500], [0, 1060], [-200, 800], [200, 740], [-1080, 800], [1080, 800], [620, 600]];
