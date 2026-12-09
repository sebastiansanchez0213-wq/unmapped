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
  g.label(r.kind === 'outpost' ? r.name : r.kind === 'trial' ? town.trial.name : town.name, x + RW / 2, y - 44, 2, '#ffdca0');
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
function paintHouse(h, face) {
  const L = LOOK[h.city], special = h.kind === 'trial' || h.kind === 'shop' || h.kind === 'rest';
  const w = Math.round(h.w / D), tall = Math.round(h.h / D), up = 18, pad = 4;
  const image = Object.assign(document.createElement('canvas'), { width: (w + pad * 2) * 2, height: (tall + up + 3) * 2 });
  const c = image.getContext('2d'), seed = (h.art ?? 0) + w * 7 + tall;
  c.scale(2, 2);
  const half = v => Math.round(v * 2) / 2; // one fine pixel is half a unit
  const dot = (col, x, y, bw = 1, bh = 1) => { c.fillStyle = typeof col === 'string' ? col : hue(col, 1); c.fillRect(half(x), half(y), Math.max(0, half(bw)), Math.max(0, half(bh))); };
  const roof = special ? L.special[h.kind] : L.roofs[(h.art ?? 0) % L.roofs.length];
  const wall = L.walls[((h.art ?? 0) >> 2) % L.walls.length];
  const base = up + tall, ink = [10, 6, 10], mid = pad + w / 2, windows = [];
  const body = (x0, y0, bw) => { // stone walls with a post at each corner
    x0 = Math.round(x0); bw = Math.round(bw);
    const bh = base - y0;
    dot(ink, x0 - 1, y0, bw + 2, bh + 1);
    for (let y = y0, row = 0; y < base; y += 2, row++) for (let x = -(row % 2) * 2; x < bw; x += 4) {
      const a = Math.max(0, x), n = Math.min(bw, x + 3.5) - a, k = (0.82 + hsh(x + seed, y) * 0.32) * (a > bw - 7 ? 0.72 : 1), t = Math.min(1.5, base - y);
      dot(hue(wall, k), x0 + a, y, n, t); dot(hue(wall, k * 1.28), x0 + a, y, n, 0.5);
      if (hsh(y, x + seed) > 0.8) dot(hue(wall, k * 0.7), x0 + a + 1, y + 0.5, 1, 0.5);
    }
    for (const x of [x0, x0 + bw - 2]) { dot(L.trim, x, y0, 2, bh); dot(L.rim, x, y0, 1, bh); }
    dot('rgba(0,0,0,0.45)', x0, y0 + 1, bw, 2);
  };
  const roofOn = (cx, y, wide, high, shape) => { // shingles, course by course, following the roof's outline
    let top = y, last = wide;
    for (let k = 0, row = 0; k < high; k += 1.5, row++) {
      const f = k / high, hw = Math.max(1, half(wide * (shape === 'point' ? 1 - f * 0.92 : shape === 'dome' ? Math.sqrt(1 - f * f * 0.96) : 1 - f * 0.22)));
      const x0 = cx - hw, col = f > 0.65 ? 1.15 : 0.95, at = y - k - 1.5;
      dot(ink, x0 - 0.5, at - 0.5, hw * 2 + 1, 2);
      dot(hue(roof, col), x0, at, hw * 2, 1.5); dot(hue(roof, col * 1.35), x0, at, hw * 2, 0.5);
      for (let x = (row % 2) * 1.5 + 1; x < hw * 2 - 0.5; x += 3) { dot(hue(roof, col * 0.55), x0 + x, at + 0.5, 0.5, 1); dot(hue(roof, col * (0.85 + hsh(x, row + seed) * 0.4)), x0 + x + 0.5, at + 0.5, 2, 0.5); }
      dot(L.rim, x0 - 0.5, at + 0.5, 0.5, 1); dot(hue(L.rim, 0.65), x0 + hw * 2, at + 0.5, 0.5, 1);
      top = at; last = hw;
    }
    dot(ink, cx - last - 0.5, top - 1.5, last * 2 + 1, 1.5); dot(L.rim, cx - last, top - 1, last * 2, 1);
    dot(ink, cx - wide - 1.5, y - 0.5, wide * 2 + 3, 2); dot(L.rim, cx - wide - 1, y, wide * 2 + 2, 0.5); dot(hue(L.rim, 0.6), cx - wide - 1, y + 0.5, wide * 2 + 2, 0.5);
    return top;
  };
  const pane = (x, y) => {
    x = half(x); y = half(y);
    dot(ink, x - 1, y - 1, 6, 6.5); dot(L.rim, x - 0.5, y - 0.5, 5, 5); dot(ink, x, y, 4, 4);
    dot(L.glow, x + 0.5, y + 0.5, 3, 3); dot(hue(L.glow, 0.7), x + 0.5, y + 2.5, 3, 1); dot([255, 244, 210], x + 0.5, y + 0.5, 0.5, 1.5);
    dot(ink, x + 2, y, 0.5, 4); dot(ink, x, y + 2, 4, 0.5);
    dot(L.rim, x - 1.5, y + 4.5, 7, 1); dot(ink, x - 1.5, y + 5.5, 7, 0.5);
    for (const s of [-2.5, 5]) { dot(ink, x + s, y - 0.5, 1.5, 5); dot(L.trim, x + s + 0.5, y, 0.5, 4); }
    windows.push([x, y]);
  };
  const door = cx => {
    const dw = special ? 9 : 6, dh = 10, dx = Math.round(cx - dw / 2);
    dot(ink, dx - 2, base - dh - 2, dw + 4, dh + 2); dot(L.rim, dx - 1, base - dh - 1, dw + 2, dh + 1); dot(ink, dx - 1, base - dh - 1, 1, 1); dot(ink, dx + dw, base - dh - 1, 1, 1);
    dot(special ? L.glow : L.trim, dx, base - dh, dw, dh);
    if (special) dot(ink, dx + Math.floor(dw / 2), base - dh, 1, dh);
    else { for (let i = 1; i < dw; i += 1.5) dot(ink, dx + i, base - dh + 0.5, 0.5, dh - 0.5); for (const y of [2.5, dh - 3]) { dot(L.rim, dx, base - dh + y, dw, 0.5); dot(ink, dx, base - dh + y + 0.5, dw, 0.5); } dot(L.glow, dx + dw - 1.5, base - 5, 1, 1); }
    dot(hue(L.rim, 0.7), dx - 2, base, dw + 4, 1);
  };
  const horns = (cx, y, wide) => { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) dot(k > 2 ? [222, 204, 170] : L.rim, cx + s * (wide + k) - 1, y - k, 2, 2); };
  const shape = special ? 'gable' : h.shape ?? 'gable';
  dot('rgba(0,0,0,0.5)', pad + 1, base - 1, w + 2, 3);
  let doorAt = mid;
  if (shape === 'dome') {
    const e = base - Math.round(tall * 0.45);
    body(pad + 2, e, w - 4);
    const top = roofOn(mid, e, w / 2 + 1, tall * 0.65, 'dome');
    dot(L.rim, mid - 1, top - 6, 2, 5); dot(L.glow, mid - 2, top - 8, 4, 3);
    pane(mid - 2, e - 11); pane(pad + 5, e + 4); pane(pad + w - 9, e + 4);
  } else if (shape === 'tower') {
    const tw = Math.round(w * 0.54), e = base - Math.round(tall * 0.86), side = (w - tw) / 2 + 2;
    for (const x of [pad, pad + w - side]) { body(x, base - 13, side); roofOn(x + side / 2, base - 13, side / 2 + 1, 6, 'flat'); }
    body(mid - tw / 2, e, tw);
    const top = roofOn(mid, e, tw / 2 + 3, tall * 0.55, 'point');
    dot(L.rim, mid - 1, top - 6, 2, 5);
    pane(mid - 2, e + 4); pane(mid - 2, e + 13);
  } else if (shape === 'twin') {
    const e = base - Math.round(tall * 0.46);
    body(pad, e, w);
    for (const k of [0.27, 0.73]) { const top = roofOn(pad + w * k, e, w * 0.27 + 1, tall * 0.55, 'point'); dot(L.rim, pad + w * k - 1, top - 4, 2, 3); pane(pad + w * k - 2, e - 9); }
    pane(pad + 4, e + 4); pane(pad + w - 8, e + 4);
  } else if (shape === 'pagoda') {
    const e = base - 13;
    body(pad, e, w); roofOn(mid, e, w / 2 + 3, 8, 'flat');
    body(mid - w * 0.34, e - 17, w * 0.68);
    dot(ink, mid - w * 0.34, e - 7, w * 0.68, 1);
    roofOn(mid, e - 17, w * 0.34 + 4, 8, 'flat');
    const top = roofOn(mid, e - 26, w * 0.22 + 2, 12, 'point');
    horns(mid, top + 2, 1);
    pane(mid - 9, e - 15); pane(mid + 5, e - 15); pane(pad + 3, e + 3); pane(pad + w - 7, e + 3);
  } else if (shape === 'mushroom') {
    const e = base - 14, sw = w * 0.62;
    body(mid - sw / 2, e, sw);
    roofOn(mid, e, w / 2 + 3, tall * 0.6, 'dome');
    for (const [x, y, s] of [[-0.28, 6, 3], [0.14, 11, 4], [0.3, 4, 2], [-0.08, 15, 2]]) { dot(ink, mid + w * x - 1, e - y - 1, s + 2, s + 1); dot(L.glow, mid + w * x, e - y, s, s - 1); }
    pane(mid + sw / 2 - 7, e + 3);
    doorAt = mid - 3;
  } else if (shape === 'ell') {
    const lw = Math.round(w * 0.56), e = base - Math.round(tall * 0.68), low = base - 14;
    body(pad + lw - 1, low, w - lw + 1); roofOn(pad + lw + (w - lw) / 2, low, (w - lw) / 2 + 2, 7, 'flat');
    body(pad, e, lw);
    const top = roofOn(pad + lw / 2, e, lw / 2 + 2, tall * 0.45, 'point');
    horns(pad + lw / 2, top + 2, 1);
    pane(pad + lw / 2 - 2, e + 4); pane(pad + lw / 2 - 2, e + 13);
    doorAt = pad + lw + (w - lw) / 2;
  } else {
    const e = base - Math.round(tall * 0.5);
    body(pad, e, w);
    const top = roofOn(mid, e, w / 2 + 2, tall * 0.62, 'point');
    horns(mid, top + 3, 2);
    pane(mid - 2, e - 10); pane(pad + 4, e + 4); pane(pad + w - 8, e + 4);
  }
  door(doorAt);
  return { image, up, pad, windows, base, door: true };
}
export function house(g, h, x, y, clock) {
  const L = LOOK[h.city], face = facing(h), key = `${h.city} ${h.kind} ${h.w} ${h.h} ${h.art} ${face} ${h.shape}`;
  let b = built.get(key);
  if (!b) built.set(key, b = paintHouse(h, face));
  const left = Math.round(x - h.w / 2) - b.pad * D, top = Math.round(y - h.h / 2) - b.up * D, base = top + b.base * D;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(b.image, left, top, b.image.width * D / 2, b.image.height * D / 2);
  // light spilling out, breathing
  const a = 18 + 8 * Math.sin(clock / 23 + h.x);
  for (const [wx, wy] of b.windows) box(g, [...L.glow, a], left + (wx - 1) * D, top + (wy - 1) * D, 48, 48);
  if (b.door) box(g, [...L.glow, a + 6], x - 24, base, 40, 8);
  if (h.kind !== 'trial' && h.kind !== 'shop' && h.kind !== 'rest') return;
  const sign = h.kind === 'trial' ? 'TRIAL HALL' : h.kind === 'shop' ? 'TRADER' : 'REST', sw = sign.length * 12 + 24, sy = base - 108;
  box(g, [8, 5, 8], x - sw / 2 - 4, sy - 4, sw + 8, 28); box(g, L.rim, x - sw / 2, sy, sw, 20); box(g, [20, 12, 14], x - sw / 2 + 4, sy + 4, sw - 8, 12);
  g.label(sign, x, sy + 3, 2, `rgb(${L.glow})`);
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
  box(g, [40, 14, 20, 30], 0, 0, W, H);
  const sea = M.townAt(p.x, p.y)?.water || M.terrain(p.x, p.y) === M.ACID;
  for (let i = 0; i < 70; i++) {
    const r = hsh(i, 3), px = (((hsh(i, 1) * 1400 - (p.x - x) * (0.5 + r) + Math.sin(clock / 60 + i) * 30) % W) + W) % W, py = (((hsh(i, 2) * 900 - (p.y - y) * (0.5 + r) - clock * (0.2 + r * 0.5)) % H) + H) % H;
    const a = 70 + 90 * Math.sin(clock / 20 + i * 7);
    box(g, sea ? [150, 255, 230, a] : [255, 188, 100, a], Math.round(px / 4) * 4, Math.round(py / 4) * 4, 4, 4);
  }
  haze(g, p.x - x, p.y - y, clock);
  const dim = g.ctx.createRadialGradient(x, y, 130, x, y, 560);
  dim.addColorStop(0, 'rgba(10,4,8,0)');
  dim.addColorStop(1, 'rgba(10,4,8,0.62)');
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
