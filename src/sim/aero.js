// The sky city over Stormloom: a floating glass town five screens wide, a three minute ride up a cable from the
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
export const RIDE = 9000;                                   // frames from one to the other: three minutes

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
  [...at(0, 130), 190, 110], [...at(2150, 720), 160, 190], [...at(1420, 1450), 360, 170], [...at(-1900, -1150), 210, 140], [...at(-1500, 1450), 320, 150],
];
export const FALL = { x: rx(-2170), y: ry(-180) }; // a little waterfall with something behind it

// ---- the streets: a main square where the two avenues cross, a square to each side of it, one at the top and one by the harbour ----
export const CENTRES = [ // [x, y, half width, half height] of each paved square
  [0, 150, 480, 330], [-1050, 160, 330, 250], [1050, 160, 330, 250], [0, -850, 360, 210], [0, 900, 360, 210], [0, 1570, 420, 230],
].map(([x, y, a, b]) => [rx(x), ry(y), a, b]);
const line = (...p) => p.map(q => at(...q));
/** An eight-cornered ring round a square. */
const ring = (x, y, a, b) => line([x - a, y - b * 0.45], [x - a * 0.55, y - b], [x + a * 0.55, y - b], [x + a, y - b * 0.45], [x + a, y + b * 0.45], [x + a * 0.55, y + b], [x - a * 0.55, y + b], [x - a, y + b * 0.45], [x - a, y - b * 0.45]);
export const ROADS = [
  ring(0, 150, 420, 300),                                                                    // round the fountain
  line([-1900, -600], [-1650, -850], [1650, -850], [1900, -600], [1900, 650], [1650, 900], [-1650, 900], [-1900, 650], [-1900, -600]), // the outer street
  line([-1050, -850], [-1050, 900]), line([1050, -850], [1050, 900]),                        // the two side streets
  line([-1900, 160], [-420, 160]), line([420, 160], [1900, 160]),                            // the cross avenue
  line([0, -150], [0, -880]), line([0, 450], [0, 1600]),                                     // the grand avenue
];
const toLine = (x, y, [[ax, ay], [bx, by]]) => {
  const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - ax - vx * t, y - ay - vy * t);
};
const GRID = 400;
const near = new Map(); // which stretches pass near each square
for (const l of ROADS) for (let i = 1; i < l.length; i++) {
  const [ax, ay] = l[i - 1], [bx, by] = l[i];
  for (let u = Math.floor((Math.min(ax, bx) - 200) / GRID); u <= Math.floor((Math.max(ax, bx) + 200) / GRID); u++)
    for (let v = Math.floor((Math.min(ay, by) - 200) / GRID); v <= Math.floor((Math.max(ay, by) + 200) / GRID); v++) {
      const k = u * 4096 + v;
      if (!near.has(k)) near.set(k, []);
      near.get(k).push([l[i - 1], l[i]]);
    }
}
export const roadFar = (x, y) => { let d = 999; for (const s of near.get(Math.floor(x / GRID) * 4096 + Math.floor(y / GRID)) ?? []) d = Math.min(d, toLine(x, y, s)); return d; };
export const ROAD = 80;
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
room('toy', 'PUFF AND SPIN', '#f878b0', '#ffe8f4', ['Kites, tops, pinwheels! Nothing here does anything useful, and that is the guarantee.', 'My blue kite blew over the boulevard. If you see pearls up there, they are not mine.'],
  [['shelf', -260, -180, [120, 40]], ['shelf', 260, -180, [120, 40]], ['balloons', -320, 100, [40, 40]], ['balloons', 320, 100, [40, 40]], ['table', 0, -20, [90, 50]], ['keeper', 130, -120, [30, 30]]]);
room('post', 'CLOUD POST', '#ff9840', '#fff0d8', ['The orange posts outside will hand you a parcel. Carry it to the other one and you get stars.', 'We also deliver to the sewers. Nobody asks us to. We simply do.'],
  [['counter', 0, -150, [200, 60]], ['parcels', -310, -40, [70, 50]], ['parcels', 310, 40, [70, 50]], ['plant', 390, -200, [30, 30]], ['keeper', 0, -200]]);
room('home1', 'A PEARL HOUSE', '#78d8a0', '#eefff4', ['Come in, mind the floor, it is new. I polished it until I could see the engines.', 'When I was a small cloud there was a way behind the waterfall. I was not allowed to use it, so I used it often.'],
  [['bed', -270, -130, [110, 60]], ['table', 120, 20, [90, 50]], ['shelf', 260, -180, [120, 40]], ['plant', -390, 120, [30, 30]], ['keeper', 210, 60, [30, 30]]]);
room('home2', 'A TIDY POD', '#a890f8', '#f2eeff', ['Shh. I am growing this crystal. It has been four years. It is nearly interesting.'],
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

// ---- lay the city out ----
/** A building with a door in its foot: walk up and press E. `w` is half its width on the ground. */
const house = (x, y, style, w, key) => {
  const o = thing('bld', x, y, [w, 90], { style, key, w });
  const r = ROOMS.find(q => q.key === key);
  if (r) { r.door = o; o.room = r.k; }
  return o;
};
// along the top: a row of homes and glass offices either side of the First Tower
house(0, -970, 'first', 210, 'tower');
house(-1330, -970, 'gable0', 140, 'home1'); house(-920, -970, 'glass0', 140); house(-520, -970, 'mansard0', 160);
house(520, -970, 'shed1', 140, 'home2'); house(920, -970, 'glass1', 130); house(1330, -970, 'gable1', 145);
// the middle of town
house(-1470, -430, 'step0', 180); house(-600, -430, 'mansard1', 145); house(600, -430, 'shed0', 145); house(1470, -430, 'step1', 180);
// shops round the two side squares
house(-1440, 60, 'tea', 170, 'tea'); house(-680, 60, 'toy', 170, 'toy'); house(680, 60, 'fish', 170, 'fish'); house(1440, 60, 'post', 170, 'post');
// the great houses and their neighbours, facing the south side of the avenue
house(-1470, 790, 'engine', 210, 'engine'); house(-760, 790, 'shed1', 140); house(760, 790, 'gable0', 140); house(1470, 790, 'ark', 260, 'green');
// and the harbour front
house(-1300, 1330, 'mansard0', 160); house(-700, 1330, 'gable1', 145); house(700, 1330, 'shed0', 145);

thing('turbine', 2130, -620, [30, 30]); thing('turbine', 2000, -1250, [30, 30]); thing('turbine', -2150, -650, [30, 30]);
thing('arch', 0, -1540, [0, 0]); thing('pillar', -360, -1540, [50, 40]); thing('pillar', 360, -1540, [50, 40]);
thing('stage', 2160, -520, [180, 80]);
thing('fountain', 0, 130, [60, 40]);
thing('falls', -2170, -230, [150, 50]);

// ---- things to do: each a spot where you press E ----
export const STOPS = [], SPOTS = [], MARKS = [];
export const NAMES = {
  bounce: 'BOUNCE PAD', race: 'RING RACE', fish: 'SKY FISHING', pop: 'BUBBLE GARDEN', parcel: 'CLOUD POST', simon: 'CHIME PADS',
  wheel: 'BUBBLE WHEEL', garden: 'FLOWER BEDS', rush: 'LIGHT FLOOR', scope: 'FAR GLASS', feed: 'KOI POOL', stage: 'CLOUD CHOIR', tube: 'TUBE STOP',
};
const spot = (kind, x, y, more = {}) => { const s = { id: SPOTS.length, kind, x: rx(x), y: ry(y), ...more }; SPOTS.push(s); return s; };
for (const [name, x, y] of [['HARBOUR', 420, 1600], ['WEST', -2130, 420], ['EAST', 2130, 260], ['NORTH', -800, -1480]]) {
  thing('station', x, y - 170, [160, 60], { stop: STOPS.length });
  STOPS.push(spot('tube', x, y, { stop: STOPS.length, name: `${name} STOP` }));
}
spot('bounce', -260, -560); spot('bounce', 260, -560); spot('bounce', -2120, 120);
{ const s = spot('race', 1330, -670); s.rings = [[1700, -700], [2080, -350], [2100, 0], [1760, -150], [1260, -650], [860, -640]].map(p => at(...p)); }
{ const s = spot('pop', -200, 1420); s.at = Array.from({ length: 40 }, (_, n) => at(Math.round(-1100 + lot(n, 1) * 2200), Math.round(960 + lot(n, 2) * 760))); }
spot('fish', 1420, 1680, { hole: [rx(1420), ry(1450), 300, 150] });
spot('feed', 2120, 990, { pool: [rx(2150), ry(720), 160, 190] });
{ const s = spot('garden', -880, -600); s.beds = [[-1220, -690], [-1220, -540], [-880, -690], [-860, -540], [-1200, -390]].map(p => at(...p)); }
{ const s = spot('simon', -340, 500); s.pads = [[-480, 560], [-230, 560], [-480, 750], [-230, 750]].map(p => at(...p)); }
{ const s = spot('rush', 420, 440); s.tiles = Array.from({ length: 16 }, (_, n) => at(170 + (n % 4) * 130, 530 + Math.floor(n / 4) * 100)); }
thing('wheel', 1680, -1150, [240, 70]); spot('wheel', 1680, -990, { hub: at(1680, -1630) });
thing('telescope', -2130, 720, [40, 30]); spot('scope', -2130, 810);
spot('stage', 2160, -350);
thing('post', -1900, 1100, [90, 60]); spot('parcel', -1900, 1200);
thing('post', 760, -1600, [90, 60]); spot('parcel', 760, -1500);

for (const [key, name, text, x, y] of [
  ['first', 'THE FIRST TOWER', 'The first thing ever built up here. Everything else was bolted on round it, one plate at a time.', 240, -850],
  ['cathedral', 'THE ENGINE WINDOW', 'Behind the glass turns the biggest fan of all, older than anyone in the city.', -1470, 900],
  ['ark', 'THE GLASS ARK', 'One dome, one forest. If the sky ever ran out of trees, these would start it again.', 1470, 900],
  ['mother', 'THE MOTHER POOL', 'All the water in the city is filled from here. The koi believe they own it.', -1900, -950],
  ['arch', 'THE RAINBOW ARCH', 'Built to prove that a rainbow could be had on a dry day.', -360, -1430],
]) MARKS.push({ id: MARKS.length, key, name, text, x: rx(x), y: ry(y), cx: rx(x), cy: ry(y) });

export const BOUNCE = new Map(SPOTS.filter(s => s.kind === 'bounce').map((s, n) => [s.id, [{ x: rx(-1300), y: ry(300) }, { x: rx(1300), y: ry(300) }, { x: rx(-280), y: ry(-1400) }][n]]));

// ---- pearls: thirty of them, mostly behind a building ----
export const PEARLS = [
  [-1330, -1120], [-920, -1120], [-520, -1120], [520, -1120], [920, -1120], [1330, -1120], [0, -1150], [-1470, -570], [-600, -570], [600, -570],
  [1470, -570], [-1440, -80], [-680, -80], [680, -80], [1440, -80], [-1470, 640], [-760, 640], [760, 640], [1470, 640], [-1300, 1180],
  [-700, 1180], [700, 1180], [-2180, -420], [2230, 420], [-2150, -900], [-900, -1650], [1100, -1600],
].map(p => at(...p));
for (const [k, x, y] of [[9, 0, -210], [6, -330, -200], [7, 330, -200]]) PEARLS.push([ROOMS[k].x + x, ROOMS[k].y + y]); // and three indoors

// ---- the green: rows of trees and lamps down the streets, benches in the squares, and a few trees behind ----
const busy = [...SPOTS.flatMap(s => [[s.x, s.y, 170], ...[...(s.rings ?? []), ...(s.beds ?? []), ...(s.tiles ?? []), ...(s.pads ?? [])].map(([x, y]) => [x, y, 120])]),
  ...MARKS.map(m => [m.x, m.y, 170]), ...PEARLS.map(([x, y]) => [x, y, 80]), [PORT.x, PORT.y, 320], [FALL.x, FALL.y + 90, 190]];
const clearFor = (x, y, r) => [[0, 0], [r + 40, 0], [-r - 40, 0], [0, r + 40], [0, -r - 40]].every(([a, b]) => onDeck(x + a, y + b))
  && roadFar(x, y) > ROAD + r && !POOLS.some(p => inOval(x, y, [p[0], p[1], p[2] + r + 30, p[3] + r + 30]))
  && !busy.some(([a, b, d]) => Math.hypot(x - a, y - b) < d)
  && !THINGS.some(o => Math.abs(x - o.x) < o.solid[0] + r + 30 && y > o.y - o.solid[1] - r - 30 && y < o.y + 120);
const plant = (kind, x, y, solid, more) => { if (clearFor(rx(x), ry(y), 28)) thing(kind, x, y, solid, more); };
const tree = (x, y, v) => plant('tree', x, y, [26, 24], { v, r: 14 });
for (let y = 520, n = 0; y < 1100; y += 180, n++) for (const x of [-150, 150]) n % 2 ? plant('lamp', x, y, [22, 22]) : tree(x, y, 0);
for (let x = 560, n = 0; x < 1800; x += 200, n++) for (const s of [-1, 1]) n % 2 ? plant('lamp', s * x, 300, [22, 22]) : tree(s * x, 300, 1);
for (const [cx, cy, a, b] of [[0, 150, 560, 420], [-1050, 160, 230, 180], [1050, 160, 230, 180], [0, -850, 300, 150], [0, 900, 300, 150]])
  for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8 * Math.PI * 2; plant(k % 2 ? 'bench' : 'planter', Math.round(cx + Math.cos(t) * a), Math.round(cy + Math.sin(t) * b), [56, 30], { v: k % 3 }); }
for (let x = -1900, n = 0; x <= 1900; x += 230, n++) { tree(x + (n % 3) * 20, -1330 - (n % 2) * 90, 2); tree(x, 1130 + (n % 2) * 70, 0); }
for (let v = 0; v < 15; v++) for (let u = 0; u < 19; u++) {
  const x = Math.round(-2300 + u * 256 + (lot(u, v, 1) - 0.5) * 130), y = Math.round(-1800 + v * 258 + (lot(u, v, 2) - 0.5) * 130);
  if (lot(u, v, 3) > 0.45 || !clearFor(rx(x), ry(y), 40) || Math.hypot(x / 620, (y - 150) / 460) < 1) continue;
  if (lot(u, v, 4) < 0.65) tree(x, y, Math.floor(lot(u, v, 7) * 3));
  else thing('bush', x, y, [46, 30], { v: Math.floor(lot(u, v, 6) * 3) });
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
export const FISH = ['PUFF MINNOW', 'BLUE SKIPPER', 'GLASS EEL', 'MINT GUPPY', 'RAIN CARP', 'HALO JELLY', 'PINK DRIFTER', 'THUNDER PIKE', 'PEARL SEAHORSE', 'MOON SUNFISH', 'RAINBOW TROUT', 'GOLDEN SKY RAY'];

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
  } else if (t.kind === 'chat') tell(player, SAYINGS[t.k % SAYINGS.length]);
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
