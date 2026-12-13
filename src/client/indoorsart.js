// Inside the walk-in houses of Osseon (bone) and Tempus (honey): floor, walls, furniture and the two who live there.
// Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { RW, RH, WALLS, furnish, folkOf, exitOf, inHouse } from '../sim/indoors.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';

const LOOKS = {
  bone: { name: 'A HOUSE OF BONE', wall: '#5a4a48', trim: '#e8dcc0', floor: ['#8a7868', '#7c6a5c'], seam: '#54443c', wood: '#c8b890', dark: '#6a5848', cloth: '#a8485c', glow: '#ffcf70', folk: ['#8c5870', '#587c78'] },
  honey: { name: 'A HOUSE OF HONEY', wall: '#7a4c1c', trim: '#ffd870', floor: ['#c8903c', '#b88030'], seam: '#7c521c', wood: '#e0a848', dark: '#8c5c20', cloth: '#5c7cc0', glow: '#fff0a0', folk: ['#5c6cb0', '#b05c78'] },
};
const P = 3;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P); };
const edged = (ctx, x, y, w, h, col) => { box(ctx, x - 3, y - 3, w + 6, h + 6, '#140c14'); box(ctx, x, y, w, h, col); };
const middle = (g, text, x, y, s, col) => g.text(text, Math.round(x - textWidth(text, s) / 2), Math.round(y), s, col);
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const floors = new Map();
function ground(look) {
  if (floors.has(look)) return floors.get(look);
  const c = canvas(RW, RH), ctx = c.getContext('2d'), L = LOOKS[look];
  box(ctx, 0, 0, RW, RH, '#140c14');
  box(ctx, 9, 9, RW - 18, 174, L.wall);
  for (let y = 36; y < 174; y += 33) for (let x = 9 + ((y / 33) % 2) * 30; x < RW - 60; x += 60) box(ctx, x, y, 54, 3, '#00000040');
  box(ctx, 9, 171, RW - 18, 15, L.trim); box(ctx, 9, 186, RW - 18, 3, '#140c14');
  for (let y = 189, r = 0; y < RH - 9; y += 36, r++) {
    for (let x = 9 - (r % 2) * 54, k = 0; x < RW - 9; x += 108, k++) box(ctx, Math.max(9, x), y, Math.min(105, RW - 9 - x), 33, L.floor[(r + k) % 2]);
    box(ctx, 9, y + 33, RW - 18, 3, L.seam);
  }
  for (let room = 0; room < 3; room++) { // a window, a lamp and a rug to each
    const x = room * 600;
    for (const wx of [x + 120, x + 420]) { edged(ctx, wx, 51, 66, 84, L.glow); box(ctx, wx + 30, 51, 6, 84, L.dark); box(ctx, wx, 90, 66, 6, L.dark); box(ctx, wx - 6, 135, 78, 9, L.trim); }
    box(ctx, x + 297, 9, 6, 45, '#140c14'); edged(ctx, x + 285, 54, 30, 33, L.glow); box(ctx, x + 270, 48, 60, 60, L.glow + '22');
    edged(ctx, x + 180, 600, 240, 150, L.cloth); box(ctx, x + 192, 612, 216, 126, '#00000030'); box(ctx, x + 204, 624, 192, 6, L.trim); box(ctx, x + 204, 720, 192, 6, L.trim);
  }
  floors.set(look, c);
  return c;
}

const things = new Map();
/** One piece of furniture, as a picture that stands on the floor: [picture, how far above its top edge it reaches]. */
function thing(look, kind, w, h) {
  const key = `${look} ${kind}`;
  if (things.has(key)) return things.get(key);
  const L = LOOKS[look], up = { shelf: 78, hearth: 72, bed: 24, table: 18, crate: 24, pot: 30, chest: 18 }[kind], c = canvas(w + 12, h + up + 12), ctx = c.getContext('2d');
  const x = 6, y = up + 6;
  box(ctx, x + 6, y + h - 3, w, 9, '#00000055');
  if (kind === 'bed') { edged(ctx, x, y - 24, 18, h + 24, L.dark); edged(ctx, x + 18, y, w - 18, h - 9, L.cloth); box(ctx, x + 24, y + 9, 36, h - 27, L.trim); box(ctx, x + 66, y + 6, w - 72, 6, '#ffffff44'); box(ctx, x + 66, y + h - 24, w - 72, 6, '#00000040'); }
  else if (kind === 'table') { for (const lx of [x + 9, x + w - 24]) box(ctx, lx, y + 30, 15, h - 30, L.dark); edged(ctx, x, y - 6, w, 39, L.wood); box(ctx, x, y - 6, w, 6, '#ffffff55'); edged(ctx, x + 24, y - 15, 27, 18, L.trim); edged(ctx, x + w - 48, y - 18, 15, 21, L.cloth); box(ctx, x + w - 45, y - 24, 9, 6, L.glow); }
  else if (kind === 'shelf') { edged(ctx, x, y - 78, w, h + 78, L.dark); for (const sy of [y - 48, y - 9, y + 30]) { box(ctx, x + 6, sy, w - 12, 6, L.wood); for (let k = 12; k < w - 24; k += 27) edged(ctx, x + k, sy - 24 + (k % 2) * 6, 15, 24 - (k % 2) * 6, [L.cloth, L.trim, L.glow, L.folk[1]][(k / 27 | 0) % 4]); } }
  else if (kind === 'hearth') { edged(ctx, x, y - 24, w, h + 24, L.dark); edged(ctx, x + 36, y - 72, 48, 48, L.dark); box(ctx, x + 15, y + 3, w - 30, h - 15, '#140c14'); for (const [fx, fh] of [[30, 30], [48, 45], [66, 36], [78, 24]]) { box(ctx, x + fx, y + h - 12 - fh, 15, fh, '#f07830'); box(ctx, x + fx + 3, y + h - 12 - fh / 2, 9, fh / 2, L.glow); } box(ctx, x - 3, y - 30, w + 6, 9, L.trim); }
  else if (kind === 'chest') { edged(ctx, x, y - 18, w, h + 15, L.wood); box(ctx, x, y - 18, w, 15, L.dark); for (const bx of [x + 12, x + w - 21]) box(ctx, bx, y - 18, 9, h + 15, L.trim); edged(ctx, x + w / 2 - 9, y - 3, 18, 18, L.glow); }
  else if (kind === 'crate') { edged(ctx, x, y - 24, w, h + 21, L.wood); box(ctx, x + 6, y - 18, w - 12, 6, L.dark); box(ctx, x + 6, y + h - 15, w - 12, 6, L.dark); for (let k = 0; k < 8; k++) box(ctx, x + 9 + k * 6, y - 9 + k * 4, 9, 6, L.dark); }
  else { edged(ctx, x + 9, y - 30, w - 18, 12, L.dark); edged(ctx, x, y - 15, w, h + 12, L.cloth); box(ctx, x, y, w, 9, L.trim); box(ctx, x + 6, y - 9, 9, h, '#ffffff33'); }
  const made = [c, up];
  things.set(key, made);
  return made;
}

/** Somebody who lives here: three pieces that hang apart and bob, and no eyes. */
function somebody(ctx, x, y, col, clock) {
  const bob = k => Math.round(Math.sin(clock * 0.05 + x + k * 1.7) * 2) * P;
  box(ctx, x - 24, y - 3, 48, 9, '#00000055');
  [[36, 30, 27], [48, 33, 66], [30, 27, 102]].forEach(([w, h, up], k) => {
    const top = y - up + bob(k);
    edged(ctx, x - w / 2, top, w, h, col); box(ctx, x - w / 2, top, w, 6, '#ffffff55'); box(ctx, x - w / 2, top + h - 6, w, 6, '#00000045');
  });
}

export function paintHouse(g, house, cx, cy) {
  g.color(12, 8, 14); g.fill(0, 0, W, H);
  g.ctx.drawImage(ground(house.look), house.o.x - cx, house.o.y - cy);
}
export function standingHouse(g, house, cx, cy, clock) {
  const ctx = g.ctx, L = LOOKS[house.look], o = house.o, out = [];
  WALLS.forEach(([x, y, w, h], i) => out.push({ id: `wall ${i}`, y: o.y + y + h, draw: () => { edged(ctx, o.x + x - cx, o.y + y - 90 - cy, w, h + 90, L.wall); box(ctx, o.x + x - cx, o.y + y - 90 - cy, w, 12, L.trim); } }));
  furnish(house.seed).forEach(([kind, x, y, w, h], i) => {
    const [img, up] = thing(house.look, kind, w, h);
    out.push({ id: `piece ${i}`, y: o.y + y + h, draw: () => ctx.drawImage(img, o.x + x - 6 - cx, o.y + y - up - 6 - cy) });
  });
  folkOf(house).forEach((f, i) => out.push({ id: `folk ${i}`, y: f.y, draw: () => somebody(ctx, f.x - cx, f.y - cy, L.folk[i], clock) }));
  const e = exitOf(house);
  out.push({ id: 'way out', y: o.y + 196, draw: () => { edged(ctx, e.x - cx - 42, e.y - cy - 9, 84, 24, L.cloth); box(ctx, e.x - cx - 33, e.y - cy - 3, 66, 3, L.trim); middle(g, 'WAY OUT', e.x - cx, e.y - cy + 3, 1, rgb(255, 250, 235)); } });
  return out;
}
export function shadeHouse(g, house) {
  const name = LOOKS[house.look].name, wide = textWidth(name, 3) + 24;
  g.color(20, 12, 20); g.fill(Math.round((W - wide) / 2), H - 48, wide, 34);
  middle(g, name, W / 2, H - 40, 3, rgb(255, 226, 150));
}

/** A planet's art, swapped for the house's while the one looking is inside. */
export function indoorsOf(art) {
  return {
    ...art,
    paint: (g, ws, cx, cy, clock, viewer) => (inHouse(viewer) ? paintHouse(g, viewer.house, cx, cy) : art.paint?.(g, ws, cx, cy, clock, viewer)),
    standing: (g, ws, cx, cy, clock, viewer, keep) => (inHouse(viewer) ? standingHouse(g, viewer.house, cx, cy, clock) : art.standing?.(g, ws, cx, cy, clock, viewer, keep) ?? []),
    shade: (g, ws, x, y, clock, player) => (inHouse(player) ? shadeHouse(g, player.house) : art.shade?.(g, ws, x, y, clock, player)),
    under: (g, o, ...rest) => (inHouse(o) ? undefined : art.under?.(g, o, ...rest)),
    over: (g, o, ...rest) => (inHouse(o) ? undefined : art.over?.(g, o, ...rest)),
  };
}
