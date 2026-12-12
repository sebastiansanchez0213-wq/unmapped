// The furniture and finish of the deck (ShipDecor.java). Pictures only.

import { BRIDGE, NAV, SHIELDS, LIFE, MED, REACTOR, COOLANT, FUEL, GREEN, STORE } from '../sim/deck.js';
import { glow } from './shipart.js';
import { rgb } from './g.js';

/** Engineering, Command, Habitat, Navigation, side rooms. */
const ACCENT = [[214, 144, 56], [82, 132, 204], [84, 160, 100], [204, 170, 70], [140, 122, 168]];
const DEPARTMENT = [1, 3, 1, 2, 2, 0, 0, 0, 2, 1]; // by system
const EDGE = rgb(41, 41, 41), STEEL = rgb(236, 236, 236), SHADE = rgb(170, 170, 170);
const idiv = (a, b) => Math.trunc(a / b);

/** A hall's trim: its colour along the foot of the walls, and floor arrows down the middle. */
export function hall(g, m, x, y, w, h) {
  g.color(...ACCENT[m]);
  g.fill(x + 20, y + 28, w - 40, 7); g.fill(x + 20, y + h - 30, w - 40, 7);
  for (let k = x + 120; k < x + w - 100; k += 230) {
    g.color(...ACCENT[m], 120);
    for (let a = 0; a < 3; a++) g.poly([k + a * 22, k + 12 + a * 22, k + a * 22, k + 8 + a * 22], [y + h - 74, y + h - 62, y + h - 50, y + h - 62]);
  }
  for (let k = x + 60; k < x + w - 40; k += 190) { // lamps and vents along the top wall
    g.color(EDGE); g.fill(k, y + 40, 60, 14); g.color(255, 252, 226); g.fill(k + 3, y + 43, 54, 8);
    g.color(SHADE); for (let v = 0; v < 6; v++) g.fill(k + 96 + v * 7, y + 42, 4, 12);
  }
}

function cabinet(g, x, y, accent, clock, seed) {
  g.color(EDGE); g.fill(x, y, 78, 52);
  g.color(STEEL); g.fill(x + 3, y + 3, 72, 46);
  g.color(...accent); g.fill(x + 3, y + 3, 72, 6);
  g.color(SHADE); g.fill(x + 38, y + 12, 3, 34);
  g.fill(x + 30, y + 26, 5, 8); g.fill(x + 44, y + 26, 5, 8);
  for (let k = 0; k < 4; k++) {
    if ((idiv(clock, 18) + seed + k * 3) % 5 === 0) g.color(255, 120, 90);
    else g.color(100, 220, 140);
    g.fill(x + 8 + k * 7, y + 14, 4, 4);
  }
}

function floorRing(g, cx, cy, r, c) {
  const top = cy - idiv(r * 2, 3), tall = idiv(r * 4, 3);
  g.color(...c, 55); g.oval(cx - r, top, r * 2, tall);
  g.color(...c); g.ring(cx - r, top, r * 2, tall); g.ring(cx - r + 4, top + 3, r * 2 - 8, tall - 6);
}

export function blade(g, x, y, angle, turn, length, inner) {
  g.poly([x, x + Math.cos(angle) * length, x + Math.cos(angle + turn) * inner], [y, y + Math.sin(angle) * length, y + Math.sin(angle + turn) * inner]);
}

/** One system's bay, from its floor markings to the particular machinery that belongs there. */
export function bay(g, i, x, y, clock, state) {
  const a = state.aboard, sys = state.systems;
  const accent = ACCENT[DEPARTMENT[i]];
  const mid = x + 280;
  floorRing(g, mid, y + 390, 92, accent);
  cabinet(g, x + 24, y + 446, accent, clock, i);
  cabinet(g, x + 458, y + 446, accent, clock, i + 2);
  g.color(EDGE); g.fill(x + 102, y + 478, 356, 7); // the cable run between them
  for (let k = 0; k < 5; k++) { g.color(...accent); g.fill(x + 140 + k * 66, y + 475, 12, 13); }
  g.color(...accent); g.fill(x + 24, y + 22, 66, 5); g.fill(x + 470, y + 22, 66, 5);

  if (i === REACTOR) {
    for (let k = 0; k < 24; k++) {
      const q = k * Math.PI / 12;
      if (k % 2 === 0) g.color(244, 204, 92); else g.color(EDGE);
      g.fill(mid + Math.trunc(Math.cos(q) * 104) - 7, y + 190 + Math.trunc(Math.sin(q) * 104) - 7, 14, 14);
    }
    const down = a.reactor === 0 ? 88 : a.reactor === 1 ? 48 : 16;
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < 3; k++) {
        const rx = x + (side === 0 ? 44 : 442) + k * 28;
        g.color(EDGE); g.fill(rx, y + 120, 18, 150);
        g.color(SHADE); g.fill(rx + 3, y + 123, 12, 40 + down);
        g.color(120, 220, 255); g.fill(rx + 3, y + 163 + down, 12, 8);
      }
    }
  } else if (i === COOLANT) {
    for (let k = 0; k < 3; k++) {
      const py = y + 300 + k * 18;
      g.color(90, 106, 124); g.fill(x + 30, py, 160, 10); g.fill(x + 370, py, 160, 10);
      if (a.pumpOn && a.coolant > 0) {
        for (let d = 0; d < 160; d += 40) {
          g.color(140, 220, 255);
          g.fill(x + 30 + (d + clock * 2) % 152, py + 3, 8, 4);
          g.fill(x + 522 - (d + clock * 2) % 152, py + 3, 8, 4);
        }
      }
    }
  } else if (i === BRIDGE) {
    for (let side = 0; side < 2; side++) {
      const dx = x + (side === 0 ? 50 : 380);
      g.color(EDGE); g.fill(dx, y + 262, 130, 56); g.color(STEEL); g.fill(dx + 3, y + 265, 124, 50);
      for (let s = 0; s < 3; s++) {
        g.color(14, 28, 44); g.fill(dx + 9 + s * 40, y + 271, 34, 26);
        g.color(110, 220, 255);
        for (let k = 0; k < 4; k++) g.fill(dx + 12 + s * 40, y + 274 + k * 6, 6 + (k * 11 + s * 7 + idiv(clock, 20)) % 22, 2);
      }
      g.color(SHADE); g.oval(dx + 45, y + 322, 40, 34); g.color(EDGE); g.oval(dx + 53, y + 330, 24, 18);
    }
  } else if (i === MED) {
    for (let side = 0; side < 2; side++) {
      const cx = x + (side === 0 ? 50 : 420);
      g.color(EDGE); g.fill(cx, y + 270, 90, 84); g.color(STEEL); g.fill(cx + 3, y + 273, 84, 78);
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 4; k++) {
          const tint = (row + k) % 3;
          g.color(...(tint === 0 ? [220, 90, 90] : tint === 1 ? [90, 170, 220] : [120, 200, 140]));
          g.fill(cx + 12 + k * 19, y + 282 + row * 24, 11, 16);
        }
      }
    }
  } else if (i === LIFE) {
    g.color(SHADE); g.fill(x + 40, y + 268, 480, 22);
    g.color(EDGE); for (let k = x + 60; k < x + 500; k += 48) g.fill(k, y + 268, 4, 22);
    for (let side = 0; side < 2; side++) {
      const fx = x + (side === 0 ? 90 : 470), fy = y + 340;
      g.color(EDGE); g.oval(fx - 38, fy - 38, 76, 76);
      const turn = a.filter > 25 ? clock * 0.18 : clock * 0.04;
      g.color(STEEL); for (let k = 0; k < 3; k++) blade(g, fx, fy, turn + k * 2.1, 0.7, 32, 30);
    }
  } else if (i === SHIELDS) {
    for (let side = 0; side < 2; side++) {
      const px = x + (side === 0 ? 76 : 484), pulse = (idiv(clock, 3) + side * 20) % 40;
      g.color(EDGE); g.fill(px - 16, y + 330, 32, 60); g.color(STEEL); g.fill(px - 12, y + 334, 24, 52);
      g.image(glow(90, 100, 200, 255, 40 + Math.round(sys.shield / 5) * 5), px - 45, y + 285);
      g.color(120, 210, 255, Math.max(0, 220 - pulse * 5) * sys.shield / 100);
      g.ring(px - pulse, y + 330 - idiv(pulse, 2), pulse * 2, pulse);
    }
  } else if (i === FUEL) {
    g.color(183, 135, 71); g.fill(x + 108, y + 330, 344, 12);
    for (let k = 0; k < 3; k++) {
      const gx = x + 190 + k * 90;
      g.color(EDGE); g.oval(gx - 24, y + 120, 48, 48); g.color(STEEL); g.oval(gx - 20, y + 124, 40, 40);
      const q = Math.PI * (0.85 + 1.3 * Math.max(0, Math.min(100, sys.fuel - k * 4)) / 100);
      g.color(220, 80, 60); g.line(gx, y + 144, gx + Math.trunc(Math.cos(q) * 17), y + 144 + Math.trunc(Math.sin(q) * 17));
    }
  } else if (i === STORE) {
    for (let row = 0; row < 2; row++) {
      g.color(SHADE); g.fill(x + 180, y + 250 + row * 52, 200, 8);
      const count = row === 0 ? sys.supplyCrates : idiv(a.parts, 3);
      for (let k = 0; k < 8 && k < count; k++) {
        g.color(...(row === 0 ? [214, 168, 90] : [150, 160, 175])); g.fill(x + 184 + k * 25, y + 224 + row * 52, 20, 26);
        g.color(EDGE); g.rect(x + 184 + k * 25, y + 224 + row * 52, 19, 25);
      }
    }
  }
  if (i === FUEL) fuelBay(g, x, y);
  else if (i === GREEN) greenhouse(g, x, y, clock, state);
  else if (i === STORE) storage(g, x, y);
  else if (i === NAV) navigation(g, x, y);
  else if (i === SHIELDS) shieldControl(g, x, y);
}

/** The greenhouse: lamps, a water line, and four planters showing how far their crops have come. */
function greenhouse(g, rx, ry, clock, state) {
  g.color(84, 125, 92); g.fill(rx + 150, ry + 142, 560 - 300, 8);
  g.color(146, 205, 154); for (let x = rx + 165; x < rx + 560 - 140; x += 24) g.fill(x, ry + 144, 8, 3);
  for (let i = 0; i < 4; i++) {
    const x = rx + (i % 2 === 0 ? 38 : 560 - 130), y = ry + (i < 2 ? 144 : 322), grown = state.aboard.crop[i];
    if (state.systems.greenhouseOn) g.image(glow(130, 220, 150, 255, 90), x - 19, y - 55);
    g.color(EDGE); g.fill(x, y - 30, 92, 8);
    g.color(12, 18, 16); g.fill(x, y, 92, 54);
    g.color(110, 80, 56); g.fill(x + 4, y + 8, 84, 42);
    for (let k = 0; k < 4; k++) {
      const px = x + 14 + k * 20, tall = 4 + idiv(grown * (26 + k % 2 * 6), 100);
      g.color(70, 150, 76); g.fill(px, y + 40 - tall, 5, tall);
      g.color(110, 190, 100); for (let leaf = 6; leaf < tall; leaf += 8) { g.fill(px - 6, y + 40 - leaf, 7, 4); g.fill(px + 4, y + 36 - leaf, 7, 4); }
      if (grown >= 100) { g.color(235, 90, 70); g.oval(px - 3, y + 34 - tall, 11, 11); }
    }
    g.color(147, 161, 146); g.rect(x, y, 91, 53);
    g.label(grown >= 100 ? 'RIPE' : `${grown}%`, x + 46, y + 58, 1, grown >= 100 ? rgb(255, 220, 110) : '#fff');
  }
}

function crate(g, x, y, width, height) {
  g.color(12, 15, 18); g.fill(x, y, width, height);
  g.color(210, 210, 210); g.fill(x + 3, y + 3, width - 6, height - 6);
  g.color(236, 236, 236); g.rect(x + 3, y + 3, width - 7, height - 7);
  g.color(185, 185, 185); g.fill(x + 9, y + 9, width - 18, height - 18);
  g.color(183, 150, 90); g.fill(x + idiv(width, 2) - 2, y + 5, 4, height - 10);
  g.fill(x + 8, y + idiv(height, 2) - 2, width - 16, 4);
}

/** A side room: its furniture, with the finer things around it. */
export function side(g, kind, x, y, clock) {
  const accent = ACCENT[4];
  g.color(...accent); g.fill(x + 20, y + 28, 440, 6); g.fill(x + 20, y + 372, 440, 6);
  if (kind === 0) {
    g.color(150, 96, 100); g.fill(x + 190, y + 130, 100, 100); g.color(220, 190, 150); g.rect(x + 198, y + 138, 83, 83);
    for (let k = 0; k < 4; k++) cabinet(g, x + 100 + k * 74, y + 68, accent, clock, k);
  } else if (kind === 1) {
    g.color(EDGE); g.fill(x + 40, y + 66, 300, 44); g.color(STEEL); g.fill(x + 44, y + 70, 292, 36);
    for (let k = 0; k < 3; k++) { g.color(60, 60, 66); g.oval(x + 60 + k * 44, y + 74, 28, 28); g.color(240, 110, 60); g.ring(x + 66 + k * 44, y + 80, 16, 16); }
    g.color(255, 255, 255, 110); for (let k = 0; k < 4; k++) g.oval(x + 68 + k % 2 * 8, y + 66 - (idiv(clock, 2) + k * 11) % 30, 10, 10);
    g.color(EDGE); g.fill(x + 380, y + 62, 62, 100); g.color(STEEL); g.fill(x + 384, y + 66, 54, 92); g.color(SHADE);
    g.fill(x + 384, y + 98, 54, 3); g.fill(x + 390, y + 76, 4, 16); g.fill(x + 390, y + 108, 4, 24);
  } else if (kind === 2) {
    g.color(EDGE); g.fill(x + 150, y + 64, 180, 56); g.color('#fff'); g.fill(x + 154, y + 68, 172, 48);
    g.color(60, 90, 170);
    for (let k = 0; k < 5; k++) g.line(x + 164, y + 76 + k * 8, x + 190 + (k * 37) % 90, y + 76 + k * 8);
    g.ring(x + 286, y + 76, 28, 28); g.line(x + 300, y + 76, x + 300, y + 104);
  } else if (kind === 3) {
    for (let k = 0; k < 2; k++) { g.color(SHADE); g.fill(x + 300, y + 90 + k * 52, 150, 7); for (let c = 0; c < 4; c++) crate(g, x + 306 + c * 36, y + 60 + k * 52, 30, 30); }
    for (let k = 0; k < 12; k++) { if (k % 2 === 0) g.color(244, 204, 92); else g.color(EDGE); g.fill(x + 30 + k * 20, y + 352, 20, 10); }
  } else {
    for (let k = 0; k < 2; k++) {
      const sx = x + 40 + k * 340;
      g.color(EDGE); g.fill(sx, y + 90, 62, 118); g.color(SHADE); g.fill(sx + 4, y + 94, 54, 110);
      g.color('#fff'); g.oval(sx + 15, y + 100, 32, 32); g.fill(sx + 14, y + 134, 34, 48); g.fill(sx + 16, y + 182, 12, 20); g.fill(sx + 34, y + 182, 12, 20);
      g.color(60, 110, 170); g.oval(sx + 20, y + 106, 22, 18);
    }
  }
  fittings(g, kind, x, y, clock);
}

/** The fittings of a side room: bunks, a mess table, lab benches, cargo, the airlock door. */
function fittings(g, kind, x, y, clock) {
  if (kind === 0) {
    for (let k = 0; k < 4; k++) {
      const bx = x + 40 + (k % 2) * 260, by = y + 110 + idiv(k, 2) * 130;
      g.color(EDGE); g.fill(bx, by, 140, 78); g.color(STEEL); g.fill(bx + 4, by + 4, 132, 70);
      g.color('#fff'); g.fill(bx + 10, by + 12, 34, 54);
      g.color(...(k % 2 === 0 ? [90, 130, 200] : [180, 90, 100])); g.fill(bx + 50, by + 8, 80, 62);
    }
  } else if (kind === 1) {
    g.color(EDGE); g.fill(x + 120, y + 170, 240, 100); g.color(STEEL); g.fill(x + 126, y + 176, 228, 88);
    for (let k = 0; k < 4; k++) {
      g.color('#fff'); g.oval(x + 140 + k * 54, y + 196, 38, 38);
      g.color(...(k % 2 === 0 ? [230, 160, 70] : [120, 180, 90])); g.oval(x + 148 + k * 54, y + 204, 22, 22);
      g.color(164, 164, 164); g.fill(x + 142 + k * 54, y + 130, 34, 30); g.fill(x + 142 + k * 54, y + 280, 34, 30);
    }
  } else if (kind === 2) {
    for (let s = 0; s < 2; s++) {
      const bx = x + 40 + s * 240;
      g.color(EDGE); g.fill(bx, y + 150, 160, 70); g.color(STEEL); g.fill(bx + 4, y + 154, 152, 62);
      for (let k = 0; k < 4; k++) {
        g.color(247, 247, 247, 190); g.fill(bx + 22 + k * 32, y + 116, 16, 48);
        g.color(...(k % 2 === 0 ? [90, 220, 170] : [190, 120, 240]));
        g.fill(bx + 24 + k * 32, y + 140, 12, 22); g.fill(bx + 27 + k * 32, y + 136 - (idiv(clock, 3) + k * 9) % 18, 4, 4);
      }
      g.image(glow(120, 90, 240, 180, 80), bx + 20, y + 230);
      g.color(EDGE); g.oval(bx + 55, y + 250, 50, 50); g.color(110, 240, 190); g.oval(bx + 63, y + 258, 34, 34);
    }
  } else if (kind === 3) {
    for (let k = 0; k < 4; k++) crate(g, x + 40 + k * 62, y + 110, 58, 52);
    for (let k = 0; k < 3; k++) crate(g, x + 280 + (k % 2) * 62, y + 230 + idiv(k, 2) * 56, 58, 52);
    crate(g, x + 50, y + 240, 96, 90);
  } else {
    g.color(STEEL); g.oval(x + 140, y + 120, 200, 200);
    g.color(EDGE); g.oval(x + 156, y + 136, 168, 168);
    g.color(203, 203, 203); g.oval(x + 170, y + 150, 140, 140);
    g.color(EDGE); g.fill(x + 236, y + 150, 8, 140); g.fill(x + 170, y + 216, 140, 8);
    g.color(...(idiv(clock, 30) % 2 === 0 ? [255, 90, 70] : [120, 40, 36])); g.oval(x + 226, y + 96, 28, 18);
    for (let k = 0; k < 9; k++) { if (k % 2 === 0) g.color(244, 204, 92); else g.color(EDGE); g.fill(x + 150 + k * 20, y + 340, 20, 14); }
  }
}

function fuelBay(g, rx, ry) {
  for (let s = 0; s < 2; s++) {
    const x = s === 0 ? rx + 48 : rx + 560 - 108, y = ry + 145;
    g.color(13, 17, 20); g.fill(x, y, 60, 168);
    g.color(221, 221, 221); g.fill(x + 7, y + 8, 46, 148);
    g.color(243, 243, 243); g.fill(x + 13, y + 16, 7, 132);
    g.color(171, 171, 171); g.fill(x + 25, y + 20, 21, 123);
    g.color(232, 163, 82); g.fill(x + 25, y + 54, 21, 5); g.fill(x + 25, y + 104, 21, 5);
    g.color(195, 207, 204); g.fill(x + 15, y - 6, 30, 7);
  }
  g.color(183, 135, 71);
  g.fill(rx + 114, ry + 321, 42, 6);
  g.fill(rx + 560 - 156, ry + 321, 42, 6);
}

function storage(g, rx, ry) {
  for (const [dx, dy] of [[36, 142], [98, 142], [404, 142], [466, 142], [36, 244], [466, 244]]) crate(g, rx + dx, ry + dy, 58, 52);
  g.color(218, 218, 218); g.fill(rx + 198, ry + 157, 74, 42);
  g.color(54, 54, 54); g.fill(rx + 204, ry + 163, 62, 30);
  g.color(156, 190, 206); g.fill(rx + 210, ry + 169, 20, 3); g.fill(rx + 210, ry + 176, 44, 3);
}

function navigation(g, rx, ry) {
  const x = rx + 64, y = ry + 94, width = 560 - 128, height = 94;
  g.color(12, 17, 21); g.fill(x, y, width, height);
  g.color(167, 167, 167); g.rect(x, y, width - 1, height - 1);
  g.color(39, 39, 39); g.fill(x + 7, y + 7, width - 14, height - 14);
  g.color(154, 154, 154);
  for (let gx = x + 15; gx < x + width - 10; gx += 24) g.line(gx, y + 8, gx, y + height - 8);
  for (let gy = y + 15; gy < y + height - 8; gy += 20) g.line(x + 8, gy, x + width - 8, gy);
  g.color(209, 195, 121);
  g.fill(x + 28, y + 48, 5, 5); g.fill(x + width / 2, y + 26, 5, 5); g.fill(x + width - 42, y + 60, 5, 5);
  g.color(120, 194, 174);
  g.line(x + 30, y + 50, x + width / 2 + 2, y + 28);
  g.line(x + width / 2 + 2, y + 28, x + width - 40, y + 62);
  g.color(207, 207, 207); g.fill(rx + 72, ry + 246, 94, 38); g.fill(rx + 560 - 166, ry + 246, 94, 38);
  g.color(200, 200, 200); g.fill(rx + 80, ry + 253, 78, 4); g.fill(rx + 560 - 158, ry + 253, 78, 4);
}

function shieldControl(g, rx, ry) {
  const x = rx + 107, y = ry + 96;
  g.color(11, 17, 21); g.fill(x, y, 306, 96);
  g.color(163, 163, 163); g.rect(x, y, 305, 95);
  g.color(45, 45, 45); g.fill(x + 8, y + 8, 290, 80);
  g.color(68, 115, 126);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 9; col++) {
      const px = x + 16 + col * 31 + (row % 2) * 15, py = y + 20 + row * 25;
      g.line(px, py, px + 8, py - 7); g.line(px + 8, py - 7, px + 16, py);
      g.line(px + 16, py, px + 8, py + 7); g.line(px + 8, py + 7, px, py);
    }
  }
  g.color(127, 195, 207); g.fill(x + 24, y + 47, 7, 7); g.fill(x + 270, y + 47, 7, 7);
  g.color(209, 209, 209); g.fill(rx + 52, ry + 262, 58, 38); g.fill(rx + 560 - 110, ry + 262, 58, 38);
  g.color(206, 120, 118); g.fill(rx + 62, ry + 273, 38, 4); g.fill(rx + 560 - 100, ry + 273, 38, 4);
}
