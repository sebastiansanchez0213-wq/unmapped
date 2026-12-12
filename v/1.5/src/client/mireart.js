// Mire.paint: moss, mud, black water, dead trees, the lanterns, the engine, and the gloom.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/mire.js';
import { hash, noise } from '../sim/smallplanet.js';
import { mod } from '../sim/mathutil.js';
import { rgb } from './g.js';
import { pixels, scatter, sprite, shadow } from './planetdraw.js';
import { apart } from './apart.js';

const MUD = [rgb(58, 40, 24), rgb(50, 34, 20), rgb(66, 46, 28), rgb(44, 30, 18), rgb(84, 62, 40)];
const WATER = [rgb(30, 34, 22), rgb(36, 42, 26), rgb(24, 28, 18), rgb(70, 78, 56)];
const MOSS = [rgb(44, 50, 26), rgb(52, 60, 30), rgb(38, 42, 22), rgb(64, 72, 34)];
// a through l: swamp terrain, dead trees, lamps and lily pads
export const PAL = [rgb(20, 16, 10), rgb(70, 54, 40), rgb(60, 74, 36), rgb(90, 110, 50), rgb(255, 210, 110), rgb(60, 56, 50), rgb(70, 96, 50), rgb(150, 150, 96), rgb(236, 232, 220), rgb(220, 190, 60), rgb(220, 180, 150), rgb(50, 84, 40)];
export const PAD_ART = ['.llll.', 'llllll', 'lll.ll', '.llll.'];
export const REED_ART = ['d...d', 'd.d.d', 'd.d.d', 'ddddd', '.ddd.'];
export const TUSSOCK_ART = ['.d.d.d.', 'dcdcdcd', 'ccccccc', '.bbbbb.'];
export const TREE_A = ['b...b..b', '.b.b..b.', '..bb.b..', '...bbb..', '...bb...', '...bb...', '...bb...', '...bb...', '..bbbb..', '.b.bb.b.'];
export const TREE_B = ['..b.b.b..', 'b..bbb..b', '.bb.b.bb.', '...bbb...', '...bbb...', '..cbbbc..', '...bbb...', '..bbbbb..', '.bb.b.bb.'];
const LAMP_ART = ['..f..', '.fff.', 'feeef', 'feeef', 'fffff'];
const ENGINE_ART = ['ffffffffff', 'f..ff..ff.', 'ff.ffffff.', 'ffff..ffff', 'f..ffffff.', 'ffffffffff', '..f....f..'];

export function paintMire(g, ws, cx, cy, clock) {
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  pixels(g, 8, cx, cy, (i, j) => {
    const x = i * 8 + 4, y = j * 8 + 4, h = M.wet(x, y);
    if (h > 0.6) return MOSS[h < 0.62 ? 2 : hash(i, j, 531) > 0.88 ? 3 : noise(x / 90, y / 90, 532) > 0.6 ? 1 : 0];
    if (h < 0.42) {
      if (h > 0.405) return MUD[3];
      const ripple = Math.sin((x + y) / 40 + clock * 0.03 + noise(x / 300, y / 300, 533) * 5);
      return WATER[ripple > 0.97 && hash(Math.trunc(i / 3), j, 536) > 0.55 ? 3 : h < 0.33 ? 2 : ripple > 0.4 ? 1 : 0];
    }
    if (h > 0.58) return MUD[4];
    const n = noise(x / 70, y / 70, 534);
    return MUD[n > 0.68 ? 2 : n < 0.3 ? 1 : hash(i, j, 535) > 0.93 ? 3 : 0];
  });
  // bubbles in the mud, lily pads on the water, reeds at the edges
  scatter(130, 541, 0.5, 60, cx, cy, (x, y, h) => {
    const kind = M.ground(x, y);
    if (kind === 1) {
      const ph = Math.trunc((clock + h * 400) / 4) % 50;
      if (ph < 16) { g.color(98, 74, 50); g.ring(x - cx - Math.trunc(ph / 2), y - cy - Math.trunc(ph / 4), ph, ph / 2); }
    } else if (kind === 2 && h < 0.2) apart(`pad ${x},${y}`, () => sprite(g, PAD_ART, PAL, x - cx, y - cy, 5, h < 0.1));
    else {
      const w = M.wet(x, y);
      if (w > 0.5 && w < 0.66) apart(`reed ${x},${y}`, () => sprite(g, REED_ART, PAL, x - cx, y - cy, 5, h < 0.25));
    }
  });
  // tussocks
  scatter(180, 521, 0.3, 60, cx, cy, (x, y, h) => { if (M.ground(x, y) === 1) apart(`tussock ${x},${y}`, () => sprite(g, TUSSOCK_ART, PAL, x - cx, y + 14 - cy, 6, h < 0.5)); });
  // dead trees on the firm ground
  scatter(300, 511, 0.55, 260, cx, cy, (x, y, h) => {
    if (M.ground(x, y) !== 0 || Math.hypot(x - M.PAD.x, y - M.PAD.y) <= 250) return;
    apart(`dead tree ${x},${y}`, () => {
    shadow(g, x - cx, y - cy, 60);
    sprite(g, h < 0.17 ? TREE_B : TREE_A, PAL, x - cx, y + 6 - cy, 8, h < 0.08 || h > 0.25);
    });
  });
  M.LANTERN.forEach((l, i) => apart(`lantern ${i}`, () => {
    if (ws.lantern[i] || !on(l.x, l.y, 80)) return;
    const a = l.x - cx, b = l.y - cy;
    g.color(255, 200, 90, 40 + (clock % 40)); g.oval(a - 50, b - 40, 100, 70);
    sprite(g, LAMP_ART, PAL, a, b, 5);
    if (ws.held[i] > 0) {
      g.color(0, 0, 0, 180); g.fill(a - 24, b - 52, 48, 7);
      g.color(150, 255, 160); g.fill(a - 23, b - 51, Math.floor(46 * ws.held[i] / M.LANTERN_TICKS), 5);
    }
  }));
  if (!ws.fed && ws.stones < 5) {
    for (const s of ws.shards) {
      if (!on(s.x, s.y, 30)) continue;
      apart(`light ${ws.shards.indexOf(s)}`, () => {
      const a = Math.floor(s.x - cx), b = Math.floor(s.y - cy);
      g.color(190, 255, 120, 60); g.oval(a - 14, b - 12, 28, 20);
      g.color(220, 255, 150);
      for (let k = 0; k < 4; k++) g.fill(a - 8 + k * 4, b - 3, 4, 4);
      });
    }
  }
  const E = M.ENGINE;
  if (on(E.x, E.y, 300)) {
    const held = ws.lantern.filter(Boolean).length;
    for (let k = 0; k < 3; k++) {
      const x = E.x - 220 + k * 220 - cx, y = E.y - 260 + (k === 1 ? -40 : 0) - cy;
      if (ws.fed || held > k) { g.color(255, 200, 90, 50); g.oval(x - 60, y - 50, 120, 100); }
      apart(`great lamp ${k}`, () => sprite(g, LAMP_ART, PAL, x, y, 5));
    }
    apart('engine', () => {
    shadow(g, E.x - cx, E.y - cy, 190);
    sprite(g, ENGINE_ART, PAL, E.x - cx, E.y + 10 - cy, 12);
    });
  }
}

/** The mud or water over someone's legs, and their sinking bar. Drawn over the player standing at screen (x, y). */
export function overMire(g, player, x, y) {
  const sink = player.mire?.sink ?? 0;
  const inWater = !M.dry(player.x, player.y) && M.ground(player.x, player.y) === 2;
  if (inWater || sink > 0) {
    const wide = 40, high = 56;
    const depth = inWater ? 0.48 : 0.1 + 0.68 * Math.min(1, sink / M.SINK_MAX);
    const left = x - wide / 2, bottom = y + high / 2, surface = bottom - Math.trunc(high * depth);
    g.color(...(inWater ? [30, 34, 22, 238] : [58, 40, 24, 245]));
    g.fill(left, surface, wide, Math.max(0, bottom - surface));
    g.oval(left - 6, surface - 5, wide + 12, 10);
    g.color(...(inWater ? [116, 128, 86, 150] : [130, 102, 66, 150]));
    for (let k = 0; k < 3; k++) g.line(left + 3 + k * wide / 4, surface + (k % 2) * 2, left + wide / 4 + k * wide / 4, surface + (k % 2) * 2);
  }
  if (sink > 0) {
    g.color(0, 0, 0, 170); g.fill(x - 26, y + 34, 52, 6);
    g.color(...(sink > 150 ? [255, 90, 70] : [230, 190, 90])); g.fill(x - 25, y + 35, Math.floor(50 * sink / M.SINK_MAX), 4);
  }
}

/** Swamp gloom and low mist, round the player at screen (x, y). */
export function shadeMire(g, ws, x, y, clock) {
  for (let k = 0; k < 6; k++) {
    const fx = mod(Math.trunc(k * 811 + clock * (0.25 + k * 0.06)), 900) - 150, fy = mod(k * 523, 520) - 60;
    g.color(150, 150, 120, 16); g.oval(fx - 160, fy - 30, 340, 70);
  }
  const murk = g.ctx.createRadialGradient(x, y - 20, 0, x, y - 20, 460);
  murk.addColorStop(0, rgb(20, 18, 8, 0));
  murk.addColorStop(0.5, rgb(20, 18, 8, 70));
  murk.addColorStop(1, rgb(10, 10, 4, 200));
  g.ctx.fillStyle = murk;
  g.ctx.fillRect(0, 0, W, H);
}
