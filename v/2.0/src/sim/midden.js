// MIDDEN (Midden.java): a planet of rubbish under a green fog. Restart 4 fans, dig out 4 power cores, feed the
// compactor. The crew share the fans and cores; each has their own stink and sinks on their own.
// No drawing, no input; the state is plain data.

import { fbm } from './smallplanet.js';
import { underPeak } from './peaks.js';
import { PLACES, inVillage } from './villages.js';

export const MW = 24000, MH = 18000;
export const PAD = { x: 12000, y: 9600, down: 11200 }; // `down`: where the ship's edge goes when it lies to the north
export const FAN = [[9400, 8200], [14800, 8000], [12600, 12200], [8000, 11600], [16400, 11400], [12000, 5400]].map(([x, y]) => ({ x, y }));
export const CORE = [[7000, 6600], [17200, 6200], [10200, 14200], [15600, 14000]].map(([x, y]) => ({ x, y }));
export const COMPACTOR = { x: 12000, y: 3800 };
const CLEAR = [[PAD.x, PAD.y, 600], [COMPACTOR.x, COMPACTOR.y, 500]];
export const FAN_TICKS = 100, CORE_TICKS = 60, SINK_MAX = 220;
// the dump's own four songs are mp3s, which the browser version does not carry yet: this stands in
const MUSIC = ['midden_flaking', 'midden_overcome', 'midden_lackluster', 'midden_shifting'];

// ---- the land: height of the rubbish; above a line it is a heap you cannot climb. The mountains are in peaks.js ----

export function height(x, y) {
  let h = fbm(x, y, 1500, 301);
  for (const v of [...PLACES.Midden.villages, ...PLACES.Midden.sights, ...PLACES.Midden.parts, PLACES.Midden.child]) {
    const d = Math.hypot(x - v.x, y - v.y);
    if (d < 800) h -= Math.min(1, (800 - d) / 400) * 0.4;
  }
  for (const [cx, cy, r] of CLEAR) {
    const d = Math.hypot(x - cx, y - cy);
    if (d < r + 400) h -= (1 - Math.max(0, d - r) / 400) * 0.4;
  }
  for (const f of FAN) {
    const d = Math.hypot(x - f.x, y - f.y);
    if (d < 500) h -= (1 - d / 500) * 0.35;
  }
  for (const c of CORE) {
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < 400) h -= (1 - d / 400) * 0.35;
  }
  return h;
}

export function soggy(x, y, h = height(x, y)) {
  if (h > 0.56) return false;
  for (const [cx, cy, r] of CLEAR) if (Math.hypot(x - cx, y - cy) < r + 240) return false;
  return fbm(x, y, 650, 319) > 0.68;
}

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  return height(x, y) > 0.6 || underPeak(x, y) || Math.abs(x - COMPACTOR.x) < 150 && y > COMPACTOR.y - 120 && y < COMPACTOR.y;
}

export const fresh = (ws, x, y) => Math.hypot(x - ws.home.x, y - ws.home.y) < 300
  || FAN.some((f, i) => ws.fan[i] && Math.hypot(x - f.x, y - f.y) < 380) || inVillage('Midden', x, y);

const count = list => list.filter(Boolean).length;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

/** Everything E could use from here, nearest first. */
function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => {
    const d = Math.hypot(player.x - thing.x, player.y - thing.y);
    if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y });
  };
  FAN.forEach((f, i) => { if (!ws.fan[i]) add(f, 120, { fan: i }); });
  CORE.forEach((c, i) => { if (!ws.core[i]) add(c, 110, { core: i }); });
  if (!ws.crushed) add(COMPACTOR, 170, { compactor: true });
  return list.sort((a, b) => a.d - b.d);
}

const fresh0 = ws => ({ x: ws.home.x, y: ws.home.y, backX: ws.home.x, backY: ws.home.y, sink: 0, stink: 0, flash: 0 });

function sendBack(player, me, why) {
  Object.assign(player, { x: me.backX, y: me.backY });
  Object.assign(me, { x: me.backX, y: me.backY, flash: 14 });
  say(player, why);
}

/** Holding E on a fan or core fills it; true once, when it is full. */
function pull(out, held, i, ticks, mine) {
  const puller = out.find(p => p.keys.e && mine(p));
  if (!puller) { held[i] = 0; return null; }
  if (++held[i] < ticks) return null;
  held[i] = 0;
  return puller;
}

export const midden = {
  name: 'Midden',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({
    fan: FAN.map(() => false), core: CORE.map(() => false), fanHeld: FAN.map(() => 0), coreHeld: CORE.map(() => 0),
    crushed: false, home: { x: PAD.x, y: PAD.y },
  }),
  solid,

  arrive(state, ws, player) {
    player.midden = { ...fresh0(ws), x: player.x, y: player.y };
    tell(player, 'MIDDEN: a whole planet of rubbish, piled into mountains. The fog is green for a reason.', "Hold your nose. Get the old fans turning, or you won't last out there.");
  },

  /** The stink and the wet rubbish, for one player outside, once a tick. */
  walked(state, ws, player) {
    const me = player.midden ??= fresh0(ws);
    let moved = Math.hypot(player.x - me.x, player.y - me.y);
    if (moved > 20) moved = 0;
    if (me.flash > 0) me.flash--;
    const safe = (player.hover?.on || player.untouched) || fresh(ws, player.x, player.y), sinking = !safe && soggy(player.x, player.y);
    me.stink = safe ? Math.max(0, me.stink - 1.4) : me.stink + (ws.folk?.owned.mask ? 0.028 : 0.055);
    me.sink = sinking && moved < 0.5 ? me.sink + 1 : Math.max(0, me.sink - (safe ? 6 : 2.5));
    Object.assign(me, { x: player.x, y: player.y });
    if (me.sink > SINK_MAX) {
      me.sink = 0;
      sendBack(player, me, 'THE WET RUBBISH PULLS YOU UNDER');
    } else if (safe && Math.hypot(player.x - me.backX, player.y - me.backY) > 300) Object.assign(me, { backX: player.x, backY: player.y });
    if (me.stink > 100) {
      me.stink = 0;
      sendBack(player, me, 'THE STINK GOT TO YOU');
    }
  },

  /** Once a tick for the whole planet: the fans being restarted and cores being dug out. */
  tick(state, ws, out) {
    FAN.forEach((f, i) => {
      if (ws.fan[i]) return;
      const who = pull(out, ws.fanHeld, i, FAN_TICKS, p => inReach(ws, p)[0]?.fan === i);
      if (!who) return;
      ws.fan[i] = true;
      Object.assign(who.midden, { stink: 0, backX: f.x + 80, backY: f.y + 30 });
      say(who, 'THE FAN ROARS: CLEAN AIR! (CHECKPOINT)');
    });
    CORE.forEach((c, i) => {
      if (ws.core[i]) return;
      const who = pull(out, ws.coreHeld, i, CORE_TICKS, p => inReach(ws, p)[0]?.core === i);
      if (!who) return;
      ws.core[i] = true;
      say(who, `CORE ${count(ws.core)} OF 4`);
    });
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    if (!inReach(ws, player)[0]?.compactor) return;
    if (count(ws.core) < 4 || count(ws.fan) < 4) return tell(player, 'THE COMPACTOR: a dead machine the size of a house.', 'It needs 4 power cores, and 4 fans running to clear its vents.');
    ws.crushed = true;
    say(player, 'THE COMPACTOR CYCLES: WASTE COMPRESSED');
    tell(player, 'The old machine grinds through its cycle and presses the rubbish into a dense block.', 'The motor stops. The stink begins to thin.');
  },

  objectives(ws) {
    const fans = count(ws.fan), cores = count(ws.core);
    return [
      [fans >= 4 ? `FANS: ${fans} TURNING` : `RESTART 4 FANS (HOLD E) (${fans}/4)`, fans >= 4],
      [cores >= 4 ? 'POWER CORES: GOT THEM' : `DIG OUT 4 POWER CORES (HOLD E) (${cores}/4)`, cores >= 4],
      [ws.crushed ? 'COMPACTOR: RUNNING' : 'FEED THE COMPACTOR (FAR NORTH)', ws.crushed],
    ];
  },
  music: (ws, player) => MUSIC[(player.x >= MW / 2 ? 1 : 0) + (player.y >= MH / 2 ? 2 : 0)],
};
