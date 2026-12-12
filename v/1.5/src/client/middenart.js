// Midden.paint: the rubbish mountains, the junk, fans, cores, the compactor, the fog and the STINK meter.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/midden.js';
import { hash, noise } from '../sim/smallplanet.js';
import { mod } from '../sim/mathutil.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { cachedPixels, scatter, sprite, shadow, holdBar } from './planetdraw.js';
import { apart } from './apart.js';

const FLOOR = [rgb(38, 44, 28), rgb(32, 38, 24), rgb(44, 50, 32), rgb(30, 34, 22)];
const HILL_RGB = [[24, 34, 18], [30, 40, 22], [38, 48, 28], [48, 58, 34], [18, 24, 14]];
const HILL = HILL_RGB.map(c => rgb(...c));
/** Rubbish colours, pulled most of the way toward the dump's dark green. */
const JUNK_RGB = [[120, 52, 46], [52, 84, 110], [150, 146, 120], [70, 110, 58], [150, 120, 46], [34, 34, 30], [96, 64, 90]]
  .map(([r, g, b]) => [Math.trunc((r + 84) / 4), Math.trunc((g + 108) / 4), Math.trunc((b + 60) / 4)]);
const JUNK = JUNK_RGB.map(c => rgb(...c));
// java.awt.Color's darker() and brighter()
const JUNK_DARK = JUNK_RGB.map(c => rgb(...c.map(v => Math.trunc(v * 0.7))));
const JUNK_LIGHT = JUNK_RGB.map(c => rgb(...c.map(v => Math.min(255, Math.trunc(Math.max(v, 3) / 0.7)))));
const WET = [rgb(18, 26, 18), rgb(24, 32, 22), rgb(30, 38, 24)];

// a dark junk, b rust, c dull white, d blue, e green glass, f grey metal, g glow, h yellow
const PAL = [rgb(34, 36, 30), rgb(120, 60, 40), rgb(170, 166, 146), rgb(54, 86, 120), rgb(70, 120, 70), rgb(96, 100, 104), rgb(110, 240, 190), rgb(200, 170, 50)];
const JUNK_ART = [
  ['.aaaa.', 'aaffaa', 'af..fa', 'aaffaa', '.aaaa.'], // a tyre
  ['..aa..', '.aaaa.', 'aaaaaa', 'aaaaaa', '.aaaa.'], // a bin bag
  ['.e.', '.e.', 'eee', 'eee', 'eee'], // a bottle
  ['ffffff', 'faaaaf', 'fadada', 'faaaaf', 'ffffff', '.f..f.'], // a dead telly
  ['ccccc', 'c...c', 'ccccc', 'c.f.c', 'c...c', 'c...c', 'ccccc'], // a fridge
  ['b....b', 'bbbbbb', 'bdddbb', 'bbbbbb', 'b....b'], // a sofa
  ['.bbb.', 'bbbbb', 'fffff', 'bbbbb', 'bbbbb', '.bbb.'], // a barrel
  ['ffff.', 'f..f.', 'ffffff', 'a....a'], // a pram
  ['hhhh', 'hbbh', 'hhhh'], // a crate
  ['dd.dd', 'ddddd', '.ddd.'], // a boot
];
const CORE_ART = ['.ff.', 'fggf', 'fggf', 'fggf', '.ff.'];
const COMPACTOR_ART = ['fffffffffff', 'faaaaaaaaaf', 'faaaaaaaaaf', 'fffffffffff', 'fhfhfhfhfhf', 'fffffffffff', 'ff.......ff'];

function groundAt(i, j) {
  const x = i * 8 + 4, y = j * 8 + 4, h = M.height(x, y);
  const jh = hash(Math.trunc(i / 2), Math.trunc(j / 2), 303);
  if (h > 0.6) {
    if (h < 0.615) return HILL[4]; // the foot of the heap: a dark rim
    const lit = h - M.height(x - 60, y - 60); // light from the top left
    let band = lit < -0.004 ? 1 : lit > 0.004 ? 4 : 0;
    if (h > 0.7 && band !== 4) band = band === 1 ? 3 : 2;
    if (hash(i, j, 304) > 0.72) {
      const k = Math.floor(hash(Math.trunc(i / 2), j, 309) * JUNK.length);
      return band === 4 ? JUNK_DARK[k] : band >= 2 ? JUNK_LIGHT[k] : JUNK[k];
    }
    return HILL[band];
  }
  if (jh > 0.72) return JUNK[Math.floor(hash(Math.trunc(i / 2), Math.trunc(j / 2), 305) * JUNK.length)];
  if (h > 0.56) return HILL[4];
  if (M.soggy(x, y, h)) return WET[hash(Math.trunc(i / 3), Math.trunc(j / 3), 315) > 0.72 ? 2 : hash(i, j, 316) > 0.5 ? 1 : 0];
  return FLOOR[hash(i, j, 306) > 0.7 ? 1 : noise(x / 120, y / 120, 307) > 0.6 ? 2 : hash(i, j, 308) > 0.95 ? 3 : 0];
}

export function paintMidden(g, ws, cx, cy, clock) {
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  cachedPixels(g, 'midden', 8, cx, cy, groundAt);
  // big rubbish lying about in the valleys
  scatter(180, 311, 0.72, 80, cx, cy, (x, y, h, i, j) => {
    if (M.height(x, y) > 0.55) return;
    apart(`junk ${x},${y}`, () => {
    const art = JUNK_ART[Math.floor(h * JUNK_ART.length)];
    shadow(g, x - cx, y - cy, art[0].length * 4);
    sprite(g, art, PAL, x - cx, y - cy, 5, hash(i, j, 312) > 0.5);
    });
  });
  M.FAN.forEach((f, n) => apart(`fan ${n}`, () => {
    if (!on(f.x, f.y, 400)) return;
    const a = Math.floor(f.x - cx), b = Math.floor(f.y - cy) - 60;
    if (ws.fan[n]) { g.color(190, 235, 200, 26); g.oval(a - 380, b - 300, 760, 640); }
    g.color(50, 54, 60); g.fill(a - 8, b, 16, 60); g.oval(a - 44, b - 44, 88, 88);
    g.color(...(ws.fan[n] ? [190, 230, 210] : [110, 104, 96]));
    const angle = ws.fan[n] ? clock * 0.35 : 0.5;
    for (let k = 0; k < 3; k++) {
      const q = angle + k * 2.094;
      g.poly([a, a + Math.trunc(Math.cos(q) * 38), a + Math.trunc(Math.cos(q + 0.7) * 32)], [b, b + Math.trunc(Math.sin(q) * 38), b + Math.trunc(Math.sin(q + 0.7) * 32)]);
    }
    holdBar(g, f.x - cx, f.y - cy, ws.fanHeld[n] / M.FAN_TICKS);
  }));
  M.CORE.forEach((c, n) => apart(`core ${n}`, () => {
    if (ws.core[n] || !on(c.x, c.y, 60)) return;
    const a = c.x - cx, b = c.y - cy;
    g.color(120, 255, 200, 60 + (clock % 40) * 2); g.oval(a - 30, b - 40, 60, 50);
    sprite(g, CORE_ART, PAL, a, b, 5);
    holdBar(g, a, b, ws.coreHeld[n] / M.CORE_TICKS);
  }));
  const C = M.COMPACTOR;
  if (on(C.x, C.y, 260)) {
    apart('compactor', () => {
    const a = C.x - cx, b = C.y - cy;
    sprite(g, COMPACTOR_ART, PAL, a, b + 10, 14);
    const jaw = ws.crushed ? Math.trunc(Math.abs(Math.sin(clock * 0.08)) * 30) : 0;
    g.color(200, 170, 40); g.fill(a - 110, b - 150 + jaw, 220, 20);
    g.shadowed('COMPACTOR', a - textWidth('COMPACTOR') / 2, b - 186, 1, '#fff');
    });
  }
}

/** The wet rubbish over someone's legs, and their sinking bar. */
export function overMidden(g, player, x, y) {
  const sink = player.midden?.sink ?? 0;
  if (!(sink > 0 || M.soggy(player.x, player.y))) return;
  const wide = 40, high = 56;
  const depth = sink > 0 ? 0.12 + 0.68 * Math.min(1, sink / M.SINK_MAX) : 0.38;
  const left = x - wide / 2, bottom = y + high / 2, surface = bottom - Math.trunc(high * depth);
  g.color(18, 26, 18, 244); g.fill(left, surface, wide, Math.max(0, bottom - surface));
  g.oval(left - 6, surface - 5, wide + 12, 10);
  g.color(100, 128, 72, 150);
  for (let k = 0; k < 3; k++) g.line(left + 3 + k * wide / 4, surface + (k % 2) * 2, left + wide / 4 + k * wide / 4, surface + (k % 2) * 2);
  if (sink > 0) {
    g.color(0, 0, 0, 170); g.fill(x - 26, y + 40, 52, 6);
    g.color(...(sink > 150 ? [255, 90, 70] : [190, 210, 100])); g.fill(x - 25, y + 41, Math.floor(50 * sink / M.SINK_MAX), 4);
  }
}

/** The fog that closes round you, thinner by a fan, and your STINK meter. */
export function shadeMidden(g, ws, x, y, clock, player) {
  const me = player.midden;
  const clean = M.fresh(ws, player.x, player.y);
  for (let k = 0; k < 7; k++) {
    const fx = mod(Math.trunc(k * 977 + clock * (0.4 + k * 0.1)), 900) - 150, fy = mod(Math.trunc(k * 613 + clock * 0.15), 600) - 100;
    g.color(40, 66, 24, clean ? 20 : 46); g.oval(fx - 120, fy - 50, 260, 110);
  }
  if (clean) { g.color(20, 36, 14, 70); g.fill(0, 0, W, H); } else {
    const fog = g.ctx.createRadialGradient(x, y - 20, 0, x, y - 20, 520);
    fog.addColorStop(0, rgb(24, 40, 16, 40));
    fog.addColorStop(0.35, rgb(24, 40, 16, 96));
    fog.addColorStop(1, rgb(10, 18, 6, 240));
    g.ctx.fillStyle = fog;
    g.ctx.fillRect(0, 0, W, H);
  }
  g.color(0, 0, 0, 180); g.fill(W / 2 - 62, H - 48, 124, 10);
  g.color(150, 210, 60); g.fill(W / 2 - 60, H - 46, Math.trunc(120 * Math.min(100, me?.stink ?? 0) / 100), 6);
  g.shadowed('STINK', W / 2 - 94, H - 46, 1, '#fff');
  if (me?.flash > 0) { g.color(0, 0, 0, Math.min(220, me.flash * 12)); g.fill(0, 0, W, H); }
}
