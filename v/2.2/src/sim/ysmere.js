// Ysmere (Tempus.java's story): the city to the east, its three ages, the switch in the square, the parts of the
// key and the shard, the braziers, the Archive and the Hollow Heart. No drawing, no input; the state is plain data.
// The homes themselves come from YsmereCity (ysmeredata.js).

import { CITY, DEEP, SKEPS } from './ysmeredata.js';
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

export const cityDist = (x, y) => Math.hypot(Math.max(CITY_X - x, 0, x - CITY_X - CITY_W), Math.max(CITY_Y - y, 0, y - CITY_Y - CITY_H));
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
  if (Math.abs(x - FX) < BRIDGE_HALF && y > CITY_Y - reach && y < CITY_Y + 30) return true;
  if (Math.abs(x - FX) < BRIDGE_HALF && y > CITY_Y + CITY_H - 30 && y < CITY_Y + CITY_H + reach) return true;
  return Math.abs(y - GATE_Y) < BRIDGE_HALF && x > CITY_X + CITY_W - 30 && x < CITY_X + CITY_W + reach;
}
export const sinking = (s, x, y) => s.era >= 1 && inMoat(x, y) && !onBridge(s, x, y);

export const cityOf = era => (era === SILVER ? DEEP : CITY);

// ---- the shapes of the homes ----

const spireHalf = v => { // the needle tower: a point that widens to its foot
  if (v >= 0.33 && v <= 0.38) return 0.42;
  return v < 0.2 ? 0.02 + 0.13 * (v / 0.2) : v < 0.8 ? 0.15 + 0.17 * ((v - 0.2) / 0.6) : 0.5;
};
export function futureSolid(seed, u, v) {
  const type = Math.abs(seed) % 5, d = Math.abs(u - 0.5);
  v = Math.max(0, Math.min(0.9999, v));
  if (type === 0) return d <= spireHalf(v);
  if (type === 1) {
    if (v < 0.25) return d <= 0.02;
    if (v < 0.85) { const k = (v - 0.85) / 0.6; return d <= 0.46 * Math.sqrt(Math.max(0, 1 - k * k)); }
    return d <= 0.5;
  }
  if (type === 2) {
    const top = [0, 0.27, 0.40, 0.53, 0.68, 0.85], hw = [0.02, 0.18, 0.26, 0.34, 0.42, 0.5];
    let i = 0;
    top.forEach((t, j) => { if (v >= t) i = j; });
    return d <= hw[i];
  }
  if (type === 3) return d <= 0.08 + 0.42 * (Math.min(5, Math.trunc(v * 6)) / 5);
  const towers = (Math.abs(u - 0.25) <= 0.13 || Math.abs(u - 0.75) <= 0.13) && v >= 0.14;
  const tips = (Math.abs(u - 0.25) <= 0.025 || Math.abs(u - 0.75) <= 0.025) && v < 0.14;
  return towers || tips || v >= 0.42 && v <= 0.5 && u > 0.25 && u < 0.75;
}
function hiveSolid(era, seed, u, v) {
  if (era === SILVER) return futureSolid(seed, u, v);
  const g = SKEPS[Math.abs(seed % SKEPS.length)];
  const r = Math.max(0, Math.min(g.length - 1, Math.trunc(v * g.length))), c = Math.trunc(u * g[0].length);
  return c >= 0 && c < g[r].length && g[r][c] !== '.';
}

/** Inside a home, the fountain or the altar, or something standing in the street. */
export function solid(s, wx, wy) {
  const x = wx - CITY_X, y = wy - CITY_Y;
  if (x < -40 || x > CITY_W + 40 || y < -40 || y > CITY_H + 40) return false;
  const city = cityOf(s.era), deep = s.era === SILVER;
  for (const [bx, base, w, h, , seed] of city.buildings) {
    if (x > bx + 2 && x < bx + w - 2 && y > base - city.D && y < base - 4 && hiveSolid(s.era, seed, (x - bx) / w, (y - (base - h)) / h)) return true;
  }
  const ux = (wx - FX) / ((deep ? 148 : 122) - 18), uy = (wy - FY - 20) / ((deep ? 86 : 70) - 14);
  if (ux * ux + uy * uy < 1) return true;
  return city.props.some(([, , px, py, w]) => x > px + 4 && x < px + w - 4 && y > py - 18 && y < py);
}

// ---- what is hidden where ----

const at = ([x, y]) => [CITY_X + x, CITY_Y + y];
const SHARD_HOME = (90317 % 9973 + 7) % CITY.buildings.length;
const door = b => [CITY_X + b[4], CITY_Y + b[1] + 24];
export const ARCHIVE = DEEP.buildings[DEEP.archive];

/** The parts of this age's key or shard still to be found: kind 0 lies in an alley, 1 is buried, 2 is inside a home. */
export function pieces(s) {
  if (s.era > LUSK || (s.era === RUIN ? s.gotKey : s.gotShard)) return [];
  const mask = s.era === RUIN ? s.keyParts : s.shardParts;
  return [0, 1, 2].filter(i => !(mask & 1 << i)).map(i => {
    const kind = s.era === RUIN ? (i === 0 ? 0 : 1) : i;
    const [x, y] = kind === 2 ? door(CITY.buildings[SHARD_HOME]) : at(CITY.alleys[(s.era === RUIN ? 0 : 3) + i]);
    return { i, kind, x, y };
  });
}
/** The braziers of the shrine: their feet. */
export const BRAZIERS = DEEP.props.filter(p => p[0] === 3 && p[1] === 1).map(([, , x, y, w, h]) => ({ x: CITY_X + x + w / 2, y: CITY_Y + y, h }));

// ---- the state ----

export const create = () => ({
  stage: 0, era: RUIN, keyParts: 0, shardParts: 0, rites: 0, gotKey: false, gotShard: false, gotCell: false, gotHeart: false,
  heartSet: false, switchUsed: false, deepSeen: false, bridgeGone: false, everRewound: false,
  hold: 0, holdOn: null, quake: 0, quakeLen: 0, quakeTo: 0, flash: 0, closing: 0, holes: [], people: {},
});

const STORY = {
  0: ["The world shivers back a few seconds.", "A ghost drifts near: 'You can turn the hours. Good. The broken ruins remember more than we do. Rewind beside one.'"],
  1: ["'Ysmere was a city of a thousand clocks, far in the east desert.'", "'When its heart was stolen, the sand swallowed its roads. Follow the arrow and see what is left.'"],
  2: ["'There: Ysmere, ringed in sinking sand. Do not step in it.'", "'Nothing but ruins, and a switch in the square that only a key will turn.'"],
  5: ['Ysmere, overgrown and empty. A switch stands in the square, but it needs a key, hidden in the ruins.'],
  6: ['The Epoch Key. Hold E at the switch, south of the fountain.'],
  7: ['Two thousand years ago. Somewhere in this age lies a shard that opens a deeper past.'],
  8: ['The Deep Shard. Hold E at the switch once more.'],
  9: ['Four thousand years ago: a silver city, and a shrine round the Hollow Heart.'],
  10: ['The Hollow Heart is yours. Carry it out of Ysmere.'],
  11: ['The Hollow Heart is yours. Carry it out of Ysmere.'],
  12: ['You carry the Hollow Heart out of Ysmere.'],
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
    default: return s.heartSet;
  }
}

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function advance(ws, out) {
  const s = ws.ys, before = s.stage;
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
  if (s.stage >= DONE) return [['STORY: DONE', true]];
  const order = [0, 1, 2, 6, 7, 8, 9, 10, 11];
  let cur = 0;
  while (cur < order.length - 1 && order[cur] < s.stage) cur++;
  const n = `STORY ${cur + 1}/${order.length}: `, count = v => [0, 1, 2, 3].filter(i => v & 1 << i).length;
  if (order[cur] === 10) {
    return [[`${n}WAKE THE HOLLOW HEART`, false], ['THE ARCHIVE CELL (THE TOWER WITH THE GOLD BEAM)', s.gotCell],
      ['THE STILLHEART (BEAT THE PAUSE)', !!ws.gotCore], [`LIGHT THE 4 BRAZIERS (${count(s.rites)}/4)`, s.rites === 15]];
  }
  const text = {
    0: 'HOLD E AT A CLOCK, LET GO: TIME RUNS BACK', 1: 'REWIND BESIDE A BROKEN RUIN TO OPEN IT', 2: 'FIND YSMERE, THE SUNKEN CITY (EAST DESERT)',
    6: `FIND THE 3 PARTS OF THE EPOCH KEY (${count(s.keyParts)}/3)`, 7: 'HOLD E AT THE SWITCH: GO BACK 2000 YEARS',
    8: `FIND THE 3 PARTS OF THE DEEP SHARD (${count(s.shardParts)}/3)`, 9: 'HOLD E AT THE SWITCH: GO BACK 4000 YEARS', 11: 'CARRY THE HEART OUT ACROSS THE MOAT',
  }[order[cur]];
  return [[n + text, false]];
}

/** Where the story says to go next, for the arrow, or null. */
export function goal(ws, player) {
  const s = ws.ys;
  if (s.stage < 2 || s.stage >= DONE) return null;
  if (cityDist(player.x, player.y) > MOAT_IN + MOAT_W + 200) return s.heartSet ? null : [GATE_X, GATE_Y];
  const near = list => list.sort((a, b) => Math.hypot(player.x - a[0], player.y - a[1]) - Math.hypot(player.x - b[0], player.y - b[1]))[0] ?? null;
  if (s.era !== SILVER && !(s.era === RUIN ? s.gotKey : s.gotShard)) return near(pieces(s).map(p => [p.x, p.y]));
  if (s.era !== SILVER) return [SWITCH.x, SWITCH.y];
  if (s.gotHeart) return null;
  if (!s.gotCell) return door(ARCHIVE);
  if (s.rites !== 15) return near(BRAZIERS.filter((_, k) => !(s.rites & 1 << k)).map(b => [b.x, b.y + 30]));
  return ws.gotCore ? [FX, FY] : null;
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
  const [ax, ay] = door(ARCHIVE);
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
    if (!(ws.gotCore && s.rites === 15 && s.gotCell)) say(player, 'THE HEART SLEEPS: FIND THE ARCHIVE CELL, KILL THE PAUSE, LIGHT THE 4 BRAZIERS');
    else {
      s.gotHeart = true;
      gain(state, player, 'hollow_heart');
      say(player, 'THE HOLLOW HEART');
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
      s.quakeTo = s.era === RUIN ? LUSK : s.era === LUSK && s.gotShard ? SILVER : RUIN; // back through the ages, and around again
      if (s.era === LUSK && !s.gotShard) say(player, 'NO DEEP SHARD: BACK TO THE PRESENT');
      s.quakeLen = s.quake = 500 + Math.floor(nextRandom(state) * 501); // the ground shakes before the ages turn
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
  s.quake--;
  if (s.quake > 45 && s.quake % 40 === 0 && s.holes.length < 10) { // holes open round the switch, each a little further out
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
    if (s.era === SILVER) s.deepSeen = true;
    s.flash = s.closing = 90;
    for (const player of out) {
      say(player, ERA_NAMES[s.era]);
      if (solid(s, player.x, player.y)) { player.x = FX; player.y = FY + 215; } // the new age stands where you were
    }
  }
}

/** One tick. `sinkRate(player)` is how fast the sand pulls (0 while time is stopped); `back(player)` sends them back a few seconds. */
export function tick(state, ws, out, find, sinkRate, back) {
  const s = ws.ys;
  quake(state, ws, out);
  holds(state, ws, out, find);
  for (const player of out) {
    const me = s.people[player.id];
    const { x, y } = player;
    // the old bridge holds for one crossing only
    if (s.era >= 1 && !s.bridgeGone) {
      if (onBridge(s, x, y) && Math.abs(y - GATE_Y) < BRIDGE_HALF && x < CITY_X + 30) me.onSpan = true;
      else if (me.onSpan && !inMoat(x, y)) {
        me.onSpan = false;
        if (x > CITY_X) { s.bridgeGone = true; say(player, 'THE BRIDGE CRUMBLES'); }
      }
    }
    if (s.gotHeart && !s.heartSet && cityDist(x, y) > MOAT_IN + MOAT_W + 30) s.heartSet = true;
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
