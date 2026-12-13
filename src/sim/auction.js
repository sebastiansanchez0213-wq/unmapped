// THE AUCTION MOON (web only): the whole moon is one narrow, winding market street, packed with shops and with the
// Ouroth, each of whom is five small beings that fit together into one. No boss, no danger: you earn MARKS and buy small
// useful things, which go in your bag and are used from it. No drawing, no input.

import { nextRandom } from './rng.js';
import { ask } from './choice.js';
import { gain } from './bag.js';

export const MW = 5600, MH = 4800;
export const HW = 175; // half the width of the street
export const PAD = { x: 520, y: 4380 };
export const PLAZA = { x: 120, y: 4000, w: 1000, h: 640 }; // room to set the ship down, at the street's mouth
export const START_MARKS = 80;

export const hash = (a, b) => { const h = Math.imul(a * 374761393 + b * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** The small things sold here. `ticks`: how long it lasts. */
export const GOODS = {
  au_noodle: { name: 'STEAM NOODLES', price: 15, ticks: 3600, about: 'A whole minute of running without getting out of breath.' },
  au_syrup: { name: 'HOP SYRUP', price: 25, ticks: 3600, about: 'You walk a third faster for a minute.' },
  au_drops: { name: 'GLINT DROPS', price: 30, ticks: 5400, about: 'Hidden powers on a planet shine for a while, with an arrow to them.' },
  au_seed: { name: 'HOMING SEED', price: 20, about: 'Crack it and you are back beside your ship.' },
  au_fuel: { name: 'FUEL PIP', price: 40, stat: 'fuel', add: 30, about: 'Thirty fuel into the ship.' },
  au_air: { name: 'AIR BLOOM', price: 30, stat: 'oxygen', add: 30, about: 'Thirty oxygen into the ship.' },
  au_putty: { name: 'HULL PUTTY', price: 45, stat: 'hull', add: 25, about: 'Mends twenty-five of the hull.' },
  au_salt: { name: 'SHIELD SALT', price: 35, stat: 'shield', add: 30, about: 'Thirty back on the shield.' },
  au_pickle: { name: 'SPARK PICKLE', price: 30, stat: 'power', add: 30, about: 'Thirty power for the ship.' },
  au_balm: { name: 'CREW BALM', price: 30, stat: 'health', add: 30, about: 'Thirty health back to the crew.' },
  au_bolts: { name: 'TIN OF BOLTS', price: 40, parts: 3, about: 'Three ship parts, for upgrades.' },
};
const IDS = Object.keys(GOODS);

/** The street's middle line: six long rows that wander up and down, joined end to end. */
export const ROWS = [0, 1, 2, 3, 4, 5].map(r => {
  const y = 4300 - r * 760;
  return [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [r % 2 ? 5000 - i * 525 : 800 + i * 525, Math.round(y + (i && i < 8 ? (hash(r, i) - 0.5) * 300 : 0))]);
});

/** Points every 10 along the street: [x, y, the way ahead x, y]. */
export const LINE = (() => {
  const out = [], path = ROWS.flat();
  for (let k = 1; k < path.length; k++) {
    const [ax, ay] = path[k - 1], [bx, by] = path[k], d = Math.hypot(bx - ax, by - ay);
    for (let s = 0; s < d; s += 10) out.push([ax + (bx - ax) * s / d, ay + (by - ay) * s / d, (bx - ax) / d, (by - ay) / d]);
  }
  return out;
})();

const CELL = 8, GW = MW / CELL, GH = MH / CELL;
const OPEN = (() => {
  const g = new Uint8Array(GW * GH);
  const mark = (x, y) => { if (x >= 0 && y >= 0 && x < MW && y < MH) g[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] = 1; };
  for (const [x, y] of LINE) for (let dy = -HW; dy <= HW; dy += CELL) for (let dx = -HW; dx <= HW; dx += CELL) if (dx * dx + dy * dy <= HW * HW) mark(x + dx, y + dy);
  for (let y = PLAZA.y; y < PLAZA.y + PLAZA.h; y += CELL) for (let x = PLAZA.x; x < PLAZA.x + PLAZA.w; x += CELL) mark(x, y);
  return g;
})();
export const open = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && OPEN[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] === 1;

/** How far up (dir -1) or down (1) from (x, y) the street goes. */
const edge = (x, y, dir) => { let k = 0; while (k < 400 && open(x, y + dir * (k + CELL))) k += CELL; return y + dir * k; };

/**
 * Every shop: stands out on the street (`stall`) and fronts built into the buildings either side. `side` -1 is the far
 * side of the street, 1 the near side. (x, y) is where the counter stands; `at` is where you stand to buy.
 */
export const SHOPS = (() => {
  const out = [];
  ROWS.forEach((row, r) => {
    const pts = [...row].sort((a, b) => a[0] - b[0]);
    const yAt = x => {
      for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) return pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * (x - pts[k - 1][0]) / (pts[k][0] - pts[k - 1][0]);
      return pts[pts.length - 1][1];
    };
    const inPlaza = (x, y) => r === 0 && x < PLAZA.x + PLAZA.w + 60 && y > PLAZA.y - 60;
    for (const side of [-1, 1]) { // nothing the same size: each takes its own width (in 3-dot pixels)
      for (let x = 900, n = 0; x <= 4880; n++) { // the fronts, side by side
        const w = 34 + Math.floor(hash(n * 2 + r * 71, side + 40) * 46), h = 58 + Math.floor(hash(n + r * 13, side + 90) * 80), mid = x + w * 1.5;
        x += w * 3;
        const rim = [-w, 0, w].map(d => edge(mid + d, yAt(mid + d), side)), y = side < 0 ? Math.max(...rim) : Math.min(...rim);
        if (Math.abs(y - yAt(mid)) > HW + 70 || inPlaza(mid, y)) continue; // the mouth of a turning
        out.push({ x: mid, y, side, stall: false, w, h });
      }
      for (let x = 960 + (side > 0 ? 90 : 0), n = 0; x <= 4820; n++) { // the stands, with room between for the walls to show
        const w = 30 + Math.floor(hash(n + r * 37, side + 7) * 34), mid = x + w * 1.5, gap = hash(n + r * 5, side + 3);
        x += w * 3 + 10 + Math.floor(gap * gap * 150);
        const y = Math.round(yAt(mid) + side * (HW - (side < 0 ? 66 : 38)));
        if (!inPlaza(mid, y)) out.push({ x: mid, y, side, stall: true, w, h: 46 + Math.floor(hash(n + r * 11, side + 60) * 18) });
      }
    }  });
  out.forEach((s, i) => {
    s.i = i;
    s.good = IDS[Math.floor(hash(i, 3) * IDS.length)];
    s.kind = i % 67 === 5 ? 'jobs' : i % 101 === 7 ? 'buyer' : 'shop';
    const spot = d => ({ x: s.x, y: s.y - s.side * d }), free = p => open(p.x, p.y) && !out.some(q => q.stall && counter(q, p.x, p.y));
    s.at = (s.stall ? [34, 40, 50, 62] : [16, 6, 28, 40, 54, 68, 0]).map(spot).find(free) ?? spot(s.stall ? 30 : 16);
  });
  return out;
})();
function counter(s, x, y) { return Math.abs(x - s.x) < s.w * 1.5 - 4 && Math.abs(y - (s.y - 10)) < 18; }
const STANDS = SHOPS.filter(s => s.stall);

export function solid(ws, x, y) {
  if (!open(x, y)) return true;
  return STANDS.some(s => counter(s, x, y));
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
  const job = ws.jobs[player.id];
  if (job && Math.hypot(player.x - job.x, player.y - job.y) < 70) return { x: job.x, y: job.y, drop: true };
  let best = null, near = 60;
  for (const s of SHOPS) { const d = Math.hypot(player.x - s.at.x, player.y - s.at.y); if (d < near) { near = d; best = s; } }
  return best ? { x: best.at.x, y: best.at.y, shop: best } : null;
}

const sellable = state => state.primer?.bag.find(id => id.startsWith('sample_') && id !== 'sample_tide_orb'); // (that one is a key)

function talk(state, ws, player, s) {
  const purse = `(you have ${money(player)} marks)`;
  if (s.kind === 'jobs') {
    if (ws.jobs[player.id]) return say(player, 'YOU ARE CARRYING ONE ALREADY. FOLLOW THE ARROW.');
    const doors = SHOPS.filter(q => !q.stall && Math.hypot(q.x - s.x, q.y - s.y) > 900);
    const to = doors[Math.floor(nextRandom(state) * doors.length)].at;
    ws.jobs[player.id] = { x: to.x, y: to.y, pay: 25 + Math.round(Math.hypot(to.x - s.x, to.y - s.y) / 50) };
    return say(player, `A PARCEL, TICKING SOFTLY. FOLLOW THE ARROW: ${ws.jobs[player.id].pay} MARKS AT THE DOOR.`);
  }
  if (s.kind === 'buyer') {
    const id = sellable(state);
    if (!id) return say(player, `THE BUYER PEERS IN YOUR BAG: NO SAMPLES. ${purse}`);
    return ask(player, `au_sell_${id}`, `The Buyer offers 35 marks for a sample from your bag. ${purse}`, 'SELL IT', 'KEEP IT');
  }
  const good = GOODS[s.good];
  ask(player, `au_buy_${s.good}`, `${good.name}: ${good.about} ${good.price} marks ${purse}`, 'BUY IT', 'NOT NOW');
}

function choose(state, player, k) {
  const id = player.choice?.id;
  if (!id?.startsWith('au_')) return false;
  delete player.choice;
  if (k !== 0) return true;
  if (id.startsWith('au_sell_')) {
    const i = state.primer?.bag.indexOf(id.slice(8)) ?? -1;
    if (i < 0) return true;
    state.primer.bag.splice(i, 1);
    player.marks = money(player) + 35;
    say(player, `SOLD. 35 MARKS. (${player.marks})`);
    return true;
  }
  const item = id.slice(7), good = GOODS[item];
  if (money(player) < good.price) say(player, `NOT ENOUGH: ${good.price} MARKS. FIND A PARCEL BOARD.`);
  else {
    player.marks -= good.price;
    say(player, `${good.name} IS YOURS. USE IT FROM YOUR BAG.`);
    gain(state, player, item); // into the bag, or at your feet if it is full
  }
  return true;
}

/** USE, in the bag panel. */
export function useGood(state, player, i) {
  const id = state.primer?.bag[i], good = GOODS[id];
  if (!good) return;
  if (id === 'au_seed') {
    const home = state.worlds[state.landed]?.home;
    if (player.area !== 'planet' || !home) return say(player, 'THE SEED ONLY CRACKS OUTSIDE, ON A PLANET.');
    Object.assign(player, { x: home.x, y: home.y });
  } else if (good.ticks) (player.buffs ??= {})[id] = good.ticks;
  else if (good.parts) { if (!state.aboard) return; state.aboard.parts = Math.min(99, state.aboard.parts + good.parts); }
  else state.systems[good.stat] = Math.min(100, state.systems[good.stat] + good.add);
  state.primer.bag.splice(i, 1);
  say(player, `${good.name}: ${good.about}`);
}

/** Runs down what you have eaten. */
export function tickGoods(player) {
  const b = player.buffs;
  if (!b) return;
  for (const id in b) if (--b[id] <= 0) delete b[id];
  if (b.au_noodle) { player.stamina = 1; player.winded = false; }
}

/** The crowd is thick: you are jostled by whoever walks into you. */
function jostle(ws, player) {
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
    say(player, 'THE AUCTION MOON. EVERYONE HERE HAS SOMETHING TO SELL YOU.');
  },
  walked() {},
  tick(state, ws, out) {
    ws.clock++;
    for (const player of out ?? []) if (!player.hover?.on) jostle(ws, player);
  },
  command(state, ws, player, c) { return c.type === 'choose' && choose(state, player, c.k); },
  target: (state, ws, player) => inReach(ws, player),
  use(state, ws, player) {
    const t = inReach(ws, player);
    if (!t) return;
    if (t.drop) {
      const pay = ws.jobs[player.id].pay;
      delete ws.jobs[player.id];
      player.marks = money(player) + pay;
      say(player, `DELIVERED. +${pay} MARKS (${player.marks})`);
    } else talk(state, ws, player, t.shop);
  },
  objectives: () => [['EARN MARKS: FIND A PARCEL BOARD (E)', false, true], ['BUY WHAT YOU LIKE: PRESS E AT A SHOP', false, true]],
};
