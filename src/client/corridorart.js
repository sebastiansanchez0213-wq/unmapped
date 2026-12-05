// Corridor.paint: the halls, rooms, lights, words on the lockers and the dark that closes in.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as C from '../sim/corridor.js';
import { hash, fbm } from '../sim/smallplanet.js';
import { mod } from '../sim/mathutil.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { pixels, scatter, sprite } from './planetdraw.js';
import { apart } from './apart.js';

const TILE = [rgb(184, 178, 150), rgb(170, 166, 140), rgb(150, 150, 126), rgb(120, 122, 104), rgb(96, 90, 80), rgb(60, 56, 52)];
const LOCK = [rgb(70, 120, 108), rgb(56, 98, 90), rgb(40, 70, 66), rgb(150, 180, 170), rgb(90, 60, 50)];
const WALLTOP = rgb(44, 46, 52);
const WOOD = [rgb(150, 112, 74), rgb(136, 100, 64), rgb(120, 88, 56)];
const CREAM = [rgb(200, 196, 182), rgb(186, 182, 168), rgb(170, 166, 154)];
const PALE = [rgb(176, 196, 204), rgb(160, 182, 190), rgb(146, 168, 178)];
const CARPET = [rgb(110, 60, 64), rgb(98, 52, 56), rgb(86, 44, 50)];
const BOOKS = [rgb(160, 50, 50), rgb(50, 90, 140), rgb(200, 170, 80), rgb(60, 110, 70)];
const PAINTS = [rgb(220, 80, 80), rgb(80, 140, 220), rgb(240, 200, 60)];
const WRITING = ['TURN BACK', 'YOU WERE HERE', 'LOOP ', 'WHO ARE YOU', "DON'T LOOK BEHIND", 'STAY', '214', 'SHHH', 'IT KNOWS YOUR NAME'];

const PAGE_ART = ['aaaaaa', 'abbbba', 'aaaaaa', 'abbbba', 'aaaaaa', 'abbaaa', 'aaaaaa'];
const PAGE_PAL = [rgb(250, 250, 244), rgb(90, 120, 200)];
const SKELETON_ART = ['.aaa.', 'abaab', '.aaa.', '..a..', 'aaaaa', 'a.a.a', 'aaaaa', '..a..', '.a.a.', '.a.a.', '.a.a.', 'cc.cc'];
const SKELETON_PAL = [rgb(236, 230, 210), rgb(20, 20, 20), rgb(90, 90, 90)];

/** The ground, everything on it, with the top left of the view at (cx, cy). */
export function paintCorridor(g, ws, cx, cy, clock) {
  const c = Math.min(1, ws.loops / 5), loops = ws.loops;
  pixels(g, 20, cx, cy, (i, j) => {
    const x = i * 20 + 10, y = j * 20 + 10;
    const k = C.at(x, y);
    if (k === 1) {
      const a = mod(x, C.B), b = mod(y, C.B), lowB = b >= C.B - C.WALL, highB = b < C.HALL + C.WALL;
      const face = lowB && C.hall(x, y + 60) || a >= C.B - C.WALL && C.hall(x + 60, y) || a < C.HALL + C.WALL && C.hall(x - 60, y) || highB && C.hall(x, y - 60);
      if (!face) return WALLTOP;
      const lock = mod(lowB || highB ? i : j, 3);
      if (c > 0.3 && hash(Math.trunc(i / 3), j, 31 + loops) < c * 0.12) return LOCK[4];
      return lock === 0 ? LOCK[2] : (i + j) % 7 === 0 ? LOCK[3] : LOCK[lock === 1 ? 0 : 1];
    }
    const stain = fbm(x, y, 500, 33) + c * 0.25;
    const shade = stain > 0.86 ? 4 : stain > 0.72 ? 3 : 0;
    if (k === 0) {
      const seam = mod(i, 4) === 0 || mod(j, 4) === 0;
      return TILE[shade > 0 ? shade : seam ? 1 : hash(i, j, 34) > 0.9 ? 2 : 0];
    }
    const kd = C.kind(C.bx(x), C.by(y));
    const floor = kd === C.LIBRARY || kd === C.MUSIC || kd === C.OFFICE_ROOM ? CARPET : kd === C.LAB || kd === C.TOILETS ? PALE : kd === C.CAFE || kd === C.CLOSET ? CREAM : WOOD;
    return floor[shade > 2 ? 2 : kd === C.LAB || kd === C.TOILETS || kd === C.CAFE ? (i + j) & 1 : mod(j, 3) === 0 ? 1 : 0];
  });

  for (let b = C.by(cy) - 1; b <= C.by(cy + H) + 1; b++) {
    for (let a = C.bx(cx) - 1; a <= C.bx(cx + W) + 1; a++) room(g, ws, cx, cy, clock, a, b, c);
  }

  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  // ceiling lights: pools on the hall floor, some dead, more dead every loop
  scatter(240, 41, 1, 120, cx, cy, (x, y, h, i, j) => {
    const lx = i * 240 + 120, ly = j * 240 + 120;
    if (!C.hall(lx, ly) || C.at(lx, ly) !== 0 || h < 0.15 + c * 0.55) return;
    g.color(220, 255, 220, 22); g.oval(lx - cx - 100, ly - cy - 60, 200, 120);
    g.color(236, 255, 236, 200); g.fill(lx - cx - 30, ly - cy - 4, 60, 8);
  });

  // words on the lockers, more every loop
  if (loops > 0) {
    scatter(400, 51, Math.min(0.6, loops * 0.12), 200, cx, cy, (x, y, h, i, j) => {
      const lx = i * 400 + 200, ly = Math.floor((j * 400 + 200) / C.B) * C.B + C.B - 20;
      if (!on(lx, ly, 100)) return;
      const k = Math.floor(h * WRITING.length), s = k === 2 ? `LOOP ${loops}` : WRITING[k];
      g.text(s, lx - cx - textWidth(s) / 2, ly - cy - 6, 1, rgb(170, 30, 30, 200));
    });
  }

  // pages, the locker, and the office
  for (let i = 0; i < 3; i++) {
    if (ws.page[i]) continue;
    const at = C.pagePos(i, clock);
    if (!on(at.x, at.y, 40)) continue;
    apart(`page ${i}`, () => sprite(g, PAGE_ART, PAGE_PAL, at.x - cx, at.y - cy, 3));
    g.color(255, 255, 200, 60 + 40 * Math.sin(clock * 0.1)); g.ring(at.x - cx - 22, at.y - cy - 36, 44, 44);
  }
  if (on(C.LOCKER.x, C.LOCKER.y, 80)) {
    apart('locker 207', () => {
    const a = C.LOCKER.x - cx, b = C.LOCKER.y - 60 - cy;
    g.color(...(ws.bag ? [120, 200, 140] : [220, 150, 70])); g.fill(a - 18, b - 36, 36, 70);
    g.color(40, 30, 20); g.fill(a + 8, b, 5, 6);
    g.shadowed('207', a - textWidth('207') / 2, b - 28, 1, '#fff');
    });
  }
}

/** The dark: a ring of shadow round you that closes in every loop. Outside only. */
export function shadeCorridor(g, ws, x, y) {
  const level = Math.min(7, ws.loops + 1), c = Math.min(1, ws.loops / 5);
  const r = 520 - level * 40, mid = 0.36 - level * 0.03;
  const dark = g.ctx.createRadialGradient(x, y - 20, 0, x, y - 20, r);
  dark.addColorStop(0, rgb(4, 8, 6, 0));
  dark.addColorStop(mid, rgb(4, 8, 6, 40 + level * 10));
  dark.addColorStop(1, rgb(2, 4, 4, Math.min(250, 150 + level * 14)));
  g.ctx.fillStyle = dark;
  g.ctx.fillRect(0, 0, W, H);
  g.color(40, 70, 40, 18 + Math.floor(c * 30)); g.fill(0, 0, W, H);
}

function room(g, ws, cx, cy, clock, a, b, c) {
  const { B, HALL, WALL } = C, loops = ws.loops;
  const kd = C.kind(a, b);
  const x0 = a * B + HALL + WALL, y0 = b * B + HALL + WALL, x1 = (a + 1) * B - WALL, y1 = (b + 1) * B - WALL;
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  if (!on((x0 + x1) / 2, (y0 + y1) / 2, 700)) return;
  const box = (x, y, w, h, color) => {
    if (!on(x + w / 2, y + h / 2, Math.max(w, h) / 2 + 20)) return;
    apart(`room ${x},${y},${w}`, () => {
    const sx = Math.floor(x - cx), sy = Math.floor(y - cy);
    g.color(color); g.fill(sx, sy, Math.max(1, w), Math.max(1, h));
    g.color(0, 0, 0, 60); g.fill(sx, sy + h - 4, Math.max(1, w), 4);
    });
  };

  // the sign over the door
  const sign = kd === C.OFFICE_ROOM ? 'OFFICE' : kd === C.CLASS ? `ROOM ${C.number(a, b)}` : C.KIND[kd];
  const dx = C.doorX(a), dy = b * B + HALL + 4;
  if (on(dx, dy, 80)) {
    apart(`sign ${a},${b}`, () => {
    const w = textWidth(sign);
    g.color(30, 24, 20); g.fill(dx - cx - w / 2 - 4, dy - cy - 10, w + 8, 12);
    g.text(sign, dx - cx - w / 2, dy - cy - 7, 1, kd === C.OFFICE_ROOM ? rgb(255, 214, 110) : rgb(230, 224, 200));
    });
  }
  const seed = C.px(a) * 31 + C.py(b);
  const turned = c > 0.2 ? Math.floor(c * 4) : 0; // later loops: the desks have turned round
  if (kd === C.CLASS || kd === C.OFFICE_ROOM) {
    box(x0 + 120, y0 + 30, x1 - x0 - 240, 70, rgb(36, 58, 44)); // the board
    const chalk = loops >= 2 ? (hash(seed, loops, 5) > 0.5 ? 'YOU HAVE BEEN HERE BEFORE' : 'THIS ROOM WAS EMPTY') : kd === C.OFFICE_ROOM ? 'SIGN IN' : `PAGE ${Math.floor(hash(seed, 0, 6) * 300)}`;
    if (on((x0 + x1) / 2, y0 + 60, 200)) g.text(chalk, (x0 + x1) / 2 - cx - textWidth(chalk) / 2, y0 + 60 - cy, 1, rgb(230, 234, 226, 200));
    box((x0 + x1) / 2 - 90, y0 + 140, 180, 60, rgb(100, 70, 46)); // the teacher's desk
    if (kd === C.OFFICE_ROOM) { box(x0 + 40, y0 + 300, 60, 400, rgb(120, 120, 130)); return; }
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 5; k++) {
        const x = x0 + 110 + k * 150, y = y0 + 300 + r * 140;
        const off = hash(seed + r, k, 9 + loops) < c * 0.4;
        box(x, y, 90, 50, rgb(170, 140, 96));
        box(x + 25, y + (turned > 1 || off ? -30 : 58), 40, 22, rgb(80, 90, 120));
      }
    }
  } else if (kd === C.LIBRARY) {
    for (let r = 0; r < 5; r++) {
      box(x0 + 80, y0 + 80 + r * 160, x1 - x0 - 300, 50, rgb(90, 56, 36));
      for (let k = 0; k < 20; k++) box(x0 + 86 + k * 28, y0 + 82 + r * 160, 20, 30, BOOKS[Math.floor(hash(seed + r, k, 3) * 4)]);
    }
  } else if (kd === C.LAB) {
    for (let r = 0; r < 3; r++) {
      box(x0 + 80, y0 + 140 + r * 240, x1 - x0 - 160, 70, rgb(40, 40, 44));
      for (let k = 0; k < 4; k++) box(x0 + 140 + k * 190, y0 + 150 + r * 240, 26, 26, rgb(150, 220, 190));
    }
    apart(`skeleton ${a},${b}`, () => sprite(g, SKELETON_ART, SKELETON_PAL, x1 - 90 - cx, y0 + 120 - cy, 4));
  } else if (kd === C.ART) {
    for (let k = 0; k < 9; k++) {
      const x = x0 + 100 + (k % 3) * 260, y = y0 + 160 + Math.trunc(k / 3) * 250;
      box(x, y, 10, 120, rgb(110, 80, 50));
      box(x - 40, y - 10, 90, 70, rgb(236, 232, 220));
      box(x - 30, y, 40, 30, PAINTS[k % 3]);
      if (loops >= 3) box(x - 10, y + 6, 12, 12, '#000');
    }
  } else if (kd === C.MUSIC) {
    box(x0 + 60, y0 + 60, 260, 120, rgb(20, 18, 22));
    box(x0 + 70, y0 + 150, 240, 20, rgb(236, 232, 220));
    for (let k = 0; k < 12; k++) {
      const ang = Math.PI * (0.1 + k * 0.07);
      box((x0 + x1) / 2 + Math.cos(ang) * 320, y1 - 120 - Math.sin(ang) * 320, 40, 40, rgb(70, 70, 80));
    }
  } else if (kd === C.CAFE) {
    for (let r = 0; r < 4; r++) {
      box(x0 + 80, y0 + 120 + r * 190, x1 - x0 - 160, 60, rgb(150, 160, 170));
      for (let k = 0; k < 6; k++) if (hash(seed + r, k, 4) > 0.5) box(x0 + 120 + k * 120, y0 + 130 + r * 190, 30, 22, rgb(230, 200, 140));
    }
  } else if (kd === C.TOILETS) {
    for (let k = 0; k < 6; k++) {
      box(x0 + 60 + k * 140, y0 + 40, 10, 300, rgb(120, 140, 150));
      box(x0 + 90 + k * 140, y0 + 60, 60, 60, rgb(236, 240, 244));
      if (loops >= 2 && k === loops % 6) box(x0 + 80 + k * 140, y0 + 260, 90, 80, rgb(10, 10, 12));
    }
  } else {
    box(x0 + 100, y0 + 100, 90, 120, rgb(110, 112, 120));
    box(x0 + 300, y0 + 500, 70, 70, rgb(180, 160, 60));
    box(x0 + 600, y0 + 300, 40, 260, rgb(140, 100, 60));
  }
  if (on(x1 - 60, y0 + 20, 60)) { // the clock
    apart(`clock ${a},${b}`, () => {
    const ox = x1 - 60 - cx, oy = y0 + 20 - cy, t = loops >= 4 ? -clock * 0.05 : clock * 0.002;
    g.color('#fff'); g.oval(ox - 14, oy - 14, 28, 28);
    g.color('#000'); g.line(ox, oy, ox + Math.trunc(Math.cos(t) * 10), oy + Math.trunc(Math.sin(t) * 10));
    });
  }
}
