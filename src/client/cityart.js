// The cloud city's pictures: the alleys with their walls and roofs, the sewer, the engine layer and the people made
// of cloud. Everything is in 3-dot pixels: light from the upper left, clean patches of tone, and outlines in a deep
// shade of the thing's own colour. Drawing only; no circles.

import { CELL, hash, open, onHull, quarterAt, underOf, FRONTS, HATCHES, SEWER, SEWER_RUNS, sewerOpen, SEWER_LADDER, SEWER_HATCH,
  ENGINE, ENGINES, CORE, ENGINE_LADDER, ENGINE_DESK, MW, MH, SQUARES, PLAZA, FORECOURT } from '../sim/city.js';

const P = 3;
export const SIZE = 480;
const N = SIZE / P, TALL = 40;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (c, to, k) => [c[0] + (to[0] - c[0]) * k, c[1] + (to[1] - c[1]) * k, c[2] + (to[2] - c[2]) * k];
const WHITE = [255, 255, 255], BLUE = [30, 40, 100];
const lit = (c, k = 0.34) => mix(c, WHITE, k), shade = (c, k = 0.32) => mix(c, BLUE, k), line = c => mix(c, BLUE, 0.62);
const hex = c => `rgb(${c.map(v => v | 0).join()})`;

/** Each district's walls, and the paving of its streets. */
const WALLS = [['#8c70d0', '#e06890', '#e0a840', '#3ca8c8', '#6c84d8'], ['#48b080', '#62a860', '#3ca8a0', '#8cb860'], ['#d8844c', '#8890b0', '#c86858', '#d8a840'],
  ['#d87898', '#e0b080', '#a880c8', '#70a8c8'], ['#6c84d8', '#5870c0', '#7ca8e0', '#8c70d0']].map(l => l.map(rgb));
const FLOORS = ['#94a8dc', '#90b8b4', '#b0aac0', '#b8a4c8', '#8c9cd4'].map(rgb);

// ---- the plots: each building is the ground nearest its own middle ----
const GAP = 270;
function plot(x, y) {
  const i = Math.floor(x / GAP), j = Math.floor(y / GAP);
  let best = 1e9, who = null;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const I = i + a, J = j + b, sx = (I + 0.15 + hash(I, J + 61) * 0.7) * GAP, sy = (J + 0.15 + hash(J, I + 67) * 0.7) * GAP, d = Math.abs(x - sx) + Math.abs(y - sy);
    if (d < best) { best = d; who = { id: (I + 100) * 1000 + J, sx, sy, n: Math.floor(hash(I + 5, J + 9) * 997) }; }
  }
  return who;
}
const PAVED = [...SQUARES, PLAZA, FORECOURT];
/** The squares are inlaid: rings of diamonds round the middle, and beds of little flowers by the corners. */
function inlay(x, y, c, q) {
  const s = PAVED.find(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);
  if (!s) return null;
  const du = Math.abs(x - s.x - s.w / 2), dv = Math.abs(y - s.y - s.h / 2), d = du / 1.5 + dv;
  if (d < 90) return d < 60 ? lit(WALLS[q][0], 0.35) : WALLS[q][0];
  if (d % 210 < 15) return lit(c, 0.55);
  if (d % 210 < 30) return mix(c, WALLS[q][1], 0.5);
  const bx = s.w / 2 - du, by = s.h / 2 - dv; // from the nearest corner's two sides
  if (bx > 130 && bx < 300 && by > 30 && by < 90) return bx < 139 || bx > 291 || by < 39 || by > 81 ? [232, 236, 252] : hash(Math.floor(x / 9), Math.floor(y / 9)) < 0.16 ? [255, 150, 190] : [70, 170, 110];
  return (Math.floor(x / 90) + Math.floor(y / 90)) % 2 ? lit(c, 0.08) : c;
}
const wallOf = (q, n) => WALLS[q][n % WALLS[q].length];

function cityPixels(img, x0, y0) {
  const put = (i, j, c) => { const o = (j * N + i) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; };
  const floor = (i, j) => open(x0 + i * P + 1, y0 + j * P + 1);
  for (let i = 0; i < N; i++) {
    const x = x0 + i * P + 1;
    let last = null; // the nearest street below, in dots
    for (let k = N + TALL; k >= N; k--) if (floor(i, k)) last = k;
    for (let j = N - 1; j >= 0; j--) {
      const y = y0 + j * P + 1;
      if (floor(i, j)) {
        last = j;
        const c = FLOORS[quarterAt(x, y)], set = inlay(x, y, c, quarterAt(x, y));
        const rim = !floor(i - 2, j) || !floor(i + 2, j) || !floor(i, j - 2) || !floor(i, j + 2);
        const slab = ((i + Math.floor(j / 14) * 9 + 600) % 24 === 0 || j % 14 === 0);
        put(i, j, rim ? [96, 232, 255] : !floor(i, j - 6) ? shade(c, 0.18) : !floor(i, j + 6) ? lit(c, 0.3) : set ?? (slab ? shade(c, 0.1) : c));
        continue;
      }
      if (!onHull(x, y)) { // the side of the hull, hanging under the deck
        let h = 0;
        while (h < 130 && !onHull(x, y - h * P)) h++;
        if (h >= 130) continue;
        const steel = rgb(h < 46 ? '#7884ac' : h < 90 ? '#626e98' : '#505a84'), band = h % 45;
        const win = band > 14 && band < 28 && i % 14 > 3 && i % 14 < 10;
        put(i, j, band < 3 ? lit(steel) : band > 40 ? shade(steel, 0.5) : win ? (hash(Math.floor(x / 42), Math.floor(h / 45)) < 0.45 ? [255, 233, 160] : [72, 88, 140]) : i % 28 === 0 ? shade(steel) : steel);
        continue;
      }
      const d = last === null || last - j > TALL ? 0 : last - j;
      const q = quarterAt(x, y), who = plot(x, d ? y0 + last * P - 8 * P : y), base = wallOf(q, who.n);
      const other = (dx, dy) => plot(x + dx * P, (d ? y0 + last * P - 8 * P : y) + dy * P).id !== who.id;
      if (d) { // a front
        let c = base;
        const win = d > 21 && d < 33 && i % 22 > 6 && i % 22 < 15 && !other(-6, 0) && !other(6, 0);
        if (d <= 1) c = line(base);
        else if (d <= 4) c = shade(base, 0.45);
        else if (d >= TALL - 3) c = lit(base, 0.62);
        else if (d === TALL - 4 || d % 9 === 0) c = shade(base, 0.18);
        if (win) c = d === 22 || d === 32 || i % 22 === 7 || i % 22 === 14 ? line(base) : hash(Math.floor(x / 66), who.n) < 0.45 ? [255, 228, 150] : d > 28 ? [190, 236, 255] : [104, 184, 240];
        if (other(-1, 0)) c = line(base); else if (other(-4, 0)) c = lit(c, 0.3); else if (other(4, 0)) c = shade(c);
        put(i, j, c);
      } else { // a roof, or a garden's hedge
        const roof = q === 1 ? mix(base, [40, 90, 60], 0.45) : shade(base, 0.34);
        const eave = last !== null && last - j <= TALL + 3;
        put(i, j, eave ? lit(roof, 0.45) : other(1, 0) || other(0, 1) ? line(roof) : other(3, 0) || other(0, 3) ? shade(roof) : other(-3, 0) || other(0, -3) ? lit(roof, 0.28) : roof);
      }
    }
  }
}

/** A box with the light on its top and left and a deep edge round it, in dots. */
function box(R, x, y, w, h, c) {
  R(x - 1, y - 1, w + 2, h + 2, hex(line(c)));
  R(x, y, w, h, hex(c)); R(x, y, w, 2, hex(lit(c))); R(x, y, 2, h, hex(lit(c, 0.2))); R(x + w - 2, y + 2, 2, h - 2, hex(shade(c))); R(x + 2, y + h - 2, w - 2, 2, hex(shade(c)));
}
/** A floating doorway: a stepped arch off the ground, lit from inside. */
function arch(R, x, y, w, h, frame, glow) {
  const cut = j => (j < 5 ? [6, 4, 3, 2, 1][j] : j > h - 3 ? [1, 2][j - h + 2] ?? 0 : 0);
  for (let j = 0; j < h; j++) { const half = w / 2 - cut(j); R(x - half - 1, y - h + j, half * 2 + 2, 1, hex(line(frame))); R(x - half, y - h + j, half * 2, 1, hex(j < 5 ? lit(frame) : frame)); }
  for (let j = 3; j < h - 3; j++) { const half = w / 2 - cut(j) - 3; if (half > 0) R(x - half, y - h + j, half * 2, 1, hex(j < 8 ? lit(glow, 0.55) : glow)); }
  R(x - w / 4, y - h + 7, 2, h / 2, '#ffffff');
}
const puff = (R, x, y) => { R(x - 4, y - 3, 8, 6, '#93b2e4'); R(x - 6, y - 1, 12, 3, '#93b2e4'); R(x - 3, y - 4, 6, 6, '#eaf4ff'); R(x - 5, y - 1, 10, 2, '#eaf4ff'); R(x - 2, y - 3, 3, 3, '#ffffff'); };

function frontDecor(R, f, x, y, shop) {
  const q = quarterAt(f.x, f.y), who = plot(f.x, f.y - 24), wall = wallOf(q, who.n), trim = wallOf(q, who.n + 2), n = Math.floor(hash(f.x, f.y) * 997);
  if (shop) { // a shop you can walk into: a wide arch, a canopy and its sign
    const col = rgb(shop.colour);
    box(R, x - 22, y - 38, 44, 9, col);
    for (let k = 0; k < 40; k += 3) if (hash(shop.room * 7 + k, 4) < 0.7) R(x - 20 + k, y - 36 + Math.floor(hash(k, shop.room) * 3), 2, 3, '#ffffff');
    arch(R, x, y - 2, 24, 26, col, [255, 228, 150]);
    for (let k = -15; k < 15; k += 6) { R(x + k, y - 29, 6, 4, k % 12 ? '#ffffff' : hex(col)); R(x + k + 1, y - 25, 4, 2, k % 12 ? '#ffffff' : hex(col)); }
    R(x - 8, y - 1, 16, 2, '#ffffff');
    for (const s of [-21, 17]) { box(R, x + s, y - 22, 5, 8, rgb('#dce4fc')); R(x + s + 1, y - 20, 3, 4, '#fff6b0'); }
    return;
  }
  if (n % 3 === 0) arch(R, x - 8, y - 2, 16, 22, trim, [112, 232, 255]);
  else arch(R, x + 7, y - 2, 14, 20, trim, [255, 228, 150]);
  const side = n % 3 === 0 ? 10 : -13;
  if (n % 5 < 2) { // a balcony with something growing on it
    box(R, x + side - 8, y - 17, 17, 3, rgb('#e8ecfc'));
    for (let k = -8; k <= 8; k += 4) R(x + side + k, y - 22, 1, 5, hex(line(wall)));
    R(x + side - 9, y - 23, 19, 1, '#dce4fc');
    box(R, x + side - 6, y - 21, 5, 4, rgb('#3cb862')); box(R, x + side + 2, y - 20, 4, 3, rgb('#e86890'));
  } else if (n % 5 === 2) { // an air catcher
    box(R, x + side - 7, y - 20, 14, 14, rgb('#c8d0e8'));
    for (let k = 0; k < 4; k++) R(x + side - 4, y - 17 + k * 3, 8, 1, '#3c4468');
    puff(R, x + side, y - 2);
  } else if (n % 5 === 3) { // a canopy and a hanging sign
    for (let k = -9; k < 9; k += 6) { R(x + side + k, y - 20, 6, 4, k % 12 ? '#ffffff' : hex(trim)); R(x + side + k + 1, y - 16, 4, 2, k % 12 ? '#ffffff' : hex(trim)); }
    box(R, x + side - 6, y - 13, 12, 8, trim); R(x + side - 3, y - 10, 2, 2, '#ffffff'); R(x + side + 1, y - 10, 2, 2, '#ffffff'); R(x + side - 2, y - 8, 4, 1, '#ffffff');
  } else { // a lamp on a bracket
    R(x + side - 1, y - 24, 2, 12, hex(line(wall))); box(R, x + side - 5, y - 14, 10, 7, rgb('#dce4fc')); R(x + side - 3, y - 12, 6, 4, '#fff6b0');
  }
  if (n % 7 < 2) { const px = x + (n % 2 ? 25 : -28); box(R, px, y - 38, 3, 36, rgb('#8890b0')); for (let k = -32; k < -4; k += 10) R(px - 1, y + k, 5, 2, '#dce4fc'); }
  else if (n % 7 === 2) { const px = x + (n % 2 ? 24 : -24); for (let k = 0; k < 24; k += 3) { R(px + Math.round(Math.sin(k + n) * 2), y - 34 + k, 3, 2, '#2c8c50'); R(px + Math.round(Math.sin(k + n) * 2), y - 34 + k, 1, 1, '#90e8a0'); } }
}

function roofDecor(R, who, x, y, q) {
  const wall = wallOf(q, who.n);
  if (q === 1) { // the gardens: round-shouldered trees
    for (const [w, up] of [[10, 0], [18, 3], [22, 7], [18, 13], [10, 17]]) R(x - w / 2 - 1, y - up - 4, w + 2, 6, '#1c5c40');
    for (const [w, up, c] of [[10, 0, '#2c8c50'], [18, 3, '#3cae62'], [22, 7, '#48c070'], [18, 13, '#70d880'], [10, 17, '#a0eca0']]) R(x - w / 2, y - up - 3, w, 4, c);
    return;
  }
  const kind = who.n % 4;
  if (kind === 0) { box(R, x - 8, y - 6, 16, 8, wall); box(R, x - 5, y - 14, 10, 8, wall); R(x - 5, y - 16, 10, 2, '#60e0ff'); puff(R, x, y - 21); }
  else if (kind === 1) { box(R, x - 9, y - 12, 18, 14, rgb('#8cd4f0')); R(x - 6, y - 9, 3, 6, '#ffffff'); box(R, x - 11, y - 15, 22, 3, wall); }
  else if (kind === 2) { R(x - 1, y - 20, 2, 22, '#c8d0e8'); box(R, x - 8, y - 20, 16, 3, wall); box(R, x - 3, y - 25, 6, 4, rgb('#ff70d0')); }
  else { box(R, x - 11, y - 9, 22, 11, rgb('#3c58a8')); for (let k = -7; k < 10; k += 6) R(x + k, y - 9, 1, 11, '#90b8f0'); R(x - 11, y - 4, 22, 1, '#90b8f0'); }
}

function hatchArt(R, x, y) {
  for (const [w, up] of [[20, -6], [28, -3], [32, 1], [28, 6], [20, 9]]) R(x - w / 2 - 1, y - 6 + up, w + 2, 5, '#1c2450');
  R(x - 14, y - 7, 28, 14, '#98a4cc'); R(x - 10, y - 10, 20, 20, '#98a4cc'); R(x - 14, y - 7, 28, 2, '#dce4fc'); R(x - 10, y - 6, 20, 12, '#2c3464');
  for (let k = -8; k <= 6; k += 5) R(x + k, y - 5, 2, 10, '#8cff60');
}

// ---- the sewer ----
function sewerPixels(img, x0, y0) {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + i * P + 1, y = y0 + j * P + 1;
    let c;
    if (sewerOpen(x, y)) {
      const water = [[84, 0], [-84, 0], [0, 84], [0, -84]].every(([a, b]) => sewerOpen(x + a, y + b));
      if (water) c = !sewerOpen(x, y - 96) || !sewerOpen(x - 96, y) ? [24, 108, 100] : j % 11 === 0 && (i + j * 3) % 23 < 9 ? [144, 255, 216] : [32, 144, 128];
      else c = !sewerOpen(x, y - 9) || !sewerOpen(x - 9, y) ? [200, 208, 240] : !sewerOpen(x, y + 9) ? [80, 92, 132] : [112, 124, 168];
    } else if (sewerOpen(x, y + 42)) c = j % 4 === 0 ? [56, 66, 108] : [80, 92, 132];
    else { const row = Math.floor(j / 9), u = i + (row % 2) * 9; c = j % 9 === 0 ? [62, 74, 120] : u % 18 === 0 || j % 9 === 8 ? [24, 30, 58] : [38, 46, 80]; }
    const o = (j * N + i) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
}
function sewerDecor(R) {
  const pipe = (x, y, w, h) => { box(R, x, y, w, h, rgb('#8890b0')); for (let k = 16; k < Math.max(w, h) - 6; k += 46) w > h ? box(R, x + k, y - 2, 7, h + 4, rgb('#5c688c')) : box(R, x - 2, y + k, w + 4, 7, rgb('#5c688c')); };
  const u = (x, y) => [(SEWER.x + x * 18) / P, (SEWER.y + y * 18) / P];
  for (const [x, y, w, h] of [[0, 8, 108, 6], [146, 8, 100, 6], [150, 56, 90, 5], [6, 88, 5, 50], [100, 20, 5, 82], [214, 44, 5, 62], [146, 150, 80, 6]]) {
    const [px, py] = u(x, y);
    pipe(px, py, w > h ? w * 6 : w * 2, w > h ? h * 2 : h * 6);
  }
  SEWER_RUNS.forEach((run, r) => {
    for (let n = 1; n < run.length; n++) {
      const a = run[n - 1], b = run[n], len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      for (let s = 130, k = 0; s < len; s += 210, k++) {
        const side = (k + n + r) % 2 ? 1 : -1, at = off => [(SEWER.x + a.x + ux * s - uy * off * side) / P, (SEWER.y + a.y + uy * s + ux * off * side) / P];
        const [gx, gy] = at(116);
        box(R, gx - 8, gy - 6, 16, 11, rgb('#48547c')); for (let i = -6; i < 7; i += 3) R(gx + i, gy - 4, 1, 8, '#141a36');
        const [wx, wy] = at(-200);
        if (!sewerOpen(wx * P, wy * P)) { R(wx - 9, wy - 6, 18, 18, 'rgba(120,255,220,0.14)'); box(R, wx - 4, wy - 4, 8, 7, rgb('#90ffd8')); R(wx - 2, wy - 2, 2, 2, '#ffffff'); }
      }
    }
  });
  const lx = SEWER_LADDER.x / P, ly = SEWER_LADDER.y / P; // the way up
  for (const s of [-14, 12]) box(R, lx + s, ly - 70, 3, 84, rgb('#c8d0e8'));
  for (let k = -64; k < 12; k += 10) box(R, lx - 11, ly + k, 23, 2, rgb('#c8d0e8'));
  const hx = SEWER_HATCH.x / P, hy = SEWER_HATCH.y / P; // the loose hatch, with light under it
  R(hx - 34, hy + 14, 68, 10, 'rgba(255,242,122,0.3)');
  box(R, hx - 28, hy - 30, 56, 44, rgb('#4c5478'));
  for (let k = -20; k < 24; k += 12) R(hx + k, hy - 25, 5, 34, '#fff27a');
}

const squares = new Map();
/** A square of ground, 480 across, made once and kept. */
export function citySquare(ax, ay, shopAt) {
  const key = `${ax},${ay}`;
  let c = squares.get(key);
  if (c) { squares.delete(key); squares.set(key, c); return c; }
  c = canvasOf(N, N);
  const ctx = c.getContext('2d'), x0 = ax * SIZE, y0 = ay * SIZE, img = ctx.createImageData(N, N), under = underOf(x0 + 240, y0 + 240);
  (under === 1 ? sewerPixels : cityPixels)(img, x0, y0);
  ctx.putImageData(img, 0, 0);
  const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x - x0 / P), Math.round(y - y0 / P), Math.round(w), Math.round(h)); };
  if (under === 1) sewerDecor(R);
  else {
    for (let j = Math.floor(y0 / GAP) - 1; j <= (y0 + SIZE) / GAP + 1; j++) for (let i = Math.floor(x0 / GAP) - 1; i <= (x0 + SIZE) / GAP + 1; i++) {
      const who = plot((i + 0.5) * GAP, (j + 0.5) * GAP);
      const { sx, sy } = who;
      // only where there is roof all about it, so nothing hangs over a street or a front
      let clear = onHull(sx, sy + 200) && onHull(sx, sy - 100);
      for (let a = -36; clear && a <= 36; a += CELL * 2) for (let b = -78; b <= 132; b += CELL * 2) if (open(sx + a, sy + b)) { clear = false; break; }
      if (clear) roofDecor(R, who, sx / P, sy / P, quarterAt(sx, sy));
    }
    for (let gy = Math.floor(y0 / 132) - 1; gy <= (y0 + SIZE) / 132 + 1; gy++) for (let gx = Math.floor(x0 / 132) - 1; gx <= (x0 + SIZE) / 132 + 1; gx++) { // small things about the roofs
      const x = Math.round((gx + 0.2 + hash(gx, gy + 7) * 0.6) * 132), y = Math.round((gy + 0.2 + hash(gy, gx + 9) * 0.6) * 132), kind = Math.floor(hash(gx + 3, gy + 5) * 6);
      if (kind > 3 || !onHull(x, y + 160) || [[-36, -36], [36, -36], [-36, 36], [36, 36], [-36, 150], [36, 150], [0, 90], [0, 150], [0, 0]].some(([a, b]) => open(x + a, y + b))) continue;
      const X = x / P, Y = y / P, wall = wallOf(quarterAt(x, y), gx * 3 + gy + 999);
      if (quarterAt(x, y) === 1) { box(R, X - 5, Y - 4, 10, 7, rgb('#3cae62')); R(X - 3, Y - 3, 2, 2, '#ff90b0'); R(X + 1, Y - 1, 2, 2, '#ffe070'); }
      else if (kind === 0) { box(R, X - 7, Y - 5, 14, 9, rgb('#8cd4f0')); R(X - 5, Y - 3, 3, 3, '#ffffff'); R(X - 1, Y - 5, 1, 9, '#3c5888'); }
      else if (kind === 1) { box(R, X - 5, Y - 5, 10, 8, rgb('#c8d0e8')); for (let k = -3; k < 2; k += 2) R(X - 3, Y + k - 1, 6, 1, '#3c4468'); }
      else if (kind === 2) { box(R, X - 3, Y - 7, 6, 9, wall); R(X - 3, Y - 8, 6, 1, '#60e0ff'); puff(R, X, Y - 13); }
      else { R(X - 1, Y - 10, 1, 12, '#c8d0e8'); R(X - 4, Y - 10, 7, 1, '#c8d0e8'); R(X - 2, Y - 12, 3, 2, '#ff5868'); }
    }
    for (const f of FRONTS) if (f.x > x0 - 120 && f.x < x0 + SIZE + 120 && f.y > y0 - 20 && f.y < y0 + SIZE + 140) frontDecor(R, f, f.x / P, f.y / P, shopAt(f));
    for (const h of HATCHES) if (h.x > x0 - 60 && h.x < x0 + SIZE + 60 && h.y > y0 - 60 && h.y < y0 + SIZE + 60) hatchArt(R, h.x / P, h.y / P);
  }
  squares.set(key, c);
  if (squares.size > 40) squares.delete(squares.keys().next().value);
  return c;
}

/** Gives a picture drawn flat (one dot to a pixel) the same light: a bright upper left, a shaded lower right. */
export function soften(source) {
  const w = source.width, h = source.height, c = canvasOf(w, h), ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0);
  const src = ctx.getImageData(0, 0, w, h), out = ctx.createImageData(w, h), s = src.data;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (y * w + x) * 4);
  const key = i => (i < 0 || s[i + 3] < 128 ? -1 : (s[i] << 16) | (s[i + 1] << 8) | s[i + 2]);
  const dark = i => s[i] + s[i + 1] + s[i + 2] < 130;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(x, y), k = key(i);
    let col = [s[i], s[i + 1], s[i + 2]];
    if (k >= 0 && s[i + 3] === 255) {
      if (dark(i)) {
        for (const [a, b] of [[0, 2], [2, 0], [0, -2], [-2, 0]]) { const j = at(x + a, y + b); if (j >= 0 && s[j + 3] === 255 && !dark(j)) { col = line([s[j], s[j + 1], s[j + 2]]); break; } }
      } else if (key(at(x + 1, y)) === k || key(at(x - 1, y)) === k) {
        if (key(at(x - 2, y - 2)) !== k) col = lit(col, 0.3); else if (key(at(x + 2, y + 2)) !== k) col = shade(col, 0.28);
      }
    }
    out.data[i] = col[0]; out.data[i + 1] = col[1]; out.data[i + 2] = col[2]; out.data[i + 3] = s[i + 3];
  }
  ctx.putImageData(out, 0, 0);
  return c;
}
/** The same for a picture already drawn 3 pixels to a dot. */
export function soften3(source) {
  const small = canvasOf(Math.ceil(source.width / P), Math.ceil(source.height / P)), s = small.getContext('2d');
  s.imageSmoothingEnabled = false;
  s.drawImage(source, 0, 0, small.width, small.height);
  const big = canvasOf(source.width, source.height), b = big.getContext('2d');
  b.imageSmoothingEnabled = false;
  b.drawImage(soften(small), 0, 0, small.width * P, small.height * P);
  return big;
}

// ---- the engine layer ----
let engineBase = null;
function engineCanvas() {
  if (engineBase) return engineBase;
  const W = ENGINE.w / P, H = ENGINE.h / P, c = canvasOf(W, H), ctx = c.getContext('2d');
  const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  R(0, 0, W, H, '#141a3c');
  for (let y = 4; y < H; y += 34) for (let x = 4; x < W; x += 34) R(x, y, 30, 30, hash(x, y) < 0.08 ? '#2c4888' : '#0c1028');
  const cable = (ax, ay, bx, by) => { for (const [w, col] of [[14, '#1c2450'], [10, '#5c688c'], [4, '#60f0ff']]) { R(ax - w / 2, Math.min(ay, by), w, Math.abs(by - ay), col); R(Math.min(ax, bx), by - w / 2, Math.abs(bx - ax), w, col); } };
  const [cx, cy, cr] = CORE.map(v => v / P);
  for (const [x, y] of ENGINES) cable(x / P, y / P, cx, cy);
  const octagon = (x, y, r, col) => { for (let j = -r; j <= r; j++) { const hw = Math.min(r, Math.round(r * 1.42 - Math.abs(j))); R(x - hw, y + j, hw * 2, 1, col); } };
  for (const [x, y, r] of ENGINES) for (const [s, col] of [[1, '#1c2450'], [0.97, '#7884ac'], [0.8, '#2c3464'], [0.7, '#1c2450']]) octagon(x / P, y / P, Math.round(r / P * s), col);
  for (const [s, col] of [[1, '#1c2450'], [0.97, '#98a4cc'], [0.84, '#3c4468'], [0.7, '#1c6c90'], [0.53, '#30b8d0'], [0.36, '#80f0f8'], [0.2, '#ffffff']]) octagon(cx, cy, Math.round(cr * s), col);
  for (const [x, y, w, h] of [[200, 400, 400, 44], [378, 400, 44, 200], [190, 90, 420, 34]]) {
    R(x - 2, y - 2, w + 4, h + 4, '#1c2450'); R(x, y, w, h, '#4c5478');
    for (let k = x; k < x + w; k += 12) R(k, y, 4, h, '#7884ac');
    R(x, y, w, 6, '#ffd040'); R(x, y + h - 6, w, 6, '#ffd040');
  }
  for (const x of [ENGINE_DESK.x - 150, ENGINE_DESK.x + 110, ENGINE_DESK.x - 20]) {
    const px = (x - ENGINE.x) / P, py = (ENGINE_DESK.y - ENGINE.y) / P - 30;
    box(R, px, py, 40, 30, rgb('#5c688c')); R(px + 4, py + 4, 32, 14, '#104830');
    for (let k = 0; k < 4; k++) R(px + 7, py + 6 + k * 3, 8 + k * 7, 2, '#70ffb0');
    R(px + 8, py + 22, 6, 4, '#ff5868'); R(px + 24, py + 22, 6, 4, '#ffe060');
  }
  const lx = (ENGINE_LADDER.x - ENGINE.x) / P, ly = (ENGINE_LADDER.y - ENGINE.y) / P;
  for (const s of [-14, 12]) box(R, lx + s, ly - 40, 3, 60, rgb('#c8d0e8'));
  for (let k = -34; k < 18; k += 10) box(R, lx - 11, ly + k, 23, 2, rgb('#c8d0e8'));
  return (engineBase = soften(c));
}
export function paintEngine(ctx, cx, cy, clock) {
  ctx.fillStyle = '#0c1028';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const x0 = ENGINE.x - cx, y0 = ENGINE.y - cy;
  ctx.drawImage(engineCanvas(), x0, y0, ENGINE.w, ENGINE.h);
  const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x0 + x * P), Math.round(y0 + y * P), w * P, h * P); };
  ENGINES.forEach(([ex, ey, r], n) => { // the blades going round
    const x = ex / P, y = ey / P, turn = clock * 0.05 * (n % 2 ? -1 : 1);
    for (let k = 0; k < 8; k++) for (let d = 10; d < r / P * 0.66; d += 3) { const a = turn + k * Math.PI / 4 + d * 0.018; R(x + Math.cos(a) * d - 2, y + Math.sin(a) * d - 2, 5, 5, d > r / P * 0.48 ? '#dce4fc' : '#98a4cc'); }
    R(x - 8, y - 8, 16, 16, '#ff9c30'); R(x - 5, y - 5, 8, 8, '#fff0a0');
  });
  for (let k = 0; k < 40; k++) { const a = hash(k, 1) * 6.28 + clock * 0.01, r = 40 + (hash(1, k) * 90 + clock * 0.4) % 110; R(CORE[0] / P + Math.cos(a) * r, CORE[1] / P + Math.sin(a) * r * 0.9, 1, 3, '#e8ffff'); }
}

// ---- the people: a heap of cloud and nothing else ----
const clouds = new Map();
const TINTS = [['#ffffff', '#eaf4ff', '#c6dcf8', '#93b2e4'], ['#fff6f4', '#ffdcea', '#f2b2d6', '#bc80c0'], ['#f4f0ff', '#dcd0ff', '#b49cf0', '#7c68bc']];
export function cloudSprite(k) {
  const v = ((k % 12) + 12) % 12;
  let c = clouds.get(v);
  if (c) return c;
  const seed = v * 7 + 3, T = TINTS[v % 3], s = 0.55, gw = Math.ceil(40 * s), gh = Math.ceil(44 * s);
  const small = canvasOf(gw + 2, gh + 2), ctx = small.getContext('2d');
  const puffs = [];
  for (const [x, y, a, b] of [[-7, 12, 6, 5], [7, 11, 6, 6], [1, 6, 7, 6], [-2, 13, 10, 7], [9, 16, 5, 4], [-10, 17, 4, 4], [0, 21, 8, 6], [-6, 24, 5, 4], [6, 23, 5, 5], [1, 28, 5, 4], [-2, 33, 3.5, 3], [2, 37, 2.4, 2],
    [-14, 23, 2.6, 2.4], [15, 20, 3, 2.6], [-11, 8, 3.4, 3], [11, 6, 3, 2.8], [-3, 2.5, 4, 3], [6, 3.5, 3, 2.6], [-4, 18, 5, 4], [5, 11, 5, 4]]) {
    puffs.push([x + (hash(seed, puffs.length) - 0.5) * 3, y + (hash(puffs.length, seed) - 0.5) * 2, a, b]);
  }
  const at = (i, j) => { const x = (i + 0.5) / s - 20, y = (j + 0.5) / s; for (let n = puffs.length - 1; n >= 0; n--) { const [px, py, a, b] = puffs[n]; if (((x - px) / a) ** 2 + ((y - py) / b) ** 2 <= 1) return n; } return -1; };
  for (let j = -1; j <= gh; j++) for (let i = -1; i <= gw; i++) {
    const n = at(i, j);
    if (n < 0) { if (at(i + 1, j) >= 0 || at(i - 1, j) >= 0 || at(i, j + 1) >= 0 || at(i, j - 1) >= 0) { ctx.fillStyle = '#33508c'; ctx.fillRect(i + 1, j + 1, 1, 1); } continue; }
    const [px, py, a, b] = puffs[n], nx = ((i + 0.5) / s - 20 - px) / a, ny = ((j + 0.5) / s - py) / b, d = nx * nx + (ny + 0.3) ** 2;
    let t = d < 0.3 ? 0 : d < 0.85 ? 1 : 2;
    if (ny > 0.5 && d > 0.85) t = 3;
    ctx.fillStyle = T[t]; ctx.fillRect(i + 1, j + 1, 1, 1);
  }
  c = canvasOf((gw + 2) * P, (gh + 2) * P);
  const big = c.getContext('2d');
  big.imageSmoothingEnabled = false;
  big.drawImage(small, 0, 0, c.width, c.height);
  clouds.set(v, c);
  return c;
}
/** One of them, floating with its trailing end just off (x, y). */
export function cloudPerson(ctx, x, y, k, clock) {
  const img = cloudSprite(k), lift = P * (3 + Math.round(Math.sin(clock * 0.05 + k)));
  ctx.fillStyle = 'rgba(20,30,80,0.22)';
  ctx.fillRect(Math.round((x - 18) / P) * P, Math.round(y / P) * P - 2 * P, 36, 4 * P);
  ctx.drawImage(img, Math.round((x - img.width / 2) / P) * P, Math.round((y - img.height - lift) / P) * P);
}

/** The city small, for the corner: its streets and nothing else. */
let chart = null;
export function cityChart(k) {
  if (chart) return chart;
  chart = canvasOf(Math.round(MW * k), Math.round(MH * k));
  const ctx = chart.getContext('2d');
  for (let y = 0; y < chart.height; y++) for (let x = 0; x < chart.width; x++) {
    const X = (x + 0.5) / k, Y = (y + 0.5) / k;
    if (!onHull(X, Y)) continue;
    ctx.fillStyle = open(X, Y) ? '#f4f9ff' : hex(shade(WALLS[quarterAt(X, Y)][0], 0.4));
    ctx.fillRect(x, y, 1, 1);
  }
  return chart;
}
