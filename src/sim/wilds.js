// Wilds.java: the small life of Gambit, Circuitra and Doodlum: pebbles, rocks, tufts, flowers, junk, signs and
// chests scattered over the land, and harmless animals. Things you can use with E break, open, read or are picked
// up; some animals can be petted, and follow you a while. Placed with the game's own seeds. No drawing, no input.

import { gain } from './bag.js';
import { JavaRandom, nextRandom } from './rng.js';
import * as G from './gambit.js';
import * as C from './circuitra.js';
import * as D from './doodlum.js';

export const NONE = 0, BREAK = 1, OPEN = 2, READ = 3, PICK = 4;
export const WANDER = 0, FLEE = 1, HOP = 2, FLY = 3, SCUTTLE = 4;
const CELL = 400;

const kind = (name, solid, use, gives, perTenK, zones = null, ground = false) => ({ name, solid, use, gives, perTenK, zones, ground });
const beast = (name, move, pettable, gift, count, speed) => ({ name, move, pettable, gift, count, speed });
const MARBLE = 'MARBLE CHIP', CROWN = 'LOST CROWN', SCRAP = 'SCRAP METAL', BATTERY = 'BATTERY CELL', GRAPHITE = 'GRAPHITE CHUNK', PAINT = 'PAINT TUBE';
const EBONY = 'EBONY SHARD', SHARD = 'DATA SHARD', CRAYON = 'CRAYON STUB';

const SIGNS = [
  [ // GAMBIT
    "A chess clock, still ticking. Nobody has pressed its button in a thousand years, and it is still somebody's move.",
    "The signpost reads: 'ALL ROADS LEAD TO THE BLACK MANSION. THIS IS NOT A RECOMMENDATION.'",
    "Carved on the clock: 'The pawns walked forward and never back. That is why there are so many of them out here, lost.'",
    "The signpost reads: 'THE OPENING - SOUTH.  THE ENDGAME - SOUTH-EAST.  THE MIDDLE GAME - YOU ARE IN IT.'",
    "Scratched into the wood: 'A knight was here. Then it was two squares that way, and one square that way.'",
    "The clock's face is cracked. On the back, tiny writing: 'The Black King never once lost on time.'",
    "The signpost reads: 'BEWARE OF ROOKS IN STRAIGHT LINES. BEWARE OF BISHOPS IN CROOKED ONES.'",
    "A note pinned to the clock: 'Rook crabs are friendly. They will follow you home. Please do not take them home.'",
    'The signpost has been turned round so many times its arrows point at each other.',
    "Engraved: 'Here stood the board of the first game. Nobody remembers who won, only that it took forty years.'",
  ],
  [ // CIRCUITRA
    '> ERROR 0x00: NO SIGNAL.  > ERROR 0x01: STILL NO SIGNAL.  > ERROR 0x02: ARE YOU THERE?',
    '> LOG: THE CURSOR MICE HAVE ESCAPED THE INTERFACE AGAIN. CLICK TO RECAPTURE. (NOBODY CAN CATCH THEM.)',
    '> MEMO: DO NOT FEED THE WIRE SNAKES. THEY ARE NOT HUNGRY. THEY ARE ANGRY.',
    "> LAST MESSAGE: 'ROOT IS RUNNING HOT. ROOT IS RUNNING HOTTER. ROOT IS-'",
    '> WEATHER: ELECTRIC SEA AT 400 KILOVOLTS. SWIMMING NOT ADVISED.',
    '> SCREENSAVER: a little pixel fish swims back and forth across the dark glass, forever.',
    '> LOG: SOLDER SNAIL POPULATION: 9,001. SOLDER SNAIL POPULATION: OVER 9,000.',
    '> INSTALLING UPDATE 1 OF 4,096...  > 0% COMPLETE.  > ESTIMATED TIME: HEAT DEATH OF THE UNIVERSE.',
    '> NOTE TO SELF: THE GLOWFLIES ARE NOT BUGS. THEY ARE FEATURES.',
    "> PASSWORD HINT: IT IS 'PASSWORD'.",
  ],
  [ // DOODLUM
    "A sticky note: 'Remember to draw more trees. The ones out west look lonely.' - M",
    "A sticky note: 'If the hounds come, draw a line. They hate lines. Everybody draws lines.'",
    "A sticky note, in very small writing: 'The ink river was an accident. I sneezed.'",
    "A sticky note: 'TO DO: colour everything. TO DO: find colours first.'",
    "A sticky note: 'The paper cranes fold themselves. I don't know how. I don't ask.'",
    "A sticky note: 'Erasers are rocks here. Don't think about it too hard.'",
    "A sticky note: 'Snails are the slowest doodle. They are also the happiest. Coincidence?'",
    "A sticky note: 'Never leave a drawing unfinished. They wander off.'",
    "A sticky note, covered in little hearts: 'paint bugs like to be patted'",
    "A sticky note: 'The Great Blank is not empty. It is waiting.'",
  ],
];

const fresh = () => ({ rngSeed: 1, players: {}, tick: 0, aboard: { layout: 1 } });
let bare = [null, null, null]; // an untouched world of each, for asking what is solid
const solidAtStart = (spec, n, x, y) => spec.solid((bare[n] ??= { ...spec.create(fresh()), flip: false }), x, y);

/** The three worlds' wilds. `host(spec)` says where things may lie, in the planet's unmirrored coordinates. */
export const WILDS = {
  Gambit: {
    n: 0, w: G.MAP_W, h: G.MAP_H, seed: 7777,
    kinds: [
      kind('PEBBLES', 0, NONE, null, 60, null, true), kind('MARBLE BOULDER', 20, BREAK, [MARBLE, MARBLE, EBONY], 10),
      kind('PAWN STUMP', 12, NONE, null, 8), kind('LOST CROWN', 0, PICK, [CROWN], 2), kind('CHESS CLOCK', 10, READ, null, 3),
      kind('CHEST', 14, OPEN, [MARBLE, EBONY, CROWN, MARBLE], 3), kind('TUFT', 0, NONE, null, 70, null, true),
      kind('HEDGE BUSH', 18, NONE, null, 18, [2, 10, 12, 1]), kind('SIGNPOST', 8, READ, null, 3),
      kind('TILE SHARDS', 0, NONE, null, 40, [11, 9, 5, 15], true), kind('CHECKER FLOWERS', 0, NONE, null, 40, [2, 10, 12, 13, 1], true),
      kind('FALLEN ROOK', 26, BREAK, [MARBLE, EBONY], 3, [11, 9, 14]),
    ],
    beasts: [beast('PAWNLING', HOP, false, null, 40, 1.0), beast('CHECKER BEETLE', SCUTTLE, false, null, 40, 0.9), beast('KNIGHT MOTH', FLY, false, null, 24, 1.3),
      beast('ROOK CRAB', WANDER, true, MARBLE, 18, 0.5), beast('BOARD PIGEON', FLY, false, null, 18, 1.6)],
    host: spec => {
      const T = G.TILE;
      const spots = [[G.PAD.x, G.PAD.y], G.KING, G.TABLE, G.TENT, G.STABLE, G.CASTLE, G.IVORY, G.BLACK, G.MAZE_CHEST];
      return {
        ground: (x, y) => {
          const tx = Math.floor(x / T), ty = Math.floor(y / T);
          return G.walkTile(tx, ty) && G.terrainAt(tx, ty) === 0 && !solidAtStart(spec, 0, x, y);
        },
        clear: (x, y) => {
          const tx = Math.trunc(x / T), ty = Math.trunc(y / T), at = G.regionAt(tx, ty);
          const near = ([a, b], r) => Math.hypot(x - a, y - b) < r;
          if (at === G.CATHEDRAL_B || at === G.GREAT || at === G.OPENING) return true;
          if (spots.some(q => near(q, 200))) return true;
          if (G.PAWN_T.some(([a, b]) => near([a * T + 120, b * T + 120], 70)) || G.BEACON_T.some(([a, b]) => near([a * T + 120, b * T + 120], 80))) return true;
          const span = G.MAZE_CELLS * G.MAZE_C;
          return tx >= G.MAZE_X0 && ty >= G.MAZE_Y0 && tx <= G.MAZE_X0 + span && ty <= G.MAZE_Y0 + span;
        },
        zone: (x, y) => G.regionAt(Math.trunc(x / T), Math.trunc(y / T)),
      };
    },
  },
  Circuitra: {
    n: 1, w: C.MW, h: C.MH, seed: 5150, flips: C.Y, first: 20000, // (first: the things' and animals' numbers start here, so that an older save's marks, for a longer list, fall on none of them)
    kinds: [
      kind('GLASS PEBBLES', 0, NONE, null, 50, null, true), kind('BLACK GLASS ROCK', 20, BREAK, [SCRAP, SHARD, SCRAP], 10),
      kind('CABLE COIL', 0, NONE, null, 18, null, true), kind('OLD MONITOR', 12, READ, null, 4),
      kind('SCRAP HEAP', 18, BREAK, [SCRAP, SCRAP, BATTERY], 8, [3, 1, 0]), kind('SUPPLY CRATE', 14, OPEN, [BATTERY, SCRAP, SHARD, SCRAP], 3),
      kind('CAPACITOR', 14, NONE, null, 8, [4, 0]), kind('CABLE POLE', 8, NONE, null, 6), kind('FIBRE FERN', 0, NONE, null, 30, [4, 0], true),
      kind('BATTERY CELL', 0, PICK, [BATTERY], 3), kind('COOLANT PUDDLE', 0, NONE, null, 12, null, true), kind('ROBOT HEAD', 16, BREAK, [SCRAP, BATTERY, SHARD], 3, [3, 1]),
    ],
    beasts: [beast('CURSOR MOUSE', FLEE, false, null, 46, 1.2), beast('GLOWFLY', FLY, false, null, 44, 1.0),
      beast('SOLDER SNAIL', WANDER, true, [BATTERY, SCRAP], 26, 0.25), beast('HOVER DRONE', FLY, false, null, 12, 1.4)],
    host: spec => {
      const cell = v => Math.floor(v / C.CELL), sea = (x, y) => C.seaCell(cell(x), cell(y));
      const marks = ['term', 'core', 'mem', 'ant', 'cpu'].map(k => C.PLACE[k]);
      return {
        ground: (x, y) => x > 20 && y > 20 && x < C.MW - 20 && y < C.MH - 20 && !sea(x, y) && !sea(x, y + 30) && !solidAtStart(spec, 1, x, y),
        clear: (x, y) => {
          if (Math.hypot(x - C.PAD.x, y - C.PAD.y) < 220 || marks.some(([a, b]) => Math.hypot(x - a, y - b) < 220)) return true;
          if (C.SERVERS.some(([a, b]) => Math.hypot(x - a, y - b) < 70)) return true;
          const t = C.traceMap().id[cell(y) * C.CX + cell(x)];
          return t !== 0 && t !== 9;
        },
        zone: (x, y) => C.zoneCell(cell(x), cell(y)),
      };
    },
  },
  Doodlum: {
    n: 2, w: D.MW, h: D.MH, seed: 4321, flips: D.Y,
    kinds: [
      kind('DRAWN PEBBLES', 0, NONE, null, 50, null, true), kind('ERASER ROCK', 20, BREAK, [GRAPHITE, GRAPHITE, CRAYON], 9),
      kind('PENCIL SHAVINGS', 0, NONE, null, 25, null, true), kind('STICKY NOTE', 0, READ, null, 4, null, true),
      kind('CRAYON BOX', 14, OPEN, [CRAYON, PAINT, GRAPHITE, CRAYON], 3), kind('PAPER FLOWER', 0, NONE, null, 45, null, true),
      kind('PAPER BALL', 10, NONE, null, 10), kind('PAPERCLIP', 0, NONE, null, 12, null, true), kind('INK SPOT', 0, NONE, null, 14, null, true),
      kind('SHARPENER', 14, BREAK, [GRAPHITE, GRAPHITE], 4), kind('PAINT TUBE', 0, PICK, [PAINT], 3), kind('ORIGAMI TREE', 22, NONE, null, 14, [6, 4, 1, 6]),
    ],
    beasts: [beast('PAPER CRANE', FLY, false, null, 30, 1.4), beast('SKETCH RABBIT', HOP, false, null, 36, 1.2), beast('DOODLE SNAIL', WANDER, true, GRAPHITE, 20, 0.25),
      beast('SCRIBBLE BIRD', FLY, false, null, 24, 1.7), beast('PAINT BUG', SCUTTLE, true, PAINT, 30, 0.7)],
    host: spec => ({
      ground: (x, y) => x > 20 && y > 20 && x < D.MW - 20 && y < D.MH - 20 && Math.abs(y - D.riverAt(x)) >= D.RIVER_HALF && !solidAtStart(spec, 2, x, y),
      clear: (x, y) => {
        if ([[D.PAD.x, D.PAD.y], ...Object.values(D.SPOT)].some(([a, b]) => Math.hypot(x - a, y - b) < 230)) return true;
        if (Math.abs(x - D.SPOT.blank[0]) < D.BLANK_W / 2 + 60 && Math.abs(y - D.SPOT.blank[1]) < D.BLANK_H / 2 + 60) return true;
        if (Math.abs(y - D.riverAt(x)) < D.RIVER_HALF + 50) return true;
        return D.TOOL_SPOT.some(q => q && Math.hypot(x - q[0], y - q[1]) < 80);
      },
      zone: (x, y) => D.pageOf(x, y),
    }),
  },
};

// ---- scattering ----

const built = new Map();

/** Everything on that planet, the same every time: { things, beasts, grid }. */
export function wildsOf(name, spec) {
  let made = built.get(name);
  if (made) return made;
  const cfg = WILDS[name], host = cfg.host(spec), things = [], beasts = [], grid = new Map();
  const bucket = (x, y) => {
    const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
    let list = grid.get(key);
    if (!list) grid.set(key, list = []);
    return list;
  };
  const solidThing = (x, y, pad) => {
    const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
    for (let j = gy - 1; j <= gy + 1; j++) {
      for (let i = gx - 1; i <= gx + 1; i++) {
        for (const t of grid.get(`${i},${j}`) ?? []) {
          const r = cfg.kinds[t.k].solid + pad;
          if (r > 0 && Math.abs(x - t.x) < r && y > t.y - r * 0.6 && y < t.y + 6 + pad * 0.3) return true;
        }
      }
    }
    return false;
  };
  let r = new JavaRandom(cfg.seed);
  const area = cfg.w / 100 * cfg.h / 100 / 10000, last = [];
  cfg.kinds.forEach((kd, k) => {
    const dens = cfg.n === 0 ? (kd.use !== NONE ? 0.03 : 0.08) : 1; // on Gambit the finds are few and far between
    const n = Math.trunc(kd.perTenK * area * 100 * dens);
    for (let i = 0; i < n; i++) {
      let x = 60 + r.nextDouble() * (cfg.w - 120), y = 60 + r.nextDouble() * (cfg.h - 120);
      if (i > 0 && r.next(1) !== 0 && last[k]) { x = last[k].x + r.nextGaussian() * 90; y = last[k].y + r.nextGaussian() * 60; }
      if (x < 40 || y < 40 || x > cfg.w - 40 || y > cfg.h - 40) continue;
      if (!host.ground(x, y) || host.clear(x, y)) continue;
      const zone = host.zone(x, y);
      if (kd.zones && !kd.zones.includes(zone)) continue;
      if (kd.solid > 0 && (solidThing(x, y, kd.solid + 30) || !host.ground(x, y - 20) || !host.ground(x + 20, y) || !host.ground(x - 20, y))) continue;
      const t = { i: (cfg.first ?? 0) + things.length, k, x, y, seed: r.nextInt(1 << 20), zone };
      things.push(t);
      bucket(x, y).push(t);
      last[k] = t;
    }
  });
  r = new JavaRandom(cfg.seed + 1);
  const scale = cfg.w / 6000 * cfg.h / 4000;
  cfg.beasts.forEach((b, k) => {
    const n = Math.round(b.count * scale * (cfg.n === 0 ? 0.05 : 1));
    for (let i = 0, tries = 0; i < n && tries < n * 40; tries++) {
      const x = 80 + r.nextDouble() * (cfg.w - 160), y = 80 + r.nextDouble() * (cfg.h - 160);
      if (!host.ground(x, y) || host.clear(x, y)) continue;
      const herd = b.move === FLY ? 3 : 1 + r.nextInt(3);
      for (let h = 0; h < herd && i < n; h++, i++) {
        let cx = x + r.nextInt(80) - 40, cy = y + r.nextInt(60) - 30;
        const t = r.nextInt(500);
        if (!host.ground(cx, cy)) { cx = x; cy = y; }
        beasts.push({ i: (cfg.first ?? 0) + beasts.length, k, x: cx, y: cy, t });
      }
    }
  });
  made = { things, beasts, grid, solidThing };
  built.set(name, made);
  return made;
}

/** Where animal `c` is at `tick`: it ambles round its home (so every screen agrees without sending anything). */
export function beastAt(cfg, ws, c, tick) {
  const pet = ws.wild.pets[c.i];
  if (pet && pet.until > tick) return pet;
  const speed = cfg.beasts[c.k].speed, a = (tick + c.t * 7) * speed * 0.011, b = (tick + c.t * 3) * speed * 0.007;
  return { x: c.x + Math.sin(a + c.i) * 34 + Math.sin(b) * 14, y: c.y + Math.cos(b + c.i) * 20, vx: Math.cos(a + c.i) * speed };
}

/** The things and animals whose home is near (x, y), in the planet's unmirrored coordinates. */
export function near(made, x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (const t of made.grid.get(`${i},${j}`) ?? []) if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t);
    }
  }
  return out;
}

// ---- the planet with its wilds ----

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const outdoors = player => player.gambitRoom === undefined || player.gambitRoom === null;

/** Wraps a planet so that its rocks are solid and E reaches its finds and animals. */
export function withWilds(name, spec) {
  const cfg = WILDS[name];
  const flip = (ws, y) => (cfg.flips ? cfg.flips(ws, y) : y);

  const reach = (state, ws, player) => {
    if (!outdoors(player)) return null;
    const made = wildsOf(name, spec), px = player.x, py = flip(ws, player.y);
    let best = null;
    for (const t of near(made, px - 80, py - 80, px + 80, py + 80)) {
      const kd = cfg.kinds[t.k], d = Math.hypot(px - t.x, py - t.y);
      if (ws.wild.gone[t.i] || kd.use === NONE || d > 46 + kd.solid) continue;
      if (!best || d < best.d) best = { d, thing: t, x: t.x, y: flip(ws, t.y) - kd.solid };
    }
    for (const c of made.beasts) {
      if (!cfg.beasts[c.k].pettable || Math.abs(c.x - px) > 300 || Math.abs(c.y - py) > 300) continue;
      const at = beastAt(cfg, ws, c, state.tick), d = Math.hypot(px - at.x, py - at.y);
      if (d < 40 && (!best || d < best.d)) best = { d, beast: c, at, x: at.x, y: flip(ws, at.y) };
    }
    return best;
  };

  const use = (state, ws, player, hit) => {
    const wild = ws.wild;
    const give = item => {
      const id = item.toLowerCase().replaceAll(' ', '_');
      gain(state, player, id);
      if (id === 'ebony_shard' || id === 'data_shard') ws.shards = (ws.shards ?? 0) + 1; // what the queen and the memory bank want
      return item;
    };
    const pick = list => list[Math.floor(nextRandom(state) * list.length)];
    if (hit.beast) {
      const c = hit.beast, b = cfg.beasts[c.k], was = wild.pets[c.i];
      if (was && was.until > state.tick && state.tick - was.petted < 60) return;
      const gift = b.gift && !wild.gifted[c.i];
      const gifts = [b.gift].flat(); if (gift) { wild.gifted[c.i] = 1; gifts.forEach(give); }
      wild.pets[c.i] = { x: hit.at.x, y: hit.at.y, vx: 0, who: player.id, petted: state.tick, until: state.tick + 900 };
      say(player, gift ? `THE ${b.name} LEAVES YOU A GIFT: ${gifts.join(' AND ')}` : `THE ${b.name} LIKES YOU`);
      return;
    }
    const t = hit.thing, kd = cfg.kinds[t.k];
    if (kd.use === BREAK) {
      wild.hits[t.i] = (wild.hits[t.i] ?? 0) + 1;
      wild.shake[t.i] = state.tick + 10;
      if (wild.hits[t.i] < 3) return; // it takes a few knocks
      wild.gone[t.i] = 1;
      say(player, `+1 ${give(pick(kd.gives))}`);
    } else if (kd.use === OPEN) {
      wild.gone[t.i] = 1;
      const got = Array.from({ length: 2 + Math.floor(nextRandom(state) * 2) }, () => give(pick(kd.gives)));
      say(player, `OPENED: ${got.join(', ')}`);
    } else if (kd.use === READ) {
      const lore = SIGNS[cfg.n];
      tell(player, lore[(t.seed + wild.lore++) % lore.length]);
    } else if (kd.use === PICK) {
      wild.gone[t.i] = 1;
      say(player, `+1 ${give(kd.gives[0])}`);
    }
  };

  return {
    ...spec,
    create: state => ({ ...spec.create(state), wild: { gone: {}, hits: {}, shake: {}, pets: {}, gifted: {}, lore: 0 } }),
    solid(ws, x, y, player) {
      if (spec.solid(ws, x, y, player)) return true;
      if (!player || !outdoors(player)) return false;
      const made = wildsOf(name, spec), uy = flip(ws, y), ox = player.x, oy = flip(ws, player.y);
      return near(made, x - 60, uy - 60, x + 60, uy + 60).some(t => {
        const r = cfg.kinds[t.k].solid;
        const inside = (a, b) => Math.abs(a - t.x) < r && b > t.y - r * 0.6 && b < t.y + 6;
        return r > 0 && !ws.wild.gone[t.i] && inside(x, uy) && !inside(ox, oy);
      });
    },
    target(state, ws, player) {
      return spec.target(state, ws, player) ?? reach(state, ws, player);
    },
    use(state, ws, player) {
      const hit = !spec.target(state, ws, player) && reach(state, ws, player);
      return hit ? use(state, ws, player, hit) : spec.use(state, ws, player);
    },
    walked(state, ws, player) {
      spec.walked?.(state, ws, player);
      if (!outdoors(player)) return;
      for (const pet of Object.values(ws.wild.pets)) { // a pet animal trots after you a while
        if (pet.who !== player.id || pet.until <= state.tick) continue;
        const dx = player.x - pet.x, dy = flip(ws, player.y) - pet.y, d = Math.hypot(dx, dy);
        pet.vx = d > 50 ? dx / d * 1.4 : 0;
        if (d > 50) { pet.x = Math.round((pet.x + pet.vx) * 10) / 10; pet.y = Math.round((pet.y + dy / d * 1.4) * 10) / 10; }
      }
    },
  };
}