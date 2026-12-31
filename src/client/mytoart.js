// THE MYTOCHORPSIS: Stormloom's people. They walk upright, have no arms, wear two antennae, and half of each of them
// is wing: four of them, two a side, all in pastels. They only stroll about (nothing here changes the game), so each
// one's walk is worked out from the clock and is the same on every screen. All square pixels, three dots to one.

import { groundAt, POND } from '../sim/stormloom.js';
import { hash } from '../sim/smallplanet.js';
import { sfx } from './audio.js';
import { wooldrake } from './mountart.js';

const WOOLDRAKES = false; // off until the Wooldrake's picture is approved
const S = 3, GW = 33, GH = 33, MID = 16, CELL = 300;
// [wing, wing light, markings, skin, outline]
const DYES = [
  ['#ffc4dd', '#ffe6f1', '#c9a6f0', '#f6e6f6', '#7a4a80'], ['#bfe0ff', '#e6f4ff', '#ffb8d0', '#eef0ff', '#46587e'],
  ['#c8f5d0', '#ecfff0', '#9fd4f5', '#eefbf2', '#3e6e62'], ['#fff0b0', '#fffbe0', '#ffbf98', '#fff6e2', '#86623c'],
  ['#dcc8ff', '#f2e9ff', '#a8ead8', '#f4eefc', '#54447e'], ['#ffd2bc', '#ffece2', '#fff0a8', '#fdefe8', '#82504c'],
  ['#b8f0ee', '#e4fffd', '#e0c0fa', '#eefcfc', '#386a76'],
];

const made = new Map();
/** One picture of one of them: `dye`, `open` (0 to 2, how far the wings are spread), `step` (0 to 3), seen from behind or not. */
export const DYE_COUNT = 7;
export function picture(dye, open, step, back, shape) {
  const key = `${dye}${open}${step}${back}${shape}`;
  if (made.has(key)) return made.get(key);
  const [wing, light, mark, skin, edge] = DYES[dye];
  const grid = Array.from({ length: GH }, () => Array(GW).fill(null));
  const put = (x, y, c) => { if (x >= 0 && x < GW && y >= 0 && y < GH) grid[y][x] = c; };
  const oval = (cx, cy, rx, ry, c, tilt = 0) => {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const dx = x - cx, dy = y - cy, u = dx * Math.cos(tilt) + dy * Math.sin(tilt), v = dy * Math.cos(tilt) - dx * Math.sin(tilt);
      if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) grid[y][x] = c;
    }
  };
  const k = [0.6, 0.82, 1][open];
  for (const s of [-1, 1]) { // the four wings, behind everything else: each a bunch of soft round lobes, like a cushion
    const wings = [ // [across from the middle, down, radius], lower wing first so the upper one laps over it
      [[4.5, 21.5, 3.6], [6.6, 23.5, 3.4], [5, 25.5, 3], [3, 23, 2.8]],
      [[5.5, 13, 4.6], [9.6, 9.5, 4.6], [11, 13.5, 4.2], [8.4, 16, 3.6], [4.5, 9.5 + (shape === 1 ? 2 : 0), 3.2], [10.5, 6.5 + (shape === 2 ? -1 : 0), shape === 1 ? 2.4 : 3.2]],
    ];
    for (const lobes of wings) {
      const at = lobes.map(([x, y, r]) => [MID + s * (1.5 + (x - 1.5) * k), y, r, Math.max(1.2, r * (0.45 + 0.55 * k))]);
      for (const [x, y, ry, rx] of at) oval(x, y, rx + 0.9, ry + 0.9, edge); // rimmed round the whole bunch
      for (const [x, y, ry, rx] of at) oval(x, y, rx, ry, wing);
      for (const [x, y, ry, rx] of at) oval(x - rx * 0.22, y - ry * 0.28, rx * 0.55, ry * 0.5, light); // each lobe catches the light: puffy
      const [x, y, ry, rx] = at[1];
      oval(x, y + ry * 0.15, rx * 0.36, ry * 0.36, mark); put(Math.round(x), Math.round(y), '#ffffff');
    }
  }
  // thin legs: one lifts, then the other
  for (const s of [-1, 1]) {
    const up = (step === 1 && s < 0) || (step === 3 && s > 0) ? 2 : 0, x = MID + s;
    for (let y = 22; y <= 30 - up; y++) { put(x, y, skin); put(x + s, y, edge); }
    put(x, 31 - up, edge); put(x + s, 31 - up, edge);
  }
  put(MID, 25, edge); for (let y = 26; y <= 30; y++) put(MID, y, null);
  // a slim body in a little wrap of the marking colour, and a small smooth head: they have no faces
  oval(MID, 18, 2.4, 6, edge); oval(MID, 18, 1.5, 5.2, skin);
  oval(MID, 19.5, 1.5, 2.4, mark); put(MID, 17, wing); put(MID, 19, light); put(MID, 21, wing);
  oval(MID, 10, 3.4, 4.2, edge); oval(MID, 10, 2.5, 3.3, skin);
  oval(MID - 0.8, 8.8, 1.1, 1.4, '#ffffff');
  if (back) oval(MID, 9, 2.2, 2.2, mark);
  // two antennae, curling out, with a bead at each tip
  for (const s of [-1, 1]) {
    [[1, 6], [1, 5], [2, 4], [2, 3], [3, 2], [4, 1], [5, 1]].forEach(([x, y]) => put(MID + s * x, y, edge));
    oval(MID + s * 6, 2, 1.3, 1.3, edge); put(MID + s * 6, 2, mark);
  }
  const c = Object.assign(document.createElement('canvas'), { width: GW * S, height: GH * S }), ctx = c.getContext('2d');
  grid.forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(x * S, y * S, S, S); } }));
  made.set(key, c);
  return c;
}

const dry = (x, y) => groundAt(x, y, 70) && ((x - POND.x) / (POND.rx + 60)) ** 2 + ((y - POND.y) / (POND.ry + 60)) ** 2 > 1;
/** Where the one that lives in square (i, j) is at `clock`, or null if nobody lives there. */
function whereIs(i, j, clock) {
  const hx = (i + 0.2 + hash(i, j, 71) * 0.6) * CELL, hy = (j + 0.2 + hash(i, j, 72) * 0.6) * CELL;
  if (!dry(hx, hy)) return null;
  const goal = n => {
    const x = hx + (hash(i, j, n * 2 + 100) - 0.5) * 230, y = hy + (hash(i, j, n * 2 + 101) - 0.5) * 170;
    return dry(x, y) ? [x, y] : [hx, hy];
  };
  const t = clock + Math.floor(hash(i, j, 73) * 4000), n = Math.floor(t / 340), u = Math.min(1, (t % 340) / 220);
  const [ax, ay] = goal(n % 997), [bx, by] = goal((n + 1) % 997), e = u * u * (3 - 2 * u);
  return { x: ax + (bx - ax) * e, y: ay + (by - ay) * e, moving: u < 1 && Math.hypot(bx - ax, by - ay) > 4, dx: bx - ax, dy: by - ay };
}

let chirped = 0;
/** Everyone in sight, each as a thing standing on the ground (y-sorted with the rest). */
export function mytochorpsis(g, cx, cy, W, H, clock, viewer, more = []) { // more: things they have to say just now
  const ctx = g.ctx, out = [];
  for (let j = Math.floor((cy - 200) / CELL); j <= (cy + H + 260) / CELL; j++) for (let i = Math.floor((cx - 200) / CELL); i <= (cx + W + 200) / CELL; i++) {
    const p = whereIs(i, j, clock);
    if (!p) continue;
    const seed = Math.floor(hash(i, j, 74) * 100000);
    out.push({ id: `myto${i},${j}`, y: p.y, draw: () => {
      const near = viewer && Math.hypot(viewer.x - p.x, viewer.y - p.y) < 130;
      const beat = Math.sin(clock * (near ? 0.32 : p.moving ? 0.16 : 0.05) + seed);
      const open = beat > 0.35 ? 2 : beat > -0.45 ? 1 : 0, step = p.moving ? Math.floor(clock / 9 + seed) % 4 : 0;
      const back = p.moving && p.dy < 0 && Math.abs(p.dy) > Math.abs(p.dx);
      const img = picture(seed % DYES.length, open, step, back, (seed >> 3) % 3);
      const x = Math.round((p.x - cx) / S) * S, y = Math.round((p.y - cy) / S) * S, hop = p.moving && step % 2 ? S : 0;
      if (WOOLDRAKES && seed % 3 === 0) { // some of them ride a Wooldrake, a cotton sheep-dragon, instead of walking
        wooldrake(ctx, x, y, clock + seed, p.moving ? p.dx < 0 : seed % 2 === 0, seed % DYES.length, p.moving);
        if (near && Math.hypot(viewer.x - p.x, viewer.y - p.y) < 80) g.label('MY WOOLDRAKE IS SHY. SHE LIKES YOU.', x, y - 100, 1, DYES[seed % DYES.length][1]);
        return;
      }
      ctx.fillStyle = 'rgba(40,26,60,0.25)'; ctx.fillRect(x - 15, y - 3, 30, 6); ctx.fillRect(x - 9, y - 6, 18, 12);
      ctx.drawImage(img, x - MID * S - 1, y - GH * S + 3 - hop);
      if (near && Math.hypot(viewer.x - p.x, viewer.y - p.y) < 80) {
        if (performance.now() - chirped > 9000) { chirped = performance.now(); sfx('glint', 45); }
        const words = [...more, 'OH! HELLO, SMALL ONE.', 'YOU HAVE NO WINGS AT ALL?', 'THE WIND IS KIND TODAY.', 'MIND THE VENTS.', 'WE ARE THE MYTOCHORPSIS.']; g.label(words[seed % words.length], x, y - GH * S - 14, 1, DYES[seed % DYES.length][1]);
      }
    } });
  }
  return out;
}
