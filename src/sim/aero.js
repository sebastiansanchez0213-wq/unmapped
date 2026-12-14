// The sky city over Stormloom: one enormous man-made deck riding on its engines, a three minute ride up a cable from
// the landing isles. The deck is laid out in squares 2000 across; each holds a garden, towers, a pool and so on, and
// every other one holds something to do. Sectors and roads are in aeroplan.js. No drawing, no input.

import { DISTRICTS, districtAt, roadFar, ROAD } from './aeroplan.js';

export const CITY = { x: 16000, y: -20000 };
export const HW = 20000, HH = 14000;     // half the deck's width and height
export const CELL = 2000, COLS = 20, ROWS = 14;
export const X0 = CITY.x - HW, Y0 = CITY.y - HH;
export const BOUNDS = { x0: X0 - 800, y0: Y0 - 800, x1: CITY.x + HW + 800, y1: CITY.y + HH + 1100 };
/** Anything north of this is the city's sky: the islands all lie south of it. */
export const SKYLINE = 7000;
export const DOCK = { x: 21000, y: 16150 };                 // the foot of the cable, on the landing isle
export const PORT = { x: CITY.x, y: CITY.y + HH - 500 };    // its head, on the city's south edge
export const RIDE = 9000;                                   // frames from one to the other: three minutes

const lot = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 5.1) * 43758.5453; return v - Math.floor(v); };
const mod = (v, m) => ((v % m) + m) % m;
export const inOval = (x, y, o) => ((x - o[0]) / o[2]) ** 2 + ((y - o[1]) / o[3]) ** 2 <= 1;

export function onDeck(x, y) {
  const dx = Math.abs((x - CITY.x) / HW), dy = Math.abs((y - CITY.y) / HH);
  if (dx > 1.02 || dy > 1.02) return false;
  if (dx ** 3 + dy ** 3 <= 0.94) return true;
  const lim = 1 + 0.018 * Math.sin(Math.atan2(y - CITY.y, x - CITY.x) * 22);
  return dx ** 3 + dy ** 3 <= lim ** 3;
}

// ---- canals along three lines, glide lanes along others; both run on the edges of the squares ----
export const CANALS = [CITY.y - 8000, CITY.y, CITY.y + 8000];
export const canalY = (x, base) => base + Math.sin(x / 520 + base) * 80 + Math.sin(x / 2300 + base / 3000) * 250 + Math.sin(x / 5100 + base / 1700) * 110;
export const CANAL = 80;
/** The roads you glide along (aeroplan.js). */
export const onLane = (x, y) => roadFar(x, y) < ROAD;
// little bridges, unevenly spaced, and wherever a road meets the water
export const onBridge = (x, y) => { const i = Math.floor((x - X0) / CELL); return Math.abs(x - X0 - i * CELL - 500 - lot(i, 3) * 1000) < 200 || roadFar(x, y) < 210; };
export const inCanal = (x, y) => !onBridge(x, y) && CANALS.some(c => Math.abs(y - canalY(x, c)) < CANAL);
/** How fast your feet go up here: polished floors, and faster still along a lane. */
export const glide = p => (onLane(p.x, p.y) ? 2.6 : 1.7);

// ---- the squares ----
export const STOPS = [];   // tube stations, in the order the tube runs
export const SPOTS = [];   // everything there is to do
export const MARKS = [];   // the five great sights
export const CELLS = [];
const STOP_NAMES = ['PEARL', 'MINT', 'HALO', 'DEW', 'BREEZE', 'PRISM', 'LAGOON', 'COMET', 'FERN', 'GLASS', 'RIPPLE', 'SUNNY', 'BUBBLE', 'ORBIT', 'MIST', 'CORAL', 'ZEPHYR', 'LUMEN'];
export const NAMES = {
  bounce: 'BOUNCE PAD', race: 'RING RACE', fish: 'SKY FISHING', pop: 'BUBBLE GARDEN', parcel: 'CLOUD POST', simon: 'CHIME PADS',
  wheel: 'BUBBLE WHEEL', garden: 'FLOWER BEDS', rush: 'LIGHT FLOOR', scope: 'FAR GLASS', feed: 'KOI POOL', stage: 'CLOUD CHOIR', tube: 'TUBE STOP',
};
const WHAT = ['bounce', 'race', 'fish', 'pop', 'parcel', 'simon', 'wheel', 'garden', 'rush', 'scope', 'feed', 'stage', 'bounce', 'fish', 'race', 'pop'];
const SIGHTS = {
  '10,7': ['first', 'THE FIRST TOWER', 'The first thing ever built up here. Everything else was bolted on round it, one plate at a time.'],
  '4,3': ['cathedral', 'THE ENGINE CATHEDRAL', 'Through the great window: the biggest fan of all, turning since before anyone here condensed.'],
  '15,3': ['ark', 'THE GLASS ARK', 'One dome, one forest. If the sky ever ran out of trees, these would start it again.'],
  '4,10': ['mother', 'THE MOTHER POOL', 'All the canals are filled from here. The koi believe they own it, and nobody has argued well.'],
  '15,10': ['arch', 'THE RAINBOW ARCH', 'Built to prove that a rainbow could be had on a dry day. It cost four towers.'],
};

// near a border a thing may come from either side of it, so the sectors run into each other
const sectorOf = (x, y) => DISTRICTS[districtAt(x + (lot(x, y, 3) - 0.5) * 2600, y + (lot(y, x, 4) - 0.5) * 2600)].key;
const thing = (c, kind, dx, dy, solid, extra) => { const o = { kind, x: c.cx + dx, y: c.cy + dy, d: sectorOf(c.cx + dx, c.cy + dy), solid, ...extra }; c.objs.push(o); return o; };
const BLUES = ['#48a8f8', '#40c8e8', '#58d890'];
const tower = (c, dx, dy, w, h, n) => thing(c, 'tower', dx, dy, [w * 2.2, w * 1.1], { w, h, c: BLUES[n % 3], v: n % 3 });
const tree = (c, dx, dy, n) => thing(c, 'tree', dx, dy, [26, 24], { r: 11 + Math.floor(lot(c.i, c.j, n) * 6) });
const lamp = (c, dx, dy) => thing(c, 'lamp', dx, dy, [22, 22]);
const house = (c, dx, dy, n) => thing(c, 'house', dx, dy, [130, 80], { c: BLUES[n % 3], v: n % 3 });
const decor = (c, dx, dy, kind, n) => thing(c, 'decor', dx, dy, { planter: [70, 40], bench: [70, 36], column: [30, 30], kiosk: [80, 60] }[kind], { style: kind, v: n % 3 });
const lawn = (c, dx, dy, rx, ry) => c.lawns.push([c.cx + dx, c.cy + dy, rx, ry]);
const pool = (c, dx, dy, rx, ry) => { const p = [c.cx + dx, c.cy + dy, rx, ry]; c.pools.push(p); return p; };
const windowAt = (c, dx, dy, rx, ry) => c.windows.push([c.cx + dx, c.cy + dy, rx, ry]);
const corners = (c, make, ax = 640, ay = 600) => [[-ax, -ay], [ax, -ay], [-ax, ay], [ax, ay]].forEach(([x, y], n) => make(x, y, n));

const SCENES = {
  towers(c) {
    const a = tower(c, -420, -150, 34 + Math.floor(lot(c.i, c.j, 1) * 20), 90 + Math.floor(lot(c.i, c.j, 2) * 90), c.i);
    const b = tower(c, 400, -300, 30 + Math.floor(lot(c.i, c.j, 3) * 16), 80 + Math.floor(lot(c.i, c.j, 4) * 90), c.j);
    if (lot(c.i, c.j, 5) < 0.6) tower(c, 60, 420, 30, 76 + Math.floor(lot(c.i, c.j, 6) * 40), c.i + 1);
    c.tube = [a, b, Math.min(a.h, b.h) - 30];
    for (let n = 0; n < 4; n++) decor(c, -650 + n * 430, 700, 'planter', n);
  },
  garden(c) {
    lawn(c, 0, 0, 740, 640);
    thing(c, 'dome', 0, -100, [300, 110], { rx: 76, ry: 68, trees: 5 });
    for (let n = 0; n < 9; n++) { const a = n * 0.7 + lot(c.i, c.j) * 6; tree(c, Math.round(Math.cos(a) * 560), Math.round(120 + Math.sin(a) * 430), n); }
    decor(c, -260, 420, 'bench', c.i); decor(c, 260, 420, 'bench', c.j);
  },
  pool(c) {
    pool(c, 0, 0, 460, 280);
    corners(c, (x, y) => lamp(c, x, y), 600, 420);
    for (let n = 0; n < 3; n++) { decor(c, -400 + n * 400, -500, 'planter', n); decor(c, -400 + n * 400, 520, 'bench', n + 1); }
  },
  terrace(c) {
    corners(c, (x, y, n) => { house(c, x, y, n + c.i); tree(c, x + (x < 0 ? 220 : -220), y + 40, n); }, 470, 420);
    lawn(c, 0, 40, 260, 230);
    decor(c, 0, -560, 'column', c.i); decor(c, 0, 640, 'column', c.j);
  },
  court(c) {
    windowAt(c, 0, 0, 440, 270);
    corners(c, (x, y) => lamp(c, x, y), 560, 420);
    corners(c, (x, y, n) => decor(c, x, y, 'column', n), 700, 700);
    decor(c, 0, -520, 'kiosk', c.i);
  },
  mills(c) {
    lawn(c, 0, 0, 760, 600);
    for (const [x, y] of [[-480, -100], [40, -340], [500, 40]]) thing(c, 'turbine', x, y, [30, 30]);
    for (let n = 0; n < 7; n++) tree(c, -640 + n * 210, 360 + (n % 2) * 160, n);
  },
  plaza(c) {
    thing(c, 'fountain', 0, 40, [60, 40]);
    pool(c, 0, 0, 300, 170);
    corners(c, (x, y, n) => decor(c, x, y, n % 2 ? 'kiosk' : 'planter', n), 560, 460);
    decor(c, -640, 0, 'column', c.i); decor(c, 640, 0, 'column', c.j);
  },
  spire(c) {
    tower(c, 0, -200, 76, 250, c.i);
    lawn(c, -520, 320, 250, 230); lawn(c, 520, 320, 250, 230);
    for (const x of [-520, 520]) { tree(c, x - 80, 300, x); tree(c, x + 90, 420, x + 1); }
    corners(c, (x, y) => lamp(c, x, y), 700, 700);
  },
  arrival(c) {
    for (const x of [-560, 560]) { decor(c, x, -400, 'planter', x > 0 ? 1 : 0); lamp(c, x, 100); decor(c, x, 300, 'bench', 2); }
    decor(c, -300, -560, 'kiosk', c.i);
  },
};

/** Each thing to do sets out its own square. `s` is the spot where you press E. */
const ACTIVITY = {
  tube: (c, s) => { s.y = c.cy + 120; thing(c, 'station', 0, -60, [210, 90], { stop: s.stop }); corners(c, (x, y, n) => decor(c, x, y, 'planter', n), 560, 520); },
  bounce: (c, s) => { s.y = c.cy; corners(c, (x, y) => lamp(c, x, y), 420, 360); },
  race: (c, s) => {
    s.y = c.cy + 560;
    s.rings = [0, 1, 2, 3, 4, 5].map(n => { const a = Math.PI / 2 + (n + 1) * Math.PI / 3.4; return [Math.round(c.cx + Math.cos(a) * 720), Math.round(c.cy + Math.sin(a) * 620)]; });
    lawn(c, 0, 0, 440, 360); thing(c, 'dome', 0, -20, [170, 90], { rx: 44, ry: 40, trees: 2 });
  },
  fish: (c, s) => { s.y = c.cy + 330; windowAt(c, 0, 0, 340, 220); s.hole = c.windows[c.windows.length - 1]; pool(c, 0, 0, 260, 160); c.windows.length = 0; decor(c, -520, 220, 'bench', 0); decor(c, 520, 220, 'bench', 1); },
  pop: (c, s) => { s.y = c.cy + 80; lawn(c, 0, 0, 700, 560); s.at = Array.from({ length: 14 }, (_, n) => [Math.round(c.cx + (lot(c.i, c.j, n + 20) * 2 - 1) * 620), Math.round(c.cy + (lot(c.j, c.i, n + 50) * 2 - 1) * 500)]); },
  parcel: (c, s) => { s.y = c.cy + 110; thing(c, 'post', 0, -30, [120, 70]); corners(c, (x, y, n) => house(c, x, y, n), 560, 520); },
  simon: (c, s) => { s.y = c.cy - 380; s.pads = [[-190, -110], [190, -110], [-190, 180], [190, 180]].map(([x, y]) => [c.cx + x, c.cy + y]); corners(c, (x, y) => lamp(c, x, y), 620, 540); },
  wheel: (c, s) => { s.y = c.cy + 420; s.hub = [c.cx, c.cy - 300]; thing(c, 'wheel', 0, 180, [330, 90], {}); corners(c, (x, y, n) => tree(c, x, y, n), 680, 620); },
  garden: (c, s) => { s.y = c.cy + 40; s.beds = [[-360, -220], [0, -220], [360, -220], [-360, 260], [0, 260], [360, 260]].map(([x, y]) => [c.cx + x, c.cy + y]); corners(c, (x, y, n) => decor(c, x, y, 'column', n), 660, 560); },
  rush: (c, s) => {
    s.y = c.cy - 540;
    s.tiles = Array.from({ length: 16 }, (_, n) => [c.cx - 360 + (n % 4) * 240, c.cy - 320 + Math.floor(n / 4) * 240]);
    corners(c, (x, y) => lamp(c, x, y), 660, 600);
  },
  scope: (c, s) => { s.y = c.cy + 110; thing(c, 'telescope', 0, 0, [50, 40]); lawn(c, 0, 40, 420, 320); tree(c, -520, -200, 1); tree(c, 520, -200, 2); },
  feed: (c, s) => { s.y = c.cy + 360; pool(c, 0, 0, 440, 260); s.pool = c.pools[0]; corners(c, (x, y, n) => decor(c, x, y, 'planter', n), 620, 480); },
  stage: (c, s) => { s.y = c.cy + 260; thing(c, 'stage', 0, -80, [360, 150]); corners(c, (x, y) => lamp(c, x, y), 600, 440); decor(c, -240, 520, 'bench', 0); decor(c, 240, 520, 'bench', 2); },
};

// ---- lay the city out ----
const FAVOUR = { // by sector
  harbour: ['terrace', 'plaza', 'pool', 'garden', 'terrace'],
  old: ['court', 'plaza', 'terrace', 'spire', 'terrace', 'court'],
  works: ['mills', 'towers', 'court', 'mills', 'towers'],
  glass: ['garden', 'garden', 'pool', 'mills'],
  lagoon: ['pool', 'pool', 'garden', 'terrace'],
  market: ['plaza', 'terrace', 'plaza', 'court', 'terrace'],
  night: ['towers', 'spire', 'towers', 'court', 'plaza'],
};
let odd = 0;
const acts = [];
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
  const c = { i, j, cx: X0 + i * CELL + 1000, cy: Y0 + j * CELL + 1000, objs: [], lawns: [], pools: [], windows: [], spot: null };
  c.d = DISTRICTS[districtAt(c.cx, c.cy)].key;
  CELLS.push(c);
  if (![[-800, -800], [800, -800], [-800, 800], [800, 800]].every(([x, y]) => onDeck(c.cx + x, c.cy + y))) continue;
  c.built = true;
  const sight = SIGHTS[`${i},${j}`];
  if (j === ROWS - 1 && (i === 9 || i === 10)) SCENES.arrival(c);
  else if (sight) c.sight = sight;
  else if (i % 4 === 1 && j % 4 === 2) acts.push([c, 'tube']);
  else if ((i + j * 2) % 2 === 0) acts.push([c, WHAT[odd++ % WHAT.length]]);
  else SCENES[FAVOUR[c.d][Math.floor(lot(i, j, 9) * FAVOUR[c.d].length)]](c);
}
// the tube runs back and forth across the city, row by row
const stops = acts.filter(a => a[1] === 'tube').sort((a, b) => a[0].j - b[0].j || (((a[0].j - 2) / 4) % 2 ? b[0].i - a[0].i : a[0].i - b[0].i));
for (const [c, kind] of [...stops, ...acts.filter(a => a[1] !== 'tube')]) {
  const s = { id: SPOTS.length, kind, x: c.cx, y: c.cy, cell: c };
  if (kind === 'tube') { s.stop = STOPS.length; s.name = `${STOP_NAMES[s.stop % STOP_NAMES.length]} STOP`; STOPS.push(s); }
  ACTIVITY[kind](c, s);
  c.spot = s;
  SPOTS.push(s);
}
for (const c of CELLS) {
  if (!c.sight) continue;
  const [key, name, text] = c.sight, m = { id: MARKS.length, key, name, text, x: c.cx, y: c.cy + 640, cx: c.cx, cy: c.cy };
  MARKS.push(m);
  if (key === 'first') { tower(c, 0, 80, 110, 320, 0); tower(c, -560, 300, 36, 130, 1); tower(c, 560, 300, 36, 130, 2); }
  if (key === 'cathedral') { windowAt(c, 0, -40, 780, 540); corners(c, (x, y, n) => tower(c, x, y, 26, 100, n), 840, 560); m.y = c.cy + 680; }
  if (key === 'ark') { thing(c, 'dome', 0, 260, [620, 160], { rx: 180, ry: 160, trees: 12 }); }
  if (key === 'mother') { pool(c, 0, -80, 760, 520); thing(c, 'fountain', 0, -40, [60, 40]); m.y = c.cy + 620; }
  if (key === 'arch') { thing(c, 'arch', 0, 200, [0, 0]); thing(c, 'pillar', -640, 200, [90, 70]); thing(c, 'pillar', 640, 200, [90, 70]); lawn(c, 0, 200, 800, 460); m.y = c.cy + 300; }
}
export const BOUNCE = new Map();

// nothing stands in a road or a canal
for (const c of CELLS) {
  if (c.sight) continue;
  const clear = o => ['station', 'wheel', 'stage', 'post', 'telescope', 'fountain'].includes(o.kind) || [-1, 0, 1].every(k => roadFar(o.x + k * o.solid[0], o.y - 20) > ROAD + 30 && !CANALS.some(b => Math.abs(o.y - 20 - canalY(o.x + k * o.solid[0], b)) < CANAL + 30));
  c.objs = c.objs.filter(clear);
  if (c.tube && !(c.objs.includes(c.tube[0]) && c.objs.includes(c.tube[1]))) delete c.tube;
}

// ---- street furniture: the gaps between the big things, filled in ----
for (const c of CELLS) {
  if (!c.built || c.sight?.[0] === 'cathedral') continue;
  const s = c.spot, keep = [];
  if (s) keep.push([s.x, s.y, 300], ...(s.rings ?? []).map(p => [...p, 220]), ...(s.at ?? []).map(p => [...p, 150]), ...(s.beds ?? []).map(p => [...p, 260]), ...(s.tiles ?? []).map(p => [...p, 240]), ...(s.pads ?? []).map(p => [...p, 260]));
  if (c.sight) keep.push([c.cx, c.cy + 640, 300]);
  for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 8; gx++) {
    const n = gy * 8 + gx;
    if (lot(c.i * 7 + n, c.j, 21) > 0.85) continue;
    const x = Math.round(c.cx - 850 + gx * 243 + (lot(n, c.i, 22) - 0.5) * 130), y = Math.round(c.cy - 850 + gy * 243 + (lot(n, c.j, 23) - 0.5) * 130);
    if (roadFar(x, y) < 190 || CANALS.some(b => Math.abs(y - canalY(x, b)) < 160) || !onDeck(x, y + 120) || !onDeck(x, y - 120)) continue;
    if (Math.hypot(x - PORT.x, y - PORT.y) < 420 || (y > PORT.y - 700 && Math.abs(x - PORT.x) < 200)) continue;
    if (c.pools.some(p => inOval(x, y, [p[0], p[1], p[2] + 130, p[3] + 130])) || c.windows.some(p => inOval(x, y, [p[0], p[1], p[2] + 110, p[3] + 110]))) continue;
    if (keep.some(([kx, ky, r]) => Math.hypot(x - kx, y - ky) < r)) continue;
    if (c.objs.some(o => Math.abs(x - o.x) < o.solid[0] + 100 && Math.abs(y - o.y) < o.solid[1] + 100)) continue;
    const kind = Math.floor(lot(c.i + n * 3, c.j, 24) * 9);
    if (kind < 2) decor(c, x - c.cx, y - c.cy, 'planter', n + c.i);
    else if (kind === 2) decor(c, x - c.cx, y - c.cy, 'bench', n + c.j);
    else if (kind === 3) lamp(c, x - c.cx, y - c.cy);
    else if (kind < 7) tree(c, x - c.cx, y - c.cy, n);
    else if (kind === 7) decor(c, x - c.cx, y - c.cy, 'column', n);
    else if (lot(n, c.i + c.j, 25) < 0.6) decor(c, x - c.cx, y - c.cy, 'kiosk', n);
    else house(c, x - c.cx, y - c.cy, n);
  }
}

export function cellAt(x, y) {
  const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL);
  return i >= 0 && i < COLS && j >= 0 && j < ROWS ? CELLS[j * COLS + i] : null;
}
/** May somebody walk here? */
export function open(x, y) {
  if (!onDeck(x, y) || !onDeck(x, y + 40) || !onDeck(x, y - 40) || !onDeck(x - 40, y) || !onDeck(x + 40, y)) return false;
  if (inCanal(x, y)) return false;
  const c = cellAt(x, y);
  if (!c) return true;
  if (c.pools.some(p => inOval(x, y, p))) return false;
  return !c.objs.some(o => Math.abs(x - o.x) < o.solid[0] && y > o.y - o.solid[1] && y < o.y + 14);
}
// where each bounce pad throws you: the first clear landing two or three squares off
for (const s of SPOTS) {
  if (s.kind !== 'bounce') continue;
  for (let n = 0; n < 12; n++) {
    const a = (lot(s.id, 4) * 4 + n) * Math.PI / 2 + (n > 3 ? Math.PI / 4 : 0), far = 4400 - Math.floor(n / 4) * 1000, x = Math.round(s.x + Math.cos(a) * far), y = Math.round(s.y + Math.sin(a) * far);
    const c = cellAt(x, y);
    if (c?.built && [-60, 0, 60].every(d => open(x + d, y + 420))) { BOUNCE.set(s.id, { x, y: y + 420 }); break; }
  }
}

// ---- the cloud people ----
const clearLine = (a, b) => { for (let i = 0; i <= 24; i++) if (!open(a.x + (b.x - a.x) * i / 24, a.y + (b.y - a.y) * i / 24)) return false; return true; };
export const WALKERS = [];
for (const c of CELLS) {
  if (!c.built || lot(c.i, c.j, 77) > 0.62) continue;
  for (let n = 0; n < 24; n++) {
    const a = { x: Math.round(c.cx + (lot(c.i, c.j, n + 100) * 2 - 1) * 800), y: Math.round(c.cy + (lot(c.j, c.i, n + 130) * 2 - 1) * 800) };
    const ang = lot(c.i, n, 3) * Math.PI * 2, len = 260 + lot(c.j, n, 4) * 480, b = { x: Math.round(a.x + Math.cos(ang) * len), y: Math.round(a.y + Math.sin(ang) * len * 0.6) };
    if (!clearLine(a, b)) continue;
    const w = { a, b, n: WALKERS.length, period: 500 + Math.floor(lot(n, c.i, 8) * 500) };
    WALKERS.push(w);
    (c.folk ??= []).push(w);
    break;
  }
}
/** Where a cloud person is: to and fro along their own short way, pausing at the ends. */
export function walkerAt(k, tick) {
  const w = WALKERS[k], t = ((tick + k * 137) % (w.period * 2)) / w.period, u = Math.max(0, Math.min(1, (t > 1 ? 2 - t : t) * 1.3 - 0.15));
  return { x: w.a.x + (w.b.x - w.a.x) * u, y: w.a.y + (w.b.y - w.a.y) * u };
}
const SAYINGS = [
  'We do not walk, exactly. We drift with intent.',
  'The deck hums all night. It is how we know we are still up.',
  'Glide along the blue lanes. Why walk when the floor will do it?',
  'Long ago there was nothing here but weather. So we built.',
  'The tube goes from stop to stop, all round the city. Press M if you are lost.',
  'Somewhere in the fishing holes swims a golden sky ray. I have only heard.',
  'The glass gardens are warm. Trees like it, and so do I, though I rain a little.',
  'The bounce pads are perfectly safe. For us. We weigh very little.',
  'Some of us are pink in the morning. Do not remark on it.',
  'Have you seen the five great sights? Most of us have only seen three.',
  'The post is always short of hands. You have two! Marvellous.',
  'Ride the big wheel. From the top you can see the edge of the world, or at least of the deck.',
  'I came up in the bubble car three hundred years ago. The view has not changed. It is still very good.',
];
export const FISH = ['PUFF MINNOW', 'BLUE SKIPPER', 'GLASS EEL', 'MINT GUPPY', 'RAIN CARP', 'HALO JELLY', 'PINK DRIFTER', 'THUNDER PIKE', 'PEARL SEAHORSE', 'MOON SUNFISH', 'RAINBOW TROUT', 'GOLDEN SKY RAY'];

// ---- stars: what you get for doing things ----
export const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
export function grow(ws) { ws.stars ??= 0; ws.done ??= {}; ws.fish ??= []; ws.stops ??= []; ws.sights ??= []; ws.beds ??= {}; ws.sent ??= 0; ws.best ??= {}; }
function star(ws, player, n, text) {
  const before = ws.stars;
  ws.stars += n;
  say(player, Math.floor(before / 25) < Math.floor(ws.stars / 25) ? `${text}  +${n} STARS.  ${Math.floor(ws.stars / 25) * 25} STARS! THE CITY IS TALKING ABOUT YOU.` : `${text}  +${n} STAR${n > 1 ? 'S' : ''}`);
}
/** The first win at a spot is worth three stars; after that it is for the fun of it. */
function won(ws, player, s, text) {
  if (ws.done[s.id]) return say(player, `${text}  (STARS ALREADY WON HERE)`);
  ws.done[s.id] = true;
  star(ws, player, 3, text);
}

// ---- the bubbles that drift past the car on the way up ----
export const BUBBLE_EVERY = 190, BUBBLE_LIFE = 300;
export function rideBubble(t) {
  const n = Math.floor((t - 150) / BUBBLE_EVERY);
  if (n < 0 || t > RIDE - 200) return null;
  const u = (t - 150 - n * BUBBLE_EVERY) / BUBBLE_LIFE;
  if (u > 1) return null;
  const side = n % 2 ? 1 : -1;
  return { n, x: side * (440 - 880 * u), y: Math.round(-90 + Math.sin(u * 7 + n) * 50 + (lot(n, 5) - 0.5) * 220), near: Math.abs(u - 0.5) < 0.22 };
}
const RIDE_TALK = [
  [600, 'THE ISLES ARE FALLING AWAY. POP THE BUBBLES AS THEY PASS (E).'], [1800, 'BELOW YOU: THE GAS GIANT, TURNING.'], [3000, 'A SKY WHALE! IT DOES NOT NOTICE YOU.'],
  [4500, 'HALFWAY. THE AIR IS GETTING BLUER.'], [6200, 'YOU CAN HEAR THE CITY ENGINES FROM HERE.'], [7800, 'LOOK UP: THAT IS NOT A CLOUD.'],
];

/** What E would do just now. */
export function reach(state, player) {
  if (player.ride) { const b = rideBubble(player.ride.t); return b?.near && !player.ride.popped?.includes(b.n) ? { kind: 'bubble', n: b.n, x: player.x + b.x, y: player.y + b.y - (player.lift ?? 0) } : null; }
  if (player.hop || player.peek || player.sky || player.layer || player.launch) return null;
  if (player.y > SKYLINE) return Math.hypot(player.x - DOCK.x, player.y - DOCK.y) < 190 ? { kind: 'ride', x: DOCK.x, y: DOCK.y - 40 } : null;
  if (Math.hypot(player.x - PORT.x, player.y - PORT.y) < 190) return { kind: 'ride', down: true, x: PORT.x, y: PORT.y - 40 };
  const g = player.game;
  if (g?.id !== undefined && g.kind === 'fish') return { kind: 'reel', x: SPOTS[g.id].x, y: SPOTS[g.id].y - 200 };
  const c = cellAt(player.x, player.y);
  if (!c) return null;
  const s = c.spot;
  if (s && !g) {
    if (s.kind === 'garden') { const n = s.beds.findIndex(([x, y]) => Math.hypot(player.x - x, player.y - y) < 130); if (n >= 0) return { kind: 'water', s, n, x: s.beds[n][0], y: s.beds[n][1] - 60 }; }
    else if (Math.hypot(player.x - s.x, player.y - s.y) < 170) return { kind: 'do', s, x: s.x, y: s.y - 60 };
  }
  const m = MARKS.find(m => Math.hypot(player.x - m.x, player.y - m.y) < 220);
  if (m) return { kind: 'sight', m, x: m.x, y: m.y - 60 };
  for (const w of c.folk ?? []) {
    const f = walkerAt(w.n, state.tick);
    if (Math.hypot(player.x - f.x, player.y - f.y) < 130) return { kind: 'chat', k: w.n, x: f.x, y: f.y - 60 };
  }
  const w = c.windows.find(([x, y, rx, ry]) => inOval(player.x, player.y, [x, y, rx + 60, ry + 60]));
  return w ? { kind: 'engine', x: w[0], y: w[1] - 60 } : null;
}

export function act(state, ws, player, t, tell) {
  grow(ws);
  if (t.kind === 'ride') {
    player.ride = { t: 0, down: !!t.down, popped: [] };
    say(player, t.down ? 'THE BUBBLE CLOSES. IT IS A LONG WAY DOWN.' : 'THE BUBBLE CLOSES AROUND YOU. IT IS A LONG WAY UP.');
  } else if (t.kind === 'bubble') {
    player.ride.popped.push(t.n);
    if (player.ride.popped.length % 5 === 0) star(ws, player, 1, `${player.ride.popped.length} BUBBLES POPPED!`);
    else say(player, `POP!  ${player.ride.popped.length}`);
  } else if (t.kind === 'chat') tell(player, SAYINGS[t.k % SAYINGS.length]);
  else if (t.kind === 'engine') tell(player, 'Through the glass the great fan turns, slow and blue.', 'A thousand fans like it hold up every tower, tree and pool on this deck.');
  else if (t.kind === 'sight') {
    tell(player, `${t.m.name}.`, t.m.text);
    if (!ws.sights.includes(t.m.id)) { ws.sights.push(t.m.id); star(ws, player, 5, `${t.m.name}  (SIGHT ${ws.sights.length} OF ${MARKS.length})`); }
  } else if (t.kind === 'water') {
    const key = `${t.s.id}.${t.n}`;
    if (ws.beds[key]) return say(player, 'THIS BED IS ALREADY IN BLOOM');
    ws.beds[key] = true;
    const n = t.s.beds.filter((_, k) => ws.beds[`${t.s.id}.${k}`]).length;
    if (n === t.s.beds.length) won(ws, player, t.s, 'THE WHOLE GARDEN IS IN BLOOM');
    else say(player, `THE FLOWERS OPEN  (${n} OF ${t.s.beds.length})`);
  } else if (t.kind === 'reel') {
    const g = player.game, s = SPOTS[g.id];
    delete player.game;
    if (state.tick < g.bite) return say(player, 'TOO SOON. NOTHING ON THE LINE.');
    if (state.tick > g.bite + 60) return say(player, 'IT SLIPPED AWAY');
    const r = lot(state.tick, s.id), k = Math.min(FISH.length - 1, Math.floor(r * r * FISH.length));
    if (ws.fish.includes(k)) say(player, `A ${FISH[k]}. BACK IT GOES.`);
    else { ws.fish.push(k); star(ws, player, k === FISH.length - 1 ? 10 : 2, `YOU CAUGHT A ${FISH[k]}!  (${ws.fish.length} OF ${FISH.length})`); }
  } else if (t.kind === 'do') use(state, ws, player, t.s, tell);
}

function use(state, ws, player, s, tell) {
  if (s.kind === 'tube') {
    if (!ws.stops.includes(s.stop)) { ws.stops.push(s.stop); star(ws, player, 1, `${s.name}  (STOP ${ws.stops.length} OF ${STOPS.length})`); }
    const to = STOPS[(s.stop + 1) % STOPS.length];
    player.hop = { kind: 'tube', t: 0, n: Math.min(500, 100 + Math.floor(Math.hypot(to.x - s.x, to.y - s.y) / 30)), x0: player.x, y0: player.y, x1: to.x, y1: to.y };
    say(player, `WHOOSH! NEXT STOP: ${to.name}`);
  } else if (s.kind === 'bounce') {
    const to = BOUNCE.get(s.id);
    if (!to) return say(player, 'BOING. NOWHERE TO GO FROM HERE.');
    player.hop = { kind: 'bounce', t: 0, n: 130, x0: player.x, y0: player.y, x1: to.x, y1: to.y };
    say(player, 'BOING!');
    if (!ws.done[s.id]) { ws.done[s.id] = true; star(ws, player, 1, 'BOING!'); }
  } else if (s.kind === 'race') {
    player.game = { kind: 'race', id: s.id, next: 0, end: state.tick + 1300, start: state.tick };
    say(player, 'GO! THROUGH ALL SIX RINGS, IN ORDER');
  } else if (s.kind === 'pop') {
    player.game = { kind: 'pop', id: s.id, got: [], end: state.tick + 1500 };
    say(player, 'POP ALL FOURTEEN: JUST RUN INTO THEM');
  } else if (s.kind === 'fish') {
    player.game = { kind: 'fish', id: s.id, bite: state.tick + 150 + Math.floor(lot(state.tick, s.id, 2) * 400) };
    say(player, 'YOUR LINE DROPS INTO THE SKY. PRESS E WHEN IT BITES.');
  } else if (s.kind === 'simon') {
    const order = Array.from({ length: 6 }, (_, k) => Math.floor(lot(state.tick, s.id, k) * 4));
    player.game = { kind: 'simon', id: s.id, order, at: 0, start: state.tick, end: state.tick + 2000, on: -1 };
    say(player, 'WATCH THE PADS, THEN STEP ON THEM IN THE SAME ORDER');
  } else if (s.kind === 'rush') {
    player.game = { kind: 'rush', id: s.id, lit: [], end: state.tick + 900 };
    say(player, 'LIGHT ALL SIXTEEN TILES!');
  } else if (s.kind === 'wheel') {
    player.hop = { kind: 'wheel', t: 0, n: 900, x0: player.x, y0: player.y, x1: player.x, y1: player.y, hx: s.hub[0], hy: s.hub[1] };
    say(player, 'UP YOU GO');
    if (!ws.done[s.id]) { ws.done[s.id] = true; star(ws, player, 1, 'THE BUBBLE WHEEL'); }
  } else if (s.kind === 'scope') {
    const others = [...MARKS.map(m => [m.cx, m.cy, m.name]), ...STOPS.map(p => [p.x, p.y, p.name])].filter(([x, y]) => Math.hypot(x - s.x, y - s.y) > 6000);
    const [x, y, name] = others[Math.floor(lot(state.tick, s.id) * others.length)];
    player.peek = { t: 0, n: 500, x, y };
    say(player, `THE FAR GLASS FINDS ${name}`);
    if (!ws.done[s.id]) { ws.done[s.id] = true; star(ws, player, 1, `THE FAR GLASS FINDS ${name}`); }
  } else if (s.kind === 'feed') {
    player.fed = { id: s.id, at: state.tick };
    say(player, 'THE KOI CROWD IN, ALL MOUTHS');
    if (!ws.done[s.id]) { ws.done[s.id] = true; star(ws, player, 1, 'THE KOI ARE PLEASED WITH YOU'); }
  } else if (s.kind === 'stage') {
    s.sung = state.tick;
    tell(player, 'The cloud choir gathers itself, literally, and sings.', 'It sounds like rain on a very large bell.');
    if (!ws.done[s.id]) { ws.done[s.id] = true; star(ws, player, 2, 'THE CLOUD CHOIR'); }
  } else if (s.kind === 'parcel') {
    const p = player.post, posts = SPOTS.filter(q => q.kind === 'parcel');
    if (p?.to === s.id) { delete player.post; ws.sent++; star(ws, player, 3, `DELIVERED  (${ws.sent} PARCELS SO FAR)`); }
    else if (p) say(player, 'THAT PARCEL GOES TO ANOTHER POST. PRESS M TO SEE WHICH.');
    else {
      const far = posts.filter(q => Math.hypot(q.x - s.x, q.y - s.y) > 7000), to = far[Math.floor(lot(state.tick, s.id) * far.length)];
      player.post = { to: to.id };
      say(player, 'A PARCEL FOR A FAR POST. IT IS MARKED ON YOUR MAP (M).');
    }
  }
}

/** The games under way, a frame at a time. */
export function play(state, ws, player) {
  if (player.fed && state.tick - player.fed.at > 500) delete player.fed;
  const g = player.game;
  if (!g) return;
  grow(ws);
  const s = SPOTS[g.id];
  if (!s || Math.hypot(player.x - s.x, player.y - s.y) > (g.kind === 'fish' ? 420 : 2200)) { delete player.game; return say(player, 'YOU WANDERED OFF. THE GAME IS OVER.'); }
  if (g.kind === 'fish') { if (state.tick === g.bite) say(player, 'A BITE!  PRESS E!'); if (state.tick > g.bite + 60) { delete player.game; say(player, 'IT SLIPPED AWAY'); } return; }
  if (state.tick > g.end) { delete player.game; return say(player, 'OUT OF TIME. PRESS E TO TRY AGAIN.'); }
  if (g.kind === 'race') {
    const [x, y] = s.rings[g.next];
    if (Math.hypot(player.x - x, player.y - y) < 140) g.next++;
    if (g.next === s.rings.length) {
      const time = (state.tick - g.start) / 50, best = ws.best[s.id];
      delete player.game;
      if (!best || time < best) ws.best[s.id] = time;
      won(ws, player, s, `FINISHED IN ${time.toFixed(1)} SECONDS${best && time >= best ? `. BEST: ${best.toFixed(1)}` : ''}`);
    }
  } else if (g.kind === 'pop') {
    s.at.forEach(([x, y], n) => { if (!g.got.includes(n) && Math.hypot(player.x - x, player.y - y) < 95) g.got.push(n); });
    if (g.got.length === s.at.length) { delete player.game; won(ws, player, s, 'EVERY BUBBLE POPPED'); }
  } else if (g.kind === 'rush') {
    s.tiles.forEach(([x, y], n) => { if (!g.lit.includes(n) && Math.abs(player.x - x) < 120 && Math.abs(player.y - y) < 120) g.lit.push(n); });
    if (g.lit.length === s.tiles.length) { delete player.game; won(ws, player, s, 'THE WHOLE FLOOR IS LIT'); }
  } else if (g.kind === 'simon') {
    if (state.tick < g.start + 60 + g.order.length * 45) return; // the pads are still showing you
    const on = s.pads.findIndex(([x, y]) => Math.hypot(player.x - x, player.y - y) < 120);
    if (on === g.on) return;
    g.on = on;
    if (on < 0) return;
    if (on !== g.order[g.at]) { delete player.game; return say(player, 'WRONG PAD. PRESS E TO TRY AGAIN.'); }
    g.at++;
    if (g.at === g.order.length) { delete player.game; won(ws, player, s, 'PERFECT TUNE'); }
    else say(player, `CHIME  (${g.at} OF ${g.order.length})`);
  }
}

/** Carries whoever is riding the cable, a tube, a bounce or the wheel. True while they are up. */
export function riding(ws, player) {
  if (player.peek) { player.frozen = 2; if (++player.peek.t >= player.peek.n) delete player.peek; return false; }
  const h = player.hop;
  if (h && h.kind) {
    const u = Math.min(1, ++h.t / h.n);
    if (h.kind === 'wheel') {
      const a = u * Math.PI * 4; // twice round
      player.x = h.x0 + Math.sin(a) * 470; player.y = h.y0; player.lift = Math.round((1 - Math.cos(a)) * 470);
    } else {
      player.x = h.x0 + (h.x1 - h.x0) * u; player.y = h.y0 + (h.y1 - h.y0) * u;
      player.lift = h.kind === 'bounce' ? Math.round(Math.sin(u * Math.PI) * 420) : Math.round(Math.min(1, Math.min(u, 1 - u) * 8) * 120);
    }
    if (u >= 1) { player.lift = 0; delete player.hop; say(player, h.kind === 'tube' ? 'YOUR STOP' : 'DOWN SAFE'); }
    return true;
  }
  const r = player.ride;
  if (!r) return false;
  grow(ws);
  const u = Math.min(1, ++r.t / RIDE), from = r.down ? PORT : DOCK, to = r.down ? DOCK : PORT;
  player.x = from.x + (to.x - from.x) * u;
  player.y = from.y + (to.y - from.y) * u;
  player.lift = 8;
  player.frozen = 2;
  if (!r.down) for (const [at, text] of RIDE_TALK) if (r.t === at) say(player, text);
  if (u >= 1) {
    delete player.ride;
    player.lift = 0;
    player.y += 30;
    if (!r.down) ws.city = true;
    say(player, r.down ? 'BACK ON THE ISLES' : 'THE SKY CITY. IT GOES ON FURTHER THAN YOU CAN SEE. PRESS M.');
  }
  return true;
}
