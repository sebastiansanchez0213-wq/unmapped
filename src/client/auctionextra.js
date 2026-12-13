// The Auction Moon's insides: the shops you can walk into, the Unwritten Book's pages, and what the things you buy look
// like on you (on any planet). Drawing and this player's own clicks only.

import { onStilts, stiltLift, STRIDE } from '../sim/petpower.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { ROOMS, GOODS, DREAMS, PAGES, RW, RH, PARTS, UNITS, roomAt, roomOf, stands3, exitOf, hash } from '../sim/auction.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { iconCanvas } from './auctionicons.js';
import { headTop } from './outfitart.js';
import { sfx } from './audio.js';

const P = 3;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P); };
const edged = (ctx, x, y, w, h, col) => { box(ctx, x - 3, y - 3, w + 6, h + 6, '#0a0820'); box(ctx, x, y, w, h, col); };
const middle = (g, text, x, y, s, col) => g.text(text, Math.round(x - textWidth(text, s) / 2), Math.round(y), s, col);

// ---- the rooms ----
const painted = new Map();
/** A plank of jars, `wide` across. */
function shelf(ctx, side, sy, wide, k) {
  box(ctx, side, sy, wide, 6, '#5a6cc0'); box(ctx, side, sy + 6, wide, 6, '#0a0820');
  for (let x = side + 6, n = 0; x < side + wide - 18; x += 24 + Math.floor(hash(n + sy, k + side) * 9), n++) {
    const tall = 18 + Math.floor(hash(x, sy + k) * 4) * 6, col = ['#50c8e0', '#8878f0', '#60d0a0', '#e07880', '#f0c860', '#b060e0'][Math.floor(hash(sy, x) * 6)];
    edged(ctx, x, sy - tall, 18, tall, col); box(ctx, x + 3, sy - tall + 3, 3, tall - 9, '#ffffff88'); box(ctx, x + 3, sy - tall - 6, 12, 6, '#3c4a94'); box(ctx, x + 3, sy - 12, 12, 6, '#f4f0fa');
  }
}
const pieces = new Map();
/** A shelf unit or a half wall, as a picture that stands on the floor (so you can walk behind it). */
function piece(k, i, wide, deep, wall) {
  const key = `${k} ${i} ${wall}`;
  if (pieces.has(key)) return pieces.get(key);
  const tall = wall ? deep + 90 : 108, c = Object.assign(document.createElement('canvas'), { width: wide + 6, height: tall + 6 }), ctx = c.getContext('2d');
  edged(ctx, 3, 3, wide, tall, wall ? '#24306a' : '#2c3870');
  box(ctx, 3, 3, wide, 9, '#6a7cd0');
  if (wall) for (let y = 30; y < tall - 12; y += 24) box(ctx, 3, y, wide, 3, '#0a0820');
  else for (const sy of [48, 96]) shelf(ctx, 9, sy, wide - 12, k + i);
  pieces.set(key, c);
  return c;
}
/** Walls, floor, rugs, shelves of jars, lamps and the counter: drawn once. */
function room(k) {
  if (painted.has(k)) return painted.get(k);
  const c = Object.assign(document.createElement('canvas'), { width: RW, height: RH }), ctx = c.getContext('2d'), accent = ROOMS[k][1];
  const wall = ['#1c2a5c', '#241e60', '#1a3058', '#1e2450', '#2a1e54', '#18284e', '#22204c'][k];
  box(ctx, 0, 0, RW, RH, '#0a0820');
  box(ctx, 9, 9, RW - 18, 174, wall);
  for (let x = 9; x < RW - 12; x += 48) box(ctx, x, 9, 3, 174, '#00000030');
  box(ctx, 9, 174, RW - 18, 12, '#3c4a94'); box(ctx, 9, 186, RW - 18, 3, '#0a0820');
  for (let y = 189, r = 0; y < RH - 9; y += 24, r++) { // floorboards
    box(ctx, 9, y, RW - 18, 21, r % 2 ? '#26305e' : '#2a366a'); box(ctx, 9, y + 21, RW - 18, 3, '#161c40');
    for (let x = 9 + (r % 2) * 60 + 40; x < RW - 20; x += 120) box(ctx, x, y, 3, 21, '#161c40');
  }
  for (const [rx, ry, rw, rh] of [[180, 540, 330, 240], [1410, 540, 330, 240], [780, 340, 360, 220], [720, 1020, 480, 200]]) { // rugs
    edged(ctx, rx, ry, rw, rh, '#1c2250'); box(ctx, rx + 9, ry + 9, rw - 18, rh - 18, '#2a3270'); box(ctx, rx + 15, ry + 15, rw - 30, 3, accent); box(ctx, rx + 15, ry + rh - 18, rw - 30, 3, accent);
    for (let x = rx + 30; x < rx + rw - 30; x += 30) { box(ctx, x, ry + 24, 6, 6, accent + '88'); box(ctx, x, ry + rh - 30, 6, 6, accent + '88'); }
  }
  for (const side of [30, 330, RW - 510, RW - 210]) for (const sy of [66, 114, 162]) shelf(ctx, side, sy, 180, k); // the long back wall
  for (const x of [240, 570, RW - 600, RW - 270]) { box(ctx, x + 6, 9, 3, 33, '#0a0820'); box(ctx, x - 12, 36, 39, 45, '#f0b86018'); edged(ctx, x, 42, 15, 27, '#f0b860'); box(ctx, x + 3, 48, 9, 12, '#fff2c0'); box(ctx, x + 6, 69, 3, 9, '#e8c060'); }
  edged(ctx, RW / 2 - 105, 141, 210, 48, '#38427c'); box(ctx, RW / 2 - 105, 141, 210, 9, '#6a7cd0');
  for (let x = RW / 2 - 90; x < RW / 2 + 90; x += 30) box(ctx, x, 156, 3, 30, '#1c2250');
  edged(ctx, RW / 2 - 45, 156, 90, 24, accent); box(ctx, RW / 2 - 36, 165, 72, 3, '#0a0820');  painted.set(k, c);
  return c;
}

export const inShop = (cx) => roomOf(cx + W / 2) >= 0;

export function paintRoom(g, cx, cy) {
  const k = roomOf(cx + W / 2), o = roomAt(k), ctx = g.ctx;
  g.color(8, 8, 24); g.fill(0, 0, W, H);
  ctx.drawImage(room(k), o.x - cx, o.y - cy);
}
/** The keeper, the three things on their stands, and the way out. `keeper` draws one of the Ouroth. */
export function standingRoom(g, cx, cy, clock, keeper) {
  const k = roomOf(cx + W / 2), o = roomAt(k), ctx = g.ctx, out = [];
  out.push({ id: `au keeper ${k}`, y: o.y + 150, draw: () => { keeper(ctx, o.x + RW / 2 - cx, o.y + 150 - cy, 3 + k * 4, clock); ctx.drawImage(room(k), RW / 2 - 108, 138, 216, 54, o.x + RW / 2 - 108 - cx, o.y + 138 - cy, 216, 54); } });
  stands3(k).forEach((p, i) => {
    const id = ROOMS[k][2][i];
    out.push({ id: `au thing ${id}`, y: p.y, draw: () => {
      const x = p.x - cx, y = p.y - cy, bob = Math.round(Math.sin(clock * 0.05 + i * 2) * 2) * P, dream = DREAMS[id];
      box(ctx, x - 42, y - 3, 84, 9, '#00000055');
      edged(ctx, x - 33, y - 30, 66, 30, '#38427c'); box(ctx, x - 39, y - 36, 78, 9, '#6a7cd0'); box(ctx, x - 24, y - 21, 48, 3, ROOMS[k][1]);
      box(ctx, x - 30, y - 100 + bob, 60, 60, ROOMS[k][1] + '22');
      ctx.drawImage(iconCanvas(id, P), x - 27, y - 98 + bob);
      if (dream) { box(ctx, x - 36, y - 108, 72, 72, '#a8d8ff1c'); box(ctx, x - 36, y - 108, 72, 3, '#c8e8ff'); box(ctx, x - 36, y - 108, 3, 72, '#c8e8ff66'); box(ctx, x + 33, y - 108, 3, 72, '#c8e8ff66'); }
      for (let n = 0; n < 3; n++) if ((clock + n * 37 + i * 11) % 90 < 20) box(ctx, x - 36 + hash(n, i + Math.floor((clock + n * 37) / 90)) * 70, y - 105 + hash(i, n + Math.floor((clock + n * 37) / 90)) * 60, 6, 6, '#ffffff');
      const name = dream ? dream[0] : GOODS[id].name;
      g.label(name, x, y + 14 + (i % 2) * 14, 1, '#ffffff');
      g.label(dream ? 'UNDER GLASS' : `${GOODS[id].price} MARKS`, x, y + 26 + (i % 2) * 14, 1, rgb(255, 214, 90));
    } });
  });
  [...PARTS.map(b => [...b, true]), ...UNITS.map(b => [...b, false])].forEach(([bx, by, bw, bh, wall], i) => {
    const img = piece(k, i, bw, bh, wall);
    out.push({ id: `au unit ${i}`, y: o.y + by + bh, draw: () => ctx.drawImage(img, o.x + bx - 3 - cx, o.y + by + bh - img.height + 3 - cy) });
  });
  const e = exitOf(k);
  out.push({ id: 'au exit', y: o.y + 196, draw: () => { edged(ctx, e.x - cx - 42, e.y - cy - 9, 84, 24, '#2a1e54'); box(ctx, e.x - cx - 33, e.y - cy - 3, 66, 3, '#6a7cd0'); middle(g, 'WAY OUT', e.x - cx, e.y - cy + 3, 1, rgb(220, 230, 255)); } });
  return out;
}
export function shadeRoom(g, player) {
  const k = roomOf(player.x);
  middle(g, ROOMS[k][0], W / 2, H - 40, 3, rgb(255, 226, 140));
}

// ---- the Unwritten Book ----
const book = { open: false, seen: null, at: null, pick: { shape: 0, effect: 0, size: 0, colour: 0 }, slot: 0 };
const BX = 210, BY = 90, BW = 540, BH = 420, KEYS = ['shape', 'effect', 'size', 'colour'];
const rowY = i => BY + 74 + i * 54;
const over = (c, x, y, w, h) => c.x >= x && c.x < x + w && c.y >= y && c.y < y + h;
export const bookOpen = () => book.open;
export function bookInput({ input, player, commands }) {
  if (player.bindery !== book.seen) { // a new E at the book
    const first = book.seen === null && book.at === null;
    book.seen = player.bindery;
    if (player.bindery !== undefined && !first) { book.open = true; book.at = [player.x, player.y]; sfx('open', 70); }
  }
  if (book.at === null) book.at = [player.x, player.y];
  if (!book.open) return;
  if (input.pressed.has('escape') || Math.hypot(player.x - book.at[0], player.y - book.at[1]) > 30) { book.open = false; return; }
  for (const c of input.clicks) {
    if (over(c, BX + BW - 40, BY + 8, 30, 26)) book.open = false;
    KEYS.forEach((name, i) => {
      const n = PAGES[name].length;
      for (const [x, d] of [[BX + 150, -1], [BX + BW - 56, 1]]) if (over(c, x, rowY(i), 30, 30)) { book.pick[name] = (book.pick[name] + d + n) % n; sfx('select', 50); }
    });
    if (over(c, BX + 40, BY + BH - 80, 200, 30)) { book.slot = 1 - book.slot; sfx('select', 50); }
    if (over(c, BX + BW - 240, BY + BH - 80, 200, 30)) {
      commands.push({ type: 'craftPower', ...Object.fromEntries(KEYS.map(name => [name, PAGES[name][book.pick[name]][0]])), slot: book.slot });
      sfx('glint', 90);
    }
  }
}
export function bookHud(g, state) {
  if (!book.open) return;
  const ctx = g.ctx, bag = [...state.primer?.bag ?? []];
  edged(ctx, BX, BY, BW, BH, '#241a54'); box(ctx, BX + 9, BY + 9, BW - 18, BH - 18, '#32286c'); box(ctx, BX + 15, BY + 42, BW - 30, 3, '#e8c060');
  middle(g, 'THE UNWRITTEN BOOK', BX + BW / 2, BY + 18, 2, rgb(255, 226, 140));
  middle(g, 'X', BX + BW - 25, BY + 16, 2, rgb(255, 160, 170));
  const need = [];
  KEYS.forEach((name, i) => {
    const page = PAGES[name][book.pick[name]], y = rowY(i);
    g.text(name.toUpperCase(), BX + 34, y + 10, 2, rgb(170, 185, 240));
    for (const [x, t] of [[BX + 150, '<'], [BX + BW - 56, '>']]) { edged(ctx, x, y, 30, 30, '#4a3c98'); middle(g, t, x + 15, y + 8, 2, rgb(255, 255, 255)); }
    edged(ctx, BX + 190, y, BW - 256, 30, '#141040');
    middle(g, page[1], BX + 190 + (BW - 256) / 2, y + 9, 2, rgb(255, 255, 255));
    need.push(...page[2]);
  });
  g.text('INK:', BX + 34, BY + 296, 2, rgb(170, 185, 240));
  need.forEach((id, i) => {
    const has = bag.indexOf(id), x = BX + 100 + i * 100;
    if (has >= 0) bag.splice(has, 1);
    ctx.drawImage(iconCanvas(id, 2), x, BY + 282);
    middle(g, has >= 0 ? 'READY' : 'MISSING', x + 18, BY + 320, 1, has >= 0 ? rgb(130, 255, 170) : rgb(255, 130, 140));
  });
  if (!need.length) g.text('NONE', BX + 100, BY + 296, 2, rgb(200, 200, 230));
  for (const [x, t, col] of [[BX + 40, `SLOT: ${book.slot + 1}`, '#4a3c98'], [BX + BW - 240, 'WRITE IT', '#7a5a20']]) { edged(ctx, x, BY + BH - 80, 200, 30, col); middle(g, t, x + 100, BY + BH - 71, 2, rgb(255, 255, 255)); }
  middle(g, 'CLICK THE ARROWS. ESC CLOSES.', BX + BW / 2, BY + BH - 28, 1, rgb(170, 185, 240));
}

// ---- what you have bought, on you ----
/**
 * What you wear and ride, under the figure (on = false) and over it (on = true). Everything is measured off the figure:
 * at size one its centre is (x, y), the helmet runs 12 either side from `top` down to y - 3 and the boots end at y + 23.
 * A bigger or smaller you stretches the lot from the same spot the figure grows from.
 */
export function drawGear(ctx, player, x, y, clock, on, cx, cy) {
  const gear = player.gear ?? {}, b = player.buffs ?? {};
  if (!on && b.au_soles && player.trail) player.trail.at.forEach(([tx, ty], i) => { if (i % 3 === 0) box(ctx, tx - cx + (i % 2 ? 6 : -9), ty - cy + 24, 6, 6, i % 2 ? '#ffe070' : '#90d8ff'); });
  const size = player.hover?.on ? 1 : b.au_giant ? 1.7 : b.au_small ? 0.55 : 1;
  ctx.save();
  ctx.translate(x, y + 30); ctx.scale(size, size); ctx.translate(-x, -y - 30);
  worn(ctx, player, gear, b, x, y, clock, on);
  ctx.restore();
}
/** The Stilton's own legs, strapped to your boots (at `up`): each in turn lifts, bends at the knee and swings through. */
function stilts(ctx, player, x, y, up, on) {
  const face = player.face ?? 'down', across = face === 'left' || face === 'right', way = face === 'left' ? -1 : 1;
  const ph = (player.stiltT ?? 0) * STRIDE, walking = player.stiltT > 0;
  const leg = (ax, ay, bx, by, wide) => { // square blocks from one joint to the next
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    for (let k = 0; k <= n; k++) { const px = Math.round((ax + (bx - ax) * k / n) / 3) * 3, py = Math.round((ay + (by - ay) * k / n) / 3) * 3; box(ctx, px - 3, py, wide + 3, 3, '#14080a'); box(ctx, px, py, wide - 3, 3, '#5a3620'); box(ctx, px, py, 3, 3, '#8a5a34'); }
  };
  for (const s of [-1, 1]) {
    const hip = x + s * 8 - 3, top = up + 21;
    if (on) { box(ctx, hip - 4, top - 6, 15, 3, '#c89060'); box(ctx, hip - 4, top, 15, 3, '#8a5a34'); continue; } // the straps, over your boots
    const raise = walking ? Math.max(0, Math.sin(ph) * s) : 0, swing = walking ? -Math.cos(ph) * s : 0;
    const fx = hip + (across ? way * swing * 21 : s * 3), fy = y + 27 - raise * 21 + (across ? 0 : swing * 6 * (face === 'up' ? -1 : 1));
    const kx = (hip + fx) / 2 + (across ? way * raise * 18 : s * raise * 9), ky = (top + fy) / 2 - raise * 9;
    leg(hip, top, kx, ky, 9);
    leg(kx, ky, fx, fy, 9);
    box(ctx, kx - 6, ky - 3, 15, 6, '#14080a'); box(ctx, kx - 3, ky - 3, 9, 3, '#8a5a34'); // the knee
    box(ctx, fx - 6 + (across ? way * 3 : 0), fy, 18, 6, '#14080a'); box(ctx, fx - 3 + (across ? way * 3 : 0), fy, 12, 3, '#5a3620'); // the foot
  }
}
function worn(ctx, player, gear, b, x, y, clock, on) {
  const face = player.face ?? 'down', side = face === 'left' ? -1 : 1, across = face === 'left' || face === 'right', back = face === 'up';
  const stilted = onStilts(player), ride = stilted ? null : gear.ride;
  const lift = stilted ? stiltLift(player) : ride === 'au_stilts' ? 30 : ride === 'au_beetle' ? 14 : 0, up = y - lift;
  if (stilted) stilts(ctx, player, x, y, up, on);
  const top = up + headTop(player.outfit, face);
  if (gear.hat === 'au_cape' && on === back) { // behind you, except when you have your back to us
    const sweep = player.moving ? 1 : 0;
    for (let j = 0; j < 8; j++) {
      const wide = 24 + j * 2 + (back ? 0 : 6), drift = across ? -side * (6 + j * (sweep ? 3 : 1)) : Math.sin(clock * (sweep ? 0.3 : 0.05) + j) * (1 + sweep);
      box(ctx, x - wide / 2 + drift, up - 3 + j * 3, wide, 3, j % 3 === 2 ? '#2c3c9c' : '#3650b8');
      box(ctx, x - wide / 2 + drift, up - 3 + j * 3, 3, 3, '#1c2468'); box(ctx, x + wide / 2 + drift - 3, up - 3 + j * 3, 3, 3, '#1c2468');
      if (j % 3 === 1) box(ctx, x + drift + (j % 2 ? 6 : -9), up + j * 3, 3, 3, '#ffffff');
    }
    box(ctx, x - 12, up - 6, 24, 3, '#ffd650');
  }
  if (ride === 'au_board' && !on) { box(ctx, x - 24, y + 30, 48, 3, '#70d8f055'); box(ctx, x - 27, y + 19, 54, 12, '#0a0820'); box(ctx, x - 24, y + 22, 48, 6, '#5478e0'); box(ctx, x - 21, y + 22, 42, 3, '#c8f0ff'); }
  if (ride === 'au_stilts' && !on) for (const l of [-9, 6]) { // your boots stand on the two pegs
    box(ctx, x + l - 3, y - 6, 9, 33, '#0a0820'); box(ctx, x + l, y - 6, 3, 30, '#c89060'); box(ctx, x + l - 3, y - 9, 9, 3, '#e0b080'); box(ctx, x + l - 3, y + 24, 9, 3, '#6a4428');
  }
  if (ride === 'au_beetle') {
    const hx = across ? side * 27 : 0, hy = across ? 9 : back ? -3 : 24;
    if (!on) {
      for (const l of [-24, -12, 9, 21]) box(ctx, x + l, y + 24 + (player.moving ? ((clock >> 3) + l & 1) * 3 : 0), 6, 9, '#0a0820');
      if (back) { edged(ctx, x - 9, y + hy, 18, 12, '#1c5a48'); }
      edged(ctx, x - 27, y + 6, 54, 21, '#2c8c68'); box(ctx, x - 21, y + 6, 42, 3, '#80e0b0'); box(ctx, x - 1, y + 9, 3, 18, '#1c5a48');
    } else { // the saddle over your boots, and the head when it is towards us
      edged(ctx, x - 12, y + 9, 24, 6, '#a8445a'); box(ctx, x - 12, y + 9, 24, 3, '#d86c80'); box(ctx, x - 3, y + 15, 6, 6, '#ffd650');
      if (!back) { edged(ctx, x + hx - 9, y + hy - 6, 18, 12, '#1c5a48'); for (const e of [-6, 3]) box(ctx, x + hx + e, y + hy - 3, 3, 3, '#ffd650'); box(ctx, x + hx - 9, y + hy - 12, 3, 6, '#0a0820'); box(ctx, x + hx + 6, y + hy - 12, 3, 6, '#0a0820'); }
    }
  }
  if (!on) return;
  if (gear.hat === 'au_crown') {
    const l = x - 9 + (across ? side * 2 : 0);
    box(ctx, l - 3, top - 9, 24, 12, '#0a0820'); box(ctx, l - 3, top - 15, 6, 6, '#0a0820'); box(ctx, l + 6, top - 15, 6, 6, '#0a0820'); box(ctx, l + 15, top - 15, 6, 6, '#0a0820');
    box(ctx, l, top - 6, 18, 6, '#ffd650'); for (const p of [0, 7.5, 15]) box(ctx, l + p, top - 12, 3, 6, '#ffd650');
    box(ctx, l, top - 6, 18, 2, '#fff0a0'); if (!back) box(ctx, l + 8, top - 3, 3, 3, '#e04870');
  }
  if (gear.hat === 'au_mask') {
    for (const s of [-1, 1]) { box(ctx, x + s * 6 - 1, top - 6, 3, 6, '#0a0820'); box(ctx, x + s * 9 - 1, top - 9, 3, 6, '#c89060'); box(ctx, x + s * 12 - 1, top - 12, 3, 3, '#e0b080'); }
    if (back) box(ctx, x - 12, top + 9, 24, 3, '#8c5c40'); // only the strap, from behind
    else {
      const m = x + (across ? side * 9 : 0), half = across ? 6 : 12;
      box(ctx, m - half - 2, top + 3, half * 2 + 4, 15, '#0a0820'); box(ctx, m - half, top + 4, half * 2, 12, '#c89060'); box(ctx, m - half, top + 4, half * 2, 3, '#e0b080'); box(ctx, m - 2, top + 12, 4, 7, '#c89060');
      for (const s of across ? [side] : [-1, 1]) { const e = across ? 0 : s * 6; box(ctx, m + e - 3, top + 7, 6, 6, '#241c48'); box(ctx, m + e - 2, top + 8, 2, 2, '#ffffff'); }
    }
  }
  if (gear.toy === 'au_bubbles' && !back) { const m = x + side * 9; box(ctx, m - (side < 0 ? 6 : 0), up - 6, 9, 3, '#6a4428'); box(ctx, m + side * 6 - 1, up - 9, 6, 6, '#c89060'); }
  if (gear.toy === 'au_music') { const m = x + side * 13; edged(ctx, m - 6, up + 3, 12, 9, '#a8445a'); box(ctx, m - 6, up + 3, 12, 3, '#ffd650'); box(ctx, m + side * 6, up + 6, 3, 3, '#ffd650'); }
  if (gear.toy) for (let n = 0; n < 4; n++) {
    const q = ((clock + n * 30) % 120) / 120, from = gear.toy === 'au_music' ? up : up - 9, px = x + side * 15 + side * q * 30 + Math.sin(q * 7 + n) * 6, py = from - q * 60;
    if (gear.toy === 'au_bubbles') { box(ctx, px, py, 9, 9, '#a8e8ff88'); box(ctx, px, py, 3, 3, '#ffffff'); }
    else { box(ctx, px + 6, py, 3, 12, '#ffd650'); box(ctx, px, py + 9, 9, 6, '#ffd650'); box(ctx, px + 9, py, 6, 3, '#ffd650'); }
  }
  if (b.au_moons) for (let n = 0; n < 3; n++) { const a = clock * 0.05 + n * 2.1; box(ctx, x + Math.cos(a) * 30 - 6, up + Math.sin(a) * 12 - 6, 12, 12, ['#f4f0fa', '#90d8ff', '#e8a0f0'][n]); box(ctx, x + Math.cos(a) * 30 - 3, up + Math.sin(a) * 12, 6, 6, '#00000033'); }
}
