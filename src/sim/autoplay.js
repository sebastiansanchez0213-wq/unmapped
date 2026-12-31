// BOLT'S MODES, AND AUTO PLAY (web only).
//   ASSISTANT      at your side: emergencies, and whatever you ask
//   COWORKER       shares the work: emergencies, duties when they pile up, ripe crops
//   HEAVY LIFTING  does most of it: every duty, and the notepad of each planet you step out onto
//   SPECTATOR      plays the whole game while you watch
// The first three are your helper in a body of its own (bot.js, work.js): it never works yours. Only SPECTATOR does.
// In auto play (SPECTATOR) the game works your astronaut, using the same keys and commands you have. It flies to each planet in level order (the nearest first), lands, walks out, does what the
// notepad asks, comes back and lifts off. The level is how fast time runs. A planet it has not been taught yet
// it flies to and marks done, and says so. `state.auto` is plain data; the running script is kept beside it and
// starts again from what is already done.
// After that comes the second round (play/extras.js): every optional job, alien and boss, and the Ark.

import { PLANETS, level as planetLevel, planetsOut, planetPos } from './starchart.js';
import { BUILT, WORLDS } from './worlds.js';
import { skipTutorial, mayLeave, rowsLeft, shipPlace, deconSpot } from './primer.js';
import { deckLayout } from './deck.js';
import { canLand } from './space.js';
import { waypoint, drift } from './bot.js';
import { makeHands } from './play/hands.js';
import { helperOf } from './helpers.js';
import { PLAYS } from './play/index.js';
import { kingUp, begin as kingBegin } from './sparkking.js';
import { WORLDS as ALL } from './worlds.js';
import * as Haul from './haul.js';
import * as Extra from './play/extras.js';

export const AUTO_NAME = ['OFF', 'CHILL', 'STEADY', 'FAST', 'TURBO'];
export const MODES = ['OFF', 'ASSISTANT', 'COWORKER', 'HEAVY LIFTING', 'SPECTATOR'];
export const ASSISTANT = 1, COWORKER = 2, HEAVY = 3, SPECTATOR = 4;
const SAYS = [null, 'I AM AT YOUR SIDE. EMERGENCIES, AND WHATEVER YOU ASK.', 'WE SHARE THE WORK.',
  'I TAKE THE HEAVY LIFTING: THE DUTIES, AND EACH PLANET YOU STEP ONTO.', 'SIT BACK AND WATCH. SAY STOP TO TAKE OVER.'];
/** Ticks of game time for each real tick, at each level. */
export const AUTO_SPEED = [1, 1, 3, 8, 24];

function say(state, text) {
  state.chat.push({ n: ++state.chatCount, id: 9, name: state.players[9] && !state.auto ? helperOf(state).name : 'AUTO PLAY', text, tick: state.tick });
  if (state.chat.length > 20) state.chat.shift();
}

const left = state => PLANETS.filter(n => BUILT.has(n) && !state.progress.done.includes(n));
// the second round's order: a fixed order
const FIRST = ['Osseon', 'Tempus', 'Vigil', 'Lethe', 'Flesheng', 'Circuitra'];
let order = null; // (made when first wanted: the planet list may not be loaded yet)
const round = () => (order ??= [...FIRST, ...PLANETS.filter(n => !FIRST.includes(n))]);
const more = state => (kingUp(state) ? 'Primer' : round().find(n => Extra.owes(state, n)));
const running = new WeakMap(); // state -> its script

/** Change what BOLT is to you, or how fast it plays. */
export function setMode(state, mode, speed = state.botSpeed ?? 2) {
  const changed = mode !== (state.botMode ?? COWORKER);
  state.botMode = mode;
  state.botSpeed = speed;
  if (changed) {
    if (state.auto && !(mode === SPECTATOR)) setAutoplay(state, 0);
    if (mode) say(state, `${MODES[mode]} MODE. ${SAYS[mode]}`);
  }
  if (mode === SPECTATOR) {
    setAutoplay(state, speed);
    if (!state.auto) state.botMode = COWORKER; // it could not start
  } else if (state.auto) state.auto.level = speed;
}

/** The notepad here (the Long Haul aside): how many rows, and how many of them are done. Pip's lessons count by their step. */
function notepad(state) {
  const world = state.landed && ALL[state.landed];
  if (!world) return { rows: 0, done: state.landed ? state.primer?.step ?? 0 : 0, open: !!state.landed && !mayLeave(state) };
  const rows = world.objectives(state.worlds[state.landed]).filter(r => r[3] !== 'haul'), done = rows.filter(r => r[1]).length;
  return { rows: rows.length, done, open: done < rows.length };
}

/** Play the next step of the notepad at once, then hand back. From the ship, it flies to the next ground and steps out. */
export function skipStep(state) {
  const me = state.players[1], pad = notepad(state);
  if (state.auto || !me) return false;
  if (state.landed && !pad.open) {
    me.notice = 'NOTHING LEFT TO SKIP HERE';
    me.noticeId = (me.noticeId ?? 0) + 1;
    return false;
  }
  setAutoplay(state, 1);
  if (!state.auto) return false;
  state.auto.strict = true; // the optional rows are steps too
  state.auto.skip = { at: state.landed, done: pad.done, rows: pad.rows, t: 0, over: 0, ok: false };
  return true;
}

/** Has the step been done? (one tick of a skip) */
function skipped(state, me) {
  const k = state.auto.skip, here = state.landed;
  k.t++;
  if (!k.over) {
    const pad = here && notepad(state);
    if (k.at) {
      if (here === k.at && (pad.done > k.done || (pad.done < k.done && pad.rows !== k.rows))) { k.over = k.t + 60; k.ok = true; } // (a moment to settle)
      else if (here !== k.at) k.over = k.t; // it gave up and left
    } else if (here && me.area === 'planet') { k.over = k.t + 60; k.ok = true; }
  }
  return (k.over && k.t >= k.over) || k.t > 150000;
}

/** Start, change level, or (0) stop. */
export function setAutoplay(state, level) {
  const a = state.auto;
  if (!(level >= 1 && level < AUTO_NAME.length)) {
    if (!a) return;
    if (state.botMode === SPECTATOR) state.botMode = COWORKER;
    state.auto = null;
    running.delete(state);
    const me = state.players[1];
    if (a.skip?.hover && me?.hover) me.hover.on = true;
    if (me) {
      me.keys = { x: 0, y: 0, e: false, shift: false };
      delete me.untouched;
    }
    return say(state, 'AUTO PLAY STOPPED. IT IS ALL YOURS.');
  }
  if (a) {
    if (a.level === level) return;
    a.level = level;
    return say(state, `AUTO PLAY: ${AUTO_NAME[level]}.`);
  }
  if (state.school) return say(state, 'NOT DURING FLIGHT SCHOOL.');
  if (!left(state).length && !more(state)) return say(state, 'EVERYTHING THERE IS HAS BEEN DONE.');
  state.auto = { level, planet: null };
  state.target = null;
  say(state, `AUTO PLAY: ${AUTO_NAME[level]}. ${left(state).length ? `${left(state).length} PLANETS TO GO.` : 'NOW EVERYTHING ELSE.'} SAY STOP TO TAKE OVER.`);
}

/** The ship was pulled away from under the script (the Spark King's call): carry on from where it is now. */
export function restartAutoplay(state, auto) {
  state.auto = auto;
  running.delete(state);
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

/** The rows the notepad has always needed are done (the optional ones may still be open). */
const mainDone = state => state.progress.done.includes(state.landed) || !rowsLeft(state).some(r => !r[2]);

/** One planet of the main game: its notepad. False if it could not be finished. */
function* mainVisit(h, name) {
  const { state } = h, play = PLAYS[name];
  if (state.landed !== name) say(state, `HEADING FOR ${name.toUpperCase()}.`);
  yield* flyTo(h, name);
  if (play) {
    for (let go = 0; go < 3 && !mainDone(state); go++) { // a ride or a knock can end back aboard: out again
      yield* stepOutside(h);
      yield* h.wait(40);
      yield* play(h);
    }
    if (!mainDone(state)) {
      say(state, `I AM STUCK ON ${name.toUpperCase()}.`);
      return false;
    }
    // the whole notepad counts now, the optional rows too: finish them before the ship may lift off
    for (let go = 0; go < 3 && rowsLeft(state).length; go++) {
      say(state, `${rowsLeft(state).length} ROWS LEFT ON ${name.toUpperCase()}: NOW THE REST.`);
      if (h.me.area !== 'planet') yield* stepOutside(h);
      state.auto.extras = true;
      yield* Extra.within(150000, Extra.extras(h, name));
      h.never = h.avoid = null;
      if (rowsLeft(state).length && PLAYS[name] && unfinished(state, name)) yield* Extra.within(150000, PLAYS[name](h));
      state.auto.extras = false;
      h.never = h.avoid = null;
    }
    if (rowsLeft(state).length) { // it cannot be done from here (it may need something from another planet): leave it for the second round
      const todo = rowsLeft(state).map(r => String(r[0])).join(' / ');
      say(state, `I COULD NOT FINISH ${name.toUpperCase()} YET (${todo.slice(0, 80)}): THE SHIP MAY GO, I WILL COME BACK.`);
      (state.progress.waived ??= []).includes(name) || state.progress.waived.push(name);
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
  return true;
}

/** Is a main objective of this world still open (it was only marked done)? */
const unfinished = (state, name) => ALL[name]?.objectives(state.worlds[name]).some(([, done, extra]) => !done && !extra);

/** One planet of the second round: whatever it still owes. */
function* secondVisit(h, name) {
  const { state } = h;
  say(state, `BACK TO ${name.toUpperCase()}.`);
  yield* flyTo(h, name);
  yield* stepOutside(h);
  yield* h.wait(40);
  state.auto.extras = true;
  if (name === 'Primer') {
    if (false && !state.primer.kingBeaten) { // (the Spark King is out of the game)
      if (!kingUp(state)) kingBegin(state, [h.me]);
      yield* Extra.within(60000, Extra.spark(h));
    }
    Extra.did(state, name, 'extras');
  } else {
    if (Extra.wants(state, name, 'extras')) {
      if (PLAYS[name] && unfinished(state, name) && name !== 'Empyrean') yield* Extra.within(200000, PLAYS[name](h));
      yield* Extra.extras(h, name);
      Extra.did(state, name, 'extras');
    }
    h.never = h.avoid = null;
    if (state.progress.beaten) {
      yield* Extra.within(200000, Extra.freeze(h));
      Extra.did(state, name, 'frozen');
    }
    h.never = h.avoid = null;
    yield* Extra.within(3e8, Extra.haulWork(h, name)); // the Long Haul: every rank of survey stations
    // finished, or given up on after three visits (so that one planet it cannot map never keeps it from the rest)
    const tries = state.round[name].haulTries = (state.round[name].haulTries ?? 0) + 1;
    if (Haul.complete(h.ws) || tries >= 3) Extra.did(state, name, 'haulDone');
  }
  state.auto.extras = false;
  if (h.me.deep) { Object.assign(h.me, h.me.deep.back); delete h.me.deep; }
  yield* liftOffFrom(h);
  h.never = h.avoid = null;
}

/** The whole game, from wherever things stand now: the main game, then everything else. */
function* wholeGame(h) {
  const { state } = h;
  for (;;) {
    if (kingUp(state)) {
      state.auto.planet = 'Primer';
      yield* secondVisit(h, 'Primer');
      continue;
    }
    const name = next(state);
    if (name || (state.landed && !mayLeave(state))) {
      const here = state.landed && !mayLeave(state) ? state.landed : name;
      state.auto.planet = here;
      if (!(yield* mainVisit(h, here))) return;
    } else {
      // standing on a planet already: do that one first, rather than fly off and come back
      const there = state.landed && Extra.owes(state, state.landed) ? state.landed : more(state);
      if (!there) {
        if (state.landed) yield* liftOffFrom(h);
        return;
      }
      state.auto.planet = there;
      yield* secondVisit(h, there);
    }
    yield* h.wait(50);
  }
}

/** Once a tick, after your own keys: `send` takes your player's commands, `helm` flies. */
export function tickAutoplay(state, send, helm) {
  const me = state.players[1];
  if (!state.auto || !me) return;
  if (state.auto.extras || state.auto.skip) me.untouched = true; // in the second round, and in a skip, nothing hurts it
  else delete me.untouched;
  delete state.justTamed; // nobody is watching the chooser
  let script = running.get(state);
  if (!script) {
    const h = makeHands(state, send);
    h.helm = helm;
    h.say = text => say(state, text);
    state.auto.extras = false;
    running.set(state, script = wholeGame(h));
  }
  // a game on the screen (chess, the vault's bug) that nobody finished in time: the bot wins it, so that a run
  // with no screen to play it on (headless, or too fast to watch) never stalls
  const pack = state.primer; // what it picks up it analyses, as anybody would
  if (pack && state.tick % 500 === 0 && pack.step >= 12 && me.area === 'planet' && !pack.analyseAll && pack.tools.includes('liquiddetector') && pack.bag.some(q => !pack.known.includes(q))) send({ type: 'analyze', all: true });
  if (me.mini?.id && state.tick - me.mini.n > 30000) send({ type: 'miniDone', won: me.mini.id === 'chess' ? 1 : true, auto: true });
  const over = script.next().done;
  if (state.auto.skip && (over || skipped(state, me))) {
    const { ok, at } = state.auto.skip;
    setAutoplay(state, 0);
    if (!ok && at) { // it cannot be done from here: the ground counts as done, so nothing holds you to it
      for (const list of [state.progress.done, state.progress.waived ??= []]) if (!list.includes(at)) list.push(at);
    }
    me.notice = ok ? 'STEP DONE' : at ? 'THE REST HERE IS COUNTED AS DONE' : 'THAT ONE COULD NOT BE SKIPPED';
    me.noticeId = (me.noticeId ?? 0) + 1;
    return;
  }
  if (over) {
    say(state, !left(state).length && !more(state) ? 'EVERYTHING THERE IS HAS BEEN DONE.' : 'I HAVE STOPPED.');
    if (state.botMode === SPECTATOR) state.botMode = COWORKER;
    state.auto = null;
    delete me.untouched;
    running.delete(state);
  }
}
