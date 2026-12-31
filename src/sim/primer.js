// PRIMER, the training planet (from Primer.java), and the way down to it: land, stand in the airlock's
// decontamination chamber, wait for the hatch, walk out. The crew share one set of lessons, tools and bag.
// No drawing, no input; the state is plain data.

import { movesCommand } from './moves.js';
import { took, winging, canReach, reached } from './worn.js';
import { grab, drag, drop, arm, holdTick, heldUp, asBefore, stow } from './longstrings.js';
import * as D from './deck.js';
import { skip as skipScene } from './works.js';
import { CINE } from './puppet.js';
import { leaving as threadLeaving, arriving as threadArriving } from './thread.js';
import { has as helperIs } from './helpers.js';
import { hoverCommand, outside, SPEEDS } from './hover.js';
import { goodTick } from './good.js';
import { useSwarm, tickSwarm, swift } from './swarmtool.js';
import { cut, ARENA } from './sparkking.js';
import { WORLDS, BUILT } from './worlds.js';
import { BAG_LIMIT, TOOL_LIMIT, CARGO_LIMIT, LAB, addToBag, earned, hasRoom, itemName } from './bag.js';
import { TOOL_ITEMS, TOOL_NAME as TIME_TOOL_NAME, TOOL_HOW as TIME_TOOL_HOW } from './tempustime.js';

export { BUILT };

export const MAP_W = 2800, MAP_H = 1400;
export const STATION = [[470, 660], [420, 640], [420, 640], [640, 660], [1240, 660], [1240, 660], [1420, 660], [1600, 660], [1600, 660], [1780, 660], [1900, 600], [2480, 600], [2560, 660]];
export const WALK = 0, ROCKET = 1, TOOLS = 2, NOTE = 3, SPRINT = 4, DETECT = 5, PICK = 6, BAG = 7, ANALYSE = 8, CRATE = 9, DANGER = 10, TELEPORT = 11, DONE = 12;
export const FLAG = { x: 1180, y: 700 }, CUBE = { x: 1480, y: 720 }, CRATE_AT = { x: 1840, y: 720 }, RING = { x: 2560, y: 720 };
export const YARD_X0 = 1960, YARD_X1 = 2400, GATE_X = 2420, BOT_X = (YARD_X0 + YARD_X1) / 2;
export const CRATE_TICKS = 90;
// Inventory.java and RocketInventory.java. The crew share one of each.
export { BAG_LIMIT, TOOL_LIMIT, CARGO_LIMIT, addToBag };
export const CUBE_ITEM = 'practice_cube';
export const TOOL_NAME = { bag: 'Bag', rocketfinder: 'Rocket detector', liquiddetector: 'Analysis tool', plateletswarm: 'Platelet swarm', marrowspear: 'Marrow spear', stillcharm: 'Stillcharm' };
export const isTool = t => Object.hasOwn(TOOL_NAME, t);
const DONE_SAYS = ['NICE WALKING!', "THE ROCKET'S CONSOLE!", 'TOOLS TAKEN OUT!', 'NOTEPAD: GOT IT!', 'SPRINTED!', 'IT POINTS HOME!',
  'PICKED UP!', 'BAG: GOT IT!', 'ANALYSING!', 'CRATE OPENED!', 'PAST THE SPARKBOT!', 'TELEPORTED!'];

const SPEED = 3, SPRINT_SPEED = 1.75;
const DECON_TICKS = 150, HATCH_TICKS = 60; // the spray, then the outer hatch
export const SCRUB_TICKS = DECON_TICKS, CYCLE_TICKS = DECON_TICKS + HATCH_TICKS;

const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
const say = (player, text) => { player.notice = text; player.noticeId++; };

// ---- the airlock ----

const { airlockRoom, farSideUp } = D;

/** The decontamination chamber, in front of the outer hatch. */
/** The analysis tool sets to work on one thing: some seconds, while you play. */
function startAnalysis(state, p, t) {
  p.analysingItem = t;
  p.analyseOf = p.analysing = Math.round(50 * (6 + state.tick % 12) / (earned(p, 'quick') ? 2 : 1));
}

export function deconSpot(layout) {
  const room = airlockRoom(layout);
  return { x: room.x + 330, y: farSideUp(room) ? room.y + 155 : room.y + room.h - 155, r: 100 };
}

/** The doorway in the outer wall. Walk into it, once it is open, and you are outside. */
export function hatchRect(layout) {
  const room = airlockRoom(layout), up = farSideUp(room);
  return { x: room.x + 330 - 55, y: up ? room.y + 14 : room.y + room.h - 84, w: 110, h: 70, up };
}

// ---- where the ship stands ----

// While landed, the deck and the ground are one place: planet = deck + (x, y). The ship lies off the edge of
// the course with the airlock's outer wall along that edge, so walking out of the hatch moves nothing.
export const HULL_EDGE = 40; // how far the ship's plating reaches past its rooms
const NORTH = 420, SOUTH = 980; // Primer's course edges
// where the doorway comes out: on Primer, at an edge of the course; elsewhere, at the planet's landing pad
const site = name => {
  const pad = WORLDS[name]?.pad;
  return pad ? { x: pad.x, north: pad.down ?? pad.y, south: pad.y } : { x: 300, north: NORTH, south: SOUTH };
};

export function shipPlace(state) {
  const room = airlockRoom(state.aboard.layout), up = farSideUp(room), at = site(state.landed);
  const edge = up ? room.y - HULL_EDGE : room.y + room.h + HULL_EDGE; // the hull's outer face, on the deck
  const ground = up ? at.south : at.north; // the same line, on the planet
  return {
    up, edge, ground, doorX: at.x, x: at.x - (room.x + 330), y: ground - edge,
    console: { x: at.x + 130, y: ground + (up ? -40 : 40) }, // the ship's outside console
  };
}

// Outside, the landed ship is only a compact hull on the ground: its hatch sits in the middle of the face on the
// ground line, and the hull reaches away from you. The full deck is drawn (and walked) only once you are inside.
export const HULL_W = 190, HULL_H = 110; // the outside footprint, in planet pixels

/** The ground the compact hull covers, on the planet. */
export function hullRect(place) {
  const x0 = place.doorX - HULL_W / 2, x1 = place.doorX + HULL_W / 2;
  return place.up ? { x0, x1, y0: place.ground, y1: place.ground + HULL_H } : { x0, x1, y0: place.ground - HULL_H, y1: place.ground };
}

/** Is this spot on the planet taken up by the ship? */
export function inHull(state, place, x, y) {
  const r = hullRect(place);
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
}

/** The way through the hull, from just inside the airlock to its outer face (deck coordinates). */
export function inPassage(state, x, y) {
  const layout = state.aboard.layout, room = airlockRoom(layout), place = shipPlace(state);
  if (Math.abs(x - (room.x + 330)) > 47) return false;
  return place.up ? y >= place.edge - 8 && y <= room.y + 30 : y >= room.y + room.h - 30 && y <= place.edge + 8;
}

export const atDecon =(state, player) => !!state.landed && player.area === 'deck' && near(player, deconSpot(state.aboard.layout), deconSpot(state.aboard.layout).r);

export const canStartCycle = (state, player) => atDecon(state, player) && !state.airlock && !state.hatch;

export function startCycle(state, player) {
  if (!canStartCycle(state, player)) return false;
  state.airlock = { t: 0 };
  return true;
}

// ---- landing and lifting off ----

function createPrimer() {
  return {
    step: 0, tutor: { x: STATION[0][0], y: STATION[0][1] }, pipGone: false, leaving: 0,
    tools: ['bag'], cargo: ['rocketfinder', 'liquiddetector'], bag: [], drops: [], // you start with only the bag
    cubeOut: false, analysing: 0, analyseOf: 0, analysingItem: null, known: [], // what the crew have analysed
    crate: 0, crateBroken: false, bot: { y: 700, v: 2.2 },
    last: null, // the lesson just finished: { text, tick }
  };
}

/** The ship is down: the engines stop and the crew come out of their seats. */
export function land(state, name) {
  state.landed = name;
  threadArriving(state, name);
  state.airlock = null;
  state.hatch = false;
  state.target = null;
  state.asking = null;
  Object.assign(state.ship, { speed: 0, throttle: 0 });
  state.primer ??= createPrimer(); // also holds the crew's tools, cargo and bag, wherever they are
  if (WORLDS[name]) {
    state.worlds[name] ??= WORLDS[name].create(state);
    const place = shipPlace(state);
    state.worlds[name].home = { x: place.doorX, y: place.ground + (place.up ? -24 : 24) }; // just outside the hatch
    for (const player of Object.values(state.players)) player.arrived = false;
    return;
  }
  const console = shipPlace(state).console;
  if (state.primer.step === WALK) Object.assign(state.primer.tutor, { x: STATION[0][0], y: STATION[0][1] });
  else if (state.primer.step >= DONE) Object.assign(state.primer.tutor, { x: console.x + 90, y: console.y });
}

/** SKIP TUTORIAL (Settings): Primer counts as finished, with its tools in your hands, and Pip stays away. */
export function skipTutorial(state) {
  if (state.school || state.progress.done.includes('Primer')) return;
  const p = (state.primer ??= createPrimer());
  for (const tool of p.cargo.filter(t => isTool(t))) {
    p.cargo.splice(p.cargo.indexOf(tool), 1);
    if (!p.tools.includes(tool)) p.tools.push(tool);
  }
  Object.assign(p, { step: DONE, pipGone: true, crateBroken: true });
  state.progress.done.push('Primer');
}

/** Is everything on this planet's notepad done? */
export function mayLeave(state) {
  if (state.progress.done.includes(state.landed) || state.progress.waived?.includes(state.landed)) return true; // finished before (or given up by auto play)
  return rowsLeft(state).length === 0;
}

/**
 * The notepad rows still open on this planet. A game begun in version 2.2 or later (progress.strict) counts EVERY row,
 * the optional ones too: you cannot lift off until the whole list is done. Rows of the Long Haul (4th item 'haul') never
 * hold you back, and an older save keeps the old rule (optional rows are not needed).
 */
export function rowsLeft(state, viewer) {
  const world = WORLDS[state.landed];
  if (!world) return !state.primer || state.primer.step >= DONE ? [] : [['FINISH PIP\'S LESSONS']];
  const strict = !!state.progress.strict || !!state.auto?.strict;
  return world.objectives(state.worlds[state.landed], viewer).filter(([, done, extra, kind]) => !done && kind !== 'haul' && (strict || !extra));
}

/** Why the ship cannot leave yet, or null. */
export function liftProblem(state) {
  if (Object.values(state.players).some(p => p.area === 'planet' && !p.bot)) return 'WAIT: CREW ARE STILL OUTSIDE.';
  if (mayLeave(state)) return null;
  if (state.landed === 'Primer') return "FINISH PIP'S LESSONS BEFORE LIFTING OFF.";
  const left = rowsLeft(state);
  const first = left.slice(0, 3).map(r => String(r[0]).replace(/\s+/g, ' ').slice(0, 48)).join(' / ');
  return `FINISH EVERYTHING ON THE NOTEPAD FIRST (${left.length} LEFT): ${first}${left.length > 3 ? ' ...' : ''}`;
}

export function liftOff(state) {
  if (!state.progress.done.includes(state.landed)) state.progress.done.push(state.landed);
  threadLeaving(state, state.landed);
  state.landed = null;
  state.airlock = null;
  state.hatch = false;
}

// ---- on the ground ----

/** Hedge, crate, fences, the gate and the rocket. */
export function solid(primer, x, y, console) {
  if (x < 160 || y < NORTH || x > MAP_W - 160 || y > SOUTH) return true;
  if (primer.king && x > ARENA.x0 - 40) return false; // the yard is cleared for the fight: no fences, no gate
  if (!primer.crateBroken && Math.abs(x - CRATE_AT.x) < 30 && y > CRATE_AT.y - 20 && y < CRATE_AT.y + 6) return true;
  if (Math.abs(x - YARD_X0) < 8 && (y < 600 || y > 800)) return true;
  if (Math.abs(x - GATE_X) < 10 && (primer.step < DANGER || y < 600 || y > 800)) return true; // (open, it is open only in the middle)
  return Math.hypot(x - console.x, (y - console.y) * 1.6) < 20;
}

export const atRocket = (state, player) => near(player, shipPlace(state).console, 80);

/** A storm or a knock may move you, but not into the ship: you slide round its hull. Riders fly over it. */
function keepOffShip(state, player, was) {
  if (player.area !== 'planet' || player.ride !== undefined && player.ride !== null) return;
  const place = shipPlace(state);
  if (!inHull(state, place, player.x, player.y) || inHull(state, place, was.x, was.y)) return;
  if (!inHull(state, place, player.x, was.y)) player.y = was.y;
  else if (!inHull(state, place, was.x, player.y)) player.x = was.x;
  else Object.assign(player, was);
}

/** Through the hull and onto the ground, without moving a pixel. */
function stepOut(state, player, place) {
  const first = !player.beenOut;
  Object.assign(player, {
    beenOut: true, deep: undefined, area: 'planet', x: player.x + place.x, y: player.y + place.y, vx: 0, vy: 0, tumble: 0,
    stamina: 1, winded: false, frozen: 0, zapped: 0, hidNotes: false, bagSeen: false, sprinted: false,
  });
  if (first && state.landed === 'Primer') say(player, 'PRIMER.  WALK: WASD / ARROWS.  E USES THINGS.');
  const world = WORLDS[state.landed];
  if (world && !player.arrived) {
    player.arrived = true;
    world.arrive(state, state.worlds[state.landed], player);
  }
}

/** Set down just outside the hatch, from wherever on the deck you were (hovermode's VISIT). */
export function putOutside(state, player) {
  const place = shipPlace(state);
  Object.assign(player, { area: 'deck', x: place.doorX - place.x, y: place.ground + (place.up ? -40 : 40) - place.y });
  stepOut(state, player, place);
}

/** And back in the same way. The scrub waits for you in the chamber. */
function stepIn(state, player, x, y) {
  const place = shipPlace(state);
  Object.assign(player, { area: 'deck', x: x - place.x, y: y - place.y, vx: 0, vy: 0, tumble: 0, dirty: true });
}
function finish(state, lesson) {
  const p = state.primer;
  if (p.step !== lesson) return;
  p.last = { text: DONE_SAYS[lesson], tick: state.tick };
  p.step++;
  p.crate = 0;
}

/** Commands from a player standing on Primer. */
export function primerCommand(state, player, c) {
  if (movesCommand(state, player, c)) return; // the abilities (moves.js) work on every planet
  // E beside a plant or object that has been moved works as it did where it came from
  if (c.type === 'use' && !player.reach && player.area === 'planet' && asBefore(state, player, () => primerCommand(state, player, c))) return;
  const p = state.primer;
  const world = WORLDS[state.landed];
  // the three aliens and the places below them have first say on E; down there, the planet's own keys do nothing
  if (player.deep && !['keys', 'drop', 'analyze', 'wear', 'bag'].includes(c.type)) return;
  if (world?.command?.(state, state.worlds[state.landed], player, c)) return;
  if (world && c.type === 'use' && (c.past || !p.drops.some(d => d.on === state.landed && near(player, d, 55)))) { // past: auto play, reaching over what lies there
    world.use(state, state.worlds[state.landed], player);
    return;
  }
  switch (c.type) {
    case 'swarm': // G: the Planet Clump, on any planet
      useSwarm(state, player);
      break;
    case 'wear':
      if (took(state)) { player.worn = !player.worn; delete player.fly; say(player, `${took(state).toUpperCase()} ${player.worn ? 'ON' : 'OFF'}`); }
      break;
    case 'keys': {
      const axis = v => (v === 1 || v === -1 ? v : 0);
      player.keys = { x: axis(c.x), y: axis(c.y), e: c.e === true, shift: c.shift === true };
      break;
    }
    case 'console': // the rocket's console, or its cargo, was opened
      finish(state, ROCKET);
      break;
    case 'cargoClosed':
      if (p.tools.includes('rocketfinder') && p.tools.includes('liquiddetector')) finish(state, TOOLS);
      break;
    case 'takeOut': { // out of the rocket's cargo
      const t = p.cargo[c.i];
      if (t === undefined) break;
      if (isTool(t)) {
        if (p.tools.length >= TOOL_LIMIT) return say(player, 'All three tool slots are full.');
        if (p.tools.includes(t)) break;
        p.tools.push(t);
      } else if (!addToBag(p, t)) return say(player, p.tools.includes('bag') ? 'Your sample bag is full.' : 'Your bag is in the cargo. Take it first.');
      p.cargo.splice(c.i, 1);
      break;
    }
    case 'storeTool': {
      const t = p.tools[c.i];
      if (t === undefined) break;
      if (p.cargo.length >= CARGO_LIMIT) return say(player, 'Rocket cargo is full.');
      if (t === 'bag' && p.bag.length > 0) return say(player, 'Empty the bag before you leave it here.');
      p.tools.splice(c.i, 1);
      p.cargo.push(t);
      break;
    }
    case 'storeItem':
      if (p.bag[c.i] === undefined) break;
      if (p.cargo.length >= CARGO_LIMIT) return say(player, 'Rocket cargo is full.');
      p.cargo.push(...p.bag.splice(c.i, 1));
      break;
    case 'craft': { // from the research page: the time tools and the Stillcharm, out of the bag
      if (c.recipe === 4) { // the Chronoheart, from the Hollow Heart, the Pause's flesh and a Glowling
        const parts = ['hollow_heart', 'pause_flesh', 'glowling'];
        if (!parts.every(id => p.bag.includes(id))) return say(player, 'Need the Hollow Heart, 1 Pause Flesh and 1 Glowling in the bag.');
        for (const id of parts) p.bag.splice(p.bag.indexOf(id), 1);
        p.bag.push('chronoheart');
        say(player, "The heart beats. Chronoheart made! Carry it to the fountain in Ysmere's square.");
        break;
      }
      const need = c.recipe === 3 ? ['spire_wood', 'time_fragment', 'rime_crystal'] : TOOL_ITEMS[c.recipe - 5];
      if (!need) break;
      p.timeTools ??= [false, false, false, false];
      if (c.recipe === 3 && (p.tools.includes('stillcharm') || p.tools.length >= TOOL_LIMIT)) return say(player, 'Your carried tool slots are full.');
      if (c.recipe >= 5 && p.timeTools[c.recipe - 5]) return say(player, 'You already have it.');
      if (!need.every(id => p.bag.includes(id))) return say(player, `Need ${need.map(id => `1 ${itemName(id).toLowerCase()}`).join(', ')} in the bag.`);
      for (const id of need) p.bag.splice(p.bag.indexOf(id), 1);
      if (c.recipe === 3) p.tools.push('stillcharm');
      else p.timeTools = p.timeTools.map((has, k) => has || k === c.recipe - 5);
      say(player, c.recipe === 3 ? 'Stillcharm made! Press X during a frozen moment to end it.'
        : `${TIME_TOOL_NAME[c.recipe - 5]} made! It hangs on your time belt: ${TIME_TOOL_HOW[c.recipe - 5]} time.`);
      break;
    }
    case 'drop': // it lies at your feet until someone picks it up with E
      if (p.bag[c.i] !== undefined) p.drops.push({ type: p.bag.splice(c.i, 1)[0], on: state.landed, x: player.x + 12, y: player.y + 14 });
      break;
    case 'hint': // the planet's one notepad hint is spent
      if (state.landed && !(p.hinted ??= []).includes(state.landed)) p.hinted.push(state.landed);
      break;
    case 'note':
      if (p.step !== NOTE) break;
      if (!c.shown) player.hidNotes = true;
      else if (player.hidNotes) finish(state, NOTE);
      break;
    case 'detector':
      if (p.tools.includes('rocketfinder')) finish(state, DETECT);
      break;
    case 'bag':
      if (p.step !== BAG) break;
      if (c.open) player.bagSeen = true;
      else if (player.bagSeen) finish(state, BAG);
      break;
    case 'analyze': {
      if (!p.tools.includes('liquiddetector')) break;
      if (c.all) { p.analyseAll = true; break; } // one after another, while you play
      const t = p.bag[c.i];
      if (t === undefined || isTool(t) || p.known.includes(t) || p.analysing > 0) break;
      startAnalysis(state, p, t);
      finish(state, ANALYSE);
      break;
    }
    case 'grab': grab(state, player, c); break; // the mask's long strings (longstrings.js)
    case 'drag': drag(state, player, c); break;
    case 'letgo': drop(state, player, barred); break; // ('drop' is the bag's)
    case 'arm': arm(state, player, c, barred); break;
    case 'skipScene': { // Q: past the cutscene that is playing
      if (state.landed === 'Stormloom' && state.worlds?.Stormloom) skipScene(state.worlds.Stormloom);
      const b = state.worlds?.Empyrean?.puppet;
      if (b?.cine !== undefined && player.puppet) b.cine = CINE;
      break;
    }
    case 'stow': stow(state, player); break;
    case 'use': {
      if (state.landed === 'Primer' && cut(state, player)) break;
      const drop = p.drops.findIndex(d => d.on === state.landed && near(player, d, 55));
      if (p.step >= PICK && p.cubeOut && near(player, CUBE, 55)) {
        if (addToBag(p, CUBE_ITEM)) {
          p.cubeOut = false;
          finish(state, PICK);
        }
      } else if (drop >= 0) {
        if (addToBag(p, p.drops[drop].type)) p.drops.splice(drop, 1);
      } else if (p.step >= TELEPORT && near(player, RING, 55)) {
        const { console } = shipPlace(state);
        Object.assign(player, { x: console.x - 70, y: console.y });
        say(player, 'TELEPORTED TO THE SHIP.');
        if (p.step === TELEPORT) {
          finish(state, TELEPORT);
          p.tutor = { x: console.x + 90, y: console.y };
        }
      }
      break;
    }
  }
}
const WING_PUSH = 0.3; // how much faster every tick of flying makes you

function walk(state, player) {
  const p = state.primer;
  const { x: kx, y: ky, shift } = player.keys;
  if (heldUp(state, player) || player.hop) { player.moving = false; return; } // up on somebody's strings, or in mid-air
  if (player.frozen > 0) player.frozen--;
  const worn = player.power?.kind; // floating or in a second skin (moves.js)
  const free = !!worn || !!WORLDS[state.landed]?.free?.(state.worlds[state.landed], player); // some fights, and the ray, go any of 8 ways
  const dx = (ky !== 0 && !free) || player.frozen > 0 ? 0 : kx; // else one direction at a time, as in the game
  const dy = player.frozen > 0 ? 0 : ky;
  player.moving = dx !== 0 || dy !== 0;
  let speed = SPEED;
  if (player.moving && shift && !player.winded && player.stamina > 0) {
    speed *= SPRINT_SPEED * (player.puppet ? (player.puppet.slip > 0 ? 1.6 : 1.25) : 1); // faster against the last boss, and fastest just after tearing free
    player.stamina -= earned(state.primer, 'breath') ? 1 / 720 : 1 / 360; // (what analysing earned)
    if (player.stamina <= 0) { player.stamina = 0; player.winded = true; }
  } else {
    player.stamina = Math.min(1, player.stamina + 1 / 180);
    if (player.winded && player.stamina >= 0.35) player.winded = false;
  }
  const world = WORLDS[state.landed];
  const hover = player.hover?.on ? player.hover : null;
  if (hover) {
    speed = SPEED * SPEEDS[hover.speed];
    player.stamina = 1;
    player.winded = false;
    player.frozen = 0;
  } else if (player.moving && worn !== 'float') speed *= world?.speed?.(state.worlds[state.landed], player) ?? 1; // ground that drags at you
  if (worn) speed *= worn === 'float' ? 1.2 : 1;
  if (state.primer.bag.includes('null_heart')) speed *= 1.3; // the Heart of Null
  speed *= swift(player); // the Planet Clump, spread
  if (!state.auto && !hover && !player.puppet) speed *= 1 + 0.08 * earned(state.primer, 'legs'); // what analysing earned
  if (!player.bot && helperIs(state, 'lusk')) speed *= 1.15; // a Lusk sets the pace
  if (!hover && worn !== 'float' && (winging(state, player) || world?.wings?.(state.worlds[state.landed]))) return fly(state, player, dx, dy);
  delete player.fly;
  // heavy water: you are slow to get going, slow to turn and slow to stop
  const grip = hover || worn ? 0 : world?.heavy?.(state.worlds[state.landed], player) ?? 0;
  if (!grip) delete player.drift;
  if (!player.moving && !player.drift) return;
  if (player.moving) player.face = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right';
  const step = dx && dy ? speed * Math.SQRT1_2 : speed; // no faster cornerwise
  let x = player.x + dx * step, y = player.y + dy * step;
  if (grip) {
    const v = player.drift ??= { x: 0, y: 0 };
    v.x = player.frozen > 0 ? 0 : v.x + (dx * step - v.x) * grip;
    v.y = player.frozen > 0 ? 0 : v.y + (dy * step - v.y) * grip;
    if (!player.moving && Math.hypot(v.x, v.y) < 0.15) { delete player.drift; return; }
    x = player.x + v.x;
    y = player.y + v.y;
  }
  if (worn !== 'float') [x, y] = world?.slide?.(state.worlds[state.landed], player, x, y) ?? [x, y]; // along a round wall, not stuck on it
  const place = shipPlace(state);
  // in through the open hatch
  if (state.hatch && (player.ride ?? null) === null && Math.abs(x - place.doorX) <= 47 && (place.up ? y > place.ground : y < place.ground) && Math.abs(y - place.ground) < 30) { // (not on the back of a floater)
    stepIn(state, player, x, y);
    return;
  }
  // flying goes anywhere (indoors, past the map's edge, the room's own walls still hold)
  const aloft = worn === 'float' && !(world && player.x > world.mapW);
  const blocked = hover || aloft ? (a, b) => outside(state.landed, a, b) : world
    ? (a, b) => world.solid(state.worlds[state.landed], a, b, player) || inHull(state, place, a, b) || Math.hypot(a - place.console.x, (b - place.console.y) * 1.6) < 20
    : (a, b) => solid(p, a, b, place.console);
  const dxs = x - player.x, dys = y - player.y, parts = Math.max(1, Math.ceil(Math.max(Math.abs(dxs), Math.abs(dys)) / 8)); // nothing is stepped through
  for (let i = 0; i < parts; i++) {
    if (!blocked(player.x + dxs / parts, player.y)) player.x += dxs / parts;
    else if (player.drift) player.drift.x = 0; // run up against something: no way left on you into it
    if (!blocked(player.x, player.y + dys / parts)) player.y += dys / parts;
    else if (player.drift) player.drift.y = 0;
  }
}

/**
 * On wings: holding a way speeds you up, for as long as you like, with no top speed; letting go glides to a stop, and
 * holding the other way brakes. Long steps are taken a little at a time, so that nothing is flown through.
 */
function fly(state, player, dx, dy) {
  const world = WORLDS[state.landed], ws = state.worlds[state.landed], place = shipPlace(state);
  const v = player.fly ??= { x: 0, y: 0 };
  const push = (speed, way) => {
    if (way === 0) return Math.abs(speed) < 0.4 ? 0 : speed * 0.95;
    if (speed * way < 0) return speed * 0.9 + way * WING_PUSH;
    return Math.abs(speed) < SPEED ? way * SPEED : speed + way * WING_PUSH;
  };
  v.x = push(v.x, dx);
  v.y = push(v.y, dy);
  if (player.frozen > 0) v.x = v.y = 0;
  if (!v.x && !v.y) return;
  player.moving = true;
  if (dx || dy) player.face = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right';
  const air = winging(state, player) ? { ...player, sky: true, airborne: true } : player; // god wings carry you over water and the void
  const blocked = barred(state, air);
  const steps = Math.ceil(Math.max(Math.abs(v.x), Math.abs(v.y)) / 12);
  const sx = v.x / steps, sy = v.y / steps;
  for (let i = 0; i < steps; i++) {
    if (state.hatch && Math.abs(player.x + sx - place.doorX) <= 47 && (place.up ? player.y + sy > place.ground : player.y + sy < place.ground) && Math.abs(player.y + sy - place.ground) < 30) {
      delete player.fly;
      stepIn(state, player, player.x + sx, player.y + sy);
      return;
    }
    if (v.x) { if (blocked(player.x + sx, player.y)) v.x = 0; else player.x += sx; }
    if (v.y) { if (blocked(player.x, player.y + sy)) v.y = 0; else player.y += sy; }
  }
}

/** Where this player cannot be, on whatever ground the ship stands on. */
function barred(state, player) {
  const world = WORLDS[state.landed], ws = state.worlds[state.landed], place = shipPlace(state);
  return world ? (a, b) => world.solid(ws, a, b, player) || inHull(state, place, a, b) || Math.hypot(a - place.console.x, (b - place.console.y) * 1.6) < 20
    : (a, b) => solid(state.primer, a, b, place.console);
}

/** Whoever holds E beside a moved plant or object holds it where it came from while the planet takes its turn. */
function pulling(state, out, tick) {
  const pull = i => {
    const player = out[i];
    if (!player) return tick();
    if (!player.keys?.e || !asBefore(state, player, () => pull(i + 1))) pull(i + 1);
  };
  pull(0);
}
/** One tick of the ship standing on a planet. */
export function tickLanded(state) {
  if (state.airlock) {
    if (++state.airlock.t >= CYCLE_TICKS) {
      state.airlock = null;
      state.hatch = true;
      for (const player of Object.values(state.players)) {
        if (player.area === 'deck') say(player, 'THE OUTER HATCH IS OPEN. WALK OUT THROUGH IT.');
      }
    }
  }
  const place = shipPlace(state), spot = deconSpot(state.aboard.layout);
  for (const player of Object.values(state.players)) {
    if (player.scrub > 0) player.scrub--;
    if (player.area !== 'deck') continue;
    if (player.dirty && near(player, spot, 75)) {
      player.dirty = false;
      player.scrub = SCRUB_TICKS;
      say(player, 'DECONTAMINATING...');
    }
    // past the hull's outer face is the planet
    if (state.hatch && !(player.scrub > 0) && inPassage(state, player.x, player.y)
      && (place.up ? player.y < place.edge : player.y > place.edge)) stepOut(state, player, place);
  }

  const p = state.primer;
  const out = Object.values(state.players).filter(pl => pl.area === 'planet');
  if (p.analyseAll && !(p.analysing > 0)) {
    const t = p.tools.includes('liquiddetector') && p.bag.find(q => !isTool(q) && !p.known.includes(q));
    if (t) startAnalysis(state, p, t);
    else delete p.analyseAll;
  }
  if (p.analysing > 0) {
    const item = p.analysingItem, name = itemName(item);
    const stopped = !p.tools.includes('liquiddetector') ? 'Analysis stopped: the analysis tool is gone.'
      : !p.bag.includes(item) ? `Analysis stopped: the ${name.toLowerCase()} left your bag.` : null;
    if (stopped) p.analysing = 0;
    else if (--p.analysing === 0) {
      p.known.push(item);
      if (state.aboard) state.aboard.parts = (state.aboard.parts ?? 0) + 1;
    }
    const won = LAB.find(([at]) => at === p.known.length);
    if (stopped || p.known.includes(item)) for (const player of Object.values(state.players)) say(player, stopped ?? (won ? `${name.toUpperCase()} ANALYSED. FIND ${won[0]}: ${won[2]}!` : `Analysis done: ${name}. +1 ship part.`));
  }
  // what did not fit lies at your feet, and goes in by itself when you stand there with room for it
  for (const player of out) {
    if (player.spilt > 0 && --player.spilt === 0) {
      delete player.spilt;
      if (p.drops.some(d => d.spilt && d.on === state.landed)) say(player, p.tools.includes('bag') ? 'YOUR BAG IS FULL: IT LIES ON THE GROUND. MAKE ROOM (F) AND IT GOES IN' : 'YOU HAVE NO BAG WITH YOU: IT LIES ON THE GROUND');
    }
    const i = p.drops.findIndex(d => d.spilt && d.on === state.landed && near(player, d, 55) && hasRoom(p, d.type));
    if (i >= 0) addToBag(p, p.drops.splice(i, 1)[0].type);
  }
  goodTick(state, out);  const world = WORLDS[state.landed];
  if (world) {
    for (const player of out) {
      tickSwarm(state, player);
      walk(state, player);
      if (player.area !== 'planet' || player.deep || player.power?.kind === 'float' || heldUp(state, player)) continue; // that step took you inside, or you hang in the air
      const was = { x: player.x, y: player.y };
      world.walked(state, state.worlds[state.landed], player);
      if (!player.hover?.on) keepOffShip(state, player, was);
    }
    const flyers = out.filter(p => p.power?.kind === 'float').map(p => [p, p.x, p.y]);
    pulling(state, out, () => world.tick?.(state, state.worlds[state.landed], out.filter(p => p.area === 'planet' && !p.deep)));
    for (const [p, x, y] of flyers) if (p.power?.kind === 'float' && p.area === 'planet' && !p.deep && !p.ride && !p.launch && !p.sky && (p.x !== x || p.y !== y)) { p.x = x; p.y = y; } // nothing on the ground shoves a flyer, and nothing sends one back
    holdTick(state, barred);
    return;
  }
  p.king = null; // (Primer's final boss has been taken out; old saves may still hold him)
  // Pip slips you another cube if you have lost yours before analysing it
  if (p.step === ANALYSE && !p.bag.includes(CUBE_ITEM) && !p.known.includes(CUBE_ITEM) && state.tick % 200 === 0) addToBag(p, CUBE_ITEM);

  // Pip walks to where the lesson is
  const [tx, ty] = p.step >= DONE ? [place.console.x + 90, place.console.y] : STATION[p.step];
  const d = Math.hypot(tx - p.tutor.x, ty - p.tutor.y);
  if (d > 2) {
    p.tutor.x += (tx - p.tutor.x) / d * Math.min(d, 3.2);
    p.tutor.y += (ty - p.tutor.y) / d * Math.min(d, 3.2);
  }
  if (p.step >= DONE && !p.pipGone && out.length > 0 && ++p.leaving > 500) p.pipGone = true;

  // the sparkbot sweeps the yard
  p.bot.y += p.bot.v;
  if (p.bot.y < 470 || p.bot.y > 940) p.bot.v = -p.bot.v;

  // as in the game, these two count whenever they are true, even if you got there before the lesson
  if (p.step === PICK && p.bag.includes(CUBE_ITEM)) finish(state, PICK);
  if (p.step === ANALYSE && p.tools.includes('liquiddetector') && (p.analysing > 0 || p.known.includes(CUBE_ITEM))) finish(state, ANALYSE);
  if (p.step === PICK && !p.cubeOut) p.cubeOut = true;
  let holding = false;
  for (const player of out) {
    walk(state, player);
    if (player.zapped > 0) player.zapped--;
    else if (!player.hover?.on && !heldUp(state, player) && near(player, { x: BOT_X, y: p.bot.y }, 80)) {
      Object.assign(player, { zapped: 60, frozen: 30, x: YARD_X0 - 40, y: 700 });
      say(player, "ZAPPED! BACK TO THE YARD'S START.");
    }
    if (p.step === WALK && near(player, { x: p.tutor.x, y: p.tutor.y + 30 }, 90)) finish(state, WALK);
    if (player.stamina < 0.92) player.sprinted = true;
    if (p.step === SPRINT && near(player, FLAG, 60)) {
      if (player.sprinted) finish(state, SPRINT);
      else if (state.tick % 60 === 0) say(player, 'TRY IT AGAIN HOLDING SHIFT OR SPACE.');
    }
    if (p.step === CRATE && player.keys.e && near(player, { x: CRATE_AT.x, y: CRATE_AT.y + 24 }, 60)) holding = true;
    if (p.step === DANGER && player.x > GATE_X + 14) finish(state, DANGER);
  }
  holdTick(state, barred);
  if (p.step === CRATE) {
    p.crate = holding ? p.crate + 1 : Math.max(0, p.crate - 2);
    if (p.crate >= CRATE_TICKS) {
      p.crateBroken = true;
      addToBag(p, CUBE_ITEM);
      finish(state, CRATE);
    }
  }
}
