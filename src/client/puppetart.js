// The Puppet Master: his great stage on the map, the fight (his theatre and the three worlds he throws you back to),
// its warnings and attacks, and heaven's gates for afterwards. Nothing in it is round, and everything has a dark outline.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as P from '../sim/puppet.js';
import { hash } from '../sim/smallplanet.js';
import { G, rgb } from './g.js';
import { pixelled } from './pixelled.js';
import { textWidth } from './pixeltext.js';
import { WORLDS } from '../sim/worlds.js';
import { PAD as TEMPUS_PAD } from '../sim/tempus.js';
import { RING } from '../sim/osseonmap.js';
import { BLACK } from '../sim/gambit.js';
import { groundTempus } from './tempusart.js';
import { groundOsseon, drawFight } from './osseonart.js';
import { paintGambit } from './gambitart.js';
import { paintTime, skyTime, threeBar } from './pauseart.js';
import { paintKing, paintKingGround } from './shokkingart.js';
import { BugDesktop } from './bugdesktop.js';
import { captain } from './tidemotherart.js';
import { icon } from './moveart.js';
import { drawCrewMember } from './outfitart.js';

const MX = W / 2, MY = H / 2; // the camera holds still on the stage: places are measured from its middle

const mid = (g, text, y, scale, colour) => g.shadowed(text, MX - textWidth(text, scale) / 2, y, scale, colour);

const CELL = 5; // the size of his pixels on the screen

// nothing here is round: diamonds, sharp stars, lances and shards
function diamond(g, x, y, rx, ry, colour) {
  g.color(...colour);
  g.poly([x, x + rx, x, x - rx], [y - ry, y, y + ry, y]);
}
function spark(g, x, y, r, colour, turn = 0) {
  const xs = [], ys = [];
  for (let i = 0; i < 8; i++) {
    const a = turn + i * Math.PI / 4, far = i % 2 ? r * 0.34 : r;
    xs.push(x + Math.cos(a) * far);
    ys.push(y + Math.sin(a) * far);
  }
  g.color(...colour);
  g.poly(xs, ys);
}
/** A beam with a point at each end. */
function lance(g, x1, y1, x2, y2, w, colour) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d, nx = -uy * w / 2, ny = ux * w / 2, tip = Math.min(w, d / 3);
  g.color(...colour);
  g.poly([x1, x1 + ux * tip + nx, x2 - ux * tip + nx, x2, x2 - ux * tip - nx, x1 + ux * tip - nx],
    [y1, y1 + uy * tip + ny, y2 - uy * tip + ny, y2, y2 - uy * tip - ny, y1 + uy * tip - ny]);
}
/** A pointed sliver flying the way it is thrown. */
function sliver(g, x, y, vx, vy, long, wide, colour) {
  const d = Math.hypot(vx, vy) || 1, ux = vx / d, uy = vy / d;
  g.color(...colour);
  g.poly([x + ux * long, x - uy * wide, x - ux * long * 0.8, x + uy * wide], [y + uy * long, y + ux * wide, y - uy * long * 0.8, y - ux * wide]);
}
function bar(g, x1, y1, x2, y2, w, colour) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d * w / 2, ny = (x2 - x1) / d * w / 2;
  g.color(...colour);
  g.poly([x1 + nx, x2 + nx, x2 - nx, x1 - nx], [y1 + ny, y2 + ny, y2 - ny, y1 - ny]);
}
const INK = [10, 2, 14], IVORY = [240, 230, 206], BLOOD = [146, 18, 50], GOLD_L = [255, 232, 160], GOLD_M = [222, 164, 56], STEEL = [206, 204, 224];
/** A rectangle's frame. */
function frameBox(g, x, y, w, h, thick, colour) {
  g.color(...colour);
  g.fill(x - w / 2, y - h / 2, w, thick); g.fill(x - w / 2, y + h / 2 - thick, w, thick);
  g.fill(x - w / 2, y - h / 2, thick, h); g.fill(x + w / 2 - thick, y - h / 2, thick, h);
}
/** A flying thing: a playing card turning over, a bell ringing, or else a barbed shard. */
function flying(g, h, x, y, tint) {
  if (h.look === 'card') {
    const turn = (h.x + h.y) * 0.03, c = Math.cos(turn), s = Math.sin(turn);
    const at = (a, b) => [x + a * c - b * s, y + a * s + b * c];
    const shape = (points, colour) => {
      const p = points.map(([a, b]) => at(a, b));
      g.color(...colour);
      g.poly(p.map(v => v[0]), p.map(v => v[1]));
    };
    const card = (w, tall, colour) => shape([[-w, -tall], [w, -tall], [w, tall], [-w, tall]], colour);
    const pip = (a, b, rx, ry, colour) => shape([[a, b - ry], [a + rx, b], [a, b + ry], [a - rx, b]], colour);
    card(17, 24, INK);
    card(14, 21, IVORY);
    card(11, 18, BLOOD); // a red border inside the white edge
    card(9, 16, IVORY);
    pip(0, 0, 8, 12, INK); // the great diamond, with a gold heart to it
    pip(0, 0, 6, 9, BLOOD);
    pip(0, 0, 2.5, 4, GOLD_M);
    pip(-6, -12, 3, 4, BLOOD); // and a pip in each of two corners
    pip(6, 12, 3, 4, BLOOD);
  } else if (h.look === 'bell') {
    const d = Math.hypot(h.vx, h.vy) || 1, ux = h.vx / d, uy = h.vy / d, r = h.r;
    for (let i = 1; i <= 3; i++) spark(g, x - ux * (r + i * 10), y - uy * (r + i * 10), 8 - i * 1.5, [...GOLD_L, 200 - i * 50], i); // its jingle, trailing
    diamond(g, x, y - r - 6, 6, 7, INK); diamond(g, x, y - r - 6, 3, 4, GOLD_M); // the loop it hung by
    diamond(g, x, y, r + 8, r + 8, INK);
    diamond(g, x, y, r + 4, r + 4, GOLD_M);
    diamond(g, x - 3, y - 4, r * 0.55, r * 0.55, GOLD_L);
    bar(g, x - r - 2, y + 2, x + r + 2, y + 2, 4, [150, 96, 30]); // the band round its middle
    bar(g, x, y + 5, x, y + r + 2, 4, INK); // the slit
    diamond(g, x, y + 6, 4, 4, INK);
  } else {
    sliver(g, x, y, h.vx, h.vy, h.r + 15, h.r + 4, INK);
    sliver(g, x, y, h.vx, h.vy, h.r + 10, h.r * 0.8, tint);
    sliver(g, x, y, h.vx, h.vy, h.r + 3, h.r * 0.3, [255, 255, 255]);
    const d = Math.hypot(h.vx, h.vy) || 1, ux = h.vx / d, uy = h.vy / d;
    for (const side of [-1, 1]) sliver(g, x - ux * 8 - uy * side * 7, y - uy * 8 + ux * side * 7, ux - uy * side * 0.6, uy + ux * side * 0.6, 8, 3, tint); // barbs
    for (let i = 1; i <= 2; i++) diamond(g, x - ux * (h.r + 8 + i * 9), y - uy * (h.r + 8 + i * 9), 4 - i, 4 - i, [...tint, 170 - i * 50]);
  }
}

/** The sweeping blade: saw teeth down its leading edge, a bright groove, studs along it. */
function blade(g, h) {
  const way = h.vx > 0 ? 1 : -1, x = MX + h.x1, y1 = MY + h.y1, y2 = MY + h.y2, w = h.w / 2;
  lance(g, x, y1 - 6, x, y2 + 6, h.w + 10, INK);
  for (let y = y1 + 18; y < y2 - 18; y += 22) {
    g.color(...INK); g.poly([x + way * w, x + way * (w + 22), x + way * w], [y - 12, y + 6, y + 12]);
    g.color(...STEEL); g.poly([x + way * w, x + way * (w + 15), x + way * w], [y - 6, y + 5, y + 8]);
  }
  lance(g, x, y1, x, y2, h.w, [120, 112, 150]);
  lance(g, x + way * 4, y1 + 6, x + way * 4, y2 - 6, h.w * 0.4, STEEL);
  lance(g, x - way * 5, y1 + 14, x - way * 5, y2 - 14, 4, INK);
  for (let y = y1 + 26; y < y2 - 20; y += 40) { diamond(g, x, y, 7, 9, INK); diamond(g, x, y, 4, 6, GOLD_M); }
}

/** The jack-in-the-box: shut and shaking while it winds, then sprung, a little face on a coil. */
function jackBox(g, x, y, done, sprung) {
  const shake = sprung ? 0 : Math.round(Math.sin(done * done * 60)) * 3 * done, bx = x + shake;
  const box = (w, top, bottom, colour) => { g.color(...colour); g.fill(bx - w, y + top, w * 2, bottom - top); };
  box(28, -16, 28, INK);
  box(24, -12, 24, BLOOD);
  box(8, -12, 24, [96, 8, 32]);
  diamond(g, bx, y + 6, 12, 16, INK); diamond(g, bx, y + 6, 8, 12, GOLD_M);
  for (const side of [-1, 1]) { box(2, -12, 24, BLOOD); diamond(g, bx + side * 19, y - 7, 4, 4, GOLD_L); diamond(g, bx + side * 19, y + 19, 4, 4, GOLD_L); }
  bar(g, bx + 26, y + 6, bx + 38, y + 6, 6, INK); // the crank, turning
  const a = done * 40;
  bar(g, bx + 38, y + 6, bx + 38 + Math.cos(a) * 10, y + 6 + Math.sin(a) * 10, 6, INK);
  diamond(g, bx + 38 + Math.cos(a) * 12, y + 6 + Math.sin(a) * 12, 5, 5, GOLD_M);
  if (!sprung) { box(31, -24, -14, INK); box(27, -22, -16, GOLD_M); return; }
  g.color(...INK); g.poly([bx - 34, bx - 28, bx - 52, bx - 58], [y - 14, y - 20, y - 46, y - 40]); // the lid, flung open
  let from = [bx, y - 12];
  for (let i = 1; i <= 5; i++) { // the coil
    const to = [bx + (i % 2 ? 14 : -14), y - 12 - i * 11];
    bar(g, from[0], from[1], to[0], to[1], 9, INK);
    bar(g, from[0], from[1], to[0], to[1], 4, STEEL);
    from = to;
  }
  const hy = y - 86;
  diamond(g, bx, hy, 24, 26, INK); diamond(g, bx, hy, 20, 22, IVORY);
  for (const side of [-1, 1]) {
    diamond(g, bx + side * 8, hy - 4, 4, 6, INK);
    g.color(...INK); g.poly([bx + side * 6, bx + side * 36, bx + side * 18], [hy - 16, hy - 26, hy - 2]);
    g.color(...BLOOD); g.poly([bx + side * 10, bx + side * 30, bx + side * 17], [hy - 15, hy - 23, hy - 7]);
    diamond(g, bx + side * 36, hy - 27, 5, 5, GOLD_M);
  }
  g.color(...INK); g.poly([bx - 11, bx, bx + 11, bx], [hy + 5, hy + 9, hy + 5, hy + 15]);
}
// The theatre's faces, comedy and tragedy: pointed shapes sampled onto a chunky picture (the left half, mirrored) and
// blown up. Each is three flat colours: a dark outline, the inside, and black eyes and mouth. MIRTH and WOE, the
// helpers, are beige; the Puppet Master's is one purple, happy on one side and sad on the other with a thin line between, under a top hat.
// Points are [out from the middle, down from the top] of a 50 by 64 shape, two units to a cell.

const MW = 50, MH = 64, HALF = MW / 2, LW = MW / 2, LH = MH / 2;
const FACE = [[0, 9], [8, 8], [15, 5], [24, 0], [21, 10], [22, 19], [25, 27], [19, 31], [18, 40], [13, 49], [6, 55], [0, 64]];
const COMIC = {
  eye: [[4, 29], [9, 21], [21, 17], [17, 27], [10, 31]],
  mouth: [[0, 45], [7, 44], [13, 40], [21, 32], [18, 44], [12, 51], [6, 54], [0, 55]],
  pupil: [11, 25],
};
const TRAGIC = {
  eye: [[3, 21], [11, 23], [21, 32], [12, 34], [6, 29]],
  mouth: [[0, 41], [7, 43], [12, 47], [17, 56], [10, 52], [4, 52], [0, 51]],
  pupil: [11, 27],
};
const BEIGE = { line: [112, 86, 60], left: [222, 204, 170], right: [222, 204, 170], hole: [10, 6, 6], crack: [112, 86, 60] };
// how he comes: as himself, or dressed as the last soldier of whichever side lost the war (war.js): an angel, or a devil
const PURPLE = { id: 'purple', thick: true, line: [22, 4, 34], left: [100, 36, 136], right: [100, 36, 136], hole: [6, 0, 10], crack: [214, 170, 240], pupil: [255, 60, 150], seam: [34, 8, 50], hat: [30, 8, 46], hatLine: [0, 0, 0], coat: [[16, 2, 26], [70, 24, 102], [104, 40, 142], [220, 50, 140]] };
const ANGEL = { id: 'angel', thick: true, line: [120, 84, 34], left: [252, 246, 228], right: [240, 206, 116], hole: [58, 40, 96], crack: [196, 140, 40], pupil: [120, 220, 255], seam: [176, 128, 50], hat: [250, 244, 226], hatLine: [120, 84, 34], coat: [[120, 84, 34], [238, 230, 210], [255, 252, 240], [110, 190, 250]] };
const DEVIL = { id: 'devil', thick: true, line: [36, 4, 8], left: [206, 36, 34], right: [132, 16, 28], hole: [14, 0, 2], crack: [255, 176, 60], pupil: [255, 214, 70], seam: [60, 6, 12], hat: [40, 10, 14], hatLine: [10, 0, 2], coat: [[24, 2, 6], [96, 16, 22], [150, 30, 28], [255, 150, 40]] };
let now = PURPLE;
/** Puts on what he wears in this war: called before he is drawn. */
export const dress = ws => { const side = ws?.war?.side; now = side === 'up' ? DEVIL : side === 'down' ? ANGEL : PURPLE; };
/** What stands behind his head: wings and a halo, or wings of skin and horns. `u`: screen pixels to a square. */
function behind(g, x, y, px, clock) {
  if (now === PURPLE) return;
  const u = px * 2, snapTo = v => Math.round(v / u) * u, box = (a, b, w, h, c) => { g.color(...c); g.fill(Math.round(x + a * u), Math.round(y + b * u), w * u, h * u); };
  const flap = Math.sin(clock * 0.05) * 1.6;
  for (const s of [-1, 1]) {
    const cell = (a, b, c) => box(s < 0 ? -a - 1 : a, Math.round(b), 1, 1, c);
    if (now === ANGEL) for (let row = 0; row < 3; row++) for (let i = 0; i < 21 - row * 4; i++) { // three rows of long feathers
      const long = Math.round(5 + Math.sin(i / (21 - row * 4) * 3.1) * 7), top = -9 + row * 6 - i * 0.55 + flap * i / 14;
      for (let j = -1; j <= long; j++) cell(9 + i, top + j, j === -1 || j === long || i === 20 - row * 4 ? ANGEL.line : i % 4 === 3 ? [214, 196, 156] : j < 2 ? [255, 255, 250] : row === 2 ? [246, 214, 128] : [240, 230, 208]);
    } else {
      for (let i = 0; i < 22; i++) { // skin stretched between fingers of bone
        const top = -8 - i * 0.7 + flap * i / 12, scallop = 9 + Math.abs(Math.sin(i * 0.42)) * -6 + (22 - i) * 0.35;
        for (let j = -1; j <= scallop; j++) cell(9 + i, top + j, j < 1 || i % 7 === 6 ? DEVIL.line : j > scallop - 1 ? DEVIL.line : (i % 7) < 3 ? [150, 26, 30] : [110, 16, 26]);
      }
      for (let k = 0; k < 13; k++) { const w = Math.max(1, Math.round(4 - k * 0.3)), a = 9 + Math.sin(k * 0.2) * 7; for (let i = -1; i <= w; i++) cell(Math.round(a) + i, -9 - k, i === -1 || i === w ? DEVIL.line : k > 9 ? [255, 244, 214] : i ? [180, 150, 104] : [232, 208, 158]); }
    }
  }
  if (now === ANGEL) { // the halo, a ring of small eyes over the hat
    const top = snapTo(-(MH / 2 + 42) * px + Math.sin(clock * 0.06) * u) / u;
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, ex = Math.round(Math.cos(a) * 15), ey = Math.round(Math.sin(a) * 4 + top); box(ex, ey, 1, 1, i % 5 ? [255, 214, 90] : [255, 255, 255]); box(ex, ey + 1, 1, 1, [190, 134, 40]); }
  }
}
const CRACKS = [[[12, 5], [13, 7], [11, 9], [14, 11], [13, 13]], [[4, 15], [6, 17], [5, 20], [8, 22], [7, 25]], [[21, 16], [19, 18], [20, 21], [17, 22]]];

const inside = (poly, x, y) => {
  let in_ = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) in_ = !in_;
  }
  return in_;
};
const mirrored = (poly, x, y) => inside(poly.map(([o, v]) => [-o, v]), -Math.max(0.01, Math.abs(x - HALF)), y); // never on the seam itself, which would count as outside
const picture = (w, h, paint) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d');
  paint((x, y, c) => { ctx.fillStyle = `rgb(${c})`; ctx.fillRect(x, y, 1, 1); });
  return canvas;
};
const edge = (solid, x, y) => !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);

const faces = new Map();
function facePicture(sad, skin, cracks, flash) { // sad: true, false, or 'split' for half of each
  const key = `${sad} ${skin.id} ${cracks} ${flash}`;
  if (faces.has(key)) return faces.get(key);
  const split = sad === 'split';
  const solid = (x, y) => mirrored(FACE, x * 2 + 1, y * 2 + 1);
  const canvas = picture(LW, LH, put => {
    for (let y = 0; y < LH; y++) {
      for (let x = 0; x < LW; x++) {
        if (!solid(x, y)) continue;
        const px = x * 2 + 1, py = y * 2 + 1;
        const f = (split ? px > HALF : sad) ? TRAGIC : COMIC;
        let c = px > HALF ? skin.right : skin.left;
        if (flash) c = [240, 210, 250];
        if (mirrored(f.eye, px, py) || mirrored(f.mouth, px, py)) c = skin.hole;
        if (edge(solid, x, y) || (skin.thick && (edge(solid, x - 1, y) || edge(solid, x + 1, y) || edge(solid, x, y - 1) || edge(solid, x, y + 1)))) c = skin.line;
        put(x, y, c);
      }
    }
    for (const line of CRACKS.slice(0, cracks)) {
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1], [bx, by] = line[i], steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) || 1;
        for (let k = 0; k <= steps; k++) {
          const x = Math.round(ax + (bx - ax) * k / steps), y = Math.round(ay + (by - ay) * k / steps);
          if (solid(x, y)) put(x, y, skin.crack);
        }
      }
    }
  });
  faces.set(key, canvas);
  return canvas;
}

/** A face centred on (x, y): `px` screen pixels to each unit of its shape. */
function drawFace(g, x, y, px, sad, skin, cracks = 0, flash = false) {
  const s = px * 2;
  g.ctx.drawImage(facePicture(sad, skin, cracks, flash), Math.round(x - LW * s / 2), Math.round(y - LH * s / 2), LW * s, LH * s);
}

/** The grid of a mask centred on (x, y): for whatever hangs from it, in pixels the same size as its own. */
export const maskGrid = (g, x, y, px) => pixelled(g, Math.round(x - LW * px), Math.round(y - LH * px), px * 2);

/** A helper's mask, for heaven to draw too. */
export const paintMask = (g, x, y, px, sad) => drawFace(g, x, y, px, sad, BEIGE);
/** His own face, for the story's pictures. */
export const paintMaster = (g, x, y, px) => drawFace(g, x, y, px, 'split', PURPLE);

/** A helper's mask. */
const mask = (g, x, y, px, { sad = false } = {}) => drawFace(g, x, y, px, sad, BEIGE);

// his top hat, as big as his head: one colour, flaring at the crown, its brim turned up to two points
const HW = 29, HH = 25, HAT = [[0, 0], [11.5, 0], [9.5, 18], [13.6, 16], [12, 23], [0, 25]];
const hats = new Map();
function hatPicture(look = now) {
  if (hats.has(look)) return hats.get(look);
  const solid = (x, y) => inside(HAT.map(([o, v]) => [-o, v]), -Math.max(0.01, Math.abs(x + 0.5 - HW / 2)), y + 0.5);
  hats.set(look, picture(HW, HH, put => {
    for (let y = 0; y < HH; y++) {
      for (let x = 0; x < HW; x++) if (solid(x, y)) put(x, y, edge(solid, x, y) || edge(solid, x - 1, y) || edge(solid, x + 1, y) || edge(solid, x, y - 1) || edge(solid, x, y + 1) ? look.hatLine : look.hat);
    }
  }));
  return hats.get(look);
}

/** His hat for someone else's head, its brim resting at `y`. */
export const paintHat = (g, x, y, scale = 1) => g.ctx.drawImage(hatPicture(PURPLE), Math.round(x - HW * scale / 2), Math.round(y - (HH - 3) * scale), HW * scale, HH * scale);

/** The hat, its brim resting at `y`. */
const hat = (g, x, y) => g.ctx.drawImage(hatPicture(), Math.round(x - HW * CELL / 2), Math.round(y - (HH - 3) * CELL), HW * CELL, HH * CELL);

/** His face under his hat, a spot of hot pink in each eye. `px` is screen pixels to a unit of the face's shape. */
function master(g, x, y, px, { cracks = 0, hurt = 0, clock = 0, bare = false } = {}) {
  behind(g, x, y, px, clock);
  drawFace(g, x, y, px, 'split', now, cracks, hurt % 6 > 2);
  g.color(...now.seam); g.fill(Math.round(x) - 1, Math.round(y - (MH / 2 - 11) * px), Math.max(1, Math.round(px * 0.8)), Math.round((MH - 14) * px)); // the line
  const look = Math.round(Math.sin(clock * 0.03)) * px;
  for (const [side, [ex, ey]] of [[-1, COMIC.pupil], [1, TRAGIC.pupil]]) {
    g.color(...now.pupil); g.fill(Math.round(x + side * ex * px - px + look), Math.round(y + (ey - MH / 2) * px - px), px * 2, px * 2);
  }
  if (!bare) {
    const brim = y - MH / 2 * px + 11 * px;
    if (px === CELL / 2) hat(g, x, brim);
    else g.ctx.drawImage(hatPicture(), Math.round(x - HW * px), Math.round(brim - (HH - 3) * px * 2), HW * px * 2, HH * px * 2);
  }
}
/** The top of him, hung under the face at (x, y): pointed shoulders and the start of a coat, ragged. No hands. */
function body(g, x, y, clock) {
  const sway = Math.sin(clock * 0.035) * 5, top = y + 42;
  const points = [[10, -6], [40, -14], [86, 2], [56, 16], [48, 28], [56, 40], [28, 30], [0, 40]];
  const whole = [...points, ...points.slice(0, -1).reverse().map(([a, b]) => [-a, b])];
  const shape = (dx, dy, colour) => {
    g.color(...colour);
    g.poly(whole.map(([a, b]) => x + a + dx + sway * Math.max(0, b) / 40), whole.map(([, b]) => top + b + dy));
  };
  for (const [dx, dy] of [[-7, 0], [7, 0], [0, -6], [0, 6]]) shape(dx, dy, now.coat[0]); // the outline
  shape(0, 0, now.coat[1]);
  g.color(...now.coat[2]); // a collar in points
  g.poly([x - 50, x - 30, x - 16, x, x + 16, x + 30, x + 50], [top - 10, top + 16, top + 4, top + 28, top + 4, top + 16, top - 10]);
  diamond(g, x, top + 6, 9, 13, now.coat[0]);
  diamond(g, x, top + 6, 5, 8, now.coat[3]);
}
const FOLD = [[34, 2, 16], [54, 5, 24], [70, 9, 32], [44, 3, 20]];

/** A hanging stretch of velvet in 8-pixel blocks, with a ragged hem. */
function drape(g, x0, x1, y0, y1, clock, torn = 0) {
  for (let x = x0, i = 0; x < x1; x += 8, i++) {
    const w = Math.min(8, x1 - x), column = Math.floor((x + 960) / 8);
    const sway = Math.round(Math.sin(clock * 0.04 + column * 0.5)) * 4;
    const hem = Math.round((y1 - y0 + sway - torn * hash(column, 7, 55) * 120) / 8) * 8;
    g.color(...FOLD[(column % 4 + 4) % 4]); g.fill(x, y0, w, hem); // (the column is negative far off to the left)
    g.color(118, 86, 38); g.fill(x, y0 + hem - 8, w, column % 2 ? 8 : 4);
  }
}

const GILT = [196, 150, 60], GILT_D = [112, 82, 34], STONE = [38, 28, 46], STONE_L = [64, 48, 76];
const spike = (g, x, y, w, h, colour) => { g.color(...colour); g.poly([x - w / 2, x, x + w / 2], [y, y - h, y]); };

/**
 * The great stage on the map, where he waits; (x, y) is where the line of heaven and hell crosses its middle.
 * Shut while records are unread, a face in the slit once they are, and thrown open once he is beaten.
 */
export function paintGreatStage(screen, x, y, clock, { locked, beaten }) {
  x = Math.round(x);
  y = Math.round(y);
  const g = pixelled(screen, x, y);
  const box = (dx, dy, w, h, colour) => { g.color(...colour); g.fill(x + dx, y + dy, w, h); };
  box(-580, -650, 1160, 570, [10, 4, 14]); // the back wall
  const from = locked ? 0 : beaten ? -330 : -SLIT, to = locked ? 0 : beaten ? 330 : SLIT;
  if (!locked && !beaten) {
    body(g, x, y - 300, clock);
    master(g, x, y - 300, CELL / 2, { clock });
  }
  if (beaten) {
    g.color(255, 236, 180, 70); g.poly([x - 80, x + 80, x + 320, x - 320], [y - 620, y - 620, y - 90, y - 90]);
  }
  drape(g, x - 540, x + from, y - 610, y - 90, clock);
  drape(g, x + to, x + 540, y - 610, y - 90, clock);
  drape(g, x - 560, x + 560, y - 640, y - 540, clock * 0.4); // the valance
  box(-590, -668, 1180, 30, STONE);
  box(-590, -644, 1180, 6, GILT_D);
  g.color(...STONE); g.poly([x - 420, x, x + 420], [y - 668, y - 850, y - 668]); // the pointed gable
  g.color(...GILT_D); g.poly([x - 390, x, x + 390], [y - 672, y - 836, y - 672]);
  g.color(...STONE); g.poly([x - 360, x, x + 360], [y - 674, y - 820, y - 674]);
  master(g, x, y - 720, 1, { clock });
  for (let i = -3; i <= 3; i++) spike(g, x + i * 120, y - 668 - 182 * (1 - Math.abs(i) * 120 / 420), 26, 54, GILT);
  for (const side of [-1, 1]) { // the two towers
    const cx = side * 600;
    box(cx - 46, -690, 92, 780, STONE);
    box(cx - 46, -690, 18, 780, STONE_L);
    for (const dy of [-690, -420, -150, 66]) { box(cx - 58, dy, 116, 24, GILT_D); box(cx - 58, dy, 116, 6, GILT); }
    spike(g, x + cx, y - 690, 116, 210, STONE);
    spike(g, x + cx, y - 872, 22, 66, GILT);
    diamond(g, x + cx, y - 560, 16, 34, [230, 60, 150, 190 + Math.sin(clock * 0.05 + side) * 60]);
    if (!beaten) mask(g, x + cx, y - 320 + Math.round(Math.sin(clock * 0.04 + side) * 10), 1.5, { sad: side > 0 }); // Mirth and Woe
  }
  box(-540, -90, 1080, 390, [104, 62, 40]); // the boards
  for (let dy = -60; dy < 300; dy += 36) box(-540, dy, 1080, 3, [70, 40, 26]);
  for (let i = 0; i < 40; i++) box(-540 + ((i * 197) % 1060), -90 + 36 * (i % 10), 3, 36, [70, 40, 26]);
  g.color(255, 220, 170, locked ? 14 : 34); g.poly([x - 90, x + 90, x + 280, x - 280], [y - 90, y - 90, y + 300, y + 300]);
  box(-540, 300, 1080, 34, [46, 20, 18]); // its front edge
  box(-540, 300, 1080, 5, GILT);
  for (let i = -8; i <= 8; i++) { // footlights
    const flick = Math.sin(clock * 0.2 + i * 2) * 4;
    spike(g, x + i * 62, y + 300, 14, 22 + flick, [255, 196, 80]);
    spike(g, x + i * 62, y + 300, 6, 12 + flick, [255, 244, 200]);
  }
  for (let k = 0; k < 3; k++) { box(-180 - k * 24, 334 + k * 18, 360 + k * 48, 18, [92, 56, 38]); box(-180 - k * 24, 334 + k * 18, 360 + k * 48, 3, GILT_D); }
  if (beaten) hat(g, x + 90, y + 90);
  g.label(locked ? 'THE GREAT STAGE: SHUT' : 'THE PUPPET MASTER', x, y + 312, 2, rgb(255, 214, 130));
}

/** Heaven's gates, standing open; (x, y) is the middle of their threshold. */
export function paintGates(screen, x, y, clock) {
  x = Math.round(x);
  y = Math.round(y);
  const g = pixelled(screen, x, y);
  const box = (dx, dy, w, h, colour) => { g.color(...colour); g.fill(x + dx, y + dy, w, h); };
  for (let i = -4; i <= 4; i++) { // rays of light
    const wide = 16 + Math.sin(clock * 0.03 + i) * 8;
    g.color(255, 236, 170, 46); g.poly([x - 20, x + 20, x + i * 150 + wide, x + i * 150 - wide], [y - 460, y - 460, y + 190, y + 190]);
  }
  for (let k = 0; k < 6; k++) { // golden steps up to the gates
    box(-150 - k * 30, k * 28, 300 + k * 60, 28, k % 2 ? [244, 222, 150] : [252, 236, 180]);
    box(-150 - k * 30, k * 28 + 24, 300 + k * 60, 4, [196, 160, 70]);
  }
  for (const side of [-1, 1]) {
    box(side * 190 - 26, -250, 52, 250, [250, 246, 234]);
    box(side * 190 - 26, -250, 12, 250, [226, 214, 180]);
    box(side * 190 - 34, -262, 68, 18, [232, 190, 80]);
    box(side * 190 - 34, -16, 68, 16, [232, 190, 80]);
    spike(g, x + side * 190, y - 262, 52, 84, [246, 206, 90]);
    diamond(g, x + side * 190, y - 372 + Math.sin(clock * 0.05) * 6, 14, 26, [255, 250, 210]);
    for (let i = 1; i <= 5; i++) { // each leaf of the gate, swung back
      const dx = side * (190 + 26 + i * 22), top = -200 + i * 16;
      box(dx - 3, top, 6, -top, [232, 190, 80]);
      spike(g, x + dx, y + top, 14, 24, [255, 226, 120]);
    }
    box(side > 0 ? 216 : -326, -60, 110, 6, [232, 190, 80]);
  }
  for (let i = -8; i <= 8; i++) spike(g, x + i * 22, y - 270 - (1 - (i / 8) ** 2) * 90, 14, 30, [246, 206, 90]); // the arch, in points
  spark(g, x, y - 420, 46 + Math.sin(clock * 0.07) * 8, [255, 250, 210]);
}

/** Said over everything for a while once he is beaten. */
export function paintEnding(g, since) {
  if (since > 800) return;
  const alpha = Math.max(0, Math.min(255, since * 4, (800 - since) * 3));
  if (since < 90) { g.color(255, 255, 250, 255 - since * 2.8); g.fill(0, 0, W, H); }
  g.color(40, 28, 6, alpha * 0.6); g.fill(0, 90, W, 130);
  mid(g, 'YOU BEAT UNMAPPED', 112, 5, rgb(255, 232, 150, alpha));
  mid(g, 'EVERY WORLD IS FREE. WELCOME TO HEAVEN.', 180, 2, rgb(255, 255, 255, alpha));
}
const TINT = { troupe: [180, 70, 240], duel: [190, 60, 230], pause: [50, 80, 220], maw: [10, 180, 150], king: [225, 40, 60], shokking: [200, 14, 30], bug: [40, 200, 90], inkbeard: [30, 150, 140], finale: [220, 40, 160] }; // each act's attack colour
const GROUND = { troupe: [[24, 8, 28], [34, 12, 40]], duel: [[20, 6, 30], [32, 10, 44]], finale: [[32, 10, 16], [44, 16, 22]] };

/** His theatre: boards, a spotlight, and the curtains at the sides. */
function theatre(g, act, clock) {
  g.color(4, 2, 6); g.fill(0, 0, W, H);
  const x0 = MX + P.FLOOR.x0 - 30, y0 = MY + P.FLOOR.y0 - 20, w = P.FLOOR.x1 - P.FLOOR.x0 + 60, h = P.FLOOR.y1 - P.FLOOR.y0 + 50;
  g.color(...GROUND[act][0]); g.fill(x0, y0, w, h);
  for (let k = 0; k < 260; k++) {
    g.color(...GROUND[act][1]); g.fill(x0 + hash(k, 1, 901) * (w - 12), y0 + hash(k, 2, 901) * (h - 6), 8, 4);
  }
  g.color(210, 180, 255, 12); g.poly([MX - 40, MX + 40, MX + 300, MX - 300], [0, 0, MY + 110, MY + 110]);
  for (let y = y0 + 40; y < y0 + h; y += 40) { g.color(14, 4, 8); g.fill(x0, y, w, 2); }
  for (const side of [0, 1]) for (let i = 0; i < 6; i++) { // the theatre's curtains
    const x = side ? W - 12 - i * 8 : i * 8 + 4, sway = Math.sin(clock * 0.04 + i) * 2;
    g.color(...FOLD[i % 4]); g.fill(x + sway, 0, 9, H);
  }
}

// ---- the memories: back on the real worlds, with each fight drawn by its own painter ----

const kept = {};
const worldOf = name => (kept[name] ??= WORLDS[name].create());
const PAUSE_AT = [TEMPUS_PAD.x, TEMPUS_PAD.y + 560];
const KING_AT = [BLACK[0], BLACK[1] + 120];

const view = (x, y) => [Math.round(x - MX), Math.round(y - MY)];
const arenaView = () => view(P.ARENA.x, P.ARENA.y);
const frozen = b => ({ freeze: { boss: b.real, scraps: [], down: [] }, clockBack: b.wind });

// A whole world is too much to paint afresh under a fight, so each memory's ground is painted onto its own sheet,
// again until all its pictures are in, and then stands still. Nothing grows or lies on it: it is only a memory.
const sheets = {};
let boards = 0; // (the board is painted a few times over, while its pictures load)
function backdrop(g, name, paint) {
  let s = sheets[name];
  if (!s) {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    s = sheets[name] = { canvas, g: new g.constructor(canvas.getContext('2d')), n: 0, whole: false };
    s.g.ctx.imageSmoothingEnabled = false;
  }
  if (!s.whole && s.n++ % 6 === 0) s.whole = paint(s.g) === true;
  g.ctx.drawImage(s.canvas, 0, 0);
}

/** The wash and frame of something remembered, over the ground and under the fight. */
function faded(g) {
  g.color(214, 196, 170, 82);
  g.fill(0, 0, W, H);
  for (let k = 0; k < 9; k++) { // darker toward the edges, in square steps
    g.color(40, 24, 52, 34);
    const d = k * 9;
    g.fill(0, 0, W, 88 - d); g.fill(0, H - 88 + d, W, 88 - d); g.fill(0, 0, 88 - d, H); g.fill(W - 88 + d, 0, 88 - d, H);
  }
  g.label('A MEMORY', W - 70, H - 20, 1, '#e8dcc8');
}

// the four whose own places are not painted here: a floor in the manner of each
const FLOORS = {
  shokking: { base: [92, 10, 20], bits: [[116, 16, 28], [70, 6, 16], [146, 34, 42]] },
  bug: { base: [14, 84, 86], bits: [[12, 72, 74], [20, 110, 110], [40, 200, 120]] },
  inkbeard: { base: [8, 60, 52], bits: [[12, 84, 66], [6, 44, 44], [90, 190, 120]] },
};
function floorOf(g, act) {
  const F = FLOORS[act];
  g.color(...F.base); g.fill(0, 0, W, H);
  if (act === 'bug') for (let i = 0; i <= W; i += 64) { g.color(...F.bits[1]); g.fill(i, 0, 3, H); g.fill(0, i, W, 3); }
  for (let k = 0; k < 520; k++) {
    g.color(...F.bits[k % 3]);
    g.fill(Math.round(hash(k, 1, 913) * W / 8) * 8, Math.round(hash(k, 2, 913) * H / 8) * 8, act === 'bug' ? 8 : 8 + (k % 4) * 8, 8);
  }
  return true;
}

/** An old boss brought back, drawn by its own painter. */
function oldBoss(g, b, act, clock) {
  const f = b.foe, x = Math.round(MX + f.x), y = Math.round(MY + f.y), open = f.s === 'open', hurt = b.hurt > 0 && b.hurt % 8 < 4;
  if (act === 'shokking') {
    const j = f.leap, k = { x, y, alt: f.alt, state: open ? 'stranded' : j && j.in <= P.LEAP ? 'leap' : j ? 'aim' : 'idle', t: f.t, hits: 3 - b.hp, pain: b.hurt, thud: 0, cut: 0, mood: 0, fx: j?.fx ?? x, fy: j?.fy ?? y, tx: j?.tx ?? x - 100, ty: j?.ty ?? y };
    if (j) Object.assign(k, { fx: MX + j.fx, fy: MY + j.fy, tx: MX + j.tx, ty: MY + j.ty });
    if (open) Object.assign(k, { state: 'idle' });
    g.ctx.save();
    g.ctx.translate(x, y); g.ctx.scale(0.55, 0.55); g.ctx.translate(-x, -y); // smaller, to leave you room
    paintKing(g, { king: k }, 0, 0, clock, null);
    g.ctx.restore();
  } else if (act === 'bug') {
    g.ctx.save();
    g.ctx.translate(x, y); g.ctx.scale(1.7, 1.7);
    BugDesktop.prototype.drawBug.call({ stunT: open ? 1 : 0, t: clock }, g, 0, 0);
    g.ctx.restore();
  } else {
    const image = captain(Math.floor(clock / 14) % 4, open ? 0 : f.n >= 2 ? 2 : 1), w = image.width * 0.5, h = image.height * 0.5;
    const bob = open ? 26 : Math.round(Math.sin(clock * 0.05) * 6);
    g.ctx.imageSmoothingEnabled = false;
    g.ctx.globalAlpha = hurt ? 0.5 : 1;
    g.ctx.drawImage(image, Math.round(x - w / 2), Math.round(y + 60 - h + bob), w, h);
    g.ctx.globalAlpha = 1;
    g.color(160, 240, 190, 150); // the acid it stands in
    for (let i = -4; i <= 4; i++) g.fill(x + i * 28 - 12, y + 56 + Math.round(Math.sin(clock * 0.08 + i) * 3) * 2 + bob, 24, 6);
  }
  if (open) {
    g.label('STRIKE (E)', x, y + 76, 2, rgb(255, 236, 170));
    for (let i = 0; i < 3; i++) spark(g, x + Math.cos(clock * 0.08 + i * 2.1) * 54, y - 84 + Math.sin(clock * 0.08 + i * 2.1) * 12, 10, [255, 232, 160], clock * 0.1);
  }
}

function backThere(g, b, act, clock, who) {
  if (b.foe) {
    backdrop(g, act, to => floorOf(to, act));
    faded(g);
    oldBoss(g, b, act, clock);
    return;
  }
  const [x, y] = act === 'pause' ? PAUSE_AT : act === 'maw' ? RING : KING_AT;
  const [camX, camY] = view(x, y), viewer = { id: 0, x, y, gambitRoom: null };
  if (act === 'pause') {
    backdrop(g, act, to => groundTempus(to, camX, camY));
    faded(g);
    if (b.real) paintTime(g, frozen(b), ...arenaView(), clock).arena();
  } else if (act === 'shokking') { // the Shokking's own ground and tricks, and itself (smaller, to leave you room)
    backdrop(g, act, to => floorOf(to, act));
    faded(g);
    if (!b.shok?.king) return;
    const [kx, ky] = arenaView(), sx = b.shok.king.x - kx, sy = b.shok.king.y - ky;
    paintKingGround(g, b.shok, kx, ky, clock, who ? [who] : []);
    g.ctx.save();
    g.ctx.translate(sx, sy); g.ctx.scale(0.55, 0.55); g.ctx.translate(-sx, -sy);
    paintKing(g, b.shok, kx, ky, clock, null);
    g.ctx.restore();
  } else if (act === 'maw') {
    backdrop(g, act, to => groundOsseon(to, camX, camY));
    faded(g);
    if (b.maw) drawFight(g, b.maw, camX, camY, clock);
  }
}

const RISE = -24; // his face sits high up, so that the whole floor is yours
const BIG = 2; // screen pixels to a unit of his face

/** His curtains: the dark behind them, and then (in front of him, as a rule) the velvet itself. */
const HEM = MY + P.FLOOR.y0 - 6; // the curtains stop where the boards you walk on begin
const backstage = (g, open) => { g.color(16, 6, 22); g.fill(MX - open, 0, open * 2, HEM - 6); };
function curtains(g, b, clock, open) {
  const torn = P.kind(b) === 'finale' ? 0.7 : 0;
  drape(g, MX - 264, MX - open, 0, HEM, clock, torn);
  drape(g, MX + open, MX + 264, 0, HEM, clock, torn);
  drape(g, MX - 280, MX + 280, 0, 30, clock * 0.4);
}

/** Where his head is: peeking from inside the curtains, drifting behind one and the other; it cranes out to be struck. */
function stands(b, clock) {
  const out = Math.min(1, (b.clock ?? 0) / 90), x = MX + Math.sin((b.clock ?? 0) * 0.013) * 22 * out;
  return [x, MY + P.MASK.y + RISE - (1 - out) * 10 + Math.sin(clock * 0.05) * 4];
}

const snap = v => Math.round(v / CELL) * CELL;

const SLIT = 58; // how far from the middle the curtains stand apart: his shoulders are tucked in behind them

/** A long thin neck from inside the curtains out to his head (as he lies fallen). */
function neck(g, x, y) {
  const from = MY + P.MASK.y + RISE + 44; // out of his collar
  bar(g, MX, from, x, y, 34, [8, 0, 12]);
  bar(g, MX, from, x, y, 22, [58, 18, 86]);
}

// ---- the death of the Puppet Master ----

const ease = (n, from, to) => Math.max(0, Math.min(1, (n - from) / (to - from)));
const noise = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Where he is as he dies: dragged up off the boards, shaking harder and harder. */
function dyingAt(b) {
  const n = b.dying, up = ease(n, 70, 250), hard = 3 + 16 * ease(n, 0, P.SHATTER);
  const x = MX + b.spot[0] * (1 - up) + Math.sin(n * 2.3) * hard, y = MY + b.spot[1] - 110 * up + Math.cos(n * 3.1) * hard * 0.5;
  return [x, y];
}

// The death throws a great many big shapes about. Filling those a square at a time is far too slow, so they are drawn
// onto one small sheet (a pixel to a square) and the sheet is blown up: the same hard pixels, in one stroke.
let spray = null;
function sprayed(g, paint) {
  if (!spray) {
    const canvas = Object.assign(document.createElement('canvas'), { width: W / CELL, height: H / CELL });
    spray = { canvas, g: new G(canvas.getContext('2d')) };
  }
  const { canvas, g: small } = spray;
  small.ctx.setTransform(1, 0, 0, 1, 0, 0);
  small.ctx.clearRect(0, 0, canvas.width, canvas.height);
  small.ctx.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
  paint(small);
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(canvas, 0, 0, W, H);
}

/** Sharp rays of light bursting out of him. */
function rays(g, x, y, n) {
  const many = Math.floor(4 + 10 * ease(n, 60, P.SHATTER));
  for (let i = 0; i < many; i++) {
    const a = noise(i) * Math.PI * 2 + n * 0.004 * (i % 2 ? 1 : -1), long = (160 + noise(i + 9) * 420) * ease(n - i * 9, 60, 190);
    const wide = 0.025 + noise(i + 3) * 0.05;
    if (long <= 0) continue;
    g.color(255, i % 3 ? 220 : 150, i % 3 ? 250 : 220, 60 + 60 * Math.abs(Math.sin(n * 0.11 + i)));
    g.poly([x, x + Math.cos(a - wide) * long, x + Math.cos(a + wide) * long], [y, y + Math.sin(a - wide) * long, y + Math.sin(a + wide) * long]);
  }
}

/** What is left of him: purple splinters, then motes of gold that rise. */
function splinters(g, x, y, t, clock) {
  for (let i = 0; i < 46; i++) {
    const a = noise(i + 70) * Math.PI * 2, far = t * (3 + noise(i + 80) * 7);
    if (t < 70) sliver(g, x + Math.cos(a) * far, y + 40 + Math.sin(a) * far, Math.cos(a), Math.sin(a), 34, 12, [112, 40, 156, 255 - t * 3]);
    if (t > 30) spark(g, MX + (noise(i + 90) - 0.5) * 760, H - ((t - 30) * (1 + noise(i + 95) * 2) + noise(i) * 500) % (H + 40), 5 + noise(i + 97) * 6, [255, 226, 130, 220], clock * 0.05 + i);
  }
}

/** Sandbags and lamps crashing down round him. */
function crashes(g, n) {
  for (let i = 0; i < 9; i++) {
    const at = n - 60 - i * 24;
    if (at < 0 || at > 60) continue;
    const bx = MX + (noise(i + 40) - 0.5) * 820, floor = MY + 40 + noise(i + 50) * 190;
    if (at < 18) {
      const by = floor * (at / 18) ** 2;
      g.color(10, 4, 12); g.poly([bx - 18, bx + 18, bx + 26, bx - 26], [by - 30, by - 30, by + 12, by + 12]);
      g.color(150, 116, 76); g.poly([bx - 14, bx + 14, bx + 21, bx - 21], [by - 26, by - 26, by + 8, by + 8]);
    } else {
      for (let k = 0; k < 7; k++) {
        const a = Math.PI + k * Math.PI / 6, far = (at - 18) * 2.6;
        sliver(g, bx + Math.cos(a) * far, floor + Math.sin(a) * far * 0.5, Math.cos(a), Math.sin(a), 18, 8, [188, 152, 104, 255 - (at - 18) * 6]);
      }
    }
  }
}

function death(g, b, clock) {
  const n = b.dying, [x, y] = dyingAt(b), torn = SLIT + (260 - SLIT) * ease(n, 150, 270);
  backstage(g, torn);
  curtains(g, b, clock, torn); // the velvet is ripped apart
  g.color(0, 0, 0, 170 * ease(n, 20, 160)); g.fill(0, 0, W, H); // the house lights die
  sprayed(g, s => { crashes(s, n); rays(s, x, y, n); });
  if (n < P.SHATTER) {
    body(g, snap(x), snap(y), clock);
    master(g, snap(x), snap(y), BIG, { clock, cracks: 3, hurt: n % (n > 220 ? 6 : 14) < 3 ? 4 : 0, bare: n > 250 });
    if (n > 250) { // his hat is flung off
      const f = ease(n, 250, P.SHATTER + 20);
      spun(g, hatPicture(), x + 190 * f, y - 90 - 220 * f, HW * 4, HH * 4, f * 7);
    }
    return;
  }
  const t = n - P.SHATTER, face = facePicture('split', now, 3, false), cw = 5, ch = 4, s = BIG * 2;
  for (let j = 0; j < LH; j += ch) { // his face bursts into pieces
    for (let i = 0; i < LW; i += cw) {
      const k = i * 31 + j, dx = (i + cw / 2 - LW / 2) * s, dy = (j + ch / 2 - LH / 2) * s;
      const px = x + dx + dx * t * (0.045 + noise(k) * 0.05) + (noise(k + 1) - 0.5) * t * 2;
      const py = y + dy + dy * t * 0.03 - t * (2 + noise(k + 2) * 5) + 0.09 * t * t;
      if (py > H + 40) continue;
      g.ctx.save();
      g.ctx.translate(Math.round(px), Math.round(py));
      g.ctx.rotate((noise(k + 4) - 0.5) * t * 0.14);
      g.ctx.drawImage(face, i, j, cw, ch, -cw * s / 2, -ch * s / 2, cw * s, ch * s);
      g.ctx.restore();
    }
  }
  sprayed(g, s => splinters(s, x, y, t, clock));
  const fall = ease(n, P.SHATTER + 40, P.SHATTER + 110); // the hat comes down alone
  if (fall > 0) {
    const land = MY + 110, hy = fall < 1 ? -80 + (land + 80) * fall * fall : land - Math.abs(Math.sin((n - P.SHATTER - 110) * 0.18)) * Math.max(0, 40 - (n - P.SHATTER - 110));
    diamond(g, MX, land + 52, 70 * fall, 12 * fall, [0, 0, 0, 130]);
    spun(g, hatPicture(), MX, hy, HW * 4, HH * 4, (1 - fall) * 5);
  }
}

function spun(g, image, x, y, w, h, turn) {
  g.ctx.save();
  g.ctx.translate(Math.round(x), Math.round(y));
  g.ctx.rotate(turn);
  g.ctx.drawImage(image, -w / 2, -h / 2, w, h);
  g.ctx.restore();
}

/** Over everything while he dies: the flashes, his last words, and the white that takes it all. */
function lastWords(g, b) {
  const n = b.dying;
  const flash = Math.max(255 - n * 7, n >= P.SHATTER ? 255 - (n - P.SHATTER) * 5 : 0, n > 200 && n < P.SHATTER && n % 22 < 3 ? 110 : 0);
  if (flash > 0) { g.color(255, 255, 255, Math.min(255, flash)); g.fill(0, 0, W, H); }
  const white = ease(n, P.DEATH - 80, P.DEATH - 6);
  if (white > 0) { g.color(255, 250, 232, 255 * white); g.fill(0, 0, W, H); }
  if (b.lineT > 0) { g.color(0, 0, 0, 150); g.fill(0, H - 92, W, 40); mid(g, b.line, H - 80, 2, rgb(255, 236, 170)); }
}

function boss(g, b, clock) {
  if (b.dying !== undefined) return death(g, b, clock);
  const open = b.open > 0, [sx, sy] = b.spot, shake = b.hurt ? Math.round(Math.sin(clock * 2)) * 6 : 0;
  const head = (x, y, opts) => master(g, x, y, BIG, { hurt: b.hurt, clock, ...opts });
  const inside_ = x => body(g, snap(x), snap(MY + P.MASK.y + RISE), clock); // in behind the velvet
  if (P.kind(b) === 'troupe') { // he only peeks, and lets his helpers work
    const [x, y] = stands(b, clock);
    backstage(g, SLIT);
    inside_(MX);
    curtains(g, b, clock, SLIT);
    head(snap(x), snap(y), {}); // in front of the velvet, so that nothing cuts into him or his hat
    return;
  }
  if (P.kind(b) === 'duel') { // out of the curtains: all of him, on the boards with you
    const me = b.me, x = snap(MX + me.x + shake), y = snap(MY + me.y - 20 + (me.s === 'rest' ? 14 : Math.sin(clock * 0.09) * 5));
    backstage(g, SLIT);
    curtains(g, b, clock, SLIT);
    diamond(g, x, snap(MY + me.y + 70), 80, 16, [0, 0, 0, 120]);
    body(g, x, y, clock);
    master(g, x, y, 1.5, { hurt: b.hurt, clock, cracks: P.PHASES[b.phase].set });
    if (me.s === 'rest') g.label('DAZED', x, y + 92, 2, rgb(255, 236, 170));
    return;
  }  const down = !b.cut.includes(false), bob = Math.round(Math.sin(clock * 0.05) * 8);
  backstage(g, SLIT);
  if (down && open) { // out of the curtains altogether: fallen on the boards, the hat knocked off
    curtains(g, b, clock, SLIT);
    body(g, snap(MX + sx + shake), snap(MY + sy), clock);
    head(snap(MX + sx + shake), snap(MY + sy), { cracks: 3, bare: true });
    hat(g, snap(MX + sx - 190), snap(MY + sy + 100));
    return;
  }
  const hx = MX, hy = MY + P.MASK.y + RISE + bob;
  inside_(MX);
  curtains(g, b, clock, SLIT);
  head(snap(hx + shake), snap(hy), { cracks: 3 });
  P.STRINGS.forEach(([x, y], i) => { // the strings that hold him up
    const ax = MX + x, ay = MY + y, way = x < 0 ? -1 : 1, fx = hx + way * (i < 2 ? 48 : 70), fy = hy + (i < 2 ? -96 : 44);
    if (b.cut[i]) {
      const sway = Math.sin(clock * 0.07 + i) * 14;
      bar(g, fx, fy, fx + sway, fy + 70, 5, [255, 230, 150, 130]);
      bar(g, ax, ay, ax + sway, ay + 16, 5, [255, 230, 150, 130]);
      diamond(g, ax, ay, 9, 9, [90, 70, 40]);
      return;
    }
    bar(g, fx, fy, ax, ay, 12, [24, 12, 8]);
    bar(g, fx, fy, ax, ay, 4, [255, 230, 150]);
    spark(g, ax, ay, 30, [24, 12, 8]);
    spark(g, ax, ay, 22 + Math.sin(clock * 0.15 + i) * 3, [255, 200, 70]);
    diamond(g, ax, ay, 8, 8, [90, 40, 20]);
    if (b.held[i] > 0) {
      g.color(0, 0, 0, 180); g.fill(ax - 24, ay - 30, 48, 8);
      g.color(150, 255, 160); g.fill(ax - 23, ay - 29, 46 * b.held[i] / P.STRING_TICKS, 6);
    }
    if (b.t >= 0) g.label('HOLD E', ax, ay + 22, 1, rgb(255, 236, 170));
  });
}
// ---- MIRTH and WOE and their tentacles ----

const TENTACLE = [74, 68, 88], OUTLINE = [8, 6, 12], NAME = [236, 222, 192], WARN = [236, 222, 192];

/** Where the four tentacles grow from, out of sight behind the face, so that they join it (a mask drawn at 1.5). */
export const NECK = [[-14, 14], [-6, 22], [6, 22], [14, 14]];

/** One tentacle from (ax, ay) to (bx, by): a thin ribbon, its end cut into two points. `size` 1 is the fight's. */
export function tentacle(g, ax, ay, bx, by, wave, clock, size = 1) {
  const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d, parts = 14;
  const end = Math.max(0.4, 1 - 20 * size / d); // where the fork starts
  const points = [];
  for (let i = 0; i <= parts; i++) {
    const u = end * i / parts, off = Math.sin(u * 6 - clock * 0.07) * wave * Math.sin(u * Math.PI);
    points.push([ax + (bx - ax) * u + nx * off, ay + (by - ay) * u + ny * off]);
  }
  const [tx, ty] = points[parts], long = Math.hypot(bx - tx, by - ty) || 1, ux = (bx - tx) / long, uy = (by - ty) / long;
  const at = (along, side) => [tx + (ux * along - uy * side) * size, ty + (uy * along + ux * side) * size];
  const fork = (grow, colour) => {
    const p = [at(-3, 4 + grow), at(24 + grow * 2, 10 + grow), at(9 + grow, 0), at(24 + grow * 2, -10 - grow), at(-3, -4 - grow)];
    g.color(...colour);
    g.poly(p.map(q => q[0]), p.map(q => q[1]));
  };
  const run = (wide, colour) => points.slice(1).forEach(([x, y], i) => bar(g, points[i][0], points[i][1], x + ux * 3 * size, y + uy * 3 * size, wide * size, colour));
  run(15, OUTLINE);
  fork(4, OUTLINE);
  run(5, TENTACLE);
  fork(0, TENTACLE);
}
/** Over the players: the two masks, and their eight tentacles. */
function drawHelpers(screen, b, clock) {
  b.helpers?.forEach((helper, h) => {
    if (helper.hp <= 0) return; // broken
    const x = MX + helper.x + (helper.hurt ? Math.round(Math.sin(clock * 2)) * 8 : 0), y = MY + helper.y;
    const g = maskGrid(screen, x, y, 1.5); // tentacles in the same pixels as the mask
    helper.tent.forEach((a, i) => {
      const from = P.root(helper, i), ax = x + NECK[i][0], ay = y + NECK[i][1];
      if (a.s === 'rest' || a.s === 'aim') { // dangling and curling; drawn back, trembling, before a grab
        const reaching = a.s === 'aim', swing = Math.sin(clock * 0.015 + i * 1.7 + h) * 7;
        const bx = MX + from.x + (i - 1.5) * 24 + swing + (reaching ? Math.sin(clock * 0.9) * 3 : 0);
        tentacle(g, ax, ay, bx, MY + from.y + (reaching ? 70 : 124), reaching ? 6 : 3, clock + i * 20);
        return;
      }
      const to = P.tip(helper, i), bx = MX + to.x, by = MY + to.y;
      tentacle(g, ax, ay, bx, by, a.s === 'hold' ? 5 : 2, clock);
      if (a.s === 'hold') { // wrapped round whoever it has
        for (const dy of [-14, 4, 20]) {
          bar(g, bx - 20, by + dy - 4, bx + 20, by + dy + 4, 9, OUTLINE);
          bar(g, bx - 18, by + dy - 4, bx + 18, by + dy + 4, 5, TENTACLE);
        }
        g.label('MASH E', bx, by - 46, 2, rgb(255, 236, 170));
      }
    });
    mask(g, x, y, 1.5, { sad: h === 1 });
    g.label(P.HELPERS[h], x, y - 60, 1, rgb(...NAME));
    for (let i = 0; i < P.HELPER_HP; i++) diamond(g, x - 16 + i * 16, y - 68, 6, 6, i < helper.hp ? [230, 50, 90] : [60, 40, 50]);
  });
}

/** On the floor: the way a tentacle is about to go. */
function warnReaches(g, b, clock) {
  b.helpers?.forEach((helper, h) => helper.tent.forEach((a, i) => {
    if (a.s !== 'aim' || helper.hp <= 0) return;
    const from = P.root(helper, i), dx = a.x - from.x, dy = a.y - from.y, d = Math.hypot(dx, dy) || 1;
    for (let far = 40 + (clock % 12) * 2; far < d; far += 26) {
      sliver(g, MX + from.x + dx / d * far, MY + from.y + dy / d * far, dx, dy, 9, 5, [...WARN, a.t > 14 ? 80 : 210]);
    }
  }));
}

/** Drawn under the players: the stage, the boss and the warnings on the floor. */
export function paintStage(g, ws, clock, viewer) {
  const b = ws.puppet, tint = TINT[P.kind(b)];
  const act = P.kind(b);
  const q = pixelled(g);
  if (act === 'troupe' || act === 'duel' || act === 'finale') {
    theatre(q, act, clock);
    boss(q, b, clock);
  } else backThere(g, b, act, clock, viewer);
  warnReaches(q, b, clock);
  const fine = pixelled(g, 0, 0, 3);
  for (const h of b.haz) { // warnings fill up until they strike
    if (h.warn <= 0) continue;
    const done = 1 - h.warn / h.warned, flash = h.warn < 10 && h.warn % 4 < 2 ? 90 : 0;
    if (h.k === 'spike') { // a diamond on the floor, filling
      const x = MX + h.x, y = MY + h.y, r = h.r * 1.2;
      diamond(fine, x, y, r, r, [...tint, 45 + flash]);
      diamond(fine, x, y, r * done, r * done, [...tint, 90]);
      for (const [ax, ay, bx, by] of [[0, -r, r, 0], [r, 0, 0, r], [0, r, -r, 0], [-r, 0, 0, -r]]) bar(fine, x + ax, y + ay, x + bx, y + by, 3, [...tint, 220]);
      for (const [ax, ay] of [[0, -r], [r, 0], [0, r], [-r, 0]]) { diamond(fine, x + ax, y + ay, 8, 8, INK); diamond(fine, x + ax, y + ay, 5, 5, [255, 236, 170]); }
      if (h.pop) jackBox(fine, x, y, done, false);
    } else if (h.k === 'beam') {
      lance(fine, MX + h.x1, MY + h.y1, MX + h.x2, MY + h.y2, h.w, [...tint, 40 + flash]);
      lance(fine, MX + h.x1, MY + h.y1, MX + h.x2, MY + h.y2, Math.max(2, h.w * done * 0.4), [...tint, 150]);
      if (h.vx) for (let y = h.y1 + 24; y < h.y2 - 10; y += 44) {
        const x = MX + h.x1 + Math.sign(h.vx) * (24 + (h.warned - h.warn) % 16);
        sliver(fine, x, MY + y, h.vx, 0, 14, 9, INK);
        sliver(fine, x, MY + y, h.vx, 0, 10, 5, [...tint, 230]);
      }
    } else if (h.k === 'box') { // where a window is about to open: a dashed frame closing in
      const grow = 1 + (1 - done) * 0.5, w = h.bw * grow, ht = h.bh * grow;
      frameBox(fine, MX + h.x - w / 2, MY + h.y - ht / 2, w, ht, 4, [...tint, 90 + flash]);
      fine.color(...tint, 20 + Math.round(50 * done)); fine.fill(MX + h.x - h.bw / 2, MY + h.y - h.bh / 2, h.bw, h.bh);
    } else if (h.k === 'ring' && h.warned - h.warn > h.warned - 40) { // the current gathering at its mouth
      for (let i = 0; i < 16; i++) { const a = i * 0.39 + clock * 0.1; spark(fine, MX + h.x + Math.cos(a) * 44, MY + h.y + Math.sin(a) * 44, 6, [140, 230, 255, 160], a); }
    } else if (h.k === 'shard' && Math.floor(clock / 6) % 2 === 0) { // a faint square on the floor where it will land, blinking
      const x = MX + h.x, y = MY + h.y, r = h.r * 0.8;
      fine.color(...tint, 70);
      fine.poly([x - r, x + r, x + r, x - r], [y - r, y - r, y + r, y + r]);
    }
  }
}
/** Three sandbags over the stage, each held by a rope tied off at a peg on the boards. */
function drawBags(g, b, clock) {
  if (!b.bags) return;  b.bags.forEach((bag, i) => {
    const x = MX + P.PEGS[i], peg = MY + P.PEG_Y, up = bag.s === 'up';
    const drop = bag.s === 'fall' ? (bag.t / P.FALL) ** 2 : 0, y = MY + P.HANG_Y + (bag.y - 40 - P.HANG_Y) * drop;
    // the peg, and its rope
    bar(g, x - 16, peg + 20, x + 16, peg + 20, 10, [10, 4, 12]);
    bar(g, x, peg - 6, x, peg + 20, 12, [10, 4, 12]);
    bar(g, x, peg - 4, x, peg + 18, 6, [150, 110, 70]);
    if (bag.s === 'gone') return;
    if (up) {
      bar(g, x + 40, 0, x, peg, 5, [10, 4, 12]);
      bar(g, x + 40, 0, x, peg, 2, [206, 170, 110]);
      for (let at = y + 50 + (clock % 20); at < MY + 40; at += 20) diamond(g, x, at, 3, 6, [255, 236, 170, 120]); // the line it falls down
    }
    bar(g, x, 0, x, y - 20, 4, [206, 170, 110]);
    g.color(10, 4, 12); g.poly([x - 14, x + 14, x + 38, x + 30, x - 30, x - 38], [y - 28, y - 28, y + 18, y + 40, y + 40, y + 18]);
    g.color(150, 116, 76); g.poly([x - 10, x + 10, x + 32, x + 25, x - 25, x - 32], [y - 23, y - 23, y + 17, y + 35, y + 35, y + 17]);
    g.color(188, 152, 104); g.poly([x - 8, x, x - 18, x - 26], [y - 18, y - 18, y + 28, y + 16]);
    bar(g, x - 18, y - 20, x + 18, y - 20, 6, [10, 4, 12]);
    if (up) g.label('E', x, peg + 28, 2, rgb(255, 236, 170));
  });
}

/** Drawn over the players: what is striking now, flying things, and the boss bar, hearts and words. */
/** You, seen from in front, for the cutscene. */
const unit = v => Math.max(0, Math.min(1, v)), ez = v => { const u = unit(v); return u * u * (3 - 2 * u); }, sq = v => Math.round(v / 4) * 4;
/** A string of little squares. */
function cord(g, ax, ay, bx, by, sag, ink) {
  const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
  for (let i = 0; i <= n; i++) { const s = i / n; g.color(...ink); g.fill(sq(ax + (bx - ax) * s + Math.sin(s * Math.PI) * sag), sq(ay + (by - ay) * s), 4, 4); }
}
const STRUNG = [['PRIMER', [110, 200, 90], [60, 130, 60]], ['STORMLOOM', [90, 110, 200], [220, 230, 255]], 
  ['FLESHENG', [210, 80, 100], [140, 30, 60]], ['CORONA', [255, 150, 50], [255, 230, 130]], ['DERMA', [224, 170, 140], [170, 110, 100]],
  ['CIRCUITRA', [30, 130, 110], [90, 255, 170]], ['OSSEON', [224, 216, 196], [140, 126, 110]], ['TEMPUS', [180, 140, 240], [110, 80, 170]]];
/** The long first act: every world he has on a string, then a little you, walking where he walks it. */
function prologue(g, t, player, clock) {
  g.color(8, 2, 12); g.fill(0, 0, W, H);
  for (let k = 0; k < 90; k++) { g.color(255, 236, 220, 60 + ((k * 37 + Math.floor(clock / 20)) % 7) * 20); g.fill(sq((k * 211) % W), sq((k * 97) % 520), 4, 4); }
  const away = ez((t - 370) / 60); // the worlds are drawn up out of the way of the second half
  STRUNG.forEach(([name, a, c], i) => {
    const drop = ez((t - 20 - i * 16) / 60), x = sq(W * (i + 0.5) / STRUNG.length);
    const tug = t > 190 + i * 18 && t < 230 + i * 18 ? Math.sin((t - 190 - i * 18) / 40 * Math.PI) * 46 : 0;
    const y = sq(-90 + drop * (250 + (i % 3) * 70) - tug + Math.sin(t * 0.04 + i * 2) * 8 - away * 420), r = 30 + (i % 2) * 6;
    cord(g, x, 0, x, y - r, Math.sin(t * 0.03 + i) * 5, tug ? [255, 240, 160, 255] : [150, 120, 70, 255]);
    g.color(10, 4, 12); g.fill(x - r - 4, y - r + 8, r * 2 + 8, r * 2 - 16); g.fill(x - r + 8, y - r - 4, r * 2 - 16, r * 2 + 8); g.fill(x - r, y - r, r * 2, r * 2);
    g.color(...a); g.fill(x - r, y - r + 12, r * 2, r * 2 - 24); g.fill(x - r + 12, y - r, r * 2 - 24, r * 2); g.fill(x - r + 4, y - r + 4, r * 2 - 8, r * 2 - 8);
    g.color(...c); g.fill(x - r, y - 4 + (i % 3) * 4, r * 2, 8); g.fill(x - r + 12, y - r + 8, 16, 8); g.fill(x + 4, y + r - 20, 20, 8);
    g.color(255, 255, 255, 110); g.fill(x - r + 8, y - r + 8, 8, 8);
    if (tug) { g.color(255, 240, 160, 70); g.fill(x - r - 12, y - r - 12, r * 2 + 24, r * 2 + 24); }
    if (drop >= 1) g.shadowed(name, x - textWidth(name) / 2, y + r + 12, 1, rgb(214, 196, 230));
  });
  if (t > 380) { // the doll of you
    for (let y = 452; y < H; y += 24) { g.color(52 - (y - 452) / 7, 14, 26); g.fill(0, y, W, 22); }
    const walk = ez((t - 400) / 110), jerk = t > 530 && t < 610 ? (Math.floor(t / 14) % 2) * 28 : 0;
    const x = sq(140 + walk * (MX - 140)), y = sq(470 - jerk - (walk < 1 ? Math.abs(Math.sin(t * 0.2)) * 14 : 0));
    g.color(255, 236, 190, 30); g.fill(x - 80, 0, 160, 520); g.fill(x - 110, 508, 220, 32);
    for (const side of [-1, 0, 1]) cord(g, x + side * 90, 70, x + side * 26, y + 20 - (side ? 0 : 50), side * 6, [232, 196, 90, 255]);
    g.color(10, 4, 12); g.fill(x - 104, 58, 208, 20); g.fill(x - 12, 34, 24, 68);
    g.color(150, 110, 70); g.fill(x - 100, 62, 200, 12); g.fill(x - 8, 38, 16, 60);
    drawCrewMember(g.ctx, player.outfit, x, y + 48, 100, walk < 1 ? 'right' : 'down');
  }
  const say = (from, to, text, ink = rgb(255, 226, 232)) => { if (t >= from && t < to) mid(g, text.slice(0, Math.floor((t - from) * 1.2)), H - 46, 2, ink); };
  say(30, 180, 'BEFORE YOU EVER WOKE, I HAD TIED THEM ALL.');
  say(180, 290, 'EVERY STORM. EVERY QUAKE. ONE LITTLE TUG.');
  say(290, 390, 'EVERY FRIEND YOU MADE THERE DANCED ON CUE.');
  say(400, 520, 'AND THE HERO? SUCH A LOVELY LITTLE DOLL.');
  say(520, 640, 'IT HELPS. IT HURTS. I WROTE BOTH PARTS.');
  const dark = Math.max(1 - ez(t / 30), ez((t - P.PROLOGUE + 40) / 40));
  if (dark > 0) { g.color(0, 0, 0, Math.round(255 * dark)); g.fill(0, 0, W, H); }
  g.color(0, 0, 0); g.fill(0, 0, W, 28); g.fill(0, H - 12, W, 12);
  if (t > 40) g.shadowed('Q: SKIP', W - textWidth('Q: SKIP') - 12, 8, 1, rgb(160, 140, 180));
}
/** The opening: the lights go, he comes down, his strings take your powers off you one by one and he crushes them. */
function cutscene(g, b, player, clock) {
  if (b.cine < P.PROLOGUE) return prologue(g, b.cine, player, clock);
  const t = b.cine - P.PROLOGUE, end = P.CINE - P.PROLOGUE, shake = t > 430 && t < 470 ? Math.round(Math.sin(t * 2.3) * (470 - t) / 40 * 3) * 4 : 0;
  g.color(8, 2, 12); g.fill(0, 0, W, H);
  // the floor and one spotlight
  for (let y = 452; y < H; y += 24) { g.color(52 - (y - 452) / 7, 14, 26); g.fill(0, y, W, 22); }
  const lit = ez(t / 70);
  for (let y = 0; y < 560; y += 8) { const half = 40 + y * 0.2; g.color(255, 236, 190, Math.round(20 * lit)); g.fill(sq(MX - half), y, sq(half * 2), 8); }
  g.color(255, 236, 190, Math.round(50 * lit)); g.fill(MX - 140, 540, 280, 20); g.fill(MX - 108, 532, 216, 36);
  // him
  const loom = ez((t - 560) / 220); // at the end he leans right down to you
  const down = ez((t - 60) / 110), mx = MX + shake, my = sq(-240 + down * 450 - loom * 40 + Math.sin(t * 0.04) * 6);
  if (t > 60) {
    for (let i = 5; i > 0; i--) { g.color(120, 40, 170, Math.round(16 * down)); g.fill(sq(mx - 60 - i * 44), sq(my - 50 - i * 26), 120 + i * 88, 100 + i * 52); }
    if (now === PURPLE) paintMaster(g, mx, my, 2.6 + loom * 2.4);
    else master(g, mx, my, sq((2.6 + loom * 2.4) * 2) / 2, { clock: t, bare: true });
  }
  // you, lifted a little while the strings pull
  const pull = t > 230 && t < 430 ? Math.sin(t * 0.21) * 4 + 10 : 0, px0 = MX - 40, py0 = sq(440 - pull);
  drawCrewMember(g.ctx, player.outfit, MX, py0 + 48, 100, 'down'); // you, as you always look
  // the powers, and the strings that take them
  const slots = player.kit?.slots ?? ['slash', 'dash'];
  slots.forEach((id, i) => {
    const side = i ? 1 : -1, hx = mx + side * 250, hy = my + 40;
    const up = ez((t - 290 - i * 50) / 70), ix = sq(MX + side * 130 + (hx - MX - side * 130) * up + shake), iy = sq(480 + (hy - 480) * up + Math.sin(t * 0.08 + i * 3) * 6 * (1 - up));
    const reach = ez((t - 200 - i * 50) / 70);
    if (reach > 0 && t < 440) {
      cord(g, hx, hy, hx + (ix - hx) * reach, hy + (iy - hy) * reach, side * 30 * (1 - up), [232, 196, 90, 255]);
      if (up <= 0 && reach >= 1) cord(g, ix, iy, MX, py0 + 56, 0, [255, 90, 120, 200]); // still holding on to you
    }
    if (t > 180 && t < 440) {
      g.color(232, 196, 90, Math.round(90 + 60 * Math.sin(t * 0.2))); g.fill(ix - 32, iy - 32, 64, 64);
      g.color(22, 14, 40); g.fill(ix - 26, iy - 26, 52, 52);
      icon(g.ctx, id, ix, iy, 6);
    } else if (t >= 440 && t < 520) { // crushed: bits everywhere
      const u = t - 440;
      for (let k = 0; k < 26; k++) { const a = k * 2.399 + i, v = 2 + ((k * 37 + i * 11) % 29) / 5; g.color(k % 2 ? 255 : 232, k % 2 ? 255 : 196, k % 2 ? 255 : 90, Math.max(0, 255 - u * 3)); g.fill(sq(hx + Math.cos(a) * v * u), sq(hy + Math.sin(a) * v * u + 0.12 * u * u), 8, 8); }
    }
  });
  if (t > 440) for (let i = 0; i < 6; i++) cord(g, mx - 150 + i * 60, my + 110, MX - 34 + i * 14, py0 + 24 + (i % 3) * 30, (i - 2.5) * 14, [232, 196, 90, Math.round(190 * ez((t - 440) / 50))]); // and now you hang from him
  if (t >= 440 && t < 452) { g.color(255, 255, 255, 255 - (t - 440) * 20); g.fill(0, 0, W, H); }
  // the bars and the words
  const bar = sq(ez(t / 30) * 64);
  g.color(0, 0, 0); g.fill(0, 0, W, bar); g.fill(0, H - bar, W, bar);
  const say = (from, to, text, scale = 2, ink = rgb(255, 226, 232)) => { if (t >= from && t < to) mid(g, text.slice(0, Math.floor((t - from) * 1.2)), H - 46, scale, ink); };
  say(20, 110, now === PURPLE ? 'DID YOU THINK THOSE CHOICES WERE YOURS?' : 'DID YOU THINK YOU PICKED A SIDE?');
  say(110, 200, now === ANGEL ? 'I AM THE LAST ANGEL OF AURELIA. I STRUNG BOTH ARMIES.' : now === DEVIL ? 'I AM THE LAST DEVIL OF CINDERHOLD. I STRUNG BOTH ARMIES.' : 'I HELD THE STRING FOR EVERY ONE OF THEM.');
  say(200, 300, 'AND THOSE LITTLE TRICKS YOU FOUND...');
  say(300, 440, 'I NEVER SAID YOU COULD KEEP THEM.');
  say(440, 540, 'YOUR POWERS ARE GONE.', 3, rgb(255, 90, 110));
  say(540, 660, 'LOOK AT YOU. SO SMALL, WITH NOTHING IN YOUR HANDS.');
  say(660, 780, 'THIS SHOW HAS ENDED ONE WAY, A THOUSAND TIMES.');
  say(780, 870, 'SHALL WE SEE IF YOU CAN CHANGE IT?');
  say(870, end, 'COME. LET US REMEMBER TOGETHER.');
  if (t > 60 && t < end - 60) g.shadowed('Q: SKIP', W - textWidth('Q: SKIP') - 12, 16, 1, rgb(160, 140, 180));
  if (t > end - 30) { g.color(0, 0, 0, Math.round(255 * (t - end + 30) / 30)); g.fill(0, 0, W, H); }
}

export function overStage(g, ws, player, clock) {
  const b = ws.puppet, info = P.PHASES[b.phase], tint = TINT[info.kind];
  if (b.cine !== undefined) return cutscene(g, b, player, clock);
  if (b.dying !== undefined) return lastWords(g, b); // no bars, no hearts: only the end of him
  const memory = info.kind !== 'troupe' && info.kind !== 'duel' && info.kind !== 'finale', q = pixelled(g, 0, 0, 3);
  for (const h of b.haz) {
    if (h.warn > 0) continue;
    const x = MX + h.x, y = MY + h.y;
    if (h.k === 'ring') { // jagged current, broken at the way through
      const n = Math.max(24, Math.round(h.rad / 6));
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, off = Math.atan2(Math.sin(a - h.gap), Math.cos(a - h.gap));
        if (Math.abs(off) <= h.arc / 2) continue;
        const r = h.rad + ((i + Math.floor(clock / 3)) % 2 ? 7 : -7), rx = MX + h.x + Math.cos(a) * r, ry = MY + h.y + Math.sin(a) * r;
        diamond(q, rx, ry, 13, 13, INK); diamond(q, rx, ry, 10, 10, [120, 220, 255, 240]); diamond(q, rx, ry, 4, 4, [255, 255, 255, 255]);
      }
    } else if (h.k === 'pull') { // blood streaming into it
      for (let i = 0; i < 28; i++) {
        const a = i * 2.399, far = 430 - (clock * 9 + i * 53) % 400, c = Math.cos(a), s = Math.sin(a);
        sliver(q, MX + h.x + c * far, MY + h.y + s * far * 0.6, -c, -s * 0.6, 34, 8, [200, 20, 46, 200]);
      }
    } else if (h.k === 'box') { // an error window, open
      const x = MX + h.x - h.bw / 2, y = MY + h.y - h.bh / 2;
      q.color(...INK); q.fill(x - 4, y - 4, h.bw + 8, h.bh + 8);
      q.color(214, 218, 228); q.fill(x, y, h.bw, h.bh);
      q.color(30, 70, 190); q.fill(x, y, h.bw, 22);
      q.color(230, 60, 60); q.fill(x + h.bw - 20, y + 3, 16, 16);
      g.label('X', x + h.bw - 12, y + 3, 2, rgb(255, 255, 255));
      g.label('ERROR', x + h.bw / 2, y + 36, 3, rgb(200, 30, 40));
      g.label('YOU.EXE HAS STOPPED', x + h.bw / 2, y + 72, 1, rgb(30, 30, 50));
    } else if (h.k === 'flip') {
      if (Math.floor(clock / 10) % 2) g.label('INPUT ERROR: CONTROLS REVERSED', MX, 96, 2, rgb(90, 255, 130));
    } else if (h.k === 'spike' && h.pop) { // the box springs
      diamond(q, x, y, h.r * 1.2, h.r * 1.2, [...tint, 90]);
      jackBox(q, x, y, 1, true);
    } else if (h.k === 'spike') { // it erupts: points up out of the floor
      diamond(q, x, y, h.r * 1.2 + 4, h.r * 1.2 + 4, INK);
      diamond(q, x, y, h.r * 1.2, h.r * 1.2, [...tint, 110]);
      for (const [dx, tall, wide] of [[-h.r * 0.6, h.r * 0.9, h.r * 0.5], [h.r * 0.6, h.r * 0.9, h.r * 0.5], [0, h.r * 1.7, h.r * 0.7]]) {
        q.color(...INK); q.poly([x + dx - wide / 2 - 5, x + dx, x + dx + wide / 2 + 5], [y + h.r * 0.4 + 3, y + h.r * 0.4 - tall - 7, y + h.r * 0.4 + 3]);
        q.color(...tint, 235); q.poly([x + dx - wide / 2, x + dx, x + dx + wide / 2], [y + h.r * 0.4, y + h.r * 0.4 - tall, y + h.r * 0.4]);
        q.color(255, 255, 255, 220); q.poly([x + dx - wide / 6, x + dx, x + dx + wide / 6], [y + h.r * 0.4, y + h.r * 0.4 - tall * 0.8, y + h.r * 0.4]);
      }
    } else if (h.k === 'beam') {
      if (h.vx) { blade(q, h); continue; }
      lance(q, MX + h.x1, MY + h.y1, MX + h.x2, MY + h.y2, h.w + 8, INK);
      lance(q, MX + h.x1, MY + h.y1, MX + h.x2, MY + h.y2, h.w, [...tint, 200]);
      lance(q, MX + h.x1, MY + h.y1, MX + h.x2, MY + h.y2, h.w * 0.4, [255, 255, 255, 235]);
      for (let k = 1; k < 6; k++) spark(q, MX + h.x1 + (h.x2 - h.x1) * k / 6, MY + h.y1 + (h.y2 - h.y1) * k / 6, h.w * 0.35, [...tint, 220], clock * 0.2 + k);
    } else flying(q, h, x, y, tint);
  }
  drawHelpers(g, b, clock);
  drawBags(pixelled(g), b, clock);
  if (info.kind === 'pause' && b.real) skyTime(g, frozen(b), ...arenaView(), player); // the spider itself, over you
  if (memory && b.t >= 0) { g.color(150, 120, 90, 16); g.fill(0, 0, W, H); } // a touch of old picture
  const flash = memory ? (-b.t - P.INTRO + 40) * 6 : 0; // thrown there in a flash
  if (flash > 0) { g.color(255, 255, 255, Math.min(255, flash)); g.fill(0, 0, W, H); }

  // the boss bar: strings first for him, then hits
  const strings = info.kind === 'finale' && b.cut.includes(false);
  // out on the boards the bar runs through all three duels
  const duel = info.kind === 'duel';
  const left = strings ? b.cut.filter(c => !c).length : duel ? (2 - info.set) * 3 + b.hp : b.hp, all = strings ? 4 : duel ? 9 : info.hp;
  if (info.kind === 'pause') threeBar(g, b.wind); // drains as you wind its clock
  else {
    g.color(0, 0, 0, 200); g.fill(MX - 162, H - 34, 324, 18);
    for (let i = 0; i < all; i++) {
      g.color(...(i < left ? (strings ? [255, 200, 70] : [230, 50, 90]) : [60, 40, 50]));
      g.fill(MX - 158 + i * 316 / all + 2, H - 30, 316 / all - 4, 10);
    }
  }
  mid(g, info.name, H - 50, 1, rgb(255, 220, 230));
  const me = player.puppet;
  if (me) {
    for (let i = 0; i < P.HEARTS; i++) heart(g, 66 + i * 26, H - 36, i < me.hp);
    if (me.inv > 40 && me.inv % 8 < 4) { g.color(255, 40, 60, 40); g.fill(0, 0, W, H); }
  }
  if (b.t < 0) { // the title card between acts
    g.color(0, 0, 0, Math.min(190, -b.t * 3)); g.fill(0, MY - 70, W, 130);
    mid(g, info.name, MY - 44, 4, rgb(...tint));
    mid(g, `"${info.line}"`, MY + 10, 2, '#fff');
  } else if (b.lineT > 0) mid(g, b.line, H - 76, 2, rgb(255, 236, 170)); // low down, clear of his hat
}

const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function heart(g, x, y, full) {
  g.color(...(full ? [240, 60, 90] : [70, 40, 50]));
  HEART.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') g.fill(x + i * 3, y + j * 3, 3, 3); }));
}
