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
const REACH = 90, CORE_REACH = 170;
// the current: the whole planet flows toward what the story needs next, and your own steps barely count against it
export const CURRENT = 3.4, CURRENT_STOP = 70, SLOW = 0.4, GRIP = 0.12;
export const FREE_TICKS = 150, SHOVE_REST = 600, SHOVE_RANGE = 260, BAIT_TICKS = 700, BAIT_RANGE = 520;
const baited = new WeakSet(); // drops that have already drawn the swarm to them (this session only)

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
  for (const w of ws.walls ?? []) if (wallBlocks(ws, w, x, y)) return true;
  const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
  for (let j = cj - 1; j <= cj + 1; j++) {
    for (let i = ci - 1; i <= ci + 1; i++) {
      const f = formation(ws, i, j);
      if (f && blocks(f, ws.t, x, y)) return true;
    }
  }
  return false;
}

// ---- the swarm's own will ----
// It has moods that come and go (calm, helpful, hostile, playful) and acts on them: hostile, it throws short walls up
// in front of you; playful, it sweeps you along a stream of bots; helpful, it carries you toward what you need and
// builds the bridge when you come to the moat. Walls are short and temporary and never go up near a node, the core,
// the rocket or the moat, and every fifth mood is a helpful one, so there is always a way through.

export const MOODS = ['calm', 'helpful', 'hostile', 'playful'];
export const MOOD_TICKS = 1500, WALL_TICKS = 600, WALL_HALF = 70, STREAM_TICKS = 300, STREAM_LEN = 520, STREAM_HALF = 45, STREAM_PUSH = 1.8;
export const MOOD_WORD = { calm: 'CALM', helpful: 'HELPFUL', hostile: 'HOSTILE', playful: 'PLAYFUL' };

/** What it feels like at this tick (the same for everyone, from the seed). */
export function moodAt(ws, t = ws.t) {
  const n = Math.floor(t / MOOD_TICKS);
  const k = n === 0 ? 0 : n % 5 === 4 ? 1 : Math.floor(hash(n, 7, ws.seed + 31) * 4);
  return { n, kind: MOODS[k] };
}

const wallBlocks = (ws, w, x, y) => {
  const grow = Math.min((ws.t - w.at) / 40, (w.until - ws.t) / 40);
  if (grow < 0.5) return false;
  const dx = x - w.x, dy = y - w.y, c = Math.cos(w.ang), s = Math.sin(w.ang);
  return Math.abs(dx * c + dy * s) < WALL_HALF && Math.abs(-dx * s + dy * c) < 14;
};

/** Ground the swarm keeps out of: round the nodes, the rocket and the core and its moat. */
const sacred = (x, y) => Math.hypot(x - PAD.x, y - PAD.y) < 520 || radius(x, y) < R_OUT + 300 || NODES.some(n => Math.hypot(x - n.x, y - n.y) < 330);

/** Where the current runs to right now, the same for everyone: the next wild node, the south bank (then the island once its bridge stands), the core, then the rocket once every node is called. Null while the story is done and you are free to roam and call the rest. */
export function flowGoal(ws) {
  if (count(ws.called) < NEED) {
    const wild = NODES.find(n => n.bridge === undefined && !ws.called[n.i]);
    if (wild) return wild;
  }
  if (!ws.crossed) return extent(ws, 1) > 0 ? NODES[3] : NODES[2];
  if (!ws.clumped) return CORE;
  return count(ws.called) >= NODES.length ? PAD : null;
}

/** Which band of the planet a point is in: 0 the island, 1 the moat, 2 the outside. The current never carries anyone across the moat. */
const band = (x, y) => { const r = radius(x, y); return r < R_IN ? 0 : r > R_OUT ? 2 : 1; };

/** A drop that has drawn the swarm to it, if one is near enough to pull you. */
const nearestBait = (ws, player) => {
  let best = null, bd = BAIT_RANGE;
  for (const b of ws.bait ?? []) { const d = dist(player, b); if (d < bd) { bd = d; best = b; } }
  return best;
};

/** Stuck against something for a while: the current carries you round it, to the nearest free spot on your side of the moat. */
function sidestep(ws, player, goal) {
  const side = band(player.x, player.y), fx = goal.x - player.x, fy = goal.y - player.y, d = Math.hypot(fx, fy) || 1;
  for (let r = 40; r <= 260; r += 20) {
    for (const s of [1, -1]) {
      const x = player.x - fy / d * r * s + fx / d * r * 0.5, y = player.y + fx / d * r * s + fy / d * r * 0.5;
      if (!solid(ws, x, y) && band(x, y) === side) { Object.assign(player, { x, y }); say(player, 'THE SWARM CARRIES YOU ROUND IT'); return; }
    }
  }
}

/** The current on one player, once a tick: it carries them toward the goal unless they are pushing back, and they fight it only a little. */
function ride(ws, player) {
  if (player.shoveRest > 0) player.shoveRest--;
  if (player.hover?.on) return;
  if (player.freed > 0) { player.freed--; return; } // you pushed it back: free to walk for a little while
  const goal = nearestBait(ws, player) ?? flowGoal(ws);
  if (!goal) return; // roaming: the story is done
  const d = dist(player, goal);
  if (d <= CURRENT_STOP) { player.stuck = 0; return; } // at the place, where you can press E
  const strength = CURRENT * (ws.mood?.kind === 'hostile' ? 1.35 : 1), k = strength / d;
  const x0 = player.x, y0 = player.y;
  if (!solid(ws, player.x + (goal.x - player.x) * k, player.y)) player.x += (goal.x - player.x) * k;
  if (!solid(ws, player.x, player.y + (goal.y - player.y) * k)) player.y += (goal.y - player.y) * k;
  if (Math.hypot(player.x - x0, player.y - y0) < 0.2) {
    player.stuck = (player.stuck ?? 0) + 1;
    if (player.stuck > 90) { player.stuck = 0; sidestep(ws, player, goal); }
  } else player.stuck = 0;
}

/** E on open ground: the swarm parts round you for a moment, and you can walk where you like. */
function shove(ws, player) {
  if (player.shoveRest > 0) return say(player, 'THE SWARM IS STILL SETTLING FROM YOUR LAST PUSH.');
  player.shoveRest = SHOVE_REST;
  player.freed = FREE_TICKS;
  (ws.shoves ??= []).push({ x: player.x, y: player.y, at: ws.t, until: ws.t + FREE_TICKS });
  say(player, 'YOU PUSH THE SWARM BACK. IT PARTS AROUND YOU.');
}

const FACE = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function act(ws, player, kind) {
  const [fx, fy] = FACE[player.face] ?? [0, 1];
  if (kind === 'hostile') {
    const x = player.x + fx * 170, y = player.y + fy * 170;
    if (ws.walls.length < 3 && !sacred(x, y) && !sacred(player.x, player.y) && !solid(ws, x, y)) {
      ws.walls.push({ x, y, ang: Math.atan2(fx, -fy), at: ws.t, until: ws.t + WALL_TICKS });
      say(player, 'THE SWARM WALLS YOU OFF');
    }
  } else if (kind === 'playful') {
    if (sacred(player.x, player.y)) return;
    const a = hash(ws.t, Math.floor(player.x / 50), ws.seed + 3) * Math.PI * 2;
    ws.streams.push({ x: player.x - Math.cos(a) * 60, y: player.y - Math.sin(a) * 60, dx: Math.cos(a), dy: Math.sin(a), at: ws.t, until: ws.t + STREAM_TICKS, mood: 'playful' });
    say(player, 'THE SWARM SWEEPS YOU UP');
  } else if (kind === 'helpful') {
    const goal = flowGoal(ws) ?? CORE, d = dist(player, goal);
    if (count(ws.called) >= NEED && !ws.crossed && d < 420 && extent(ws, 1) <= 0) { // the moat: a bridge as you come to it
      ws.bridge[1] = { at: ws.t, until: ws.t + BRIDGE_TICKS, from: 0 };
      say(player, 'THE SWARM BUILDS YOU A BRIDGE');
    } else if (d > 300 && !sacred(player.x, player.y) && !ws.streams.some(s => s.mood === 'helpful' && ws.t < s.until)) {
      ws.streams.push({ x: player.x, y: player.y, dx: (goal.x - player.x) / d, dy: (goal.y - player.y) / d, at: ws.t, until: ws.t + STREAM_TICKS, mood: 'helpful' });
      say(player, 'THE SWARM CARRIES YOU ON');
    }
  }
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
    return { mood: { n: 0, kind: 'calm' }, walls: [], streams: [], seed: 1 + Math.floor(nextRandom(state) * 60000), t: 0, bridge: [null, null, null, null], called: NODES.map(() => false), calls: NODES.map(() => -99999), held: NODES.map(() => 0),
      crossed: false, clumped: false, taken: 0, bait: [], shoves: [] };
  },
  solid,

  /** Walking is slow here (the current does most of the moving); a shove lets you go where you like for a moment. */
  speed: (ws, player) => (player.freed > 0 || !flowGoal(ws) ? 1 : SLOW),
  heavy: (ws, player) => (player.freed > 0 || !flowGoal(ws) ? 0 : GRIP),

  arrive(state, ws, player) {
    tell(player, 'SWARM: the ground is black and it is moving. Every grain of it is a tiny machine, and they gather into towers, walls and arches, then let go.',
      'It flows, and it will carry you where the story goes: follow the streams of bots. You can barely steer against it.',
      'Hold E at a node to call the swarm. Press E on open ground to push it back for a moment. Drop an item to bait it.');
  },

  /** Once a tick for one player outside: if the swarm closed over you, it lets you out. */
  walked(state, ws, player) {
    if (!player.hover?.on && solid(ws, player.x, player.y)) {
      Object.assign(player, freeNear(ws, player.x, player.y));
      say(player, 'THE SWARM SHIFTED UNDER YOU');
    }
    if (!ws.crossed && radius(player.x, player.y) < R_IN - 30) ws.crossed = true;
    ride(ws, player);
    if (!player.hover?.on) { // a stream of bots carries you
      for (const s of ws.streams ?? []) {
        if (ws.t >= s.until) continue;
        const ax = player.x - s.x, ay = player.y - s.y, along = ax * s.dx + ay * s.dy, across = Math.abs(-ax * s.dy + ay * s.dx);
        if (along < 0 || along > STREAM_LEN || across > STREAM_HALF || radius(player.x, player.y) < R_OUT + 120) continue;
        const x = player.x + s.dx * STREAM_PUSH, y = player.y + s.dy * STREAM_PUSH;
        if (!solid(ws, x, y)) Object.assign(player, { x, y });
      }
    }
  },

  /** Once a tick for the whole planet: the clock, and nodes being held. */
  tick(state, ws, out) {
    ws.t++;
    ws.walls ??= []; ws.streams ??= []; ws.mood ??= { n: 0, kind: 'calm' };
    ws.walls = ws.walls.filter(w => ws.t < w.until);
    ws.streams = ws.streams.filter(s => ws.t < s.until);
    ws.shoves = (ws.shoves ?? []).filter(s => ws.t < s.until);
    // a drop on the ground draws the swarm to it, until someone takes it back up
    ws.bait ??= [];
    const drops = state.primer?.drops ?? [];
    ws.bait = ws.bait.filter(b => ws.t < b.until && drops.some(d => d.on === state.landed && d.x === b.x && d.y === b.y));
    for (const d of drops) {
      if (d.on !== state.landed || baited.has(d)) continue;
      baited.add(d);
      ws.bait.push({ x: d.x, y: d.y, at: ws.t, until: ws.t + BAIT_TICKS });
      for (const p of out) say(p, 'THE SWARM GATHERS ON YOUR DROP');
    }
    const m = moodAt(ws);
    if (m.n !== ws.mood.n) {
      ws.mood = m;
      for (const p of out) say(p, `THE SWARM TURNS ${MOOD_WORD[m.kind]}`);
    }
    if (ws.t % 240 === 120) for (const p of out) if (!p.hover?.on) act(ws, p, ws.mood.kind);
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
    if (!t) return shove(ws, player); // open ground: push it back
    if (t.node !== undefined) return; // nodes are held, not pressed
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
