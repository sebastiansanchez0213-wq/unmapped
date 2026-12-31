// TEMPUS (Tempus.java), the time world: gather three alien plants, recover three time fragments and walk its three
// countries (the land itself is in timelands.js) to wind the Mainspring. Hold E at a great clock to wind it back; let go and you rewind, and a fragment of
// time is left where you stood. The time tools, the ghosts and the frozen moments (with the Pause) are in
// tempustime.js; Ysmere and its story are in ysmere.js. No drawing, no input.

import { gain, itemName, spend } from './bag.js';
import { JavaRandom, nextRandom } from './rng.js';
import * as T from './tempustime.js';
import * as B from './pause.js';
import * as Y from './ysmere.js';
import { hash, noise } from './tempusnoise.js';
import * as L from './timelands.js';
import { STONE, RIVER, DUNES, VISITABLE, BIOME_NAME, biomeAt, giantsOf, MARK_FEET } from './timelands.js';

export const CELL = 10, CX = 2000, CY = 1400, MW = CX * CELL, MH = CY * CELL;
export const PAD = { x: MW / 2 + 5, y: MH / 2 + 5, down: MH / 2 + 5 };
export { STONE, RIVER, DUNES, VISITABLE, BIOME_NAME, biomeAt };
export const PLANTS = [['tockcoil', 'TOCKCOIL'], ['echo_lantern', 'ECHO LANTERN'], ['gnomon_spine', 'GNOMON SPINE']];
const SEED = 90317, SAMPLE = 10, HISTORY = 150, MAX_HOLD = 1500;
const KIND_SPEED = [1.0, 0.75, 0.5, 1.5, 2.0, 1.25, 0.6];
export const SCALES = [0.6, 0.8, 1.0, 1.25, 1.5];

export { hash, noise };

const launch = { x: CX / 2, y: CY / 2 };
const padCell = (x, y) => Math.abs(x - launch.x) <= 2 && Math.abs(y - launch.y) <= 2;

// ---- the scenery: trees and rocks, and the great clocks ----

const ones = (list, h) => list[h % list.length];
/** The small thing on a cell, or -1: 0 young tree, 1 caps, 2 loose stones, 3 dune glass, 8 frost, 9 pale glass, 10 reeds, 11 echo pods, 14 wax bush. */
export function propAt(x, y) { // (few of them, so that the ground stays quiet)
  const h = hash(x, y, 611) % 10000; if (h >= 46 || x < 0 || y < 0 || x >= CX || y >= CY || Math.hypot(x - launch.x, y - launch.y) < 12) return -1;
  const mx = x * CELL + 5, my = y * CELL + 11, w = L.water(mx, my), k = hash(x, y, 613), clear = () => !clocksIn(mx - 90, my - 90, mx + 20, my + 20).some(c => toClock(c, mx, my) < 14);
  if (w > -44) return w < 26 && noise(mx / 250, my / 250, 985) > 0.5 && clear() ? 10 : -1; // reeds stand in beds along the water
  const f = noise(x / 110, y / 110, 983); if (h >= (f > 0.6 ? 12 : f < 0.42 ? 1 : 4)) return -1; // thickets, thin places, and bare ones
  if (Math.hypot(mx - Y.GATE_X, my - Y.GATE_Y) < 420 || Y.cityDist(mx, my) < Y.MOAT_IN + Y.MOAT_W + 120 || L.cliffAt(mx, my) || !clear()) return -1;
  const b = biomeAt(mx, my); if (b === STONE) return ones(L.layerAt(mx, my) > 5 ? [8, 8, 2, 9] : [2, 2, 11, 2, 9], k);
  if (b === RIVER) return ones(w > -460 ? [0, 0, 1, 11, 1] : [14, 11, 2, 0], k);
  return ones(L.pan(mx, my) > 0 ? [9, 2, 9] : L.dune(mx, my) > 0.2 ? [3] : [14, 14, 2, 14, 2, 3], k);
}
export const clocks = L.exactly(() => {
  const r = new JavaRandom(SEED), out = [], used = new Set();
  const free = (x, y) => {
    for (let j = -1; j <= 7; j++) {
      for (let i = -1; i <= 7; i++) {
        const xx = x + i, yy = y + j;
        if (xx < 0 || yy < 0 || xx >= CX || yy >= CY || padCell(xx, yy) || used.has(yy * CX + xx)) return false;
      }
    }
    return true;
  };
  const add = (x, y, kind, height, scale) => {
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) used.add((y + j) * CX + x + i);
    out.push({ i: out.length, x: x * CELL, y: y * CELL, kind, height, scale });
  };
  for (let at = 0; at < 400000 && out.length < 120; at++) {
    const x = r.nextInt(CX - 7), y = r.nextInt(CY - 7);
    if (Math.hypot(x + 3 - launch.x, y + 3 - launch.y) < 46) continue; // (not in front of the ship)
    if (Y.cityDist(x * CELL + 35, y * CELL + 35) < Y.MOAT_IN + Y.MOAT_W + 1000) continue; // Ysmere, its sand and its gate stay clear
    if (noise(x / 170, y / 170, 987) < 0.42 && hash(x, y, 988) % 7) continue; // (they stand in loose groups, where people may have lived)
    if (!L.firm(x * CELL + 35, y * CELL + 62, 54) || !free(x, y)) continue;
    const roll = hash(x, y, 91) % 20;
    add(x, y, hash(x, y, 77) % 7, roll < 9 ? 0 : roll < 11 ? 1 : 2, hash(x, y, 103) % 5);
  }
  add(launch.x + 5, launch.y - 20, 4, 0, 2); // the alarm clock near the rocket (north of the ship's hull)
  return out;
});
const BIN = 1000, bins = new Map();
for (const c of clocks) {
  const key = `${Math.floor(c.x / BIN)},${Math.floor(c.y / BIN)}`;
  if (!bins.has(key)) bins.set(key, []);
  bins.get(key).push(c);
}
export function clocksIn(x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / BIN); j <= Math.floor(y1 / BIN); j++) {
    for (let i = Math.floor(x0 / BIN); i <= Math.floor(x1 / BIN); i++) {
      for (const c of bins.get(`${i},${j}`) ?? []) if (c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1) out.push(c);
    }
  }
  return out;
}
/** How far (x, y) is from a clock's 70 px body. */
const toClock = (c, x, y) => Math.hypot(Math.max(c.x - x, 0, x - c.x - 70), Math.max(c.y - y, 0, y - c.y - 70));

// ---- what lies about ----

function ground(cx, cy) { // the nearest dry, level cell with no clock on it
  for (let r = 0; r < CX; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && y >= 0 && x < CX && y < CY && !padCell(x, y) && (r % 4 === 0 || r < 4) && L.firm(x * CELL + 5, y * CELL + 5, 44)
          && !clocks.some(c => toClock(c, x * CELL + 5, y * CELL + 5) === 0)) return [x * CELL + 5, y * CELL + 5];
      }
    }
  }
  return [cx * CELL, cy * CELL];
}

export const pickups = L.exactly(() => {
  const r = new JavaRandom(SEED + 700), out = [];
  for (let k = 0; k < 42; k++) {
    const x = 10 + r.nextInt(CX - 20), y = 10 + r.nextInt(CY - 20);
    if (Math.hypot(x - launch.x, y - launch.y) < 40) continue;
    const [px, py] = ground(x, y);
    const b = biomeAt(px, py);
    out.push({ i: out.length, x: px, y: py, what: b === STONE ? 'gnomon_spine' : b === DUNES ? 'echo_lantern' : k % 4 ? 'tockcoil' : 'marsh_moss' }); // (each plant grows in a country of its own)
  }
  const [fx, fy] = ground(CX * 3 / 4, Math.floor(CY / 3));
  out.push({ i: out.length, x: fx, y: fy, what: 'time_fragment' });
  for (const [what, cx, cy] of [['hourglass', 300, 400], ['clock_gear', 1680, 1000]]) {
    const [x, y] = ground(cx, cy);
    out.push({ i: out.length, x, y, what });
  }
  return out;
});

export const SWITCHES = L.exactly(() => [[CX / 2 + 4, CY / 2 - 3], [CX / 2 - 90, CY / 2 + 60], [CX / 2 + 40, CY / 2 + 20], [CX / 2 + 150, CY / 2 + 100]].map(([x, y]) => ground(x, y)));
let homes = null;
export const ghostHomes = () => (homes ??= L.exactly(() => T.ghostHomes(ground, CX, CY)));

// Shattered sundials remember being whole when time runs back beside them; dormant bloomclocks open when it is
// rushed forward beside them. Each gives up one thing.
const RELICS = 14;
export const relics = L.exactly(() => {
  const r = new JavaRandom(SEED + 909), dials = [], blooms = [];
  for (let k = 0; k < RELICS * 2; k++) {
    const list = k < RELICS ? dials : blooms, n = k % RELICS;
    for (let tries = 0; tries < 200 && !list[n]; tries++) {
      const [x, y] = ground(20 + r.nextInt(CX - 40), 20 + r.nextInt(CY - 40));
      if (Y.cityDist(x, y) < Y.MOAT_IN + Y.MOAT_W + 300 || Math.hypot(x - PAD.x, y - PAD.y) < 400) continue;
      list[n] = [x, y];
    }
    list[n] ??= [PAD.x + (k < RELICS ? 300 + n * 40 : -300 - k * 40), PAD.y];
  }
  dials[0] = [PAD.x + 520, PAD.y + 140]; // two of each close enough to the ship to find early
  blooms[0] = [PAD.x - 480, PAD.y - 160];
  return { dials, blooms };
});
const DIAL_LOOT = ['clock_gear', 'time_fragment', 'tockcoil', 'rime_crystal', 'echo_pod', 'hourglass'];
const BLOOM_LOOT = ['gnomon_spine', 'dust_glass', 'pale_glass', 'marsh_moss', 'spire_wood', 'time_seed'];

function relicTick(state, ws, out) {
  ws.dial ??= {};
  ws.bloom ??= {};
  ws.grow ??= {};
  const back = out.filter(p => ws.belt.back || p.rewinding), rush = out.filter(p => ws.belt.fast || p.windingFwd);
  const near = (list, [x, y], d) => list.some(p => Math.hypot(p.x - x, p.y - y) <= d);
  const give = (what, x, y, text) => {
    state.primer.drops.push({ type: what, on: 'Tempus', x, y });
    for (const p of out) if (Math.hypot(p.x - x, p.y - y) < 500) say(p, text);
  };
  if (back.length) {
    relics.dials.forEach((at, k) => {
      if (ws.dial[k] !== undefined || !near(back, at, 150)) return;
      ws.dial[k] = ws.clock;
      give(DIAL_LOOT[k % 6], at[0] + 30, at[1] + 20, 'THE SUNDIAL REMEMBERS BEING WHOLE');
    });
  }
  if (rush.length) {
    relics.blooms.forEach((at, k) => {
      if (ws.bloom[k] !== undefined || !near(rush, at, 170)) return;
      ws.grow[k] = (ws.grow[k] ?? 0) + 1 / 150;
      if (ws.grow[k] < 1) return;
      ws.bloom[k] = ws.clock;
      give(BLOOM_LOOT[k % 6], at[0] + 24, at[1] + 24, 'THE BLOOMCLOCK OPENS');
    });
  }
}

// Hourglass bushes: search the pods for a time seed, plant it, wind the years on (hold T at a clock), and pick
// the Glowling it fruits.
export const GROW_TOTAL = 33000, MAX_PLOTS = 8;
const BUSH_REGROW = 4500, WIND_RATE = 55;
export function bushAt(x, y) {
  if (x < 0 || y < 0 || x >= CX || y >= CY || padCell(x, y) || Math.hypot(x - launch.x, y - launch.y) < 6) return false;
  if (hash(x, y, 503) % 170 !== 0 || Math.abs(hash(x, y, 979)) % 46 !== 0) return false; // about one plain cell in 7800
  const wx = x * CELL + 5, wy = y * CELL + 5;
  if (L.water(wx, wy) > -40 || L.dune(wx, wy) > 0.15 || L.cliffAt(wx, wy + 6) || hash(x, y, 507) % 3 > (biomeAt(wx, wy) === RIVER ? 1 : 0)) return false;
  return Y.cityDist(x * CELL, y * CELL) > Y.MOAT_IN + Y.MOAT_W + 140 && propAt(x, y) < 0
    && !clocksIn(wx - 120, wy - 120, wx + 50, wy + 50).some(c => toClock(c, wx, wy) === 0);
}
export const bushPicked = (ws, key) => ws.picked?.[key] !== undefined && ws.clock - ws.picked[key] < BUSH_REGROW;
export const plotStage = pl => {
  if (pl[3] > 0) return 5;
  const f = pl[2] / GROW_TOTAL;
  return f < 0.08 ? 0 : f < 0.3 ? 1 : f < 0.6 ? 2 : f < 1 ? 3 : 4;
};
function plotSpot(ws, x, y) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  if (padCell(cx, cy) || L.water(x, y) > -14 || Y.cityDist(x, y) < Y.MOAT_IN + Y.MOAT_W + 60 || Math.hypot(x - PAD.x, y - PAD.y) < 50) return false;
  if (clocksIn(x - 120, y - 120, x + 50, y + 50).some(c => toClock(c, x, y) === 0)) return false;
  const plots = ws.plots ?? [];
  return plots.length < MAX_PLOTS && !plots.some(pl => Math.hypot(pl[0] - x, pl[1] - y) < 36);
}
const growPlots = (ws, by) => { for (const pl of ws.plots ?? []) if (pl[3] === 0) pl[2] = Math.min(GROW_TOTAL, pl[2] + by); };

function searchBush(state, ws, player, key) {
  (ws.picked ??= {})[key] = ws.clock;
  ws.seedPity = (ws.seedPity ?? 0) + 1;
  if (nextRandom(state) < 1 / 50 || ws.seedPity >= 90) {
    ws.seedPity = 0;
    gain(state, player, 'time_seed');
    say(player, 'A TIME SEED!');
  } else say(player, ['ONLY SAND...', 'EMPTY PODS', 'NOTHING THIS TIME'][Math.floor(nextRandom(state) * 3)]);
}

/** What cutting the tree or rock on a cell gives (SpireTree.item). */
const cutGives = kind => (kind === 0 ? 'spire_wood' : kind === 1 ? 'fungus_cap' : kind === 2 ? 'basalt_chip'
  : kind === 3 ? 'dust_glass' : kind === 9 ? 'pale_glass' : kind === 10 ? 'marsh_moss' : kind === 11 ? 'echo_pod' : kind === 14 ? 'hour_wax' : 'rime_crystal');

/** Plants that bear fruit, picked with a tap of E: the plant stays, and the fruit grows back. */
export const fruiting = (kind, x, y) => kind === 11 || (kind === 10 && hash(x, y, 653) % 4 === 0);
export const FRUIT_GROW = 3000;
export const ripe = (ws, key) => ws.fruit?.[key] === undefined || ws.clock - ws.fruit[key] >= FRUIT_GROW;

export const RUINS = L.exactly(() => [ground(launch.x + 66, launch.y + 24), ground(CX / 2 + 200, CY / 2 - 260)]);

/** Two of them are by the lake: a row of flat stones that leads out into it, and a cage in its shallows. */
const SHORE = [5735, 10035], CAGE = L.exactly(() => { let [x, y] = [2690, 12330]; while (L.water(x, y) > 74 && x > 900) x -= 6; return [x, y]; });
export const LANDMARK = [
  ['THE STILL LAKE', 'Too deep to wade. But it holds you while time is frozen.'],
  ['THE RUIN GATE', 'The gate was never finished. It only opens while you rewind past it.'],
  ['THE CLOCK ORCHARD', 'Every clock in this orchard ticks at its own speed.'],
  ['THE HOLLOW CHOIR', 'Ghosts sing here the hours the planet has lost.'],
  ['THE GLASS SPIRE', 'A spire of glass that catches the light of frozen hours.'],
  ['THE ROOT SPHERE', 'A round hollow where the planet keeps the roots of time.'],
  ['THE SPLIT MOON', 'A moon cut in two, one half still in the past.'],
  ['THE SUNKEN CAGE', 'A cage on the sea floor, its bars humming with lost seconds.'],
];
export const landmarks = L.exactly(() => [null, [1220, 540], [360, 560], [1280, 190], [1700, 210], [800, 1030], [1790, 1210], null].map((p, k) => (p ? ground(...p) : k ? CAGE : SHORE))); // (each in the country it belongs to)

/** The big things that stand about: clear of the ship, of Ysmere, and of everything you might be looking for. */
let marks = null;
export const giants = giantsOf((x, y, half, high) => {
  if (x < 160 + half || y < 200 || x > MW - 160 - half || y > MH - 120 || Math.hypot(x - PAD.x, y - PAD.y) < 640 + half) return false;
  if (Y.cityDist(x, y) < Y.MOAT_IN + Y.MOAT_W + 260 + half || Math.hypot(x - Y.GATE_X, y - Y.GATE_Y) < 560 + half) return false;
  marks ??= [...pickups.map(p => [p.x, p.y, 20]), ...relics.dials.map(p => [...p, 60]), ...relics.blooms.map(p => [...p, 50]), ...landmarks.map(p => [...p, 220]), ...SWITCHES.map(p => [...p, 40]), ...RUINS.map(p => [...p, 160]), ...ghostHomes().map(h => [h.x, h.y, 40]), ...clocks.map(c => [c.x + 35, c.y + 66, 60])];
  return !marks.some(([u, v, r]) => Math.abs(u - x) < half + r && v > y - high * 0.95 && v < y + 40 + r * 0.5);
});

// ---- the world ----

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function solid(ws, x, y, player) {
  if (x < 20 || y < 20 || x > MW - 20 || y > MH - 20) return true;
  if (player?.warp) return false;
  if (B.blocks(ws.freeze?.boss, x, y)) return true;
  if (!ws.freeze?.boss && (L.cliffAt(x, y + 24) || (!ws.freeze && L.water(x, y + 24) > L.DEEP))) return true; // (frozen water holds you)
  if (Y.solid(ws.ys, x, y) || (!ws.freeze?.boss && (giants.blocks(x, y) || landmarks.some(([u, v], k) => MARK_FEET[k].some(([at, half, deep]) => Math.abs(x - u - at) < half + 10 && y + 24 > v - deep && y + 24 < v + 6))))) return true;
  return clocksIn(x - 90, y - 90, x + 20, y + 20).some(c => x > c.x - 4 && x < c.x + 74 && y > c.y - 20 && y < c.y + 62);
}

/** Whoever is where nobody can be (the lake moves again, or the land has changed since they were last here) comes out at the nearest free place. */
function unstick(ws, player) {
  for (let r = 16; r < 1700; r += 16) for (let k = 0; k < 24; k++) { const x = Math.round(player.x + Math.cos(k * TURN / 24) * r), y = Math.round(player.y + Math.sin(k * TURN / 24) * r); if (!solid(ws, x, y, player) && L.water(x, y + 24) < L.DEEP - 20) { player.x = x; player.y = y; return; } }
}
const TURN = Math.PI * 2;
const mine = (ws, player) => (ws.time[player.id] ??= { hist: [], held: 0, clock: -1, carry: 0, rewind: 0, from: 0, drop: null, wait: 0 });

/** What E would do here. */
function inReach(ws, player, state) {
  let best = null;
  const add = (x, y, d, what) => { if (!best || d < best.d) best = { ...what, x, y, d }; };
  const near = (x, y) => Math.hypot(player.x - x, player.y - y);
  const f = ws.freeze;
  if (f) { // frozen: the Fragsense, scraps of the Pause, and (once it is beaten) the switches
    if (f.down.includes(player.id)) return null;
    f.frags.forEach((g, i) => { if (!g.tamed && near(g.x, g.y) < T.TAME_REACH) add(g.x, g.y - 20, near(g.x, g.y) - 100, { frag: i }); });
    f.scraps.forEach((s, i) => { if (near(s[0], s[1]) < 40) add(s[0], s[1], near(s[0], s[1]), { scrap: i }); });
    if (!f.boss) SWITCHES.forEach(([x, y]) => { if (near(x, y) <= T.SWITCH_REACH) add(x, y - 20, near(x, y), { thaw: true }); });
    return best;
  }
  SWITCHES.forEach(([x, y]) => { if (near(x, y) <= T.SWITCH_REACH) add(x, y - 20, near(x, y), { freeze: true }); });
  for (const h of ghostHomes()) {
    if (Math.abs(h.x - player.x) > 700 && !ws.ghosts[h.k]) continue;
    const g = T.ghostAt(ws, h);
    if (g.mood === T.CALM && near(g.x, g.y) <= T.GHOST_REACH) add(g.x, g.y - 20, near(g.x, g.y), { ghost: h });
  }
  for (const p of pickups) {
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    if (d <= 40 && !ws.taken[p.i]) add(p.x, p.y, d, { pickup: p });
  }
  for (const [i, f] of ws.dropped.entries()) {
    const d = Math.hypot(player.x - f[0], player.y - f[1]);
    if (d <= 40) add(f[0], f[1], d, { fragment: i });
  }
  Y.reach(ws, player, add);
  const bx = Math.floor(player.x / CELL), by = Math.floor(player.y / CELL);
  for (let y = by - 4; y <= by + 4; y++) {
    for (let x = bx - 4; x <= bx + 4; x++) {
      const d = near(x * CELL + 5, y * CELL + 5);
      if (d < 34 && bushAt(x, y) && !bushPicked(ws, `${x},${y}`)) add(x * CELL + 5, y * CELL - 10, d, { bush: `${x},${y}` });
    }
  }
  for (const [i, pl] of (ws.plots ?? []).entries()) if (plotStage(pl) === 4 && near(pl[0], pl[1]) < 40) add(pl[0], pl[1] - 60, near(pl[0], pl[1]), { ripe: i });
  if (best) return best;
  for (const c of clocksIn(player.x - 120, player.y - 120, player.x + 50, player.y + 50)) {
    const d = toClock(c, player.x, player.y);
    if (d <= 40) add(c.x + 35, c.y + 20, d, { wind: c });
  }
  if (best) return best;
  const cx = Math.floor(player.x / CELL), cy = Math.floor(player.y / CELL);
  for (let y = cy - 4; y <= cy + 4; y++) {
    for (let x = cx - 4; x <= cx + 4; x++) {
      const kind = propAt(x, y), wx = x * CELL + 5, wy = y * CELL + 5;
      if (kind >= 0 && !ws.chopped[`${x},${y}`] && near(wx, wy) <= 40) add(wx, wy - 20, near(wx, wy), fruiting(kind, x, y) ? { fruit: `${x},${y}`, kind } : { cut: `${x},${y}`, kind });
    }
  }
  // nothing else here: a time seed in the bag can be planted
  if (!best && state?.primer.bag.includes('time_seed') && plotSpot(ws, player.x, player.y + 8)) add(player.x, player.y - 20, 60, { plant: true });
  return best;
}

function visit(ws, player) {
  const b = biomeAt(player.x, player.y), i = VISITABLE.indexOf(b);
  if (player.tempusBiome !== b && [[130, 0], [-130, 0], [0, 130], [0, -130]].every(([u, v]) => biomeAt(player.x + u, player.y + v) === b)) { // (not at every turn of a border)
    if (player.tempusBiome !== undefined) say(player, BIOME_NAME[b]);
    player.tempusBiome = b;
  }
  if (ws.seen.length !== VISITABLE.length) ws.seen = VISITABLE.map((_, k) => ws.wound || !!ws.seen[k]); // (a game saved when there were four of them, or six)
  ws.seen[i] = true;
  landmarks.forEach(([x, y], k) => {
    if (ws.found[k] || Math.abs(player.x - x) > 250 || Math.abs(player.y - y) > 120) return;
    ws.found[k] = true;
    say(player, `FOUND: ${LANDMARK[k][0]}`);
    tell(player, `${LANDMARK[k][0]}: ${LANDMARK[k][1]}`);
  });
}

/** Winding a clock back and rewinding along the way you came. */
function rewind(state, ws, player) {
  const t = mine(ws, player);
  player.rewinding = t.rewind > 0;
  if (t.rewind > 0) { // stepping back, one frame every other tick
    t.rewind = Math.max(0, t.rewind - 0.5);
    const at = t.rewind <= 0 ? 0 : Math.max(0, t.rewind) / SAMPLE;
    const back = (t.from / SAMPLE) - at; // samples gone back so far
    const i = t.hist.length - 1 - back, a = t.hist[Math.max(0, Math.floor(i))], b = t.hist[Math.max(0, Math.ceil(i))];
    if (a && b) {
      const f = i - Math.floor(i);
      player.x = a[0] + (b[0] - a[0]) * f;
      player.y = a[1] + (b[1] - a[1]) * f;
    }
    player.frozen = 2;
    ws.ruinSeen = ws.ruinSeen.map((seen, k) => seen || (!ws.ruinOpen[k] && Math.hypot(player.x - RUINS[k][0], player.y - RUINS[k][1]) < 220));
    if (t.rewind === 0) {
      t.hist.length = Math.max(0, t.hist.length - Math.floor(t.from / SAMPLE));
      t.wait = t.from;
      player.warp = false;
      ws.ruinSeen.forEach((seen, k) => {
        if (!seen || ws.ruinOpen[k]) return;
        ws.ruinOpen[k] = true;
        ws.fragments++;
        gain(state, player, 'time_fragment');
        say(player, `THE RUIN GAVE UP A TIME FRAGMENT (${Math.min(3, ws.fragments)}/3)`);
      });
      ws.ruinSeen = ws.ruinSeen.map(() => false);
    }
    return;
  }
  if (t.wait > 0 && --t.wait === 0 && t.drop) { // the fragment arrives where you let go
    ws.dropped.push(t.drop);
    if (ws.dropped.length > 8) ws.dropped.shift();
    t.drop = null;
    say(player, 'A FRAGMENT OF TIME HAS ARRIVED WHERE YOU LET GO');
  }
  // holding T at a clock winds time forward: the years rush by, and fruit comes back
  const by = clocksIn(player.x - 120, player.y - 120, player.x + 50, player.y + 50).find(c => toClock(c, player.x, player.y) <= 40);
  player.nearClock = !!by; // (T is a letter for the chat everywhere else)
  t.fwd = by && player.windKey && !player.keys?.e ? by.i : -1;
  player.windingFwd = t.fwd >= 0;
  if (player.windingFwd) {
    ws.clock += 6;
    const speed = KIND_SPEED[by.kind] / SCALES[by.scale];
    growPlots(ws, WIND_RATE * Math.max(0.7, speed));
    t.wound = (t.wound ?? 0) + WIND_RATE * speed;
    if (!ws.plots?.length && t.wound > 3000 && t.wound < 3000 + WIND_RATE * 2) say(player, 'NOTHING PLANTED TO GROW');
    player.frozen = 2;
    t.held = 0;
    t.clock = -1;
    return;
  }
  t.wound = 0;
  const near = player.keys?.e ? inReach(ws, player) : null;
  if (near?.wind) {
    if (t.clock !== near.wind.i) { t.clock = near.wind.i; t.held = 0; }
    t.held = Math.min(MAX_HOLD, t.hist.length * SAMPLE, t.held + KIND_SPEED[near.wind.kind] / SCALES[near.wind.scale]);
    return;
  }
  if (t.held >= 10) { // let go
    t.rewind = t.from = Math.floor(t.held);
    ws.ys.everRewound = true;
    t.drop = [Math.round(player.x), Math.round(player.y)];
    player.warp = true; // (the way back may have been round things)
  }
  t.held = 0;
  t.clock = -1;
  if (state.tick % SAMPLE === 0) {
    t.hist.push([Math.round(player.x), Math.round(player.y)]);
    if (t.hist.length > HISTORY) t.hist.shift();
  }
}

export const done = ws => [ws.plants.every(Boolean), ws.fragments >= 3, ws.wound || VISITABLE.every((b, i) => ws.seen[i])];

export const tempus = {
  name: 'Tempus',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ plants: [false, false, false], fragments: 0, seen: VISITABLE.map(() => false), taken: {}, dropped: [], time: {},
    found: LANDMARK.map(() => false), ruinSeen: [false, false], ruinOpen: [false, false], wound: false, clock: 0, chopped: {}, ys: Y.create(), ...T.create() }),
  solid,
  quiet: (x, y) => Y.cityDist(x, y) < Y.MOAT_IN + Y.MOAT_W + 100 || L.water(x, y) > -40, // no survey stations in the river, nor in Ysmere: its houses change with its age
  speed: ws => T.speedScale(ws),

  command(state, ws, player, c) {
    if (c.type === 'windFwd') { player.windKey = c.on === true; return true; }
    if (c.type === 'timeTool') { T.tapTool(ws, player, c.k); return true; }
    if (c.type === 'timeHold') { player.holding = { back: c.back === true, fast: c.fast === true }; return true; }
    if (c.type === 'roll') { B.startRoll(ws.freeze?.boss, player); return true; }
    if (c.type === 'endFreeze') { // the Stillcharm
      if (ws.freeze && !ws.freeze.boss && state.primer.tools.includes('stillcharm')) T.thaw(ws, Object.values(state.players).filter(p => p.area === 'planet'));
      return true;
    }
    if (c.type === 'choose') return T.chose(state, player, c.k);
    return false;
  },

  arrive(state, ws, player) {
    tell(player, 'TEMPUS: the great clocks here have all run down.', 'Gather the three alien plants, recover three fragments of time, and walk its three countries: the old stone in the north, the slow river in the west, and the long dunes.',
      'Hold E at a clock to wind it back. Let go, and time takes you back with it. Hold T to wind it forward. Press M for a map.',
      'A freeze switch stands just beside the rocket: tap E on it to stop time.');
  },

  walked(state, ws, player) {
    if (!ws.freeze) rewind(state, ws, player);
    visit(ws, player);
    if (state.tick % 20 === 0 && !player.warp && !player.hover?.on && !player.rewinding && solid(ws, player.x, player.y, player)) unstick(ws, player);
  },

  tick(state, ws, out) {
    if (!out.length) { ws.freeze = null; return; }
    ws.clock++;
    const blocked = (x, y) => solid(ws, x, y);
    const nearClock = out.some(p => clocksIn(p.x - 120, p.y - 120, p.x + 50, p.y + 50).some(c => toClock(c, p.x, p.y) <= 40));
    if (ws.freeze) T.freezeTick(state, ws, out, blocked);
    else {
      T.beltTick(state, ws, out, nearClock, ghostHomes(), blocked);
      if (ws.belt.fast) ws.clock++; // sped up, fruit comes back twice as fast
      growPlots(ws, ws.belt.fast ? 2 : 1); // a time seed grows by itself, very slowly
      relicTick(state, ws, out);
      Y.tick(state, ws, out, p => inReach(ws, p), () => (ws.belt.stop > 0 ? 0 : ws.belt.slow > 0 ? 0.5 : 1), p => {
        const t = mine(ws, p), back = Math.min(t.hist.length * SAMPLE, 360); // the sand spits you back a few seconds
        if (back > 30) { t.rewind = t.from = back; t.drop = null; p.warp = true; }
        else { p.x = Y.GATE_X - 40; p.y = Y.GATE_Y; }
      });
    }
    if (!ws.wound && done(ws).every(Boolean)) {
      ws.wound = true;
      for (const p of out) tell(p, 'The Mainspring turns. Time on Tempus runs again.');
    }
  },

  target(state, ws, player) {
    return mine(ws, player).rewind > 0 ? null : inReach(ws, player, state);
  },

  use(state, ws, player) {
    const t = inReach(ws, player, state);
    if (!t) return;
    const out = Object.values(state.players).filter(p => p.area === 'planet');
    if (t.ys) Y.use(state, ws, player, t);
    else if (t.bush) searchBush(state, ws, player, t.bush);
    else if (t.ripe !== undefined) {
      ws.plots[t.ripe][3] = 1;
      gain(state, player, 'glowling');
      say(player, '+1 GLOWLING');
    } else if (t.plant) {
      spend(state, 'time_seed', 1);
      (ws.plots ??= []).push([Math.round(player.x), Math.round(player.y + 8), 0, 0]);
      say(player, 'PLANTED: HOLD T AT A CLOCK');
    }
    else if (t.freeze) T.startFreeze(state, ws, player, out);
    else if (t.thaw) T.thaw(ws, out);
    else if (t.ghost) T.startle(state, ws, t.ghost);
    else if (t.frag !== undefined) { ws.freeze.frags[t.frag].tamed = player.id; say(player, 'TAMED'); }
    else if (t.scrap !== undefined) {
      ws.freeze.scraps.splice(t.scrap, 1);
      gain(state, player, 'pause_flesh');
      say(player, '+1 PAUSE FLESH');
    } else if (t.fruit !== undefined) {
      if (!ripe(ws, t.fruit)) { say(player, 'NOT RIPE YET'); return; }
      const what = t.kind === 10 ? 'marsh_berry' : 'echo_fruit';
      (ws.fruit ??= {})[t.fruit] = ws.clock;
      T.remember(ws, 'fruit', t.fruit);
      gain(state, player, what);
      say(player, `+1 ${itemName(what).toUpperCase()}`);
    } else if (t.cut !== undefined) {
      ws.chopped[t.cut] = 1;
      T.remember(ws, 'chopped', t.cut);
      gain(state, player, cutGives(t.kind));
      say(player, `+1 ${itemName(cutGives(t.kind)).toUpperCase()}`);
    } else if (t.fragment !== undefined || t.pickup?.what === 'time_fragment') {
      if (t.pickup) ws.taken[t.pickup.i] = 1;
      else ws.dropped.splice(t.fragment, 1);
      gain(state, player, 'time_fragment');
      ws.fragments++;
      say(player, `A TIME FRAGMENT (${Math.min(3, ws.fragments)}/3)`);
    } else if (t.pickup) {
      const k = PLANTS.findIndex(p => p[0] === t.pickup.what);
      ws.taken[t.pickup.i] = 1;
      T.remember(ws, 'taken', t.pickup.i);
      if (k < 0) {
        gain(state, player, t.pickup.what);
        say(player, `+1 ${itemName(t.pickup.what).toUpperCase()}`);
        return;
      }
      say(player, ws.plants[k] ? `ANOTHER ${PLANTS[k][1]}` : `${PLANTS[k][1]} GATHERED`);
      ws.plants[k] = true;
      gain(state, player, PLANTS[k][0]);
    }
  },

  objectives(ws) {
    const [plants, fragments, biomes] = done(ws);
    return [
      [plants ? 'ALIEN SEEDS: ALL 3 GATHERED' : `GATHER ALL 3 ALIEN PLANTS (${ws.plants.filter(Boolean).length}/3)`, plants],
      [fragments ? 'TIME FRAGMENTS: ALL 3 RECOVERED' : `RECOVER 3 TIME FRAGMENTS (${ws.fragments}/3)`, fragments],
      [biomes ? 'COUNTRIES: ALL 3 WALKED' : `WALK ALL 3 COUNTRIES (${ws.seen.filter(Boolean).length}/3)`, biomes],
      ...Y.objectives(ws).map(([text, got]) => [text, got, true]), // the story is not needed to lift off
    ];
  },

  music(ws, player) {
    if (ws.freeze) return ws.freeze.boss ? 'pause_boss' : 'tempus_frozen';
    if (!player) return 'tempus_time';
    if (ws.ys.era === Y.SILVER && Math.hypot(player.x - Y.ARCHIVE_AT[0], player.y - Y.ARCHIVE_AT[1]) < 520) return 'ysmere_tower'; // at the Archive spire
    if (Y.cityDist(player.x, player.y) < Y.MOAT_IN + Y.MOAT_W + 700) return 'ysmere';
    return biomeAt(player.x, player.y) === DUNES ? 'tempus_desert' : 'tempus_time';
  },
};
