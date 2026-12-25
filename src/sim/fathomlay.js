// Fathom's map: where everything stands. Lull is a town that makes light: buds are picked in the KELP, bottled in BOTTLE
// LANE, made into lamps at the LAMP WORKS, and brought down LIGHT ROAD to the great lighthouse in the square, which keeps
// the dark away. Every house has an owner, a use and something to do. Round it the kelp, the bones, the chimneys, the
// trench and the pale plain, and what is solid. Worked out once, the same every visit. No drawing, no input.
// A thing's y is its ground line. Your own feet are FEET below your x, y.

import { hash, fbm } from './smallplanet.js';

export const MW = 16000, MH = 11000, FEET = 26;
export const PAD = { x: 1500, y: 5290, down: 5290 }; // well north of the road: the people in the line pass at 5630, and are 100 tall
/** How far (x, y) is from where the sea floor breaks off: under 0 there is nothing to stand on. */
export const rim = (x, y) => (x > 560 && y > 560 && x < MW - 560 && y < MH - 560 ? 400 : Math.min(
  x - 170 - 62 * Math.sin(y / 330 + 1) - 34 * Math.sin(y / 97) - 12 * Math.sin(y / 31), MW - 190 - 66 * Math.sin(y / 370) - 32 * Math.sin(y / 109 + 2) - 12 * Math.sin(y / 33) - x,
  y - 150 - 56 * Math.sin(x / 350 + 2) - 32 * Math.sin(x / 103) - 12 * Math.sin(x / 29), MH - 170 - 60 * Math.sin(x / 390 + 1) - 34 * Math.sin(x / 113 + 1) - 12 * Math.sin(x / 35) - y));
const H = (a, b, s) => hash(Math.floor(a) + 4000, Math.floor(b) + 4000, s);
let seed = 90210;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];

// ---- places
export const CITY = [5350, 5350, 3350, 1800]; // middle and half sizes
export const inCity = (x, y, m = 1) => ((x - CITY[0]) / (CITY[2] * m)) ** 2 + ((y - CITY[1]) / (CITY[3] * m)) ** 2 < 1;
const MAIN = [[1500, 5700], [2100, 5650], [2800, 5590], [3600, 5650], [4400, 5600], [5200, 5640], [6000, 5590], [6900, 5640], [7600, 5590], [8300, 5600], [9330, 5600]];
export const STREETS = [
  { w: 104, p: MAIN }, // LIGHT ROAD
  { w: 64, p: [[4900, 5600], [4880, 5150], [5000, 4560], [5200, 4000], [5520, 3560], [5560, 3150]] }, // PICKERS' WAY
  { w: 60, p: [[5000, 4560], [5600, 4480], [6200, 4540], [6800, 4480], [7250, 4560], [7420, 4900], [7330, 5250], [7500, 5590]] }, // BOTTLE LANE
  { w: 54, p: [[3350, 5640], [3420, 5200], [4020, 4980], [4500, 5000], [4880, 5150]] }, // SCHOOL LANE
  { w: 54, p: [[2800, 5590], [3060, 6130], [3700, 6380], [4500, 6400], [5300, 6380], [6100, 6360], [6900, 6330], [7350, 6100], [7600, 5590]] }, // QUIET LANE
  { w: 54, p: [[5300, 6380], [5420, 7000], [5380, 7700], [5430, 8480]] }, // FIRE LANE
  { w: 54, p: [[6800, 4480], [6560, 4300], [6420, 4270]] }, // to the big shells
];
export const PLAZAS = [[4950, 5650, 660, 200], [6900, 6330, 380, 200], [4020, 4980, 320, 100], [5560, 3200, 230, 110], [6420, 5410, 330, 90]];
const seg = (x, y, [a, b], [c, d]) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - dx * t, y - b - dy * t); };
/** How far (x, y) is outside the nearest street (negative on it), measured from its edge. */
export function toStreet(x, y) { let d = 1e9; for (const s of STREETS) for (let i = 1; i < s.p.length; i++) { const [a, b] = s.p[i - 1], [c, e] = s.p[i]; if (x < Math.min(a, c) - 260 || x > Math.max(a, c) + 260 || y < Math.min(b, e) - 260 || y > Math.max(b, e) + 260) continue; d = Math.min(d, seg(x, y, s.p[i - 1], s.p[i]) - s.w); } for (const [a, b, w, h] of PLAZAS) { const q = Math.hypot((x - a) / w, (y - b) / h); d = Math.min(d, (q - 1) * Math.min(w, h)); } return d; }
/** The quarters, each with one job in the making of light: homes, picking, the square, bottles, lamps. */
export const quarter = (x, y) => (y < 5000 ? (x < 4300 ? 0 : x < 5660 ? 1 : 3) : x < 4140 ? 0 : x < 6060 ? 2 : 4), district = (x, y) => { const j = (H(x >> 7, y >> 7, 3) - 0.5) * 160; return quarter(x + j, y + j); };
/** Places by name, for the words that show when you come there: [name, x, y, how near]. */
export const PLACES = [['LIGHT ROAD', 2300, 5600, 420], ['THE TIDE SCHOOL', 4020, 4900, 330], ['LIGHTHOUSE SQUARE', 4950, 5560, 460], ['PICKERS\' WAY', 5000, 4460, 420], ['BOTTLE LANE', 6350, 4500, 520], ['THE LAMP WORKS', 7080, 5400, 330], ['THE HALL OF NAMES', 6420, 5340, 300], ['THE SONG COURT', 6900, 6320, 360], ['FIRE LANE', 5400, 7500, 420], ['QUIET LANE', 3700, 6330, 460], ['THE BIG SHELLS', 6420, 4230, 230], ['THE NET LOFT', 7960, 3500, 300], ['THE KELP FOREST', 5400, 2500, 460], ['THE FIRST LIGHTHOUSE', 8060, 1380, 400], ['THE LONG BONES', 2360, 7300, 620], ['THE CHIMNEYS', 5400, 8620, 560], ['THE TRENCH', 9700, 5600, 420], ['THE PALE PLAIN', 11200, 5600, 700]];

// the trench, and the one way over it
export const BRIDGE = [9800, 5600, 1048, 112], loose = y => Math.max(0, Math.min(1, (Math.abs(y - 5600) - 350) / 1500)), // the trench wanders, except where the bridge is
  trenchW = y => 9320 + 60 * Math.sin(y / 420) + loose(y) * (170 + 230 * Math.sin(y / 760 + 0.6) + 80 * Math.sin(y / 233)), trenchE = y => 10280 + 60 * Math.sin(y / 370 + 1) + loose(y) * (190 + 330 * Math.sin(y / 890 + 2.6) + 110 * Math.sin(y / 270));
export const inTrench = (x, y, m = 0) => x > trenchW(y) - m && x < trenchE(y) + m && !(Math.abs(y - 5600) < 50 && m === 0);
export const HOLE = { x: 9290, y: 6060 }; // somebody lives in the wall of it
// the forest
export const TRAIL = [[5560, 3060], [5300, 2560], [4700, 2180], [4820, 1560], [5600, 1180], [6260, 1560], [6860, 2020], [7440, 1720], [7900, 1420]];
/** Where the long bones lie. */
export const inBones = (x, y) => ((x - 2150 + 90 * Math.sin(y / 260)) / 1250) ** 2 + ((y - 7950 + 90 * Math.sin(x / 300)) / 1500) ** 2 < 1;
export const inForest = (x, y) => { // a big ragged blot, not a field
  const u = Math.abs(x - 5800) / 3150, v = (y - 1560) / 1500; return u ** 3.2 + Math.abs(v) ** 3.6 < 1 + 0.2 * Math.sin(x / 520 + y / 900) + 0.15 * Math.sin(y / 260 - x / 700) + (fbm(x, y, 260, 5) - 0.5) * 0.5 && y < 3090; }, GLADE = [8060, 1380, 330, 210], inGlade = (x, y, m = 1) => ((x - GLADE[0]) / GLADE[2]) ** 2 + ((y - GLADE[1]) / GLADE[3]) ** 2 < m;
export const lengths = p => { let s = 0; return p.map((q, i) => (s += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0)); };
export const along = (p, d) => { const L = lengths(p); let i = 1; while (i < p.length - 1 && L[i] < d) i++; const k = Math.max(0, Math.min(1, (d - L[i - 1]) / (L[i] - L[i - 1]))); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
export const toTrail = (x, y) => { let d = 1e9; for (let i = 1; i < TRAIL.length; i++) d = Math.min(d, seg(x, y, TRAIL[i - 1], TRAIL[i])); return d; };

// the Race: a gully nobody can walk over, with water going across it
export const GULLY = [6250, 3170, 8360, 4080];
const pad = (x, y, a, b, w, h) => Math.abs((x - a) / w) ** 3 + Math.abs((y - b) / h) ** 3 < 1 + (H(x >> 5, y >> 5, 8) - 0.5) * 0.12;
export const ISLES = [[6750, 3650, 205, 120], [7480, 3890, 205, 112], [7960, 3500, 300, 130]];
export const onIsle = (x, y) => ISLES.findIndex(([a, b, w, h]) => pad(x, y, a, b, w, h));
export const inGully = (x, y) => { const u = (x - 7305 + 16 * Math.sin(y / 63)) / 1065, v = (y - 3625 + 16 * Math.sin(x / 74)) / 462; return u ** 4 + Math.abs(v) ** 5 < 1 + 0.17 * Math.sin(x / 187 + 1) + 0.1 * Math.sin(y / 97 + x / 310) && onIsle(x, y) < 0; };
export const SHELLS = [{ x: 6420, y: 4250 }, { x: 7390, y: 3960 }, { x: 6690, y: 3610 }]; // the three big ones
/** Where the water goes: `on(gates)` says whether it runs. */
export const FLOWS = [
  { p: [[6570, 4170], [6470, 3990], [6530, 3810], [6660, 3700]], on: g => g[0] },
  { p: [[6880, 3660], [7030, 3560], [7190, 3640], [7280, 3770], [7400, 3830]], on: g => g[2] },
  { p: [[7590, 3850], [7710, 3760], [7740, 3620], [7830, 3560]], on: g => !g[1] },
  { p: [[7590, 3870], [7680, 3990], [7610, 4120], [7480, 4240]], on: g => g[1] },
  { p: [[8130, 3540], [8270, 3760], [8210, 4030], [8080, 4200]], on: () => true },
];
/** Streams over the roofs: swim in anywhere and they take you along, swim out sideways anywhere. Each has a name, on a post at its start. */
const lying = ws => ws.step === 5 && !ws.won && !ws.minis?.eater?.done; // (the lamp-eater lies in the warm water, and stops it)
export const STREAMS = [
  { n: 'HOME CURRENT', to: 'TO THE BIG SHELLS', p: [[1770, 5450], [2350, 5240], [3000, 5330], [3700, 5120], [4400, 5200], [4900, 4940], [5400, 4800], [5850, 4700], [6150, 4560], [6370, 4400]] },
  { n: 'SONG CURRENT', to: 'TO THE KELP FOREST', p: [[6690, 6160], [6260, 5900], [5980, 5330], [5700, 4760], [5760, 4180], [5610, 3620], [5560, 3230]] },
  { n: 'OLD CURRENT', to: 'TO THE CHIMNEYS', p: [[8470, 1880], [8700, 2600], [8740, 3500], [8640, 4500], [8520, 5250], [8560, 6150], [8250, 7000], [7560, 7560], [6700, 7950], [5900, 8120], [5420, 8420]], on: ws => ws.step >= 4 && !lying(ws) },
  { n: 'WARM CURRENT', to: 'TO THE HALL OF NAMES', p: [[7640, 8340], [7680, 7600], [7330, 6900], [7130, 6120], [6640, 5480]], on: ws => ws.step >= 4 && !lying(ws) },
  { n: 'EAST CURRENT', to: 'TO THE TRENCH', p: [[6830, 5650], [7350, 5690], [8060, 5690], [8700, 5680], [9180, 5590]] }, // the way everybody goes
  { n: 'WAY BACK', to: 'TO THE TOWN', p: [[14480, 5480], [13500, 5330], [12300, 5520], [11200, 5380], [10200, 5540], [9000, 5400], [8060, 5640]], on: ws => !!ws.won },
  { n: 'LIGHT CURRENT', to: 'TO THE LAMP WORKS', p: [[5360, 3330], [5060, 3700], [4880, 4180], [5020, 4600], [5560, 4570], [6250, 4620], [6900, 4570], [7230, 4740], [7270, 4960]] }, // the buds go down it to be bottled, and the bottles to be made into lamps
  { n: 'BONE CURRENT', to: 'TO THE LONG BONES', p: [[2650, 5900], [2380, 6450], [2260, 7050], [2380, 7650], [2640, 8200], [2760, 8600]] },
  { n: 'LOW CURRENT', to: 'TO THE CHIMNEYS', p: [[2980, 8740], [3500, 8500], [4250, 8360], [5020, 8400]] },
  { n: 'SOUTH CURRENT', to: 'TO THE SQUARE', p: [[5250, 8180], [5120, 7500], [5060, 6900], [4960, 6350], [4920, 5880]] },
];

// the vent field: ledges over a boiling crack, and chimneys that throw you between them
export const LEDGES = [[4700, 9130, 230, 120], [5640, 9330, 200, 110], [6420, 9030, 190, 110], [7090, 9380, 96, 66], [7760, 9040, 280, 150], [3960, 9470, 250, 130]];
export const onLedge = (x, y) => LEDGES.findIndex(([a, b, w, h]) => pad(x, y, a, b, w, h));
export const boilTop = x => 8725 + Math.sin(x / 330 + 4.27) * 88 + Math.sin(x / 97) * 16;
export const inBoil = (x, y) => { const s = 80 * Math.sin(y / 137) + 34 * Math.sin(y / 51); return x > 3230 + s + Math.max(0, y - 9750) * 1.3 + Math.max(0, 9150 - y) * 1.6 && x < 8760 + s - Math.max(0, y - 9450) * 1.05 - Math.max(0, 8950 - y) * 1.1 && y > boilTop(x) && y < 10240 + Math.sin(x / 190) * 60 + 190 * Math.sin(x / 640 + 1) && onLedge(x, y) < 0; };
export const BEAT = 150, BLOW = 118; // one breath of a chimney, and when in it the burst comes
export const VENTS = [ // where it stands; where it throws you, on even and on odd breaths
  { x: 5330, y: 8690, to: [[4640, 9120], [5330, 8450]], ph: 0 }, { x: 4850, y: 9150, to: [[5560, 9320], [3990, 9450]], ph: 50 }, { x: 5770, y: 9340, to: [[6350, 9030], [4700, 9110]], ph: 100 },
  { x: 6540, y: 9040, to: [[7036, 9390], [5620, 9310]], ph: 30 }, { x: 7130, y: 9384, to: [[7650, 9040], [6400, 9010]], ph: 178 }, { x: 7930, y: 9010, to: [[7620, 8480], [7036, 9390]], ph: 60 }, { x: 4110, y: 9460, to: [[4640, 9110], [4640, 9110]], ph: 80 },
];
export const FIRE = { x: 7760, y: 9010 };

// the pale plain, and the light at the far side of it
export const LIGHT = { x: 14960, y: 5600 }, inPlain = (x, y) => x > trenchE(y) + 70 + 30 * Math.sin(y / 170) && y > 1750 + 640 * Math.sin(x / 1050 + 1.9) + 230 * Math.sin(x / 390 + 1) + 70 * Math.sin(x / 131) && y < 9300 + 620 * Math.sin(x / 960 + 2.2) + 230 * Math.sin(x / 410) + 70 * Math.sin(x / 143);
export const SHELTERS = [ // [kind, x, ground line, how far its shade reaches, v]
  ['skull', 10960, 5560, 300, 0], ['tooth', 11000, 6350, 210, 1], ['tooth', 11050, 4760, 210, 3], ['boulder', 11500, 5240, 240, 1], ['boulder', 11530, 6080, 240, 2], ['tooth', 12010, 5700, 220, 0], ['tooth', 12060, 4900, 210, 2], ['skull', 12090, 6620, 280, 0],
  ['tooth', 12560, 5290, 220, 1], ['tooth', 12600, 6180, 220, 3], ['boulder', 13040, 5770, 230, 3], ['tooth', 13080, 4980, 210, 0], ['tooth', 13120, 6560, 210, 2], ['tooth', 13560, 5370, 210, 2], ['tooth', 13590, 6090, 210, 1], ['tooth', 14060, 5690, 210, 0], ['tooth', 14090, 5080, 200, 3], ['tooth', 14100, 6350, 200, 2],
];
export const MOUTHS = 400; // how near the light the sand opens

// ---- what stands where: { k kind, v which, x, y ground line, hw half width and up depth of the solid part }
export const HOUSES = [], THINGS = [], FOLK = [];
const HSIZE = { coral: [46, 92], lodge: [50, 84], rib: [56, 78], whelk: [46, 94], basket: [46, 80], netrock: [60, 80], twin: [64, 98], crab: [68, 90], clam: [62, 76], fan: [38, 92], market: [102, 92], school: [98, 88], loom: [80, 100], healer: [54, 92], hall: [130, 122], loft: [70, 110], lamp: [48, 130] };
const SOL = { kelp: 0, grass: 0, weed: 0, pen: 0, staghorn: [60, 40], fanweed: [16, 14], tubes: [52, 34], brain: [68, 50], anemone: [26, 20], shelf: [20, 14], barrel: [48, 40], rock: [70, 60], boulder: [126, 120], posts: [88, 90], vent: [54, 70], ribcage: [270, 22], skull: [184, 110], vertebra: [40, 30], tooth: [54, 60], tall: 0, arch: 0, lamp: [12, 12], baskets: [60, 44], urns: [50, 36], crates: [60, 50], rack: [90, 18], stall: [94, 90], bench: [62, 26], bed: [78, 40], shrine: [44, 40], sign: [8, 10], netstair: [80, 14], rocketshell: [66, 60], clam: [54, 40] };
const solids = new Map(), CH = 256;
const addSolid = (x0, y0, x1, y1, id) => { for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) { const k = i * 1000 + j; let l = solids.get(k); if (!l) solids.set(k, l = []); l.push([x0, y0, x1, y1, id]); } };
function put(k, x, y, v, more) { if (!k) return null; const s = SOL[k], w = s?.[0] ?? 40; if (Math.min(rim(x - w, y), rim(x + w, y), rim(x, y)) < 26) return null; const t = { k, x: Math.round(x), y: Math.round(y), v, ...more }; THINGS.push(t); if (s) addSolid(t.x - s[0] - 8, t.y - s[1], t.x + s[0] + 8, t.y + 4, t); return t; }

// ---- the houses of Lull, each with an owner, a use, and something to do inside (fathomrooms.js); `pic` is the big sign beside the door
export const TOWER = { x: 5300, y: 5440, h: 440 }; // the great lighthouse, in the middle of everything
export function build(q) { const [w, h] = HSIZE[q.k], hw = w * 2, o = { v: 0, ...q, h: h * 4, hw }; HOUSES.push(o); addSolid(o.x - hw - 8, o.y - o.h + 60, o.x + hw + 8, o.y + 4, o); return o; }
for (const [k, x, y, d, id, name, pic, side = 1] of [
  ['rib', 2350, 5440, 0, 'rib', 'GRANNY PLEAT: SCARVES', 'yarn'], ['lodge', 2960, 5440, 0, 'ollo', 'OLLO\'S BED', 'bed'], ['coral', 3640, 5470, 0, 'baker', 'CRUMB: BUNS', 'bun'], ['school', 4020, 4870, 0, 'school', 'THE TIDE SCHOOL', 'book'],
  ['healer', 3060, 6040, 0, 'healer', 'THE HEALER', 'drop'], ['fan', 3760, 6300, 0, 'empty', 'SOMEBODY LEFT', 'plate'], ['whelk', 5800, 6290, 2, 'whelk', 'NUMBER NINE: ROOMS', 'key'], ['market', 4440, 5440, 2, null, 'LAMPS FOR BOTTLES', 'scale', -1],
  ['netrock', 4680, 4430, 1, 'buds', 'BRINE: THE BUD HOUSE', 'bud', -1], ['twin', 5450, 4390, 1, 'glim', 'GLIM LIVES HERE', 'child'], ['crab', 5960, 4420, 3, 'glass', 'VITRA: THE GLASS HOUSE', 'bottle'], ['basket', 6900, 4400, 3, 'store', 'TALLY: BOTTLES, COUNTED', 'three'],
  ['hall', 6420, 5300, 4, 'hall', 'THE HALL OF NAMES', 'flame'], ['loom', 7060, 5460, 4, 'works', 'WICK: THE LAMP WORKS', 'lamp'], ['lamp', 7900, 5430, 4, 'lamp', 'THE STRING HOUSE', 'string'], ['clam', 8900, 5440, 4, 'last', 'THE LAST HOUSE', 'eye', -1],
  ['loft', 7960, 3440, 3, 'loft', 'WEFT: THE NET LOFT', 'net'], ['lodge', 5640, 7320, 3, 'fire', 'EMBER: THE FIRE HUT', 'vent'],
]) build({ k, x, y, d, id, name, pic, side });
export const door = id => { if (id === 'tower') return { x: TOWER.x, y: TOWER.y - 6 }; const h = HOUSES.find(q => q.id === id), o = { whelk: 32, loft: -56, loom: -80 }[h.k] ?? 0; return { x: h.x + o, y: h.y + 14 - FEET + 6 }; };
/** The big signs: [x, y, picture, words]: one beside every door, and boards where the roads part. */
export const SIGNS = [...HOUSES.map(h => ({ x: h.x + h.side * (h.hw + 44), y: h.y + 14, pic: h.pic, name: h.name, d: h.d })), ...[
  [2060, 5500, 'tower', 'LIGHT ROAD: TO THE LIGHTHOUSE', 1], [4780, 5500, 'bud', 'PICKERS\' WAY: TO THE KELP FOREST', 1], [7660, 5490, 'bottle', 'BOTTLE LANE', -1], [5180, 6300, 'vent', 'FIRE LANE: TO THE CHIMNEYS', 1], [6420, 6260, 'note', 'QUIET LANE: TO THE SONG COURT', 1], [2640, 6080, 'bone', 'TO THE LONG BONES', -1], [5700, 3270, 'bud', 'THE KELP FOREST', 1], [9110, 5480, 'eye', 'THE TRENCH. MIND THE COLD', 1], [5560, 8400, 'vent', 'THE CHIMNEYS', 1],
].map(([x, y, pic, name, way]) => ({ x, y, pic, name, way }))];
/** Where to get into a stream: a hoop with its name. */
export const STOPS = STREAMS.map((s, i) => { const [a, b] = s.p[0], [c, d] = s.p[1], n = Math.hypot(c - a, d - b); return { x: Math.round(a - (c - a) / n * 40), y: Math.round(b - (d - b) / n * 40) + 40, i, name: `${s.n}: ${s.to}` }; });

// a lamp here and there beside the streets, and a few things people work with: never much in one view
const clear = []; // [x, y, r] kept open
const keep = (x, y, r = 90) => clear.push([x, y, r]);
for (const h of HOUSES) { const q = door(h.id ?? 'tower'); if (h.id) keep(q.x, q.y + 20, 90); } for (const s of SIGNS) keep(s.x, s.y, 80); keep(TOWER.x, TOWER.y, 240);
for (const s of SHELLS) keep(s.x, s.y, 130);
for (const v of VENTS) { keep(v.x, v.y, 90); for (const t of v.to) keep(t[0], t[1], 80); }
keep(PAD.x, PAD.y, 330); keep(HOLE.x - 40, HOLE.y, 110); keep(6900, 6320, 300); keep(FIRE.x, FIRE.y, 120); keep(5560, 3120, 170); keep(7560, 8400, 110); keep(5430, 8480, 130); keep(9200, 5600, 170); keep(10420, 5600, 220);
const isClear = (x, y, r = 0) => !clear.some(([a, b, q]) => Math.hypot(x - a, y - b) < q + r);
const isHouse = (x0, y0, x1, y1) => HOUSES.some(h => x1 > h.x - h.hw - 6 && x0 < h.x + h.hw + 6 && y1 > h.y - h.h + 60 && y0 < h.y + 8);
const apart = (x, y, r) => !THINGS.some(t => Math.hypot(t.x - x, (t.y - y) * 1.3) < r);
STREETS.forEach((s, si) => {
  const L = lengths(s.p), total = L[L.length - 1];
  for (let d = 90, n = 0; d < total - 60; d += 70, n++) {
    const [x, y] = along(s.p, d), [x2, y2] = along(s.p, d + 8), a = Math.atan2(y2 - y, x2 - x) + (n % 2 ? 1 : -1) * Math.PI / 2, lx = x + Math.cos(a) * (s.w + 16), ly = y + Math.sin(a) * (s.w + 16);
    if (lx < 1950 || lx > 9100 || !isClear(lx, ly) || isHouse(lx - 14, ly - 12, lx + 14, ly) || STREETS.some((q, qi) => qi !== si && q.p.some((c, i) => i && seg(lx, ly, q.p[i - 1], c) < q.w - 6)) || !apart(lx, ly, 760)) continue;
    put('lamp', lx, ly, 0, { q: quarter(lx, ly) });
  }
});
// what stands beside the houses belongs to the work in them
for (const [k, x, y, v] of [['bench', 2660, 5478, 0], ['bed', 3270, 5480, 1], ['baskets', 3860, 5486, 0], ['bench', 4300, 4900, 2], ['bed', 2800, 6070, 2], ['bed', 3520, 6320, 0], ['stall', 4120, 5760, 0], ['stall', 5700, 5480, 2], ['rack', 4400, 4460, 0], ['baskets', 4860, 4440, 1], ['rack', 5180, 4400, 1], ['urns', 6210, 4440, 0], ['crates', 6660, 4420, 0], ['crates', 7130, 4420, 2], ['urns', 6760, 5490, 1], ['bench', 5470, 7350, 1], ['netstair', 6560, 5800, 0], ['barrel', 8480, 5480, 1]]) put(k, x, y, v);
// what grows between the houses
for (let y = 3700; y < 7100; y += 150) for (let x = 2150; x < 8500; x += 150) { const px = x + H(x, y, 31) * 130, py = y + H(x, y, 32) * 130, h = H(x, y, 33); if (!inCity(px, py, 1) || toStreet(px, py) < 30 || !isClear(px, py, 20) || (px > 6200 && py < 4340)) continue; const k = h < 0.3 ? 'grass' : h < 0.42 ? 'weed' : h < 0.48 ? 'kelp' : null; if (!k) continue; if (isHouse(px - 40, py - 40, px + 40, py + 60) || !apart(px, py, 400)) continue; put(k, px, py, Math.floor(H(x, y, 34) * 4)); }

// ---- the wild parts, each with its own things
const special = (x, y) => inTrench(x, y, 70) || inGully(x, y) || inGully(x, y - 40) || inBoil(x, y) || inBoil(x, y - 60) || inBoil(x, y + 20) || onIsle(x, y) >= 0 || Math.abs(x - PAD.x) < 330 && Math.abs(y - PAD.y) < 260;
put('rocketshell', 1010, 6560, 0);
// the long bones: something enormous lay down here once, and the current runs along its spine, in between the ribs
{ const p = STREAMS[7].p, n = lengths(p).at(-1); for (let d = 560, i = 0; d < n - 60; d += 330, i++) { const [x, y] = along(p, d); put('arch', x, y + 30, i % 2); } put('skull', 3080, 9060, 0); put('vertebra', 2140, 8420, 1); put('ribcage', 1240, 7900, 0); }
for (let gy = 0; gy < 9; gy++) for (let gx = 0; gx < 16; gx++) { // the forest: groves of tall kelp, and black open water between them
  const cx = 2500 + gx * 430 + (H(gx, gy, 41) - 0.5) * 170 + (gy % 2) * 200, cy = 330 + gy * 350 + (H(gx, gy, 42) - 0.5) * 120; if (H(gx, gy, 45) < 0.2) continue; const v = Math.floor(H(gx, gy, 46) * 4);
  for (let i = 0; i < 4; i++) { const px = cx + [-86, 62, -10, 140][i] + (H(gx * 9 + i, gy, 43) - 0.5) * 50, py = cy + [0, 34, 92, -46][i]; if (i > 1 && H(gx * 9 + i, gy, 44) < 0.45) continue; if (!inForest(px, py) || inGlade(px, py, 1.7) || toTrail(px, py) < 170 || toStreet(px, py) < 90) continue; put(i === 2 ? 'grass' : 'tall', px, py, i === 2 ? v : (v + i) % 3); } }
for (let y = 60; y < MH - 40; y += 150) for (let x = 60; x < 10240; x += 150) {
  const px = x + H(x, y, 51) * 90, py = y + H(x, y, 52) * 90, g = fbm(px, py, 520, 53), h = H(x, y, 54); if (inForest(px, py) || inCity(px, py, 1.0) || g < 0.47 || h > 0.36 + (g - 0.47) * 2.2 || special(px, py) || toStreet(px, py) < 34 || !isClear(px, py, 30) || (px > 6150 && px < 8420 && py > 3080 && py < 4340)) continue;
  const south = py > 7950 && px > 3300 && px < 9200, bones = inBones(px, py), k = south ? ['posts', 'vent', 'rock', 'posts', 'anemone', 'vent'][Math.floor(H(x, y, 55) * 6)] : bones ? ['vertebra', 'grass', null][Math.floor(H(x, y, 57) * 3)] : ['grass', 'rock', 'weed', 'fanweed', 'grass', 'boulder'][Math.floor(H(x, y, 57) * 6)], w = SOL[k]?.[0] ?? 24; if (!k || special(px - w, py) || special(px + w, py) || !apart(px, py, south ? 300 : bones ? 430 : 380) || HOUSES.some(q => Math.abs(q.x - px) < q.hw + w && py > q.y - q.h && py < q.y + 60)) continue; put(k, px, py, Math.floor(H(x, y, 58) * 4)); }
for (let y = 200; y < MH - 100; y += 230) for (let x = 10500; x < MW - 60; x += 230) { const px = x + H(x, y, 61) * 200, py = y + H(x, y, 62) * 200, h = H(x, y, 63), wild = !inPlain(px, py); if (px < trenchE(py) + 120 || h > (wild ? 0.62 : px > 15300 || py < 3300 || py > 7900 ? 0.24 : 0.13) || !isClear(px, py, 40) || SHELTERS.some(s => Math.hypot(s[1] - px, s[2] - py) < 330) || Math.hypot(px - LIGHT.x, py - LIGHT.y) < 800 || (!wild && Math.abs(py - 5600) < 130)) continue; put(wild ? ['boulder', 'rock', 'fanweed', 'boulder', 'kelp', 'posts'][Math.floor(h * 97) % 6] : ['vertebra', 'grass', 'pen', 'rock', 'weed'][Math.floor(h * 317) % 5], px, py, Math.floor(H(x, y, 64) * 4)); }
SHELTERS.forEach(([k, x, y, , v], i) => put(k, x, y, v, { shade: i }));
export const CLAM = put('clam', 2010, 6330, 1, { id: 'clam' }), SHELLROCKET = THINGS.find(t => t.k === 'rocketshell');

// ---- squares of the map, for drawing: everything whose picture could show there
export const SQ = 512, squares = new Map();
const into = (o, list) => { const k = Math.floor(o.x / SQ) * 100 + Math.floor(o.y / SQ); let s = squares.get(k); if (!s) squares.set(k, s = { things: [], houses: [], folk: [] }); s[list].push(o); };
for (const t of THINGS) into(t, 'things'); for (const h of HOUSES) into(h, 'houses');
/** Everything standing near the view, big things included. */
export function near(cx, cy, w = 960, h = 640, m = 300) { const out = { things: [], houses: [], folk: [] }; for (let j = Math.floor((cy - 80) / SQ); j * SQ < cy + h + 500; j++) for (let i = Math.floor((cx - m) / SQ); i * SQ < cx + w + m; i++) { const s = squares.get(i * 100 + j); if (s) for (const k in out) for (const q of s[k]) out[k].push(q); } return out; }

/** The solid thing under a pair of feet, if any. */
export function stands(x, fy) { const l = solids.get(Math.floor(x / CH) * 1000 + Math.floor(fy / CH)); if (l) for (const s of l) if (x > s[0] && x < s[2] && fy > s[1] && fy < s[3]) return s[4]; return null; }

// ---- people standing about, alone or in twos and threes; half of them (`late`) stay in until the lamps of their quarter burn
const MANY = 28, look = n => `m${n * 11 % MANY}`; // (how many different ones there are: fathomfolk.js)
export function person(kind, x, y, more = {}) { const f = { k: kind, x: Math.round(x), y: Math.round(y), n: FOLK.length, q: quarter(x, y), ...more }; FOLK.push(f); into(f, 'folk'); addSolid(f.x - 15, f.y - 12, f.x + 15, f.y + 2, f); return f; }
{
  // nobody in front of a door, nor behind a lamp
  const hides = (x, y) => HOUSES.some(h => Math.abs(h.x + ({ whelk: 32, loft: -56, loom: -80 }[h.k] ?? 0) - x) < 62 && y > h.y - 10 && y < h.y + 120) || THINGS.some(t => t.k === 'lamp' && Math.abs(t.x - x) < 48 && t.y > y - 14 && t.y < y + 170) || SIGNS.some(s => Math.abs(s.x - x) < 60 && s.y > y - 20 && s.y < y + 130);
  const knots = [[4950, 5650]]; let n = 0; const stand = (x, y, late) => { if (stands(x, y) || hides(x, y) || !isClear(x, y, -40) || FOLK.some(f => Math.abs(f.x - x) < 88 && Math.abs(f.y - y) < 60)) return false; person(look(n), x, y, { say: n++, late }); return true; };
  for (const [si, s] of STREETS.entries()) { const total = lengths(s.p).at(-1); for (let d = 200; d < total - 100; d += 90) {
    const [x, y] = along(s.p, d), [x2, y2] = along(s.p, d + 8), side = H(d, si, 72) < 0.5 ? -1 : 1, a = Math.atan2(y2 - y, x2 - x) + side * Math.PI / 2; if (x < 2150 || x > 8500 || y < 3900 || y > 7200 || Math.hypot(x - 4020, y - 5000) < 560 || knots.some(([a1, b1]) => Math.hypot(a1 - x, (b1 - y) * 1.3) < (si ? 700 : 860))) continue; let got = 0;
    for (let i = 0; i < 2; i++) { const r = s.w * (si ? 0.5 : 0.62), u = i * 108 - 54; if (stand(x + Math.cos(a) * r + Math.cos(a - Math.PI / 2) * u, y + Math.sin(a) * r + Math.sin(a - Math.PI / 2) * u + i * 10, i > 0)) got++; }
    if (got) knots.push([x, y]);
  } }
  for (const [x, y, late] of [[4560, 5570, 0], [4650, 5600, 0], [5020, 5760, 0], [5120, 5790, 1], [5480, 5560, 1], [4800, 5800, 1]]) stand(x, y, !!late); // the square
}

/** Solid ground, by your middle (your feet are FEET lower). `open`: things story says are out of the way. */
export function blocked(x, y, open) {
  const f = y + FEET; if (x < 40 || y < 50 || x > MW - 40 || y > MH - 60) return true;
  if (inTrench(x, f) || inGully(x, f) || inBoil(x, f)) return true;
  if (Math.abs(x - LIGHT.x) < 118 && f > LIGHT.y - 110 && f < LIGHT.y + 6) return true;
  const s = stands(x, f); return !!s && !open?.(s);
}
