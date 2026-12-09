// Drawing and keys of Osseon 3.0: the land, the cities, the rooms, and who stands in them. Battle, menus and maps
// are in os3ui.js. Everything is square pixels in deep blue, cyan and bone.

import * as M from '../sim/os3/map.js';
import { CITIES, SPECIES, ROUTES } from '../sim/os3/data.js';
import { keeperOf } from '../sim/os3/world.js';
import { HOLE, WARN } from '../sim/os3/boss.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { frame, centred } from './gameart.js';
import { shadow } from './planetdraw.js';
import { drawFight } from './osseonart.js';
import { alien, lacunari } from './os3sprites.js';

const CELL = 4, N = 64, TILE = N * CELL;
const hsh = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
export let seen = { ws: null, viewer: null, cx: 0, cy: 0, clock: 0 };

// three shades of each ground: [base, speck, dark]. Soul sand is all browns; the acid is all teals.
const GROUND = {
  [M.OUT]: [[40, 27, 24], [52, 36, 30], [30, 20, 19]],
  [M.SAND]: [[142, 106, 76], [164, 126, 92], [122, 90, 66]],
  [M.EDGE]: [[104, 76, 58], [124, 92, 70], [86, 62, 48]],
  [M.ACID]: [[24, 140, 148], [60, 186, 186], [16, 108, 122]],
  [M.FLOOR]: [[88, 62, 48], [104, 76, 58], [72, 50, 40]],
  [M.ROAD]: [[188, 152, 112], [208, 172, 130], [160, 126, 92]],
  [M.TUFT]: [[116, 84, 60], [226, 194, 148], [80, 56, 42]],
  [M.DARK]: [[52, 36, 30], [68, 48, 40], [36, 24, 22]],
  [M.WALK]: [[150, 208, 200], [180, 230, 220], [100, 160, 156]],
};

const BROWN = { ground: [52, 36, 30], road: [104, 78, 58], walls: [[86, 60, 48], [74, 52, 46], [96, 68, 50]], roofs: [[58, 28, 24], [46, 26, 28], [70, 40, 24]], special: { trial: [112, 62, 22], shop: [88, 40, 22], rest: [70, 30, 34] }, trim: [38, 22, 18], rim: [168, 118, 76], glow: [255, 184, 82] };
const TEAL = { ground: [8, 44, 56], road: [48, 98, 100], walls: [[30, 72, 80], [24, 62, 74], [36, 82, 84]], roofs: [[12, 44, 56], [10, 52, 60], [18, 38, 52]], special: { trial: [18, 96, 92], shop: [14, 72, 86], rest: [24, 58, 88] }, trim: [8, 30, 40], rim: [92, 184, 170], glow: [130, 255, 224] };
const LOOK = [BROWN, BROWN, BROWN, TEAL, BROWN];
/** Smooth noise, 0 to 1. */
function soft(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** One dot of ground at (wx, wy), `far` paces outside the edge of a path (less than nothing is on it). */
function paving(wx, wy, far, dirt, stone) {
  const d = far + (soft(wx / 9, wy / 9) - 0.5) * 30;
  const slab = (across, down, shift, keep) => {
    const row = Math.floor(wy / down), x = wx + (row % 2) * shift, col = Math.floor(x / across), h = hsh(col, row);
    if (h < keep) return null;
    const i = x % across, j = wy % down;
    if (i === 0 || j === 0) return stone.map(v => v * 0.48);
    const k = 0.86 + h * 0.26 + (j === 1 ? 0.14 : j === down - 1 ? -0.14 : 0);
    return stone.map(v => v * k);
  };
  if (d < -24) return slab(11, 8, 5, 0);                                    // big slabs
  if (d < 14) return slab(6, 5, 3, Math.max(0, (d + 24) / 40)) ?? dirt;     // small ones, more of them lost the further out
  if (d < 34 && hsh(Math.floor(wx / 3), Math.floor(wy / 2)) > 0.95) return stone.map(v => v * 0.72);
  return dirt;
}
/** Brown dust hanging over everything: a thin wash, and thicker banks of it that drift past. */
function haze(g, camX, camY, clock) {
  const c = g.ctx, wrap = (v, n) => ((v % n) + n) % n;
  c.fillStyle = 'rgba(132,88,52,0.14)';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const x = wrap(hsh(i, 11) * 1900 + clock * (0.35 + hsh(i, 12) * 0.5) - camX * 1.15, 1900) - 470;
    const y = wrap(hsh(i, 13) * 1300 + Math.sin(clock / 130 + i) * 40 - camY * 1.15, 1300) - 330;
    const rad = 190 + hsh(i, 14) * 220;
    const bank = c.createRadialGradient(x, y, 0, x, y, rad);
    bank.addColorStop(0, `rgba(158,110,68,${0.2 + 0.07 * Math.sin(clock / 90 + i * 2)})`);
    bank.addColorStop(1, 'rgba(158,110,68,0)');
    c.fillStyle = bank;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
const tiles = new Map();
function tile(tx, ty) {
  const key = `${tx},${ty}`;
  let image = tiles.get(key);
  if (image) return image;
  image = document.createElement('canvas');
  image.width = image.height = N;
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N), kinds = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) { // sampled a little astray, so that one ground frays into the next
    const x = (tx * N + i) * CELL + 2, y = (ty * N + j - 1) * CELL + 2;
    kinds[j * N + i] = M.terrain(x + (soft(x / 36, y / 36) - 0.5) * 34 + (hsh(x, y) - 0.5) * 10, y + (soft(y / 36 + 9, x / 36) - 0.5) * 34);
  }
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const wx = tx * N + i, wy = ty * N + j, k = kinds[(j + 1) * N + i], above = kinds[j * N + i], r = hsh(wx, wy);
      let c = GROUND[k][r > 0.93 ? 1 : r < 0.07 ? 2 : 0];
      if (k === M.SAND || k === M.EDGE) {
        const off = M.onRoute(wx * CELL, wy * CELL).d, mix = Math.max(0, Math.min(1, (off - 34) / 80 + (soft(wx / 11, wy / 11) - 0.5) * 0.8));
        c = c.map((v, n) => (v + (GROUND[M.EDGE][0][n] - GROUND[M.SAND][0][n]) * (k === M.SAND ? mix : mix - 1)) * (soft(wx / 23, wy / 23) * 0.3 + 0.85));
        if (r > 0.9985) c = [255, 214, 150];
      }
      const town = k === M.FLOOR || k === M.ROAD || k === M.WALK || k === M.ACID ? M.townAt(wx * CELL, wy * CELL) : null;
      if (town) {
        const L = LOOK[M.TOWNS.indexOf(town)], x = wx * CELL, y = wy * CELL;
        const lump = (soft(x / 90, y / 90) * 0.28 + 0.86) * (r > 0.95 ? 1.22 : r < 0.06 ? 0.8 : 1);
        c = paving(wx, wy, M.streetDist(town, x, y), L.ground.map(v => v * lump), [128, 102, 80]);
      } else if (k === M.SAND || k === M.EDGE) c = paving(wx, wy, M.onRoute(wx * CELL, wy * CELL).d - 62, c, [142, 114, 88]);
      if (above !== k) {
        if (town) { if (town.water && above === M.WALK) c = [4, 20, 28]; }
        else if (above === M.OUT) c = [22, 14, 13]; else if (k === M.ACID) c = [150, 240, 226]; else if (above === M.ACID) c = [60, 42, 34];
      }
      const p = (j * N + i) * 4;
      out.data[p] = c[0]; out.data[p + 1] = c[1]; out.data[p + 2] = c[2]; out.data[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  tiles.set(key, image);
  if (tiles.size > 120) tiles.delete(tiles.keys().next().value);
  return image;
}

const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function room(g, ws, r, cx, cy, clock) {
  box(g, [12, 7, 6], 0, 0, W, H);
  const x = r.rx - cx, y = r.ry - cy, town = r.kind === 'outpost' ? null : CITIES[r.at.city], RW = M.ROOM_W, RH = M.ROOM_H;
  const wood = [92, 60, 40], dark = [46, 28, 20], brass = [212, 160, 88], light = [255, 196, 104];
  const shade = (c, k) => c.map(v => Math.min(255, v * k));
  box(g, [20, 11, 8], x - 24, y - 24, RW + 48, RH + 48); box(g, [88, 58, 40], x - 16, y - 16, RW + 32, RH + 32); box(g, dark, x - 6, y - 6, RW + 12, RH + 12);
  // floorboards
  for (let j = 84, row = 0; j < RH; j += 20, row++) {
    for (let i = -(row * 52 % 96); i < RW; i += 96) {
      const a = Math.max(0, i), w = Math.min(RW, i + 96) - a, k = 0.84 + hsh(i + r.id * 7, row) * 0.3;
      if (w <= 0) continue;
      box(g, shade(wood, k), x + a, y + j, w, Math.min(20, RH - j));
      box(g, shade(wood, k * 1.18), x + a, y + j, w, 4);
      box(g, dark, x + a, y + j, 4, Math.min(20, RH - j));
      if (w > 48 && hsh(row, i) > 0.6) box(g, shade(wood, k * 0.75), x + a + 20, y + j + 10, 24, 4);
    }
    box(g, dark, x, y + j, RW, 2);
  }
  // the back wall: stone below, beams across
  box(g, [58, 38, 30], x, y, RW, 88);
  for (let j = 4, row = 0; j < 80; j += 16, row++) for (let i = (row % 2) * 16; i < RW - 8; i += 32) { const k = 0.8 + hsh(i, j + r.id) * 0.4; box(g, shade([76, 52, 40], k), x + i, y + j, 28, 12); box(g, shade([104, 74, 56], k), x + i, y + j, 28, 4); }
  box(g, dark, x, y + 80, RW, 8); box(g, brass, x, y + 88, RW, 4); box(g, [0, 0, 0, 90], x, y + 92, RW, 16);
  for (let i = 0; i <= RW - 16; i += 151) { box(g, dark, x + i, y, 16, 92); box(g, wood, x + i + 4, y, 6, 88); }
  // a rug
  const rug = r.kind === 'trial' ? [132, 44, 36] : r.kind === 'rest' ? [112, 62, 76] : [128, 78, 36];
  box(g, dark, x + 214, y + 224, 192, 132); box(g, rug, x + 218, y + 228, 184, 124); box(g, brass, x + 230, y + 240, 160, 100); box(g, rug, x + 236, y + 246, 148, 88);
  for (let i = 0; i < 4; i++) box(g, brass, x + 298 - i * 12, y + 278 + i * 8, 24 + i * 24, 4), box(g, brass, x + 298 - i * 12, y + 302 - i * 8, 24 + i * 24, 4);
  // hanging lanterns and the pools of light under them
  const beat = Math.sin(clock / 14);
  for (const i of [76, 226, 378, 528]) {
    for (const [s, a] of [[130, 12], [90, 16], [56, 20]]) box(g, [...light, a + beat * 4], x + i + 8 - s / 2, y + 70 - s / 3, s, s);
    box(g, dark, x + i + 6, y, 4, 28); box(g, [20, 11, 8], x + i - 4, y + 28, 24, 28); box(g, light, x + i, y + 34, 16, 16 + beat * 2); box(g, [255, 244, 210], x + i + 6, y + 38, 4, 8); box(g, brass, x + i - 4, y + 26, 24, 6); box(g, brass, x + i - 2, y + 56, 20, 4);
  }
  const door = (dx, dy, w, h, label) => { box(g, brass, x + dx - 4, y + dy - 4, w + 8, h + 8); box(g, [16, 9, 6], x + dx, y + dy, w, h); box(g, [...light, 60], x + dx + 6, y + dy + 4, w - 12, h - 8); g.label(label, x + dx + w / 2, y + dy - 16, 1, '#ffdca0'); };
  if (r.kind === 'outpost') { door(4, 200, 34, 120, 'BACK'); door(RW - 38, 200, 34, 120, 'ONWARD'); }
  else door(RW / 2 - 46, RH - 22, 92, 18, 'OUT');
  g.label(r.kind === 'outpost' ? r.name : r.at.name ?? town.name, x + RW / 2, y - 44, 2, '#ffdca0');
  const barrel = (bx, by) => { box(g, [0, 0, 0, 80], bx - 4, by + 44, 48, 10); box(g, dark, bx, by, 40, 50); box(g, wood, bx + 4, by + 4, 32, 42); for (const j of [10, 34]) box(g, brass, bx, by + j, 40, 4); box(g, shade(wood, 1.4), bx + 8, by + 4, 6, 42); };
  const crate = (bx, by) => { box(g, [0, 0, 0, 80], bx - 4, by + 38, 52, 10); box(g, dark, bx, by, 44, 44); box(g, shade(wood, 1.15), bx + 4, by + 4, 36, 36); box(g, dark, bx + 4, by + 20, 36, 4); box(g, dark, bx + 20, by + 4, 4, 36); };
  barrel(x + 22, y + 108); crate(x + 68, y + 116); barrel(x + RW - 62, y + 108); crate(x + RW - 114, y + 116);
  if (r.kind === 'trial') for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { // braziers down both sides
    const bx = x + 310 + s * 200, by = y + 170 + j * 76, f = Math.floor(clock / 7 + j) % 3 * 4;
    box(g, [...light, 36], bx - 28, by - 44, 56, 56); box(g, dark, bx - 10, by - 4, 20, 36); box(g, brass, bx - 14, by - 8, 28, 8); box(g, [255, 150, 60], bx - 8, by - 22 - f, 16, 14 + f); box(g, [255, 232, 170], bx - 4, by - 16, 8, 8);
  }
  if (r.kind === 'shop' || r.shop) for (let i = 0; i < 6; i++) { // shelves of jars
    const bx = x + 40 + i * 102, c = [[190, 120, 60], [150, 170, 96], [168, 74, 62]][i % 3];
    if (i === 2 || i === 3) continue;
    box(g, dark, bx, y + 64, 60, 8); box(g, brass, bx, y + 64, 60, 3);
    for (const [j, h] of [[6, 24], [24, 18], [42, 28]]) { box(g, [20, 11, 8], bx + j - 2, y + 62 - h, 16, h + 2); box(g, c, bx + j, y + 64 - h, 12, h - 2); box(g, [255, 232, 190, 150], bx + j + 2, y + 66 - h, 4, 8); }
  }
  if (r.kind === 'rest') for (const i of [100, 440]) { // beds
    box(g, [0, 0, 0, 80], x + i - 6, y + 340, 102, 18); box(g, dark, x + i - 4, y + 214, 98, 140); box(g, wood, x + i, y + 218, 90, 132);
    box(g, [196, 172, 136], x + i + 6, y + 224, 78, 120); box(g, [236, 220, 188], x + i + 16, y + 230, 58, 26); box(g, [132, 52, 40], x + i + 6, y + 268, 78, 76); box(g, [168, 74, 52], x + i + 6, y + 268, 78, 10); for (let j = 290; j < 340; j += 18) box(g, brass, x + i + 6, y + j, 78, 3);
  }
  const k = keeperOf(r), kx = k.x - cx, ky = k.y - cy;
  box(g, [0, 0, 0, 90], kx - 80, ky + 30, 160, 10);
  box(g, dark, kx - 76, ky + 2, 152, 32); box(g, wood, kx - 72, ky + 10, 144, 20);
  for (let i = -64; i < 70; i += 28) box(g, dark, kx + i, ky + 12, 4, 18);
  box(g, brass, kx - 76, ky + 2, 152, 8); box(g, [255, 232, 180], kx - 76, ky + 2, 152, 2);
}

export function paintOs3(g, ws, camX, camY, clock, viewer) {
  const cx = Math.round(camX), cy = Math.round(camY), ctx = g.ctx;
  seen = { ws, viewer, cx, cy, clock };
  ctx.imageSmoothingEnabled = false;
  if (viewer && M.inRooms(viewer.y)) { const r = M.roomOf(viewer.x, viewer.y); if (r) room(g, ws, r, cx, cy, clock); return; }
  for (let ty = Math.floor(cy / TILE); ty <= Math.floor((cy + H) / TILE); ty++)
    for (let tx = Math.floor(cx / TILE); tx <= Math.floor((cx + W) / TILE); tx++) ctx.drawImage(tile(tx, ty), tx * TILE - cx, ty * TILE - cy, TILE, TILE);
  // the acid glimmers
  for (let gy = Math.floor(cy / 56); gy <= (cy + H) / 56; gy++) for (let gx = Math.floor(cx / 56); gx <= (cx + W) / 56; gx++) {
    const r = hsh(gx, gy), phase = (clock / 60 + r * 7) % 1, x = gx * 56 + Math.floor(r * 48), y = gy * 56 + Math.floor(hsh(gy, gx) * 48), kind = M.terrain(x, y);
    if (kind === M.ACID && phase < 0.5) { box(g, [210, 255, 255, 220 * Math.sin(phase * 6.28)], x - cx, y - cy, 12, 4); box(g, [90, 230, 255, 60], x - cx - 8, y - cy - 6, 28, 16); }
    else if (kind === M.TUFT && r > 0.5) box(g, [170, 250, 255, 90 + 80 * Math.sin(clock / 25 + r * 40)], x - cx, y - cy - 6 - phase * 14, 4, 4);
  }
  const ring = frame('osseon/bonering', 1);
  if (ring && Math.abs(M.ARENA_AT[0] - cx - W / 2) < 1300) centred(g, ring, M.ARENA_AT[0] - cx, M.ARENA_AT[1] - cy);
  const w = ws.maw;
  if (w) {
    for (const h of w.holes) {
      const x = h.x - cx, y = h.y - cy, grown = h.t > WARN;
      for (let j = -HOLE; j < HOLE; j += 8) {
        const half = Math.round(Math.sqrt(HOLE * HOLE - j * j) * (grown ? 1 : h.t / WARN) / 8) * 8;
        box(g, grown ? [18, 120, 170] : [90, 220, 255, 90], x - half, y + j * 0.8, half * 2, 7);
      }
      for (let k = 0; k < 5; k++) { const p = (clock / 30 + k * 0.2) % 1; box(g, [200, 255, 255, 230 * (1 - p)], x + Math.cos(k * 2.4) * 36, y + Math.sin(k * 2.4) * 28 - p * 20, 6, 6); }
    }
    for (const [mx, my] of w.motes) { const bob = Math.sin(clock / 12 + mx) * 5; box(g, [255, 224, 160, 70], mx - cx - 16, my - cy - 16 + bob, 32, 32); box(g, [255, 232, 180], mx - cx - 7, my - cy - 7 + bob, 14, 14); box(g, [255, 255, 240], mx - cx - 3, my - cy - 3 + bob, 6, 6); }
    for (const s of w.sprouts) for (let k = 0; k < 16; k++) { const a = k * 0.39, d = (45 - s.t) * 1.6; box(g, [240, 214, 160, s.t * 5], s.x - cx + Math.cos(a) * d, s.y - cy + Math.sin(a) * d * 0.8, 10, 10); }
  }
  if (ws.fight) drawFight(g, ws.fight, cx, cy, ws.clock);
  if (w) for (const b of w.bolts) { const k = 1 - b.t / 14; box(g, b.col, b.x + (b.tx - b.x) * k - cx - 5, b.y + (b.ty - b.y) * k - cy - 5, 10, 10); }
}

// ---- things that stand up ----
const D = 8, built = new Map();
const hue = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k))))})`;
/** Which way a house looks: 0 at you, 1 away, 2 left, 3 right. */
const facing = h => h.face ?? 0;
// Brown houses, one shape and one shade to a part of town, and the community buildings you find your way by.
// Edges are never black: each is a darker shade of the thing it goes round.
const ROOF = [[112, 52, 34], [150, 106, 58], [90, 66, 52], [128, 90, 48], [166, 98, 48], [104, 54, 42], [172, 134, 90], [84, 54, 38], [138, 76, 42]];
const WALL = [[104, 74, 56], [128, 96, 68], [116, 94, 78], [100, 72, 50], [142, 108, 74], [118, 78, 58], [148, 122, 92], [112, 82, 60], [96, 66, 50]];
function paintHouse(h, lit) {
  const civic = h.kind !== 'deco', look = h.look;
  const w = Math.round(h.w / D), tall = Math.round(h.h / D), up = civic ? 34 : 18, pad = 4;
  const image = Object.assign(document.createElement('canvas'), { width: (w + pad * 2) * 2, height: (tall + up + 3) * 2 });
  const c = image.getContext('2d');
  c.scale(2, 2);
  const n = h.hood ?? 1, k = [1, 0.92, 1.08][(h.art ?? 0) % 3], seed = (h.art ?? 0) * 7 + w;
  const base = up + tall, mid = Math.round(pad + w / 2), windows = [];
  const half = w / 2;
  const dot = (col, x, y, bw = 1, bh = 1) => { c.fillStyle = col; c.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, bw, bh); };
  /** A wall: bricks, a lit top edge, a shaded side and footing stones. */
  const wall = (x, y, bw, bh, col) => {
    x = Math.round(x); y = Math.round(y); bw = Math.round(bw); bh = Math.round(bh);
    dot(hue(col, k * 0.55), x - 1, y - 1, bw + 2, bh + 2); dot(hue(col, k), x, y, bw, bh);
    for (let j = 3, row = 0; j < bh; j += 3, row++) {
      dot(hue(col, k * 0.84), x, y + j, bw, 0.5);
      for (let i = (row % 2) * 3 + 2; i < bw; i += 6) dot(hue(col, k * 0.84), x + i, y + j - 2.5, 0.5, 2.5);
      for (let i = 0; i < bw - 4; i += 6) if (hsh(i + seed, j) > 0.82) dot(hue(col, k * 1.14), x + i + (row % 2) * 3, y + j - 2.5, 4, 2);
    }
    dot(hue(col, k * 1.22), x, y, bw, 1); dot('rgba(0,0,0,0.22)', x + bw * 0.74, y, bw * 0.26, bh); dot('rgba(0,0,0,0.3)', x, y + 1, bw, 1.5);
    if (y + bh >= base - 1) for (let i = 0; i < bw; i += 5) dot(hue(col, k * (hsh(i, seed) > 0.5 ? 0.7 : 0.62)), x + i, base - 2.5, 4.5, 2.5);
  };
  /** A roof a row at a time, shingled: wide(f) is its half width, f going from 0 at the eaves to 1 at the top. */
  const roof = (cx, bottom, high, wide, col) => {
    high = Math.round(high);
    const at = j => Math.max(1, Math.round(wide(j / high)));
    for (let j = -1; j <= high; j++) { const hw = at(Math.max(0, Math.min(high - 1, j))); dot(hue(col, k * 0.55), cx - hw - 1, bottom - j - 1, hw * 2 + 2, 1); }
    for (let j = 0; j < high; j++) {
      const hw = at(j), y = bottom - j - 1;
      dot(hue(col, k * (j % 3 === 0 ? 0.76 : j % 3 === 2 ? 1.1 : 0.96)), cx - hw, y, hw * 2, 1);
      if (j % 3) for (let i = (Math.floor(j / 3) % 2) * 2 + 1; i < hw * 2 - 1; i += 4) dot(hue(col, k * 0.8), cx - hw + i, y, 0.5, 1);
      dot(hue(col, k * 1.34), cx - hw, y, 1, 1); dot('rgba(0,0,0,0.2)', cx + hw * 0.5, y, hw * 0.5, 1);
    }
    dot(hue(col, k * 1.3), cx - at(high - 1), bottom - high - 1, at(high - 1) * 2, 1); // the ridge cap
    dot(hue(col, k * 1.2), cx - at(0) - 1, bottom, at(0) * 2 + 2, 0.5); dot('rgba(0,0,0,0.28)', cx - at(0), bottom + 0.5, at(0) * 2, 2); // eaves and their shadow
  };
  /** A window: frame, sill, cross bar, and usually a light on inside. */
  const win = (x, y, bw = 5, bh = 6, dark) => {
    x = Math.round(x); y = Math.round(y);
    const off = !lit || (dark ?? hsh(x + seed, y) > 0.82);
    dot('rgb(62,38,24)', x - 1, y - 1, bw + 2, bh + 2); dot('rgb(160,116,76)', x - 1, y - 1.5, bw + 2, 0.5);
    dot(off ? 'rgb(52,36,34)' : 'rgb(255,190,86)', x, y, bw, bh);
    if (!off) { dot('rgb(255,232,160)', x, y, bw, bh * 0.45); dot('rgb(255,250,214)', x + 0.5, y + 0.5, 1.5, 1.5); }
    dot('rgb(96,60,34)', x + bw / 2 - 0.5, y, 0.5, bh); dot('rgb(96,60,34)', x, y + bh / 2, bw, 0.5);
    dot('rgb(170,128,88)', x - 1.5, y + bh + 0.5, bw + 3, 1);
    if (!off) windows.push([x + bw / 2, y + bh / 2]);
  };
  const door = (dw = 8, dh = 12) => {
    const x = mid - dw / 2;
    dot('rgb(50,30,20)', x - 1.5, base - dh - 1.5, dw + 3, dh + 1.5); dot('rgb(104,66,38)', x, base - dh, dw, dh);
    for (let i = 2; i < dw; i += 2.5) dot('rgb(76,48,28)', x + i, base - dh, 0.5, dh);
    dot('rgb(152,106,66)', x, base - dh, dw, 0.5); dot('rgb(255,200,104)', x + dw - 2.5, base - dh / 2, 1.5, 1.5);
    dot('rgb(150,122,96)', x - 2, base - 1, dw + 4, 2);
  };
  const lantern = x => { dot('rgb(60,38,24)', x, base - 16, 0.5, 3); dot('rgb(70,44,26)', x - 1.5, base - 13, 3.5, 5); dot('rgb(255,214,120)', x - 0.5, base - 12, 1.5, 3); windows.push([x, base - 11]); };
  const flag = (x, top, col) => { dot('rgb(70,46,30)', x, top, 1, 12); dot(col, x + 1, top, 8, 5); dot('rgba(0,0,0,0.2)', x + 6, top, 3, 5); };

  if (civic) {
    const stone = [150, 120, 92], tile = look === 'school' ? [172, 84, 40] : look === 'library' ? [92, 62, 56] : look === 'bath' ? [176, 136, 90] : look === 'tavern' ? [96, 56, 30] : look === 'trial' ? [160, 104, 36] : [124, 56, 38];
    const e = base - Math.round(tall * 0.52);
    if (look === 'hall') { // wings, and a clock tower up the middle
      wall(pad, e, w, base - e, stone); roof(mid, e, 11, f => half + 2 - f * 9, tile);
      wall(mid - 11, e - 36, 22, 36, stone); roof(mid, e - 36, 17, f => 14 * (1 - f), tile);
      dot('rgb(76,50,34)', mid - 7, e - 32, 14, 14); dot('rgb(244,230,196)', mid - 6, e - 31, 12, 12); dot('rgb(60,38,24)', mid - 0.5, e - 30, 1, 6); dot('rgb(60,38,24)', mid, e - 25, 5, 1);
      for (const x of [pad + 4, pad + 14, pad + w - 19, pad + w - 9]) { win(x, e + 5, 5, 8, false); win(x, e + 17, 5, 5); }
      win(mid - 3, e - 13, 6, 8, false); flag(pad + 6, e - 22, 'rgb(212,150,60)'); flag(pad + w - 8, e - 22, 'rgb(212,150,60)');
    } else if (look === 'chapel') { // a steep roof, a steeple with its bell, a round coloured window
      wall(pad + 14, e, w - 16, base - e, stone); roof(mid + 6, e, 24, f => (half - 6) * (1 - f), tile);
      wall(pad, e - 24, 16, base - e + 24, stone); roof(pad + 8, e - 24, 22, f => 10 * (1 - f), tile);
      dot('rgb(54,34,26)', pad + 4, e - 20, 8, 10); dot('rgb(224,164,60)', pad + 6, e - 17, 4, 5); dot('rgb(224,164,60)', pad + 5, e - 13, 6, 1.5);
      dot('rgb(236,214,170)', pad + 7.5, e - 52, 1, 7); dot('rgb(236,214,170)', pad + 5.5, e - 50, 5, 1);
      for (const [dx, dy, col] of [[-4, -4, '255,150,80'], [0, -4, '255,214,100'], [-4, 0, '210,110,150'], [0, 0, '150,180,230']]) dot(`rgb(${col})`, mid + 8 + dx, e - 6 + dy, 3.5, 3.5);
      windows.push([mid + 8, e - 6]);
      for (const x of [pad + 20, mid + 17, pad + w - 10]) win(x, e + 8, 5, 11, false);
      win(pad + 5, e + 4, 5, 9, false);
    } else if (look === 'school') { // long and low, rows of windows, a bell on top
      wall(pad, e - 6, w, base - e + 6, [160, 112, 72]); roof(mid, e - 6, 13, f => half + 3 - f * 12, tile);
      wall(mid - 7, e - 30, 14, 12, stone); roof(mid, e - 30, 9, f => 10 * (1 - f), tile); dot('rgb(224,164,60)', mid - 2, e - 27, 4, 6);
      for (let x = pad + 4; x < pad + w - 6; x += 10) { win(x, e - 1, 6, 6, false); if (Math.abs(x + 3 - mid) > 10) win(x, e + 12, 6, 6); }
      flag(pad + w - 6, e - 30, 'rgb(232,120,48)');
    } else if (look === 'library') { // pale pillars under a wide gable
      wall(pad + 2, e, w - 4, base - e, [112, 82, 66]); roof(mid, e - 4, 20, f => (half + 2) * (1 - f), tile);
      dot('rgb(150,122,96)', pad - 1, e - 4, w + 2, 5);
      for (let x = pad + 2; x < pad + w - 4; x += 12) { if (Math.abs(x + 2 - mid) < 7) continue; dot('rgb(140,116,92)', x - 0.5, e + 1, 6, base - e - 3); dot('rgb(224,204,170)', x, e + 1, 5, base - e - 3); dot('rgb(172,148,118)', x + 3, e + 1, 2, base - e - 3); win(x + 6.5, e + 7, 4, 10, false); }
      [['208,96,56', 0], ['236,180,80', 3], ['150,130,80', 6], ['180,80,80', 9]].forEach(([col, i]) => dot(`rgb(${col})`, mid - 6 + i, e - 15 - (i % 2), 2.5, 8 + (i % 2)));
    } else if (look === 'tavern') { // two floors, timber braces, a mug hung out front
      wall(pad + 2, e - 10, w - 4, base - e + 10, [170, 132, 92]); roof(mid, e - 10, 18, f => half + 3 - f * half * 0.7, tile);
      for (const y of [e - 10, e + 6]) dot('rgb(84,52,30)', pad + 2, y, w - 4, 2);
      for (let x = pad + 2; x <= pad + w - 4; x += (w - 6) / 4) dot('rgb(84,52,30)', x, e - 10, 2, base - e + 10);
      for (let i = 0; i < 4; i++) { win(pad + 8 + i * (w - 6) / 4, e - 5, 6, 7, false); if (i === 0 || i === 3) win(pad + 8 + i * (w - 6) / 4, e + 12, 6, 7, false); }
      dot('rgb(60,38,24)', mid + 9, e + 8, 12, 12); dot('rgb(240,190,80)', mid + 12, e + 11, 5, 7); dot('rgb(255,244,214)', mid + 12, e + 10, 5, 2); dot('rgb(240,190,80)', mid + 17, e + 13, 2, 3);
      for (const x of [pad - 2, pad + 5]) { dot('rgb(74,46,28)', x, base - 9, 6, 9); dot('rgb(188,136,76)', x, base - 7, 6, 1); dot('rgb(188,136,76)', x, base - 3, 6, 1); }
    } else if (look === 'bath') { // one great dome, and steam
      wall(pad + 2, e + 2, w - 4, base - e - 2, stone); roof(mid, e + 2, 28, f => (half - 1) * Math.sqrt(1 - f * f * 0.95), tile);
      wall(mid - 6, e - 31, 12, 6, stone);
      for (const [x, y, r] of [[-2, -38, 5], [4, -44, 4], [-1, -50, 3]]) dot('rgba(236,222,200,0.55)', mid + x - r / 2, e + y, r, r * 0.8);
      for (let x = pad + 7; x < pad + w - 8; x += 11) if (Math.abs(x + 3 - mid) > 8) win(x, e + 8, 6, 9, false);
      for (const x of [mid - 14, mid, mid + 14]) win(x - 2.5, e - 12, 5, 5, false);
    } else if (look === 'trial') { // a fort
      wall(pad, e - 4, w, base - e + 4, stone);
      for (const x of [pad, pad + w - 12]) { wall(x, e - 22, 12, 20, stone); roof(x + 6, e - 22, 12, f => 8 * (1 - f), tile); win(x + 3.5, e - 16, 5, 7, false); }
      for (let x = pad + 14; x < pad + w - 16; x += 8) wall(x, e - 9, 5, 5, stone);
      dot('rgb(236,180,70)', mid - 5, e - 1, 10, 10); dot('rgb(110,60,24)', mid - 2, e + 2, 4, 4);
      for (const x of [pad + 6, pad + 16, pad + w - 21, pad + w - 11]) win(x, e + 10, 5, 8, false);
    } else { // shops and inns: a wide house with a striped awning
      wall(pad + 2, e - 4, w - 4, base - e + 4, look === 'rest' ? [124, 84, 74] : [138, 96, 62]); roof(mid, e - 4, 22, f => (half + 3) * (1 - f * 0.85), tile);
      for (let i = 0, x = pad; x < pad + w - 1; i++, x += 6) { const col = i % 2 ? 'rgb(236,208,160)' : look === 'rest' ? 'rgb(150,64,60)' : 'rgb(208,108,44)'; dot(col, x, base - 19, Math.min(6, pad + w - x), 4); dot(col, x + 1, base - 15, 4, 1.5); }
      for (const x of [pad + 6, pad + 16, pad + w - 21, pad + w - 11]) { win(x, e + 1, 5, 6, false); win(x, base - 11, 5, 6, false); }
      win(mid - 3, e - 17, 6, 6, false);
    }
    door(11, 14); lantern(mid - 10); lantern(mid + 10);
  } else {
    const r = ROOF[n], v = WALL[n], odd = hsh(seed, 4) > 0.5;
    const chimney = (x, y) => { wall(x, y, 5, 10, [118, 92, 76]); dot('rgb(80,58,48)', x - 1, y - 2, 7, 2); };
    if (n === 0) { // tall and pointed
      const e = base - Math.round(tall * 0.48);
      chimney(pad + w - 11, e - 18); wall(pad + 2, e, w - 4, base - e, v); roof(mid, e, tall * 0.9, f => (half + 1) * (1 - f), r);
      win(mid - 2.5, e - 12); win(pad + 5, e + 5); win(pad + w - 10, e + 5);
    } else if (n === 1) { // round huts
      const e = base - 15;
      wall(pad + 2, e, w - 4, 15, v); roof(mid, e, tall * 0.7, f => half * Math.sqrt(1 - f * f * 0.97), r);
      win(mid - 2.5, e - 13); win(pad + 5, e + 4); win(pad + w - 10, e + 4);
    } else if (n === 2) { // square towers with teeth along the top
      const tw = Math.round(w * 0.76), x = mid - tw / 2, top = base - tall - 6;
      for (let i = 0; i < 3; i++) wall(x + i * (tw - 5) / 2, top - 5, 5, 6, r);
      wall(x, top, tw, base - top, v); wall(x - 1, top, tw + 2, 4, r);
      for (let y = top + 8; y < base - 18; y += 11) { win(x + 4, y); win(x + tw - 9, y); }
    } else if (n === 3) { // long and flat, a chimney
      const e = base - Math.round(tall * 0.52);
      chimney(pad + w - 11, e - 13); wall(pad, e, w, base - e, v); roof(mid, e, 7, f => half + 2 - f * 3, r);
      win(pad + 4, e + 4); win(pad + w - 9, e + 4); if (w > 26) { win(pad + 4, base - 11); win(pad + w - 9, base - 11); }
    } else if (n === 4) { // striped awnings
      const e = base - Math.round(tall * 0.52);
      wall(pad + 5, e - 13, w - 10, 13, v); roof(mid, e - 13, 8, f => half - 3 - f * 5, r);
      wall(pad + 2, e, w - 4, base - e, v); win(mid - 8, e - 9); win(mid + 3, e - 9); win(pad + 5, e + 9); win(pad + w - 10, e + 9);
      for (let i = 0, x = pad - 1; x < pad + w; i++, x += 5) { const col = i % 2 ? 'rgb(228,196,144)' : hue(r, k); dot(col, x, e, Math.min(5, pad + w + 1 - x), 5); dot(col, x + 1, e + 5, 3, 1.5); }
    } else if (n === 5) { // two roofs, one on the other
      const e = base - Math.round(tall * 0.44);
      wall(pad + 3, e, w - 6, base - e, v); roof(mid, e, 9, f => half + 3 - f * half * 0.5, r);
      wall(mid - w * 0.28, e - 20, w * 0.56, 11, v); roof(mid, e - 20, 12, f => w * 0.38 * (1 - f * 0.9), r);
      win(mid - 2.5, e - 17); win(pad + 6, e + 5); win(pad + w - 11, e + 5);
    } else if (n === 6) { // wide caps on thin stalks
      const e = base - 17, sw = w * 0.6;
      wall(mid - sw / 2, e, sw, 17, v); roof(mid, e, tall * 0.48, f => (half + 3) * Math.sqrt(1 - f * f * 0.9), r);
      win(mid - sw / 2 + 2, e + 5, 4, 5); win(mid + sw / 2 - 6, e + 5, 4, 5);
      for (const [x, y] of [[-0.25, 6], [0.2, 11], [0.05, 4]]) dot(hue(r, 1.4), mid + w * x, e - y, 3, 2);
    } else { // stacked blocks
      const a = Math.round(tall * 0.42);
      wall(pad + 10, base - a - 23, w - 20, 10, v); wall(pad + 5, base - a - 13, w - 10, 13, v); wall(pad, base - a, w, a, v);
      roof(mid, base - a - 23, 4, f => half - 8 - f * 2, r); dot(hue(r, k), pad - 1, base - a - 1, w + 2, 2); dot(hue(r, k), pad + 4, base - a - 14, w - 8, 2);
      win(mid - 2.5, base - a - 10); win(pad + 4, base - a + 5); win(pad + w - 9, base - a + 5);
    }
    door();
    if (lit && odd) lantern(mid + 8);
  }
  return { image, up, pad, windows, base, door: lit };
}

export function house(g, h, x, y, clock) {
  const lit = h.kind !== 'deco' || hsh(Math.round(h.x), Math.round(h.y) + 5) < 1 / 15;
  const L = LOOK[h.city], face = facing(h), key = `${h.city} ${h.kind} ${h.w} ${h.h} ${h.art} ${face} ${h.look} ${h.hood} ${lit}`;
  let b = built.get(key);
  if (!b) built.set(key, b = paintHouse(h, lit));
  const left = Math.round(x - h.w / 2) - b.pad * D, top = Math.round(y - h.h / 2) - b.up * D, base = top + b.base * D;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(b.image, left, top, b.image.width * D / 2, b.image.height * D / 2);
  // light spilling out of the windows, breathing
  const a = 0.2 + 0.04 * Math.sin(clock / 23 + h.x), ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [wx, wy] of b.windows) {
    const px = Math.round(left + wx * D), py = Math.round(top + wy * D);
    for (const [r, k] of [[68, 0.35], [44, 0.6], [24, 1]]) { ctx.fillStyle = `rgba(255,150,50,${a * k})`; ctx.fillRect(px - r / 2, py - r / 2, r, r); }
  }
  if (b.door) { ctx.fillStyle = `rgba(255,160,60,${a})`; ctx.fillRect(x - 40, base, 80, 14); ctx.fillRect(x - 24, base + 14, 48, 10); }
  ctx.restore();
  if (h.kind === 'deco') return;
  const sign = h.name, sw = sign.length * 12 + 24, sy = base + 12;
  box(g, [40, 24, 16], x - sw / 2 - 4, sy - 4, sw + 8, 28); box(g, L.rim, x - sw / 2, sy, sw, 20); box(g, [48, 30, 22], x - sw / 2 + 4, sy + 4, sw - 8, 12);
  g.label(sign, x, sy + 3, 2, '#ffe8b0');
  if (h.kind === 'trial') for (const s of [-1, 1]) { // braziers
    const bx = x + s * (h.w / 2 + 12), f = Math.floor(clock / 7 + s) % 3 * 4;
    box(g, [8, 5, 8], bx - 8, base - 56, 16, 56); box(g, L.rim, bx - 4, base - 52, 8, 52);
    box(g, [...L.glow, 50], bx - 24, base - 96, 48, 48); box(g, L.glow, bx - 8, base - 72 - f, 16, 16 + f); box(g, [255, 246, 214], bx - 4, base - 64, 8, 8);
  }
}


// ---- lamps along the streets ----
const lampsOf = t => t.lamps;

function lamp(g, L, x, y, clock) {
  const f = Math.sin(clock / 9 + x) * 6;
  box(g, [...L.glow, 18], x - 40, y - 16, 80, 32); box(g, [...L.glow, 22], x - 24, y - 12, 48, 24);
  box(g, [8, 5, 8], x - 6, y - 48, 12, 52); box(g, L.rim, x - 2, y - 44, 4, 44);
  box(g, [...L.glow, 60 + f], x - 16, y - 68, 32, 32); box(g, [8, 5, 8], x - 10, y - 62, 20, 20); box(g, L.glow, x - 6, y - 58, 12, 12); box(g, [255, 246, 214], x - 2, y - 56, 4, 8);
}

/** A stone pillar with a lamp on it, its foot at (x, y). */
function pillar(g, x, y, tall, flame, clock) {
  box(g, [0, 0, 0, 80], x - 22, y - 4, 48, 12);
  box(g, [20, 11, 8], x - 18, y - tall, 36, tall + 4);
  for (let j = 4, row = 0; j < tall; j += 14, row++) { box(g, row % 2 ? [112, 84, 64] : [96, 70, 54], x - 14, y - j - 10, 28, 12); box(g, [146, 114, 88], x - 14, y - j - 10, 28, 3); }
  box(g, [20, 11, 8], x - 22, y - tall - 10, 44, 12); box(g, [168, 128, 90], x - 18, y - tall - 8, 36, 6);
  if (!flame) return;
  const f = Math.floor(clock / 7 + x) % 3 * 4;
  box(g, [255, 184, 82, 40], x - 28, y - tall - 52, 56, 52); box(g, [255, 150, 60], x - 8, y - tall - 26 - f, 16, 16 + f); box(g, [255, 232, 170], x - 4, y - tall - 20, 8, 8);
}

function outpost(g, o, x, y, clock) {
  for (let s = -150; s <= 150; s += 24) if (Math.abs(s) > 70) { // a palisade out to both sides
    const px = Math.round(x - o.uy * s), py = Math.round(y + o.ux * s), h = 52 + (Math.abs(s) % 3) * 4;
    box(g, [20, 11, 8], px - 12, py - h, 24, h + 6); box(g, [104, 70, 46], px - 8, py - h + 4, 16, h - 2); box(g, [140, 100, 68], px - 8, py - h + 4, 5, h - 2); box(g, [20, 11, 8], px - 8, py - h - 6, 16, 8); box(g, [104, 70, 46], px - 4, py - h - 4, 8, 8); box(g, [60, 38, 26], px - 12, py - 24, 24, 6);
  }
  house(g, { x: o.x, y: o.y, kind: 'deco', city: 0, w: 210, h: 170, art: 4, shape: 'twin' }, x, y - 24, clock);
  for (const s of [-1, 1]) pillar(g, x + s * 118, y + 56, 76, true, clock);
  const w = o.name.length * 6 + 20;
  box(g, [20, 11, 8], x - w / 2 - 4, y - 190, w + 8, 24); box(g, [110, 76, 48], x - w / 2, y - 186, w, 16);
  g.label(o.name, x, y - 182, 1, '#ffe8b0');
}

function gate(g, gt, x, y, open, clock) {
  const tool = !gt.need.startsWith('seal:');
  const posts = [];
  for (let s = -135; s <= 135; s += 27) posts.push([s, Math.round(x - gt.uy * s), Math.round(y + gt.ux * s)]);
  posts.sort((a, b) => a[2] - b[2]);
  for (const [s, px, py] of posts) {
    if (Math.abs(s) > 110) pillar(g, px, py, 84, true, clock);
    else if (!open) { // iron-banded timbers
      box(g, [20, 11, 8], px - 15, py - 52, 30, 56); box(g, [100, 66, 44], px - 11, py - 48, 22, 50); box(g, [138, 98, 66], px - 11, py - 48, 6, 50);
      for (const j of [40, 14]) { box(g, [38, 30, 30], px - 15, py - j, 30, 8); box(g, [212, 160, 88], px - 3, py - j + 2, 6, 4); }
      box(g, [20, 11, 8], px - 7, py - 62, 14, 12); box(g, [150, 140, 130], px - 3, py - 60, 6, 10);
    }
  }
  if (open) return;
  const text = tool ? gt.need.toUpperCase() : CITIES[+gt.need.slice(5)].trial.seal, w = text.length * 6 + 20;
  box(g, [20, 11, 8], x - w / 2 - 4, y - 128, w + 8, 24); box(g, [110, 76, 48], x - w / 2, y - 124, w, 16);
  g.label(text, x, y - 120, 1, '#ffe8b0');
}

// ---- what lies beside the road: boulders, old ribs, dead thorn and clumps of glowcaps ----
let waysides = null;
function waysideList() {
  if (waysides) return waysides;
  waysides = [];
  for (const [ri, r] of ROUTES.entries()) for (let d = 0, n = 0; d < r.len; d += 46, n++) {
    const p = M.pointAt(r, d / r.len), side = n % 2 ? 1 : -1, off = 150 + hsh(n, ri + 3) * 230;
    const x = Math.round(p.x - p.uy * off * side), y = Math.round(p.y + p.ux * off * side);
    if (M.townAt(x, y) || M.onRoute(x, y).d < 146 || Math.hypot(x - M.ARENA_AT[0], y - M.ARENA_AT[1]) < 800) continue;
    waysides.push({ x, y, kind: Math.floor(hsh(n, ri + 9) * 4), size: 0.8 + hsh(ri, n) * 0.6, n });
  }
  return waysides;
}
const props = new Map();
function prop(kind, variant) { // each drawn once, on a small canvas, one dot to 4 paces
  const key = kind * 10 + variant;
  let image = props.get(key);
  if (image) return image;
  image = Object.assign(document.createElement('canvas'), { width: 36, height: 36 });
  const c = image.getContext('2d');
  const dot = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const lump = (cx, cy, rx, ry, tones) => { for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1) dot(tones[y + x * 0.5 < -ry * 0.45 ? 2 : y + x * 0.4 > ry * 0.4 ? 0 : 1], cx + x, cy + y); else if ((x / (rx + 1)) ** 2 + (y / (ry + 1)) ** 2 <= 1) dot('#160c08', cx + x, cy + y); } };
  dot('rgba(0,0,0,0.35)', 6, 31, 24, 3);
  if (kind === 0) { const t = ['#3a271d', '#5a3e2d', '#7d5a40']; lump(15 + variant, 23, 10, 8, t); lump(25 - variant, 27, 6, 5, t); lump(8, 28, 4, 3, t); }
  else if (kind === 1) for (let i = 0; i < 3; i++) { // ribs of something big
    const bx = 7 + i * 9, high = 24 - i * 4 - variant;
    for (let k = 0; k < high; k++) { const x = bx + Math.round(Math.sin(k / high * 2.4) * 6); dot('#160c08', x - 1, 31 - k, 5, 1); dot(k > high - 4 ? '#f0ddb6' : '#c4ab86', x, 31 - k, 3, 1); }
  } else if (kind === 2) { // dead thorn
    const branch = (x, y, dx, len, w) => { for (let k = 0; k < len; k++) { x += dx + (hsh(k, x + variant) - 0.5) * 0.6; y -= 1; dot('#160c08', x - 1, y, w + 2, 1); dot('#6a4a34', x, y, w, 1); if (w > 1 && k % 6 === 4) branch(x, y, (k % 12 < 6 ? -1 : 1) * 0.9, len * 0.5, 1); } };
    branch(17, 32, 0, 22, 3); branch(16, 28, -0.7, 13, 2); branch(19, 26, 0.7, 15, 2);
  } else for (const [x, y, r] of [[11, 27, 5], [22, 23, 7], [28, 29, 3]]) { // glowcaps
    dot('#160c08', x - 2, y, 5, 33 - y); dot('#c8b290', x - 1, y, 3, 32 - y);
    lump(x, y - 1, r, Math.max(2, r - 3), ['#8a4420', '#c86c2c', '#f0a448']); dot('#ffe6a8', x - 2, y - 3, 2, 1); dot('#ffe6a8', x + 2, y - 1, 1, 1);
  }
  props.set(key, image);
  return image;
}
function wayside(g, w, x, y, clock) {
  const s = Math.round(36 * 4 * w.size / 4) * 4;
  g.ctx.drawImage(prop(w.kind, w.n % 3), Math.round(x - s / 2), Math.round(y - s * 0.9), s, s);
}

export function standingOs3(g, ws, cx, cy, clock, viewer) {
  if (!ws.os3 || !viewer) return [];
  const list = [], add = (id, x, y, draw) => { if (x > cx - 220 && x < cx + W + 220 && y > cy - 160 && y < cy + H + 220) list.push({ id, y, draw }); };
  if (M.inRooms(viewer.y)) {
    const r = M.roomOf(viewer.x, viewer.y);
    if (r) { const k = keeperOf(r); add(`k${r.id}`, k.x, k.y, () => { lacunari(g.ctx, k.x - cx, k.y - cy + 8 + Math.round(Math.sin(clock / 20) * 2), { tone: r.id * 3 + 2, px: 4 }); g.label(k.name, k.x - cx, k.y - cy - 72, 1, '#ffe8a0'); }); }
    return list;
  }
  for (const t of M.TOWNS) {
    if (Math.abs(t.x - cx - W / 2) > 6200 || Math.abs(t.y - cy - H / 2) > 4600) continue;
    for (const h of M.housesIn(t, cx - 240, cy - 200, cx + W + 240, cy + H + 340)) add(`h${h.x},${h.y}`, h.x, h.y + h.h / 2, () => house(g, h, h.x - cx, h.y - cy, clock));
    for (const [lx, ly] of lampsOf(t)) add(`l${lx},${ly}`, lx, ly, () => lamp(g, LOOK[M.TOWNS.indexOf(t)], lx - cx, ly - cy, clock));
    t.walkers.forEach((w, i) => {
      const at = M.walkerAt(w, ws.clock), way = Math.abs(at.dx) > Math.abs(at.dy) ? (at.dx < 0 ? 2 : 3) : at.dy < 0 ? 1 : 0;
      add(`w${t.id}${i}`, at.x, at.y + 18, () => { shadow(g, at.x - cx, at.y - cy + 15, 30); const step = Math.floor(clock / 12 + i) % 2; lacunari(g.ctx, at.x - cx, at.y - cy + 18 - step * 2, { tone: i * 5 + 1, way, step }); });
    });
    add(`n${t.id}`, t.x, t.y - 120, () => { // the city's name stone
      const x = t.x - cx, y = t.y - cy - 130;
      box(g, [20, 11, 8], x - 84, y - 34, 168, 42); box(g, [110, 76, 48], x - 80, y - 30, 160, 34); box(g, [212, 160, 88], x - 76, y - 26, 152, 3); g.label(t.name, x, y - 16, 2, '#ffe8b0');
    });
  }
  const o = viewer.os;
  for (const w of waysideList()) add(`s${w.x},${w.y}`, w.x, w.y, () => wayside(g, w, w.x - cx, w.y - cy, clock));
  for (const p of M.OUTPOSTS) add(`o${p.route}`, p.x, p.y + 46, () => outpost(g, p, p.x - cx, p.y - cy, clock));
  for (const gt of M.GATES) add(`g${gt.route}${gt.t}`, gt.x, gt.y + 10, () => gate(g, gt, gt.x - cx, gt.y - cy, gt.need.startsWith('seal:') ? ws.seals.includes(+gt.need.slice(5)) : ws.tools.includes(gt.need), clock));
  for (const t of M.TRAINERS) add(t.id, t.x, t.y + 16, () => {
    const beaten = viewer && ws.beaten?.[t.id];
    shadow(g, t.x - cx, t.y - cy + 14, 30);
    lacunari(g.ctx, t.x - cx, t.y - cy + 16, { tone: t.id.charCodeAt(2) * 3 });
    if (!beaten && !o?.b) g.label('!', t.x - cx, t.y - cy - 50 - Math.abs(Math.sin(clock / 12)) * 5, 2, '#ffd860');
  });
  for (const al of ws.maw?.allies ?? []) add(`a${al.sp}${al.x | 0}`, al.x, al.y + 12, () => {
    const s = SPECIES[al.sp];
    shadow(g, al.x - cx, al.y - cy + 10, 34);
    alien(g.ctx, s.art, s.col, al.x - cx, al.y - cy + 14 - (al.down ? 0 : Math.abs(Math.sin(clock / 9)) * 4), s.big ? 4 : 3, { alpha: al.down ? 0.4 : 1, flip: ws.fight && al.x > ws.fight.mx });
  });
  return list;
}

/** Under your feet: the ray that carries you when you glide. */
export function underOs3(g, p, x, y) {
  if (M.inRooms(p.y) || M.terrain(p.x, p.y) !== M.ACID) return;
  const a = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.face] ?? 0, k = Math.round(a / (Math.PI / 12));
  centred(g, frame('osseon/ray', 24, (k + 24) % 24), x, y + 12);
}

/** The light: a blue night over everything, and real dark in the pass. */
export function shadeOs3(g, ws, x, y, clock, p) {
  if (M.inRooms(p.y)) return;
  const inTown = !!M.townAt(p.x, p.y);
  box(g, [40, 14, 20, inTown ? 6 : 30], 0, 0, W, H);
  const sea = M.townAt(p.x, p.y)?.water || M.terrain(p.x, p.y) === M.ACID;
  for (let i = 0; i < 70; i++) {
    const r = hsh(i, 3), px = (((hsh(i, 1) * 1400 - (p.x - x) * (0.5 + r) + Math.sin(clock / 60 + i) * 30) % W) + W) % W, py = (((hsh(i, 2) * 900 - (p.y - y) * (0.5 + r) - clock * (0.2 + r * 0.5)) % H) + H) % H;
    const a = 70 + 90 * Math.sin(clock / 20 + i * 7);
    box(g, sea ? [150, 255, 230, a] : [255, 188, 100, a], Math.round(px / 4) * 4, Math.round(py / 4) * 4, 4, 4);
  }
  haze(g, p.x - x, p.y - y, clock);
  const dim = g.ctx.createRadialGradient(x, y, 130, x, y, 560);
  dim.addColorStop(0, 'rgba(10,4,8,0)');
  dim.addColorStop(1, inTown ? 'rgba(10,4,8,0.34)' : 'rgba(10,4,8,0.62)');
  g.ctx.fillStyle = dim;
  g.ctx.fillRect(0, 0, W, H);
  const on = M.onRoute(p.x, p.y);
  if (!on?.r.dark || on.d > 200) return;
  const depth = Math.max(0, Math.min(1, Math.min(on.t - on.r.dark[0] + 0.04, on.r.dark[1] + 0.04 - on.t) / 0.05));
  if (!depth) return;
  const lit = ws.tools.includes('light'), reach = lit ? 230 : 80, ctx = g.ctx;
  const grad = ctx.createRadialGradient(x, y, reach * 0.4, x, y, reach);
  grad.addColorStop(0, 'rgba(255,220,140,0)');
  grad.addColorStop(1, `rgba(3,2,10,${0.96 * depth})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}
