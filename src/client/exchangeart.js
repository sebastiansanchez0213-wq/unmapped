// How the Great Exchange looks (sim/exchange.js): the giant front of it on the Auction Moon, the hall inside, and the
// panels at its counters. All square pixels, three dots to one; no circles.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { hash, EXCHANGE, ITEMS_NAME, fetches } from '../sim/auction.js';
import { HALL, DESKS, PILLARS, CENTRE, EXIT, RATE, goods, bankOf, deskBy } from '../sim/exchange.js';
import { landmark } from './auctionquarters.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const P = 3;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const painter = ctx => (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * P, Math.round(y) * P, Math.round(w) * P, Math.round(h) * P); };
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P); };
const edged = (ctx, x, y, w, h, col) => { box(ctx, x - 3, y - 3, w + 6, h + 6, '#0a0820'); box(ctx, x, y, w, h, col); };
const middle = (g, text, x, y, s, col) => g.text(text, Math.round(x - textWidth(text, s) / 2), Math.round(y), s, col);
const GOLD = '#e8c060', GOLDL = '#fff0b0', GOLDD = '#9c7020', INK = '#0a0820';

const made = new Map();
const kept = (key, w, h, draw) => {
  if (!made.has(key)) { const c = canvas(w * P, h * P); draw(painter(c.getContext('2d'))); made.set(key, c); }
  return made.get(key);
};

/** A fluted column, `tall` dots, its foot at the bottom of the picture. */
function column(R, x, y, tall, wide) {
  R(x - 2, y, wide + 4, 4, INK); R(x - 1, y + 1, wide + 2, 2, GOLD);
  R(x - 1, y + 4, wide + 2, tall - 10, INK); R(x, y + 4, wide, tall - 10, '#e8e0f4');
  for (let k = 2; k < wide - 1; k += 4) R(x + k, y + 5, 2, tall - 12, '#b0a4cc');
  R(x, y + 4, 2, tall - 10, '#ffffff'); R(x + wide - 3, y + 4, 3, tall - 10, '#8878a8');
  R(x - 3, y + tall - 6, wide + 6, 6, INK); R(x - 2, y + tall - 5, wide + 4, 2, GOLD); R(x - 2, y + tall - 3, wide + 4, 2, '#8878a8');
}

/** The front of the building, 360 by 232 dots. */
const front = () => kept('front', 360, 232, R => {
  const stone = (x, y, w, h, a, b) => { R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, a); for (let j = 8; j < h; j += 9) R(x, y + j, w, 1, b); for (let j = 0, r = 0; j < h; j += 9, r++) for (let i = (r % 2) * 10 + 8; i < w; i += 20) R(x + i, y + j, 1, 8, b); };
  // the stepped crown and its great coin
  for (let k = 0; k < 7; k++) { const w = 60 + k * 26, y = 6 + k * 8; R(180 - w / 2 - 1, y - 1, w + 2, 10, INK); R(180 - w / 2, y, w, 8, k % 2 ? '#3a3478' : '#4c449c'); R(180 - w / 2, y, w, 2, GOLD); }
  for (const [w, y, h] of [[20, 0, 4], [30, 4, 4], [36, 8, 16], [30, 24, 4], [20, 28, 4]]) { R(180 - w / 2 - 1, y, w + 2, h, INK); R(180 - w / 2, y, w, h, GOLD); R(180 - w / 2, y, 3, h, GOLDL); }
  R(174, 9, 12, 14, GOLDD); R(177, 12, 6, 8, GOLDL);
  // wings either side, lower than the middle
  for (const x of [2, 292]) { stone(x, 88, 66, 136, '#5850a8', '#443c88'); R(x, 84, 66, 5, GOLD); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const wx = x + 8 + i * 20, wy = 98 + j * 30; R(wx - 1, wy - 1, 12, 20, INK); R(wx, wy, 10, 18, (i + j) % 4 ? '#ffd670' : '#80e0e8'); R(wx + 4, wy, 2, 18, INK); R(wx, wy + 8, 10, 2, INK); } }
  stone(68, 62, 224, 162, '#6a62bc', '#544ca0');
  // the name over the doors, on a gold bar
  R(66, 62, 228, 24, INK); R(68, 63, 224, 22, GOLD); R(68, 63, 224, 3, GOLDL); R(68, 82, 224, 3, GOLDD);
  for (let x = 72; x < 290; x += 12) R(x, 88, 6, 4, GOLD);
  // the doors, tall and lit
  R(146, 118, 68, 106, INK); R(150, 122, 60, 102, '#ffcc68'); R(156, 130, 48, 94, '#ffe8a8'); R(166, 144, 28, 80, '#fff8dc');
  R(178, 122, 4, 102, '#c88c30'); R(146, 114, 68, 6, GOLD); R(154, 108, 52, 6, GOLD); R(164, 102, 32, 6, GOLD);
  for (const x of [74, 100, 126, 222, 248, 274]) column(R, x, 94, 130, 12);
  // banners between the columns
  for (const x of [88, 236, 262, 114]) { R(x, 100, 10, 56, INK); R(x + 1, 101, 8, 52, '#2c7c9c'); R(x + 3, 112, 4, 4, GOLD); R(x + 3, 122, 4, 12, GOLD); R(x + 1, 153, 3, 6, '#2c7c9c'); R(x + 6, 153, 3, 6, '#2c7c9c'); }
  // lanterns by the doors, and the steps
  for (const x of [138, 217]) { R(x, 150, 6, 74, INK); R(x + 2, 150, 2, 74, GOLD); R(x - 3, 138, 12, 14, INK); R(x - 2, 139, 10, 12, '#ffd670'); R(x, 141, 6, 6, '#fff8dc'); }
  for (let k = 0; k < 3; k++) { R(58 - k * 14, 222 + k * 3, 244 + k * 28, 3, k % 2 ? '#8880b0' : '#b8b0d8'); }
});

/** The great front, standing on the moon (for standingAuction). */
export function exchangeOutside(g, cx, cy) {
  const x = EXCHANGE.x - cx, y = EXCHANGE.y - cy;
  if (x < -640 || x > W + 640 || y < -80 || y > H + 720) return [];
  return [{ id: 'au exchange', y: EXCHANGE.y, draw: () => {
    const img = front();
    g.ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height + 9));
    g.label('THE GREAT EXCHANGE', x, y - img.height + 9 + 63 * P + 18, 3, '#2a1c50');
    g.label('THE GREAT EXCHANGE: E AT THE DOORS', x, y + 16, 2, '#ffe890');
  } }];
}

// ---- inside ----
const SIZE = 480, squares = new Map();
/** One square of the floor: pale tiles in dark veins, a red carpet up the middle and across, and the back wall. */
function square(ax, ay) {
  const key = `${ax} ${ay}`;
  if (squares.has(key)) return squares.get(key);
  const c = canvas(SIZE, SIZE), ctx = c.getContext('2d'), D = 12;
  for (let j = 0; j < SIZE / D; j++) for (let i = 0; i < SIZE / D; i++) {
    const X = ax * SIZE + i * D, Y = ay * SIZE + j * D, r = hash(X, Y);
    const tile = (Math.floor(X / 96) + Math.floor(Y / 96)) % 2;
    let col = tile ? '#2c2858' : '#342e66';
    if (X % 96 === 0 || Y % 96 === 0) col = '#1c1840';
    else if (r > 0.97) col = '#4a4484';
    const aisle = Math.abs(X + 6 - HALL.w / 2), across = Math.abs(Y + 6 - HALL.h / 2);
    if (aisle < 252 || across < 204) {
      const edge = aisle < 252 ? aisle : across;
      const rim = aisle < 252 ? 252 : 204;
      col = edge > rim - 24 ? GOLD : edge > rim - 36 ? '#5c1838' : r > 0.9 ? '#96345c' : '#80284c';
      if (edge < 24 && (Math.floor((X + Y) / 48) % 3 === 0)) col = '#c8a050';
    }
    if (Y < 300) { // the back wall, with its tall windows
      col = '#4c449c';
      if (Y > 276) col = GOLD;
      else if (Y < 24) col = GOLDD;
      else if (X % 480 > 156 && X % 480 < 336 && Y > 60 && Y < 252) col = (X % 480 < 180 || X % 480 > 312 || Y < 84 || Y % 72 < 12) ? '#201c4c' : r > 0.985 ? '#ffffff' : Y < 156 ? '#1c3c80' : '#2c5ca0';
      else if (X % 480 < 36) col = '#e8e0f4';
    }
    ctx.fillStyle = col; ctx.fillRect(i * D, j * D, D, D);
  }
  squares.set(key, c);
  if (squares.size > 40) squares.delete(squares.keys().next().value);
  return c;
}
export function paintHall(g, cx, cy) {
  const ox = HALL.x - cx, oy = HALL.y - cy;
  g.color(10, 8, 28); g.fill(0, 0, W, H);
  g.ctx.imageSmoothingEnabled = false;
  for (let ay = Math.max(0, Math.floor(-oy / SIZE)); ay * SIZE < Math.min(HALL.h, H - oy); ay++) {
    for (let ax = Math.max(0, Math.floor(-ox / SIZE)); ax * SIZE < Math.min(HALL.w, W - ox); ax++) g.ctx.drawImage(square(ax, ay), ox + ax * SIZE, oy + ay * SIZE);
  }
}

const pillar = () => kept('pillar', 44, 130, R => { R(2, 122, 40, 8, '#00000055'); column(R, 12, 2, 124, 20); });
const counter = kind => kept(`desk ${kind}`, 100, 40, R => {
  const front = kind === 'change' ? '#2c7c9c' : '#80284c';
  R(2, 34, 96, 6, '#00000055'); R(5, 6, 90, 30, INK); R(6, 7, 88, 6, GOLD); R(6, 7, 88, 2, GOLDL); R(8, 14, 84, 20, front);
  for (let x = 12; x < 88; x += 14) { R(x, 18, 8, 12, '#00000040'); R(x + 2, 21, 4, 6, GOLD); }
  if (kind === 'sell') { R(70, 1, 14, 6, INK); R(71, 2, 12, 2, '#b8b0d8'); R(76, 0, 2, 3, GOLD); R(14, 2, 4, 5, '#80e0e8'); R(20, 3, 6, 4, '#f07888'); R(28, 1, 4, 6, '#90e070'); }
  else for (const [x, n] of [[14, 4], [24, 2], [72, 5], [82, 3]]) for (let k = 0; k < n; k++) { R(x, 5 - k * 2, 8, 2, GOLDD); R(x + 1, 5 - k * 2, 6, 1, GOLDL); }
});
const atm = () => kept('atm', 30, 52, R => {
  R(1, 46, 28, 6, '#00000055'); R(3, 2, 24, 46, INK); R(4, 3, 22, 44, '#8c98d8'); R(4, 3, 3, 44, '#c8d0f8'); R(22, 3, 4, 44, '#5c68a8');
  R(6, 5, 18, 6, GOLD); R(13, 6, 4, 4, GOLDD);
  R(6, 13, 18, 14, INK); R(7, 14, 16, 12, '#104838'); for (let k = 0; k < 3; k++) R(9, 16 + k * 3, 8 + k * 2, 1, '#70ffb0');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) R(8 + i * 4, 30 + j * 3, 3, 2, '#e8e4f8');
  R(8, 40, 14, 3, INK); R(9, 41, 12, 1, '#f0b860');
});

/** Everything standing in the hall. `whole` draws one of the Ouroth. */
export function standingHall(g, cx, cy, clock, whole) {
  const ctx = g.ctx, out = [], seen = (x, y, w, h) => x > cx - w && x < cx + W + w && y > cy - 40 && y < cy + H + h;
  const thing = (id, p, img, y = p.y) => out.push({ id, y, draw: () => ctx.drawImage(img, Math.round(p.x - cx - img.width / 2), Math.round(y - cy - img.height + 6)) });
  PILLARS.forEach((p, i) => { if (seen(p.x, p.y, 80, 420)) thing(`ex pillar ${i}`, p, pillar()); });
  for (const d of DESKS) {
    if (!seen(d.x, d.y, 200, 260)) continue;
    if (d.kind === 'atm') thing(`ex atm ${d.i}`, d, atm());
    else {
      out.push({ id: `ex keeper ${d.i}`, y: d.y - 40, draw: () => whole(ctx, d.x - cx, d.y - cy - 46, d.i * 3 + 1, clock, false, d.i % 9) });
      thing(`ex desk ${d.i}`, d, counter(d.kind));
    }
    out.push({ id: `ex sign ${d.i}`, y: d.y + 1, draw: () => g.label(d.kind === 'sell' ? 'WE BUY' : d.kind === 'atm' ? 'BANK' : 'CHANGE', d.x - cx, d.y - cy + 16, d.kind === 'atm' ? 1 : 2, '#ffe890') });
  }
  if (seen(CENTRE.x, CENTRE.y, 300, 620)) out.push({ id: 'ex scale', y: CENTRE.y, draw: () => {
    const img = landmark(2, Math.floor(clock / 12) % 3);
    ctx.drawImage(img, Math.round(CENTRE.x - cx - img.width * P / 2), Math.round(CENTRE.y - cy - img.height * P + 12), img.width * P, img.height * P); // (the same dot as all else)
  } });
  // the crowd: one to a patch of floor, ambling about it
  const G = 560;
  for (let j = Math.max(1, Math.floor((cy - HALL.y) / G) - 1); j * G < Math.min(HALL.h - 700, cy - HALL.y + H + 200); j++) {
    for (let i = Math.max(0, Math.floor((cx - HALL.x) / G) - 1); i * G < Math.min(HALL.w - 300, cx - HALL.x + W + 200); i++) {
      const k = i * 31 + j, x = HALL.x + i * G + 130 + hash(i, j) * 260 + Math.sin(clock * 0.006 + k) * 110, y = HALL.y + j * G + 120 + hash(j, i) * 240 + Math.sin(clock * 0.004 + k * 2) * 80;
      out.push({ id: `ex walker ${k}`, y, draw: () => whole(ctx, x - cx, y - cy, k, clock, Math.cos(clock * 0.004 + k * 2) < -0.6, k % 9) });
    }
  }
  out.push({ id: 'ex exit', y: EXIT.y + 10, draw: () => { edged(ctx, EXIT.x - cx - 60, EXIT.y - cy - 12, 120, 30, '#2a1e54'); box(ctx, EXIT.x - cx - 48, EXIT.y - cy - 6, 96, 3, GOLD); middle(g, 'WAY OUT', EXIT.x - cx, EXIT.y - cy, 2, rgb(255, 255, 255)); } });
  return out;
}

/** The hall's name, your money, a little plan of it, and what E would do. */
export function shadeHall(g, player) {
  const ctx = g.ctx, coins = `${player.marks ?? 0} MARKS   ${player.glints ?? 0} GLINTS`, w = textWidth(coins, 2);
  edged(ctx, W / 2 - w / 2 - 12, 14, w + 24, 27, '#242c68'); middle(g, coins, W / 2, 20, 2, rgb(255, 214, 80));
  middle(g, 'THE GREAT EXCHANGE', W / 2, 50, 3, rgb(255, 232, 150));
  const K = 1 / 60, mw = HALL.w * K, mh = HALL.h * K, mx = W - mw - 16, my = 96;
  edged(ctx, mx, my, mw, mh, '#181440');
  const dot = (p, col, s) => box(ctx, mx + (p.x - HALL.x) * K - s / 2, my + (p.y - HALL.y) * K - s / 2, s, s, col);
  for (const d of DESKS) dot(d, d.kind === 'sell' ? '#f07888' : d.kind === 'atm' ? '#70ffb0' : '#80c8ff', 6);
  dot(EXIT, '#ffffff', 9); dot(player, '#ffe040', 9);
  g.text('RED: WE BUY', mx, my + mh + 8, 1, rgb(240, 120, 136)); g.text('GREEN: BANK', mx, my + mh + 20, 1, rgb(112, 255, 176)); g.text('BLUE: CHANGE', mx, my + mh + 32, 1, rgb(128, 200, 255));
  const d = deskBy(player);
  if (d && !panel.open) middle(g, d.kind === 'sell' ? 'E: SELL YOUR THINGS' : d.kind === 'atm' ? 'E: USE THE BANK' : 'E: CHANGE MONEY', W / 2, H - 44, 3, rgb(255, 236, 170));
}

// ---- the panels at the counters ----
const panel = { open: false, seen: undefined, first: true, at: null, kind: null, page: [0, 0], buttons: [], state: null, player: null };
export const hallOpen = () => panel.open;
export function hallInput({ input, player, commands }) {
  if (panel.first) { panel.first = false; panel.seen = player.desk?.n; }
  if (player.desk && player.desk.n !== panel.seen) { panel.seen = player.desk.n; Object.assign(panel, { open: true, kind: player.desk.kind, at: [player.x, player.y], page: [0, 0], buttons: [] }); sfx('open', 70); }
  panel.player = player;
  if (!panel.open) return;
  if (input.pressed.has('escape') || Math.hypot(player.x - panel.at[0], player.y - panel.at[1]) > 30) { panel.open = false; return; }
  for (const c of input.clicks) {
    const b = panel.buttons.find(q => c.x >= q.x && c.x < q.x + q.w && c.y >= q.y && c.y < q.y + q.h);
    if (!b) continue;
    if (b.close) panel.open = false;
    else if (b.turn !== undefined) panel.page[b.turn] += 1;
    else commands.push({ type: 'exchange', ...b.command });
    sfx(b.command ? 'glint' : 'select', 60);
  }
}

const BX = 130, BY = 78, BW = 700, BH = 484;
export function hallHud(g, state) {
  const player = panel.player;
  if (!panel.open || !player) return;
  const ctx = g.ctx, buttons = [];
  const button = (x, y, w, h, text, more, col = '#4a3c98', s = 1) => { edged(ctx, x, y, w, h, col); middle(g, text, x + w / 2, y + h / 2 - 4 * s, s, rgb(255, 255, 255)); buttons.push({ x, y, w, h, ...more }); };
  edged(ctx, BX, BY, BW, BH, '#241a54'); box(ctx, BX + 9, BY + 9, BW - 18, BH - 18, '#32286c'); box(ctx, BX + 15, BY + 42, BW - 30, 3, GOLD);
  middle(g, panel.kind === 'sell' ? 'WE BUY ANYTHING' : panel.kind === 'atm' ? 'THE BANK MACHINE' : 'THE MONEY CHANGER', BX + BW / 2, BY + 18, 2, rgb(255, 226, 140));
  button(BX + BW - 46, BY + 11, 30, 26, 'X', { close: true }, '#80284c', 2);
  /** A list of things, eight to a page, each a button. */
  const list = (n, x, y, w, ids, title, label, op) => {
    g.text(title, x, y, 1, rgb(170, 185, 240));
    const counts = new Map();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    const all = [...counts], pages = Math.max(1, Math.ceil(all.length / 8)), page = panel.page[n] % pages;
    if (!all.length) g.text('NOTHING', x, y + 22, 2, rgb(130, 130, 180));
    all.slice(page * 8, page * 8 + 8).forEach(([id, count], i) => button(x, y + 16 + i * 32, w, 27, `${ITEMS_NAME(id)}${count > 1 ? ` X${count}` : ''}${label(id)}`, { command: { op, id } }));
    if (pages > 1) button(x, y + 276, w, 24, `MORE (${page + 1}/${pages})`, { turn: n }, '#38427c');
  };
  if (panel.kind === 'sell') {
    list(0, BX + 40, BY + 60, BW - 80, goods(state), 'CLICK A THING TO SELL ONE (FROM YOUR BAG AND THE SHIP\'S HOLD)', id => `   +${fetches(id)} GLINTS`, 'sell');
    middle(g, `YOU HAVE ${player.glints ?? 0} GLINTS`, BX + BW / 2, BY + BH - 56, 2, rgb(255, 214, 80));
  } else if (panel.kind === 'atm') {
    const bank = bankOf(state);
    list(0, BX + 24, BY + 58, 312, goods(state), 'YOU CARRY: CLICK TO PUT BY', () => '', 'store');
    list(1, BX + 364, BY + 58, 312, bank.items, 'PUT BY: CLICK TO TAKE BACK', () => '', 'fetch');
    ['marks', 'glints'].forEach((coin, i) => {
      const y = BY + 394 + i * 40;
      button(BX + 24, y, 200, 30, `PUT IN ${player[coin] ?? 0} ${coin.toUpperCase()}`, { command: { op: 'deposit', id: coin } });
      middle(g, `${bank[coin]} ${coin.toUpperCase()} SAVED`, BX + BW / 2, y + 11, 1, rgb(255, 214, 80));
      button(BX + BW - 224, y, 200, 30, `TAKE OUT ${coin.toUpperCase()}`, { command: { op: 'withdraw', id: coin } });
    });
  } else {
    middle(g, `ONE GLINT IS ${RATE} MARKS`, BX + BW / 2, BY + 90, 2, rgb(170, 185, 240));
    middle(g, `YOU HAVE ${player.marks ?? 0} MARKS AND ${player.glints ?? 0} GLINTS`, BX + BW / 2, BY + 140, 2, rgb(255, 214, 80));
    button(BX + 150, BY + 200, 400, 50, 'CHANGE ALL GLINTS TO MARKS', { command: { op: 'cash' } }, '#2c7c9c', 2);
    button(BX + 150, BY + 280, 400, 50, 'CHANGE MARKS TO GLINTS', { command: { op: 'buy' } }, '#2c7c9c', 2);
  }
  panel.buttons = buttons;
}
