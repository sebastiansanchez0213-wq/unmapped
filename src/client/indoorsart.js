// Inside the walk-in buildings: the floor, the walls, the furniture of each kind of room and whoever is at home, all
// painted small, one dot at a time, and blown up so that every dot shows. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { AW, AH, P, RW, FLOOR_Y, UP, DOWN, planOf, thingsOf, stairOf, folkOf, exitOf, spot, inHouse } from '../sim/indoors.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { frame } from './gameart.js';
import { shadow } from './planetdraw.js';
import { lacunari } from './towns/os3sprites.js';
import { rayfolk } from './towns/os3rayfolk.js';

const LOOKS = {
  bone: { wall: '#a8645a', floor: '#96704c', trim: '#e4d4b0', wood: '#a87448', dark: '#5a3424', cloth: '#a8304a', cloth2: '#2f8a80' },
  honey: { wall: '#b8781c', floor: '#a8702c', trim: '#ffe084', wood: '#c08838', dark: '#6a421a', cloth: '#4c70b8', cloth2: '#c85c70' },
};
// some kinds of room keep their own colours, whatever world they are on
const OWN = { library: { wall: '#4a3070', floor: '#6a3c48', trim: '#e8b23c', cloth: '#4a2478' }, smithy: { wall: '#5a4a56', floor: '#6a5a58', trim: '#8a7c74' }, chapel: { wall: '#3c3858', floor: '#5c5268', trim: '#e8b23c' }, bath: { wall: '#2f6a74', floor: '#7a8a90', trim: '#d8e8e0' }, trial: { wall: '#4a1c28', floor: '#4a3c44', trim: '#c89a34', cloth: '#8a1c2c' } };
const lookOf = house => ({ ...LOOKS[house.look], ...OWN[house.kind] });

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Darker toward a warm violet, lighter toward cream. */
const tone = (c, k) => { const to = k < 0 ? [34, 14, 48] : [255, 246, 214], a = Math.abs(k); return '#' + hex(c).map((v, i) => Math.round(v + (to[i] - v) * a).toString(16).padStart(2, '0')).join(''); };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** A brush that paints single dots on a canvas, its top left standing at (ox, oy) of the room. */
function brush(c, ox, oy) {
  const dot = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x) - ox, Math.round(y) - oy, 1, 1); };
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x) - ox, Math.round(y) - oy, Math.round(w), Math.round(h)); };
  // a shaped part: lit top left, shaded bottom right, with its own dark outline
  const part = (has, [x0, y0, x1, y1], col, tex) => {
    const at = (x, y) => has(x + 0.5, y + 0.5);
    for (let y = Math.floor(y0) - 1; y <= y1 + 1; y++) for (let x = Math.floor(x0) - 1; x <= x1 + 1; x++) {
      if (at(x, y)) {
        let q = tex ? tex(x, y, col) : col;
        if (!at(x - 2, y - 2)) q = tone(q, 0.3); else if (!at(x + 2, y + 2)) q = tone(q, -0.3); else if (!at(x + 5, y + 4)) q = tone(q, -0.14);
        dot(x, y, q);
      } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) dot(x, y, tone(col, -0.66));
    }
  };
  const box = (x, y, w, h, col, tex) => part((px, py) => px > x && px < x + w && py > y && py < y + h, [x, y, x + w, y + h], col, tex);
  const blob = (x, y, rx, ry, col, tex) => part((px, py) => ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 <= 1, [x - rx, y - ry, x + rx, y + ry], col, tex);
  const line = (x0, y0, x1, y1, col, w = 1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) rect(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col); };
  return { dot, rect, box, blob, line };
}

const planks = (x, y, c) => (x % 7 === 0 ? tone(c, -0.28) : x % 7 === 1 ? tone(c, 0.1) : (y * 7 + Math.floor(x / 7) * 13) % 37 === 0 ? tone(c, -0.3) : c);
const stones = (x, y, c) => { const row = Math.floor(y / 7), bx = (x + (row % 2) * 7) % 14; return y % 7 === 0 || bx === 0 ? tone(c, -0.35) : y % 7 === 1 || bx === 1 ? tone(c, 0.14) : c; };

/** How far above the ground it covers each thing reaches. */
const TALL = { hearth: 40, shelf: 44, table: 16, stool: 6, chest: 10, barrel: 14, crate: 10, plant: 26, stove: 46, bed: 14, armchair: 20, counter: 14, nightstand: 16, desk: 24, globe: 24, telescope: 34, well: 18, forge: 56, anvil: 14, rack: 46, candles: 34, altar: 24, pew: 14, slate: 44, pool: 6 };

const PIECE = {
  hearth(b, L, x, y, w, h) { b.box(x + 4, y - 34, w - 8, 34, '#7a6670', stones); b.box(x, y - 8, w, h + 8, '#7a6670', stones); b.box(x - 3, y - 36, w + 6, 6, '#a892a0'); b.rect(x + 12, y - 14, w - 24, h + 12, '#140a10'); b.blob(x + w / 2, y + 4, 11, 10, '#ff7a2c'); b.blob(x + w / 2, y + 7, 6, 6, '#ffe06a'); b.box(x + 13, y + h - 6, w - 26, 4, '#4a2a1e'); b.box(x + 8, y - 44, 5, 8, L.cloth); b.box(x + w - 16, y - 42, 8, 6, L.cloth2); },
  stove(b, L, x, y, w, h) { b.box(x + w / 2 - 4, y - 46, 8, 34, '#4a4252'); b.box(x, y - 14, w, h + 13, '#565064'); b.box(x - 2, y - 17, w + 4, 5, '#7a7488'); b.rect(x + 8, y - 6, w - 16, 10, '#140a10'); b.rect(x + 10, y - 2, w - 20, 5, '#ff8a2c'); b.blob(x + 9, y - 21, 6, 4, '#8a8298'); b.rect(x + w - 12, y - 24, 6, 7, '#c0946a'); },
  shelf(b, L, x, y, w, h, kind) {
    b.box(x, y - 42, w, h + 42, L.dark);
    for (let r = 0; r < 3; r++) {
      const by = y - 39 + r * 14; b.rect(x + 2, by, w - 4, 12, '#241018');
      for (let i = x + 3, k = 0; i < x + w - 5; k++) {
        const col = ['#a83a38', '#3f7a74', '#d9a93c', '#6e2a4a', '#4a6a86', '#7aa85a'][(k * 5 + r * 2 + x) % 6];
        if (kind === 'jars') { b.blob(i + 3, by + 8, 3, 4, col); b.rect(i + 2, by + 3, 3, 2, L.trim); i += 8; } else { const bw = 2 + ((k + r) % 3), tall = 7 + ((k * 3 + r) % 4); b.rect(i, by + 12 - tall, bw, tall, col); b.rect(i, by + 14 - tall, bw, 1, L.trim); i += bw + 1; }
      }
      b.rect(x + 2, by + 12, w - 4, 2, L.wood);
    }
    b.box(x - 2, y - 45, w + 4, 4, L.wood);
  },
  table(b, L, x, y, w, h) { for (const i of [3, w - 7]) b.box(x + i, y + 2, 4, h - 2, L.dark); b.box(x, y - 8, w, 14, L.wood, planks); b.box(x + 10, y - 13, 5, 7, L.trim); b.blob(x + w / 2, y - 3, 7, 3, L.trim); b.blob(x + w / 2, y - 6, 4, 3, '#c87840'); b.rect(x + w - 14, y - 12, 2, 7, '#f4ead2'); b.rect(x + w - 14, y - 15, 2, 3, '#ffc457'); },
  desk(b, L, x, y, w, h) { for (const i of [3, w - 7]) b.box(x + i, y + 2, 4, h - 2, L.dark); b.box(x, y - 8, w, 14, L.wood, planks); b.box(x + 12, y - 13, 20, 8, '#f1e4c8'); b.line(x + 22, y - 13, x + 22, y - 6, '#8a6a5a'); b.box(x + w - 30, y - 14, 14, 9, L.cloth2); b.rect(x + w - 9, y - 18, 2, 12, '#f4ead2'); b.rect(x + w - 9, y - 21, 2, 3, '#ffc457'); },
  stool(b, L, x, y, w, h) { for (const i of [1, w - 4]) b.box(x + i, y, 3, h, L.dark); b.box(x, y - 5, w, 7, L.wood); },
  chest(b, L, x, y, w, h) { b.box(x, y - 3, w, h + 2, L.wood, planks); b.box(x + 1, y - 9, w - 2, 8, tone(L.wood, -0.12)); for (const i of [3, w - 6]) b.box(x + i, y - 9, 3, h + 8, '#8a8298'); b.box(x + w / 2 - 3, y - 2, 6, 7, '#e8b23c'); },
  barrel(b, L, x, y, w, h) { b.blob(x + w / 2, y + h / 2 - 7, w / 2 + 1, h / 2 + 8, L.wood, planks); for (const j of [-11, 0]) b.rect(x + 1, y + j, w - 2, 2, '#565064'); b.blob(x + w / 2, y - 12, w / 2 - 2, 3, tone(L.wood, -0.2)); },
  crate(b, L, x, y, w, h) { b.box(x, y - 10, w, h + 9, L.wood, planks); b.box(x, y - 10, w, 4, L.dark); b.box(x, y + h - 5, w, 4, L.dark); b.line(x + 3, y - 5, x + w - 5, y + h - 8, L.dark, 3); },
  plant(b, L, x, y, w, h) { b.box(x + 2, y, w - 4, h - 1, '#a8583a'); b.box(x + 1, y - 3, w - 2, 4, '#c87850'); b.blob(x + 4, y - 11, 6, 8, '#4a8a4a'); b.blob(x + w - 4, y - 13, 6, 9, '#3a7a48'); b.blob(x + w / 2, y - 19, 5, 8, '#6aa85a'); },
  bed(b, L, x, y, w, h) { b.box(x, y - 14, w, 16, L.dark, planks); b.box(x + 1, y - 2, w - 2, h - 4, '#e8d8c0'); b.box(x + 6, y + 2, w - 12, 11, '#fff4dc'); b.box(x + 1, y + 17, w - 2, h - 23, L.cloth, (i, j, c) => ((i + j) % 9 === 0 || (i - j + 900) % 9 === 0 ? tone(c, 0.2) : c)); b.rect(x + 1, y + 17, w - 2, 3, '#f1e4c8'); b.box(x, y + h - 7, w, 7, L.dark); },
  nightstand(b, L, x, y, w, h) { b.box(x, y - 2, w, h + 1, L.wood, planks); b.rect(x + w / 2 - 1, y + 4, 3, 2, '#e8b23c'); b.rect(x + w / 2 - 1, y - 9, 2, 7, '#f4ead2'); b.rect(x + w / 2 - 1, y - 12, 2, 3, '#ffc457'); },
  armchair(b, L, x, y, w, h) { b.box(x + 3, y - 20, w - 6, 24, L.cloth); b.box(x, y - 8, 8, h + 6, tone(L.cloth, -0.12)); b.box(x + w - 8, y - 8, 8, h + 6, tone(L.cloth, -0.12)); b.box(x + 6, y - 1, w - 12, h - 3, tone(L.cloth, 0.08)); for (const i of [2, w - 6]) b.box(x + i, y + h - 3, 4, 4, L.dark); },
  counter(b, L, x, y, w, h) { b.box(x, y - 8, w, h + 8, L.dark, planks); b.box(x - 4, y - 13, w + 8, 8, L.wood); for (let i = 14; i < w - 10; i += 22) { b.rect(x + i, y - 19, 5, 7, '#c0946a'); b.rect(x + i, y - 19, 5, 2, '#fff4dc'); b.rect(x + i + 5, y - 17, 2, 3, '#c0946a'); } },
  globe(b, L, x, y, w, h) { const m = x + w / 2; b.box(m - 9, y + h - 4, 18, 4, '#c89a34'); b.box(m - 2, y - 2, 4, h - 2, '#c89a34'); b.blob(m, y - 12, 12, 12, '#3a8ab0', (i, j, c) => ((i * 3 + j * 5) % 17 < 6 ? '#7aa85a' : c)); b.line(m - 13, y - 5, m + 11, y - 22, '#e8b23c', 2); },
  // a brass telescope on three legs, pointed up out of the window
  telescope(b, L, x, y, w, h) {
    const px = x + 14, py = y - 14;
    for (const [dx, dy] of [[-11, h], [2, h + 1], [13, h - 2]]) b.line(px, py + 4, px + dx, y + dy - 3, L.dark, 3);
    for (let k = -10; k <= 20; k++) { const cx = px + k, cy = py - k * 0.6, r = k < -4 ? 2 : k < 9 ? 4 : 5; b.rect(cx, cy - r - 1, 1, r * 2 + 2, '#4a3214'); b.rect(cx, cy - r, 1, r * 2, k === -4 || k === 9 || k > 18 ? '#f8dc78' : '#c89a34'); b.rect(cx, cy - r + 1, 1, 2, '#ffe9a0'); }
    b.blob(px + 22, py - 13, 3, 5, '#8fd8e8'); b.blob(px, py + 2, 4, 4, '#8a6a24');
  },
  // the gallery's opening: a rail round a hole you look down through, at the room below
  well(b, L, x, y, w, h) {
    b.box(x, y, w, h, '#c89a34'); b.rect(x + 3, y + 3, w - 6, h - 6, '#160a1c'); b.rect(x + 12, y + 14, w - 24, h - 17, '#4a2478'); b.rect(x + 12, y + 14, w - 24, 2, '#e8b23c'); b.box(x + w / 2 - 22, y + 24, 44, 14, '#8a5a34', planks); b.rect(x + w / 2 + 12, y + 18, 2, 8, '#f4ead2'); b.rect(x + w / 2 + 12, y + 15, 2, 3, '#ffc457');
    for (const rail of [y - 14, y + h - 14]) { for (let i = 0; i <= w - 4; i += 10) b.box(x + i, rail, 4, 15, '#d9a93c'); b.box(x - 1, rail - 2, w + 2, 4, '#ffd86a'); }
  },
  forge(b, L, x, y, w, h) { b.box(x + 16, y - 56, w - 32, 34, '#6a4a48', stones); b.box(x, y - 24, w, h + 23, '#5a4a52', stones); b.box(x - 3, y - 28, w + 6, 6, '#8a7c88'); b.rect(x + 8, y - 16, w - 16, 20, '#1c0e14'); b.blob(x + w / 2, y - 2, 18, 9, '#ff7a2c'); b.blob(x + w / 2, y + 1, 10, 5, '#ffe06a'); for (let i = 0; i < 6; i++) b.blob(x + 14 + i * 7, y + 4, 3, 2, '#3a2a30'); },
  anvil(b, L, x, y, w, h) { b.box(x + 9, y + 1, w - 18, h - 1, '#4a3424', planks); b.box(x + 11, y - 6, w - 22, 9, '#565064'); b.box(x + 3, y - 14, w - 6, 9, '#8a88a0'); b.blob(x + 3, y - 10, 5, 3, '#8a88a0'); b.line(x + 18, y - 18, x + 30, y - 24, L.wood, 2); b.box(x + 14, y - 21, 8, 6, '#a8a6bc'); },
  rack(b, L, x, y, w, h) { b.box(x, y - 44, w, 5, L.dark); b.box(x, y - 12, w, 4, L.dark); for (let i = 6; i < w - 6; i += 13) { b.line(x + i, y - 40, x + i, y + h - 2, L.wood, 2); if ((i / 13 | 0) % 2) b.box(x + i - 4, y - 40, 10, 7, '#a8a6bc'); else b.box(x + i - 3, y - 41, 8, 13, '#8a88a0'); } },
  candles(b, L, x, y, w, h) { b.box(x + 5, y - 20, 4, h + 18, '#c89a34'); b.box(x, y + h - 4, w, 4, '#c89a34'); b.box(x - 1, y - 23, w + 2, 4, '#e8b23c'); for (const i of [0, 5, 10]) { b.rect(x + i + 1, y - 31, 2, 8, '#f4ead2'); b.rect(x + i + 1, y - 34, 2, 3, '#ffc457'); } },
  altar(b, L, x, y, w, h) { b.box(x, y - 10, w, h + 9, '#7a6670', stones); b.box(x - 4, y - 14, w + 8, 7, '#a892a0'); b.box(x + w / 2 - 9, y - 14, 18, h + 8, L.cloth); b.rect(x + w / 2 - 1, y - 6, 3, 10, '#e8b23c'); b.rect(x + w / 2 - 4, y - 3, 9, 3, '#e8b23c'); b.blob(x + w / 2, y - 19, 6, 5, '#e8b23c'); },
  pew(b, L, x, y, w, h) { b.box(x, y - 12, w, 11, L.wood, planks); b.box(x, y, w, h - 1, L.dark); for (const i of [-3, w - 3]) b.box(x + i, y - 14, 6, h + 13, L.dark); },
  slate(b, L, x, y, w, h) { b.box(x, y - 44, w, 32, L.wood); b.rect(x + 3, y - 41, w - 6, 26, '#1e3a34'); for (let i = 0; i < 3; i++) for (let k = x + 8; k < x + w - 14 - i * 9; k += 9) b.line(k, y - 36 + i * 8, k + 2 + (k % 5), y - 34 + i * 8 - (k % 3), '#e8f0e0'); b.box(x + 4, y - 13, w - 8, 4, L.dark); },
  pool(b, L, x, y, w, h) { b.box(x - 4, y - 4, w + 8, h + 6, '#c8d0c8', stones); b.rect(x + 2, y + 2, w - 4, h - 6, '#1c5c78'); b.rect(x + 4, y + 8, w - 8, h - 14, '#2c88a0'); for (let i = 0; i < 14; i++) b.rect(x + 6 + (i * 37) % (w - 18), y + 8 + (i * 23) % (h - 16), 7, 1, '#a8e8e8'); },
};

// ---- the floor, the walls, the rugs and the dark openings: one picture to a room ----

function window_(b, L, x, y) { b.box(x - 3, y - 3, 28, 34, L.dark); b.rect(x, y, 22, 28, '#1c2858'); for (let i = 0; i < 10; i++) b.dot(x + 1 + (i * 13) % 20, y + 1 + (i * 7) % 24, '#f8ecd4'); b.rect(x + 11, y, 1, 28, L.wood); b.rect(x, y + 14, 22, 1, L.wood); b.box(x - 5, y + 30, 32, 4, L.trim); }
function rug(b, x, y, w, h, c) { b.rect(x, y, w, h, '#e8b23c'); b.rect(x + 2, y + 2, w - 4, h - 4, tone(c, -0.25)); b.rect(x + 4, y + 4, w - 8, h - 8, c); for (let i = 9; i < w - 9; i += 11) { b.rect(x + i, y + h / 2 - 2, 4, 4, '#e8b23c'); b.rect(x + i + 1, y + h / 2 - 1, 2, 2, c); } }
const RUGS = { home: [[58, 100, 96, 50]], loft: [[58, 96, 110, 52]], inn: [[24, 96, 66, 36]], library: [[84, 104, 136, 60]], smithy: [], shop: [[108, 124, 76, 34]], chapel: [[136, 86, 50, 90]], school: [], hall: [[96, 132, 128, 36]], bath: [[140, 96, 40, 70]], trial: [[100, 92, 120, 76]] };
const WINDOWS = { home: [[168, 20], [252, 20]], loft: [[150, 20], [232, 20]], inn: [[80, 20], [200, 20]], library: [[232, 20]], smithy: [[96, 20], [230, 20]], shop: [[232, 20]], chapel: [[40, 20], [80, 20], [218, 20], [258, 20]], school: [[76, 20], [200, 20]], hall: [[60, 20], [108, 20], [200, 20], [240, 20]], bath: [[76, 20], [222, 20]], trial: [[130, 20], [168, 20]] };

const rooms = new Map();
function ground(house) {
  const L = lookOf(house), key = `${house.look} ${house.kind} ${house.floor}`;
  if (rooms.has(key)) return rooms.get(key);
  const c = canvas(AW, AH), b = brush(c.getContext('2d'), 0, 0);
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    let col;
    if (y < FLOOR_Y) {
      const row = Math.floor(y / 6), bx = (x + (row % 2) * 6) % 12;
      col = house.kind === 'library' ? (x % 18 === 0 ? tone(L.wall, -0.2) : x % 18 === 9 && y % 14 === 6 ? L.trim : L.wall)
        : y % 6 === 0 || bx === 0 ? tone(L.wall, -0.26) : (x * 7 + y * 3) % 31 === 0 ? tone(L.wall, 0.12) : L.wall;
    } else {
      const row = Math.floor((y - FLOOR_Y) / 9), bx = (x + row * 27) % 52;
      col = (y - FLOOR_Y) % 9 === 0 || bx === 0 ? tone(L.floor, -0.3) : (y - FLOOR_Y) % 9 === 1 ? tone(L.floor, 0.12) : (x * 7 + y * 3) % 41 === 0 ? tone(L.floor, -0.14) : L.floor;
    }
    b.dot(x, y, col);
  }
  b.rect(0, 0, AW, 5, '#2a1620'); b.rect(0, 5, AW, 2, L.trim); b.rect(0, FLOOR_Y - 4, AW, 4, L.trim); b.rect(0, FLOOR_Y, AW, 3, '#2a1620');
  for (const x of [0, AW - 8]) { b.rect(x, 0, 8, AH, '#3a2028'); b.rect(x ? x : 7, 0, 1, AH, L.trim); }
  b.rect(0, AH - 4, AW, 4, '#3a2028');
  for (const [x, y] of WINDOWS[house.kind]) window_(b, L, x, y);
  for (const [x, y, w, h] of RUGS[house.kind]) rug(b, x, y, w, h, L.cloth);
  const stair = stairOf(house);
  if (stair) { // a plain dark rectangle that fades to black
    const [x, y, w, h] = stair.box, up = stair === UP;
    b.rect(x - 5, y - 5, w + 10, h + (up ? 5 : 10), '#2a1620'); b.rect(x - 4, y - 4, w + 8, h + (up ? 4 : 8), up ? L.trim : L.wood);
    for (let j = 0; j < h; j++) { const k = Math.min(1, (up ? 1 - j / h : j / h) * 1.5); b.rect(x, y + j, w, 1, '#' + [106, 68, 48].map(v => Math.round(v * (1 - k)).toString(16).padStart(2, '0')).join('')); if (j % 9 === 0 && k < 0.7) b.rect(x + 2, y + j, w - 4, 1, tone(L.wood, -k)); }
  }
  if (!house.floor) { b.rect(140, AH - 14, 40, 14, L.dark); b.rect(143, AH - 11, 34, 11, L.cloth); for (let i = 146; i < 175; i += 7) b.rect(i, AH - 8, 3, 3, L.trim); }
  rooms.set(key, c);
  return c;
}

const things = new Map();
/** One piece on its own, so that you can walk behind it: [its picture, where its top left goes in the room]. */
function thing(house, [kind, x, y, w, h, more]) {
  const key = `${house.look} ${house.kind} ${kind} ${x} ${y} ${more}`;
  if (things.has(key)) return things.get(key);
  const left = x - 12, top = y - TALL[kind] - 10, c = canvas(w + 24, h + TALL[kind] + 18), ctx = c.getContext('2d');
  if (kind !== 'well' && kind !== 'pool') { ctx.fillStyle = '#00000050'; ctx.fillRect(13, TALL[kind] + 10 + h - 2, w, 5); }
  PIECE[kind](brush(ctx, left, top), lookOf(house), x, y, w, h, more);
  const made = [c, left, top];
  things.set(key, made);
  return made;
}
/** A small picture blown up, its dots kept square. */
const blow = (ctx, img, x, y) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(x), Math.round(y), img.width * P, img.height * P); };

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

export function paintHouse(g, house, cx, cy) {
  g.color(14, 8, 14); g.fill(0, 0, W, H);
  blow(g.ctx, ground(house), house.o.x - cx, house.o.y - cy);
}
export function standingHouse(g, house, cx, cy, clock) {
  const ctx = g.ctx, o = house.o, out = [];
  thingsOf(house).forEach((piece, i) => {
    const [img, left, top] = thing(house, piece);
    out.push({ id: `piece ${i}`, y: o.y + (piece[2] + (piece[0] === 'well' || piece[0] === 'pool' ? 0 : piece[4])) * P, draw: () => blow(ctx, img, o.x + left * P - cx, o.y + top * P - cy) });
  });
  folkOf(house).forEach((f, i) => out.push({ id: `folk ${i}`, y: f.y, draw: () => resident(g, house, f, i, cx, cy, clock) }));
  const label = (text, at, lift) => { const p = spot(house, at), wide = textWidth(text, 2) + 12, x = Math.round(p.x - cx - wide / 2), y = Math.round(p.y - cy + lift); g.color(217, 169, 60); g.fill(x, y, wide, 22); g.color(28, 16, 24); g.fill(x + 2, y + 2, wide - 4, 18); g.text(text, x + 6, y + 4, 2, rgb(255, 232, 176)); };
  const stair = stairOf(house);
  if (stair) out.push({ id: 'stair', y: o.y + 1, draw: () => label(stair === UP ? 'E  GO UP' : 'E  GO DOWN', stair.at, stair === UP ? -28 : -44) });
  if (!house.floor) out.push({ id: 'way out', y: o.y + 2, draw: () => label('WAY OUT', [160, 166], -26) });
  return out;
}
let seen = '', since = 0;
export function shadeHouse(g, house, clock = 0) {
  const key = `${house.o.x} ${house.o.y} ${house.floor}`;
  if (key !== seen) { seen = key; since = clock; }
  const dark = 1 - (clock - since) / 24; // you come in out of the black
  if (dark > 0 && dark <= 1) { g.color(0, 0, 0, Math.round(dark * 255)); g.fill(0, 0, W, H); }
  const name = planOf(house).name + (planOf(house).floors.length > 1 ? (house.floor ? '  -  UPSTAIRS' : '  -  GROUND FLOOR') : ''), wide = textWidth(name, 2) + 20;
  g.color(22, 12, 20); g.fill(Math.round((W - wide) / 2), H - 30, wide, 24);
  g.text(name, Math.round((W - textWidth(name, 2)) / 2), H - 25, 2, rgb(255, 226, 150));
}

/** A planet's art, swapped for the house's while the one looking is inside. */
export function indoorsOf(art) {
  return {
    ...art,
    paint: (g, ws, cx, cy, clock, viewer) => (inHouse(viewer) ? paintHouse(g, viewer.house, cx, cy) : art.paint?.(g, ws, cx, cy, clock, viewer)),
    standing: (g, ws, cx, cy, clock, viewer, keep) => (inHouse(viewer) ? standingHouse(g, viewer.house, cx, cy, clock) : art.standing?.(g, ws, cx, cy, clock, viewer, keep) ?? []),
    shade: (g, ws, x, y, clock, player) => (inHouse(player) ? shadeHouse(g, player.house, clock) : art.shade?.(g, ws, x, y, clock, player)),
    under: (g, o, ...rest) => (inHouse(o) ? undefined : art.under?.(g, o, ...rest)),
    over: (g, o, ...rest) => (inHouse(o) ? undefined : art.over?.(g, o, ...rest)),
  };
}
