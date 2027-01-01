// TEST: every planet to look at, one to a row. A broad way goes down the middle; to the right of it a piece of every
// biome of that planet, to the left every single thing it has, each with its name (client/gallery). It is on no chart
// and no story leads to it: only the F menu on the title screen goes here. Drawn in client/testart.js.

import { PLAN } from './testplan.js';

export const SW = 1440, SH = 960, GAP = 200, EDGE = 160, TOP = 860, STEP_Y = SH + GAP; // a plot; the paths; the edge; the yard with the ship

/** Ysmere in one of its ages: what a plot does to its planet while it is looked at, and gives back what undoes it. */
const era = n => ws => { const was = ws.ys.era; ws.ys.era = n; return () => { ws.ys.era = was; }; };
const healed = ws => { const was = ws.step; ws.step = 3; return () => { ws.step = was; }; };
/** One row for each planet: [planet, [[name, x, y on that planet (the middle of the view), 1 if you may walk on all of it (2: a room, seen without its roof), what it does to the planet]]]. */
export const ROWS = [
  ['Primer', [['THE TRAINING GROUND', 1260, 700]]],
  ['Stormloom', [['THE LANDING ISLE', 20330, 17500], ['THE VENT RIDGE', 19900, 18850], ['THE POND', 19950, 17300], ['THE GLASS ISLE', 26000, 16100], ['THE CLOUDS', 24200, 19650, 1]]],
  ['Flesheng', [['THE FLESH PLAIN', 69120, 46080], ['FLESH FOREST', 34560, 30720], ['FLESH FIELDS', 92160, 23040], ['WHITE GROVE', 61620, 46188], ['CLOT MARSH', 50377, 45251], ['BLOOD POOLS', 57392, 42198], ['SINEW THICKET', 59869, 47278], ['THE BLOOD SEA', 60000, 39800, 1]]],
  ['Corona', [['MUSCLE FLATS', 41100, 2000], ['VEIN FIELDS', 7927, 38265], ['SCAR PLAINS', 48384, 28224], ['BRUISE MARSH', 2000, 2000], ['THE BLOODSTREAM', 62600, 67400, 1]]],
  ['Hush', [['THE SHORE', 4911, 1671], ['THE WOODS', 3002, 1125], ['THE MEADOW', 4093, 6035], ['THE MARSH', 1638, 9580], ['THE BANK', 6275, 7944], ['THE VALLEY', 12002, 5489], ['THE HOLLOW', 14729, 6035], ['THE HIGHLAND', 7911, 853], ['THE STRAND', 6547, 10944], ['THE GLASS FIELD', 20456, 900], ['THE QUIET', 17729, 4944], ['THE VIOLET WOOD', 16911, 8489]]],
  ['Derma', [['FAIR SKIN', 17593, 3853], ['THE SCALP', 9411, 4671], ['FRECKLED SKIN', 13502, 4671], ['GOOSE BUMPS', 1229, 1100], ['CREASED SKIN', 1638, 5080], ['THE SCARS', 18411, 11216], ['THE NAVEL', 12000, 15700]]],
  ['Circuitra', [['CIRCUIT BOARD', 6100, 3400], ['BLACK SAND', 6050, 1950], ['ASH', 4700, 3200], ['RUST', 7600, 2200], ['THE STATIC SEA', 5000, 4760, 1]]],
  ['Fathom', [['LIGHT ROAD', 2300, 5600], ['THE SQUARE', 4950, 5560], ['PICKERS\' WAY', 5000, 4460], ['BOTTLE LANE', 6350, 4500], ['THE LAMP WORKS', 7060, 5600], ['THE KELP FOREST', 4900, 1700], ['THE RACE', 7300, 3640, 1], ['THE LONG BONES', 2120, 7340], ['THE TRENCH', 9800, 5600, 1], ['THE DARK', 12500, 5600, 1], ['THE FIRST LIGHTHOUSE', 8060, 1380], ['THE CHIMNEYS', 5400, 8620]]],
  ['Osseon', [['SOUL SAND VALLEY', 50480, 38420], ['BLUESAND SHORE', 69100, 20860], ['THE ACID SEA', 61911, 36944, 1], ['GLOAMHOLD', 25988, 24840], ['TEALMERE', 72034, 29404], ['SOULREACH', 43590, 46530]]],
  ['Tempus', [['THE LONG DUNES', 15300, 5400], ['THE CLAY PANS', 11600, 10400], ['THE OLD STONE', 14420, 2960], ['THE SLOW RIVER', 5800, 7300], ['THE DRY GRASS', 3300, 5500], ['THE LAKE', 5650, 10010], ['YSMERE', 15750, 8270, 0, era(1)], ['YSMERE, THE GATE', 14500, 8270, 0, era(1)], ['YSMERE, THE NORTH', 16250, 7480, 0, era(1)], ['YSMERE IN RUINS', 15750, 8270, 0, era(0)], ['THE FIRST CITY', 15750, 8270, 0, era(2)]]],
  ['Coldcourt', [['THE SNOWFIELDS', 11161, 1466], ['THE BLACK PINES', 1600, 3200], ['THE GLACIER', 14115, 1400], ['THE HOT SPRINGS', 15800, 5900], ['THE FROZEN LAKE', 13525, 10035], ['THE STONY SHORE', 4661, 11600, 1], ['THE VILLAGE', 7150, 8130], ['THE CASTLE GATE', 7800, 6700], ['THE KITCHENS', 5430, 5560, 2], ['THE YARD', 7800, 4630], ['THE STAFF ROOMS', 10080, 2700, 2], ['THE THRONE ROOM', 7800, 2500, 2]]],
  ['Lodestone', [['THE METAL WOODS', 4830, 4000], ['THE REED FLATS', 2830, 8830], ['THE FLOWER BEDS', 13000, 9170], ['THE SHARD BARRENS', 11330, 5500], ['A QUICKSILVER LAKE', 3170, 7330]]],
  ['Mossvale', [['THE MOSSWOOD', 4170, 3000], ['THE SOAK', 3500, 7670], ['THE GLOWCAP HOLLOWS', 13170, 5000], ['THE SUN MEADOW', 10500, 8670], ['THE GREAT TREE', 4800, 3000, 0, healed]]],
  ['Empyrean', [['THE CLOUD MEADOWS', 42500, 7600], ['THE GOLDEN WOOD', 1900, 7600], ['THE BLOSSOM ORCHARD', 22200, 7640], ['THE CRYSTAL GROVE', 6800, 7600], ['THE LINE', 7400, 14466, 1], ['THE ASH FOREST', 36200, 18600], ['THE EMBER FIELDS', 4700, 18600], ['THE OBSIDIAN CRAGS', 2200, 18600], ['THE WOOD QUARTER', 19000, 14680], ['THE GREAT HALL', 21660, 14390]]], // (the Band and Paint quarters are put away for now: veldtmap.js. Theirs were 20390, 12900 and 22740, 14590; the hall stood at 25540, 13990)
];
export const AVE = 900; // how broad the way down the middle is
const HALLS = ROWS.map(([planet]) => PLAN[planet] ?? []), STEP = SW + GAP;
/** Where the broad way begins. */
export const MID = EDGE + Math.max(0, ...HALLS.map(l => l.length)) * STEP;
const xOf = col => (col < 0 ? MID + col * STEP : MID + AVE + col * STEP), yOf = row => TOP + row * STEP_Y;
/** The biomes, from the broad way to the right. */
export const PLOTS = ROWS.flatMap(([planet, list], row) => list.map(([name, sx, sy, free, pose], col) => ({ planet, name, sx, sy, free: free === 1, room: free === 2, pose, row, col, x: xOf(col), y: yOf(row) })));
/** The pieces, from the broad way to the left: `put` says which stand on it, and where. */
export const PIECES = HALLS.flatMap((list, row) => list.map(([name, at, put], i) => ({ planet: ROWS[row][0], name, sx: at?.[0], sy: at?.[1], bare: !at, put, free: true, row, col: -1 - i, x: xOf(-1 - i), y: yOf(row) })));
const ALL = new Map([...PLOTS, ...PIECES].map(p => [p.row * 100 + p.col, p])), grid = (row, col) => ALL.get(row * 100 + col) ?? null;
export const MW = MID + AVE + Math.max(...ROWS.map(r => r[1].length)) * STEP - GAP + EDGE, MH = TOP + ROWS.length * STEP_Y;
export const PAD = { x: MID + AVE / 2, y: 380, down: 380 };

/** Which column of plots is here, and if it is the plot itself and not the path beside it. The broad way is no column. */
const column = x => { const over = x < MID ? x - MID : x - MID - AVE, col = Math.floor(over / STEP); return x >= MID && x < MID + AVE ? [null, false] : [col, over - col * STEP < SW]; };
/** The plot you are in, if you are in one. */
export function plotAt(x, y) {
  const [col, on] = column(x), row = Math.floor((y - TOP) / STEP_Y); return on && row >= 0 && y - yOf(row) < SH ? grid(row, col) : null;
}
/** Just outside a plot, under its sign. */
export const front = p => [p.x + SW / 2, p.y - 40];
/** The nearest plot of a row to this column, on the same side. */
const near = (row, col) => { for (let c = col; c < 0; c++) if (grid(row, c)) return grid(row, c); for (let c = Math.max(0, col); c >= 0; c--) if (grid(row, c)) return grid(row, c); return null; };
/** What lies each way from here. */
export function nextTo(x, y) {
  const here = plotAt(x, y), [col, on] = column(x), r = (y - TOP) / STEP_Y, row = Math.floor(r), low = r < 0 || r - row > SH / STEP_Y;
  if (here) return { left: grid(here.row, here.col - 1), right: grid(here.row, here.col + 1), up: near(here.row - 1, here.col), down: near(here.row + 1, here.col) };
  if (col === null) { const say = (q, name) => (ROWS[q] ? { planet: ROWS[q][0], name } : null); return low ? { left: null, right: null, up: say(row, 'ITS ROW'), down: say(row + 1, 'ITS ROW') } : { left: grid(row, -1) && { planet: ROWS[row][0], name: 'EVERY PIECE' }, right: say(row, 'ITS BIOMES'), up: say(row - 1, 'ITS ROW'), down: say(row + 1, 'ITS ROW') }; }
  return { left: on || low ? null : grid(row, col), right: on || low ? null : grid(row, col + 1), up: low ? near(row, col) : null, down: low ? near(row + 1, col) : null }; // on a path: beside a plot, or above and below one
}
// ---- the planets the plots look at: each is made once, stands still, and is never saved
let WORLDS = {}; const states = new Map(), NOBODY = { x: 0, y: 0, keys: {}, tools: [] };
export const bind = w => { WORLDS = w; };
export function stateOf(planet) {
  if (!states.has(planet)) { let ws = null; try { ws = WORLDS[planet]?.create({ tick: 0, aboard: { layout: 2 }, players: {}, worlds: {}, progress: { done: [] } }) ?? null; if (ws && 'flip' in ws) ws.flip = false; if (ws?.ys) ws.ys.stage = 2; /* Ysmere, risen */ } catch { ws = null; } states.set(planet, ws); }
  return states.get(planet);
}

export const testworld = {
  name: 'Test', mapW: MW, mapH: MH, pad: PAD,
  create: () => ({ clock: 0 }),
  music: () => 'tune_town',
  solid(ws, x, y) {
    if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
    const p = plotAt(x, y); if (!p || p.free || p.planet === 'Primer') return false; // (nothing stands in your way among the pieces)
    NOBODY.x = x - p.x - SW / 2 + p.sx; NOBODY.y = y - p.y - SH / 2 + p.sy;
    const its = stateOf(p.planet), undo = its && p.pose?.(its); try { return !!WORLDS[p.planet]?.solid?.(its, NOBODY.x, NOBODY.y, NOBODY); } catch { return false; } finally { undo?.(); }
  },
  arrive(state, ws, player) { player.notice = 'TEST: ONE PLANET TO A ROW. LEFT: EVERY PIECE OF IT. RIGHT: ITS BIOMES. M: THE MAP.'; player.noticeId = (player.noticeId ?? 0) + 1; },
  walked() {},
  tick(state, ws) { ws.clock++; },
  command: () => false,
  target: () => null,
  use() {},
  objectives: () => [['WALK DOWN: ONE ROW FOR EACH PLANET', false, true], ['LEFT: EVERY PIECE OF THAT PLANET, WITH ITS NAME', false, true], ['RIGHT: THE BIOMES OF THAT PLANET', false, true], ['PRESS M: THE MAP. CLICK A PICTURE TO GO THERE', false, true]],
};
