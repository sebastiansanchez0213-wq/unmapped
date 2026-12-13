// Tempus's own time: the time belt (TimeTools.java), the ghosts (Allay.java), and frozen moments with the Fragsense
// and the Pause (Tempus.updateFreeze). No drawing, no input; the state is plain data.

import { JavaRandom, nextRandom } from './rng.js';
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

export const FREEZE_FRAMES = 3000, SWITCH_REACH = 40, GHOSTS = 50, GHOST_REACH = 46, TAME_REACH = 70, PAUSE_WARN = 260;
export const CALM = 0, HAPPY = 1, SCARED = 2, FADING = 3, HIDDEN = 4, ANGRY = 5;
const HAPPY_FRAMES = 600, FLEE_FRAMES = 200, FADE_FRAMES = 100, HIDDEN_FRAMES = 750, ANGRY_FRAMES = 300;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const tenth = v => Math.round(v * 10) / 10;

export const create = () => ({
  belt: { owned: [false, false, false, false], charge: [1, 1, 1, 1], stop: 0, slow: 0, fast: false, back: false, flash: 0, lit: -1 },
  ghosts: {}, ghostPast: [], ghostClock: 0, freeze: null, clockBack: 0, pauseBeaten: false, gotCore: false, hinted: false,
});

// ---- the ghosts ----

let homes = null;
/** Where each ghost lives, and its own look (the same ghost always looks the same). */
export function ghostHomes(ground, cx, cy) {
  if (homes) return homes;
  const r = new JavaRandom(90317 + 500);
  homes = [];
  for (let k = 0; k < GHOSTS; k++) {
    const [x, y] = ground(10 + r.nextInt(cx - 20), 10 + r.nextInt(cy - 20));
    const mix = BigInt.asUintN(64, BigInt(90317 + 500 + k) * 6364136223846793005n + 1442695040888963407n);
    const h = Number((mix >> 33n) & 0x7fffffffn);
    const shade = (h % 100) / 100, eyes = Math.floor(h / 100) % 5, half = 6 + Math.floor(h / 500) % 6, body = 6 + Math.floor(h / 2000) % 6;
    const scared = 0.4 * ((11 - half) / 5) + 0.3 * [0.5, 0.2, 0.4, 1, 0.8][eyes] + 0.3 * shade;
    homes.push({ k, x, y, shade, eyes, half, body, scared });
  }
  return homes;
}

/** A calm ghost drifting about its home. */
const drift = (h, t) => [h.x + Math.sin(t * 0.021 + h.k) * 12, h.y + Math.cos(t * 0.017 + h.k) * 8];

/** Where ghost k is, and in what mood. */
export function ghostAt(ws, h) {
  const g = ws.ghosts[h.k];
  if (g) return g;
  const [x, y] = drift(h, ws.ghostClock);
  return { x, y, mood: CALM, left: 0 };
}

export function startle(state, ws, h) {
  const at = ghostAt(ws, h);
  if (at.mood !== CALM) return;
  const scared = Math.max(0.25, 1 + 2 * (h.scared - 0.5)), angry = Math.max(0.25, 1 - 2 * (h.scared - 0.5));
  const roll = nextRandom(state) * (1 + scared + angry);
  const mood = roll < 1 ? HAPPY : roll < 1 + scared ? SCARED : ANGRY;
  ws.ghosts[h.k] = { x: at.x, y: at.y, mood, left: mood === HAPPY ? HAPPY_FRAMES : mood === SCARED ? FLEE_FRAMES : ANGRY_FRAMES, cool: 0 };
}

function ghostStep(ws, hs, out, solid) {
  ws.ghostClock++;
  for (const key of Object.keys(ws.ghosts)) {
    const g = ws.ghosts[key], h = hs[key];
    let p = null, d = 1;
    for (const q of out) {
      const dq = Math.hypot(q.x - g.x, q.y - g.y);
      if (!p || dq < d) { p = q; d = Math.max(1, dq); }
    }
    const ux = p ? (p.x - g.x) / d : 0, uy = p ? (p.y - g.y) / d : 0;
    if (g.cool > 0) g.cool--;
    const move = (sx, sy) => { g.x = tenth(g.x + sx); g.y = tenth(g.y + sy); };
    if (g.mood === HAPPY) {
      if (d > 50) move(ux * 2.4, uy * 2.4);
      if (--g.left <= 0) g.mood = CALM;
    } else if (g.mood === SCARED) {
      move(-ux * 4.2, -uy * 4.2);
      if (--g.left <= 0) { g.mood = FADING; g.left = FADE_FRAMES; }
    } else if (g.mood === FADING) {
      move(-ux * 2.1, -uy * 2.1);
      if (--g.left <= 0) { g.mood = HIDDEN; g.left = HIDDEN_FRAMES; }
    } else if (g.mood === HIDDEN) {
      if (--g.left <= 0) delete ws.ghosts[key];
    } else if (g.mood === ANGRY) {
      move(ux * 3.2, uy * 3.2);
      if (p && d < 18 && g.cool === 0) { // knocked back
        const x = p.x + ux * 34, y = p.y + uy * 34;
        if (!solid(x, y)) { p.x = x; p.y = y; }
        g.cool = 40;
      }
      if (--g.left <= 0) g.mood = CALM;
    } else { // drifting home
      const [hx, hy] = drift(h, ws.ghostClock);
      move((hx - g.x) * 0.05, (hy - g.y) * 0.05);
      if (Math.hypot(hx - g.x, hy - g.y) < 2) delete ws.ghosts[key];
    }
  }
}

// ---- the belt, once a tick ----

export function beltTick(state, ws, out, nearClock, hs, solid) {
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
    if (state.tick % 8 === 0 && ws.ghostPast.length) {
      const past = ws.ghostPast.pop();
      ws.ghosts = past.ghosts;
      ws.ghostClock = past.clock;
    }
    return;
  }
  ws.line++;
  while (ws.undo.length && ws.line - ws.undo[0][0] > REMEMBERED) ws.undo.shift();
  const ticks = belt.stop > 0 ? 0 : belt.fast ? 2 : belt.slow > 0 && state.tick % 2 ? 0 : 1;
  for (let i = 0; i < ticks; i++) ghostStep(ws, hs, out, solid);
  if (ws.belt.owned[BACK] && state.tick % 4 === 0) {
    ws.ghostPast.push({ ghosts: structuredClone(ws.ghosts), clock: ws.ghostClock });
    if (ws.ghostPast.length > 60) ws.ghostPast.shift();
  }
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

export function startFreeze(state, ws, player, out) {
  const a = nextRandom(state) * Math.PI * 2;
  const boss = B.spawn(Math.round(player.x), Math.round(player.y));
  boss.eyeX = tenth(player.x + Math.cos(a) * 300);
  boss.eyeY = tenth(player.y + Math.sin(a) * 200);
  const at = {};
  for (const p of out) { at[p.id] = [p.x, p.y]; delete p.roll; }
  ws.freeze = {
    left: FREEZE_FRAMES, at, boss, down: [], scraps: [],
    frags: [0, 1].map(i => ({ x: tenth(player.x - 120 + i * 240), y: tenth(player.y - 80), wander: tenth(nextRandom(state) * 6.28), tamed: false })),
  };
  ws.belt.stop = ws.belt.slow = 0;
  for (const p of out) say(p, 'TIME HOLDS STILL.');
  if (!ws.hinted) {
    ws.hinted = true;
    for (const p of out) tell(p, 'THE PAUSE comes. When it tires, HOLD E to wind its clock back. Tap SHIFT to roll.');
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
  const lead = f.frags.length && out[0];
  f.frags.forEach((g, i) => { // the Fragsense float about; a tamed one stays by whoever tamed it
    const who = out.find(p => p.id === g.tamed) ?? lead;
    const a = g.tamed ? state.tick * 0.008 + i * Math.PI + Math.sin(state.tick * 0.013 + i * 2) * 1.8 : g.wander + state.tick * 0.002;
    const near = 48 + Math.sin(state.tick * 0.021 + i * 3) * 30; // (a tame one drifts in and out, never on a fixed ring)
    const tx = who.x + Math.cos(a) * (g.tamed ? near : 120), ty = who.y + (g.tamed ? -26 + Math.sin(a * 1.3) * 10 : Math.sin(a) * 120);
    g.x = tenth(g.x + (tx - g.x) * 0.015);
    g.y = tenth(g.y + (ty - g.y) * 0.015);
  });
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
  if (fighters.length && fighters.every(p => down.has(p.id))) return thaw(ws, out, 'THE PAUSE STRUCK YOU DOWN. TIME SNAPS BACK.');
  if (!fighters.length && b.state !== B.DYING) return thaw(ws, out);
  if (!died) return;
  // it lies still at midnight
  const who = fighters[0] ?? out[0];
  if (!ws.gotCore) { ws.gotCore = true; gain(state, who, 'pause_core'); }
  ws.pauseBeaten = true;
  ws.clockBack = 0;
  f.boss = null;
  f.down = [];
  f.left = Math.min(f.left, 900);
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
