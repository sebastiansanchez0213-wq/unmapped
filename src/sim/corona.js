// CORONA (Corona.java with CoronaMap and CoronaLife): the living heart. Gather a piece of all four countries, make a
// platelet swarm of them at the rocket, and take it down a cave into the bloodstream for the pacemaker. Veinstriders
// run the vessels like a metro: one stops for someone who waits beside a vessel. No drawing, no input.
//
// The surface wraps round. The deep is a second band of the same map, DY further south; player.coronaDeep says which.

import { gain, spend } from './bag.js';
import * as M from './coronamap.js';
import { herdTick, critterTargets, useCritter } from './herd.js';
import { JavaRandom, nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';

export const DY = 48000;
export const TG = 180, LG = 90, GG = 60;
export const PIECE_NAME = ['MUSCLE', 'VEIN', 'SCAR', 'BRUISE'];
const ITEM_ID = ['tumor_lump', 'sac_fluid', 'suture_thread', 'bruise_jelly', 'fat_cell', 'nodule', 'clot_chunk', 'scab', 'blister_fluid', 'cyst_pearl', 'cilia_strand'].map(n => `sample_${n}`);
const ITEM = ['TUMOR LUMP', 'SAC FLUID', 'SUTURE THREAD', 'BRUISE JELLY', 'FAT CELL', 'NODULE', 'CLOT CHUNK', 'SCAB', 'BLISTER FLUID', 'CYST PEARL', 'CILIA STRAND'];
const VERB_PIECE = 4; // kinds 0 to 3 are the four pieces
export const BULBS_TO_TAME = 3;
const STRIDERS_PER_LOOP = 14, STRIDER_SPEED = 16, RIDE_SPEED = 8;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

// ---- where the ship comes down: open muscle flats, well clear of the caves ----

const PAD = (() => {
  const spots = [];
  for (let x = 8000; x <= M.MW - 8000; x += 1500) for (let y = 6000; y <= M.MH - 6000; y += 1500) spots.push([x, y]);
  spots.sort((a, b) => Math.hypot(a[0] - M.MW / 2, a[1] - M.MH / 2) - Math.hypot(b[0] - M.MW / 2, b[1] - M.MH / 2));
  const [x, y] = spots.find(([x, y]) => [[0, 0], [-700, 0], [700, 0], [0, 700], [0, -700]].every(([i, j]) => M.biome(x + i, y + j) === M.MUSCLE)
    && !M.mouths.some(m => m[0] > x - 5500 && m[0] < x + 4300 && Math.abs(m[1] - y) < 2600)) ?? spots[0];
  return { x, y, down: y };
})();

/** The ground the ship covers (it reaches south when `up`), kept free of growths. */
const underShip = (up, x, y) => x > PAD.x - 340 && x < PAD.x + 340 && y > PAD.y - (up ? 260 : 400) && y < PAD.y + (up ? 400 : 260);

// ---- the woods and growths: always the same in the same place ----

/** The woods: [x, y, radius]. */
export const woods = (() => {
  const out = [], r = new JavaRandom(4545), want = Math.round(22 * (M.MW / 14400) * (M.MH / 9600));
  for (let t = 0; t < 60000 && out.length < want; t++) {
    const x = 500 + r.nextDouble() * (M.MW - 1000), y = 500 + r.nextDouble() * (M.MH - 1000);
    if (M.biome(x, y) === M.VEINS || M.mouths.some(m => Math.hypot(x - m[0], y - m[1]) < 600)) continue;
    if (out.some(o => Math.hypot(x - o[0], y - o[1]) < 1400)) continue;
    out.push([x, y, 380 + r.nextDouble() * 420]);
  }
  return out;
})();

export const inWood = (x, y) => woods.some(w => Math.abs(x - w[0]) < w[2] && Math.hypot(x - w[0], y - w[1]) < w[2]);

function spotIn(cell, seed, jitter, gx, gy) {
  const h = M.cell(gx, gy, seed);
  return [h, gx * cell + cell / 2 + (h % (jitter * 2 + 1)) - jitter, gy * cell + cell / 2 + ((h >>> 8) % (jitter * 2 + 1)) - jitter];
}
function tallRaw(gx, gy) {
  const [h, x, y] = spotIn(TG, 4041, 58, gx, gy);
  const p = woods.some(w => Math.abs(x - w[0]) < w[2] && Math.hypot(x - w[0], y - w[1]) < w[2]) ? 0.62 : 0.05;
  return ((h >>> 16) % 1000) / 1000 < p ? [x, y] : null;
}
const crowded = (cell, at, gx, gy, x, y, room) => {
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const o = at(cx + i, cy + j);
      if (o && Math.hypot(o[0] - x, (o[1] - y) * 1.6) < room) return true;
    }
  }
  return false;
};
function lowRaw(gx, gy) {
  const [h, x, y] = spotIn(LG, 5051, 34, gx, gy);
  return (h >>> 16) % 100 >= (M.fbm(x * 0.0024, y * 0.0024, 517) > 0.57 ? 22 : 2) || crowded(TG, tallRaw, gx, gy, x, y, 110) ? null : [x, y]; // (in patches, with open ground between)
}
function grassRaw(gx, gy) {
  const [h, x, y] = spotIn(GG, 6061, 10, gx, gy);
  const sc = M.MW / 14400;
  if ((h >>> 16) % 100 >= 16 || M.fbm(x / sc * 0.0016, y / sc * 0.0016, 515) < 0.55) return null;
  return crowded(TG, tallRaw, gx, gy, x, y, 90) || crowded(LG, lowRaw, gx, gy, x, y, 56) ? null : [x, y];
}

function clearGround(up, x, y, room) {
  if (x < 60 || y < 60 || x > M.MW - 60 || y > M.MH - 60 || underShip(up, x, y) || Math.hypot(x - PAD.x, y - PAD.y) < 320) return false;
  const q = M.vessels.at(x, y);
  if (q && q[1] < Math.min(room, 60)) return false;
  return !M.mouths.some(m => Math.hypot(x - m[0], y - m[1]) < 220);
}

const kept = [new Map(), new Map()];
/** What grows on a cell (what: 0 tall, 1 low, 2 grass), as {key, kind, x, y, variant, biome}, or null. */
export function growth(up, what, gx, gy) {
  const store = kept[up ? 1 : 0], key = `${what},${gx},${gy}`;
  let g = store.get(key);
  if (g !== undefined) return g;
  const spot = what === 0 ? tallRaw(gx, gy) : what === 1 ? lowRaw(gx, gy) : grassRaw(gx, gy);
  g = null;
  if (spot && clearGround(up, spot[0], spot[1], [70, 34, 14][what]) && !treeNear(up, spot[0], spot[1], [110, 80, 60][what]) && !byLandmark(spot[0], spot[1], [56, 40, 26][what])) {
    const [x, y] = spot, h = M.cell(gx, gy, 77 + what), b = M.biome(x, y);
    const kb = (b === M.SCAR || b === M.BRUISE) && (h >>> 3) % 3 === 0 ? M.FAT : b;
    g = { key, kind: what === 2 ? 10 : what === 0 ? kb : 5 + kb, x, y, variant: h & 1, biome: b };
  }
  if (store.size > 60000) store.clear();
  store.set(key, g);
  return g;
}
export function growthsIn(up, what, x0, y0, x1, y1) {
  const cell = [TG, LG, GG][what], out = [];
  for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++) {
    for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++) {
      const g = growth(up, what, gx, gy);
      if (g) out.push(g);
    }
  }
  return out;
}

// ---- the pulse trees ----

const TREES = (() => {
  const out = [], r = new JavaRandom(4242), grid = new Map();
  const near = (x, y, d) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (grid.get((Math.floor(y / 400) + j) * 1000 + Math.floor(x / 400) + i)?.some(p => Math.hypot(p[0] - x, p[1] - y) < d)) return true;
    return false;
  };
  for (let tries = 0; tries < 90000 && out.length < 400; tries++) {
    const x = 150 + r.nextDouble() * (M.MW - 300), y = 150 + r.nextDouble() * (M.MH - 300);
    if (M.biome(x, y) !== M.VEINS && r.nextInt(3) !== 0) continue;
    const road = M.vessels.at(x, y);
    if (road && road[1] < 30) continue;
    if (M.mouths.some(m => Math.hypot(x - m[0], y - m[1]) < 220) || near(x, y, 380)) continue;
    const key = Math.floor(y / 400) * 1000 + Math.floor(x / 400);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push([x, y]);
    out.push([x, y, M.biome(x, y)]);
  }
  return out;
})();
const treesShown = [null, null];
export const trees = up => (treesShown[up ? 1 : 0] ??= TREES.map((t, i) => [...t, i]).filter(t => !underShip(up, t[0], t[1])));
const treeNear = (up, x, y, d) => TREES.some(t => Math.abs(t[0] - x) < d && Math.hypot(t[0] - x, t[1] - y) < d);

// ---- the landmarks: big things that stand about. {k, x, y, v} with (x, y) the middle of the foot

const LM = 640;
const GIANTS = [['stump', 'gate', 'knot', 'stump'], ['crown', 'pipes', 'loop', 'crown'], ['mesa', 'needle', 'mesa', 'bale'], ['blister', 'bags', 'pool', 'blister', 'pool']];
/** What of each is solid: boxes [how far right of the middle, half as wide, how deep]. Pools have a shape of their own. */
export const FEET = {
  stump: [[0, 104, 62]], gate: [[0, 172, 34]], knot: [[0, 116, 46]], crown: [[0, 44, 30]], pipes: [[0, 96, 46]], loop: [[-92, 24, 24], [92, 24, 24]],
  mesa: [[0, 186, 96]], needle: [[-112, 24, 18], [104, 16, 14]], bale: [[0, 112, 50]], blister: [[0, 132, 60]], bags: [[0, 26, 20]], pool: [],
};
const SPAN = { stump: 130, gate: 190, knot: 140, crown: 150, pipes: 120, loop: 130, mesa: 210, needle: 140, bale: 130, blister: 170, bags: 110, pool: 200 };
/** Below 1 is in the pool. */
export const inPool = (l, x, y) => { const u = Math.abs(x - l.x) / (150 + l.v % 3 * 20), v = Math.abs(y - l.y + 80) / (70 + l.v % 2 * 12), a = Math.atan2(y - l.y + 80, x - l.x); return (u ** 2.6 + v ** 2.6) * (1 - 0.13 * Math.sin(a * 3 + l.v) - 0.09 * Math.sin(a * 5 + l.v * 2)); };
const clearOf = (x, y, room) => { const q = M.vessels.at(x, y); return !(q && q[1] < room) && !M.mouths.some(m => Math.hypot(m[0] - x, m[1] - y) < 420); };

/** By the ship, so that there is something to see as you step out. */
const BY_SHIP = [['stump', -190, -196], ['gate', 356, -26], ['knot', -330, 300], ['stump', 372, 316]].map(([k, a, b], v) => ({ k, x: PAD.x + a, y: PAD.y + b, v: v * 7 + 1 }));
const standing = new Map();
function landmark(gx, gy) {
  const key = gy * 1000 + gx; let l = standing.get(key); if (l !== undefined) return l;
  const h = M.cell(gx, gy, 777), x = Math.round((gx * LM + LM / 2 + h % 221 - 110) / 4) * 4, y = Math.round((gy * LM + LM / 2 + (h >>> 8) % 221 - 110) / 4) * 4; l = null;
  if ((h >>> 17) % 100 < 74 && x > 400 && y > 500 && x < M.MW - 400 && y < M.MH - 300 && !(Math.abs(x - PAD.x) < 760 && Math.abs(y - PAD.y) < 640)) {
    const b = M.biome(x, y), k = GIANTS[b][(h >>> 20) % GIANTS[b].length], w = SPAN[k];
    if ([[-w, 0], [w, 0], [-w, -150], [w, -150], [0, 40]].every(([i, j]) => M.biome(x + i, y + j) === b && clearOf(x + i, y + j, 26)) && !TREES.some(t => Math.abs(t[0] - x) < w && t[1] > y - 190 && t[1] < y + 60)) l = { k, x, y, v: (h >>> 23) % 60 };
  }
  standing.set(key, l); return l;
}
export function landmarksIn(x0, y0, x1, y1) {
  const out = [], put = l => { if (l && l.x >= x0 && l.x <= x1 && l.y >= y0 && l.y <= y1) out.push(l); };
  for (let gy = Math.floor(y0 / LM); gy <= Math.floor(y1 / LM); gy++) for (let gx = Math.floor(x0 / LM); gx <= Math.floor(x1 / LM); gx++) put(landmark(gx, gy));
  if (x1 > PAD.x - 500 && x0 < PAD.x + 500 && y1 > PAD.y - 500 && y0 < PAD.y + 500) BY_SHIP.forEach(put);
  return out;
}
/** Is this spot within `room` of something solid of a landmark? */
export const byLandmark = (x, y, room) => landmarksIn(x - 240 - room, y - 10 - room, x + 240 + room, y + 190 + room).some(l => (l.k === 'pool' ? inPool(l, x, y) < (room ? 1.5 : 1) : FEET[l.k].some(([a, w, d]) => Math.abs(x - l.x - a) < w + room && y > l.y - d - room && y < l.y + 6 + room)));

// ---- the small growth of each country, in groups with open ground between: {x, y, b, kind, v}. The lumps among it are solid

const PC = 96;
/** The kind that is a lump in each country, and how much of it is solid: half as wide, and how deep. */
const LUMPY = [[2, 54, 24], [2, 40, 18], [0, 58, 24], [3, 54, 22]];
const small = new Map();
function scenery(ci, cj) {
  const key = cj * 10000 + ci;
  let p = small.get(key);
  if (p !== undefined) return p;
  p = null;
  const h = M.cell(ci, cj, 17), x = Math.round((ci * PC + (h % 90)) / 4) * 4, y = Math.round((cj * PC + ((h >>> 8) % 90)) / 4) * 4, thick = M.fbm(x * 0.0026, y * 0.0026, 611), roll = (h >>> 16) % 100;
  if (roll < (thick > 0.57 ? (inWood(x, y) ? 26 : 50) : 4) && x > 0 && y > 0 && x < M.MW && y < M.MH) {
    const road = M.vessels.at(x, y), b = M.biome(x, y) % 4, kind = Math.floor(M.noise(x * 0.0013, y * 0.0013, 613 + b) * 4.6 + ((h >>> 20) % 10) / 9) % 4, lump = kind === LUMPY[b][0];
    if (!(road && road[1] < 56) && Math.hypot(x - PAD.x, y - PAD.y) > 230 && !M.mouths.some(m => Math.hypot(x - m[0], y - m[1]) < 260) && !byLandmark(x, y, 34)
      && !(lump && (roll % 3 || M.cell(ci, cj, 18) % 2 || growthsIn(true, 0, x - 130, y - 80, x + 130, y + 90).length || TREES.some(t => Math.abs(t[0] - x) < 130 && Math.abs(t[1] - y) < 90)))) p = { x, y, b, kind, v: (h >>> 5) % 15 };
  }
  if (small.size > 90000) small.clear();
  small.set(key, p);
  return p;
}
export function sceneryIn(x0, y0, x1, y1) {
  const out = [];
  for (let cj = Math.floor(y0 / PC) - 1; cj <= Math.floor(y1 / PC); cj++) for (let ci = Math.floor(x0 / PC) - 1; ci <= Math.floor(x1 / PC); ci++) { const p = scenery(ci, cj); if (p && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) out.push(p); }
  return out;
}
const onLump = (x, y) => sceneryIn(x - 60, y - 6, x + 60, y + 26).some(p => p.kind === LUMPY[p.b][0] && Math.abs(p.x - x) < LUMPY[p.b][1] && y > p.y - LUMPY[p.b][2] && y < p.y + 6);

// ---- the veinstriders ----

const lengths = M.routes.map(path => {
  const at = [0];
  for (let k = 1; k <= path.length; k++) at.push(at[k - 1] + Math.hypot(path[k % path.length][0] - path[k - 1][0], path[k % path.length][1] - path[k - 1][1]));
  return at;
});
/** The spot `d` along a loop: [x, y, heading]. */
export function onRoute(r, d) {
  const path = M.routes[r], at = lengths[r], total = at[at.length - 1];
  d = ((d % total) + total) % total;
  let lo = 0, hi = at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (at[mid] <= d) lo = mid;
    else hi = mid;
  }
  const a = path[lo], b = path[(lo + 1) % path.length], seg = at[lo + 1] - at[lo], t = seg > 0 ? (d - at[lo]) / seg : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
/** The ones going round on their own, by the clock. */
export function striderHeads(tick) {
  const out = [];
  for (let r = 0; r < M.routes.length; r++) {
    const total = lengths[r][lengths[r].length - 1];
    for (let k = 0; k < STRIDERS_PER_LOOP; k++) out.push([r, k * total / STRIDERS_PER_LOOP + tick * STRIDER_SPEED]);
  }
  return out;
}
/** The loop nearest a spot, within `reach`: [route, distance along it], or null. */
function routeNear(x, y, reach) {
  let best = null, bd = reach;
  M.routes.forEach((path, r) => {
    for (let k = 0; k < path.length; k++) {
      const a = path[k], b = path[(k + 1) % path.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
      const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
      if (d < bd) { bd = d; best = [r, lengths[r][k] + Math.sqrt(L2) * t]; }
    }
  });
  return best;
}

// ---- the pacemaker: the spot of blood farthest from every cave ----

export const PACEMAKER = (() => {
  const r = new JavaRandom(77);
  let best = null, bd = -1;
  for (let k = 0; k < 400000 && (k < 60000 || !best); k++) {
    const x = r.nextDouble() * M.MW, y = r.nextDouble() * M.MH;
    if (!M.blood(x, y) || !M.blood(x - 50, y) || !M.blood(x + 50, y)) continue;
    const d = Math.min(...M.mouths.map(m => Math.hypot(m[0] - x, m[1] - y)));
    if (d > bd) { bd = d; best = [x, y]; }
  }
  return best ?? [M.mouths[0][0], M.mouths[0][1]];
})();

// ---- state ----

const consoleAt = ws => ({ x: PAD.x + 130, y: PAD.y + (ws.up ? -40 : 40) });

function create(state) {
  return {
    up: farSideUp(airlockRoom(state.aboard.layout)),
    piece: [false, false, false, false], armor: false, core: false, bulbs: 0, fed: 0, tamed: false,
    cut: {}, picked: {}, beasts: [], bag: 0,
  };
}

const bulbsOn = (ws, i) => 3 - (ws.picked[i]?.[0] ?? 0);

function solid(ws, x, y, player) {
  if (player?.coronaDeep || y >= DY - 1000) return !M.blood(x, y - DY);
  for (const g of growthsIn(ws.up, 0, x - 20, y - 20, x + 20, y + 20)) if (Math.abs(x - g.x) < 16 && y > g.y - 16 && y < g.y + 6) return true;
  return byLandmark(x, y, 0) || onLump(x, y);
}

// ---- using things ----

function inReach(state, ws, player) {
  const list = [], px = player.x, py = player.y;
  const add = (x, y, reach, what, up) => {
    const d = Math.hypot(px - x, py - y);
    if (d < reach) list.push({ ...what, d, x, y: y - up });
  };
  if (player.vride) return [{ off: true, d: 0, x: px, y: py - 50 }];
  if (player.coronaDeep) {
    M.mouths.forEach((m, k) => add(m[0], m[1] + DY, 130, { surface: k }, 40));
    if (!ws.core) add(PACEMAKER[0], PACEMAKER[1] + DY, 110, { core: true }, 50);
  } else {
    M.mouths.forEach((m, k) => add(m[0], m[1], 130, { dive: k }, 40));
    for (const g of growthsIn(ws.up, 0, px - 80, py - 80, px + 80, py + 80)) if (!(ws.cut[g.key] > state.tick)) add(g.x, g.y, 62, { plant: g }, 90);
    for (const g of growthsIn(ws.up, 1, px - 60, py - 60, px + 60, py + 60)) if (!(ws.cut[g.key] > state.tick)) add(g.x, g.y, 40, { plant: g }, 30);
    for (const t of trees(ws.up)) if (Math.abs(t[0] - px) < 80 && bulbsOn(ws, t[3]) > 0) add(t[0], t[1], 60, { tree: t[3] }, 80);
    const call = player.call;
    if (call?.here) add(call.x, call.y, 170, { strider: true }, 70);
    critterTargets(state, ws, player, add);
    const c = consoleAt(ws);
    if (!ws.armor && ws.piece.every(Boolean)) add(c.x, c.y, 90, { craft: true }, 100);
  }
  return list.sort((a, b) => a.d - b.d);
}

function use(state, ws, player) {
  const t = inReach(state, ws, player)[0];
  if (!t) return;
  if (t.off) {
    if (underShip(ws.up, player.x, player.y)) return say(player, 'NOT HERE: THE SHIP IS IN THE WAY');
    player.vride = null;
    say(player, 'YOU SLIDE DOWN FROM THE VEINSTRIDER');
  } else if (t.dive !== undefined) {
    const m = M.mouths[t.dive];
    Object.assign(player, { x: m[0], y: m[1] + DY, coronaDeep: true, call: null, frozen: 20 });
    say(player, ws.armor ? 'DOWN INTO THE BLOODSTREAM. THE BLOOD CARRIES YOU' : 'WITHOUT A PLATELET SWARM THE BLOODSTREAM WILL KILL YOU');
  } else if (t.surface !== undefined) {
    const m = M.mouths[t.surface];
    Object.assign(player, { x: m[0], y: m[1] + 120, coronaDeep: false, frozen: 20 });
    say(player, 'YOU SWIM UP INTO THE AIR');
  } else if (t.core) {
    ws.core = true;
    gain(state, player, 'sample_pacemaker');
    tell(player, 'You close your hands round the PACEMAKER. For one long moment the whole heart waits... and then it beats on, without it.', 'THE PACEMAKER IS YOURS: RETURN TO THE ROCKET.');
  } else if (t.critter !== undefined || t.snail) {
    useCritter(state, ws, player, t);
  } else if (t.plant) {
    const g = t.plant;
    ws.cut[g.key] = state.tick + 3000 + Math.floor(nextRandom(state) * 2400);
    ws.bag++;
    gain(state, player, ITEM_ID[g.kind]);
    if (g.kind < VERB_PIECE && !ws.piece[g.kind] && !ws.armor) {
      ws.piece[g.kind] = true;
      const n = ws.piece.filter(Boolean).length;
      say(player, n >= 4 ? 'THE FOURTH PIECE! TAKE THEM TO THE ROCKET AND MAKE A PLATELET SWARM' : `GOT ${ITEM[g.kind]}: A PIECE OF THE ${PIECE_NAME[g.kind]} (${n}/4)`);
    } else say(player, `GOT ${ITEM[g.kind]}`);
  } else if (t.tree !== undefined) {
    const p = (ws.picked[t.tree] ??= [0, state.tick + 3600]);
    p[0]++;
    ws.bulbs++;
    gain(state, player, 'sample_pulse_bulb');
    say(player, `PICKED A PULSE BULB (${ws.bulbs})`);
  } else if (t.strider) {
    if (ws.tamed) {
      player.vride = { path: [], i: 0 };
      Object.assign(player, { x: player.call.x, y: player.call.y, call: null });
      say(player, 'YOU CLIMB ON. PRESS M, THEN CLICK WHERE TO GO. E TO GET OFF');
    } else if (ws.bulbs > 0) {
      ws.bulbs--;
      spend(state, 'sample_pulse_bulb');
      if (++ws.fed >= BULBS_TO_TAME) {
        ws.tamed = true;
        say(player, 'THE VEINSTRIDER IS TAME. E: RIDE IT, PRESS M, CLICK WHERE TO GO');
      } else say(player, `FED THE VEINSTRIDER ${ws.fed}/${BULBS_TO_TAME}`);
    } else say(player, 'IT SNIFFS AT YOUR HANDS. IT LIKES PULSE BULBS (THEY GROW IN THE VEIN FIELDS)');
  } else if (t.craft) {
    ws.armor = true;
    for (const id of ITEM_ID.slice(0, 4)) spend(state, id);
    const kit = state.primer;
    (kit.tools.length < 3 ? kit.tools : kit.cargo).push('plateletswarm');
    tell(player, 'The rocket works the four pieces together: lump, fluid, thread and jelly. Out pours a cloud of PLATELETS that closes round you and stays.',
      'Nothing in the bloodstream can get through it. Find a cave mouth and go down.');
  }
}

// ---- the deep's creatures ----

export const BEAST = { RIMJAW: 0, STAR: 1, SIPHON: 2, LEVIATHAN: 3 };
const BITE = [28, 34, 20, 70];

function kill(state, ws, player) {
  if ((player.hover?.on || player.untouched)) return;
  Object.assign(player, { x: ws.home.x, y: ws.home.y, coronaDeep: false, vride: null, call: null, frozen: 60, biome: -1 });
  player.zapped = (player.zapped ?? 0) + 1;
  say(player, 'THE BLOODSTREAM TOOK YOU. YOU WAKE BESIDE THE ROCKET');
}

function beasts(state, ws, deep) {
  const random = () => nextRandom(state);
  ws.beasts = ws.beasts.filter(b => deep.some(p => Math.hypot(p.x - b[1], p.y - DY - b[2]) < 1800));
  if (deep.length === 0) return;
  if (ws.beasts.length < 7 && state.tick % 40 === 0) {
    const p = deep[Math.floor(random() * deep.length)];
    const a = random() * Math.PI * 2, d = 600 + random() * 500, x = p.x + Math.cos(a) * d, y = p.y - DY + Math.sin(a) * d;
    if (M.blood(x, y)) {
      const roll = random(), type = roll < 0.35 ? 0 : roll < 0.6 ? 1 : roll < 0.9 ? 2 : 3;
      ws.beasts.push([type, Math.round(x), Math.round(y), 0]);
    }
  }
  for (const b of ws.beasts) {
    const [type] = b;
    let [cx, cy] = M.current(b[1], b[2]);
    let target = null, td = Infinity;
    for (const p of deep) {
      const d = Math.hypot(p.x - b[1], p.y - DY - b[2]);
      if (d < td) { td = d; target = p; }
    }
    if (b[3] > 0) b[3]--;
    const hunts = (type === BEAST.RIMJAW && td < 520) || (type === BEAST.SIPHON && td < 420);
    if (hunts) {
      const speed = type === BEAST.RIMJAW ? 2.3 : 2.5, away = b[3] > 0 ? -1 : 1;
      cx = (target.x - b[1]) / Math.max(1, td) * speed * away;
      cy = (target.y - DY - b[2]) / Math.max(1, td) * speed * away;
    } else if (type === BEAST.LEVIATHAN) { cx *= 3.4 / 1.6; cy *= 3.4 / 1.6; }
    else if (type === BEAST.STAR) { cx *= 0.7; cy *= 0.7; }
    const nx = b[1] + cx, ny = b[2] + cy;
    if (M.blood(nx, ny)) { b[1] = Math.round(nx * 10) / 10; b[2] = Math.round(ny * 10) / 10; }
    else {
      const [fx, fy] = M.current(b[1], b[2]);
      b[1] = Math.round((b[1] + fx) * 10) / 10;
      b[2] = Math.round((b[2] + fy) * 10) / 10;
    }
    if (target && td < BITE[type] && b[3] <= 0) {
      if (ws.armor) b[3] = 100; // the swarm turns it away
      else kill(state, ws, target);
    }
  }
}

// ---- the world ----

function nearestPiece(ws, viewer, kind) {
  if (!viewer) return null;
  const cx = Math.floor(viewer.x / TG), cy = Math.floor(viewer.y / TG);
  for (let r = 0; r < 24; r++) {
    for (let gy = cy - r; gy <= cy + r; gy++) {
      for (let gx = cx - r; gx <= cx + r; gx += Math.abs(gy - cy) === r ? 1 : Math.max(1, 2 * r)) {
        const g = growth(ws.up, 0, gx, gy);
        if (g && g.kind === kind) return g;
      }
    }
  }
  // none close: the nearest wood in that country
  let best = null, bd = Infinity;
  for (const w of woods) {
    const d = Math.hypot(w[0] - viewer.x, w[1] - viewer.y);
    if (d < bd && M.biome(w[0], w[1]) === kind) { bd = d; best = { x: w[0], y: w[1] }; }
  }
  return best;
}
const compass = (dx, dy) => ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8];
const far = d => (d < 1000 ? `${Math.round(d / 50) * 50}` : `${(d / 1000).toFixed(1)}K`);

let hint = { at: -1000, key: '', lines: [] };
function pieceHint(ws, viewer, clock) {
  const need = [0, 1, 2, 3].find(k => !ws.piece[k]);
  const key = `${need},${viewer && Math.round(viewer.x / 100)},${viewer && Math.round(viewer.y / 100)}`;
  if (key === hint.key || Math.abs(clock - hint.at) < 25) return hint.lines;
  const here = viewer && !viewer.coronaDeep ? M.biome(viewer.x, viewer.y) : -1;
  const lines = here >= 0 && viewer ? [`  (YOU ARE IN THE ${PIECE_NAME[here] ?? 'FAT'})`] : [];
  const g = viewer && !viewer.coronaDeep ? nearestPiece(ws, viewer, need) : null;
  if (g) lines.push(`  NEAREST: ${PIECE_NAME[need]} ${compass(g.x - viewer.x, g.y - viewer.y)} ${far(Math.hypot(g.x - viewer.x, g.y - viewer.y))}`, '  (THE GLITTERING GROWTHS)');
  hint = { at: clock, key, lines };
  return lines;
}

export const corona = {
  name: 'Corona',
  mapW: M.MW,
  mapH: DY + M.MH,
  pad: PAD,
  create,
  solid,

  arrive(state, ws, player) {
    Object.assign(player, { coronaDeep: false, vride: null, call: null, wait: 0, biome: -1 });
    tell(player, 'CORONA: you are standing on a living heart. Four countries: muscle flats, vein fields, scar plains, bruise marsh.',
      'Cut a piece from the tall growths of all four (they glitter). Veinstriders run the great vessels: wait beside one and it may stop for you.');
  },

  walked(state, ws, player) {
    player.coronaDeep ??= false;
    if (player.coronaDeep) { // the blood carries you, surging on every beat
      const t = state.tick % 300;
      let k = t < 40 ? 1 + 1.6 * Math.sin(t / 40 * Math.PI) : 1;
      const calm = Math.hypot(player.x - PACEMAKER[0], player.y - DY - PACEMAKER[1]);
      if (calm < 220) k *= Math.max(0, (calm - 120) / 100);
      const [cx, cy] = M.current(player.x, player.y - DY);
      if (!solid(ws, player.x + cx * k, player.y, player)) player.x += cx * k;
      if (!solid(ws, player.x, player.y + cy * k, player)) player.y += cy * k;
      return;
    }
    const ride = player.vride;
    if (ride) {
      let left = RIDE_SPEED;
      while (left > 0 && ride.i < ride.path.length) {
        const [tx, ty] = ride.path[ride.i], dx = tx - ride.x, dy = ty - ride.y, d = Math.hypot(dx, dy);
        if (d <= left) { ride.x = tx; ride.y = ty; ride.i++; left -= d; }
        else { ride.x += dx / d * left; ride.y += dy / d * left; ride.angle = Math.atan2(dy, dx); left = 0; }
        if (ride.i >= ride.path.length) say(player, 'THE VEINSTRIDER STOPS. E TO GET OFF, M TO GO SOMEWHERE ELSE');
      }
      ride.x ??= player.x;
      ride.y ??= player.y;
      player.x = ride.x;
      player.y = ride.y;
      return;
    }
    // the surface goes round
    if (player.x < 6) player.x = M.MW - 14; else if (player.x > M.MW - 7) player.x = 14;
    if (player.y < 6) player.y = M.MH - 14; else if (player.y > M.MH - 7) player.y = 14;
    const biome = M.biome(player.x, player.y);
    if (biome !== player.biome) {
      if (player.biome >= 0) say(player, M.BIOME_NAMES[biome]);
      player.biome = biome;
    }
    // a veinstrider stops for someone waiting beside a vessel
    const call = player.call;
    if (call) {
      if (Math.hypot(player.x - call.x, player.y - call.y) > 420) player.call = null;
      else if (!call.here && --call.in <= 0) call.here = true;
    } else if (state.tick % 10 === 0) {
      const near = routeNear(player.x, player.y, 150);
      player.wait = near ? (player.wait ?? 0) + 10 : 0;
      if (player.wait >= 100 && !underShip(ws.up, player.x, player.y)) {
        const [x, y, angle] = onRoute(near[0], near[1]);
        player.call = { x: Math.round(x), y: Math.round(y), r: near[0], d: Math.round(near[1]), angle, in: 60, here: false };
        player.wait = 0;
      }
    }
  },

  command(state, ws, player, c) {
    if (c.type !== 'rideTo') return false;
    if (player.vride && Number.isFinite(c.x) && Number.isFinite(c.y)) {
      const x = Math.max(0, Math.min(M.MW, c.x)), y = Math.max(0, Math.min(M.MH, c.y));
      Object.assign(player.vride, { path: M.travel(player.x, player.y, x, y).map(p => [Math.round(p[0]), Math.round(p[1])]), i: 0, x: player.x, y: player.y });
      say(player, 'THE VEINSTRIDER SETS OFF');
    }
    return true;
  },

  tick(state, ws, out) {
    if (state.tick % 50 === 0) {
      for (const k of Object.keys(ws.cut)) if (ws.cut[k] <= state.tick) delete ws.cut[k];
      for (const k of Object.keys(ws.picked)) {
        if (ws.picked[k][1] > state.tick) continue;
        if (--ws.picked[k][0] <= 0) delete ws.picked[k];
        else ws.picked[k][1] = state.tick + 3600;
      }
    }
    beasts(state, ws, out.filter(p => p.coronaDeep));
    herdTick(state, ws, out.filter(p => !p.coronaDeep));
  },

  target(state, ws, player) {
    return inReach(state, ws, player)[0] ?? null;
  },

  use,

  objectives(ws, viewer, clock = 0) {
    const n = ws.piece.filter(Boolean).length, got = ws.armor || n >= 4;
    const rows = [[got ? 'A PIECE OF EVERY BIOME: GATHERED' : `GATHER A PIECE OF EVERY BIOME (${n}/4: STILL ${PIECE_NAME.filter((_, k) => !ws.piece[k]).join(', ')})`, got]];
    if (!got) for (const line of pieceHint(ws, viewer, clock)) rows.push([line, false, true]);
    rows.push([ws.armor ? 'PLATELET SWARM: CRAFTED' : 'CRAFT A PLATELET SWARM AT THE ROCKET CONSOLE', ws.armor]);
    rows.push([ws.core ? 'PACEMAKER: RETRIEVED' : 'TAKE YOUR SWARM INTO THE BLOODSTREAM AND TAKE THE PACEMAKER', ws.core]);
    if (!ws.tamed) rows.push([`FEED A VEINSTRIDER ${BULBS_TO_TAME} PULSE BULBS TO RIDE (${ws.fed}/${BULBS_TO_TAME})`, false, true]);
    return rows;
  },

  music(ws, player) {
    if (!player) return 'corona_muscle';
    if (player.coronaDeep) return 'corona_bloodstream';
    if (player.vride) return 'corona_veinride';
    return ['corona_muscle', 'corona_veins', 'corona_scar', 'corona_bruise', 'corona_muscle'][M.biome(player.x, player.y)];
  },
};
