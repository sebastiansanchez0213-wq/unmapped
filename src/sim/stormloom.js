// Stormloom: no ground at all. Island chains hang in the clouds of a gas giant; bridges join the islands of a chain,
// and only a Cloudwing can carry you from one chain to the next. Nothing here builds or speaks: it is all wildlife.

import { gain } from './bag.js';
import { ITEMS } from './items.js';
import { fbm, noise } from './smallplanet.js';
import * as Aero from './aero.js';
import * as Works from './works.js';
import { ask } from './choice.js';

export const MW = 32000, MH = 26500; // the first four chains and their outlying isles; the far sky can be added back later (FAR_CHAINS)
export const PAD = { x: 20400, y: 16700, down: 17700 };

const lot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };

// ---- the four chains round the landing: drawn by hand on a small sheet, then spread out ----
const NEAR = [ // [x, y, half width, half height, chain]
  [3800, 3400, 1100, 1150, 0], [5500, 3700, 430, 330, 0], [6300, 3050, 380, 300, 0],
  [5500, 1100, 520, 360, 1], [6600, 800, 380, 280, 1], [4500, 650, 340, 260, 1],
  [1200, 2300, 460, 360, 2], [900, 3500, 400, 320, 2], [1500, 4600, 380, 300, 2], [1500, 1100, 330, 260, 2],
  [3600, 5600, 520, 360, 3], [5000, 5500, 430, 300, 3], [6300, 5300, 400, 300, 3],
];
const OX = 9000, OY = 7000;
export const ISLES = NEAR.map(([x, y, rx, ry, c]) => [x * 3 + OX, y * 3 + OY, Math.round(rx * 1.7), Math.round(ry * 1.7), c]);
export const BRIDGES = [[0, 1], [1, 2], [3, 4], [3, 5], [9, 6], [6, 7], [7, 8], [10, 11], [11, 12]];
// and their outlying islands: [x, y, half width, half height, chain, the island it is bridged to]
for (const [x, y, rx, ry, c, to] of [
  [10800, 6600, 650, 500, 0, 0], [7800, 11200, 700, 550, 0, 0], [20300, 12600, 600, 450, 0, 1],
  [10600, 2900, 700, 500, 1, 5], [19600, 5300, 650, 500, 1, 4], [14800, 5400, 600, 450, 1, 3],
  [1500, 1500, 600, 460, 2, 9], [1600, 15600, 700, 550, 2, 8], [6600, 8900, 550, 420, 2, 6],
  [7200, 15400, 650, 480, 3, 10], [21000, 17400, 550, 400, 3, 12], [13000, 13900, 600, 450, 3, 11],
]) { BRIDGES.push([to, ISLES.length]); ISLES.push([x + OX, y + OY, rx, ry, c]); }

export const CHAINS = ['THE LANDING ISLES', 'THE ORCHARD ISLES', 'THE THUNDER ISLES', 'THE NEST ISLES'];
/** What each chain looks like: 0 meadow, 1 orchard, 2 storm, 3 lagoon, 4 frost, 5 ember, 6 gold, 7 gloom. */
export const LOOKS = [0, 1, 2, 3];

// ---- the far chains, out round the edges of the sky: parked for now, so the planet starts small and grows ----
const FAR_CHAINS = false;
for (const [name, cx, cy, look] of !FAR_CHAINS ? [] : [
  ['THE FROST SHELF', 3600, 3600, 4], ['THE EMBER CROWN', 11800, 3200, 5], ['THE GOLDEN DRIFT', 20200, 3300, 6],
  ['THE GLOOM HANGINGS', 28400, 3500, 7], ['THE FEATHER REACH', 36200, 4000, 1], ['THE HOLLOW WINDS', 4000, 12200, 7],
  ['THE SUNBREAK STEPS', 36000, 12400, 6], ['THE RAIN GARDENS', 3800, 20600, 3], ['THE CINDER SCATTER', 35800, 21000, 5],
  ['THE WHITE QUIET', 4800, 28300, 4], ['THE MOSS CRADLES', 13800, 28700, 0], ['THE SPARK FIELDS', 24800, 28800, 2],
  ['THE LAST PERCH', 35000, 28500, 7],
]) {
  const c = CHAINS.length, hub = ISLES.length;
  CHAINS.push(name);
  LOOKS.push(look);
  ISLES.push([cx, cy, 850 + Math.floor(lot(c, 1) * 350), 700 + Math.floor(lot(c, 2) * 250), c]);
  const n = 6 + Math.floor(lot(c, 3) * 2), turn = lot(c, 4) * 6.28;
  for (let k = 0; k < n; k++) {
    const a = turn + k * Math.PI * 2 / n, far = 2100 + lot(c, 10 + k) * 600;
    BRIDGES.push([hub, ISLES.length]);
    ISLES.push([Math.round(cx + Math.cos(a) * far), Math.round(cy + Math.sin(a) * far * 0.95),
      380 + Math.floor(lot(c, 20 + k) * 300), 300 + Math.floor(lot(c, 30 + k) * 220), c]);
  }
}

// The planet starts as a single island and grows from here: the other chains stay in the data, parked.
const ONE_ISLAND = true;
if (ONE_ISLAND) { ISLES.length = 1; BRIDGES.length = 0; CHAINS.length = 1; CHAINS[0] = 'THE LANDING ISLE'; LOOKS.length = 1; }
/** A spot on the landing island: fx and fy run from -1 to 1 across it. */
const at0 = (fx, fy) => [Math.round(ISLES[0][0] + fx * ISLES[0][2]), Math.round(ISLES[0][1] + fy * ISLES[0][3])];

// Clouds you can walk on: firm enough to stand on, strung out from the island like stepping stones. [dx, dy, half width, half height]
export const CLOUD = new Set();
export const CLOUD_H = 108; // how high the clouds hang over the ground they are above (the shadow is on the ground)
const SOLO = ISLES.length === 1;
for (const [dx, dy, rx, ry] of [
  [2150, 950, 620, 400], [3050, 1450, 600, 380], [3950, 1700, 700, 420], [4900, 1300, 560, 360], [5650, 900, 700, 430], [6500, 600, 560, 340], [7300, 200, 800, 500],
  [3800, 2450, 650, 420], [3450, 3200, 600, 380], [-300, -2250, 700, 420], [-1200, -2650, 640, 400],
  [-3100, 200, 640, 400], [-4000, -100, 600, 380], [-200, 3300, 640, 400], [750, 3700, 600, 380],
]) { CLOUD.add(ISLES.length); ISLES.push([ISLES[0][0] + dx, ISLES[0][1] + dy, Math.round(rx * 1.3), Math.round(ry * 1.3), 0]); } // a little bigger so neighbouring clouds overlap well and you can walk across

/** How far island `i` reaches at angle `a`, as a share of its oval: the coast is not a smooth line. */
// Two more places on the ground, reached over rope bridges from the landing island: a marsh to the west and one big island of glass to the east.
export const MARSH = ISLES.length; ISLES.push([14200, 17300, 2000, 1500, 1]);
export const GLASS = ISLES.length; ISLES.push([26300, 17200, 2700, 1950, 2]); // one big island of glass
LOOKS.push(3, 4); CHAINS.push('LANTERN MARSH', 'THE GLASS ISLE');
BRIDGES.push([0, MARSH], [0, GLASS]);
const GROUND_IDS = [0, MARSH, GLASS];
/** The marsh is wet where the channels and ponds run: 0 dry bank, 1 shallow water, 2 deep. Worked out from where you stand, so the picture and your feet agree. */
export function marshWet(x, y) {
  if (offBoards(x, y) < 38) return 0;
  const u = x * 0.86 + y * 0.6 + Math.sin(y * 0.013) * 30, v = y * 1.02 - x * 0.5 + Math.sin(x * 0.011) * 34, pool = fbm(u, v, 470, 95), run = Math.abs(fbm(u, v, 760, 92) - 0.5);
  return pool > 0.625 || run < 0.013 ? 2 : pool > 0.585 || run < 0.036 ? 1 : 0;
}

export const coast = (i, a) => 1 + 0.05 * Math.sin(a * 5 + i * 1.7) + 0.035 * Math.sin(a * 9 + i * 4.1);

/** How far inside the edge of ground island i this spot is, in pixels (below 0 is open air). The wind has bitten bays out of the coast and left heads standing. */
export function rim(i, x, y) {
  const [ix, iy, rx, ry] = ISLES[i], r = Math.min(rx, ry), X = Math.floor(x / 8) * 8 + 4, Y = Math.floor(y / 8) * 8 + 4, d = Math.hypot((X - ix) / rx, (Y - iy) / ry); // (in steps of two dots, so that the picture and your feet agree)
  if (d > 1.24) return -0.2 * r; if (d < 0.7) return (0.9 - d) * r;
  const u = X * 0.82 + Y * 0.57 + Math.sin(Y * 0.011) * 34, v = Y * 0.82 - X * 0.57 + Math.sin(X * 0.009) * 40; let c = 1.01 + (fbm(u, v, 860, 121 + i) - 0.5) * 0.4 + (fbm(u, v, 250, 131 + i) - 0.5) * 0.24 + (noise(u / 96, v / 96, 135) - 0.5) * 0.042; // (turned a little, so that no coast runs dead straight)
  if (i === 0) for (const v of GEYSERS) { const q = Math.hypot(X - v.x, Y - v.y); if (q < 620) c = Math.max(c, d + (290 + fbm(X, Y, 240, 161) * 260 - q) / r); } // (always ground round a vent)
  if (i === GLASS && Math.hypot(X - 23430, Y - 16490) < 170) return -20; // (one crumb you could be stranded on: gone)
  return (Math.min(c, 1.23) - d) * r;
}
export const RIMMED = i => i === 0 || i === MARSH || i === GLASS;

export function isleAt(x, y, margin = 0) {
  for (let i = 0; i < ISLES.length; i++) {
    if (RIMMED(i)) { if (Math.abs(x - ISLES[i][0]) < ISLES[i][2] * 1.25 && rim(i, x, y) > margin) return i; continue; }
    const [ix, iy, rx, ry] = ISLES[i];
    if (Math.abs(x - ix) > rx * 1.15 || Math.abs(y - iy) > ry * 1.15) continue;
    const dx = (x - ix) / rx, dy = (y - iy) / ry;
    if (Math.hypot(dx, dy) < coast(i, Math.atan2(dy, dx)) - margin / Math.min(rx, ry)) return i;
  }
  return -1;
}

const inIsle = (i, x, y, margin) => {
  const [ix, iy, rx, ry] = ISLES[i];
  if (RIMMED(i)) return Math.abs(x - ix) < rx * 1.25 && Math.abs(y - iy) < ry * 1.25 && rim(i, x, y) > margin;
  if (Math.abs(x - ix) > rx * 1.15 || Math.abs(y - iy) > ry * 1.15) return false;
  const dx = (x - ix) / rx, dy = (y - iy) / ry;
  return Math.hypot(dx, dy) < coast(i, Math.atan2(dy, dx)) - margin / Math.min(rx, ry);
};
/** On the island itself. */
export const groundAt = (x, y, margin = 0) => (GROUND_IDS.some(i => inIsle(i, x, y, margin)) || onBridge(x, y)) && (margin < 60 || !standAt(x, y)); // (with room to spare: not in the foot of a tree either)
/** On one of the clouds hanging over it (you only get up there by a gas vent). */
export function cloudAt(x, y, margin = 0) {
  for (const i of CLOUD) if (inIsle(i, x, y, margin)) return true;
  return false;
}

export function onBridge(x, y) {
  return BRIDGES.some(([a, b]) => {
    const [ax, ay] = ISLES[a], [bx, by] = ISLES[b];
    if (x < Math.min(ax, bx) - 50 || x > Math.max(ax, bx) + 50 || y < Math.min(ay, by) - 50 || y > Math.max(ay, by) + 50) return false;
    const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x - ax - vx * t, y - ay - vy * t) < 46;
  });
}

export const atCloudEdge = (x, y) => [0, 1, 2, 3, 4, 5, 6, 7].some(k => !cloudAt(x + Math.cos(k * 0.785) * 90, y + Math.sin(k * 0.785) * 90, 18)); // is there open sky within a short step?
export const walkable = (x, y, layer) => (layer === 'cloud' ? cloudAt(x, y, 18) : groundAt(x, y, 18) && !standAt(x, y));

/** A spot drawn on the small sheet, moved with its island `i`. */
export const BERRIES = [at0(-0.45, -0.35), at0(0.3, 0.55), at0(-0.5, 0.4), at0(0.1, -0.62), at0(0.55, -0.3)];
const [RX, RY] = at0(0.6, 0.12);
export const ROOST = { x: RX, y: RY };
/** The Parade Dragon's perch, a little way from the Cloudwing's. Take one, and the other is furious and leaves. */
export const DRAGON_READY = true;
export const MOUNTS_ON = false; // riding is switched off for now: no Cloudwing and no Parade Dragon to tame or climb on // the Parade Dragon is off until its picture is approved
export const DROOST = { x: RX + 250, y: RY + 10 };
const skyCityDone = ws => { const w = Works.grow(ws); return w.step >= Works.STEPS.length - 1; };
const MOUNTS = { bird: ['THE CLOUDWING', 'dragon'], dragon: ['THE PARADE DRAGON', 'bird'] };
// a pond with a sandy shore, and the paths worn between the ship, the berries and the roost
export const POND = (([x, y]) => ({ x, y, rx: 430, ry: 270 }))(at0(-0.28, -0.02));
export const PATHS = [[PAD.x, PAD.down], ...BERRIES, [ROOST.x, ROOST.y]].slice(1).map(p => [[PAD.x, PAD.down], p]);

// ---- landmarks to find: [name, what you notice] ----
export const WONDER_KINDS = [
  ['SKY BONES', 'Ribs as long as bridges. Something this big once flew, and came down here to stop.'],
  ['SINGING CRYSTAL', 'It hums one note when the wind is east and another when it is west.'],
  ['RAIN POOL', 'The pool never empties and never overflows. Small things drink from it in turns.'],
  ['GREAT NEST', 'Eggs the size of your helmet, still warm. Whatever laid them is circling very high up.'],
  ['GRANDFATHER TREE', 'The oldest thing on this island. Its roots go right through and hang out of the bottom.'],
  ['WIND ARCH', 'The wind cut this hole itself, over longer than your people have had fire.'],
  ['GAS SPOUT', 'The island breathes out here. That is what keeps it up.'],
  ['FALLEN PLUME', 'A single feather taller than you. You hope its owner has finished moulting.'],
  ['LAMP CAPS', 'Fungus that glows brighter just before lightning. Things come to it to hide.'],
  ['SKY STONE', 'It fell from further out than the giant. It is still colder than everything round it.'],
  ['CLOUD BLOOM', 'A flower that opens only above the weather, and has never once seen rain.'],
  ['GLASS FORK', 'Lightning struck the same spot a thousand times and left it standing there in glass.'],
];
export const WONDERS = [];
for (let k = 0; k < 7; k++) { // spread round the island
  const a = 0.5 + k * Math.PI * 2 / 7, f = 0.58 + lot(k, 5) * 0.12, [x, y] = at0(Math.cos(a) * f, Math.sin(a) * f);
  WONDERS.push({ x, y, kind: (k * 5) % WONDER_KINDS.length, chain: 0 });
}
for (const [ci, kind] of [[4, 10], [6, 5]]) { // out on the clouds
  const [x, y] = ISLES[1 + ci]; // (the first cloud is isle 1)
  WONDERS.push({ x, y, kind, chain: 0, cloud: true });
}

// ---- the creatures that took to the air. [name, what you notice] ----
export const SPECIES = [
  ['PUFFMOTH', 'It is mostly air and fur. When it is frightened it simply lets go of the ground and goes up.'],
  ['NEEDLEBILL', 'It never lands. It sleeps on the wing and drinks rain on the way past.'],
  ['SKYRAY', 'A living sail as wide as a house. It steers by tipping one edge into the wind.'],
  ['LANTERN JELLY', 'A bag of warm gas that glows when lightning is near. It hunts with the threads underneath.'],
  ['SAIL SERPENT', 'Long, thin and finned all down its sides. It swims through the cloud as if it were water.'],
  ['SEEDWHALE', 'Slow and enormous, with a garden growing on its back. It does not seem to know.'],
  ['THUNDERBEAK', 'It carries the storm in its crest and snaps it shut like a jaw.'],
  ['PINWHEEL', 'Five arms and one eye in the middle. It spins to stay up and is never dizzy.'],
  ['DUSTWINGS', 'Not one animal but a hundred, all agreeing with each other about where to go.'],
  ['SNAILOON', 'A snail that filled its own shell with gas and has not been down since.'],
  ['GLASSFLY', 'You can see its lunch, its heart and the cloud behind it, all at once.'],
  ['TWIN KITE', 'Two creatures joined by one long cord. They have clearly had arguments.'],
  // the life of the clouds, found nowhere else (kinds 12 to 14)
  ['GLIMMERLING', 'A bubble of warm gas with a lamp inside. It drifts after the brightest thing near, which is usually you, and goes shy when you reach out.'],
  ['TUMBLEBLOOM', 'A ball of soft fronds that rolls along the cloud and opens like a flower wherever it stops. Nobody has seen it stay open for long.'],
  ['SHEETFOLD', 'A creature as flat as a page. It folds itself smaller to cross a gap, and opens again on the far side with a faint click.'],
  ['LANTERNROOT', 'A pale stalk rooted in the cloud, with a blue bulb for a head. It sways, and glows brighter when something warm walks up to it.'],
  ['HALOWORM', 'A chain of soft rings that floats rather than crawls. The gold halo over its head is not part of it: it is a separate thing that follows, and nobody knows what it is.'],
  ['HYMNSTACK', 'Seven discs balanced one on another, each marked with a different rune. When someone stands near, the runes light one by one, in an order that sounds a little like singing.'],
  ['PALEMOTES', 'Not one creature but sixty tiny ones, flying in a ring round a leader that is no bigger than the rest.'],
  ['KNOTSPIRIT', 'A ribbon of pastel light tied in a three-lobed knot, with one eye where the lobes cross. It turns slowly, and has been turning, as far as anyone can tell, forever.'],
  // the life of the marsh and the glass island (kinds 20 to 25), on the ground
  ['BOGLET', 'A round green frog-thing that lives in the shallows. It puffs its pink throat when you come near and, if you come nearer, leaves in three big hops.'],
  ['LANTERN MOTH', 'It carries a small lamp where its middle should be, and lights the reeds one at a time, as if checking that they are still there.'],
  ['MIRE STRIDER', 'A pale dome on six long legs that walks on the surface of the water without a ripple. It watches with one blue lamp and has never once looked down.'],
  ['PANE CRAWLER', 'A flat hexagon of living glass that creeps over the island on six small feet. You can see its glowing heart through its back.'],
  ['CHIME WISP', 'Three small glass bells that float together on threads of light. They ring whenever the wind is wrong, which is often.'],
  ['PRISMKIN', 'A little faceted creature that is clearly a crystal, and equally clearly would like you to think it is not. It hops, and the light hops with it.'],
];

/** Each one out there: [species, home x, home y, how far it ranges, speed]. The first five live round the landing. */
export const FLIERS = []; // for now the whole planet has only one animal: the Nimbuswing, pushed below
// the cloud life: two or three of each on the clouds, never on the ground
for (const [ci, kind] of [[3, 15], [9, 16], [6, 17], [12, 19]]) {
  const [x, y, rx] = ISLES[1 + ci];
  FLIERS.push(kind === 15 || kind === 17 ? [kind, x, y, 0, 0] : [kind, x, y, Math.round(rx * 0.55), 0.0022 + lot(ci, kind) * 0.002]); // the Lanternroot is rooted, the Haloworms drift
}
CHAINS.forEach((_, c) => {
  if (c < 4) return;
  const mine = ISLES.filter(isle => isle[4] === c);
  for (let k = 0; k < 3; k++) {
    const kind = k === 0 ? 5 + (c - 4) % 7 : k === 1 ? 5 + (c + 2) % 7 : (c * 3) % 5;
    const [x, y, rx] = mine[(k * 2) % mine.length];
    FLIERS.push([kind, x, y, Math.round(rx * (0.5 + k * 0.2)), 0.002 + lot(c, k) * 0.005]);
  }
});

// the life of the marsh and of the glass island: [kind, home x, home y, how far it ranges] (each wanders round its home)
for (const [kind, x, y, r] of [
  [20, 13400, 17000, 500], [20, 14800, 17800, 450], [20, 13000, 18200, 400], [20, 15200, 16800, 450], [20, 14000, 16500, 380],
  [21, 14000, 16600, 700], [21, 15000, 17500, 650], [21, 13300, 17600, 600], [21, 14600, 16400, 500], [21, 13700, 18100, 500],
  [22, 13800, 17900, 600], [22, 14900, 16900, 600], [22, 14400, 17400, 400],
  [23, 25000, 17000, 700], [23, 27200, 17800, 700], [23, 26000, 18300, 600], [23, 27500, 16500, 600], [23, 25400, 16200, 500],
  [24, 25500, 16500, 900], [24, 26800, 17200, 900], [24, 24800, 17800, 600], [24, 27800, 17500, 700],
  [25, 26300, 17000, 600], [25, 25100, 17600, 500], [25, 27300, 16800, 600], [25, 26400, 18100, 500],
]) FLIERS.push([kind, x, y, r, 0.0028 + lot(x, kind) * 0.0035]);

/** The kinds of flier that live in the sky as it is now. */
export const KINDS = [...new Set(FLIERS.map(f => f[0]))];
export const CLOUD_KINDS = [15, 16, 17, 19];
export const GROUND_KINDS = [20, 21, 22, 23, 24, 25];
export const inMarsh = (x, y) => inIsle(MARSH, x, y, 0);
export const onGlass = (x, y) => inIsle(GLASS, x, y, 0);

export function flierAt(k, tick, ws) {
  const [, x, y, r, speed] = FLIERS[k], t = tick * speed + k * 2.1, c = ws?.cl?.[k]; // c: how it has been moved by whoever is near
  if (c?.held && tick < c.held.until) return { x: c.held.x, y: c.held.y, flip: Math.sin(t) > 0 }; // stopped dead by an ability
  return { x: x + Math.cos(t) * r + (c?.ox ?? 0), y: y + Math.sin(t * 1.7) * r * 0.45 + (c?.oy ?? 0), flip: Math.sin(t) > 0 };
}

// ---- sky samples: bits of the planet to pick up and keep (they go to the bag like any planet's samples) ----
export const SAMPLE_IDS = ['sample_cloud_bloom', 'sample_orchard_amber', 'sample_storm_glass', 'sample_gas_pearl'];
export const SAMPLE_NAMES = ['CLOUD BLOOM', 'ORCHARD AMBER', 'STORM GLASS', 'GAS PEARL'];
Object.assign(ITEMS, {
  sample_cloud_bloom: ['Cloud bloom', 'A flower that only opens above the weather. Its petals are so light that it floats a hand off the table.'],
  sample_orchard_amber: ['Orchard amber', 'Sap from the orchard trees that set hard round a fruit fly. The fly looks perfectly content.'],
  sample_storm_glass: ['Storm glass', 'A rod of glass that lightning made and left standing. It hums when the wind turns east.'],
  sample_gas_pearl: ['Gas pearl', 'A pearl of the planet\'s own gas, caught in a skin of lagoon water. It tugs gently upward in your hand.'],
});
/** Where they lie: a couple on every island, two kinds to a chain, so getting all four means leaving the landing isles. */
export const SNODES = [];
ISLES.forEach(([x, y, rx, ry, c], i) => {
  if (CLOUD.has(i)) { SNODES.push({ x: Math.round(x + rx * 0.2), y: Math.round(y), kind: i % 4, cloud: true }); return; } // one on each cloud
  const n = SOLO ? 12 : rx > 800 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const a = SOLO ? k * 6.28 / n + lot(i, 50 + k) * 0.4 : lot(i, 50 + k) * 6.28, f = 0.3 + lot(i, 60 + k) * 0.35;
    SNODES.push({ x: Math.round(x + Math.cos(a) * rx * f), y: Math.round(y + Math.sin(a) * ry * f), kind: SOLO ? k % 4 : (c + k % 2) % 4 });
  }
});

// ---- gas vents: the island breathes out now and then. Stand on one when it does and it throws you up to the clouds. ----
export const GEYSERS = [[0.78, 0.35, 1], [-0.12, -0.85, 10], [-0.85, 0.1, 12], [0, 0.85, 14]].map(([fx, fy, to]) => { const [x, y] = at0(fx, fy); return { x, y, to: [ISLES[to][0], ISLES[to][1]] }; });
export const GEYSER_PERIOD = 720, LAUNCH = 80, FALL = 230;
/** Each vent is quiet, then rumbles and bubbles for a couple of seconds, then erupts. They are not all in step. */
export function geyser(i, tick) {
  const t = (tick + i * 211) % GEYSER_PERIOD;
  return t >= 600 ? { erupting: true, u: (t - 600) / (GEYSER_PERIOD - 600) } : t >= 480 ? { warn: true, u: (t - 480) / 120 } : { rest: true };
}

// ---- the bare rock and what stands on the islands: wind-worn stones, sail trees, masts, pods, lightning glass ----
export const FEET = 26; // a person's feet are this far under (x, y)
/** [kind, x, y, variant]: the big ones, put where they are by hand. (x, y) is the middle of the foot. */
const GIANTS = [
  ['sailG', 19990, 16770, 0], ['mast', 20730, 16560, 0], ['ringG', 21560, 17330, 0], ['harpG', 19960, 17640, 0], ['sailG', 20180, 18420, 1], ['hookG', 19060, 16820, 0], ['mast', 21560, 18220, 1], ['mesaG', 20960, 15640, 0], ['mesaG', 19560, 15900, 1],
  ['podG', 14330, 17130, 0], ['podG', 14860, 16480, 1], ['podG', 12960, 17080, 2], ['podG', 13760, 18230, 0], ['stilt', 15560, 17060, 0], ['stilt', 13480, 16500, 1],
  ['archG', 24560, 16900, 0], ['fulgG', 26330, 16890, 0], ['fulgG', 27780, 17820, 1], ['fulgG', 25330, 18240, 2], ['archG', 27620, 16290, 1],
];
for (const [k, [x, y]] of GEYSERS.map(v => [v.x, v.y]).entries()) GIANTS.push(['chimG', x - 96, y - 104, k % 2], ['chim', x + 70, y - 96, k], ['chim', x + 158, y - 20, k + 1], ['chim', x - 176, y + 4, k + 2]);
/** Where a thing's foot is solid: [offset of the middle, half width, depth back from the foot]. */
const FOOT = { sailG: [[0, 54, 34]], sail: [[0, 26, 22]], pine: [[0, 22, 18]], kite: [[0, 20, 16]], hook: [[0, 46, 28]], hookG: [[0, 92, 44]], ringG: [[0, 118, 44]], ring: [[0, 60, 30]], mesa: [[0, 92, 50]], mesaG: [[0, 170, 84]], harpG: [[-96, 22, 18], [96, 22, 18]], harp: [[-44, 14, 12], [44, 14, 12]], mast: [[0, 22, 18]], chimG: [[0, 56, 34]], chim: [[0, 30, 22]],
  podG: [[0, 52, 34]], pod: [[0, 26, 20]], stilt: [[0, 62, 30]], fulgG: [[0, 50, 32]], fulg: [[0, 26, 20]], sheet: [[0, 54, 22]], archG: [[-150, 44, 28], [150, 38, 28]], spire: [[0, 34, 22]] };
/** Boardwalks of the marsh, laid from where the rope bridge lands: planks you walk on dry. */
export const BOARDS = [[[16360, 17266], [15640, 17240], [15020, 17390], [14520, 17290], [14080, 17360], [13420, 17470], [12860, 17260]], [[15020, 17390], [14900, 16900], [14640, 16620]], [[14080, 17360], [14130, 17820], [14480, 18160]], [[13420, 17470], [13330, 17960]]];
const offLine = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy))); return Math.hypot(x - a[0] - vx * u, y - a[1] - vy * u); };
export const offBoards = (x, y) => { if (x < 12600 || x > 16700 || y < 16400 || y > 18400) return 999; let d = 999; for (const w of BOARDS) for (let i = 1; i < w.length; i++) d = Math.min(d, offLine(x, y, w[i - 1], w[i])); return d; };
export const offPaths = (x, y) => { let d = 9999; for (const [a, b] of PATHS) d = Math.min(d, offLine(x, y, a, b)); return d; };
const byShip = (x, y, m) => Math.abs(x - PAD.x) < 210 + m && ((y > PAD.y - 110 - m && y < PAD.y + 230 + m) || (y > PAD.down - 190 - m && y < PAD.down + 150 + m));
/** Bare rock on the landing isle, in low steps you can walk up: 0 is grass, 1 to 4 are shelves lying on one another. */
export function shelf(x, y) {
  const [, iy] = ISLES[0]; let v = fbm(x, y * 1.7, 640, 141) + (fbm(x, y * 1.7, 210, 143) - 0.5) * 0.13 + Math.max(0, Math.min(1, (iy - 700 - y) / 700)) * 0.13;
  for (const [k, a, b] of GIANTS) { const r = k === 'ringG' ? 420 : k === 'hookG' ? 360 : k === 'mesaG' ? 520 : k === 'chimG' ? 380 : 0; if (r) { const q = Math.hypot(x - a, (y - b) * 1.6) / r; if (q < 1) v += (1 - q) * 0.22; } }
  if (Math.abs(x - PAD.x) < 700) { const q = Math.min(Math.hypot((x - PAD.x) / 640, (y - PAD.y) / 420), Math.hypot((x - PAD.x) / 640, (y - PAD.down) / 420)); if (q < 1) v -= (1 - q) * 0.3; }
  return v < 0.61 ? 0 : Math.min(4, 1 + Math.floor((v - 0.61) / 0.042));
}
let stands = null, near = null;
const CELL = 400;
/** Everything that stands on the three islands: { k, v, x, y }. The same every visit. */
export function standsOf() {
  if (stands) return stands;
  stands = GIANTS.map(([k, x, y, v]) => ({ k, x, y, v, big: true }));
  const clear = (x, y, i, r) => {
    if (rim(i, x, y) < 90 + r || onBridge(x, y) || onBridge(x, y - 70) || onBridge(x, y + 70)) return false;
    if (stands.some(s => Math.hypot(s.x - x, (s.y - y) * 1.3) < (s.big ? 230 : 96) + r)) return false;
    if (i === 0) return offPaths(x, y) > 90 + r && !byShip(x, y, 60 + r) && Math.hypot(x - Aero.DOCK.x, y - Aero.DOCK.y) > 260 + r && !BERRIES.some(b => Math.hypot(b[0] - x, b[1] - y) < 130 + r) && Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry) > 1.12 && !GEYSERS.some(v => Math.hypot(v.x - x, v.y - y) < 300 + r);
    if (i === MARSH) return offBoards(x, y) > 80 + r && marshWet(x, y) < 2;
    return true;
  };
  for (const i of GROUND_IDS) { // in stands, with calm between: one kind to a group, and a stray or two
    const [ix, iy, rx, ry] = ISLES[i], step = i === MARSH ? 500 : 640;
    for (let b = Math.floor((iy - ry * 1.2) / step); b * step < iy + ry * 1.2; b++) for (let a = Math.floor((ix - rx * 1.2) / step); a * step < ix + rx * 1.2; a++) {
      const h = lot(a, b + 7), gx = (a + 0.15 + lot(b, a) * 0.7) * step, gy = (b + 0.15 + lot(a * 3, b) * 0.7) * step; if (h > 0.84) continue;
      const rock = i === 0 && shelf(gx, gy) > 0, list = i === MARSH ? ['pod', 'stilt', 'pod', 'pod'] : i === GLASS ? ['fulg', 'sheet', 'spire', 'fulg'] : rock ? ['hook', 'mesa', 'ring', 'hook'] : ['sail', 'pine', 'kite', 'pine', 'sail', 'harp'], kind = list[Math.floor(lot(a + 40, b) * list.length)], many = kind === 'harp' ? 1 : kind === 'ring' || kind === 'mesa' || kind === 'stilt' ? 2 : 3 + Math.floor(lot(b + 9, a) * 3);
      for (let n = 0; n < many; n++) {
        const an = n * 2.4 + h * 6, far = n ? 90 + lot(n, a + b) * 120 : 0, x = Math.round(gx + Math.cos(an) * far * 1.4), y = Math.round(gy + Math.sin(an) * far), k = n === many - 1 && many > 3 ? list[(Math.floor(h * 97) + n) % list.length] : kind;
        if (clear(x, y, i, k === 'mesa' ? 60 : k === 'harp' ? 40 : 0) && (i !== 0 || (shelf(x, y) > 0) === rock)) stands.push({ k, x, y, v: Math.floor(lot(x, y) * 5) });
      }
    }
  }
  near = new Map(); for (const s of stands) { const key = Math.floor(s.x / CELL) * 1000 + Math.floor(s.y / CELL); (near.get(key) ?? near.set(key, []).get(key)).push(s); }
  return stands;
}
/** Would you be standing in the foot of one of them? (x, y) is a person; the glass and stone are only solid where they meet the ground. */
export function standAt(x, y) {
  if (!near) standsOf(); const Y = y + FEET, a = Math.floor(x / CELL), b = Math.floor(Y / CELL);
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const s of near.get(i * 1000 + j) ?? []) for (const [dx, w, d] of FOOT[s.k]) if (Math.abs(x - s.x - dx) < w + 9 && Y > s.y - d && Y < s.y + 5) return true;
  return false;
}
/** Water to wade in: the marsh, and the pond on the landing isle. 0 dry, 1 shallow, 2 deep. */
export function wetAt(x, y) {
  if (x > POND.x - POND.rx && x < POND.x + POND.rx && y > POND.y - POND.ry && y < POND.y + POND.ry) { const q = pondAt(x, y); return q < 0.5 ? 2 : q < 0.74 ? 1 : 0; }
  return x < 17400 && inMarsh(x, y) ? marshWet(x, y) : 0;
}
export const pondAt = (x, y) => Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry) + (fbm(x, y, 130, 151) - 0.5) * 0.34;

const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const picked = ws => ws.berry.filter(Boolean).length;
const count = list => list.filter(Boolean).length;

/** A save from the smaller sky has shorter lists: fill them out. */
function grown(ws) {
  while (ws.reached.length < CHAINS.length) ws.reached.push(false);
  while (ws.seen.length < SPECIES.length) ws.seen.push(false);
  ws.found ??= [];
  ws.got ??= {};
  ws.cl ??= {};
  ws.rode ??= false;
  ws.floated ??= false;
  ws.kinds ??= [false, false, false, false];
}

/** What E would do just now, nearest need first. */
// the collectable wonders and sky samples were taken out on request, so Stormloom starts bare
WONDERS.length = 0; SNODES.length = 0;

function inReach(state, ws, player) {
  const deep = Works.reach(state, ws, player); // the story, the hatches and the Works under the city
  if (deep || Works.below(player.y)) return deep;
  const up0 = Aero.reach(state, player); // the sky city, and the cable up to it
  if (up0 || player.ride || player.hop || player.y < Aero.SKYLINE) return up0;
  if (player.launch || player.layer === 'float') return null; // you are in the air
  const up = player.layer === 'cloud', lift = up ? CLOUD_H : 0;
  for (let k = 0; k < FLIERS.length; k++) {
    const kind = FLIERS[k][0];
    if (ws.seen[kind] || (kind >= 12 && kind < 20 && !up) || (kind >= 20 && up)) continue; // the cloud life is only up on the clouds, the marsh and glass life only on the ground
    const f = flierAt(k, state.tick, ws);
    if (dist(player, f.x, f.y) < 190) return { kind: 'watch', k, x: f.x, y: f.y - (kind >= 12 && kind < 20 ? CLOUD_H : 0) };
  }
  if (player.sky) return { kind: 'land', x: player.x, y: player.y };
  for (let i = 0; i < SNODES.length; i++) {
    if (!ws.got[i] && !!SNODES[i].cloud === up && dist(player, SNODES[i].x, SNODES[i].y) < 80) return { kind: 'sample', i, x: SNODES[i].x, y: SNODES[i].y - (SNODES[i].cloud ? CLOUD_H : 0) };
  }
  for (let i = 0; i < WONDERS.length; i++) {
    const w = WONDERS[i];
    if (!ws.found?.includes(i) && !!w.cloud === up && dist(player, w.x, w.y) < 150) return { kind: 'wonder', i, x: w.x, y: w.y - (w.cloud ? CLOUD_H : 0) };
  }
  if (up && atCloudEdge(player.x, player.y)) return { kind: 'jump', x: player.x, y: player.y - lift }; // you can only step off at the edge of a cloud
  for (let i = 0; i < BERRIES.length; i++) {
    if (!ws.berry[i] && dist(player, ...BERRIES[i]) < 90) return { kind: 'berry', i, x: BERRIES[i][0], y: BERRIES[i][1] };
  }

  if (MOUNTS_ON && !ws.tamed && dist(player, ROOST.x, ROOST.y) < 130) return { kind: 'tame', which: 'bird', x: ROOST.x, y: ROOST.y };
  if (MOUNTS_ON && DRAGON_READY && !ws.tamed && dist(player, DROOST.x, DROOST.y) < 130) return { kind: 'tame', which: 'dragon', x: DROOST.x, y: DROOST.y };
  if (MOUNTS_ON && ws.tamed && ws.lost && !ws.regained && skyCityDone(ws)) { const at = ws.lost === 'bird' ? ROOST : DROOST; if (dist(player, at.x, at.y) < 130) return { kind: 'regain', which: ws.lost, x: at.x, y: at.y }; }

  if (MOUNTS_ON && ws.tamed && dist(player, ws.bird.x, ws.bird.y) < 150) return { kind: 'mount', x: ws.bird.x, y: ws.bird.y };
  return null;
}

/** The cloud life notices you. Each kind has its own way: some come close, some keep away, some just change. */
function react(state, ws, out) {
  const up = out.filter(p => p.layer === 'cloud');
  FLIERS.forEach(([kind, hx, hy, range], k) => {
    if (kind < 12) return;
    const c = ws.cl[k] ??= { ox: 0, oy: 0, mood: 0 }, f = flierAt(k, state.tick, ws);
    let near = null, d = 1e9;
    for (const p of kind >= 20 ? out.filter(q => !q.layer && !q.sky && !q.launch) : up) { const e = dist(p, f.x, f.y); if (e < d) { d = e; near = p; } }
    const ux = near ? (near.x - f.x) / (d || 1) : 0, uy = near ? (near.y - f.y) / (d || 1) : 0;
    let vx = 0, vy = 0, want = 0;
    if (near && d < 520) {
      if (kind === 12) { want = d < 380 ? 1 : 0; if (d > 150) { vx = ux * 1.3; vy = uy * 1.3; } else { vx = -ux * 2.6; vy = -uy * 2.6; } } // follows the light, then goes shy
      else if (kind === 13) { want = d < 300 ? 1 : 0; if (d < 220) { vx = -ux * 0.9; vy = -uy * 0.9; } } // opens, and rolls off
      else if (kind === 14) { want = d < 260 ? 1 : 0; if (d < 240) { vx = -ux * 1.1; vy = -uy * 1.1; } } // folds up and slips away
      else if (kind === 15) want = d < 300 ? 1 : 0; // rooted: it only glows and turns to look
      else if (kind === 16) { want = d < 260 ? 1 : 0; if (d > 130) { vx = ux * 0.9; vy = uy * 0.9; } } // likes company
      else if (kind === 17) want = d < 240 ? 1 : 0; // rings
      else if (kind === 18) { want = d < 360 ? 1 : 0; if (d > 110) { vx = ux * 1.1; vy = uy * 1.1; } } // gathers round you
      else if (kind === 19) want = d < 300 ? 1 : 0; // unties, reaching
      else if (kind === 20) { want = d < 300 ? 1 : 0; if (d < 190) { vx = -ux * 2.2; vy = -uy * 2.2; } } // puffs its throat, then hops away
      else if (kind === 21) { want = d < 380 ? 1 : 0; if (d > 160) { vx = ux * 0.9; vy = uy * 0.9; } } // drawn to you
      else if (kind === 22) { want = d < 260 ? 1 : 0; if (d < 200) { vx = -ux * 0.7; vy = -uy * 0.7; } } // steps off, never hurrying
      else if (kind === 23) { want = d < 260 ? 1 : 0; if (d > 120) { vx = ux * 0.8; vy = uy * 0.8; } } // creeps up to look
      else if (kind === 24) want = d < 420 ? 1 : 0; // rings
      else if (kind === 25) { want = d < 280 ? 1 : 0; if (d < 150) { vx = -ux * 1.6; vy = -uy * 1.6; } } // shy
    } else { vx = -c.ox * 0.01; vy = -c.oy * 0.01; } // nobody near: it drifts back home
    if (state.tick < (c.stay ?? 0)) { vx = 0; vy = 0; } // one you have just dragged over stays put a moment, then wanders home
    c.ox += vx; c.oy += vy;
    const m = Math.hypot(c.ox, c.oy), cap = range * 0.7;
    if (m > cap && c.stay === undefined) { c.ox *= cap / m; c.oy *= cap / m; }
    else if (m <= cap) delete c.stay;
    c.mood += (want - c.mood) * 0.06;
  });
}

/** Auto play does not fly: it is simply given what the notepad asks for. */
export function stormAuto(ws) {
  grown(ws);
  ws.berry = ws.berry.map(() => true);
  ws.tamed = true; ws.mount ??= 'bird';
  ws.kinds = [true, true, true, true];
  ws.rode = ws.floated = ws.city = true;
  Aero.grow(ws);
  Works.finish(ws);
  ws.reached = ws.reached.map(() => true);
  ws.seen = ws.seen.map(() => true);
}

export const stormloom = {
  name: 'Stormloom',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  skyline: Aero.SKYLINE,
  create: () => ({ berry: BERRIES.map(() => false), tamed: false, bird: { x: ROOST.x, y: ROOST.y, flip: false }, reached: CHAINS.map((_, c) => c === 0), seen: SPECIES.map(() => false), found: [], got: {}, kinds: [false, false, false, false] }),

  solid(ws, x, y, player) {
    if (player?.ride) return false;
    if (Works.below(y)) return !Works.open(x, y);
    if (y < Aero.SKYLINE) return player?.sky ? true : !Aero.open(x, y); // the city: no wings reach it, only the cable
    if (x < 40 || x > MW - 40 || y > MH - 40) return true;
    return player?.sky || player?.launch || player?.layer === 'float' ? false : !walkable(x, y, player?.layer);
  },
  free: (ws, player) => !!player.ride || !!player.sky || !!player.launch || player.layer === 'float',
  speed: (ws, player) => Works.slowed(player) * (Works.below(player.y) ? 2.4 : player.y < Aero.SKYLINE ? Aero.glide(player) : !player.layer && !player.sky && !player.launch ? [1, 0.62, 0.45][wetAt(player.x, player.y)] : 1), // wading is slow work
  heavy: (ws, player) => (player.sky ? 0.02 : 0), // it carries on gliding when you let go

  // a bird is not a pair of legs: you only ask it which way. It banks round in a wide curve, takes a while to get
  // going and longer to stop, surges with each wing beat and gets pushed about by the wind.
  slide(ws, player, x, y) {
    if (player.layer === 'float') { // drifting down under a puff of gas: slow, steerable, pushed a little by the air
      const k = player.keys, t = player.fall?.t ?? 0;
      return [player.x + (k?.x ?? 0) * 2.6 + Math.sin(t * 0.03) * 0.5, player.y + (k?.y ?? 0) * 2.6 + Math.cos(t * 0.02) * 0.3];
    }
    if (!player.sky) return null;
    const w = player.wing ??= { a: player.face === 'left' ? Math.PI : 0, v: 0, t: 0 }, k = player.keys;
    w.t++;
    if (k && (k.x || k.y)) {
      const off = Math.atan2(k.y, k.x) - w.a, turn = Math.atan2(Math.sin(off), Math.cos(off));
      w.a += Math.max(-0.03, Math.min(0.03, turn));
      // the longer you hold a straight line the faster it goes: it is a very big sky
      const top = Math.abs(turn) > 1.6 ? 7 : Math.abs(turn) > 0.4 ? 12 : 24;
      w.v += (top - w.v) * (top > w.v ? 0.012 : 0.03);
    } else w.v *= 0.98;
    player.face = Math.cos(w.a) < 0 ? 'left' : 'right';
    const beat = 1 + Math.sin(w.t * 0.18) * 0.18;
    return [player.x + Math.cos(w.a) * w.v * beat + Math.sin(w.t * 0.021) * 1.1,
      player.y + Math.sin(w.a) * w.v * beat + Math.cos(w.t * 0.016) * 0.9];
  },

  arrive(state, ws, player) {
    grown(ws);
    delete player.sky;
    delete player.lift;
    delete player.wing;
    delete player.layer;
    delete player.launch;
    delete player.fall;
    delete player.ride;
    delete player.game;
    delete player.peek;
    delete player.post;
    delete player.hop;
    tell(player, 'STORMLOOM: there is no ground here. Islands hang in the clouds, and everything that lives on them learned to fly.',
      'Bridges join the islands of a chain. Some chains lie out in the open sky, past the last bridge.',
      
      'One island to start with: berries, a pond, and the gas vents. Rope bridges lead west to a lantern marsh and east to a big island of glass.',
      'Gas vents breathe out round the rim. Stand on one when it erupts and it will throw you up to the clouds. At the edge of a cloud, press E to jump off and float softly back down.',
      'North-east of your rocket a bubble car hangs on a cable. It goes up to a city that someone built in the sky.');
  },
  walked() {},
  /** The choice after a boss: take its power into Cloud Shot, or not. */
  command(state, ws, player, c) {
    if (c.type === 'choose' && player.choice?.id === 'cloudkind') { // which kind of cloud shot, before the battle
      const w = Works.grow(ws), k = player.kit ??= { slots: ['slash', 'dash'], cool: [0, 0, 0], n: 0 };
      if (c.k === 0) { player.choice = null; player.cloudStep = w.step; }
      else { const i = Math.max(0, Works.CLOUD_KINDS.findIndex(q => q[0] === (k.cloud ?? null))); k.cloud = Works.CLOUD_KINDS[(i + 1) % Works.CLOUD_KINDS.length][0]; ask(player, 'cloudkind', Works.cloudKindText(player), 'USE THIS ONE', 'NEXT KIND'); }
      return true;
    }
    if (c.type !== 'choose' || player.choice?.id !== 'absorb') return false;
    player.choice = null;
    const w = Works.grow(ws), id = w.pending.shift();
    if (c.k === 0 && id) {
      ws.cloudPowers = [id]; // (only the newest power: it takes the place of the last)
      player.notice = 'CLOUD SHOT TAKES ' + Works.CLOUD_POWERS[id][0]; player.noticeId = (player.noticeId ?? 0) + 1;
    }
    return true;
  },

  tick(state, ws, out) {
    grown(ws);
    for (const p of Object.values(state.players)) if ((p.sky || p.layer || p.launch) && p.area !== 'planet') { delete p.sky; delete p.lift; delete p.wing; delete p.layer; delete p.launch; delete p.fall; }
    for (const p of out) {
      if (Aero.riding(ws, p)) continue; // on the cable, in a tube, mid-bounce or on the wheel
      if (p.y < Aero.SKYLINE) { // up in the city: the islands' rules do not apply
        delete p.sky; delete p.wing; delete p.layer; delete p.launch; delete p.fall; p.lift = 0;
        if (Works.below(p.y)) { if (!p.hover?.on && p.power?.kind !== 'float' && !Works.open(p.x, p.y)) [p.x, p.y] = Works.LADDERS[2]; continue; }
        if (!p.hover?.on && !Aero.inCity(p.x, p.y)) { p.x = Aero.PORT.x; p.y = Aero.PORT.y - 60; }
        Aero.play(state, ws, p);
        continue;
      }
      if (p.x > MW - 60 || p.y > MH - 60) { p.x = PAD.x; p.y = PAD.down + 60; delete p.sky; delete p.lift; delete p.wing; } // (a save from the bigger sky)
      const winged = state.progress?.took === 'wings' && p.worn;
      if (p.sky) p.lift = 34 + Math.round(Math.sin(state.tick * 0.09) * 5);
      else if (p.launch) { // thrown up by a vent: a high arc to the cloud, no steering
        const f = p.launch, u = Math.min(1, ++f.t / LAUNCH);
        p.x = f.x0 + (f.x1 - f.x0) * u; p.y = f.y0 + (f.y1 - f.y0) * u; p.frozen = 2;
        p.lift = Math.round(CLOUD_H * u + Math.sin(u * Math.PI) * 150);
        if (u >= 1) { delete p.launch; p.layer = 'cloud'; p.lift = CLOUD_H; ws.rode = true; say(p, 'UP ON THE CLOUDS. WALK TO THE EDGE OF THE CLOUD AND PRESS E TO JUMP OFF.'); }
        continue;
      } else if (p.layer === 'float') { // drifting down; it ends on the ground, or it carries you back over it
        const f = p.fall ??= { t: 0 }, u = Math.min(1, ++f.t / FALL);
        p.lift = Math.round(CLOUD_H * (1 - u) ** 1.3);
        if (u >= 1) {
          if (walkable(p.x, p.y, undefined) && groundAt(p.x, p.y, 72)) { delete p.layer; delete p.fall; p.lift = 0; ws.floated = true; say(p, 'A SOFT LANDING'); }
          else { p.lift = 6; const [ix, iy] = ISLES[0], d = Math.hypot(ix - p.x, iy - p.y) || 1; p.x += (ix - p.x) / d * 3; p.y += (iy - p.y) / d * 3; } // not over the ground yet: the air carries you in
        }
        continue;
      } else if (p.layer === 'cloud') {
        p.lift = CLOUD_H;
        if (!cloudAt(p.x, p.y, 0) && !p.hover?.on) { p.x = PAD.x; p.y = PAD.down + 60; delete p.layer; p.lift = 0; }
      } else {
        if (!p.hover?.on && !winged && !groundAt(p.x, p.y, 0)) { p.x = PAD.x; p.y = PAD.down + 60; } // (a save from the smaller sky)
        else if (!p.hover?.on && !winged && !walkable(p.x, p.y, undefined)) { const [ix, iy] = ISLES[0], d = Math.hypot(ix - p.x, iy - p.y) || 1; p.x += (ix - p.x) / d * 6; p.y += (iy - p.y) / d * 6; } // never stuck: if you are somehow inside the edge, you are eased back onto the island
        else if (!p.hover?.on && !winged && !state.auto) {
          for (let g = 0; g < GEYSERS.length; g++) { // standing on a vent when it erupts
            if (geyser(g, state.tick).erupting && Math.hypot(p.x - GEYSERS[g].x, p.y - GEYSERS[g].y) < 110) {
              p.launch = { t: 0, x0: p.x, y0: p.y, x1: GEYSERS[g].to[0], y1: GEYSERS[g].to[1] };
              say(p, 'THE VENT THROWS YOU UP!');
              break;
            }
          }
        }
      }
      const i = isleAt(p.x, p.y);
      if (i < 0) continue;
      const c = ISLES[i][4];
      if (!ws.reached[c]) { ws.reached[c] = true; say(p, `YOU REACHED ${CHAINS[c]}  (${count(ws.reached)} OF ${CHAINS.length})`); }
    }
    Works.rodSync(ws, out);
    Works.tick(state, ws, out.filter(p => p.y < Aero.SKYLINE && !p.ride));
    react(state, ws, out);
    // your Cloudwing comes after whoever is on foot, in big flapping hops
    const lead = out.find(p => !p.sky && !p.ride && p.y > Aero.SKYLINE);
    if (!ws.tamed || !lead) return;
    const b = ws.bird, tx = lead.x - 90, ty = lead.y - 6, d = Math.hypot(tx - b.x, ty - b.y);
    if (d > 2500) { b.x = tx - 300; b.y = ty - 200; return; } // it was never going to let you get that far
    const phase = state.tick % 55;
    if (phase === 0) b.going = d > 90; // it looks up, and only bothers if you have got away from it
    b.up = b.going && phase < 30 ? Math.round(Math.sin(phase / 30 * Math.PI) * 30) : 0;
    if (!b.going || phase >= 30 || d < 16) return;
    const step = Math.min(d, Math.max(6, d * 0.07));
    b.flip = tx < b.x;
    b.x += (tx - b.x) / d * step;
    b.y += (ty - b.y) / d * step;
  },

  target: (state, ws, player) => inReach(state, ws, player),

  use(state, ws, player) {
    grown(ws);
    const t = inReach(state, ws, player);
    if (!t) return;
    if (t.kind.startsWith('w_')) return Works.act(state, ws, player, t, tell);
    if (['ride', 'bubble', 'chat', 'keeper', 'enter', 'leave', 'sight', 'water', 'reel', 'do'].includes(t.kind)) return Aero.act(state, ws, player, t, tell);
    if (t.kind === 'watch') {
      const kind = FLIERS[t.k][0];
      ws.seen[kind] = true;
      say(player, `${SPECIES[kind][0]}  (${count(ws.seen)} OF ${SPECIES.length})`);
      tell(player, `${SPECIES[kind][0]}.`, SPECIES[kind][1]);
    } else if (t.kind === 'wonder') {
      const [name, text] = WONDER_KINDS[WONDERS[t.i].kind];
      ws.found.push(t.i);
      say(player, `${name}  (WONDER ${ws.found.length} OF ${WONDERS.length})`);
      tell(player, `${name}.`, text);
    } else if (t.kind === 'sample') {
      const kind = SNODES[t.i].kind;
      ws.got[t.i] = true;
      ws.kinds[kind] = true;
      gain(state, player, SAMPLE_IDS[kind]);
      say(player, `${SAMPLE_NAMES[kind]}  (${count(ws.kinds)} OF 4 KINDS)`);
    } else if (t.kind === 'jump') {
      player.layer = 'float';
      player.fall = { t: 0 };
      say(player, 'YOU STEP OFF AND FLOAT. STEER TO LAND ON THE ISLAND.');
    } else if (t.kind === 'berry') {
      ws.berry[t.i] = true;
      say(player, `SKYBERRIES (${Math.min(3, picked(ws))} OF 3)`);
    } else if (t.kind === 'tame') {
      if (picked(ws) < 3) return say(player, `IT SNIFFS YOUR HANDS. BRING ${3 - picked(ws)} MORE SKYBERRIES.`);
      ws.tamed = true; ws.mount = t.which ?? 'bird'; ws.lost = DRAGON_READY ? MOUNTS[ws.mount][1] : null;
      const [name] = MOUNTS[ws.mount], other = ws.lost ? MOUNTS[ws.lost][0] : '';
      say(player, name + ' IS YOUR FRIEND');
      tell(player, ws.mount === 'bird' ? 'It eats all three, hums, and tucks its head under your arm.' : 'It eats all three, ripples from head to tail, and coils round you.', 'Stand by it and press E to climb on. It has its own ideas about turning, so steer early. Press E over an island to get down.' + (other ? ' ' + other + ' saw you choose, screams, and flies off for good. Perhaps, once the city in the clouds is dealt with, it will forgive you.' : ''));
    } else if (t.kind === 'regain') {
      ws.regained = true; ws.mount = t.which;
      say(player, MOUNTS[t.which][0] + ' HAS FORGIVEN YOU');
      tell(player, 'It comes back down, still sulking a little, and lets you scratch its chin.', 'You ride it from now on, since it is the one you waited for.');
    } else if (t.kind === 'mount') {
      player.sky = true;
      player.mnt = ws.mount ?? 'bird';
      player.lift = 34;
      say(player, 'UP YOU GO. E OVER AN ISLAND TO GET DOWN.');
    } else if (cloudAt(player.x, player.y, 18)) { // the Cloudwing sets you down on a cloud
      delete player.sky; delete player.wing; delete player.drift;
      player.layer = 'cloud'; player.lift = CLOUD_H;
      ws.bird.x = player.x - 90; ws.bird.y = player.y;
    } else if (!walkable(player.x, player.y)) {
      say(player, 'NOTHING BUT AIR BELOW. FLY OVER THE ISLAND FIRST.');
    } else {
      delete player.sky;
      delete player.lift;
      delete player.wing;
      delete player.drift;
      ws.bird.x = player.x - 90;
      ws.bird.y = player.y;
    }
  },

  objectives: ws => {
    Aero.grow(ws);
    const round = [0, 1, 2, 3, 4].filter(k => ws.seen[k]).length;
    return [
      ...(ws.city && Works.goal(ws) ? [Works.goal(ws)] : []),
      [ws.city ? 'RIDE THE BUBBLE CAR TO THE SKY CITY: DONE' : 'RIDE THE BUBBLE CAR UP TO THE SKY CITY', !!ws.city],
      ...(ws.city ? [[`EXTRA: SKY PEARLS ${ws.pearls.length}/${Aero.PEARLS.length}`, ws.pearls.length >= Aero.PEARLS.length, true], [`EXTRA: THE FIVE GREAT SIGHTS (${ws.sights.length}/${Aero.MARKS.length})`, ws.sights.length >= Aero.MARKS.length, true],
        [`EXTRA: TUBE STOPS VISITED (${ws.stops.length}/${Aero.STOPS.length})`, ws.stops.length >= Aero.STOPS.length, true], [`EXTRA: SKY FISH CAUGHT (${ws.fish.length}/${Aero.FISH.length})`, ws.fish.length >= Aero.FISH.length, true]] : []),
      ...(MOUNTS_ON ? [[ws.tamed ? 'PICK SKYBERRIES: DONE' : `PICK SKYBERRIES (${Math.min(3, picked(ws))}/3)`, ws.tamed || picked(ws) >= 3],
      [ws.tamed ? 'BEFRIEND THE CLOUDWING: DONE' : 'TAKE THEM TO THE CLOUDWING ON THE EAST SIDE', ws.tamed]] : []),
      ...[1, 2].filter(c => c < CHAINS.length).map(c => ['CROSS THE ROPE BRIDGE TO ' + CHAINS[c] + ' (' + ['X', 'WEST', 'EAST'][c] + ')', !!ws.reached[c]]),
      [ws.floated ? 'RIDE A GAS VENT UP AND FLOAT BACK DOWN: DONE' : ws.rode ? 'JUMP OFF THE CLOUD AND FLOAT DOWN' : 'RIDE A GAS VENT UP TO THE CLOUDS', !!ws.floated],
      [`FIND THE LIFE OF THE CLOUDS (${CLOUD_KINDS.filter(k => ws.seen[k]).length}/${CLOUD_KINDS.length})`, CLOUD_KINDS.every(k => ws.seen[k])],
      [`FIND THE LIFE OF THE MARSH AND THE GLASS (${GROUND_KINDS.filter(k => ws.seen[k]).length}/${GROUND_KINDS.length})`, GROUND_KINDS.every(k => ws.seen[k])],
      [`WATCH THE FLYING LIFE NEARBY (${round}/5)`, round === 5],
      ...(CHAINS.length > 1 ? [[`EXTRA: VISIT EVERY ISLE CHAIN (${count(ws.reached)}/${CHAINS.length})`, count(ws.reached) === CHAINS.length, true]] : []),
      [`EXTRA: WATCH EVERY KIND OF FLIER (${KINDS.filter(k => ws.seen[k]).length}/${KINDS.length})`, KINDS.every(k => ws.seen[k]), true],
    ];
  },
  music: ws => {
    const w = ws.works;
    if (w?.drag?.who === 'VESPER') return 'vesper_boss';
    if (w?.live && (w.bosses.length || w.mobs.length)) return (w.song =w.bosses.length ? `${(w.bosses.find(b => !b.fake)?.id ?? 'vesper').replace(/2$/, '')}_boss` : 'primer_boss');
    // between two fights that share a song (a cutscene, a pause between waves), the song carries on
    const next = w && !w.live ? Works.fightSong(w.scene || Works.STEPS[w.step]?.scene ? Works.STEPS[w.step + 1] : Works.STEPS[w.step]) : null;
    if (w?.song && next === w.song) return w.song;
    return 'mellow_atmosphere';
  },
};
