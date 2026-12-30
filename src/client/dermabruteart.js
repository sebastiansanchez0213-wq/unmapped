// The big ones of Derma, in the same hard square pixels as the four hunters.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as R from '../sim/dermabrutes.js';
import { bone, lump, poly } from './dermabeastart.js';
import * as P from './dermabeastdots.js';
import { pixelled } from './pixelled.js';

const DARK = [38, 14, 30], TONGUE = [190, 52, 78], LIGHT = [236, 124, 136];

const warn = b => (b.mode === 'windup' || b.mode === 'gape' || b.mode === 'paw') && b.timer % 8 < 4;

let CTX = null, CX = 0, CY = 0; // the bodies are kept pictures (dermabeastdots.js); what moves is drawn over them
const put = (p, x, y) => P.stand(CTX, p, x, y, CX, CY);
const pace = (b, clock) => (b.mode === 'walk' ? Math.floor(clock * 0.09) % 4 : b.mode === 'idle' ? Math.floor(clock * 0.03) % 4 : 0);

/** A fist as tall as you are twice over, walking on its knuckles. */
function knuckle(g, b, x, y, look, clock) {
  if (b.mode === 'slam') for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    bone(g, DARK, [x + Math.cos(a) * 80, y + Math.sin(a) * 52], [x + Math.cos(a) * R.SLAM, y + Math.sin(a) * R.SLAM * 0.7], 7, 1);
  }
  const pose = b.mode === 'windup' ? 4 : b.mode === 'slam' || b.mode === 'stuck' ? 5 : pace(b, clock);
  put(P.knuckle(pose, b.face < 0 ? -1 : 1, warn(b) ? 1 : 0), x, y);
}

/** A mound as wide as a house door and a half, with one mouth and a very long tongue. */
function gulper(g, b, x, y, look, clock, ax, ay) {
  const out = b.mode === 'lash' || b.mode === 'slack';
  put(P.gulper(b.mode === 'gape' ? 3 : out ? 2 : Math.sin(clock * 0.07) > 0.3 ? 1 : 0, warn(b) ? 1 : 0), x, y);
  if (!out) return;
  const droop = b.mode === 'slack' ? 1 : 0, my = y - 80, pts = [[x, my]];
  for (let i = 1; i <= 9; i++) {
    const v = i / 9;
    pts.push([x + (ax - x) * v + Math.sin(i * 1.7 + clock * 0.2) * 5 * droop, my + (ay - 6 - my) * v - (1 - droop) * Math.sin(v * Math.PI) * 50]);
  }
  for (const [colour, more, up] of [[DARK, 5, 0], [TONGUE, 0, 0], [LIGHT, -9, 4]]) for (let i = 1; i < 10; i++) bone(g, colour, [pts[i - 1][0], pts[i - 1][1] - up], [pts[i][0], pts[i][1] - up], 16 - i + more, 15 - i + more);
  const [tx, ty] = pts[9];
  lump(g, tx, ty, 18, 13, DARK, 3, 0, 8); lump(g, tx, ty, 13, 9, TONGUE, 3, 0, 8); lump(g, tx - 3, ty - 3, 6, 3, LIGHT, 3, 0, 8);
}

/** Bristled, humped, with two horns of nail. */
function bull(g, b, x, y, look, clock) {
  const run = b.mode === 'charge', dazed = b.mode === 'dazed', f = b.face < 0 ? -1 : 1;
  const pose = b.mode === 'paw' ? 4 : dazed ? 5 : run ? Math.floor(clock * 0.28) % 4 : pace(b, clock);
  put(P.bull(pose, f, warn(b) ? 1 : 0, run ? 1 : 0), x + (b.mode === 'paw' ? Math.round(Math.sin(clock * 1.4)) * 4 : 0), y);
  const hx = x + f * 100, hy = y - 60;
  if (dazed) for (let k = 0; k < 3; k++) {
    const a = clock * 0.14 + k * 2.1, sx = hx + Math.cos(a) * 30, sy = hy - 44 + Math.sin(a) * 9;
    poly(g, [255, 226, 90], [[sx - 6, sy], [sx, sy - 8], [sx + 6, sy], [sx, sy + 6]]);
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
        CTX = screen.ctx; CX = cx; CY = cy;
        if (b.mode === 'dead') {
          put(P.husk(7), x, y);
          return;
        }
        lump(g, x, y + 6, 78, 16, [60, 20, 30, 80], 4, 0);
        DRAW[b.kind](g, b, x, y, look, clock, b.aim[0] - cx, b.aim[1] - cy);
        if (b.mode === 'gape') bone(g, [150, 20, 36, 150], [x, y - 30], [b.aim[0] - cx, b.aim[1] - cy], 4, 2); // where it means to hit
        if (R.soft(b)) { // strike now
          const up = (clock % 30 < 15 ? 0 : 6) + (b.kind === 'gulper' ? 44 : 0);
          poly(g, [255, 226, 90], [[x - 14, y - 190 - up], [x + 14, y - 190 - up], [x, y - 168 - up]]);
        }
        if (b.hurt > 14 && b.hurt % 4 < 2) lump(g, x, y - 60, 76, 64, [255, 255, 255, 150], 3, clock);
      },
    }));
}