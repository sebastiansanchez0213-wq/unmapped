// Corona's animals on the surface (CoronaLife.Critter) and its heartsnails. They wander in from out of sight, and E
// does something with most of them: pluck a bulb, take a pearl, catch one, feed and tame a roller, cut a snail.

import * as M from './coronamap.js';
import { nextRandom } from './rng.js';
import { gain, spend } from './bag.js';

export const AORTELOPE = 2, THUMPLING = 0, CLOTBUG = 1, CARDIFLIT = 3;
// the species the game uses: [number, what it does, home country, half sunk and never moving, name]
const SPECIES = [
  [0, AORTELOPE, M.MUSCLE, false, 'RIBROLLER'], [3, AORTELOPE, M.SCAR, false, 'CRESTWHEEL'], [4, CARDIFLIT, M.SCAR, false, 'NEEDLEFIN'],
  [6, CARDIFLIT, M.VEINS, false, 'TWIN ORRERY'], [7, CLOTBUG, M.VEINS, true, 'IRISPOD'], [8, THUMPLING, M.VEINS, false, 'SKITTERLEG'],
  [9, THUMPLING, M.BRUISE, false, 'STALKCOIL'], [10, CARDIFLIT, M.BRUISE, false, 'LANTERN ORRERY'], [11, CLOTBUG, M.BRUISE, true, 'SPIRAL SENTINEL'],
];
const SHARES = { [M.MUSCLE]: [M.SCAR, M.VEINS], 4: [M.BRUISE, M.VEINS] };
const SNAIL = 520;

const tenth = v => Math.round(v * 10) / 10;
const hundredth = v => Math.round(v * 100) / 100;
const say = (player, text) => { player.notice = text; player.noticeId++; };

function spawn(state, ws, p) {
  const random = () => nextRandom(state);
  const a = random() * Math.PI * 2, d = 380 + random() * 520, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
  if (x < 60 || y < 60 || x > M.MW - 60 || y > M.MH - 60) return;
  const biome = M.biome(x, y);
  let here = SPECIES.filter(s => s[2] === biome);
  if (here.length < 2) here = here.concat(SPECIES.filter(s => (SHARES[biome] ?? []).includes(s[2]) && !s[3]));
  if (!here.length) return;
  const [sp, kind] = here[Math.floor(random() * here.length)];
  const n = kind === AORTELOPE ? 2 + Math.floor(random() * 3) : kind === CLOTBUG ? 1 + Math.floor(random() * 2) : 1; // (the rollers go in herds)
  for (let k = 0; k < n; k++) {
    ws.herd.push({ n: (ws.herdN = (ws.herdN ?? 0) + 1), sp, kind, biome, x: Math.round(x + (k ? random() * 160 - 80 : 0)), y: Math.round(y + (k ? random() * 120 - 60 : 0)),
      heading: hundredth(random() * 6.28), speed: 0, timer: Math.floor(random() * 120), hop: 0, t: 0, anim: 0, left: 0 });
  }
}

function step(state, c, p) {
  const random = () => nextRandom(state);
  const turn = by => { c.heading = hundredth(c.heading + (random() - 0.5) * by); };
  c.t++;
  const pd = Math.hypot(p.x - c.x, p.y - c.y), away = Math.atan2(c.y - p.y, c.x - p.x), toward = hundredth(Math.atan2(p.y - c.y, p.x - c.x));
  const still = SPECIES.find(s => s[0] === c.sp)?.[3];
  let speed = 0;
  if (c.kind === THUMPLING) { // bursts of hopping; more, and away, when you are close
    if (c.hop > 0) { c.hop--; speed = 3.2; c.anim = 1; }
    else {
      c.anim = 0;
      if (--c.timer <= 0) {
        if (pd < 260) { c.heading = hundredth(away); turn(0.8); } else turn(2);
        c.hop = 14;
        c.timer = pd < 260 ? 10 : 40 + Math.floor(random() * 80);
      }
    }
  } else if (c.kind === CLOTBUG) { // slow and steady; it fans open, and snaps shut now and then
    if (--c.timer <= 0) { turn(1.6); c.timer = 60 + Math.floor(random() * 120); }
    if (c.hop > 0) c.hop--;
    c.anim = c.hop > 0 || c.t % 150 >= 100 || (c.done && c.t % 150 >= 30) ? 1 : 0;
    speed = still ? 0 : c.anim === 0 ? 0.15 : 0.45;
  } else if (c.kind === AORTELOPE) { // grazes, ambles, and bolts when you come close (unless you carry pulse bulbs)
    if (c.tamed) { // yours: it rolls along after you
      if (pd > 900) { c.x = Math.round(p.x - Math.cos(c.heading) * 120); c.y = Math.round(p.y - Math.sin(c.heading) * 120); }
      c.heading = toward;
      speed = pd > 110 ? Math.min(3.2, 1 + pd / 120) : 0;
    } else if (pd < 320 && state.primer.bag.includes('sample_pulse_bulb')) {
      c.heading = toward;
      speed = pd > 60 ? 1.2 : 0;
    } else {
      if (pd < 240) { c.heading = hundredth(away); c.speed = 2.8; }
      else if (--c.timer <= 0) {
        c.speed = random() < 1 / 3 ? 0.9 : 0;
        turn(1.2);
        c.timer = 80 + Math.floor(random() * 160);
      }
      speed = c.speed;
      if (pd >= 240 && c.speed > 2) c.speed = 0.9;
    }
    c.anim = speed > 0 ? Math.floor(c.t / (speed > 2 ? 3 : 8)) & 1 : 0;
  } else { // a slow glide, its bulbs circling
    if (--c.timer <= 0) { turn(2.4); c.timer = 30 + Math.floor(random() * 60); }
    if (c.hop > 0) { c.hop--; c.heading = hundredth(away); }
    speed = c.hop > 0 ? 1.8 : 0.7;
    c.anim = Math.floor(c.t / (c.hop > 0 ? 4 : 9)) & 1;
  }
  const vx = Math.cos(c.heading) * speed, vy = Math.sin(c.heading) * speed;
  c.x = tenth(Math.max(20, Math.min(M.MW - 20, c.x + vx)));
  c.y = tenth(Math.max(20, Math.min(M.MH - 20, c.y + vy)));
  if (Math.abs(vx) > 0.1) c.left = vx < 0 ? 1 : 0;
}

/** Every tick: the animals near whoever is on the surface live their lives. */
export function herdTick(state, ws, out) {
  ws.herd ??= [];
  if (!out.length) return;
  const nearest = c => out.reduce((a, b) => (Math.hypot(a.x - c.x, a.y - c.y) <= Math.hypot(b.x - c.x, b.y - c.y) ? a : b));
  ws.herd = ws.herd.filter(c => c.tamed || out.some(p => Math.hypot(c.x - p.x, c.y - p.y) <= 1500));
  for (const c of ws.herd) {
    const p = nearest(c);
    step(state, c, p);
    if (c.tamed && --c.dig <= 0) { // it digs things up
      c.dig = 2000 + Math.floor(nextRandom(state) * 1000);
      gain(state, p, 'sample_gristle_pearl');
      say(p, 'YOUR ROLLER DUG UP A GRISTLE PEARL');
    }
  }
  const have = ws.herd.length;
  if (have < 24 && Math.floor(nextRandom(state) * (have < 12 ? 2 : 14)) === 0) spawn(state, ws, out[Math.floor(nextRandom(state) * out.length)]);
}

// ---- the heartsnails: one in about a third of the 520 squares, the same every visit ----

export function snailIn(gx, gy) {
  const h = M.cell(gx, gy, 991);
  return h % 100 >= 34 ? null : { key: `${gx},${gy}`, h, x: gx * SNAIL + (h >>> 7) % 460, y: gy * SNAIL + (h >>> 16) % 460 };
}
export const SNAIL_CELL = SNAIL;

// ---- what E does ----

/** Everything alive within reach that E would do something with. */
export function critterTargets(state, ws, player, add) {
  const bulbs = state.primer.bag.includes('sample_pulse_bulb');
  for (const c of ws.herd ?? []) {
    const can = c.kind === AORTELOPE ? !c.tamed && bulbs : c.kind === THUMPLING ? true : !c.done;
    if (can) add(c.x, c.y, 62, { critter: c.n }, 60);
  }
  for (let gy = Math.floor((player.y - 80) / SNAIL); gy <= Math.floor((player.y + 80) / SNAIL); gy++) {
    for (let gx = Math.floor((player.x - 80) / SNAIL); gx <= Math.floor((player.x + 80) / SNAIL); gx++) {
      const s = snailIn(gx, gy);
      if (s && !ws.snails?.[s.key]) add(s.x, s.y, 55, { snail: s.key }, 40);
    }
  }
}

export function useCritter(state, ws, player, t) {
  if (t.snail) {
    (ws.snails ??= {})[t.snail] = 1;
    gain(state, player, 'snail_meat');
    return say(player, '+1 SNAIL MEAT');
  }
  const c = ws.herd.find(o => o.n === t.critter);
  if (!c) return;
  const name = SPECIES.find(s => s[0] === c.sp)[4];
  if (c.kind === CARDIFLIT) {
    gain(state, player, 'sample_orrery_bulb');
    c.done = 1;
    c.hop = 200;
    say(player, `PLUCKED A BULB FROM THE ${name}`);
  } else if (c.kind === CLOTBUG) {
    if (c.anim !== 0) { c.hop = 120; return say(player, 'IT SNAPPED SHUT'); } // (only while it is fanned open)
    gain(state, player, 'sample_fan_pearl');
    c.done = 1;
    say(player, `TOOK A PEARL FROM THE ${name}`);
  } else if (c.kind === THUMPLING) {
    gain(state, player, `sample_${name.toLowerCase().replace(/ /g, '_')}`);
    ws.herd.splice(ws.herd.indexOf(c), 1);
    say(player, `CAUGHT A ${name}`);
  } else {
    spend(state, 'sample_pulse_bulb');
    c.fed = (c.fed ?? 0) + 1;
    if (c.fed >= 3) {
      c.tamed = 1;
      c.dig = 2000;
      say(player, `THE ${name} IS YOURS`);
    } else say(player, `FED THE ${name} ${c.fed}/3`);
  }
}
