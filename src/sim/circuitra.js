// CIRCUITRA (Circuitra.java): black sand over a dead computer the size of a world. Wake its power core (turn the
// circuit tiles), its memory bank (3 data shards) and its antenna (repeat the pad pattern), then reboot ROOT.
// The crew share the machine. No drawing, no input; the state is plain data. When the ship's airlock faces the other
// way, the places are mirrored north to south (`ws.flip`); each place keeps its own shape.

import { gain } from './bag.js';
import { JavaRandom, nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';
import { ask } from './choice.js';

export const CELL = 10, CX = 1600, CY = 700, MW = CELL * CX, MH = CELL * CY;
const PAD_Y = 2500;
export const PAD = { x: 3000, y: PAD_Y, down: MH - PAD_Y };
export const Y = (ws, y) => (ws.flip ? MH - y : y);
const row = (ws, j) => (ws.flip ? CY - 1 - j : j);
export const GW = 4, GH = 3, GT = 60;
export const SIMON_LEN = [3, 4, 5, 6];
export const NODE_NAME = ['THE TERMINAL', 'THE POWER CORE', 'THE MEMORY BANK', 'THE ANTENNA ARRAY', 'ROOT'];
const PAD_NAME = ['THE TERMINAL', 'THE POWER CORE', 'THE MEMORY BANK', 'THE ANTENNA', 'ROOT'];
const STAGE = ['TALK TO THE TERMINAL BY YOUR PAD', 'BRING THE NODES ONLINE: POWER, MEMORY AND SIGNAL', 'REBOOT ROOT, THE CPU', 'CIRCUITRA IS ALIVE'];
const HAZE_CYCLE = 2000, HAZE_DEPTH = 25, ZAP_RANGE = 9;

// ---- the land (unmirrored cells), the same numbers as the Java game ----

export function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return h & 0x7fffffff;
}
export function noise(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s) / 0x7fffffff, b = hash(x0 + 1, y0, s) / 0x7fffffff;
  const c = hash(x0, y0 + 1, s) / 0x7fffffff, d = hash(x0 + 1, y0 + 1, s) / 0x7fffffff;
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

const SHORE = Float64Array.from({ length: CX }, (_, x) => 470 + (noise(x / 80, 0.5, 417) - 0.5) * 120 + (noise(x / 18, 3.5, 418) - 0.5) * 24);
/** Where the sea begins at x (px, unmirrored). */
export const shoreAt = x => { const c = Math.max(0, Math.min(CX - 1.001, x / CELL)), i = Math.floor(c); return (SHORE[i] + (SHORE[Math.min(CX - 1, i + 1)] - SHORE[i]) * (c - i)) * CELL; };
const inside = (x, y) => x >= 0 && y >= 0 && x < CX && y < CY;
export const seaCell = (x, y) => inside(x, y) && y > SHORE[x] && Math.hypot(x - 300, y - 200) >= 14;
export const beachCell = (x, y) => {
  if (!inside(x, y) || seaCell(x, y) || y < SHORE[x] - 30) return false;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (seaCell(x + i, y + j)) return true;
  return false;
};
// The four countries: 0 black sand, 1 ash, 3 rust, 4 circuit board (2 has left the game). Each spot belongs to the nearest of these
// places (px, unmirrored), with the borders pushed about by noise; along the sea it is black sand everywhere.
const COUNTRY = [
  [3000, 2350, 4], [3150, 1450, 4], [2850, 480, 4], [7700, 700, 4], [6100, 3400, 4], [1500, 2700, 3], [450, 2150, 3], [7600, 2200, 3], [9300, 3700, 3],
  [250, 450, 1], [1300, 850, 1], [4700, 3200, 1], [9100, 2100, 1], [4350, 350, 4], [4950, 1200, 4], [9450, 650, 0], [6300, 550, 0], [6050, 1950, 0], [3000, 3500, 0], [7700, 3650, 0],
  [10800, 900, 4], [11500, 2700, 3], [12900, 1300, 1], [13900, 3300, 0], [14600, 600, 4], [10500, 3900, 0], [12200, 4200, 0], [15300, 2300, 3], [12000, 2000, 4], [15200, 3900, 1],
];
export function regionAt(x, y) {
  if (SHORE[Math.max(0, Math.min(CX - 1, Math.floor(x / CELL)))] * CELL - y < 170 + noise(x / 260, 7.5, 72) * 200) return 0;
  const u = x + (noise(x / 640, y / 640, 73) - 0.5) * 900 + (noise(x / 150, y / 150, 74) - 0.5) * 200, v = y + (noise(x / 640, y / 640, 75) - 0.5) * 900 + (noise(x / 150, y / 150, 76) - 0.5) * 200;
  let best = 1e12, z = 0;
  for (const [a, b, k] of COUNTRY) { const d = (u - a) * (u - a) + (v - b) * (v - b); if (d < best) { best = d; z = k; } }
  return z;
}
export const zoneCell = (x, y) => regionAt((x + 0.5) * CELL, (y + 0.5) * CELL);

const near2 = (x, y) => Math.min(SHORE.length - 1, Math.max(0, x));
/** The nearest cell to (cx, cy) that is land. */
function landCell(cx, cy) {
  let y = cy;
  while (seaCell(near2(cx), y)) y--;
  return [cx * CELL + 5, y * CELL + 5];
}

const TERM = [3130, 1950], MEM = [1400, 900], ANT = [8200, 800], CPU = [3000, 520], VAULT = [2660, 670];
const CORE = [1800, Math.min(SHORE[180] * CELL - 260, 2200)];
export const PLACE = { term: TERM, core: CORE, mem: MEM, ant: ANT, cpu: CPU, vault: VAULT };
const NODES = [TERM, CORE, MEM, ANT, CPU];
const TPAD = [[TERM[0] + 150, TERM[1] + 90], [CORE[0] - 200, CORE[1] + 90], [MEM[0] + 220, MEM[1] + 120], [ANT[0] - 240, ANT[1] + 150], [CPU[0] + 260, CPU[1] + 140]]
  .map(([x, y]) => landCell(Math.trunc(x / CELL), Math.trunc(y / CELL)));

/** The coolant lakes: middle and half size. */
export const LAKES = [[3690, 2760, 250, 150], [620, 1330, 270, 170], [5600, 2500, 370, 210], [7300, 1300, 300, 180], [9300, 1700, 300, 190], [3900, 3300, 300, 170], [8320, 3200, 340, 200], [5650, 560, 270, 150], [420, 3200, 250, 170], [1850, 400, 210, 120], [11200, 2000, 330, 190], [13200, 2900, 380, 210], [14400, 1600, 260, 160], [12300, 600, 280, 150], [10900, 3600, 300, 170], [15000, 3000, 300, 180]];
/** How far inside a lake a spot is, in px or so (unmirrored); below 0 it is dry. */
export function lakeAt(x, y) {
  let best = -999;
  for (const [a, b, rx, ry] of LAKES) {
    const dx = (x - a) / rx, dy = (y - b) / ry;
    if (dx > 1.7 || dx < -1.7 || dy > 1.9 || dy < -1.9) continue;
    best = Math.max(best, (1 - Math.hypot(dx, dy) + (noise(x / 110, y / 110, 113) - 0.5) * 0.6 + (noise(x / 38, y / 38, 114) - 0.5) * 0.14) * ry);
  }
  return best;
}
export const lakeCell = (x, y) => inside(x, y) && lakeAt((x + 0.5) * CELL, (y + 0.5) * CELL) > 0;

/** Where a pipe pours into a lake: always over the bank that is farther up the screen, whichever way the planet lies. */
const poured = [null, null];
export function pipes(ws) {
  return poured[+ws.flip] ??= LAKES.filter((_, i) => i % 3 !== 1).map(([a, b, rx, ry]) => {
    const x = Math.round((a + rx * 0.15) / 4) * 4;
    let y = Y(ws, b);
    while (lakeAt(x, Y(ws, y)) > 0) y -= 4;
    return [x, y];
  });
}

// ---- the big things: chips like houses, cogs, magnets. Solid where they stand; how they look is client/circuitthings.js ----

/** How wide and how deep each kind stands, in dots of 4 px, one pair for every design of it. */
export const BIG = {
  chip: [[66, 34], [62, 38], [84, 26], [56, 30], [60, 34]], can: [[28, 12], [22, 10], [34, 14], [24, 10]], ohm: [[62, 8], [54, 8], [70, 9]], xtal: [[40, 14], [34, 12]],
  cog: [[70, 16], [52, 14], [84, 18]], screw: [[18, 9], [16, 8], [20, 9]], trunk: [[92, 24], [74, 22]], heap: [[64, 24], [48, 20]],
  fins: [[60, 24], [46, 22], [76, 22], [40, 20]], fan: [[58, 30], [50, 26]], stack: [[34, 14], [40, 16]],
  shoe: [[52, 12], [44, 12]], rod: [[20, 10], [24, 12]], coil: [[58, 22], [46, 20]],
};
const LIVES = [[['shoe', 3], ['rod', 4], ['coil', 3]], [['fins', 6], ['stack', 2], ['fan', 2]], [], [['cog', 4], ['screw', 5], ['trunk', 2], ['heap', 3]], [['chip', 5], ['can', 5], ['ohm', 3], ['xtal', 2]]];
const LEAD = [['shoe', 'coil', 'shoe'], ['fins', 'fan', 'stack', 'fins'], [], ['cog', 'heap', 'trunk'], ['chip']]; // the biggest of a stand goes down first
const NEAR_PAD = [['chip', 0, 2700, 2330], ['chip', 1, 2580, 2690], ['can', 0, 3350, 2290], ['can', 1, 3450, 2345], ['ohm', 0, 3330, 2590], ['chip', 2, 3560, 2140], ['can', 2, 2480, 2380], ['chip', 3, 2640, 2020], ['xtal', 0, 2790, 2880], ['chip', 4, 3150, 2960]];
/** The story's places as they lie on the screen, both ways up, each with about half its width: nothing big may stand in front of them, nothing small on them. */
let sights = null;
const inSight = () => sights ??= [false, true].flatMap(flip => {
  const ws = { flip }, [gx, gy] = grid(ws), put = p => at(ws, p);
  return [[...put(TERM), 70], [...put(CORE), 80], [...put(MEM), 130], [...put(ANT), 100], [...put(CPU), 215], [...put(VAULT), 80], ...[0, 1, 2, 3].map(k => [...simonPad(ws, k), 60]), ...[30, 90, 150].map(y => [gx + 120, gy + y, 150]),
    ...TPAD.map(p => [...put(p), 70]), ...PICKUPS().map(p => [...put([p.x, p.y]), 50])].map(([x, y, r]) => ({ flip, x, y, r }));
});
const LOWER = { ohm: 160, xtal: 190, heap: 180, coil: 180 }; // how far up the screen it reaches from its foot; the rest 260
export const hides = (k, v, x, y) => inSight().find(s => { const f = Y(s, y); return Math.abs(s.x - x) < BIG[k][v][0] * 2 + s.r && f > s.y - 30 && f - (LOWER[k] ?? 260) < s.y + 40; });
const PEN = 600;
let bigs = null, pens = null;
/** Every big thing: { k, v, x, y } with (x, y) the middle of its foot, unmirrored. The same every time. */
export function giants() {
  if (bigs) return bigs;
  bigs = [];
  pens = new Map();
  const keep = [[PAD.x, PAD.y, 170], [TERM[0], TERM[1], 190], [CORE[0], CORE[1], 210], [CORE[0] + 190, CORE[1] + 20, 260], [MEM[0], MEM[1], 260], [ANT[0], ANT[1], 170], [ANT[0], ANT[1] + 160, 220], [CPU[0], CPU[1], 330], [VAULT[0], VAULT[1], 170],
    ...[false, true].flatMap(flip => pipes({ flip }).map(([x, y]) => [x - 60, Y({ flip }, y), 190])), ...TPAD.map(p => [...p, 160]), ...PICKUPS().map(p => [p.x, p.y, 90]), ...SERVERS.map(p => [...p, 60]), ...NESTS.map(p => [...p, 60]), ...SNAKES.map(p => [...p, 50])];
  const line = traceMap(true).id;
  const fits = (k, v, x, y) => {
    const hw = BIG[k][v][0] * 2, d = BIG[k][v][1] * 4;
    if (x - hw < 60 || x + hw > MW - 60 || y - d - 260 < 0) return false;
    if (keep.some(([a, b, r]) => Math.hypot(Math.max(0, Math.abs(x - a) - hw), Math.max(0, Math.abs(y - b) - d)) < r)) return false;
    if (hides(k, v, x, y)) return false;
    if (bigs.some(o => Math.abs(o.x - x) < hw + BIG[o.k][o.v][0] * 2 + 62 && Math.abs(o.y - y) < Math.max(d, BIG[o.k][o.v][1] * 4) + 70)) return false;
    for (let a = -hw - 40; a <= hw + 40; a += 20) for (let b = -d - 40; b <= d + 60; b += 20) {
      const i = Math.floor((x + a) / CELL), j = Math.floor((y + b) / CELL);
      if (!inside(i, j) || SHORE[i] * CELL - (y + b) < 150 || (line[j * CX + i] > 0 && line[j * CX + i] < 9)) return false;
      if (lakeAt(x + a, y + b) > -40) return false;
    }
    return true;
  };
  const stand = (k, v, x, y) => { const o = { k, v, x: Math.round(x / 4) * 4, y: Math.round(y / 4) * 4 }; bigs.push(o); const key = Math.floor(o.x / PEN) * 100 + Math.floor(o.y / PEN); if (!pens.has(key)) pens.set(key, []); pens.get(key).push(o); };
  for (const [k, v, x, y] of NEAR_PAD) stand(k, v, x, y);
  const r = (a, b, s) => hash(a, b, s) / 0x7fffffff;
  for (let j = 0; j < 9; j++) for (let i = 0; i < 27; i++) { // stands of three to six, and bare ground between them
    const cx = 300 + i * 590 + r(i, j, 201) * 300, cy = 340 + j * 530 + r(i, j, 202) * 260;
    if (r(i, j, 203) > 0.66 || Math.hypot(cx - PAD.x, cy - PAD.y) < 560) continue;
    const many = 1 + Math.floor(r(i, j, 204) * 3);
    for (let n = 0, tries = 0; n < many && tries < 44; tries++) {
      const q = i * 50 + tries, a = r(q, j, 205) * 6.283, l = n ? 90 + r(q, j, 206) * 260 : tries * 14, x = cx + Math.cos(a) * l * 1.2, y = cy + Math.sin(a) * l * 0.8;
      const z = regionAt(x, y); // (what grows there; a border stand is mixed)
      let pick = r(q, j, 207) * LIVES[z].reduce((s, e) => s + e[1], 0), k = LIVES[z][0][0];
      for (const [name, w] of LIVES[z]) { if (pick < w) { k = name; break; } pick -= w; }
      if (n < (z === 4 ? 2 : 1)) k = LEAD[z][hash(i * 50 + n, j, 209) % LEAD[z].length];
      const v = hash(q, j, 208) % BIG[k].length, hw = BIG[k][v][0] * 2;
      if (regionAt(x - hw, y) !== z || regionAt(x + hw, y) !== z || !fits(k, v, x, y)) continue;
      stand(k, v, x, y);
      n++;
    }
  }
  return bigs;
}
/** The big things standing in or near that box (unmirrored). */
export function giantsIn(x0, y0, x1, y1) {
  giants();
  const out = [];
  for (let i = Math.floor(x0 / PEN); i <= Math.floor(x1 / PEN); i++) for (let j = Math.floor(y0 / PEN); j <= Math.floor(y1 / PEN); j++) for (const o of pens.get(i * 100 + j) ?? []) if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) out.push(o);
  return out;
}
const bigNear = (x, y) => giantsIn(x - 230, y - 190, x + 230, y + 190).some(o => Math.abs(o.x - x) < BIG[o.k][o.v][0] * 2 + 34 && Math.abs(o.y - y) < BIG[o.k][o.v][1] * 4 + 34);
/** You stand on your feet, 24 px below your middle. */
const FOOT = 24;
const inGiant = (ws, x, y) => giantsIn(x - 220, Y(ws, y) - 220, x + 220, Y(ws, y) + 220).some(o => { const f = Y(ws, o.y), [w, d] = BIG[o.k][o.v]; return Math.abs(o.x - x) < w * 2 + 6 && y + FOOT > f - d * 4 && y + FOOT < f + 4; });
const inLake = (ws, x, y) => lakeAt(x, Y(ws, y + FOOT)) > 0 || pipes(ws).some(([a, b]) => x > a - 184 && x < a + 48 && y + FOOT > b - 40 && y + FOOT < b + 6);

export const SERVERS = [[2300, 1300], [3800, 1500], [1000, 1500], [5200, 1400], [2200, 600], [4000, 400], [6500, 1200], [8200, 2200], [7400, 3800], [2000, 3600], [5200, 3200], [9000, 600], [10900, 1500], [12600, 2300], [13800, 900], [15100, 1900]]
  .flatMap(([cx, cy]) => [0, 1, 2, 3].map(k => [cx + k * 80, cy + (k % 2) * 6]))
  .filter(([x, y]) => !seaCell(Math.trunc(x / CELL), Math.trunc(y / CELL)));

/** The copper traces under the sand: which line (1 power, 2 memory, 3 signal, 4 ROOT, 9 dim) and how far along. */
let traces = null, whole = false;
export function traceMap(lines = false) {
  if (traces && (lines || whole)) return traces;
  if (traces) return clearings();
  const id = new Uint8Array(CX * CY), ord = new Int16Array(CX * CY), paths = [];
  const trace = (x0, y0, x1, y1, kind) => {
    const path = [[x0, y0]];
    let x = x0, y = y0, n = 0;
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0), bend = Math.trunc(Math.min(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 3);
    while (x !== x1 || y !== y1) {
      if (inside(x, y) && id[y * CX + x] === 0) { id[y * CX + x] = kind; ord[y * CX + x] = n; }
      n++;
      const rx = Math.abs(x1 - x), ry = Math.abs(y1 - y), ax = x, ay = y;
      if (rx > bend && rx > 0 && !(ry > 0 && rx <= bend)) x += dx;
      else if (rx > 0 && ry > 0) { x += dx; y += dy; } else if (ry > 0) y += dy; else x += dx;
      const way = `${x - ax},${y - ay}`;
      if (path.way !== undefined && path.way !== way) path.push([ax, ay]);
      path.way = way;
    }
    if (inside(x1, y1)) { id[y1 * CX + x1] = kind; ord[y1 * CX + x1] = n; }
    paths.push({ kind, pts: [...path, [x1, y1]] });
  };
  const c = v => Math.trunc(v / CELL), tx = c(TERM[0]), ty = c(TERM[1]);
  trace(tx, ty, c(CORE[0] + 70 + GW * GT), c(CORE[1] - 70 + GT * 1.5), 1);
  trace(tx, ty, c(MEM[0]), c(MEM[1]) + 8, 2);
  trace(tx, ty, c(ANT[0]), c(ANT[1]) + 10, 3);
  trace(tx, ty, c(CPU[0]), c(CPU[1]) + 40, 4);
  traces = { id, ord, paths };
  return lines ? traces : clearings();
}
/** Marks (8) where nothing small lies: the wilds (sim/wilds.js) grow in thick groups with open ground between them, and keep off the big things. */
function clearings() {
  const { id } = traces;
  whole = true;
  for (let j = 0; j < CY; j += 4) for (let i = 0; i < CX; i += 4) {
    const x = i * CELL + 20, y = j * CELL + 20;
    if (noise(i / 34, j / 34, 131) > 0.6 && lakeAt(x, y) < -46 && lakeAt(x, y - 30) < -46 && !bigNear(x, y) && !inSight().some(s => Math.hypot(s.x - x, Y(s, y) - s.y) < s.r + 60)) continue;
    for (let q = 0; q < 16; q++) { const c = (j + (q >> 2)) * CX + i + (q & 3); if (id[c] === 0) id[c] = 8; }
  }
  return traces;
}

// ---- places on this planet, as it lies ----

export const at = (ws, p) => [p[0], Y(ws, p[1])];
export const grid = ws => [CORE[0] + 70, Y(ws, CORE[1]) - 70];
export const simonPad = (ws, k) => [ANT[0] - 62 + (k % 2) * 124, Y(ws, ANT[1]) + 110 + Math.trunc(k / 2) * 90];
export const tpad = (ws, k) => at(ws, TPAD[k]);
export const isSea = (ws, x, y) => seaCell(Math.floor(x / CELL), row(ws, Math.floor(y / CELL)));

export const hazeAt = tick => {
  const p = (tick % HAZE_CYCLE) / HAZE_CYCLE;
  const e = Math.max(0, Math.min(1, p < 0.3 ? p / 0.3 : p < 0.5 ? 1 : p < 0.8 ? 1 - (p - 0.5) / 0.3 : 0));
  return e * e * (3 - 2 * e);
};
/** Does the haze lie over this unmirrored cell? */
export const hazedCell = (haze, x, y) => haze > 0 && inside(x, y) && !seaCell(x, y) && y <= SHORE[x]
  && SHORE[x] - y < haze * HAZE_DEPTH * (0.75 + 0.25 * noise(x / 30, 9.5, 61));

// ---- the story ----

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const count = list => list.filter(Boolean).length;
export const rot = m => ((m << 1) | (m >> 3)) & 15;
export const nodesOn = ws => ws.coreOn && ws.memOn && ws.antOn;
export const stage = ws => (!ws.talked ? 0 : !nodesOn(ws) ? 1 : !ws.rebooted ? 2 : 3);
// The bugs to debug lie all over the land: two count in the west, two in the middle and two in the east.
export const BUGS = 6;
const AREA = ['WEST', 'MIDDLE', 'EAST'], EACH = 2;
export const areaOf = x => (x < 3400 ? 0 : x < 6700 ? 1 : 2);
/** How many count so far in each area. (A save from before they were told apart keeps its number, the west filled first.) */
export const tally = ws => ws.areas ?? AREA.map((_, a) => Math.max(0, Math.min(EACH, (ws.debugged ?? 0) - a * EACH)));
const bugsDone = ws => tally(ws).reduce((a, b) => a + b, 0);
const bugsLeft = ws => AREA.filter((_, a) => tally(ws)[a] < EACH).join(', ');
/** A bug is debugged, by hand or by a blow (movehits.js). */
export function debug(ws, b, player) {
  b.dead = 3000;
  const a = areaOf(b.hx ?? b.x), areas = ws.areas ??= tally(ws);
  if (areas[a] < EACH) { areas[a]++; ws.debugged = bugsDone(ws); say(player, `DEBUGGED (${ws.debugged}/${BUGS})`); } else say(player, bugsLeft(ws) ? `DEBUGGED. ENOUGH OF THESE: THE REST ARE ${bugsLeft(ws)}` : 'DEBUGGED');
}
/** What still keeps the vault shut. */
export const shutBy = ws => [!ws.rebooted && 'REBOOT ROOT', bugsDone(ws) < BUGS && `DEBUG ${BUGS - bugsDone(ws)} BUGS (${bugsLeft(ws)})`, count(ws.seen) < 5 && `VISIT THE OTHER NODES (${count(ws.seen)}/5)`].filter(Boolean);
export const vaultOpen = ws => ws.bugBeaten || !shutBy(ws).length;
export const padOn = (ws, k) => k === 0 || (k === 1 && ws.coreOn) || (k === 2 && ws.memOn) || (k === 3 && ws.antOn) || (k === 4 && (ws.rebooted || nodesOn(ws)));
const nextPad = (ws, k) => { for (let j = 1; j <= 5; j++) { const q = (k + j) % 5; if (padOn(ws, q)) return q; } return k; };

const SIDES = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
/** Which tiles carry current: in from the left of the middle row, along every joined pair. */
export function powered(ws) {
  const on = new Array(GW * GH).fill(false);
  if (!ws.rod && !ws.coreOn) return on;
  const queue = [];
  if (ws.tiles[GW] & 8) { on[GW] = true; queue.push(GW); }
  while (queue.length) {
    const i = queue.shift(), x = i % GW, y = Math.trunc(i / GW);
    for (const [dx, dy, bit, back] of SIDES) {
      if (!(ws.tiles[i] & bit)) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (!on[j] && (ws.tiles[j] & back)) { on[j] = true; queue.push(j); }
    }
  }
  return on;
}

const NESTS = [[6200, 1500], [7600, 2600], [8800, 3600], [1500, 3200], [4500, 3600], [6000, 4200], [MEM[0], MEM[1] + 200], [ANT[0] + 500, ANT[1] + 600],
  [2400, 1400], [3900, 1600], [1100, 1600], [CORE[0] + 200, CORE[1] - 200], [5200, 1500], [2300, 700], [4000, 600], [3000, 1300], [10600, 2300], [11900, 3300], [13400, 1900], [14800, 2700], [12800, 800], [15200, 1000]];
const SNAKES = [[6500, 2000], [7800, 3000], [8800, 1500], [1500, 3500], [5000, 3800], [7000, 4000], [9000, 4200], [2200, 1700], [3900, 1100], [1300, 1200], [4800, 1700], [2700, 1200], [3500, 700], [5300, 900], [10700, 1200], [12100, 2700], [13600, 3500], [14700, 2000], [11400, 4000]];
export const MOTHS = (() => {
  const list = [];
  for (let k = 0; k < 24; k++) {
    const c = 40 + k * 65, x = c * CELL, y = SHORE[Math.min(CX - 1, c)] * CELL - 90;
    if (Math.hypot(x - 3000, y - 2000) < 400) continue;
    for (let m = 0; m < 6; m++) list.push([x + hash(k, m, 1) % 80 - 40, y + hash(k, m, 2) % 50 - 25, hash(k, m, 3) % 600 / 100]);
  }
  return list;
})();
export function moth(ws, k, tick) {
  const [x, y, seed] = MOTHS[k], ph = seed + tick * 0.07;
  return [x + Math.sin(ph * 1.3) * 34 + Math.sin(ph * 3.1) * 8, Y(ws, y) + Math.cos(ph * 0.9) * 22 + Math.sin(ph * 2.3) * 6, ph];
}

const PICKUPS = () => [
  { what: 'rod', ...cellSpot(150, 230) }, { what: 'shard', ...cellSpot(220, 120) }, { what: 'shard', ...cellSpot(590, 345) }, { what: 'shard', ...cellSpot(900, 270) },
];
function cellSpot(cx, cy) { const [x, y] = landCell(cx, cy); return { x, y }; }

function create(state) {
  const r = new JavaRandom(777);
  const tiles = Array.from({ length: GW * GH }, () => (r.next(1) !== 0 ? 10 : 3)); // decoys: straights and corners
  const path = [4, 5, 1, 2, 6, 7];
  path.forEach((i, k) => {
    const gx = i % GW, gy = Math.trunc(i / GW);
    const prev = k === 0 ? [-1, 1] : [path[k - 1] % GW, Math.trunc(path[k - 1] / GW)];
    const next = k === path.length - 1 ? [GW, 1] : [path[k + 1] % GW, Math.trunc(path[k + 1] / GW)];
    tiles[i] = [prev, next].reduce((m, [ox, oy]) => m | (oy < gy ? 1 : ox > gx ? 2 : oy > gy ? 4 : 8), 0);
  });
  for (let i = 0; i < tiles.length; i++) for (let t = 1 + r.nextInt(3); t > 0; t--) tiles[i] = rot(tiles[i]);
  const flip = !farSideUp(airlockRoom(state.aboard.layout));
  const ws = {
    flip, talked: false, coreOn: false, memOn: false, antOn: false, rebooted: false, bugBeaten: false, rod: false, shards: 0, debugged: 0,
    seen: [false, false, false, false, false], tiles, simon: null, boot: 0, booter: null, home: { x: PAD.x, y: PAD.y },
  };
  ws.pickups = PICKUPS().map(p => ({ ...p, y: Y(ws, p.y), taken: false }));
  ws.bugs = NESTS.filter(([x, y]) => !seaCell(Math.trunc(x / CELL), Math.trunc(y / CELL)))
    .map(([x, y]) => ({ x, y: Y(ws, y), hx: x, hy: Y(ws, y), vx: 0, vy: 0, dead: 0, cool: 0, t: 0 }));
  ws.snakes = SNAKES.filter(([x, y]) => !seaCell(Math.trunc(x / CELL), Math.trunc(y / CELL)))
    .map(([x, y]) => ({ x, y: Y(ws, y), dir: Math.floor(nextRandom(state) * 4), run: 40, cool: 0, body: Array.from({ length: 14 }, () => [x, Y(ws, y)]) }));
  return ws;
}

/** The machines themselves; the sand is open. (A bug crawls in under the servers, so that a row of them never keeps you and it apart.) */
function machine(ws, x, y, bug = false) {
  const box = (p, wide, up) => Math.abs(x - p[0]) < wide && y > Y(ws, p[1]) - up && y < Y(ws, p[1]) + 6;
  return box(TERM, 52, 34) || box(CORE, 60, 44) || box(MEM, 128, 44) || box(ANT, 64, 40) || box(CPU, 210, 100) || box(VAULT, 70, 50)
    || (!bug && SERVERS.some(([a, b]) => Math.abs(x - a) < 34 && y > Y(ws, b) - 26 && y < Y(ws, b) + 4)) || inGiant(ws, x, y);
}
function solid(ws, x, y) {
  if (x < 20 || y < 20 || x > MW - 20 || y > MH - 20) return true;
  return inLake(ws, x, y) || machine(ws, x, y);
}

/** To the nearest open ground, for whoever finds a lake or a chip where they were standing. */
function unstick(ws, p) {
  for (let r = 16; r < 700; r += 16) for (let k = 0; k < 16; k++) {
    const x = Math.round(p.x + Math.cos(k * 0.3927) * r), y = Math.round(p.y + Math.sin(k * 0.3927) * r);
    if (!solid(ws, x, y) && !isSea(ws, x, y)) return Object.assign(p, { x, y });
  }
}

function inReach(ws, player) {
  const list = [];
  const add = (x, y, reach, what, up = 60, bias) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < reach) list.push({ ...what, d: bias === undefined ? d : Math.min(d, bias), x, y: y - up });
  };
  const [tx, ty] = at(ws, TERM);
  add(tx, ty + 20, 60, { term: true });
  const [kx, ky] = at(ws, CORE);
  if (!ws.coreOn) {
    add(kx, ky + 20, 64, { core: true }, 90);
    const [gx, gy] = grid(ws);
    const i = Math.floor((player.x - gx) / GT), j = Math.floor((player.y - gy) / GT);
    if (i >= 0 && j >= 0 && i < GW && j < GH) list.push({ tile: j * GW + i, d: 1, x: gx + i * GT + GT / 2, y: gy + j * GT + 10 });
  }
  const [mx, my] = at(ws, MEM);
  if (!ws.memOn) add(mx, my + 30, 120, { mem: true }, 100, 1);
  const [ax, ay] = at(ws, ANT);
  if (!ws.antOn && !ws.simon) add(ax, ay + 30, 120, { ant: true }, 200, 1);
  const [vx, vy] = at(ws, VAULT);
  add(vx, vy + 26, 70, { vault: true });
  const [ux, uy] = at(ws, CPU);
  add(ux, uy + 40, 90, { cpu: true }, 200);
  for (let k = 0; k < 5; k++) {
    const [x, y] = tpad(ws, k);
    if (padOn(ws, k) && nextPad(ws, k) !== k) add(x, y, 44, { pad: k }, 30, 2);
  }
  ws.pickups.forEach((p, k) => { if (!p.taken) add(p.x, p.y, 55, { pick: k }, 20); });
  ws.bugs.forEach((b, k) => { if (!b.dead) add(b.x, b.y, 40, { bug: k }, 26); });
  return list.sort((a, b) => a.d - b.d);
}

function talkTerminal(ws, player) {
  const north = ws.flip ? 'SOUTH' : 'NORTH';
  if (!ws.talked) {
    ws.talked = true;
    return tell(player, '> HELLO, USER.  > THIS PLANET IS A COMPUTER. I AM ITS LAST TERMINAL. THE SPARKS YOU SEE ARE ALL THAT IS LEFT OF ITS THOUGHTS.',
      `> ROOT, THE GREAT CPU IN THE ${north}, CRASHED LONG AGO. SOMETHING GOT IN. TO REBOOT IT, BRING ITS NODES BACK ONLINE:`,
      `> POWER: THE CORE BY THE ELECTRIC SEA, WEST.  > MEMORY: THE BANK, ${north}-WEST.  > SIGNAL: THE ANTENNA, FAR IN THE ${north}-EAST.`,
      '> DO THEM IN ANY ORDER. FOLLOW THE TRACES IN THE SAND. EACH NODE THAT WAKES LIGHTS ITS TELEPORT PAD.', '> AND DEBUG THE BUGS: TWO IN THE WEST, TWO IN THE MIDDLE, TWO IN THE EAST. THE VAULT BY ROOT STAYS SHUT UNTIL ALL OF IT IS DONE.');
  }
  if (ws.rebooted && !vaultOpen(ws)) return tell(player, `> ROOT IS AWAKE. THE THING THAT KILLED IT IS SHUT IN THE VAULT.  > BEFORE IT OPENS: ${shutBy(ws).join(', ')}.`);
  if (ws.rebooted && !ws.bugBeaten) return tell(player, '> THE VAULT BY ROOT IS OPEN. THE BUG IS IN THERE. DELETE IT.');
  if (ws.rebooted) return tell(player, '> REBOOT COMPLETE. ALL SYSTEMS NOMINAL. THANK YOU, USER. >_');
  if (nodesOn(ws)) return tell(player, '> ALL NODES ONLINE. GO TO ROOT AND BOOT IT. > WARNING: THE THING THAT KILLED IT MAY STILL BE INSIDE.');
  tell(player, `> NODES ONLINE: ${count([ws.coreOn, ws.memOn, ws.antOn])}/3. ${ws.coreOn ? '' : "> THE CORE'S SOCKET TAKES A GROUNDING ROD. TURN ITS TILES UNTIL THE CURRENT RUNS THROUGH. "}${ws.memOn ? '' : '> THE MEMORY BANK NEEDS 3 DATA SHARDS. ONE LIES NORTH-WEST, ONE IN THE MIDDLE, ONE FAR EAST. '}${ws.antOn ? '' : '> THE ANTENNA WANTS ITS SIGNAL REPEATED, PAD BY PAD.'}`);
}

const newSimon = (state, round, wait) => ({ round, seq: Array.from({ length: 12 }, () => Math.floor(nextRandom(state) * 4)), show: 0, t: wait, in: -1, last: -1, lit: -1, litT: 0 });

function use(state, ws, player) {
  const t = inReach(ws, player)[0];
  if (!t) return;
  if (t.term) talkTerminal(ws, player);
  else if (t.core) say(player, ws.rod ? 'ROD IN THE SOCKET: TURN THE TILES TO CARRY THE POWER' : 'THE SOCKET IS EMPTY: IT NEEDS A GROUNDING ROD');
  else if (t.tile !== undefined) {
    ws.tiles[t.tile] = rot(ws.tiles[t.tile]);
    if (!ws.rod) say(player, 'NO POWER: THE CORE NEEDS A GROUNDING ROD');
    else if (powered(ws)[GW + GW - 1] && (ws.tiles[GW + GW - 1] & 2)) { ws.coreOn = true; say(player, 'POWER: ONLINE'); }
  } else if (t.mem) {
    if (ws.shards >= 3) { ws.memOn = true; say(player, 'MEMORY: ONLINE'); } else say(player, `IT NEEDS 3 DATA SHARDS  (${ws.shards}/3)`);
  } else if (t.ant) {
    ws.simon = { ...newSimon(state, 0, 50), who: player.id };
    say(player, 'WATCH THE PADS, THEN STEP ON THEM IN THE SAME ORDER');
  } else if (t.vault) {
    if (ws.bugBeaten) say(player, 'THE VAULT IS QUIET NOW. THE BUG IS GONE.');
    else if (!vaultOpen(ws)) say(player, `SHUT. FIRST: ${shutBy(ws).join(', ')}`);
    else if (!state.primer.bag.includes('root_key')) say(player, 'THE LOCK WANTS THE ROOT KEY.');
    else player.mini = { n: (player.mini?.n ?? 0) + 1, id: 'bug' };
  } else if (t.cpu) {
    if (ws.rebooted) say(player, 'ROOT: ONLINE. ALL SYSTEMS NOMINAL');
    else if (nodesOn(ws)) { if (!ws.boot) { ws.boot = 1; ws.booter = player.id; } }
    else say(player, `ROOT NEEDS ${[!ws.coreOn && 'POWER', !ws.memOn && 'MEMORY', !ws.antOn && 'SIGNAL'].filter(Boolean).join(', ')}`);
  } else if (t.pad !== undefined) {
    if (player.tpCool > 0) return;
    const to = nextPad(ws, t.pad), [x, y] = tpad(ws, to);
    Object.assign(player, { x, y: y + 6, tpCool: 40 });
    say(player, `TELEPORTED TO ${PAD_NAME[to]}`);
  } else if (t.pick !== undefined) {
    const p = ws.pickups[t.pick];
    p.taken = true;
    gain(state, player, p.what === 'rod' ? 'grounding_rod' : 'data_shard');
    if (p.what === 'rod') { ws.rod = true; say(player, 'A GROUNDING ROD'); } else { ws.shards++; say(player, `A DATA SHARD (${ws.shards}/3)`); }
  } else if (t.bug !== undefined) {
    debug(ws, ws.bugs[t.bug], player);
  }
}

function shock(ws, player, fromX, fromY, ticks) {
  if (player.hitCool > 0 || (player.hover?.on || player.untouched)) return;
  player.hitCool = 50;
  player.zapped = (player.zapped ?? 0) + 1;
  const dx = player.x - fromX, dy = player.y - fromY, l = Math.max(1, Math.hypot(dx, dy));
  const x = player.x + dx / l * 30, y = player.y + dy / l * 30;
  if (!isSea(ws, x, y) && !solid(ws, x, y)) Object.assign(player, { x, y });
  player.frozen = ticks;
}

/** The sea zaps from a distance, and the haze again and again while you stand in it. */
function seaZaps(state, ws, p) {
  const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL), haze = hazeAt(state.tick);
  const hazed = hazedCell(haze, cx, row(ws, cy));
  let best = Infinity, from = null;
  if (state.tick % 4 === 0 || p.zapCharge === 1) {
    for (let j = -ZAP_RANGE; j <= ZAP_RANGE; j++) {
      for (let i = -ZAP_RANGE; i <= ZAP_RANGE; i++) {
        if (!seaCell(cx + i, row(ws, cy + j))) continue;
        const d = Math.hypot(i, j);
        if (d < best) { best = d; from = [(cx + i + 0.5) * CELL, (cy + j + 0.5) * CELL]; }
      }
    }
    p.zapFrom = from;
  }
  if (!p.zapFrom && !hazed) { p.zapCharge = 0; p.zapCooldown = 87; return; }
  if (p.zapCharge > 0) {
    if (--p.zapCharge === 0) {
      const [fx, fy] = p.zapFrom ?? [p.x, p.y + (ws.flip ? -100 : 100)];
      p.hitCool = 0;
      shock(ws, p, fx, fy, ws.rod ? 0 : 50); // with a grounding rod the zap only pushes you back
    }
    return;
  }
  if (--p.zapCooldown <= 0) {
    p.zapCharge = 30;
    p.zapCooldown = hazed ? 60 : 175;
  }
}

const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const round = v => Math.round(v * 10) / 10;
const closest = (out, x, y) => {
  let best = null, d = Infinity;
  for (const p of out) {
    const to = Math.hypot(p.x - x, p.y - y);
    if (to < d) { best = p; d = to; }
  }
  return [best, d];
};

function animals(state, ws, out) {
  const rnd = () => nextRandom(state);
  for (const k of ws.snakes) {
    const [p, d] = closest(out, k.x, k.y);
    const near = d < 140;
    if (--k.run <= 0) {
      const turn = rnd() < 0.5 ? 1 : 3;
      if (near) {
        const want = Math.abs(p.x - k.x) > Math.abs(p.y - k.y) ? (p.x > k.x ? 0 : 2) : (p.y > k.y ? 1 : 3);
        k.dir = want !== (k.dir + 2) % 4 ? want : (k.dir + turn) % 4;
      } else k.dir = (k.dir + turn) % 4;
      k.run = 30 + Math.floor(rnd() * 50);
    }
    const speed = near ? 1.3 : 0.9, x = k.x + DIR[k.dir][0] * speed, y = k.y + DIR[k.dir][1] * speed;
    if (isSea(ws, x, y) || inLake(ws, x, y - FOOT) || machine(ws, x, y - FOOT) || x < 20 || y < 20 || x > MW - 20 || y > MH - 20) { k.dir = (k.dir + 1) % 4; k.run = 20; continue; }
    k.x = round(x);
    k.y = round(y);
    if (Math.hypot(k.x - k.body[0][0], k.y - k.body[0][1]) >= 12) { k.body.unshift([k.x, k.y]); k.body.length = Math.min(14, k.body.length); }
    if (k.cool > 0) k.cool--;
    if (p && Math.hypot(p.x - k.x, p.y - k.y) < 14 && k.cool === 0) { k.cool = 260; shock(ws, p, k.x, k.y, 18); }
  }
  for (const b of ws.bugs) {
    if (b.dead > 0) {
      if (--b.dead === 0) Object.assign(b, { x: b.hx, y: b.hy });
      continue;
    }
    b.t++;
    if (b.cool > 0) b.cool--;
    const [p, d] = closest(out, b.x, b.y);
    if (p && d < 260) { b.vx += (p.x - b.x) / d * 0.18; b.vy += (p.y - b.y) / d * 0.18; }
    else { b.vx += (rnd() - 0.5) * 0.3 + (b.hx - b.x) * 0.0006; b.vy += (rnd() - 0.5) * 0.3 + (b.hy - b.y) * 0.0006; }
    const v = Math.hypot(b.vx, b.vy);
    if (v > 1.3) { b.vx *= 1.3 / v; b.vy *= 1.3 / v; }
    const x = b.x + b.vx, y = b.y + b.vy;
    if (!isSea(ws, x, y) && !inLake(ws, x, y - FOOT) && !machine(ws, x, y - FOOT, true)) { b.x = round(x); b.y = round(y); } else { b.vx *= -1; b.vy *= -1; }
    b.vx = Math.round(b.vx * 100) / 100;
    b.vy = Math.round(b.vy * 100) / 100;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) < 16 && b.cool === 0 && !(p.hitCool > 0)) { b.cool = 90; shock(ws, p, b.x, b.y, 25); }
  }
  for (let k = 0; k < MOTHS.length; k++) {
    const [x, y] = moth(ws, k, state.tick);
    for (const p of out) if (!(p.mothCool > 0) && Math.hypot(p.x - x, p.y - y) < 16) { p.mothCool = 120; shock(ws, p, x, y, 25); }
  }
}

function simon(state, ws, out) {
  const s = ws.simon;
  if (!s) return;
  const p = out.find(o => o.id === s.who);
  if (!p || Math.hypot(p.x - ANT[0], p.y - Y(ws, ANT[1]) - 150) > 500) { ws.simon = null; return; }
  if (s.litT > 0) s.litT--;
  if (s.err > 0) s.err--;
  let pad = -1;
  for (let k = 0; k < 4; k++) {
    const [x, y] = simonPad(ws, k);
    if (Math.abs(p.x - x) < 40 && Math.abs(p.y - y) < 34) pad = k;
  }
  const length = SIMON_LEN[s.round];
  if (s.in < 0) { // showing the pattern
    if (--s.t > 0) return;
    if (s.show < length) { s.lit = s.seq[s.show]; s.litT = 26; s.show++; s.t = 38; } else { s.in = 0; s.last = pad; }
    return;
  }
  if (pad >= 0 && pad !== s.last) {
    s.lit = pad;
    s.litT = 16;
    if (pad !== s.seq[s.in]) {
      s.err = 40;
      say(p, 'WRONG ORDER: WATCH AGAIN');
      Object.assign(s, { show: 0, t: 70, in: -1 });
    } else if (++s.in >= length) {
      if (s.round + 1 >= SIMON_LEN.length) {
        ws.simon = null;
        ws.antOn = true;
        say(p, 'SIGNAL: ONLINE');
        return;
      }
      say(p, `PATTERN ${s.round + 1}/${SIMON_LEN.length}`);
      ws.simon = { ...newSimon(state, s.round + 1, 70), who: s.who };
      return;
    }
  }
  s.last = pad;
}

export const circuitra = {
  name: 'Circuitra',
  mapWater: (ws, x, y) => isSea(ws, x, y), // (the M map paints it)
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  solid,

  arrive(state, ws, player) {
    Object.assign(player, { zapCharge: 0, zapCooldown: 87, zapFrom: null, mini: null });
    tell(player, 'Circuitra: green circuit board to the horizon, and sparks running along it, like a machine still dreaming.', 'Something close by is blinking. A terminal?');
  },

  wet: (ws, x, y) => isSea(ws, x, y), // (flying, you may cross it but not land on it)
  walked(state, ws, player) {
    for (const key of ['hitCool', 'mothCool', 'tpCool']) if (player[key] > 0) player[key]--;
    player.zapped ??= 0;
    if (state.tick % 25 === 0 && !player.hover?.on && !player.fly && (inLake(ws, player.x, player.y) || inGiant(ws, player.x, player.y))) unstick(ws, player); // (a game saved before these stood here)
    if (isSea(ws, player.x, player.y) && !(player.hover?.on || player.untouched)) {
      Object.assign(player, { x: ws.home.x, y: ws.home.y, zapCharge: 0 });
      player.zapped++;
      say(player, 'THE ELECTRIC SEA. BACK TO THE SHIP.');
      return;
    }
    seaZaps(state, ws, player);
    NODES.forEach(([x, y], k) => {
      if (!ws.seen[k] && Math.hypot(player.x - x, player.y - Y(ws, y)) < 260) { ws.seen[k] = true; say(player, NODE_NAME[k]); }
    });
  },

  tick(state, ws, out) {
    if (out.length === 0) return;
    animals(state, ws, out);
    simon(state, ws, out);
    if (!ws.opened && vaultOpen(ws) && !out.some(p => p.choice)) { ws.opened = true; if (!ws.bugBeaten) for (const p of out) say(p, 'THE VAULT BY ROOT HAS OPENED'); }
    if (ws.boot && ++ws.boot >= 200) {
      ws.boot = 0;
      ws.rebooted = true;
      const who = out.find(p => p.id === ws.booter) ?? out[0];
      gain(state, who, 'root_key');
      ask(who, 'root', '> ROOT ONLINE. A key of light drops into your hands. Then, on every screen at once: > I HAVE BEEN ASLEEP FOR 900 YEARS. > PLEASE DO NOT TURN ME OFF AGAIN. > MAY I GO OUTSIDE?',
        'SET ROOT FREE', 'WIPE ROOT');
    }
  },

  command(state, ws, player, c) {
    if (c.type === 'choose') {
      if (player.choice?.id !== 'root') return true;
      player.choice = null;
      const free = c.k === 0;
      (state.deeds ??= {}).circuit_root = free ? 'helped' : 'hurt';
      if (free) tell(player, '> THANK YOU.  The traces under the sand burn bright, and the light runs off across the dunes, out toward the edge of the world.', 'The ROOT KEY is warm in your hand.');
      else tell(player, '> NO. PLEASE.  > ...  > ROOT OFFLINE.', 'The servers hum on without it. The ROOT KEY is cold in your hand.');
      return true;
    }
    if (c.type === 'miniDone') { // the vault's computer is played on the player's own screen
      if (player.mini?.id !== 'bug' || !ws.rebooted) return true;
      player.mini = { n: player.mini.n, id: null };
      if (c.won) {
        ws.bugBeaten = true;
        for (let i = 0; i < 3; i++) gain(state, player, 'bug_shell');
        tell(player, 'The computer lets you go. In your hand: three bright BUG SHELLS, still warm.', 'THE BUG will not be bothering anyone again.');
      } else tell(player, 'The computer spat you out. THE BUG is still in there.', 'Try again whenever you like: E at the vault.');
      return true;
    }
    return false;
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use,

  objectives(ws) {
    const st = stage(ws), seen = count(ws.seen), bugs = bugsDone(ws); // (short: all of it has to fit on the page)
    const rows = st === 1 ? [['POWER CORE: WEST, BY THE SEA', ws.coreOn], [`MEMORY: 3 DATA SHARDS (${ws.shards}/3)`, ws.memOn], ['ANTENNA: FAR EAST', ws.antOn]] : [[STAGE[st], st >= 3]];
    rows.push([bugs >= BUGS ? 'BUGS: 6 DEBUGGED' : `DEBUG 6 BUGS (${bugs}/6): ${bugsLeft(ws)}`, bugs >= BUGS]);
    rows.push([`VISIT 5 NODES (${seen}/5)`, seen >= 5]);
    rows.push([ws.bugBeaten ? 'THE BUG: DELETED' : vaultOpen(ws) ? 'THE VAULT BY ROOT IS OPEN: DELETE THE BUG' : 'THE BUG: VAULT SHUT UNTIL ALL IS DONE', !!ws.bugBeaten]);
    return rows;
  },

  /** Where the next thing to do is, for the arrow: [x, y, name], or null. */
  next(ws) {
    const to = (p, name) => [...at(ws, p), name];
    if (!ws.talked) return to(TERM, 'TERMINAL');
    if (!ws.coreOn) {
      const rod = ws.pickups[0];
      return rod.taken ? to(CORE, 'POWER CORE') : [rod.x, rod.y, 'GROUNDING ROD'];
    }
    if (!ws.memOn) {
      const shard = ws.pickups.find(p => p.what === 'shard' && !p.taken);
      return shard ? [shard.x, shard.y, 'DATA SHARD'] : to(MEM, 'MEMORY BANK');
    }
    if (!ws.antOn) return to(ANT, 'ANTENNA');
    if (!ws.rebooted) return to(CPU, 'ROOT');
    if (ws.bugBeaten) return null;
    const bug = bugsDone(ws) < BUGS && ws.bugs.find(b => !b.dead && tally(ws)[areaOf(b.hx)] < EACH);
    return bug ? [bug.x, bug.y, 'A BUG'] : to(VAULT, 'THE VAULT');
  },

  music: (ws, player) => (player?.mini?.id ? 'pause_boss' : ws.rebooted ? 'circuitra_online' : 'circuitra'),
};
