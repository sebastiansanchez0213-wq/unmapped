// How Tesseron looks (Tesseron.draw and its helpers). The world is drawn in squares at half size, then doubled.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as T from '../sim/tesseron.js';
import { rgb, mod } from './g.js';
import { textWidth } from './pixeltext.js';
import { paintLife } from './tesslifeart.js';
import { apart } from './apart.js';

const LW = VIEW_W / 2, LH = VIEW_H / 2;
const { frac } = T;

let g = null, ws = null, G = null, camX = 0, camY = 0, clock = 0, tick = 0, W = 50, tint = -1;
const sx = x => Math.round((x - camX) / 2);
const sy = y => Math.round((y - camY) / 2);
const col = (r, gg, b, a = 255) => g.color(Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, gg)), Math.max(0, Math.min(255, b)), a);
const f = (x, y, w, h) => g.fill(x, y, w, h);
const oval = (x, y, w, h) => g.oval(x, y, w, h);
const ring = (x, y, w, h) => g.ring(x, y, w, h);
const poly = (xs, ys) => g.poly(xs, ys);
const line = (x1, y1, x2, y2) => g.line(x1, y1, x2, y2);
const int = Math.trunc;
const onScreen = (x, y, m) => x > camX - m && x < camX + VIEW_W + m && y > camY - m && y < camY + VIEW_H + m;

/** The colour of a place along W: red at 0, round through green and blue to violet at 100. */
function hueRgb(w, s, v) {
  const h = Math.max(0, Math.min(100, w)) / 100 * 0.8 * 6, i = Math.floor(h) % 6, k = h - Math.floor(h);
  const p = v * (1 - s), q = v * (1 - s * k), t = v * (1 - s * (1 - k));
  const c = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  return [c[0] * 255, c[1] * 255, c[2] * 255];
}
const hue = (w, s, v, a = 255) => col(...hueRgb(w, Math.min(1, s), v), a);

// ---- tiny 3 by 5 digits for labels ----

const GLYPHS = '0123456789W-';
const FONT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111', '101101101111101', '000000111000000'];
function tiny(text, cx, y, colour) {
  const x = cx - int((text.length * 4 - 1) / 2);
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 0) col(0, 0, 0, colour[3] ?? 255);
    else col(...colour);
    const o = pass === 0 ? 1 : 0;
    for (let i = 0; i < text.length; i++) {
      const k = GLYPHS.indexOf(text[i]);
      if (k < 0) continue;
      for (let j = 0; j < 15; j++) if (FONT[k][j] === '1') f(x + i * 4 + j % 3 + o, y + int(j / 3) + o, 1, 1);
    }
  }
}
function dashed(x, y, w, h) {
  for (let k = 0; k < w; k += 3) { f(x + k, y, 1, 1); f(x + k, y + h - 1, 1, 1); }
  for (let k = 0; k < h; k += 3) { f(x, y + k, 1, 1); f(x + w - 1, y + k, 1, 1); }
}
function dashedRing(cx, cy, r) {
  const n = Math.max(8, int(r * 1.2));
  for (let k = 0; k < n; k += 2) {
    const a = k * Math.PI * 2 / n;
    f(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), 1, 1);
  }
}

// ---- the ground ----

const QW = Math.ceil(LW / 3), QH = Math.ceil(LH / 3);
let ground = null, pixels = null;
const biomes = new Int8Array(65536), biomeKeys = new Int32Array(65536).fill(-1);
/** Which biome, kept for 12-pixel squares so each frame doesn't work it out again. */
function biomeNear(x, y) {
  const i = Math.floor(x / 12), j = Math.floor(y / 12), key = j * 4096 + i + (G.flip ? 1 << 26 : 0), slot = ((i & 255) | ((j & 255) << 8));
  if (biomeKeys[slot] !== key) {
    biomeKeys[slot] = key;
    biomes[slot] = G.biome(i * 12 + 6, j * 12 + 6);
  }
  return biomes[slot];
}
/** A biome's ground colour at your W: sliding along W rolls every biome through the palette. */
function groundCol(b) {
  const t = 0.5 + 0.5 * Math.sin(W * 0.063 + b), a = T.BCOL[b], c = T.BCOL[(b + 3) % 8];
  return [int(a[0] + (c[0] - a[0]) * t), int(a[1] + (c[1] - a[1]) * t), int(a[2] + (c[2] - a[2]) * t)];
}
function drawGround() {
  if (!ground) {
    ground = document.createElement('canvas');
    ground.width = QW;
    ground.height = QH;
    pixels = ground.getContext('2d').createImageData(QW, QH);
  }
  const colours = Array.from({ length: 8 }, (_, b) => groundCol(b));
  const data = pixels.data;
  let n = 0;
  for (let y = 0; y < QH; y++) {
    for (let x = 0; x < QW; x++) {
      const wx = camX + (x * 3 + 1) * 2, wy = camY + (y * 3 + 1) * 2;
      const b = biomeNear(wx, wy), c = colours[b];
      const tx = Math.floor((wx + W * 6) / 64), ty = Math.floor((wy - W * 4) / 64); // the tiles slide as W changes
      let k = ((tx + ty) & 1) === 0 ? 0.40 : 0.46;
      if (((Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663)) >>> 7) % 11 === 0) k += 0.06;
      const h2 = (Math.imul(Math.floor(wx / 12), 92821) ^ Math.imul(Math.floor(wy / 12), 68917)) >>> 5;
      if (h2 % 37 === 0) k = (int(clock / 12) + h2) % 5 === 0 ? 0.95 : 0.72; // a glint of crystal
      else if (h2 % 23 === 0) k -= 0.08;
      if (biomeNear(wx + 18, wy) !== b || biomeNear(wx, wy + 18) !== b) k *= 0.6; // a seam between biomes
      data[n++] = c[0] * k;
      data[n++] = c[1] * k;
      data[n++] = c[2] * k;
      data[n++] = 255;
    }
  }
  ground.getContext('2d').putImageData(pixels, 0, 0);
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(ground, 0, 0, QW * 3, QH * 3);
}

// ---- water, plants ----

function drawPools() {
  G.pools.forEach((pl, i) => {
    if (!onScreen(pl.x, pl.y, pl.r + 20)) return;
    const X = sx(pl.x), Y = sy(pl.y), r = int(T.poolR(pl, W) / 2);
    for (let dy = -r; dy <= r; dy += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        const d = Math.hypot(dx, dy * 1.4);
        if (d > r) continue;
        const wave = int(Math.sin(clock * 0.05 + dx * 0.3 + dy * 0.2) * 6);
        if (d > r - 3) col(160, 210, 220);
        else col(60 + wave, 120 + wave, 150 + wave);
        f(X + dx, Y + dy, 2, 2);
      }
    }
    for (let k = 0; k < 3; k++) { // skimmers
      const a = clock * 0.01 * (1 + k * 0.3) + i + k * 2.1, kx = X + int(Math.cos(a) * r * 0.6), ky = Y + int(Math.sin(a) * r * 0.4);
      col(30, 40, 60); f(kx - 1, ky, 3, 2);
      col(220, 240, 255); f(kx - 3, ky + 1, 1, 1); f(kx + 3, ky + 1, 1, 1);
    }
  });
}

function drawFlora([kind, fx, fy, size, sd]) {
  const m = 0.35 + 0.65 * (0.5 + 0.5 * Math.cos((W - (sd & 0xffff) % 100) * 0.06));
  const X = sx(fx) & ~1, Y = sy(fy) & ~1, z = Math.max(2, int(size / 2 * (kind === 0 ? 1 : m)));
  const sway = Math.sin(clock * 0.03 + fx * 0.01) + Math.sin(W * 0.1 + sd) * 1.5;
  if (kind === 0) { // a spiral tree
    const h = z * 3;
    col(0, 0, 0, 70); f(X - z, Y - 2, z * 2, 4);
    for (let k = 0; k < h; k += 2) {
      const off = int(Math.sin(k * 0.25 + sd + W * 0.08) * 3);
      if (k % 6 < 3) col(70, 52, 90);
      else col(96, 74, 120);
      f(X - 2 + off, Y - k, 5, 2);
    }
    const cr = int(z * 1.3 * (0.6 + 0.4 * Math.cos((W - (sd % 100)) * 0.06))) & ~1, cy = Y - h - int(cr / 2);
    const leaf = [[60, 170, 150], [90, 200, 170], [140, 230, 200]];
    for (let k = 0; k < 9; k++) {
      if (((sd >> k) & 1) === 1 && k !== 4) continue;
      col(...leaf[(k + sd) % 3]);
      f(X - cr + int((k % 3) * cr * 2 / 3) + int(sway * 2), cy - int(cr / 2) + int(int(k / 3) * cr / 2), Math.max(4, int(cr * 2 / 3)) & ~1, Math.max(4, int(cr / 2)) & ~1);
    }
  } else if (kind === 1) { // tube grass
    for (let k = 0; k < 5; k++) {
      const hx = X - int(z / 2) + int(k * z / 4), hh = int(z / 2) + int(((sd >> k) & 3) * z / 5), lean = int(sway * (k - 2));
      col(60, 110, 120); f(hx + lean, Y - hh, 2, hh);
      if ((int(clock / 15) + k + sd) % 7 === 0) col(220, 255, 240);
      else hue(55 + W * 0.45 + k * 3, 0.45, 0.9);
      f(hx + lean, Y - hh - 2, 2, 2);
    }
  } else if (kind === 2) { // a bulb bush
    col(0, 0, 0, 60); f(X - z, Y - 1, z * 2, 3);
    col(54, 96, 110); f(X - z, Y - z, z * 2, z);
    col(76, 124, 136); f(X - z, Y - z, z * 2, 2);
    for (let k = 0; k < 4; k++) {
      if ((int(W / 12) + k + sd) % 3 !== 0) col(255, 220, 140);
      else col(110, 90, 80);
      f(X - z + 2 + int(((sd >> (k * 2)) & 7) * z / 4), Y - z - 2 + ((sd >> (k * 3)) & 3) * 2, 3, 3);
    }
  } else if (kind === 3) { // a fan fern
    const spread = 0.15 + 0.35 * m;
    for (let k = -2; k <= 2; k++) {
      const a = -Math.PI / 2 + k * spread + sway * 0.08, len = z + int((2 - Math.abs(k)) * z / 3);
      for (let q = 0; q < len; q += 2) {
        if (q > len - 4) col(170, 140, 230);
        else col(90, 80, 150);
        f(X + int(Math.cos(a) * q), Y + int(Math.sin(a) * q), 2, 2);
      }
    }
  } else if (kind === 4) { // a boulder
    col(0, 0, 0, 70); f(X - z, Y - 2, z * 2, 4);
    col(70, 84, 110); f(X - z, Y - z, z * 2, z);
    col(100, 116, 146); f(X - int(z * 2 / 3), Y - z - int(z / 2), int(z * 4 / 3), int(z / 2) + 2);
    col(134, 150, 180); f(X - int(z * 2 / 3), Y - z - int(z / 2), int(z * 4 / 3), 2); f(X - z, Y - z, 2, z);
    if ((sd & 3) === 0) { col(90, 170, 150); f(X - int(z / 2), Y - z - int(z / 2) - 2, int(z / 2), 2); }
  } else if (kind === 5) { // glass reeds
    for (let k = 0; k < 3; k++) {
      const hx = X - 3 + k * 3 + int(sway * k), hh = z + ((sd >> k) & 3) * 3;
      col(150, 200, 220, 220); f(hx, Y - hh, 1, hh);
      col(230, 250, 255); f(hx, Y - hh, 1, 2);
    }
  } else { // a cap mushroom
    const hh = z + int(z / 2), h = 80 + Math.sin(W * 0.05 + sd) * 18;
    col(200, 196, 220); f(X - 2, Y - hh, 4, hh);
    hue(h, 0.45, 0.65); f(X - z, Y - hh - int(z / 2), z * 2, int(z / 2) + 2);
    hue(h, 0.3, 0.85); f(X - z, Y - hh - int(z / 2), z * 2, 2);
    col(230, 220, 255); f(X - int(z / 2), Y - hh - int(z / 3), 2, 2); f(X + int(z / 3), Y - hh - int(z / 4), 2, 2);
  }
}

// ---- shapes, walls, items ----

/** One shape's slice: a body, a dark rim, a bright edge. Near your W but not at it: a ghost. */
function drawShape(s) {
  const at = T.shapeW(s, tick), z = T.sliceSize(s, W, at), cx = sx(s.x), cy = sy(s.y);
  if (z <= 0) {
    const gap = Math.abs(W - at) - s.reach;
    if (gap < 12) {
      hue(at, 0.5, 0.9, int(110 - gap * 8));
      const r = s.size * 0.3;
      if (s.t === 1) dashed(cx - int(r), cy - int(r), int(2 * r), int(2 * r));
      else dashedRing(cx, cy, r);
    }
    return;
  }
  const h = 55 + at * 0.4;
  const body = () => hue(h, 0.22, 0.82), dark = () => hue(h, 0.35, 0.4), lite = () => hue(h, 0.1, 1);
  col(0, 0, 0, 90);
  const rs = Math.round(z / 2);
  oval(cx - rs, cy + int(rs / 2), rs * 2, Math.max(2, int(rs / 2)));
  if (s.t === 0) {
    const r = Math.max(1, rs);
    dark(); oval(cx - r - 1, cy - r - 1, 2 * r + 2, 2 * r + 2);
    body(); oval(cx - r, cy - r, 2 * r, 2 * r);
    lite(); oval(cx - int(r / 2) - 1, cy - int(r / 2) - 1, Math.max(1, int(r / 2)), Math.max(1, int(r / 3)));
    for (let k = 0; k < 3; k++) { hue(at, 0.6, 0.6 - k * 0.08); f(cx - r + 1, cy + int(r / 3) + k * Math.max(1, int(r / 5)), 2 * r - 2, 1); }
  } else if (s.t === 1 || s.t === 2) {
    const sides = s.t === 1 ? 4 : 3;
    const a = s.t === 1 ? T.cubeAngle(s, W, at) + Math.PI / 4 : s.spin;
    const r = s.t === 1 ? z / 2 * 1.414 : z / 2 * 0.58, inner = s.t === 1 ? 0.8 : 0.7;
    const xs = [], ys = [];
    for (let k = 0; k < sides; k++) {
      const t = a + k * Math.PI * 2 / sides;
      xs.push(cx + Math.round(Math.cos(t) * r));
      ys.push(cy + Math.round(Math.sin(t) * r));
    }
    dark(); poly(xs, ys);
    const xi = xs.map(x => cx + int((x - cx) * inner)), yi = ys.map(y => cy + int((y - cy) * inner));
    body(); poly(xi, yi);
    if (s.t === 1) {
      lite(); line(xi[2], yi[2], xi[3], yi[3]);
      dark(); line(xi[0], yi[0], xi[2], yi[2]); line(xi[1], yi[1], xi[3], yi[3]);
    } else { lite(); line(xi[0], yi[0], xi[1], yi[1]); }
  } else {
    const ro = rs, ri = Math.round(T.ringInner(s, W, at) / 2);
    dark(); oval(cx - ro - 1, cy - ro - 1, 2 * ro + 2, 2 * ro + 2);
    body(); oval(cx - ro, cy - ro, 2 * ro, 2 * ro);
    lite(); oval(cx - ro + 1, cy - ro + 1, Math.max(1, ro), Math.max(1, int(ro / 2)));
    col(8, 8, 16); oval(cx - ri, cy - ri, 2 * ri, 2 * ri);
    dark(); ring(cx - ri, cy - ri, 2 * ri, 2 * ri);
  }
}

function drawWall(l) {
  const x = sx(l[0]), y = sy(l[1]), w = Math.max(1, Math.round((l[2] - l[0]) / 2)), h = Math.max(1, Math.round((l[3] - l[1]) / 2));
  if (x > LW + 4 || y > LH + 4 || x + w < -4 || y + h < -4) return;
  if (l[6] >= 0) { // a door: a curtain of light, gone while its plates are pressed
    if (!T.doorShut(ws, l)) { col(255, 255, 255, 60); dashed(x, y, w, h); return; }
    col(40, 30, 70); f(x, y, w, h);
    for (let k = 0; k < Math.max(w, h); k += 3) {
      hue((k * 7 + clock) % 100, 0.6, 0.9, 220);
      if (w > h) f(x + k, y + (k + int(clock / 3)) % Math.max(1, h), 1, 1);
      else f(x + (k + int(clock / 3)) % Math.max(1, w), y + k, 1, 1);
    }
    col(255, 255, 255, 120); g.rect(x, y, w - 1, h - 1);
    return;
  }
  if (l[4] <= 0 && l[5] >= 100) {
    col(30, 32, 52); f(x, y, w, h);
    col(70, 74, 110); f(x, y, w, Math.max(1, Math.min(h, 2)));
    col(16, 16, 28); f(x, y + h - 1, w, 1);
    return;
  }
  const there = W >= l[4] && W <= l[5], mid = (l[4] + l[5]) / 2;
  if (there) {
    hue(mid, 0.7, 0.3); f(x, y, w, h);
    hue(mid, 0.6, 0.75); for (let k = 0; k < h; k += 4) f(x, y + k, w, 1);
    hue(mid, 0.3, 1); f(x, y, w, 1); f(x, y, 1, h);
  } else {
    hue(mid, 0.6, 0.9, int(Math.max(30, 140 - Math.min(Math.abs(W - l[4]), Math.abs(W - l[5])) * 4)));
    dashed(x, y, w, h);
  }
  tiny(`W${int(l[4])}-${int(l[5])}`, x + int(w / 2), h > w ? y + int(h / 2) - 3 : y - 7, [255, 255, 255, there ? 230 : 120]);
}

/** A 4D cube's sixteen corners, turned in two planes and squashed down to the screen. */
function tesseract(cx, cy, size, a1, a2, edge, corner) {
  const p = [];
  for (let i = 0; i < 16; i++) {
    const x = (i & 1) === 0 ? -1 : 1, y = (i & 2) === 0 ? -1 : 1, z = (i & 4) === 0 ? -1 : 1, w = (i & 8) === 0 ? -1 : 1;
    const x2 = x * Math.cos(a1) - w * Math.sin(a1), w2 = x * Math.sin(a1) + w * Math.cos(a1);
    const y2 = y * Math.cos(a2) - z * Math.sin(a2), z2 = y * Math.sin(a2) + z * Math.cos(a2);
    const k = 1 / (2.6 - w2), k2 = 1 / (2.4 - z2 * k);
    p.push([cx + x2 * k * k2 * size * 2.6, cy + y2 * k * k2 * size * 2.6]);
  }
  col(...edge);
  for (let i = 0; i < 16; i++) {
    for (let b = 0; b < 4; b++) {
      const j = i ^ (1 << b);
      if (j > i) line(int(p[i][0]), int(p[i][1]), int(p[j][0]), int(p[j][1]));
    }
  }
  col(...corner);
  for (const [x, y] of p) f(int(x), int(y), 1, 1);
}

/** A W-cube or a W-shard. Out of your plane but near: a ghost with its W. */
function drawItem(type, cx, cy, w, carried) {
  const d = Math.abs(w - W);
  if (d > 10) {
    if (d < 40) {
      hue(w, 0.5, 1, int(150 - d * 3)); dashed(cx - 6, cy - 12, 12, 12);
      tiny(`W${Math.round(w)}`, cx, cy + 2, [...hueRgb(w, 0.4, 1), int(180 - d * 3)]);
    }
    return;
  }
  const full = Math.sqrt(1 - (d / 10) ** 2);
  const r = Math.max(2, Math.round((type === 1 ? 5.5 : 6) * (0.5 + 0.5 * full)));
  const bob = type === 1 ? Math.round(Math.sin(clock * 0.08) * 2) : 0;
  col(0, 0, 0, 90); oval(cx - r, cy - 2, 2 * r, 4);
  if (type === 0) {
    hue(w, 0.7, 0.35); f(cx - r, cy - 2 * r, 2 * r, 2 * r);
    hue(w, 0.5, 0.85); f(cx - r + 1, cy - 2 * r + 1, 2 * r - 2, 2 * r - 2);
    hue(w, 0.6, 0.55); f(cx - int(r / 2), cy - int(3 * r / 2), r, r);
    hue(w, 0.2, 1); f(cx - r + 1, cy - 2 * r + 1, 2 * r - 2, 1);
    tiny(`W${Math.round(w)}`, cx, cy - 2 * r - 7, [255, 255, 255, 200]);
  } else {
    col(255, 220, 120, 50); oval(cx - 2 * r, cy - 3 * r + bob, 4 * r, 4 * r);
    tesseract(cx, cy - r + bob, r * 0.9, clock * 0.03, clock * 0.021, [255, 230, 140], [255, 255, 230]);
  }
  if (!carried && d > 3) { col(8, 8, 16, int(d * 18)); f(cx - 2 * r, cy - 3 * r, 4 * r, 3 * r + 2); }
}

// ---- the middle ----

function drawPlates() {
  G.plates.forEach((pl, k) => {
    const [px, py, half, w0, w1] = pl, there = W >= w0 && W <= w1, near = there ? 0 : Math.min(Math.abs(W - w0), Math.abs(W - w1));
    const x = sx(px - half), y = sy(py - half), w = half, mid = (w0 + w1) / 2, down = ws.pressed[k];
    if (there) {
      hue(mid, down ? 0.7 : 0.6, down ? 0.9 : 0.5); f(x, y, w, w);
      col(0, 0, 0, 120); f(x + 2, y + 2, w - 4, w - 4);
      hue(mid, 0.5, down ? 1 : 0.7); f(x + 4, y + 4, w - 8, w - 8);
    } else if (near < 20) { hue(mid, 0.5, 0.8, int(140 - near * 6)); dashed(x, y, w, w); }
    if (there || near < 20) tiny(`W${w0}-${w1}`, x + int(w / 2), y + w + 3, [...hueRgb(mid, 0.4, 0.9), there ? 230 : 120]);
  });
}

function drawSquire() {
  const cx = sx(G.sq[0]), cy = sy(G.sq[1]);
  if (cx < -40 || cx > LW + 40 || cy < -40 || cy > LH + 40) return;
  const u = 2, hop = Math.abs(Math.round(Math.sin(clock * 0.07) * 2));
  col(0, 0, 0, 90); oval(cx - 5 * u, cy + 4 * u, 10 * u, 2 * u);
  col(40, 60, 120); f(cx - 5 * u, cy - 6 * u - hop, 10 * u, 10 * u);
  col(110, 160, 255); f(cx - 4 * u, cy - 5 * u - hop, 8 * u, 8 * u);
  col(180, 210, 255); f(cx - 4 * u, cy - 5 * u - hop, 8 * u, u);
  const blink = clock % 160 < 6;
  col(255, 255, 255); f(cx - 2 * u, cy - 3 * u - hop, 4 * u, blink ? 1 : 2 * u);
  if (!blink) { col(20, 20, 40); f(cx - u + Math.sign(Math.sin(clock * 0.02)), cy - 3 * u - hop, 2 * u, 2 * u); }
  col(30, 30, 50); f(cx - 2 * u, cy + u - hop, 4 * u, 2);
  col(200, 40, 50); f(cx - 5 * u, cy - 8 * u - hop, 10 * u, 2 * u); f(cx - 3 * u, cy - 11 * u - hop, 6 * u, 3 * u);
}

function drawHypercube() {
  const cx = sx(G.cube[0]), cy = sy(G.cube[1]);
  if (cx < -120 || cx > LW + 120 || cy < -140 || cy > LH + 120) return;
  col(30, 26, 50); oval(cx - 35, cy - 15, 70, 30);
  col(60, 54, 96); oval(cx - 31, cy - 13, 62, 23);
  const n = ws.socketed.filter(Boolean).length;
  G.sockets.forEach(([x, y], k) => {
    const X = sx(x), Y = sy(y);
    col(20, 18, 34); f(X - 3, Y - 3, 7, 7);
    if (ws.socketed[k]) col(255, 220, 120);
    else col(70, 64, 100);
    f(X - 2, Y - 2, 5, 5);
    if (ws.socketed[k]) { col(255, 220, 120, 60); oval(X - 6, Y - 6, 13, 13); }
  });
  const a1 = W * 0.0628 + clock * (0.004 + n * 0.003), a2 = clock * 0.006 + 0.4;
  const size = 17 * (1 + (ws.done ? 0.25 * Math.sin(clock * 0.05) : 0));
  hue(W, 0.6, 1, 40); oval(cx - int(size * 1.6), cy - 30 - int(size * 1.6), int(size * 3.2), int(size * 3.2));
  tesseract(cx, cy - 30, size, a1, a2, [...hueRgb(W + 20, 0.5, 1), 255], [255, 255, 255]);
  tesseract(cx, cy - 30, size * 0.98, a1 + 0.02, a2, [...hueRgb(W, 0.7, 0.6), 120], [255, 255, 255, 0]);
}

function drawShrine() {
  const X = sx(G.shrine[0]), Y = sy(G.shrine[1]), R = int(T.ARENA_R / 2);
  if (X < -R - 40 || X > LW + R + 40 || Y < -R - 40 || Y > LH + R + 40) return;
  col(24, 18, 36); oval(X - R, Y - int(R * 0.9), 2 * R, int(R * 1.8));
  hue(clock * 0.1, 0.4, ws.boss ? 0.55 : 0.3); ring(X - R, Y - int(R * 0.9), 2 * R, int(R * 1.8));
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, PX = X + int(Math.cos(a) * R * 0.92), PY = Y + int(Math.sin(a) * R * 0.82), lean = int(Math.sin(clock * 0.01 + k) * 2);
    col(50, 40, 70); f(PX - 4, PY - 30, 8, 30);
    hue(k * 12.5, 0.5, 0.8); f(PX - 4 + lean, PY - 33, 8, 3);
  }
  col(60, 50, 86); f(X - 20, Y - 5, 40, 12);
  col(90, 80, 120); f(X - 20, Y - 7, 40, 3);
  tesseract(X, Y - 20, 7, clock * 0.03, clock * 0.02, ws.wardenBeaten ? [120, 110, 140] : ws.hasTess ? [255, 140, 255] : [110, 100, 150], [255, 255, 255]);
  if (!ws.wardenBeaten && !ws.boss && int(clock / 40) % 2 === 0) {
    const text = ws.hasTess ? 'THE SHRINE OF FOLDING: E' : 'THE SHRINE OF FOLDING';
    g.ctx.save();
    g.ctx.translate(X, Y + 10);
    g.ctx.scale(0.5, 0.5);
    g.label(text, 0, 0, 1, rgb(230, 200, 255, 220));
    g.ctx.restore();
  }
}

/** A thick line, `wide` low-res squares. */
function beam(x1, y1, x2, y2, wide) {
  const n = Math.max(1, int(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
  for (let i = 0; i <= n; i++) f(int(x1 + (x2 - x1) * i / n - wide / 2), int(y1 + (y2 - y1) * i / n - wide / 2), wide, wide);
}

/** What it is about to do, and what it has just done, on the floor. */
function warnings(b) {
  const phase = T.wardenPhase(b), blink = int(clock / 4) % 2 === 0, [mx, my, mw] = b.mark ?? [b.x, b.y, b.w];
  const seen = at => Math.max(0.2, frac(W - at, 30)), X = sx(mx), Y = sy(my), arena = [sx(G.shrine[0]), sy(G.shrine[1]), int(T.ARENA_R / 2)];
  const lines = (colour, wide) => {
    col(...colour);
    const R = arena[2], half = int(T.CROSS_W / 2);
    for (let d = -R; d <= R; d += 3) {
      for (const [dx, dy] of [[d, 0], [0, d], ...(phase >= 3 ? [[d * 0.7, d * 0.7], [d * 0.7, -d * 0.7]] : [])]) {
        if (wide) f(int(X + dx - half), int(Y + dy - half), half * 2, half * 2);
        else f(int(X + dx), int(Y + dy), 2, 2);
      }
    }
  };
  if (b.atk === 'spin' && (b.state === 1 || b.state === 5)) { // blades of light along the floor
    const live = b.state === 5, a = int((live ? 235 : blink ? 150 : 60) * seen(b.w)), wide = live ? T.ARM_W : 3;
    for (const turn of T.armsOf(b)) {
      for (let r = 40; r < T.ARENA_R; r += 14) {
        const x = sx(b.x + Math.cos(turn) * r), y = sy(b.y + Math.sin(turn) * r);
        col(255, 60, 90, a); f(x - int(wide / 2), y - int(wide / 2), wide, wide);
        if (live) { col(255, 230, 240, a); f(x - 2, y - 2, 4, 4); }
      }
    }
    tiny(`W${int(b.w)}`, sx(b.x), sy(b.y) + 34, [255, 150, 160, 240]);
  }
  if (b.atk === 'wall' && (b.state === 1 || b.state === 6)) { // red, or green while you are in its gap
    const top = sy(G.shrine[1] - T.ARENA_R), high = sy(G.shrine[1] + T.ARENA_R) - top;
    for (const wall of b.walls) {
      if (Math.abs(wall.x - G.shrine[0]) > T.ARENA_R + 20) continue;
      const x = sx(wall.x), open = Math.abs(W - wall.gap) <= T.GAP_W, c = open ? [60, 255, 150] : [255, 60, 90];
      col(...c, open ? 60 : 130); f(x - 5, top, 10, high);
      col(...c, 255); f(x - 1, top, 2, high);
      for (let y = top; y < top + high; y += 50) tiny(`W${int(wall.gap)}`, x, y + int(clock % 50), [255, 255, 255, 240]);
    }
  }
  if (b.state === 1 && b.atk === 'stab') {
    for (const [x, y, w] of b.stabs) {

      if (Math.abs(W - w) > 25) continue;
      const px = sx(x), py = sy(y), r = 35, a = int((blink ? 220 : 90) * seen(w));
      col(255, 60, 90, int(a / 3)); oval(px - r, py - 28, 2 * r, 56);
      col(255, 60, 90, a); ring(px - r, py - 28, 2 * r, 56);
      const close = Math.max(0, 1 - b.t / 62); // a second ring drawing in
      ring(int(px - r * (1 + close)), int(py - 28 * (1 + close)), int(2 * r * (1 + close)), int(56 * (1 + close)));
      tiny(`W${int(w)}`, px, py - r, [255, 120, 140, 230]);
    }
  } else if (b.state === 1 && b.atk === 'cross') {
    lines([255, 60, 90, int((blink ? 46 : 22) * seen(mw))], true);
    lines([255, 130, 160, int(220 * seen(mw))], false);
    tiny(`W${int(mw)}`, X, Y - 20, [255, 120, 140, 230]);
  } else if (b.state === 1 && b.atk === 'ring') {
    for (let k = 0; k < 3; k++) {
      const r = int(60 - ((b.t + k * 18) % 55));
      if (r > 3) { col(255, 90, 200, int(200 * seen(mw))); dashedRing(sx(b.x), sy(b.y), r); }
    }
    tiny(`RING W${int(mw)}`, sx(b.x), sy(b.y) + 34, [255, 150, 220, 240]);
  } else if (b.state === 1 && b.atk === 'sweep') {
    const near = Math.min(1, b.t / 130);
    col(255, 255, 255, int(20 + near * 60 + (blink ? 20 : 0))); oval(arena[0] - arena[2], arena[1] - arena[2], arena[2] * 2, arena[2] * 2);
    const r = int(T.SAFE_R / 2);
    col(60, 255, 150, 130); oval(X - r, Y - r, 2 * r, 2 * r);
    col(210, 255, 225); ring(X - r, Y - r, 2 * r, 2 * r); dashedRing(X, Y, r + 4 + int((clock / 3) % 6));
    tiny(`${Math.max(0, Math.ceil((150 - phase * 8 - b.t) / 50))}`, X, Y - 3, [20, 60, 30, 255]);
  }
  if (b.state === 4) {
    const px = sx(b.from[0]), py = sy(b.from[1]), r = int(b.r / 2), a = int(255 * seen(b.w));
    for (let k = 0; k < 5; k++) {
      if (r - k * 2 <= 0) continue;
      hue(b.w + k * 6, 0.7, 1, int(a * (1 - k * 0.18)));
      ring(px - r + k * 2, py - r + k * 2, 2 * (r - k * 2), 2 * (r - k * 2));
    }
  }
  const since = tick - (b.flash ?? -999);
  if (since >= 0 && since < 16) {
    const a = 255 - since * 15;
    if (b.atk === 'cross') lines([255, 240, 250, a], true);
    else if (b.atk === 'sweep') { col(255, 240, 255, int(a * 0.7)); oval(arena[0] - arena[2], arena[1] - arena[2], arena[2] * 2, arena[2] * 2); }
    else if (b.atk === 'stab') for (const [x, y] of b.stabs) { col(255, 220, 235, a); beam(sx(x), sy(y) - 60, sx(x), sy(y), 3); dashedRing(sx(x), sy(y), 20 + since * 3); }
  }
}

/** THE TESSERACT WARDEN: a diamond slice of a thing, turning inside a cage of itself, on eight jointed blades. */
function drawWarden() {
  const b = ws.boss;
  if (!b) return;
  const dw = W - b.w, vis = frac(dw, 30), inSlice = Math.abs(dw) < 7, phase = T.wardenPhase(b);
  warnings(b);
  for (const [x, y, w] of b.lings) {
    const lv = frac(W - w, 15);
    if (lv < 0) continue;
    const X = sx(x), Y = sy(y), r = Math.max(3, int(6 * (0.5 + lv * 0.5))), a = int(255 * lv), step = Math.sin(clock * 0.5 + x) * 2;
    col(40, 20, 60, a);
    for (const k of [-1, 1]) for (const j of [-1, 0, 1]) { beam(X, Y, X + k * r * 1.4, Y + j * r - 3, 1); beam(X + k * r * 1.4, Y + j * r - 3, X + k * r * 2, Y + j * r + 2 + step * j, 1); }
    hue(w, 0.7, 0.9, a); poly([X, X + r, X, X - r], [Y - r, Y, Y + r, Y]);
    col(255, 255, 255, a); f(X - 2, Y - 2, 2, 2); f(X + 1, Y - 2, 2, 2);
  }
  const X = sx(b.x), Y = sy(b.y);
  if (X < -160 || X > LW + 160 || Y < -160 || Y > LH + 160) return;
  const moving = b.state === 0 ? 1 : 0, raise = b.state === 1 ? Math.min(1, b.t / 30) : 0, stuck = b.state === 2, feet = [];
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1, k = i % 4;
    const step = Math.sin(clock * 0.2 + i * 1.7) * moving;
    feet.push([X + side * (60 + (k === 1 || k === 2 ? 12 : 0)) + step * 4, Y + (k - 1.5) * 30 + 14 - Math.max(0, step) * 6]);
    col(0, 0, 0, 100); oval(int(feet[i][0]) - 4, int(feet[i][1]) - 1, 8, 4); // you can always see its footprints
  }
  col(0, 0, 0, 80); oval(X - 34, Y + 4, 68, 24);
  if (vis < 0) return;
  const hit = tick - (b.hit ?? -999) < 14, alpha = inSlice ? 255 : int(70 + 90 * vis), size = (0.65 + 0.35 * vis) * (1 + phase * 0.06);
  const skew = Math.max(-1, Math.min(1, dw * 0.04)), shake = hit ? (int(clock / 2) % 2 ? 3 : -3) : phase >= 3 ? int(Math.sin(clock * 1.3) * 1.5) : 0;
  const cx = X + shake, cy = Y - 18 - Math.sin(clock * 0.08) * 3 - raise * 12 + (stuck ? 8 : 0), A = 36 * size, B = 28 * size;
  const rim = hit ? [255, 255, 255] : phase >= 3 ? [255, 80, 110] : hueRgb(b.w, 0.6, 1);

  if (b.state === 3) { // folding away: what it was, left behind along W
    for (let k = 1; k <= 3; k++) {
      hue(b.w + k * 14, 0.6, 1, int(alpha * 0.18));
      const off = k * 12 * Math.sign((b.wTo ?? b.w) - b.w || 1);
      poly([int(cx - off), int(cx + A - off), int(cx - off), int(cx - A - off)], [int(cy - B), int(cy), int(cy + B), int(cy)]);
    }
  }
  // the cage it turns in: its own other three dimensions
  tesseract(cx, cy, 26 * size, clock * 0.02 * phase, clock * 0.013, [...rim, int(alpha * 0.42)], [255, 255, 255, int(alpha * 0.7)]);
  // eight blades: hip, a knee thrown high, an ankle, a point
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1, k = i % 4, [fx, fy] = feet[i];
    const hip = [cx + side * A * 0.5, cy + (k - 1.5) * B * 0.3];
    const knee = [(hip[0] + fx) / 2 + side * 8, Math.min(hip[1], fy) - 26 - raise * 18 + Math.sin(clock * 0.06 + i) * 2];
    const ankle = [fx + side * 7, fy - 13];
    col(14, 6, 26, alpha);
    beam(...hip, ...knee, 5); beam(...knee, ...ankle, 4); beam(...ankle, fx, fy, 3);
    hue(b.w + 50, 0.45, 0.62, alpha);
    beam(...hip, ...knee, 2); beam(...knee, ...ankle, 2);
    col(...rim, alpha);
    line(int(ankle[0]), int(ankle[1]), int(fx), int(fy));
    for (const [px, py] of [knee, ankle]) { col(14, 6, 26, alpha); f(int(px) - 3, int(py) - 3, 6, 6); col(...rim, alpha); f(int(px) - 2, int(py) - 2, 4, 4); col(255, 255, 255, alpha); f(int(px) - 1, int(py) - 1, 1, 1); }
    col(255, 230, 245, alpha); f(int(fx) - 1, int(fy) - 1, 2, 3);
  }
  // the body: three diamonds, one inside another, the inner ones slipping
  const diamond = (a, h, lean, ox = 0) => [[cx + ox + lean * a * 0.8, cx + ox + a, cx + ox - lean * a * 0.8, cx + ox - a].map(int), [cy - h, cy + lean * h * 0.3, cy + h, cy - lean * h * 0.3].map(int)];
  const outer = diamond(A, B, skew), mid = diamond(A * 0.68, B * 0.68, -skew * 0.6 + Math.sin(clock * 0.03) * 0.25), core = diamond(A * 0.38, B * 0.38, Math.sin(clock * 0.05) * 0.5);
  col(14, 6, 28, alpha); poly(...diamond(A + 3, B + 3, skew));
  col(34, 16, 56, alpha); poly(...outer);
  hue(b.w, 0.55, 0.34, alpha); poly(...mid);
  hue(b.w + 30, 0.6, 0.2, alpha); poly(...core);
  col(...rim, alpha);
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    for (const [xs, ys] of [outer, mid, core]) line(xs[k], ys[k], xs[n], ys[n]);
    line(outer[0][k], outer[1][k], mid[0][k], mid[1][k]); line(mid[0][k], mid[1][k], core[0][k], core[1][k]);
  }
  // a crown of corners, going round
  for (let k = 0; k < 6 + phase * 2; k++) {
    const a = clock * 0.025 + k * Math.PI * 2 / (6 + phase * 2), px = int(cx + Math.cos(a) * (A + 13)), py = int(cy - B * 0.2 + Math.sin(a) * (B * 0.62));
    col(14, 6, 28, alpha); poly([px, px + 5, px, px - 5], [py - 8, py, py + 8, py]);
    hue(b.w + k * 9, 0.65, 1, alpha); poly([px, px + 3, px, px - 3], [py - 5, py, py + 5, py]);
  }
  // the great eye, shut but for a slit until its legs are stuck; small eyes round it that follow you
  const open = stuck ? 1 : b.state === 1 ? 0.45 : 0.22, ew = int(13 * size), eh = Math.max(1, int(11 * size * open));
  col(10, 2, 18, alpha); poly([cx - ew - 2, cx, cx + ew + 2, cx].map(int), [cy, cy - eh - 2, cy, cy + eh + 2].map(int));
  col(255, 236, 250, alpha); poly([cx - ew, cx, cx + ew, cx].map(int), [cy, cy - eh, cy, cy + eh].map(int));
  const look = int(Math.sin(clock * 0.04) * 4);
  col(220, 30, 150, alpha); f(int(cx) + look - 3, int(cy) - int(eh * 0.7), 6, Math.max(1, int(eh * 1.4)));
  col(10, 2, 18, alpha); f(int(cx) + look - 1, int(cy) - int(eh * 0.6), 2, Math.max(1, int(eh * 1.2)));
  for (let k = 0; k < 4 + (phase - 1) * 2; k++) {
    const px = int(cx + [-1, 1, -1, 1, 0, 0, -1, 1][k] * A * [0.42, 0.42, 0.28, 0.28, 0, 0, 0.62, 0.62][k]);
    const py = int(cy + [-1, -1, 1, 1, -1, 1, 0, 0][k] * B * [0.34, 0.34, 0.46, 0.46, 0.66, 0.66, 0, 0][k]);
    if (int((clock + k * 37) / 11) % 17 === 0) continue; // (blinking)
    col(255, 255, 255, alpha); f(px - 2, py - 1, 4, 3);
    col(200, 20, 90, alpha); f(px - 1 + Math.sign(look), py - 1, 2, 2);
  }
  if (stuck && inSlice) {
    col(255, 200, 255, 55); oval(int(cx) - 30, int(cy) - 24, 60, 48);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - clock * 0.08; col(255, 240, 255, alpha); f(int(cx + Math.cos(a) * 25), int(cy + Math.sin(a) * 20), 2, 2); }
  }
  if (phase >= 2) { // cracks of light, and sparks coming off it
    col(255, 255, 255, int(alpha * 0.8));
    line(int(cx - A * 0.6), int(cy - 4), int(cx - A * 0.3), int(cy + 3)); line(int(cx - A * 0.3), int(cy + 3), int(cx - A * 0.2), int(cy + B * 0.5));
    if (phase >= 3) { line(int(cx + A * 0.5), int(cy - B * 0.3), int(cx + A * 0.25), int(cy + 2)); line(int(cx + 4), int(cy - B * 0.7), int(cx + 12), int(cy - B * 0.35)); }
    for (let k = 0; k < phase * 4; k++) {
      const t = (clock * 2 + k * 29) % 60;
      hue(b.w + k * 11, 0.7, 1, int(alpha * (1 - t / 60)));
      f(int(cx + Math.sin(k * 2.4) * (A + t * 0.6)), int(cy + Math.cos(k * 3.1) * B - t * 0.5), 2, 2);
    }
  }
  if (!inSlice) tiny(`W${int(b.w)}`, X, int(cy - B - 22), [255, 140, 180, 220]);
}
// ---- the wider Tesseron ----

/** One 4D blob's slice: a circle that grows and shrinks, or nothing. */
function sliceBlob(x, y, w, reach, size, sat, bri) {
  const full = frac(W - w, reach);
  if (full < 0) return;
  const r = Math.max(1, Math.round(size * full / 2)), X = sx(x), Y = sy(y), h = tint >= 0 ? tint : w;
  hue(h, Math.min(1, sat + 0.2), bri * 0.5); oval(X - r - 1, Y - r - 1, 2 * r + 2, 2 * r + 2);
  hue(h, sat, bri); oval(X - r, Y - r, 2 * r, 2 * r);
  hue(h, sat * 0.4, 1); oval(X - int(r / 2), Y - int(r / 2) - int(r / 4), Math.max(1, int(r / 2)), Math.max(1, int(r / 3)));
}
const lifeHue = (x, y) => 56 + biomeNear(x, y) * 3.5;

function drawMonolith([kind, mx, my, size]) {
  const X = sx(mx), Y = sy(my), z = int(size / 2 * (0.72 + 0.28 * Math.cos((W - mx % 100) * 0.07)));
  col(0, 0, 0, 70); oval(X - z, Y - int(z / 4), 2 * z, int(z / 2));
  if (kind === 0) { // an impossible triangle
    col(120, 110, 150); poly([X, X - z, X + z], [Y - int(z * 1.6), Y, Y]);
    col(10, 10, 18); poly([X, X - int(z / 2), X + int(z / 2)], [Y - int(z * 0.8), Y - int(z / 4), Y - int(z / 4)]);
    col(170, 160, 200); line(X, Y - int(z * 1.6), X - int(z / 2), Y - int(z / 4));
    col(80, 72, 110); line(X + z, Y, X - int(z / 2), Y - int(z / 4));
    col(200, 190, 230); line(X - z, Y, X + int(z / 2), Y - int(z / 4));
  } else if (kind === 1) { // a Klein bottle
    col(90, 150, 170); oval(X - int(z / 2), Y - z, z, z);
    col(130, 200, 220); oval(X - int(z / 3), Y - z + 2, int(z / 2), int(z / 3));
    col(90, 150, 170); f(X + int(z / 3), Y - int(z * 1.6), int(z / 5), int(z * 2 / 3)); f(X - int(z / 6), Y - int(z * 1.7), int(z / 2) + 2, int(z / 6));
    col(60, 110, 130); f(X - int(z / 6), Y - int(z * 1.6), int(z / 6), int(z * 2 / 3));
  } else if (kind === 2) { // a mobius arch
    for (let k = 0; k < 40; k++) {
      const t = k / 39 * Math.PI, w = int(Math.max(1, Math.abs(Math.cos(t * 2)) * z / 4)) + 1;
      hue(k * 2.5, 0.5, 0.8); f(X + int(Math.cos(t) * z) - int(w / 2), Y - int(Math.sin(t) * z * 1.2) - 1, w, 3);
    }
  } else { // a spire that is the same from every side
    col(60, 56, 90); f(X - int(z / 5), Y - z * 3, int(z * 2 / 5), z * 3);
    col(110, 104, 150); f(X - int(z / 5), Y - z * 3, int(z / 8), z * 3);
    hue((clock * 0.3) % 100, 0.6, 1); f(X - 2, Y - z * 3 - 4, 4, 4);
  }
}

function drawWider() {
  G.chests.forEach(([x, y], k) => apart(`chest ${k}`, () => {
    const X = sx(x), Y = sy(y);
    if (X < -20 || X > LW + 20 || Y < -20 || Y > LH + 20) return;
    col(70, 46, 30); f(X - 6, Y - 7, 12, 8);
    if (ws.chests[k]) { col(40, 26, 18); f(X - 6, Y - 10, 12, 3); return; }
    col(110, 76, 44); f(X - 6, Y - 9, 12, 3);
    col(255, 220, 120); f(X - 1, Y - 6, 2, 2);
    if (int(clock / 20) % 3 === 0) { col(170, 255, 150); f(X + 4, Y - 12, 1, 1); }
  }));
  const TX = sx(G.temple[0]), TY = sy(G.temple[1]);
  if (TX > -40 && TX < LW + 40 && TY > -60 && TY < LH + 40) {
    apart('altar', () => {
    col(80, 76, 110); f(TX - 10, TY - 8, 20, 10);
    if (ws.altarLit) col(255, 255, 230);
    else col(140, 130, 190);
    f(TX - 6, TY - 14, 12, 6);
    if (ws.altarLit) { col(255, 255, 220, 50); oval(TX - 40, TY - 50, 80, 80); }
    tesseract(TX, TY - 30, 7, clock * 0.04, clock * 0.03, ws.altarLit ? [255, 250, 200] : [150, 140, 200], [255, 255, 255]);
    });
  }
  ws.moths.forEach((m, k) => apart(`glimmerwing ${k}`, () => {
    if (m[4] || !onScreen(m[0], m[1], 40) || Math.abs(m[2] - W) > 25) return;
    const flap = Math.sin(clock * 0.35 + k) * 9;
    tint = lifeHue(m[0], m[1]);
    sliceBlob(m[0] - 10, m[1] - 4, m[2] + flap, 5, 7, 0.5, 1); sliceBlob(m[0] + 10, m[1] - 4, m[2] - flap, 5, 7, 0.5, 1);
    sliceBlob(m[0] - 8, m[1] + 5, m[2] - flap * 0.7, 4, 5, 0.6, 0.9); sliceBlob(m[0] + 8, m[1] + 5, m[2] + flap * 0.7, 4, 5, 0.6, 0.9);
    sliceBlob(m[0], m[1], m[2], 6, 6, 0.3, 0.95);
    if (frac(W - m[2], 6) > 0.4) { col(20, 10, 30); f(sx(m[0]) - 1, sy(m[1]) - 1, 1, 1); f(sx(m[0]) + 1, sy(m[1]) - 1, 1, 1); }
    sliceBlob(m[0] - 4, m[1] - 10, m[2] + 3, 2.5, 2, 0.8, 1); sliceBlob(m[0] + 4, m[1] - 10, m[2] - 3, 2.5, 2, 0.8, 1);
    tint = -1;
  }));
  ws.hoppers.forEach((h, k) => apart(`tumbler ${k}`, () => {
    if (!onScreen(h[0], h[1], 40)) return;
    const X = sx(h[0]), Y = sy(h[1]), full = frac(W - h[2], 9);
    if (full > 0) {
      const ro = Math.round(5.5 * (0.65 + 0.35 * full)), ri = Math.round(5.5 * (0.65 - 0.35 * full)), th = lifeHue(h[0], h[1]);
      col(0, 0, 0, 60); oval(X - ro, Y + ro - 2, 2 * ro, 4);
      hue(th, 0.7, 0.4); oval(X - ro - 1, Y - ro - 1, 2 * ro + 2, 2 * ro + 2);
      hue(th, 0.5, 0.95); oval(X - ro, Y - ro, 2 * ro, 2 * ro);
      col(8, 8, 16); oval(X - ri, Y - ri, 2 * ri, 2 * ri);
    }
    for (let e = 0; e < 3; e++) {
      const a = h[3] * 2 + k + e * 2.09;
      if (frac(W - (h[2] + Math.sin(a) * 8), 2.5) <= 0) continue;
      const ex = X + Math.round(Math.cos(a) * 5.5), ey = Y - 1;
      col(255, 255, 240); f(ex - 1, ey - 1, 3, 3);
      col(20, 10, 20); f(ex, ey, 1, 1);
    }
    if (h[4] && full > 0 && int(clock / 30) % 4 === 0) { col(255, 150, 200); f(X - 1, Y - 8, 3, 2); }
  }));
  for (let i = T.FOLD - 1; i >= 0; i--) { // the Great Fold
    const s = T.foldSeg(G, i, tick), X = sx(s[0]), Y = sy(s[1]);
    if (X < -80 || X > LW + 80 || Y < -80 || Y > LH + 80) continue;
    const full = frac(W - s[2], s[3]);
    if (full <= 0) {
      const gap = Math.abs(W - s[2]) - s[3];
      if (gap < 6) { hue(s[2], 0.5, 0.9, int(90 - gap * 14)); dashedRing(X, Y, s[4] * 0.25); }
      continue;
    }
    tint = lifeHue(s[0], s[1]);
    sliceBlob(s[0], s[1], s[2], s[3], s[4], 0.35, 0.75);
    tint = -1;
    const r = int(s[4] * full / 2);
    hue(s[2] + 30, 0.4, 0.55);
    for (let k = 0; k < 3; k++) f(X - int(r / 2) + int(k * r / 3), Y + int(r / 3), Math.max(1, int(r / 6)), Math.max(1, int(r / 6)));
    if (i === 0 && full > 0.4) { // its head
      col(255, 250, 220); f(X - int(r / 3), Y - int(r / 3), 3, 3); f(X + int(r / 4), Y - int(r / 3), 3, 3);
      col(10, 10, 20); f(X - int(r / 3) + 1, Y - int(r / 3) + 1, 1, 1); f(X + int(r / 4) + 1, Y - int(r / 3) + 1, 1, 1); f(X - int(r / 4), Y + int(r / 6), int(r / 2), 2);
    }
  }
}

function drawLife() {
  G.blooms.forEach((b, k) => apart(`bloom ${k}`, () => {
    if (!onScreen(b[0], b[1], 16)) return;
    const X = sx(b[0]), Y = sy(b[1]), c = groundCol(biomeNear(b[0], b[1]));
    col(int(c[0] / 3), int(c[1] / 3), int(c[2] / 3)); f(X, Y - 3, 1, 4);
    if (ws.eaten[k] || Math.abs(mod(mod(W - b[1] % 100, 100) + 150, 100) - 50) > 35) return; // open only at some W's
    col(c[0] + 60, c[1] + 60, c[2] + 60); f(X - 1, Y - 5, 3, 2);
    if ((int(clock / 20) + int(b[0])) % 5 !== 0) { col(255, 255, 230); f(X, Y - 5, 1, 1); }
  }));
  for (const z of ws.grazers) {
    if (z[3] > 0 || !onScreen(z[0], z[1], 40)) continue;
    const full = frac(W - z[2], 30);
    if (full < 0) continue;
    apart(`grazer ${ws.grazers.indexOf(z)}`, () => {
    const X = sx(z[0]), Y = sy(z[1]), leg = int(Math.sin(clock * 0.25 + z[0]) * 2);
    tint = lifeHue(z[0], z[1]);
    hue(tint, 0.6, 0.3); f(X - 4, Y, 1, 4 + leg); f(X + 3, Y, 1, 4 - leg); f(X - 2, Y, 1, 4 - leg); f(X + 1, Y, 1, 4 + leg);
    sliceBlob(z[0], z[1] - 4, z[2], 30, 9, 0.55, 0.95);
    sliceBlob(z[0] + 8, z[1] - 9, z[2] + 6, 24, 5, 0.5, 1);
    if (full > 0.5) { col(10, 10, 20); f(X + 4, Y - 5, 1, 1); }
    tint = -1;
    });
  }
  for (const c of ws.cats) {
    if (!onScreen(c[0], c[1], 48)) continue;
    const full = frac(W - c[2], 30);
    if (full < 0) continue;
    apart(`cat ${ws.cats.indexOf(c)}`, () => {
    const X = sx(c[0]), Y = sy(c[1]), k = groundCol(biomeNear(c[0], c[1]));
    const z = Math.max(3, int(6.5 * (0.6 + 0.4 * full))), run = c[4] >= 0 || c[5] > 0 ? int(Math.sin(clock * 0.5) * 2) : 0;
    col(int(k[0] / 5), int(k[1] / 5), int(k[2] / 5)); poly([X - z, X + z, X + int(z / 3), X - int(z / 2)], [Y - int(z / 3) + run, Y - int(z / 2), Y + int(z / 3), Y + int(z / 3) - run]);
    col(int(k[0] / 2), int(k[1] / 2), int(k[2] / 2)); poly([X + int(z / 2), X + z + 3, X + z], [Y - int(z / 2), Y - z - 2, Y - int(z / 4)]);
    col(255 - k[0] / 2, 255 - k[1] / 2, 255 - k[2] / 2); f(X + z - 3, Y - int(z / 3), 2, 1);
    });
  }
}

/** Flocks that sweep round the plains in loose V's, each at its own W. */
function drawBirds() {
  for (let k = 0; k < 60; k++) {
    const flock = int(k / 10), slot = k % 10, a = tick * 0.0016 * (flock % 2 === 0 ? 1 : -1) + flock * 1.1;
    const cx = G.X(2600 + (flock * 2300) % 11000), cy = G.Y(2600 + (flock * 1700) % 7000);
    const side = slot % 2 === 0 ? 1 : -1, back = Math.ceil(slot / 2) * 22, hd = a + Math.PI / 2 * (flock % 2 === 0 ? 1 : -1);
    const x = cx + Math.cos(a) * 1000 - Math.cos(hd) * back - Math.sin(hd) * side * back * 0.8;
    const y = cy + Math.sin(a) * 1000 - Math.sin(hd) * back + Math.cos(hd) * side * back * 0.8;
    if (!onScreen(x, y, 80)) continue;
    const full = frac(W - (flock * 17 + 8) % 100, 30);
    if (full < 0) continue;
    apart(`bird ${k}`, () => {
    const X = sx(x), Y = sy(y), flap = (int(clock / 6) + k) % 2, alpha = int(90 + 165 * full), wing = int(2 + 3 * full);
    col(0, 0, 0, int(alpha / 5)); f(X - 3, Y + 20, 6, 2);
    col(220, 210, 255, alpha); f(X - 1, Y, 3, 2);
    col(170, 160, 230, alpha); f(X - 2 - wing, Y - flap * 2, wing, 2); f(X + 3, Y - flap * 2, wing, 2);
    });
  }
}

function drawWisps() {
  for (let k = 0; k < 3; k++) {
    apart(`wisp ${k}`, () => {
    const [x, y, w] = T.wisp(G, k, tick), d = Math.abs(w - W), cx = sx(x), cy = sy(y);
    if (cx < -40 || cx > LW + 40 || cy < -40 || cy > LH + 40) return;
    if (d >= 10) {
      if (d < 30) { col(255, 140, 255, int(140 - d * 4)); dashedRing(cx, cy, 5); }
      return;
    }
    const r = Math.max(2, int(17 * Math.sqrt(1 - (d / 10) ** 2)));
    for (let n = 3; n >= 1; n--) { col(255, 90 + n * 30, 255, 40 + (3 - n) * 50); oval(cx - int(r * n / 3), cy - int(r * n / 3), int(2 * r * n / 3), int(2 * r * n / 3)); }
    col(255, 255, 255); f(cx - int(r / 4), cy - 1, 1, 1); f(cx + int(r / 4), cy - 1, 1, 1);
    });
  }
}

function drawRelics() {
  G.relics.forEach(([x, y, w], k) => apart(`relic ${k}`, () => {
    if (ws.relics[k]) return;
    const d = Math.abs(w - W), X = sx(x), Y = sy(y);
    if (X < -20 || X > LW + 20 || Y < -30 || Y > LH + 20) return;
    if (d > 8) {
      if (d < 30) { hue(w, 0.5, 1, int(120 - d * 3)); g.rect(X - 3, Y - 9, 6, 6); }
      return;
    }
    const bob = Math.round(Math.sin(clock * 0.09 + k) * 2);
    col(200, 160, 255, 60); oval(X - 9, Y - 16 + bob, 18, 18);
    hue(w, 0.7, 1); f(X - 3, Y - 10 + bob, 6, 6);
    col(255, 255, 255); f(X - 1, Y - 8 + bob, 2, 2);
    tiny(`W${int(w)}`, X, Y - 20 + bob, [255, 255, 255, 200]);
  }));
}

// ---- the whole view ----

function begin(into, state, cx, cy, at, viewer) {
  g = into;
  ws = state;
  G = T.geo(state.flip);
  camX = cx;
  camY = cy;
  clock = tick = at;
  W = viewer?.w ?? 50;
}

/** The Warden by itself, its middle at (x, y) of the screen, onto a picture half the screen's size (for the Puppet Master's memory). */
export function paintWardenAt(into, x, y, at, { stuck, hit, hits }) {
  const boss = { x, y, w: 50, wTo: 50, hp: Math.max(1, Math.round(T.WARDEN_HP * (1 - hits / 3))), state: stuck ? 2 : 0, t: 0, atk: null, stabs: [], lings: [], hit: hit ? at : -999 };
  begin(into, { boss }, 0, 0, at, { w: 50 });
  drawWarden();
}

export function paintTesseron(into, state, cx, cy, at, viewer) {
  begin(into, state, cx, cy, at, viewer);
  g.ctx.save();
  g.ctx.scale(2, 2);
  drawGround();
  // a fine grid in your W's colour, and a second one that slides as you move along W
  const step = 80;
  hue(W, 0.4, 0.95, 40);
  for (let x = Math.floor(camX / step) * step; x < camX + VIEW_W + step; x += step) f(sx(x), 0, 1, LH);
  for (let y = Math.floor(camY / step) * step; y < camY + VIEW_H + step; y += step) f(0, sy(y), LW, 1);
  const off = W * 2.4;
  hue(W + 30, 0.3, 1, 70);
  for (let x = Math.floor((camX - off) / step) * step + off + step / 2; x < camX + VIEW_W + step; x += step) {
    for (let y = Math.floor(camY / step) * step + step / 2; y < camY + VIEW_H + step; y += step) f(sx(x), sy(y), 1, 1);
  }
  drawPools();
  for (const [x, y, w, h, pw] of G.houses) { // the hyperhouses' floors
    const X = sx(x), Y = sy(y);
    if (X > LW + 10 || Y > LH + 10 || X + w / 2 < -10 || Y + h / 2 < -10) continue;
    hue(pw, 0.3, 0.22); f(X, Y, int(w / 2), int(h / 2));
    hue(pw, 0.4, 0.3); for (let k = 0; k < w / 2; k += 6) f(X + k, Y, 1, int(h / 2));
  }
  {
    const X = sx(G.temple[0] - T.TEMPLE_R), Y = sy(G.temple[1] - T.TEMPLE_R), w = T.TEMPLE_R;
    if (X < LW + 10 && Y < LH + 10 && X + w > -10 && Y + w > -10) {
      col(30, 26, 44); f(X, Y, w, w);
      for (let k = 0; k < w; k += 10) for (let j = 0; j < w; j += 10) { hue((k + j) * 100 / (2 * w) + clock * 0.05, 0.3, 0.25); f(X + k, Y + j, 9, 9); }
    }
  }
  drawPlates();
  const pad = [G.X(1600), G.Y(2500)];
  if (onScreen(pad[0], pad[1], 90)) { col(40, 40, 60); oval(sx(pad[0]) - 30, sy(pad[1]) - 11, 60, 22); }
  apart('squire', drawSquire);
  apart('hypercube', drawHypercube);
  // shapes, walls, items, monoliths and plants, back to front
  const order = [];
  for (const s of T.bucketsIn(G.shapes, T.BK, camX - T.BK, camY - T.BK, camX + VIEW_W + T.BK, camY + VIEW_H + T.BK)) {
    if (onScreen(s.x, s.y, s.size * 2.2)) order.push([s.y, () => apart(`shape ${s.x},${s.y}`, () => drawShape(s))]);
  }
  G.walls.forEach((l, i) => order.push([l[3], () => apart(`wall ${i}`, () => drawWall(l))]));
  for (const it of ws.items) {
    if (!it.by && !it.gone && onScreen(it.x, it.y, 60)) order.push([it.y, () => apart(`item ${ws.items.indexOf(it)}`, () => drawItem(it.t, sx(it.x), sy(it.y), it.w, false))]);
  }
  for (const m of G.monos) if (onScreen(m[1], m[2], m[3] * 4)) order.push([m[2], () => apart(`monolith ${m[1]},${m[2]}`, () => drawMonolith(m))]);
  for (const p of T.bucketsIn(G.flora, T.FB, camX - T.FB, camY - T.FB, camX + VIEW_W + T.FB, camY + VIEW_H + 2 * T.FB)) {
    if (onScreen(p[1], p[2], p[3] * 3 + 60)) order.push([p[2], () => apart(`flora ${p[1]},${p[2]}`, () => drawFlora(p))]);
  }
  order.sort((a, b) => a[0] - b[0]);
  for (const [, draw] of order) draw();
  drawWisps();
  drawWider();
  drawLife();
  paintLife(g, ws, (x, y) => [sx(x), sy(y)], onScreen, W, clock);
  drawBirds();
  apart('shrine', drawShrine);
  drawWarden();
  drawRelics();
  g.ctx.restore();
}

/** What someone carries, and their W over their head. */
export function overTesseron(into, player, x, y, state) {
  if (!state) return;
  g = into;
  const held = state.items.find(i => i.by === player.id);
  g.ctx.save();
  g.ctx.translate(x, y);
  g.ctx.scale(2, 2);
  if (held) drawItem(held.t, 7, -17, W, true);
  tiny(`W${Math.round(player.w ?? 50)}`, 0, -22, [...hueRgb(player.w ?? 50, 0.35, 1), 230]);
  g.ctx.restore();
}

/** The W-scale, with dots for where nearby things sit along it, and the Warden's bar. */
export function shadeTesseron(into, state, x, y, at, player) {
  begin(into, state, camX, camY, at, player);
  if (player.zapT > 40) { col(255, 120, 255, (player.zapT - 40) * 8); f(0, 0, VIEW_W, VIEW_H); }
  const x0 = 150, x1 = 450, top = VIEW_H - 30, w = x1 - x0;
  col(10, 8, 20, 210); f(x0 - 40, top - 16, w + 80, 36);
  for (let k = 0; k < w; k++) { hue(k * 100 / w, 0.6, 0.85); f(x0 + k, top, 1, 8); }
  col(255, 255, 255, 90);
  for (let k = 0; k <= 10; k++) f(x0 + int(k * w / 10), top + 8, 1, 3);
  const dot = at100 => x0 + int(at100 / 100 * w);
  const near = (px, py, m) => Math.hypot(px - player.x, py - player.y) <= m;
  for (const it of state.items) {
    if (it.by || it.gone || !near(it.x, it.y, 500)) continue;
    if (it.t === 1) col(255, 220, 120);
    else col(255, 255, 255);
    f(dot(it.w) - 1, top - 5, 3, 3);
  }
  col(200, 160, 255);
  G.relics.forEach(([rx, ry, rw], k) => { if (!state.relics[k] && near(rx, ry, 600)) f(dot(rw) - 1, top - 5, 3, 3); });
  col(255, 110, 255);
  for (let k = 0; k < 3; k++) {
    const [wx, wy, ww] = T.wisp(G, k, at);
    if (near(wx, wy, 500)) f(dot(ww) - 1, top + 12, 3, 3);
  }
  const b = state.boss && near(G.shrine[0], G.shrine[1], T.ARENA_R + 160) ? state.boss : null;
  if (b) {
    const dx = dot(b.w);
    col(0, 0, 0); f(dx - 4, top - 9, 9, 9);
    col(255, 60, 90);
    for (let k = 0; k < 4; k++) f(dx - k, top - 8 + k, 2 * k + 1, 1);
    for (let k = 0; k < 3; k++) f(dx - k, top - 1 - k, 2 * k + 1, 1);
    col(255, 120, 160);
    for (const l of b.lings) f(dot(l[2]) - 1, top + 12, 2, 2);
    col(255, 60, 90, 160);
    if (b.state === 1 && b.mark && (b.atk === 'cross' || b.atk === 'ring')) f(dot(b.mark[2]) - int(w / 9), top + 9, int(w / 4.5), 3);
    if (b.walls?.length) { // the hole in the next wall, in green
      const next = b.walls.reduce((m, o) => (o.x > m.x ? o : m));
      col(60, 255, 150); f(dot(next.gap) - int(w / 10), top + 8, int(w / 5), 5);
    }
    if (b.state === 1) for (const [, , sw] of b.stabs) f(dot(sw) - int(w / 10), top + 9, int(w / 5), 2);
  }
  const mx = dot(W), mark = player.blockedT > 0 ? [255, 60, 60] : [255, 255, 255];
  col(0, 0, 0); f(mx - 3, top - 4, 7, 16);
  col(...mark); f(mx - 2, top - 3, 5, 14);
  const label = `W ${Math.round(W)}`;
  g.shadowed(label, mx - textWidth(label, 1) / 2, top - 14, 1, rgb(...mark));
  g.shadowed('Z', x0 - 30, top, 1, rgb(220, 220, 255));
  g.shadowed('X', x1 + 24, top, 1, rgb(220, 220, 255));
  if (!b) return;
  g.label('THE TESSERACT WARDEN', VIEW_W / 2 + 60, 28, 1, rgb(255, 200, 230));
  col(20, 10, 30, 220); f(VIEW_W / 2 - 40, 40, 200, 8);
  col(255, 60, 120); f(VIEW_W / 2 - 39, 41, int(198 * b.hp / T.WARDEN_HP), 6);
  col(20, 10, 30); for (const k of [4, 7]) f(VIEW_W / 2 - 39 + int(198 * k / T.WARDEN_HP), 40, 3, 8); // where it unfolds further
  for (let k = 0; k < 5; k++) {
    col(0, 0, 0); f(VIEW_W / 2 - 40 + k * 14, 54, 11, 10);
    if (k < (player.wardenHp ?? 5)) col(255, 230, 120);
    else col(70, 60, 80);
    f(VIEW_W / 2 - 39 + k * 14, 55, 9, 8);
  }
  if (b.state === 2 && Math.abs(W - b.w) < 7) g.label('E: STRIKE ITS CORE!', VIEW_W / 2 + 60, 70, 1, rgb(255, 230, 255));
  if (player.hurtT > 40) { col(255, 60, 90, (player.hurtT - 40) * 6); f(0, 0, VIEW_W, VIEW_H); }
}

/** Z and X slide you along W. */
export function inputTesseron({ input, commands, busy }) {
  const up = input.held.has('x'), down = input.held.has('z');
  const v = busy ? 0 : up && !down ? 1 : down && !up ? -1 : 0;
  if (v !== sent) {
    sent = v;
    commands.push({ type: 'wslide', v });
  }
}
let sent = 0;
