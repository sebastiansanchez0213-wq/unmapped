// BOLT'S MODES, AND AUTO PLAY (web only).
//   ASSISTANT      at your side: emergencies, and whatever you ask
//   COWORKER       shares the work: emergencies, duties when they pile up, ripe crops
//   HEAVY LIFTING  does most of it: every duty, and the notepad of each planet you step out onto
//   SPECTATOR      plays the whole game while you watch
// In auto play BOLT works your astronaut, using the same keys and commands you have. It flies to each planet in level order (the nearest first), lands, walks out, does what the
// notepad asks, comes back and lifts off. The level is how fast time runs. A planet it has not been taught yet
// it flies to and marks done, and says so. `state.auto` is plain data; the running script is kept beside it and
// starts again from what is already done.

import { PLANETS, level as planetLevel, planetsOut, planetPos } from './starchart.js';
import { BUILT, WORLDS } from './worlds.js';
import { skipTutorial, mayLeave, shipPlace, deconSpot } from './primer.js';
import { deckLayout } from './deck.js';
import { canLand } from './space.js';
import { waypoint, drift } from './bot.js';
import { makeHands } from './play/hands.js';
import { helperOf, withYou } from './helpers.js';
import { PLAYS } from './play/index.js';

export const AUTO_NAME = ['OFF', 'CHILL', 'STEADY', 'FAST', 'TURBO'];
export const MODES = ['OFF', 'ASSISTANT', 'COWORKER', 'HEAVY LIFTING', 'SPECTATOR'];
export const ASSISTANT = 1, COWORKER = 2, HEAVY = 3, SPECTATOR = 4;
const SAYS = [null, 'I AM AT YOUR SIDE. EMERGENCIES, AND WHATEVER YOU ASK.', 'WE SHARE THE WORK.',
  'I TAKE THE HEAVY LIFTING: THE DUTIES, AND EACH PLANET YOU STEP ONTO.', 'SIT BACK AND WATCH. SAY STOP TO TAKE OVER.'];
/** Ticks of game time for each real tick, at each level. */
export const AUTO_SPEED = [1, 1, 3, 8, 24];

function say(state, text) {
  state.chat.push({ n: ++state.chatCount, id: 9, name: withYou(state) ? helperOf(state).name : 'AUTO PLAY', text, tick: state.tick });
  if (state.chat.length > 20) state.chat.shift();
}

const left = state => PLANETS.filter(n => BUILT.has(n) && !state.progress.done.includes(n));
const running = new WeakMap(); // state -> its script

/** Change what BOLT is to you, or how fast it plays. */
export function setMode(state, mode, speed = state.botSpeed ?? 2) {
  const changed = mode !== (state.botMode ?? COWORKER);
  state.botMode = mode;
  state.botSpeed = speed;
  if (changed) {
    state.heavySkip = null;
    if (state.auto && !(mode === SPECTATOR)) setAutoplay(state, 0);
    if (mode) say(state, `${MODES[mode]} MODE. ${SAYS[mode]}`);
  }
  if (mode === SPECTATOR) {
    setAutoplay(state, speed);
    if (!state.auto) state.botMode = COWORKER; // it could not start
  } else if (state.auto) state.auto.level = speed;
}

/** Start, change level, or (0) stop. */
export function setAutoplay(state, level) {
  const a = state.auto;
  if (!(level >= 1 && level < AUTO_NAME.length)) {
    if (!a) return;
    if (state.auto.planetOnly) state.heavySkip = state.landed; // not again until the next landing
    else if (state.botMode === SPECTATOR) state.botMode = COWORKER;
    state.auto = null;
    running.delete(state);
    const me = state.players[1];
    if (me) me.keys = { x: 0, y: 0, e: false, shift: false };
    return say(state, 'AUTO PLAY STOPPED. IT IS ALL YOURS.');
  }
  if (a) {
    if (a.level === level) return;
    a.level = level;
    return say(state, `AUTO PLAY: ${AUTO_NAME[level]}.`);
  }
  if (state.school) return say(state, 'NOT DURING FLIGHT SCHOOL.');
  if (!left(state).length) return say(state, 'THE WHOLE GAME IS ALREADY COMPLETE.');
  state.auto = { level, planet: null };
  state.target = null;
  say(state, `AUTO PLAY: ${AUTO_NAME[level]}. ${left(state).length} PLANETS TO GO. SAY STOP TO TAKE OVER.`);
}

/** The next one: the lowest level that is open, the nearest first. */
function next(state) {
  const open = planetsOut(state.progress), ship = state.ship;
  const far = n => Math.hypot(planetPos(n).x - ship.x, planetPos(n).y - ship.y);
  return left(state).filter(n => open.includes(n)).sort((a, b) => planetLevel(a) - planetLevel(b) || far(a) - far(b))[0];
}

// ---- aboard ----

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Along the ship to a place on the deck, opening doors on the way. */
function* aboard(h, goal, r = 60) {
  const { state } = h;
  for (let t = 0; t < 8000; t++) {
    const me = h.me;
    if (me.area !== 'deck' || (!me.through && dist(me, goal) <= r)) break;
    drift(state, me, waypoint(state, me, goal), 6, h);
    if (!me.mark || dist(me, me.mark) > 30) { me.mark = { x: me.x, y: me.y }; me.stuck = 0; }
    else if (++me.stuck > 250) { Object.assign(me, waypoint(state, me, goal)); me.stuck = 0; me.through = null; }
    yield;
  }
  Object.assign(h.me, { vx: 0, vy: 0, through: null });
  h.keys();
  yield;
}

/** Into the pilot seat. Sitting down on a planet is how you lift off. */
function* takeSeat(h) {
  for (let tries = 0; tries < 20 && h.me.area !== 'seat'; tries++) {
    if (h.me.area !== 'deck') return;
    if (!h.me.sitting) {
      yield* aboard(h, deckLayout(h.state.aboard.layout).seat, 50);
      yield* h.use();
    }
    yield* h.wait(80);
  }
}

/** From the pilot seat to the ground of `name`. */
function* flyTo(h, name) {
  const { state } = h;
  while (state.landed !== name) {
    yield* takeSeat(h);
    if (h.me.area !== 'seat') { yield; continue; }
    state.aboard.navAssist = true;
    h.helm({ type: 'setCourse', planet: name });
    h.helm({ type: 'setThrottle', value: 50 });
    for (let t = 0; t < 60000 && !(canLand(state) && state.target === null) && !state.asking; t++) {
      if (state.target === null && !state.arrived && t % 100 === 99) h.helm({ type: 'setCourse', planet: name });
      yield;
    }
    h.helm({ type: 'askLand', planet: name });
    yield* h.wait(50);
    h.helm({ type: 'answerLand', yes: true });
    yield* h.wait(20);
  }
}

/** Decontamination, the hatch, and out. */
function* stepOutside(h) {
  const { state } = h;
  while (h.me.area !== 'planet') {
    if (h.me.area === 'seat') { h.helm({ type: 'board' }); yield; continue; }
    const spot = deconSpot(state.aboard.layout), place = shipPlace(state);
    if (!state.hatch) {
      yield* aboard(h, spot, 40);
      yield* h.use();
      for (let t = 0; t < 600 && !state.hatch; t++) yield;
    }
    yield* h.wait(160); // the scrub
    yield* aboard(h, spot, 20);
    for (let t = 0; t < 400 && h.me.area === 'deck'; t++) {
      const dx = spot.x - h.me.x;
      h.keys(Math.abs(dx) > 4 ? Math.sign(dx) : 0, Math.abs(dx) > 30 ? 0 : place.up ? -1 : 1);
      yield;
    }
  }
  // well clear of the doorway, or a sidestep would take you straight back in
  const place = shipPlace(state);
  for (let t = 0; t < 14 && h.me.area === 'planet'; t++) { h.keys(0, place.up ? -1 : 1); yield; }
  h.keys();
}

/** Back in through the hatch, scrub, sit down and lift off. */
function* liftOffFrom(h) {
  const { state } = h;
  const home = PLAYS[state.landed]?.home; // a long way back needs finding its own way
  if (home && h.me.area === 'planet') yield* home(h);
  while (state.landed) {
    if (h.me.area === 'planet') {
      const place = shipPlace(state), outside = { x: place.doorX, y: place.ground + (place.up ? -30 : 30) };
      yield* h.walk(outside, 12);
      for (let t = 0; t < 120 && h.me.area === 'planet'; t++) {
        const dx = place.doorX - h.me.x;
        h.keys(Math.abs(dx) > 30 ? Math.sign(dx) : 0, Math.abs(dx) > 30 ? 0 : place.up ? 1 : -1);
        yield;
      }
    } else if (h.me.area === 'deck') {
      yield* aboard(h, deconSpot(state.aboard.layout), 50);
      yield* h.wait(180);
      yield* takeSeat(h);
      yield* h.wait(20);
    } else {
      h.helm({ type: 'board' });
      yield;
    }
  }
}

/** The whole game, from wherever things stand now. */
function* wholeGame(h) {
  const { state } = h;
  for (;;) {
    const name = state.landed ?? next(state);
    if (!name) break;
    state.auto.planet = name;
    const play = PLAYS[name];
    if (state.landed !== name) say(state, `HEADING FOR ${name.toUpperCase()}.`);
    yield* flyTo(h, name);
    if (play) {
      for (let go = 0; go < 3 && !mayLeave(state); go++) { // a ride or a knock can end back aboard: out again
        yield* stepOutside(h);
        yield* h.wait(40);
        yield* play(h);
      }
      if (!mayLeave(state)) {
        say(state, `I AM STUCK ON ${name.toUpperCase()}.`);
        break;
      }
    } else {
      say(state, `I CANNOT PLAY ${name.toUpperCase()} YET: MARKING IT DONE.`);
      if (name === 'Primer') skipTutorial(state);
      yield* h.wait(100);
      if (!state.progress.done.includes(name)) state.progress.done.push(name);
    }
    yield* liftOffFrom(h);
    h.never = h.avoid = null; // the next ground has its own dangers
    say(state, `${name.toUpperCase()} COMPLETE. ${PLANETS.length - left(state).length} OF ${PLANETS.length}.`);
    yield* h.wait(50);
  }
}

/** HEAVY LIFTING, on a planet: the notepad only. You fly, and you walk home. */
function* thisPlanet(h) {
  const { state } = h, name = state.landed;
  yield* h.wait(20);
  yield* PLAYS[name](h);
  say(state, mayLeave(state) ? `${name.toUpperCase()}: NOTEPAD DONE. HEAD HOME WHEN YOU LIKE.` : `I AM STUCK ON ${name.toUpperCase()}.`);
  state.heavySkip = name;
}

/** Does HEAVY LIFTING have a planet to take on? */
function heavyLifting(state) {
  if (!state.landed) state.heavySkip = null;
  if (state.players[9]) return; // your alien does the heavy lifting itself (work.js)
  if (state.botMode !== HEAVY || state.auto || !state.landed || state.heavySkip === state.landed) return;
  if (state.players[1]?.area !== 'planet' || mayLeave(state)) return;
  if (!PLAYS[state.landed]) {
    state.heavySkip = state.landed;
    return say(state, `I CANNOT PLAY ${state.landed.toUpperCase()} YET. THIS ONE IS YOURS.`);
  }
  state.auto = { level: state.botSpeed ?? 2, planet: state.landed, planetOnly: true };
  say(state, 'I WILL DO THE NOTEPAD. MOVE OR SAY STOP TO TAKE OVER.');
}

/** Once a tick, after your own keys: `send` takes your player's commands, `helm` flies. */
export function tickAutoplay(state, send, helm) {
  heavyLifting(state);
  if (!state.auto || !state.players[1]) return;
  let script = running.get(state);
  if (!script) {
    const h = makeHands(state, send);
    h.helm = helm;
    h.say = text => say(state, text);
    running.set(state, script = state.auto.planetOnly ? thisPlanet(h) : wholeGame(h));
  }
  if (script.next().done) {
    if (!state.auto.planetOnly) {
      if (!left(state).length) say(state, 'THE WHOLE GAME IS COMPLETE.');
      if (state.botMode === SPECTATOR) state.botMode = COWORKER;
    }
    state.auto = null;
    running.delete(state);
  }
}
