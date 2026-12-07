// THE SPARK KING (web only): the little sparkbot of Primer's yard, grown as big as a house and hung from four gold
// strings. It comes when everything but Empyrean is done: you are called back to Primer, wherever you are. It charges
// along a marked lane, drops sparks on marked squares and (once cut) strikes a whole cross. After three of those it
// is spent and sinks within reach: E cuts one string. Four cuts end it. Being hit only sends you back to the start.
// Plain data in state.primer.king; state.recall is the warning before the pull. No drawing, no input.

import { PLANETS } from './starchart.js';
import { BUILT } from './worlds.js';
import { visit } from './hover.js';
import { restartAutoplay } from './autoplay.js';
import { nextRandom } from './rng.js';

export const ARENA = { x0: 1300, x1: 2610, y0: 440, y1: 960 };
export const START = { x: 1420, y: 700 }; // well along the course from the rocket
export const HOME = { x: 2150, y: 700 };
export const RECALL = 400, WAKE = 150, WARN = 55, SPENT = 330, REEL = 70, DYING = 180, CUTS = 4, ATTACKS = 3;
export const SPOT = 44, LANE = 52, BODY = 66, REACH = 130; // half a spark square, half a charge lane, its body, your arm

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inside = (x, y) => ({ x: Math.round(clamp(x, ARENA.x0 + 60, ARENA.x1 - 60)), y: Math.round(clamp(y, ARENA.y0 + 40, ARENA.y1 - 40)) });

/** Is the fight on (here or waiting for you to come back to it)? */
export const kingUp = state => { if (state.primer?.king) state.primer.king = null; return false; }; // (the Spark King is out of the game, even in old saves)

/** Everything but Empyrean is done, and the King has not been beaten. */
export function owed(state) {
  const done = state.progress.done;
  return false && !state.school && !state.primer?.kingBeaten && !done.includes('Empyrean')
    && PLANETS.every(n => n === 'Empyrean' || !BUILT.has(n) || done.includes(n));
}

function wake(state) {
  state.primer.king = { x: HOME.x, y: HOME.y, s: 'wake', t: 0, cuts: 0, n: 0, marks: [], lane: null };
}

/** Everyone to the start of the fight. */
export function begin(state, out) {
  wake(state);
  Object.assign(state.primer, { kingCalled: true, crateBroken: true });
  out.forEach((p, k) => {
    Object.assign(p, { x: START.x, y: START.y + k * 36, frozen: 0, zapped: 0 });
    tell(p, 'THE SPARK KING: Little student. You have been everywhere but the last place.',
      'Nobody leaves school for there until the headmaster says so.',
      'PIP: It is the sparkbot! Somebody has put gold strings on it! Keep off the marked ground, and when it sags, get close and press E to cut one!');
  });
}

/** Once a tick, wherever the ship is: the warning, and then the pull back to Primer. */
export function recallTick(state) {
  if (!state.recall) {
    // (not in the middle of its fight, nor over a question you are being asked)
    if (!state.primer?.kingCalled && !state.asking && owed(state)) state.recall = { t: 0 };
    return;
  }
  if (!owed(state)) { state.recall = null; return; }
  if (++state.recall.t < RECALL) return;
  state.recall = null;
  const auto = state.auto; // auto play fights it too: it starts afresh from Primer
  visit(state, 'Primer', 'PIP: Hold on! I have you!');
  if (auto) restartAutoplay(state, auto);
  begin(state, Object.values(state.players).filter(p => p.area === 'planet' && !p.bot));
}

function strike(state, p) {
  Object.assign(p, { x: START.x, y: START.y, zapped: 50, frozen: 30 });
  say(p, 'ZAPPED! BACK TO THE START OF THE FIGHT.');
}

function attack(state, k, target) {
  k.t = 0;
  const kinds = k.cuts > 0 ? ['charge', 'sparks', 'cross'] : ['charge', 'sparks'];
  k.s = kinds[(k.n + k.cuts) % kinds.length];
  if (k.s === 'charge') {
    // along your row, from whichever end is further from you
    const fromLeft = target.x > (ARENA.x0 + ARENA.x1) / 2, y = inside(0, target.y).y;
    k.lane = { y, from: fromLeft ? ARENA.x0 + 90 : ARENA.x1 - 90, to: fromLeft ? ARENA.x1 - 90 : ARENA.x0 + 90 };
    k.x = k.lane.from;
    k.y = y;
  } else if (k.s === 'sparks') {
    k.marks = [inside(target.x, target.y)];
    for (let i = 0; i < 4 + k.cuts * 2; i++) k.marks.push(inside(ARENA.x0 + nextRandom(state) * (ARENA.x1 - ARENA.x0), ARENA.y0 + nextRandom(state) * (ARENA.y1 - ARENA.y0)));
  } else k.marks = [inside(target.x, target.y)];
}

/** Is a player at (x, y) being hit just now? */
export function hit(k, x, y) {
  if (k.s === 'charge') return k.t >= WARN && Math.abs(x - k.x) < BODY && Math.abs(y - k.lane.y) < LANE;
  if (k.t < WARN) return false;
  if (k.s === 'sparks') return k.marks.some(m => Math.abs(x - m.x) < SPOT && Math.abs(y - m.y) < SPOT);
  if (k.s === 'cross') return k.marks.some(m => Math.abs(x - m.x) < SPOT || Math.abs(y - m.y) < SPOT);
  return false;
}

export function tickKing(state, out) {
  const p = state.primer, k = p.king;
  const here = out.filter(o => !o.bot && o.x > ARENA.x0 - 40); // walk back towards your rocket and it waits
  if (k.s === 'dying') {
    if (++k.t < DYING) return;
    p.king = null;
    p.kingBeaten = true;
    for (const o of out) {
      say(o, 'THE SPARK KING IS BEATEN');
      tell(o, 'Four gold strings lie slack on the grass. They go up, and up: toward Empyrean.',
        'PIP: So that is who was holding them. Go on. School is out.');
    }
    return;
  }
  if (!here.length) { Object.assign(k, { s: 'wake', t: 0, n: 0, marks: [], lane: null, x: HOME.x, y: HOME.y }); return; }
  const target = here[0], quick = 1 + k.cuts * 0.12;
  k.t++;
  if (k.s === 'wake' || k.s === 'reel' || k.s === 'hover') {
    // back over the middle of the yard, then the next thing
    k.x += (HOME.x - k.x) * 0.05;
    k.y += (HOME.y - k.y) * 0.05;
    if (k.t >= (k.s === 'wake' ? WAKE : k.s === 'reel' ? REEL : Math.round(50 / quick))) attack(state, k, target);
  } else if (k.s === 'spent') {
    if (k.t >= SPENT) Object.assign(k, { s: 'hover', t: 0, n: 0 });
    return;
  } else {
    let over = false;
    if (k.s === 'charge') {
      if (k.t >= WARN) {
        const way = Math.sign(k.lane.to - k.lane.from);
        k.x += way * 15 * quick;
        over = (k.lane.to - k.x) * way <= 0;
      }
    } else over = k.t >= WARN + 30;
    for (const o of here) if (!(o.hover?.on || o.untouched) && !(o.zapped > 0) && hit(k, o.x, o.y)) strike(state, o);
    if (over) {
      Object.assign(k, { marks: [], lane: null, t: 0 });
      if (++k.n >= ATTACKS) {
        k.s = 'spent';
        Object.assign(k, inside(k.x, k.y));
        for (const o of here) say(o, 'IT SAGS! GET CLOSE AND PRESS E TO CUT A STRING');
      } else k.s = 'hover';
    }
  }
  for (const o of here) if (o.zapped > 0) o.zapped--;
}

/** E: cut a string while it is spent. True if that is what the press did. */
export function cut(state, player) {
  const k = state.primer.king;
  if (!k || k.s !== 'spent' || Math.hypot(player.x - k.x, player.y - k.y) > REACH) return false;
  k.cuts++;
  Object.assign(k, { t: 0, n: 0, s: k.cuts >= CUTS ? 'dying' : 'reel' });
  say(player, k.cuts >= CUTS ? 'THE LAST STRING!' : `SNIP! ${CUTS - k.cuts} STRINGS LEFT`);
  return true;
}
