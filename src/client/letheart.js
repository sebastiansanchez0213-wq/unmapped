// Lethe.paint: ten kinds of ground, the things and rooms on it, candles, the shrine and the forgetting fog.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as L from '../sim/lethe.js';
import { hash, noise } from '../sim/smallplanet.js';
import { mod } from '../sim/mathutil.js';
import { rgb } from './g.js';
import { pixels, sprite, shadow, holdBar } from './planetdraw.js';
import { apart } from './apart.js';

const GROUND = [
  [[120, 14, 38], [108, 10, 32], [136, 24, 50], [92, 6, 26]], [[214, 196, 184], [196, 176, 166], [228, 214, 202]],
  [[34, 4, 14], [46, 8, 20], [24, 2, 8]], [[96, 12, 30], [168, 126, 60], [70, 6, 22]],
  [[112, 66, 44], [100, 56, 38], [66, 34, 24], [128, 80, 52]], [[232, 224, 204], [170, 150, 160], [214, 202, 180]],
  [[226, 214, 206], [120, 40, 56], [150, 130, 126]], [[124, 112, 116], [108, 98, 102], [160, 148, 150], [80, 70, 76]],
  [[74, 8, 30], [190, 90, 110], [236, 180, 180], [96, 14, 40]], [[46, 54, 92], [60, 72, 112], [150, 186, 210], [38, 44, 78]],
].map(list => list.map(c => rgb(...c)));

// a bone white, b bone shadow, c dark red, d black, e gold, f wood, g mirror blue, h pale pink, i flame
export const PAL = [rgb(244, 238, 224), rgb(186, 172, 160), rgb(70, 6, 22), rgb(16, 8, 10), rgb(214, 170, 70), rgb(96, 58, 38), rgb(150, 186, 210), rgb(236, 180, 180), rgb(255, 190, 80)];
export const ART = [
  ['aa.......aa', 'aaaaaaaaaaa', 'aa.......aa'], // a bone
  ['.aaaa.', 'aaaaaa', 'adaada', 'aaaaaa', '.abab.', '.aaaa.'], // a skull
  ['..a..', 'aaaaa', 'a.a.a', 'aaaaa', 'a.a.a', 'aaaaa', '..a..'], // ribs
  ['a..a..a', 'aaaaaaa', '.a.a.a.', 'aaaaaaa'], // a heap of bones
  ['ff...', 'ff...', 'ff...', 'fffff', 'f...f', 'f...f'], // a chair
  ['.eee.', 'eaaae', 'ea.ae', 'eaaae', '.fff.', '.fef.', '.fef.', '.fef.', '.fff.', 'ff.ff'], // a grandfather clock
  ['eeeee', 'eggge', 'egage', 'eggge', 'eggge', 'eeeee', '..f..', '.fff.'], // a mirror
  ['.hh.', 'hddh', '.hh.', 'cccc', 'cccc', '.a.a'], // a doll
  ['fffff', 'fdddf', 'fdddf', 'fdddf', 'fdddf', 'fdddf'], // a door to nowhere
  ['....a....', '..a.a.a..', '...aaa.a.', '.a..a.a..', '..a.a....', '...aa....', '....a....', '....a....', '...aaa...'], // a bone tree
  ['eeeeeee', 'ehhhhhe', 'ehcchhe', 'ehhhhhe', 'eeeeeee'], // a picture of someone
  ['.a.', 'aaa', '.a.', 'aaa', 'a.a', 'a.a', 'aaa'], // a statue
  ['.eee.', '..e..', '.aaa.', '..a..', '.aaa.', '.eee.'], // an hourglass
  ['aaaa.', 'abba.', 'aaaa.', '.aaaa', '.abba', '.aaaa'], // letters, unopened
  ['.fff.', 'ffdff', 'f...f', 'f...f', 'fffff', 'f.f.f', 'f...f'], // a rocking horse (more or less)
  ['..h..', '.hhh.', 'hhhhh', '..a..', '..a..', '.aa..'], // a lamp
  ['aaaaaaaaa', 'adadaadad', 'aaaaaaaaa', 'f.......f'], // piano keys
  ['.aaa.', 'aa.aa', '.aaa.', '..c..'], // a teacup
  ['f..........', 'faaa.......', 'faaacccccccf', 'ffffffffffff', 'f..........f'], // 18 a bed
  ['fffffffff', 'f.b...b.f', 'f.b...b.f', 'f.b...b.f', 'f.fffff.f', 'f.......f', 'f.......f'], // 19 a swing
  ['..e..', '.eee.', 'e.e.e', 'e.h.e', 'e.e.e', 'eeeee', '..f..', '..f..', '.fff.'], // 20 a birdcage
  ['fffffffff', '.f.....f.', '.f.....f.', '.f.....f.'], // 21 a table
  ['..aa...', 'fffffff', 'f.....f', 'f..fff.', 'f..f.f.'], // 22 a school desk
  ['.h.h.', 'hhihh', '.h.h.', '..c..', '..c..', '.cc..'], // 23 a flower
];
/** What turns up on each kind of ground. */
const BELONGS = [[4, 5, 6, 7, 8, 10, 12, 14, 15, 17], [0, 0, 1, 2, 3, 9], [6, 11, 12, 9], [4, 5, 15, 16, 10, 21], [4, 21, 18, 5, 10, 8],
  [13, 13, 12, 22], [17, 21, 4, 15], [1, 11, 9, 20], [23, 23, 23, 11, 19], [6, 23, 0]];
/** What stands in each room: [sprite, x, y] from the middle. */
const SET = [
  [[21, 0, 0], [4, -90, 5], [4, 90, 5], [17, -10, -26], [5, 150, -90], [10, -140, -100]],
  [[18, -60, -30], [15, 60, -40], [14, 80, 80], [7, -20, 70], [10, 0, -120]],
  [[22, -120, -40], [22, 0, -40], [22, 120, -40], [22, -120, 70], [22, 0, 70], [22, 120, 70], [5, 0, -140]],
  [[19, 0, 0], [23, -130, 40], [23, -90, 80], [23, 110, 50], [23, 140, -20], [9, -150, -70]],
  [[4, -140, 0], [4, -70, 0], [4, 0, 0], [4, 70, 0], [4, 140, 0], [5, 0, -110], [13, 40, 70]],
  [[8, 0, -90], [15, -100, -60], [10, 100, -90], [21, 110, 30], [17, 110, 4], [20, -120, 50]],
];
const SCRAP_ART = ['aaaaaa.', 'abbbbaa', 'aaaaaaa', 'abbbaaa', 'aaaaaaa', 'abbbbba', 'aaaaaaa'];
const CANDLE_ART = ['.aa.', '.aa.', '.aa.', '.aa.', '.aa.', 'aaaa', 'bbbb'];
const FLAME_ART = ['.i.', 'iii', '.i.'];
const SHRINE_ART = ['aaaaaaaaaaaaa', 'a.ccccccccc.a', 'a.ccccccccc.a', 'a.ccccccccc.a', 'a.ccccccccc.a', 'a.ccccccccc.a', 'aaaaaaaaaaaaa', '..bb.....bb..', '..bb.....bb..'];
const SHADE = [null, rgb(14, 2, 7, 50), rgb(14, 2, 7, 105), rgb(14, 2, 7, 165), rgb(14, 2, 7, 220), rgb(14, 2, 7)];
const FOG = 10;

/** 0 clear to 5 solid, for this far from a light that is clear to `near` and solid from `far`. */
const murk = (d, near, far) => (d <= near ? 0 : d >= far ? 5 : 1 + Math.trunc(4 * (d - near) / (far - near)));

export function paintLethe(g, ws, cx, cy, clock, viewer) {
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  const eye = viewer ?? { x: cx + W / 2, y: cy + H / 2 };
  const murkAt = (x, y) => {
    let m = murk(Math.hypot(x - eye.x, y - eye.y), L.CLEAR, L.DARK);
    for (let i = 0; i < 3 && m > 0; i++) if (ws.candle[i]) m = Math.min(m, murk(Math.hypot(x - L.CANDLE[i].x, y - L.CANDLE[i].y), L.GLOW_CLEAR, L.GLOW_DARK));
    return m;
  };

  pixels(g, 10, cx, cy, (i, j) => {
    const x = i * 10 + 5, y = j * 10 + 5;
    if (murkAt(x, y) === 5) return SHADE[5]; // nothing to work out where the fog is solid
    const kind = L.chunkType(ws, ...L.stretch(x, y)), c = GROUND[kind];
    const half = v => Math.trunc(v / 2), third = v => Math.trunc(v / 3);
    switch (kind) {
      case 1: return c[hash(half(i), half(j), 11) > 0.8 ? 1 : hash(i, j, 12) > 0.94 ? 2 : 0];
      case 2: return c[noise(x / 60, y / 60, 13) > 0.6 ? 1 : hash(i, j, 14) > 0.97 ? 2 : 0];
      case 3: { const a = mod(i + j, 12), b = mod(i - j, 12); return c[a === 0 || b === 0 ? 1 : (a < 6) === (b < 6) ? 0 : 2]; }
      case 4: { // planks, with seams and the odd knot
        const row = Math.floor(j / 4), shift = Math.trunc(hash(row, 0, 31) * 20);
        if (mod(j, 4) === 0 || mod(i + shift, 20) === 0) return c[2];
        return c[hash(i, j, 32) > 0.97 ? 2 : hash(row, Math.floor((i + shift) / 20), 33) > 0.6 ? 3 : hash(third(i), j, 34) > 0.8 ? 1 : 0];
      }
      case 5: return c[mod(j, 6) === 0 && hash(third(i), j, 35) > 0.3 ? 1 : noise(x / 90, y / 90, 36) > 0.62 ? 2 : 0]; // lines of writing
      case 6: return c[mod(i, 9) === 0 || mod(j, 9) === 0 ? 2 : (Math.floor(i / 9) + Math.floor(j / 9)) & 1 ? 1 : 0];
      case 7: return c[hash(i, j, 37) > 0.97 ? 2 : noise(x / 120, y / 120, 38) > 0.62 ? 1 : hash(i, j, 39) > 0.95 ? 3 : 0];
      case 8: return c[hash(half(i), half(j), 40) > 0.93 ? (hash(half(i), half(j), 41) > 0.5 ? 1 : 2) : noise(x / 100, y / 100, 42) > 0.6 ? 3 : 0];
      case 9: { const ripple = Math.sin(y / 22 + noise(x / 150, y / 150, 43) * 9); return c[ripple > 0.93 ? 2 : ripple > 0.6 ? 1 : ripple < -0.7 ? 3 : 0]; }
      default: { const fold = Math.sin(x / 70 + noise(x / 400, y / 400, 15) * 6); return c[fold > 0.85 ? 2 : fold < -0.85 ? 3 : hash(i, j, 16) > 0.96 ? 1 : 0]; }
    }
  });

  // the rooms on the stretches near the view
  const rooms = [], scraps = [];
  for (let j = Math.floor((cy - 450) / L.CHUNK); j <= Math.floor((cy + H + 450) / L.CHUNK); j++) {
    for (let i = Math.floor((cx - 450) / L.CHUNK); i <= Math.floor((cx + W + 450) / L.CHUNK); i++) {
      const place = L.placeOn(ws, i, j);
      if (place >= 0) rooms.push([L.middle(i, j), place]);
      else if (L.scrapOn(ws, i, j)) scraps.push(L.middle(i, j));
    }
  }

  // the things: each cell shows something that depends on how many times it has been forgotten
  for (let j = Math.floor((cy - 160) / L.CELL); j <= Math.floor((cy + H + 120) / L.CELL); j++) {
    for (let i = Math.floor((cx - 120) / L.CELL); i <= Math.floor((cx + W + 120) / L.CELL); i++) {
      const t = L.thingAt(ws, i, j);
      if (!t || murkAt(t.x, t.y - 30) === 5) continue;
      if (Math.hypot(t.x - L.PAD.x, t.y - L.PAD.y) < 180 || Math.hypot(t.x - L.SHRINE.x, t.y - L.SHRINE.y) < 200) continue;
      if (rooms.some(([m]) => Math.hypot(t.x - m.x, t.y - m.y) < 220)) continue; // a room keeps its own floor clear
      const belongs = BELONGS[L.chunkType(ws, ...L.stretch(t.x, t.y))];
      const art = ART[belongs[Math.floor(hash(i + t.ag * 5, j * 3 + t.ag, 24) * belongs.length)]];
      apart(`thing ${i},${j}`, () => {
      shadow(g, t.x - cx, t.y - cy, art[0].length * 6);
      sprite(g, art, PAL, t.x - cx, t.y - cy, 7, hash(i, j, t.ag) > 0.5);
      });
    }
  }
  for (const [m, place] of rooms) {
    if (!on(m.x, m.y, 260)) continue;
    g.color(255, 226, 206, 55); g.oval(m.x - cx - 230, m.y - cy - 190, 460, 330); // a pale patch, so the room reads
    g.color(255, 226, 206, 35); g.oval(m.x - cx - 180, m.y - cy - 150, 360, 250);
    for (const [kind, dx, dy] of SET[place]) {
      apart(`furniture ${m.x + dx},${m.y + dy}`, () => {
      shadow(g, m.x + dx - cx, m.y + dy - cy, ART[kind][0].length * 6);
      sprite(g, ART[kind], PAL, m.x + dx - cx, m.y + dy - cy, 7, dx > 0);
      });
    }
  }
  for (const m of scraps) {
    if (!on(m.x, m.y, 60)) continue;
    const bob = Math.trunc(Math.sin(clock * 0.07) * 6);
    g.color(150, 210, 255, 50 + clock % 40); g.oval(m.x - cx - 34, m.y - cy - 24, 68, 40);
    apart(`scrap ${m.x},${m.y}`, () => sprite(g, SCRAP_ART, PAL, m.x - cx, m.y + bob - cy, 6));
  }

  L.CANDLE.forEach((c, i) => {
    if (!on(c.x, c.y, 400)) return;
    const a = c.x - cx, b = c.y - cy;
    if (ws.candle[i]) {
      g.color(255, 200, 120, 34); g.oval(a - 420, b - 320, 840, 640);
      g.color(255, 210, 140, 30); g.oval(a - 200, b - 150, 400, 300);
    }
    apart(`candle ${i}`, () => {
    sprite(g, CANDLE_ART, PAL, a, b, 4);
    if (ws.candle[i]) sprite(g, FLAME_ART, PAL, a + (Math.trunc(clock / 6) % 2), b - 56, 4, Math.trunc(clock / 9) % 2 === 0);
    });
  });
  const S = L.SHRINE;
  if (on(S.x, S.y, 200)) {
    const a = S.x - cx, b = S.y - cy;
    apart('shrine', () => {
    sprite(g, SHRINE_ART, PAL, a, b + 10, 6);
    for (let i = 0; i < 3; i++) g.text(ws.name[i] ? L.NAMES[i] : '---', a - 34, b - 118 + i * 12, 1, ws.name[i] ? '#fff' : rgb(150, 120, 120));
    });
  }
  const boneOut = ws.candle.every(Boolean) && ws.carry < 0 && !ws.name.every(Boolean);
  if (boneOut && on(ws.bone.x, ws.bone.y, 40)) {
    g.color(255, 255, 255, 60 + (clock % 40) * 2); g.oval(ws.bone.x - cx - 30, ws.bone.y - cy - 34, 60, 44);
    apart('bone', () => sprite(g, ART[0], PAL, ws.bone.x - cx, ws.bone.y - cy, 14));
  }

  // darkness over everything out of reach, in big pixels, drawn a run at a time
  for (let b = 0; b < H; b += FOG) {
    let from = 0, shade = -1;
    for (let a = 0; a <= W; a += FOG) {
      const m = a < W ? murkAt(cx + a + FOG / 2, cy + b + FOG / 2) : -1;
      if (m === shade) continue;
      if (shade > 0) { g.color(SHADE[shade]); g.fill(from, b, a - from, FOG); }
      from = a;
      shade = m;
    }
  }

  // what still shows through the fog, faintly: unlit candles, the shrine, a name, a scrap of memory
  const glimmer = (x, y, colour) => {
    if (!on(x, y, 20) || murkAt(x, y) < 3) return;
    const a = Math.floor(x - cx), b = Math.floor(y - cy), r = 3 + Math.trunc(clock / 20) % 2;
    g.color(...colour, 45); g.oval(a - r * 4, b - r * 4, r * 8, r * 8);
    g.color(...colour); g.fill(a - r, b - r, r * 2, r * 2);
  };
  L.CANDLE.forEach((c, i) => { if (!ws.candle[i]) glimmer(c.x, c.y - 30, [255, 200, 120]); });
  glimmer(S.x, S.y - 40, [244, 238, 224]);
  if (boneOut) glimmer(ws.bone.x, ws.bone.y - 20, [255, 255, 255]);
  for (const m of scraps) glimmer(m.x, m.y, [150, 210, 255]);

  L.CANDLE.forEach((c, i) => holdBar(g, c.x - cx, c.y - cy, ws.held[i] / L.CANDLE_TICKS));
  if (ws.selfT > 0 && on(S.x, S.y, 200)) { g.color('#fff'); g.fill(S.x - cx - 40, S.y - cy - 140, ws.selfT / 3, 5); }
}

/** The red edges, and how long the name you hold has left. */
export function shadeLethe(g, ws) {
  g.color(60, 0, 10, 40); g.fill(0, 0, W, 14); g.fill(0, H - 14, W, 14);
  if (ws.carry >= 0) { g.color(244, 238, 224); g.fill(W / 2 - 40, 23, Math.trunc(80 * ws.carryT / L.HOLD_FOR), 3); }
}

export const bannerLethe = ws => (ws.carry >= 0 ? `HOLDING: ${L.NAMES[ws.carry]}` : null);
