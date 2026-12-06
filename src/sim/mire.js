// MIRE (Mire.java): a swamp of mud that pulls. Pull up 3 sunken lanterns (hold E while you sink), collect 5
// glowstones, power the lantern engine. The crew share the lanterns and stones; each sinks on their own.
// No drawing, no input; the state is plain data.

import { fbm, nearest } from './smallplanet.js';
import { nextRandom } from './rng.js';

export const MW = 24000, MH = 18000;
export const PAD = { x: 12000, y: 9000, down: 9500 }; // `down`: where the ship's edge goes when it lies to the north
export const LANTERN = [{ x: 9000, y: 7000 }, { x: 15400, y: 7400 }, { x: 10200, y: 12400 }, { x: 16000, y: 11800 }];
export const ENGINE = { x: 12000, y: 13800 };
const FIRM = [[PAD.x, PAD.y, 420], [ENGINE.x, ENGINE.y, 380]];
export const LANTERN_TICKS = 130;
export const SINK_MAX = 220;
// the game's third song here is an mp3, which the browser version does not carry yet
const MUSIC = ['vigil_lake', 'hollowhall', 'mellow_atmosphere', 'flesheng_shore'];

// ---- the land: 0 firm, 1 mud, 2 water ----

export function wet(x, y) {
  let h = fbm(x, y, 1300, 501);
  for (const [fx, fy, r] of FIRM) {
    const d = Math.hypot(x - fx, y - fy);
    if (d < r + 300) h += (1 - Math.max(0, d - r) / 300) * 0.4;
  }
  return h;
}
export function ground(x, y) {
  const h = wet(x, y);
  return h > 0.6 ? 0 : h < 0.42 ? 2 : 1;
}
const tree = (x, y) => {
  const t = nearest(300, 511, 0.55, x, y);
  return t && ground(t[0], t[1]) === 0 ? t : null;
};
const tussock = (x, y) => {
  const t = nearest(180, 521, 0.3, x, y);
  return !!t && ground(t[0], t[1]) === 1 && Math.hypot(x - t[0], (y - t[1]) * 1.5) < 46;
};
export const dry = (x, y) => Math.hypot(x - PAD.x, y - PAD.y) < 200 || ground(x, y) === 0 || tussock(x, y);

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (Math.hypot(x - ENGINE.x, (y - ENGINE.y + 50) * 1.5) < 70) return true;
  const t = tree(x, y);
  return !!t && Math.hypot(x - t[0], (y - t[1]) * 1.6) < 22 && Math.hypot(t[0] - PAD.x, t[1] - PAD.y) > 250;
}

const count = list => list.filter(Boolean).length;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function newShard(state, shard) {
  do { // never under the parked ship
    const a = nextRandom(state) * Math.PI * 2, d = 700 + Math.floor(nextRandom(state) * 2600);
    Object.assign(shard, { x: ENGINE.x + Math.cos(a) * d, y: ENGINE.y - 1200 + Math.sin(a) * d * 0.7 });
  } while (shard.y < PAD.y + 1800);
}

/** Everything E could use from here, nearest first. */
function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => { const d = dist(player, thing); if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y }); };
  LANTERN.forEach((l, i) => { if (!ws.lantern[i]) add(l, 110, { lantern: i }); });
  if (!ws.fed && ws.stones < 5) ws.shards.forEach((s, i) => add(s, 90, { shard: i }));
  if (!ws.fed) add(ENGINE, 170, { engine: true });
  return list.sort((a, b) => a.d - b.d);
}

export const mire = {
  name: 'Mire',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create(state) {
    const ws = { lantern: [false, false, false, false], held: [0, 0, 0, 0], stones: 0, fed: false, shards: [] };
    for (let i = 0; i < 9; i++) { ws.shards.push({ x: 0, y: 0 }); newShard(state, ws.shards[i]); }
    return ws;
  },
  solid,

  arrive(state, ws, player) {
    player.mire = { x: player.x, y: player.y, backX: PAD.x + 60, backY: PAD.y + 24, sink: 0 };
    tell(player, 'MIRE: a dark swamp, mud and black water to the horizon, and it pulls.', 'The empty lantern engine is south of the rocket. Find its lanterns and scattered glowstones.');
  },

  /** The mud and water, for one player outside, once a tick. */
  walked(state, ws, player) {
    const me = player.mire ??= { x: player.x, y: player.y, backX: PAD.x + 60, backY: PAD.y + 24, sink: 0 };
    let dx = player.x - me.x, dy = player.y - me.y, moved = Math.hypot(dx, dy);
    if (moved > 20) dx = dy = moved = 0;
    const safe = (player.hover?.on || player.untouched) || dry(player.x, player.y), g = ground(player.x, player.y);
    if (!safe && moved > 0) { // the mud drags; water slows
      const k = g === 2 ? 0.3 : 0.42, x = player.x - dx * k, y = player.y - dy * k;
      if (!solid(ws, x, y)) Object.assign(player, { x, y });
    }
    if (!safe && g === 1 && moved < 0.5) me.sink += 1;
    else me.sink = Math.max(0, me.sink - (safe ? 6 : 2.5));
    if (me.sink > SINK_MAX) {
      me.sink = 0;
      Object.assign(player, { x: me.backX, y: me.backY });
      say(player, 'SWALLOWED! YOU CLIMB OUT AT THE LAST FIRM GROUND');
    } else if (safe && Math.hypot(player.x - me.backX, player.y - me.backY) > 300) Object.assign(me, { backX: player.x, backY: player.y });
    Object.assign(me, { x: player.x, y: player.y });
  },

  /** Once a tick for the whole planet: the lanterns that are being pulled up. */
  tick(state, ws, out) {
    LANTERN.forEach((l, i) => {
      if (ws.lantern[i]) return;
      const puller = out.find(p => p.keys.e && inReach(ws, p)[0]?.lantern === i);
      if (!puller) { ws.held[i] = 0; return; }
      if (++ws.held[i] < LANTERN_TICKS) return;
      ws.held[i] = 0;
      ws.lantern[i] = true;
      say(puller, `A SUNKEN LANTERN (${count(ws.lantern)} HELD)`);
    });
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    const t = inReach(ws, player)[0];
    if (!t) return;
    if (t.shard !== undefined) {
      ws.stones++;
      say(player, `GLOWSTONE ${ws.stones} OF 5`);
      newShard(state, ws.shards[t.shard]);
    } else if (t.engine) {
      const held = count(ws.lantern);
      if (held < 3) tell(player, 'The lantern engine is dark. Three sunken lanterns are missing.', 'Recover three from the marked bog pools.');
      else if (ws.stones < 5) tell(player, 'The lantern engine needs five glowstones to prime its fuel chamber.', `You have ${ws.stones} of 5.`);
      else {
        ws.fed = true;
        say(player, 'LANTERN ENGINE: POWERED');
        tell(player, 'The engine catches with a deep, mechanical thrum.', 'Its lamps wake in sequence, reaching across the empty swamp.');
      }
    }
  },

  objectives(ws) {
    const held = count(ws.lantern), lanterns = held >= 3 || ws.fed, stones = ws.stones >= 5 || ws.fed;
    return [
      [lanterns ? 'LANTERNS: ENOUGH' : `PULL UP 3 SUNKEN LANTERNS (HOLD E) (${held}/3)`, lanterns],
      [stones ? 'GLOWSTONES: COLLECTED' : `COLLECT 5 GLOWSTONES (${ws.stones}/5)`, stones],
      [ws.fed ? 'LANTERN ENGINE: POWERED' : 'POWER THE LANTERN ENGINE (SOUTH)', ws.fed],
    ];
  },
  music: (ws, player) => MUSIC[(player.x >= MW / 2 ? 1 : 0) + (player.y >= MH / 2 ? 2 : 0)],
};
