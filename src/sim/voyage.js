// WHAT HAPPENS ON THE WAY (web only): while somebody sits in the pilot seat, space is not empty. Rocks, comets, sun waves,
// static, wrecks to pick over, lost pods, things that cling to the hull, an engine that sputters. The ship slides about the
// screen with the movement keys and cuts with SPACE. Everything here is in screen pixels round the middle of the view;
// what flies past comes from where the ship is heading. No drawing, no input.

import { nextRandom } from './rng.js';
import { breakOut, BREACH, SHORT, MAX_PARTS, JOB_AT, jobAt } from './shipsim.js';

const { hypot, abs, sign, min, max, floor, sin, cos } = Math;
export const LIMIT = [390, 225]; // how far from the middle the ship can slide
export const LANE = 36, GAP = 230, WARN = 70, SHOOT = 24, BOLT = 72, BOLT_AT = 62, HOLD = 260, REACH = 190, BEAM = 380, TAPS = 4;
const HALF = 60, WIDE = 30; // the ship: a bar this long either way, this thick
const DEBRIS = 11; // CLEAR HULL DEBRIS, in shipsim's list of duties

// name, what to do, how many ticks, is it out to hurt you
export const EVENTS = {
  rocks: ['ROCK FIELD', 'SLIDE CLEAR OF THEM, OR CUT THEM UP', 1500, true],
  comets: ['COMETS', 'GET OUT OF THE RED LANES', 1150, true],
  waves: ['SUN WAVES', 'GO THROUGH THE GAPS', 1250, true],
  static: ['STATIC STORM', 'KEEP OFF THE RED SQUARES. THE CLOUDS DRAIN POWER', 1350, true],
  wreck: ['A WRECK', 'FLY INTO WHAT IT LOST. MIND THE WRECK', 1500, false],
  pod: ['A LOST POD', 'STAY CLOSE UNTIL THE LINE HOLDS', 1500, false],
  cling: ['CLINGERS', 'CUT THEM DOWN. IF ONE HOLDS ON, SHAKE IT OFF: LEFT, RIGHT, LEFT', 1500, true],
  sputter: ['THE ENGINE SPUTTERS', 'PRESS SPACE WHEN THE MARK IS IN THE GREEN', 1200, false],
};
export const LOOT = ['CRATE', 'FUEL', 'WATER', 'PARTS'];

const fresh = () => ({ x: 0, y: 0, vx: 0, vy: 0, wx: 0, wy: 0, things: [], ev: null, wait: 500, bag: [], stuck: 0, shakes: 0, lastX: 0, lastY: 0, hurt: 0, cool: 0, beam: 0, cut: 0, hits: 0, word: null, saved: 0 });

const say = (sky, text, good = true) => { sky.word = { text, good, t: 0 }; };
const roll = (state, a, b) => a + nextRandom(state) * (b - a);
/** From along the heading and across it to the screen. */
const spot = (ship, along, across) => [ship.dirX * along - ship.dirY * across, ship.dirY * along + ship.dirX * across];
const along = (ship, x, y) => x * ship.dirX + y * ship.dirY, across = (ship, x, y) => y * ship.dirX - x * ship.dirY;

/** How far (x, y) is from the hull of a ship at (sx, sy). */
function clear(ship, sx, sy, x, y) {
  const a = max(-HALF, min(HALF, along(ship, x - sx, y - sy)));
  return hypot(x - sx - ship.dirX * a, y - sy - ship.dirY * a) - WIDE;
}

function hit(state, sky, much, takes = null) {
  if (sky.hurt > 0) return;
  const g = state.systems;
  sky.hurt = 50; sky.hits++;
  if (sky.ev) sky.ev.hits++;
  if (takes) g[takes] = max(0, g[takes] - 5);
  if (g.shield > 0) { g.shield = max(0, g.shield - much); if (g.shield <= 0) say(sky, 'THE SHIELD IS DOWN', false); return; }
  g.hull = max(0, g.hull - 6);
  if (nextRandom(state) < 0.45) { breakOut(state, BREACH); say(sky, 'HULL BREACHED! SOMEBODY HAS TO SEAL IT', false); }
}

function gain(state, sky, kind) {
  const g = state.systems, a = state.aboard;
  if (kind === 0) { if (g.supplyCrates < 8) g.supplyCrates++; else a.parts = min(MAX_PARTS, a.parts + 1); }
  else if (kind === 1) g.fuel = min(100, g.fuel + 8);
  else if (kind === 2) a.water = min(100, a.water + 10);
  else a.parts = min(MAX_PARTS, a.parts + 1);
  sky.got = (sky.got ?? 0) + 1;
  sky.last = { kind, t: 0 };
}

const rock = (state, r, at, u, more = {}) => { const [x, y] = spot(state.ship, at, u); return { k: 'rock', x, y, vx: roll(state, -0.5, 0.5), vy: roll(state, -0.5, 0.5), r, s: floor(nextRandom(state) * 3), m: roll(state, 0.85, 1.35), t: 0, ...more }; };
const loot = (state, x, y, kind = floor(nextRandom(state) * 4)) => ({ k: 'loot', x, y, vx: roll(state, -0.4, 0.4), vy: roll(state, -0.4, 0.4), r: 16, s: kind, m: 0.8, t: 0 });

function begin(state, sky) {
  if (!sky.bag.length) { // every kind comes once before any comes again
    const all = Object.keys(EVENTS); while (all.length) sky.bag.push(all.splice(floor(nextRandom(state) * all.length), 1)[0]);
    if (sky.bag[sky.bag.length - 1] === sky.was) sky.bag.unshift(sky.bag.pop());
  }
  sky.was = sky.bag.pop();
  startEvent(state, sky.was);
}
export function startEvent(state, k) {
  const sky = (state.sky ??= fresh());
  sky.things = sky.things.filter(t => t.k === 'loot');
  sky.ev = { k, t: 0, hits: 0, n: 0, miss: 0, got: sky.got ?? 0, zone: 0.7, gap: 0 };
}

function finish(state, sky, left) {
  const e = sky.ev, a = state.aboard, danger = EVENTS[e.k][3];
  sky.ev = null; sky.wait = floor(roll(state, 850, 1300)); // time to look round, or to go aboard and mend something
  sky.things = sky.things.filter(t => t.k === 'rock' || t.k === 'loot');
  if (sky.stuck) sky.stuck = 0;
  if (danger && !e.hits) {
    if (left > 45000) { state.trip.startedAt -= 12000; sky.saved += 12; }
    a.parts = min(MAX_PARTS, a.parts + 1);
    return say(sky, 'NOT A SCRATCH! +1 PART, AND 12 SECONDS SAVED');
  }
  if (e.hits >= 3) {
    const slot = a.job.indexOf(0);
    if (slot >= 0 && jobAt(a, JOB_AT[DEBRIS - 1]) < 0) { a.job[slot] = DEBRIS; a.jobAge[slot] = 0; return say(sky, 'GRIT ALL OVER THE HULL: A NEW DUTY IN SHIELD CONTROL', false); }
  }
  if (e.k === 'wreck') return say(sky, `PICKED UP ${(sky.got ?? 0) - e.got} THINGS`);
  if (e.k === 'pod') return say(sky, 'THE POD DRIFTS OUT OF REACH', false);
  if (e.k === 'sputter') { breakOut(state, SHORT); return say(sky, 'THE ENGINE BLOWS A FUSE: A SHORT ABOARD', false); }
  if (danger) say(sky, 'THROUGH IT');
}

/** What each kind of trouble sends at you. */
function script(state, sky) {
  const e = sky.ev, ship = state.ship, t = e.t, end = EVENTS[e.k][2], mine = across(ship, sky.x, sky.y), late = t > end - 200;
  if (e.k === 'rocks' && !late && t % 34 === 10) {
    const big = nextRandom(state); sky.things.push(rock(state, big < 0.25 ? 46 : big < 0.6 ? 30 : 18, 680, nextRandom(state) < 0.4 ? mine + roll(state, -60, 60) : roll(state, -400, 400)));
  }
  if (e.k === 'comets' && !late && t % 125 === 20) {
    const both = t > 600, h = nextRandom(state) < 0.5 ? 1 : 0;
    for (const lie of both ? [h, 1 - h] : [h]) sky.things.push({ k: 'lane', h: lie, at: (lie ? sky.y : sky.x) + (both && lie !== h ? roll(state, -150, 150) : roll(state, -20, 20)), x: 0, y: 0, vx: 0, vy: 0, m: 0, r: 0, s: nextRandom(state) < 0.5 ? 1 : -1, t: 0 });
  }
  if (e.k === 'waves' && !late && t % 165 === 20) {
    const room = 150; e.gap = max(-room, min(room, e.gap + (nextRandom(state) < 0.5 ? -1 : 1) * roll(state, 110, 230)));
    sky.things.push({ k: 'wave', a: 640, gap: e.gap, x: 0, y: 0, vx: 0, vy: 0, m: 0, r: 0, s: 0, t: 0 });
  }
  if (e.k === 'static' && !late) {
    if (t % 210 === 10) { const [x, y] = spot(ship, 720, roll(state, -260, 260)); sky.things.push({ k: 'cloud', x, y, vx: 0, vy: 0, r: 105, s: floor(nextRandom(state) * 3), m: 0.6, t: 0 }); }
    if (t % 84 === 40) sky.things.push({ k: 'bolt', x: sky.x + roll(state, -40, 40) + sky.vx * 12, y: sky.y + roll(state, -40, 40) + sky.vy * 12, vx: 0, vy: 0, r: BOLT, s: 0, m: 0, t: 0 });
    if (t % 84 === 74) sky.things.push({ k: 'bolt', x: roll(state, -400, 400), y: roll(state, -240, 240), vx: 0, vy: 0, r: BOLT, s: 0, m: 0, t: 0 });
  }
  if (e.k === 'wreck') {
    if (t === 10) { const [x, y] = spot(ship, 760, mine + 190 * (mine > 0 ? -1 : 1)); sky.things.push({ k: 'wreck', x, y, vx: 0, vy: 0, r: 84, s: 0, m: 0.55, t: 0 }); }
    if (!late && t % 72 === 30) { const [x, y] = spot(ship, 660, roll(state, -230, 230)); sky.things.push(loot(state, x, y)); }
    if (!late && t % 170 === 90) sky.things.push(rock(state, 24, 680, roll(state, -300, 300)));
  }
  if (e.k === 'pod') {
    if (t === 10) sky.things.push({ k: 'pod', x: 420, y: -200, vx: 0, vy: 0, r: 26, s: 0, m: 0, t: 0, hold: 0 });
    if (!late && t % 130 === 70) sky.things.push(rock(state, nextRandom(state) < 0.4 ? 30 : 18, 680, roll(state, -300, 300)));
  }
  if (e.k === 'cling' && t < end - 420 && t % 135 === 20) {
    const q = roll(state, -0.9, 0.9), [x, y] = spot(ship, cos(q) * 560, sin(q) * 560); sky.things.push({ k: 'cling', x, y, vx: 0, vy: 0, r: 20, s: floor(nextRandom(state) * 3), m: 0, t: 0 });
  }
  if (e.k === 'cling' && t > end - 420 && !sky.stuck && !sky.things.some(q => q.k === 'cling')) e.t = end;
}

/** Everything that is out there moves, and meets the ship. */
function fly(state, sky) {
  const ship = state.ship, v = 2.2 + ship.speed * 0.07, near = (t, r) => clear(ship, sky.x, sky.y, t.x, t.y) < r;
  sky.fog = false;
  const more = [];
  sky.things = sky.things.filter(t => {
    t.t++;
    t.x += t.vx - ship.dirX * v * t.m; t.y += t.vy - ship.dirY * v * t.m;
    if (t.m && along(ship, t.x, t.y) < -640 || abs(t.x) > 1100 || abs(t.y) > 1100) return false;
    switch (t.k) {
      case 'rock': if (near(t, t.r * 0.72)) { hit(state, sky, t.r > 40 ? 12 : t.r > 24 ? 9 : 6); if (t.r > 24) more.push(...split(state, t)); return false; } return true;
      case 'wreck': if (near(t, t.r * 0.7)) hit(state, sky, 10); return true;
      case 'loot': {
        const d = hypot(t.x - sky.x, t.y - sky.y);
        if (d < 150) { t.x += (sky.x - t.x) / d * 4; t.y += (sky.y - t.y) / d * 4; }
        if (near(t, 18)) { gain(state, sky, t.s); return false; }
        return true;
      }
      case 'cloud': if (hypot(t.x - sky.x, t.y - sky.y) < t.r + 12) { sky.fog = true; if (t.t % 20 === 0) state.systems.power = max(0, state.systems.power - 1); } return true;
      case 'bolt': if (t.t === BOLT_AT && max(abs(t.x - sky.x), abs(t.y - sky.y)) < t.r + 10) hit(state, sky, 8, 'power'); return t.t < BOLT_AT + 12;
      case 'lane': if (t.t >= WARN && t.t < WARN + SHOOT) { const at = t.h ? sky.y : sky.x, long = HALF * abs(t.h ? ship.dirY : ship.dirX) * 0.8 + WIDE * 0.7; if (abs(at - t.at) < LANE + long) hit(state, sky, 12); } return t.t < WARN + SHOOT + 10;
      case 'wave': t.a -= v + 1.4; if (abs(t.a - along(ship, sky.x, sky.y)) < 46 && abs(across(ship, sky.x, sky.y) - t.gap) > GAP / 2 - WIDE) hit(state, sky, 10); return t.a > -640;
      case 'pod': {
        t.x = 300 * cos(t.t / 105 + 0.7); t.y = 160 * sin(t.t / 74 - 1);
        t.hold = hypot(t.x - sky.x, t.y - sky.y) < REACH ? t.hold + 1 : max(0, t.hold - 0.5);
        if (t.hold < HOLD) return true;
        state.aboard.parts = min(MAX_PARTS, state.aboard.parts + 3); state.systems.supplyCrates = min(8, state.systems.supplyCrates + 1);
        sky.ev = null; sky.wait = floor(roll(state, 850, 1300)); say(sky, 'THE POD IS ABOARD: +3 PARTS AND A CRATE'); sky.saves = (sky.saves ?? 0) + 1;
        return false;
      }
      case 'cling': {
        const d = hypot(t.x - sky.x, t.y - sky.y) || 1, pace = min(3.4, 1.5 + t.t * 0.008);
        t.x += (sky.x - t.x) / d * pace; t.y += (sky.y - t.y) / d * pace;
        if (near(t, 6)) { sky.stuck++; sky.shakes = 0; if (sky.ev) sky.ev.hits++; sky.hurt = max(sky.hurt, 12); return false; }
        return true;
      }
    }
    return true;
  });
  if (sky.ev === null) sky.things = sky.things.filter(t => t.k === 'rock' || t.k === 'loot');
  sky.things.push(...more);
}
const split = (state, t) => [-1, 1].map(q => ({ ...t, r: t.r > 40 ? 28 : 17, vx: t.vx - state.ship.dirY * q * 1.6, vy: t.vy + state.ship.dirX * q * 1.6, s: (t.s + 1) % 3, t: 0 }));

/** SPACE: the cutter, straight ahead of the nose; or the tap the engine is waiting for. */
function blast(state, sky) {
  const e = sky.ev, ship = state.ship;
  if (e?.k === 'sputter' && e.t > 40) {
    if (e.t - (e.tap ?? -99) < 14) return;
    e.tap = e.t;
    if (abs(mark(e) - e.zone) < 0.1) { e.n++; e.zone = 0.15 + ((e.zone + 0.37 + nextRandom(state) * 0.3) % 0.7); } else { e.miss++; state.systems.fuel = max(0, state.systems.fuel - 2); }
    if (e.n >= TAPS) { state.trip.startedAt -= state.trip.departed ? 12000 : 0; state.aboard.parts = min(MAX_PARTS, state.aboard.parts + 1); sky.ev = null; sky.wait = floor(roll(state, 850, 1300)); say(sky, 'SHE PURRS AGAIN! +1 PART, AND 12 SECONDS SAVED'); }
    return;
  }
  if (sky.cool > 0) return;
  sky.cool = 30; sky.beam = 9; sky.cut = BEAM;
  let best = null, far = BEAM;
  for (const t of sky.things) {
    if (t.k !== 'rock' && t.k !== 'cling') continue;
    const a = along(ship, t.x - sky.x, t.y - sky.y) - HALF, u = abs(across(ship, t.x - sky.x, t.y - sky.y));
    if (a > -20 && a < far && u < t.r + 20) { far = a; best = t; }
  }
  if (!best) return;
  sky.cut = max(10, far); sky.boom = { x: best.x, y: best.y, r: best.r, t: 0 };
  sky.things.splice(sky.things.indexOf(best), 1);
  if (best.k === 'rock' && best.r > 24) sky.things.push(...split(state, best));
  else if (nextRandom(state) < 0.22) sky.things.push(loot(state, best.x, best.y));
}
/** The mark on the engine's gauge, 0 to 1, up and down. */
export const mark = e => 1 - abs((e.t * 0.017) % 2 - 1);

export function voyageCommand(state, c) {
  const sky = (state.sky ??= fresh());
  if (state.school) return;
  if (c.type === 'blast') return blast(state, sky);
  if (![c.x, c.y].every(v => v === 0 || v === 1 || v === -1)) return;
  sky.wx = c.x; sky.wy = c.y;
  if (c.x && c.x === -sky.lastX || c.y && c.y === -sky.lastY) if (sky.stuck && ++sky.shakes >= 3) { sky.shakes = 0; sky.stuck--; }
  if (c.x) sky.lastX = c.x;
  if (c.y) sky.lastY = c.y;
}

/** The bot at the helm: looks a second ahead in nine directions and takes the best. */
function steer(state, sky) {
  const e = sky.ev, ship = state.ship, v = 2.2 + ship.speed * 0.07;
  if (e?.k === 'sputter') { if (abs(mark(e) - e.zone) < 0.06) blast(state, sky); return voyageCommand(state, { type: 'slide', x: 0, y: 0 }); }
  if (sky.stuck) { if (state.tick % 8 === 0) voyageCommand(state, { type: 'slide', x: state.tick % 16 ? 1 : -1, y: 0 }); return; }
  if (!sky.cool && sky.things.some(t => (t.k === 'rock' || t.k === 'cling') && abs(across(ship, t.x - sky.x, t.y - sky.y)) < t.r + 14 && along(ship, t.x - sky.x, t.y - sky.y) > 40 && along(ship, t.x - sky.x, t.y - sky.y) < BEAM)) blast(state, sky);
  if (state.tick % 5) return;
  let best = null, low = Infinity;
  for (const x of [0, -1, 1]) for (const y of [0, -1, 1]) {
    let cost = (x || y ? 1 : 0) + (x === sky.wx && y === sky.wy ? -1 : 0);
    for (const h of [8, 18, 30, 45, 65]) {
      const go = 5.2 * h / (x && y ? 1.41 : 1), px = max(-LIMIT[0], min(LIMIT[0], sky.x + sky.vx * 5 + x * go)), py = max(-LIMIT[1], min(LIMIT[1], sky.y + sky.vy * 5 + y * go)), w = 60 / (h + 10);
      cost += hypot(px, py) * 0.004;
      for (const t of sky.things) {
        const tx = t.x + (t.vx - ship.dirX * v * t.m) * h, ty = t.y + (t.vy - ship.dirY * v * t.m) * h;
        if (t.k === 'rock' || t.k === 'wreck') { const d = clear(ship, px, py, tx, ty) - t.r * 0.72; if (d < 26) cost += (26 - max(-20, d)) * w * 2; }
        else if (t.k === 'loot') cost -= max(0, 300 - hypot(px - tx, py - ty)) * 0.012;
        else if (t.k === 'pod') cost += abs(hypot(px - t.x, py - t.y) - 95) * 0.1;
        else if (t.k === 'cloud') { if (hypot(px - tx, py - ty) < t.r + 40) cost += 6; }
        else if (t.k === 'bolt') { if (t.t < BOLT_AT + 4 && abs(t.t + h - BOLT_AT) < 14 && max(abs(px - t.x), abs(py - t.y)) < t.r + 24) cost += 90; }
        else if (t.k === 'lane') { const at = t.h ? py : px, long = HALF * abs(t.h ? ship.dirY : ship.dirX) * 0.8 + WIDE; if (t.t + h > WARN - 8 && t.t < WARN + SHOOT && abs(at - t.at) < LANE + long + 12) cost += 80 + (LANE + long + 12 - abs(at - t.at)); }
        else if (t.k === 'wave') { const a = t.a - (v + 1.4) * h, off = abs(across(ship, px, py) - t.gap); if (t.a > along(ship, px, py) - 50) cost += off * (abs(a - along(ship, px, py)) < 80 ? 0.6 : 0.03); }
        else if (t.k === 'cling') cost += max(0, 160 - hypot(px - t.x, py - t.y)) * 0.05;
      }
    }
    if (cost < low) { low = cost; best = [x, y]; }
  }
  if (best[0] !== sky.wx || best[1] !== sky.wy) voyageCommand(state, { type: 'slide', x: best[0], y: best[1] });
}

/** The bot's hands, for whoever wants them. */
export const think = state => steer(state, state.sky);

/** One tick of the way. `hand`: a person has the stick; `bot`: something else does. `left`: ms until arrival (0: no course). */
export function tickVoyage(state, hand, bot, left) {
  const sky = (state.sky ??= fresh());
  for (const k of ['hurt', 'cool', 'beam']) if (sky[k] > 0) sky[k]--;
  if (sky.word && ++sky.word.t > 220) sky.word = null;
  if (sky.last && ++sky.last.t > 60) sky.last = null;
  if (sky.boom && ++sky.boom.t > 16) sky.boom = null;
  if (state.school) return;
  if (!state.moving || !(hand || bot)) {
    if (sky.ev && state.moving && EVENTS[sky.ev.k][3]) { sky.hurt = 0; hit(state, sky, 12); say(sky, 'NOBODY AT THE HELM: THE SHIP SCRAPES THROUGH', false); }
    Object.assign(sky, { ev: null, things: [], stuck: 0, wx: 0, wy: 0, vx: 0, vy: 0, x: sky.x * 0.94, y: sky.y * 0.94, wait: max(sky.wait, 250) });
    if (abs(sky.x) < 1 && abs(sky.y) < 1) sky.x = sky.y = 0;
    return;
  }
  if (bot && !hand) steer(state, sky);
  const slow = (1 - 0.14 * min(4, sky.stuck)) * (sky.fog ? 0.6 : 1);
  for (const [p, q, w, far] of [['x', 'vx', 'wx', LIMIT[0]], ['y', 'vy', 'wy', LIMIT[1]]]) {
    sky[q] = (sky[q] + sky[w] * 0.62 * slow) * 0.9;
    if (abs(sky[q]) < 0.05) sky[q] = 0;
    sky[p] += sky[q];
    if (abs(sky[p]) > far) { sky[p] = sign(sky[p]) * far; sky[q] = 0; }
  }
  if (sky.stuck && state.tick % 140 === 0) state.systems.hull = max(1, state.systems.hull - sky.stuck);
  fly(state, sky);
  const coming = state.target !== null && left < 21000; // the planet is about to come into sight
  if (sky.ev) {
    sky.ev.t++;
    if (coming) { finish(state, sky, left); sky.things = []; } else { script(state, sky); if (sky.ev.t >= EVENTS[sky.ev.k][2]) finish(state, sky, left); }
  } else if (!coming) {
    if (state.tick % 260 === 0) sky.things.push(nextRandom(state) < 0.4 ? loot(state, ...spot(state.ship, 680, roll(state, -230, 230))) : rock(state, 18, 680, roll(state, -330, 330)));
    if (--sky.wait <= 0 && (state.target === null || left > 58000)) begin(state, sky);
  }
}
