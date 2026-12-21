// The two cities at war on Empyrean: AURELIA in the light and CINDERHOLD in the fire, on one plan, face to face across the front.
// A place in a city is (u, v): u across from the middle of its main gate, v inward from it. No drawing, no input.
//
// Each is a whole city, 9600 by 8000: an outer wall with three gates, a grand avenue from the main gate to the citadel, boulevards
// across and along, a river with bridges, and between them hundreds of blocks (homes, markets, parks, barracks, foundries, spires,
// great halls), every quarter with streets of its own. It is worked out once from a fixed seed, so it is the same for everybody.

export const HALF = 4800, DEEP = 8000, WALL = 40;
export const CITIES = {
  up: { name: 'AURELIA', what: 'THE CITY OF LIGHT', x: 9800, gate: 13000, dir: -1 },
  down: { name: 'CINDERHOLD', what: 'THE CITY OF FIRE', x: 9800, gate: 17000, dir: 1 },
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

// ---- the big lines ----
const KEEP_U = 1400, KEEP_V = 5300; // the citadel's wall
export const COURT = { u: 800, v0: KEEP_V + 36, v1: 6500 }; // where the marshal waits
export const GATE = { main: [-120, 120, 0, WALL], left: [-HALF, -HALF + WALL, 2100, 2300], right: [HALF - WALL, HALF, 2100, 2300], citadel: [-90, 90, KEEP_V, KEEP_V + 36] };
const river = u => 3410 + Math.sin(u / 760) * 62 + Math.sin(u / 310 + 2) * 24, BANK = 76;
const BRIDGES = [-4200, -3300, -2400, -1250, 0, 1250, 2400, 3300, 4200];
const FOUNTAINS_AT = [[0, 620], [0, 4400]];

// ---- the ground, in squares of 10 ----
export const KINDS = ['pave', 'road', 'kerb', 'plaza', 'star', 'yard', 'garden', 'pond', 'bank', 'court', 'carpet', 'bridge', 'pave2', 'pave3'];
const CODE = Object.fromEntries(KINDS.map((k, i) => [k, i])), GW = HALF / 5, GH = DEEP / 10, floor = new Uint8Array(GW * GH);
const lay = (u0, u1, v0, v1, kind) => { const c = CODE[kind], a = Math.max(0, Math.round((u0 + HALF) / 10)), b = Math.min(GW, Math.round((u1 + HALF) / 10)); for (let j = Math.max(0, Math.round(v0 / 10)); j < Math.min(GH, Math.round(v1 / 10)); j++) floor.fill(c, j * GW + a, Math.max(j * GW + a, j * GW + b)); };
const blob = (u, v, ru, rv, kind) => { for (let j = Math.floor((v - rv) / 10); j <= (v + rv) / 10; j++) { const k = 1 - ((j * 10 + 5 - v) / rv) ** 2; if (k > 0) { const w = ru * Math.sqrt(k); lay(u - w, u + w, j * 10, j * 10 + 10, kind); } } };
/** What is underfoot at (u, v), or null outside. */
export const ground = (u, v) => (u < -HALF || u >= HALF || v < 0 || v >= DEEP ? null : KINDS[floor[Math.floor(v / 10) * GW + Math.floor((u + HALF) / 10)]]);

// ---- what stands there ----  { kind, u0, u1, v0, v1, n: which look }
const list = [];
const put = (kind, u0, u1, v0, v1, n = 0) => list.push({ kind, u0, u1, v0, v1, n });
const mid = (kind, u, v, w, d, n = 0) => put(kind, u - w / 2, u + w / 2, v - d / 2, v + d / 2, n);
let seed = 77123;
const roll = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) / 8388608; };
const pick = (a, b) => a + Math.floor(roll() * (b - a + 1));
let looks = 0;
const home = (u, v) => mid('house', u, v, 90, 60, (looks = (looks * 5 + pick(1, 31)) % 32));

// ---- walls and towers ----
const along = (from, to, v, kind) => { const n = Math.max(1, Math.round((to - from) / 120)), w = (to - from) / n; for (let i = 0; i < n; i++) put(kind, from + i * w, from + (i + 1) * w, v, v + WALL, i); };
const inward = (u, from, to, kind) => { const n = Math.max(1, Math.round((to - from) / 120)), w = (to - from) / n; for (let i = 0; i < n; i++) put(kind, u, u + WALL, from + i * w, from + (i + 1) * w, i); };
for (const s of [-1, 1]) {
  along(s < 0 ? -HALF : 120, s < 0 ? -120 : HALF, 0, 'wall');
  along(s < 0 ? -HALF : 0, s < 0 ? 0 : HALF, DEEP - WALL, 'wall');
  const u = s < 0 ? -HALF : HALF - WALL;
  inward(u, WALL, 2100, 'side');
  inward(u, 2300, DEEP - WALL, 'side');
  mid('tower', s * 170, 24, 96, 66, 1);
  for (let k = 1; k <= 6; k++) { mid('tower', s * (170 + k * 770), 24, 96, 66); mid('tower', s * (170 + k * 770), DEEP - 24, 96, 66); }
  for (const v of [780, 1440, 2060, 2350, 3100, 3800, 4500, 5200, 5900, 6600, 7300]) mid('tower', s * (HALF - 14), v, 84, 66, v === 2060 || v === 2350 ? 1 : 0);
  along(s < 0 ? -KEEP_U : 90, s < 0 ? -90 : KEEP_U, KEEP_V, 'inner');
  inward(s < 0 ? -KEEP_U : KEEP_U - WALL, KEEP_V + WALL, DEEP - WALL, 'innerside');
  for (const q of [134, 760, KEEP_U - 12]) mid('tower', s * q, KEEP_V + 18, 84, 60, q === 134 ? 1 : 0);
  for (const v of [6200, 7100]) mid('tower', s * (KEEP_U - 14), v, 84, 60);
}

// ---- the streets: four strips of quarters, each cut into blocks its own way ----
lay(-HALF, HALF, 0, DEEP, 'road');
const cut = (from, to, least, most, street) => { // a length into blocks with streets between
  const out = [];
  let a = from;
  while (to - a > least) { let b = a + pick(least, most); if (to - b < least + street) b = to; out.push([a, b]); a = b + street; }
  return out;
};
export const BLOCKS = [];
const RESERVED = [[-420, 420, 380, 880], [-700, 700, 4060, 4760]]; // the two great squares
const STRIPS = [[-4660, -2500], [-2300, -150], [150, 2300], [2500, 4660]], BANDS = [[150, 2100], [2300, 3270], [3560, 4300], [4500, 7860]];
STRIPS.forEach(([u0, u1], s) => BANDS.forEach(([v0, v1], b) => {
  const inner = s === 1 || s === 2, end = b === 3 && inner ? KEEP_V - 110 : v1;
  for (const [a, c] of cut(u0, u1, 400, 680, 100)) for (const [d, e] of cut(v0, end, 330, 520, 100)) {
    if (RESERVED.some(r => a < r[1] && c > r[0] && d < r[3] && e > r[2])) continue;
    BLOCKS.push({ u0: a, u1: c, v0: d, v1: e, u: (a + c) / 2, v: (d + e) / 2, s, b, kind: null });
  }
  if (b === 3 && inner) for (const [d, e] of cut(KEEP_V + 40, v1, 330, 520, 100)) { // the strip between the citadel and the boulevard
    const [a, c] = s === 1 ? [u0, -KEEP_U - 100] : [KEEP_U + 100, u1];
    for (const [f, g] of cut(a, c, 340, 520, 100)) BLOCKS.push({ u0: f, u1: g, v0: d, v1: e, u: (f + g) / 2, v: (d + e) / 2, s, b, kind: null });
  }
}));

// ---- what each block is ----
const nearest = (u, v, ok = () => true) => BLOCKS.filter(q => !q.kind && ok(q)).sort((p, q) => Math.hypot(p.u - u, p.v - v) - Math.hypot(q.u - u, q.v - v))[0];
const claim = (kind, u, v, least = 400) => { const b = nearest(u, v, q => q.u1 - q.u0 >= least); if (b) b.kind = kind; return b; };
// the five standards, each on a square of its own with its great hall beside it
export const STANDARDS = [[-1500, 1300, 'THE GREAT MARKET', 'market'], [1700, 1500, 'THE LIBRARY', 'library'], [-3300, 2750, 'THE TEMPLE', 'temple'], [3400, 4000, 'THE FOUNDRY', 'forge'], [-3200, 5300, 'THE ARENA', 'arena']].map(([u, v, name, hall]) => {
  const b = claim('standard', u, v);
  claim(hall, b.u, b.v, 430);
  return [b.u, b.v, name];
});
for (const [kind, u, v] of [['barracks', -700, 300], ['barracks', 2900, 500], ['barracks', -4300, 700], ['barracks', 4200, 3000], ['barracks', -1900, 5000], ['market', 3300, 1400], ['market', -3700, 4100], ['market', 1100, 2700], ['market', 3300, 6400],
  ['temple', 2900, 5400], ['temple', -900, 2600], ['library', -4100, 6500], ['forge', 4200, 1900], ['forge', -3000, 7000], ['arena', 3800, 7000], ['library', 1900, 3800], ['temple', 4200, 4900]]) claim(kind, u, v);
const MIX = [['homes', 58], ['park', 9], ['spires', 9], ['square', 7], ['homes', 6], ['market', 4], ['stores', 7]];
for (const b of BLOCKS) if (!b.kind) { let k = roll() * 100; b.kind = MIX.find(m => (k -= m[1]) < 0)?.[0] ?? 'homes'; }

function rows(b, u0, u1, v0, v1) { // homes shoulder to shoulder, with a lane behind each row
  const down = Math.max(1, Math.floor((v1 - v0 + 64) / 126)), step = down > 1 ? (v1 - v0 - 66) / (down - 1) : 0;
  for (let j = 0; j < down; j++) {
    const many = Math.floor((u1 - u0) / 97), gap = (u1 - u0) / many, way = pick(0, many + 2); // (a way through, in most rows)
    for (let i = 0; i < many; i++) { const u = u0 + gap * (i + 0.5), v = v0 + 33 + j * step; if (i === way) { if (roll() < 0.6) mid('tree', u, v, 30, 24, pick(0, 2)); } else if (roll() < 0.05) mid('well', u, v, 54, 36); else home(u, v); }
  }
}
const FILL = {
  homes: b => rows(b, b.u0, b.u1, b.v0, b.v1),
  market(b) {
    lay(b.u0, b.u1, b.v0, b.v1, 'plaza');
    const across = Math.floor((b.u1 - b.u0 - 20) / 126), down = Math.floor((b.v1 - b.v0) / 118), gu = (b.u1 - b.u0) / across, gv = (b.v1 - b.v0) / down;
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) mid('stall', b.u0 + gu * (i + 0.5), b.v0 + gv * (j + 0.5), 90, 36, pick(0, 5));
  },
  park(b) {
    lay(b.u0, b.u1, b.v0, b.v1, 'garden');
    const ru = (b.u1 - b.u0) * 0.27, rv = (b.v1 - b.v0) * 0.24;
    blob(b.u, b.v, ru + 24, rv + 24, 'bank'); blob(b.u, b.v, ru, rv, 'pond');
    for (let v = b.v0 + 30; v < b.v1 - 20; v += 84) for (let u = b.u0 + 36; u < b.u1 - 20; u += 88) { const x = u + pick(-16, 16), y = v + pick(-12, 12); if (((x - b.u) / (ru + 62)) ** 2 + ((y - b.v) / (rv + 50)) ** 2 > 1 && roll() < 0.8) mid('tree', x, y, 30, 24, pick(0, 2)); }
  },
  square(b) { lay(b.u0, b.u1, b.v0, b.v1, 'plaza'); blob(b.u, b.v, 150, 100, 'star'); mid('fountain', b.u, b.v, 144, 72); for (const s of [-1, 1]) for (const t of [-1, 1]) mid('statue', b.u + s * (b.u1 - b.u0) * 0.4, b.v + t * (b.v1 - b.v0) * 0.38, 54, 36, pick(0, 1)); },
  standard(b) { lay(b.u0, b.u1, b.v0, b.v1, 'plaza'); blob(b.u, b.v, 170, 130, 'star'); for (const s of [-1, 1]) for (const t of [-1, 1]) mid('statue', b.u + s * (b.u1 - b.u0) * 0.42, b.v + t * (b.v1 - b.v0) * 0.38, 54, 36, pick(0, 1)); },
  spires(b) { rows(b, b.u0, b.u1, b.v0, b.v0 + 66); const n = Math.floor((b.u1 - b.u0) / 180), g = (b.u1 - b.u0) / n; for (let i = 0; i < n; i++) mid('spire', b.u0 + g * (i + 0.5), b.v1 - 60, 96, 72, pick(0, 3)); },
  stores(b) { lay(b.u0, b.u1, b.v0, b.v1, 'yard'); const n = Math.floor((b.u1 - b.u0) / 130), g = (b.u1 - b.u0) / n, down = Math.floor((b.v1 - b.v0) / 160), h = (b.v1 - b.v0) / down; for (let j = 0; j < down; j++) for (let i = 0; i < n; i++) if (roll() < 0.85) mid('store', b.u0 + g * (i + 0.5), b.v0 + h * (j + 0.5), 84, 60, pick(0, 3)); },
  barracks(b) { lay(b.u0, b.u1, b.v0, b.v1, 'yard'); for (const v of [b.v0 + 50, b.v1 - 50]) mid('barracks', b.u, v, 270, 84, v > b.v ? 1 : 0); for (let u = b.u0 + 60; u < b.u1 - 40; u += 90) mid('butt', u, b.v, 30, 18); },
};
for (const [kind, w, d] of [['library', 336, 108], ['temple', 384, 120], ['forge', 384, 120], ['arena', 420, 190]]) FILL[kind] = b => {
  lay(b.u0, b.u1, b.v0, b.v1, kind === 'forge' ? 'yard' : 'plaza');
  mid(kind, b.u, b.v, w, d);
  for (const s of [-1, 1]) for (let v = b.v0 + 40; v < b.v1; v += 130) if (b.u1 - b.u0 > w + 130) mid(kind === 'forge' ? 'store' : 'statue', b.u + s * (b.u1 - b.u0) / 2 - s * 40, v, kind === 'forge' ? 60 : 54, 36, pick(0, 1));
};
for (const b of BLOCKS) { lay(b.u0 - 10, b.u1 + 10, b.v0 - 10, b.v1 + 10, ['pave', 'pave2', 'pave3'][(b.s + b.b * 2 + (b.u > 0 ? 1 : 0)) % 3]); FILL[b.kind](b); }

// ---- the avenue, the boulevards, the great squares ----
for (const s of [-1, 1]) {
  lay(s * 130 - 10, s * 130 + 10, 60, KEEP_V, 'kerb');
  for (let v = 260; v < KEEP_V - 60; v += 230) if (Math.abs(v - 3410) > 190 && !(v > 340 && v < 900) && !(v > 4000 && v < 4800) && Math.abs(v - 2200) > 130) mid('lamp', s * 112, v, 18, 14);
  for (const u of [2310, 2490]) for (let v = 330; v < 7800; v += 260) if (Math.abs(v - 3410) > 190 && Math.abs(v - 2200) > 150 && Math.abs(v - 4400) > 150) mid(v % 520 < 260 ? 'lamp' : 'tree', s * u, v, v % 520 < 260 ? 18 : 30, v % 520 < 260 ? 14 : 24, pick(0, 2));
}
RESERVED.forEach(([u0, u1, v0, v1], i) => {
  lay(u0, u1, v0, v1, 'plaza');
  blob(...FOUNTAINS_AT[i], i ? 460 : 280, i ? 270 : 180, 'star');
  mid('fountain', ...FOUNTAINS_AT[i], 144, 72);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { mid('statue', s * (u1 - 60), (v0 + v1) / 2 + t * (v1 - v0) * 0.4, 54, 36, t > 0 ? 1 : 0); if (i) mid('statue', s * 330, (v0 + v1) / 2 + t * (v1 - v0) * 0.4, 54, 36, t > 0 ? 0 : 1); }
});
// the river through it, and its bridges
for (let u = -HALF + WALL; u < HALF - WALL; u += 10) { const c = river(u); lay(u, u + 10, c - BANK - 14, c + BANK + 14, 'bank'); lay(u, u + 10, c - BANK, c + BANK, 'pond'); }
for (const u of BRIDGES) { lay(u - 90, u + 90, river(u) - 130, river(u) + 130, 'bridge'); }

// ---- the citadel ----
lay(-KEEP_U, KEEP_U, KEEP_V, DEEP, 'court');
lay(-70, 70, KEEP_V, 7400, 'carpet');
mid('keep', 0, 7480, 600, 150);
for (const s of [-1, 1]) {
  for (const v of [5520, 5760, 6000, 6240, 6480]) mid('statue', s * 900, v, 54, 36, v % 480 ? 1 : 0);
  mid('library', s * 1140, 6760, 336, 108); mid('barracks', s * 1140, 5480, 270, 84, 1); mid('barracks', s * 1140, 6120, 270, 84);
  mid('spire', s * 460, 7300, 96, 72, 1); mid('spire', s * 460, 7640, 96, 72, 2);
  mid('temple', s * 1110, 7380, 384, 120);
  for (const v of [5640, 5770, 5900, 6270, 6400, 6530, 6950, 7080, 7540, 7680]) for (const u of [1010, 1110, 1210, 1310]) home(s * u, v); // the houses of the court
  for (const v of [6680, 6810, 6940, 7070]) for (const u of [230, 330, 430, 530, 630, 730]) if (v !== 6810 || u % 200 === 130) home(s * u, v);
  for (const v of [7230, 7390, 7550]) for (const u of [600, 700, 800]) home(s * u, v);
  for (let u = 60; u < 1340; u += 100) if (u > 800) home(s * u, 7820); else mid('store', s * u, 7820, 84, 60, u % 4);
  for (const v of [5450, 5700, 5950, 6200, 6450]) mid(v % 500 === 450 ? 'lamp' : 'tree', s * 110, v, v % 500 === 450 ? 18 : 30, 14, 0);
}

// nothing stands in the river, on a bridge, or over the edge of another thing
const wide = { wall: 1, side: 1, inner: 1, innerside: 1, tower: 1 };
const clear = b => { const u = (b.u0 + b.u1) / 2; return b.v1 < river(u) - BANK - 16 || b.v0 > river(u) + BANK + 16; };
export const PLAN = list.filter(b => wide[b.kind] || clear(b));

/** Every standing thing of a city in the world's own measures: { kind, n, x0, x1, y0, y1, x, y: its foot }. */
export const BUILT = Object.fromEntries(SIDES.map(side => [side, PLAN.map((b, id) => {
  const [x0, a] = at(side, b.u0, b.v0), [x1, c] = at(side, b.u1, b.v1), y0 = Math.min(a, c), y1 = Math.max(a, c);
  return { id, side, kind: b.kind, n: b.n, x0, x1, y0, y1, x: (x0 + x1) / 2, y: y1 };
})]));

// kept by squares of 200, so that asking what is near is cheap
const SQ = 200, squares = new Map(), key = (i, j) => i * 1000 + j;
for (const side of SIDES) for (const b of BUILT[side]) {
  for (let i = Math.floor((b.x0 - 10) / SQ); i <= Math.floor((b.x1 + 10) / SQ); i++) for (let j = Math.floor((b.y0 - 10) / SQ); j <= Math.floor((b.y1 + 10) / SQ); j++) {
    if (!squares.has(key(i, j))) squares.set(key(i, j), []);
    squares.get(key(i, j)).push(b);
  }
}
/** Everything whose foot may be in this stretch of the world. */
export function standingIn(x0, y0, x1, y1) {
  const out = new Set();
  for (let i = Math.floor(x0 / SQ); i <= Math.floor(x1 / SQ); i++) for (let j = Math.floor(y0 / SQ); j <= Math.floor(y1 / SQ); j++) for (const b of squares.get(key(i, j)) ?? []) out.add(b);
  return out;
}
/** Is a wall, a building, water or a shut gate at (x, y)? `shut(side, gate)` says which gates are barred. */
export function solid(x, y, shut) {
  for (const b of squares.get(key(Math.floor(x / SQ), Math.floor(y / SQ))) ?? []) if (x > b.x0 - 8 && x < b.x1 + 8 && y > b.y0 - 4 && y < b.y1 + 6) return true;
  const c = cityAt(x, y, 12);
  if (!c) return false;
  if (ground(c.u, c.v) === 'pond') return true;
  if (shut) for (const [name, [u0, u1, v0, v1]] of Object.entries(GATE)) if (c.u > u0 - 6 && c.u < u1 + 6 && c.v > v0 - 6 && c.v < v1 + 6 && shut(c.side, name)) return true;
  return false;
}

// ---- the places the war is fought over ----
export const ENGINES = [[-430, -190], [430, -190]]; // the ward engines, before the main gate
export const FOUNTAINS = FOUNTAINS_AT;
export const STREETS = [...BLOCKS.map(b => [b.u1 + 50, b.v1 + 50]), [0, 1200], [0, 1700], [0, 2700], [0, 3100], [0, 3750], [0, 5000], [-3000, 2200], [3000, 2200], [-3000, 4400], [3000, 4400]]
  .filter(([u, v]) => Math.abs(u) < HALF - 120 && v < DEEP - 90 && !(Math.abs(u) < KEEP_U + 60 && v > KEEP_V - 40) && !solid(...at('up', u, v)) && !solid(...at('up', u - 24, v)) && !solid(...at('up', u + 24, v)));
