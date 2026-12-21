// What the inside of a building looks like in the two cities, and the caverns under them. Square pixels, four tones.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { doorAt } from '../sim/warrooms.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { citizen } from './citizenart.js';

const P = 6;
const LOOK = {
  up: { wall: ['#fffdf0', '#efe2c4', '#d4c29c', '#8a7254'], floor: ['#e8d0a0', '#dcc08c', '#bc9c68'], wood: ['#d8a870', '#b88450', '#8c5c34', '#543418'], cloth: ['#c4e0ff', '#7ab0f0', '#4a80d0', '#28447c'], glow: '#fff4a0', stone: ['#f4f4ff', '#c8d0e8', '#98a4c4', '#545c84'], pool: ['#c4f0ff', '#78c4f0', '#4890cc'] },
  down: { wall: ['#806478', '#5c4458', '#40303e', '#1c1018'], floor: ['#5c4040', '#4c3236', '#34222a'], wood: ['#a06050', '#7c4038', '#582828', '#2c1014'], cloth: ['#ff8c68', '#d44034', '#981c28', '#480c18'], glow: '#ffb040', stone: ['#a89498', '#786468', '#524448', '#241a1e'], pool: ['#ffd858', '#ff8c24', '#d8500c'] },
};
const rnd = (a, b) => { let n = Math.imul((a | 0) + 7919, 374761393) ^ Math.imul((b | 0) + 104729, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export function paintRoom(g, r, cx, cy, clock, houseImage) {
  const c = g.ctx, L = LOOK[r.side], x0 = Math.round(r.x - cx), y0 = Math.round(r.y - cy), seed = r.b.id, cave = r.b.kind === 'hole';
  const box = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x0 + x), Math.round(y0 + y), Math.ceil(w), Math.ceil(h)); };
  c.fillStyle = r.side === 'up' ? '#2c2438' : '#0c060a';
  c.fillRect(0, 0, W, H);
  // the floor, in slabs
  box(L.floor[1], 0, 0, r.w, r.h);
  for (let j = 90; j < r.h; j += P * 5) for (let i = (j % 60 ? 0 : -30); i < r.w; i += P * 10) {
    const k = rnd(seed + i, j);
    box(k < 0.3 ? L.floor[0] : k > 0.82 ? L.floor[2] : L.floor[1], Math.max(0, i), j, Math.min(P * 10, r.w - Math.max(0, i)) - 3, Math.min(P * 5, r.h - j) - 3);
  }
  // the back wall
  box(cave ? L.stone[2] : L.wall[1], 0, 0, r.w, 90);
  for (let i = 0; i < r.w; i += P * (cave ? 4 : 8)) {
    if (cave) { const t = 18 + Math.floor(rnd(seed, i) * 8) * P; box(L.stone[3], i, 0, P * 3, t); box(L.stone[1], i, 0, P, t - P); box(L.stone[3], i + P, t, P, P * 2); } else { box(L.wall[2], i, 12, 3, 66); box(L.wall[0], i + 6, 12, 3, 66); }
  }
  box(L.wall[3], 0, 84, r.w, 6);
  box(L.wall[3], -12, -12, r.w + 24, 12);
  box(L.wall[3], -12, 0, 12, r.h); box(L.wall[3], r.w, 0, 12, r.h);
  box(L.wall[3], -12, r.h, r.w / 2 - 36, 14); box(L.wall[3], r.w / 2 + 48, r.h, r.w / 2 - 36, 14);
  // the way out
  box(L.wood[2], r.w / 2 - 48, r.h - 6, 96, 20); box(L.glow, r.w / 2 - 36, r.h, 72, 8);
  if (cave) for (let i = 0; i < 5; i++) box(L.stone[i % 2], r.w / 2 - 48 + i * 6, r.h + 8 + i * 10, 96 - i * 12, 8);
  // windows, or lamps underground
  if (!cave) for (let i = 70; i < r.w - 90; i += 170) { box(L.wall[3], i, 20, 54, 46); box(r.side === 'up' ? '#9ed8ff' : '#ff6a20', i + 6, 26, 42, 34); box('#ffffff', i + 9, 29, 12, 6); box(L.wall[3], i + 24, 26, 6, 34); }
  // a rug
  if (!cave) { const rw = Math.min(r.w - 160, 300), t = rnd(seed, 2) < 0.5 ? L.cloth : L.wood; box(t[3], (r.w - rw) / 2, r.h / 2 - 6, rw, 108); box(t[1], (r.w - rw) / 2 + 6, r.h / 2, rw - 12, 96); box(t[0], (r.w - rw) / 2 + 18, r.h / 2 + 12, rw - 36, 6); box(t[2], (r.w - rw) / 2 + 18, r.h / 2 + 78, rw - 36, 6); for (let i = 36; i < rw - 48; i += 48) { const a = (r.w - rw) / 2 + i; box(t[0], a + 6, r.h / 2 + 30, 6, 36); box(t[0], a - 6, r.h / 2 + 42, 30, 12); box(t[2], a + 6, r.h / 2 + 42, 6, 12); } for (let j = 0; j < 96; j += 12) { box(t[0], (r.w - rw) / 2 - 12, r.h / 2 + j, 12, 6); box(t[0], (r.w + rw) / 2, r.h / 2 + j, 12, 6); } }

  for (const f of [...r.furniture].sort((a, b) => a[2] + a[4] - b[2] - b[4])) piece(box, L, f, seed, clock, c, x0, y0, houseImage, r.side);
  // somebody lives here
  const folk = citizen(r.side, seed, Math.floor(clock / 5));
  if (folk && !cave) {
    const a = 60 + rnd(seed, 9) * (r.w - 220), b = 100 + rnd(seed, 10) * 40;
    c.imageSmoothingEnabled = false;
    c.drawImage(folk, Math.round(x0 + a), Math.round(y0 + b - 30), 75, 75);
  }
  if (cave) for (let i = 0; i < 26; i++) { const a = rnd(seed, 40 + i) * r.w, b = 100 + rnd(seed, 80 + i) * (r.h - 140) + Math.sin(clock * 0.03 + i) * 8; box(L.glow, a, b, 3, 3); }
}

function piece(box, L, [kind, x, y, w, h], seed, clock, c, x0, y0, houseImage, side) {
  const shade = () => box('rgba(10,4,12,0.28)', x + 6, y + h - 4, w, 12);
  const block = (t, a, b, m, n) => { box(t[3], a - 3, b - 3, m + 6, n + 6); box(t[1], a, b, m, n); box(t[0], a, b, m, 6); box(t[0], a, b, 6, n); box(t[2], a + m - 6, b, 6, n); box(t[2], a, b + n - 6, m, 6); };
  if (kind === 'hut') {
    const im = houseImage(side, seed * 100 + x, w, h);
    box('rgba(10,4,12,0.3)', x + 6, y + h - 6, w, 14);
    c.imageSmoothingEnabled = false;
    const k = Math.min(w / im.width, 170 / im.height);
    c.drawImage(im, Math.round(x0 + x + (w - im.width * k) / 2), Math.round(y0 + y + h - im.height * k), Math.round(im.width * k), Math.round(im.height * k));
    return;
  }
  if (kind === 'pool') { box(L.stone[3], x - 6, y - 6, w + 12, h + 12); box(L.pool[1], x, y, w, h); box(L.pool[2], x, y + h - 18, w, 18); for (let i = 0; i < 12; i++) box(L.pool[0], x + (rnd(seed, i) * (w - 30) + clock * 0.4) % (w - 30), y + 8 + rnd(seed, i + 20) * (h - 24), 24, 6); return; }
  shade();
  if (kind === 'bed') { block(L.wood, x, y - 10, w, h + 10); box('#fff8ec', x + 10, y, w - 20, 24); block(L.cloth, x + 8, y + 32, w - 16, h - 40); return; }
  if (kind === 'table') { block(L.wood, x, y - 14, w, h - 8); box(L.wood[3], x + 8, y + h - 20, 9, 20); box(L.wood[3], x + w - 17, y + h - 20, 9, 20); box(L.stone[0], x + w / 2 - 12, y - 24, 18, 18); box(L.glow, x + 16, y - 6, 18, 12); return; }
  if (kind === 'shelf') { block(L.wood, x, y - 50, w, h + 46); for (let row = 0; row < 3; row++) { box(L.wood[3], x + 6, y - 42 + row * 30, w - 12, 24); for (let i = 0; i < w - 24; i += 12) box([L.cloth[1], L.cloth[0], L.glow, L.stone[0], L.wall[0]][Math.floor(rnd(seed + row, i + x) * 5)], x + 10 + i, y - 40 + row * 30 + (i % 24 ? 3 : 0), 9, 21); } return; }
  if (kind === 'hearth') { block(L.stone, x, y - 36, w, h + 34); box(L.stone[3], x + 16, y - 10, w - 32, h); for (let i = 0; i < 6; i++) { const t = 12 + Math.sin(clock * 0.2 + i * 2) * 8 + (i % 3) * 6; box(i % 2 ? '#ff9c30' : '#ffe880', x + 22 + i * (w - 50) / 6, y + h - 12 - t, 12, t); } return; }
  if (kind === 'candles' || kind === 'rack') { box(L.wood[2], x, y + h - 14, w, 14); for (let i = 6; i < w - 6; i += 18) { if (kind === 'rack') { box(L.stone[1], x + i, y - 30, 6, h + 20); box(L.stone[0], x + i - 3, y - 36, 12, 12); } else { box('#fff4d8', x + i, y + 6, 6, h - 18); box(L.glow, x + i, y - 4 + Math.round(Math.sin(clock * 0.25 + i)) * 3, 6, 9); } } return; }
  if (kind === 'pot') { block(L.cloth, x + 6, y, w - 12, h); box(L.cloth[3], x, y - 6, w, 9); return; }
  if (kind === 'plant' || kind === 'glowcap') { box(L.wood[2], x + w / 2 - 6, y + 4, 12, h - 4); const t = kind === 'plant' ? (side === 'up' ? ['#c8f0a8', '#80c46c', '#4c8c48'] : ['#c06848', '#8c3c30', '#582020']) : [L.glow, L.cloth[0], L.cloth[1]]; box(t[2], x, y - 24, w, 30); box(t[1], x + 6, y - 34, w - 12, 34); box(t[0], x + 10, y - 30, 12, 9); return; }
  if (kind === 'crystal') { for (const [a, t] of [[0, 34], [w / 3, 58], [w * 0.66, 26]]) { box(L.stone[3], x + a - 3, y + h - t - 3, 18, t + 3); box(L.cloth[1], x + a, y + h - t, 12, t); box(L.glow, x + a, y + h - t, 6, t - 8); } return; }
  if (kind === 'orrery') { block(L.wood, x + w / 2 - 12, y + 10, 24, h - 10); for (let i = 0; i < 3; i++) { const a = clock * 0.02 * (i + 1) + i * 2; box([L.glow, L.cloth[1], L.stone[0]][i], x + w / 2 + Math.cos(a) * (24 + i * 16) - 6, y - 10 + Math.sin(a) * (8 + i * 6), 12, 12); } box(L.glow, x + w / 2 - 9, y - 16, 18, 18); return; }
  block(kind === 'rock' || kind === 'anvil' ? L.stone : kind === 'cell' ? L.cloth : L.wood, x, y - (kind === 'rock' ? 12 : 8), w, h + (kind === 'rock' ? 10 : 6));
  if (kind === 'rock') { block(L.stone, x + 12, y - 26, w - 30, 18); box(L.stone[0], x + 20, y - 20, 12, 6); box(L.stone[2], x + w - 18, y + 4, 12, 12); }
  if (kind === 'chest') { box(L.glow, x + w / 2 - 6, y + 6, 12, 12); box(L.wood[3], x, y + 8, w, 3); }
  if (kind === 'cell') { box(L.cloth[3], x + 18, y + 6, w - 36, h - 24); box(L.glow, x + 30, y + 16, w - 60, h - 42); }
}

/** The words over the door you are standing at, and the name of where you are. */
export function doorPrompt(g, p, cx, cy, r) {
  const t = doorAt(p);
  if (t) {
    const words = t.leave ? 'E: GO OUT' : t.b.kind === 'hole' ? 'E: GO UNDERGROUND' : t.b.kind === 'skyisle' ? 'E: CLIMB UP' : 'E: GO IN';
    g.shadowed(words, Math.round(t.x - cx - textWidth(words) / 2), Math.round(t.y - cy - (t.leave ? 40 : 4)), 1, rgb(255, 236, 140));
  }
  if (r) {
    const NAMES = { house: 'A HOME', skyisle: 'A HOME IN THE AIR', barge: 'A BOAT HOME', spire: 'A WATCHTOWER', barracks: 'THE BARRACKS', library: 'THE LIBRARY', temple: 'THE TEMPLE', forge: 'THE FOUNDRY', arena: 'THE ARENA', hive: 'THE COMB', conch: 'THE SHELL HALL', mawhall: 'THE GREAT BUD', ringtower: 'THE RING TOWER', landmark: 'THE GREAT TOWER', hole: 'THE UNDERSTREET' };
    const words = NAMES[r.b.kind];
    g.shadowed(words, Math.round(W / 2 - textWidth(words)), 20, 2, rgb(255, 240, 200));
  }
}
