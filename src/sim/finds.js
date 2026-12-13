// THINGS TO FIND ON THE AUCTION MOON (web only): 72 treasures hidden about its nine quarters (eight a quarter: five
// common, two rare and one legendary), lucky crates that fill again, and one golden trader who never stands still.
// State: state.finds = { got: [ids], crates: { n: clock it was opened }, gold: times caught }. No drawing, no input.

import { LINE, HW, DOOR_SHOPS, SQUARES, quarterAt, solid, hash, STREET, ITEMS_NAME } from './auction.js';
import { inHall } from './exchange.js';
import { nextRandom } from './rng.js';
import { gain, BAG_LIMIT } from './bag.js';

// [name, shape (client/findart.js)], eight a quarter in the order of QUARTERS; the last three are the rarer ones
export const SETS = [
  [['CHIPPED PRISM', 'gem'], ['SINGING SHARD', 'gem'], ['VIOLET MARBLE', 'orb'], ['GLASS THIMBLE', 'cup'], ['LENS OF A SEER', 'orb'], ['PRISM KEY', 'key'], ['FROZEN ECHO', 'bell'], ['THE HEART CRYSTAL', 'heart']],
  [['SNOW IN A JAR', 'jar'], ['ICE DIE', 'die'], ['FROST WHISTLE', 'key'], ['MITTEN FOR FIVE', 'glove'], ['BLUE ICICLE', 'gem'], ['WINTER BELL', 'bell'], ['SNOW GLOBE CITY', 'orb'], ['THE FIRST SNOWFLAKE', 'star']],
  [['BENT COIN', 'coin'], ['BRASS WEIGHT', 'cup'], ['GILT BUTTON', 'coin'], ['TINY SCALES', 'scale'], ['AUCTION PADDLE', 'fan'], ['GOLDEN TOOTH', 'tooth'], ['SEALED BID', 'letter'], ['THE CROWN NOBODY BOUGHT', 'crown']],
  [['PRESSED FLOWER', 'flower'], ['SEED RATTLE', 'jar'], ['LEAF BOOKMARK', 'leaf'], ['CLAY BEETLE', 'bug'], ['GARDEN BELL', 'bell'], ['GLOWING PIP', 'orb'], ['SAPPHIRE MOTH', 'bug'], ['THE EVERBLOOM', 'flower']],
  [['SPORE BAG', 'jar'], ['FUNGUS FLUTE', 'key'], ['CAP STOOL', 'mushroom'], ['NIGHT SNAIL SHELL', 'shell'], ['DAMP LANTERN', 'lantern'], ['WHISPERING CAP', 'mushroom'], ['MOLE KING MASK', 'mask'], ['THE DREAMING TRUFFLE', 'heart']],
  [['SEA GLASS', 'gem'], ['ROPE KNOT', 'ring'], ['SPIRAL SHELL', 'shell'], ['TIN FISH', 'fish'], ['BRASS COMPASS', 'orb'], ['SHIP IN A BOTTLE', 'jar'], ['PEARL THE SIZE OF AN EYE', 'orb'], ['THE CAPTAIN\'S SPYGLASS', 'key']],
  [['FIRST TICKET', 'letter'], ['LANDING TAG', 'letter'], ['OLD PARCEL STRING', 'ring'], ['CRACKED VISOR', 'mask'], ['LUCKY BOLT', 'key'], ['PILOT\'S BADGE', 'star'], ['MODEL ROCKET', 'rocket'], ['THE MOON\'S OWN DEED', 'letter']],
  [['PAPER LANTERN', 'lantern'], ['RED TASSEL', 'fan'], ['FESTIVAL DRUM', 'cup'], ['PAINTED FAN', 'fan'], ['FIRE BEAD', 'orb'], ['FOX MASK', 'mask'], ['WISH SLIP', 'letter'], ['THE LANTERN THAT NEVER BURNS OUT', 'lantern']],
  [['RUSTY COG', 'cog'], ['SPRING', 'ring'], ['OIL CAN', 'jar'], ['DEAD BATTERY', 'cup'], ['ROBOT THUMB', 'glove'], ['CLOCKWORK MOUSE', 'bug'], ['WORKING RADIO', 'die'], ['THE LAST ENGINE', 'cog']],
];
export const TOTAL = SETS.length * 8;
/** What each row of eight is called, and which district it lies in. */
export const SET_NAMES = ['CRYSTALS', 'FROSTWORK', 'THE GOLD ONES', 'GARDEN THINGS', 'MUSHROOM THINGS', 'SEASIDE THINGS', 'TRAVELLERS\' THINGS', 'FESTIVAL THINGS', 'MACHINE PARTS'];
export const SET_AT = [0, 2, 0, 1, 1, 2, 3, 3, 4];
export const rarityOf = k => (k === 7 ? 2 : k >= 5 ? 1 : 0);
export const RARITY = ['COMMON', 'RARE', 'LEGENDARY'];
export const PRIZE = [3, 8, 25], SET_PRIZE = 40, ALL_PRIZE = 500, GOLD_PRIZE = 30;
export const REFILL = 60 * 60 * 4; // a crate fills again after four minutes

let laid = null;
/** Where everything lies: the same every visit. */
export function layout() {
  if (laid) return laid;
  const open = (x, y) => !solid({}, x, y) && !solid({}, x - 24, y) && !solid({}, x + 24, y) && !DOOR_SHOPS.some(d => Math.hypot(d.at.x - x, d.at.y - y) < 130); // (never in a doorway)
  /** Beside the street at point n of the line, over by one wall if there is room. */
  const beside = (n, side) => {
    const [x, y, ux, uy] = LINE[((n % LINE.length) + LINE.length) % LINE.length];
    for (let off = HW - 40; off >= 0; off -= 20) {
      for (const s of [side, -side]) { const px = Math.round(x - uy * off * s), py = Math.round(y + ux * off * s); if (open(px, py)) return { x: px, y: py }; }
    }
    return { x: Math.round(x), y: Math.round(y) };
  };
  const treasures = [];
  const byQuarter = [0, 1, 2, 3, 4].map(() => []);
  LINE.forEach(([x, y], n) => byQuarter[quarterAt(x, y)].push(n));
  SETS.forEach((set, q) => set.forEach(([name, shape], k) => {
    const d = SET_AT[q], shares = SET_AT.filter(v => v === d).length, turn = SET_AT.slice(0, q).filter(v => v === d).length;
    let at;
    if (k === 7) { // the legendary one lies off in a corner of its district's square
      const s = SQUARES[d];
      for (let t = 0; t < 60 && !at; t++) {
        const x = Math.round((turn + t) % 2 ? s.x + s.w - 90 - t * 6 : s.x + 90 + t * 6), y = Math.round(s.y + s.h * (turn > 1 ? 0.8 : 0.25 + 0.5 * hash(q, t + 9)));
        if (open(x, y)) at = { x, y };
      }
    }
    const list = byQuarter[d], n = list[Math.floor((k * shares + turn + 0.15 + 0.7 * hash(q * 31 + 5, k + 3)) / (8 * shares) * list.length)];
    treasures.push({ id: q * 8 + k, q, k, name, shape, ...(at ?? beside(n, hash(q, k + 40) < 0.5 ? 1 : -1)) });
  }));
  const crates = [];
  for (let n = 60, i = 0; n < LINE.length; n += 190, i++) crates.push({ i, ...beside(n + Math.floor(hash(i, 77) * 60), hash(i, 78) < 0.5 ? 1 : -1) });
  return (laid = { treasures, crates });
}

export const book = state => (state.finds ??= { got: [], crates: {}, gold: 0 });
export const has = (state, id) => !!state.finds?.got.includes(id);
export const crateReady = (state, ws, i) => !(ws.clock - (state.finds?.crates[i] ?? -REFILL) < REFILL);

/** Where the golden trader is now: forever on the move along the street, somewhere new each time it is caught. */
export function golden(state, ws) {
  const n = state.finds?.gold ?? 0, len = LINE.length, start = Math.floor(hash(n + 3, 191) * len), way = hash(n, 192) < 0.5 ? -1 : 1;
  const s = (((start + way * ws.clock * 0.22) % len) + len) % len, i = Math.floor(s), [x, y, ux, uy] = LINE[i], off = Math.sin(ws.clock * 0.02 + n) * (HW - 100), on = (s - i) * 10;
  return { x: x + ux * on - uy * off, y: y + uy * on + ux * off, away: uy * way < -0.5 };
}

const near = (player, p, r) => Math.hypot(player.x - p.x, player.y - p.y) < r;
/** What here could be picked up, opened or stopped. */
export function findReach(state, ws, player) {
  if (inHall(player.x)) return null;
  const g = golden(state, ws);
  if (near(player, g, 100)) return { x: g.x, y: g.y, gold: true };
  const { treasures, crates } = layout();
  const c = treasures.find(c => near(player, c, 64) && !has(state, c.id));
  if (c) return { x: c.x, y: c.y, treasure: c };
  const box = crates.find(b => near(player, b, 70) && crateReady(state, ws, b.i));
  return box ? { x: box.x, y: box.y, crate: box } : null;
}

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const win = (player, n) => { player.glints = (player.glints ?? 0) + n; };
const compass = (dx, dy) => [Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '', Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'WEST' : 'EAST') : ''].filter(Boolean).join('-');

/** E on one of them. */
export function findUse(state, ws, player, t) {
  const b = book(state);
  if (t.gold) {
    b.gold++;
    win(player, GOLD_PRIZE);
    return say(player, `YOU CAUGHT THE GOLDEN TRADER! +${GOLD_PRIZE} GLINTS. OFF IT GOES AGAIN.`);
  }
  if (t.treasure) {
    const c = t.treasure, r = rarityOf(c.k);
    if (has(state, c.id)) return;
    b.got.push(c.id);
    let prize = PRIZE[r], more = '';
    if (SETS[c.q].every((_, k) => has(state, c.q * 8 + k))) { prize += SET_PRIZE; more = `  THE WHOLE SET: +${SET_PRIZE}!`; }
    if (b.got.length === TOTAL) { prize += ALL_PRIZE; more = `  EVERY TREASURE ON THE MOON: +${ALL_PRIZE}!`; }
    win(player, prize);
    return say(player, `${RARITY[r]}: ${c.name}! +${PRIZE[r]} GLINTS.${more}`);
  }
  // a lucky crate
  b.crates[t.crate.i] = ws.clock;
  const roll = nextRandom(state);
  if (roll < 0.02) { win(player, 40); return say(player, 'JACKPOT!!! THE CRATE IS FULL OF GLINTS: +40'); }
  if (roll < 0.12) {
    const left = layout().treasures.filter(c => !has(state, c.id)).sort((p, q) => Math.hypot(p.x - player.x, p.y - player.y) - Math.hypot(q.x - player.x, q.y - player.y))[0];
    if (left) return say(player, `A SCRAP OF MAP: "${left.name}", ${Math.max(1, Math.round(Math.hypot(left.x - player.x, left.y - player.y) / 960))} SCREENS ${compass(left.x - player.x, left.y - player.y)}`);
  }
  if (roll < 0.3 && (state.primer?.bag.length ?? BAG_LIMIT) < BAG_LIMIT) {
    const id = STREET[Math.floor(nextRandom(state) * STREET.length)];
    gain(state, player, id);
    return say(player, `IN THE CRATE: ${ITEMS_NAME(id)}`);
  }
  if (roll < 0.5) { const n = 2 + Math.floor(nextRandom(state) * 6); win(player, n); return say(player, `THE CRATE HOLDS ${n} GLINTS`); }
  const n = 10 + Math.floor(nextRandom(state) * 51);
  player.marks = (player.marks ?? 0) + n;
  return say(player, `THE CRATE HOLDS ${n} MARKS`);
}
