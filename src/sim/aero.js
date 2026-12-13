// The sky city over Stormloom: one man-made deck riding on its engine, reached by a bubble car on a cable from the
// landing isles. Where everything stands, and what you can do there. No drawing, no input.

export const CITY = { x: 16000, y: 3800 };
/** Anything north of this is the city's sky: the islands all lie south of it. */
export const SKYLINE = 7000;
export const DOCK = { x: 21000, y: 16150 }; // the foot of the cable, on the landing isle
export const PORT = { x: 16000, y: 5450 };  // its head, on the city's south edge
export const RIDE = 420;                    // frames from one to the other

// ---- the deck: one great rounded platform, with four round bays ----
const PODS = [[13500, 3400, 750, 620], [18500, 3400, 750, 620], [16000, 2150, 900, 520], [16000, 5250, 560, 420]];
export const BOUNDS = { x0: 12700, x1: 19300, y0: 1600, y1: 5700 };
export function onDeck(x, y) {
  if (Math.abs((x - CITY.x) / 2600) ** 2.6 + Math.abs((y - CITY.y) / 1500) ** 2.6 <= 1) return true;
  return PODS.some(([px, py, rx, ry]) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 <= 1);
}

// ---- the canal across the south, and its bridges ----
export const canalY = x => 4300 + Math.sin(x / 520) * 90;
export const BRIDGES = [14400, 16000, 17600];
export const CANAL = 80; // half its width
export const inCanal = (x, y) => Math.abs(y - canalY(x)) < CANAL && !BRIDGES.some(b => Math.abs(x - b) < 190);

/** Lawns: [x, y, half width, half height]. */
export const LAWNS = [
  [13700, 3250, 620, 420], [13900, 4150, 480, 300], [18300, 3350, 620, 430], [18000, 4200, 460, 290],
  [15000, 3650, 420, 290], [17000, 3650, 420, 290], [15150, 4800, 480, 220], [16850, 4800, 480, 220], [16000, 1950, 560, 230],
];
/** The two still pools and the fountain: solid water. [x, y, half width, half height] */
export const POOLS = [[16000, 3900, 330, 180], [14650, 3150, 260, 150], [17350, 3150, 260, 150]];
/** Round windows in the floor, down onto the engine. */
export const WINDOWS = [[16000, 4660, 300, 170], [14350, 3650, 250, 150], [17650, 3650, 250, 150]];

// ---- what stands on it. Sizes in art dots (four units to a dot) ----
const tower = (x, y, w, h, c) => ({ kind: 'tower', x, y, w, h, c, solid: [w * 2.2, w * 1.1] });
export const TOWERS = [
  tower(16000, 3350, 56, 180, '#48a8f8'), tower(15100, 2950, 36, 112, '#40c8e8'), tower(16900, 2900, 40, 134, '#58d890'),
  tower(15350, 2250, 30, 90, '#58d890'), tower(16650, 2250, 30, 104, '#40c8e8'), tower(16000, 2050, 42, 146, '#48a8f8'),
  tower(13300, 3300, 30, 84, '#40c8e8'), tower(18750, 3250, 32, 96, '#48a8f8'),
];
const dome = (x, y, rx, ry, trees) => ({ kind: 'dome', x, y, rx, ry, trees, solid: [rx * 4, 110] });
export const DOMES = [dome(18150, 3050, 80, 72, 5), dome(13950, 2850, 62, 58, 4), dome(17900, 3900, 44, 42, 2)];
const house = (x, y, c) => ({ kind: 'house', x, y, c, solid: [130, 80] });
export const HOUSES = [
  house(14200, 4650, '#40c8e8'), house(14700, 5000, '#58d890'), house(17300, 5000, '#48a8f8'), house(17850, 4650, '#40c8e8'),
  house(13450, 3950, '#58d890'), house(18600, 3950, '#58d890'), house(15650, 2700, '#48a8f8'), house(16350, 2700, '#40c8e8'),
];
export const TURBINES = [[13050, 3050], [18950, 3050], [15450, 1780], [16560, 1780]].map(([x, y]) => ({ kind: 'turbine', x, y, solid: [30, 30] }));
export const LAMPS = [[15700, 4050], [16300, 4050], [15700, 4550], [16300, 4550], [15750, 5050], [16250, 5050], [15500, 3150], [16500, 3150], [14400, 4050], [17600, 4050], [13900, 3600], [18100, 3600]]
  .map(([x, y]) => ({ kind: 'lamp', x, y, solid: [22, 22] }));
/** Glass tubes overhead between towers: [from, to, how high in dots]. */
export const TUBES = [[1, 0, 66], [0, 2, 78], [3, 5, 56], [5, 4, 66]];

const inOval = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const lot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + 5.1) * 43758.5453; return v - Math.floor(v); };
const FIXED = [...TOWERS, ...DOMES, ...HOUSES, ...TURBINES, ...LAMPS];
const blocked = (x, y, m) => FIXED.some(o => Math.abs(x - o.x) < o.solid[0] + m && y > o.y - o.solid[1] - m && y < o.y + m * 0.6);

export const TREES = [];
LAWNS.forEach(([x, y, rx, ry], i) => {
  for (let n = 0, made = 0; n < 40 && made < 6; n++) {
    const px = Math.round(x + (lot(i, n) * 2 - 1) * rx * 0.85), py = Math.round(y + (lot(n, i + 9) * 2 - 1) * ry * 0.8);
    if (!inOval(px, py, x, y, rx * 0.9, ry * 0.9) || blocked(px, py, 90) || inCanal(px, py) || inCanal(px, py - 120) || inCanal(px, py + 120)) continue;
    if (TREES.some(t => Math.hypot(t.x - px, t.y - py) < 190) || POOLS.some(p => inOval(px, py, p[0], p[1], p[2] + 90, p[3] + 90)) || WINDOWS.some(p => inOval(px, py, p[0], p[1], p[2] + 60, p[3] + 60)) || Math.abs(px - CITY.x) < 260) continue;
    TREES.push({ kind: 'tree', x: px, y: py, r: 11 + Math.floor(lot(n, n + i) * 6), solid: [26, 24] });
    made++;
  }
});

/** The small things set out on the polished floor: planters of flowers, benches, glass kiosks and bubble columns. */
export const DECOR = [];
for (let n = 0; n < 6000 && DECOR.length < 110; n++) {
  const x = Math.round(12900 + lot(n, 21) * 6200), y = Math.round(1750 + lot(21, n) * 3800), r = lot(n, 33);
  const kind = r < 0.45 ? 'planter' : r < 0.67 ? 'bench' : r < 0.82 ? 'column' : 'kiosk';
  if (!onDeck(x - 150, y) || !onDeck(x + 150, y) || !onDeck(x, y - 140) || !onDeck(x, y + 140) || blocked(x, y, 90) || inCanal(x, y - 130) || inCanal(x, y + 110) || inCanal(x, y)) continue;
  if (POOLS.some(p => inOval(x, y, p[0], p[1], p[2] + 110, p[3] + 100)) || WINDOWS.some(p => inOval(x, y, p[0], p[1], p[2] + 100, p[3] + 90)) || LAWNS.some(p => inOval(x, y, p[0], p[1], p[2] + 60, p[3] + 50))) continue;
  if (Math.abs(x - CITY.x) < 190 || Math.abs(y - 3620) < 170 || Math.hypot(x - PORT.x, y - PORT.y) < 450 || DECOR.some(d => Math.hypot(d.x - x, d.y - y) < 280) || TREES.some(d => Math.hypot(d.x - x, d.y - y) < 200)) continue;
  DECOR.push({ kind, x, y, v: n % 3, solid: { planter: [70, 40], bench: [70, 36], column: [30, 30], kiosk: [80, 60] }[kind] });
}

const SOLID = [...FIXED, ...TREES, ...DECOR];/** May somebody walk here? */
export function open(x, y) {
  if (!onDeck(x, y) || !onDeck(x, y + 30) || !onDeck(x, y - 30) || !onDeck(x - 30, y) || !onDeck(x + 30, y)) return false;
  if (inCanal(x, y) || POOLS.some(p => inOval(x, y, p[0], p[1], p[2], p[3]))) return false;
  return !SOLID.some(o => Math.abs(x - o.x) < o.solid[0] && y > o.y - o.solid[1] && y < o.y + 14);
}

// ---- the cloud people ----
const clearLine = (a, b) => { for (let i = 0; i <= 30; i++) if (!open(a.x + (b.x - a.x) * i / 30, a.y + (b.y - a.y) * i / 30)) return false; return true; };
export const WALKERS = [];
for (let n = 0; n < 900 && WALKERS.length < 16; n++) {
  const a = { x: Math.round(13200 + lot(n, 1) * 5600), y: Math.round(1900 + lot(1, n) * 3500) };
  const ang = lot(n, 3) * Math.PI * 2, len = 220 + lot(3, n) * 420, b = { x: Math.round(a.x + Math.cos(ang) * len), y: Math.round(a.y + Math.sin(ang) * len * 0.6) };
  if (WALKERS.some(w => Math.hypot(w.a.x - a.x, w.a.y - a.y) < 520) || !clearLine(a, b)) continue;
  WALKERS.push({ a, b, n: WALKERS.length, period: 500 + Math.floor(lot(n, 8) * 400) });
}
/** Where cloud person k is: to and fro along their own short way, pausing at the ends. */
export function walkerAt(k, tick) {
  const w = WALKERS[k], t = ((tick + k * 137) % (w.period * 2)) / w.period, u = Math.max(0, Math.min(1, (t > 1 ? 2 - t : t) * 1.3 - 0.15));
  return { x: w.a.x + (w.b.x - w.a.x) * u, y: w.a.y + (w.b.y - w.a.y) * u };
}
const SAYINGS = [
  'We do not walk, exactly. We drift with intent.',
  'The deck hums all night. It is how we know we are still up.',
  'Mind the canal. You are heavier than us.',
  'Long ago there was nothing here but weather. So we built.',
  'Look down through the round windows: that is the heart of the engine.',
  'You came up in the bubble car! Did your insides stay down there?',
  'The glass gardens are warm. Trees like it, and so do I, though I rain a little.',
  'The towers are full of light and very little else. We pack small.',
  'Some of us are pink in the morning. Do not remark on it.',
  'If the engine ever stops, I shall be fine. You should have a plan.',
];

/** What E would do up here, or at the foot of the cable. */
export function reach(state, player) {
  if (player.ride || player.sky || player.layer || player.launch) return null;
  if (player.y > SKYLINE) return Math.hypot(player.x - DOCK.x, player.y - DOCK.y) < 190 ? { kind: 'ride', x: DOCK.x, y: DOCK.y - 40 } : null;
  if (Math.hypot(player.x - PORT.x, player.y - PORT.y) < 190) return { kind: 'ride', down: true, x: PORT.x, y: PORT.y - 40 };
  for (let k = 0; k < WALKERS.length; k++) {
    const f = walkerAt(k, state.tick);
    if (Math.hypot(player.x - f.x, player.y - f.y) < 130) return { kind: 'chat', k, x: f.x, y: f.y - 60 };
  }
  const w = WINDOWS.find(([x, y, rx, ry]) => inOval(player.x, player.y, x, y, rx + 60, ry + 60));
  return w ? { kind: 'engine', x: w[0], y: w[1] - 60 } : null;
}
export function act(state, ws, player, t, say, tell) {
  if (t.kind === 'ride') {
    player.ride = { t: 0, down: !!t.down };
    say(player, t.down ? 'THE BUBBLE CLOSES. DOWN YOU GO.' : 'THE BUBBLE CLOSES AROUND YOU. UP YOU GO.');
  } else if (t.kind === 'chat') tell(player, SAYINGS[t.k % SAYINGS.length]);
  else tell(player, 'Through the glass the great fan turns, slow and blue.', 'One engine holds up every tower, tree and pool on this deck.');
}
/** Carries a rider along the cable. True while they are on it. */
export function riding(ws, player, say) {
  const r = player.ride;
  if (!r) return false;
  const u = Math.min(1, ++r.t / RIDE), s = u * u * (3 - 2 * u), from = r.down ? PORT : DOCK, to = r.down ? DOCK : PORT;
  player.x = from.x + (to.x - from.x) * s;
  player.y = from.y + (to.y - from.y) * s;
  player.lift = 8;
  player.frozen = 2;
  if (u >= 1) {
    delete player.ride;
    player.lift = 0;
    player.y += 30;
    if (!r.down) ws.city = true;
    say(player, r.down ? 'BACK ON THE ISLES' : 'THE SKY CITY. EVERYTHING HERE RIDES ON ONE ENGINE.');
  }
  return true;
}
