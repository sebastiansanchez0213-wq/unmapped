// Drawing and keys of Osseon 3.0: the land, the cities, the rooms, and who stands in them. Battle, menus and maps
// are in os3ui.js. Everything is square pixels in deep blue, cyan and bone.

import * as M from '../sim/os3/map.js';
import { CITIES, SPECIES } from '../sim/os3/data.js';
import { keeperOf } from '../sim/os3/world.js';
import { HOLE, WARN } from '../sim/os3/boss.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { frame, centred } from './gameart.js';
import { shadow } from './planetdraw.js';
import { drawFight } from './osseonart.js';
import { alien } from './os3sprites.js';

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
        if (town.water && k !== M.WALK) c = L.ground.map(v => v * ((wy + Math.round(Math.sin(wx / 5) * 2)) % 11 === 0 ? 1.5 : 1));
        else {
          // how worn the ground is here: all path in the middle of a street, none a few strides off it
          const far = M.streetDist(town, x, y) + 22;
          const worn = Math.max(0, Math.min(1, (44 - far) / 62 + (soft(x / 44, y / 44) - 0.5) * 0.9));
          const lump = soft(x / 90, y / 90) * 0.28 + 0.86, grit = r > 0.95 ? 1.22 : r < 0.06 ? 0.8 : 1;
          c = L.ground.map((v, n) => (v + (L.road[n] - v) * worn) * lump * grit);
          if (worn > 0.45 && hsh(Math.floor(wx / 3), Math.floor(wy / 2)) > 0.9) c = c.map(v => v * ((wy % 2) ? 0.78 : 1.2)); // pebbles
        }
      }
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
  box(g, [6, 5, 14], 0, 0, W, H);
  const x = r.rx - cx, y = r.ry - cy, town = r.kind === 'outpost' ? null : CITIES[r.at.city], tint = town?.tint ?? [96, 84, 112];
  box(g, tint.map(v => v * 0.75), x - 14, y - 14, M.ROOM_W + 28, M.ROOM_H + 28);
  box(g, [58, 50, 70], x, y, M.ROOM_W, M.ROOM_H);
  for (let j = 84; j < M.ROOM_H; j += 32) for (let i = (j / 32) % 2 * 24; i < M.ROOM_W - 20; i += 48) box(g, [66, 57, 80], x + i, y + j, 44, 28);
  box(g, tint, x, y, M.ROOM_W, 84);
  for (let i = 20; i < M.ROOM_W; i += 56) { box(g, [226, 214, 190], x + i, y + 6, 10, 72); box(g, [150, 138, 126], x + i + 10, y + 6, 4, 72); }
  const beat = 0.5 + 0.5 * Math.sin(clock / 18);
  for (const i of [70, M.ROOM_W - 100]) { // acid lamps
    box(g, [120, 240, 255, 40 + beat * 40], x + i - 14, y + 20, 58, 58);
    box(g, [30, 26, 44], x + i, y + 34, 30, 36); box(g, [120, 240, 255], x + i + 6, y + 40 + beat * 6, 18, 24 - beat * 6);
  }
  const door = (dx, dy, w, h, label) => { box(g, [12, 10, 22], x + dx, y + dy, w, h); box(g, [150, 240, 255], x + dx + 6, y + dy + 4, w - 12, 4); g.label(label, x + dx + w / 2, y + dy - 12, 1, '#bff6ff'); };
  if (r.kind === 'outpost') { door(0, 200, 40, 120, 'BACK'); door(M.ROOM_W - 40, 200, 40, 120, 'ONWARD'); }
  else door(M.ROOM_W / 2 - 46, M.ROOM_H - 22, 92, 22, 'OUT');
  g.label(r.kind === 'outpost' ? r.name : r.kind === 'trial' ? town.trial.name : town.name, x + M.ROOM_W / 2, y - 34, 2, '#ffe8a0');
  if (r.kind === 'trial') for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { box(g, [226, 214, 190], x + 310 + s * 190 - 8, y + 130 + j * 80, 16, 44); box(g, [120, 240, 255], x + 310 + s * 190 - 5, y + 122 + j * 80, 10, 10); }
  if (r.kind === 'shop' || r.shop) for (let i = 0; i < 6; i++) { box(g, [96, 70, 62], x + 90 + i * 76, y + 92, 52, 12); box(g, [[150, 240, 255], [240, 240, 250], [180, 150, 255]][i % 3], x + 102 + i * 76, y + 74, 22, 18); }
  if (r.kind === 'rest') for (const i of [100, 440]) { box(g, [172, 150, 128], x + i, y + 220, 90, 130); box(g, [226, 214, 190], x + i + 10, y + 230, 70, 28); }
  const k = keeperOf(r);
  box(g, [96, 70, 90], k.x - cx - 70, k.y - cy + 6, 140, 22);
  box(g, [226, 214, 190], k.x - cx - 70, k.y - cy + 4, 140, 6);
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
const D = 4, built = new Map();
const hue = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k))))})`;
function paintHouse(h) {
  const L = LOOK[h.city], special = h.kind === 'trial' || h.kind === 'shop' || h.kind === 'rest';
  const w = Math.round(h.w / D), tall = Math.round(h.h / D), up = 16, pad = 6;
  const image = Object.assign(document.createElement('canvas'), { width: w + pad * 2, height: tall + up + 4 });
  const c = image.getContext('2d'), seed = (h.art ?? 0) + w * 7 + tall;
  const dot = (col, x, y, bw = 1, bh = 1) => { c.fillStyle = typeof col === 'string' ? col : hue(col, 1); c.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
  const roof = special ? L.special[h.kind] : L.roofs[(h.art ?? 0) % L.roofs.length];
  const wall = L.walls[((h.art ?? 0) >> 2) % L.walls.length];
  const base = up + tall, roofH = Math.round(tall * 0.46), eaves = up + roofH, mid = pad + w / 2, ink = [10, 6, 10];
  const style = h.kind === 'trial' ? 1 : special ? 0 : seed % 3;
  dot('rgba(0,0,0,0.45)', pad + 3, base - 2, w + 3, 5);
  // stone walls, each block its own shade
  dot(ink, pad - 1, eaves - 1, w + 2, base - eaves + 2);
  for (let j = eaves, row = 0; j < base; j += 4, row++) for (let i = -(row % 2) * 4; i < w; i += 8) {
    const x0 = Math.max(0, i), bw = Math.min(w, i + 7) - x0, k = 0.82 + hsh(i + seed, j) * 0.36;
    if (bw <= 0) continue;
    const bh = Math.min(3, base - j);
    dot(hue(wall, k * (x0 > w - 9 ? 0.68 : 1)), pad + x0, j, bw, bh);
    dot(hue(wall, k * 1.28), pad + x0, j, bw, 1);
  }
  for (let n = 0; n < w; n++) if (hsh(n, seed) > 0.8) dot(hue(wall, 0.55), pad + hsh(seed, n) * w, eaves + hsh(n, n + seed) * (base - eaves), 1, 2); // cracks
  dot('rgba(0,0,0,0.5)', pad, eaves, w, 3);
  // the roof
  const shingles = (y, x0, x1, row) => {
    dot(ink, x0 - 1, y - 1, x1 - x0 + 2, 5);
    for (let x = x0; x < x1; x += 4) {
      const k = 0.8 + hsh(x + row * 31, seed) * 0.4;
      dot(hue(roof, k), x + (row % 2) * 2, y, Math.min(3, x1 - x - (row % 2) * 2), 3);
      dot(hue(roof, k * 1.45), x + (row % 2) * 2, y, Math.min(3, x1 - x - (row % 2) * 2), 1);
    }
    dot(hue(L.rim, 0.9), x0 - 1, y - 1, 2, 2); dot(hue(L.rim, 0.6), x1 - 1, y - 1, 2, 2);
  };
  const rows = Math.ceil((style === 1 ? roofH + 10 : roofH) / 3);
  for (let k = 0; k < rows; k++) {
    const f = k / rows, half = style === 1 ? (w / 2 + 3) * (1 - f * 0.86) : style === 2 ? (w / 2 + 2) * Math.sqrt(1 - f * f * 0.92) : w / 2 + 4 - Math.round(f * 6);
    shingles(eaves - k * 3 - 2, Math.round(mid - half), Math.round(mid + half), k);
    if (k === rows - 1) { dot(ink, mid - half - 1, eaves - k * 3 - 4, half * 2 + 2, 3); dot(L.rim, mid - half, eaves - k * 3 - 3, half * 2, 1); }
  }
  dot(ink, pad - 4, eaves + 1, w + 8, 3); dot(hue(L.rim, 0.75), pad - 3, eaves + 1, w + 6, 1);
  // bone horns on the ridge, or a smoking stack
  const ridge = eaves - (rows - 1) * 3 - 3;
  if (style === 1) { dot(L.rim, mid - 1, ridge - 8, 2, 8); dot(L.glow, mid - 2, ridge - 11, 4, 4); }
  else if (seed % 2) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) dot(k > 3 ? [226, 206, 170] : L.rim, mid + s * (w / 2 - 6 + k * 0.9) - 1, ridge - k + 3, 2, 2);
  else { dot(ink, pad + 5, ridge - 7, 8, 12); dot(wall, pad + 6, ridge - 6, 6, 10); dot(L.rim, pad + 5, ridge - 7, 8, 2); }
  // posts of old bone
  for (const x of [pad - 1, pad + w - 3]) { dot(ink, x - 1, eaves + 2, 6, base - eaves - 2); dot(L.trim, x, eaves + 3, 4, base - eaves - 4); dot(L.rim, x, eaves + 3, 1, base - eaves - 4); for (let j = eaves + 8; j < base - 3; j += 7) dot(ink, x, j, 4, 1); }
  // door and windows
  const dw = special ? 15 : 11, dh = Math.min(base - eaves - 5, special ? 18 : 15), wy = base - dh + 2, windows = [];
  for (let off = dw / 2 + 5; off + 8 < w / 2 - 3; off += 13) windows.push(Math.round(mid + off), Math.round(mid - off - 8));
  for (const x of windows) {
    const lit = special || hsh(x, seed) > 0.22;
    dot(ink, x - 1, wy - 1, 10, 12); dot(L.rim, x - 1, wy + 10, 10, 1);
    dot(lit ? L.glow : [22, 16, 20], x, wy, 8, 9);
    if (lit) { dot(hue(L.glow, 0.7), x, wy + 6, 8, 3); dot([255, 246, 214], x + 1, wy + 1, 2, 3); }
    dot(ink, x + 4, wy, 1, 9); dot(ink, x, wy + 4, 8, 1);
  }
  dot(ink, mid - dw / 2 - 2, base - dh - 1, dw + 4, dh + 1); dot(ink, mid - dw / 2, base - dh - 3, dw, 2);
  dot(L.rim, mid - dw / 2 - 1, base - dh, dw + 2, dh); dot(L.rim, mid - dw / 2 + 1, base - dh - 2, dw - 2, 2);
  dot(special ? hue(L.glow, 0.62) : L.trim, mid - dw / 2 + 1, base - dh + 1, dw - 2, dh - 1);
  if (special) { dot(L.glow, mid - dw / 2 + 3, base - dh + 4, dw - 6, dh - 4); dot(ink, mid, base - dh + 1, 1, dh - 1); }
  else { for (let i = 2; i < dw - 2; i += 3) dot(ink, mid - dw / 2 + i, base - dh + 2, 1, dh - 2); dot(L.glow, mid + dw / 2 - 4, base - dh / 2, 2, 2); }
  dot(hue(L.rim, 0.6), mid - dw / 2 - 3, base, dw + 6, 2);
  return { image, up, pad, windows, wy, base };
}
function house(g, h, x, y, clock) {
  const L = LOOK[h.city], key = `${h.city} ${h.kind} ${h.w} ${h.h} ${h.art}`;
  let b = built.get(key);
  if (!b) built.set(key, b = paintHouse(h));
  const left = Math.round(x - h.w / 2) - b.pad * D, top = Math.round(y - h.h / 2) - b.up * D, base = top + b.base * D;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(b.image, left, top, b.image.width * D, b.image.height * D);
  // light spilling out, breathing
  const a = 22 + 10 * Math.sin(clock / 23 + h.w);
  for (const wx of b.windows) { box(g, [...L.glow, a], left + (wx - 2) * D, top + (b.wy - 2) * D, 48, 52); box(g, [...L.glow, a], left + (wx - 1) * D, base, 40, 12); }
  box(g, [...L.glow, a + 8], x - 24, base, 48, 8); box(g, [...L.glow, a], x - 36, base + 8, 72, 8);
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
const lamps = new Map();
function lampsOf(t) {
  let list = lamps.get(t.id);
  if (list) return list;
  list = [];
  for (let y = t.y - t.r; y < t.y + t.r; y += 260) for (let x = t.x - t.r; x < t.x + t.r; x += 260) {
    const px = Math.round(x + hsh(x, y) * 180), py = Math.round(y + hsh(y, x) * 180), d = M.streetDist(t, px, py);
    if (d > -14 && d < 30 && Math.hypot(px - t.x, py - t.y) < t.r - 100 && !M.housesIn(t, px, py, px, py).some(h => M.inHouse(h, px, py, 20))) list.push([px, py]);
  }
  lamps.set(t.id, list);
  return list;
}
function lamp(g, L, x, y, clock) {
  const f = Math.sin(clock / 9 + x) * 6;
  box(g, [...L.glow, 18], x - 40, y - 16, 80, 32); box(g, [...L.glow, 22], x - 24, y - 12, 48, 24);
  box(g, [8, 5, 8], x - 6, y - 48, 12, 52); box(g, L.rim, x - 2, y - 44, 4, 44);
  box(g, [...L.glow, 60 + f], x - 16, y - 68, 32, 32); box(g, [8, 5, 8], x - 10, y - 62, 20, 20); box(g, L.glow, x - 6, y - 58, 12, 12); box(g, [255, 246, 214], x - 2, y - 56, 4, 8);
}

function outpost(g, o, x, y, clock) {
  for (let s = -150; s <= 150; s += 20) if (Math.abs(s) > 60) { const px = x - o.uy * s, py = y + o.ux * s; box(g, [20, 16, 34], px - 10, py - 30, 20, 38); box(g, [214, 204, 184], px - 7, py - 34, 14, 36); box(g, [120, 240, 255], px - 3, py - 40, 6, 6); }
  house(g, { kind: 'x', city: 4, w: 132, h: 104 }, x, y - 4, clock);
  box(g, [14, 11, 26, 230], x - o.name.length * 3 - 6, y - 92, o.name.length * 6 + 12, 14);
  g.label(o.name, x, y - 90, 1, '#ffe8a0');
}

function gate(g, gt, x, y, open, clock) {
  const tool = !gt.need.startsWith('seal:'), col = gt.need === 'glide' ? [90, 200, 255] : gt.need === 'light' ? [255, 226, 130] : gt.need === 'burrow' ? [214, 160, 110] : [190, 150, 255];
  for (let s = -135; s <= 135; s += 27) {
    const px = x - gt.uy * s, py = y + gt.ux * s, end = Math.abs(s) > 110;
    if (open && !end) continue;
    box(g, [20, 16, 34], px - 9, py - (end ? 60 : 40), 18, end ? 64 : 44);
    box(g, [226, 214, 190], px - 6, py - (end ? 56 : 36), 12, end ? 58 : 38);
    box(g, [...col, 150 + 90 * Math.sin(clock / 15 + s)], px - 4, py - (end ? 64 : 44), 8, 8);
  }
  if (!open) g.label(tool ? gt.need.toUpperCase() : CITIES[+gt.need.slice(5)].trial.seal, x, y - 72, 1, `rgb(${col})`);
}

const KEEPERS = { trial: ['elder', [190, 130, 210]], shop: ['trader', [90, 190, 190]], rest: ['mender', [200, 190, 230]], home: ['elder', [130, 150, 190]], outpost: ['trader', [210, 160, 120]] };
const WALK = ['lacuraniwalkdown', 'lacuraniwalkup', 'lacuraniwalkleft', 'lacuraniwalkright'];

export function standingOs3(g, ws, cx, cy, clock, viewer) {
  if (!ws.os3 || !viewer) return [];
  const list = [], add = (id, x, y, draw) => { if (x > cx - 220 && x < cx + W + 220 && y > cy - 160 && y < cy + H + 220) list.push({ id, y, draw }); };
  if (M.inRooms(viewer.y)) {
    const r = M.roomOf(viewer.x, viewer.y);
    if (r) { const k = keeperOf(r), [kind, col] = KEEPERS[r.kind]; add(`k${r.id}`, k.x, k.y, () => { alien(g.ctx, kind, col, k.x - cx, k.y - cy + 8 + Math.round(Math.sin(clock / 20) * 2), 4); g.label(k.name, k.x - cx, k.y - cy - 72, 1, '#ffe8a0'); }); }
    return list;
  }
  for (const t of M.TOWNS) {
    if (Math.abs(t.x - cx - W / 2) > t.r + 700 || Math.abs(t.y - cy - H / 2) > t.r + 600) continue;
    for (const h of M.housesIn(t, cx - 240, cy - 200, cx + W + 240, cy + H + 340)) add(`h${h.x},${h.y}`, h.x, h.y + h.h / 2, () => house(g, h, h.x - cx, h.y - cy, clock));
    for (const [lx, ly] of lampsOf(t)) add(`l${lx},${ly}`, lx, ly, () => lamp(g, LOOK[M.TOWNS.indexOf(t)], lx - cx, ly - cy, clock));
    t.walkers.forEach((w, i) => {
      const at = M.walkerAt(w, ws.clock), way = Math.abs(at.dx) > Math.abs(at.dy) ? (at.dx < 0 ? 2 : 3) : at.dy < 0 ? 1 : 0;
      add(`w${t.id}${i}`, at.x, at.y + 18, () => { shadow(g, at.x - cx, at.y - cy + 15, 26); const image = frame(`osseon/${WALK[way]}`, 1); if (image) g.ctx.drawImage(image, Math.round(at.x - cx - 18), Math.round(at.y - cy - 18 - Math.abs(Math.sin(clock / 8 + i)) * 3), 36, 36); });
    });
    add(`n${t.id}`, t.x, t.y - 120, () => { // the city's name stone
      const x = t.x - cx, y = t.y - cy - 130;
      box(g, [20, 16, 34], x - 80, y - 30, 160, 34); box(g, [120, 240, 255], x - 76, y - 26, 152, 3); g.label(t.name, x, y - 16, 2, '#e8faff');
    });
  }
  const o = viewer.os;
  for (const p of M.OUTPOSTS) add(`o${p.route}`, p.x, p.y + 46, () => outpost(g, p, p.x - cx, p.y - cy, clock));
  for (const gt of M.GATES) add(`g${gt.route}${gt.t}`, gt.x, gt.y + 10, () => gate(g, gt, gt.x - cx, gt.y - cy, gt.need.startsWith('seal:') ? ws.seals.includes(+gt.need.slice(5)) : ws.tools.includes(gt.need), clock));
  for (const t of M.TRAINERS) add(t.id, t.x, t.y + 16, () => {
    const beaten = viewer && ws.beaten?.[t.id];
    shadow(g, t.x - cx, t.y - cy + 14, 30);
    alien(g.ctx, ['elder', 'trader', 'mender'][t.id.charCodeAt(2) % 3], [[216, 120, 120], [220, 180, 100], [120, 200, 170], [180, 130, 220]][(t.route + t.id.charCodeAt(2)) % 4], t.x - cx, t.y - cy + 16, 3);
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
