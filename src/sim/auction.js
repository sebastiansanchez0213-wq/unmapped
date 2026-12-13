// THE AUCTION MOON (web only): a market city floating above the clouds, in five districts joined by bridges (the
// shopping district in the middle, the park west, the battle district and airport east, the housing district south,
// where you arrive, and the underworks with the city's power core), packed with shops and with the
// Ouroth, each of whom is five small beings that fit together into one. No boss, no danger: you earn MARKS and buy small
// useful things, which go in your bag and are used from it. No drawing, no input.

import { nextRandom } from './rng.js';
import { ask } from './choice.js';
import { gain } from './bag.js';
import { inHall, hallSolid, hallReach, exchange, ENTRANCE } from './exchange.js';
import { findReach, findUse } from './finds.js';
import { mallReach, mallUse, mallTick } from './malls.js';
import { kit, MOVES } from './moves.js';
import { ITEMS } from './items.js';
import { GOODS, DREAMS, ROOMS, PAGES } from './auctionstock.js';
export { GOODS, DREAMS, ROOMS, PAGES };

export const MW = 14400, MH = 12400;
export const HW = 175; // half the width of a street
export const PAD = { x: 5500, y: 11600 };
export const PLAZA = { x: 5000, y: 11150, w: 1200, h: 800 }; // the airship landing in the housing district
export const START_MARKS = 0; // you arrive with nothing: carry parcels, or sell what you have

export const hash = (a, b) => { const h = Math.imul(a * 374761393 + b * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** The five districts, each a deck in the sky. */
export const QUARTERS = ['THE SHOPPING DISTRICT', 'SKY PARK', 'THE BATTLE DISTRICT', 'THE HOUSING DISTRICT', 'THE UNDERWORKS'];
export const DISTRICTS = [{ x: 4800, y: 3900, w: 4800, h: 4200 }, { x: 600, y: 4200, w: 3300, h: 3600 }, { x: 10500, y: 4200, w: 3300, h: 3600 },
  { x: 4800, y: 9000, w: 4800, h: 3000 }, { x: 5400, y: 600, w: 3600, h: 2400 }];
export const BRIDGES = [{ x: 3700, y: 5905, w: 1300, h: 350 }, { x: 9400, y: 5905, w: 1300, h: 350 }, { x: 7000, y: 7720, w: 400, h: 1500 }, { x: 8500, y: 2760, w: 400, h: 1700 }];
const CUT = 220; // the decks' corners are cut off
export function deckAt(x, y) {
  return DISTRICTS.some(d => {
    const a = x - d.x, b = y - d.y;
    return a >= 0 && b >= 0 && a < d.w && b < d.h && Math.min(a, d.w - a) + Math.min(b, d.h - b) >= CUT;
  });
}
export const bridgeAt = (x, y) => BRIDGES.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
const away = (d, x, y) => Math.hypot(Math.max(d.x - x, 0, x - d.x - d.w), Math.max(d.y - y, 0, y - d.y - d.h));
export const quarterAt = (x, y) => DISTRICTS.reduce((best, d, q) => (away(d, x, y) < away(DISTRICTS[best], x, y) ? q : best), 0);
export const quarterMix = (x, y) => [[quarterAt(x, y), 1]]; // the sky keeps them apart

/** The streets: level runs across each deck, the lowest first. [[x0, y], [x1, y]] */
const STREETS = [[7600, 6840, 6080, 5320, 4560], [7600, 6840, 6080, 5320, 4560], [7600, 6840, 6080, 5320, 4560], [11600, 10840, 10080, 9320], [2640, 1880, 1120]];
export const ROWS = STREETS.flatMap((ys, q) => ys.map(y => Object.assign([[DISTRICTS[q].x + 220, y], [DISTRICTS[q].x + DISTRICTS[q].w - 220, y]], { q })));
export const rowY = r => ROWS[r][0][1];
/** Avenues joining the streets of a deck: { x, y0, y1 }. */
export const LANES = DISTRICTS.flatMap((d, q) => STREETS[q].slice(0, -1).flatMap((y, r) => [0.14, 0.5, 0.86].map((f, c) => (
  { x: Math.round(d.x + d.w * f + (hash(q * 9 + r, c + 50) - 0.5) * 500), y0: STREETS[q][r + 1], y1: y }))));
const AVENUE = 110;

/** A square in the middle of each deck, with something tall standing in it: { x, y, w, h, q }. */
export const SQUARES = [{ x: 6300, y: 5450, w: 1800, h: 1200 }, { x: 1350, y: 5450, w: 1800, h: 1200 }, { x: 11250, y: 5450, w: 1800, h: 1200 },
  { x: 6300, y: 10200, w: 1800, h: 800 }, { x: 6400, y: 1250, w: 1600, h: 1200 }].map((s, q) => ({ ...s, q }));
/** The foot of each square's landmark, and which drawing stands there. */
export const LANDMARKS = SQUARES.map(s => ({ x: s.x + s.w / 2, y: Math.round(s.y + s.h / 2 + 40), q: s.q, art: [6, 3, 9, 10, 11][s.q] }));
/** The forecourt of the Great Exchange, and its doors in the middle of the foot of its front. */
const FORECOURT = { x: 6400, y: 4100, w: 1600, h: 640 };
export const EXCHANGE = { x: 7200, y: 4500 };
const inSquare = (x, y, pad = 0) => [...SQUARES, FORECOURT, PLAZA].some(s => x > s.x - pad && x < s.x + s.w + pad && y > s.y - pad && y < s.y + s.h + pad);
export const STREET = Object.keys(GOODS).filter(id => GOODS[id].kind === 'street');

/** Points every 10 along the streets: [x, y, the way ahead x, y]. */
export const LINE = ROWS.flatMap(([[ax, y], [bx]]) => Array.from({ length: Math.floor((bx - ax) / 10) }, (_, i) => [ax + i * 10, y, 1, 0]));

const CELL = 8, GW = MW / CELL, GH = MH / CELL;
const OPEN = (() => {
  const g = new Uint8Array(GW * GH);
  const mark = (x, y) => { if (x >= 0 && y >= 0 && x < MW && y < MH) g[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] = 1; };
  const fill = (q, need) => { for (let y = q.y; y < q.y + q.h; y += CELL) for (let x = q.x; x < q.x + q.w; x += CELL) if (!need || need(x, y)) mark(x, y); };
  for (const [[ax, y], [bx]] of ROWS) fill({ x: ax - 60, y: y - HW, w: bx - ax + 120, h: HW * 2 }, deckAt);
  for (const a of LANES) fill({ x: a.x - AVENUE, y: a.y0, w: AVENUE * 2, h: a.y1 - a.y0 }, deckAt);
  [...SQUARES, FORECOURT, PLAZA, ...BRIDGES].forEach(s => fill(s));
  return g;
})();
export const open = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && OPEN[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] === 1;
/** How far up (dir -1) or down (1) from (x, y) the street goes. */
const edge = (x, y, dir) => { let k = 0; while (k < 400 && open(x, y + dir * (k + CELL))) k += CELL; return y + dir * k; };

/**
 * Every shop: stands out on the street (`stall`) and fronts built into the buildings either side. `side` -1 is the far
 * side of the street, 1 the near side. (x, y) is where the counter stands; `at` is where you stand to buy.
 */
let near;
export const SHOPS = (() => {
  const out = [];
  ROWS.forEach((row, r) => {
    const yAt = () => rowY(r), from = row[0][0], to = row[1][0], q = row.q;
    const inPlaza = (x, y) => inSquare(x, y, 40) || !deckAt(x, y);
    for (const side of [-1, 1]) { // nothing the same size: each takes its own width (in 3-dot pixels)
      const lanes = LANES.filter(a => (side < 0 ? a.y1 === row[0][1] : a.y0 === row[0][1]) && a.x > from - 200 && a.x < to + 200).map(a => a.x);
      const crossing = (x, half) => lanes.some(l => Math.abs(x - l) < half + 140);
      for (let x = from + 60, n = 0; side < 0 && x <= to - 240; n++) { // the fronts, side by side, along the far side only: the near side looks out on the sky
        const w = 34 + Math.floor(hash(n * 2 + r * 71, side + 40) * 46), h = 50 + Math.floor(hash(n + r * 13, side + 90) * 48), mid = x + w * 1.5;
        x += w * 3;
        const rim = [-w, 0, w].map(d => edge(mid + d, yAt(mid + d), side)), y = side < 0 ? Math.max(...rim) : Math.min(...rim);
        if (Math.abs(y - yAt(mid)) > HW + 70 || inPlaza(mid, y) || crossing(mid, w * 1.5)) continue; // the mouth of a turning
        if (q === 1 && hash(n, r * 3 + 1) < 0.65) continue; // the park is mostly green
        out.push({ x: mid, y, side, stall: false, w, h });
      }
      for (let x = from + 100 + (side > 0 ? 90 : 0), n = 0; x <= to - 200; n++) { // the stands, with room between for the walls to show
        const w = 30 + Math.floor(hash(n + r * 37, side + 7) * 34), mid = x + w * 1.5, gap = hash(n + r * 5, side + 3);
        x += w * 3 + 10 + Math.floor(gap * gap * 150) + [30, 520, 420, 300, 600][q]; // thick with stalls in the shopping district, few elsewhere
        const y = Math.round(yAt(mid) + side * (HW - (side < 0 ? 66 : 38)));
        if (!inPlaza(mid, y) && !crossing(mid, 0)) out.push({ x: mid, y, side, stall: true, w, h: 46 + Math.floor(hash(n + r * 11, side + 60) * 18) });
      }
    }
  });
  SQUARES.forEach((q, n) => { // a ring of stands round each great square's landmark
    for (let k = 0; k < 6; k++) {
      const x = q.x + 190 + (k % 3) * (q.w - 460) / 2 + Math.floor(hash(n, k) * 80), y = q.y + (k < 3 ? 130 : q.h - 80);
      out.push({ x, y, side: k < 3 ? -1 : 1, stall: true, w: 34 + Math.floor(hash(k, n + 8) * 24), h: 46 + Math.floor(hash(n, k + 8) * 18) });
    }
  });
  // the stands by where they are, so that nothing has to look through all of them
  const bins = new Map(), key = (i, j) => i * 4096 + j;
  for (const s of out) if (s.stall) { const k = key(Math.floor(s.x / 300), Math.floor(s.y / 300)); (bins.get(k) ?? bins.set(k, []).get(k)).push(s); }
  near = (x, y) => { const i = Math.floor(x / 300), j = Math.floor(y / 300), found = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of bins.get(key(i + a, j + b)) ?? []) found.push(s); return found; };
  out.forEach((s, i) => {
    s.i = i;
    s.good = STREET[Math.floor(hash(i, 3) * STREET.length)];
    s.kind = i % 67 === 5 ? 'jobs' : i % 23 === 7 ? 'buyer' : 'shop';
    const spot = d => ({ x: s.x, y: s.y - s.side * d }), free = p => open(p.x, p.y) && !near(p.x, p.y).some(q => counter(q, p.x, p.y));
    s.at = (s.stall ? [34, 40, 50, 62] : [16, 6, 28, 40, 54, 68, 0]).map(spot).find(free) ?? spot(s.stall ? 30 : 16);
  });
  return out;
})();
function counter(s, x, y) { return Math.abs(x - s.x) < s.w * 1.5 - 4 && Math.abs(y - (s.y - 10)) < 18; }
/** The shops you can walk into: two of each along the far side of the street, their doors kept clear of stands. */
export const DOOR_SHOPS = (() => {
  const fronts = SHOPS.filter(s => !s.stall && s.side < 0 && quarterAt(s.x, s.y) !== 4), out = [];
  for (let n = 0; n < ROOMS.length * 12; n++) {
    const s = fronts[Math.floor((n + 0.25) * fronts.length / (ROOMS.length * 12))];
    Object.assign(s, { kind: 'door', room: n % ROOMS.length, w: 72, h: 120, at: { x: s.x, y: s.y + 20 } });
    out.push(s);
  }
  for (let i = SHOPS.length - 1; i >= 0; i--) { const q = SHOPS[i]; if (q.stall && q.side < 0 && out.some(d => Math.abs(q.x - d.x) < q.w * 1.5 + 80 && Math.abs(q.y - d.y) < 150)) SHOPS.splice(i, 1); }
  return out;
})();

/** Inside a shop: a room of its own, away past the edge of the map. */
export const RW = 1920, RH = 1300, INSIDE = MW + 200;
/** What stands in the way inside: [left, top, wide, tall]. Two half walls make three halls; the rest are shelf units. */
export const PARTS = [[640, 186, 24, 340], [640, 780, 24, 250], [1256, 186, 24, 340], [1256, 780, 24, 250]];
export const UNITS = [[150, 390, 300, 54], [150, 850, 300, 54], [1470, 390, 300, 54], [1470, 850, 300, 54], [740, 660, 160, 54],
  [1020, 660, 160, 54], [740, 900, 160, 54], [1020, 900, 160, 54], [150, 1080, 300, 54], [1470, 1080, 300, 54]];
export const roomAt = k => ({ x: INSIDE + 300 + k * 2400, y: 1000 });
export const roomOf = x => (x > INSIDE ? Math.max(0, Math.min(ROOMS.length - 1, Math.round((x - INSIDE - 300 - RW / 2) / 2400))) : -1);
/** Where the three things stand, and the way out. */
export const stands3 = k => { const o = roomAt(k); return [[340, 650], [960, 440], [1580, 650]].map(([x, y]) => ({ x: o.x + x, y: o.y + y })); };
export const exitOf = k => { const o = roomAt(k); return { x: o.x + RW / 2, y: o.y + RH - 26 }; };

// the two nearest the ship are always a parcel board and a buyer, so nobody is stuck with nothing
SHOPS.filter(s => s.kind !== 'door').sort((a, b) => Math.hypot(a.x - PAD.x, a.y - PAD.y) - Math.hypot(b.x - PAD.x, b.y - PAD.y)).slice(0, 2)
  .forEach((s, i) => { s.kind = i ? 'buyer' : 'jobs'; });


const SHOPS_SET = new Set(SHOPS); // (the stands cleared from in front of doors are not there)
export function solid(ws, x, y, player) {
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
  return !player?.buffs?.au_ghost && near(x, y).some(s => SHOPS_SET.has(s) && counter(s, x, y)); // (Ghost Silk goes through them)
}

/** The crowd: each walks the street for ever, one way or the other. */
export const WALKERS = Math.floor(LINE.length * 10 / 100);
export function walkerAt(i, t) {
  const v = (0.25 + hash(i, 11) * 0.55) * (hash(i, 12) < 0.5 ? -1 : 1), len = LINE.length * 10;
  const s = (((i * 100 + hash(i, 13) * 70 + v * t) % len) + len) % len, [x, y, ux, uy] = LINE[Math.floor(s / 10)];
  const off = (hash(i, 14) - 0.5) * 2 * (HW - 90) + Math.sin(t * 0.012 + i) * 14, on = s % 10;
  return { x: x + ux * on - uy * off, y: y + uy * on + ux * off };
}

const money = p => (p.marks ??= START_MARKS);
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };

function inReach(ws, player) {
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
    const doors = SHOPS.filter(q => !q.stall && Math.abs(Math.hypot(q.x - s.x, q.y - s.y) - 2400) < 1500);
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
  if (player.buffs?.au_ghost || inHall(player.x) || roomOf(player.x) >= 0) return;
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
    say(player, 'THE AUCTION MOON. YOU HAVE NO MARKS. CARRY A PARCEL, OR SELL SOMETHING.');
  },
  walked() {},
  tick(state, ws, out) {
    ws.clock++;
    for (const player of out ?? []) { // (from before the city was rebuilt: nobody is left standing on thin air)
      const k = roomOf(player.x), o = k >= 0 && roomAt(k);
      const lost = inHall(player.x) ? false : o ? player.x < o.x || player.x > o.x + RW || player.y < o.y || player.y > o.y + RH : !open(player.x, player.y);
      if (lost && !player.hover?.on && !player.hop && player.power?.kind !== 'float') Object.assign(player, { x: PAD.x, y: PAD.y });
    }
    mallTick(out ?? []);
    for (const player of out ?? []) if (!player.hover?.on && !player.hop) jostle(ws, player);
  },
  command(state, ws, player, c) {
    if (c.type === 'craftPower') { craft(state, player, c); return true; }
    if (c.type === 'exchange') { exchange(state, player, c, fetches, called); return true; }
    return c.type === 'choose' && choose(state, player, c.k);
  },
  target: (state, ws, player) => (roomOf(player.x) < 0 && (findReach(state, ws, player) || mallReach(player))) || inReach(ws, player),
  use(state, ws, player) {
    if (player.hop) return;
    const found = roomOf(player.x) < 0 && findReach(state, ws, player);
    if (found) return findUse(state, ws, player, found);
    const fun = roomOf(player.x) < 0 && mallReach(player);
    if (fun) return mallUse(state, ws, player, fun);
    const t = inReach(ws, player);
    if (!t) return;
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
    ['72 TREASURES LIE HIDDEN (C: ALBUM), AND CRATES, AND SOMETHING GOLD', false, true],
    ['TRY EVERYTHING FOR STAMPS. BALLOONS IN THE SQUARES CARRY YOU BETWEEN DISTRICTS', false, true]],
};
