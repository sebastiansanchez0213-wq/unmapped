// The ship everyone shares: the systems that need watching (ShipSystems.java), duties, upgrades, crops and
// meals (ShipLife.java), and fire, smoke, breaches and shorts (ShipHazards.java).
// All of it is plain data in state.aboard (and the gauges in state.systems).

import { nextRandom } from './rng.js';
import { has as helperIs } from './helpers.js';
import * as D from './deck.js';

export const NONE = 0, BREACH = 1, FIRE = 2, SHORT = 3;
export const FAULT = ['', 'HULL BREACH', 'FIRE', 'ELECTRICAL SHORT'];

// ---- upgrades and duties ----
export const EXTINGUISHER = 0, REPAIR = 1, DOORS = 2, BOOTS = 3, PLATING = 4, CORE = 5;
export const UPGRADE = ['EXTINGUISHER', 'REPAIR KIT', 'DOOR MOTORS', 'SPRING BOOTS', 'HULL PLATING', 'REACTOR CORE'];
export const UPGRADE_DOES = ['SPRAYS HARDER AND REACHES FARTHER', 'SEALS BREACHES FASTER', 'DOORS OPEN MUCH QUICKER',
  'KICK OFF HARDER', 'BREACHES COST LESS HULL', 'CHARGES FASTER AND RUNS COOLER'];
export const TOP_LEVEL = 2, MAX_PARTS = 99, MAX_FOOD = 9;
export const WIRES = 0, DIAL = 1, SCRUB = 2, UPGRADES = 3, MEMORY = 4, ZAP = 5, SORT = 6, KEYPAD = 7, BALANCE = 8; // the mini-games
export const JOB_SLOTS = 4;
export const JOB = ['CALIBRATE SHIELDS', 'ALIGN THE ANTENNA', 'TUNE THE REACTOR', 'SCRUB AIR FILTER', 'REWIRE BRIDGE PANEL',
  'PATCH PUMP WIRING', 'FLUSH FUEL FILTER', 'STERILISE MEDBAY', 'SORT THE MANIFEST', 'ANALYSE A SAMPLE',
  // (the numbers are saved: only add to the end)
  'CLEAR HULL DEBRIS', 'PURGE COOLANT LINE', 'ENTER COURSE CODE', 'BOOT SECURITY CODE', 'SORT RECYCLING', 'ZAP SPACE MITES',
  'BALANCE FUEL FLOW', 'TEST CREW SCANNER', 'WATER SEEDLINGS', 'STOCK THE GALLEY', 'POLISH THE VISORS', 'PACK THE CARGO',
  'UNTANGLE THE LINE'];
export const JOB_AT = [D.SHIELDS, D.NAV, D.REACTOR, D.LIFE, D.BRIDGE, D.COOLANT, D.FUEL, D.MED, D.STORE, D.LAB,
  D.HULL, D.COOLANT, D.NAV, D.BRIDGE, D.LIFE, D.STORE, D.FUEL, D.MED, D.GREEN, D.GALLEY, D.QUARTERS, D.CARGO, D.AIRLOCK];
export const JOB_GAME = [DIAL, DIAL, DIAL, SCRUB, WIRES, WIRES, SCRUB, SCRUB, WIRES, DIAL,
  ZAP, BALANCE, KEYPAD, MEMORY, SORT, ZAP, BALANCE, MEMORY, BALANCE, SORT, SCRUB, SORT, KEYPAD];
export const JOB_PAY = [2, 2, 2, 2, 2, 2, 2, 2, 1, 3, 3, 2, 2, 3, 2, 2, 2, 2, 1, 1, 2, 2, 2];
export const cost = (aboard, u) => (aboard.level[u] === 0 ? 3 : 6);
export const jobCount = aboard => aboard.job.filter(j => j > 0).length;
/** The log place of a duty waiting at this spot, or -1. */
export const jobAt = (aboard, spot) => aboard.job.findIndex(j => j > 0 && JOB_AT[j - 1] === spot);

const CELL = 60;
export const GRID = { CELL, COLS: Math.floor(D.MAP_W / CELL) + 1, ROWS: Math.floor(D.MAP_H / CELL) + 1 };
const MAX_FIRE = 200, BURN_STEPS = 200;

const freshSystems = () => ({
  heat: 55, coolant: 100, water: 100, filter: 100, reactor: 1, pumpOn: true,
  fault: new Array(10).fill(NONE), hole: new Array(10).fill(0), shortAge: new Array(10).fill(0),
  heatT: 0, coolantT: 0, waterT: 0, filterT: 0, reactorT: 0, thirstT: 0, breachT: 0, fireT: 0, fireAirT: 0, shortT: 0,
  nextFault: 300, // seconds of flight before anything goes wrong
  fire: {}, smoke: {}, scorch: {}, hallBurning: 0, stepT: 0, // by grid cell; only cells with something in them
  age: new Array(10).fill(0), fireAge: 0, jobAge: new Array(JOB_SLOTS).fill(0), // seconds left unattended
});

export function createAboard(layout) {
  return {
    layout,
    navAssist: true,
    ...freshSystems(),
    parts: 0, food: 0, jobsDone: 0, meal: 0, tired: 0, line: 0,
    level: new Array(6).fill(0), job: new Array(JOB_SLOTS).fill(0), crop: [70, 35, 90, 10],
    jobT: 0, cropT: 0, secondT: 0,
    doorOpen: new Array(17).fill(false), doorAway: new Array(17).fill(0),
    salvage: null, salvageWait: 0,
  };
}

/** After a rescue the emergencies are over; duties, parts and upgrades stay. */
export function resetSystems(state) {
  Object.assign(state.aboard, freshSystems());
}

export const faults = aboard => aboard.fault.filter(f => f !== NONE).length;

// ---- the grid ----

const floors = new Map();

function floorGrid(layout) {
  let floor = floors.get(layout);
  if (floor) return floor;
  const deck = D.deckLayout(layout);
  floor = [];
  for (let i = 0; i < GRID.COLS * GRID.ROWS; i++) {
    const { x, y } = cellMiddle(i);
    floor[i] = [...deck.rooms, ...deck.mains, ...deck.sides].some(r => D.inside(r, 20, x, y));
  }
  floors.set(layout, floor);
  return floor;
}

export function cellMiddle(i) {
  return { x: (i % GRID.COLS) * CELL + CELL / 2, y: Math.floor(i / GRID.COLS) * CELL + CELL / 2 };
}

function cellAt(x, y) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  return x < 0 || y < 0 || cx >= GRID.COLS || cy >= GRID.ROWS ? -1 : cy * GRID.COLS + cx;
}

/** Floor, or the doorway of an open door. */
function isOpen(aboard, i) {
  if (i < 0 || i >= GRID.COLS * GRID.ROWS) return false;
  if (floorGrid(aboard.layout)[i]) return true;
  const { x, y } = cellMiddle(i);
  return D.deckLayout(aboard.layout).doors.some((d, k) => (d.arch || aboard.doorOpen[k]) && D.inside(d, 0, x, y));
}

function light(aboard, i, strength) {
  if (!isOpen(aboard, i) || aboard.fire[i] || Object.keys(aboard.fire).length >= MAX_FIRE) return;
  aboard.fire[i] = { s: strength, age: 0 };
}

/** A fire caught in a closing door is crushed out. Call after any door changes. */
export function doorsChanged(aboard) {
  for (const grid of [aboard.fire, aboard.smoke]) {
    for (const i of Object.keys(grid)) if (!isOpen(aboard, Number(i))) delete grid[i];
  }
  syncFire(aboard);
}

/** Puts the room alarms in step with the grid. */
function syncFire(aboard) {
  const deck = D.deckLayout(aboard.layout);
  const lit = new Array(10).fill(false);
  aboard.hallBurning = 0;
  for (const key of Object.keys(aboard.fire)) {
    const { x, y } = cellMiddle(Number(key));
    const room = D.bayAt(deck, x, y);
    if (room < 0) aboard.hallBurning++;
    else lit[room] = true;
  }
  for (let r = 0; r < 10; r++) {
    if (lit[r] && aboard.fault[r] === NONE) aboard.fault[r] = FIRE;
    else if (!lit[r] && aboard.fault[r] === FIRE) aboard.fault[r] = NONE;
  }
}

export function ignite(aboard, room) {
  const at = D.deckLayout(aboard.layout).faultAt[room];
  light(aboard, cellAt(at.x, at.y), 0.4);
  syncFire(aboard);
}

/** An emergency breaks out in a room that is still fine (at most 3 at once). The bridge stays safe. */
export function breakOut(state, kind) {
  const a = state.aboard;
  if (faults(a) >= 3) return;
  const room = 1 + Math.floor(nextRandom(state) * 9);
  if (a.fault[room] !== NONE) return;
  if (kind === FIRE) { ignite(a, room); return; }
  a.fault[room] = kind;
  if (kind === BREACH) a.hole[room] = 100;
}

export function fix(aboard, room) {
  aboard.fault[room] = NONE;
  aboard.hole[room] = 0;
}

/** Extinguisher spray landing at (x, y). True if the last of the fire there just went out. */
export function spray(aboard, x, y) {
  let put = false;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      const i = cellAt(x + dx * CELL, y + dy * CELL);
      if (i < 0) continue;
      const m = cellMiddle(i);
      if (Math.hypot(m.x - x, m.y - y) > 95) continue;
      if (aboard.smoke[i]) aboard.smoke[i] *= 0.97;
      const f = aboard.fire[i];
      if (!f) continue;
      f.s -= 0.014 * (1 + 0.5 * aboard.level[EXTINGUISHER]);
      if (f.s <= 0) {
        delete aboard.fire[i];
        aboard.scorch[i] = 1;
        put = true;
      }
    }
  }
  if (put) syncFire(aboard);
  return put;
}

/** The middle of the closest burning cell within reach of (x, y), or null. */
export function nearestFire(aboard, x, y, reach) {
  let best = null;
  for (const key of Object.keys(aboard.fire)) {
    const m = cellMiddle(Number(key));
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < reach) {
      reach = d;
      best = m;
    }
  }
  return best;
}

const NEXT = [1, -1, GRID.COLS, -GRID.COLS];
const round = v => Math.round(v * 1000) / 1000;

function burnOut(aboard, i) {
  delete aboard.fire[i];
  aboard.scorch[i] = 1;
}

/** Half a second of everything getting worse. */
function hazardStep(state) {
  const a = state.aboard, deck = D.deckLayout(a.layout);
  const now = Object.keys(a.fire).map(k => [Number(k), a.fire[k].s]);
  for (const [i, was] of now) {
    const f = a.fire[i];
    if (!f) continue;
    f.age++;
    f.s = Math.min(1, f.s + 0.05);
    a.smoke[i] = Math.min(3, (a.smoke[i] || 0) + was * 0.45);
    if (was > 0.55) {
      for (const d of NEXT) {
        const n = i + d;
        if (!a.fire[n] && (a.scorch[n] || 0) < 0.5 && nextRandom(state) < 0.012 * was) light(a, n, 0.15);
      }
    }
    if (f.age > BURN_STEPS) {
      f.s -= 0.15;
      if (f.s <= 0) burnOut(a, i);
    }
  }

  const thin = a.filter > 25 ? 0.95 : 0.985; // a clogged filter leaves the smoke hanging
  const smoke = { ...a.smoke };
  for (const key of Object.keys(smoke)) {
    const i = Number(key);
    if (smoke[i] < 0.02) continue;
    for (const d of NEXT) {
      const n = i + d;
      if ((smoke[n] || 0) < smoke[i] && isOpen(a, n)) {
        const flow = (smoke[i] - (smoke[n] || 0)) * 0.16;
        a.smoke[n] = (a.smoke[n] || 0) + flow;
        a.smoke[i] -= flow;
      }
    }
  }
  for (const key of Object.keys(a.smoke)) {
    if (a.smoke[key] < 0.02) delete a.smoke[key];
    else a.smoke[key] = round(a.smoke[key] * thin);
  }
  for (const key of Object.keys(a.scorch)) {
    a.scorch[key] = round(a.scorch[key] - 0.0008);
    if (a.scorch[key] <= 0) delete a.scorch[key];
  }

  for (let r = 0; r < 10; r++) {
    if (a.fault[r] === BREACH) {
      a.hole[r] = Math.min(300, Math.max(100, a.hole[r]) + 1);
      const at = deck.faultAt[r];
      for (let dx = -3; dx <= 3; dx++) { // the vacuum drags fire and smoke out through the hole
        for (let dy = -3; dy <= 3; dy++) {
          const i = cellAt(at.x + dx * CELL, at.y + dy * CELL);
          if (i < 0 || (!a.fire[i] && !a.smoke[i])) continue;
          const m = cellMiddle(i);
          if (D.bayAt(deck, m.x, m.y) !== r) continue;
          if (a.smoke[i]) a.smoke[i] = round(a.smoke[i] * 0.5);
          if (a.fire[i]) {
            a.fire[i].s -= 0.12;
            if (a.fire[i].s <= 0) burnOut(a, i);
          }
        }
      }
      if (a.hole[r] >= 220 && nextRandom(state) < 0.008 && faults(a) < 4) crack(a, r);
    } else a.hole[r] = 0;

    if (a.fault[r] === SHORT) {
      if (++a.shortAge[r] > 120) {
        if (nextRandom(state) < 0.015) {
          const at = deck.faultAt[r];
          light(a, cellAt(at.x + Math.floor(nextRandom(state) * 121) - 60, at.y + Math.floor(nextRandom(state) * 61) - 30), 0.25);
        }
        if (nextRandom(state) < 0.006 && faults(a) < 4) {
          const other = 1 + Math.floor(nextRandom(state) * 9);
          if (a.fault[other] === NONE) a.fault[other] = SHORT;
        }
      }
    } else a.shortAge[r] = 0;
  }
  syncFire(a);
}

/** The cracks run on into the nearest room that is still whole. */
function crack(aboard, from) {
  const rooms = D.deckLayout(aboard.layout).rooms;
  let best = -1, near = Infinity;
  for (let r = 1; r < 10; r++) {
    const d = Math.hypot(rooms[r].x - rooms[from].x, rooms[r].y - rooms[from].y);
    if (aboard.fault[r] === NONE && d < near) {
      near = d;
      best = r;
    }
  }
  if (best >= 0) {
    aboard.fault[best] = BREACH;
    aboard.hole[best] = 100;
    aboard.hole[from] = 180;
  }
}

// ---- duties, crops and meals ----

// ---- neglect (web only): a duty left too long turns into trouble, and trouble left too long ends the crew ----

export const DUTY_LIMIT = 200, DEATH_LIMIT = 150, URGENT = 60; // seconds of flight
// what each duty turns into: [kind of emergency, room, what has happened, the gauge it takes with it]
const NEGLECT = [
  [SHORT, D.SHIELDS, 'THE SHIELDS DRIFT AND ARC', (a, g) => { g.shield = Math.max(0, g.shield - 40); }],
  [SHORT, D.NAV, 'THE ANTENNA MOTOR BURNS OUT'],
  [FIRE, D.REACTOR, 'THE REACTOR RUNS WILD AND CATCHES', a => { a.heat = Math.min(94, a.heat + 20); }],
  [SHORT, D.LIFE, 'THE CLOGGED FANS BURN OUT', a => { a.filter = Math.min(a.filter, 15); }],
  [SHORT, D.NAV, 'THE BRIDGE PANEL ARCS THROUGH TO NAVIGATION'],
  [SHORT, D.COOLANT, 'THE PUMP WIRING GIVES OUT', a => { a.pumpOn = false; }],
  [FIRE, D.FUEL, 'THE CHOKED FUEL FILTER CATCHES FIRE', (a, g) => { g.fuel = Math.max(0, g.fuel - 10); }],
  [SHORT, D.MED, 'SOMETHING SPREADS FROM THE DIRTY MEDBAY', (a, g) => { g.crewHealth = Math.max(10, g.crewHealth - 20); }],
  [BREACH, D.STORE, 'A LOOSE CRATE PUNCHES THROUGH THE HULL', (a, g) => { g.supplyCrates = Math.max(0, g.supplyCrates - 1); }],
  [FIRE, D.MED, 'THE FORGOTTEN SAMPLE BURSTS INTO FLAME'],
  [BREACH, D.SHIELDS, 'THE HULL DEBRIS GRINDS ITS WAY IN', (a, g) => { g.hull = Math.max(0, g.hull - 8); }],
  [FIRE, D.COOLANT, 'THE FOULED COOLANT LINE BOILS OVER', a => { a.coolant = Math.max(0, a.coolant - 30); }],
  [SHORT, D.NAV, 'WITHOUT A COURSE CODE THE HELM COMPUTER FRIES'],
  [SHORT, D.STORE, 'THE SECURITY SYSTEM CRASHES AND SPARKS'],
  [FIRE, D.STORE, 'THE HEAPED RECYCLING SMOULDERS AND CATCHES'],
  [SHORT, D.STORE, 'THE SPACE MITES CHEW THROUGH THE WIRING'],
  [FIRE, D.FUEL, 'THE UNBALANCED FUEL OVERFLOWS AND IGNITES', (a, g) => { g.fuel = Math.max(0, g.fuel - 8); }],
  [SHORT, D.MED, 'THE CREW SCANNER BLOWS ITS BOARD'],
  [FIRE, D.GREEN, 'THE DRIED OUT SEEDLINGS CATCH FIRE', a => { a.crop = a.crop.map(() => 0); a.water = Math.max(0, a.water - 20); }],
  [FIRE, D.LIFE, 'AN UNTENDED PAN: THE GALLEY FIRE SPREADS', a => { a.food = Math.max(0, a.food - 1); }],
  [BREACH, D.MED, 'A SUIT NOBODY CHECKED LETS GO IN THE QUARTERS'],
  [BREACH, D.STORE, 'THE UNPACKED CARGO BREAKS LOOSE'],
  [BREACH, D.NAV, 'THE TANGLED LINE TEARS THE AIRLOCK SEAL'],
];

const crew = state => Object.values(state.players);
/** Something everyone should hear, wherever they are aboard. */
function warn(state, text) {
  state.notice = { text, ticks: 220 };
  for (const p of crew(state)) { p.notice = text; p.noticeId++; }
}

/** The duties left too long, one tick of `s` seconds. */
function neglect(state, s) {
  const a = state.aboard;
  if (state.school || !state.progress.done.includes('Primer')) return; // nobody is held to duties before Pip's school is over
  for (let slot = 0; slot < a.job.length; slot++) {
    if (!a.job[slot]) continue;
    const was = a.jobAge[slot] ?? 0, now = (a.jobAge[slot] = was + s), kind = a.job[slot] - 1;
    if (was < DUTY_LIMIT - URGENT && now >= DUTY_LIMIT - URGENT) warn(state, `URGENT: ${JOB[kind]} (${D.whereIs(JOB_AT[kind])})`);
    if (now >= DUTY_LIMIT) fail(state, slot);
  }
}

/** A duty nobody did: it leaves the log and becomes an emergency. */
export function fail(state, slot) {
  const a = state.aboard, [kind, wanted, what, takes] = NEGLECT[a.job[slot] - 1];
  const job = JOB[a.job[slot] - 1];
  a.job[slot] = 0;
  a.jobAge[slot] = 0;
  takes?.(a, state.systems);
  const free = [wanted, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(r => a.fault[r] === NONE);
  if (free === undefined) return;
  if (kind === FIRE) ignite(a, free);
  else a.fault[free] = kind;
  if (kind === BREACH) a.hole[free] = 100;
  warn(state, `${job} WAS LEFT TOO LONG: ${what}. ${FAULT[kind]} IN ${D.ROOM[free]}!`);
}

/** The emergency closest to ending everyone: { left, kind, room }, or null while all is well. */
export function doom(aboard) {
  let worst = null;
  const look = (age, kind, room) => {
    const left = DEATH_LIMIT - age;
    if (!worst || left < worst.left) worst = { left, kind, room };
  };
  for (let r = 0; r < 10; r++) if (aboard.fault[r] === BREACH || aboard.fault[r] === SHORT) look(aboard.age?.[r] ?? 0, aboard.fault[r], r);
  if (Object.keys(aboard.fire).length) look(aboard.fireAge ?? 0, FIRE, aboard.fault.indexOf(FIRE));
  return worst;
}

/** Nothing aboard can end you: hover mode is on, somebody is learning (Primer is not finished), or BOLT is playing. */
export const sheltered = state => !!state.school || !!state.auto || !state.progress.done.includes('Primer') || crew(state).some(p => p.hover?.on);

export function die(state, cause, room = -1) {
  state.dead ??= { t: 0, cause, room };
}

function trouble(state, s) {
  const a = state.aboard, before = doom(a);
  for (let r = 0; r < 10; r++) a.age[r] = a.fault[r] === BREACH || a.fault[r] === SHORT ? a.age[r] + s : 0;
  a.fireAge = Object.keys(a.fire).length ? a.fireAge + s : 0;
  const now = doom(a);
  if (!now) return;
  const was = before ? before.left : DEATH_LIMIT;
  const where = now.room >= 0 ? ` IN ${D.ROOM[now.room]}` : '';
  for (const mark of [90, URGENT, 30, 10]) {
    if (was > mark && now.left <= mark) warn(state, `FIX THE ${FAULT[now.kind]}${where}: ${mark} SECONDS LEFT`);
  }
  if (now.left <= 0 && !sheltered(state)) die(state, now.kind === BREACH ? 'breach' : now.kind === FIRE ? 'fire' : 'short', now.room);
}

/** While BOLT plays, it also keeps the ship in one piece. */
function damageControl(state) {
  const a = state.aboard, g = state.systems;
  Object.assign(a, { fire: {}, smoke: {}, hallBurning: 0, fireAge: 0 });
  a.fault.fill(NONE);
  a.hole.fill(0);
  a.age.fill(0);
  a.jobAge.fill(0);
  Object.assign(a, { water: Math.max(80, a.water), filter: Math.max(80, a.filter), coolant: Math.max(80, a.coolant), heat: Math.min(60, a.heat), pumpOn: true });
  if (a.reactor === 0) a.reactor = 1;
  for (const k of ['oxygen', 'power', 'hull', 'crewHealth', 'fuel']) g[k] = Math.max(60, g[k]);
}

/** Puts a new duty on the log, if there is room: never two of the same. */
function post(state) {
  const a = state.aboard;
  if (state.school) return; // flight school has no duties
  while (a.job.length < JOB_SLOTS) a.job.push(0); // (older saves had three)
  const slot = a.job.indexOf(0);
  if (slot < 0) return;
  for (let tries = 0; tries < 40; tries++) {
    const kind = Math.floor(nextRandom(state) * JOB.length) + 1;
    if (!a.job.includes(kind) && jobAt(a, JOB_AT[kind - 1]) < 0) { // one duty to a console
      a.job[slot] = kind;
      a.jobAge[slot] = 0;
      return;
    }
  }
}

function lifeTick(state, s) {
  const a = state.aboard, gauges = state.systems;
  a.secondT += s;
  while (a.secondT >= 1) {
    a.secondT -= 1;
    if (a.meal > 0) a.meal--;
    if (a.tired > 0) a.tired--;
    if (a.line > 0) a.line--;
  }
  if (gauges.greenhouseOn && gauges.power > 0 && a.water > 0 && a.fault[D.GREEN] === NONE) {
    a.cropT += s * (helperIs(state, 'corona') ? 2 : 1);
    while (a.cropT >= 3) {
      a.cropT -= 3;
      a.crop = a.crop.map(c => Math.min(100, c + 1));
    }
  }
  if (jobCount(a) === 0 && a.jobsDone === 0) {
    post(state);
    post(state);
    post(state);
    a.jobAge = a.job.map((job, slot) => -60 * slot); // the first ones do not all come due at once
  }
  a.jobT += s;
  if (a.jobT >= 45) {
    a.jobT = 0;
    post(state);
  }
}

/** Finishes a duty and pays for it; returns what to tell the player. */
export function finishJob(state, slot) {
  const a = state.aboard, g = state.systems;
  if (!a.job[slot]) return 'ALREADY DONE.';
  const kind = a.job[slot] - 1;
  a.job[slot] = 0;
  a.jobT = 0;
  a.jobsDone++;
  a.parts = Math.min(MAX_PARTS, a.parts + JOB_PAY[kind]);
  let extra = '';
  if (kind === 0) g.shield = Math.min(100, g.shield + 10);
  else if (kind === 2) a.heat = Math.max(20, a.heat - 12);
  else if (kind === 3) a.filter = Math.min(100, a.filter + 25);
  else if (kind === 5) a.coolant = Math.min(100, a.coolant + 15);
  else if (kind === 6) g.fuel = Math.min(100, g.fuel + 8);
  else if (kind === 8 && g.supplyCrates < 8) { g.supplyCrates++; extra = ' AND A CRATE'; }
  else if (kind === 10) g.hull = Math.min(100, g.hull + 8);
  else if (kind === 11) a.coolant = Math.min(100, a.coolant + 10);
  else if (kind === 14) a.water = Math.min(100, a.water + 15);
  else if (kind === 16) g.fuel = Math.min(100, g.fuel + 8);
  else if (kind === 17) g.crewHealth = Math.min(100, g.crewHealth + 10);
  else if (kind === 18) a.crop = a.crop.map(c => Math.min(100, c + 15));
  else if (kind === 19 && a.food < MAX_FOOD) { a.food++; extra = ' AND 1 FOOD'; }
  if (a.jobsDone % 5 === 0 && g.supplyCrates < 8) { g.supplyCrates++; extra += '  (5 DUTIES: BONUS CRATE)'; }
  return `${JOB[kind]} DONE: +${JOB_PAY[kind]} PARTS${extra}.`;
}

export function buy(aboard, u) {
  if (!(u >= 0 && u < UPGRADE.length)) return '';
  if (aboard.level[u] >= TOP_LEVEL) return `${UPGRADE[u]} IS FULLY UPGRADED.`;
  if (aboard.parts < cost(aboard, u)) return `NOT ENOUGH PARTS: ${UPGRADE[u]} NEEDS ${cost(aboard, u)}.`;
  aboard.parts -= cost(aboard, u);
  aboard.level[u]++;
  return `${UPGRADE[u]} IS NOW LEVEL ${aboard.level[u]}.`;
}

// ---- the systems ----

/** Takes whole steps of `each` out of a running timer. */
function every(a, key, each, apply) {
  while (a[key] >= each) {
    a[key] -= each;
    apply();
  }
}

const CHORES = false; // the ship is two rooms now: its breakdowns, duties, crops and gauges are switched off

/** Nothing aboard breaks or runs out, and there is nothing to look after. */
function keepWell(state) {
  const a = state.aboard, g = state.systems;
  damageControl(state);
  for (const k of ['oxygen', 'power', 'hull', 'shield', 'crewHealth', 'fuel']) g[k] = 100;
  a.job.fill(0);
  a.crop.fill(0);
  a.salvage = [];
}

export function tickShip(state, s) {
  const a = state.aboard, g = state.systems;
  // (older saves have no clocks)
  a.age ??= new Array(10).fill(0);
  a.jobAge ??= new Array(JOB_SLOTS).fill(0);
  a.fireAge ??= 0;
  if (!CHORES) return keepWell(state);
  if (state.auto) damageControl(state);
  a.stepT += s;
  every(a, 'stepT', 0.5, () => hazardStep(state));
  lifeTick(state, s);

  // the reactor makes power and heat; the pump spends coolant to hold the heat down
  const core = a.level[CORE];
  const cooling = a.pumpOn && a.coolant > 0 && g.power > 0;
  let target = a.reactor === 0 ? 20 : a.reactor === 1 ? (cooling ? 50 : 80) : (cooling ? 78 : 100);
  if (a.reactor > 0) target -= core * 6;
  a.heatT += s;
  every(a, 'heatT', 1.5, () => { a.heat += Math.sign(target - a.heat); });
  if (cooling) {
    a.coolantT += s;
    every(a, 'coolantT', 20, () => { if (a.coolant > 0) a.coolant--; });
  }
  if (a.reactor > 0) {
    a.reactorT += s;
    every(a, 'reactorT', (a.reactor === 1 ? 14 : 6) * (1 - 0.2 * core), () => { if (g.power < 100) g.power++; });
  }
  if (a.heat >= 95 && a.reactor > 0) {
    a.reactor = 0;
    ignite(a, D.REACTOR);
  }

  // what the crew lives on
  a.waterT += s;
  every(a, 'waterT', 30, () => { if (a.water > 0) a.water--; });
  a.filterT += s;
  every(a, 'filterT', 24, () => { if (a.filter > 0) a.filter--; });
  if (a.water <= 0 || a.filter <= 0) {
    a.thirstT += s;
    every(a, 'thirstT', 12, () => { if (g.crewHealth > 0) g.crewHealth--; });
  } else a.thirstT = 0;
  if (a.filter < 25) a.fireAirT += s * 0.4;

  // emergencies
  if (!state.school) a.nextFault -= s; // (flight school picks its own emergencies)
  if (a.nextFault <= 0) {
    a.nextFault = (300 + Math.floor(nextRandom(state) * 241)) * (helperIs(state, 'hushed') ? 1.6 : 1);
    breakOut(state, 1 + Math.floor(nextRandom(state) * 3));
  }
  for (const f of a.fault) {
    if (f === BREACH) a.breachT += s;
    else if (f === FIRE) { a.fireT += s; a.fireAirT += s; }
    else if (f === SHORT) a.shortT += s;
  }
  for (const h of a.hole) if (h > 100) a.breachT += s * (h - 100) / 200;
  if (a.hallBurning > 0) { a.fireT += s; a.fireAirT += s; }
  every(a, 'breachT', 6 * (1 + 0.5 * a.level[PLATING]), () => { if (g.hull > 0) g.hull--; });
  every(a, 'fireT', 12, () => { if (g.hull > 0) g.hull--; });
  every(a, 'fireAirT', 6, () => { if (g.oxygen > 0) g.oxygen--; });
  every(a, 'shortT', 4, () => { if (g.power > 0) g.power--; });

  neglect(state, s);
  trouble(state, s);
}

/** Everything that wants attention right now, worst first. */
export function alerts(state) {
  const a = state.aboard, g = state.systems, list = [];
  const end = doom(a);
  if (end && !state.school) {
    const t = Math.max(0, Math.ceil(end.left));
    list.push(`CREW LOST IN ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
  }
  for (let i = 0; i < 10; i++) if (a.fault[i] !== NONE) list.push(`${FAULT[a.fault[i]]} IN ${D.ROOM[i]}${a.hole[i] >= 180 ? ' (WIDENING)' : ''}`);
  if (a.hallBurning > 0) list.push('FIRE SPREADING THROUGH THE DECK');
  if (a.heat >= 80) list.push('REACTOR OVERHEATING');
  if (g.oxygen < 25) list.push('OXYGEN LOW');
  if (g.power < 20) list.push('POWER LOW');
  if (g.hull < 25) list.push('HULL CRITICAL');
  if (g.shield < 20) list.push('SHIELDS LOW');
  if (g.fuel < 20) list.push('FUEL LOW');
  if (a.water < 25) list.push('WATER LOW');
  if (a.filter < 25) list.push('AIR FILTER CLOGGED');
  if (a.coolant < 20) list.push('COOLANT LOW');
  if (g.crewHealth < 40) list.push('CREW HEALTH LOW');
  return list;
}
