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

const BROWN = { ground: [78, 54, 42], road: [188, 152, 112], wall: [238, 214, 176], walls: [[238, 214, 176], [216, 186, 146]], roofs: [[160, 88, 48], [128, 68, 42], [184, 116, 60]], special: { trial: [208, 142, 60], shop: [168, 98, 52], rest: [134, 74, 56] }, trim: [88, 52, 34], glow: [255, 196, 110] };
const TEAL = { ground: [12, 72, 86], road: [150, 208, 200], wall: [222, 244, 236], walls: [[222, 244, 236], [188, 228, 220]], roofs: [[28, 134, 140], [18, 104, 120], [48, 162, 156]], special: { trial: [58, 184, 172], shop: [32, 142, 150], rest: [24, 114, 134] }, trim: [14, 76, 88], glow: [184, 255, 236] };
const LOOK = [BROWN, BROWN, BROWN, TEAL, BROWN];
const tiles = new Map();
function tile(tx, ty) {
  const key = `${tx},${ty}`;
  let image = tiles.get(key);
  if (image) return image;
  image = document.createElement('canvas');
  image.width = image.height = N;
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N), kinds = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) kinds[j * N + i] = M.terrain((tx * N + i) * CELL + 2, (ty * N + j - 1) * CELL + 2);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const wx = tx * N + i, wy = ty * N + j, k = kinds[(j + 1) * N + i], above = kinds[j * N + i], r = hsh(wx, wy);
      let c = GROUND[k][r > 0.93 ? 1 : r < 0.07 ? 2 : 0];
      const town = k === M.FLOOR || k === M.ROAD || k === M.WALK || k === M.ACID ? M.townAt(wx * CELL, wy * CELL) : null;
      if (town) {
        const L = LOOK[M.TOWNS.indexOf(town)];
        if (k === M.FLOOR) c = L.ground.map(v => v * ((wx % 12 === 0 || wy % 12 === 0) ? 0.8 : r > 0.94 ? 1.2 : 1));
        else if (k === M.ROAD) c = L.road.map(v => v * (wy % 6 === 0 || (wx + (Math.floor(wy / 6) % 2) * 4) % 8 === 0 ? 0.78 : r > 0.9 ? 1.08 : 1)); // laid stones
        else if (k === M.WALK) c = L.road.map(v => v * (wx % 5 === 0 ? 0.66 : r > 0.9 ? 1.1 : 1)); // planks
        else c = L.ground.map(v => v * ((wy + Math.round(Math.sin(wx / 5) * 2)) % 11 === 0 ? 1.45 : 1)); // the city's water
      }
      if (k === M.TUFT) c = (wx * 3 + Math.floor(wy / 3) * 7) % 11 === 0 && wy % 3 !== 0 ? GROUND[k][1] : (wx + wy) % 7 === 0 ? GROUND[k][2] : GROUND[k][0];
      else if (k === M.ACID && (wy + Math.round(Math.sin(wx / 5) * 2)) % 11 === 0) c = GROUND[k][1];
      else if (k === M.SAND && (wy + Math.round(Math.sin(wx / 9) * 3)) % 14 === 0) c = GROUND[k][2];
      else if (k === M.OUT) { // a thicket of old bone
        const bx = Math.floor(wx / 9), by = Math.floor(wy / 13), h = hsh(bx, by), dx = wx - bx * 9 - 4, dy = wy - by * 13;
        if (h > 0.62 && Math.abs(dx) <= Math.max(0, (dy - 2) / 4) && dy > 2) c = dx < 0 ? [118, 90, 70] : [80, 60, 48];
      }
      if (above !== k && town) { if (k === M.ROAD || k === M.WALK) c = [18, 14, 30]; }
      else if (above !== k) { if (above === M.OUT) c = [8, 7, 20]; else if (k === M.ACID) c = [170, 250, 255]; else if (above === M.ACID) c = [52, 44, 66]; }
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
function house(g, h, x, y, clock) {
  const L = LOOK[h.city], R = v => Math.round(v / 3) * 3;
  const w = R(h.w), left = R(x - w / 2), base = R(y + h.h / 2), top = R(y - h.h / 2);
  const special = h.kind === 'trial' || h.kind === 'shop' || h.kind === 'rest';
  const roof = special ? L.special[h.kind] : L.roofs[h.art % L.roofs.length];
  const wall = special ? L.wall : L.walls[(h.art >> 2) % L.walls.length];
  const lit = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
  const ink = [14, 10, 24], style = special ? (h.kind === 'trial' ? 1 : 0) : h.art % 3;
  const roofH = R(h.h * 0.42), eaves = top + roofH, wallH = base - eaves;
  box(g, [0, 0, 0, 95], left + 12, base - 9, w + 9, 21); // its shadow
  // walls: lit face, shaded right side, courses of brick, a stone foot
  box(g, ink, left - 3, eaves - 3, w + 6, wallH + 6);
  box(g, wall, left, eaves, w, wallH);
  box(g, lit(wall, 0.72), left + w - 24, eaves, 24, wallH);
  for (let j = 15; j < wallH - 18; j += 15) for (let i = (j % 30 ? 6 : 21); i < w - 30; i += 42) box(g, lit(wall, 0.88), left + i, eaves + j, 18, 3);
  box(g, lit(wall, 0.5), left, base - 15, w, 15);
  box(g, lit(wall, 0.6), left, eaves, w, 9); // shade under the roof
  // the roof
  if (style === 1) { // pointed, in steps
    const steps = Math.floor((roofH + 30) / 12);
    for (let k = 0; k < steps; k++) {
      const half = R((w / 2 + 15) * (1 - k / (steps + 1.5))), ry = eaves - (k + 1) * 12;
      box(g, ink, x - half - 3, ry - 3, half * 2 + 6, 18);
      box(g, roof, x - half, ry, half * 2, 12);
      box(g, lit(roof, 0.7), x - half, ry + 9, half * 2, 3);
      box(g, lit(roof, 1.25), x - half, ry, R(half * 0.7), 3);
    }
  } else if (style === 2) { // a dome
    const rows = Math.floor(roofH / 9) + 2;
    for (let k = 0; k < rows; k++) {
      const half = R((w / 2 + 9) * Math.sqrt(1 - (k / rows) ** 2)), ry = eaves - (k + 1) * 9;
      box(g, ink, x - half - 3, ry - 3, half * 2 + 6, 15);
      box(g, k % 3 === 2 ? lit(roof, 0.75) : roof, x - half, ry, half * 2, 9);
      box(g, lit(roof, 1.3), x - half + 9, ry, R(half * 0.45), 6);
    }
  } else { // a deep tiled roof
    box(g, ink, left - 15, top - 3, w + 30, roofH + 12);
    box(g, roof, left - 12, top, w + 24, roofH + 6);
    for (let j = 15; j < roofH; j += 15) {
      box(g, lit(roof, 0.68), left - 12, top + j, w + 24, 3);
      for (let i = (j % 30 ? 0 : 12); i < w + 12; i += 24) box(g, lit(roof, 0.8), left - 12 + i, top + j - 12, 3, 12);
    }
    box(g, lit(roof, 1.35), left - 12, top, w + 24, 9);
    box(g, lit(roof, 0.5), left - 12, eaves + 3, w + 24, 6);
    const cx = left + (h.art % 2 ? 24 : w - 48); // chimney
    box(g, ink, cx - 3, top - 27, 30, 33); box(g, L.trim, cx, top - 24, 24, 30); box(g, lit(L.trim, 1.3), cx - 3, top - 27, 30, 6);
  }
  for (const s of [-1, 1]) { // bone posts at the corners
    const px = s < 0 ? left - 3 : left + w - 12;
    box(g, ink, px - 3, eaves - 6, 21, wallH + 9); box(g, L.trim, px, eaves - 3, 15, wallH + 3); box(g, lit(L.trim, 1.3), px, eaves - 3, 6, wallH + 3);
  }
  // windows, lit from inside
  const win = (wx, wy) => {
    box(g, ink, wx - 3, wy - 3, 36, 42); box(g, L.trim, wx, wy, 30, 36); box(g, L.glow, wx + 3, wy + 3, 24, 30);
    box(g, [255, 255, 255, 170], wx + 6, wy + 6, 6, 12); box(g, ink, wx + 14, wy + 3, 3, 30); box(g, ink, wx + 3, wy + 17, 24, 3);
    box(g, lit(roof, 0.9), wx - 3, wy + 39, 36, 6);
  };
  const dw = special ? 60 : 42, dh = Math.min(wallH - 12, special ? 72 : 57), wy = eaves + R((wallH - dh) / 2) + 3;
  for (let off = dw / 2 + 21; off + 36 < w / 2 - 9; off += 54) { win(R(x + off), wy); win(R(x - off - 30), wy); }
  // the door
  box(g, ink, x - dw / 2 - 6, base - dh - 6, dw + 12, dh + 6);
  box(g, L.trim, x - dw / 2 - 3, base - dh - 3, dw + 6, dh + 3);
  box(g, special ? [40, 26, 54] : lit(roof, 0.55), x - dw / 2 + 3, base - dh + 3, dw - 6, dh - 3);
  if (special) { box(g, [...L.glow, 150 + 60 * Math.sin(clock / 20)], x - dw / 2 + 9, base - dh + 9, dw - 18, dh - 9); box(g, ink, x - 2, base - dh + 3, 3, dh - 3); }
  else box(g, L.glow, x + dw / 2 - 12, base - R(dh / 2), 6, 6);
  box(g, lit(L.trim, 0.7), x - dw / 2 - 12, base, dw + 24, 6); // step
  if (!special) return;
  const sign = h.kind === 'trial' ? 'TRIAL HALL' : h.kind === 'shop' ? 'TRADER' : 'REST';
  const sw = sign.length * 12 + 24, sy = base - dh - 33;
  box(g, ink, x - sw / 2 - 3, sy - 3, sw + 6, 30); box(g, roof, x - sw / 2, sy, sw, 24); box(g, [30, 18, 40], x - sw / 2 + 3, sy + 3, sw - 6, 18);
  g.label(sign, x, sy + 5, 2, '#fff6d8');
  if (h.kind === 'trial') for (const s of [-1, 1]) { // banners and braziers
    box(g, ink, x + s * (w / 2 + 21) - 6, base - 99, 12, 99); box(g, L.trim, x + s * (w / 2 + 21) - 3, base - 96, 6, 96);
    const f = Math.sin(clock / 7 + s) * 4;
    box(g, [...L.glow, 80], x + s * (w / 2 + 21) - 15, base - 126, 30, 33); box(g, L.glow, x + s * (w / 2 + 21) - 6, base - 117 - f, 12, 18 + f);
  }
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
    for (const h of t.houses) add(`h${h.x},${h.y}`, h.x, h.y + h.h / 2, () => house(g, h, h.x - cx, h.y - cy, clock));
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
  box(g, [50, 24, 20, 22], 0, 0, W, H);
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
