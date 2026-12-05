// How Gambit looks (Gambit.draw, GambitArt.java): black and cream chess boards in a violet dark, buildings, pieces,
// the threatened squares, and the Map of Gambit (M, once someone has taken it). Only the building insides have colour.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as G from '../sim/gambit.js';
import { JavaRandom } from '../sim/rng.js';
import { Canvas, darken, lighten, kept } from './pixelcanvas.js';
import { piece, statue } from './chessart.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { apart } from './apart.js';

const { TILE, TX, TY, VOID, HOLE, JADE, CATHEDRAL_B, RUBY, ONYX, GREAT, BRIDGE, OPENING, FILES, GARDENS, MAZE, PONDS, DUNES, SHATTER } = G;
const ART = 40, HALF = TILE / 2;
const CREAM = [236, 224, 196], BLACK = [46, 42, 50], SLAB = [74, 62, 54];
const TONE = Array.from({ length: 16 }, () => [CREAM, BLACK]);
TONE[JADE] = [[224, 202, 162], [86, 62, 44]];
TONE[RUBY] = [[216, 206, 190], [66, 62, 70]];
TONE[DUNES] = [[238, 220, 174], [78, 66, 50]];
TONE[PONDS] = [[208, 212, 220], [50, 56, 70]];
TONE[MAZE] = [[230, 226, 200], [40, 44, 42]];
const cl = v => Math.max(0, Math.min(255, v));
const tone = (reg, light, d) => TONE[reg][light ? 0 : 1].map(v => cl(v + d));
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const lightSq = (x, y) => ((x + y) & 1) === 0;

// ---- the squares ----

function square(draw) {
  const image = document.createElement('canvas');
  image.width = image.height = ART;
  const t = image.getContext('2d');
  draw((c, x, y, w, h) => { t.fillStyle = css(c); t.fillRect(x, y, w, h); });
  return image;
}

/** A quarter of a plain square: the colour in 4 pixel blocks, marble veins, a bevel. */
function plainTile(reg, light, variant, carpet, court) {
  return kept(`gtile ${reg} ${light} ${variant} ${carpet} ${court}`, () => square(f => {
    const c = carpet ? (light ? [170, 40, 54] : [150, 32, 46]) : court ? (light ? [70, 66, 72] : [58, 54, 62]) : reg === BRIDGE ? (light ? [214, 204, 180] : [90, 84, 92]) : light ? CREAM : BLACK;
    const r = new JavaRandom(reg * 1000 + (light ? 7 : 3) * 100 + variant), shade = d => c.map(v => cl(v + d));
    for (let by = 0; by < ART; by += 4) for (let bx = 0; bx < ART; bx += 4) f(shade(r.nextInt(9) - 4), bx, by, 4, 4);
    if (!carpet && !court && reg !== BRIDGE) {
      let vx = r.nextInt(ART);
      const vein = light ? [cl(c[0] - 26), cl(c[1] - 26), cl(c[2] - 20)] : [cl(c[0] + 26), cl(c[1] + 22), cl(c[2] + 30)];
      for (let vy = 0; vy < ART; vy += 4) {
        f(vein, vx - vx % 4, vy, 4, 4);
        vx = Math.max(0, Math.min(ART - 4, vx + r.nextInt(3) * 4 - 4));
      }
    }
    if (court) {
      f([40, 34, 52], 0, 18, ART, 4);
      f([40, 34, 52], variant % 2 === 0 ? 18 : 6, 0, 4, 18);
      f([40, 34, 52], variant % 2 === 0 ? 6 : 26, 22, 4, 18);
    }
    if (carpet && light) f([230, 190, 90], 16, 16, 8, 8);
    if (reg !== GREAT || court) {
      f(shade(22), 0, 0, ART, 2); f(shade(22), 0, 0, 2, ART);
      f(shade(-26), 0, ART - 2, ART, 2); f(shade(-26), ART - 2, 0, 2, ART);
    }
  }));
}

/** Each area is laid in its own material (Gambit.styled). */
function styledTile(reg, x, y, light) {
  const h = G.hash(x, y), key = (light ? 0 : 8) + (reg === FILES ? (y % 6 === 0 ? 1 : 0) * 4 + h % 2 : reg === DUNES ? (y % 3) * 2 + h % 2 : h % 6);
  const across = ((x + y) & 2) === 0, v = key % 8;
  return kept(`gst ${reg} ${key} ${reg === JADE && across}`, () => square(f => {
    const r = new JavaRandom(reg * 977 + key * 31), L = light;
    const hi = tone(reg, L, L ? 16 : 22), lo = tone(reg, L, L ? -26 : -16), opp = tone(reg, !L, 0);
    for (let by = 0; by < ART; by += 4) for (let bx = 0; bx < ART; bx += 4) f(tone(reg, L, r.nextInt(7) - 3), bx, by, 4, 4);
    if (reg === JADE) { // parquet
      for (let p = 0; p < 5; p++) {
        const plank = tone(reg, L, p % 2 === 0 ? 6 : -10);
        if (across) f(plank, 0, p * 8, ART, 7); else f(plank, p * 8, 0, 7, ART);
        for (let q = 0; q < 2; q++) {
          const a = r.nextInt(ART - 8);
          if (across) f(lo, a, p * 8 + 3, 8, 1); else f(lo, p * 8 + 3, a, 1, 8);
        }
        const gap = tone(reg, L, L ? -60 : -30);
        if (across) f(gap, 0, p * 8 + 7, ART, 1); else f(gap, p * 8 + 7, 0, 1, ART);
      }
    } else if (reg === FILES) {
      f(lo, 18, 0, 4, ART);
      if (key & 4) f(tone(reg, L, L ? -50 : 40), 0, 0, ART, 3);
    } else if (reg === ONYX) { // diamond inlay, a gold stud
      for (let by = 0; by < ART; by += 4) {
        for (let bx = 0; bx < ART; bx += 4) {
          const d = Math.abs(bx - 18) + Math.abs(by - 18);
          if (d < 10) f(opp, bx, by, 4, 4); else if (d < 14) f(lo, bx, by, 4, 4);
        }
      }
      f([210, 170, 80], 0, 0, 4, 4);
    } else if (reg === RUBY) { // flagstones
      const a = 12 + r.nextInt(16), b = 12 + r.nextInt(16), mortar = tone(reg, L, L ? -70 : -24);
      if (v % 2 === 0) { f(mortar, a, 0, 2, ART); f(mortar, a, b, ART - a, 2); }
      else { f(mortar, 0, a, ART, 2); f(mortar, b, a, 2, ART - a); }
      f(hi, 2, 2, ART - 4, 1);
    } else if (reg === GARDENS) { // raked gravel
      for (let by = 0; by < ART; by += 12) f(lo, 0, by + 2, ART, 2);
      for (let q = 0; q < 10; q++) f(q % 2 === 0 ? hi : lo, r.nextInt(19) * 2, r.nextInt(19) * 2, 2, 2);
      if (v === 0) for (let by = 12; by < 28; by += 4) for (let bx = 12; bx < 28; bx += 4) if (Math.hypot(bx - 18, by - 18) < 8) f(opp, bx, by, 4, 4);
    } else if (reg === MAZE) { // mown lawn
      for (let s = 0; s < ART; s += 8) {
        if (L) f(tone(reg, L, -8), s, 0, 4, ART); else f(tone(reg, L, -8), 0, s, ART, 4);
      }
      for (let q = 0; q < 4; q++) f(lo, r.nextInt(9) * 4, r.nextInt(9) * 4, 2, 4);
    } else if (reg === PONDS) { // wet slate
      if (v < 2) { f(hi, 10 + v * 8, 14, 10, 3); f(hi, 14 + v * 8, 17, 4, 2); }
    } else if (reg === DUNES) {
      for (let by = 0; by < ART; by += 4) for (let bx = 0; bx < ART; bx += 4) if ((by / 4 + Math.trunc(key / 2) * 3 + Math.trunc(bx / 16)) % 5 === 0) f(lo, bx, by, 4, 4);
      if (v === 1) f([240, 200, 90], 20, 24, 2, 2);
    } else { // the endgame: cracked and chipped
      const crack = L ? [120, 110, 100] : [16, 12, 20];
      if (v < 4) {
        for (let cx = r.nextInt(ART), cy = 0; cy < ART; cy += 4) {
          f(crack, cx - cx % 4, cy, 4, 4);
          cx = Math.max(0, Math.min(ART - 4, cx + (r.nextInt(3) - 1) * 4));
        }
      }
      if (v === 1) {
        for (let cx = 0, cy = r.nextInt(ART); cx < ART; cx += 4) {
          f(crack, cx, cy - cy % 4, 4, 4);
          cy = Math.max(0, Math.min(ART - 4, cy + (r.nextInt(3) - 1) * 4));
        }
      }
      if (v === 2) { f([20, 16, 24], 0, 0, 8 + r.nextInt(8), 8); f([20, 16, 24], 0, 8, 4, 4); }
      if (v === 3 || v === 5) for (let q = 0; q < 4; q++) f(L ? [180, 170, 150] : [90, 84, 96], r.nextInt(9) * 4, r.nextInt(9) * 4, 4, 4);
    }
    f(hi, 0, 0, ART, 2); f(hi, 0, 0, 2, ART);
    const edge = tone(reg, L, L ? -36 : -22);
    f(edge, 0, ART - 2, ART, 2); f(edge, ART - 2, 0, 2, ART);
  }));
}

// ---- the buildings ----

function windowAt(c, x, y, w, h, glass, frame, arch) {
  c.rect(x - 1, y - 1, w + 2, h + 2, frame);
  c.rect(x, y, w, h, glass);
  c.hline(x, x + w - 1, y + Math.trunc(h / 2), frame);
  if (w > 2) c.vline(x + Math.trunc(w / 2), y, y + h - 1, frame);
  if (arch) { c.set(x - 1, y - 1, null); c.set(x + w, y - 1, null); c.hline(x, x + w - 1, y - 2, frame); }
  c.set(x, y, lighten(glass, 40));
}
function bricks(c, x, y, w, h, base, mortar) {
  c.rect(x, y, w, h, base);
  for (let j = y; j < y + h; j++) {
    if ((j - y) % 3 === 2) { c.hline(x, x + w - 1, j, mortar); continue; }
    for (let i = x + (Math.trunc((j - y) / 3) % 2 === 0 ? 0 : 3); i < x + w; i += 6) c.set(i, j, mortar);
  }
}
function mitre(c, cx, top, h, w, col, slit) {
  for (let j = 0; j < h; j++) {
    const hw = Math.round(w / 2 * Math.sin(Math.min(1, (j + 1) / h * 1.6) * Math.PI / 2));
    c.hline(cx - hw, cx + hw, top + j, j % 4 === 0 ? lighten(col, 10) : col);
  }
  c.line(cx - Math.trunc(w / 2) + 1, top + Math.trunc(h * 2 / 3), cx + 1, top + Math.trunc(h / 3), slit);
  c.set(cx, top - 1, lighten(col, 30));
  c.set(cx, top - 2, [240, 200, 90]);
}
const crenels = (c, x, y, w, col) => { for (let i = x; i < x + w; i += 4) c.rect(i, y, 2, 2, col); };

const PAINTERS = [
  c => { // the stables
    const wood = [140, 92, 54], woodD = [104, 64, 38], roof = [70, 140, 100], roofD = [46, 100, 70], hay = [226, 196, 110];
    c.rect(4, 18, 48, 22, wood);
    for (let i = 4; i < 52; i += 3) c.vline(i, 18, 39, woodD);
    for (let j = 0; j < 14; j++) c.hline(26 - j * 2, 29 + j * 2, 4 + j, j % 3 === 0 ? roofD : roof);
    c.hline(0, 55, 18, roofD);
    c.rect(20, 24, 16, 16, [70, 40, 24]);
    c.rect(20, 24, 7, 16, woodD); c.rect(29, 24, 7, 16, woodD);
    c.line(20, 24, 26, 39, wood); c.line(29, 24, 35, 39, wood);
    c.rect(27, 26, 2, 14, [30, 18, 10]);
    c.rect(22, 9, 12, 9, [230, 220, 196]); c.rect(23, 10, 10, 7, [250, 244, 226]);
    c.rect(26, 11, 3, 5, roofD); c.rect(25, 12, 2, 2, roofD); c.rect(28, 11, 3, 2, roofD); c.set(29, 12, [255, 60, 60]);
    for (const x of [6, 40]) { c.rect(x, 33, 10, 7, hay); c.hline(x, x + 9, 35, darken(hay, 0.8)); c.hline(x, x + 9, 38, darken(hay, 0.8)); }
    windowAt(c, 9, 22, 6, 5, [120, 180, 160], woodD, false);
    windowAt(c, 41, 22, 6, 5, [120, 180, 160], woodD, false);
  },
  (c, lit, frame) => { // the cathedral
    const st = [222, 220, 214], stD = [176, 172, 170], stL = [244, 242, 236], slit = [140, 40, 60];
    bricks(c, 12, 36, 46, 46, st, stD);
    bricks(c, 4, 30, 12, 52, st, stD); bricks(c, 54, 30, 12, 52, st, stD);
    bricks(c, 27, 20, 16, 20, st, stD);
    mitre(c, 10, 12, 18, 12, stL, slit); mitre(c, 60, 12, 18, 12, stL, slit); mitre(c, 35, 0, 22, 16, stL, slit);
    const glass = [[220, 60, 80], [80, 120, 230], [240, 200, 70], [90, 190, 120]];
    for (let j = -6; j <= 6; j++) {
      for (let i = -6; i <= 6; i++) {
        const d = Math.hypot(i, j);
        if (d > 6.4) continue;
        const seg = Math.trunc((Math.atan2(j, i) + Math.PI) / (Math.PI / 4)) % 4;
        c.set(35 + i, 46 + j, d > 5.4 ? stD : d < 1.5 ? [255, 250, 220] : (Math.trunc(frame / 20) + seg) % 7 === 0 ? lighten(glass[seg], 40) : glass[seg]);
      }
    }
    for (let k = 0; k < 2; k++) { windowAt(c, 8, 40 + k * 16, 4, 10, glass[k * 2], stD, true); windowAt(c, 58, 40 + k * 16, 4, 10, glass[k * 2 + 1], stD, true); }
    c.rect(29, 62, 12, 20, stD); c.rect(30, 64, 10, 18, [130, 30, 40]); c.hline(31, 38, 63, [130, 30, 40]); c.vline(35, 64, 81, [90, 20, 30]);
    c.set(33, 72, [240, 200, 90]); c.set(37, 72, [240, 200, 90]);
    c.rect(26, 82, 18, 2, stD);
  },
  (c, open, frame) => { // the castle
    const st = [170, 60, 64], stD = [120, 36, 44], stL = [206, 96, 96], dark = [40, 16, 20], flag = [240, 226, 200], lamp = [255, 200, 90], iron = [90, 80, 70];
    bricks(c, 10, 26, 64, 36, st, stD); crenels(c, 10, 24, 64, st);
    bricks(c, 28, 10, 28, 22, st, stD); crenels(c, 28, 8, 28, st);
    for (const x of [0, 66]) {
      bricks(c, x, 14, 18, 48, st, stD);
      c.rect(x - 2, 10, 22, 5, stL); crenels(c, x - 2, 7, 22, stL);
      windowAt(c, x + 7, 24, 4, 6, lamp, dark, true); windowAt(c, x + 7, 40, 4, 6, lamp, dark, true);
    }
    for (const x of [30, 50]) { c.rect(x, 14, 5, 12, flag); c.set(x + 2, 18, stD); c.rect(x + 1, 20, 3, 3, stD); c.set(x + 1 + (Math.trunc(frame / 15) % 2), 26, flag); }
    c.rect(34, 40, 16, 22, dark);
    c.hline(34, 49, 39, stL); c.hline(35, 48, 38, stL);
    if (!open) for (let i = 35; i < 50; i += 3) c.vline(i, 40, 61, iron);
    else { for (let i = 35; i < 50; i += 3) c.vline(i, 40, 43, iron); c.rect(35, 46, 14, 16, [255, 190, 100]); c.rect(37, 50, 10, 12, [255, 220, 150]); }
    windowAt(c, 40, 16, 4, 6, lamp, dark, true);
  },
  (c, lit, frame) => { // a beacon tower
    const st = [170, 60, 64], stD = [120, 36, 44], stL = [206, 96, 96];
    bricks(c, 3, 14, 10, 26, st, stD);
    c.rect(1, 10, 14, 5, stL); crenels(c, 1, 8, 14, stL);
    c.rect(6, 30, 4, 10, [40, 16, 20]);
    if (lit) {
      const f = frame % 4, fire = [[255, 230, 120], [255, 170, 60], [240, 90, 40]];
      for (let j = 0; j < 8; j++) {
        const hw = Math.max(0, 3 - Math.trunc(Math.abs(j - 4 + (f % 2)) / 2));
        c.hline(8 - hw, 8 + hw - (j + f) % 2, j, fire[Math.min(2, Math.trunc(j / 3))]);
      }
      c.set(8, 0, [255, 250, 220]);
    } else { c.rect(5, 6, 6, 2, [60, 50, 50]); c.set(7, 5, [90, 80, 80]); }
  },
  (c, lit, frame) => { // the Ivory Mansion
    const wall = [240, 236, 226], wallD = [206, 198, 184], gold = [232, 190, 80], goldD = [170, 130, 50], roof = [214, 206, 230], roofD = [170, 160, 196];
    for (let j = 0; j < 12; j++) c.hline(8 - Math.trunc(j / 2), 75 + Math.trunc(j / 2), 10 + j, j % 3 === 0 ? roofD : roof);
    c.hline(8, 75, 10, gold);
    c.rect(36, 2, 12, 6, gold);
    for (let k = 0; k < 4; k++) c.set(37 + k * 3, 1, gold);
    c.set(38, 4, [80, 140, 230]); c.set(42, 4, [220, 60, 80]); c.set(45, 4, [80, 140, 230]);
    for (let k = 0; k < 4; k++) windowAt(c, 14 + k * 16, 13, 4, 5, [170, 210, 240], goldD, true);
    c.rect(4, 22, 76, 34, wall); c.hline(4, 79, 22, gold); c.hline(4, 79, 55, wallD);
    for (let k = 0; k < 6; k++) { const x = 8 + k * 14; c.rect(x, 24, 3, 30, wallD); c.vline(x, 24, 53, [255, 255, 250]); c.rect(x - 1, 23, 5, 1, gold); c.rect(x - 1, 54, 5, 1, gold); }
    for (let k = 0; k < 5; k++) {
      if (k === 2) continue;
      const x = 14 + k * 14;
      windowAt(c, x, 28, 4, 8, (Math.trunc(frame / 30) + k) % 9 === 0 ? [255, 240, 180] : [255, 220, 140], goldD, true);
      windowAt(c, x, 42, 4, 7, [255, 220, 140], goldD, false);
    }
    for (let j = 0; j < 4; j++) c.hline(34 - j * 2, 49 + j * 2, 30 + j, gold);
    c.rect(36, 36, 12, 20, goldD); c.rect(37, 37, 10, 19, [250, 246, 236]); c.vline(42, 37, 55, gold);
    c.set(40, 46, gold); c.set(44, 46, gold);
    c.rect(32, 56, 20, 2, wallD);
    for (const x of [6, 60]) { c.rect(x, 50, 18, 6, [70, 130, 80]); c.hline(x, x + 17, 50, [110, 170, 110]); }
  },
  (c, lit, frame) => { // the Black Mansion
    const wall = [52, 44, 66], wallD = [32, 26, 44], wallL = [80, 70, 100], roof = [30, 24, 40], trim = [150, 120, 190], glowA = [190, 90, 255], glowB = [255, 70, 90];
    c.rect(16, 30, 68, 44, wall); c.rect(0, 38, 20, 36, wall); c.rect(80, 38, 20, 36, wall);
    for (let j = 0; j < 22; j++) c.hline(50 - j * 2, 50 + j * 2, 8 + j, j % 4 === 0 ? wallD : roof);
    for (const x of [10, 90]) { for (let j = 0; j < 12; j++) c.hline(x - j, x + j, 26 + j, j % 4 === 0 ? wallD : roof); c.vline(x, 18, 25, trim); c.set(x, 17, glowB); }
    c.rect(49, 0, 3, 9, trim); c.rect(47, 2, 7, 2, trim);
    c.hline(16, 83, 30, trim); c.hline(0, 99, 73, wallD);
    for (let x = 16; x < 84; x += 12) c.vline(x, 31, 72, wallL);
    for (let k = 0; k < 5; k++) {
      for (let row = 0; row < 2; row++) {
        if (k === 2 && row === 1) continue;
        windowAt(c, 21 + k * 12, 36 + row * 14, 4, 8, (Math.trunc(frame / 10) + k * 3 + row) % 11 === 0 ? glowB : glowA, wallD, true);
      }
    }
    for (const x of [6, 88]) { windowAt(c, x, 46, 5, 8, glowA, wallD, true); windowAt(c, x, 60, 5, 7, glowA, wallD, true); }
    c.rect(43, 52, 14, 22, wallD); c.rect(44, 54, 12, 20, [120, 20, 36]); c.vline(50, 54, 73, [80, 10, 24]);
    c.rect(46, 48, 8, 3, trim); c.set(46, 47, trim); c.set(50, 47, trim); c.set(53, 47, trim);
    c.set(47, 63, [240, 200, 90]); c.set(53, 63, [240, 200, 90]);
    for (const x of [18, 80]) { c.rect(x, 26, 3, 4, wallL); c.rect(x - 1, 24, 5, 2, wallL); c.set(x, 25, glowB); c.set(x + 2, 25, glowB); }
  },
  c => { // the King's tent
    const a = [240, 232, 210], b = [214, 180, 90];
    for (let j = 0; j < 18; j++) for (let i = -(2 + j); i <= 2 + j; i++) c.set(20 + i, 6 + j, Math.trunc((i + 40) / 4) % 2 === 0 ? a : b);
    c.rect(2, 24, 37, 6, a);
    for (let i = 2; i < 39; i += 4) c.rect(i, 24, 2, 6, b);
    c.rect(16, 18, 9, 12, [60, 40, 30]); c.line(16, 18, 20, 12, a); c.line(24, 18, 20, 12, a);
    c.vline(20, 0, 6, [120, 90, 50]); c.rect(21, 0, 5, 3, [90, 140, 230]);
  },
  (c, lit, frame) => { // a lamp
    const st = [200, 196, 190], stD = [150, 146, 140];
    c.rect(2, 17, 4, 3, stD); c.rect(3, 8, 2, 9, st); c.rect(2, 7, 4, 1, stD);
    c.rect(2, 2, 4, 5, Math.trunc(frame / 8) % 2 === 0 ? [255, 230, 140] : [255, 210, 110]);
    c.rect(1, 1, 6, 1, stD); c.set(4, 0, stD);
  },
];

const building = (kind, lit, frame) => kept(`gbld ${kind} ${lit} ${frame}`, () => {
  const c = new Canvas(...G.SIZE[kind]);
  PAINTERS[kind](c, lit, frame);
  return c.done(true, 3);
});

const mapTable = taken => kept(`gtable ${taken}`, () => {
  const c = new Canvas(24, 16), wood = [60, 48, 44], paper = [240, 226, 190];
  c.rect(2, 8, 2, 8, wood); c.rect(20, 8, 2, 8, wood); c.rect(0, 5, 24, 4, [96, 78, 66]); c.hline(0, 23, 8, wood);
  if (!taken) {
    c.rect(3, 2, 18, 5, paper);
    for (let y = 3; y < 7; y++) for (let x = 4; x < 20; x++) if ((Math.trunc(x / 2) + y) % 2 === 0) c.set(x, y, [200, 186, 150]);
    c.set(8, 4, [220, 60, 70]); c.set(15, 3, [232, 190, 80]); c.line(8, 4, 15, 3, [46, 42, 50]);
  }
  return c.done(true, 3);
});

const buriedCrown = () => kept('gcrown', () => {
  const c = new Canvas(34, 20), gold = [232, 190, 80], goldD = [180, 140, 50];
  c.rect(3, 8, 28, 10, gold);
  for (let q = 0; q < 5; q++) { c.rect(3 + q * 6, 2, 4, 6, gold); c.set(4 + q * 6, 1, gold); }
  c.hline(3, 30, 12, goldD);
  for (const [x, col] of [[8, [220, 60, 80]], [16, [80, 140, 230]], [24, [220, 60, 80]]]) c.rect(x, 10, 3, 3, col);
  for (let x = 0; x < 34; x++) for (let y = 15 + Math.trunc(Math.sin(x * 0.4) * 2); y < 20; y++) c.set(x, y, [226, 206, 156]);
  return c.done(true, 3);
});

const hedge = (below, light, variant, gilt) => kept(`ghedge ${below} ${light} ${variant} ${gilt}`, () => {
  const c = new Canvas(14, 20), r = new JavaRandom(variant);
  const a = light ? [224, 214, 188] : [50, 48, 56], b = light ? [246, 238, 216] : [80, 76, 88], d = light ? [182, 170, 144] : [30, 28, 34];
  c.rect(0, 0, 14, 20, a); c.rect(0, 0, 14, 4, b);
  for (let q = 0; q < 22; q++) { const x = r.nextInt(14), y = 4 + r.nextInt(16); c.set(x, y, q % 3 === 0 ? b : d); }
  if (!below) c.rect(0, 16, 14, 4, d);
  if (gilt) { c.set(5, 7, [232, 190, 80]); c.set(9, 11, [232, 190, 80]); }
  return c.done(false, TILE / 14);
});

const chest = () => kept('gchest', () => {
  const c = new Canvas(18, 14), wood = [120, 80, 46], woodD = [84, 54, 30], gold = [232, 190, 80];
  c.rect(1, 5, 16, 8, wood); c.rect(2, 2, 14, 3, woodD); c.hline(1, 16, 5, gold); c.vline(4, 2, 12, gold); c.vline(13, 2, 12, gold);
  c.rect(8, 5, 2, 3, gold);
  return c.done(true, 3);
});

// ---- the rooms inside (GambitArt.room), 600 by 400 ----

function paintRoom(g, kind, clock) {
  const W = 600, H = 400;
  const f = (c, x, y, w, h) => { g.color(...c); g.fill(x, y, w, h); };
  const [fa, fb, wall, wallD, trim] = kind === G.CATHEDRAL ? [[232, 230, 224], [60, 56, 70], [210, 206, 198], [160, 154, 150], [230, 190, 90]]
    : kind === G.CASTLE_B ? [[150, 120, 110], [96, 70, 66], [150, 56, 60], [100, 34, 40], [230, 190, 90]]
      : kind === G.IVORY_B ? [[246, 242, 232], [200, 190, 214], [238, 230, 214], [200, 186, 160], [232, 190, 80]]
        : [[70, 60, 90], [24, 18, 34], [46, 38, 60], [26, 20, 36], [150, 120, 190]];
  for (let y = 100; y < H; y += 40) {
    for (let x = 0; x < W; x += 40) {
      const c = (x / 40 + (y - 100) / 40) % 2 === 0 ? fa : fb;
      f(c, x, y, 40, 40);
      const hi = c.map(v => cl(v + 14));
      f(hi, x, y, 40, 2); f(hi, x, y, 2, 40);
    }
  }
  f(wall, 0, 0, W, 100);
  for (let y = 0; y < 100; y += 12) {
    f(wallD, 0, y + 10, W, 2);
    for (let x = (y / 12 % 2) * 20; x < W; x += 40) f(wallD, x, y, 2, 10);
  }
  f(trim, 0, 96, W, 4);
  f(wallD, 0, 100, 24, H - 100); f(wallD, W - 24, 100, 24, H - 100);
  const side = wall.map(v => cl(v - 10));
  f(side, 4, 100, 16, H - 100); f(side, W - 20, 100, 16, H - 100);
  f([10, 6, 16], W / 2 - 40, H - 8, 80, 8);
  f(trim, W / 2 - 44, H - 10, 4, 10); f(trim, W / 2 + 40, H - 10, 4, 10);
  if (kind === G.CATHEDRAL) {
    const glass = [[220, 60, 80], [80, 120, 230], [240, 200, 70], [90, 190, 120]], frame = [160, 154, 150];
    for (let k = 0; k < 5; k++) {
      const x = 60 + k * 110;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) f(glass[(i + j + k) % 4], x + i * 8, 12 + j * 9, 8, 9);
      f(frame, x - 2, 10, 36, 2); f(frame, x - 2, 10, 2, 76); f(frame, x + 32, 10, 2, 76);
      f([...glass[k % 4], 34], x - 6, 110, 44, 60);
    }
    f([150, 30, 44], W / 2 - 40, 100, 80, H - 100);
    f([220, 180, 90], W / 2 - 40, 100, 4, H - 100); f([220, 180, 90], W / 2 + 36, 100, 4, H - 100);
    for (let row = 0; row < 4; row++) {
      for (const x of [60, W / 2 + 60]) {
        const y = 200 + row * 46;
        f([90, 56, 34], x, y, 180, 22); f([130, 84, 50], x, y, 180, 6); f([60, 36, 22], x, y + 20, 180, 2);
      }
    }
    f([240, 238, 230], W / 2 - 70, 112, 140, 36); f([230, 190, 90], W / 2 - 70, 112, 140, 4);
    for (let k = 0; k < 6; k++) {
      const x = W / 2 - 60 + k * 24;
      f([250, 246, 230], x, 100, 4, 12);
      f((Math.trunc(clock / 6) + k) % 3 === 0 ? [255, 240, 150] : [255, 180, 70], x, 94, 4, 6);
    }
  } else if (kind === G.CASTLE_B) {
    const cloth = [240, 226, 200], red = [150, 40, 50];
    for (let k = 0; k < 4; k++) { const x = 50 + k * 150; f(cloth, x, 8, 28, 70); f(red, x + 6, 20, 16, 30); f(red, x + 4, 18, 20, 4); f(cloth, x + 10, 26, 8, 8); }
    f([70, 40, 40], W / 2 - 50, 30, 100, 70); f([20, 10, 10], W / 2 - 36, 46, 72, 54);
    for (let k = 0; k < 6; k++) {
      const rise = (k * 7 + Math.trunc(clock / 3)) % 10;
      f(k % 2 === Math.trunc(clock / 5) % 2 ? [255, 200, 80] : [240, 100, 40], W / 2 - 28 + k * 10, 70 + rise, 8, 30 - rise);
    }
    f([110, 70, 44], 140, 220, 320, 40); f([150, 100, 60], 140, 220, 320, 8);
    for (let k = 0; k < 5; k++) { f([220, 220, 230], 160 + k * 64, 228, 14, 6); f([200, 160, 90], 170 + k * 64, 214, 6, 8); }
  } else if (kind === G.IVORY_B) {
    const gold = [232, 190, 80];
    for (let k = 0; k < 4; k++) {
      const x = 70 + k * 130;
      f(gold, x - 3, 8, 46, 84); f([190, 220, 250], x, 11, 40, 78); f(gold, x + 19, 11, 2, 78); f(gold, x, 48, 40, 2);
      f([255, 255, 255, 40], x - 10, 110, 60, 90);
    }
    f(gold, W / 2 - 2, 0, 4, 30); f(gold, W / 2 - 40, 30, 80, 6);
    for (let k = 0; k < 7; k++) { f([255, 240, 180, 200], W / 2 - 36 + k * 12, 22, 4, 8); f([255, 250, 220, 30], W / 2 - 60, 36, 120, 30); }
    f([30, 26, 34], 80, 160, 120, 60); f([60, 54, 70], 80, 160, 120, 8); f([250, 250, 250], 84, 214, 112, 6);
    for (let k = 0; k < 14; k++) f([0, 0, 0], 88 + k * 8, 214, 2, 4);
    f([170, 120, 200], W / 2 - 80, 150, 160, 50); f([200, 160, 230], W / 2 - 80, 150, 160, 10);
    f([200, 160, 230], W / 2 - 90, 160, 14, 40); f([200, 160, 230], W / 2 + 76, 160, 14, 40);
    f([120, 180, 110], 440, 170, 30, 40); f([170, 110, 70], 444, 206, 22, 16);
  } else {
    for (let k = 0; k < 6; k++) {
      const x = 40 + k * 104, flick = (Math.trunc(clock / 4) + k) % 3;
      f([90, 76, 112], x, 40, 8, 50);
      f(flick === 0 ? [220, 140, 255] : [170, 80, 240], x - 4, 22 + flick, 16, 18 - flick);
      f([255, 220, 255], x, 30, 8, 6);
    }
    f([60, 20, 40], W / 2 - 160, 100, 320, 60); f([150, 120, 190], W / 2 - 160, 100, 320, 4);
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 70 - 34;
      f([30, 22, 40], x, 30, 68, 110); f([120, 20, 40], x + 8, 42, 52, 80); f([150, 120, 190], x, 30, 68, 6); f([150, 120, 190], x + 30, 18, 8, 14);
    }
    const bx = W / 2 - 120, by = 190;
    f([92, 58, 34], bx - 8, by - 8, 256, 136);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) f((i + j) % 2 === 0 ? [240, 208, 120] : [92, 44, 120], bx + i * 30, by + j * 30, 30, 30);
  }
}

/** Draws something laid out in a room's 600 by 400 at its place on the planet. */
function inRoom(g, kind, camX, camY, draw) {
  const [ox, oy] = G.roomOrigin(kind);
  g.ctx.save();
  g.ctx.translate(ox - camX, oy - camY);
  g.ctx.scale(G.ROOM_SCALE, G.ROOM_SCALE);
  draw();
  g.ctx.restore();
}

// ---- the things that stand up ----

/** Everything near (x, y), each { x, foot, sort, image, ghost? }; foot is where its bottom edge goes. */
function sprites(ws, x, y, halfW, halfH, clock) {
  const list = [], bob = Math.trunc(Math.sin(clock * 0.08) * 2);
  const add = (image, sx, foot, sort, extra) => {
    if (Math.abs(sx - x) < halfW + image.width / 2 && foot > y - halfH && foot - image.height < y + halfH) list.push({ image, x: sx, foot, sort, id: `${Math.round(sx)},${Math.round(sort)}`, ...extra });
  };
  const big = (kind, lit, frame, [bx, by], dy, sort) => {
    const w = G.SIZE[kind][0] * 3, h = G.SIZE[kind][1] * 3;
    if (Math.abs(bx - x) < halfW + w / 2 && by + dy > y - halfH && by + dy - h < y + halfH) list.push({ image: building(kind, lit, frame), x: bx, foot: by + dy, sort, ghost: true, id: `building ${kind}` });
  };
  const frames = (step, n) => Math.trunc(clock / step) % n * step;
  big(G.STABLES, false, 0, G.STABLE, 8, G.STABLE[1]);
  big(G.CATHEDRAL, false, frames(20, 7), G.CATH, 6, G.CATH[1]);
  big(G.CASTLE_B, ws.beacons === 15 || ws.rooksFree, frames(15, 2), G.CASTLE, 6, G.CASTLE[1]);
  big(G.IVORY_B, false, frames(30, 9), G.IVORY, 6, G.IVORY[1]);
  big(G.BLACK_B, false, frames(10, 11), G.BLACK, 4, G.BLACK[1]);
  big(G.PAVILION, false, 0, G.TENT, 4, G.TENT[1] - 6);
  add(mapTable(ws.mapTaken), G.TABLE[0], G.TABLE[1] + 6, G.TABLE[1]);
  G.BEACON_T.forEach(([tx, ty], k) => add(building(G.BEACON, !!(ws.beacons & (1 << k)) || ws.rooksFree, Math.trunc(clock / 6) % 4), tx * TILE + HALF, ty * TILE + 134, ty * TILE + 126));
  for (const [lx, ly] of G.geo().lamps) add(building(G.LAMP, false, frames(8, 2)), lx, ly, ly);
  G.TOPIARY_T.forEach(([tx, ty], i) => add(statue(i < 5 ? 2 : [2, 4, 1, 3, 5][i % 5], i % 2 === 0 ? [228, 216, 190] : [56, 52, 62], [232, 190, 80], 78), tx * TILE + HALF, ty * TILE + 140, ty * TILE + 130));
  for (const [type, tx, ty] of G.RUINS) add(statue(type, [120, 116, 128], [90, 80, 100], 110), tx * TILE + HALF, ty * TILE + 146, ty * TILE + 130);
  G.SENTRY.forEach(([tx, ty], k) => {
    const glow = G.sentryFiring(ws.t, k) ? [255, 255, 255] : G.sentryWarning(ws.t, k) ? [255, 80, 80] : [150, 140, 160];
    add(statue(3, [150, 146, 156], glow, 60), tx * TILE + HALF, ty * TILE + 134, ty * TILE + 126);
  });
  for (const [sx, sy, type] of G.geo().statues) add(statue(type, [64, 54, 84], [120, 40, 60], 100), sx, sy + 12, sy);
  // the White King, and his army as it comes home, lined up on the Opening
  add(piece(6, true, 60), G.KING[0], G.KING[1] + 8 + bob, G.KING[1]);
  const back = [4, 2, 3, 5, 0, 3, 2, 4], order = [6, 4, 2, 0, 1, 3, 5, 7], home = ws.pawns.filter(Boolean).length;
  const have = [ws.rooksFree, ws.knightsFree, ws.bishopsFree, false, false, ws.bishopsFree, ws.knightsFree, ws.rooksFree];
  for (let i = 0; i < 8; i++) {
    const ax = (56 + i) * TILE + HALF, y1 = 80 * TILE + 130, y2 = 79 * TILE + 130;
    if (have[i]) add(piece(back[i], true, 44), ax, y1, y1);
    if (home > order[i]) add(piece(1, true, 36), ax, y2 + Math.trunc(Math.sin(clock * 0.1 + i) * 1.5), y2, { id: `home pawn ${i}` });
  }
  G.PAWN_T.forEach(([tx, ty], k) => {
    if (!ws.pawns[k]) add(piece(1, true, 36), tx * TILE + HALF + Math.sin(clock * 0.05 + k) * 3, ty * TILE + 134, ty * TILE + 134, { id: `lost pawn ${k}` });
  });
  const kinds = G.rogueKinds();
  ws.rogues.forEach((r, i) => {
    if (r.dead > 0) return;
    let rx = r.x * TILE + HALF, ry = r.y * TILE + 134, hop = 0;
    if (r.anim > 0) {
      const k = 1 - r.anim / 14;
      rx = r.fx + (rx - r.fx) * k;
      ry = r.fy + 14 + (ry - r.fy - 14) * k;
      hop = Math.sin(k * Math.PI) * (r.strike ? 40 : 22);
    }
    const soon = r.t < 40 && r.anim === 0, type = kinds[i][0];
    add(soon && Math.trunc(clock / 4) % 2 === 0 ? statue(type, [255, 120, 120], [255, 220, 220], 50) : piece(type, false, 50), rx, ry - hop + (soon ? Math.sin(clock * 0.6) * 2 : 0), ry, { id: `rogue ${i}` });
  });
  if (ws.queenHired && ws.queen.room === null) add(piece(5, true, 52), ws.queen.x, ws.queen.y + 14 + Math.sin(clock * 0.12) * 2, ws.queen.y + 4, { id: 'queen' });
  const x0 = Math.floor((x - halfW) / TILE), x1 = Math.floor((x + halfW) / TILE);
  const y0 = Math.floor((y - halfH) / TILE), y1 = Math.floor((y + halfH) / TILE) + 1;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (G.terrainAt(tx, ty) !== 1) continue;
      const image = hedge(G.terrainAt(tx, ty + 1) === 1, lightSq(tx, ty), G.hash(tx, ty) % 3, G.hash(tx, ty) % 11 === 0);
      add(image, tx * TILE + HALF, ty * TILE + TILE, ty * TILE + TILE - 10);
    }
  }
  if (!ws.mazeChest) add(chest(), G.MAZE_CHEST[0], G.MAZE_CHEST[1] + 10, G.MAZE_CHEST[1]);
  for (const [tx, ty] of G.CROWNS) add(buriedCrown(), tx * TILE + HALF, ty * TILE + TILE, ty * TILE + TILE - 10);
  return list.sort((a, b) => a.sort - b.sort);
}

const place = (g, s, camX, camY) => g.image(s.image, Math.round(s.x - camX - s.image.width / 2), Math.round(s.foot - camY - s.image.height));

// ---- the sparks, from the bursts the world remembers ----

let lastBurst = 0, bits = [], seenClock = -1, mapOpen = false, mapHere = null;

function sparks(g, ws, camX, camY, clock) {
  if (ws.burstId < lastBurst) lastBurst = 0;
  for (const b of ws.bursts) {
    if (b.id <= lastBurst) continue;
    lastBurst = b.id;
    for (let k = 0; k < b.n; k++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
      bits.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, life: 30 + Math.random() * 30, c: b.rgb });
    }
  }
  if (clock !== seenClock) {
    for (const s of bits) { s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life--; }
    bits = bits.filter(s => s.life > 0);
    seenClock = clock;
  }
  for (const s of bits) { g.color(...s.c, Math.min(255, s.life * 8)); g.fill(Math.round(s.x - camX), Math.round(s.y - camY), 3, 3); }
}

// ---- the world ----

function paintSky(g, camX, camY, clock) {
  g.color(14, 10, 24); g.fill(0, 0, VIEW_W, VIEW_H);
  for (let gy = Math.trunc(camY * 0.3 / 60) - 1; gy <= Math.trunc((camY * 0.3 + VIEW_H) / 60) + 1; gy++) {
    for (let gx = Math.trunc(camX * 0.3 / 60) - 1; gx <= Math.trunc((camX * 0.3 + VIEW_W) / 60) + 1; gx++) {
      const h = G.hash(gx, gy);
      if (h % 3 !== 0) continue;
      const tw = Math.trunc(h / 7) % 40;
      g.color(110 + tw, 100 + tw, 150 + tw, 90 + Math.trunc(60 * Math.sin(clock * 0.02 + h)));
      g.fill(Math.trunc(gx * 60 + h % 50 - camX * 0.3), Math.trunc(gy * 60 + Math.trunc(h / 50) % 50 - camY * 0.3), h % 5 === 0 ? 3 : 2, h % 5 === 0 ? 3 : 2);
    }
  }
  g.ctx.save();
  g.ctx.globalAlpha *= 0.28;
  for (let k = 0; k < 9; k++) { // far-off giant pieces, drifting
    const x = ((k * 1931) % 3600 + 200 - camX * 0.5) % 3600, y = ((k * 1213) % 2200 + 200 - camY * 0.5) % 2200;
    const px = x < -200 ? x + 3600 : x, py = (y < -200 ? y + 2200 : y) + Math.sin(clock * 0.004 + k) * 20;
    if (px < VIEW_W + 40 && py < VIEW_H + 40) g.image(statue(1 + k % 6, [90, 70, 140], [140, 110, 190], 150), Math.round(px), Math.round(py));
  }
  g.ctx.restore();
}

function paintBoards(g, ws, camX, camY, clock) {
  const x0 = Math.floor(camX / TILE) - 1, y0 = Math.floor(camY / TILE) - 1, x1 = Math.floor((camX + VIEW_W) / TILE) + 1, y1 = Math.floor((camY + VIEW_H) / TILE) + 1;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const reg = G.regionAt(x, y), sx = Math.round(x * TILE - camX), sy = Math.round(y * TILE - camY);
      if (reg === VOID || reg === HOLE) {
        const above = G.regionAt(x, y - 1);
        if (above === VOID || above === HOLE) continue;
        g.color(...SLAB); g.fill(sx, sy, TILE, 16);
        g.color(...SLAB.map(v => v - 20)); g.fill(sx, sy + 12, TILE, 4);
        g.color(0, 0, 0, 70); g.fill(sx, sy + 16, TILE, 10);
        if (above !== GREAT) g.text('ABCDEFGH'[((x % 8) + 8) % 8], sx + HALF - 2, sy + 4, 1, rgb(144, 122, 104));
        continue;
      }
      if (G.terrainAt(x, y) === 2) { paintWater(g, x, y, sx, sy, clock); continue; }
      const light = reg === GREAT && y >= 20 ? (Math.trunc((x - 48) / 3) + Math.trunc((y - 20) / 3)) % 2 === 0 : lightSq(x, y);
      const plain = reg === OPENING || reg === CATHEDRAL_B || reg === GREAT || reg === BRIDGE || reg === SHATTER;
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const qx = sx + i * HALF, qy = sy + j * HALF, ux = x * 2 + i, uy = y * 2 + j;
          if (qx > VIEW_W || qy > VIEW_H || qx + HALF < 0 || qy + HALF < 0) continue;
          const image = plain ? plainTile(reg, light, G.hash(ux, uy) % 4, reg === CATHEDRAL_B && (y < 13 || y > 31), reg === GREAT && y < 20) : styledTile(reg, ux, uy, light);
          g.ctx.drawImage(image, qx, qy, HALF, HALF);
        }
      }
      const left = G.regionAt(x - 1, y), up = G.regionAt(x, y - 1);
      g.color(30, 26, 32);
      if (left !== reg && left !== VOID && left !== HOLE) g.fill(sx, sy, 3, TILE);
      if (up !== reg && up !== VOID && up !== HOLE) g.fill(sx, sy, TILE, 3);
    }
  }
}

function paintWater(g, x, y, sx, sy, clock) {
  g.color(...(lightSq(x, y) ? [38, 38, 48] : [30, 30, 40])); g.fill(sx, sy, TILE, TILE);
  if (G.terrainAt(x, y - 1) !== 2) { g.color(150, 144, 132); g.fill(sx, sy, TILE, 4); }
  const h = G.hash(x, y);
  g.color(80, 80, 96);
  if ((h + Math.trunc(clock / 30)) % 5 === 0) g.fill(sx + 60, sy + 120, 120, 3);
  if (h % 9 === 0) {
    g.color(...(h % 2 === 0 ? [230, 220, 194] : [70, 66, 78])); g.oval(sx + 60, sy + 60, 120, 80);
    g.color(30, 30, 40); g.fill(sx + 120, sy + 60, 4, 40);
    if (h % 27 === 0) { g.color(232, 190, 80); g.fill(sx + 80, sy + 80, 4, 4); }
  }
  if ((x * 7 + y * 3 + Math.trunc(clock / 12)) % 61 === 0) { g.color(200, 220, 255, 160); g.fill(sx + 80, sy + 80, 4, 4); }
}

/** The threatened squares, the sentries' diagonals and the knight's tour. */
function paintMarks(g, ws, camX, camY, clock, viewer) {
  const px = Math.floor(viewer.x / TILE), py = Math.floor(viewer.y / TILE);
  const at = (tx, ty) => [Math.round(tx * TILE - camX), Math.round(ty * TILE - camY)];
  ws.rogues.forEach((r, i) => {
    if (r.dead > 0 || Math.abs(r.x - px) > 8 || Math.abs(r.y - py) > 6) return;
    const soon = r.t < 40;
    for (const [tx, ty] of G.threats(ws, i)) {
      const [sx, sy] = at(tx, ty);
      g.color(255, 40, 50, soon ? 70 + Math.trunc(50 * Math.abs(Math.sin(clock * 0.3))) : 26);
      g.fill(sx + 2, sy + 2, TILE - 4, TILE - 4);
      if (soon && tx === px && ty === py) {
        g.color(255, 230, 230, 200);
        g.fill(sx, sy, TILE, 3); g.fill(sx, sy + TILE - 3, TILE, 3); g.fill(sx, sy, 3, TILE); g.fill(sx + TILE - 3, sy, 3, TILE);
      }
    }
  });
  G.SENTRY.forEach(([tx, ty], k) => {
    const fire = G.sentryFiring(ws.t, k);
    if ((!fire && !G.sentryWarning(ws.t, k)) || Math.abs(tx - px) > 18 || Math.abs(ty - py) > 14) return;
    for (const [qx, qy] of G.sentryRays(k)) {
      const [sx, sy] = at(qx, qy);
      if (fire) {
        g.color(255, 250, 220, 220); g.fill(sx, sy, TILE, TILE);
        g.color(255, 255, 255); g.fill(sx + 80, sy + 80, 80, 80);
      } else { g.color(255, 40, 50, 50 + Math.trunc(50 * Math.abs(Math.sin(clock * 0.3)))); g.fill(sx + 2, sy + 2, TILE - 4, TILE - 4); }
    }
  });
  const t = ws.tour;
  if (t) {
    const [sx, sy] = at(t.x, t.y), lx = t.lx * TILE + HALF - camX, ly = t.ly * TILE + HALF - camY;
    g.color(120, 255, 160, 120);
    for (let k = 0; k <= 10; k++) g.fill(lx + (sx + HALF - lx) * k / 10 - 2, ly + (sy + HALF - ly) * k / 10 - 2, 4, 4);
    g.color(120, 255, 160, 90 + Math.trunc(70 * Math.abs(Math.sin(clock * 0.2))));
    g.fill(sx, sy, TILE, TILE);
    g.image(statue(2, [200, 255, 210], [120, 200, 140], 32), sx + HALF - 16, sy + HALF - 16);
  }
}

function paintInside(g, ws, camX, camY, clock, viewer) {
  const kind = viewer.gambitRoom;
  g.color(8, 6, 12); g.fill(0, 0, VIEW_W, VIEW_H);
  inRoom(g, kind, camX, camY, () => {
    paintRoom(g, kind, clock);
    const people = G.roomPeople(ws, kind).map(([type, white, x, y, size]) => ({ image: piece(type, white, size), x, foot: y + Math.sin(clock * 0.06 + x) * 2, sort: y }));
    if (ws.queenHired && ws.queen.room === kind) {
      const [ox, oy] = G.roomOrigin(kind), qx = (ws.queen.x - ox) / G.ROOM_SCALE, qy = (ws.queen.y - oy) / G.ROOM_SCALE;
      people.push({ image: piece(5, true, 52), x: qx, foot: qy + 14, sort: qy + 4 });
    }
    people.sort((a, b) => a.sort - b.sort).forEach(s => place(g, s, 0, 0));
    g.label('EXIT', 300, 384, 1, rgb(255, 214, 90));
  });
}

export function paintGambit(g, ws, camX, camY, clock, viewer) {
  g.ctx.imageSmoothingEnabled = false;
  mapHere = viewer;
  if (viewer.gambitRoom !== undefined && viewer.gambitRoom !== null) {
    paintInside(g, ws, camX, camY, clock, viewer);
  } else {
    paintSky(g, camX, camY, clock);
    paintBoards(g, ws, camX, camY, clock);
    paintMarks(g, ws, camX, camY, clock, viewer);
    for (const s of sprites(ws, camX + VIEW_W / 2, camY + VIEW_H / 2, VIEW_W / 2, VIEW_H / 2, clock)) apart(`gambit ${s.id}`, () => place(g, s, camX, camY));
    // a pale beam over each lost pawn, so it can be spotted from far off
    G.PAWN_T.forEach(([tx, ty], k) => {
      if (ws.pawns[k]) return;
      const x = tx * TILE + HALF - camX, y = ty * TILE + 84 - camY;
      if (x < -20 || x > VIEW_W + 20 || y <= 0) return;
      g.color(236, 244, 255, 70 + Math.trunc(40 * Math.sin(clock * 0.08 + k)));
      g.fill(x - 3, Math.max(0, y - 220), 6, Math.min(220, y));
    });
    const q = ws.queen;
    if (q.zap > 0) {
      g.color(220, 240, 255, q.zap * 12);
      const ax = q.x - camX, ay = q.y - 50 - camY, bx = q.zx - camX, by = q.zy - 20 - camY;
      for (let k = 0; k <= 20; k++) g.fill(ax + (bx - ax) * k / 20 - 2, ay + (by - ay) * k / 20 - 2 + (k % 2) * 3, 4, 4);
    }
  }
  sparks(g, ws, camX, camY, clock);
}

/** What stands in front of someone is drawn over them again; a building they are behind only faintly, so they show. */
export function overGambit(g, player, x, y, ws) {
  if (player.gambitRoom !== undefined && player.gambitRoom !== null) return;
  const camX = player.x - x, camY = player.y - y;
  for (const s of sprites(ws, player.x, player.y, 40, 80, seenClock)) {
    if (s.sort <= player.y + 6 || s.foot - s.image.height > player.y + 26) continue;
    g.ctx.save();
    if (s.ghost) g.ctx.globalAlpha *= 0.35;
    place(g, s, camX, camY);
    g.ctx.restore();
  }
}

// ---- the map ----

const M = 1.75, MX = Math.trunc((VIEW_W - TX * M) / 2), MY = 22;

const mapBase = () => kept('gmap', () => {
  const image = document.createElement('canvas');
  image.width = VIEW_W;
  image.height = VIEW_H;
  const t = image.getContext('2d');
  const f = (c, x, y, w, h) => { t.fillStyle = c; t.fillRect(x, y, w, h); };
  const mw = Math.trunc(TX * M), mh = Math.trunc(TY * M);
  f('rgba(16,14,22,0.94)', 0, 0, VIEW_W, VIEW_H);
  f('#6e5842', MX - 9, MY - 9, mw + 18, mh + 18);
  f('#ecdeba', MX - 8, MY - 8, mw + 16, mh + 16);
  const sums = G.BOARD_NAME.map(() => [0, 0, 0]);
  for (let y = 0; y < TY; y++) {
    for (let x = 0; x < TX; x++) {
      const reg = G.regionAt(x, y);
      if (reg === VOID || reg === HOLE) continue;
      sums[reg][0] += x; sums[reg][1] += y; sums[reg][2]++;
      let c;
      if (G.terrainAt(x, y) === 2) c = [56, 62, 84];
      else if (G.terrainAt(x, y) === 1) c = [40, 36, 44];
      else {
        const k = ((Math.trunc(x / 5) + Math.trunc(y / 5)) & 1) === 0 ? 0.18 : 0.42, a = tone(reg, true, 0), d = tone(reg, false, 0);
        c = a.map((v, i) => Math.trunc(v * (1 - k) + d[i] * k));
      }
      if (G.regionAt(x - 1, y) !== reg || G.regionAt(x, y - 1) !== reg) c = [90, 74, 60];
      const x0 = MX + Math.trunc(x * M), y0 = MY + Math.trunc(y * M);
      f(css(c), x0, y0, MX + Math.trunc((x + 1) * M) - x0, MY + Math.trunc((y + 1) * M) - y0);
    }
  }
  image.names = sums.map(([x, y, n], reg) => (n && G.BOARD_NAME[reg] && reg !== CATHEDRAL_B
    ? [G.BOARD_NAME[reg].replace('THE ', ''), MX + Math.trunc(x / n * M), MY + Math.trunc(y / n * M) + 8] : null)).filter(Boolean);
  return image;
});

function drawMap(g, ws, clock) {
  const base = mapBase(), mx = wx => MX + Math.trunc(wx / TILE * M), my = wy => MY + Math.trunc(wy / TILE * M);
  const gold = rgb(255, 236, 170);
  g.image(base, 0, 0);
  for (const [name, x, y] of base.names) g.text(name, x - Math.trunc(textWidth(name) / 2), y, 1, rgb(60, 48, 40));
  g.shadowed('THE MAP OF GAMBIT', MX - 6, 6, 1, gold);
  g.text('M: FOLD IT UP', MX + Math.trunc(TX * M) - 70, 6, 1, rgb(200, 190, 170));
  const places = [['ROCKET', [G.PAD.x, G.PAD.y]], ['KING', G.KING], ['STABLES', G.STABLE], ['CATHEDRAL', G.CATH], ['CASTLE', G.CASTLE], ['IVORY MANSION', G.IVORY], ['BLACK MANSION', G.BLACK], ['MAZE HEART', G.MAZE_CHEST]];
  for (const [name, [wx, wy]] of places) {
    const x = mx(wx), y = my(wy);
    g.color(30, 26, 32); g.fill(x - 3, y - 3, 7, 7);
    g.color(232, 190, 80); g.fill(x - 2, y - 2, 5, 5);
    const left = name === 'ROCKET' || x + 8 + textWidth(name) > MX + TX * M;
    g.shadowed(name, left ? x - 6 - textWidth(name) : x + 6, y - 3, 1, gold);
  }
  for (const [tx, ty] of G.BEACON_T) { g.color(255, 140, 60); g.fill(mx(tx * TILE) - 1, my(ty * TILE) - 1, 3, 3); }
  G.PAWN_T.forEach(([tx, ty], k) => {
    if (ws.pawns[k]) return;
    const x = mx(tx * TILE + HALF), y = my(ty * TILE + HALF);
    g.color(30, 26, 32); g.fill(x - 3, y - 4, 7, 9); g.fill(x - 4, y + 2, 9, 4);
    g.color(255, 255, 255); g.fill(x - 2, y - 3, 5, 4); g.fill(x - 1, y + 1, 3, 2); g.fill(x - 3, y + 3, 7, 2);
  });
  const x = mx(mapHere.x), y = my(mapHere.y);
  if (Math.trunc(clock / 12) % 2 === 0) { g.color(255, 255, 255); g.fill(x - 4, y - 4, 9, 9); g.color(230, 50, 60); g.fill(x - 3, y - 3, 7, 7); }
  g.shadowed('YOU', x - 8, y + 7, 1, rgb(255, 120, 120));
}

export function inputGambit({ input, ws, player, busy }) {
  const outside = player.area === 'planet' && (player.gambitRoom === undefined || player.gambitRoom === null);
  if (!outside || !ws.mapTaken) mapOpen = false;
  else if (!busy && input.pressed.has('m')) mapOpen = !mapOpen;
  else if (input.pressed.has('escape')) mapOpen = false;
}

export function hudGambit(g, ws) {
  if (ws.tour) {
    g.label(`TOUR ${ws.tour.step}/${G.TOUR_LEN}`, VIEW_W / 2, 40, 2, rgb(170, 255, 190));
    g.color(170, 255, 190); g.fill(VIEW_W / 2 - 60, 60, Math.trunc(120 * ws.tour.left / G.TOUR_TIME), 4);
  }
  if (mapOpen && mapHere?.area === 'planet') drawMap(g, ws, seenClock);
}

export function shadeGambit(g, ws, x, y, clock, player) {
  if (player.sentryCool > ws.t) { g.color(255, 250, 220, Math.min(120, (player.sentryCool - ws.t) * 4)); g.fill(0, 0, VIEW_W, VIEW_H); }
}
