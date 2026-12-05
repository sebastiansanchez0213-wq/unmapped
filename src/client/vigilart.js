// How Vigil looks: the flat banded ground of its four countries (kept in tiles), the Iris Garden's eyes and blooms, the
// storm laid over it, the lashes, the floaters and vespers, and the dim of the eye when it blinks.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as V from '../sim/vigil.js';
import { Canvas, kept } from './pixelcanvas.js';
import { frame, centred } from './gameart.js';
import { apart } from './apart.js';

const BLOCK = 8, TILE = 32, SIZE = BLOCK * TILE;
const [IX, IY] = V.IRIS;

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return (h ^ (h >> 16)) & 0x7fffffff;
}
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y, size, salt) {
  const gx = Math.floor(x / size), gy = Math.floor(y / size), tx = smooth(x / size - gx), ty = smooth(y / size - gy);
  const at = (i, j) => (hash(gx + i + salt, gy + j - salt) % 10001) / 10000;
  const a = at(0, 0), b = at(1, 0), c = at(0, 1), d = at(1, 1);
  return a + (b - a) * tx + (c - a + (a - b + d - c) * tx) * ty;
}

// ---- the ground ----

function irisWeight(x, y) {
  if (x < V.EDGE || x > V.MW - V.EDGE || y < V.EDGE || y > V.MH - V.EDGE) return 0;
  const edge = Math.sin(x * 0.0008) * 330 + Math.sin(y * 0.00063) * 250;
  const t = (V.IRIS_R + edge * 0.32 - Math.hypot(x - IX, y - IY)) / 320;
  return t <= 0 ? 0 : t >= 1 ? 1 : smooth(t);
}
let fwx = 0, fwy = 0;
function fleshField(x, y) {
  fwx = x + (noise(x, y, 720, 501) - 0.5) * 90;
  fwy = y + (noise(x, y, 720, 733) - 0.5) * 90;
  return noise(fwx, fwy, 820, 211) * 0.72 + noise(fwx, fwy, 340, 317) * 0.22 + noise(fwx, fwy, 160, 419) * 0.06;
}
function fleshAt(x, y) {
  const w = irisWeight(x, y);
  return w <= 0 ? -1 : fleshField(x, y) - (1 - w) * 0.32;
}
function groundColour(b, x, y) {
  if (b === V.IRIS_B) {
    const f = fleshAt(x, y);
    if (f < 0.47) return [70, 42, 82];
    if (f < 0.52) return f < 0.49 ? [34, 18, 44] : [112, 54, 94];
    if (f < 0.64) return [176, 114, 138];
    return Math.abs(noise(fwx, fwy, 130, 601) - 0.5) < 0.012 ? [132, 28, 58] : [198, 136, 158];
  }
  const broad = noise(x, y, 320, 137) * 0.65 + noise(x, y, 120, 311) * 0.35;
  if (b === V.FOREST) return broad < 0.43 ? [50, 92, 60] : broad < 0.58 ? [66, 116, 70] : [86, 140, 78];
  if (b === V.LAKE) {
    const wet = noise(x, y, 300, 521) * 0.6 + noise(x, y, 130, 547) * 0.4;
    if (wet > 0.63) return (Math.floor(x / 8) + Math.floor(y / 8) * 3) % 19 === 0 ? [76, 136, 190] : [44, 100, 158];
    return wet > 0.56 ? [66, 128, 178] : wet > 0.535 ? [152, 188, 208] : broad < 0.5 ? [86, 114, 148] : [100, 128, 164];
  }
  if (b === V.CRYSTAL) {
    if (Math.abs(noise(x, y, 240, 601) - 0.5) < 0.016) return (Math.floor(x / 8) + Math.floor(y / 8)) & 1 ? [226, 72, 168] : [255, 130, 206];
    return broad < 0.5 ? [120, 96, 158] : [138, 112, 176];
  }
  return broad < 0.5 ? [94, 98, 134] : [104, 108, 144];
}
const SEAM = [[70, 42, 82], [66, 116, 70], [88, 118, 152], [130, 106, 170]];
const biomeSmall = (x, y) => V.biomeAt((Math.floor(x / 16) + 0.5) * 16, (Math.floor(y / 16) + 0.5) * 16);

const tiles = new Map();
function tile(tx, ty) {
  const key = ty * 100000 + tx;
  let canvas = tiles.get(key);
  if (canvas) return canvas;
  if (tiles.size > 200) tiles.delete(tiles.keys().next().value);
  canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(TILE, TILE), data = image.data;
  for (let j = 0; j < TILE; j++) {
    for (let i = 0; i < TILE; i++) {
      const x = tx * SIZE + i * BLOCK, y = ty * SIZE + j * BLOCK, b = biomeSmall(x + 4, y + 4);
      let c = groundColour(b, x + 4, y + 4);
      const other = [[-16, 0], [16, 0], [0, -16], [0, 16]].map(([a, d]) => biomeSmall(x + 4 + a, y + 4 + d)).find(o => o !== b);
      if (other !== undefined) {
        const o = SEAM[other] ?? [96, 100, 136];
        c = c.map((v, k) => (v + o[k]) >> 1);
      }
      const light = 1 - 0.4 * Math.min(1, Math.hypot(x - IX, y - IY) / 15000);
      const speck = hash(Math.floor(x / 8), Math.floor(y / 8)) % 23 === 0 ? 14 : 0;
      data.set([c[0] * light + speck, c[1] * light + speck, c[2] * light + speck, 255], (j * TILE + i) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  tiles.set(key, canvas);
  return canvas;
}

// ---- how open the great eye is ----

const blinking = clock => (clock >= V.BLINK_EVERY && clock % V.BLINK_EVERY < V.BLINK_FOR ? Math.sin(clock % V.BLINK_EVERY / V.BLINK_FOR * Math.PI) : 0);
const eyeOpen = clock => Math.max(0, 1 - blinking(clock) * 1.3);

// ---- decorations ----

function oval(g, cx, cy, rx, ry, c) {
  g.color(...c);
  for (let dy = -ry; dy <= ry; dy += 2) {
    const half = Math.trunc(Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / Math.max(1, ry)) ** 2))) / 2) * 2;
    g.fill(cx - half, cy + dy, half * 2 + 2, 2);
  }
}
function eye(g, x, y, rx, ry, open, lx, ly, giant, h) {
  if (giant) {
    oval(g, x, y + 3, rx + 30, ry + 24, [26, 12, 32]);
    oval(g, x, y, rx + 27, ry + 21, [112, 58, 92]);
    oval(g, x, y - 1, rx + 23, ry + 17, [166, 104, 130]);
  }
  oval(g, x, y + 1, rx + 6, ry + 6, [26, 12, 32]);
  oval(g, x, y, rx + 4, ry + 4, [118, 64, 100]);
  if (open > 0.15) {
    const eh = Math.max(2, Math.round(ry * open)), ir = Math.max(2, Math.min(eh, Math.trunc(rx * 0.55)));
    oval(g, x, y, rx, eh, [236, 214, 216]);
    const ix = x + Math.trunc(lx * (rx - ir) * 0.85), iy = y + Math.trunc(ly * (eh - ir) * 0.7);
    oval(g, ix, iy, ir, ir, [100, 26, 64]);
    oval(g, ix, iy, Math.max(1, ir - 3), Math.max(1, ir - 3), [190, 72, 108]);
    oval(g, ix, iy, Math.max(1, Math.trunc(ir / 3)), Math.max(2, Math.trunc(ir * 0.75)), [12, 5, 18]);
    g.color(255, 244, 246);
    g.fill(ix - Math.trunc(ir / 2), iy - Math.trunc(ir / 2), 3, 3);
  } else {
    oval(g, x, y, rx, 2, [22, 10, 28]);
    g.color(150, 48, 82);
    g.fill(x - rx + 2, y, rx * 2 - 4, 1);
  }
  g.color(48, 22, 56);
  const lashes = giant ? 11 : 6;
  for (let k = 0; k < lashes; k++) {
    const a = Math.PI + (k + 0.5) * Math.PI / lashes, long = 4 + ((h >> k) & 3);
    const x1 = x + Math.cos(a) * rx, y1 = y + Math.sin(a) * ry * Math.max(0.25, open);
    g.line(x1, y1, x1 + Math.cos(a) * long, y1 + Math.sin(a) * (long + 1));
  }
}

function cells(camX, camY, size, margin, fn) {
  for (let gy = Math.floor((camY - margin) / size); gy <= Math.floor((camY + VIEW_H + margin) / size); gy++) {
    for (let gx = Math.floor((camX - margin) / size); gx <= Math.floor((camX + VIEW_W + margin) / size); gx++) fn(gx, gy);
  }
}
function decorate(g, camX, camY, clock) {
  const open = eyeOpen(clock), midX = camX + VIEW_W / 2, midY = camY + VIEW_H / 2;
  const look = (x, y, h) => {
    let lx = (midX - x) / 240 + Math.sin(clock * 0.013 + h) * 0.25, ly = (midY - y) / 160 + Math.cos(clock * 0.011 + h) * 0.2;
    const m = Math.max(1, Math.hypot(lx, ly));
    return [lx / m, ly / m];
  };
  const place = (gx, gy, size, a, b, pad) => {
    const h = hash(gx * a, gy * b);
    return [h, gx * size + pad + (h >> 8) % (size - pad * 2), gy * size + pad + (h >> 16) % (size - pad * 2)];
  };
  cells(camX, camY, 360, 80, (gx, gy) => { // pools of tears in the flesh
    const [h, x, y] = place(gx, gy, 360, 53, 59, 50);
    if (h % 6 !== 0 || irisWeight(x, y) < 0.5 || fleshAt(x, y) > 0.47) return;
    const rad = 12 + (h >> 4) % 10, ry = Math.trunc(rad * 0.7);
    oval(g, x - camX, y - camY, rad + 3, ry + 2, [120, 60, 98]);
    oval(g, x - camX, y - camY, rad, ry, [126, 148, 192]);
    oval(g, x - camX - 2, y - camY - 1, Math.trunc(rad * 0.6), Math.trunc(ry * 0.6), [172, 194, 228]);
  });
  cells(camX, camY, 72, 40, (gx, gy) => { // blinkblooms
    const h = hash(gx * 97 + 31, gy * 101 + 37);
    if (h % 14 !== 0) return;
    const wx = gx * 72 + (h >> 8) % 72, wy = gy * 72 + (h >> 16) % 72;
    if (irisWeight(wx, wy) < 0.45 || fleshAt(wx, wy) > 0.58) return;
    apart(`bloom ${wx},${wy}`, () => {
    const x = wx - camX, y = wy - camY, tall = 12 + (h >> 4) % 5, sway = Math.round(Math.sin(clock * 0.04 + h) * 1.5);
    g.color(82, 50, 96);
    for (let i = 0; i < tall; i++) g.fill(x + Math.trunc(sway * i / tall) - 1, y - i, 2, 1);
    if (open < 0.3) return oval(g, x + sway, y - tall - 2, 3, 5, [112, 62, 120]);
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3 + (h & 7) * 0.2, r = 2 + open * 4;
      g.color(196, 132, 196);
      g.fill(x + sway + Math.round(Math.cos(a) * r * 1.2) - 2, y - tall - 2 + Math.round(Math.sin(a) * r * 0.6) - 1, 4, 3);
    }
    g.color(255, 232, 164);
    g.fill(x + sway - 2, y - tall - 3, 4, 3);
    });
  });
  cells(camX, camY, 700, 110, (gx, gy) => {
    const [h, x, y] = place(gx, gy, 700, 127, 131, 100);
    if (h % 3 === 0 && irisWeight(x, y) >= 0.6) apart(`great eye ${x},${y}`, () => eye(g, x - camX, y - camY, 22, 14, open, ...look(x, y, h), true, h));
  });
  cells(camX, camY, 260, 90, (gx, gy) => {
    const [h, x, y] = place(gx, gy, 260, 137, 139, 30);
    if (h % 12 === 0 && irisWeight(x, y) >= 0.4 && fleshAt(x, y) >= 0.6) apart(`eye ${x},${y}`, () => eye(g, x - camX, y - camY, 9, 6, open, ...look(x, y, h), false, h));
    const [m, bx, by] = place(gx, gy, 260, 151, 157, 60); // pleat-moths over the foldfields
    if (m % 3 !== 0 || V.biomeAt(bx, by) !== V.FOREST) return;
    apart(`pleat moth ${gx},${gy}`, () => {
    const t = clock * 0.012 + (m & 255) * 0.07;
    const mx = bx + Math.cos(t * 1.1) * 70 - camX, my = by + Math.sin(t * 0.8) * 40 - 20 - camY, flap = Math.sin(clock * 0.3 + m) * 5;
    g.color(214, 236, 188);
    g.poly([mx, mx - 11, mx - 9], [my, my - 6 - flap, my + 5]);
    g.poly([mx, mx + 11, mx + 9], [my, my - 6 - flap, my + 5]);
    });
  });
  cells(camX, camY, 210, 60, (gx, gy) => { // rocks, ruins of shell
    const [h, x, y] = place(gx, gy, 210, 61, 67, 20);
    if (h % 5 !== 0 || irisWeight(x, y) > 0) return;
    apart(`rock ${x},${y}`, () => {
    const b = V.biomeAt(x, y), c = b === V.FOREST ? [112, 132, 104] : b === V.LAKE ? [136, 156, 182] : b === V.CRYSTAL ? [178, 150, 208] : [128, 130, 160];
    const rx = 8 + (h >> 4) % 14;
    oval(g, x - camX, y - camY + 3, rx + 2, Math.trunc(rx * 0.6), [34, 28, 48]);
    oval(g, x - camX, y - camY, rx, Math.trunc(rx * 0.6), c);
    oval(g, x - camX - 3, y - camY - 3, Math.trunc(rx * 0.5), Math.trunc(rx * 0.25), c.map(v => Math.min(255, v + 40)));
    });
  });
}

// ---- the standing things ----

// The floaters and vespers are the game's own pictures. state: 0 wild, 1 being fed, 2 tame.
const floaterImage = (flap, state, b) => frame(`vigil/floater_${b}`, 6, state * 2 + flap);
// (the Java keeps 40 moments of a vesper's flutter, one every 8 ticks)
const vesperImage = (clock, calm, b) => frame(`vigil/vesper_${calm ? 'calm' : 'wary'}_${b}`, 40, Math.floor(clock / 8) % 40);
// One colour for each country, by V.biomeAt: Iris Gardens, Foldfields, Weeping Beds, Suture Grounds.
const BIOME_TINT = [[214, 108, 146], [92, 176, 88], [70, 150, 222], [170, 112, 232]];
const tintOf = (x, y) => Math.max(0, V.biomeAt(x, y)); // (out in the rim storm they take the garden colour)
function podImage(spent, b) {
  return kept(`pod ${spent} ${b}`, () => {
    const c = new Canvas(16, 16), tone = BIOME_TINT[b];
    c.blob(7.5, 9, 6.5, 6, spent ? [70, 78, 70] : tone.map(v => Math.round(v * 0.75)), [40, 52, 44]);
    c.line(7.5, 3, 7.5, 15, [40, 52, 44]);
    for (const [x, y] of [[4, 8], [11, 8], [7, 12]]) c.rect(x, y, 2, 2, spent ? [60, 60, 60] : tone.map(v => Math.min(255, v + 85)));
    return c.done(true, 3.5);
  });
}
export function lashImage(bend, sway, held) {
  return kept(`lash ${bend} ${sway} ${held}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 280;
    const a = canvas.getContext('2d'), box = (x, y, w, h, colour) => { a.fillStyle = colour; a.fillRect(x, y, w, h); };
    for (let n = 0; n < 5; n++) {
      const baseX = 55 + n * 16, height = 200 + (n % 3) * 18, amount = bend + (n - 2) * 4;
      for (let y = 0; y < height; y += 2) {
        const t = y / height, x = baseX + Math.trunc(t * t * (amount + 20 - n * 6) + sway * t), w = Math.max(2, Math.trunc(13 * (1 - t))), sy = 260 - y;
        box(x - 1, sy, w + 2, 3, 'rgb(30,15,55)');
        box(x, sy, w, 2, 'rgb(70,35,110)');
        box(x, sy, Math.max(1, Math.trunc(w / 3)), 1, 'rgb(150,95,190)');
        if (y % 16 === 0 && t < 0.85) box(x - 3, sy, w + 5, 1, 'rgb(105,55,150)');
      }
    }
    if (held) box(80, 245, 20, 15, 'rgba(230,170,240,0.8)');
    return canvas;
  });
}

function shrine(g, x, y, ready, clock) {
  oval(g, x, y + 6, 66, 20, [34, 24, 50]);
  for (const dx of [-48, 48]) {
    g.color(70, 62, 100);
    g.fill(x + dx - 9, y - 78, 18, 84);
    g.color(132, 122, 170);
    g.fill(x + dx - 9, y - 78, 6, 84);
  }
  g.color(104, 94, 138);
  g.fill(x - 62, y - 92, 124, 16);
  const glow = ready ? 150 + Math.sin(clock * 0.08) * 70 : 40;
  g.color(190, 240, 200, glow);
  g.oval(x - 16, y - 56, 32, 32);
  g.color(24, 40, 50);
  g.fill(x - 2, y - 52, 5, 24);
}
function stone(g, x, y) {
  oval(g, x, y + 4, 22, 8, [34, 24, 50]);
  g.color(120, 112, 148);
  g.poly([x - 16, x - 10, x + 10, x + 16], [y + 4, y - 52, y - 58, y + 4]);
  g.color(220, 200, 255);
  for (let k = 0; k < 4; k++) g.fill(x - 6 + (k % 2) * 4, y - 46 + k * 10, 9, 3);
}
function well(g, x, y, ready, clock) {
  oval(g, x, y, 44, 22, [200, 216, 232]);
  oval(g, x, y, 34, 16, ready ? [90, 160, 220] : [70, 90, 120]);
  if (ready) {
    const p = (clock / 2) % 40;
    g.color(230, 245, 255, 200 - p * 5);
    g.ring(x - 5 - p * 0.6, y - 3 - p * 0.3, 10 + p * 1.2, 6 + p * 0.6);
  }
}
function chime(g, x, y, clock) {
  g.color(70, 62, 90);
  g.fill(x - 2, y - 60, 4, 60);
  g.fill(x - 16, y - 62, 32, 4);
  for (let k = 0; k < 3; k++) {
    const sway = Math.sin(clock * 0.06 + k * 2 + x) * 4;
    g.color(200, 230, 240);
    g.line(x - 12 + k * 12, y - 58, x - 12 + k * 12 + sway, y - 40 + k * 3);
    g.fill(x - 15 + k * 12 + sway, y - 40 + k * 3, 6, 10);
  }
}
function crystal(g, x, y) {
  g.color(40, 24, 70);
  g.poly([x - 18, x - 4, x + 8, x + 18], [y, y - 50, y - 24, y]);
  g.color(180, 140, 240);
  g.poly([x - 12, x - 4, x + 3], [y - 3, y - 42, y - 3]);
}
function shut(g, x, y, clock) {
  oval(g, x, y + 8, 150, 70, [26, 12, 32]);
  oval(g, x, y, 140, 62, [130, 74, 110]);
  oval(g, x, y, 100, 36, [236, 214, 216]);
  oval(g, x + Math.round(Math.sin(clock * 0.01) * 24), y + 8, 26, 22, [100, 26, 64]);
  oval(g, x + Math.round(Math.sin(clock * 0.01) * 24), y + 8, 8, 18, [12, 5, 18]);
  oval(g, x, y - 22, 106, 22, [150, 90, 128]);
}

// ---- the world ----

const BLANK_TRAIL = [];
const trails = new Map();
let last = { ws: null, clock: 0, viewer: null, camX: 0, camY: 0 };

export function paintVigil(g, ws, camX, camY, clock, viewer) {
  last = { ws, clock, viewer, camX, camY };
  const t = ws.clock, T = V.things(ws.up), ctx = g.ctx, was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX), oy = Math.round(camY);
  for (let ty = Math.floor(oy / SIZE); ty <= Math.floor((oy + VIEW_H) / SIZE); ty++) {
    for (let tx = Math.floor(ox / SIZE); tx <= Math.floor((ox + VIEW_W) / SIZE); tx++) ctx.drawImage(tile(tx, ty), tx * SIZE - ox, ty * SIZE - oy, SIZE, SIZE);
  }
  ctx.imageSmoothingEnabled = was;
  decorate(g, ox, oy, t);

  const seen = (x, y, m = 160) => x > camX - m && x < camX + VIEW_W + m && y > camY - m && y < camY + VIEW_H + m + 120;
  const stand = [];
  let named = null;
  const add = (x, y, draw, m) => { const id = named ?? `vigil ${Math.round(x)},${Math.round(y)}`; if (seen(x, y, m)) stand.push([y, () => apart(id, () => draw(x - camX, y - camY))]); };
  add(T.shut[0], T.shut[1], (x, y) => shut(g, x, y, t), 220);
  T.crystals.forEach(([x, y]) => add(x, y, (sx, sy) => crystal(g, sx, sy)));
  T.shells.forEach(([x, y]) => add(x, y, (sx, sy) => { oval(g, sx, sy - 12, 30, 20, [60, 44, 90]); oval(g, sx - 4, sy - 16, 20, 12, [160, 150, 200]); }));
  T.chimes.forEach(([x, y]) => add(x, y, (sx, sy) => chime(g, sx, sy, t)));
  T.echoes.forEach(([x, y]) => add(x, y, (sx, sy) => stone(g, sx, sy)));
  T.wells.forEach(([x, y], i) => add(x, y, (sx, sy) => well(g, sx, sy, !(ws.wellWait[i] > t), t)));
  T.shrines.forEach(([x, y], i) => add(x, y, (sx, sy) => shrine(g, sx, sy, !(ws.shrineWait[i] > t), t)));
  T.food.forEach(([x, y], i) => add(x, y, (sx, sy) => {
    const image = podImage(ws.food[i] > t, tintOf(x, y));
    g.image(image, sx - image.width / 2, sy - 18 - image.height / 2);
  }));
  const held = new Set(viewer ? [viewer.grip] : []);
  T.lashes.forEach(([x, y], i) => add(x, y, (sx, sy) => {
    const storm = V.inStorm(ws.storm ?? 0, x, y), sway = Math.round(Math.sin(t * (storm ? 0.17 : 0.035) + i) * (storm ? 9 : 3));
    g.image(lashImage(held.has(i) ? 40 : storm ? 28 : 0, sway, held.has(i)), sx - 90, sy - 250);
  }, 200));
  V.beastHomes.forEach((home, i) => {
    const b = ws.beasts?.[i] ?? { x: home.x, y: home.y, age: 0 }, big = home.kind === 'hollowmaw';
    named = `vigil beast ${i}`; add(b.x, b.y, (sx, sy) => {
      const step = big ? Math.floor(b.age / 9) % 4 : Math.floor(b.age / 16) % 2;
      const pose = big ? (b.growl > 0 || b.mad ? 1 : 0) : b.curled ?? 0;
      const image = frame(`vigil/${home.kind}_${tintOf(b.x, b.y)}`, big ? 8 : 4, step * 2 + pose);
      if (!image) return;
      const y = sy - (big ? 42 : 28) + (big ? Math.sin(b.age * 0.12) * 2 : 0);
      g.ctx.save();
      g.ctx.translate(Math.round(sx), Math.round(y));
      if (b.left) g.ctx.scale(-1, 1);
      g.ctx.drawImage(image, -image.width / 2, -image.height / 2);
      g.ctx.restore();
    });
    named = null;
  });
  stand.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());

  for (let i = 0; i < V.FLOATERS; i++) { // the floaters (those with a rider are drawn under them)
    const at = V.floaterAt(ws, i);
    if (ws.floaters[i]?.rider || !seen(at[0], at[1])) continue;
    apart(`floater ${i}`, () => {
    const fed = ws.floaters[i]?.fed ?? 0, image = floaterImage((Math.floor(t / 12) + i) % 2, fed >= 3 ? 2 : fed > 0 ? 1 : 0, tintOf(at[0], at[1]));
    centred(g, image, at[0] - camX, at[1] - camY + Math.sin(t * 0.07 + i) * 6);
    });
  }
  for (let i = 0; i < V.VESPERS; i++) {
    let at = V.vesperAt(ws, null, i);
    const friend = viewer?.vesper?.i === i && viewer.vesper.until > t;
    if (friend) at = [viewer.x + Math.cos(t * 0.025 + i) * 110, viewer.y + Math.sin(t * 0.025 + i) * 77];
    if (!seen(at[0], at[1])) continue;
    apart(`vesper ${i}`, () => {
    centred(g, vesperImage(t + i * 37, friend, tintOf(at[0], at[1])), at[0] - camX, at[1] - camY + Math.sin(t * 0.07 + i) * 3);
    });
  }
  storm(g, camX, camY, t, ws.storm ?? 0);
  reflection(g, viewer, camX, camY, t);
}

/** The delayed ghost of you that the wet ground gives back. */
function reflection(g, viewer, camX, camY, t) {
  if (!viewer || blinking(t) > 0) return;
  let trail = trails.get(viewer.id) ?? BLANK_TRAIL;
  if (trail === BLANK_TRAIL) trails.set(viewer.id, trail = []);
  if (trail[0]?.[2] !== t) trail.unshift([viewer.x, viewer.y, t]);
  if (trail.length > 101) trail.length = 101;
  const [x, y] = trail[trail.length - 1];
  if (trail.length < 101 || Math.hypot(x - viewer.x, y - viewer.y) < 30) return;
  g.color(150, 190, 255, 60);
  g.oval(x - camX - 12, y - camY + 8, 24, 30);
  g.oval(x - camX - 9, y - camY + 34, 18, 14);
}

/** The storm: the ring round the world, and the front that sweeps in. */
function storm(g, camX, camY, t, since) {
  const p = V.sweep(since), lx = Math.max(V.EDGE, IX * p), rx = Math.min(V.MW - V.EDGE, V.MW + (IX - V.MW) * p);
  const ty = Math.max(V.EDGE, IY * p), by = Math.min(V.MH - V.EDGE, V.MH + (IY - V.MH) * p);
  const left = Math.max(0, Math.min(VIEW_W, lx - camX)), right = Math.max(left, Math.min(VIEW_W, rx - camX));
  const top = Math.max(0, Math.min(VIEW_H, ty - camY)), bottom = Math.max(top, Math.min(VIEW_H, by - camY));
  g.color(48, 26, 84, 135);
  g.fill(0, 0, left, VIEW_H);
  g.fill(right, 0, VIEW_W - right, VIEW_H);
  g.fill(left, 0, right - left, top);
  g.fill(left, bottom, right - left, VIEW_H - bottom);
  g.color(206, 180, 255, 150);
  for (let k = 0; k < 160; k++) {
    const h = hash(k, 977);
    const x = (((h % 2000) - t * (7 + h % 5) - camX) % 1000 + 1000) % 1000 - 20, y = ((((h >> 11) % 1400) + t * 2 - camY) % 680 + 680) % 680 - 20;
    if (V.inStorm(since, x + camX, y + camY)) g.fill(x, y, 10 + h % 12, 2);
  }
}

/** Under each of the crew: the floater they are riding. */
export function underVigil(g, o, x, y, ws) {
  if (o.ride !== undefined && o.ride !== null) centred(g, floaterImage(Math.floor(ws.clock / 12) % 2, 2, tintOf(o.x, o.y)), x, y + 16);
}

/** After each of the crew: the bar while they gather. */
export function overVigil(g, o, x, y) {
  if (o.hold > 0) {
    g.color(20, 16, 12, 220);
    g.fill(x - 22, y - 56, 44, 7);
    g.color(190, 240, 150);
    g.fill(x - 21, y - 55, Math.round(42 * o.hold), 5);
  }
}

export function shadeVigil(g, ws, x, y, clock, player) {
  const dim = blinking(ws.clock);
  if (dim > 0) { g.color(6, 2, 12, dim * 200); g.fill(0, 0, VIEW_W, VIEW_H); }
  const exposure = player.exposure ?? 0;
  if (exposure > 0) {
    g.color(90, 40, 150, Math.min(190, exposure * 0.4));
    g.fill(0, 0, VIEW_W, VIEW_H);
    g.color(20, 10, 30, 230);
    g.fill(VIEW_W / 2 - 101, 38, 202, 10);
    g.color(220, 170, 255);
    g.fill(VIEW_W / 2 - 100, 39, 200 * Math.min(1, exposure / V.LETHAL), 8);
    g.label('IN THE STORM', VIEW_W / 2, 52, 1, '#fff');
  }
}

export function hudVigil(g, ws) {
  if (ws.bag > 0) g.label(`LEVLEDGE ${ws.bag}`, VIEW_W - 90, 56, 2, '#bff096');
}
