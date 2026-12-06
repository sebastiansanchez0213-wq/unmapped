// THE CREATURES (web only): big creatures you can win over, each with one thing it can do, and each won in its own
// way (sim state.pals.wild). With them you open the DEPTHS, places under nine worlds, each with jobs to do (hold E)
// and something to find. A player down there has player.deep = { id, back } and x, y of that place; the planet above
// does not touch them. State: state.pals. No drawing, no input.

import { WORLDS } from './worlds.js';
import { shipPlace, inHull } from './primer.js';
import { spend } from './bag.js';

const pal = (name, home, can, how, off) => ({ name, home, can, how, off });
export const PALS = {
  stride: pal('STILTON', 'Osseon', 'STRIDE', 'FEED IT 2 SOUL CAPS (HOLD E)', [900, 500]),
  swim: pal('ACID RAY', 'Osseon', 'SWIM', 'FOLLOW IT, THEN HOLD E', [-800, 600]),
  glow: pal('VESPER', 'Vigil', 'GLOW', 'STAY NEAR. DO NOT RUN', [700, -600]),
  float: pal('VEYL FLOATER', 'Vigil', 'FLOAT', 'BRING 3 LEVLEDGE (HOLD E)', [-700, -500]),
  dig: pal('IVORY WORM', 'Tempus', 'DIG', 'GO NEAR, THEN GET CLEAR OF ITS STRIKE 3 TIMES', [800, 500]),
  smash: pal('BELLBACK', 'Mire', 'SMASH', 'E: HEAR ITS TUNE, THEN RING IT BACK', [-800, 600]),
  reveal: pal('LAMPLOOKER', 'Lethe', 'REVEAL', 'MOVE ONLY WHILE ITS EYES ARE SHUT', [900, -500]),
  pull: pal('HOOKNECK', 'Corridor', 'PULL', 'E: TAKE ITS HOOK, AND WIN THE TUG OF WAR', [700, 520]),
  climb: pal('LUSK', 'Tempus', 'CLIMB', 'DO AS IT DOES: STAND, WALK, RUN (SHIFT)', [-800, 500]),
  gnaw: pal('MEATMITE', 'Flesheng', 'GNAW', 'E: THEN DROP TREATS ALL THE WAY TO YOUR SHIP', [900, -600]),
  unlock: pal('CURSOR MOUSE', 'Circuitra', 'UNLOCK', 'CLICK IT 5 TIMES AS IT DARTS', [-700, -500]),
};
export const KINDS = Object.keys(PALS);
// what each does for you, in words
export const DOES = {
  stride: 'STRIDE YOU OVER PITS', swim: 'SWIM YOU THROUGH DEEP WATER', glow: 'LIGHT UP THE DARK', float: 'FLOAT YOU OVER GAPS',
  dig: 'DIG THROUGH SOFT EARTH', smash: 'SMASH CRACKED ROCK', reveal: 'SHOW HIDDEN WAYS', pull: 'PULL LEVERS AND IRON GATES',
  climb: 'CARRY YOU UP LEDGES', gnaw: 'GNAW THROUGH CORDS', unlock: 'OPEN LOCKED DOORS',
};
const depth = (planet, name, needs, off, find) => ({ planet, name, needs, off, find });
export const DEPTHS = {
  burrows: depth('Midden', 'THE BURROWS', ['dig', 'stride'], [-700, 420], 'A tin crown, buried by somebody who meant to come back for it.'),
  roots: depth('Corridor', 'UNDER THE FLOORBOARDS', ['smash'], [420, 380], 'A report card with your name on it, dated tomorrow.'),
  sinks: depth('Mire', 'THE SINKWATER', ['swim'], [820, 380], 'A ferry bell that still rings under water.'),
  tears: depth('Vigil', 'UNDER THE EYE', ['float'], [-900, -500], 'One drop, as big as your fist, that never dries.'),
  vessels: depth('Derma', 'BENEATH THE SKIN', ['stride'], [-760, 480], 'A little drum that beats when you hold it.'),
  crypts: depth('Hollowhall', 'THE UNLIT CRYPT', ['glow', 'reveal'], [-800, 500], 'A candle that was never lit, with a wish still in it.'),
  erased: depth('Null', 'WHAT WAS DELETED', ['reveal', 'dig'], [760, 460], 'A page of the world that was rubbed out: it has your ship on it.'),
  velvet: depth('Lethe', 'THE LINING', ['smash', 'glow'], [-720, -460], 'A button from a coat far too big to be anybody.'),
  coolant: depth('Circuitra', 'THE COOLANT DEEPS', ['float', 'swim'], [700, 520], 'A spool of gold thread, wired into the machine. Somebody was listening.'),
  cellars: depth('Gambit', 'BENEATH THE BOARD', ['pull'], [-620, 480], 'A white pawn that was never taken off the board, still waiting for its turn.'),
  steps: depth('Doodlum', 'THE PENCIL STEPS', ['climb'], [720, -480], 'A pencil stub worn to nothing, kept like a medal.'),
  artery: depth('Corona', 'THE KNOTTED ARTERY', ['gnaw'], [-700, 460], 'A small knot that was holding something very big shut. It is quiet now.'),
  archive: depth('Osseon', 'THE BONE ARCHIVE', ['unlock'], [-760, -520], 'A bone tablet that lists every ship ever to land here. Yours is already on it.'),
};
// ground that bars the way until you work at it (and with which creature), and ground only your creature gets you over
export const BARS = { s: 'dig', r: 'smash', h: 'reveal', p: 'pull', c: 'gnaw', k: 'unlock' };
const OVER = { swim: '~', stride: 'o', float: 'g', climb: 'l' };
export const COLS = 23, ROWS = 17, CELL = 96;
export const WORK = 70, FRIEND = 60, CALM = 300, STRIKE = 90, WATCH = 120, SHUT = 100;
export const TUNE = [2, 0, 1, 2, 0], NOTE = 40; // the Bellback's, over its three bells
// the Hookneck's tug of war: slack (pull away), then a yank (stand and hold on); TUG ticks of pulling wins it
export const SLACK = 130, YANK = 60, BRACE = 30, TUG = 250;
// the Lusk's gaits, one after another (GRACE ticks to follow each change), and PACE ticks of keeping step wins it
export const GAITS = ['walk', 'stand', 'run', 'stand'], GAIT = 150, GRACE = 35, PACE = 380;
const GAIT_SPEED = { walk: 2.4, stand: 0, run: 4.2 }, LOOP = [[-70, -50], [70, -50], [70, 50], [-70, 50]];
export const SMELL = 200, HOME = 280, CLICKS = 5; // the Meatmite's nose and goal; the Mouse's catches
const BUSY = ['tug', 'pace', 'lead']; // being won by one player (w.by) just now

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const stateOf = state => {
  const p = (state.pals ??= { got: [], at: {}, done: {}, found: [], dug: {} });
  p.wild ??= {};
  if (state.tamed?.includes('lusk') && !p.got.includes('climb')) p.got.push('climb'); // (tamed before it could climb)
  return p;
};
export const has = (state, kind) => !!state.pals?.got.includes(kind) || (kind === 'climb' && !!state.tamed?.includes('lusk'));

// ---- places on the planets ----

/** The nearest open ground to a point that far from the landing pad: the same every visit. */
function spot(state, name, key, dx, dy) {
  const p = stateOf(state);
  key = `${name}:${key}`;
  if (p.at[key]) return p.at[key];
  const world = WORLDS[name], ws = state.worlds[name], place = shipPlace(state);
  const tx = world.pad.x + dx, ty = world.pad.y + dy;
  const others = Object.entries(p.at).filter(([k]) => k.startsWith(`${name}:`)).map(([, q]) => q); // nothing on top of anything
  const open = (x, y) => x > 120 && y > 120 && x < world.mapW - 120 && y < world.mapH - 120
    && others.every(q => Math.hypot(x - q.x, y - q.y) >= 150)
    && [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]].every(([i, j]) => !world.solid(ws, x + i, y + j, { id: 0, area: 'planet', x, y }) && !inHull(state, place, x + i, y + j));
  for (let r = 0; r < 3000; r += 60) {
    for (let k = 0; k < Math.max(1, r / 30); k++) {
      const a = k / Math.max(1, r / 30) * Math.PI * 2, x = Math.round(tx + Math.cos(a) * r), y = Math.round(ty + Math.sin(a) * r);
      if (open(x, y)) return (p.at[key] = { x, y });
    }
  }
  return (p.at[key] = { x: place.doorX, y: place.ground + (place.up ? -200 : 200) });
}

const HOPS = [[0, 0], [420, -200], [-300, -460]];
const place = (state, kind, i, extra = [0, 0]) => {
  const { off, home } = PALS[kind];
  return spot(state, home, `${kind}${i}${extra}`, off[0] + HOPS[i % 3][0] + extra[0], off[1] + HOPS[i % 3][1] + extra[1]);
};
const ROUTE = [[0, 0], [380, -120], [560, 260], [200, 480]]; // the way the ray leads you
export const BELLS = [[-190, 70], [0, -170], [190, 70]];
export const bellsOf = state => BELLS.map((b, i) => place(state, 'smash', 0, b));

/** What is known of a wild one: where it is, and how far you have got with it. */
function wild(state, kind) {
  const p = stateOf(state);
  return (p.wild[kind] ??= { ...place(state, kind, 0), n: 0, t: 0, s: 'idle', hop: 0 });
}
/** The creatures still wild on this planet: { kind, x, y, n, t, s }. */
export function wildsOn(state) {
  if (state.school || !state.landed) return [];
  return KINDS.filter(k => PALS[k].home === state.landed && !has(state, k)).map(kind => {
    if (kind === 'smash') bellsOf(state);
    return Object.assign(wild(state, kind), { kind });
  });
}

/** It is yours. The Lusk is also an alien who can come with you. */
export function award(state, kind) {
  const p = stateOf(state);
  if (!p.got.includes(kind)) p.got.push(kind);
  delete p.wild[kind];
  if (kind !== 'climb') return;
  state.tamed = [...new Set([...state.tamed ?? [], 'lusk'])];
  state.companion = state.companion && state.companion !== 'none' ? state.companion : 'lusk';
  state.justTamed = 'lusk';
}
/** It tells you what it does, and where that is wanted. */
export function introduce(state, player, kind) {
  const name = PALS[kind].name, places = Object.values(DEPTHS).filter(d => d.needs.includes(kind)).map(d => `${d.name} ON ${d.planet.toUpperCase()}`);
  tell(player, `THE ${name} IS YOURS!`,
    `${name}: I CAN ${DOES[kind]}.`,
    `TAKE ME TO THE RINGED HOLES MARKED ${PALS[kind].can}: ${places.join(', ')}.`,
    ...kind === 'climb' ? ['AND IF I COME WITH YOU AS CREW, YOU WALK FASTER OUTSIDE.'] : [],
    `YOUR CREATURES: ${stateOf(state).got.length} OF ${KINDS.length}.`);
}
function caught(state, player, kind) {
  award(state, kind);
  introduce(state, player, kind);
}

function hopAway(state, w, words, player) {
  w.hop = (w.hop + 1) % 3;
  Object.assign(w, place(state, w.kind, w.hop), { n: 0, t: 0 });
  say(player, words);
}

/** Once a tick for each wild one here: how it takes to you. */
function live(state, player, w) {
  if (BUSY.includes(w.s)) {
    if (state.tick - w.last > 10) Object.assign(w, { s: 'idle', n: 0 }); // whoever had hold of it has gone
    else if (player.id !== w.by) return;
  }
  if (w.tick === state.tick) return;
  w.tick = state.tick;
  const d = dist(player, w);
  if (w.kind === 'glow') {
    if (d < 230 && ((player.moving && player.keys.shift) || d < 45)) hopAway(state, w, 'THE VESPER STARTLES! COME SLOWLY, AND NOT TOO CLOSE', player);
    else {
      const was = w.n;
      w.n = d < 230 ? Math.min(CALM, w.n + 1) : Math.max(0, w.n - 2);
      if (was < CALM && w.n === CALM) say(player, 'THE VESPER IS CALM. COME UP AND HOLD E');
    }
  } else if (w.kind === 'reveal') {
    w.t = (w.t + 1) % (WATCH + SHUT);
    if (w.t < WATCH && w.t > 12 && player.moving && d < 420) hopAway(state, w, 'IT SAW YOU MOVE! GO ONLY WHILE ITS EYES ARE SHUT', player);
  } else if (w.kind === 'swim' && w.s === 'idle') {
    if (w.n >= ROUTE.length - 1) return;
    const to = place(state, 'swim', 0, ROUTE[w.n + 1]), far = dist(w, to);
    if (d > 900) Object.assign(w, place(state, 'swim', 0), { n: 0 });
    else if (d < 260) { // it goes on while you keep up
      const step = Math.min(2.6, far);
      if (far > 1) { w.left = to.x < w.x; w.x += (to.x - w.x) / far * step; w.y += (to.y - w.y) / far * step; }
      if (far <= 3 && ++w.n === ROUTE.length - 1) say(player, 'THE RAY SETTLES. HOLD E BESIDE IT');
    }
  } else if (w.kind === 'dig') {
    if (w.s === 'idle' && d < 220 && w.n < 3) Object.assign(w, { s: 'under', t: 0 });
    else if (w.s === 'under') {
      if (++w.t < STRIKE - 40) w.mark = { x: Math.round(player.x), y: Math.round(player.y) };
      if (d > 700) Object.assign(w, { s: 'idle', n: 0 });
      else if (w.t >= STRIKE) {
        Object.assign(w, w.mark, { s: 'up', t: 0 });
        if (dist(player, w.mark) < 80) {
          w.n = 0;
          player.zapped = (player.zapped ?? 0) + 1;
          say(player, 'IT GOT YOU! (0/3) WHEN THE SAND STOPS FOLLOWING YOU, MOVE');
        } else say(player, ++w.n >= 3 ? 'IT IS WORN OUT. GO UP TO IT AND HOLD E' : `CLEAR! (${w.n}/3)`);
      }
    } else if (w.s === 'up' && w.n < 3 && ++w.t > 70) Object.assign(w, { s: 'under', t: 0 });
  } else if (w.kind === 'smash' && w.s === 'play' && ++w.t >= TUNE.length * NOTE) {
    Object.assign(w, { s: 'listen', t: 0, n: 0 });
    say(player, 'NOW RING IT BACK (E AT EACH BELL)');
  } else if (w.kind === 'pull' && w.s === 'tug') tug(state, player, w, d);
  else if (w.kind === 'climb') pace(state, player, w, d);
  else if (w.kind === 'gnaw' && w.s === 'lead') lead(state, player, w, d);
  else if (w.kind === 'unlock' && d < 600) dart(state, w);
}

/** Move a creature towards a point; true when it is there. */
function toward(w, to, speed) {
  const far = dist(w, to);
  if (far <= speed) { w.x = to.x; w.y = to.y; return true; }
  w.left = to.x < w.x;
  w.x += (to.x - w.x) / far * speed;
  w.y += (to.y - w.y) / far * speed;
  return false;
}

function pace(state, player, w, d) {
  if (w.s !== 'pace') {
    if (d < 220) {
      Object.assign(w, { s: 'pace', t: 0, n: 0, leg: 1, by: player.id, last: state.tick });
      say(player, 'THE LUSK SETS OFF. DO AS IT DOES: STAND, WALK, RUN (SHIFT)');
    }
    return;
  }
  w.last = state.tick;
  const base = place(state, 'climb', 0);
  if (d > 600) { Object.assign(w, base, { s: 'idle', n: 0 }); return say(player, 'YOU LOST THE LUSK. IT WANDERS BACK'); }
  const gait = GAITS[Math.floor(w.t / GAIT) % GAITS.length];
  const mine = !player.moving ? 'stand' : player.keys.shift && !player.winded ? 'run' : 'walk';
  if (w.t % GAIT >= GRACE) w.n = d < 230 && mine === gait ? w.n + 1 : Math.max(0, w.n - 1);
  const [lx, ly] = LOOP[w.leg];
  if (GAIT_SPEED[gait] && toward(w, { x: base.x + lx, y: base.y + ly }, GAIT_SPEED[gait])) w.leg = (w.leg + 1) % LOOP.length;
  w.t++;
  if (w.n >= PACE) caught(state, player, 'climb');
}

const shipDoor = state => { const p = shipPlace(state); return { x: p.doorX, y: p.ground }; };
function lead(state, player, w, d) {
  w.last = state.tick;
  if (d > 800) { delete w.treat; w.s = 'idle'; return say(player, 'THE MEATMITE LOSES INTEREST. E BESIDE IT TO START AGAIN'); }
  if (w.treat && toward(w, w.treat, 2.2)) {
    delete w.treat;
    if (dist(w, shipDoor(state)) > HOME) say(player, 'IT ATE IT. DROP ANOTHER, NEARER YOUR SHIP');
  }
  if (dist(w, shipDoor(state)) <= HOME) caught(state, player, 'gnaw');
}

function dart(state, w) {
  const rest = 80 - w.n * 10;
  if (!w.to || ++w.t > rest) {
    const base = place(state, 'unlock', 0), a = state.tick * 37 % 628 / 100, r = 80 + state.tick * 13 % 140;
    w.to = { x: Math.round(base.x + Math.cos(a) * r), y: Math.round(base.y + Math.sin(a) * r * 0.7) };
    w.t = 0;
  }
  toward(w, w.to, 14);
}

/** A click on the ground, at (x, y) of the planet: it may be on the Cursor Mouse. */
export function clickPal(state, player, c) {
  if (player.area !== 'planet' || player.deep || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const w = wildsOn(state).find(o => o.kind === 'unlock');
  if (!w || dist(player, w) > 600 || Math.hypot(c.x - w.x, c.y - (w.y - 36)) > 56) return;
  delete w.to; // away again at once
  if (++w.n >= CLICKS) caught(state, player, 'unlock');
  else say(player, `GOT IT! (${w.n}/${CLICKS})`);
}

function tug(state, player, w, d) {
  w.last = state.tick;
  if (d > 520) return hopAway(state, Object.assign(w, { s: 'idle' }), 'THE HOOK SLIPS, AND IT STALKS OFF', player);
  w.t = (w.t + 1) % (SLACK + YANK);
  if (w.t === SLACK - BRACE) say(player, 'IT IS BRACING ITSELF...');
  else if (w.t === SLACK) say(player, 'IT YANKS! STAND STILL AND HOLD E');
  else if (w.t === 0) say(player, 'SLACK! WALK AWAY FROM IT');
  const { x: kx, y: ky, e } = player.keys, ux = (w.x - player.x) / (d || 1), uy = (w.y - player.y) / (d || 1);
  w.left = player.x < w.x;
  if (w.t >= SLACK) {
    if (e && !kx && !ky) return;
    w.n = Math.max(0, w.n - 2);
    if (d <= 70) return;
    const world = WORLDS[state.landed], ws = state.worlds[state.landed];
    if (!world.solid(ws, player.x + ux * 5, player.y, player)) player.x += ux * 5;
    if (!world.solid(ws, player.x, player.y + uy * 5, player)) player.y += uy * 5;
    return;
  }
  if (kx * ux + ky * uy < 0) w.n++;
  if (d > 200) { w.x -= ux * (d - 200); w.y -= uy * (d - 200); } // hauled along after you
  if (w.n >= TUG) caught(state, player, 'pull');
}

/** What a hold of E beside it would do just now, or null. */
function ready(w) {
  if (w.kind === 'glow') return w.n >= CALM ? 30 : null;
  if (w.kind === 'dig') return w.n >= 3 ? FRIEND : null;
  if (w.kind === 'swim') return w.n >= ROUTE.length - 1 ? FRIEND : null;
  if (['smash', 'pull', 'climb', 'gnaw', 'unlock'].includes(w.kind)) return null;
  return w.kind === 'reveal' ? 40 : FRIEND;
}

const count = (state, id) => {
  const p = state.primer;
  return p ? [...p.bag, ...p.cargo, ...p.drops.map(d => d.type)].filter(i => i === id).length : 0;
};
function befriend(state, player, kind) {
  const w = wild(state, kind), ws = state.worlds[state.landed];
  if (kind === 'stride') {
    if (!count(state, 'sample_soul_cap')) return say(player, `IT WANTS SOUL CAPS (${w.n}/2). SIFT THE SOUL SAND FOR THEM`);
    spend(state, 'sample_soul_cap');
    if (ws?.bag?.sample_soul_cap > 0) ws.bag.sample_soul_cap--;
    if (++w.n < 2) return say(player, 'THE STILTON EATS IT. ONE MORE SOUL CAP');
  } else if (kind === 'float') {
    const have = count(state, 'vigil_levledge');
    if (have < 3) return say(player, `THE FLOATER WANTS 3 LEVLEDGE AT ONCE (YOU HAVE ${have})`);
    spend(state, 'vigil_levledge', 3);
    if (ws?.bag > 0) ws.bag = Math.max(0, ws.bag - 3);
  }
  caught(state, player, kind);
}

/** The ways down on this planet. */
export function doorsOn(state) {
  if (state.school || !state.landed) return [];
  return Object.entries(DEPTHS).filter(([, d]) => d.planet === state.landed).map(([id, d]) => ({ id, ...spot(state, d.planet, id, ...d.off) }));
}

// ---- the places below ----

const maps = new Map();
/** A depth's map, the same every time: cells[y][x] '#' rock, '.' floor, 's' soft earth, 'r' cracked rock, 'h' a hidden
 *  way, 'p' a barred gate, 'c' cords, 'k' a locked door, 'l' a ledge, '~' water, 'o' pits, 'g' gaps; and its jobs. */
export function mapOf(id) {
  let m = maps.get(id);
  if (m) return m;
  let seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = n => (seed = (Math.imul(seed, 48271) >>> 0) % 2147483647 || 1) % n;
  const cells = Array.from({ length: ROWS }, () => Array(COLS).fill('#'));
  const stack = [[1, 1]], order = [[1, 1]];
  cells[1][1] = '.';
  while (stack.length) { // a maze, carved depth first
    const [x, y] = stack.at(-1);
    const next = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([i, j]) => cells[y + j]?.[x + i] === '#' && x + i > 0 && x + i < COLS - 1 && y + j > 0 && y + j < ROWS - 1);
    if (!next.length) { stack.pop(); continue; }
    const [i, j] = next[rnd(next.length)];
    cells[y + j / 2][x + i / 2] = cells[y + j][x + i] = '.';
    stack.push([x + i, y + j]);
    order.push([x + i, y + j]);
  }
  for (let n = 0; n < 26; n++) { // a few more ways through
    const x = 1 + rnd(COLS - 2), y = 1 + rnd(ROWS - 2);
    if (cells[y][x] === '#' && (x + y) % 2) cells[y][x] = '.';
  }
  const needs = DEPTHS[id].needs;
  const bars = Object.keys(BARS).filter(c => needs.includes(BARS[c])), over = needs.filter(k => OVER[k]).map(k => OVER[k]);
  for (let y = 1; y < ROWS - 1; y++) {
    for (let x = 1; x < COLS - 1; x++) {
      if (cells[y][x] !== '.' || x + y < 5) continue;
      if (bars.length && (x + y) % 2 && rnd(100) < 22) cells[y][x] = bars[rnd(bars.length)];
      else if (over.length && rnd(100) < 34) cells[y][x] = over[rnd(over.length)];
    }
  }
  // the jobs, and the find, far from the way in and from each other
  const far = order.filter(([x, y]) => x + y > 8).map(([x, y]) => ({ cx: x, cy: y }));
  const taken = [];
  const pick = () => {
    let best = far[0], score = -1;
    for (let n = 0; n < 14; n++) {
      const c = far[rnd(far.length)];
      const s = Math.min(99, ...taken.map(t => Math.abs(t.cx - c.cx) + Math.abs(t.cy - c.cy)));
      if (s > score) { best = c; score = s; }
    }
    taken.push(best);
    return { x: (best.cx + 0.5) * CELL, y: (best.cy + 0.5) * CELL, cx: best.cx, cy: best.cy };
  };
  const find = pick();
  const jobs = [];
  for (const kind of needs) {
    for (let n = 0; n < (needs.length > 1 ? 2 : 3); n++) {
      const job = { kind, ...pick() };
      cells[job.cy][job.cx] = OVER[kind] ?? '.';
      jobs.push(job);
    }
  }
  cells[find.cy][find.cx] = '.';
  m = { cells, jobs, find, start: { x: 1.5 * CELL, y: 1.5 * CELL } };
  maps.set(id, m);
  return m;
}

const dugOf = (state, id) => stateOf(state).dug[id] ??= [];
export function cellAt(state, id, x, y) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), c = mapOf(id).cells[cy]?.[cx] ?? '#';
  return BARS[c] && state.pals?.dug[id]?.includes(cy * COLS + cx) ? '.' : c;
}
const solidAt = (state, id, x, y) => [[-18, -10], [18, -10], [-18, 14], [18, 14]].some(([i, j]) => '#srhpck'.includes(cellAt(state, id, x + i, y + j)));

export function walkDeep(state, player) {
  const { x: kx, y: ky, shift } = player.keys, id = player.deep.id;
  player.moving = !!(kx || ky);
  player.stamina = 1;
  if (!player.moving) return;
  player.face = ky < 0 ? 'up' : ky > 0 ? 'down' : kx < 0 ? 'left' : 'right';
  const step = (shift ? 5 : 3.4) * (cellAt(state, id, player.x, player.y) === '~' ? 0.65 : 1) * (kx && ky ? Math.SQRT1_2 : 1);
  if (!solidAt(state, id, player.x + kx * step, player.y)) player.x += kx * step;
  if (!solidAt(state, id, player.x, player.y + ky * step)) player.y += ky * step;
}

// ---- what E does ----

/** What is in reach of E: { key, x, y, hold } (hold: ticks to hold it) or null. */
export function inReach(state, player) {
  if (state.school || !state.landed || player.area !== 'planet' || player.bot) return null;
  if (!player.deep) {
    for (const w of wildsOn(state)) {
      if (w.kind === 'smash') {
        const bell = w.s === 'listen' ? bellsOf(state).findIndex(b => dist(player, b) <= 70) : -1;
        if (bell >= 0) return { key: 'bell', ...bellsOf(state)[bell], i: bell };
        if (w.s !== 'play' && dist(player, w) <= 100) return { key: 'tune', x: w.x, y: w.y };
      } else if (w.kind === 'pull') {
        if (w.s === 'tug') { if (w.by === player.id) return { key: 'tug', x: w.x, y: w.y }; }
        else if (dist(player, w) <= 100) return { key: 'grab', x: w.x, y: w.y };
      } else if (w.kind === 'gnaw') {
        if (w.s === 'lead') { if (w.by === player.id && dist(player, shipDoor(state)) > 200) return { key: 'treat', x: player.x, y: player.y }; }
        else if (dist(player, w) <= 100) return { key: 'bait', x: w.x, y: w.y };
      } else if (ready(w) && dist(player, w) <= 100) return { key: 'friend', x: w.x, y: w.y, hold: ready(w), kind: w.kind };
    }
    const door = doorsOn(state).find(d => dist(player, d) <= 70);
    return door ? { key: 'door', x: door.x, y: door.y, id: door.id } : null;
  }
  const id = player.deep.id, m = mapOf(id), done = state.pals.done[id] ?? [];
  if (dist(player, m.start) <= 60) return { key: 'out', ...m.start };
  const i = m.jobs.findIndex((j, k) => !done.includes(k) && dist(player, j) <= 66);
  if (i >= 0) return { key: 'job', x: m.jobs[i].x, y: m.jobs[i].y, hold: WORK, i, kind: m.jobs[i].kind };
  const chest = !state.pals.found.includes(id) && dist(player, m.find) <= 66 ? { key: 'find', x: m.find.x, y: m.find.y } : null;
  if (chest && done.length >= m.jobs.length) return chest;
  // a way to be worked open, just ahead of you or beside you
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = player.x + dx * 56, y = player.y + dy * 56, c = cellAt(state, id, x, y);
    if (BARS[c]) {
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      return { key: 'bar', x: (cx + 0.5) * CELL, y: (cy + 0.5) * CELL, hold: 36, i: cy * COLS + cx, kind: BARS[c] };
    }
  }
  return chest; // (still locked: it says so, but never in place of a way you could be opening)
}

const DONE_WORD = { dig: 'DUG UP', swim: 'DIVED', glow: 'LIT', stride: 'STRODE ACROSS', float: 'FLOATED OVER', smash: 'SMASHED', reveal: 'REVEALED', pull: 'PULLED', climb: 'CLIMBED', gnaw: 'GNAWED THROUGH', unlock: 'UNLOCKED' };
function finishHold(state, player, t) {
  const p = stateOf(state);
  if (t.key === 'friend') return befriend(state, player, t.kind);
  if (t.key === 'bar') return dugOf(state, player.deep.id).push(t.i);
  const id = player.deep.id, done = (p.done[id] ??= []);
  if (done.includes(t.i)) return;
  done.push(t.i);
  const left = mapOf(id).jobs.length - done.length;
  say(player, `${DONE_WORD[t.kind]}! ${left ? `${left} TO GO` : 'THE CHEST AT THE FAR END OPENS'}`);
}

/** Once a tick for each player outside: holding E gets on with the job in reach. */
export function tickPal(state, player) {
  doorsOn(state); // the sim settles where things are before anything draws them
  if (!player.deep && player.area === 'planet' && !player.bot) for (const w of wildsOn(state)) live(state, player, w);
  const t = player.keys?.e ? inReach(state, player) : null;
  if (!t?.hold) { delete player.palWork; return; }
  const key = `${t.key}${t.i ?? ''}`;
  if (player.palWork?.key !== key) player.palWork = { key, t: 0, of: t.hold };
  if (player.palWork.t >= 0 && ++player.palWork.t >= t.hold) {
    player.palWork.t = -1; // let go before the next
    finishHold(state, player, t);
  }
}

/** A press of E. True if it was about the aliens or the places below (and so nothing else should have it). */
export function usePal(state, player) {
  const t = inReach(state, player);
  if (!t) return !!player.deep;
  if (t.key === 'tune') {
    Object.assign(wild(state, 'smash'), { s: 'play', t: 0, n: 0 });
    say(player, 'THE BELLBACK RINGS. WATCH THE BELLS');
  } else if (t.key === 'bell') {
    const w = wild(state, 'smash');
    w.rung = { i: t.i, at: state.tick };
    if (t.i !== TUNE[w.n]) { Object.assign(w, { s: 'idle', n: 0 }); say(player, 'WRONG BELL. E AT THE BELLBACK TO HEAR IT AGAIN'); }
    else if (++w.n >= TUNE.length) caught(state, player, 'smash');
    else say(player, `${w.n}/${TUNE.length}`);
  } else if (t.key === 'grab') {
    Object.assign(wild(state, 'pull'), { s: 'tug', t: 0, n: 0, by: player.id, last: state.tick });
    say(player, 'IT HOOKS ON! WALK AWAY TO PULL. WHEN IT YANKS, STAND STILL AND HOLD E');
  } else if (t.key === 'bait') {
    Object.assign(wild(state, 'gnaw'), { s: 'lead', by: player.id, last: state.tick });
    say(player, 'IT SMELLS YOUR TREATS. E DROPS ONE: LEAD IT TO YOUR SHIP');
  } else if (t.key === 'treat') {
    const w = wild(state, 'gnaw');
    if (dist(player, w) > SMELL) say(player, 'TOO FAR FOR IT TO SMELL. DROP IT NEARER THE MITE');
    else w.treat = { x: Math.round(player.x), y: Math.round(player.y) };
  } else if (t.key === 'door') {
    const d = DEPTHS[t.id], lacks = d.needs.filter(k => !has(state, k));
    if (lacks.length) {
      say(player, `${d.name}: YOU NEED ${lacks.map(k => `THE ${PALS[k].name} (${PALS[k].home.toUpperCase()}) TO ${PALS[k].can}`).join(' AND ')}`);
      return true;
    }
    stateOf(state);
    player.deep = { id: t.id, back: { x: player.x, y: player.y } };
    Object.assign(player, { ...mapOf(t.id).start, drift: undefined, fly: undefined });
    say(player, `${d.name}. HOLD E AT EACH MARK. E HERE TO CLIMB OUT`);
  } else if (t.key === 'out') {
    Object.assign(player, player.deep.back);
    delete player.deep;
  } else if (t.key === 'find') {
    const id = player.deep.id, left = mapOf(id).jobs.length - (state.pals.done[id]?.length ?? 0);
    if (left) say(player, `LOCKED. ${left} JOBS LEFT DOWN HERE`);
    else {
      state.pals.found.push(id);
      const n = state.pals.found.length, all = Object.keys(DEPTHS).length;
      tell(player, `FOUND: ${DEPTHS[id].find}`, n === all ? 'That is every depth there is. Your creatures look very pleased with themselves.' : `DEPTHS FINISHED: ${n} OF ${all}.`);
    }
  }
  return true;
}

/** The lines for the notepad: [text, done, extra, no hint to ask for]. */
export function palRows(state) {
  if (state.school) return [];
  const got = state.pals?.got ?? [], here = Object.entries(DEPTHS).filter(([, d]) => d.planet === state.landed);
  const rows = [[`CREATURES ${got.length}/${KINDS.length}   DEPTHS ${state.pals?.found.length ?? 0}/${Object.keys(DEPTHS).length}`, false, true, true]];
  for (const k of KINDS) if (PALS[k].home === state.landed && !got.includes(k)) rows.push([`${PALS[k].name}: ${PALS[k].how}`, false, true, true]);
  for (const [id, d] of here) rows.push([`${d.name}: ${d.needs.map(k => PALS[k].can).join(' + ')}`, !!state.pals?.found.includes(id), true, true]);
  return rows;
}
