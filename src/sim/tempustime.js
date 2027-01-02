// Tempus's own time: the time belt (TimeTools.java) and frozen moments with the Pause
// (Tempus.updateFreeze). No drawing, no input; the state is plain data.

import { nextRandom } from './rng.js';
import * as B from './pause.js';
import { gain } from './bag.js';
import { ask } from './choice.js';

export const TOOL_NAME = ['STILLWATCH', 'BACKSPRING', 'DRAGGLASS', 'QUICKENING COIL'];
export const TOOL_ITEMS = [['clock_gear', 'rime_crystal', 'time_fragment'], ['tockcoil', 'clock_gear', 'echo_pod'],
  ['hourglass', 'pale_glass', 'marsh_moss'], ['gnomon_spine', 'dust_glass', 'spire_wood']];
export const TOOL_HOW = ['tap 1 to stop', 'hold 2 to reverse', 'tap 3 to slow', 'hold 4 to speed up'];
export const STOP = 0, BACK = 1, SLOW = 2, FAST = 3;
export const STOP_FRAMES = 300, SLOW_FRAMES = 600;
const BACK_DRAIN = 1 / 420, FAST_DRAIN = 1 / 480, WIND_BACK = 1 / 2400;
const REMEMBERED = 1560; // how far back the game keeps its record

export const FREEZE_FRAMES = 3000, SWITCH_REACH = 40;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const tenth = v => Math.round(v * 10) / 10;

export const create = () => ({
  belt: { owned: [false, false, false, false], charge: [1, 1, 1, 1], stop: 0, slow: 0, fast: false, back: false, flash: 0, lit: -1 },
  freeze: null, clockBack: 0, pauseBeaten: false, gotCore: false, hinted: false,
});

// ---- the belt, once a tick ----

export function beltTick(state, ws, out, nearClock) {
  const belt = ws.belt;
  belt.owned = state.primer.timeTools ?? belt.owned;
  if (belt.flash > 0) belt.flash--;
  if (belt.stop > 0) belt.stop--;
  if (belt.slow > 0) belt.slow--;
  const wind = nearClock ? WIND_BACK * 8 : WIND_BACK;
  for (let k = 0; k < 4; k++) {
    if (belt.owned[k] && !(k === STOP && belt.stop > 0) && !(k === SLOW && belt.slow > 0)) belt.charge[k] = Math.min(1, belt.charge[k] + wind);
  }
  const holds = (flag, k) => !ws.freeze && belt.owned[k] && belt.charge[k] > 0 && out.some(p => p.holding?.[flag]);
  ws.line ??= 0; // the belt's own count of moments: it runs backwards under the Backspring
  ws.undo ??= [];
  belt.back = holds('back', BACK);
  belt.fast = !belt.back && holds('fast', FAST);
  const light = k => { belt.flash = 30; belt.lit = k; };
  if (belt.fast) { belt.charge[FAST] = Math.max(0, belt.charge[FAST] - FAST_DRAIN); light(FAST); }
  if (belt.back) { // the world plays backwards round you
    belt.charge[BACK] = Math.max(0, belt.charge[BACK] - BACK_DRAIN);
    light(BACK);
    ws.line -= 0.5; // half speed, as in the game: two ticks for each moment taken back
    while (ws.undo.length && ws.undo[ws.undo.length - 1][0] > ws.line) {
      const [, what, key] = ws.undo.pop();
      delete ws[what]?.[key];
    }
    return;
  }
  ws.line++;
  while (ws.undo.length && ws.line - ws.undo[0][0] > REMEMBERED) ws.undo.shift();
}

/** Something taken or cut (a key put into ws[what]), which the Backspring can put back. What you got stays in your bag. */
export function remember(ws, what, key) {
  (ws.undo ??= []).push([ws.line ?? 0, what, key]);
  if (ws.undo.length > 100) ws.undo.shift();
}

/** 1 and 3 are tapped. */
export function tapTool(ws, player, k) {
  const belt = ws.belt;
  if (ws.freeze || !belt.owned[k] || (k !== STOP && k !== SLOW)) return;
  if (belt.charge[k] < 1) return say(player, `THE ${TOOL_NAME[k]} IS STILL WINDING UP`);
  belt.charge[k] = 0;
  belt.flash = 30;
  belt.lit = k;
  belt.stop = k === STOP ? STOP_FRAMES : 0;
  belt.slow = k === SLOW ? SLOW_FRAMES : 0;
  say(player, k === STOP ? 'THE WORLD STOPS' : 'THE WORLD SLOWS');
}

export const speedScale = ws => (ws.belt.fast ? 2 : ws.belt.slow > 0 ? 0.5 : 1);

// ---- frozen moments ----

/** The freeze switches stop time, and nothing more. The Pause himself comes only into the last jump of Ysmere (startFight). */
export function startFreeze(state, ws, player, out) {
  const at = {}, scraps = [];
  if (ws.pauseBeaten) for (const k of [-1, 1]) scraps.push([tenth(player.x + k * (60 + nextRandom(state) * 40)), tenth(player.y + 50 + nextRandom(state) * 30), 0]); // what he shed still lies about in stopped time
  for (const p of out) { at[p.id] = [p.x, p.y]; delete p.roll; }
  ws.freeze = { left: FREEZE_FRAMES, at, boss: null, down: [], scraps };
  ws.belt.stop = ws.belt.slow = 0;
  for (const p of out) say(p, ws.pauseBeaten ? 'TIME HOLDS STILL.' : 'TIME HOLDS STILL. FAR OFF, SOMETHING BIG IS WAITING IN IT.');
}

/** He steps into the ring. Whoever is in the city or near it fights; struck down, you are back beside `home`, the switch. */
export function startFight(state, ws, player, out, ring, home) {
  const a = nextRandom(state) * Math.PI * 2;
  const boss = B.spawn(ring.x, ring.y);
  boss.eyeX = tenth(ring.x + Math.cos(a) * 300);
  boss.eyeY = tenth(ring.y + Math.sin(a) * 200);
  const off = p => Math.hypot(p.x - ring.x, p.y - ring.y), at = {};
  out.forEach((p, k) => {
    if (p !== player && off(p) > 2400) { at[p.id] = [p.x, p.y]; return; } // (someone far off on the planet stays there)
    at[p.id] = [home.x - 30 + (k % 3) * 30, home.y + 40];
    if (off(p) > B.ARENA - 60) [p.x, p.y] = at[p.id];
  });
  for (const p of out) delete p.roll;
  ws.freeze = { left: FREEZE_FRAMES, at, boss, down: [], scraps: [], city: true }; // (how far his clock is wound back stays from one try to the next)
  ws.belt.stop = ws.belt.slow = 0;
  for (const p of out) say(p, 'HALF WAY HOME, TIME STOPS.');
  if (!ws.hinted) {
    ws.hinted = true;
    for (const p of out) tell(p, 'THE PAUSE steps into the square. While it stands here no time can pass, and nobody goes home.', 'When it tires, HIT its heart (E or your powers) to wind its clock back. Tap SHIFT to roll.');
  }
}

export function thaw(ws, out, why) {
  const f = ws.freeze;
  if (!f) return;
  for (const p of out) {
    const at = f.at[p.id];
    if (at) { p.x = at[0]; p.y = at[1]; }
    delete p.roll;
    say(p, why ?? 'TIME SNAPS BACK.');
  }
  ws.freeze = null;
}

export function freezeTick(state, ws, out, solid) {
  const f = ws.freeze;
  if (!f) return;
  if (!out.length) { ws.freeze = null; return; }
  const down = new Set(f.down), b = f.boss;
  // who is in the fight: those who were in the ring when it opened, and still stand
  const fighters = b ? out.filter(p => !down.has(p.id) && Math.hypot(p.x - b.cx, p.y - b.cy) < B.ARENA + 40) : [];
  for (const p of out) {
    const r = p.roll;
    if (!r) continue;
    if (r.cool > 0) r.cool--;
    if (r.inv > 0) r.inv--;
    if (r.flash > 0) r.flash--;
    if (r.t > 0) {
      r.t--;
      const x = p.x + r.dx * 7.5, y = p.y + r.dy * 7.5;
      if (!solid(x, y) && !B.blocks(b, x, y)) { p.x = x; p.y = y; }
    }
  }
  for (const s of f.scraps) s[2]++;

  if (!b) {
    if (--f.left <= 0) thaw(ws, out);
    return;
  }
  f.left = Math.max(f.left, 600);
  const wind = { v: ws.clockBack };
  let died = B.update(state, b, wind, fighters, down);
  if (!died && state.tick % 2) died = B.update(state, b, wind, fighters.filter(p => !down.has(p.id)), down); // (half as fast again)
  ws.clockBack = wind.v;
  // now and then a scrap of its flesh sloughs off where it walks
  if (b.age % 150 === 75 && f.scraps.length < 5 && b.state !== B.DYING) {
    f.scraps.push([tenth(b.eyeX + (nextRandom(state) - 0.5) * 30), tenth(b.eyeY + 40 + nextRandom(state) * 20), 0]);
  }
  for (const p of out) {
    if (!down.has(p.id) || f.down.includes(p.id)) continue;
    f.down.push(p.id);
    const at = f.at[p.id];
    if (at) { p.x = at[0]; p.y = at[1]; }
    say(p, 'THE PAUSE STRUCK YOU DOWN.');
  }
  if (fighters.length && fighters.every(p => down.has(p.id))) return thaw(ws, out, 'THE PAUSE STRUCK YOU DOWN. HOLD E AT THE SWITCH TO TRY AGAIN.');
  if (!fighters.length && b.state !== B.DYING) return thaw(ws, out);
  if (!died) return;
  // it lies still at midnight
  const who = fighters[0] ?? out[0];
  if (!ws.gotCore) { ws.gotCore = true; gain(state, who, 'pause_core'); }
  ws.pauseBeaten = true;
  ws.clockBack = 0;
  f.boss = null;
  f.down = [];
  f.left = Math.min(f.left, 600);
  ask(who, 'pause_spider', 'The Pause lies still at midnight, its clock wound all the way back. It is only a spider now, tired and very small inside. It will sleep a hundred years, or you could make sure it never wakes.',
    'LET IT SLEEP', 'SMASH ITS CLOCK');
}

export function chose(state, player, k) {
  if (player.choice?.id !== 'pause_spider') return false;
  player.choice = null;
  (state.deeds ??= {}).pause_spider = k === 0 ? 'helped' : 'hurt';
  tell(player, k === 0 ? 'You leave its clock ticking softly. The spider curls up and goes to sleep. Something still beats where it lay.'
    : 'Glass and springs everywhere. The Pause comes apart. Something still beats where it stood.');
  return true;
}
