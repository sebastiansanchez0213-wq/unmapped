// OSSEON, the bone world: the quest chain of Fishing.java, SoulQuest.java and SoulBoss.java on the game's own
// geography (osseonmap.js).
//   The Tide Orb: trade a coral, a pearl and a lure bulb to the pier keeper for a Tide Pass, check in at the Ray
//     Center for a ray, sell things at the Exchange in Tealmere, buy a rod, fish the canals.
//   The Soul Crescent: sell at the Ashwright in Soulreach, buy a sifter, sift the soul sand, buy the Grave Horn,
//     sound it in the ring of bones and slay the Soulmaw.
//   Then forge the two into the Eclipse Stone and store it in the rocket. No drawing, no input.

import { gain, spend } from './bag.js';
import * as M from './osseonmap.js';
import * as Towns from './towns.js';
import * as Soul from './soulreach.js';
import { nextRandom } from './rng.js';
import { ask } from './choice.js';
import * as Tide from './tidemother.js';
import * as Cave from './seacave.js';
import { bonesOf } from './boneland.js';

export const MW = 96000, MH = 64000, ARENA = 540, WARMUP = 260;
export const ROD_COINS = 10, SIEVE_COINS = 10, HORN_COINS = 8, CONCH_ODDS = 50, SHARDS = 3, MIN_CYCLE = 3600;
export const SEA = 4, BLUE = 5, SOUL = 1;

// ---- the land ----

const GW = MW / 200, GH = MH / 200;
const land = new Uint8Array(GW * GH);
{
  let at = 0;
  for (const run of M.LAND.split(' ')) {
    const [kind, n] = run.split(':');
    const count = parseInt(n, 36);
    land.fill(Number(kind), at, at + count);
    at += count;
  }
}
const cellAt = (i, j) => land[Math.max(0, Math.min(GH - 1, j)) * GW + Math.max(0, Math.min(GW - 1, i))];
/** 0 to 1: how much of `kind` is round this spot, smoothed between the cells. */
export function amount(kind, x, y) {
  const u = x / 200 - 0.5, v = y / 200 - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j;
  const b = (a, c) => (cellAt(a, c) === kind ? 1 : 0);
  return (b(i, j) * (1 - fx) + b(i + 1, j) * fx) * (1 - fy) + (b(i, j + 1) * (1 - fx) + b(i + 1, j + 1) * fx) * fy;
}

export const city = id => M.CITIES.find(c => c.id === id);
// the old Gloamhold and Tealmere take over their two cities: remember where the walls were, then fit the new ground
for (const c of M.CITIES) if (Towns.RECTS[c.id]) { c.old = c.inner; c.inner = Towns.RECTS[c.id]; }
const inRect = ([x0, y0, w, h], x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
export const cityAt = (x, y) => M.CITIES.find(c => inRect(c.inner, x, y)) ?? null;
const TEAL = city(4);
export const inTealmere = (x, y) => inRect(TEAL.inner, x, y);
/** Acid (or Tealmere's canals): only a ray goes there. */
export const water = (x, y) => {
  if (onPier(x, y)) return false;
  const town = Towns.townAt(x, y);
  if (town) return Towns.townWet(town, x, y);
  const c = cityAt(x, y);
  return Towns.bay(x, y) >= 0.5 || ((!c || !!c.old) && amount(SEA, x, y) >= 0.5);
};

const BIN = 1000, bins = new Map();
export const HOUSES = M.HOUSES.filter(([x, y]) => !M.CITIES.some(c => c.old && inRect(c.old, x, y))); // the old towns bring their own
for (const h of HOUSES) {
  const [x, y, , w, hh] = h;
  for (let j = Math.floor((y - hh / 2) / BIN); j <= Math.floor((y + hh / 2) / BIN); j++) {
    for (let i = Math.floor((x - w / 2) / BIN); i <= Math.floor((x + w / 2) / BIN); i++) {
      const key = `${i},${j}`;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(h);
    }
  }
}
export function housesIn(x0, y0, x1, y1) {
  const out = new Set();
  for (let j = Math.floor(y0 / BIN); j <= Math.floor(y1 / BIN); j++) {
    for (let i = Math.floor(x0 / BIN); i <= Math.floor(x1 / BIN); i++) {
      for (const h of bins.get(`${i},${j}`) ?? []) if (h[0] + h[3] / 2 > x0 && h[0] - h[3] / 2 < x1 && h[1] + h[4] / 2 > y0 && h[1] - h[4] / 2 < y1) out.add(h);
    }
  }
  return [...out];
}
const inHouse = (x, y) => (bins.get(`${Math.floor(x / BIN)},${Math.floor(y / BIN)}`) ?? [])
  .some(([hx, hy, , w, h]) => x > hx - w / 2 + 6 && x < hx + w / 2 - 6 && y > hy - h / 2 + 6 && y < hy + h / 2 - 4);

const [HX, HY, HW, HH] = M.RAYHALL;
export const DESK = [HX + HW / 2, HY + HH + 30];
// The piers: crooked boardwalks that run north from the Ray Center's shore out over the acid. The first one has the keeper.
function shoreAt(x) { // the first acid going north from open land
  let y = HY + 2500;
  while (y < HY + 9000 && amount(SEA, x, y) >= 0.5) y += 40;
  while (y > HY - 9000 && amount(SEA, x, y) < 0.5) y -= 20;
  return y;
}
const pierAt = (i, x, len, phase) => { const shore = shoreAt(x); return { i, x, phase, shore, top: shore - len, bottom: shore + 330 }; };
export const PIERS = [
  pierAt(0, HX + HW + 250, 1000, 0), pierAt(1, HX + HW + 1150, 620, 900), pierAt(2, HX + HW + 2050, 840, 1700),
  pierAt(3, HX - 1500, 700, 2600), pierAt(4, HX - 2500, 940, 3300),
];
export const pierCentre = (p, y) => Math.round(p.x + Math.sin((y + p.phase) / 310) * 70 + Math.sin((y + p.phase) / 117) * 18);
export const pierHalf = (p, y) => Math.round(76 + Math.sin((y + p.phase) / 173 + 1) * 14 + Math.sin((y + p.phase) / 61) * 6 + Math.max(0, Math.min(1, (p.top + 190 - y) / 40)) * 60); // (wider at the far end, where the boats tie up)
export function onPier(x, y) { return PIERS.some(p => y > p.top && y < p.bottom && Math.abs(x - pierCentre(p, y)) < pierHalf(p, y)); }
const KEEPER_Y = PIERS[0].shore - 520;
export const KEEPER = [pierCentre(PIERS[0], KEEPER_Y), KEEPER_Y];
export const [EXCHANGE, ASHWRIGHT, RING] = [Towns.EXCHANGE_AT, M.ASHWRIGHT, M.RING];

// ---- where the ship comes down: open soul sand between the two cities ----

const openRect = (x0, y0, x1, y1) => {
  for (let y = y0; y <= y1; y += 200) {
    for (let x = x0; x <= x1; x += 200) if (cellAt(Math.floor(x / 200), Math.floor(y / 200)) === SEA || M.CITIES.some(c => inRect([c.x, c.y, c.w, c.h], x, y))) return false;
  }
  return true;
};
export const PAD = (() => {
  const spots = [];
  for (let x = 6000; x < MW - 6000; x += 800) for (let y = 4000; y < MH - 4000; y += 800) spots.push([x, y]);
  const far = ([x, y]) => Math.hypot(x - ASHWRIGHT[0], y - ASHWRIGHT[1]) + Math.hypot(x - DESK[0], y - DESK[1]) + Math.hypot(x - RING[0], y - RING[1]) * 0.4;
  spots.sort((a, b) => far(a) - far(b));
  const [x, y] = spots.find(([x, y]) => openRect(x - 4900, y - 2100, x + 3700, y + 2100)) ?? spots[0];
  return { x, y, down: y };
})();

// ---- things to gather ----

export const NAMES = {
  sample_soul_glass: 'SOUL GLASS', sample_soul_ember: 'SOUL EMBER', sample_soul_cap: 'SOUL CAP', sample_acid_pearl: 'ACID PEARL',
  sample_fen_coral: 'FEN CORAL', sample_lure_bulb: 'LURE BULB',
};
const SHORE = ['sample_fen_coral', 'sample_acid_pearl', 'sample_lure_bulb'], VALLEY = ['sample_soul_glass', 'sample_soul_ember', 'sample_soul_cap'];
const NODE = 420;
function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
export function nodeIn(i, j) {
  const h = hash(i, j, 17), x = i * NODE + 60 + h % 300, y = j * NODE + 60 + (h >>> 9) % 300;
  const shore = amount(BLUE, x, y) > 0.5;
  if ((h >>> 20) % 100 >= (shore ? 55 : 22) || cityAt(x, y) || water(x, y) || onPier(x, y) || (x > HX - 100 && x < HX + HW + 100 && y > HY - 100 && y < HY + HH + 200)) return null;
  return { key: `${i},${j}`, x, y, item: (shore ? SHORE : VALLEY)[(h >>> 4) % 3] };
}
export function nodesIn(x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / NODE); j <= Math.floor(y1 / NODE); j++) {
    for (let i = Math.floor(x0 / NODE); i <= Math.floor(x1 / NODE); i++) {
      const n = nodeIn(i, j);
      if (n && n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1) out.push(n);
    }
  }
  return out;
}

// ---- the great bones (boneland.js): never on a road, by a door, or over something you can pick up ----

let quiet = null;
const pairs = a => (!Array.isArray(a) ? (a && typeof a.x === 'number' ? [[a.x, a.y]] : []) : typeof a[0] === 'number' ? [a] : a.flatMap(pairs));
const spots = () => (quiet ??= [[RING, 1150], [[PAD.x, PAD.y], 420], [KEEPER, 320], [DESK, 320], [EXCHANGE, 320], [ASHWRIGHT, 340], ...Object.values(soulPlaces()).flatMap(pairs).map(p => [p, 200])]);
const BONES = bonesOf({ hash, ground: (x, y) => (amount(BLUE, x, y) > 0.5 ? 'shore' : 'valley'), free: (x, y, hw) => {
  const r = hw + 70;
  if (x < r + 120 || y < 400 || x > MW - r - 120 || y > MH - 300) return false;
  if ([[0, 0], [-r, 0], [r, 0], [0, -110], [0, 70], [-r, -110], [r, -110]].some(([a, b]) => water(x + a, y + b) || onPier(x + a, y + b))) return false;
  if (M.CITIES.some(c => [[c.x, c.y, c.w, c.h], c.inner].some(([a, b, w, h]) => x > a - r - 120 && x < a + w + r + 120 && y > b - 120 && y < b + h + 320))) return false;
  if (x > HX - r - 160 && x < HX + HW + r + 160 && y > HY - 160 && y < HY + HH + 420) return false;
  if (spots().some(([p, far]) => Math.hypot(x - p[0], y - p[1]) < far + hw)) return false;
  return !housesIn(x - r - 120, y - 200, x + r + 120, y + 320).length && (!hw || !nodesIn(x - r, y - 240, x + r, y + 40).length);
} });
export const bonesIn = BONES.inside;

// ---- the sea cave ----

const sea = (x, y) => !cityAt(x, y) && amount(SEA, x, y) >= 0.5;
/** Nothing but acid for the whole width of the cave and a little more. */
const openSea = (x, y) => {
  for (let r = 0; r <= Cave.OUTER + 240; r += (Cave.OUTER + 240) / 4) {
    for (let k = 0; k < 16; k++) if (!sea(x + Math.cos(k * Math.PI / 8) * r, y + Math.sin(k * Math.PI / 8) * r)) return false;
  }
  return true;
};
let cave = null;
/** Where the sea cave is: a long ride out from Tealmere, its mouth facing back toward it. */
export function seaCave() {
  if (cave) return cave;
  const [x0, y0, w, h] = TEAL.old, cx = x0 + w / 2, cy = y0 + h / 2, edge = Cave.OUTER + 500;
  for (const from of [9000, 1000]) {
    for (let r = from; r < 40000; r += 400) {
      for (let k = 0; k < 48; k++) {
        const x = cx + Math.cos(k * Math.PI / 24) * r, y = cy + Math.sin(k * Math.PI / 24) * r;
        if (x > edge && y > edge && x < MW - edge && y < MH - edge && openSea(x, y)) {
          return (cave = { x: Math.round(x), y: Math.round(y), a: Math.atan2(cy - y, cx - x) });
        }
      }
    }
  }
  return (cave = { x: cx, y: cy, a: 0 });
}

/** What the notepad says of the conch: how loud it hums, and from where. It never marks the cave. */
function humming(from) {
  if (!from) return '';
  const c = seaCave(), dx = c.x - from.x, dy = c.y - from.y, d = Math.hypot(dx, dy);
  if (d < Cave.CALL) return '  SOUND IT HERE (E)';
  if (d < Cave.OUTER + 260) return '  IT SHAKES IN YOUR HANDS: FIND A WAY THROUGH TO THE MIDDLE';
  const way = ['EAST', 'SOUTHEAST', 'SOUTH', 'SOUTHWEST', 'WEST', 'NORTHWEST', 'NORTH', 'NORTHEAST'][((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
  return `  IT HUMS ${d > 15000 ? 'FAINTLY' : d > 6000 ? 'CLEARLY' : 'LOUDLY'}, SOMEWHERE ${way}`;
}
// what the wrong turnings of the sea cave hold, innermost first: [halves of a coin, pearls, what is said]
const HOARDS = [
  [30, 0, 'A CAPTAIN\u2019S STRONGBOX: 15 COINS', 'Scratched in the lid: HE TOOK MY SHIP. SOUND THE SHELL ONLY IF YOU CAN SWIM CIRCLES ROUND HIM.'],
  [0, 4, 'A DIVER\u2019S NET: 4 ACID PEARLS', 'A net still full, left where somebody dropped it and ran.'],
  [10, 0, 'A SAILOR\u2019S PURSE: 5 COINS', 'The wall is notched: forty days of marks, going round the wrong way.'],
];

// ---- the world ----

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const count = (ws, item) => ws.bag[item] ?? 0;
const add = (ws, item, n = 1) => { ws.bag[item] = count(ws, item) + n; };
/** Collected: counted for the trade, and put in the crew's bag. */
const found = (state, player, ws, item) => { add(ws, item); gain(state, player, item); };
export const coins = ws => (ws.halves % 2 === 0 ? `${ws.halves / 2}` : `${Math.floor(ws.halves / 2)}.5`);
const sellable = ws => Object.keys(NAMES).reduce((n, k) => n + count(ws, k), 0);

function solid(ws, x, y, player) {
  if (x < 30 || y < 30 || x > MW - 30 || y > MH - 30) return true;
  if (water(x, y) && !ws.checkedIn && !player?.airborne) return true;
  if (Towns.townHouse(x, y) && !(player && Towns.townHouse(player.x, player.y))) return true; // (a save from before the move can walk out)
  if (inHouse(x, y) || (x > HX && x < HX + HW && y > HY && y < HY + HH)) return true;
  if (!player?.airborne && BONES.blocks(x, y) && !(player && BONES.blocks(player.x, player.y))) return true;
  if (Cave.rock(seaCave(), x, y) && !(player && Cave.rock(seaCave(), player.x, player.y))) return true;
  if (ws.tide && player) { // the whirl round her water
    const { cx, cy } = ws.tide, was = Math.hypot(player.x - cx, player.y - cy), will = Math.hypot(x - cx, y - cy);
    if (will > Tide.ARENA && will > was && was <= Tide.ARENA + 10) return true;
  }
  if (ws.fight && player) { // the wall of bone round the arena
    const was = Math.hypot(player.x - RING[0], player.y - RING[1]), will = Math.hypot(x - RING[0], y - RING[1]);
    if (will > ARENA - 40 && will > was && was <= ARENA) return true;
  }
  return false;
}

/** What E would do here: {what, x, y}. */
function inReach(ws, player) {
  const px = player.x, py = player.y;
  let best = null;
  const near = (x, y, r, what) => {
    const d = Math.hypot(px - x, py - y);
    if (d <= r && (!best || d < best.d)) best = { ...what, x, y, d };
  };
  const f = ws.fight;
  if (f) {
    if (f.state === 'stuck') near(f.sx, f.sy, 110, { what: 'core' });
    return best;
  }
  if (ws.tide) {
    if (Tide.kegInReach(ws, player)) best = { what: 'tide', x: ws.tide.keg.x, y: ws.tide.keg.y, d: 0 };
    return best;
  }
  if (ws.drop) near(ws.drop[0], ws.drop[1], 110, { what: 'drop' });
  Cave.hoards(seaCave()).forEach(([x, y], i) => { if (!ws.hoards?.includes(i)) near(x, y, 90, { what: 'hoard', i }); });
  for (const n of nodesIn(px - 50, py - 50, px + 50, py + 50)) if (!ws.taken[n.key]) near(n.x, n.y, 44, { what: 'node', node: n });
  near(KEEPER[0], KEEPER[1], 70, { what: 'keeper' });
  near(DESK[0], DESK[1], 80, { what: 'desk' });
  near(EXCHANGE[0], EXCHANGE[1], 110, { what: 'exchange' });
  near(ASHWRIGHT[0], ASHWRIGHT[1], 110, { what: 'ashwright' });
  near(RING[0], RING[1], 150, { what: 'ring' });
  const walker = !best && Towns.walkerNear(ws.clock, px, py);
  if (walker) near(walker.x, walker.y, 60, { what: 'chat', line: walker.line });
  if (ws.orb && ws.crescent && !ws.stored && ws.home) near(ws.home.x, ws.home.y, 90, { what: 'forge' });
  if (!best) {
    if (ws.conch && ws.checkedIn && Cave.within(seaCave(), px, py, Cave.CALL)) best = { what: 'conch', x: px, y: py - 40, d: 0 };
    else if (ws.rod && !ws.orb && !ws.conch && !ws.seaBeaten && inTealmere(px, py)) best = { what: 'cast', x: px + 74, y: py + 30, d: 0 };
    else if (ws.sieve && !water(px, py) && !cityAt(px, py)) best = { what: 'sift', x: px + 46, y: py + 24, d: 0 };
  }
  return best;
}

// ---- fishing and sifting: start, wait for the glint, then E again quickly ----

function startWait(state, player, kind) {
  player.work = { kind, x: Math.round(player.x), y: Math.round(player.y), wait: 120 + Math.floor(nextRandom(state) * 240), glint: 0 };
  say(player, kind === 'cast' ? 'CAST! WAIT FOR THE FLOAT TO BOB, THEN PRESS E' : 'YOU SIFT. WAIT FOR THE GLINT, THEN PRESS E');
}
function pull(state, ws, player) {
  const kind = player.work.kind;
  if (player.work.glint <= 0) {
    player.work = null;
    say(player, kind === 'cast' ? 'YOU REEL IN. NOTHING YET.' : 'YOU STOP SIFTING.');
    return;
  }
  player.work = null;
  if (kind === 'cast') {
    ws.casts++;
    if (nextRandom(state) < 1 / CONCH_ODDS) {
      ws.conch = true;
      gain(state, player, 'sample_tide_conch');
      say(player, 'THE TIDE CONCH!');
      tell(player, 'No fish this time: a great spiral shell, humming. THE TIDE CONCH.', 'It is said to be answered from a black cave, somewhere out on the acid sea. The shell hums louder the nearer you ride. Check your notepad.');
    } else {
      found(state, player, ws, 'sample_acid_pearl');
      say(player, `A CATCH: ${NAMES.sample_acid_pearl}`);
    }
  } else {
    const k = Math.floor(nextRandom(state) * 20);
    const got = k < 6 ? 'sample_soul_glass' : k < 11 ? 'sample_soul_ember' : k < 17 ? 'sample_soul_cap' : null;
    if (got) { found(state, player, ws, got); say(player, `SIFTED: ${NAMES[got]}`); }
    else say(player, ['ONLY SAND.', 'ASH.', 'A CHIP OF BONE.', 'A DEAD EMBER.'][Math.floor(nextRandom(state) * 4)]);
  }
}

// ---- trading ----

function sellAll(state, ws, player) {
  const n = sellable(ws);
  if (!n) return say(player, 'YOU HAVE NOTHING TO SELL.');
  for (const k of Object.keys(NAMES)) {
    spend(state, k, count(ws, k));
    ws.bag[k] = 0;
  }
  ws.halves += n;
  say(player, `SOLD ${n} FOR ${n / 2} COINS. YOU HAVE ${coins(ws)}`);
}
function buy(ws, player, which) {
  const cost = which === 'rod' ? ROD_COINS : which === 'sieve' ? SIEVE_COINS : HORN_COINS;
  const name = which === 'rod' ? 'FISHING ROD' : which === 'sieve' ? 'SIFTER' : 'GRAVE HORN';
  if (ws[which]) return say(player, `YOU ALREADY HAVE THE ${name}.`);
  if (ws.halves < cost * 2) return say(player, `A ${name} IS ${cost} COINS AND YOU HAVE ${coins(ws)}. SELL MORE FIRST.`);
  ws.halves -= cost * 2;
  ws[which] = true;
  say(player, `${name} BOUGHT`);
  if (which === 'rod') tell(player, 'Fish from your ray in Tealmere\'s canals: press E to cast, wait for the float to bob, then E again quickly. One catch in fifty is no fish at all but the Tide Conch, which calls what keeps the Tide Orb.');
  if (which === 'sieve') tell(player, 'Out in the soul sand, press E to sift. When it glints, press E again. Sell what you find.');
  if (which === 'horn') tell(player, 'THE GRAVE HORN. Sound it in the ring of bones and the Soulmaw will come up to eat you. It keeps the crescent.');
}

// ---- the Soulmaw (SoulBoss.java) ----
export { fight as mawFight }; // the Puppet Master's memory of it runs the same fight
export { startFight as mawBegin }; // hovermode calls it up too

const die = (ws, player) => {
  if ((player.hover?.on || player.untouched)) return;
  const a = Math.atan2(player.y - RING[1], player.x - RING[0]) || 0;
  Object.assign(player, { x: RING[0] + Math.cos(a) * 760, y: RING[1] + Math.sin(a) * 760, frozen: 60 });
  player.zapped = (player.zapped ?? 0) + 1;
  say(player, 'THE SOULMAW GOT YOU. SOUND THE HORN TO TRY AGAIN');
};

function startFight(ws, out) {
  ws.fight = { state: 'intro', t: 0, hits: 0, cycle: 0, mx: RING[0], my: RING[1], attack: null, last: null, step: 0, sx: 0, sy: 0 };
  for (const p of out) say(p, 'YOU SOUND THE GRAVE HORN. THE SAND BEGINS TO SHAKE...');
}

const ATTACKS = ['burst', 'spines', 'fire', 'charge', 'wave'];
export const ATTACK_NAME = { burst: 'IT BURSTS UP UNDER YOU', spines: 'BONE SPINES', fire: 'SOUL FIRE', charge: 'IT CHARGES', wave: 'SOUL WAVE: FIND THE GAP' };
const clampArena = ([x, y], r = ARENA - 60) => {
  const dx = x - RING[0], dy = y - RING[1], d = Math.hypot(dx, dy);
  return d <= r ? [Math.round(x), Math.round(y)] : [Math.round(RING[0] + dx / d * r), Math.round(RING[1] + dy / d * r)];
};

export const CELL = 88, GAP = 0.8;
const PHASE = f => Math.min(2, f.hits);

/** The squares of floor that erupt together: every other one. */
export function squares(parity) {
  const out = [];
  for (let i = -7; i <= 7; i++) {
    for (let j = -7; j <= 7; j++) {
      const x = RING[0] + i * CELL, y = RING[1] + j * CELL;
      if (Math.hypot(x - RING[0], y - RING[1]) <= ARENA - 50 && ((i + j) & 1) === parity) out.push([x, y]);
    }
  }
  return out;
}

/** Every bone spine marked or standing: { x, y, k } where k is ticks since it stabbed up (negative: still a mark). */
export function spines(f) {
  const out = [], phase = PHASE(f), lines = [6, 8, 10][phase], every = [95, 95, 80][phase], warn = [80, 64, 52][phase];
  (f.marks ?? []).forEach((off, v) => {
    const since = f.t - (1 + v * every);
    for (let l = 0; l < lines; l++) {
      const a = off + Math.PI * 2 * l / lines;
      for (let n = 1; n < 30; n++) {
        const x = f.mx + Math.cos(a) * (36 + n * 40), y = f.my + Math.sin(a) * (36 + n * 40);
        if (Math.hypot(x - RING[0], y - RING[1]) > ARENA - 30) break;
        const delay = warn + n * 2;
        if (since - delay < 44) out.push({ x, y, k: since - delay, left: delay - since });
      }
    }
  });
  return out;
}

export function inGap(ang, g0, gaps) {
  for (let k = 0; k < gaps; k++) {
    const c = g0 + Math.PI * 2 * k / gaps;
    if (Math.abs(Math.atan2(Math.sin(ang - c), Math.cos(ang - c))) < GAP / 2) return true;
  }
  return false;
}

function fight(state, ws, out) {
  const f = ws.fight;
  const inside = out.filter(p => Math.hypot(p.x - RING[0], p.y - RING[1]) <= ARENA);
  if (!inside.length) { // nobody left: it sinks back and the walls fall
    ws.fight = null;
    return;
  }
  const target = inside[0], phase = Math.min(2, f.hits);
  const go = next => { f.state = next; f.t = 0; f.step = 0; };
  const kill = test => { for (const p of inside) if (!(p.frozen > 0) && test(p)) die(ws, p); };
  f.t++;
  if (f.state === 'intro') {
    const a = f.t * 0.035;
    f.mx = Math.round(RING[0] + Math.cos(a) * 260);
    f.my = Math.round(RING[1] + Math.sin(a) * 160);
    if (f.t >= WARMUP) { f.cycle = 0; go('chase'); }
    return;
  }
  if (f.state !== 'stuck' && f.state !== 'sink' && f.state !== 'death') f.cycle++;
  if (f.state === 'chase') {
    const dx = target.x - f.mx, dy = target.y - f.my, d = Math.hypot(dx, dy) || 1, speed = [1.7, 2.4, 3.1][phase];
    f.mx = Math.round((f.mx + dx / d * speed) * 10) / 10;
    f.my = Math.round((f.my + dy / d * speed) * 10) / 10;
    kill(p => Math.hypot(p.x - f.mx, p.y - f.my) < 26);
    if (f.t >= [150, 120, 95][phase]) {
      if (f.cycle >= MIN_CYCLE) { // it throws itself down beside you
        [f.sx, f.sy] = clampArena([target.x + (target.x < RING[0] ? 170 : -170), target.y], ARENA - 140);
        go('shadow');
        return;
      }
      const choose = ATTACKS.slice(0, phase >= 1 ? 5 : 4).filter(a => a !== f.last);
      f.attack = f.last = choose[Math.floor(nextRandom(state) * choose.length)];
      f.marks = null;
      go('attack');
    }
    return;
  }
  if (f.state === 'attack') { // timings and shapes from SoulBoss.attackTick and its hazards
    const pick = list => list[phase];
    if (f.attack === 'burst') { // 1, 2 or 3 bursts, each where you stand
      const warn = pick([110, 82, 60]);
      f.marks ??= clampArena([target.x, target.y]);
      if (f.t >= warn && f.t < warn + 32) kill(p => Math.hypot(p.x - f.marks[0], p.y - f.marks[1]) < 78);
      if (f.t >= warn + pick([60, 70, 60])) {
        [f.mx, f.my] = f.marks;
        f.marks = null;
        f.t = 0;
        if (++f.step > phase) go('chase');
      }
    } else if (f.attack === 'spines') { // lines of bone spines shooting out from it, volley after volley
      const volleys = pick([1, 2, 3]), every = pick([95, 95, 80]), warn = pick([80, 64, 52]);
      f.marks ??= [];
      if (f.marks.length < volleys && f.t >= 1 + f.marks.length * every) f.marks.push(Math.round(nextRandom(state) * 628) / 100);
      kill(p => spines(f).some(s => s.k >= 1 && s.k <= 22 && Math.hypot(p.x - s.x, p.y - s.y) < 26));
      if (f.t > (volleys - 1) * every + warn + 110) go('chase');
    } else if (f.attack === 'fire') { // every other square erupts, then the others
      const waves = pick([2, 3, 4]), warn = pick([90, 72, 58]), every = warn + 24;
      const wave = Math.floor((f.t - 1) / every), k = f.t - 1 - wave * every - warn;
      if (wave >= 0 && wave < waves && k >= 1 && k <= 16) kill(p => squares(wave % 2).some(([x, y]) => Math.abs(p.x - x) < CELL / 2 - 6 && Math.abs(p.y - y) < CELL / 2 - 6));
      if (f.t > waves * every + 40) go('chase');
    } else if (f.attack === 'charge') { // from the far side, through you
      const n = pick([1, 2, 3]), warn = pick([80, 62, 48]);
      if (!f.marks) {
        const ang = Math.atan2(target.y - RING[1], target.x - RING[0]) + Math.PI + (nextRandom(state) - 0.5) * 0.8;
        f.mx = Math.round(RING[0] + Math.cos(ang) * (ARENA - 70));
        f.my = Math.round(RING[1] + Math.sin(ang) * (ARENA - 70));
        const a = Math.atan2(target.y - f.my, target.x - f.mx);
        f.marks = [f.mx, f.my, Math.cos(a), Math.sin(a)];
        f.t = 1;
      }
      if (f.t > warn) {
        const [x, y, dx, dy] = f.marks, d = (f.t - warn) * 12;
        f.mx = Math.round(x + dx * d);
        f.my = Math.round(y + dy * d);
        kill(p => Math.hypot(p.x - f.mx, p.y - f.my) < 46);
        if (Math.hypot(f.mx - RING[0], f.my - RING[1]) > ARENA - 60 && f.t - warn > 10) { f.marks = null; f.t = 0; if (++f.step >= n) go('chase'); }
      }
    } else { // a ring of soul fire rolls out, with a gap or a few to stand in
      const waves = pick([1, 1, 2]), pre = pick([110, 120, 140]), speed = phase === 2 ? 2.3 : 1.9;
      f.marks ??= [];
      if (f.marks.length < waves && f.t >= 1 + f.marks.length * 150) f.marks.push([Math.round(f.mx), Math.round(f.my), Math.round(nextRandom(state) * 628) / 100, f.t]);
      for (const [x, y, g0, start] of f.marks) {
        const k = f.t - start;
        if (k < pre) continue;
        const r = (k - pre) * speed + 20;
        if (r > ARENA * 2.1) continue;
        kill(p => {
          const d = Math.hypot(p.x - x, p.y - y);
          return Math.abs(d - r) < 16 && !inGap(Math.atan2(p.y - y, p.x - x), g0, pick([3, 2, 1])) && d < ARENA + 40;
        });
      }
      if (f.t > (waves - 1) * 150 + pre + 260) go('chase');
    }
    return;
  }
  if (f.state === 'shadow') {
    if (f.t >= 70) {
      kill(p => Math.hypot(p.x - f.sx, p.y - f.sy) < 80);
      go('stuck');
      for (const p of inside) say(p, 'THE SWARM FALLS. RUN TO THE BIG SKULL AND PRESS E');
    }
    return;
  }
  if (f.state === 'stuck') {
    if (f.t >= 480) { f.cycle = MIN_CYCLE - 900; f.mx = f.sx; f.my = f.sy; go('chase'); }
    return;
  }
  if (f.state === 'sink') {
    if (f.t >= 60) { f.cycle = 0; f.mx = f.sx; f.my = f.sy; go('chase'); }
    return;
  }
  if (f.state === 'death' && f.t >= 130) {
    ws.slain = true;
    ws.crescent = true;
    gain(state, inside[0], 'sample_soul_crescent');
    ws.fight = null;
    for (const p of inside) tell(p, 'The Soulmaw sinks, and does not rise again. In the sand where it lay: THE SOUL CRESCENT.');
  }
}

const placeName = (x, y) => {
  const c = cityAt(x, y);
  if (c) return { 0: 'GLOAMHOLD', 3: 'SOULREACH', 4: 'TEALMERE' }[c.id];
  return water(x, y) ? 'THE ACID SEA' : amount(BLUE, x, y) > 0.5 ? 'THE BLUESAND SHORE' : 'SOUL SAND VALLEY';
};

/** "  NE 3.2K": which way and how far. */
function where(from, at) {
  if (!from) return '';
  const dx = at[0] - from.x, dy = at[1] - from.y, d = Math.hypot(dx, dy);
  if (d < 400) return '  (HERE)';
  const way = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
  return `  ${way} ${d >= 1000 ? `${(d / 1000).toFixed(1)}K` : Math.round(d)}`;
}

/** On the back of your ray: checked in at the Center and out on the acid. */
const astride = (ws, player) => ws.checkedIn && water(player.x, player.y);

/** The map's travel buttons: straight to a town, or back to the rocket. */
export const PLACES = [['gloamhold', 'GLOAMHOLD'], ['tealmere', 'TEALMERE'], ['soulreach', 'SOULREACH'], ['rocket', 'MY ROCKET']];
function cityTp(ws, player, to) {
  if (ws.fight || ws.tide || player.area !== 'planet') return say(player, 'NOT NOW.');
  const [gloam] = Towns.TOWNS;
  let [x, y] = to === 'tealmere' ? EXCHANGE : to === 'soulreach' ? [ASHWRIGHT[0], ASHWRIGHT[1] + 70] : to === 'rocket' ? [ws.home?.x ?? PAD.x, (ws.home?.y ?? PAD.y) + 60] : [gloam.x + 100, gloam.y];
  for (let r = 24; r < 900 && solid(ws, x, y, null); r += 24) { // never inside a wall
    const free = [[r, 0], [-r, 0], [0, r], [0, -r]].find(([dx, dy]) => !solid(ws, x + dx, y + dy, null));
    if (free) { x += free[0]; y += free[1]; }
  }
  player.x = x;
  player.y = y;
  player.work = null;
  delete player.drift;
  say(player, PLACES.find(p => p[0] === to)?.[1] ?? 'GLOAMHOLD');
}

/** Where Soulreach's quest is laid out (round the Ashwright, in whatever streets are open). */
export const soulPlaces = () => Soul.layout(ASHWRIGHT, (x, y) => inHouse(x, y) || water(x, y));

export const osseon = {
  name: 'Osseon',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ bag: {}, halves: 0, pass: false, checkedIn: false, rod: false, sieve: false, horn: false, orb: false, conch: false, seaBeaten: false, hoards: [], tide: null, drop: null, crescent: false, slain: false, stored: false, casts: 0, taken: {}, fight: null, clock: 0 }),
  solid,

  arrive(state, ws, player) {
    tell(player, 'OSSEON: soul sand under a dim sky, an acid sea round it, and the cities of the Lacunari.',
      'Two things are wanted here: the Tide Orb from the water and the Soul Crescent from the sand. Your notepad says where to go next. Press M for a map.');
  },

  // the ray is ridden the same everywhere, out on the acid and in his fight: any of 8 ways, slow to gather way and to turn
  free: (ws, player) => !!ws.tide || !!(player && astride(ws, player)),
  heavy: (ws, player) => (ws.tide || astride(ws, player) ? 0.045 : 0), // how fast your way through the water answers you
  slide: (ws, player, x, y) => {
    if (!ws.tide) return null;
    const { cx, cy } = ws.tide, d = Math.hypot(x - cx, y - cy);
    if (d <= Tide.ARENA || Math.hypot(player.x - cx, player.y - cy) > Tide.ARENA + 10) return null;
    return [cx + (x - cx) / d * (Tide.ARENA - 0.01), cy + (y - cy) / d * (Tide.ARENA - 0.01)];
  },
  speed: (ws, player) => (astride(ws, player) ? 1.5 : 1.25) * (Tide.inked(ws.tide, player) ? 0.7 : 1),

  walked(state, ws, player) {
    const w = player.work;
    if (w) {
      if (Math.hypot(player.x - w.x, player.y - w.y) > 40) { player.work = null; say(player, w.kind === 'cast' ? 'YOU REEL IN.' : 'YOU STOP SIFTING.'); }
      else if (w.glint > 0) { if (--w.glint === 0) { w.wait = 120 + Math.floor(nextRandom(state) * 240); say(player, 'IT SANK BACK.'); } }
      else if (--w.wait <= 0) { w.glint = 45; say(player, w.kind === 'cast' ? 'THE FLOAT BOBS! PRESS E' : 'A GLINT! PRESS E'); }
    }
    if (state.tick % 20 === 0) {
      const name = placeName(player.x, player.y);
      if (name !== player.place) {
        if (player.place) say(player, name);
        player.place = name;
      }
    }
  },

  tick(state, ws, out) {
    if (!out.length) { ws.fight = null; ws.tide = null; return; }
    ws.clock++;
    ws.at = [Math.round(out[0].x), Math.round(out[0].y)];
    if (ws.clock % 100 === 0) for (const [k, until] of Object.entries(ws.taken)) if (until < ws.clock) delete ws.taken[k];
    for (let n = state.tick % 2; n >= 0; n--) { // (the bosses go half as fast again)
      if (ws.fight) fight(state, ws, out);
      if (ws.tide) Tide.tickTide(state, ws, out);
    }
  },

  target(state, ws, player) {
    if (player.work) return { x: player.work.x + 60, y: player.work.y + 20 };
    return (!ws.fight && !ws.tide && Soul.reach(ws, player, soulPlaces())) || inReach(ws, player);
  },

  command(state, ws, player, c) {
    if (c.type === 'cityTp') { cityTp(ws, player, c.to); return true; }
    if (c.type !== 'choose' || !player.choice) return false;
    const id = player.choice.id;
    player.choice = null;
    if (id === 'exchange') { if (c.k === 0) sellAll(state, ws, player); else buy(ws, player, 'rod'); }
    else if (id === 'ashwright') { if (c.k === 0) sellAll(state, ws, player); else buy(ws, player, ws.sieve ? 'horn' : 'sieve'); }
    return true;
  },

  use(state, ws, player) {
    if (player.work) return pull(state, ws, player);
    const lamp = !ws.fight && !ws.tide && Soul.reach(ws, player, soulPlaces());
    if (lamp) return Soul.use(ws, player, lamp, n => { ws.halves += n * 2; });
    const t = inReach(ws, player);
    if (!t) return;
    if (t.what === 'node') {
      found(state, player, ws, t.node.item);
      ws.taken[t.node.key] = ws.clock + 6000;
      say(player, `+1 ${NAMES[t.node.item]} (${count(ws, t.node.item)})`);
    } else if (t.what === 'chat') {
      tell(player, t.line);
    } else if (t.what === 'keeper') {
      if (ws.pass || ws.checkedIn) return say(player, ws.checkedIn ? 'YOU ARE CHECKED IN.' : 'CHECK IN WITH YOUR PASS AT THE RAY CENTER.');
      const missing = SHORE.filter(k => !count(ws, k));
      if (missing.length) return say(player, `A TIDE PASS COSTS A CORAL, A PEARL AND A LURE BULB. STILL NEEDED: ${missing.map(k => NAMES[k]).join(', ')}`);
      for (const k of SHORE) { add(ws, k, -1); spend(state, k); }
      gain(state, player, 'sample_tide_pass');
      ws.pass = true;
      say(player, 'YOU TRADE THEM FOR A TIDE PASS');
    } else if (t.what === 'desk') {
      if (ws.checkedIn) return say(player, 'YOUR RAY IS READY. WALK ONTO THE ACID AND IT TAKES YOU.');
      if (!ws.pass) return say(player, 'CHECK-IN NEEDS A TIDE PASS. ASK THE PIER KEEPER.');
      ws.pass = false;
      spend(state, 'sample_tide_pass');
      ws.checkedIn = true;
      tell(player, 'THE RAY CENTER: you are checked in, and an acid ray is yours.', 'Walk onto the acid and it carries you. Tealmere is out on the water.');
    } else if (t.what === 'exchange') {
      ask(player, 'exchange', `The Tealmere Exchange. Half a coin for each thing. You carry ${sellable(ws)} and have ${coins(ws)} coins.`, 'SELL EVERYTHING', `BUY A ROD (${ROD_COINS})`);
    } else if (t.what === 'ashwright') {
      ask(player, 'ashwright', `The Ashwright. Half a coin for each thing. You carry ${sellable(ws)} and have ${coins(ws)} coins.`, 'SELL EVERYTHING',
        ws.sieve ? `BUY THE GRAVE HORN (${HORN_COINS})` : `BUY A SIFTER (${SIEVE_COINS})`);
    } else if (t.what === 'ring') {
      if (ws.slain) return say(player, 'THE RING IS QUIET NOW.');
      if (!ws.horn) return tell(player, 'A ring of old bones, half sunk in the sand. Something huge sleeps under it.', 'The Ashwright in Soulreach sells a horn to wake it.');
      startFight(ws, [player]);
    } else if (t.what === 'core') {
      const f = ws.fight;
      f.hits++;
      f.state = f.hits >= SHARDS ? 'death' : 'sink';
      f.t = 0;
      say(player, `A SHARD OF ITS CORE (${f.hits}/${SHARDS})`);
    } else if (t.what === 'forge') {
      ws.stored = true;
      spend(state, 'sample_tide_orb');
      spend(state, 'sample_soul_crescent');
      if (state.primer.cargo.length < 8) state.primer.cargo.push('sample_eclipse_stone');
      tell(player, 'The Tide Orb and the Soul Crescent close round each other: THE ECLIPSE STONE.', 'You stow it in the rocket\'s cargo. Osseon is complete.');
    } else if (t.what === 'hoard') {
      const [halves, pearls, got, note] = HOARDS[t.i];
      (ws.hoards ??= []).push(t.i);
      ws.halves += halves;
      for (let k = 0; k < pearls; k++) found(state, player, ws, 'sample_acid_pearl');
      say(player, got);
      tell(player, note);
    } else if (t.what === 'conch') Tide.summon(ws, player, [player], seaCave());
    else if (t.what === 'tide') Tide.tow(ws, player);
    else if (t.what === 'drop') Tide.takeOrb(state, ws, player);
    else if (t.what === 'cast' || t.what === 'sift') startWait(state, player, t.what);
  },

  objectives(ws, viewer) {
    const from = viewer ?? (ws.at ? { x: ws.at[0], y: ws.at[1] } : null);
    const tide = ws.orb ? 'TIDE ORB: FOUND'
      : ws.drop ? `TIDE ORB: PICK IT UP OFF THE ACID${where(from, ws.drop)}`
      : ws.conch ? `TIDE ORB 5/5: FIND THE SEA CAVE AND SOUND THE CONCH.${humming(from)}`
      : ws.rod ? 'TIDE ORB 4/5: FISH IN TEALMERE FOR THE CONCH'
        : ws.checkedIn ? `TIDE ORB 3/5: BUY A ROD AT THE EXCHANGE (${ROD_COINS} COINS, YOU HAVE ${coins(ws)})${where(from, EXCHANGE)}`
          : ws.pass ? `TIDE ORB 2/5: TAKE THE PASS TO THE RAY CENTER${where(from, DESK)}`
            : `TIDE ORB 1/5: GET A TIDE PASS FROM THE PIER KEEPER (CORAL, PEARL, LURE BULB)${where(from, KEEPER)}`;
    const soul = ws.crescent ? 'SOUL CRESCENT: FOUND'
      : ws.horn ? `SOUL CRESCENT 5/6: SOUND THE HORN IN THE RING OF BONES AND SLAY THE SOULMAW${where(from, RING)}`
        : ws.sieve ? `SOUL CRESCENT 4/6: SIFT THE SAND, SELL, BUY THE GRAVE HORN (${HORN_COINS} COINS, YOU HAVE ${coins(ws)})${where(from, ASHWRIGHT)}`
          : ws.halves >= SIEVE_COINS * 2 ? `SOUL CRESCENT 3/6: BUY A SIFTER AT THE ASHWRIGHT${where(from, ASHWRIGHT)}`
            : sellable(ws) ? `SOUL CRESCENT 2/6: SELL THINGS AT THE ASHWRIGHT FOR ${SIEVE_COINS} COINS${where(from, ASHWRIGHT)}` : 'SOUL CRESCENT 1/6: GATHER THINGS TO SELL';
    const end = ws.stored ? 'OSSEON COMPLETE!' : ws.orb && ws.crescent ? 'ECLIPSE STONE: FORGE IT AND STORE IT (E AT THE ROCKET)' : 'ECLIPSE STONE: NEEDS THE ORB AND THE CRESCENT';
    const main = [[tide, ws.orb], [soul, ws.crescent], [end, ws.stored]], city = Soul.rows(ws, where(from, soulPlaces().warden));
    // in Soulreach, what is left to do there goes at the top
    return from && cityAt(from.x, from.y)?.id === 3 ? [...city.filter(r => !r[1]), ...main, ...city.filter(r => r[1])] : [...main, ...city];
  },

  music(ws, player) {
    if (ws.fight || ws.tide) return 'osseon_boss';
    if (!player) return 'osseon_soulsand';
    const c = cityAt(player.x, player.y);
    if (c) return c.id === 4 ? 'SunlightsCanvas' : ['osseon_gloamhold', 'osseon_eastbone', 'osseon_marrowgate', 'osseon_soulreach'][c.id];
    const { x, y } = player;
    if (water(x, y)) return 'osseon_acidsea';
    if (amount(BLUE, x, y) > 0.5) return 'osseon_shore';
    return amount(SOUL, x, y) > 0.5 ? 'osseon_soulsand' : amount(3, x, y) > 0.5 ? 'osseon_dunes' : 'osseon_plains';
  },
};
