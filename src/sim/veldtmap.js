// Veldt: the lie of the land, drawn by hand: the stream and its two arms, the lanes of the four quarters, the bridges
// and squares. What stands along the lanes is in veldtcity.js. Rules and drawing both read this, so they always agree.

import { segDist, inPoly } from './veldtplan.js';

/** THE QUARTERS THAT ARE IN THE GAME JUST NOW. The others are only put away: write ['gate', 'wool', 'dye', 'loom'] here
 *  and all four stand again, streets, rivers, story and all. ('gate' is the Wood quarter.) */
export const OPEN_QUARTERS = ['gate'];
export const on = q => OPEN_QUARTERS.includes(q);
/** Only the Wood: it has its own lanes, wall and cloth, and the great hall stands at the end of its street. */
export const WOOD_ONLY = OPEN_QUARTERS.length === 1;
/** What belongs to a quarter that is put away lies so far off that nobody ever comes to it, sees it or uses it. */
const GONE = 4e6, at = (q, p) => (on(q) ? p : [p[0] + GONE, ...p.slice(1)]);
export const moved = (q, x) => (on(q) ? x : x + GONE);

export const MW = 16000, MH = 11000, PAD = { x: 2300, y: 5700, down: 5700 };

// the same noise as the drawing kit, so that a bank is wet exactly where it looks wet
export const hash = (x, y, s = 0) => { let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = t => t * t * (3 - 2 * t);
export const noise = (x, y, c, s = 0) => { x /= c; y /= c; const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
export const fbm = (x, y, c, s = 0) => noise(x, y, c, s) * 0.68 + noise(x, y, c / 2.6, s + 9) * 0.32;

/** Running water: [half width, points...] in pixels. */
export const RIVERS = WOOD_ONLY ? [] : [
  [60, [7900, -200], [7700, 700], [8080, 1500], [7800, 2300], [7600, 2950]],
  [56, [7600, 2950], [7050, 3450], [6700, 4150], [6850, 4900], [6480, 5700], [6650, 6500], [7050, 7200], [7650, 7950]],
  [52, [7600, 2950], [8250, 3350], [8760, 4050], [8620, 4850], [8960, 5650], [8700, 6550], [8300, 7300], [7650, 7950]],
  [66, [7650, 7950], [7450, 8700], [7900, 9500], [7600, 10300], [7750, 11300]],
  [34, [-200, 3250], [1300, 3650], [2700, 3850], [3900, 4180], [4700, 4080], [5500, 4180], [6250, 4020], [6700, 4150]],
];
/** How far (x, y) is from the water's edge, in pixels: less than 0 is wet. */
export function bank(x, y, near = null) {
  let d = 1e9; for (const [w, ...p] of near ?? RIVERS) for (let i = 1; i < p.length; i++) { const e = segDist(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) - w; if (e < d) d = e; }
  return d > 400 ? d : d + (fbm(x / 4, y / 4, 13, 31) - 0.5) * 36;
}

/** Bridges: where they start and end, and how far you can walk to either side of their middle. */
export const BRIDGES = (WOOD_ONLY ? [] : [[6470, 5440, 6800, 5380], [6900, 6800, 7200, 6760], [5330, 4010, 5290, 4270], [6880, 3380, 7230, 3560], [8480, 5150, 8900, 5100], [8560, 6560, 8980, 6480], [2520, 3690, 2470, 3990]]).map(([ax, ay, bx, by]) => ({ ax, ay, bx, by, up: Math.abs(by - ay) > Math.abs(bx - ax) }));
export const onBridge = (x, y, m = 27) => BRIDGES.some(b => segDist(x, y, b.ax, b.ay, b.bx, b.by) < m);

/** The lanes: [quarter, half width, points...]. */
const ALL_LANES = [
  ['field', 40, [2300, 5790], [2620, 6010], [3120, 6170], [3500, 6140], [3640, 5980]],
  ['gate', 50, [3640, 5980], [3660, 5760], [3900, 5600], [4320, 5560], [4680, 5720], [5180, 5520], [5640, 5590], [6100, 5470], [6480, 5440]],
  ['gate', 42, [4680, 5720], [4800, 6080], [4640, 6480], [4860, 6960], [5380, 7240], [5920, 7120], [6400, 6960], [6900, 6800]],
  ['gate', 42, [5180, 5520], [5040, 5120], [5180, 4700], [5290, 4270]],
  ['gate', 34, [4800, 6080], [5300, 6220], [5700, 6060], [5640, 5590]],
  ['gate', 32, [4320, 5560], [4180, 5180], [4500, 4860], [5040, 5120]],
  ['gate', 32, [5300, 6220], [5480, 6640], [5380, 7240]],
  ['gate', 30, [3900, 5600], [3960, 6040], [4180, 6440], [4640, 6480]],
  ['gate', 30, [5700, 6060], [6080, 6260], [6060, 6640], [5920, 7120]],
  ['gate', 30, [4860, 6960], [4560, 7360], [4900, 7720], [5500, 7700], [5380, 7240]],
  ['gate', 34, [5180, 4700], [5320, 4730], [5470, 4715]], ['gate', 30, [5440, 4740], [5540, 4860], [6040, 4880], [6100, 5470]],
  ['wool', 52, [5330, 4010], [5280, 3640], [4840, 3400], [4360, 3500], [4080, 3180]],
  ['wool', 46, [5280, 3640], [5780, 3380], [6280, 3460], [6880, 3380]],
  ['wool', 44, [4840, 3400], [4920, 2940], [5420, 2600], [6020, 2660], [6500, 2440], [7000, 2600]],
  ['wool', 38, [5780, 3380], [5700, 3000], [5420, 2600]],
  ['wool', 36, [6280, 3460], [6560, 3020], [7000, 2600]],
  ['wool', 34, [4080, 3180], [4300, 2740], [4920, 2940]],
  ['dye', 48, [6800, 5380], [7140, 5240], [7640, 5360], [8100, 5190], [8480, 5150]],
  ['dye', 42, [7230, 3560], [7560, 3900], [7780, 4280], [7520, 4760], [7640, 5360], [7480, 5880], [7820, 6320], [7600, 6800], [7660, 7360]],
  ['dye', 34, [7140, 5240], [6960, 5700], [7060, 6240], [7200, 6760], [7600, 6800]],
  ['dye', 34, [7780, 4280], [8260, 4420], [8300, 4780], [8100, 5190]],
  ['dye', 34, [7820, 6320], [8200, 6240], [8420, 5760], [8100, 5190]],
  ['dye', 32, [7600, 6800], [7980, 6900], [8260, 6620], [8560, 6560]],
  ['dye', 30, [7520, 4760], [7140, 4700], [7060, 4200], [7560, 3900]],
  ['loom', 46, [8900, 5100], [9300, 4960], [9800, 5100], [10400, 4980], [10960, 5080], [11400, 4900]],
  ['loom', 38, [9300, 4960], [9240, 4480], [9560, 4080], [9700, 3640], [10200, 3460], [10800, 3560], [11240, 3860], [11400, 4380], [11400, 4900]],
  ['loom', 40, [8980, 6480], [9360, 6320], [9560, 5880], [9480, 5480], [9800, 5100]],
  ['loom', 38, [9560, 5880], [10060, 5760], [10600, 5900], [11040, 5680], [10960, 5080]],
  ['loom', 34, [9360, 6320], [9700, 6660], [10240, 6560], [10660, 6320], [10600, 5900]],
  ['loom', 34, [9700, 6660], [9580, 7120], [9900, 7520], [10460, 7340], [10240, 6560]],
  ['loom', 32, [9700, 3640], [9560, 3160], [10020, 2820], [10620, 2900], [10800, 3560]],
  ['loom', 30, [11040, 5680], [11420, 6060], [11180, 6560], [10660, 6320]],
  ['field', 34, [2470, 3990], [2300, 4700], [2300, 5500]], ['field', 34, [2520, 3690], [2950, 3180], [3600, 3050], [4080, 3180]], ['field', 32, [9900, 7520], [10300, 8200], [11300, 8700], [12700, 8500]], ['field', 32, [11400, 4900], [12200, 5000], [13200, 4600]], ['field', 30, [4900, 7720], [4700, 8400], [3700, 9000]],
];
ALL_LANES.push(['dye', 34, [7140, 5240], [7090, 5130], [6990, 5120]], ['dye', 34, [7700, 6330], [7700, 6250]], ['gate', 34, [6040, 4880], [6130, 4880]], ['wool', 34, [6500, 2440], [6560, 2390]]);
/** With only the Wood: its own lanes, each ending in another one or at the great hall. */
const WOOD_LANES = [
  ['field', 40, [2300, 5790], [2620, 6010], [3120, 6170], [3500, 6140], [3640, 5980]],
  ['gate', 50, [3640, 5980], [3660, 5760], [3900, 5600], [4320, 5560], [4680, 5720], [5180, 5520], [5640, 5590], [6100, 5500], [6560, 5560]],
  ['gate', 42, [4680, 5720], [4800, 6080], [4640, 6480], [4860, 6960], [5380, 7240], [5920, 7120]],
  ['gate', 42, [5180, 5520], [5040, 5120], [5180, 4700]],
  ['gate', 34, [4800, 6080], [5300, 6220], [5700, 6060], [5640, 5590]],
  ['gate', 32, [4320, 5560], [4180, 5180], [4500, 4860], [5040, 5120]],
  ['gate', 32, [5300, 6220], [5480, 6640], [5380, 7240]],
  ['gate', 30, [3900, 5600], [3960, 6040], [4180, 6440], [4640, 6480]],
  ['gate', 30, [5700, 6060], [6080, 6260], [6060, 6640], [5920, 7120]],
  ['gate', 30, [4860, 6960], [4560, 7360], [4900, 7720], [5500, 7700], [5380, 7240]],
  ['gate', 34, [5180, 4700], [5320, 4730], [5470, 4715]], ['gate', 30, [5440, 4740], [5540, 4860], [6040, 4880], [6100, 5500]],
];
export const LANES = WOOD_ONLY ? WOOD_LANES : ALL_LANES;
/** The one main street: a stage floor, from the town gate through all four quarters to the great hall. */
export const MAIN = WOOD_ONLY ? WOOD_LANES[1].slice(2) : [[3640, 5980], [3660, 5760], [3900, 5600], [4320, 5560], [4680, 5720], [5180, 5520], [5040, 5120], [5180, 4700], [5290, 4270], [5330, 4010], [5280, 3640], [5780, 3380], [6280, 3460], [6880, 3380], [7230, 3560], [7560, 3900], [7780, 4280], [7520, 4760], [7640, 5360], [8100, 5190], [8480, 5150], [8900, 5100], [9300, 4960], [9800, 5100], [10440, 5000]];
LANES.push(['main', 58, ...MAIN]);
/** Squares: [quarter, x, y, radius]. Nothing tall may stand in one, or before it. */
export const SQUARES = WOOD_ONLY ? [['gate', 4680, 5730, 180], ['gate', 5640, 4720, 130], ['gate', 5390, 7240, 220], ['gate', 4500, 4940, 190], ['gate', 4900, 7740, 180], ['loom', 6560, 5560, 270], ['field', 2300, 5700, 170]] : [['gate', 4680, 5730, 180], ['gate', 5640, 4720, 130], ['gate', 5390, 7240, 220], ['gate', 4500, 4940, 190], ['gate', 4900, 7740, 180], ['wool', 5290, 3600, 210], ['wool', 6040, 2730, 170], ['dye', 7640, 5320, 210], ['dye', 7700, 6370, 180], ['loom', 10440, 5030, 280], ['loom', 9500, 5590, 190], ['loom', 9740, 6640, 130], ['field', 2300, 5700, 170]];

/** Which quarter you are in (null: out in the grass). */
const ALL_QUARTERS = {
  gate: [[3380, 4900], [4000, 4420], [4700, 4220], [5500, 4300], [6250, 4160], [6700, 4150], [6850, 4900], [6480, 5700], [6650, 6500], [7050, 7200], [7300, 7700], [6700, 8050], [5700, 8150], [4400, 8000], [3700, 7100], [3400, 6200]],
  wool: [[3600, 3000], [4000, 2400], [5000, 2050], [6400, 1960], [7300, 2150], [7750, 2400], [7600, 2950], [7050, 3450], [6700, 4150], [6250, 4020], [5500, 4180], [4700, 4080], [3900, 4120]],
  dye: [[7600, 2950], [8250, 3350], [8760, 4050], [8620, 4850], [8960, 5650], [8700, 6550], [8300, 7300], [7650, 7950], [7050, 7200], [6650, 6500], [6480, 5700], [6850, 4900], [6700, 4150], [7050, 3450]],
  loom: [[8760, 4050], [8900, 3300], [9400, 2600], [10200, 2350], [11100, 2650], [11700, 3500], [11850, 4800], [11750, 6100], [11300, 7100], [10700, 7850], [9600, 7950], [9000, 7300], [8700, 6550], [8960, 5650], [8620, 4850]],
};
export const QUARTERS = WOOD_ONLY ? { gate: [[3380, 4900], [3640, 4600], [4000, 4420], [4500, 4240], [5100, 4330], [5700, 4240], [6300, 4300], [6780, 4460], [7020, 4900], [7080, 5400], [6960, 5920], [6720, 6300], [6620, 6760], [6780, 7220], [6700, 7640], [6300, 7980], [5700, 8110], [5000, 8080], [4400, 7960], [3980, 7560], [3700, 7060], [3400, 6200]] } : ALL_QUARTERS;
const inOne = (list, x, y) => { for (const [q, p] of Object.entries(list)) if (inPoly(p, x, y)) return q; return null; };
export const quarterAt = (x, y) => inOne(QUARTERS, x, y);
/** Does what veldtcity.js put here belong to a quarter that is in the game? (By the lie of the whole town.) */
export const kept = (x, y) => !WOOD_ONLY || inOne(ALL_QUARTERS, x, y) === 'gate';
export const laneDist = (x, y) => { let best = 1e9; for (const [, w, ...p] of LANES) for (let i = 1; i < p.length; i++) best = Math.min(best, segDist(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) - w); for (const [, sx, sy, r] of SQUARES) best = Math.min(best, Math.hypot(x - sx, (y - sy) * 1.3) - r); return best; };

// ---- where the story happens
export const SITE = {
  gate: [3645, 5930], elder: [3790, 5700], pen: [5640, 4700], dye: at('dye', [7640, 5320]), bell: at('loom', [9400, 5470]), hall: WOOD_ONLY ? [6560, 5330] : [10440, 4800], tower: at('loom', [9740, 6590]), plaza: WOOD_ONLY ? [6560, 5540] : [10440, 5010],
};
/** The goats' pen: inside is within hw, hh of the middle, and the way in is on the left. */
export const PEN = { x: 5640, y: 4690, hw: 140, hh: 92 };
/** Fences: lines you cannot cross. */
export const FENCES = [
  [[5500, 4650], [5500, 4598], [5780, 4598], [5780, 4782], [5500, 4782], [5500, 4762]],
  [[3553, 5930], [3470, 5890], [3400, 5800], [3380, 5700]], [[3737, 5930], [3790, 5990], [3800, 6070]],
];
/** The wall of great pins round the town, with its two gates: the town gate in the south-west, the west gate by the wool. */
export const WALL = WOOD_ONLY ? [
  [[3737, 5930], [3800, 6070], [3760, 6500], [3640, 7100], [3920, 7620], [4400, 8020], [5000, 8160], [5700, 8180], [6340, 8060], [6780, 7700], [6880, 7220], [6720, 6760], [6820, 6340], [7060, 5940], [7170, 5400], [7120, 4860], [6840, 4380], [6320, 4210], [5700, 4150], [5100, 4240], [4500, 4150], [3950, 4330], [3560, 4540], [3340, 4900], [3380, 5700], [3400, 5800], [3470, 5890], [3553, 5930]],
] : [
  [[3737, 5930], [3800, 6070], [3760, 6500], [3700, 7100], [4000, 7650], [4400, 8000], [5000, 8150], [5700, 8170], [6700, 8060], [7600, 8160], [8500, 8040], [9600, 7960], [10700, 7870], [11300, 7120], [11760, 6100], [11870, 4800], [11720, 3500], [11120, 2650], [10200, 2340], [9400, 2560], [8950, 2950], [8300, 2700], [7750, 2350], [7300, 2130], [6400, 1940], [5000, 2030], [4000, 2380], [3600, 2800], [3600, 2966]],
  [[3600, 3136], [3560, 3700], [3420, 4300], [3360, 4900], [3380, 5700], [3400, 5800], [3470, 5890], [3553, 5930]],
];
/** Step one: the rick whose hay the giant in the gate gets up for, and the bed it is led to, beside its own bare roof. */
export const HAYRICK = [3352, 6262], OLDBED = [4262, 5556];
export const POSTS = [[3553, 5930, 22, 14], [3737, 5930, 22, 14], [HAYRICK[0], HAYRICK[1], 66, 26]]; // the town gate's two feet, and the rick
/** The Puppet Master's string: in from nowhere, through the gate, and all the way to the Loom Hall. */
export const STRING = WOOD_ONLY ? [[-60, 6300], [900, 6060], [1700, 6200], [2620, 6070], [3480, 6170], [3645, 5970], [3680, 5790], [3900, 5630], [4320, 5590], [4680, 5750], [5180, 5550], [5640, 5620], [6100, 5530], [6440, 5570], [6560, 5360]] : [[-60, 6300], [900, 6060], [1700, 6200], [2620, 6070], [3480, 6170], [3645, 5970], [3680, 5790], [3900, 5630], [4320, 5590], [4680, 5750], [5180, 5550], [5640, 5620], [6100, 5500], [6480, 5462], [6800, 5402], [7140, 5270], [7640, 5420], [8100, 5222], [8480, 5172], [8900, 5122], [9300, 4990], [9800, 5130], [10300, 5040], [10440, 4830]];
/** The dye square: three vats (red, yellow, blue), three flagpoles, the basket of white cloth and the rinsing trough. */
export const DYE = { vats: [[7480, 5300], [7640, 5324], [7800, 5300]].map(p => at('dye', p)), poles: [[7540, 5462], [7640, 5476], [7740, 5462]].map(p => at('dye', p)), basket: at('dye', [7392, 5412]), trough: at('dye', [7900, 5410]) };
/** The wool cart's road, from the gate to the Loom Hall's square. */
export const CART = [[3960, 5640], [4320, 5565], [4680, 5725], [5180, 5525], [5640, 5595], [6100, 5475], [6480, 5440], [6800, 5380], [7140, 5245], [7640, 5375], [8100, 5195], [8480, 5150], [8900, 5100], [9300, 4965], [9800, 5105], [10190, 5050]];
/** The big things the story is about, each on ground kept clear for it: { x, y (the middle of its foot), w (half its width), d (how deep it stands), h (how tall it is drawn) }. */
export const MARKS = {
  well: { x: 4680, y: 5676, w: 60, d: 36, h: 210 }, winch2: { x: 5390, y: 7090, w: 46, d: 28, h: 150 }, door: { x: 4500, y: 4850, w: 124, d: 40, h: 330 },
  forge: { x: 5290, y: 3452, w: 128, d: 84, h: 420 }, hatchW: { x: 6760, y: 3300, w: 0, d: 0, h: 60 }, hatchD: { x: 7340, y: 3500, w: 0, d: 0, h: 60 }, hatchG: { x: 6150, y: 4900, w: 0, d: 0, h: 60 },
  mill: { x: 6970, y: 5050, w: 66, d: 60, h: 260 }, mask: { x: 7700, y: 6230, w: 132, d: 90, h: 400 },
};
for (const [q, names] of [['wool', ['forge', 'hatchW']], ['dye', ['hatchD', 'mill', 'mask']], ['wool', ['hatchG']]]) for (const k of names) MARKS[k].x = moved(q, MARKS[k].x);
/** The braziers of the wool quarter, in the order the fire goes round. */
export const BRAZIERS = [[4850, 3340], [4900, 2990], [5410, 2660], [6040, 2660], [6290, 3390]].map(p => at('wool', p));
/** Dolls sit here with a kettle: a safe place, and your hearts come back. */
export const REST = [[4060, 5650], at('wool', [5470, 3700]), at('dye', [7440, 3930]), at('loom', [9180, 5080])];
/** Ways that are shut until something is done or won: { a, b (the two ends), by }. */
export const BARS = {
  gate: { a: [3553, 5930], b: [3737, 5930], by: 'strings' }, north: { a: [5250, 4150], b: [5350, 4152], by: 'ropes' }, west: { a: [3600, 2966], b: [3600, 3136], by: 'ropes' },
  wd: { a: [7010, 3390], b: [6980, 3520], by: 'guards' }, gd: { a: [6560, 5350], b: [6575, 5490], by: 'guards' }, gd2: { a: [6990, 6720], b: [7010, 6860], by: 'guards' }, dl: { a: [8600, 5060], b: [8610, 5210], by: 'guards' }, dl2: { a: [8690, 6460], b: [8710, 6610], by: 'guards' },
};
if (WOOD_ONLY) for (const k in BARS) if (k !== 'gate') delete BARS[k];
/** The harp of strings round the great hall's square, from one side of the hall to the other. */
export const HARP = [[10130, 4790], [10110, 5000], [10200, 5230], [10440, 5300], [10680, 5230], [10770, 5000], [10750, 4790]].map(([x, y]) => [x - 10440 + SITE.hall[0], y - 4800 + SITE.hall[1]]);
/** Little yards of pins: a middle, half a width and half a height, and where the way in is (none: over the top). */
export const YARDS = { mask: { x: moved('wool', 6640), y: 2330, hw: 110, hh: 76, way: 'left' }, needle: { x: 4240, y: 6250, hw: 100, hh: 72, way: WOOD_ONLY ? 'left' : null } };
/** Ground that must stay open: nothing on it, and nothing tall in front of it. [x0, y0, x1, y1] */
export const OPEN_GROUND = [...(WOOD_ONLY ? [[6180, 5060, 6960, 5860]] : []), ...SQUARES.filter(s => s[0] !== 'field').map(([, x, y, r]) => [x - r, y - r * 0.72, x + r, y + r * 0.66]), ...Object.values(MARKS).map(m => [m.x - m.w - 50, m.y - m.d, m.x + m.w + 50, m.y + 110]), ...[...BRAZIERS, ...REST].map(([x, y]) => [x - 80, y - 50, x + 80, y + 60]), ...Object.values(BARS).map(({ a, b }) => [Math.min(a[0], b[0]) - 90, Math.min(a[1], b[1]) - 70, Math.max(a[0], b[0]) + 90, Math.max(a[1], b[1]) + 90]), ...Object.values(YARDS).map(q => [q.x - q.hw - 40, q.y - q.hh - 20, q.x + q.hw + 40, q.y + q.hh + 70])];
/** Walking along a line of points: where you are after s pixels, and which way it goes there. */
export function along(pts, s) { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.hypot(bx - ax, by - ay); if (s <= n || i === pts.length - 1) { const t = Math.max(0, Math.min(1, s / n)); return [ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / n, (by - ay) / n]; } s -= n; } return [...pts[0], 1, 0]; }
export const long = pts => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);