// Inside the walk-in houses of Osseon (bone) and Tempus (honey): floor, walls, furniture and the people who live there,
// all painted small, one dot at a time, and blown up so that every dot shows. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { RW, RH, WALLS, furnish, folkOf, exitOf, inHouse } from '../sim/indoors.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { frame } from './gameart.js';
import { shadow } from './planetdraw.js';
import { lacunari } from './towns/os3sprites.js';
import { rayfolk } from './towns/os3rayfolk.js';

const P = 3; // screen dots to one art dot, the same size as the player's
const INK = '#160c14';
const LOOKS = {
  bone: { name: 'A HOUSE OF BONE', wall: '#5c4a4c', floor: ['#8e7c6a', '#837160', '#978573', '#7a6858'], seam: '#453830', wood: '#d2c29a', dark: '#6c5a48', stone: '#8a7c74', trim: '#efe4c8', cloth: '#a8445a', cloth2: '#d8a070', glow: '#ffd078', sky: ['#1c1a40', '#34285c', '#5c3c74'] },
  honey: { name: 'A HOUSE OF HONEY', wall: '#8a561c', floor: ['#cc9440', '#c0862e', '#d8a44e', '#b47a2a'], seam: '#70481a', wood: '#e8b050', dark: '#8c5a1e', stone: '#a87434', trim: '#ffe084', cloth: '#4c70b8', cloth2: '#c85c70', glow: '#fff2a4', sky: ['#e07848', '#f0a054', '#fccc74'] },
};

const chance = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** A colour made lighter (f > 0) or darker (f < 0). */
const tone = (hex, f) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)).toString(16).padStart(2, '0'); }).join('');
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const r = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Every other dot, or every fourth when thin. */
const dither = (c, x, y, w, h, col, thin) => { for (let j = 0; j < h; j++) for (let i = (y + j) & 1; i < w; i += 2) if (!thin || !((y + j) & 1)) r(c, x + i, y + j, 1, 1, col); };
const speck = (c, x, y, w, h, col, n, seed) => { for (let k = 0; k < n; k++) r(c, x + Math.floor(chance(seed, k) * w), y + Math.floor(chance(seed, k + 500) * h), 1, 1, col); };
/** A solid thing: outlined, corners knocked off, lit from the top left, shaded and grained. */
function slab(c, x, y, w, h, col, seed = x + y * 7) {
  x = Math.round(x); y = Math.round(y);
  r(c, x, y - 1, w, h + 2, INK); r(c, x - 1, y, w + 2, h, INK);
  r(c, x, y, w, h, col);
  r(c, x, y, w, 1, tone(col, 0.4)); r(c, x, y, 1, h, tone(col, 0.2));
  if (h > 4) { r(c, x, y + h - 2, w, 2, tone(col, -0.3)); dither(c, x + 1, y + h - 4, w - 2, 2, tone(col, -0.18)); }
  if (w > 3) r(c, x + w - 2, y + 1, 2, h - 1, tone(col, -0.22));
  if (w > 4 && h > 4) {
    speck(c, x + 1, y + 1, w - 3, h - 3, tone(col, -0.14), Math.floor(w * h / 22), seed);
    speck(c, x + 1, y + 1, w - 3, h - 3, tone(col, 0.18), Math.floor(w * h / 40), seed + 9);
  }
}
/** A lumpy round end of bone, or a bead of honey. */
const knob = (c, x, y, col) => { r(c, x - 1, y - 2, 4, 6, INK); r(c, x - 2, y - 1, 6, 4, INK); r(c, x - 1, y - 1, 4, 4, col); r(c, x, y - 1, 2, 1, tone(col, 0.5)); r(c, x - 1, y + 2, 4, 1, tone(col, -0.3)); };

// ---- the floor and the far wall

function boards(c, L) {
  for (let y = 63, row = 0; y < 397; y += 13, row++) {
    for (let x = 3 - (row % 3) * 17, k = 0; x < 597; x += 46, k++) {
      const x0 = Math.max(3, x), w = Math.min(x + 46, 597) - x0, col = L.floor[Math.floor(chance(row, k) * 4)], n = row * 40 + k;
      if (w <= 0) continue;
      r(c, x0, y, w, 13, col); r(c, x0, y, w, 1, tone(col, 0.25)); r(c, x0, y + 11, w, 1, tone(col, -0.2)); r(c, x0, y + 12, w, 1, L.seam); r(c, x0, y, 1, 12, L.seam);
      for (let s = 0; s < 4; s++) { const gx = x0 + 3 + Math.floor(chance(n, s) * Math.max(1, w - 16)); r(c, gx, y + 3 + s * 2, 4 + Math.floor(chance(n, s + 9) * 9), 1, tone(col, s % 2 ? 0.12 : -0.16)); }
      if (chance(n, 20) < 0.3 && w > 18) { const kx = x0 + 6 + Math.floor(chance(n, 21) * (w - 14)); r(c, kx, y + 4, 4, 3, tone(col, -0.32)); r(c, kx + 1, y + 5, 2, 1, tone(col, 0.1)); }
      if (w > 8) for (const nx of [x0 + 2, x0 + w - 3]) { r(c, nx, y + 3, 1, 1, L.seam); r(c, nx, y + 8, 1, 1, L.seam); }
      if (chance(n, 30) < 0.22 && w > 20) for (let s = 0; s < 6; s++) r(c, x0 + 8 + s, y + 2 + s + (s % 2), 1, 1, L.seam); // a crack
    }
  }
  speck(c, 3, 63, 594, 334, tone(L.seam, 0.1), 1500, 3);
}

function comb(c, L) {
  r(c, 3, 63, 594, 334, L.seam);
  for (let row = 0, y = 62; y < 398; y += 11, row++) {
    for (let x = -4 + (row % 2) * 9, k = 0; x < 598; x += 18, k++) {
      const col = L.floor[Math.floor(chance(row, k) * 4)];
      [[5, 7], [3, 11], [1, 15], [0, 17], [0, 17], [0, 17], [0, 17], [1, 15], [3, 11], [5, 7]].forEach(([i, w], j) => r(c, x + i, y + j, w, 1, j < 2 ? tone(col, 0.28) : j > 7 ? tone(col, -0.22) : col));
      r(c, x + 4, y + 3, 3, 1, tone(col, 0.45)); r(c, x + 3, y + 4, 1, 2, tone(col, 0.45));
      if (chance(row, k + 70) < 0.16) dither(c, x + 4, y + 3, 9, 5, tone(col, -0.2)); // a full cell
    }
  }
}

function farWall(c, L, look) {
  r(c, 3, 3, 594, 58, L.wall);
  if (look === 'bone') {
    for (let x = 8, k = 0; x < 586; x += 17, k++) { // ribs
      for (let j = 0; j < 52; j++) { const bend = Math.round(Math.sin((j / 52) * Math.PI) * 4); r(c, x + bend - 1, 4 + j, 7, 1, INK); r(c, x + bend, 4 + j, 5, 1, L.stone); r(c, x + bend, 4 + j, 2, 1, tone(L.stone, 0.3)); r(c, x + bend + 4, 4 + j, 1, 1, tone(L.stone, -0.35)); }
      if (chance(k, 2) < 0.4) r(c, x + 4, 10 + Math.floor(chance(k, 3) * 34), 3, 1, INK);
    }
  } else {
    for (let row = 0, y = 4; y < 52; y += 9, row++) for (let x = 4 + (row % 2) * 7, k = 0; x < 582; x += 14, k++) {
      const col = tone(L.wall, chance(row, k) * 0.3 - 0.08);
      [[3, 6], [1, 10], [0, 12], [0, 12], [0, 12], [1, 10], [3, 6]].forEach(([i, w], j) => r(c, x + i, y + j, w, 1, j < 1 ? tone(col, 0.35) : j > 5 ? tone(col, -0.3) : col));
      if (chance(row, k + 40) < 0.2) { r(c, x + 4, y + 2, 2, 3, L.glow); r(c, x + 5, y + 5, 1, 2, L.trim); } // a drip
    }
  }
  dither(c, 3, 3, 594, 8, INK); dither(c, 3, 11, 594, 5, INK, true);
  r(c, 3, 55, 594, 1, INK); r(c, 3, 56, 594, 5, L.trim); r(c, 3, 56, 594, 1, tone(L.trim, 0.5)); r(c, 3, 60, 594, 1, tone(L.trim, -0.35));
  for (let x = 7; x < 588; x += 12) { r(c, x, 57, 6, 3, tone(L.trim, -0.18)); r(c, x + 2, 57, 2, 3, tone(L.trim, 0.3)); }
  r(c, 3, 61, 594, 2, INK); r(c, 3, 63, 594, 3, '#00000066'); dither(c, 3, 66, 594, 4, '#00000055');
}

function windowAt(c, L, x, seed) {
  slab(c, x, 14, 26, 30, L.dark);
  L.sky.forEach((col, i) => r(c, x + 3, 17 + i * 8, 20, 8, col));
  dither(c, x + 3, 24, 20, 2, L.sky[0]); dither(c, x + 3, 32, 20, 2, L.sky[1]);
  speck(c, x + 4, 18, 18, 10, '#ffffff', 7, seed);
  r(c, x + 16, 19, 4, 4, L.trim); r(c, x + 17, 20, 4, 3, L.sky[0]);
  for (let i = 3; i < 23; i++) { const tall = 3 + Math.floor(chance(seed, i >> 2) * 6); r(c, x + i, 41 - tall, 1, tall, INK); if (i % 4 === 1) r(c, x + i, 43 - tall, 1, 1, L.glow); } // roofs across the way
  r(c, x + 12, 17, 2, 24, L.dark); r(c, x + 3, 28, 20, 2, L.dark);
  for (let j = 0; j < 24; j++) { const w = j < 12 ? 6 - (j >> 2) : 2 + ((j - 12) >> 2); r(c, x + 3, 17 + j, w, 1, L.cloth); r(c, x + 23 - w, 17 + j, w, 1, L.cloth); r(c, x + 4, 17 + j, 1, 1, tone(L.cloth, 0.35)); r(c, x + 21, 17 + j, 1, 1, tone(L.cloth, -0.35)); }
  r(c, x + 3, 29, 4, 1, L.trim); r(c, x + 19, 29, 4, 1, L.trim);
  slab(c, x - 2, 43, 30, 3, L.trim); slab(c, x - 1, 13, 28, 2, L.wood);
}

function lamp(c, L, x) {
  for (let j = 3; j < 17; j += 3) { r(c, x, j, 2, 2, INK); r(c, x, j, 1, 1, L.stone); }
  dither(c, x - 9, 14, 20, 24, L.glow + '30', true); dither(c, x - 6, 18, 14, 16, L.glow + '40');
  slab(c, x - 3, 18, 8, 3, L.dark); slab(c, x - 4, 22, 10, 9, L.glow); r(c, x - 1, 22, 1, 9, L.dark); r(c, x + 2, 22, 1, 9, L.dark); r(c, x - 3, 24, 2, 4, '#ffffff'); slab(c, x - 2, 32, 6, 2, L.dark);
}

/** A little frame on the wall with somebody's three pieces in it. */
function portrait(c, L, x) {
  slab(c, x, 20, 16, 20, L.wood); r(c, x + 2, 22, 12, 16, tone(L.wall, -0.3)); dither(c, x + 2, 22, 12, 5, tone(L.wall, -0.1));
}

function rug(c, L, x, y) {
  for (let k = 1; k < 79; k += 3) { r(c, x + k, y - 3, 1, 3, L.trim); r(c, x + k, y + 50, 1, 3, L.trim); }
  slab(c, x, y, 80, 50, L.cloth);
  r(c, x + 4, y + 4, 72, 42, L.cloth2); r(c, x + 6, y + 6, 68, 38, tone(L.cloth, -0.18));
  for (let k = 8; k < 72; k += 6) for (const yy of [y + 8, y + 40]) { r(c, x + k + 1, yy, 1, 3, L.trim); r(c, x + k, yy + 1, 3, 1, L.trim); }
  [[14, L.cloth2], [10, L.cloth], [7, L.trim], [3, L.cloth2]].forEach(([s, col]) => { for (let j = -s; j <= s; j++) { const w = (s - Math.abs(j)) * 2; r(c, x + 40 - w, y + 25 + j, w * 2 + 1, 1, col); } });
  speck(c, x + 2, y + 2, 76, 46, '#00000030', 220, x);
}

const floors = new Map();
function ground(look) {
  if (floors.has(look)) return floors.get(look);
  const c = canvas(RW / P, RH / P), ctx = c.getContext('2d'), L = LOOKS[look];
  r(ctx, 0, 0, RW / P, RH / P, INK);
  if (look === 'bone') boards(ctx, L); else comb(ctx, L);
  farWall(ctx, L, look);
  for (let room = 0; room < 3; room++) {
    const x = room * 200;
    windowAt(ctx, L, x + 40, room * 11 + 1); windowAt(ctx, L, x + 140, room * 11 + 5); lamp(ctx, L, x + 99);
    portrait(ctx, L, x + 14); portrait(ctx, L, x + 174);
    rug(ctx, L, x + 60, 200);
  }
  dither(ctx, 3, 63, 7, 334, '#00000050'); dither(ctx, 590, 63, 7, 334, '#00000050'); dither(ctx, 3, 389, 594, 8, '#00000050');
  floors.set(look, c);
  return c;
}

// ---- the things that stand on it

const ROOF = { shelf: 30, hearth: 28, bed: 12, table: 10, crate: 10, pot: 24, chest: 8 }; // art dots above its footing
function paint(c, L, kind, x, y, w, h, frame) {
  r(c, x + 1, y + h - 1, w, 3, '#00000050'); dither(c, x + 3, y + h + 2, w - 2, 2, '#00000050');
  if (kind === 'bed') {
    slab(c, x, y - 8, 6, h + 8, L.dark); knob(c, x + 2, y - 9, L.wood); r(c, x + 2, y - 4, 2, h, tone(L.dark, -0.3));
    slab(c, x + w - 4, y + 4, 4, h - 4, L.dark); knob(c, x + w - 3, y + 2, L.wood);
    slab(c, x + 7, y, w - 12, h - 4, L.trim);
    slab(c, x + 9, y + 3, 11, h - 12, tone(L.trim, 0.3)); r(c, x + 12, y + 6, 5, 1, tone(L.trim, -0.2)); r(c, x + 11, y + h - 13, 6, 1, tone(L.trim, -0.2));
    slab(c, x + 22, y, w - 27, h - 4, L.cloth);
    r(c, x + 22, y + 1, 4, h - 6, L.trim); r(c, x + 25, y + 1, 1, h - 6, tone(L.trim, -0.3));
    for (let i = x + 30; i < x + w - 9; i += 8) for (let j = y + 3; j < y + h - 8; j += 8) { r(c, i + 1, j, 1, 3, L.cloth2); r(c, i, j + 1, 3, 1, L.cloth2); r(c, i + 5, j + 4, 1, 1, L.cloth2); }
    r(c, x + 22, y + h - 9, w - 27, 1, tone(L.cloth, -0.35));
  } else if (kind === 'table') {
    for (const lx of [x + 3, x + w - 7]) { slab(c, lx, y + 9, 4, h - 9, L.dark); r(c, lx - 1, y + h - 2, 6, 2, tone(L.dark, -0.2)); }
    slab(c, x + 7, y + 13, w - 14, 2, L.dark);
    slab(c, x, y - 2, w, 10, L.wood); for (let k = 0; k < 5; k++) r(c, x + 2 + k * 9, y + 1 + (k % 3) * 2, 7, 1, tone(L.wood, -0.2)); slab(c, x, y + 8, w, 3, tone(L.wood, -0.2));
    r(c, x + 16, y - 2, 13, 13, L.cloth); r(c, x + 17, y - 2, 1, 13, L.trim); r(c, x + 27, y - 2, 1, 13, L.trim); for (let k = 16; k < 29; k += 2) r(c, x + k, y + 11, 1, 2, L.cloth);
    slab(c, x + 18, y - 1, 9, 4, L.trim); r(c, x + 20, y - 3, 5, 3, '#c87840'); r(c, x + 21, y - 3, 2, 1, '#f0b060'); // bread on a plate
    slab(c, x + w - 12, y - 4, 5, 6, L.cloth2); r(c, x + w - 7, y - 2, 2, 3, INK); r(c, x + w - 11 + (frame === 1 ? 1 : 0), y - 8 - frame, 1, 2, '#ffffff99');
    slab(c, x + 7, y - 4, 2, 6, L.trim); r(c, x + 7, y - 8 + (frame === 1 ? 1 : 0), 2, 3, '#ffa030'); r(c, x + 7, y - 7, 1, 2, L.glow);
  } else if (kind === 'shelf') {
    slab(c, x, y - 24, w, h + 24, L.dark); r(c, x + 2, y - 22, w - 4, h + 19, tone(L.dark, -0.45));
    slab(c, x - 1, y - 27, w + 2, 3, L.wood); knob(c, x + 4, y - 29, L.wood); knob(c, x + w - 6, y - 29, L.wood);
    [y - 12, y + 1, y + h - 3].forEach((shelfY, row) => {
      for (let i = x + 3, k = 0; i < x + w - 9; k++) {
        const roll = chance(row * 20 + k, x), col = [L.cloth, L.cloth2, L.cloth2, L.trim, L.stone][Math.floor(chance(k, row + 4) * 5)];
        if (roll < 0.55) { const tall = 6 + Math.floor(chance(k, row) * 4), wide = 2 + (roll < 0.25 ? 1 : 0); slab(c, i, shelfY - tall, wide, tall, col); r(c, i, shelfY - tall + 2, wide, 1, L.trim); i += wide + 1; }
        else if (roll < 0.8) { slab(c, i + 1, shelfY - 6, 5, 6, col); slab(c, i + 2, shelfY - 8, 3, 1, L.wood); r(c, i + 2, shelfY - 5, 1, 3, '#ffffff99'); i += 8; }
        else if (roll < 0.9) { slab(c, i + 1, shelfY - 5, 6, 5, L.trim); r(c, i + 2, shelfY - 3, 1, 1, INK); r(c, i + 5, shelfY - 3, 1, 1, INK); i += 9; }
        else i += 4;
      }
      r(c, x + 2, shelfY, w - 4, 2, L.wood); r(c, x + 2, shelfY + 2, w - 4, 1, INK);
    });
  } else if (kind === 'hearth') {
    slab(c, x + 12, y - 26, w - 24, 20, L.stone); slab(c, x + 10, y - 28, w - 20, 3, L.trim);
    slab(c, x, y - 6, w, h + 5, L.stone);
    for (let j = y - 23, row = 0; j < y + h - 4; j += 4, row++) { const a = j < y - 6 ? x + 12 : x, b = j < y - 6 ? x + w - 12 : x + w; r(c, a, j + 3, b - a, 1, tone(L.stone, -0.4)); for (let i = a + (row % 2) * 4; i < b - 1; i += 8) r(c, i, j, 1, 3, tone(L.stone, -0.4)); }
    r(c, x + 7, y + 1, w - 14, h - 3, INK); r(c, x + 9, y - 1, w - 18, 2, INK);
    for (let k = 0; k < 7; k++) { const fx = x + 10 + k * 3, tall = 5 + Math.floor(chance(k, frame + 1) * 9) + (k > 1 && k < 5 ? 3 : 0), base = y + h - 6; for (let j = 0; j < tall; j++) { const wide = j < tall / 2 ? 3 : j < tall - 2 ? 2 : 1; r(c, fx + (j % 3 === frame ? 1 : 0), base - j, wide, 1, j < tall * 0.35 ? L.glow : j < tall * 0.7 ? '#ff9c30' : '#e0501c'); } }
    slab(c, x + 8, y + h - 7, w - 16, 3, L.dark); for (let k = x + 11; k < x + w - 9; k += 6) r(c, k, y + h - 6, 2, 1, '#ff7020');
    speck(c, x + 9, y + 1, w - 18, 8, L.glow, 5, frame + 3);
    slab(c, x - 2, y - 9, w + 4, 4, L.wood); slab(c, x + 3, y - 15, 4, 5, L.cloth); slab(c, x + w - 9, y - 14, 6, 4, L.cloth2); r(c, x + w - 7, y - 17, 2, 3, L.trim);
  } else if (kind === 'chest') {
    slab(c, x, y + 2, w, h - 2, L.wood); slab(c, x + 1, y - 5, w - 2, 7, tone(L.wood, -0.15)); r(c, x + 2, y - 4, w - 4, 2, tone(L.wood, 0.25));
    for (let j = y + 6; j < y + h - 1; j += 4) r(c, x + 1, j, w - 2, 1, tone(L.wood, -0.3));
    for (const bx of [x + 3, x + w - 6]) { slab(c, bx, y - 5, 3, h + 5, L.stone); for (let j = y - 3; j < y + h - 1; j += 4) r(c, bx + 1, j, 1, 1, L.trim); }
    slab(c, x + Math.floor(w / 2) - 3, y, 6, 6, L.glow); r(c, x + Math.floor(w / 2) - 1, y + 2, 2, 3, INK);
  } else if (kind === 'crate') {
    slab(c, x, y - 7, w, h + 6, L.wood);
    for (let j = y - 3; j < y + h - 3; j += 5) r(c, x + 1, j, w - 2, 1, tone(L.wood, -0.35));
    slab(c, x, y - 7, w, 3, L.dark); slab(c, x, y + h - 4, w, 3, L.dark); slab(c, x, y - 3, 3, h - 2, L.dark); slab(c, x + w - 3, y - 3, 3, h - 2, L.dark);
    for (let k = 3; k < w - 4; k++) { const j = y - 4 + Math.round((k - 3) * (h - 2) / (w - 7)); r(c, x + k, j, 2, 3, L.dark); r(c, x + k, j, 2, 1, tone(L.dark, 0.3)); }
    for (const [a, b] of [[1, -6], [w - 2, -6], [1, h - 3], [w - 2, h - 3]]) r(c, x + a, y + b, 1, 1, L.trim);
  } else {
    const mid = x + Math.floor(w / 2);
    [8, 12, 14, 16, 16, 16, 16, 16, 14, 12, 10].forEach((wide, j) => { const a = mid - wide / 2, row = y + h - 12 + j; r(c, a - 1, row, wide + 2, 1, INK); r(c, a, row, wide, 1, L.cloth2); r(c, a + 1, row, 2, 1, tone(L.cloth2, 0.4)); r(c, a + wide - 4, row, 4, 1, tone(L.cloth2, -0.3)); if (j === 4 || j === 7) r(c, a, row, wide, 1, L.trim); if (j === 5 || j === 6) for (let i = a + 1 + (j % 2); i < a + wide; i += 3) r(c, i, row, 1, 1, L.cloth); });
    const top = y + h - 13;
    slab(c, mid - 6, top - 1, 12, 2, L.dark);
    for (const [dx, tall, lean] of [[-4, 12, -1], [-1, 18, 0], [3, 14, 1]]) for (let j = 0; j < tall; j++) { const i = mid + dx + Math.floor(j / 4) * lean; r(c, i, top - 2 - j, 1, 1, '#3c7c48'); if (j % 4 === 3) { const a = i + (j % 8 === 3 ? 1 : -4); r(c, a, top - 3 - j, 4, 2, '#4c9c54'); r(c, a + 1, top - 3 - j, 2, 1, '#94d880'); } }
    slab(c, mid - 2, top - 22, 3, 3, L.glow);
  }
}

const things = new Map();
/** One piece of furniture in three frames: [pictures, how far above its top edge it reaches], in art dots. */
function thing(look, kind, w, h) {
  const key = `${look} ${kind}`;
  if (things.has(key)) return things.get(key);
  const aw = Math.round(w / P), ah = Math.round(h / P), up = ROOF[kind] + 6;
  const made = [[0, 1, 2].map(frame => { const c = canvas(aw + 8, ah + up + 6); paint(c.getContext('2d'), LOOKS[look], kind, 4, up, aw, ah, frame); return c; }), up];
  things.set(key, made);
  return made;
}
/** A small picture blown up, its dots kept square. */
const blow = (ctx, img, x, y) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(x), Math.round(y), img.width * P, img.height * P); };

const walls = new Map();
function halfWall(look, w, h) {
  const key = `${look} ${h}`;
  if (walls.has(key)) return walls.get(key);
  const L = LOOKS[look], aw = Math.round(w / P), ah = Math.round((h + 90) / P), c = canvas(aw + 2, ah + 2), ctx = c.getContext('2d');
  slab(ctx, 1, 1, aw, ah, L.wall);
  for (let j = 7, row = 0; j < ah - 5; j += 6, row++) { r(ctx, 1, j + 5, aw, 1, tone(L.wall, -0.4)); r(ctx, 1 + (row % 2 ? 2 : 5), j, 1, 5, tone(L.wall, -0.4)); r(ctx, 2 + (row % 2 ? 2 : 5), j, 1, 2, tone(L.wall, 0.2)); }
  slab(ctx, 1, 1, aw, 5, L.trim); for (let i = 2; i < aw - 1; i += 3) r(ctx, i, 3, 1, 2, tone(L.trim, -0.3));
  walls.set(key, c);
  return c;
}

// ---- the people: each planet's own, drawn as they are out in its streets ----

const luskRow = (house, k) => ((house.seed + k) % 6) + (house.silver ? 6 : 0);
/** One cell of the Lusk walking sheet, mirrored to face the other way when asked. */
function lusk(ctx, x, y, row, cell, flip, wide = 128, tall = 144) {
  const sheet = frame('ysmere/lusk', 1);
  if (!sheet) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sheet, cell * 128, row * 144, 128, 144, -wide / 2, -tall * 132 / 144, wide, tall);
  ctx.restore();
}
function resident(g, house, f, k, cx, cy, clock) {
  const x = f.x - cx, y = f.y - cy;
  if (house.look === 'honey') return lusk(g.ctx, x, y, luskRow(house, k), 16, k === 0);
  if (house.ray) return rayfolk(g.ctx, x, y - 18, { i: house.seed + k, way: 0, clock });
  shadow(g, x, y - 3, 30);
  lacunari(g.ctx, x, y - Math.round((Math.sin(clock * 0.05 + k * 2) + 1) / 2) * P, { tone: house.seed + k, way: 0, step: -1 });
}
/** Who is in the little frames on the wall: family. */
function family(g, house, ax, k, cx, cy) {
  const x = house.o.x + (ax + 8) * P - cx, y = house.o.y - cy;
  if (house.look === 'honey') return lusk(g.ctx, x, y + 108, luskRow(house, k), 16, k % 2 === 0, 42, 47);
  if (house.ray) return rayfolk(g.ctx, x, y + 90, { i: house.seed + k, way: 0, clock: 0, px: 1, bare: true });
  lacunari(g.ctx, x, y + 111, { tone: house.seed + k, way: 0, step: -1, px: 2 });
}

export function paintHouse(g, house, cx, cy) {
  g.color(22, 12, 20); g.fill(0, 0, W, H);
  blow(g.ctx, ground(house.look), house.o.x - cx, house.o.y - cy);
}
export function standingHouse(g, house, cx, cy, clock) {
  const ctx = g.ctx, L = LOOKS[house.look], o = house.o, out = [];
  WALLS.forEach(([x, y, w, h], i) => out.push({ id: `wall ${i}`, y: o.y + y + h, draw: () => blow(ctx, halfWall(house.look, w, h), o.x + x - 3 - cx, o.y + y - 93 - cy) }));
  furnish(house.seed).forEach(([kind, x, y, w, h], i) => {
    const [frames, up] = thing(house.look, kind, w, h);
    out.push({ id: `piece ${i}`, y: o.y + y + h, draw: () => blow(ctx, frames[(Math.floor(clock / 9) + i) % 3], o.x + x - 4 * P - cx, o.y + y - up * P - cy) });
  });
  folkOf(house).forEach((f, i) => out.push({ id: `folk ${i}`, y: f.y, draw: () => resident(g, house, f, i, cx, cy, clock) }));
  [14, 174, 214, 374, 414, 574].forEach((ax, i) => out.push({ id: `family ${i}`, y: o.y + 190, draw: () => family(g, house, ax, i, cx, cy) }));
  const e = exitOf(house);
  out.push({ id: 'way out', y: o.y + 196, draw: () => {
    const x = e.x - cx - 48, y = e.y - cy - 15;
    g.color(22, 12, 20); g.fill(x - 3, y - 3, 102, 36);
    ctx.fillStyle = L.cloth; ctx.fillRect(x, y, 96, 30);
    ctx.fillStyle = L.trim; for (let i = 0; i < 96; i += 9) { ctx.fillRect(x + i + 3, y + 3, 3, 3); ctx.fillRect(x + i + 3, y + 24, 3, 3); }
    g.text('WAY OUT', Math.round(e.x - cx - textWidth('WAY OUT', 2) / 2), y + 8, 2, rgb(255, 250, 235));
  } });
  return out;
}
export function shadeHouse(g, house) {
  const name = LOOKS[house.look].name, wide = textWidth(name, 3) + 24;
  g.color(22, 12, 20); g.fill(Math.round((W - wide) / 2), H - 48, wide, 34);
  g.text(name, Math.round((W - textWidth(name, 3)) / 2), H - 40, 3, rgb(255, 226, 150));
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
