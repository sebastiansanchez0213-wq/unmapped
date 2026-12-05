// The crewmate (single player): the alien you took along, or BOLT the robot (helpers.js). It is a second player run by the simulation.
// Aboard it fights fires, seals breaches, mends shorts, does a duty or two, harvests, and opens its own doors;
// with nothing to do it keeps you company. Outside it walks with you, only for company: its area is 'ashore',
// which no planet counts, so it can neither be hurt nor hold up a lift-off.

import * as D from './deck.js';
import { helperOf, has as helperIs } from './helpers.js';
import * as S from './shipsim.js';
import { openDoor } from './crew.js';
import { PLANETS, planetsOut } from './starchart.js';
import { workAgain } from './work.js';
import { AUTO_NAME, ASSISTANT, COWORKER, HEAVY, SPECTATOR, setAutoplay, setMode } from './autoplay.js';

export const BOT_ID = 9; // lobbies use 1 to 8

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tell = (player, text) => { player.notice = text; player.noticeId++; };

// ---- what there is to do: each gives { key, say, x, y, near (how close to get), hold (hold E), ticks, done() } or null

function fireJob(state, bot) {
  const flame = S.nearestFire(state.aboard, bot.x, bot.y, Infinity);
  return flame && { key: 'fire', say: 'PUTTING OUT A FIRE', x: flame.x, y: flame.y, near: 140, hold: true };
}

function faultJob(state, kind) {
  const a = state.aboard, i = a.fault.indexOf(kind);
  if (i < 0) return null;
  const at = D.deckLayout(a.layout).faultAt[i];
  return kind === S.BREACH ? { key: `breach${i}`, say: `SEALING THE BREACH IN ${D.ROOM[i]}`, x: at.x, y: at.y, near: 90, hold: true }
    : { key: `short${i}`, say: `REWIRING ${D.ROOM[i]}`, x: at.x, y: at.y, near: 90, ticks: 200, done: () => S.fix(a, i) };
}

/** The last duty on the log. Unasked, never the one you are at. */
function dutyJob(state, me, asked) {
  const a = state.aboard, deck = D.deckLayout(a.layout);
  for (let slot = a.job.length - 1; slot >= 0; slot--) {
    if (!a.job[slot]) continue;
    const kind = a.job[slot] - 1, at = deck.spots[S.JOB_AT[kind]];
    if (!asked && me.area === 'deck' && dist(me, at) < 300) continue;
    return { key: `duty${kind}`, say: `ON IT: ${S.JOB[kind]}`, x: at.x, y: at.y, near: 70, ticks: 450,
      done: () => { tell(me, `${helperOf(state).name}: ${S.finishJob(state, slot)}`); } };
  }
  return null;
}

function cropJob(state) {
  const a = state.aboard, crop = a.crop.findIndex(c => c >= 100);
  if (crop < 0 || a.food >= S.MAX_FOOD) return null;
  const at = D.deckLayout(a.layout).crops[crop];
  return { key: `crop${crop}`, say: 'HARVESTING', x: at.x, y: at.y, near: 60, ticks: 40, done: () => { a.crop[crop] = 0; a.food++; } };
}

const ASKED = {
  fire: [(state, bot) => fireJob(state, bot), 'NO FIRES NOW.'],
  breach: [state => faultJob(state, S.BREACH), 'NO BREACHES NOW.'],
  short: [state => faultJob(state, S.SHORT), 'NO BROKEN WIRING NOW.'],
  duty: [(state, bot, me) => dutyJob(state, me, true), 'NO DUTIES LEFT.'],
  crop: [state => cropJob(state), 'NOTHING RIPE TO HARVEST.'],
};

/** The thing to do now, going by what it has been told. */
function job(state, bot, me) {
  if (state.auto) return null; // SPECTATOR is playing: the work is all yours to watch
  const mode = bot.order?.mode ?? 'auto';
  if (ASKED[mode]) { // do what was asked until there is no more of it
    const [find, none] = ASKED[mode], task = find(state, bot, me);
    if (task) return task;
    botSay(state, bot.did ? 'DONE.' : none);
    bot.order = null;
  }
  if (bot.order) return null; // told to follow, stay or go somewhere
  // on its own, going by the mode: emergencies first, always
  const urgent = fireJob(state, bot) || faultJob(state, S.BREACH) || faultJob(state, S.SHORT);
  const how = state.botMode ?? COWORKER;
  if (urgent || how === ASSISTANT) return urgent;
  if (how === HEAVY) return dutyJob(state, me, true) || cropJob(state);
  // a coworker takes duties only when there are a few, so you get the pick of them
  return (S.jobCount(state.aboard) >= 3 ? dutyJob(state, me, false) : null) || cropJob(state);
}

// ---- orders, typed in the chat ----

/** Something BOLT says in the chat. */
function botSay(state, text) {
  state.chat.push({ n: ++state.chatCount, id: BOT_ID, name: helperOf(state).name, text, tick: state.tick });
  if (state.chat.length > 20) state.chat.shift();
}

// words for the places aboard, and the spot (deck.spots) each means
const PLACES = [['REACTOR', D.REACTOR], ['COOLANT', D.COOLANT], ['FUEL', D.FUEL], ['STORAGE|STORE', D.STORE], ['BRIDGE', D.BRIDGE],
  ['SHIELD', D.SHIELDS], ['LIFE', D.LIFE], ['MED', D.MED], ['GREEN|GARDEN', D.GREEN], ['NAV|PILOT|COCKPIT', D.NAV],
  ['QUARTERS|BED|BUNK', D.QUARTERS], ['GALLEY|KITCHEN', D.GALLEY], ['LAB', D.LAB], ['CARGO', D.CARGO], ['AIRLOCK', D.AIRLOCK]];

export const ORDERS = 'FOLLOW, STAY, WORK (THE NOTEPAD), FIRE, BREACH, WIRES, DUTIES, HARVEST, GO TO (A ROOM)';
export const FLY_ORDERS = 'FLYING: GO TO (A PLANET), AUTOPILOT ON/OFF, LEFT, RIGHT, UP, DOWN, TURN AROUND, FASTER, SLOWER, FULL SPEED, SPEED 20, ALL STOP.';

/** The mode, "COMPLETE THE GAME", and how fast. True if this was about that. */
function autoOrder(state, text, bot, has) {
  const mode = has('SPECTAT|WATCH|(COMPLETE|BEAT|FINISH|PLAY|WIN) (THE )?(WHOLE |ENTIRE )?GAME|AUTO ?PLAY|AUTO ?COMPLETE') ? SPECTATOR
    : has('HEAVY') ? HEAVY : has('CO-? ?WORKER') ? COWORKER : has('ASSIST') ? ASSISTANT : 0;
  const number = /\b(?:LEVEL|EFFICIENCY) ([1-4])\b/.exec(text);
  const named = AUTO_NAME.findIndex((name, i) => i > 0 && new RegExp(`\\b${name}\\b`).test(text));
  const speed = number ? Number(number[1]) : named > 0 && (mode || state.auto) ? named : 0;
  if (state.auto && has('STOP|STAY|WAIT|CANCEL|(AUTO ?PLAY )?OFF\\b')) setAutoplay(state, 0);
  else if (mode === SPECTATOR && has('STOP|OFF\\b')) botSay(state, 'I AM NOT PLAYING.');
  else if (mode || speed) {
    Object.assign(bot, { order: null, task: null, through: null, atHelm: false });
    setMode(state, mode || state.botMode || COWORKER, speed || state.botSpeed || 2);
    if (!mode) botSay(state, `PLAY SPEED: ${AUTO_NAME[state.botSpeed]}.`);
  } else return false;
  return true;
}

/** Orders about flying the ship. `helm` takes the same commands as the pilot seat. True if this was one. */
function flyingOrder(state, text, bot, me, helm, has) {
  const planet = PLANETS.find(n => has(`${n.toUpperCase()}\\b`));
  const auto = has('AUTO ?PILOT');
  const stop = has('ALL STOP|STOP (THE )?(SHIP|ENGINE|FLYING)') || (bot.order?.mode === 'pilot' && has('STOP\\b'));
  const number = /\b(?:SPEED|THROTTLE) (?:TO )?(\d+)/.exec(text);
  const faster = has('FASTER|SPEED UP|ACCELERATE'), slower = has('SLOWER|SLOW DOWN|SLOW\\b');
  const speed = number ? Number(number[1]) : has('FULL SPEED|TOP SPEED|MAX') ? 50 : has('HALF SPEED') ? 25
    : faster ? state.ship.throttle + 10 : slower ? state.ship.throttle - 10 : null;
  const around = has('TURN AROUND|TURN BACK|REVERSE');
  const said = text.replace(/SPEED UP|SLOW DOWN/g, ''); // those are not directions
  const [left, right, up, down] = ['LEFT|WEST', 'RIGHT|EAST', 'UP|NORTH', 'DOWN|SOUTH'].map(w => new RegExp(`\\b(${w})\\b`).test(said));
  const way = around ? [-state.ship.wantX, -state.ship.wantY]
    : left || right || up || down ? [right - left, down - up] : null;
  const take = has('FLY|DRIVE|STEER|PILOT THE|TAKE (THE )?(HELM|WHEEL|CONTROLS|SEAT)');
  if (!planet && !auto && !stop && speed === null && !way && !take && !has('LAND\\b')) return false;

  if (state.landed || me.area === 'planet') botSay(state, 'WE ARE ON THE GROUND. LIFT OFF FIRST.');
  else if (state.asking) botSay(state, 'ANSWER THE LANDING QUESTION FIRST.');
  else if (planet) {
    if (!planetsOut(state.progress).includes(planet)) botSay(state, `${planet.toUpperCase()} IS NOT ON THE CHART YET.`);
    else if (!state.aboard.navAssist) botSay(state, 'THE AUTOPILOT IS OFF. SAY AUTOPILOT ON.');
    else {
      helm({ type: 'setCourse', planet });
      botSay(state, `COURSE SET FOR ${planet.toUpperCase()}.`);
    }
  } else if (auto) {
    const on = has('.*\\bOFF\\b') ? false : has('.*\\bON\\b') ? true : !state.aboard.navAssist;
    state.aboard.navAssist = on;
    if (!on) state.target = null;
    botSay(state, on ? 'AUTOPILOT ON. NAME A PLANET.' : 'AUTOPILOT OFF.');
  } else if (has('LAND\\b')) botSay(state, 'LANDING IS YOUR CALL: TAKE THE PILOT SEAT.');
  else if (state.systems.power <= 0 || state.systems.fuel <= 0) botSay(state, 'I CANNOT: NO POWER OR FUEL.');
  else {
    if (stop) {
      state.target = null;
      helm({ type: 'setThrottle', value: 0 });
    } else {
      if (way) helm({ type: 'steer', x: way[0], y: way[1] });
      if (speed !== null) helm({ type: 'setThrottle', value: speed });
      else if (state.ship.throttle === 0 && state.target === null) helm({ type: 'setThrottle', value: 25 });
    }
    // it stays at the helm until told to do something else
    if (bot.order?.mode !== 'pilot') Object.assign(bot, { order: { mode: 'pilot' }, task: null, through: null, did: false });
    botSay(state, stop ? 'ALL STOP.' : around ? 'COMING ABOUT.' : way ? 'CHANGING COURSE.'
      : speed !== null ? `SPEED ${Math.round(state.ship.throttle)}.` : 'I HAVE THE HELM.');
  }
  return true;
}

/** You said something with BOLT about. */
export function botHear(state, said, helm) {
  const text = said.toUpperCase();
  const bot = state.players[BOT_ID], me = state.players[1];
  if (!bot || !me) return;
  const has = words => new RegExp(`\\b(${words})`).test(text);
  const helping = has('HELP$|COMMANDS|WHAT CAN') || text === '?';
  if (!helping && (autoOrder(state, text, bot, has) || flyingOrder(state, text, bot, me, helm, has))) return;
  const order = (mode, reply, more) => {
    bot.order = mode ? { mode, ...more } : null;
    Object.assign(bot, { task: null, through: null, did: false, atHelm: false });
    botSay(state, reply);
  };
  const aboard = (mode, reply) => (me.area === 'planet' ? botSay(state, 'I CAN ONLY DO THAT ABOARD.') : order(mode, reply));
  const place = PLACES.find(([words]) => has(words));
  if (helping) {
    botSay(state, `SAY: ${ORDERS}.`);
    botSay(state, FLY_ORDERS);
    botSay(state, 'MODES: ASSISTANT, COWORKER, HEAVY LIFTING, SPECTATOR. SPEEDS: CHILL, STEADY, FAST, TURBO. STOP TAKES OVER.');
  }
  else if (state.landed && has('WORK|TASK|NOTEPAD|CARRY ON')) { order(null, 'ON THE NOTEPAD.'); workAgain(state); }
  else if (has('STAY|WAIT|STOP|HOLD')) order('stay', 'STAYING HERE.');
  else if (has('GO\\b|GOTO|HEAD|MOVE') && place) {
    if (me.area === 'planet') botSay(state, 'I CAN ONLY DO THAT ABOARD.');
    else order('go', `GOING TO ${D.whereIs(place[1])}.`, { spot: place[1] });
  } else if (has('FIRE|EXTINGUISH|BURN')) aboard('fire', 'ON THE FIRE.');
  else if (has('BREACH|SEAL|LEAK|HOLE')) aboard('breach', 'ON THE BREACH.');
  else if (has('WIRE|WIRING|SHORT|SPARK')) aboard('short', 'ON THE WIRING.');
  else if (has('DUTY|DUTIES|JOB|TASK|CHORE')) aboard('duty', 'ON THE DUTIES.');
  else if (has('HARVEST|FARM|CROP|FOOD|PLANT')) aboard('crop', 'OFF TO HARVEST.');
  else if (has('FOLLOW|COME|HERE|WITH ME')) order('follow', 'RIGHT BEHIND YOU.');
  else if (has('WORK|FIX|AUTO|FREE|CARRY ON|HELP')) order(null, 'I WILL SEE TO THINGS.');
  else if (has('HI\\b|HELLO|HEY|YO\\b')) botSay(state, 'HELLO! SAY HELP FOR WHAT I CAN DO.');
  else if (has('THANK')) botSay(state, 'ANY TIME.');
  else botSay(state, 'I DO NOT KNOW THAT ONE. SAY HELP.');
}

/** The first door on the way from one room to another, or -1. */
function route(deck, from, to) {
  const via = new Array(deck.walled.length).fill(-1), queue = [to];
  while (queue.length > 0) {
    const room = queue.shift();
    deck.doors.forEach((d, i) => {
      const next = d.a === room ? d.b : d.b === room ? d.a : -1;
      if (next < 0 || next === to || via[next] >= 0) return;
      via[next] = i;
      queue.push(next);
    });
  }
  return via[from];
}

function inRoom(deck, room, x, y) {
  const r = deck.walled[room];
  return { x: Math.max(r.x + 24, Math.min(r.x + r.w - 24, x)), y: Math.max(r.y + 24, Math.min(r.y + r.h - 24, y)) };
}

/** The place in `room` from which to go straight through door i. */
function doorSide(deck, i, room) {
  const d = deck.doors[i], r = deck.walled[room], x = d.x + d.w / 2, y = d.y + d.h / 2;
  return d.w < d.h ? { x: x + (r.x + r.w / 2 < x ? -70 : 70), y } : { x, y: y + (r.y + r.h / 2 < y ? -70 : 70) };
}

/** Where to head this tick to get to `goal`, working any door on the way. */
export function waypoint(state, bot, goal) {
  const a = state.aboard, deck = D.deckLayout(a.layout);
  if (bot.through) { // part way through a doorway
    if (!a.doorOpen[bot.through.door] || dist(bot, bot.through) < 8) bot.through = null;
    else return bot.through;
  }
  const here = D.roomAt(deck, bot.x, bot.y), there = D.roomAt(deck, goal.x, goal.y);
  if (here < 0 || there < 0 || here === there) return goal;
  const door = route(deck, here, there);
  if (door < 0) return goal;
  const entry = doorSide(deck, door, here);
  if (dist(bot, entry) < 30) {
    if (a.doorOpen[door]) {
      const next = deck.doors[door].a === here ? deck.doors[door].b : deck.doors[door].a;
      bot.through = { door, ...doorSide(deck, door, next) };
      return bot.through;
    }
    if ((bot.latch = (bot.latch ?? 0) + 1) >= 30) { openDoor(a, door); bot.latch = 0; }
  }
  return entry;
}

function go(state, bot, to, speed) {
  const dx = to.x - bot.x, dy = to.y - bot.y, d = Math.hypot(dx, dy);
  if (state.landed) { // weight: walk with the keys
    bot.keys = { x: Math.abs(dx) > 4 ? Math.sign(dx) : 0, y: Math.abs(dy) > 4 ? Math.sign(dy) : 0, e: false, shift: d > 250 };
  } else {
    bot.vx = d < 1 ? 0 : dx / d * Math.min(speed, d);
    bot.vy = d < 1 ? 0 : dy / d * Math.min(speed, d);
  }
}

/** The same for your own astronaut in auto play: floating by velocity, walking by the keys. */
export function drift(state, player, to, speed, hands) {
  if (!state.landed) return go(state, player, to, speed);
  const dx = to.x - player.x, dy = to.y - player.y;
  hands.keys(Math.abs(dx) > 4 ? Math.sign(dx) : 0, Math.abs(dy) > 4 ? Math.sign(dy) : 0);
}

const rest = bot => Object.assign(bot, { vx: 0, vy: 0, keys: { x: 0, y: 0, e: false, shift: false } });

/** Outside: a step behind you. */
function walkWith(bot, me) {
  if (bot.area !== 'ashore') Object.assign(bot, { area: 'ashore', x: me.x - 50, y: me.y + 10 });
  const d = dist(bot, me);
  bot.moving = d > 70;
  if (d > 600) { bot.x = me.x - 50; bot.y = me.y; return; } // you went through a door or got whisked off
  if (!bot.moving) return;
  const dx = (me.x - bot.x) / d, dy = (me.y - bot.y) / d, speed = Math.min(6, d / 24);
  bot.x += dx * speed;
  bot.y += dy * speed;
  bot.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}

/** Once a tick, before the crew move. */
export function tickBot(state) {
  const bot = state.players[BOT_ID];
  if (!bot) return;
  const me = state.players[1];
  if (!me) return;
  bot.atHelm = false; // set again below when it is at the controls
  if (state.landed && bot.working) return; // off doing the notepad (work.js)
  if (me.area === 'planet') {
    rest(bot);
    if (bot.order?.mode === 'stay' && bot.area === 'ashore') bot.moving = false;
    else walkWith(bot, me);
    return;
  }
  if (bot.area !== 'deck') { // back aboard with you
    const deck = D.deckLayout(state.aboard.layout), at = me.area === 'deck' ? me : deck.seat;
    Object.assign(bot, { area: 'deck', x: at.x, y: at.y, through: null, tumble: 0 });
    rest(bot);
  }
  const task = job(state, bot, me);
  if (task?.key !== bot.task) {
    bot.task = task?.key ?? null;
    bot.worked = 0;
    if (task && me.area === 'deck') tell(me, `${helperOf(state).name}: ${task.say}.`);
  }
  const deck = D.deckLayout(state.aboard.layout);
  const mode = bot.order?.mode;
  if (!task && mode === 'stay') { rest(bot); return; }
  const going = !task && mode === 'go' ? deck.spots[bot.order.spot] : !task && mode === 'pilot' ? deck.seat : null;
  const goal = task ?? going ?? (me.area === 'deck' ? me : deck.seat);
  const near = task ? task.near : mode === 'pilot' ? 50 : going ? 80 : 100;
  const sameRoom = D.roomAt(deck, bot.x, bot.y) === D.roomAt(deck, goal.x, goal.y);
  if (!bot.through && sameRoom && dist(bot, goal) <= near) { // there
    rest(bot);
    if (going && mode === 'pilot') bot.atHelm = true;
    else if (going) { bot.order = { mode: 'stay' }; botSay(state, 'HERE.'); }
    if (!task) return;
    bot.did = true;
    if (task.hold) bot.keys = { x: 0, y: 0, e: true, shift: false };
    else if (++bot.worked >= task.ticks * (helperIs(state, 'lacunari') ? 0.5 : 1)) { task.done(); bot.task = null; }
    return;
  }
  const room = D.roomAt(deck, goal.x, goal.y);
  const to = waypoint(state, bot, room < 0 ? goal : inRoom(deck, room, goal.x, goal.y));
  go(state, bot, to, Math.hypot(me.x - bot.x, me.y - bot.y) > 500 || task || going ? 6 : 4);
  // wedged on a corner: after a few seconds it squeezes through
  if (!bot.mark || dist(bot, bot.mark) > 30) { bot.mark = { x: bot.x, y: bot.y }; bot.stuck = 0; }
  else if (++bot.stuck > 200) { bot.x = to.x; bot.y = to.y; bot.stuck = 0; bot.through = null; }
}
