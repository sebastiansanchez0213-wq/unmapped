// Heaven after the end: Pip, the friends, the world stars, the golden feathers, the bells, Mirth and Woe, and what
// lies there to be taken. Pointed, chunky shapes, like the rest of Empyrean.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as V from '../sim/heaven.js';
import { paintMask, paintMaster, paintHat, maskGrid, tentacle, NECK } from './puppetart.js';
import { drawWings } from './worngear.js';
import { TAKES } from '../sim/story.js';
import { pixelled } from './pixelled.js';
import { rgb } from './g.js';
import { apart } from './apart.js';

const PIP_W = 76, PIP_H = 70;
let pip = null;
const pipPicture = () => (pip ??= Object.assign(new Image(), { src: 'assets/pip.png' }));

const poly = (g, colour, points) => {
  g.color(...colour);
  g.poly(points.map(p => p[0]), points.map(p => p[1]));
};
const diamond = (g, x, y, rx, ry, colour) => poly(g, colour, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]]);
function star(g, x, y, r, colour) {
  const points = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, far = i % 2 ? r * 0.32 : r;
    points.push([x + Math.cos(a) * far, y + Math.sin(a) * far]);
  }
  poly(g, colour, points);
}
const feather = (g, x, y, s) => {
  poly(g, [150, 110, 30], [[x - 2 * s, y + 9 * s], [x - 4 * s, y - 2 * s], [x + 3 * s, y - 11 * s], [x + 5 * s, y - 1 * s], [x + 1 * s, y + 7 * s]]);
  poly(g, [255, 220, 110], [[x - 1 * s, y + 6 * s], [x - 2.6 * s, y - 2 * s], [x + 2.4 * s, y - 8.5 * s], [x + 3.6 * s, y - 1 * s]]);
  poly(g, [255, 250, 214], [[x - 2 * s, y + 10 * s], [x + 2.6 * s, y - 8 * s], [x - 0.6 * s, y + 7 * s]]);
};
const SOULS = [[255, 214, 120], [150, 220, 255], [200, 170, 255], [160, 240, 190], [255, 170, 190]];

// They are not set at a place beside you: each makes its own way after you, hurrying when left behind and hanging
// back once it is near, one closer than the other (only for drawing).
const trails = [null, null];
const CLOSE = [90, 140], PACE = [2.6, 1.9]; // how near each comes, and how quickly it takes up the gap (a second)
function trail(i, viewer) {
  const now = performance.now(), aim = { x: viewer.x, y: viewer.y - 54 };
  const m = (trails[i] ??= { x: aim.x + (i ? CLOSE[i] : -CLOSE[i]), y: aim.y, at: now });
  const dt = Math.min(0.1, (now - m.at) / 1000), dx = aim.x - m.x, dy = aim.y - m.y, d = Math.hypot(dx, dy);
  m.at = now;
  if (d > 1800) Object.assign(m, { x: aim.x - dx / d * 700, y: aim.y - dy / d * 700 }); // whisked far off: they turn up from that side
  else if (d > CLOSE[i]) {
    const step = Math.min(d - CLOSE[i], (d - CLOSE[i]) * PACE[i] * dt);
    m.x += dx / d * step;
    m.y += dy / d * step;
  }
  const other = trails[1 - i]; // and they give each other room
  if (other) {
    const ox = m.x - other.x, oy = m.y - other.y, apart = Math.hypot(ox, oy) || 1;
    if (apart < 80) { m.x += (ox || (i ? 1 : -1)) / apart * (80 - apart) * dt * 3; m.y += oy / apart * (80 - apart) * dt * 3; }
  }
  return m;
}

export function paintHeaven(screen, ws, cx, cy, clock, viewer, deeds) {
  const g = pixelled(screen, -Math.round(cx), -Math.round(cy), 3); // a grid that stays put on the ground
  const s = V.sky(ws);
  const on = (x, y, pad = 140) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;

  // the world stars, in two rows under the gates
  V.STARS.forEach(([x, y], i) => apart(`world star ${i}`, () => {
    if (!on(x, y)) return;
    const name = V.WORLD_NAMES[i], lit = s.stars.includes(name), a = x - cx, b = y - cy;
    diamond(g, a, b + 18, 34, 11, [196, 160, 70, 120]);
    if (lit) star(g, a, b - 30, 30 + Math.sin(clock * 0.07 + i) * 4, [255, 236, 150, 90]);
    star(g, a, b - 30, 22, lit ? [232, 170, 40] : [160, 150, 130]);
    star(g, a, b - 30, 12, lit ? [255, 252, 220] : [200, 194, 180]);
    g.label(name.toUpperCase(), a, b + 28, 1, rgb(140, 100, 30));
  }));
  if (s.stars.length === V.STARS.length) { // every star lit: they wheel over the gates
    for (let i = 0; i < V.STARS.length; i++) {
      const a = clock * 0.006 + i * Math.PI * 2 / V.STARS.length;
      const x = V.GATES.x + Math.cos(a) * 430, y = V.GATES.y - 330 + Math.sin(a) * 120;
      if (on(x, y)) star(g, x - cx, y - cy, 12, [255, 214, 90, 230]);
    }
  }

  // friends: each a small bright soul with a name
  for (const f of V.friends(ws, deeds)) {
    const [x, y] = f.at;
    if (!on(x, y)) continue;
    apart(`friend ${f.id}`, () => {
    const a = x - cx, b = y - cy + Math.sin(clock * 0.04 + f.i) * 5, colour = f.forgiven ? SOULS[f.i % SOULS.length] : [150, 140, 150];
    diamond(g, a, y - cy + 22, 22, 7, [120, 100, 50, 80]);
    diamond(g, a, b - 12, 22, 34, [...colour, 90]);
    diamond(g, a, b - 12, 15, 25, colour);
    diamond(g, a, b - 20, 8, 10, [255, 255, 250]);
    for (const side of [-1, 1]) { g.color(60, 40, 30); g.fill(a + side * 4 - 1, b - 22, 3, 5); }
    g.label(f.name, a, b - 64, 1, rgb(120, 80, 20));
    if (!s.greeted.includes(f.id)) star(g, a, b - 80, 7, [255, 196, 40]);
    });
  }

  // Pip
  const [px, py] = V.PIP;
  if (on(px, py)) {
    apart('pip', () => {
    const image = pipPicture(), a = Math.round(px - cx), b = Math.round(py - cy);
    diamond(g, a, b + 2, 30, 8, [120, 100, 50, 90]);
    if (image.complete && image.naturalWidth) g.ctx.drawImage(image, (16 + Math.trunc(clock / 20) % 2) * PIP_W, PIP_H, PIP_W, PIP_H, a - PIP_W / 2, b - PIP_H + 6, PIP_W, PIP_H);
    g.label('PIP', a, b - PIP_H - 8, 1, rgb(120, 80, 20));
    });
  }

  // the five bells on their beam
  const [bx0, by0] = V.BELLS[0], [bx4] = V.BELLS[4], ringing = V.shining(ws);
  if (on(bx0 + 240, by0, 600)) {
    g.color(150, 110, 50);
    g.fill(bx0 - cx - 60, by0 - cy - 130, bx4 - bx0 + 120, 14);
    for (const end of [bx0 - 56, bx4 + 44]) g.fill(end - cx, by0 - cy - 130, 12, 150);
    V.BELLS.forEach(([x, y], i) => apart(`bell ${i}`, () => {
      const a = x - cx, b = y - cy - 70, lit = ringing === i, swing = lit ? Math.sin(clock * 0.8) * 8 : 0;
      g.color(120, 90, 40); g.fill(a - 2, b - 46, 4, 20);
      if (lit) star(g, a + swing, b + 4, 66, [255, 255, 200, 150]);
      poly(g, [110, 76, 20], [[a - 9 + swing, b - 30], [a + 9 + swing, b - 30], [a + 22 + swing, b + 14], [a + 34 + swing, b + 28], [a - 34 + swing, b + 28], [a - 22 + swing, b + 14]]);
      poly(g, lit ? [255, 252, 220] : [232, 182, 60], [[a - 6 + swing, b - 25], [a + 6 + swing, b - 25], [a + 17 + swing, b + 14], [a + 27 + swing, b + 23], [a - 27 + swing, b + 23], [a - 17 + swing, b + 14]]);
      diamond(g, a + swing * 1.6, b + 36, 7, 9, [110, 76, 20]);
      g.label(String(i + 1), a, y - cy + 6, 2, rgb(150, 110, 40));
    }));
  }

  // Mirth and Woe: by their bells, or coming after you once the song is theirs again
  V.MASKS.forEach(([x, y], i) => {
    const follow = s.sung && viewer;
    const size = follow ? 0.5 : 1; // half as big when they come along, so as not to fill the view
    const at = follow ? trail(i, viewer) : { x, y };
    const mx = at.x + (follow ? Math.sin(clock * 0.03 + i * 3) * 9 : 0);
    const my = at.y + Math.sin(clock * 0.05 + i * 2) * 8 * size;
    if (!on(mx, my)) return;
    apart(`mask ${i}`, () => {
    const s2 = 1.5 * size, hung = maskGrid(screen, mx - cx, my - cy, s2);
    NECK.forEach(([dx, dy], k) => { // they keep their tentacles, only dangling now
      const ax = mx - cx + dx * size, ay = my - cy + dy * size;
      const bx = ax + ((k - 1.5) * 34 + Math.sin(clock * 0.015 + k * 1.7 + i) * 7) * size;
      tentacle(hung, ax, ay, bx, ay + 116 * size, 3 * size, clock + k * 20 + i * 40, size);
    });
    paintMask(g, mx - cx, my - cy, s2, i === 1);
    });
  });

  // golden feathers
  V.FEATHERS.forEach(([x, y], i) => {
    if (s.feathers.includes(i) || !on(x, y)) return;
    const a = x - cx, b = y - cy;
    diamond(g, a, b + 20, 20, 6, [120, 100, 50, 80]);
    star(g, a, b - 6, 40 + Math.sin(clock * 0.08 + i) * 8, [255, 226, 120, 70]);
    feather(g, a, b - 8 + Math.sin(clock * 0.05 + i) * 6, 3);
  });

  // below the gates until you choose: his face and hat on one stone, a pair of wings on the other
  if (ws.won && !ws.took) {
    for (const [what, [x, y]] of Object.entries(TAKES)) {
      if (!on(x, y)) continue;
      const a = x - cx, b = y - cy, bob = Math.round(Math.sin(clock * 0.05 + x) * 5);
      diamond(g, a, b + 14, 52, 16, [120, 100, 50, 110]);
      poly(g, [150, 130, 100], [[a - 30, b - 8], [a + 30, b - 8], [a + 24, b + 14], [a - 24, b + 14]]);
      poly(g, [200, 182, 146], [[a - 34, b - 14], [a + 34, b - 14], [a + 30, b - 6], [a - 30, b - 6]]);
      star(g, a, b - 46 + bob, 54, [255, 230, 140, 60]);
      if (what === 'mask') {
        paintMaster(screen, a, b - 40 + bob, 0.8);
        paintHat(screen, a, b - 52 + bob, 1.6);
      } else drawWings(screen, a, b - 40 + bob, 0.9, Math.sin(clock * 0.07) * 0.6);
      g.label(what === 'mask' ? 'HIS MASK AND HAT (E)' : 'THE WINGS (E)', a, b + 30, 1, rgb(120, 76, 20));
    }
  }
}

/** A small gold arrow round you toward the nearest feather still lying out of sight. */
export function hudHeaven(screen, ws, viewer) {
  const g = pixelled(screen, 0, 0, 3);
  const s = V.sky(ws);
  let best = null, near = Infinity;
  V.FEATHERS.forEach(([x, y], i) => {
    const d = Math.hypot(x - viewer.x, y - viewer.y);
    if (!s.feathers.includes(i) && d < near) [best, near] = [[x, y], d];
  });
  g.label(`FEATHERS ${s.feathers.length}/${V.FEATHERS.length}`, W - 90, H - 28, 1, rgb(150, 100, 20));
  if (!best || near < 380) return;
  const a = Math.atan2(best[1] - viewer.y, best[0] - viewer.x), x = W / 2 + Math.cos(a) * 120, y = H / 2 + Math.sin(a) * 100;
  feather(g, x, y, 1.6);
  poly(g, [190, 130, 30], [[x + Math.cos(a) * 30, y + Math.sin(a) * 30], [x + Math.cos(a + 0.5) * 17, y + Math.sin(a + 0.5) * 17], [x + Math.cos(a - 0.5) * 17, y + Math.sin(a - 0.5) * 17]]);
}
