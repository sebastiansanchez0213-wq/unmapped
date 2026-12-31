// The curios on screen: five sorts, dressed for each planet, in hard square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as C from '../sim/curios.js';
import { WORLDS } from '../sim/worlds.js';
import { rgb } from './g.js';
import { pixelled } from './pixelled.js';
import { textWidth } from './pixeltext.js';
import * as D from './dermafolk.js'; // (Derma's own)

const CELL = 3;
const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(x, y, w, h); };
const poly = (g, colour, points) => { g.color(...colour); g.poly(points.map(p => p[0]), points.map(p => p[1])); };
const dark = (c, k = 0.55) => c.map(v => Math.round(v * k));

const LOOK = {
  Derma: { main: [214, 128, 118], second: [150, 66, 78], glow: [255, 236, 220] },
  Lethe: { main: [140, 52, 74], second: [90, 54, 40], glow: [255, 214, 150] },
};

/** (x, y) is its foot; `on` is how many ticks of its act are left. */
const DRAW = {
  launch(g, x, y, c, name, clock, on) {
    const squash = on > 0 ? 12 : 0;
    if (name === 'Lethe') { // a swing under a frame
      for (const dx of [-60, 54]) box(g, c.second, x + dx, y - 150, 9, 150);
      box(g, c.second, x - 60, y - 156, 123, 9);
      const sway = Math.sin(clock * (on > 0 ? 0.3 : 0.04)) * (on > 0 ? 40 : 9);
      for (let k = 0; k < 14; k++) for (const dx of [-24, 21]) box(g, [214, 196, 160], x + dx + sway * k / 14, y - 147 + k * 8, 3, 8);
      box(g, [200, 70, 90], x - 30 + sway, y - 39, 60, 9);
    } else { // a vent in a mound
      poly(g, dark(c.main), [[x - 54, y], [x - 24, y - 39], [x + 24, y - 39], [x + 54, y]]);
      poly(g, c.main, [[x - 42, y - 6], [x - 18, y - 39], [x + 18, y - 39], [x + 42, y - 6]]);
      box(g, [30, 16, 20], x - 18, y - 45, 36, 12);
      for (let k = 0; k < (on > 0 ? 12 : 3); k++) {
        const u = (clock * (on > 0 ? 6 : 1) + k * 23) % 90;
        box(g, [...c.glow, 200 - u * 2], x - 18 + (k * 17) % 36 + Math.sin(u * 0.1 + k) * 9, y - 48 - u * (on > 0 ? 2 : 1), 9, 9);
      }
    }
  },
  door(g, x, y, c, name, clock) {
    const glow = 120 + Math.sin(clock * 0.07) * 60;
    if (name === 'Derma') { // a mouth in a hump
      poly(g, dark(c.main), [[x - 66, y], [x - 48, y - 72], [x - 18, y - 96], [x + 18, y - 96], [x + 48, y - 72], [x + 66, y]]);
      poly(g, c.main, [[x - 54, y - 3], [x - 39, y - 69], [x - 15, y - 87], [x + 15, y - 87], [x + 39, y - 69], [x + 54, y - 3]]);
    } else { // a door and its frame, with nothing round it
      box(g, c.second, x - 42, y - 126, 84, 126); box(g, c.main, x - 33, y - 117, 66, 117);
      box(g, [236, 200, 90], x + 18, y - 60, 9, 9);
    }
    const w = name === 'Derma' ? 60 : 42, top = name === 'Lethe' ? 108 : 66;
    box(g, [12, 6, 14], x - w / 2, y - top, w, top - 6);
    for (let k = 0; k < 4; k++) box(g, [...c.glow, glow - k * 28], x - w / 2 + 6 + k * 3, y - top + 12 + ((clock + k * 17) % (top - 30)), 3, 6);
    if (name === 'Derma') for (let k = -2; k <= 2; k++) { box(g, [244, 236, 208], x + k * 12 - 3, y - 66, 6, 12); box(g, [244, 236, 208], x + k * 12 - 3, y - 18, 6, 12); }
  },
  gift(g, x, y, c, name, clock, on) {
    if (name === 'Lethe') { // a well with a little roof
      box(g, dark([150, 140, 156]), x - 42, y - 45, 84, 45); box(g, [150, 140, 156], x - 39, y - 45, 78, 36);
      for (let k = -2; k <= 2; k++) box(g, dark([150, 140, 156]), x + k * 15, y - 42, 3, 33);
      box(g, [20, 30, 60], x - 33, y - 51, 66, 9);
      for (const dx of [-36, 30]) box(g, c.second, x + dx, y - 105, 6, 60);
      poly(g, c.main, [[x - 54, y - 99], [x, y - 138], [x + 54, y - 99]]);
    } else { // a blister
      const fat = Math.sin(clock * 0.05) * 3 - (on > 0 ? 18 : 0);
      poly(g, dark(c.main), [[x - 48, y], [x - 36, y - 45 - fat], [x, y - 60 - fat], [x + 36, y - 45 - fat], [x + 48, y]]);
      poly(g, [246, 196, 180], [[x - 39, y - 3], [x - 30, y - 39 - fat], [x, y - 51 - fat], [x + 30, y - 39 - fat], [x + 39, y - 3]]);
      box(g, [255, 240, 232], x - 18, y - 42 - fat, 12, 12);
    }
    if (on > 0) for (let k = 0; k < 8; k++) {
      const u = (150 - on) + k * 4;
      box(g, [255, 224, 100, Math.max(0, 255 - u * 2)], x - 36 + k * 11, y - 60 - u * 1.4 + (k % 3) * 8, 9, 9);
    }
  },
  guide(g, x, y, c, name, clock, on) {
    const spin = on > 0 ? Math.floor(clock / 3) % 4 : 0;
    box(g, dark(c.second), x - 6, y - 111, 12, 111);
    if (name === 'Derma') { // a finger as tall as you
      box(g, dark(c.main), x - 18, y - 126, 36, 126); box(g, c.main, x - 15, y - 123, 30, 123);
      box(g, c.main, x - 9, y - 135, 18, 12); box(g, [246, 214, 206], x - 9, y - 132, 18, 21);
      for (const dy of [-84, -45]) box(g, dark(c.main, 0.8), x - 15, y + dy, 30, 4);
    } else { // a weathervane: a bird on an arrow
      const dir = spin < 2 ? 1 : -1;
      box(g, [214, 170, 80], x - 42, y - 117, 84, 6);
      poly(g, [214, 170, 80], [[x + dir * 42, y - 129], [x + dir * 63, y - 114], [x + dir * 42, y - 99]]);
      poly(g, c.main, [[x - 24, y - 120], [x - 6, y - 150], [x + 12, y - 144], [x + 27, y - 150], [x + 15, y - 120]]);
    }
  },
  show(g, x, y, c, name, clock, on) {
    const t = on > 0 ? C.SHOW - on : 0, beat = on > 0 ? Math.floor(clock / 8) % 2 * 6 : 0;
    if (name === 'Derma') { // a lump that yawns
      const wide = on > 0 ? 18 + Math.sin(t * 0.04) * 15 : 4;
      poly(g, dark(c.main), [[x - 60, y], [x - 42, y - 66], [x, y - 84], [x + 42, y - 66], [x + 60, y]]);
      poly(g, c.main, [[x - 48, y - 3], [x - 33, y - 60], [x, y - 75], [x + 33, y - 60], [x + 48, y - 3]]);
      box(g, [70, 10, 22], x - 21, y - 36 - wide / 2, 42, Math.max(4, wide));
      for (const dx of [-27, 18]) box(g, [30, 10, 16], x + dx, y - 57, 12, on > 0 ? 3 : 9);
    } else { // a music box with a dancer
      box(g, dark(c.second), x - 45, y - 39, 90, 39); box(g, c.second, x - 42, y - 42, 84, 30); box(g, [214, 170, 80], x - 45, y - 27, 90, 6);
      const turn = on > 0 ? Math.floor(clock / 6) % 4 : 0, face = turn < 2 ? 1 : -1;
      box(g, [244, 236, 228], x - 6, y - 87, 12, 30); box(g, [244, 236, 228], x - 6, y - 102, 12, 12);
      poly(g, [240, 150, 180], [[x - 24, y - 54], [x - 6, y - 72], [x + 6, y - 72], [x + 24, y - 54]]);
      box(g, [244, 236, 228], x + face * 6 - (face < 0 ? 15 : 0), y - 84 - (turn % 2) * 12, 15, 6);
      box(g, [214, 170, 80], x - 3, y - 54, 6, 12);
    }
    if (on > 0) for (let k = 0; k < 6; k++) { // notes, going up
      const u = (t * 1.6 + k * 33) % 200, nx = x - 60 + k * 24 + Math.sin(u * 0.05 + k) * 12;
      box(g, [255, 230, 150, 255 - u], nx, y - 120 - u, 9, 9); box(g, [255, 230, 150, 255 - u], nx + 6, y - 141 - u, 3, 24);
    }
  },
};

const TOP = { launch: 110, door: 150, gift: 150, guide: 170, show: 140 };

export function standingCurios(name, screen, ws, cx, cy, clock, viewer, keep) {
  const spec = WORLDS[name], c = LOOK[name], on = ws.curio?.on ?? {}, nobody = { x: -9999, y: -9999 };
  return C.curiosIn(name, spec.pad, cx - 120, cy - 220, cx + W + 120, cy + H + 220)
    .filter(t => !keep?.touches(t.x, t.y, 40, 50) && !spec.solid(ws, t.x, t.y, nobody) && !spec.solid(ws, t.x, t.y - 30, nobody))
    .map(t => ({
      id: `curio ${t.key}`,
      y: t.y,
      draw: () => {
        const x = Math.round(t.x - cx), y = Math.round(t.y - cy);
        const left = Math.max(0, (on[t.key] ?? 0) - clock), top = name === 'Derma' ? D.OVER[t.sort] : TOP[t.sort];
        if (name === 'Derma') D.drawCurio(screen.ctx, t.sort, t.x, t.y, cx, cy, clock, left, viewer);
        else box(screen, [0, 0, 0, 60], x - 48, y - 4, 96, 10);
        if (name !== 'Derma') DRAW[t.sort](pixelled(screen, x, y, CELL), x, y, c, name, clock, left);
        if (viewer && Math.hypot(viewer.x - t.x, viewer.y - t.y) < 240) {
          const text = `${C.CURIOS[name][t.sort]}  (E)`;
          box(screen, [16, 10, 20, 200], x - textWidth(text) / 2 - 4, y - top - 3, textWidth(text) + 8, 13);
          screen.text(text, x - textWidth(text) / 2, y - top, 1, rgb(255, 236, 170));
        }
      },
    }));
}