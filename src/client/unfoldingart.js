// How the Unfolding looks (sim/unfolding.js): a real hypercube, turned in two planes of four dimensions at once and
// thrown down onto the screen, all in square pixels. Drawn on tesseronart's half-size canvas.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as U from '../sim/unfolding.js';
import { rgb } from './g.js';

const hue = w => {
  const f = n => {
    const k = (n + w * 3.6 / 60) % 6;
    return Math.round(255 * (1 - 0.65 * Math.max(0, Math.min(1, Math.min(k, 4 - k)))));
  };
  return [f(5), f(3), f(1)];
};

/** A line of square blocks. */
function line(g, x0, y0, x1, y1, size) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / Math.max(1, size / (size > 6 ? 3 : 1))));
  for (let i = 0; i <= n; i++) g.fill(Math.round(x0 + (x1 - x0) * i / n - size / 2), Math.round(y0 + (y1 - y0) * i / n - size / 2), size, size);
}

/** The sixteen corners and thirty-two edges. `open` pulls the cells apart. */
function hypercube(g, cx, cy, size, a1, a2, colour, thick, open = 0) {
  const p = [];
  for (let i = 0; i < 16; i++) {
    const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, w = i & 8 ? 1 : -1;
    const x2 = x * Math.cos(a1) - w * Math.sin(a1), w2 = x * Math.sin(a1) + w * Math.cos(a1);
    const y2 = y * Math.cos(a2) - z * Math.sin(a2), z2 = y * Math.sin(a2) + z * Math.cos(a2);
    const k = 1 / (2.6 - w2), k2 = 1 / (2.4 - z2 * k), out = 1 + open * (w > 0 ? 0.9 : 0.3);
    p.push([cx + x2 * k * k2 * size * 2.6 * out, cy + y2 * k * k2 * size * 2.6 * out, w]);
  }
  for (let i = 0; i < 16; i++) {
    for (let bit = 0; bit < 4; bit++) {
      const j = i ^ (1 << bit);
      if (j < i || (open > 0.4 && bit === 3)) continue;
      g.color(8, 4, 20, 200); line(g, p[i][0], p[i][1] + 1, p[j][0], p[j][1] + 1, thick + 1);
      g.color(...colour); line(g, p[i][0], p[i][1], p[j][0], p[j][1], thick);
    }
  }
  g.color(255, 255, 255, colour[3] ?? 255);
  for (const [x, y] of p) g.fill(Math.round(x) - thick, Math.round(y) - thick, thick * 2, thick * 2);
}

/** A small cube standing at a spot (half-size units). */
function cube(g, x, y, r, colour) {
  g.color(...colour);
  const d = Math.round(r / 2);
  for (const [dx, dy] of [[0, 0], [d, -d]]) {
    g.fill(x - r + dx, y - r + dy, r * 2, 2); g.fill(x - r + dx, y + r + dy, r * 2 + 2, 2);
    g.fill(x - r + dx, y - r + dy, 2, r * 2); g.fill(x + r + dx, y - r + dy, 2, r * 2);
  }
  for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) line(g, x + dx, y + dy, x + dx + d, y + dy - d, 2);
}

export function paintUnfold(g, ws, at, W, clock, shrine) {
  const b = ws.unfold;
  if (!b) return;
  const [sx, sy] = shrine, [X, Y] = at(sx, sy);
  // the edge of its space
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2 + clock * 0.003, [x, y] = at(sx + Math.cos(a) * U.ARENA, sy + Math.sin(a) * U.ARENA);
    g.color(...hue((i * 100 / 72 + clock * 0.3) % 100), 190); g.fill(x - 3, y - 3, 6, 6);
  }
  if (b.state === 'spokes') {
    b.spokes.forEach(([, w], k) => {
      const a = U.spokeAngle(b, k), off = Math.abs(W - w), mine = off < U.SPOKE_W, live = b.t > U.SPOKE_WARN;
      const [x0, y0] = at(sx + Math.cos(a) * 70, sy + Math.sin(a) * 70), [x1, y1] = at(sx + Math.cos(a) * U.ARENA, sy + Math.sin(a) * U.ARENA);
      if (mine) {
        g.color(...hue(w), live ? 230 : 70 + (b.t % 12 < 6 ? 60 : 0)); line(g, x0, y0, x1, y1, Math.round(U.SPOKE_HALF));
        if (live) { g.color(255, 255, 255, 230); line(g, x0, y0, x1, y1, 6); }
      } else if (off < 40) { // out of your slice: its shadow
        g.color(...hue(w), 110 - off * 2); line(g, x0, y0, x1, y1, 3);
      }
    });
  }
  for (const [x, y, w, age] of b.cubes) {
    const off = Math.abs(W - w), mine = off < U.CUBE_W, [px, py] = at(x, y), half = U.CUBE_HALF / 2;
    if (age < U.CUBE_WARN) {
      g.color(...(mine ? [255, 70, 110] : hue(w)), mine ? 130 + (age % 10 < 5 ? 100 : 0) : 70);
      g.fill(px - half, py - half, half * 2, 2); g.fill(px - half, py + half - 2, half * 2, 2);
      g.fill(px - half, py - half, 2, half * 2); g.fill(px + half - 2, py - half, 2, half * 2);
      if (off < 30) cube(g, px, py - Math.round((U.CUBE_WARN - age) * 2.2), half - 6, [...hue(w), mine ? 255 : 90]);
    } else if (off < 30) {
      cube(g, px, py - 8, half, [255, 255, 255, mine ? 255 : 90]);
      if (mine) { g.color(...hue(w), 140); g.fill(px - half, py - half, half * 2, half * 2); }
    }
  }
  // the thing itself, high over the shrine
  const up = b.state === 'rise' ? Math.min(1, b.t / U.RISE) : b.state === 'death' ? Math.max(0, 1 - b.t / U.DEATH) : 1;
  const hurtShake = b.state === 'turn' || b.state === 'death' ? (clock % 4 < 2 ? 4 : -4) : 0;
  const cy = Y - 56 - Math.round(Math.sin(clock * 0.03) * 6), cx = X + hurtShake;
  g.color(0, 0, 0, 70); g.fill(X - Math.round(50 * up), Y - 6, Math.round(100 * up), 12);
  const spin = b.state === 'open' ? 0.006 : 0.016 + b.hits * 0.006;
  const colour = [...hue((clock * 0.35) % 100), Math.round(255 * Math.max(0.15, up))];
  hypercube(g, cx, cy, 16 + 70 * up, clock * spin, clock * spin * 0.7 + 0.6, colour, 3, b.state === 'death' ? b.t / U.DEATH * 2 : 0);
  hypercube(g, cx, cy, (16 + 70 * up) * 0.5, -clock * spin * 1.7, clock * spin, [...hue((clock * 0.35 + 50) % 100), Math.round(230 * up)], 2);
  if (b.state === 'planes') {
    for (const [w, age] of b.planes) {
      if (Math.abs(W - w) >= U.BAND) continue;
      const live = age >= U.PLANE_WARN, c = live ? [255, 255, 255] : hue(w);
      g.color(...c, live ? 210 : Math.min(150, age * 1.5));
      const gap = live ? 8 : Math.max(10, 40 - age / 3), step = Math.round(gap);
      for (let x = (clock * 2) % step; x < VIEW_W / 2; x += step) g.fill(Math.round(x), 0, live ? 3 : 1, VIEW_H / 2);
      for (let y = (clock * 2) % step; y < VIEW_H / 2; y += step) g.fill(0, Math.round(y), VIEW_W / 2, live ? 3 : 1);
    }
  }
  if (b.core) {
    const [x, y, w] = b.core, off = Math.abs(W - w), [px, py] = at(x, y);
    const pulse = Math.round(Math.sin(clock * 0.2) * 2);
    if (off < 7) {
      cube(g, px, py - 16, 12 + pulse, [255, 255, 255]);
      g.color(...hue(w)); g.fill(px - 7, py - 23, 14, 14);
      g.color(255, 255, 255); g.fill(px - 3, py - 19, 6, 6);
    } else cube(g, px, py - 16, 9, [...hue(w), 120]);
    g.label(off < 7 ? 'E' : `W ${w}`, px, py - 44, 1, '#fff');
  }
}

/** Its band of dots on the W-scale. `dot(w)` gives the x of a W. */
export function scaleUnfold(g, b, dot, top, wide) {
  const mark = (w, band, colour) => { g.color(...colour); g.fill(dot(w) - Math.round(band * wide / 100), top + 9, Math.round(band * 2 * wide / 100), 4); };
  for (const [w, age] of b.planes) mark(w, U.BAND, [255, 70, 110, age >= U.PLANE_WARN - 30 && age % 8 < 4 ? 255 : 170]);
  for (const [, w] of b.spokes) mark(w, U.SPOKE_W, [255, 150, 220, 150]);
  for (const [, , w, age] of b.cubes) if (age < U.CUBE_WARN) { g.color(255, 120, 160); g.fill(dot(w) - 1, top + 14, 3, 3); }
  if (b.core) {
    const x = dot(b.core[2]);
    g.color(0, 0, 0); g.fill(x - 5, top - 11, 11, 11);
    g.color(255, 255, 255); g.fill(x - 3, top - 9, 7, 7);
  }
}

export function hudUnfold(g, b, player) {
  g.label('THE UNFOLDING', VIEW_W / 2 + 60, 28, 1, rgb(220, 240, 255));
  for (let k = 0; k < U.HITS; k++) {
    g.color(20, 10, 30, 220); g.fill(VIEW_W / 2 - 40 + k * 51, 40, 47, 9);
    g.color(...(k >= b.hits ? hue(k * 25) : [60, 54, 70])); g.fill(VIEW_W / 2 - 39 + k * 51, 41, 45, 7);
  }
  for (let k = 0; k < 5; k++) {
    g.color(0, 0, 0); g.fill(VIEW_W / 2 - 40 + k * 14, 54, 11, 10);
    g.color(...(k < (player.cubeHp ?? 5) ? [255, 230, 120] : [70, 60, 80])); g.fill(VIEW_W / 2 - 39 + k * 14, 55, 9, 8);
  }
  if (player.hurtT > 50) { g.color(255, 60, 90, (player.hurtT - 50) * 6); g.fill(0, 0, VIEW_W, VIEW_H); }
}
