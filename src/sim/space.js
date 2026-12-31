// The space flight simulation (from Game.java and SpeedControl.java).
//
// Nothing here touches the page, the keyboard, the mouse or the clock. The state is plain JSON-safe data,
// it changes only in step(), and step() takes the players' wishes as a list of command objects. A server
// can later own the state, run step() itself and receive the commands from clients.

import { movesTick, movesCommand } from './moves.js';
import { arkCommand, arkTick } from './ark.js';
import { storyTick } from './story.js';
import { nextRandom } from './rng.js';
import { planetPos, planetsOut, level, label, canFold } from './starchart.js';
import { outfitFree, dress, newPlayer, tell, startOnBridge, goAboard, atWardrobe, deckCommand, tickCrew } from './crew.js';
import { cleanName, cleanChat, displayName } from './names.js';
import { BOT_ID, tickBot, botHear } from './bot.js';
import { helperOf } from './helpers.js';
import { setAutoplay, tickAutoplay } from './autoplay.js';
import { recallTick } from './sparkking.js';
import { tickWork } from './work.js';
import { createAboard, resetSystems, tickShip, breakOut, die, sheltered, BREACH } from './shipsim.js';
import { BUILT, land, tickLanded, primerCommand } from './primer.js';
import { EVENT, CLIENT_DOES, did, canSkip } from './school.js';
import { hoverCommand } from './hover.js';
import { ignite, fix, doorsChanged, FIRE } from './shipsim.js';
import { GREEN, STORE } from './deck.js';

export const TICK_MS = 20; // Greenfoot ran act() 50 times a second
export const VIEW_W = 960;
export const VIEW_H = 640;

export const MIN_SPEED = 0;
export const MAX_SPEED = 50;
export const KEY_STEP = 0.5;
const DRIFT_SPEED = 2;
const SPACE_SCALE = 0.06;
const TURN_RATE = 0.08;
const NEEDLE_RATE = 0.08;
const EDGE = 260000;
const MINUTE = 60000;
const NEAREST = 18000, PER_MINUTE = 22000; // space pixels: a trip is a minute to the nearest world, ten to the farthest
export const tripMs = distance => Math.round(MINUTE * Math.max(1, Math.min(10, 1 + (distance - NEAREST) / PER_MINUTE)));
const LAST_LOOK_MS = 20000; // the planet you are bound for only comes into sight this long before you get there
const FULL_SPEED_RATE = 1.25; // at full speed the countdown runs this many times as fast
const PULL_UP = 200;

export const HOST_ID = 1; // also the only player in single player

export function addPlayer(state, id, outfit) {
  if (state.players[id]) return;
  state.players[id] = newPlayer(id);
  dress(state, state.players[id], outfit);
  if (state.landed) goAboard(state, state.players[id]); // joining a ship that is already down
  else startOnBridge(state, state.players[id]);
}

/** Your helper (the alien you took along, or BOLT) comes aboard or leaves (single player). */
export function setBot(state, on) {
  if (state.school) return;
  const bot = state.players[BOT_ID], who = helperOf(state);
  if (bot && !on) return removePlayer(state, BOT_ID);
  if (!on || bot && bot.kind === who.id) return;
  if (!bot) addPlayer(state, BOT_ID, 6);
  Object.assign(state.players[BOT_ID], { name: who.name, kind: who.id, bot: true });
  tell(state.players[HOST_ID], `${who.name} IS ABOARD. PRESS T TO ASK FOR THINGS, FLYING TOO (SAY HELP).`);
}

/** What a player says they are called and would like to wear. */
export function introduce(state, id, outfit, name) {
  const player = state.players[id];
  if (!player) return;
  dress(state, player, outfit);
  player.name = cleanName(name);
}

export function removePlayer(state, id) {
  delete state.players[id];
  dropEmptySeatQuestion(state);
}

const seated = state => Object.values(state.players).some(p => p.area === 'seat');
const piloted = state => seated(state) || state.players[BOT_ID]?.atHelm === true; // BOLT can fly too

/** A landing question nobody is left to answer is forgotten. */
function dropEmptySeatQuestion(state) {
  if (state.asking && !seated(state)) state.asking = null;
}

export function createSpaceState({ unlockAll = false, seed = 1, outfit = 0 } = {}) {
  const state = {
    phase: 'playing', // or 'lobby': waiting for the host to start
    players: {}, // everyone is aboard the one ship
    chat: [], // the last few messages: { n, id, name, text, tick }
    chatCount: 0,
    aboard: createAboard((seed >>> 0) % 1000000),
    launched: false, // false until someone first takes the pilot seat

    timeMs: 0,
    tick: 0,
    rngSeed: seed | 0,
    progress: { done: [], unlockAll, strict: true },
    ship: { x: 0, y: 0, dirX: 1, dirY: 0, wantX: 1, wantY: 0, speed: 0, throttle: 0 },
    systems: { oxygen: 100, power: 100, hull: 100, crewHealth: 100, fuel: 100, shield: 100, supplyCrates: 2, greenhouseOn: true },
    timers: { oxygen: 0, power: 0, hull: 0, crew: 0, fuel: 0, greenhouse: 0, shield: 0 },
    landed: null, // the planet the ship is standing on
    airlock: null, // the decontamination cycle, while it runs
    hatch: false, // the outer hatch stands open
    primer: null, // the training planet, once visited; also the crew's tools and bag
    worlds: {}, // what has been done on each other planet
    target: null, // autopilot's planet
    arrived: false,
    asking: null, // planet the "Land on X?" question is about
    trip: { to: null, startedAt: 0, departed: false },
    asteroid: { at: 150000, impactAt: 0, warning: false },
    notice: { text: '', ticks: 0 },
    moving: false,
  };
  state.trip.departed = nearestPlanetDistance(state) > 350;
  addPlayer(state, HOST_ID, outfit);
  return state;
}

/** A ship of its own for flight school: nothing goes wrong on it unless Pip says so. */
export function createSchoolState(outfit, seed) {
  const state = createSpaceState({ seed, outfit });
  state.school = { step: 0, done: 0 };
  state.progress.school = true; // Primer is out there (starchart.js)
  state.asteroid.at = Infinity;
  return state;
}

/** Sets the scene for the job in hand. */
function beginJob(state) {
  const e = EVENT[state.school.step], a = state.aboard, g = state.systems;
  if (e === 'fire') { fix(a, GREEN); a.fire = {}; ignite(a, GREEN); }
  if (e === 'breach') { a.fault[STORE] = BREACH; a.hole[STORE] = 100; }
  if (e === 'crate') { g.power = Math.max(g.power, 60); g.supplyCrates = Math.min(g.supplyCrates, 6); }
}

function tickSchool(state) {
  const s = state.school;
  if (!s) return;
  if (s.done > 0) {
    if (++s.done > 60 && s.step < EVENT.length - 1) { s.step++; s.done = 0; beginJob(state); }
    return;
  }
  const a = state.aboard;
  if (EVENT[s.step] === 'fire' && a.fault[GREEN] !== FIRE && Object.keys(a.fire).length === 0) did(state, 'fire');
  if (EVENT[s.step] === 'breach' && a.fault[STORE] !== BREACH) did(state, 'breach');
  if (state.ship.speed >= 20) did(state, 'fast');
  if (state.ship.speed < 8) did(state, 'slow');
}

/**
 * Advance one tick. `commands` is a list of the objects below, each with `player`: the id of who sent it.
 * From anyone: setOutfit { outfit } (in the waiting room, or at the wardrobe), startGame (host only),
 * board, sit, move { x, y } (on the deck). The rest only count from a player in the pilot seat:
 *   { type: 'steer', x, y }          point the ship that way
 *   { type: 'nudgeThrottle', delta } E / Q held
 *   { type: 'setThrottle', value }   dial clicked or dragged
 *   { type: 'setCourse', planet }    autopilot, from the star chart
 *   { type: 'askLand', planet }      a planet was clicked
 *   { type: 'answerLand', yes }
 * Returns the list of things that happened that a player should be told about.
 */
export function step(state, commands = []) {
  const events = [];
  state.tick++;
  movesTick(state);
  if (state.phase === 'lobby') { // the flight waits until the host starts
    for (const c of commands) applyCommand(state, c, events);
    return events;
  }
  if (state.dead) {
    tickDead(state, commands);
    return events;
  }
  state.timeMs += TICK_MS;
  const ship = state.ship;
  tickSchool(state);
  storyTick(state);
  recallTick(state);

  if (state.landed) { // standing on a planet: no flight, and the ship's systems rest
    state.moving = false;
    for (const c of commands) applyCommand(state, c, events);
    autoplay(state, events);
    tickWork(state, c => applyCommand(state, { ...c, player: BOT_ID, auto: true }, events));
    tickLanded(state);
    arkTick(state);
    tickBot(state);
    tickCrew(state);
    if (state.notice.ticks > 0) state.notice.ticks--;
    return events;
  }

  // With nobody in the pilot seat the ship only moves if the autopilot has somewhere to go.
  const flying = piloted(state) || state.target !== null;
  state.moving = flying && !state.asking && !state.arrived && (state.target !== null || ship.speed > 0);
  tickShipSystems(state, events);
  if (!state.trip.departed && state.tick % 16 === 0 && nearestPlanetDistance(state) > 350) {
    state.trip.departed = true;
    state.trip.startedAt = state.timeMs;
    state.trip.length = MINUTE; // flying by hand, the distance itself takes the time
  }
  checkAsteroidField(state);

  for (const c of commands) applyCommand(state, c, events);

  // the needle climbs gradually up to the throttle setting
  if (ship.speed < ship.throttle) ship.speed = Math.min(ship.throttle, ship.speed + NEEDLE_RATE);
  else if (ship.speed > ship.throttle) ship.speed = Math.max(ship.throttle, ship.speed - NEEDLE_RATE);

  // turn toward the wanted heading by an angle, so that turning right round works too
  let now = Math.atan2(ship.dirY, ship.dirX);
  const want = Math.atan2(ship.wantY, ship.wantX);
  now += Math.atan2(Math.sin(want - now), Math.cos(want - now)) * TURN_RATE;
  ship.dirX = Math.cos(now);
  ship.dirY = Math.sin(now);

  if (!state.asking && (piloted(state) || state.target !== null)) {
    const bound = state.target;
    travel(state);
    if (bound && state.target === null && state.arrived) {
      for (const p of Object.values(state.players)) if (p.area === 'deck') tell(p, `WE HAVE ARRIVED AT ${bound.toUpperCase()}. TAKE THE PILOT SEAT.`);
    }
  }
  autoplay(state, events);
  tickBot(state);
  tickCrew(state);
  if (state.notice.ticks > 0) state.notice.ticks--;
  return events;
}

/** BOLT playing: its commands go the same way yours do. */
function autoplay(state, events) {
  tickAutoplay(state, c => applyCommand(state, { ...c, player: HOST_ID, auto: true }, events), c => helm(state, c, events));
}

export function throttleLocked(state) {
  return state.asking !== null || state.systems.power <= 0 || state.systems.fuel <= 0;
}

function setThrottle(state, value) {
  if (throttleLocked(state) || !Number.isFinite(value)) return;
  state.ship.throttle = Math.max(MIN_SPEED, Math.min(MAX_SPEED, value));
  if (state.arrived && state.ship.throttle > 0) state.arrived = false;
}

function applyCommand(state, c, events) {
  const ship = state.ship;
  const player = state.players[c.player];
  if (!player) return;
  const waiting = state.phase === 'lobby';
  switch (c.type) {
    case 'chat': {
      const text = cleanChat(c.text);
      if (!text || state.tick - (player.saidAt ?? -100) < 25) return; // half a second between messages
      player.saidAt = state.tick;
      state.chat.push({ n: ++state.chatCount, id: player.id, name: displayName(player), text, tick: state.tick });
      if (state.chat.length > 20) state.chat.shift();
      if (player.id !== BOT_ID) botHear(state, text, order => helm(state, order, events));
      return;
    }
    case 'setOutfit':
      if (outfitFree(state, player.id, c.outfit) && (waiting || atWardrobe(state, player))) player.outfit = c.outfit;
      return;
    case 'startGame':
      if (player.id === HOST_ID && waiting) {
        state.phase = 'playing';
        for (const p of Object.values(state.players)) startOnBridge(state, p);
        state.asking = null;
      }
      return;
  }
  if (waiting) return;
  switch (c.type) {
    case 'school': // from flight school's own player
      if (!state.school) return;
      if (CLIENT_DOES.includes(c.did)) did(state, c.did);
      if (c.skip && canSkip(state.school)) {
        state.aboard.fire = {};
        fix(state.aboard, GREEN);
        fix(state.aboard, STORE);
        doorsChanged(state.aboard);
        state.school.step++;
        beginJob(state);
      }
      return;
    case 'board':
      if (player.area !== 'seat') return;
      did(state, 'deck');
      goAboard(state, player);
      dropEmptySeatQuestion(state);
      return;
  }
  if (player.id === HOST_ID && hoverCommand(state, player, c)) return;
  if (player.area === 'deck' && movesCommand(state, player, c)) return;
  if (arkCommand(state, player, c)) return;
  if (state.auto && !c.auto && c.type === 'keys' && player.id === HOST_ID) return; // BOLT has the keys
  if (player.area === 'planet') {
    primerCommand(state, player, c);
    return;
  }
  if (player.area === 'deck') {
    deckCommand(state, player, c);
    return;
  }
  if (state.landed) return; // nothing to steer
  if (state.auto && !c.auto && c.type !== 'radio') setAutoplay(state, 0); // you have taken over
  helm(state, c, events);
}

/** The flying: from the pilot seat, or from BOLT on your say-so. */
function helm(state, c, events) {
  const ship = state.ship;
  switch (c.type) {
    case 'nudgeThrottle':
      setThrottle(state, ship.throttle + Math.sign(c.delta) * KEY_STEP);
      break;
    case 'setThrottle':
      setThrottle(state, c.value);
      break;
    case 'steer': {
      const len = Math.hypot(c.x, c.y);
      if (state.asking || !(len > 0) || !Number.isFinite(len)) break;
      state.arrived = false;
      ship.wantX = c.x / len;
      ship.wantY = c.y / len;
      state.target = null;
      did(state, 'steer');
      break;
    }
    case 'fold':
      if (!canFold(state.progress) || state.school || !planetsOut(state.progress).includes(c.planet)) break;
      state.target = null;
      state.trip.departed = false;
      state.asking = c.planet; // arrived at once: only the question is left
      break;
    case 'radio':
      useRadio(state);
      break;
    case 'setCourse':
      if (!state.aboard.navAssist) state.notice = { text: 'AUTOPILOT IS DISABLED. ENABLE IT AT THE NAVIGATION STATION.', ticks: 240 };
      else if (!state.asking && planetsOut(state.progress).includes(c.planet)) steerTo(state, c.planet);
      break;
    case 'askLand':
      if (state.school) { state.notice = { text: 'NO LANDING DURING FLIGHT SCHOOL', ticks: 180 }; break; }
      if (state.asking || !canLand(state) || !planetsOut(state.progress).includes(c.planet)) break;
      state.asking = c.planet;
      state.target = null;
      break;
    case 'answerLand': {
      const name = state.asking;
      state.asking = null;
      if (!c.yes || !name || !canLand(state)) break;
      const p = planetPos(name);
      ship.x = p.x - 170; // when you lift off again, the planet is right there beside you
      ship.y = p.y;
      if (!BUILT.has(name)) { events.push({ type: 'landed', planet: name }); break; }
      land(state, name);
      for (const other of Object.values(state.players)) {
        if (other.area === 'seat') goAboard(state, other);
        tell(other, `LANDED ON ${name.toUpperCase()}. WALK TO THE AIRLOCK AND PRESS E IN THE DECON CHAMBER.`);
      }
      break;
    }
  }
}

/** Autopilot: point at a planet until you are next to it. */
function steerTo(state, name) {
  state.arrived = false;
  state.target = name;
  const p = planetPos(name);
  const far = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) > 900;
  if ((name !== state.trip.to || tripLeft(state) === 0) && far) { // a new journey: the countdown starts over
    state.trip.to = name;
    state.trip.startedAt = state.timeMs;
    state.trip.departed = true;
    state.trip.length = tripMs(Math.hypot(p.x - state.ship.x, p.y - state.ship.y));
  }
}

/** One tick of flight: toward the autopilot's planet, or straight on. */
function travel(state) {
  const ship = state.ship, sys = state.systems, trip = state.trip;
  let move = state.arrived ? 0 : (DRIFT_SPEED + ship.speed) * SPACE_SCALE;
  if (sys.power <= 0 && !state.arrived) move = DRIFT_SPEED * SPACE_SCALE;
  if (sys.fuel <= 0) move = 0;
  const passed = TICK_MS;
  let wayX = ship.dirX, wayY = ship.dirY;
  if (state.target !== null) {
    const p = planetPos(state.target);
    const dx = p.x - ship.x, dy = p.y - ship.y, d = Math.hypot(dx, dy);
    if (d < 220) {
      state.target = null;
      state.arrived = true;
      ship.throttle = 0;
      move = 0;
    } else {
      ship.wantX = wayX = dx / d;
      ship.wantY = wayY = dy / d;
      let left = tripLeft(state), used = passed; // countdown time this tick covers
      if (sys.fuel > 0 && sys.power > 0 && left > LAST_LOOK_MS) { // speed brings the arrival closer
        const saved = Math.min(left - LAST_LOOK_MS, passed * (FULL_SPEED_RATE - 1) * ship.speed / MAX_SPEED);
        trip.startedAt -= saved;
        left -= saved;
        used += saved;
      }
      if (sys.fuel <= 0) {
        move = 0;
        if (left > 0) trip.startedAt += passed; // the countdown waits for fuel
      } else if (left > LAST_LOOK_MS) { // an even pace, stopping just out of sight...
        move = Math.max(0, d - sightOf(state.target, wayX, wayY)) * Math.min(1, used / (left + used - passed - LAST_LOOK_MS));
      } else if (left > 0) { // ...then it slides into view
        move = Math.max(0, d - PULL_UP) * Math.min(1, passed / left);
      } else {
        move = Math.min(Math.max(move, 3), Math.max(2, d / 20));
      }
    }
  }
  ship.x = Math.max(-EDGE, Math.min(EDGE, ship.x + wayX * move));
  ship.y = Math.max(-EDGE, Math.min(EDGE, ship.y + wayY * move));
}

/** Milliseconds until you may land. */
export function tripLeft(state) {
  return state.trip.departed ? Math.max(0, (state.trip.length ?? MINUTE) - (state.timeMs - state.trip.startedAt)) : 0;
}

export function canLand(state) {
  return tripLeft(state) === 0;
}

export function planetSize(name) {
  return 90 + Math.max(0, level(name)) * 8;
}

/** How far off a planet first shows at the edge of the screen, coming from that side. */
function sightOf(name, ux, uy) {
  const half = planetSize(name) / 2 + 2;
  return Math.min((VIEW_W / 2 + half) / Math.max(0.001, Math.abs(ux)), (VIEW_H / 2 + half) / Math.max(0.001, Math.abs(uy)));
}

/** The planets near enough to be seen from the ship. */
/** The radio (Radio.java): one click links the nearest relay not yet heard from, the next sends it a ping. */
function useRadio(state) {
  const radio = (state.radio ??= { contacts: [], link: null });
  const say = text => { state.notice = { text: text.toUpperCase(), ticks: 300 }; };
  if (radio.link) {
    const station = radio.link, first = !radio.contacts.includes(station);
    radio.link = null;
    if (first) {
      radio.contacts.push(station);
      if (state.systems.supplyCrates < 8) state.systems.supplyCrates++;
      return say(`A relay from ${label(station)} answers your ping and routes a maintenance crate aboard.`);
    }
    return say(`The relay from ${label(station)} sends a recorded greeting. Its crate is already gone.`);
  }
  const far = name => { const p = planetPos(name); return Math.hypot(p.x - state.ship.x, p.y - state.ship.y); };
  const out = planetsOut(state.progress);
  const fresh = out.filter(name => !radio.contacts.includes(name));
  const station = (fresh.length ? fresh : out).reduce((a, b) => (!a || far(b) < far(a) ? b : a), null);
  if (!station) return say('No known planetary relays answer.');
  radio.link = station;
  say(`Link established: ${label(station)}. Click the radio again to ping.`);
}

export function planetsInSight(state) {
  const list = [];
  for (const name of planetsOut(state.progress)) {
    const p = planetPos(name);
    const sx = p.x - state.ship.x + VIEW_W / 2, sy = p.y - state.ship.y + VIEW_H / 2;
    if (sx <= -120 || sy <= -120 || sx >= VIEW_W + 120 || sy >= VIEW_H + 120) continue;
    if (name === state.target && name === state.trip.to && tripLeft(state) > LAST_LOOK_MS) continue; // too far off to make out yet
    list.push({ name, x: p.x, y: p.y, size: planetSize(name) });
  }
  return list;
}

function nearestPlanetDistance(state) {
  let nearest = Number.MAX_VALUE;
  for (const name of planetsOut(state.progress)) {
    const p = planetPos(name);
    nearest = Math.min(nearest, Math.hypot(p.x - state.ship.x, p.y - state.ship.y));
  }
  return nearest;
}

function checkAsteroidField(state) {
  const field = state.asteroid, sys = state.systems, now = state.timeMs;
  if (!state.moving) return;
  if (!field.warning && now >= field.at) {
    field.warning = true;
    field.impactAt = now + 4000;
    state.notice = { text: 'ASTEROID FIELD AHEAD - SLOW DOWN WITH Q TO AVOID IMPACT', ticks: 240 };
    return;
  }
  if (!field.warning || now < field.impactAt) return;
  field.warning = false;
  field.at = now + (200 + Math.floor(nextRandom(state) * 201)) * 1000;
  let text;
  if (state.ship.speed < 12) text = 'ASTEROID FIELD CLEARED AT LOW SPEED';
  else if (sys.shield > 0) {
    sys.shield = Math.max(0, sys.shield - 22);
    text = `ASTEROID IMPACT - SHIELDS ABSORBED THE HIT (${sys.shield}%)`;
  } else {
    sys.hull = Math.max(0, sys.hull - 12);
    breakOut(state, BREACH);
    text = 'ASTEROID IMPACT - HULL BREACHED. SEAL IT ABOARD THE SHIP';
  }
  state.notice = { text, ticks: 180 };
}

function tickShipSystems(state, events) {
  const s = state.systems, t = state.timers, seconds = TICK_MS / 1000;
  tickShip(state, seconds);
  const every = (key, interval, active, apply) => {
    t[key] += seconds;
    while (t[key] >= interval && active()) {
      apply();
      t[key] -= interval;
    }
  };

  if (s.oxygen > 0) every('oxygen', s.hull <= 0 ? 8 : 16, () => s.oxygen > 0, () => s.oxygen--);
  if (s.greenhouseOn && s.power > 0) {
    every('greenhouse', 10, () => s.oxygen < 100, () => s.oxygen++);
    if (s.oxygen >= 100) t.greenhouse = 0;
  } else t.greenhouse = 0;
  if (s.power > 0) every('power', s.greenhouseOn ? 17 : 20, () => s.power > 0, () => s.power--);
  if (s.hull > 0) every('hull', 60, () => s.hull > 0, () => s.hull--);
  if (s.oxygen <= 0) every('crew', 20, () => s.crewHealth > 0, () => s.crewHealth--);
  else t.crew = 0;
  if (state.moving && s.fuel > 0) every('fuel', 45, () => s.fuel > 0, () => s.fuel--);
  if (s.shield < 100 && s.power > 0) every('shield', 35, () => s.shield < 100, () => s.shield++);

  if (s.crewHealth <= 0) {
    if (sheltered(state)) rescue(state, events); // (a lesson, BOLT's play or hover mode: towed home instead)
    else die(state, 'air');
  }
}

/** Everyone is lost. Nothing moves until the host starts again (or, alone, loads a save). */
function tickDead(state, commands) {
  state.dead.t++;
  if (commands.some(c => c.type === 'restart' && c.player === HOST_ID) && state.dead.t > DEATH_TICKS) restart(state);
}
export const DEATH_TICKS = 340; // how long the end takes to watch

/** A new game with the same crew. */
function restart(state) {
  const crew = Object.values(state.players).filter(p => p.id !== BOT_ID);
  const fresh = createSpaceState({ unlockAll: state.progress.unlockAll, seed: state.rngSeed + state.tick, outfit: state.players[HOST_ID]?.outfit ?? 0 });
  for (const p of crew) {
    addPlayer(fresh, p.id, p.outfit);
    fresh.players[p.id].name = p.name;
  }
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
}

/** Out of everything: towed back to the start. */
function rescue(state, events) {
  Object.assign(state.ship, { x: 0, y: 0, dirX: 1, dirY: 0, wantX: 1, wantY: 0, speed: 0, throttle: 0 });
  Object.assign(state.systems, { oxygen: 65, power: 60, hull: 60, fuel: 45, shield: 50, crewHealth: 75, supplyCrates: 0 });
  for (const key of Object.keys(state.timers)) state.timers[key] = 0;
  resetSystems(state);
  state.target = null;
  state.asking = null;
  state.trip.startedAt = state.timeMs;
  state.trip.departed = true;
  state.trip.length = MINUTE;
  events.push({ type: 'rescue' });
}
