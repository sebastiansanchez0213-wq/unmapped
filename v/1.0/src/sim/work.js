// THE ALIEN AT WORK (web only): on a planet your companion does the notepad on its own. It is a real walker on
// that world, driven by the same scripts as auto play (play/), through the same commands your keys send, while
// you do as you like. Say FOLLOW or STAY to keep it beside you, WORK to send it off again. A choice that decides
// someone's fate is put to you: those are yours to make (it trades at counters by itself). The last fight, and Pip's lessons, it leaves to you.

import { WORLDS } from './worlds.js';
import { PLAYS } from './play/index.js';
import { makeHands } from './play/hands.js';
import { mayLeave, shipPlace } from './primer.js';
import { helperOf } from './helpers.js';

const ID = 9; // BOT_ID
const NOT = new Set(['Primer', 'Empyrean']);
const ASSISTANT = 1;
// the choices that weigh on someone: those are never made for you
const yours = id => ['root', 'gambit_king', 'maus', 'pause_spider', 'vigil_lid'].includes(id) || id.startsWith('take_');
const running = new WeakMap(); // state -> { planet, script, fails, wait }

function say(state, text) {
  state.chat.push({ n: ++state.chatCount, id: ID, name: helperOf(state).name, text, tick: state.tick });
  if (state.chat.length > 20) state.chat.shift();
}

/** Should it be at the notepad just now? */
function wanted(state, bot) {
  return !state.school && !state.auto && state.landed && !NOT.has(state.landed) && PLAYS[state.landed] && WORLDS[state.landed]
    && state.botMode !== ASSISTANT && !['stay', 'follow'].includes(bot.order?.mode) && !mayLeave(state);
}

/** Out on the ground, beside you. */
function setOut(state, bot, me) {
  const ws = state.worlds[state.landed], place = shipPlace(state);
  const at = me.area === 'planet' && !me.deep ? { x: me.x, y: me.y } : { x: place.doorX, y: place.ground + (place.up ? -40 : 40) };
  Object.assign(bot, {
    area: 'planet', ...at, vx: 0, vy: 0, tumble: 0, stamina: 1, winded: false, frozen: 0, zapped: 0, face: 'down', working: true,
    keys: { x: 0, y: 0, e: false, shift: false },
  });
  if (!bot.arrived) {
    bot.arrived = true;
    WORLDS[state.landed].arrive(state, ws, bot);
    if (me.area === 'planet' && !me.deep) Object.assign(bot, at);
  }
}

/** Once a tick on a planet; `send` takes the commands it gives, as its own player. */
export function tickWork(state, send) {
  const bot = state.players[ID], me = state.players[1];
  if (!bot || !me) return;
  let job = running.get(state);
  if (job && job.planet !== state.landed) { running.delete(state); job = null; }
  if (!state.landed || !wanted(state, bot) || (job && job.fails >= 4)) {
    if (bot.working) {
      bot.working = false;
      bot.keys = { x: 0, y: 0, e: false, shift: false };
      if (state.landed && mayLeave(state)) say(state, 'THE NOTEPAD IS DONE. WE CAN GO WHEN YOU LIKE.');
      if (job) job.script = null;
    }
    return;
  }
  // it starts once you have been out of the ship yourself
  if (!bot.working && me.area !== 'planet') return;
  if (!job) {
    running.set(state, job = { planet: state.landed, script: null, fails: 0, wait: 120 });
    say(state, 'I WILL MAKE A START ON THE NOTEPAD. SAY FOLLOW IF YOU WANT ME BESIDE YOU.');
  }
  if (bot.area !== 'planet' || !bot.working) setOut(state, bot, me);
  if (bot.choice && yours(bot.choice.id)) { // yours to decide
    if (!me.choice) {
      me.asked = (me.asked ?? 0) + 1;
      me.choice = { ...bot.choice, n: me.asked };
      bot.choice = null;
      say(state, 'THAT CHOICE IS YOURS.');
    }
  } else if (bot.choice) { // a counter or a trade: its script answers; one left open is turned down
    job.open = (job.open ?? 0) + 1;
    if (job.open > 300) { bot.choice = null; job.open = 0; }
  } else job.open = 0;
  if (job.wait > 0) { job.wait--; return; }
  if (!job.script) {
    const h = makeHands(state, send, ID);
    h.say = text => say(state, text);
    h.helm = () => {};
    job.script = PLAYS[state.landed](h);
  }
  let over = false;
  try {
    over = job.script.next().done;
  } catch {
    over = true; // you changed something under its feet: it looks again
  }
  if (over) {
    job.script = null;
    job.wait = 240;
    if (!mayLeave(state) && ++job.fails === 4) say(state, 'I AM STUCK ON THE REST. THIS PART IS YOURS.');
  }
}

/** Told to get on with it again. */
export function workAgain(state) {
  const job = running.get(state);
  if (job) Object.assign(job, { fails: 0, script: null, wait: 0 });
}