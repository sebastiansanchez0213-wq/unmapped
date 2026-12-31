// The people aboard: outfits, zero-gravity movement, and what each of them does with E (ShipInterior.java).
// The ship is shared; each player has a place on it. No drawing, no input.

import { did, EVENT } from './school.js';
import { nextRandom } from './rng.js';
import * as D from './deck.js';
import * as S from './shipsim.js';
import { atDecon, startCycle, liftProblem, liftOff, inPassage } from './primer.js';

/** Outfits. The numbers are what gets saved and sent, so only add to the end. `suit` is null for the plain white. */
export const OUTFITS = [
  { name: 'CLASSIC', suit: null, trim: '#e0662a', extra: 'none' },
  { name: 'EMBER', suit: '#e8604a', trim: '#ffd65a', extra: 'antenna' },
  { name: 'MOSS', suit: '#7cb464', trim: '#d8c48a', extra: 'ears' },
  { name: 'VOID', suit: '#6a5c9c', trim: '#c850dc', extra: 'cape' },
  { name: 'ROSE', suit: '#f49cc4', trim: '#fff0f4', extra: 'bow' },
  { name: 'ROYAL', suit: '#5c80e0', trim: '#ffd65a', extra: 'crown' },
  { name: 'BONE', suit: '#e4d4a8', trim: '#8a7452', extra: 'ears' },
  { name: 'LANTERN', suit: '#f4b844', trim: '#fff6c0', extra: 'antenna' },
  { name: 'IMP', suit: '#b8384c', trim: '#ffcf5a', extra: 'horns' },
  { name: 'ANGEL', suit: '#f4f0fa', trim: '#ffe27a', extra: 'halo' },
  { name: 'COMET', suit: '#3c9cc8', trim: '#ff7a4a', extra: 'scarf' },
  { name: 'DJ', suit: '#3c3a4c', trim: '#5affc8', extra: 'headphones' },
  { name: 'ROOKIE', suit: '#8ca0b8', trim: '#e04444', extra: 'cap' },
  { name: 'BLOOM', suit: '#a8d890', trim: '#ff8ab8', extra: 'flower' },
  { name: 'PUNK', suit: '#5a5468', trim: '#ff3ca0', extra: 'mohawk' },
  { name: 'TINKER', suit: '#b88a5c', trim: '#5c4430', extra: 'goggles' },
];

export const validOutfit = n => Number.isInteger(n) && n >= 0 && n < OUTFITS.length;

/** No two players wear the same outfit. There are twice as many outfits as a lobby has places. */
export const outfitFree = (state, id, outfit) => validOutfit(outfit)
  && !Object.values(state.players).some(p => p.id !== id && p.outfit === outfit);

/** Puts a player in the outfit they asked for, or the first one nobody is wearing. */
export function dress(state, player, wanted) {
  if (!outfitFree(state, player.id, wanted)) wanted = OUTFITS.findIndex((o, i) => outfitFree(state, player.id, i));
  player.outfit = Math.max(0, wanted);
}

const REACH = 120, SEAT_REACH = 75, DOOR_REACH = 140, WARDROBE_REACH = 80, FIX_TICKS = 140, SIT_TICKS = 75;
const DOOR_TICKS = [55, 35, 18]; // by the door motor upgrade
const IDLE = { x: 0, y: 0, e: false, shift: false };

export function newPlayer(id, outfit = 0) {
  return {
    id, name: '', outfit: validOutfit(outfit) ? outfit : 0, area: 'deck',
    x: 0, y: 0, vx: 0, vy: 0, tumble: 0, face: 'down', moving: false,
    keys: { ...IDLE },
    fixing: -1, fixT: 0, opening: -1, openT: 0, spraying: null, scald: 0, sitting: 0, sleeping: 0,
    notice: '', noticeId: 0,
  };
}

export function tell(player, text) {
  player.notice = text;
  player.noticeId++;
}

function still(player) {
  Object.assign(player, { vx: 0, vy: 0, keys: { ...IDLE }, fixing: -1, opening: -1, spraying: null, sitting: 0, sleeping: 0, moving: false });
}

/** Floating on the bridge: where a new game starts. */
export function startOnBridge(state, player) {
  const at = D.deckLayout(state.aboard.layout).stations[D.BRIDGE];
  still(player);
  Object.assign(player, { area: 'deck', x: at.x + (((player.id - 1) % 5) * 60) - (player.id > 1 ? 120 : 0), y: at.y + 50, face: 'down' });
  tell(player, 'ZERO G: PUSH OFF WALLS (WASD / ARROWS).  TO FLY, FIND THE PILOT SEAT IN NAVIGATION.');
}

/** Out of the pilot seat and onto the deck. */
export function goAboard(state, player) {
  const seat = D.deckLayout(state.aboard.layout).seat;
  still(player);
  Object.assign(player, { area: 'deck', x: seat.x + 60, y: seat.y + ((player.id % 5) - 1) * 36, face: 'down' });
  tell(player, 'ZERO G: PUSH OFF WALLS    E GRAB / USE    TAB STATUS    F FOLLOW A DUTY    PILOT SEAT TO FLY');
}

// ---- what is in reach ----

const dist = (player, p) => Math.hypot(player.x - p.x, player.y - p.y);
const toDoor = (player, d) => Math.hypot(player.x - d.x - d.w / 2, player.y - d.y - d.h / 2);
const canWalk = (state, x, y) => D.walkable(D.deckLayout(state.aboard.layout), state.aboard.doorOpen, x, y)
  || !!state.hatch && inPassage(state, x, y);

export const atSeat = (state, player) => dist(player, D.deckLayout(state.aboard.layout).seat) < SEAT_REACH;
export const atWardrobe = (state, player) => player.area === 'deck' && dist(player, D.deckLayout(state.aboard.layout).wardrobe) < WARDROBE_REACH;
export const flameInReach = (state, player) => S.nearestFire(state.aboard, player.x, player.y, 190 + 30 * state.aboard.level[S.EXTINGUISHER]);
export const doorTicks = state => DOOR_TICKS[state.aboard.level[S.DOORS]];

export function shutDoor(state, player) {
  return D.deckLayout(state.aboard.layout).doors.findIndex((d, i) => !state.aboard.doorOpen[i] && toDoor(player, d) < DOOR_REACH);
}

/** In flight school, not until you have learned to open one yourself. */
export const pipMayOpen = state => !state.school || state.school.step > EVENT.indexOf('door');

export function openDoor(aboard, i) {
  aboard.doorOpen[i] = true;
  aboard.doorAway[i] = 0;
  S.doorsChanged(aboard);
}

/** A breach or short in reach (fire is fought flame by flame). */
export function hurtNear(state, player) {
  const a = state.aboard, at = D.deckLayout(a.layout).faultAt;
  let hurt = -1;
  for (let i = 0; i < 10; i++) if (a.fault[i] !== S.NONE && a.fault[i] !== S.FIRE && dist(player, at[i]) < REACH) hurt = i;
  return hurt;
}

export function nearStation(state, player) {
  const spots = D.deckLayout(state.aboard.layout).spots;
  let near = -1;
  for (let i = 0; i <= D.HULL; i++) {
    if (dist(player, spots[i]) < (i < 10 ? REACH : 85) && (near < 0 || dist(player, spots[i]) < dist(player, spots[near]))) near = i;
  }
  return near;
}

export function nearCrop(state, player) {
  return D.deckLayout(state.aboard.layout).crops.findIndex(c => dist(player, c) < 85);
}

export function braced(state, player) {
  const { x, y } = player;
  return !canWalk(state, x - 16, y) || !canWalk(state, x + 16, y) || !canWalk(state, x, y - 16) || !canWalk(state, x, y + 16)
    || atSeat(state, player) || atDecon(state, player) || nearStation(state, player) >= 0 || nearCrop(state, player) >= 0
    || hurtNear(state, player) >= 0 || shutDoor(state, player) >= 0 || atWardrobe(state, player);
}

export function fixTime(state, room) {
  const a = state.aboard;
  const quick = (1 + 0.35 * a.level[S.REPAIR]) * (a.meal > 0 ? 1.5 : 1);
  return Math.trunc(FIX_TICKS * Math.max(100, a.hole[room]) / 100 / quick);
}

// ---- movement ----

/** You leave partly the way you aimed and partly straight out from whatever your boots were on, never quite true. */
function shove(state, player, wantX, wantY, force) {
  let outX = 0, outY = 0;
  for (let k = 0; k < 8; k++) {
    const q = k * Math.PI / 4;
    if (!canWalk(state, player.x + Math.cos(q) * 18, player.y + Math.sin(q) * 18)) {
      outX -= Math.cos(q);
      outY -= Math.sin(q);
    }
  }
  const out = Math.hypot(outX, outY);
  let x = wantX + (out > 0 ? outX / out * 0.8 : 0), y = wantY + (out > 0 ? outY / out * 0.8 : 0);
  if (out > 0 && Math.hypot(x, y) < 0.4) { x = outX; y = outY; }
  const angle = Math.atan2(y, x) + (nextRandom(state) - 0.5) * 0.6;
  player.vx = player.vx * 0.45 + Math.cos(angle) * force;
  player.vy = player.vy * 0.45 + Math.sin(angle) * force;
}

const axis = v => (v === 1 || v === -1 ? v : 0);
const busy = player => player.sitting > 0 || player.sleeping > 0;

/** This player's movement keys changed. A push is one shove per press: holding a key does nothing more. */
export function setKeys(state, player, c) {
  if (player.area !== 'deck') return;
  const keys = { x: axis(c.x), y: axis(c.y), e: c.e === true, shift: c.shift === true };
  const fresh = (keys.x !== 0 || keys.y !== 0) && (keys.x !== player.keys.x || keys.y !== player.keys.y);
  player.keys = keys;
  if (fresh && !keys.e && !busy(player) && !state.landed && braced(state, player)) {
    did(state, 'push');
    const length = Math.hypot(keys.x, keys.y);
    shove(state, player, keys.x / length, keys.y / length, (keys.shift ? 5.5 : 3.5) * (1 + 0.15 * state.aboard.level[S.BOOTS]));
  }
}

/** Bumping just beside a doorway or a corner eases you round it instead of bouncing you off. */
function slip(state, player, mx, my) {
  for (let k = 8; k <= 56; k += 8) {
    for (const side of [-1, 1]) {
      const ox = my !== 0 ? side : 0, oy = mx !== 0 ? side : 0;
      if (canWalk(state, player.x + mx + ox * k, player.y + my + oy * k) && canWalk(state, player.x + ox * 5, player.y + oy * 5)) {
        player.x += ox * 5;
        player.y += oy * 5;
        return true;
      }
    }
  }
  return false;
}

/** Down on a planet there is weight again: you walk about the deck. */
function walkAboard(state, player) {
  const { x: dx, y: dy, shift } = player.keys;
  const length = Math.hypot(dx, dy);
  const speed = shift ? 5 : 3;
  player.vx = length > 0 ? dx / length * speed : 0;
  player.vy = length > 0 ? dy / length * speed : 0;
  player.tumble = 0;
  player.moving = length > 0;
  if (!player.moving) return;
  player.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right');
  if (canWalk(state, player.x + player.vx, player.y)) player.x += player.vx;
  else slip(state, player, player.vx, 0);
  if (canWalk(state, player.x, player.y + player.vy)) player.y += player.vy;
  else slip(state, player, 0, player.vy);
}

function move(state, player) {
  if (busy(player) || player.scrub > 0) return;
  const a = state.aboard, deck = D.deckLayout(a.layout), { x: dx, y: dy, e } = player.keys;
  if (state.landed) return walkAboard(state, player);
  const length = Math.hypot(dx, dy);
  if (e && braced(state, player)) {
    player.vx = 0; // grab on and hold still
    did(state, 'grab');
    player.vy = 0;
  } else if (length > 0) { // the faintest suit puff out in the open
    player.vx += dx / length * 0.012;
    player.vy += dy / length * 0.012;
  }
  for (let i = 0; i < 10; i++) { // air rushing out of a breach drags you toward it
    if (e || a.fault[i] !== S.BREACH || !D.inside(deck.rooms[i], 0, player.x, player.y)) continue;
    const hx = deck.faultAt[i].x - player.x, hy = deck.faultAt[i].y - player.y, d = Math.hypot(hx, hy);
    if (d < 40 || d > 450) continue;
    const pull = 0.08 * Math.max(100, a.hole[i]) / 100 * (1 - d / 450);
    player.vx += hx / d * pull;
    player.vy += hy / d * pull;
  }
  if (canWalk(state, player.x + player.vx, player.y)) player.x += player.vx;
  else if (!slip(state, player, player.vx, 0)) player.vx *= -0.05;
  if (canWalk(state, player.x, player.y + player.vy)) player.y += player.vy;
  else if (!slip(state, player, 0, player.vy)) player.vy *= -0.05;

  player.moving = Math.hypot(player.vx, player.vy) > 0.4;
  if (player.moving) {
    player.face = Math.abs(player.vx) >= Math.abs(player.vy) ? (player.vx < 0 ? 'left' : 'right') : (player.vy < 0 ? 'up' : 'down');
  }
  player.tumble += player.vx * 0.35;
}

// ---- what E does ----

function useCrate(state, player) {
  if (state.systems.supplyCrates <= 0) {
    tell(player, 'NO CRATES. FABRICATE ONE IN STORAGE.');
    return false;
  }
  state.systems.supplyCrates--;
  return true;
}

/** What E would do at a console, for the prompt bar. */
export function actionName(state, s) {
  const a = state.aboard, g = state.systems;
  const j = S.jobAt(a, s);
  if (j >= 0) return `DUTY: ${S.JOB[a.job[j] - 1]}`;
  switch (s) {
    case D.HULL: return 'REPAIR HULL (1 CRATE)';
    case D.QUARTERS: return 'SLEEP';
    case D.GALLEY: return 'COOK A MEAL (2 FOOD)';
    case D.LAB: return 'UPGRADE THE SHIP';
    case D.CARGO: return 'BUILD A CRATE (3 PARTS)';
    case D.AIRLOCK: return 'CAST THE SALVAGE LINE';
    case D.BRIDGE: return 'OPEN THE STATUS BOARD';
    case D.NAV: return `AUTOPILOT ${a.navAssist ? 'OFF' : 'ON'}`;
    case D.SHIELDS: return 'RECHARGE SHIELDS (1 CRATE)';
    case D.LIFE: return a.filter < 60 && g.supplyCrates > 0 ? 'CHANGE AIR FILTER (1 CRATE)' : 'RECYCLE WATER (8 POWER)';
    case D.MED: return 'TREAT YOURSELF (1 CRATE)';
    case D.REACTOR: return `SET REACTOR TO ${a.reactor === 0 ? 'LOW' : a.reactor === 1 ? 'HIGH' : 'OFF'}`;
    case D.COOLANT: return a.coolant < 50 && g.supplyCrates > 0 ? 'TOP UP COOLANT (1 CRATE)' : `PUMP ${a.pumpOn ? 'OFF' : 'ON'}`;
    case D.FUEL: return 'REFUEL (1 CRATE)';
    case D.GREEN: return `GREENHOUSE ${g.greenhouseOn ? 'OFF' : 'ON'}`;
    default: return 'FABRICATE A CRATE (25 POWER)';
  }
}

function service(state, player, s) {
  const a = state.aboard, g = state.systems, say = text => tell(player, text);
  switch (s) {
    case D.BRIDGE: return; // the status board opens on the player's own screen
    case D.NAV:
      a.navAssist = !a.navAssist;
      if (!a.navAssist) state.target = null;
      return say(`AUTOPILOT STEERING ${a.navAssist ? 'ON.' : 'OFF.'}`);
    case D.SHIELDS:
      if (g.shield >= 100) return say(g.hull < 100 ? 'SHIELDS ARE FULL. THE HULL IS PATCHED AT THE CONSOLE MARKED HULL REPAIR.' : 'SHIELDS ARE AT FULL STRENGTH.');
      if (!useCrate(state, player)) return;
      g.shield = Math.min(100, g.shield + 50);
      state.timers.shield = 0;
      return say(`SHIELDS AT ${g.shield}%.`);
    case D.LIFE:
      if (a.filter < 60 && g.supplyCrates > 0) { g.supplyCrates--; a.filter = 100; return say('NEW AIR FILTER FITTED.'); }
      if (a.water >= 100) return say(a.filter < 60 ? 'THE FILTER NEEDS A CRATE, AND YOU HAVE NONE.' : 'WATER IS FULL AND THE FILTER IS FINE.');
      if (g.power < 8) return say('NOT ENOUGH POWER TO RUN THE RECYCLER.');
      g.power -= 8;
      a.water = Math.min(100, a.water + 30);
      return say(`WATER RECYCLED: ${a.water}%.`);
    case D.MED:
      if (g.crewHealth >= 100) return say('YOU ARE IN GOOD HEALTH.');
      if (!useCrate(state, player)) return;
      g.crewHealth = Math.min(100, g.crewHealth + 30);
      return say(`PATCHED UP: HEALTH ${g.crewHealth}%.`);
    case D.REACTOR:
      if (a.fault[D.REACTOR] !== S.NONE) return say('DEAL WITH THE EMERGENCY IN HERE FIRST.');
      if (a.heat >= 88 && a.reactor === 0) return say(`TOO HOT TO RESTART. LET IT COOL (${a.heat}).`);
      a.reactor = (a.reactor + 1) % 3;
      return say(`REACTOR ${a.reactor === 0 ? 'OFF: NO NEW POWER.' : a.reactor === 1 ? 'ON LOW: STEADY.' : 'ON HIGH: FAST CHARGE, RUNS HOT.'}`);
    case D.COOLANT:
      if (a.coolant < 50 && g.supplyCrates > 0) {
        g.supplyCrates--;
        a.coolant = Math.min(100, a.coolant + 60);
        return say(`COOLANT TOPPED UP: ${a.coolant}%.`);
      }
      a.pumpOn = !a.pumpOn;
      return say(`COOLANT PUMP ${a.pumpOn ? 'RUNNING.' : 'STOPPED: THE REACTOR WILL HEAT UP.'}`);
    case D.FUEL:
      if (g.fuel >= 100) return say('FUEL TANKS ARE FULL.');
      if (!useCrate(state, player)) return;
      g.fuel = Math.min(100, g.fuel + 45);
      state.timers.fuel = 0;
      return say(`FUEL AT ${g.fuel}%.`);
    case D.GREEN:
      g.greenhouseOn = !g.greenhouseOn;
      return say(`GREENHOUSE ${g.greenhouseOn ? 'ON: OXYGEN RECYCLING.' : 'OFF.'}`);
    default:
      if (g.supplyCrates >= 8) return say('THE HOLD IS FULL (8 CRATES).');
      if (g.power < 30) return say('THE FABRICATOR NEEDS 30 POWER.');
      g.power -= 25;
      g.supplyCrates++;
      return say(`FABRICATED A CRATE. CRATES: ${g.supplyCrates}.`);
  }
}

function useRoom(state, player, spot) {
  const a = state.aboard, g = state.systems, say = text => tell(player, text);
  switch (spot) {
    case D.HULL:
      if (g.hull >= 100) return say('THE HULL IS SOUND.');
      if (!useCrate(state, player)) return;
      g.hull = Math.min(100, g.hull + 40);
      state.timers.hull = 0;
      return say(`HULL PATCHED: ${g.hull}%.`);
    case D.QUARTERS:
      if (S.faults(a) > 0) return say('NOBODY SLEEPS WITH ALARMS RINGING.');
      if (a.tired > 0) return say(`NOT TIRED YET (${a.tired} S).`);
      player.sleeping = 1;
      player.vx = player.vy = 0;
      return say('STRAPPED INTO THE BUNK...');
    case D.GALLEY:
      if (a.food < 2) return say('A MEAL TAKES 2 FOOD: HARVEST THE GREENHOUSE.');
      if (a.meal > 120) return say('STILL FULL FROM THE LAST ONE.');
      a.food -= 2;
      a.meal = 180;
      g.crewHealth = Math.min(100, g.crewHealth + 25);
      return say(`A HOT MEAL. HEALTH ${g.crewHealth}%, AND REPAIRS GO FASTER FOR A WHILE.`);
    case D.CARGO:
      if (a.parts < 3) return say(`BUILDING A CRATE TAKES 3 PARTS. YOU HAVE ${a.parts}.`);
      if (g.supplyCrates >= 8) return say('THE HOLD IS FULL (8 CRATES).');
      a.parts -= 3;
      g.supplyCrates++;
      return say(`BUILT A CRATE. CRATES: ${g.supplyCrates}.`);
    case D.AIRLOCK:
      if (a.line > 0) return say(`STILL REELING THE LINE IN (${a.line} S).`);
      return; // casting it is a game on the player's own screen
  }
}

/** E tapped with nothing on fire. */
function use(state, player) {
  if (busy(player) || flameInReach(state, player) || hurtNear(state, player) >= 0 || shutDoor(state, player) >= 0 && !atSeat(state, player)) return;
  const a = state.aboard;
  if (startCycle(state, player)) return tell(player, 'DECONTAMINATION STARTED. STAY IN THE CHAMBER.');
  if (atSeat(state, player)) {
    if (state.landed) { // sitting down is how you lift off
      const problem = liftProblem(state);
      if (problem) return tell(player, problem);
      liftOff(state);
    }
    const seat = D.deckLayout(a.layout).seat;
    did(state, 'seat');
    did(state, 'back');
    Object.assign(player, { sitting: 1, x: seat.x, y: seat.y - 6, vx: 0, vy: 0, tumble: 0 });
    return tell(player, 'STRAPPED IN. TAKING THE CONTROLS...');
  }
  const crop = nearCrop(state, player);
  if (crop >= 0 && a.crop[crop] >= 100) {
    if (a.food >= S.MAX_FOOD) return tell(player, 'THE PANTRY IS FULL. COOK SOMETHING FIRST.');
    a.crop[crop] = 0;
    a.food++;
    return tell(player, `HARVESTED. FOOD: ${a.food}.`);
  }
  const s = nearStation(state, player);
  if (s === D.REACTOR) did(state, 'reactor');
  if (s === D.STORE) did(state, 'crate');
  if (s < 0) return tell(player, crop >= 0 ? `NOT RIPE YET: ${a.crop[crop]}%.` : 'WALK UP TO A CONSOLE FIRST.');
  if (S.jobAt(a, s) >= 0) return; // the duty is a game on the player's own screen
  if (s < 10) service(state, player, s);
  else useRoom(state, player, s);
}

/** Commands from a player on the deck. */
export function deckCommand(state, player, c) {
  const a = state.aboard, spots = D.deckLayout(a.layout).spots;
  switch (c.type) {
    case 'keys':
      setKeys(state, player, c);
      break;
    case 'use':
      use(state, player);
      break;
    case 'pipDoor': { // your Pip works the door it needs (once flight school has taught you doors)
      const d = D.deckLayout(a.layout).doors[c.door];
      if (!Number.isInteger(c.door) || !d || a.doorOpen[c.door] || toDoor(player, d) > 1200 || !pipMayOpen(state)) break;
      openDoor(a, c.door);
      break;
    }
    case 'finishJob': // won the duty's game
      if (Number.isInteger(c.slot) && a.job[c.slot] > 0 && dist(player, spots[S.JOB_AT[a.job[c.slot] - 1]]) < REACH + 60) tell(player, S.finishJob(state, c.slot));
      break;
    case 'fixShort':
      if (a.fault[c.room] === S.SHORT && hurtNear(state, player) >= 0) {
        S.fix(a, c.room);
        tell(player, `WIRING IN ${D.ROOM[c.room]} REPAIRED.`);
      }
      break;
    case 'castLine': {
      if (a.line > 0 || dist(player, spots[D.AIRLOCK]) > 140) break;
      a.line = 90;
      const g = state.systems, what = Math.floor(nextRandom(state) * 4);
      if (what === 0 && g.supplyCrates < 8) { g.supplyCrates++; tell(player, 'THE LINE BRINGS IN A SUPPLY CRATE.'); }
      else if (what === 1) { g.fuel = Math.min(100, g.fuel + 15); tell(player, 'THE LINE BRINGS IN A FUEL CELL.'); }
      else if (what === 2) { a.water = Math.min(100, a.water + 25); tell(player, 'THE LINE BRINGS IN A BLOCK OF ICE: WATER.'); }
      else { a.parts = Math.min(S.MAX_PARTS, a.parts + 2); tell(player, 'THE LINE BRINGS IN WRECKAGE: +2 PARTS.'); }
      break;
    }
    case 'buy':
      if (dist(player, spots[D.LAB]) < 140) tell(player, S.buy(a, c.upgrade));
      break;
  }
}

// ---- one tick ----

/** Hold-E work: spraying a fire, sealing a breach, opening a door. */
function work(state, player) {
  const a = state.aboard, e = player.keys.e;
  const hurt = hurtNear(state, player);
  const flame = e ? flameInReach(state, player) : null;
  player.spraying = null;
  if (flame) {
    player.fixing = -1;
    player.spraying = flame;
    if (S.spray(a, flame.x, flame.y) && !flameInReach(state, player)) tell(player, 'FIRE OUT HERE.');
    if (!braced(state, player)) { // the spray pushes you back
      const q = Math.atan2(flame.y - player.y, flame.x - player.x);
      player.vx -= Math.cos(q) * 0.03;
      player.vy -= Math.sin(q) * 0.03;
    }
  } else if (e && hurt >= 0 && a.fault[hurt] === S.BREACH) {
    if (player.fixing !== hurt) { player.fixing = hurt; player.fixT = 0; }
    if (++player.fixT >= fixTime(state, hurt)) {
      tell(player, `${S.FAULT[a.fault[hurt]]} IN ${D.ROOM[hurt]}: DEALT WITH.`);
      S.fix(a, hurt);
      player.fixing = -1;
    }
  } else player.fixing = -1;

  const door = e && player.fixing < 0 && !flame ? shutDoor(state, player) : -1;
  if (door !== player.opening) { player.opening = door; player.openT = 0; }
  if (player.opening >= 0 && ++player.openT >= doorTicks(state)) {
    did(state, 'door');
    openDoor(a, player.opening);
    player.opening = -1;
  }
}

function perils(state, player) {
  const a = state.aboard, at = D.deckLayout(a.layout).faultAt;
  const burning = S.nearestFire(a, player.x, player.y, 46);
  const hurt = burning || at.some((p, i) => a.fault[i] === S.BREACH && dist(player, p) < 46);
  if (!hurt) { player.scald = 0; return; }
  if (++player.scald % 30 === 1) {
    state.systems.crewHealth = Math.max(0, state.systems.crewHealth - 3);
    tell(player, burning ? 'YOU ARE BURNING! GET OUT OF THE FLAMES.' : 'THE VACUUM IS PULLING AT YOUR SUIT!');
  }
}

const SALVAGE = ['SUPPLY CRATE', 'FUEL CELL', 'WATER BAG', 'COOLANT CAN', 'SCRAP PARTS'];
export { SALVAGE };

/** Loose supplies adrift on the deck, worth going to find. */
function salvage(state, aboardNow) {
  const a = state.aboard, g = state.systems, deck = D.deckLayout(a.layout);
  if (a.salvage) a.salvage = a.salvage.filter(s => D.roomAt(deck, s.x, s.y) >= 0); // (an old save: from a ship with other rooms)
  const loose = () => {
    const pool = nextRandom(state) < 0.5 ? deck.sides : deck.mains;
    const r = pool[Math.floor(nextRandom(state) * pool.length)];
    a.salvage.push({ x: r.x + 60 + Math.floor(nextRandom(state) * (r.w - 120)), y: r.y + 90 + Math.floor(nextRandom(state) * (r.h - 130)), kind: Math.floor(nextRandom(state) * SALVAGE.length) });
  };
  if (!a.salvage) {
    a.salvage = [];
    for (let i = 0; i < 3; i++) loose();
  }
  if (a.salvage.length < 4 && ++a.salvageWait > 5400) { a.salvageWait = 0; loose(); }
  for (let i = a.salvage.length - 1; i >= 0; i--) {
    const s = a.salvage[i];
    const player = aboardNow.find(p => dist(p, s) <= 50);
    if (!player) continue;
    if (s.kind === 0 && g.supplyCrates >= 8) { tell(player, 'THE HOLD IS FULL: LEAVE THAT CRATE FOR LATER.'); continue; }
    if (s.kind === 0) g.supplyCrates++;
    else if (s.kind === 1) g.fuel = Math.min(100, g.fuel + 15);
    else if (s.kind === 2) a.water = Math.min(100, a.water + 20);
    else if (s.kind === 3) a.coolant = Math.min(100, a.coolant + 20);
    else a.parts = Math.min(S.MAX_PARTS, a.parts + 2);
    tell(player, `SALVAGED A ${SALVAGE[s.kind]}.`);
    a.salvage.splice(i, 1);
  }
}

/** A door shuts itself a few seconds after everyone has left it. With nobody on deck, every door is shut. */
function closeDoors(state, aboardNow) {
  const a = state.aboard, doors = D.deckLayout(a.layout).doors;
  let changed = false;
  doors.forEach((d, i) => {
    if (d.arch) { a.doorOpen[i] = true; a.doorAway[i] = 0; return; } // nothing to shut
    if (!a.doorOpen[i]) return;
    if (aboardNow.some(p => toDoor(p, d) < 230)) a.doorAway[i] = 0;
    else if (++a.doorAway[i] > 200 || aboardNow.length === 0) {
      a.doorOpen[i] = false;
      changed = true;
    }
  });
  if (changed) S.doorsChanged(a);
}

/** Somehow inside a wall (an old save, from a ship with other rooms): back to the bridge. */
function backAboard(state, player) {
  const deck = D.deckLayout(state.aboard.layout), { x, y } = player;
  if (D.roomAt(deck, x, y) >= 0 || deck.doors.some(d => D.inside(d, -30, x, y)) || (state.landed && inPassage(state, x, y))) return;
  const at = deck.stations[D.BRIDGE];
  Object.assign(player, { x: at.x, y: at.y + 60, vx: 0, vy: 0, through: null });
}

export function tickCrew(state) {
  const a = state.aboard, g = state.systems;
  const aboardNow = Object.values(state.players).filter(p => p.area === 'deck');
  for (const player of aboardNow) {
    backAboard(state, player);
    if (player.sitting > 0) {
      if (++player.sitting >= SIT_TICKS) { // strapped in: now at the controls
        still(player);
        player.area = 'seat';
        state.launched = true;
      }
      continue;
    }
    if (player.sleeping > 0) {
      if (S.faults(a) > 0) { player.sleeping = 0; tell(player, 'WOKEN BY THE ALARM!'); }
      else if (++player.sleeping > 150) {
        player.sleeping = 0;
        a.tired = 240;
        g.crewHealth = Math.min(100, g.crewHealth + 40);
        tell(player, `YOU SLEPT WELL: HEALTH ${g.crewHealth}%.`);
      }
      continue;
    }
    move(state, player);
    work(state, player);
    if (!player.bot) perils(state, player);
  }
  const still_ = Object.values(state.players).filter(p => p.area === 'deck');
  salvage(state, still_);
  closeDoors(state, still_);
}
