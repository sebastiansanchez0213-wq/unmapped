// THE GREAT EXCHANGE (web only): the giant building on the Auction Moon. Inside, a hall ten screens each way, away
// past the edge of the map, with selling desks (they pay in GLINTS, the hall's own money), money changers and bank
// machines that keep your things and your coins. State: player.glints, player.desk (which counter you have open) and
// state.bank = { items, marks, glints }, the crew's one account. Layout and commands only: no drawing, no input.

import { gain, BAG_LIMIT } from './bag.js';

export const HALL = { x: 40000, y: 1000, w: 9600, h: 6400 };
export const inHall = x => x > HALL.x - 600 && x < HALL.x + HALL.w + 600;
export const RATE = 10; // marks to a glint
export const BANK_ROOM = 200;

const at = (x, y) => ({ x: HALL.x + x, y: HALL.y + y });
export const ENTRANCE = at(HALL.w / 2, HALL.h - 150), EXIT = at(HALL.w / 2, HALL.h - 30);
/** The counters: { x, y, kind: 'sell' | 'change' | 'atm', i }. x, y is where the thing stands. */
export const DESKS = [
  ...[900, 2700, 6900, 8700].flatMap(x => [1500, 3200, 4900].map(y => ({ ...at(x, y), kind: 'sell' }))),
  ...[1800, 4800, 7800].map(x => ({ ...at(x, 700), kind: 'sell' })),
  { ...at(4200, 5700), kind: 'change' }, { ...at(5400, 5700), kind: 'change' },
  ...[[4300, 6050], [5300, 6050], [300, 2350], [9300, 2350], [300, 4100], [9300, 4100], [3600, 700], [6000, 700], [3900, 3200], [5700, 3200]].map(([x, y]) => ({ ...at(x, y), kind: 'atm' })),
].map((d, i) => ({ ...d, i }));
/** The pillars, in rows, leaving the middle aisle and the counters clear. */
export const PILLARS = [600, 1800, 3000, 3900, 5700, 6600, 7800, 9000].flatMap(x => [1100, 2350, 4100, 5450].map(y => at(x, y)));
export const CENTRE = at(HALL.w / 2, HALL.h / 2); // the great scale stands here

const size = d => (d.kind === 'atm' ? [42, 34] : [130, 44]); // half width, depth of what stands in the way
export function hallSolid(x, y) {
  if (x < HALL.x + 30 || x > HALL.x + HALL.w - 30 || y < HALL.y + 320 || y > HALL.y + HALL.h - 16) return true;
  if (PILLARS.some(p => Math.abs(x - p.x) < 54 && y > p.y - 48 && y < p.y + 8)) return true;
  if (Math.abs(x - CENTRE.x) < 270 && y > CENTRE.y - 150 && y < CENTRE.y + 10) return true;
  return DESKS.some(d => { const [half, deep] = size(d); return Math.abs(x - d.x) < half && y > d.y - deep && y < d.y + 6; });
}

/** The counter you could use from here, or null. */
export const deskBy = player => DESKS.find(d => Math.abs(player.x - d.x) < (d.kind === 'atm' ? 66 : 140) && player.y > d.y - 20 && player.y < d.y + 90) ?? null;

export function hallReach(player) {
  if (Math.hypot(player.x - EXIT.x, player.y - EXIT.y) < 70) return { ...EXIT, exit: true };
  const d = deskBy(player);
  return d ? { x: d.x, y: d.y + 20, desk: d } : null;
}

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
export const bankOf = state => (state.bank ??= { items: [], marks: 0, glints: 0 });
/** Everything you could sell or put by: what is in the bag, and what is in the ship's hold. */
export const goods = state => [...state.primer?.bag ?? [], ...state.primer?.cargo ?? []];
function take(state, id) {
  for (const list of [state.primer?.bag, state.primer?.cargo]) {
    const i = list?.indexOf(id) ?? -1;
    if (i >= 0) { list.splice(i, 1); return true; }
  }
  return false;
}

/**
 * A button on a counter's panel: { type: 'exchange', op, id }. `price(id)` is what the thing fetches, in glints.
 * You must still be standing at the right counter.
 */
export function exchange(state, player, c, price, called) {
  const d = deskBy(player);
  if (!d || !inHall(player.x)) return;
  const bank = bankOf(state);
  player.glints ??= 0;
  player.marks ??= 0;
  if (d.kind === 'sell' && c.op === 'sell') {
    if (!take(state, c.id)) return;
    const n = price(c.id);
    player.glints += n;
    return say(player, `SOLD ${called(c.id)}: +${n} GLINTS`);
  }
  if (d.kind === 'change') {
    if (c.op === 'cash' && player.glints > 0) { const n = player.glints; player.glints = 0; player.marks += n * RATE; return say(player, `${n} GLINTS MADE ${n * RATE} MARKS`); }
    if (c.op === 'buy' && player.marks >= RATE) { const n = Math.floor(player.marks / RATE); player.marks -= n * RATE; player.glints += n; return say(player, `${n * RATE} MARKS MADE ${n} GLINTS`); }
    return;
  }
  if (d.kind !== 'atm') return;
  if (c.op === 'store') {
    if (bank.items.length >= BANK_ROOM) return say(player, 'THE MACHINE IS FULL');
    if (take(state, c.id)) { bank.items.push(c.id); say(player, `${called(c.id)} IS PUT BY`); }
  } else if (c.op === 'fetch') {
    const i = bank.items.indexOf(c.id);
    if (i < 0) return;
    if ((state.primer?.bag?.length ?? 0) >= BAG_LIMIT) return say(player, 'YOUR BAG IS FULL');
    bank.items.splice(i, 1);
    gain(state, player, c.id);
    say(player, `${called(c.id)} IS BACK IN YOUR BAG`);
  } else if (c.op === 'deposit' && (c.id === 'marks' || c.id === 'glints')) {
    if (player[c.id] > 0) { bank[c.id] += player[c.id]; player[c.id] = 0; say(player, `YOUR ${c.id.toUpperCase()} ARE PUT BY`); }
  } else if (c.op === 'withdraw' && (c.id === 'marks' || c.id === 'glints')) {
    if (bank[c.id] > 0) { player[c.id] += bank[c.id]; bank[c.id] = 0; say(player, `YOU TAKE OUT YOUR ${c.id.toUpperCase()}`); }
  }
}
