// LETHE (Lethe.java): velvet red, white bones, and things that do not stay put. Whatever nobody is watching is
// something else when you look again; only candlelight holds it still. Light 3 candles, bring 3 names to the
// shrine, remember your own. The crew share all of it. No drawing, no input.
//
// The state goes to guests many times a second, so only what has changed is kept: how often each stretch of
// ground and each cell of things has been forgotten. Everything else follows from those numbers.

import { hash, noise } from './smallplanet.js';
import { nextRandom } from './rng.js';
import { mod } from './mathutil.js';
import { inVillage } from './villages.js';

export const MW = 24000, MH = 18000, CELL = 170, CHUNK = 200, WARP = 120;
export const PAD = { x: 12000, y: 9600, down: 10100 };
export const CANDLE = [{ x: 8600, y: 7400 }, { x: 15800, y: 7800 }, { x: 12200, y: 13400 }];
export const SHRINE = { x: 12000, y: 6400 };
export const HOLD_FOR = 1800, CANDLE_TICKS = 90, SELF_TICKS = 240;
export const NAMES = ['ODA', 'FENWICK', 'MARIS'];
export const CLEAR = 150, DARK = 240, GLOW_CLEAR = 260, GLOW_DARK = 340;
const KEEP = 400; // how many forgettings are remembered

export const TERRAIN = ['RED VELVET', 'THE BONE FIELDS', 'SPILT INK', "A GRANDMOTHER'S RUG", 'FLOORBOARDS', 'UNSENT LETTERS', 'KITCHEN TILES', 'ASHES', 'PRESSED PETALS', 'STILL WATER'];
export const PLACE = ['A KITCHEN YOU ALMOST KNOW', "SOMEBODY'S BEDROOM", 'AN EMPTY CLASSROOM', 'A GARDEN WITH ONE SWING', 'A WAITING ROOM', 'THE FRONT HALL'];
const MEMORY = [
  'Somebody counted the stairs with you, every night, all the way up.',
  'The kitchen radio only worked if you held the aerial.',
  'You were afraid of the swing, and then you were not, and then it was too small.',
  'Her handwriting leaned to the right, as if it were in a hurry.',
  'There was a blue cup that nobody else was allowed to use.',
  'You learned your own name by writing it on a fogged window.',
  'The clock in the hall ran seven minutes fast, on purpose.',
  'Someone saved you the corner piece. Every time.',
  'You promised to write. You wrote the first line eleven times.',
  'The house smelled of oranges in winter.',
  'A voice from another room asking whether you had eaten.',
  'You did say goodbye. You forgot that you had.'];

const count = list => list.filter(Boolean).length;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

export const byCandle = (ws, x, y) => CANDLE.some((c, i) => ws.candle[i] && Math.hypot(x - c.x, y - c.y) < 420);
const rooted = (x, y) => Math.hypot(x - PAD.x, y - PAD.y) < 340 || Math.hypot(x - SHRINE.x, y - SHRINE.y) < 340 || inVillage('Lethe', x, y);
const steady = (ws, x, y) => rooted(x, y) || byCandle(ws, x, y);
const key = (i, j) => `${i},${j}`;
export const middle = (i, j) => ({ x: (i + 0.5) * CHUNK, y: (j + 0.5) * CHUNK });

// ---- the ground that forgets ----

function firstType(i, j) {
  const m = middle(i, j);
  if (rooted(m.x, m.y)) return 0;
  const n = noise(i * 0.3, j * 0.3, 503);
  if (n > 0.66) return 1;
  if (n < 0.26) return 2;
  if (noise(i * 0.4, j * 0.4, 504) > 0.68) return 3;
  return noise(i * 0.47, j * 0.47, 505) > 0.66 ? 4 + Math.floor(hash(Math.floor(i / 5), Math.floor(j / 5), 506) * 6) : 0;
}
export const chunkType = (ws, i, j) => ws.ground[key(i, j)]?.[0] ?? firstType(i, j);
const epoch = (ws, i, j) => ws.ground[key(i, j)]?.[1] ?? 0;

/** Which stretch (x, y) is in: the stretches have wandering edges, not square ones. */
export function stretch(x, y) {
  const wx = x + (noise(x / 230, y / 230, 501) - 0.5) * WARP, wy = y + (noise(x / 230, y / 230, 502) - 0.5) * WARP;
  return [Math.floor(wx / CHUNK), Math.floor(wy / CHUNK)];
}

/** The half-remembered room on a stretch (0 to 5), or -1. */
export function placeOn(ws, i, j) {
  const m = middle(i, j), e = epoch(ws, i, j);
  if (rooted(m.x, m.y) || hash(i * 3 + e * 101, j * 5 - e * 37, 601) >= 0.03) return -1;
  return Math.floor(hash(i + e * 53, j + e * 29, 602) * PLACE.length);
}

/** Is a scrap of memory lying on a stretch? */
export function scrapOn(ws, i, j) {
  const m = middle(i, j), e = epoch(ws, i, j);
  return !rooted(m.x, m.y) && placeOn(ws, i, j) < 0 && count(ws.memory) < MEMORY.length
    && ws.taken[key(i, j)] !== e && hash(i * 7 + e * 71, j * 11 + e * 13, 603) < 0.06;
}

/** Where the thing in this cell stands, or null if the cell is bare. */
export function thingAt(ws, i, j) {
  const ag = (ws.aged[key(i, j)] ?? 0) * 7919;
  if (hash(i * 7 + ag, j * 13 - ag, 21) > 0.62) return null;
  return { x: (i + 0.2 + 0.6 * hash(i, j + ag * 31, 22)) * CELL, y: (j + 0.25 + 0.6 * hash(i + ag * 17, j, 23)) * CELL, ag };
}

function remember(table, k, value) {
  delete table[k]; // so the newest are last
  table[k] = value;
  const keys = Object.keys(table);
  if (keys.length > KEEP) delete table[keys[0]];
}

const gap = (x0, y0, x1, y1, p) => Math.hypot(Math.max(0, x0 - p.x, p.x - x1), Math.max(0, y0 - p.y, p.y - y1));

/** Can anyone see any of this box: on their screen, and not wholly in the fog? */
function shows(ws, out, x0, y0, x1, y1) {
  return out.some(p => x1 > p.x - 480 && x0 < p.x + 480 && y1 > p.y - 320 && y0 < p.y + 320
    && (gap(x0, y0, x1, y1, p) < DARK + 20 || CANDLE.some((c, i) => ws.candle[i] && gap(x0, y0, x1, y1, c) < GLOW_DARK + 20)));
}

// what was in sight last time, on the machine that runs the game
const watched = new WeakMap();

function look(state, ws, out) {
  const chunks = new Set(), cells = new Set();
  for (const p of out) {
    // the ground each can see
    for (let y = p.y - 330; y < p.y + 350; y += 24) {
      for (let x = p.x - 490; x < p.x + 510; x += 24) {
        if (shows(ws, [p], x - 12, y - 12, x + 12, y + 12)) chunks.add(key(...stretch(x, y)));
      }
    }
    for (let j = Math.floor((p.y - 340) / CELL); j <= Math.floor((p.y + 420) / CELL); j++) {
      for (let i = Math.floor((p.x - 540) / CELL); i <= Math.floor((p.x + 540) / CELL); i++) {
        if (shows(ws, [p], i * CELL - 45, j * CELL - 80, (i + 1) * CELL + 45, (j + 1) * CELL)) cells.add(key(i, j));
        const t = thingAt(ws, i, j); // and the ground under any thing in sight
        if (t && shows(ws, [p], t.x - 45, t.y - 80, t.x + 45, t.y + 4)) chunks.add(key(...stretch(t.x, t.y)));
      }
    }
    for (let j = Math.floor((p.y - 770) / CHUNK); j <= Math.floor((p.y + 770) / CHUNK); j++) {
      for (let i = Math.floor((p.x - 930) / CHUNK); i <= Math.floor((p.x + 930) / CHUNK); i++) {
        const m = middle(i, j);
        if (placeOn(ws, i, j) >= 0 && shows(ws, out, m.x - 240, m.y - 220, m.x + 240, m.y + 150)
          || scrapOn(ws, i, j) && shows(ws, out, m.x - 60, m.y - 60, m.x + 60, m.y + 60)) chunks.add(key(i, j));
      }
    }
  }
  const was = watched.get(ws);
  watched.set(ws, { chunks, cells });
  if (!was) return;
  for (const k of was.cells) {
    if (cells.has(k)) continue;
    const [i, j] = k.split(',').map(Number);
    if (!byCandle(ws, (i + 0.5) * CELL, (j + 0.5) * CELL)) remember(ws.aged, k, (ws.aged[k] ?? 0) + 1);
  }
  for (const k of was.chunks) {
    if (chunks.has(k)) continue;
    const [i, j] = k.split(',').map(Number);
    const m = middle(i, j);
    if (!steady(ws, m.x, m.y)) forget(state, ws, i, j);
  }
}

/** Forgotten: the stretch comes back as something else, often like one of its neighbours. */
function forget(state, ws, i, j) {
  const was = chunkType(ws, i, j);
  let now = was;
  if (nextRandom(state) < 0.45) {
    const side = Math.floor(nextRandom(state) * 4);
    now = chunkType(ws, i + (side === 0 ? 1 : side === 1 ? -1 : 0), j + (side === 2 ? 1 : side === 3 ? -1 : 0));
  }
  while (now === was) now = Math.floor(nextRandom(state) * TERRAIN.length);
  remember(ws.ground, key(i, j), [now, epoch(ws, i, j) + 1]);
}

function moveBone(state, ws, out) {
  for (let tries = 0; tries < 20; tries++) {
    const a = nextRandom(state) * Math.PI * 2, d = 900 + Math.floor(nextRandom(state) * 900);
    ws.bone = { x: SHRINE.x + Math.cos(a) * d, y: SHRINE.y + Math.sin(a) * d * 0.8, seen: false };
    if (!out.some(p => Math.abs(p.x - ws.bone.x) < 560 && Math.abs(p.y - ws.bone.y) < 400)) return;
  }
}

const next = ws => ws.name.indexOf(false);
const boneOut = ws => count(ws.candle) >= 3 && ws.carry < 0 && next(ws) >= 0;

function takeName(ws, player) {
  const n = next(ws);
  Object.assign(ws, { carry: n, carryT: HOLD_FOR, carrier: player.id });
  say(player, `A NAME: ${NAMES[n]}. HOLD ON TO IT.`);
}

function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => { const d = dist(player, thing); if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y }); };
  CANDLE.forEach((c, i) => { if (!ws.candle[i]) add(c, 110, { candle: i }); });
  if (boneOut(ws)) add(ws.bone, 110, { bone: true });
  if (ws.carry >= 0 && ws.carrier === player.id && count(ws.candle) >= 3) add(SHRINE, 140, { shrine: true });
  if (next(ws) < 0 && !ws.self) add(SHRINE, 150, { self: true });
  return list.sort((a, b) => a.d - b.d);
}

export const lethe = {
  name: 'Lethe',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create(state) {
    const ws = {
      candle: [false, false, false], held: [0, 0, 0], name: [false, false, false], memory: MEMORY.map(() => false),
      self: false, selfT: 0, carry: -1, carryT: 0, carrier: 0, bone: null, ground: {}, aged: {}, taken: {},
    };
    moveBone(state, ws, []);
    return ws;
  },
  solid: (ws, x, y) => x < 40 || y < 40 || x > MW - 40 || y > MH - 40 || Math.abs(x - SHRINE.x) < 80 && y > SHRINE.y - 40 && y < SHRINE.y,

  arrive(state, ws, player) {
    tell(player, 'LETHE: you step out onto red velvet. There was something you meant to do.', 'The fog takes whatever you are not looking at, even the ground, unless a candle is watching. Light the candles.');
  },

  /** Walking the new ground: its name, the rooms you almost know, and the scraps lying about. */
  walked(state, ws, player) {
    const me = player.lethe ??= { stood: -1, standing: 0, said: -1, visited: '' };
    const [si, sj] = stretch(player.x, player.y);
    const here = chunkType(ws, si, sj);
    if (here !== me.stood) Object.assign(me, { stood: here, standing: 0 });
    else if (++me.standing === 40 && here !== me.said) { me.said = here; say(player, TERRAIN[here]); }

    for (let j = sj - 1; j <= sj + 1; j++) {
      for (let i = si - 1; i <= si + 1; i++) {
        const d = dist(player, middle(i, j)), room = placeOn(ws, i, j);
        if (room >= 0 && d < 220 && me.visited !== key(i, j)) { me.visited = key(i, j); say(player, PLACE[room]); }
        if (d >= 55 || !scrapOn(ws, i, j)) continue;
        ws.taken[key(i, j)] = epoch(ws, i, j);
        const m = ws.memory.indexOf(false);
        ws.memory[m] = true;
        say(player, `A MEMORY (${count(ws.memory)}/${MEMORY.length})`);
        tell(player, MEMORY[m], count(ws.memory) === MEMORY.length ? 'That was the last of them. It was your life, more or less.' : 'It was lying on ground that had only just arrived.');
      }
    }
  },

  tick(state, ws, out) {
    if (state.tick % 4 === 0) look(state, ws, out);

    CANDLE.forEach((c, i) => {
      if (ws.candle[i]) return;
      const who = out.find(p => p.keys.e && inReach(ws, p)[0]?.candle === i);
      if (!who) { ws.held[i] = 0; return; }
      if (++ws.held[i] < CANDLE_TICKS) return;
      ws.candle[i] = true;
      ws.held[i] = 0;
      say(who, 'THE CANDLE REMEMBERS THIS PLACE');
    });

    if (ws.carry >= 0) { // a name is only held for so long, unless a candle is watching
      const carrier = out.find(p => p.id === ws.carrier);
      if (carrier && byCandle(ws, carrier.x, carrier.y)) ws.carryT = HOLD_FOR;
      else ws.carryT -= ws.folk?.owned.wick && state.tick % 2 ? 0 : 1; // a long wick: half as fast
      if (ws.carryT <= 0) {
        if (carrier) say(carrier, 'THE NAME IS GONE...');
        ws.carry = -1;
        moveBone(state, ws, out);
      }
    } else if (boneOut(ws)) {
      const seen = out.some(p => Math.abs(p.x - ws.bone.x) < 480 && Math.abs(p.y - ws.bone.y) < 320);
      if (seen) ws.bone.seen = true;
      else if (ws.bone.seen && !byCandle(ws, ws.bone.x, ws.bone.y)) moveBone(state, ws, out);
      const who = out.find(p => dist(p, ws.bone) < 60);
      if (who) takeName(ws, who);
    }

    if (next(ws) < 0 && !ws.self) { // holding still at the shrine, thinking
      const who = out.find(p => p.keys.e && dist(p, SHRINE) < 150);
      if (who) {
        if (++ws.selfT === 1) say(who, 'HOLD STILL AND THINK...');
      } else ws.selfT = Math.max(0, ws.selfT - 2);
      if (ws.selfT > SELF_TICKS) {
        ws.self = true;
        ws.selfT = 0;
        say(who, 'YOU REMEMBER WHO YOU ARE');
        tell(who, 'There it is. Your own name, exactly where you left it.', 'You write it down twice.');
      }
    }
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    const t = inReach(ws, player)[0];
    if (t?.bone) takeName(ws, player);
    else if (t?.shrine) {
      ws.name[ws.carry] = true;
      say(player, `${NAMES[ws.carry]} IS REMEMBERED`);
      ws.carry = -1;
      if (next(ws) >= 0) moveBone(state, ws, []);
    }
  },

  /** The notepad. Away from candlelight the words will not stay put either (`viewer` is who is reading). */
  objectives(ws, viewer, clock = 0) {
    const candles = count(ws.candle), names = count(ws.name), found = count(ws.memory);
    const goals = [
      [candles >= 3 ? 'CANDLES: LIT' : `LIGHT THE CANDLES (HOLD E) (${candles}/3)`, candles >= 3],
      [names >= 3 ? 'NAMES: REMEMBERED' : `BRING 3 NAMES TO THE SHRINE (${names}/3)`, names >= 3],
      [ws.self ? 'YOUR NAME: REMEMBERED' : 'REMEMBER YOUR OWN NAME (HOLD E AT THE SHRINE)', ws.self],
      [`MEMORIES FOUND (${found}/${MEMORY.length})`, found === MEMORY.length, true],
    ];
    if (!viewer || byCandle(ws, viewer.x, viewer.y)) return goals;
    const turn = Math.floor(clock / 260);
    return goals.map((g, i) => (i === 3 || g[1] || mod(turn + i, 3) !== 0 ? g
      : [[...g[0]].map((c, k) => (c !== ' ' && (k * 7 + turn) % 3 !== 0 ? '?' : c)).join(''), false]));
  },
  music: () => 'lethe',
};
