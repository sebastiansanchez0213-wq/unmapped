// SWARM (web only): a planet made of black microbots, and all of it alive. The ground is a carpet of them, and over it
// they keep gathering into towers, walls, arches and walking things, then letting go and gathering somewhere else. The
// shapes are worked out from the seed and the clock, so they are the same for everyone but never stand still.
// A moat of loose swarm rings the core island; the nodes (hold E) call the swarm into a bridge across it. Take a clump
// of the core: it is yours to keep, and on any planet G spreads it under your feet (see swarmtool.js).
// No drawing, no input; the state is plain data.

import { hash, spot } from './smallplanet.js';
import { nextRandom } from './rng.js';
import { gain } from './bag.js';
import { ITEMS } from './items.js';

export const MW = 14000, MH = 10000;
export const PAD = { x: 3000, y: 7200, down: 7700 };
export const CORE = { x: 10200, y: 3200 };
export const R_IN = 420, R_OUT = 620; // the moat is the ring between these
export const BRIDGE_LEN = R_OUT - R_IN + 40, BRIDGE_HALF = 55;
export const BRIDGE_TICKS = 1500, GROW_TICKS = 80, MELT_TICKS = 90, HOLD_TICKS = 90, CALL_TICKS = 900;
export const NEED = 3; // forms to call
const REACH = 90, CORE_REACH = 150;

ITEMS.microbot_clump = ['Planet Clump', 'A clump of the black swarm, kept like a little planet of its own. It never keeps still, and it listens. On any planet, press G: it spreads under your feet for a few seconds, so mud, sinking sand, sparks and bites cannot hold you, and it carries you a little faster.'];

// the four bridges, east / south / west / north of the core: [dx, dy] along the way out from the core
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const point = (way, r) => ({ x: CORE.x + WAYS[way][0] * r, y: CORE.y + WAYS[way][1] * r });

/** Twelve nodes: a bank end (even) and an island end (odd) for each of the four bridges, then four out in the wild. */
export const NODES = [
  ...WAYS.flatMap((w, k) => [{ ...point(k, R_OUT + 90), bridge: k, from: 0 }, { ...point(k, R_IN - 90), bridge: k, from: 1 }]),
  { x: 4800, y: 5600, shape: 'tower' }, { x: 7400, y: 4600, shape: 'arch' }, { x: 8200, y: 7600, shape: 'wall' }, { x: 5200, y: 2400, shape: 'beast' },
].map((n, i) => ({ ...n, i }));
export const SHAPES = ['tower', 'arch', 'wall', 'beast', 'ramp', 'spire'];

// ---- the shapes that come and go over the carpet ----

const CELL = 640, PERIOD = 1100; // a cell gathers a new shape this often (ticks)
const quiet = (x, y) => {
  if (Math.hypot(x - PAD.x, y - PAD.y) < 340 || Math.hypot(x - CORE.x, y - CORE.y) < R_OUT + 160) return true;
  return NODES.some(n => Math.hypot(x - n.x, y - n.y) < 190);
};

/** The shape standing in a cell now, or null: { x, y, kind, grow (0 to 1), h, ang }. */
const homes = new Map(); // where each cell's shape stands never changes: worked out once per seed
const nowCache = { t: -1, seed: -1, map: new Map() }; // and what stands there is worked out once per tick
export function formation(ws, i, j) {
  if (nowCache.t !== ws.t || nowCache.seed !== ws.seed) Object.assign(nowCache, { t: ws.t, seed: ws.seed, map: new Map() });
  const at = i * 100003 + j;
  let f = nowCache.map.get(at);
  if (f === undefined) nowCache.map.set(at, f = shapeAt(ws, i, j));
  return f;
}
function shapeAt(ws, i, j) {
  const key = `${ws.seed},${i},${j}`;
  let s = homes.get(key);
  if (s === undefined) {
    if (homes.size > 60000) homes.clear();
    s = spot(CELL, ws.seed, 0.6, i, j);
    homes.set(key, s && !quiet(s[0], s[1]) ? s : null);
    s = homes.get(key);
  }
  if (!s) return null;
  const phase = ws.t / PERIOD + s[2] * 9, n = Math.floor(phase), f = phase - n;
  const kind = Math.floor(hash(n, i * 977 + j, ws.seed + 5) * SHAPES.length);
  const grow = Math.min(1, f / 0.12, (1 - f) / 0.12);
  const ang = hash(n, j * 131 + i, ws.seed + 9) * Math.PI;
  return { x: s[0], y: s[1], kind, grow, h: s[2], ang, n };
}

/** Where a walking shape is, at this time. */
const roam = (f, t) => ({ x: f.x + Math.sin(t / 95 + f.h * 9) * 130, y: f.y + Math.cos(t / 120 + f.h * 7) * 100 });

/** Does this shape stand in the way at (x, y)? Arches and ramps can be walked through, a spire is thin. */
function blocks(f, t, x, y) {
  if (f.grow < 0.55) return false;
  const kind = SHAPES[f.kind];
  if (kind === 'tower') return Math.hypot(x - f.x, y - f.y) < 44;
  if (kind === 'spire') return Math.hypot(x - f.x, y - f.y) < 18;
  if (kind === 'wall') {
    const dx = x - f.x, dy = y - f.y, c = Math.cos(f.ang), s = Math.sin(f.ang);
    return Math.abs(dx * c + dy * s) < 80 && Math.abs(-dx * s + dy * c) < 14;
  }
  if (kind === 'arch') return [-64, 64].some(o => Math.hypot(x - (f.x + Math.cos(f.ang) * o), y - (f.y + Math.sin(f.ang) * o)) < 17);
  if (kind === 'beast') { const b = roam(f, t); return Math.hypot(x - b.x, (y - b.y) * 1.4) < 30; }
  return false;
}

// ---- the moat and its bridges ----

const radius = (x, y) => Math.hypot(x - CORE.x, y - CORE.y);

/** How much of bridge k is standing, 0 to 1, counted from the end it was called from. */
export function extent(ws, k) {
  const b = ws.bridge[k];
  if (!b || ws.t >= b.until) return 0;
  return Math.max(0, Math.min(1, (ws.t - b.at) / GROW_TICKS, (b.until - ws.t) / MELT_TICKS));
}

/** Is (x, y) a piece of bridge that is standing? */
export function onBridge(ws, x, y) {
  for (let k = 0; k < 4; k++) {
    const e = extent(ws, k);
    if (e <= 0) continue;
    const [wx, wy] = WAYS[k], along = (x - CORE.x) * wx + (y - CORE.y) * wy, across = Math.abs((x - CORE.x) * wy - (y - CORE.y) * wx);
    if (across > BRIDGE_HALF) continue;
    const u = ws.bridge[k].from === 0 ? R_OUT + 20 - along : along - (R_IN - 20); // how far from the end it grew from
    if (u >= -4 && u <= e * BRIDGE_LEN) return true;
  }
  return false;
}

export const inMoat = (x, y) => { const r = radius(x, y); return r > R_IN && r < R_OUT; };

export function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (radius(x, y) < 44) return true; // the core itself
  if (inMoat(x, y) && !onBridge(ws, x, y)) return true;
  const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
  for (let j = cj - 1; j <= cj + 1; j++) {
    for (let i = ci - 1; i <= ci + 1; i++) {
      const f = formation(ws, i, j);
      if (f && blocks(f, ws.t, x, y)) return true;
    }
  }
  return false;
}

/** The nearest free place to (x, y), looking outward in rings. */
function freeNear(ws, x, y) {
  for (let r = 14; r <= 420; r += 14) {
    for (let a = 0; a < 16; a++) {
      const px = x + Math.cos(a / 16 * Math.PI * 2) * r, py = y + Math.sin(a / 16 * Math.PI * 2) * r;
      if (!solid(ws, px, py)) return { x: px, y: py };
    }
  }
  return { x: PAD.x + 60, y: PAD.y + 24 };
}

// ---- what the player can do ----

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const count = list => list.filter(Boolean).length;

/** Everything E could do from here, nearest first. */
function inReach(ws, player) {
  const list = [];
  for (const n of NODES) { const d = dist(player, n); if (d <= REACH) list.push({ node: n.i, d, x: n.x, y: n.y }); }
  const d = dist(player, CORE);
  if (d <= CORE_REACH) list.push({ core: true, d, x: CORE.x, y: CORE.y });
  return list.sort((a, b) => a.d - b.d);
}

const have = (state, id) => { const p = state.primer; return !!p && (p.bag.includes(id) || p.cargo.includes(id) || p.drops.some(d => d.type === id)); };

/** Call the swarm at node i. Returns what to tell the player. */
function call(ws, node, player) {
  const first = !ws.called[node.i];
  ws.called[node.i] = true;
  if (node.bridge !== undefined) {
    const k = node.bridge, up = extent(ws, k) > 0 && ws.t < ws.bridge[k].until;
    ws.bridge[k] = { at: up ? ws.bridge[k].at : ws.t, until: ws.t + BRIDGE_TICKS, from: up ? ws.bridge[k].from : node.from };
    return first ? 'THE SWARM POURS INTO A BRIDGE' : 'THE BRIDGE HOLDS A WHILE LONGER';
  }
  ws.calls[node.i] = ws.t;
  return `THE SWARM RISES AS A ${node.shape.toUpperCase()}`;
}

export const swarm = {
  name: 'Swarm',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create(state) {
    return { seed: 1 + Math.floor(nextRandom(state) * 60000), t: 0, bridge: [null, null, null, null], called: NODES.map(() => false), calls: NODES.map(() => -99999), held: NODES.map(() => 0),
      crossed: false, clumped: false, taken: 0 };
  },
  solid,

  arrive(state, ws, player) {
    tell(player, 'SWARM: the ground is black and it is moving. Every grain of it is a tiny machine, and they gather into towers, walls and arches, then let go.',
      'A ring of loose swarm lies to the north-east round the core. Nodes glow beside it: hold E at one, and the swarm will pour into a bridge.');
  },

  /** Once a tick for one player outside: if the swarm closed over you, it lets you out. */
  walked(state, ws, player) {
    if (!player.hover?.on && solid(ws, player.x, player.y)) {
      Object.assign(player, freeNear(ws, player.x, player.y));
      say(player, 'THE SWARM SHIFTED UNDER YOU');
    }
    if (!ws.crossed && radius(player.x, player.y) < R_IN - 30) ws.crossed = true;
  },

  /** Once a tick for the whole planet: the clock, and nodes being held. */
  tick(state, ws, out) {
    ws.t++;
    for (const n of NODES) {
      const holder = out.find(p => p.keys.e && inReach(ws, p)[0]?.node === n.i);
      if (!holder) { ws.held[n.i] = 0; continue; }
      if (++ws.held[n.i] < HOLD_TICKS) continue;
      ws.held[n.i] = 0;
      say(holder, call(ws, n, holder));
    }
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    const t = inReach(ws, player)[0];
    if (!t || t.node !== undefined) return; // nodes are held, not pressed
    if (ws.clumped && have(state, 'microbot_clump')) {
      tell(player, 'The core hums. Your clump is the size of a fist now, and it will not stay still.', 'Press G with it on any planet.');
      return;
    }
    if (!ws.crossed) return;
    ws.clumped = true;
    ws.taken++;
    gain(state, player, 'microbot_clump');
    say(player, 'YOU TAKE A CLUMP OF THE SWARM');
    tell(player, 'A fistful of the core comes away and stays together, a small black planet that ticks in your hand.', 'It will not keep still. Press G on any planet to spread it under your feet.');
  },

  objectives(ws) {
    const n = count(ws.called);
    return [
      [n >= NEED ? 'THE SWARM LISTENS' : `CALL THE SWARM FROM ${NEED} NODES (HOLD E) (${n}/${NEED})`, n >= NEED || ws.clumped],
      [ws.crossed ? 'THE MOAT: CROSSED' : 'CROSS THE MOAT TO THE CORE (NORTH-EAST)', ws.crossed],
      [ws.clumped ? 'A CLUMP: TAKEN' : 'TAKE A CLUMP OF THE SWARM AT THE CORE (E)', ws.clumped],
      [`EXTRA: CALL ALL ${NODES.length} NODES (${n}/${NODES.length})`, n >= NODES.length, true],
    ];
  },

  /** Songs: the hum of the carpet, a lighter one out on the shifting ground, and one at the core. */
  music: (ws, player) => (radius(player.x, player.y) < R_OUT + 300 ? 'circuitra_swarmcore' : player.x > MW / 2 ? 'circuitra_swarmfield' : 'circuitra_swarm'),
};
