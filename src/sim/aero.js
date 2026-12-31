// The sky city over Stormloom: a floating glass town five screens wide, a ride of about 35 seconds up a cable from the
// landing isles. A plaza, avenues and a boulevard, buildings you can walk into, and pearls tucked away for
// whoever looks behind things. No drawing, no input.

export const CITY = { x: 16000, y: -20000 };
export const HW = 2400, HH = 1900;       // half the deck's width and height: five screens across
export const X0 = CITY.x - HW, Y0 = CITY.y - HH;
export const BOUNDS = { x0: X0 - 300, y0: Y0 - 300, x1: CITY.x + HW + 300, y1: CITY.y + HH + 600 };
/** Anything north of this is the city's sky: the islands all lie south of it. */
export const SKYLINE = 7000;
export const DOCK = { x: 21000, y: 16150 };                 // the foot of the cable, on the landing isle
export const PORT = { x: CITY.x, y: CITY.y + HH - 330 };    // its head, on the city's south edge
export const RIDE = 2100;                                   // frames from one to the other: about 35 seconds

const lot = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 5.1) * 43758.5453; return v - Math.floor(v); };
export const inOval = (x, y, o) => ((x - o[0]) / o[2]) ** 2 + ((y - o[1]) / o[3]) ** 2 <= 1;
const rx = x => CITY.x + x, ry = y => CITY.y + y;
const at = (x, y) => [rx(x), ry(y)];

export function onDeck(x, y) {
  const a = Math.atan2(y - CITY.y, x - CITY.x), lim = 1 + 0.035 * Math.sin(a * 9) + 0.02 * Math.sin(a * 17 + 2);
  return (Math.abs(x - CITY.x) / HW) ** 2.6 + (Math.abs(y - CITY.y) / HH) ** 2.6 <= lim;
}

// ---- water: ponds you walk round ----
export const POOLS = [ // [x, y, half width, half height]
  [...at(1960, 660), 250, 200], [...at(1250, 1400), 330, 170], [...at(-1880, -980), 210, 150], [...at(-1650, 1300), 260, 160], [...at(420, -1450), 210, 120],
];
export const FALL = { x: rx(-2150), y: ry(-120) }; // a little waterfall with something behind it

// ---- the squares: a few open places of all shapes, and crooked streets wandering between them ----
export const CENTRES = [ // [x, y, half width, half height, lumpiness]
  [60, 140, 600, 440, 1], [-1220, -330, 300, 240, 2], [1180, 300, 330, 230, 3], [-230, -900, 320, 190, 4], [-880, 900, 290, 220, 5], [0, 1570, 420, 230, 6], [1050, -760, 250, 200, 7],
].map(([x, y, a, b, n]) => [rx(x), ry(y), a, b, n]);
/** How far out from the middle of a square: 1 is its (uneven) edge. */
export function outOf(x, y, [cx, cy, a, b, n]) {
  const u = (x - cx) / a, v = (y - cy) / b, t = (Math.atan2(v, u) / (Math.PI * 2) + 1) % 1 * 9, i = Math.floor(t), k = t - i;
  const r = j => 0.8 + lot(j % 9, n, 3) * 0.34;
  return Math.hypot(u, v) / (r(i) * (1 - k) + r(i + 1) * k);
}
const smooth = pts => {
  const out = [], P = pts.map(p => at(...p)), curve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] ?? P[i], b = P[i], c = P[i + 1], d = P[i + 2] ?? c, n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 110);
    for (let k = 0; k < n; k++) out.push([curve(a[0], b[0], c[0], d[0], k / n), curve(a[1], b[1], c[1], d[1], k / n)]);
  }
  out.push(P[P.length - 1]);
  return out;
};
export const ROADS = [
  [[0, 1600], [130, 1180], [-60, 850], [60, 480]],
  [[-560, 100], [-800, -140], [-1020, -110], [-1220, -330]],
  [[680, 160], [860, 390], [1180, 300]],
  [[20, -320], [-120, -580], [-230, -900]],
  [[-1220, -330], [-1150, -700], [-780, -760], [-600, -1010], [-230, -900]],
  [[-1220, -330], [-1720, -150], [-1850, 250], [-1560, 620], [-1180, 700], [-880, 900]],
  [[-880, 900], [-640, 1260], [-300, 1330], [0, 1600]],
  [[1180, 300], [1620, -30], [1560, -430], [1050, -760]],
  [[1050, -760], [800, -1090], [300, -1060], [-230, -900]],
  [[1180, 300], [1280, 720], [820, 1000], [620, 1360], [0, 1600]],
  [[-230, -900], [-480, -1280], [-920, -1340], [-1330, -1100], [-1600, -640], [-1720, -150]],
].map(smooth);
const toLine = (x, y, [[ax, ay], [bx, by]]) => {
  const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - ax - vx * t, y - ay - vy * t);
};
const GRID = 400;
const near = new Map(); // which stretches pass near each square
for (const l of ROADS) for (let i = 1; i < l.length; i++) {
  const [ax, ay] = l[i - 1], [bx, by] = l[i];
  for (let u = Math.floor((Math.min(ax, bx) - 480) / GRID); u <= Math.floor((Math.max(ax, bx) + 480) / GRID); u++)
    for (let v = Math.floor((Math.min(ay, by) - 480) / GRID); v <= Math.floor((Math.max(ay, by) + 480) / GRID); v++) {
      const k = u * 4096 + v;
      if (!near.has(k)) near.set(k, []);
      near.get(k).push([l[i - 1], l[i]]);
    }
}
export const roadFar = (x, y) => { let d = 999; for (const s of near.get(Math.floor(x / GRID) * 4096 + Math.floor(y / GRID)) ?? []) d = Math.min(d, toLine(x, y, s)); return d; };
export const ROAD = 70;
export const onLane = (x, y) => roadFar(x, y) < ROAD;
/** How fast your feet go up here: a glide, and faster on the streets. */
export const glide = p => (onLane(p.x, p.y) ? 2.4 : 1.7);
export const wet = (x, y) => roadFar(x, y) >= ROAD + 20 && POOLS.some(p => inOval(x, y, p));

// ---- the things standing about ----
export const THINGS = [];
const thing = (kind, x, y, solid, more) => { const o = { kind, x: rx(x), y: ry(y), solid, ...more }; THINGS.push(o); return o; };

// ---- rooms: every door leads somewhere. They are laid out far off to one side of the city. ----
export const ROOM_W = 440, ROOM_H = 300; // half sizes
export const ROOMS = [];
const room = (key, name, wall, floor, lines, props) => {
  const k = ROOMS.length, r = { k, key, name, wall, floor, x: CITY.x - 9000 + k * 1500, y: CITY.y + 6000, things: [], lines, door: null };
  for (const [kind, x, y, solid, more] of props) r.things.push({ kind, x: r.x + x, y: r.y + y, solid: solid ?? [0, 0], ...more });
  ROOMS.push(r);
  return r;
};
room('tea', 'BOBA BUBBLE', '#48c8e8', '#d8f8ff', ['Welcome in! Every pearl in the tea is a real bubble. Please do not count them.', 'I hear there is a bright pearl behind the First Tower. The real kind, not the chewy kind.'],
  [['counter', 0, -150, [200, 60]], ['cup', -300, -60, [60, 50]], ['cup', 300, -60, [60, 50]], ['table', -240, 130, [70, 40]], ['table', 240, 130, [70, 40]], ['plant', -390, -200, [30, 30]], ['plant', 390, -200, [30, 30]], ['keeper', 0, -200]]);
room('fish', 'THE FISH LIBRARY', '#1878c8', '#b8e8f8', ['We lend fish. You may look at them as long as you like and return your eyes afterwards.', 'The pond to the south-east has eleven kinds, and a rumour of a golden one.'],
  [['tank', -230, -170, [150, 70]], ['tank', 230, -170, [150, 70]], ['tank', -300, 90, [110, 60]], ['tank', 300, 90, [110, 60]], ['keeper', 0, -100, [30, 30]]]);
room('toy', 'PUFF AND SPIN', '#58c8d8', '#e8fff8', ['Kites, tops, pinwheels! Nothing here does anything useful, and that is the guarantee.', 'My blue kite blew over the boulevard. If you see pearls up there, they are not mine.'],
  [['shelf', -260, -180, [120, 40]], ['shelf', 260, -180, [120, 40]], ['balloons', -320, 100, [40, 40]], ['balloons', 320, 100, [40, 40]], ['table', 0, -20, [90, 50]], ['keeper', 130, -120, [30, 30]]]);
room('post', 'CLOUD POST', '#68d098', '#eefaf0', ['The orange posts outside will hand you a parcel. Carry it to the other one and you get stars.', 'We also deliver to the sewers. Nobody asks us to. We simply do.'],
  [['counter', 0, -150, [200, 60]], ['parcels', -310, -40, [70, 50]], ['parcels', 310, 40, [70, 50]], ['plant', 390, -200, [30, 30]], ['keeper', 0, -200]]);
room('home1', 'A PEARL HOUSE', '#78d8a0', '#eefff4', ['Come in, mind the floor, it is new. I polished it until I could see the engines.', 'When I was a small cloud there was a way behind the waterfall. I was not allowed to use it, so I used it often.'],
  [['bed', -270, -130, [110, 60]], ['table', 120, 20, [90, 50]], ['shelf', 260, -180, [120, 40]], ['plant', -390, 120, [30, 30]], ['keeper', 210, 60, [30, 30]]]);
room('home2', 'A TIDY POD', '#58a8e8', '#eef6ff', ['Shh. I am growing this crystal. It has been four years. It is nearly interesting.'],
  [['crystal', 0, -120, [60, 50]], ['bed', 270, -130, [110, 60]], ['table', -200, 40, [90, 50]], ['plant', 390, 120, [30, 30]], ['keeper', -110, -60, [30, 30]]]);
room('green', 'THE GLASS ARK', '#58c858', '#c8f0b0', ['One dome, one forest. If the sky ever runs out of trees, these will start it again.'],
  [['tree', -300, -140, [50, 40]], ['tree', -120, -180, [50, 40]], ['tree', 120, -180, [50, 40]], ['tree', 300, -140, [50, 40]], ['pond', 0, 0, [140, 80]], ['tree', -340, 100, [50, 40]], ['tree', 340, 100, [50, 40]], ['keeper', -220, 40, [30, 30]]]);
room('tower', 'THE TOP OF THE FIRST TOWER', '#2868c8', '#dceeff', ['From up here you can see the whole deck. The paths were never planned: people simply walked them.', 'Plaza, avenues, boulevard, harbour. Press M and they are all yours.'],
  [['telescope', -240, -130, [50, 40]], ['telescope', 240, -130, [50, 40]], ['globe', 0, -90, [80, 60]], ['plant', -390, 120, [30, 30]], ['plant', 390, 120, [30, 30]], ['keeper', 130, 40, [30, 30]]]);
room('engine', 'THE ENGINE WINDOW', '#105898', '#90c8e8', ['This fan has turned since before anyone here condensed. We polish the glass so it can see us.'],
  [['fan', 0, -110, [190, 110]], ['globe', -330, 60, [80, 60]], ['globe', 330, 60, [80, 60]], ['keeper', -230, -40, [30, 30]]]);
room('grotto', 'BEHIND THE WATERFALL', '#185878', '#58a8b8', ['You found it! I have been hiding here since a game of hide and seek. Did they give up?'],
  [['crystal', -290, -140, [60, 50]], ['crystal', 290, -140, [60, 50]], ['pond', 0, -80, [140, 80]], ['crystal', -330, 90, [60, 50]], ['crystal', 330, 90, [60, 50]], ['keeper', 210, 0, [30, 30]]]);
export const roomAt = (x, y) => ROOMS.find(r => Math.abs(x - r.x) <= ROOM_W + 60 && Math.abs(y - r.y) <= ROOM_H + 80) ?? null;

// ---- lay the city out: each thing asks for a place and gets the nearest one that is free ----
const taken = []; // [x0, y0, x1, y1] already spoken for
const hold = (x, y, hw, up, down) => taken.push([x - hw, y - up, x + hw, y + down]);
function free1(x, y, hw, up, down, road) {
  if (taken.some(([a, b, c, d]) => x - hw < c && x + hw > a && y - up < d && y + down > b)) return false;
  for (let i = 0, n = Math.max(2, Math.ceil(hw * 2 / 80)); i <= n; i++) for (let j = 0, m = Math.max(2, Math.ceil((up + down) / 80)); j <= m; j++) {
    const px = x - hw + hw * 2 * i / n, py = y - up + (up + down) * j / m;
    if (!onDeck(px, py) || !onDeck(px, py - 50) || (road && roadFar(px, py) < ROAD - 15) || POOLS.some(p => inOval(px, py, [p[0], p[1], p[2] + 40, p[3] + 40]))) return false;
  }
  return true;
}
/** The nearest free place to (x, y) (given from the city's middle), which is then taken. */
function find(x, y, hw, up, down, road = true) {
  for (let r = 0; r < 2200; r += 50) for (let k = 0, n = r ? Math.ceil(r / 25) : 1; k < n; k++) {
    const a = k / n * Math.PI * 2 + r, px = Math.round(rx(x) + Math.cos(a) * r), py = Math.round(ry(y) + Math.sin(a) * r);
    if (free1(px, py, hw, up, down, road)) { hold(px, py, hw, up, down); return [px - CITY.x, py - CITY.y]; }
  }
  return [x, y];
}
export const ARENA = [60, 140];
hold(rx(ARENA[0]), ry(ARENA[1]), 520, 360, 360);
hold(PORT.x, PORT.y, 260, 260, 200);
hold(FALL.x, FALL.y, 330, 440, 220);

// ---- the buildings. Shapes are in sketch units (four to one of the world's), seen from above ----
const WALL = 30;
const ROOFS = ['#20b8e0', '#38c868', '#3890f0', '#28c0b0', '#58d0a0', '#48a8f8', '#68d8f0'];
const block = (hw, d, roof, c, cut, more) => ({ hw, d, layers: [{ r: [[-hw, -d, hw, 0, cut]], lift: 0, h: WALL, roof, c, door: true }], ...more });
/** A shape made of two or three wings. */
const wings = (rects, roof, c, more) => ({ hw: Math.max(...rects.map(r => Math.max(-r[0], r[2]))), d: -Math.min(...rects.map(r => r[1])), layers: [{ r: rects, lift: 0, h: WALL, roof, c, door: true }], ...more });
const SHAPES = [
  c => block(34, 54, 'hip', c, 4),
  c => block(44, 46, 'hip', c, 0),
  c => block(32, 66, 'deck', c, 10),
  c => block(38, 66, 'oct', c, 22),
  c => block(36, 52, 'glass', c, 12),
  c => wings([[-42, -40, 42, 0, 4], [6, -74, 42, -30, 4]], 'hip', c),
  c => wings([[-44, -74, -8, 0, 4], [-20, -42, 44, 0, 4]], 'deck', c),
  c => wings([[-46, -58, 46, -22, 6], [-22, -74, 22, 0, 6]], 'hip', c),
  c => ({ hw: 40, d: 64, layers: [{ r: [[-40, -64, 40, 0, 12]], lift: 0, h: WALL, roof: 'deck', c, door: true }, { r: [[-22, -52, 22, -16, 10]], lift: WALL, h: 20, roof: 'oct', c }] }),
];
const K = 0.8; // everything a size down, so the town has room to breathe
const small = s => ({ ...s, hw: Math.round(s.hw * K), d: Math.round(s.d * K), layers: s.layers.map(l => ({ ...l, r: l.r.map(r => r.map(v => Math.round(v * K))) })) });
const house = (x, y, spec, key) => {
  const depth = (spec.d + spec.layers[0].h) * 4 - 50;
  const o = thing('bld', x, y, [spec.hw * 4 + 6, depth], { spec, key, n: THINGS.length });
  const r = ROOMS.find(q => q.key === key);
  if (r) { r.door = o; o.room = r.k; }
  return o;
};
const named = (x, y, full, key) => {
  const spec = small(full), tall = spec.tall ?? spec.d + WALL;
  const [px, py] = find(x, y, spec.hw * 4 + 25, tall * 4 + 10, 90);
  return house(px, py, spec, key);
};
const tier = (hw, y0, y1, lift, h, roof, c, door) => ({ r: [[-hw, y0, hw, y1, Math.round(hw * 0.55)]], lift, h, roof, c, door });
named(-180, -1180, { hw: 52, d: 92, tall: 130, layers: [tier(52, -92, 0, 0, 40, 'deck', '#20b8e0', true), tier(38, -82, -10, 40, 54, 'deck', '#48b0f0'), tier(27, -74, -18, 94, 46, 'deck', '#30c8d0'), tier(17, -63, -29, 140, 34, 'oct', '#48d890')] }, 'tower');
named(-1450, -520, block(40, 58, 'hip', '#28c0b0', 4, { mark: 'tea' }), 'tea');
named(-880, -440, block(42, 54, 'deck', '#3890f0', 14, { mark: 'toy' }), 'toy');
named(1420, 120, block(40, 60, 'oct', '#3890f0', 24, { mark: 'fish' }), 'fish');
named(860, 620, block(44, 50, 'hip', '#58d0a0', 0, { mark: 'post' }), 'post');
named(-520, -620, SHAPES[5]('#38c868'), 'home1');
named(720, -560, SHAPES[6]('#20b8e0'), 'home2');
named(-1420, 1000, { hw: 54, d: 76, fan: true, layers: [{ r: [[-54, -76, 54, 0, 8]], lift: 0, h: 36, roof: 'hip', c: '#20b8e0', door: true }] }, 'engine');
named(1620, 1080, { hw: 62, d: 90, trees: true, layers: [{ r: [[-62, -90, 62, 0, 30]], lift: 0, h: 26, roof: 'glass', c: '#a8ecf8', door: true }] }, 'green');

// ---- things to do: each a spot where you press E ----
export const STOPS = [], SPOTS = [], MARKS = [];
export const NAMES = {
  bounce: 'BOUNCE PAD', race: 'RING RACE', fish: 'SKY FISHING', pop: 'BUBBLE GARDEN', parcel: 'CLOUD POST', simon: 'CHIME PADS',
  wheel: 'BUBBLE WHEEL', garden: 'FLOWER BEDS', rush: 'LIGHT FLOOR', scope: 'FAR GLASS', feed: 'KOI POOL', stage: 'CLOUD CHOIR', tube: 'TUBE STOP',
};
const spot = (kind, x, y, more = {}) => { const s = { id: SPOTS.length, kind, x: rx(x), y: ry(y), ...more }; SPOTS.push(s); return s; };
for (const [name, tx, ty] of [['HARBOUR', 420, 1480], ['WEST', -1950, 520], ['EAST', 2000, 120], ['NORTH', -780, -1560]]) {
  const [x, y] = find(tx, ty, 190, 250, 80);
  thing('station', x, y - 170, [150, 90], { stop: STOPS.length });
  STOPS.push(spot('tube', x, y, { stop: STOPS.length, name: `${name} STOP` }));
}
fixed: {
  { const [x, y] = find(1850, -900, 210, 390, 70); thing('wheel', x, y - 30, [170, 340]); spot('wheel', x, y + 30, { hub: at(x, y - 150) }); }
  { const [x, y] = find(-1500, -640, 330, 200, 160); const s = spot('garden', x, y); s.beds = [[-230, -110], [0, -150], [230, -90], [-130, 90], [120, 100]].map(([a, b]) => at(x + a, y + b)); }
  { const [x, y] = find(-520, 1020, 240, 180, 260); const s = spot('simon', x, y - 120); s.pads = [[-125, 0], [125, 0], [-125, 190], [125, 190]].map(([a, b]) => at(x + a, y - 40 + b)); }
  { const [x, y] = find(620, 800, 300, 190, 240); const s = spot('rush', x, y - 150); s.tiles = Array.from({ length: 16 }, (_, n) => at(x - 195 + (n % 4) * 130, y - 60 + Math.floor(n / 4) * 90)); }
  { const [x, y] = find(1900, -340, 230, 260, 220); thing('stage', x, y - 60, [180, 80]); spot('stage', x, y + 110); }
  { const [x, y] = find(-2000, 900, 90, 110, 110); thing('telescope', x, y - 40, [40, 30]); spot('scope', x, y + 50); }
  for (const [tx, ty] of [[-1250, 1420], [860, -1380]]) { const [x, y] = find(tx, ty, 120, 160, 140); thing('post', x, y - 30, [90, 60]); spot('parcel', x, y + 70); }
  spot('fish', 1250, 1640, { hole: [rx(1250), ry(1400), 270, 150] }); hold(rx(1250), ry(1640), 150, 90, 90);
  spot('feed', 1960, 930, { pool: [rx(1960), ry(660), 250, 200] }); hold(rx(1960), ry(930), 150, 90, 90);
}
const bounces = [[-380, -340], [520, -330], [-1980, 100]].map(([tx, ty]) => find(tx, ty, 90, 90, 90, false));
for (const [x, y] of bounces) spot('bounce', x, y);
{ const s = spot('race', ...find(1300, -460, 100, 100, 100, false));
  s.rings = [[1420, -620], [1900, -640], [2080, -120], [1750, 80], [1350, -180], [860, -600]].map(p => at(...find(p[0], p[1], 70, 60, 40, false))); }
{ const s = spot('pop', ...find(-700, 420, 90, 90, 90, false)); s.at = Array.from({ length: 40 }, (_, n) => at(Math.round(-1650 + lot(n, 1) * 1500), Math.round(120 + lot(n, 2) * 900))); }
const beside = (key, x, y) => { const d = ROOMS.find(r => r.key === key).door; return [d.x - CITY.x + x, d.y - CITY.y + y]; };
for (const [key, name, text, tx, ty] of [
  ['first', 'THE FIRST TOWER', 'The first thing ever built up here. Everything else was bolted on round it, one plate at a time.', ...beside('tower', 170, 100)],
  ['cathedral', 'THE ENGINE WINDOW', 'Under the glass turns the biggest fan of all, older than anyone in the city.', ...beside('engine', 170, 100)],
  ['ark', 'THE GLASS ARK', 'One dome, one forest. If the sky ever ran out of trees, these would start it again.', ...beside('green', 190, 100)],
  ['mother', 'THE MOTHER POOL', 'All the water in the city is filled from here. The koi believe they own it.', -1580, -960],
  ['arch', 'THE GLASS LOOKOUT', 'A floor of glass over nothing at all. On a clear day the whole gas giant turns slowly beneath your feet.', -880, 900],
]) {
  const [x, y] = key === 'arch' ? find(tx, ty, 270, 200, 200, false) : find(tx, ty, 80, 60, 60, false);
  MARKS.push({ id: MARKS.length, key, name, text, x: rx(x), y: ry(y), cx: rx(x), cy: ry(y) });
}
export const BOUNCE = new Map(SPOTS.filter(s => s.kind === 'bounce').map((s, n) => [s.id, [{ x: rx(-1220), y: ry(-290) }, { x: rx(1180), y: ry(340) }, { x: rx(-230), y: ry(-880) }][n]]));
/** Where the ladders down to the works come up, in the order the works count them. */
export const LADDERS = [[[PORT.x - CITY.x - 420, PORT.y - CITY.y - 100], 2], [[-1100, -1180], 0], [[1700, 420], 1], [[-1900, 320], 3], [[880, 1500], 2], [[-960, 1520], 2]]
  .map(([[tx, ty], k]) => { const [x, y] = find(tx, ty, 130, 120, 100, false); return [rx(x), ry(y), k]; });
thing('fountain', ARENA[0], ARENA[1], [60, 40]); // in the middle of the main square
for (const [x, y] of [[-2120, -560], [2150, -560], [400, 1720]]) { const [px, py] = find(x, y, 80, 120, 60); thing('turbine', px, py, [30, 30]); }
thing('falls', -2150, -150, [150, 50]);

// then the rest of the town, wherever there is room beside a street
for (let n = 0, built = 0; n < 12000 && built < 20; n++) { // the big ones first, then little houses in the corners
  const tiny = n < 4000 ? 1 : n < 8000 ? 0.82 : 0.68;
  const x = Math.round((lot(n, 1, 5) * 2 - 1) * 2150), y = Math.round((lot(n, 2, 5) * 2 - 1) * 1650);
  let spec = small(SHAPES[Math.floor(lot(n, 3, 5) * SHAPES.length)](ROOFS[Math.floor(lot(n, 4, 5) * ROOFS.length)]));
  if (tiny < 1) spec = { ...spec, hw: Math.round(spec.hw * tiny), d: Math.round(spec.d * tiny), layers: spec.layers.map(l => ({ ...l, r: l.r.map(r => r.map(v => Math.round(v * tiny))) })) };
  const hw = spec.hw * 4 + 10, up = (spec.d + WALL) * 4 - 20;
  if (!free1(rx(x), ry(y), hw, up, 65, true)) continue;
  hold(rx(x), ry(y), hw, up, 65);
  house(x, y, spec);
  built++;
}

// ---- pearls: thirty of them, mostly behind a building ----
export const PEARLS = THINGS.filter(o => o.kind === 'bld').filter((o, n) => n % 3 !== 2).slice(0, 18).map(o => [o.x, o.y - o.solid[1] - 50]);
for (const p of [[-2180, -380], [2230, 330], [-2000, -1300], [-880, -1650], [1100, -1620], [2000, 1150], [-1900, 1500], [-350, 1650], [750, 1700], [-2250, 650]]) PEARLS.push(at(...p));
for (const [k, x, y] of [[9, 0, -210], [6, -330, -200], [7, 330, -200]]) PEARLS.push([ROOMS[k].x + x, ROOMS[k].y + y]); // and three indoors

// ---- trees and lamps, wherever they fit ----
const busy = [...SPOTS.flatMap(s => [[s.x, s.y, 150], ...[...(s.rings ?? []), ...(s.beds ?? []), ...(s.tiles ?? []), ...(s.pads ?? [])].map(([x, y]) => [x, y, 110])]),
  ...MARKS.map(m => [m.x, m.y, 140]), ...PEARLS.map(([x, y]) => [x, y, 80]), ...LADDERS.map(([x, y]) => [x, y, 130])];
const RING = MARKS.find(m => m.key === 'arch');
for (let v = 0; v < 30; v++) for (let u = 0; u < 38; u++) {
  const x = Math.round(-2350 + u * 127 + (lot(u, v, 1) - 0.5) * 120), y = Math.round(-1850 + v * 127 + (lot(u, v, 2) - 0.5) * 120), k = lot(u, v, 4);
  if (lot(u, v, 3) > 0.6 || Math.hypot(rx(x) - RING.x, ry(y) - RING.y) < 280) continue;
  const lamp = roadFar(rx(x), ry(y)) < ROAD + 110 && k < 0.5;
  if (!free1(rx(x), ry(y), 36, 50, 20, true) || busy.some(([a, b, d]) => Math.hypot(rx(x) - a, ry(y) - b) < d)) continue;
  hold(rx(x), ry(y), 55, 80, 30);
  if (lamp) thing('lamp', x, y, [22, 22]);
  else if (k < 0.75) thing('tree', x, y, [26, 24], { v: Math.floor(lot(u, v, 7) * 3), r: 13 + Math.floor(lot(u, v, 8) * 7) });
  else if (k < 0.87) thing('bush', x, y, [46, 30], { v: Math.floor(lot(u, v, 6) * 3) });
  else thing(k < 0.94 ? 'bench' : 'planter', x, y, [56, 30], { v: (u + v) % 3 });
}

const buckets = new Map();
for (const o of THINGS) for (let u = Math.floor((o.x - o.solid[0]) / GRID); u <= Math.floor((o.x + o.solid[0]) / GRID); u++)
  for (let v = Math.floor((o.y - o.solid[1]) / GRID); v <= Math.floor((o.y + 14) / GRID); v++) {
    const k = u * 4096 + v;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  }
const bumps = (list, x, y) => list?.some(o => Math.abs(x - o.x) < o.solid[0] && y > o.y - o.solid[1] && y < o.y + 14);

/** May somebody walk here? */
export function open(x, y) {
  const r = y > CITY.y + 5000 && y < SKYLINE ? roomAt(x, y) : null;
  if (r) return Math.abs(x - r.x) < ROOM_W - 30 && y > r.y - ROOM_H + 70 && y < r.y + ROOM_H - 20 && !bumps(r.things.filter(o => o.solid[0]), x, y);
  if (!onDeck(x, y) || !onDeck(x, y + 40) || !onDeck(x, y - 40) || !onDeck(x - 40, y) || !onDeck(x + 40, y)) return false;
  if (wet(x, y)) return false;
  return !bumps(buckets.get(Math.floor(x / GRID) * 4096 + Math.floor(y / GRID)), x, y);
}
/** On the deck, or indoors. */
export const inCity = (x, y) => onDeck(x, y) || !!roomAt(x, y);
const free = ([x, y]) => {
  for (let r = 0; r < 500; r += 30) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r); if (open(px, py)) return [px, py]; }
  return [x, y];
};
PEARLS.forEach((p, n) => { PEARLS[n] = free(p); });
for (const s of SPOTS) if (s.kind === 'pop') s.at = s.at.filter(([x, y]) => open(x, y)).slice(0, 14);
const doorOf = o => ({ x: o.x, y: o.y + 50 });
const exitOf = r => ({ x: r.x, y: r.y + ROOM_H - 60 });

// ---- the cloud people ----
const clearLine = (a, b) => { for (let i = 0; i <= 24; i++) if (!open(a.x + (b.x - a.x) * i / 24, a.y + (b.y - a.y) * i / 24)) return false; return true; };
export const WALKERS = [];
for (let n = 0; n < 900 && WALKERS.length < 36; n++) {
  const a = { x: Math.round(rx((lot(n, 1) * 2 - 1) * 2100)), y: Math.round(ry((lot(n, 2) * 2 - 1) * 1650)) };
  const ang = lot(n, 3) * Math.PI * 2, len = 220 + lot(n, 4) * 420, b = { x: Math.round(a.x + Math.cos(ang) * len), y: Math.round(a.y + Math.sin(ang) * len * 0.6) };
  if (clearLine(a, b)) WALKERS.push({ a, b, n: WALKERS.length, period: 500 + Math.floor(lot(n, 8) * 500) });
}
/** Where a cloud person is: to and fro along their own short way, pausing at the ends. */
export function walkerAt(k, tick) {
  const w = WALKERS[k], t = ((tick + k * 137) % (w.period * 2)) / w.period, u = Math.max(0, Math.min(1, (t > 1 ? 2 - t : t) * 1.3 - 0.15));
  return { x: w.a.x + (w.b.x - w.a.x) * u, y: w.a.y + (w.b.y - w.a.y) * u };
}
const SAYINGS = [
  'We do not walk, exactly. We drift with intent.',
  'There are thirty pearls about. Look behind things. Behind big things especially.',
  'Every door here opens. It is considered rude to have one that does not.',
  'The waterfall on the west edge sounds hollow. I have said nothing.',
  'The streets are quicker than the grass. Why walk when the floor will help?',
  'The tube goes from stop to stop. Press M if you are lost.',
  'Somewhere in the lagoon swims a golden sky ray. I have only heard.',
  'The bounce pads are perfectly safe. For us. We weigh very little.',
  'Have you seen the five great sights? Most of us have only seen three.',
  'The post is always short of hands. You have two! Marvellous.',
  'Ride the big wheel. From the top you can see the edge of the deck.',
  'I came up in the bubble car three hundred years ago. It is still very good.',
];
export const FISH = ['PUFF MINNOW', 'BLUE SKIPPER', 'GLASS EEL', 'MINT GUPPY', 'RAIN CARP', 'HALO JELLY', 'PALE DRIFTER', 'THUNDER PIKE', 'PEARL SEAHORSE', 'MOON SUNFISH', 'MINT TROUT', 'GOLDEN SKY RAY'];

// ---- stars: what you get for doing things ----
export const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
export function grow(ws) { ws.stars ??= 0; ws.done ??= {}; ws.fish ??= []; ws.stops ??= []; ws.sights ??= []; ws.beds ??= {}; ws.sent ??= 0; ws.best ??= {}; ws.pearls ??= []; }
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
export const BUBBLE_EVERY = 60, BUBBLE_LIFE = 100;
export function rideBubble(t) {
  const n = Math.floor((t - 40) / BUBBLE_EVERY);
  if (n < 0 || t > RIDE - 60) return null;
  const u = (t - 40 - n * BUBBLE_EVERY) / BUBBLE_LIFE;
  if (u > 1) return null;
  const side = n % 2 ? 1 : -1;
  return { n, x: side * (440 - 880 * u), y: Math.round(-90 + Math.sin(u * 7 + n) * 50 + (lot(n, 5) - 0.5) * 220), near: Math.abs(u - 0.5) < 0.22 };
}
const RIDE_TALK = [
  [140, 'THE ISLES ARE FALLING AWAY. POP THE BUBBLES AS THEY PASS (E).'], [420, 'BELOW YOU: THE GAS GIANT, TURNING.'], [700, 'A SKY WHALE! IT DOES NOT NOTICE YOU.'],
  [1050, 'HALFWAY. THE AIR IS GETTING BLUER.'], [1450, 'YOU CAN HEAR THE CITY ENGINES FROM HERE.'], [1820, 'LOOK UP: THAT IS NOT A CLOUD.'],
];

/** What E would do just now. */
export function reach(state, player) {
  if (player.ride) { const b = rideBubble(player.ride.t); return b?.near && !player.ride.popped?.includes(b.n) ? { kind: 'bubble', n: b.n, x: player.x + b.x, y: player.y + b.y - (player.lift ?? 0) } : null; }
  if (player.hop || player.peek || player.sky || player.layer || player.launch) return null;
  if (player.y > SKYLINE) return Math.hypot(player.x - DOCK.x, player.y - DOCK.y) < 190 ? { kind: 'ride', x: DOCK.x, y: DOCK.y - 40 } : null;
  const room = player.y > CITY.y + 5000 ? roomAt(player.x, player.y) : null;
  if (room) {
    const e = exitOf(room), k = room.things.find(o => o.kind === 'keeper');
    if (Math.hypot(player.x - e.x, player.y - e.y) < 110) return { kind: 'leave', r: room.k, x: e.x, y: e.y - 40 };
    if (k && Math.hypot(player.x - k.x, player.y - k.y) < 170) return { kind: 'keeper', r: room.k, x: k.x, y: k.y - 80 };
    return null;
  }
  if (Math.hypot(player.x - PORT.x, player.y - PORT.y) < 170) return { kind: 'ride', down: true, x: PORT.x, y: PORT.y - 40 };
  const g = player.game;
  if (g?.id !== undefined && g.kind === 'fish') return { kind: 'reel', x: SPOTS[g.id].x, y: SPOTS[g.id].y - 200 };
  for (const r of ROOMS) {
    const d = r.door ? doorOf(r.door) : { x: FALL.x, y: FALL.y + 50 };
    if (Math.hypot(player.x - d.x, player.y - d.y) < 80) return { kind: 'enter', r: r.k, x: d.x, y: d.y - 60 };
  }
  if (!g) for (const s of SPOTS) {
    if (s.kind === 'garden') { const n = s.beds.findIndex(([x, y]) => Math.hypot(player.x - x, player.y - y) < 120); if (n >= 0) return { kind: 'water', s, n, x: s.beds[n][0], y: s.beds[n][1] - 60 }; }
    else if (Math.hypot(player.x - s.x, player.y - s.y) < 150) return { kind: 'do', s, x: s.x, y: s.y - 60 };
  }
  const m = MARKS.find(m => Math.hypot(player.x - m.x, player.y - m.y) < 170);
  if (m) return { kind: 'sight', m, x: m.x, y: m.y - 60 };
  for (const w of WALKERS) {
    const f = walkerAt(w.n, state.tick);
    if (Math.hypot(player.x - f.x, player.y - f.y) < 110) return { kind: 'chat', k: w.n, x: f.x, y: f.y - 60 };
  }
  return null;
}

/** A cloud person's directions to the nearest hatch down to the sewers. */
function lead(player) {
  const [x, y] = LADDERS.map(q => [q[0], q[1]]).sort((a, b) => Math.hypot(a[0] - player.x, a[1] - player.y) - Math.hypot(b[0] - player.x, b[1] - player.y))[0];
  const dx = x - player.x, dy = y - player.y, d = Math.hypot(dx, dy);
  if (d < 220) return 'THE SEWERS? YOU ARE ALMOST STANDING ON THE WAY DOWN. LOOK FOR THE ROUND METAL HATCH IN THE FLOOR AND PRESS E.';
  const dir = ['EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST', 'NORTH', 'NORTH-EAST'][Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8];
  return `THE SEWERS? THERE IS A HATCH DOWN TO THEM ABOUT ${Math.round(d / 100) * 100} STEPS TO THE ${dir}. IT IS A ROUND METAL DOOR IN THE STREET. PRESS E ON IT.`;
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
  } else if (t.kind === 'enter') {
    const r = ROOMS[t.r], e = exitOf(r);
    player.x = e.x; player.y = e.y - 50;
    say(player, r.name);
  } else if (t.kind === 'leave') {
    const r = ROOMS[t.r], d = r.door ? doorOf(r.door) : { x: FALL.x, y: FALL.y + 50 };
    player.x = d.x; player.y = d.y + 20;
  } else if (t.kind === 'keeper') {
    const lines = ROOMS[t.r].lines;
    tell(player, lines[(player.heard = (player.heard ?? 0) + 1) % lines.length]);
  } else if (t.kind === 'chat') {
    const w = ws.works;
    if (w?.v === 4 && w.step === 0 && !w.found) tell(player, lead(player)); // (until you have found the sewers, they will lead you there)
    else tell(player, SAYINGS[t.k % SAYINGS.length]);
  }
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
    player.hop = { kind: 'wheel', t: 0, n: 900, x0: s.x, y0: s.y, x1: s.x, y1: s.y, hx: s.hub[0], hy: s.hub[1] };
    say(player, 'UP YOU GO');
    if (!ws.done[s.id]) { ws.done[s.id] = true; star(ws, player, 1, 'THE BUBBLE WHEEL'); }
  } else if (s.kind === 'scope') {
    const others = [...MARKS.map(m => [m.cx, m.cy, m.name]), ...STOPS.map(p => [p.x, p.y, p.name])].filter(([x, y]) => Math.hypot(x - s.x, y - s.y) > 1500);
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
      const far = posts.filter(q => Math.hypot(q.x - s.x, q.y - s.y) > 2000), to = far[Math.floor(lot(state.tick, s.id) * far.length)];
      player.post = { to: to.id };
      say(player, 'A PARCEL FOR A FAR POST. IT IS MARKED ON YOUR MAP (M).');
    }
  }
}

/** The games under way, a frame at a time. */
export function play(state, ws, player) {
  if (player.fed && state.tick - player.fed.at > 500) delete player.fed;
  grow(ws);
  for (let n = 0; n < PEARLS.length; n++) if (!ws.pearls.includes(n) && Math.hypot(player.x - PEARLS[n][0], player.y - PEARLS[n][1]) < 70) { // walked into a pearl
    ws.pearls.push(n);
    star(ws, player, 1, ws.pearls.length === PEARLS.length ? 'THE LAST PEARL! EVERY ONE OF THEM' : `A PEARL!  ${ws.pearls.length} OF ${PEARLS.length}`);
  }
  const g = player.game;
  if (!g) return;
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
      player.x = h.x0 + Math.sin(a) * 180; player.y = h.y0 - (1 - Math.cos(a)) * 180; player.lift = Math.round(Math.min(1, Math.min(u, 1 - u) * 8) * 60);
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
