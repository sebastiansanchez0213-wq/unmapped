// THE AUCTION MOON (web only): one man-made city floating above the clouds, cut through by crooked alleys, home to a
// people made of cloud. A sewer runs under it, and under that the engine layer. No boss, no danger: you earn MARKS and buy small
// useful things, which go in your bag and are used from it. No drawing, no input.

import { nextRandom } from './rng.js';
import { ask } from './choice.js';
import { gain } from './bag.js';
import { inHall, hallSolid, hallReach, exchange, ENTRANCE } from './exchange.js';
import { mallReach, mallUse, mallTick } from './malls.js';
import { kit, MOVES } from './moves.js';
import { ITEMS } from './items.js';
import { GOODS, DREAMS, ROOMS, PAGES } from './auctionstock.js';
export { GOODS, DREAMS, ROOMS, PAGES };
import { MW, MH, PAD, PLAZA, hash, quarterAt, QUARTERS, SQUARES, LANDMARKS, FORECOURT, EXCHANGE, open, nearestOpen, FRONTS, RUNS, underOf,
  SEWER, ENGINE, sewerOpen, engineOpen, HATCHES, SEWER_LADDER, SEWER_HATCH, ENGINE_LADDER, ENGINE_DESK } from './city.js';
export { MW, MH, PAD, PLAZA, hash, quarterAt, QUARTERS, SQUARES, LANDMARKS, EXCHANGE, open, FRONTS, RUNS, underOf };

export const START_MARKS = 0; // you arrive with nothing: carry parcels, or sell what you have

export const STREET = Object.keys(GOODS).filter(id => GOODS[id].kind === 'street');

/**
 * Every shop. Stands are out in the squares (`stall`), where (x, y) is the counter and `at` is where you stand to buy;
 * the others are doors in the walls of the alleys that you walk into.
 */
export const DOOR_SHOPS = [];
export const SHOPS = (() => {
  const out = [];
  SQUARES.forEach((q, n) => { // a ring of stands round each square's landmark
    for (let k = 0; k < 6; k++) {
      const x = q.x + 230 + (k % 3) * (q.w - 520) / 2 + Math.floor(hash(n, k) * 80), y = q.y + (k < 3 ? 190 : q.h - 90);
      out.push({ x, y, side: -1, stall: true, w: 34 + Math.floor(hash(k, n + 8) * 24), h: 46 + Math.floor(hash(n, k + 8) * 18) });
    }
  });
  for (const [k, x] of [PLAZA.x + 190, PLAZA.x + PLAZA.w - 190].entries()) out.push({ x, y: PLAZA.y + 200, side: -1, stall: true, w: 40, h: 52 + k * 6 });
  const doors = ROOMS.length * 6, step = Math.max(1, Math.floor(FRONTS.length / doors));
  for (let n = 0; n < doors && n * step < FRONTS.length; n++) {
    const f = FRONTS[n * step], s = { x: f.x, y: f.y, side: -1, stall: false, kind: 'door', room: n % ROOMS.length, w: 40, h: 90, at: { x: f.x, y: f.y + 26 } };
    out.push(s); DOOR_SHOPS.push(s);
  }
  out.forEach((s, i) => {
    s.i = i;
    s.good = STREET[Math.floor(hash(i, 3) * STREET.length)];
    if (!s.stall) return;
    s.kind = i % 13 === 5 ? 'jobs' : i % 11 === 7 ? 'buyer' : 'shop';
    s.at = { x: s.x, y: s.y + 34 };
  });
  // the two nearest the ship are always a parcel board and a buyer, so nobody is stuck with nothing
  out.filter(s => s.stall).sort((a, b) => Math.hypot(a.x - PAD.x, a.y - PAD.y) - Math.hypot(b.x - PAD.x, b.y - PAD.y)).slice(0, 2)
    .forEach((s, i) => { s.kind = i ? 'buyer' : 'jobs'; });
  return out;
})();
function counter(s, x, y) { return Math.abs(x - s.x) < s.w * 1.5 - 4 && Math.abs(y - (s.y - 10)) < 18; }
/** Inside a shop: a room of its own, away past the edge of the map. */
export const RW = 1920, RH = 1300, INSIDE = MW + 200;
/** What stands in the way inside: [left, top, wide, tall]. Two half walls make three halls; the rest are shelf units. */
export const PARTS = [[640, 186, 24, 340], [640, 780, 24, 250], [1256, 186, 24, 340], [1256, 780, 24, 250]];
export const UNITS = [[150, 390, 300, 54], [150, 850, 300, 54], [1470, 390, 300, 54], [1470, 850, 300, 54], [740, 660, 160, 54],
  [1020, 660, 160, 54], [740, 900, 160, 54], [1020, 900, 160, 54], [150, 1080, 300, 54], [1470, 1080, 300, 54]];
export const roomAt = k => ({ x: INSIDE + 300 + k * 2400, y: 1000 });
export const roomOf = x => (x > INSIDE && x < INSIDE + ROOMS.length * 2400 + 600 ? Math.max(0, Math.min(ROOMS.length - 1, Math.round((x - INSIDE - 300 - RW / 2) / 2400))) : -1);
/** Where the three things stand, and the way out. */
export const stands3 = k => { const o = roomAt(k); return [[340, 650], [960, 440], [1580, 650]].map(([x, y]) => ({ x: o.x + x, y: o.y + y })); };
export const exitOf = k => { const o = roomAt(k); return { x: o.x + RW / 2, y: o.y + RH - 26 }; };

export function solid(ws, x, y, player) {
  const under = underOf(x, y);
  if (under) return under === 1 ? !sewerOpen(x, y) : !engineOpen(x, y);
  if (inHall(x)) return hallSolid(x, y);
  if (Math.abs(x - EXCHANGE.x) < 520 && y > EXCHANGE.y - 200 && y < EXCHANGE.y) return true;
  const k = roomOf(x);
  if (k >= 0) {
    const o = roomAt(k);
    if (x < o.x + 24 || x > o.x + RW - 24 || y < o.y + 196 || y > o.y + RH - 12) return true;
    if ([...PARTS, ...UNITS].some(([bx, by, bw, bh]) => x > o.x + bx - 12 && x < o.x + bx + bw + 12 && y > o.y + by && y < o.y + by + bh + 6)) return true;
    return stands3(k).some(p => Math.abs(x - p.x) < 38 && Math.abs(y - (p.y - 8)) < 16);
  }
  if (!open(x, y)) return true;
  if (LANDMARKS.some(l => Math.abs(x - l.x) < 130 && y > l.y - 70 && y < l.y + 8)) return true;
  return !player?.buffs?.au_ghost && SHOPS.some(s => s.stall && counter(s, x, y)); // (Ghost Silk goes through them)
}

/** The crowd, thin now: each goes up and down one alley for ever. */
export const WALKERS = 80;
export function walkerAt(i, t) {
  const run = RUNS[Math.floor(hash(i, 10) * RUNS.length)], n = run.length - 1, v = 0.02 + hash(i, 11) * 0.045;
  const s = ((hash(i, 13) * 2 * n + v * t) % (2 * n)), [x, y, ux, uy] = run[Math.floor(s > n ? 2 * n - s : s)];
  const off = (hash(i, 14) - 0.5) * run.half;
  return { x: x - uy * off, y: y + ux * off + Math.sin(t * 0.012 + i) * 10 };
}
const money = p => (p.marks ??= START_MARKS);
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };

function underReach(player) {
  const near = (p, r) => Math.hypot(player.x - p.x, player.y - p.y) < r, under = underOf(player.x, player.y);
  if (under === 1) return near(SEWER_LADDER, 90) ? { ...SEWER_LADDER, climb: 'up' } : near(SEWER_HATCH, 110) ? { ...SEWER_HATCH, climb: 'engine' } : null;
  if (under === 2) return near(ENGINE_LADDER, 90) ? { ...ENGINE_LADDER, climb: 'sewer' } : near(ENGINE_DESK, 110) ? { ...ENGINE_DESK, core: true } : null;
  const h = HATCHES.find(h => near(h, 70));
  return h ? { x: h.x, y: h.y, climb: 'down' } : null;
}
function climb(state, player, t) {
  delete player.trail;
  const go = p => Object.assign(player, { x: p.x, y: p.y });
  if (t.core) return say(player, 'CITY POWER: 100%. FOUR ENGINES AND ONE CORE HOLD EVERYTHING ABOVE YOU IN THE SKY.');
  if (t.climb === 'down') { player.hatch = { x: player.x, y: player.y }; go({ x: SEWER_LADDER.x, y: SEWER_LADDER.y + 40 }); return say(player, 'THE SEWER. IT GOES FURTHER THAN IT SHOULD.'); }
  if (t.climb === 'up') { go(player.hatch ?? HATCHES[0]); return say(player, 'BACK UP INTO THE AIR.'); }
  if (t.climb === 'sewer') { go({ x: SEWER_HATCH.x, y: SEWER_HATCH.y + 60 }); return say(player, 'UP INTO THE SEWER.'); }
  go({ x: ENGINE_LADDER.x, y: ENGINE_LADDER.y - 60 });
  if (!player.sawEngine) { player.sawEngine = true; player.glints = (player.glints ?? 0) + 60; return say(player, 'THE ENGINE LAYER. THE WHOLE CITY RESTS ON THIS. (+60 GLINTS FOR FINDING IT)'); }
  say(player, 'THE ENGINE LAYER.');
}
function inReach(ws, player) {
  if (underOf(player.x, player.y) || (!inHall(player.x) && roomOf(player.x) < 0 && HATCHES.some(h => Math.hypot(player.x - h.x, player.y - h.y) < 70))) return underReach(player);
  if (inHall(player.x)) return hallReach(player);
  if (Math.hypot(player.x - EXCHANGE.x, (player.y - EXCHANGE.y - 20) * 1.5) < 110) return { x: EXCHANGE.x, y: EXCHANGE.y + 20, hall: true };
  const k = roomOf(player.x), near = (p, r) => Math.hypot(player.x - p.x, player.y - p.y) < r;
  if (k >= 0) {
    if (near(exitOf(k), 46)) return { ...exitOf(k), exit: true };
    const i = stands3(k).findIndex((p, n) => ROOMS[k][2][n] && near({ x: p.x, y: p.y + 24 }, 62));
    return i < 0 ? null : { x: stands3(k)[i].x, y: stands3(k)[i].y + 24, show: ROOMS[k][2][i] };
  }
  const job = ws.jobs[player.id];
  if (job && near(job, 70)) return { x: job.x, y: job.y, drop: true };
  let best = null, close = 60;
  for (const s of SHOPS) { const d = Math.hypot(player.x - s.at.x, player.y - s.at.y); if (d < close) { close = d; best = s; } }
  return best ? { x: best.at.x, y: best.at.y, shop: best } : null;
}

/** E at one of the stands inside. */
function look(state, player, id) {
  if (DREAMS[id]) return say(player, `${DREAMS[id][0]}: ${DREAMS[id][1]}`);
  const good = GOODS[id];
  if (id === 'au_book' && player.book) { player.bindery = state.tick; return; } // yours: open it
  ask(player, `au_buy_${id}`, `${good.name}: ${good.about} ${good.price} marks (you have ${money(player)} marks)`, 'BUY IT', 'NOT NOW');
}
/** What the Buyer will take off you, then what you can have back (for twice as much). Anything at all. */
const TREASURE = new Set(['black_crown', 'epoch_key', 'root_key', 'null_heart', 'chronoheart', 'pause_core', 'lost_crown', 'chess_map', 'sample_tide_orb', 'sample_tide_pass']);
const BASIC = new Set(['slash', 'dash']);
const worth = id => (GOODS[id] ? Math.floor(GOODS[id].price / 2) : TREASURE.has(id) ? 300 : id.startsWith('sample_') ? 35 : 25);
const called = id => ITEMS[id]?.[0].toUpperCase() ?? id.replaceAll('_', ' ').toUpperCase();
export const ITEMS_NAME = called;
/** What the Great Exchange pays, in glints: half as much again as a street buyer, in its own money. */
export const fetches = id => Math.max(1, Math.round(worth(id) * 1.5 / 10));
function offers(state, player) {
  const out = [...new Set(state.primer?.bag)].map(id => ({ kind: 'item', id, name: called(id), price: worth(id) }));
  for (const id of kit(player).slots) if (!BASIC.has(id) && MOVES[id]) out.push({ kind: 'power', id, name: `YOUR POWER, ${MOVES[id][0]}`, price: id === 'custom' ? 2000 : 500 });
  if (player.book) out.push({ kind: 'book', id: 'au_book', name: 'THE UNWRITTEN BOOK', price: 2500 });
  if (state.aboard?.parts > 0) out.push({ kind: 'part', id: 'part', name: 'ONE SHIP PART', price: 12 });
  (player.pawned ?? []).forEach((w, at) => out.push({ ...w, back: true, at, price: w.price * 2 }));
  return out;
}
function offer(state, player, n) {
  const list = offers(state, player), o = list[n];
  if (!o) return say(player, n ? 'THE BUYER BOWS. NOTHING ELSE.' : 'THE BUYER TURNS OUT YOUR POCKETS: NOTHING TO SELL.');
  const text = o.back ? `BUY BACK ${o.name} for ${o.price} marks? (you have ${money(player)} marks)`
    : `The Buyer offers ${o.price} marks for ${o.name}.${o.kind === 'power' ? ' You will not have it any more.' : ''} (you have ${money(player)} marks)`;
  ask(player, `au_sell_${n}`, text, o.back ? 'BUY BACK' : 'SELL IT', n + 1 < list.length ? 'NEXT' : 'DONE');
}
function deal(state, player, n) {
  const o = offers(state, player)[n], k = kit(player), bag = state.primer?.bag;
  if (!o) return;
  if (o.back) {
    if (money(player) < o.price) return say(player, `NOT ENOUGH: ${o.price} MARKS.`);
    if (o.kind === 'power') {
      const slot = [1, 0].find(i => BASIC.has(k.slots[i]));
      if (slot === undefined) return say(player, 'BOTH YOUR HANDS ARE FULL. SELL ONE FIRST.');
      k.slots[slot] = o.id; k.cool[slot] = 0;
    } else if (o.kind === 'book') player.book = true;
    else if (o.kind === 'part') state.aboard.parts++;
    else gain(state, player, o.id);
    player.marks -= o.price;
    player.pawned.splice(o.at, 1);
    return say(player, `${o.name} IS YOURS AGAIN.`);
  }
  if (o.kind === 'item') {
    const i = bag.indexOf(o.id);
    if (i < 0) return;
    bag.splice(i, 1);
  } else if (o.kind === 'power') {
    const i = k.slots.indexOf(o.id), other = k.slots[1 - i];
    k.slots[i] = i ? (other === 'dash' ? 'slash' : 'dash') : (other === 'slash' ? 'dash' : 'slash');
  } else if (o.kind === 'book') player.book = false;
  else state.aboard.parts--;
  player.marks = money(player) + o.price;
  (player.pawned ??= []).push({ kind: o.kind, id: o.id, name: o.name, price: o.price });
  if (player.pawned.length > 24) player.pawned.shift();
  say(player, `SOLD. ${o.price} MARKS. (${player.marks})`);
}
function talk(state, ws, player, s) {
  const purse = `(you have ${money(player)} marks)`;
  if (s.kind === 'jobs') {
    if (ws.jobs[player.id]) return say(player, 'YOU ARE CARRYING ONE ALREADY. FOLLOW THE ARROW.');
    const near = DOOR_SHOPS.filter(q => Math.abs(Math.hypot(q.x - s.x, q.y - s.y) - 2400) < 1500), doors = near.length ? near : DOOR_SHOPS;
    const to = doors[Math.floor(nextRandom(state) * doors.length)].at;
    ws.jobs[player.id] = { x: to.x, y: to.y, pay: 25 + Math.round(Math.hypot(to.x - s.x, to.y - s.y) / 50) };
    return say(player, `A PARCEL, TICKING SOFTLY. FOLLOW THE ARROW: ${ws.jobs[player.id].pay} MARKS AT THE DOOR.`);
  }
  if (s.kind === 'buyer') return offer(state, player, 0);
  const good = GOODS[s.good];
  ask(player, `au_buy_${s.good}`, `${good.name}: ${good.about} ${good.price} marks ${purse}`, 'BUY IT', 'NOT NOW');
}

function choose(state, player, k) {
  const id = player.choice?.id;
  if (!id?.startsWith('au_')) return false;
  delete player.choice;
  if (id.startsWith('au_sell_')) {
    const n = +id.slice(8);
    if (k === 0) deal(state, player, n); else offer(state, player, n + 1);
    return true;
  }
  if (k !== 0) return true;
  const item = id.slice(7), good = GOODS[item];
  if (good.kind === 'book') {
    if (money(player) < good.price) say(player, `NOT ENOUGH: ${good.price} MARKS. IT HAS WAITED LONGER THAN YOU.`);
    else { player.marks -= good.price; player.book = true; player.bindery = state.tick; say(player, 'THE UNWRITTEN BOOK IS YOURS. WRITE.'); }
    return true;
  }
  if (money(player) < good.price) say(player, `NOT ENOUGH: ${good.price} MARKS. CARRY A PARCEL, OR SELL SOMETHING.`);
  else {
    player.marks -= good.price;
    say(player, `${good.name} IS YOURS. USE IT FROM YOUR BAG.`);
    gain(state, player, item); // into the bag, or at your feet if it is full
  }
  return true;
}

const SLOT_OF = { ride: 'ride', wear: 'hat', toy: 'toy' };
/** USE, in the bag panel. Rides, things to wear and toys stay yours: using one again puts it away. */
export function useGood(state, player, i) {
  const id = state.primer?.bag[i], good = GOODS[id];
  if (!good) return;
  if (SLOT_OF[good.kind]) {
    const gear = (player.gear ??= {}), at = SLOT_OF[good.kind], off = gear[at] === id;
    if (off) delete gear[at]; else gear[at] = id;
    return say(player, `${good.name}: ${off ? 'PUT AWAY' : 'ON'}`);
  }
  const ws = state.worlds[state.landed], outside = player.area === 'planet';
  if (id === 'au_seed') {
    if (!outside || !ws?.home) return say(player, 'THE SEED ONLY CRACKS OUTSIDE, ON A PLANET.');
    Object.assign(player, { x: ws.home.x, y: ws.home.y });
  } else if (id === 'au_plum') {
    const was = player.trail?.on === state.landed && player.trail.at[0];
    if (!outside || !was) return say(player, 'THERE IS NO YESTERDAY HERE YET.');
    Object.assign(player, { x: was[0], y: was[1] });
  } else if (id === 'au_trade') {
    if (!outside || state.landed !== 'Auction' || roomOf(player.x) >= 0) return say(player, 'THERE IS NOBODY OUT HERE TO TRADE WITH.');
    for (let n = 0; n < WALKERS; n++) {
      const w = walkerAt(n, ws.clock), d = Math.hypot(w.x - player.x, w.y - player.y);
      if (d > 350 && d < 900 && !solid(ws, w.x, w.y)) { Object.assign(player, { x: w.x, y: w.y }); break; }
    }
  } else if (good.ticks) (player.buffs ??= {})[id] = good.ticks;
  else if (good.parts) { if (!state.aboard) return; state.aboard.parts = Math.min(99, state.aboard.parts + good.parts); }
  else state.systems[good.stat] = Math.min(100, state.systems[good.stat] + good.add);
  state.primer.bag.splice(i, 1);
  say(player, `${good.name}: ${good.about}`);
}

/** How much faster your ride and your syrup make you. */
export const paceOf = player => (GOODS[player.gear?.ride]?.speed ?? 1) * (player.buffs?.au_syrup ? 1.33 : 1);

/** Runs down what you have eaten, keeps five seconds of where you have been, and puts away what has left your bag. */
export function tickGoods(state, player) {
  for (const at in player.gear) if (!state.primer?.bag.includes(player.gear[at])) delete player.gear[at];
  if (player.area === 'planet' && state.tick % 6 === 0) {
    if (player.trail?.on !== state.landed) player.trail = { on: state.landed, at: [] };
    player.trail.at.push([Math.round(player.x), Math.round(player.y)]);
    if (player.trail.at.length > 50) player.trail.at.shift();
  }
  const b = player.buffs;
  if (!b) return;
  for (const id in b) if (--b[id] <= 0) delete b[id];
  if (b.au_noodle) { player.stamina = 1; player.winded = false; }
}

/** Write a power into the book: the samples named on its pages are its ink, and it goes into a slot. */
function craft(state, player, c) {
  if (!player.book || !state.primer) return;
  const page = (name, k) => PAGES[name].find(p => p[0] === k);
  const chosen = ['shape', 'effect', 'size', 'colour'].map(name => page(name, c[name]));
  if (chosen.some(p => !p)) return;
  const ink = chosen.flatMap(p => p[2]), bag = [...state.primer.bag];
  for (const id of ink) {
    const i = bag.indexOf(id);
    if (i < 0) return say(player, `THE BOOK NEEDS ${GOODS[id].name} FOR INK.`);
    bag.splice(i, 1);
  }
  state.primer.bag.splice(0, state.primer.bag.length, ...bag);
  const k = kit(player), slot = c.slot ? 1 : 0;
  k.custom = { shape: c.shape, effect: c.effect, size: c.size, colour: c.colour };
  if (k.slots[1 - slot] === 'custom') k.slots[1 - slot] = slot ? 'slash' : 'dash';
  k.slots[slot] = 'custom';
  k.cool[slot] = 0;
  say(player, 'IT IS WRITTEN. YOUR OWN POWER IS IN YOUR HANDS.');
}
/** The crowd is thick: you are jostled by whoever walks into you. */
function jostle(ws, player) {
  if (player.buffs?.au_ghost || underOf(player.x, player.y) || inHall(player.x) || roomOf(player.x) >= 0) return;
  for (let i = 0; i < WALKERS; i++) {
    const w = walkerAt(i, ws.clock), dx = player.x - w.x, dy = player.y - w.y;
    if (Math.abs(dx) > 30 || Math.abs(dy) > 22) continue;
    const d = Math.hypot(dx, dy) || 1, x = player.x + dx / d * 1.7, y = player.y + dy / d * 1.7;
    if (!solid(ws, x, y)) { player.x = x; player.y = y; }
  }
}

export const auction = {
  name: 'Auction',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ jobs: {}, clock: 0 }),
  music: () => 'tune_town',
  solid,
  arrive(state, ws, player) {
    money(player);
    say(player, 'THE CLOUD CITY. YOU HAVE NO MARKS. CARRY A PARCEL, OR SELL SOMETHING.');
  },
  walked() {},
  tick(state, ws, out) {
    ws.clock++;
    for (const player of out ?? []) { // whoever is over a roof (their flying ran out, or the city has been rebuilt) is set down in the nearest street
      if (player.hover?.on || player.hop || player.power?.kind === 'float' || inHall(player.x)) continue;
      const k = roomOf(player.x), under = underOf(player.x, player.y), o = k >= 0 && roomAt(k);
      if (o) { if (player.x < o.x || player.x > o.x + RW || player.y < o.y || player.y > o.y + RH) Object.assign(player, { x: PAD.x, y: PAD.y }); }
      else if (under === 1) { if (!sewerOpen(player.x, player.y)) Object.assign(player, { x: SEWER_LADDER.x, y: SEWER_LADDER.y + 40 }); }
      else if (under === 2) { if (!engineOpen(player.x, player.y)) Object.assign(player, { x: ENGINE_LADDER.x, y: ENGINE_LADDER.y - 60 }); }
      else if (!open(player.x, player.y)) Object.assign(player, nearestOpen(player.x, player.y));
    }
    mallTick(out ?? []);
    for (const player of out ?? []) if (!player.hover?.on && !player.hop) jostle(ws, player);
  },
  command(state, ws, player, c) {
    if (c.type === 'craftPower') { craft(state, player, c); return true; }
    if (c.type === 'exchange') { exchange(state, player, c, fetches, called); return true; }
    return c.type === 'choose' && choose(state, player, c.k);
  },
  target: (state, ws, player) => (roomOf(player.x) < 0 && !underOf(player.x, player.y) && mallReach(player)) || inReach(ws, player),
  use(state, ws, player) {
    if (player.hop) return;
    const fun = roomOf(player.x) < 0 && !underOf(player.x, player.y) && mallReach(player);
    if (fun) return mallUse(state, ws, player, fun);
    const t = inReach(ws, player);
    if (!t) return;
    if (t.climb || t.core) return climb(state, player, t);
    if (t.drop) {
      const pay = ws.jobs[player.id].pay;
      delete ws.jobs[player.id];
      player.marks = money(player) + pay;
      say(player, `DELIVERED. +${pay} MARKS (${player.marks})`);
    } else if (t.hall) {
      player.back = { x: player.x, y: player.y };
      delete player.trail;
      Object.assign(player, { x: ENTRANCE.x, y: ENTRANCE.y });
      say(player, 'THE GREAT EXCHANGE. SELL FOR GLINTS, AND PUT THINGS BY AT THE BANK.');
    } else if (t.desk) player.desk = { n: (player.desk?.n ?? 0) + 1, kind: t.desk.kind };
    else if (t.show) look(state, player, t.show);
    else if (t.exit) { Object.assign(player, player.back ?? PAD); delete player.back; delete player.trail; }
    else if (t.shop.kind === 'door') {
      player.back = { x: player.x, y: player.y };
      delete player.trail; // (yesterday does not reach through doors)
      Object.assign(player, { x: exitOf(t.shop.room).x, y: exitOf(t.shop.room).y - 40 });
      say(player, ROOMS[t.shop.room][0]);
    } else talk(state, ws, player, t.shop);
  },
  objectives: () => [['EARN MARKS: CARRY PARCELS, OR SELL TO A BUYER', false, true], ['BUY WHAT YOU LIKE: PRESS E AT A SHOP', false, true], ['THE GREAT EXCHANGE: NORTH-EAST OF THE SHIP', false, true],
    ['HATCHES IN THE ALLEYS LEAD DOWN. SOMETHING HOLDS THIS CITY UP', false, true],
    ['BALLOONS IN THE SQUARES CARRY YOU BETWEEN DISTRICTS', false, true]],
};
