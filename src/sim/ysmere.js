// Ysmere (Tempus.java's story): the city to the east, its three ages, the switch in the square, the parts of the
// key and the shard, the braziers, the Archive and the Hollow Heart. No drawing, no input; the state is plain data.
// Where the houses stand comes from ysmereplan.js, and which way the wall goes from ysmereshape.js.

import { KINDS, HOUSES, THINGS, GLASS, ALLEYS, SHARE } from './ysmereplan.js';
import { LEFT, TOP, RIGHT, BOTTOM, NORTH, SOUTH, EAST, TOWERS, edge, wallDots } from './ysmereshape.js';
import { noise } from './tempusnoise.js';
import { gain } from './bag.js';
import { nextRandom } from './rng.js';

export const CITY_X = 14000, CITY_Y = 6800, CITY_W = 3500, CITY_H = 2940;
export const GATE_X = CITY_X - 780, GATE_Y = CITY_Y + CITY_H / 2;
export const MOAT_IN = 40, MOAT_W = 340, BRIDGE_HALF = 46, SINK_MAX = 110;
export const FX = CITY_X + CITY_W / 2, FY = CITY_Y + CITY_H / 2; // the fountain
export const SWITCH = { x: FX, y: FY + 150 };
export const ERA_NAMES = ['THE PRESENT, OVERGROWN', '2000 YEARS AGO', '4000 YEARS AGO'];
export const RUIN = 0, LUSK = 1, SILVER = 2;
const DONE = 13;
/** The place that everything in the city is counted from, in dots of six pixels. */
export const O = [2333, 1133];
/** The box round the whole city, in px. */
export const BOX = { x: (O[0] + LEFT) * 6, y: (O[1] + TOP) * 6, w: (RIGHT - LEFT) * 6, h: (BOTTOM - TOP) * 6 };
/** Where the roads of the first city cross the outline: north, south and east. */
export const ENDS = { north: (O[1] + NORTH) * 6, south: (O[1] + SOUTH) * 6, east: (O[0] + EAST) * 6 };

/** How far outside the city's wall a place is, in px; 0 inside it. */
export const cityDist = (x, y) => Math.max(0, edge(x / 6 - O[0], y / 6 - O[1])) * 6;
export const moatWob = (x, y) => (noise(x / 170, y / 170, 881) - 0.5) * 70 + (noise(x / 45, y / 45, 883) - 0.5) * 14;
export function inMoat(x, y) {
  const d = cityDist(x, y);
  if (d <= 0 || d > MOAT_IN + MOAT_W + 60) return false;
  const w = moatWob(x, y);
  return d > MOAT_IN + w * 0.35 && d < MOAT_IN + MOAT_W + w;
}
/** The old west bridge shows in the past ages until you have crossed it; the deep age has three more. */
export function onBridge(s, x, y) {
  const reach = MOAT_IN + MOAT_W + 90;
  if (s.era >= 1 && !s.bridgeGone && Math.abs(y - GATE_Y) < BRIDGE_HALF && x > CITY_X - reach && x < CITY_X + 30) return true;
  if (s.era !== SILVER) return false;
  if (Math.abs(x - FX) < BRIDGE_HALF && y > ENDS.north - reach && y < ENDS.north + 30) return true;
  if (Math.abs(x - FX) < BRIDGE_HALF && y > ENDS.south - 30 && y < ENDS.south + reach) return true;
  return Math.abs(y - GATE_Y) < BRIDGE_HALF && x > ENDS.east - 30 && x < ENDS.east + reach;
}
export const sinking = (s, x, y) => s.era >= 1 && inMoat(x, y) && !onBridge(s, x, y);

const spot = (u, v) => [(O[0] + u) * 6 + 3, (O[1] + v) * 6];
export const housesOf = era => HOUSES[era === SILVER ? 1 : 0];
export const kindOf = house => KINDS[house[0]];
const STANDING = [THINGS.filter(t => !['stall', 'jars'].includes(t[0])), THINGS, GLASS];
/** What stands in the streets of an age: [what, x, foot, its own number]. */
export const thingsOf = era => STANDING[era];
/** Where you stand to go into a house: before its door, which some have at the side. */
export const doorstep = ([, , foot, , door, , side = 0]) => (side ? spot(door + side * 3, foot - 5) : spot(door, foot));

// ---- what you cannot walk through ----

/** The shrine of the first city: its pillars and its braziers, by their feet. */
export const PILLARS = [[2147, 1589], [1914, 1730], [1585, 1730], [1352, 1589], [1352, 1390], [1585, 1249], [1914, 1249], [2147, 1390]].map(([x, y]) => ({ x: CITY_X + x, y: CITY_Y + y }));
export const BRAZIERS = [[1955, 1611], [1544, 1611], [1544, 1368], [1955, 1368]].map(([x, y]) => ({ x: CITY_X + x, y: CITY_Y + y, h: 78 }));
/** The west gate, a tower and a low post with a lantern, and the towers on the wall: [left side, foot, wide, deep]. */
export const GATE = [[-7, 232, 24, 12], [-5, 270, 20, 10]]; export { TOWERS };
const ROUND = new Set(['turret', 'dome', 'glass', 'pod', 'leaf', 'spire']), WIDE = { tree: 1, well: 5, stall: 10, lamp: 1, jars: 4, crystal: 2, beam: 1 }, DEEP = { tree: 2, well: 5, stall: 5, lamp: 2, jars: 3, crystal: 3, beam: 2 }, PAD = 12, MX = LEFT - PAD, MY = TOP - PAD, MW = RIGHT - LEFT + PAD * 2, MH = BOTTOM - TOP + PAD * 2;
const masks = [];
/** Every dot of the ground where your feet cannot be, in one age. */
function mask(era) {
  if (masks[era]) return masks[era];
  const m = (masks[era] = new Uint8Array(MW * MH));
  const put = (x0, y0, x1, y1) => { for (let y = Math.max(MY, y0); y < Math.min(MY + MH, y1); y++) for (let x = Math.max(MX, x0 - 1); x < Math.min(MX + MW, x1 + 1); x++) m[(y - MY) * MW + x - MX] = 1; }; // (you are a little wider than a dot)
  for (const house of housesOf(era)) { const [, x, foot, w] = house, { name, deep } = kindOf(house), cut = ROUND.has(name) ? 4 : 0; for (let v = 0; v < deep; v++) { const c = Math.max(0, cut - v, cut - (deep - 1 - v)); put(x + c, foot - deep + v, x + w - c, foot - deep + v + 1); } }
  for (const [what, x, foot] of thingsOf(era)) put(x - WIDE[what], foot - DEEP[what], x + WIDE[what] + 1, foot);
  if (era === SILVER) {
    for (const [list, half] of [[PILLARS, 4], [BRAZIERS, 3]]) for (const p of list) { const u = Math.round(p.x / 6) - O[0], v = Math.round(p.y / 6) - O[1]; put(u - half, v - 3, u + half, v); }
    return m;
  }
  wallDots(era, (x, y) => put(x, y, x + 1, y + 1)); // (the gate stays open)
  for (const [x, foot, w, deep] of [...GATE, ...TOWERS]) put(x, foot - deep, x + w, foot);
  return m;
}
/** Inside a house, the wall, the fountain or the altar, or something standing in the street. (x, y) is your middle; your feet are 24 lower. */
export function solid(s, wx, wy) {
  const u = Math.floor(wx / 6) - O[0] - MX, v = Math.floor((wy + 24) / 6) - O[1] - MY, deep = s.era === SILVER;
  if (u < 0 || v < 0 || u >= MW || v >= MH) return false;
  if (mask(s.era)[v * MW + u]) return true;
  const ux = (wx - FX) / ((deep ? 148 : 122) - 18), uy = (wy - FY - 20) / ((deep ? 86 : 70) - 14);
  return ux * ux + uy * uy < 1;
}

// ---- what is hidden where ----

export const ARCHIVE = HOUSES[1].find(h => kindOf(h).name === 'archive'), ARCHIVE_AT = doorstep(ARCHIVE);

/** The parts of this age's key or shard still to be found: kind 0 lies in an alley, 1 is buried, 2 is inside a home. */
export function pieces(s) {
  if (s.era > LUSK || (s.era === RUIN ? s.gotKey : s.gotShard)) return [];
  const mask = s.era === RUIN ? s.keyParts : s.shardParts;
  return [0, 1, 2].filter(i => !(mask & 1 << i)).map(i => {
    const kind = s.era === RUIN ? (i === 0 ? 0 : 1) : i;
    const [x, y] = kind === 2 ? doorstep(HOUSES[0][SHARE]) : spot(...ALLEYS[(s.era === RUIN ? 0 : 3) + i]);
    return { i, kind, x, y };
  });
}

// ---- the state ----

export const create = () => ({
  stage: 0, era: RUIN, keyParts: 0, shardParts: 0, rites: 0, gotKey: false, gotShard: false, gotCell: false, gotHeart: false,
  heartSet: false, switchUsed: false, deepSeen: false, bridgeGone: false, everRewound: false,
  last: false, back: false, caught: 0, halt: 0, // the jump home, whether it went through, and how often time has caught on the way
  hold: 0, holdOn: null, quake: 0, quakeLen: 0, quakeTo: 0, flash: 0, closing: 0, holes: [], people: {},
});

/** The city is back in your own day. (In a game saved before the last jump: the heart is out, and the Pause beaten.) */
export const isBack = ws => !!(ws.ys.back || (ws.ys.heartSet && ws.pauseBeaten));
/** The ring in the square where the Pause is fought. */
export const RING = { x: FX, y: FY + 20 };
/** The last jump has come half way and he still stands in it: it is time for the fight. */
export const halfWay = ws => ws.ys.last && !ws.pauseBeaten && ws.ys.quake <= ws.ys.quakeLen / 2;
/** Struck down in the fight: the jump is off, and the age is still the old one. */
export function lostJump(ws) { Object.assign(ws.ys, { last: false, quake: 0, hold: 0, holes: [], closing: 0 }); }

const STORY = {
  0: ["The world shivers back a few seconds.", "A voice says, from nowhere: 'You can turn the hours. Good. The broken ruins remember more than we do. Rewind beside one.'"],
  1: ["'Ysmere was a city of a thousand clocks, far in the east desert.'", "'When its heart was stolen, the sand swallowed its roads. Go east from your rocket, into the long dunes, and see what is left.'"],
  2: ["'There: Ysmere, ringed in sinking sand. Do not step in it.'", "'Nothing but ruins, and a switch in the square that only a key will turn.'"],
  5: ['Ysmere, overgrown and empty. A switch stands in the square, but it needs a key, hidden in the ruins.'],
  6: ['The Epoch Key. Hold E at the switch, south of the fountain.'],
  7: ['Two thousand years ago. On the way something held the clocks still for a moment. Somewhere in this age lies a shard that opens a deeper past.'],
  8: ['The Deep Shard. Hold E at the switch once more.'],
  9: ['Four thousand years ago: a silver city, and a shrine round the Hollow Heart.'],
  10: ['The Hollow Heart beats again. It is strong enough to carry a whole city.', 'Hold E at the switch in the square once more: bring Ysmere home, to your own day.'],
  12: ['Time runs on. Ysmere stands in your own day, its lamps lit and its people in the streets.', 'They were gone for thousands of years. To them it was one long breath.'],
};

function stageDone(ws, k, out) {
  const s = ws.ys;
  switch (k) {
    case 0: return s.everRewound;
    case 1: return ws.ruinOpen.some(Boolean);
    case 2: return out.some(p => Math.hypot(p.x - GATE_X, p.y - GATE_Y) < 900);
    case 3: case 4: case 5: return true; // (the old camera, lever and dial steps are skipped)
    case 6: return s.gotKey;
    case 7: return s.switchUsed;
    case 8: return s.gotShard;
    case 9: return s.deepSeen;
    case 10: return s.gotHeart;
    default: return isBack(ws);
  }
}

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function advance(ws, out) {
  const s = ws.ys;
  if (s.stage > 11 && !isBack(ws)) s.stage = 11; // (a game saved when the story ended by carrying the heart out)
  const before = s.stage;
  while (s.stage < DONE && stageDone(ws, s.stage, out)) s.stage++;
  for (let k = 12; k > s.stage && k >= 6; k--) {
    if (stageDone(ws, k, out)) {
      s.stage = k + 1;
      while (s.stage < DONE && stageDone(ws, s.stage, out)) s.stage++;
      break;
    }
  }
  if (s.stage !== before && STORY[s.stage - 1]) for (const p of out) tell(p, ...STORY[s.stage - 1]);
}

/** The step of the story, as the notepad words it. */
export function objectives(ws) {
  const s = ws.ys;
  if (isBack(ws)) return [['YSMERE STANDS IN YOUR OWN DAY', true], ['THE PAUSE IS BEATEN: TIME GOES ON', true]];
  const boss = text => (ws.pauseBeaten ? ['THE PAUSE IS BEATEN', true] : [`BEAT THE PAUSE${text}`, false]);
  if (s.last || ws.freeze?.boss) return [['HOLD E AT THE SWITCH: BRING YSMERE HOME', !ws.pauseBeaten], boss(' SO THAT TIME CAN GO ON')];
  if (s.stage >= 11) return [['HOLD E AT THE SWITCH: BRING YSMERE HOME TO YOUR OWN DAY', false], boss(' SO THAT TIME CAN GO ON')];
  const order = [0, 1, 2, 6, 7, 8, 9, 10, 11];
  let cur = 0;
  while (cur < order.length - 1 && order[cur] < s.stage) cur++;
  const n = `STORY ${cur + 1}/${order.length}: `, count = v => [0, 1, 2, 3].filter(i => v & 1 << i).length;
  if (order[cur] === 10) {
    return [['FIND THE ARCHIVE CELL (THE TOWER WITH THE GOLD BEAM)', s.gotCell], [`LIGHT THE 4 BRAZIERS (${count(s.rites)}/4)`, s.rites === 15],
      [`${n}WAKE THE HOLLOW HEART`, false], boss(' ON YOUR WAY HOME (AFTER THE HEART)')];
  }
  const text = {
    0: 'HOLD E AT A CLOCK, LET GO: TIME RUNS BACK', 1: 'REWIND BESIDE A BROKEN RUIN TO OPEN IT (ONE STANDS JUST SOUTH-EAST OF THE ROCKET)', 2: 'FIND YSMERE, THE SUNKEN CITY: FAR EAST OF THE ROCKET, A LITTLE SOUTH, IN THE LONG DUNES',
    6: `FIND THE 3 PARTS OF THE EPOCH KEY (${count(s.keyParts)}/3): ${s.era === RUIN ? quarters(s) : 'IN THE OVERGROWN CITY'}`, 7: 'HOLD E AT THE SWITCH: GO BACK 2000 YEARS',
    8: `FIND THE 3 PARTS OF THE DEEP SHARD (${count(s.shardParts)}/3): ${s.era === LUSK ? quarters(s) : '2000 YEARS BACK'}`, 9: 'HOLD E AT THE SWITCH: GO BACK 4000 YEARS',
  }[order[cur]];
  return [[n + text, false], boss(' (HE STANDS IN THE WAY HOME: FIRST WAKE THE HEART OF YSMERE)')];
}

/** Which way a place lies, for the notepad (there is no arrow): NORTH-EAST and so on. */
function toward(from, x, y) {
  const dx = x - from.x, dy = y - from.y, ns = Math.abs(dy) > Math.abs(dx) * 0.41 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '', ew = Math.abs(dx) > Math.abs(dy) * 0.41 ? (dx < 0 ? 'WEST' : 'EAST') : '';
  return ns && ew ? `${ns}-${ew}` : ns || ew;
}
const LIES = ['IN AN ALLEY', 'BURIED', 'IN A HOME'];
/** The parts still to be found, by the quarter of the city, seen from its square. */
const quarters = s => pieces(s).map(p => `${LIES[p.kind]} IN THE ${toward({ x: FX, y: FY }, p.x, p.y)}`).join(', ');

/** The city has been found, and may stand on the map. */
export const found = ws => !!(ws.ys.found || ws.ys.stage >= 3);

/** Where the story goes on, or null. */
export function goal(ws, player) {
  const s = ws.ys;
  if (s.stage < 2 || isBack(ws)) return null;
  if (cityDist(player.x, player.y) > MOAT_IN + MOAT_W + 200) return [GATE_X, GATE_Y];
  const near = list => list.sort((a, b) => Math.hypot(player.x - a[0], player.y - a[1]) - Math.hypot(player.x - b[0], player.y - b[1]))[0] ?? null;
  if (s.gotHeart) return s.quake > 0 || ws.freeze ? null : [SWITCH.x, SWITCH.y];
  if (s.era !== SILVER && !(s.era === RUIN ? s.gotKey : s.gotShard)) return near(pieces(s).map(p => [p.x, p.y]));
  if (s.era !== SILVER) return [SWITCH.x, SWITCH.y];
  if (!s.gotCell) return ARCHIVE_AT;
  if (s.rites !== 15) return near(BRAZIERS.filter((_, k) => !(s.rites & 1 << k)).map(b => [b.x, b.y + 30]));
  return [FX, FY];
}

// ---- what E does ----

/** Offers what is in reach to `add(x, y, distance, what)`. */
export function reach(ws, player, add) {
  const s = ws.ys;
  if (cityDist(player.x, player.y) > 200 || s.quake > 0) return;
  const near = (x, y) => Math.hypot(player.x - x, player.y - y);
  for (const p of pieces(s)) {
    const d = near(p.x, p.y);
    if (d < 64) add(p.x, p.y - 30, d, { ys: p.kind === 0 ? 'piece' : 'dig', i: p.i });
  }
  if (near(SWITCH.x, SWITCH.y) < 70) add(SWITCH.x, SWITCH.y - 60, near(SWITCH.x, SWITCH.y), { ys: 'switch' });
  if (s.era !== SILVER) return;
  BRAZIERS.forEach((b, k) => {
    const d = near(b.x, b.y + 30);
    if (!(s.rites & 1 << k) && d < 80) add(b.x, b.y - b.h - 10, d, { ys: 'brazier', i: k });
  });
  const [ax, ay] = ARCHIVE_AT;
  if (!s.gotCell && near(ax, ay) < 60) add(ax, ay - 50, near(ax, ay), { ys: 'cell' });
  if (!s.gotHeart && near(FX, FY) < 160) add(FX, FY - 50, near(FX, FY), { ys: 'heart' });
}

function takePiece(state, ws, player, i) {
  const s = ws.ys, key = s.era === RUIN;
  if (key) s.keyParts |= 1 << i;
  else s.shardParts |= 1 << i;
  const mask = key ? s.keyParts : s.shardParts, n = [0, 1, 2].filter(k => mask & 1 << k).length;
  say(player, `${key ? 'KEY' : 'SHARD'} PART ${n} / 3`);
  if (mask !== 7) return;
  if (key) s.gotKey = true;
  else s.gotShard = true;
  gain(state, player, key ? 'epoch_key' : 'deep_shard');
  say(player, `THE PARTS FIT TOGETHER: THE ${key ? 'EPOCH KEY' : 'DEEP SHARD'}`);
}

/** A tap of E on one of the story's things. */
export function use(state, ws, player, t) {
  const s = ws.ys;
  if (t.ys === 'piece') takePiece(state, ws, player, t.i);
  else if (t.ys === 'switch' && !s.gotKey) say(player, 'THE SWITCH NEEDS THE EPOCH KEY');
  else if (t.ys === 'cell') {
    s.gotCell = true;
    say(player, 'THE ARCHIVE CELL');
  } else if (t.ys === 'heart') {
    if (!(s.rites === 15 && s.gotCell)) say(player, `THE HEART SLEEPS: ${[!s.gotCell && 'FIND THE ARCHIVE CELL', s.rites !== 15 && 'LIGHT THE 4 BRAZIERS'].filter(Boolean).join(', ')}`);
    else {
      s.gotHeart = true;
      gain(state, player, 'hollow_heart');
      say(player, 'THE HOLLOW HEART WAKES');
    }
  }
}

const HOLD = { switch: 60, dig: 150, brazier: 100 };

/** Holding E: the switch, digging up a part, lighting a brazier. `find(player)` is what E would do. */
function holds(state, ws, out, find) {
  const s = ws.ys;
  let working = false;
  for (const player of out) {
    if (!player.keys?.e || working) continue;
    const t = find(player);
    if (!t?.ys || !HOLD[t.ys] || t.ys === 'switch' && !s.gotKey) continue;
    const on = `${t.ys}${t.i ?? ''}`;
    if (s.holdOn !== on) { s.holdOn = on; s.hold = 0; }
    working = true;
    if (++s.hold < HOLD[t.ys]) continue;
    s.hold = 0;
    if (t.ys === 'dig') takePiece(state, ws, player, t.i);
    else if (t.ys === 'brazier') {
      s.rites |= 1 << t.i;
      say(player, `BRAZIER LIT  ${[0, 1, 2, 3].filter(k => s.rites & 1 << k).length} / 4`);
    } else {
      const home = isBack(ws);
      s.last = s.gotHeart && !home; // with the heart awake it goes the other way: home, and the whole city with you
      s.quakeTo = home ? (s.era === LUSK ? SILVER : LUSK) : s.last ? LUSK : s.era === RUIN ? LUSK : s.era === LUSK && s.gotShard ? SILVER : RUIN; // back through the ages, and around again
      if (s.last) for (const p of out) say(p, 'THE HEART BEATS. THE WHOLE CITY BEGINS TO MOVE.');
      else if (s.era === LUSK && !s.gotShard && !home) say(player, 'NO DEEP SHARD: BACK TO THE PRESENT');
      s.quakeLen = s.quake = s.last ? 300 : 500 + Math.floor(nextRandom(state) * 501); // the ground shakes before the ages turn
      s.holes = [];
      s.closing = 0;
    }
  }
  if (!working) s.hold = Math.max(0, s.hold - 3);
}

// ---- the earthquake, and the holes you can fall into ----

export function holeIn(type, u, v) {
  const r = Math.hypot(u, v), th = Math.atan2(v, u), e = Math.abs(u);
  switch (type) {
    case 0: return r <= 0.7 + 0.12 * Math.sin(2 * th + 0.7) + 0.1 * Math.sin(5 * th + 2.1) + 0.06 * Math.sin(9 * th + 0.4);
    case 1: return e <= 1 && Math.abs(v) <= 0.2 * Math.sqrt(Math.max(0, 1 - e * e)) + 0.07 * Math.sin(8 * u + 1) + 0.05 * Math.sin(19 * u);
    case 2: return Math.hypot(u + 0.36, (v - 0.05) * 1.25) <= 0.6 + 0.07 * Math.sin(5 * th) || Math.hypot(u - 0.4, (v + 0.08) * 1.15) <= 0.5 + 0.07 * Math.sin(4 * th + 1);
    case 3: return r <= 0.84 + 0.1 * Math.sin(4 * th) + 0.07 * Math.sin(11 * th + 1) && !(r > 0.7 && Math.sin(7 * th + 2) > 0.8);
    default: {
      const main = e <= 1 && Math.abs(v - 0.1 * Math.sin(2.2 * u)) <= 0.17 * Math.sqrt(Math.max(0, 1 - e * e)) + 0.04;
      const ub = (u - 0.1) * 0.78 + v * 0.62, vb = -(u - 0.1) * 0.62 + v * 0.78;
      return main || ub > 0 && ub < 0.7 && Math.abs(vb) < 0.1 * (1 - ub / 0.75) + 0.02;
    }
  }
}
export const HALT = 110;
export const holeOpen = (s, h, clock) => Math.min(1, (clock - h[3]) / 90) * (s.closing > 0 ? s.closing / 90 : 1);

function quake(state, ws, out) {
  const s = ws.ys;
  if (s.closing > 0 && --s.closing === 0) s.holes = [];
  if (s.flash > 0) s.flash--;
  for (const player of out) {
    const me = (s.people[player.id] ??= { sink: 0, fall: 0, safe: 0 });
    if (me.fall > 0) {
      player.x += (me.fx - player.x) * 0.12;
      player.y += (me.fy - player.y) * 0.12;
      player.frozen = 2;
      if (--me.fall === 0) {
        player.x = FX;
        player.y = FY + 215;
        me.safe = 220;
        say(player, 'YOU FELL INTO THE RIFT');
      }
      continue;
    }
    if (me.safe > 0) { me.safe--; continue; }
    for (const h of s.holes) {
      const f = holeOpen(s, h, ws.clock);
      if (f >= 0.4 && holeIn(h[4], (player.x - h[0]) / (h[2] * f * 0.88), (player.y - h[1]) / (h[2] * f * 0.88 * 0.55))) {
        Object.assign(me, { fall: 45, fx: h[0], fy: h[1] });
        break;
      }
    }
  }
  if (s.quake <= 0) return;
  if (s.halt > 0) { // time has caught: nobody moves, and something looks at you
    if (--s.halt === 0) for (const player of out) say(player, 'TIME RUNS ON.');
    for (const player of out) player.frozen = 2;
    return;
  }
  const sign = s.last || isBack(ws) ? 0 : s.quakeTo; // on the way to each older age it catches once
  if (sign && !(s.caught & sign) && s.quake <= s.quakeLen / 2) {
    s.caught |= sign;
    s.halt = HALT;
    for (const player of out) say(player, sign === LUSK ? 'THE CLOCKS STAND STILL. SOMETHING BIG STOPS TO LOOK AT YOU.' : 'THE CLOCKS STAND STILL. "GO ON, THEN. BUT YOU WILL WANT TO COME HOME."');
    return;
  }
  s.quake--;
  if (!s.last && s.quake > 45 && s.quake % 40 === 0 && s.holes.length < 10) { // holes open round the switch, each a little further out
    for (let tries = 0; tries < 10; tries++) {
      const a = nextRandom(state) * Math.PI * 2, d = 90 + Math.floor(nextRandom(state) * 280);
      const x = FX + Math.cos(a) * d, y = FY + 150 + Math.sin(a) * d * 0.65, r = 46 + Math.floor(nextRandom(state) * 50);
      if (solid(s, x, y) || [0, 1, 2, 3, 4, 5, 6, 7].some(q => solid(s, x + Math.cos(q * Math.PI / 4) * r, y + Math.sin(q * Math.PI / 4) * r * 0.55))) continue;
      s.holes.push([Math.round(x), Math.round(y), r, ws.clock, Math.floor(nextRandom(state) * 5)]);
      break;
    }
  }
  if (s.quake <= 0) {
    s.era = s.quakeTo;
    s.switchUsed = true;
    if (s.last) { s.back = true; s.last = false; }
    if (isBack(ws) && s.era === LUSK) s.bridgeGone = false; // (in your own day its bridge stands again, and lasts)
    if (s.era === SILVER) s.deepSeen = true;
    s.flash = s.closing = 90;
    for (const player of out) {
      say(player, isBack(ws) && s.era === LUSK ? 'YOUR OWN DAY: YSMERE IS BACK' : ERA_NAMES[s.era]);
      if (solid(s, player.x, player.y)) { player.x = FX; player.y = FY + 215; } // the new age stands where you were
    }
  }
}

/** A game saved in the old streets can have left you inside a house of the new ones: out to the nearest free spot. */
function letOut(s, p) { for (let r = 12; r < 600; r += 12) for (let k = 0; k < 16; k++) { const x = Math.round(p.x + Math.cos(k * Math.PI / 8) * r), y = Math.round(p.y + Math.sin(k * Math.PI / 8) * r); if (!solid(s, x, y)) { p.x = x; p.y = y; return; } } }
/** One tick. `sinkRate(player)` is how fast the sand pulls (0 while time is stopped); `back(player)` sends them back a few seconds. */
export function tick(state, ws, out, find, sinkRate, back) {
  const s = ws.ys;
  quake(state, ws, out);
  holds(state, ws, out, find);
  for (const player of out) {
    const me = s.people[player.id];
    if (ws.clock % 25 === 0 && !player.hover?.on && !player.fly && solid(s, player.x, player.y)) letOut(s, player);
    const { x, y } = player;
    if (!s.found && cityDist(x, y) < MOAT_IN + MOAT_W + 200) s.found = true;
    // the old bridge holds for one crossing only
    if (s.era >= 1 && !s.bridgeGone) {
      if (onBridge(s, x, y) && Math.abs(y - GATE_Y) < BRIDGE_HALF && x < CITY_X + 30) me.onSpan = true;
      else if (me.onSpan && !inMoat(x, y)) {
        me.onSpan = false;
        if (x > CITY_X && !isBack(ws)) { s.bridgeGone = true; say(player, 'THE BRIDGE CRUMBLES'); }
      }
    }
    if (sinking(s, x, y) && !(player.rewinding) && !(player.hover?.on || player.untouched)) {
      me.sink += sinkRate(player);
      if (me.sink >= SINK_MAX) {
        me.sink = 0;
        back(player);
        say(player, 'THE SAND SPAT YOU BACK OUT');
      }
    } else if (me.sink > 0) me.sink = Math.max(0, me.sink - 3);
  }
  advance(ws, out);
}
