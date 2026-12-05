// The big ones of Derma, in the same hard square pixels as the four hunters.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as R from '../sim/dermabrutes.js';
import { flesh, bone, eye, teeth, lump, poly } from './dermabeastart.js';
import { pixelled } from './pixelled.js';

const DARK = [62, 18, 30], SKIN = [200, 112, 108], PALE = [232, 160, 150], FOLD = [150, 66, 78], NAIL = [246, 214, 206];
const MOUTH = [66, 6, 20], TONGUE = [206, 60, 86], BRISTLE = [84, 50, 38], HORN = [244, 234, 204], HOT = [236, 90, 90];

const stick = (g, colour, a, b, from, to) => { bone(g, DARK, a, b, from + 5, to + 5); bone(g, colour, a, b, from, to); };
const warn = b => (b.mode === 'windup' || b.mode === 'gape' || b.mode === 'paw') && b.timer % 8 < 4;

/** A fist as tall as you are twice over, walking on its knuckles. */
function knuckle(g, b, x, y, look, clock) {
  const walking = b.mode === 'walk' || b.mode === 'idle';
  const rise = b.mode === 'windup' ? Math.min(46, (40 - b.timer) * 2) : b.mode === 'slam' || b.mode === 'stuck' ? -22 : 0;
  const skin = warn(b) ? HOT : SKIN;
  if (b.mode === 'slam') for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    bone(g, DARK, [x + Math.cos(a) * 80, y + Math.sin(a) * 52], [x + Math.cos(a) * R.SLAM, y + Math.sin(a) * R.SLAM * 0.7], 7, 1);
  }
  for (let i = 0; i < 4; i++) { // the four knuckles it stands on
    const fx = x - 60 + i * 40, step = walking ? Math.sin(clock * 0.14 + i * 1.6) * 10 : 0;
    stick(g, skin, [x - 36 + i * 24, y - 70 - rise], [fx + step * 0.4, y - 34 - Math.max(0, step)], 20, 18);
    stick(g, skin, [fx + step * 0.4, y - 34 - Math.max(0, step)], [fx + step, y + 2 - Math.max(0, step)], 17, 13);
    poly(g, NAIL, [[fx + step - 11, y - 6], [fx + step + 11, y - 6], [fx + step + 8, y + 8], [fx + step - 8, y + 8]]);
  }
  flesh(g, x, y - 90 - rise, 76, 52, 21, clock, skin);
  stick(g, FOLD, [x - b.face * 56, y - 96 - rise], [x - b.face * 96, y - 58 - rise], 18, 10); // the thumb
  for (let i = -1; i <= 1; i++) bone(g, FOLD, [x + i * 26 - 18, y - 118 - rise], [x + i * 26 + 18, y - 122 - rise], 3, 3);
  eye(g, x + b.face * 26, y - 88 - rise, 17, look[0], look[1], b.mode === 'stuck' ? 0.3 : 1, [200, 40, 30]);
  eye(g, x - b.face * 8, y - 74 - rise, 8, look[0], look[1], clock % 140 < 8 ? 0 : 1);
}

/** A mound as wide as a house door and a half, with one mouth and a very long tongue. */
function gulper(g, b, x, y, look, clock, ax, ay) {
  const out = b.mode === 'lash' || b.mode === 'slack';
  const open = b.mode === 'gape' ? 1 : out ? 0.8 : 0.25 + 0.1 * Math.sin(clock * 0.07);
  flesh(g, x, y - 20, 104, 40, 41, clock * 0.5, [170, 84, 92]);
  flesh(g, x, y - 62, 78, 62, 43, clock, warn(b) ? HOT : SKIN);
  for (let i = 0; i < 7; i++) { // eyes round the top
    const a = Math.PI * (0.12 + i * 0.127);
    eye(g, x - Math.cos(a) * 62, y - 66 - Math.sin(a) * 50, i % 2 ? 6 : 10, look[0], look[1], (clock + i * 31) % 150 < 8 ? 0 : 1);
  }
  teeth(g, x, y - 46, 46, 8 + 32 * open, 14, 0);
  if (!out) return;
  const tx = ax, ty = ay, droop = b.mode === 'slack' ? 1 : 0;
  let from = [x, y - 42];
  for (let i = 1; i <= 9; i++) {
    const u = i / 9, at = [x + (tx - x) * u + Math.sin(i * 1.7 + clock * 0.2) * 5 * droop, y - 42 + (ty - y + 36) * u - (1 - droop) * Math.sin(u * Math.PI) * 50];
    stick(g, TONGUE, from, at, 15 - i, 14 - i);
    from = at;
  }
  lump(g, from[0], from[1], 17, 12, DARK, 3, 0, 8);
  lump(g, from[0], from[1], 12, 8, TONGUE, 3, clock, 8);
}

/** Bristled, humped, with two horns of nail. */
function bull(g, b, x, y, look, clock) {
  const run = b.mode === 'charge', dazed = b.mode === 'dazed', f = b.face;
  const bob = run ? Math.abs(Math.sin(clock * 0.7)) * 7 : b.mode === 'paw' ? Math.sin(clock * 1.4) * 3 : 0;
  const going = run ? 0.8 : b.mode === 'walk' || b.mode === 'idle' ? 0.12 : 0;
  for (let i = 0; i < 4; i++) {
    const fx = x - 56 + i * 36, step = Math.sin(clock * going + i * 1.9) * (run ? 18 : 8);
    stick(g, FOLD, [fx, y - 48 - bob], [fx + step, y + 4 - Math.max(0, step)], 13, 8);
  }
  for (let i = 0; i < 17; i++) { // the bristles, laid back when it runs
    const u = i / 16, root = [x - 74 + u * 148, y - 62 - bob - Math.sin(u * Math.PI) * 40];
    bone(g, BRISTLE, root, [root[0] - f * (run ? 34 : 8) + Math.sin(clock * 0.1 + i) * 3, root[1] - (run ? 14 : 34)], 4, 1);
  }
  flesh(g, x, y - 60 - bob, 80, 44, 51, clock, warn(b) ? HOT : SKIN);
  const hx = x + f * 78, hy = y - 50 - bob + (b.mode === 'paw' || run ? 16 : 0) + (dazed ? 22 : 0);
  flesh(g, hx, hy, 34, 30, 53, clock, PALE);
  for (const dy of [-18, 14]) stick(g, HORN, [hx + f * 18, hy + dy], [hx + f * 62, hy + dy - 16], 9, 1);
  teeth(g, hx + f * 16, hy + 12, 14, 8, 8, 0);
  eye(g, hx + f * 6, hy - 8, 10, look[0], look[1], dazed ? 0.25 : 1, [200, 40, 30]);
  if (dazed) for (let k = 0; k < 3; k++) {
    const a = clock * 0.14 + k * 2.1;
    poly(g, [255, 226, 90], [[hx + Math.cos(a) * 30 - 6, hy - 44 + Math.sin(a) * 9], [hx + Math.cos(a) * 30, hy - 52 + Math.sin(a) * 9], [hx + Math.cos(a) * 30 + 6, hy - 44 + Math.sin(a) * 9], [hx + Math.cos(a) * 30, hy - 38 + Math.sin(a) * 9]]);
  }
}

const DRAW = { knuckle, gulper, bull };

export function standingBrutes(screen, ws, cx, cy, clock, viewer) {
  const g = pixelled(screen, -cx, -cy, 4), look = viewer ? [viewer.x - cx, viewer.y - cy - 20] : [W / 2, H / 2];
  return (ws.brutes ?? [])
    .filter(b => b.x - cx > -480 && b.y - cy > -480 && b.x - cx < W + 480 && b.y - cy < H + 480)
    .map(b => ({
      id: `brute ${ws.brutes.indexOf(b)}`,
      y: b.y,
      draw: () => {
        const x = b.x - cx, y = b.y - cy;
        if (b.mode === 'dead') {
          for (let i = 0; i < 9; i++) bone(g, DARK, [x, y], [x + Math.cos(i * 0.7) * 90, y + Math.sin(i * 0.7) * 46], 6, 1);
          flesh(g, x, y, 60, 26, 12, 0, [168, 110, 112]);
          eye(g, x - 14, y - 4, 10, x, y, 0);
          return;
        }
        lump(g, x, y + 6, 78, 16, [60, 20, 30, 80], 4, 0);
        DRAW[b.kind](g, b, x, y, look, clock, b.aim[0] - cx, b.aim[1] - cy);
        if (b.mode === 'gape') bone(g, [150, 20, 36, 150], [x, y - 30], [b.aim[0] - cx, b.aim[1] - cy], 4, 2); // where it means to hit
        if (R.soft(b)) { // strike now
          const up = clock % 30 < 15 ? 0 : 6;
          poly(g, [255, 226, 90], [[x - 14, y - 190 - up], [x + 14, y - 190 - up], [x, y - 168 - up]]);
        }
        if (b.hurt > 14 && b.hurt % 4 < 2) lump(g, x, y - 60, 76, 64, [255, 255, 255, 150], 3, clock);
      },
    }));
}