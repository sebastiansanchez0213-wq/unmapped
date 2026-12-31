// Derma.paint: skin, creases, pores, moles, goosebumps, swaying hairs, the oddities, the valve and the navel.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as D from '../sim/derma.js';
import { hash, noise } from '../sim/smallplanet.js';
import { mod } from '../sim/mathutil.js';
import { rgb } from './g.js';
import { cachedPixels, scatter, sprite, shadow } from './planetdraw.js';
import { paintBeasts, hudBeasts } from './dermabeastart.js';
import { apart } from './apart.js';

const SKIN = rgb(222, 168, 142), CREASE = rgb(204, 150, 126), PORE = rgb(196, 140, 118), FRECKLE = rgb(184, 120, 92), RIDGE = rgb(208, 154, 130), RED = rgb(214, 120, 110);
const HAIR = rgb(70, 46, 36);
const VALVE_ART = ['....cccc....', '...cbbbbc...', '.ccbaaaabc..', 'cbaaaaaaabc.', 'cbaaddaaabc.', '.ccbaaaabc..', '...cbbbbc...', '....cccc....'];
const VALVE_PAL = [rgb(40, 30, 30), rgb(90, 60, 56), rgb(130, 96, 88), rgb(170, 140, 130)];
const ANCHOR_ART = ['...aaa...', '...a.a...', '...aaa...', 'aaaaaaaaa', '....a....', '....a....', '....a....', 'a...a...a', 'aa..a..aa', '.aaaaaaa.', '...aaa...'];
const TOOTH_ART = ['.aaaa.', 'aaaaaa', 'aaaaba', 'aaaaaa', 'aaaaaa', '.aaaa.', '.a..a.', '.c..c.'];
const TOOTH_PAL = [rgb(246, 244, 236), rgb(210, 206, 196), rgb(200, 120, 110)];

export function paintDerma(g, ws, cx, cy, clock) {
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  /** An oval stepped into rows of 8-pixel blocks, so it stays pixelly. */
  const oval = (x, y, w, h, color) => {
    if (!on(x, y, Math.max(w, h))) return;
    const x0 = Math.floor(x - w / 2 - cx), x1 = Math.floor(x + w / 2 - cx), y0 = Math.floor(y - h / 2 - cy), y1 = Math.floor(y + h / 2 - cy);
    const mx = Math.trunc((x0 + x1) / 2), my = Math.trunc((y0 + y1) / 2);
    const rx = Math.max(1, (x1 - x0) / 2), ry = Math.max(1, (y1 - y0) / 2);
    g.color(color);
    for (let row = y0 - mod(y0, 8); row < y1; row += 8) {
      const t = (row + 4 - my) / ry;
      if (Math.abs(t) > 1) continue;
      const half = Math.trunc(Math.sqrt(1 - t * t) * rx / 8) * 8;
      g.fill(mx - half, row, half * 2, 8);
    }
  };
  const O = D.ODD[0];
  cachedPixels(g, `derma ${ws.valve}`, 8, cx, cy, (i, j) => {
    const x = i * 8 + 4, y = j * 8 + 4, r = D.region(x, y);
    if (r === 2) {
      const d = Math.hypot(x - O.x, (y - O.y) * 1.2) + Math.atan2(y - O.y, x - O.x) * 14;
      if (mod(Math.trunc(d), 46) < 9) return RIDGE;
    }
    if (Math.abs(noise(x / 900, y / 900, 52) - 0.5) < 0.0045) return CREASE;
    if (Math.hypot(x - D.VALVE.x, y - D.VALVE.y) + noise(x / 90, y / 90, 9) * 260 < (ws.valve ? 360 : 800)) return RED;
    if (r === 3 && hash(Math.trunc(i / 2), Math.trunc(j / 2), 54) > 0.93) return FRECKLE;
    return hash(i, j, 53) > 0.996 ? PORE : SKIN;
  });
  // moles
  scatter(900, 71, 0.16, 140, cx, cy, (x, y, h) => {
    if (D.nearPad(x, y)) return;
    const w = Math.trunc(60 + h * 50);
    oval(x, y, w * 2 + 10, Math.trunc((w * 2 + 10) / 1.3), rgb(150, 96, 74));
    oval(x, y - 6, w * 2, Math.trunc(w * 2 / 1.3), rgb(110, 66, 50));
    oval(x - w * 0.3, y - w * 0.35, w * 0.6, w * 0.4, rgb(140, 90, 70));
  });
  // goosebumps
  scatter(220, 81, 0.18, 30, cx, cy, (x, y) => { oval(x, y, 26, 18, rgb(212, 158, 134)); oval(x - 2, y - 3, 14, 9, rgb(232, 182, 158)); });
  // hairs: everywhere a few, in hairy stretches a forest; they sway
  scatter(160, 91, 0.5, 200, cx, cy, (x, y, h) => {
    if (D.region(x, y) !== 1 && h > 0.12) return;
    apart(`hair ${x},${y}`, () => {
    const sway = Math.sin(clock * 0.02 + x * 0.01) * 6, len = 16 + Math.trunc(h * 22);
    for (let k = 0; k < len; k++) {
      const w = Math.max(1, 6 - Math.trunc(k * 4 / len));
      g.color(k < 2 ? rgb(170, 110, 90) : HAIR);
      g.fill(Math.floor(x + sway * k / len - cx) - Math.trunc(w / 2), Math.floor(y - k * 8 - cy), w, 8);
    }
    });
  });
  D.ODD.forEach((o, i) => { if (on(o.x, o.y, 320)) apart(`oddity ${i}`, () => oddity(i, o.x, o.y)); });
  // the pressure valve and the navel
  if (on(D.VALVE.x, D.VALVE.y, 200)) {
    apart('valve', () => {
    shadow(g, D.VALVE.x - cx, D.VALVE.y - cy, 100);
    sprite(g, VALVE_ART, VALVE_PAL, D.VALVE.x - cx, D.VALVE.y + 30 - cy, 8);
    });
  }
  const N = D.NAVEL;
  if (on(N.x, N.y, 300)) {
    oval(N.x, N.y, 420, 300, rgb(206, 150, 126));
    oval(N.x, N.y, 300, 214, rgb(170, 110, 92));
    oval(N.x, N.y + 10, 220, 150, rgb(80, 40, 40));
    if (ws.listened) oval(N.x, N.y + 10, 220, 150, rgb(255, 120, 120, 40));
    if (ws.parasite?.cure >= 4 && !ws.parasite.boss) oval(N.x, N.y + 10, 220, 150, rgb(120, 255, 120, 60));
  }

  // parasite lump
  if (ws.parasite?.infected && ws.parasite.lump && !ws.parasite.lump.dead) {
    const l = ws.parasite.lump;
    const d = Math.hypot(l.x - cx - W / 2, l.y - cy - H / 2);
    if (d < 700) {
      const pulse = 1 + 0.3 * Math.sin(clock * 0.1);
      g.color(200, 60, 60, 120 + 60 * Math.sin(clock * 0.15));
      g.fill(Math.floor(l.x - cx - 14 * pulse), Math.floor(l.y - cy - 14 * pulse), Math.trunc(28 * pulse), Math.trunc(28 * pulse));
      g.color(255, 200, 200, 90);
      g.fill(Math.floor(l.x - cx - 8 * pulse), Math.floor(l.y - cy - 8 * pulse), Math.trunc(16 * pulse), Math.trunc(16 * pulse));
    }
  }

  // parasite boss holes
  if (ws.parasite?.boss) {
    const b = ws.parasite.boss;
    if (b.hole) {
      const pulse = 1 + 0.4 * Math.sin(clock * 0.2);
      g.color(120, 30, 30, 150);
      g.fill(Math.floor(b.hole.x - cx - 30 * pulse), Math.floor(b.hole.y - cy - 30 * pulse), Math.trunc(60 * pulse), Math.trunc(60 * pulse));
      g.color(255, 100, 100, 100);
      g.fill(Math.floor(b.hole.x - cx - 18 * pulse), Math.floor(b.hole.y - cy - 18 * pulse), Math.trunc(36 * pulse), Math.trunc(36 * pulse));
    }
  }

  paintBeasts(g, ws, cx, cy, clock);

  function oddity(i, x, y) {
    const box = (bx, by, w, h) => g.fill(Math.floor(bx - cx), Math.floor(by - cy), w, h);
    switch (i) {
      case 0: oval(x, y, 60, 40, rgb(190, 130, 110)); break;
      case 1: sprite(g, ANCHOR_ART, [rgb(60, 80, 150)], x - cx, y + 60 - cy, 12); break;
      case 2:
        oval(x, y, 300, 260, rgb(230, 226, 214));
        oval(x, y, 240, 200, rgb(210, 204, 190));
        for (let k = 0; k < 4; k++) oval(x + (k % 2 === 0 ? -40 : 40), y + (k < 2 ? -34 : 34), 36, 30, rgb(120, 100, 90));
        break;
      case 3:
        for (let k = -8; k <= 8; k++) {
          g.color(150, 90, 80); box(x + k * 30, y - 8, 26, 16);
          g.color(200, 196, 186); box(x + k * 30 + 4, y + (k % 2 === 0 ? -16 : 8), 16, 10);
        }
        g.color(60, 20, 20); box(x + 120, y - 6, 140, 12);
        break;
      case 4:
        g.color(170, 80, 80); box(x - 260, y - 6, 520, 12);
        g.color(20, 20, 24); for (let k = -6; k <= 6; k++) box(x + k * 40, y - 22, 6, 44);
        break;
      case 5:
        for (const [dx, dy] of [[-240, -60], [-140, -90], [-40, -70], [50, -40], [90, 50], [210, 60], [220, -40]]) oval(x + dx, y + dy, 46, 40, rgb(150, 90, 64));
        break;
      case 6: sprite(g, TOOTH_ART, TOOTH_PAL, x - cx, y + 20 - cy, 10); break;
      case 7:
        g.color(230, 196, 150); box(x - 200, y - 70, 400, 140);
        g.color(240, 236, 226); box(x - 70, y - 60, 140, 120);
        g.color(210, 176, 130); for (let k = 0; k < 12; k++) box(x - 180 + k * 32, y - 50 + (k % 3) * 40, 6, 6);
        break;
      default:
        g.color(HAIR); for (let k = 0; k < 40; k++) box(x, y - k * 10, 8, 10);
        oval(x + 4, y - 160, 50, 22, rgb(240, 200, 70));
        oval(x + 4, y - 160, 30, 10, HAIR);
    }
    if (!ws.odd[i] && on(x, y, 60)) { g.color(255, 255, 220, 90 + 80 * Math.sin(clock * 0.08 + i)); g.ring(x - cx - 90, y - cy - 60, 180, 120); }
  }
}

/** The warm pink light over everything, and what the things in the skin are doing to you. */
export function shadeDerma(g, ws, px, py, clock, player) {
  const me = player?.parasite;
  if (me && me.grabbed > 0) {
    g.color(255, 80, 80, 40 + 40 * Math.sin(clock * 0.2));
    g.fill(0, 0, W, H);
  } else if (ws.parasite?.infected) {
    g.color(255, 200, 190, 12 + 8 * Math.sin(clock * 0.05));
    g.fill(0, 0, W, H);
  } else {
    g.color(255, 200, 190, 16);
    g.fill(0, 0, W, H);
  }
  hudBeasts(g, ws, player, clock);
}
