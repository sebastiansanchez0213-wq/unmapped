// The story's pictures: the opening, the last world coming into reach, the endings and the true finish. A list of
// shots, each a drawn picture with words typed under it. E (or a click) goes on; Backspace skips to the end.

import { drawWings } from './worngear.js';
import { visit } from './visit.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as S from '../sim/story.js';
import * as A from '../sim/ark.js';
import { PLANETS } from '../sim/starchart.js';
import { G, rgb, wrap } from './g.js';
import { textWidth } from './pixeltext.js';
import { pixelled } from './pixelled.js';
import { globe } from './planetart.js';
import { drawCrewMember } from './outfitart.js';
import { tube } from './arkart.js';
import { paintMask, paintMaster, maskGrid, tentacle, NECK } from './puppetart.js';
import { sfx } from './audio.js';

const CELL = 4, MX = W / 2;
const noise = i => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };

// ---- pieces ----

const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(x, y, w, h); };
const poly = (g, colour, points) => { g.color(...colour); g.poly(points.map(p => p[0]), points.map(p => p[1])); };
function disc(g, colour, x, y, rx, ry = rx) {
  poly(g, colour, Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 8 * Math.PI) * rx, y + Math.sin(i / 8 * Math.PI) * ry]));
}
function stars(g, t, drift = 0.2) {
  for (let i = 0; i < 130; i++) {
    const x = Math.round(((noise(i) * W - t * drift * (1 + (i % 3))) % W + W) % W / CELL) * CELL, y = Math.round(noise(i + 300) * H / CELL) * CELL;
    box(g, [220, 232, 255, 80 + 120 * Math.abs(Math.sin(t * 0.02 + i))], x, y, CELL, CELL);
  }
}
const planet = (g, name, x, y, s) => g.ctx.drawImage(globe(name), Math.round(x - s / 2), Math.round(y - s / 2), s, s);

/** The Puppet Master's control bar: two crossed sticks and the stubs of its strings, `w` to each side. */
function bar(g, x, y, w) {
  const arm = Math.max(CELL * 2, w * 0.16);
  box(g, [82, 52, 30], x - w, y - arm / 2, w * 2, arm);
  box(g, [82, 52, 30], x - arm / 2, y - w * 0.62, arm, w * 1.24);
  box(g, [132, 90, 52], x - w, y - arm / 2, w * 2, CELL);
  for (const [dx, dy] of [[-w + arm / 2, 0], [w - arm / 2, 0], [0, w * 0.62 - arm]]) box(g, [60, 20, 90], x + dx - CELL, y + dy + arm / 2, CELL * 2, arm);
}
/** A heap of fallen string. */
function heap(g, x, y, w, t) {
  for (let i = 0; i < 120; i++) {
    const u = noise(i) * 2 - 1, sx = x + u * w + Math.sin(t * 0.02 + i) * 4, sy = y - noise(i + 40) * (1 - u * u) * w * 0.3;
    box(g, [180, 150, 200], sx, sy, 22, CELL);
  }
}
function strings(g, x, y, ends, t, colour = [222, 214, 196, 150]) {
  for (const [i, [ex, ey]] of ends.entries()) {
    for (let k = 0; k < 40; k++) {
      const u = k / 40, sway = Math.sin(t * 0.03 + i + u * 4) * 6 * Math.sin(Math.PI * u);
      box(g, colour, x + (ex - x) * u + sway, y + (ey - y) * u, CELL, CELL + 3);
    }
  }
}
function hand(g, x, y, t) {
  const skin = [206, 168, 150];
  disc(g, skin, x, y, 56, 36);
  [[-52, 34], [-24, 62], [6, 68], [34, 58], [54, 22]].forEach(([dx, long], i) => box(g, skin, x + dx - 9, y + 4, 18, long + Math.sin(t * 0.05 + i) * 4));
  box(g, [90, 40, 120], x - 40, y - 150, 80, 126);
}
function fire(g, x, y, w, t, tall = 1) {
  for (let i = 0; i < 26; i++) {
    const u = (i / 26 - 0.5) * 2, high = (1 - u * u) * (90 + 50 * Math.abs(Math.sin(t * 0.13 + i * 1.7))) * tall;
    for (const [colour, part] of [[[214, 52, 24], 1], [[255, 140, 36], 0.66], [[255, 232, 150], 0.34]]) {
      poly(g, colour, [[x + u * w - 14, y], [x + u * w + Math.sin(t * 0.2 + i) * 8, y - high * part], [x + u * w + 14, y]]);
    }
  }
}
function doll(g, x, y, s) {
  box(g, [132, 94, 58], x - 9 * s, y - 20 * s, 18 * s, 20 * s);
  gem(g, [186, 146, 100], x, y - 31 * s, 13 * s);
  box(g, [30, 18, 14], x - 7 * s, y - 33 * s, 4 * s, 4 * s);
  box(g, [30, 18, 14], x + 3 * s, y - 33 * s, 4 * s, 4 * s);
  box(g, [186, 146, 100], x - 17 * s, y - 18 * s, 8 * s, 5 * s);
  box(g, [186, 146, 100], x + 9 * s, y - 18 * s, 8 * s, 5 * s);
  box(g, [132, 94, 58], x - 13 * s, y - 4 * s, 10 * s, 6 * s);
  box(g, [132, 94, 58], x + 3 * s, y - 4 * s, 10 * s, 6 * s);
}
const ground = (g, colour, y) => box(g, colour, 0, y, W, H - y);
const you = (g, scene, x, y, size, face, seated = false, frame = 0, outfit = scene.outfit) => drawCrewMember(g.ctx, outfit, x, y, size, face, seated, frame);

/** Eight-sided, for heads and pools of light: nothing here is round. */
const gem = (g, colour, x, y, rx, ry = rx) => poly(g, colour, [[x - rx * 0.5, y - ry], [x + rx * 0.5, y - ry], [x + rx, y - ry * 0.5], [x + rx, y + ry * 0.5],
  [x + rx * 0.5, y + ry], [x - rx * 0.5, y + ry], [x - rx, y + ry * 0.5], [x - rx, y - ry * 0.5]]);
function glow(g, colour, x, y, rx, ry = rx) {
  for (const k of [1, 0.72, 0.46]) gem(g, [...colour, 22], x, y, rx * k, ry * k);
}
/** A sky in bands, from one colour at `top` to another at `bottom`. */
function bands(g, from, to, top, bottom, n = 12) {
  for (let i = 0; i < n; i++) {
    const colour = from.map((c, k) => Math.round(c + (to[k] - c) * i / (n - 1)));
    box(g, colour, 0, top + (bottom - top) * i / n, W, (bottom - top) / n + CELL);
  }
}
/** Your ship from the side, flying right, you at its window. */
function flyer(g, p, t, scene, x, y, s) {
  for (let i = 0; i < 9; i++) {
    const long = (3 + (t >> 2) % 3) * 4;
    box(p, [255, 130 + i * 14, 40, 230 - i * 24], x - (118 + i * 26) * s - long, y - (15 - i * 1.5) * s, 30 * s, (30 - i * 3) * s);
  }
  poly(p, [150, 40, 46], [[x - 40 * s, y - 34 * s], [x - 118 * s, y - 92 * s], [x - 96 * s, y - 20 * s]]);
  poly(p, [150, 40, 46], [[x - 40 * s, y + 34 * s], [x - 118 * s, y + 92 * s], [x - 96 * s, y + 20 * s]]);
  poly(p, [90, 96, 120], [[x - 118 * s, y - 24 * s], [x - 96 * s, y - 30 * s], [x - 96 * s, y + 30 * s], [x - 118 * s, y + 24 * s]]);
  poly(p, [214, 220, 234], [[x - 96 * s, y - 42 * s], [x + 62 * s, y - 42 * s], [x + 132 * s, y], [x + 62 * s, y + 42 * s], [x - 96 * s, y + 42 * s]]);
  poly(p, [150, 158, 184], [[x - 96 * s, y + 14 * s], [x + 108 * s, y + 14 * s], [x + 62 * s, y + 42 * s], [x - 96 * s, y + 42 * s]]);
  poly(p, [214, 72, 64], [[x + 72 * s, y - 36 * s], [x + 132 * s, y], [x + 72 * s, y + 36 * s]]);
  box(p, [214, 72, 64], x - 66 * s, y - 42 * s, 14 * s, 84 * s);
  gem(p, [60, 66, 92], x + 28 * s, y - 4 * s, 28 * s);
  gem(p, [110, 206, 240], x + 28 * s, y - 4 * s, 21 * s);
  if (scene) you(g, scene, x + 28 * s, y + 8 * s, 38 * s, 'right');
  box(p, [255, 255, 255, 120], x + 12 * s, y - 20 * s, 10 * s, 6 * s);
}
/** Your ship standing on its fins, the door open. */
function lander(p, x, base) {
  for (const side of [-1, 1]) poly(p, [150, 40, 46], [[x + side * 40, base - 96], [x + side * 92, base], [x + side * 40, base - 18]]);
  poly(p, [214, 220, 234], [[x - 46, base - 16], [x - 46, base - 226], [x, base - 310], [x + 46, base - 226], [x + 46, base - 16]]);
  poly(p, [150, 158, 184], [[x + 16, base - 16], [x + 16, base - 280], [x + 46, base - 226], [x + 46, base - 16]]);
  poly(p, [214, 72, 64], [[x - 28, base - 260], [x, base - 310], [x + 28, base - 260]]);
  gem(p, [60, 66, 92], x, base - 188, 28);
  gem(p, [110, 206, 240], x, base - 188, 20);
  box(p, [80, 86, 110], x - 28, base - 100, 56, 86);
  box(p, [255, 232, 170], x - 20, base - 92, 40, 78);
  box(p, [90, 96, 120], x - 34, base - 16, 68, 16);
}
/** The point `u` of the way along a swaying string (as `strings` draws it). */
const along = (x, y, [ex, ey], u, i, t) => [x + (ex - x) * u + Math.sin(t * 0.03 + i + u * 4) * 6 * Math.sin(Math.PI * u), y + (ey - y) * u];
/** The little stage of the hidden ending: backcloth, boards, curtains and one light. */
function stage(p) {
  box(p, [24, 12, 28], 0, 0, W, 372);
  for (let x = 12; x < W; x += 72) box(p, [34, 18, 40], x, 0, 28, 372);
  box(p, [86, 56, 40], 0, 360, W, H - 360);
  for (let i = 0; i < 7; i++) box(p, [64, 40, 28], 0, 368 + i * i * 4 + i * 12, W, CELL);
  for (let i = -6; i <= 6; i++) poly(p, [64, 40, 28], [[MX + i * 62, 362], [MX + i * 62 + 4, 362], [MX + i * 132 + 6, H], [MX + i * 132, H]]);
  poly(p, [255, 236, 180, 24], [[MX - 46, 0], [MX + 46, 0], [MX + 270, 452], [MX - 270, 452]]);
  poly(p, [255, 236, 180, 24], [[MX - 22, 0], [MX + 22, 0], [MX + 180, 450], [MX - 180, 450]]);
  gem(p, [255, 226, 150, 60], MX, 446, 260, 40);
  for (const side of [-1, 1]) {
    const edge = MX + side * 480, in_ = d => edge - side * d;
    poly(p, [112, 20, 44], [[edge, 0], [in_(178), 0], [in_(150), 120], [in_(70), 300], [in_(120), 400], [in_(146), 506], [edge, 506]]);
    for (const d of [30, 76]) poly(p, [78, 12, 32], [[in_(d + 24), 0], [in_(d + 50), 0], [in_(d), 300], [in_(d + 22), 506], [in_(d), 506], [in_(d - 24), 300]]);
    box(p, [232, 182, 70], Math.min(in_(76), in_(0)), 292, 76, 14);
  }
  box(p, [90, 14, 36], 0, 0, W, 30);
  for (let i = 0; i < 12; i++) poly(p, [90, 14, 36], [[i * 80, 28], [i * 80 + 80, 28], [i * 80 + 40, 62]]);
  for (let i = 0; i < 12; i++) box(p, [232, 182, 70], i * 80 + 36, 58, 8, 10);
}
/** One length of string, kept in a jar. */
function jar(p, x, y, t) {
  box(p, [180, 220, 235, 70], x - 24, y - 56, 48, 56);
  box(p, [120, 80, 50], x - 26, y - 66, 52, 12);
  for (let i = 0; i < 6; i++) box(p, [190, 150, 220], x - 16 + Math.sin(t * 0.03 + i * 2) * 4, y - 12 - i * 7, 28, CELL);
  box(p, [255, 255, 255, 110], x - 18, y - 50, CELL, 40);
}

/** A good god's light over your head: a ring of square blocks. */
function halo(p, x, y, t) {
  const up = Math.round(Math.sin(t * 0.04) * 2) * CELL, gold = [255, 224, 120];
  glow(p, [255, 236, 170], x, y + up, 90, 44);
  box(p, gold, x - 28, y + up - 12, 56, CELL * 2); box(p, gold, x - 28, y + up + 4, 56, CELL * 2);
  box(p, gold, x - 40, y + up - 4, 16, CELL * 2); box(p, gold, x + 24, y + up - 4, 16, CELL * 2);
}

// ---- the pictures ----

const ART = {
  table(g, p, t) {
    ground(p, [38, 22, 18], 330);
    heap(p, MX, 340, 260, t);
    bar(p, MX, 262, 130);
    box(p, [232, 222, 190], 180, 250, 18, 90);
    fire(p, 189, 250, 8, t);
    disc(p, [255, 190, 90, 26], 189, 220, 130);
  },
  strings(g, p, t) {
    stars(p, t, 0);
    const names = ['Vigil', 'Gambit', 'Osseon', 'Tempus', 'Corridor', 'Doodlum', 'Mire'];
    const spots = names.map((n, i) => [150 + i * 110, 330 + (i % 2) * 70]);
    strings(p, MX, 130, spots, t);
    hand(p, MX, 110, t);
    spots.forEach(([x, y], i) => planet(g, names[i], x, y, 64));
  },
  planets(g, p, t) {
    stars(p, t);
    PLANETS.forEach((name, i) => {
      const a = i / PLANETS.length * Math.PI * 2 + t * 0.002;
      planet(g, name, MX + Math.cos(a) * 330, 240 + Math.sin(a) * 165, name === 'Empyrean' ? 84 : 56);
    });
  },
  ship(g, p, t, scene) {
    bands(p, [8, 10, 26], [34, 24, 62], 0, 510);
    poly(p, [120, 80, 170, 34], [[0, 380], [0, 300], [960, 40], [960, 150]]);
    poly(p, [90, 140, 200, 30], [[0, 470], [0, 420], [960, 150], [960, 230]]);
    stars(p, t, 1.4);
    planet(g, 'Vigil', 150, 90, 34);
    planet(g, 'Corona', 420, 52, 22);
    glow(p, [150, 220, 255], 760, 190, 190);
    planet(g, 'Primer', 760, 190, 220);
    flyer(g, p, t, scene, 360, 300 + Math.sin(t * 0.03) * 8, 1.15);
  },
  master(g, p, t) {
    stars(p, t, 0);
    strings(p, MX, 70, [[200, 460], [360, 470], [600, 470], [760, 460]], t);
    paintMaster(g, MX, 220 + Math.sin(t * 0.025) * 8, 3.4);
  },
  // ---- the long way home ----
  depart(g, p, t, scene) {
    bands(p, [8, 8, 24], [60, 40, 82], 0, 380);
    stars(p, t, 0);
    ['Vigil', 'Gambit', 'Tempus', 'Doodlum', 'Mire', 'Derma', 'Corona'].forEach((name, i) => { // let go, drifting as they like
      planet(g, name, 100 + i * 112, 60 + Math.abs(i - 3) * 24 + Math.sin(t * 0.02 + i * 2) * 10, 46);
    });
    poly(p, [38, 26, 58], [[0, 392], [150, 306], [300, 366], [470, 296], [640, 372], [820, 300], [960, 346], [960, 400], [0, 400]]);
    box(p, [48, 34, 56], 0, 390, W, H - 390);
    box(p, [84, 60, 92], 0, 390, W, CELL);
    heap(p, 170, 462, 150, t);
    bar(p, 150, 450, 54); // dropped where it was
    glow(p, [255, 214, 140], 710, 380, 200, 130);
    poly(p, [255, 214, 140, 60], [[690, 440], [730, 440], [640, 506], [440, 506]]);
    lander(p, 710, 446);
    const x = 330 + Math.min(220, t * 0.8), step = t * 0.8 < 220 ? (t >> 3) % 2 : 0;
    for (let k = 0; k < 7; k++) if (330 + k * 34 < x - 30) box(p, [30, 20, 38], 330 + k * 34, 458 + (k % 2) * 8, 14, 6);
    gem(p, [20, 12, 28, 130], x, 462, 46, 10);
    you(g, scene, x, 396, 136, 'right', false, step);
    box(p, [70, 44, 24], x - 22, 380, 8, 36); // your satchel
    box(p, [150, 100, 56], x - 46, 406, 34, 28);
    box(p, [110, 70, 38], x - 46, 406, 34, 10);
  },
  porch(g, p, t, scene) {
    box(p, [66, 44, 50], 0, 0, W, 424);
    for (let x = 36; x < W; x += 96) box(p, [56, 36, 42], x, 0, CELL * 2, 424);
    box(p, [120, 82, 56], 258, 56, 444, 232);
    box(p, [12, 14, 40], 274, 72, 412, 200);
    for (let i = 0; i < 40; i++) box(p, [255, 255, 220, 100 + 130 * Math.abs(Math.sin(t * 0.02 + i))], 280 + noise(i) * 398, 78 + noise(i + 60) * 186, CELL, CELL);
    planet(g, 'Gambit', 340, 140, 52); planet(g, 'Doodlum', 610, 118, 36); planet(g, 'Derma', 560, 218, 26);
    box(p, [120, 82, 56], MX - 4, 72, 8, 200); box(p, [120, 82, 56], 274, 170, 412, 8);
    box(p, [44, 28, 30], 0, 424, W, H - 424);
    box(p, [112, 74, 54], 0, 424, W, CELL * 2);
    box(p, [30, 20, 20], MX - 2, 0, CELL, 40);
    poly(p, [220, 150, 70], [[MX - 20, 38], [MX + 20, 38], [MX + 46, 76], [MX - 46, 76]]);
    box(p, [255, 240, 190], MX - 34, 76, 68, 8);
    poly(p, [255, 206, 120, 34], [[MX - 40, 84], [MX + 40, 84], [MX + 300, 470], [MX - 300, 470]]);
    const other = n => (scene.outfit + n) % 16;
    you(g, scene, MX, 336, 150, 'down', true); // you, telling it
    you(g, scene, MX - 220, 380, 138, 'right', true, 0, other(3));
    you(g, scene, MX + 220, 386, 124, 'left', true, 0, other(7));
    box(p, [140, 94, 58], 300, 372, 360, 20);
    box(p, [104, 68, 42], 300, 392, 360, 12);
    for (const x of [322, 622]) box(p, [92, 60, 38], x, 404, 16, 70);
    jar(p, MX + 92, 372, t);
    box(p, [220, 224, 232], MX - 100, 354, 22, 18); box(p, [220, 224, 232], MX - 40, 354, 22, 18); // cups
    for (let i = 0; i < 6; i++) { const u = (t * 0.5 + i * 17) % 50; box(p, [230, 230, 240, 120 - u * 2], MX - 92 + (i % 2) * 60 + Math.sin(u * 0.2 + i) * 5, 348 - u, CELL, CELL * 2); }
    g.shadowed('?', MX - 220, 270 + Math.sin(t * 0.05) * 6, 4, rgb(255, 224, 140));
    g.shadowed('?', MX + 214, 288 + Math.sin(t * 0.05 + 2) * 6, 3, rgb(255, 224, 140));
  },
  window(g, p, t, scene) {
    bands(p, [6, 8, 22], [44, 34, 78], 0, 420);
    stars(p, t, 0.12);
    [['Tempus', 200, 150, 90, 0.5], ['Flesheng', 360, 300, 40, 0.8], ['Lethe', 560, 110, 56, 0.35], ['Osseon', 730, 250, 110, 0.2], ['Mire', 480, 230, 26, 0.9]]
      .forEach(([name, x, y, s, f], i) => planet(g, name, x + Math.sin(t * 0.006 * (1 + f) + i) * 26, y + Math.cos(t * 0.008 + i * 2) * 10, s));
    box(p, [86, 56, 40], 0, 0, W, 40);
    for (const x of [0, 850]) box(p, [86, 56, 40], x, 0, 110, 420);
    box(p, [112, 76, 52], MX - 5, 40, 10, 360);
    box(p, [112, 76, 52], 110, 196, 740, 10);
    for (const side of [-1, 1]) {
      const edge = MX + side * 380, in_ = d => edge - side * d;
      poly(p, [150, 70, 60], [[edge + side * 12, 20], [in_(96), 20], [in_(30), 190], [in_(10), 260], [in_(54), 400], [edge + side * 12, 400]]);
      box(p, [232, 182, 70], Math.min(in_(24), in_(-16)), 250, 40, 12);
    }
    box(p, [140, 96, 62], 60, 396, 840, 22);
    box(p, [96, 64, 42], 60, 418, 840, 10);
    box(p, [36, 24, 28], 0, 428, W, H - 428);
    jar(p, 700, 396, t);
    glow(p, [255, 200, 120], MX, 480, 230, 70);
    gem(p, [16, 10, 14, 150], MX, 494, 66, 10);
    you(g, scene, MX, 408, 180, 'up');
  },
  // ---- on your own wings ----
  aloft(g, p, t, scene) {
    bands(p, [60, 90, 168], [255, 200, 140], 0, 380);
    bands(p, [255, 232, 196], [200, 140, 120], 380, H);
    glow(p, [255, 236, 180], MX, 360, 320, 150);
    for (let i = 0; i < 12; i++) { // clouds going by beneath
      const x = Math.round((noise(i) * (W + 300) + t * (1 + i % 3)) % (W + 300)) - 150, y = 372 + (i % 4) * 34;
      box(p, [255, 244, 224, 190], x, y, 150, 14); box(p, [255, 244, 224, 190], x + 28, y - 12, 80, 12);
    }
    ['Vigil', 'Gambit', 'Tempus', 'Mire', 'Derma'].forEach((name, i) => planet(g, name, 110 + i * 185, 74 + Math.abs(i - 2) * 26, 38 - Math.abs(i - 2) * 4));
    const y = 262 + Math.sin(t * 0.04) * 8 - Math.min(40, t * 0.1), flap = Math.sin(t * 0.09);
    you(g, scene, MX, y, 170, 'up'); // seen from behind, going away from the one watching
    drawWings(g, MX, y - 6, 3.4, flap);
    halo(p, MX, y - 104, t);
  },

  // ---- no more strings ----
  kindle(g, p, t, scene) {
    bands(p, [10, 6, 18], [60, 20, 24], 0, 420);
    stars(p, t, 0);
    const names = ['Vigil', 'Gambit', 'Derma', 'Corridor', 'Tempus', 'Doodlum', 'Mire'];
    const spots = names.map((n, i) => [150 + i * 110, 62 + Math.abs(i - 3) * 30]);
    strings(p, MX, 384, spots, t);
    box(p, [30, 14, 16], 0, 412, W, H - 412);
    box(p, [74, 34, 28], 0, 412, W, CELL);
    spots.forEach(([x, y], i) => planet(g, names[i], x, y, 58));
    glow(p, [255, 140, 50], MX, 400, 280, 150);
    heap(p, MX, 428, 170, t);
    bar(p, MX, 396, 104);
    const grown = Math.min(1, t / 360);
    fire(p, MX, 430, 120, t, 0.3 + grown * 0.4);
    spots.forEach((end, i) => { // it starts up every string at once
      const reach = grown * (0.62 + (i % 3) * 0.06);
      for (let u = 0.03; u < reach; u += 0.03) {
        const [x, y] = along(MX, 384, end, u, i, t);
        box(p, [255, 120 + 90 * Math.abs(Math.sin(t * 0.1 + u * 60)), 40], x, y, CELL * 2, CELL * 2);
      }
      const [hx, hy] = along(MX, 384, end, reach, i, t);
      fire(p, hx + 4, hy + 10, 12, t + i * 7, 0.3);
    });
    gem(p, [12, 4, 6, 140], 232, 466, 46, 10);
    you(g, scene, 232, 402, 134, 'right');
    box(p, [100, 66, 40], 270, 390, 56, 8); // the taper you lit it with
    fire(p, 328, 394, 8, t, 0.3);
  },
  blaze(g, p, t, scene) {
    bands(p, [34, 6, 12], [150, 48, 18], 0, 430);
    const three = [['Corridor', 190, 150], ['Gambit', MX, 96], ['Derma', 770, 150]];
    three.forEach(([name, x, y], i) => {
      for (let n = -1; n <= 1; n++) {
        const end = [x + n * 40, y + 40];
        strings(p, MX + n * 30, 420, [end], t, [34, 12, 14, 230]);
        const u = (t * 0.006 + i * 0.21 + n * 0.09 + 1) % 1;
        for (let v = 0; v < u; v += 0.025) { // what it has run up glows behind it
          const [x, y] = along(MX + n * 30, 420, end, v, 0, t);
          box(p, [255, 110 + 100 * Math.abs(Math.sin(t * 0.12 + v * 50 + n)), 30, 210], x, y, CELL * 2, CELL * 2);
        }
        const [fx, fy] = along(MX + n * 30, 420, end, u, 0, t);
        fire(p, fx, fy + 10, 14, t + i * 20 + n, 0.35);
      }
      glow(p, [255, 190, 80], x, y, 120);
      planet(g, name, x, y, 132);
    });
    fire(p, MX, 446, 330, t, 1);
    fire(p, MX - 250, 446, 120, t + 30, 0.7); fire(p, MX + 250, 446, 120, t + 60, 0.7);
    box(p, [18, 6, 8], 0, 444, W, H - 444);
    for (let i = 0; i < 60; i++) {
      const u = ((t * (1 + (i % 4) * 0.3) + i * 37) % 360) / 360;
      box(p, [255, 190 + (i % 3) * 25, 90, 255 * (1 - u)], noise(i) * W + Math.sin(u * 7 + i) * 24, 450 - u * 450, CELL, CELL * (2 + (i % 3)));
    }
    gem(p, [0, 0, 0, 150], MX, 494, 56, 9);
    you(g, scene, MX, 424, 150, 'up');
  },
  free(g, p, t) {
    bands(p, [24, 20, 54], [136, 90, 112], 0, 510);
    stars(p, t, 0.08);
    glow(p, [255, 214, 150], MX, 240, 300, 200);
    PLANETS.forEach((name, i) => { // each on its own way out
      const a = i / PLANETS.length * Math.PI * 2 + 0.14, out = Math.min(200, 50 + t * 0.45) + noise(i) * 70 - 35;
      const x = MX + Math.cos(a) * (130 + out), y = 244 + Math.sin(a) * (66 + out * 0.6) + Math.sin(t * 0.02 + i) * 6;
      const end = [x - Math.cos(a) * 70, y - Math.sin(a) * 48 + 14];
      strings(p, x, y, [end], t + i * 20, [46, 24, 30, 220]);
      box(p, [255, 150, 60, 130 + 110 * Math.abs(Math.sin(t * 0.08 + i))], end[0] - 4, end[1], 8, 8);
      planet(g, name, x, y, 40 + noise(i + 7) * 26);
    });
    for (let i = 0; i < 46; i++) { // ash
      const u = ((t * (0.4 + (i % 3) * 0.15) + i * 53) % 420) / 420;
      box(p, [220, 200, 200, 160 * (1 - u)], noise(i + 20) * W + Math.sin(u * 8 + i) * 20, u * 500, CELL, CELL);
    }
  },
  onward(g, p, t, scene) {
    bands(p, [8, 10, 30], [96, 62, 112], 0, 300);
    bands(p, [150, 90, 112], [20, 16, 42], 300, 510);
    [[300, 10, 220], [272, 6, 120], [326, 6, 120], [246, 4, 70], [356, 4, 70]].forEach(([y, h, a]) => box(p, [255, 214, 160, a], 0, y - h / 2, W, h));
    glow(p, [255, 224, 170], 860, 300, 330, 190);
    stars(p, t, 3);
    for (let i = 0; i < 16; i++) { // going fast
      const x = W - ((noise(i) * W + t * (9 + (i % 4) * 3)) % (W + 120));
      box(p, [255, 240, 220, 90], x, 40 + noise(i + 90) * 430, 50 + (i % 3) * 30, CELL);
    }
    flyer(g, p, t, scene, 440, 268 + Math.sin(t * 0.045) * 6, 1.5);
  },
  pen(g, p, t, scene) {
    bands(p, [6, 0, 6], [70, 4, 16], 0, 510);
    stars(p, t, 0);
    const names = ['Vigil', 'Gambit', 'Flesheng', 'Tempus', 'Null', 'Lethe'];
    const spots = names.map((n, i) => [180 + i * 120, 400 + (i % 2) * 40]);
    strings(p, MX, 180, spots, t, [230, 40, 60, 210]);
    spots.forEach(([x, y], i) => planet(g, names[i], x, y, 58));
    you(g, scene, MX, 220, 130, 'down');
    bar(p, MX, 146, 70);
    paintMaster(g, MX, 70 + Math.max(0, 80 - t * 0.2), 1.3);
  },
  // ---- one more friend ----
  sit(g, p, t, scene) {
    stage(p);
    gem(p, [20, 10, 8, 140], MX - 86, 448, 88, 12);
    gem(p, [20, 10, 8, 140], MX + 90, 448, 72, 12);
    you(g, scene, MX - 86, 350, 190, 'right', true);
    doll(p, MX + 90, 434, 4.8);
    for (let i = 0; i < 24; i++) { // dust in the light
      const u = ((t * 0.25 + i * 41) % 300) / 300;
      box(p, [255, 240, 200, 110], MX + (noise(i) - 0.5) * (120 + u * 300), 60 + u * 360, CELL, CELL);
    }
  },
  talk(g, p, t, scene) {
    bands(p, [28, 14, 30], [96, 58, 44], 0, 510);
    glow(p, [255, 220, 150], MX, 230, 420, 300);
    for (const side of [-1, 1]) {
      const edge = MX + side * 480;
      poly(p, [112, 20, 44], [[edge, 0], [edge - side * 110, 0], [edge - side * 40, 300], [edge - side * 80, 510], [edge, 510]]);
    }
    box(p, [86, 56, 40], 0, 470, W, 40);
    you(g, scene, MX - 190, 350, 290, 'right');
    doll(p, MX + 190, 462, 7.4 + Math.sin(t * 0.03) * 0.08);
    for (let i = 0; i < 18; i++) { // something small and warm between you
      const a = i * 2.4 + t * 0.012, r = 18 + (i % 6) * 11;
      box(p, [255, 230, 150, 120 + 120 * Math.abs(Math.sin(t * 0.05 + i))], MX + Math.cos(a) * r, 250 + Math.sin(a) * r * 0.7, CELL, CELL);
    }
  },
  song(g, p, t, scene) {
    stage(p);
    box(p, [150, 110, 50], MX - 200, 86, 400, 12);
    for (let i = 0; i < 5; i++) {
      const ringing = Math.floor(t / 28) % 5 === i, x = MX - 160 + i * 80, swing = ringing ? Math.sin(t * 0.5) * 8 : 0;
      box(p, [120, 90, 40], x - 2, 98, CELL, 20);
      if (ringing) glow(p, [255, 250, 190], x + swing, 138, 50);
      poly(p, ringing ? [255, 248, 200] : [232, 182, 60], [[x - 8 + swing, 116], [x + 8 + swing, 116], [x + 18 + swing, 146], [x + 28 + swing, 158], [x - 28 + swing, 158], [x - 18 + swing, 146]]);
      box(p, [110, 76, 20], x - 6 + swing * 1.5, 160, 12, 10);
    }
    [[218, false], [742, true]].forEach(([x, sad], side) => {
      const y = 222 + Math.sin(t * 0.04 + side * 2) * 9, size = 1.3, hung = maskGrid(g, x, y, 1.5 * size);
      NECK.forEach(([dx, dy], k) => {
        const ax = x + dx * size, ay = y + dy * size;
        tentacle(hung, ax, ay, ax + (k - 1.5) * 38 + Math.sin(t * 0.03 + k + side) * 10, ay + 140, 5, t + k * 20 + side * 40, size);
      });
      paintMask(g, x, y, 1.5 * size, sad);
    });
    you(g, scene, MX - 74, 362, 166, 'right', true);
    doll(p, MX + 78, 430, 4.1);
    for (let i = 0; i < 18; i++) { // their song, going up from both sides to the bells
      const u = ((t + i * 23) % 260) / 260, side = i % 2 ? 1 : -1;
      const x = MX + side * (240 - u * 200) + Math.sin(u * 8 + i) * 18, y = 240 - Math.sin(u * Math.PI * 0.5) * 90 + Math.sin(i) * 30;
      box(p, [255, 224, 140, 255 * (1 - u)], x, y, 10, 8); box(p, [255, 224, 140, 255 * (1 - u)], x + 8, y - 18, CELL, 22);
    }
  },
  asleep(g, p, t, scene) {
    box(p, [46, 52, 76], 0, 0, W, 424);
    for (let x = 60; x < W; x += 180) box(p, [60, 68, 96], x, 0, 12, 424);
    box(p, [104, 112, 142], 130, 62, 320, 196);
    box(p, [8, 10, 24], 146, 78, 288, 164);
    for (let i = 0; i < 30; i++) {
      const x = 150 + ((noise(i) * 276 - t * (0.4 + (i % 3) * 0.3)) % 276 + 276) % 276;
      box(p, [220, 232, 255], x, 84 + noise(i + 33) * 150, CELL, CELL);
    }
    planet(g, 'Primer', 370, 140, 56);
    box(p, [150, 110, 70], 660, 164, 190, 12);
    poly(p, [48, 14, 70], [[726, 164], [718, 148], [736, 150], [730, 96], [790, 96], [784, 150], [802, 148], [794, 164]]); // his hat, on the shelf
    box(p, [32, 38, 58], 0, 424, W, H - 424);
    box(p, [104, 112, 142], 0, 424, W, CELL * 2);
    glow(p, [255, 210, 140], 600, 330, 330, 170);
    box(p, [120, 82, 54], 396, 300, 20, 168); box(p, [120, 82, 54], 846, 356, 20, 112); // the bunk
    box(p, [120, 82, 54], 400, 408, 460, 26);
    box(p, [214, 214, 224], 414, 382, 434, 28);
    box(p, [244, 244, 250], 420, 356, 96, 30);
    const breath = Math.sin(t * 0.035) * 5;
    gem(p, [222, 186, 160], 472, 346, 30, 28);
    poly(p, [170, 166, 176], [[438, 346], [446, 316], [480, 310], [506, 330], [474, 328]]);
    box(p, [70, 40, 40], 466, 344, 12, CELL); box(p, [70, 40, 40], 486, 344, 12, CELL); // eyes shut
    poly(p, [128, 80, 150], [[500, 372], [560, 338 - breath], [700, 350 - breath], [846, 368], [846, 410], [500, 410]]);
    poly(p, [162, 112, 186], [[500, 372], [560, 338 - breath], [588, 344 - breath], [534, 380], [534, 410], [500, 410]]);
    for (const x of [620, 710, 790]) box(p, [104, 62, 126], x, 360, CELL, 50);
    for (let i = 0; i < 3; i++) {
      const u = ((t + i * 40) % 120) / 120;
      g.text('Z', 500 + u * 60 + i * 4, 300 - u * 80, 2, rgb(255, 240, 200, 255 * (1 - u)));
    }
    gem(p, [14, 16, 28, 150], 296, 468, 62, 10);
    you(g, scene, 296, 398, 144, 'right', true);
  },
  worlds(g, p, t, scene) {
    stars(p, t, 0.1);
    const outer = PLANETS.filter(n => n !== 'Empyrean');
    const at = i => { // one winding way, from the middle out
      const a = -Math.PI / 2 + i * 0.62, r = 128 + i * 10.5;
      return [MX + Math.cos(a) * r * 1.45, 252 + Math.sin(a) * r * 0.74];
    };
    outer.forEach((name, i) => {
      const [x, y] = at(i);
      if (i && t > i * 9) {
        const [fx, fy] = at(i - 1);
        for (let k = 1; k < 9; k++) box(p, [255, 224, 140, 150], fx + (x - fx) * k / 9, fy + (y - fy) * k / 9, CELL, CELL);
      }
    });
    outer.forEach((name, i) => {
      if (t < i * 9) return;
      const [x, y] = at(i);
      planet(g, name, x, y, 40 + i * 1.4);
    });
    const seen = scene.state.progress.done.includes('Empyrean');
    glow(p, [255, 220, 130], MX, 252, 120 + Math.sin(t * 0.04) * 10);
    planet(g, 'Empyrean', MX, 252, 112);
    if (!seen) gem(p, [10, 8, 20, 120], MX, 252, 56); // not yet stood on
  },
  ark(g, p, t, scene) {
    stars(p, t, 0.1);
    const all = A.tubes(), life = all.filter(x => x.kind === 'life'), items = all.filter(x => x.kind === 'item');
    for (const [list, top, speed] of [[items, 120, 1.1], [life, 300, -0.8], [items.slice().reverse(), 440, 0.7]]) {
      const long = list.length * 62;
      list.forEach((entry, i) => {
        const x = ((i * 62 - t * speed) % long + long) % long - 31;
        if (x < W + 31) tube(p, x, top, 1.4, entry, A.has(scene.state, entry.key), t);
      });
    }
  },
  stats(g, p, t, scene) {
    stars(p, t, 0.1);
    const state = scene.state, mins = Math.floor(state.timeMs / 60000), deeds = Object.values(state.deeds ?? {});
    const lives = A.tubes().filter(x => x.kind === 'life'), kept = A.tubes().filter(x => x.kind === 'item');
    const rows = [
      ['TIME ABOARD', `${Math.floor(mins / 60)} H ${mins % 60} MIN`],
      ['WORLDS FINISHED', `${PLANETS.filter(n => state.progress.done.includes(n)).length} OF ${PLANETS.length}`],
      ['ITEMS KEPT', `${kept.filter(x => A.has(state, x.key)).length} OF ${kept.length}`],
      ['LIVING THINGS KEPT', `${lives.filter(x => A.has(state, x.key)).length} OF ${lives.length}`],
      ['SOMEBODY HELPED', `${deeds.filter(d => d === 'helped').length}`],
      ['SOMEBODY HURT', `${deeds.filter(d => d === 'hurt').length}`],
      ['ENDINGS SEEN', `${state.story?.endings.filter(e => S.CHOICES.includes(e)).length ?? 0} OF ${S.CHOICES.length}`],
    ];
    rows.forEach(([name, value], i) => {
      if (t < i * 22) return;
      g.shadowed(name, 230, 90 + i * 40, 2, '#fff');
      g.shadowed(value, 730 - textWidth(value, 2), 90 + i * 40, 2, rgb(255, 224, 140));
    });
  },
  seal(g, p, t, scene) {
    stars(p, t, 0.3);
    for (let i = 0; i < 24; i++) { // rays
      const a = i / 24 * Math.PI * 2 + t * 0.004;
      poly(p, [255, 214, 90, 40], [[MX, 240], [MX + Math.cos(a - 0.06) * 600, 240 + Math.sin(a - 0.06) * 600], [MX + Math.cos(a + 0.06) * 600, 240 + Math.sin(a + 0.06) * 600]]);
    }
    for (const side of [-1, 1]) poly(p, [168, 30, 44], [[MX + side * 40, 300], [MX + side * 150, 470], [MX + side * 96, 456], [MX + side * 62, 492], [MX, 320]]);
    poly(p, [160, 116, 30], Array.from({ length: 48 }, (_, i) => {
      const a = i / 48 * Math.PI * 2, r = i % 2 ? 160 : 182;
      return [MX + Math.cos(a) * r, 240 + Math.sin(a) * r];
    }));
    disc(p, [240, 196, 80], MX, 240, 144);
    disc(p, [255, 230, 150], MX, 240, 124);
    bar(p, MX, 232, 70);
    g.label('UNMAPPED', MX, 136, 4, rgb(120, 70, 16));
    g.label('FINISHED', MX, 312, 4, rgb(120, 70, 16));
    if (scene) for (let i = 0; i < 70; i++) { // paper rain
      const x = noise(i) * W + Math.sin(t * 0.03 + i) * 20, y = (noise(i + 80) * H + t * (1 + noise(i + 160))) % H;
      box(p, [[255, 224, 140], [150, 226, 255], [255, 150, 170], [170, 255, 170]][i % 4], x, y, 8, 12);
    }
  },
};

// ---- the shots ----

const CREDITS = [
  ['UNMAPPED', 4], [''], ['THE PILOT', 1], ['YOU', 3], [''], ['YOUR TUTOR', 1], ['PIP, A LUSK', 2], [''], ['ON THE OTHER END OF THE STRINGS', 1], ['THE PUPPET MASTER', 2], [''],
  ['THE HELPERS', 1], ['MIRTH AND WOE', 2], [''], ['THE WORLDS', 1],
  ...['PRIMER', 'VIGIL', 'DOODLUM', 'HOLLOWHALL', 'FLESHENG', 'CORONA', 'TESSERON', 'GAMBIT', 'CIRCUITRA', 'OSSEON', 'TEMPUS', 'NULL', 'CORRIDOR', 'MIRE', 'MIDDEN', 'DERMA', 'LOOM', 'MURMUR', 'SLANT', 'FOLDROCK', 'LETHE', 'EMPYREAN'].map(n => [n, 2]),
  [''], ['MADE IN GREENFOOT, THEN CARRIED INTO YOUR BROWSER', 1], [''], ['THANK YOU FOR PLAYING', 3],
];

const FILMS = {
  prologue: { song: 'atmospheric_piano', shots: [
    ['planets', 'Twenty worlds are out there, and you have a ship.'],
    ['strings', 'The people on them say they are not quite their own. That something above them decides what stays, and what moves.'],
    ['ship', 'Go and stand on them. Look for yourself.'],
  ] },
  onelast: { song: 'horizon', shots: [
    ['worlds', 'Every world but one has had you on it.'],
    ['master', 'The last one is Empyrean. Somebody there has been waiting a long time, holding very still.'],
  ] },
  wings: { song: 'horizon', credits: true, title: 'THE GOOD GOD', shots: [
    ['aloft', 'You leave his face where it fell. The wings open, and you are god now.'],
    ['free', 'The first thing you do as god is let go. Every world drifts off its own way, and you let it.'],
    ['onward', 'You fly among them. Things grow where you pass, and you never once pull.'],
  ] },
  pen: { song: 'puppet', credits: true, title: 'THE EVIL GOD', shots: [
    ['table', 'His face is still warm. You put it on, and you are god now.'],
    ['strings', 'Only until things calm down, you think. Then you tie one more string, and one more.'],
    ['pen', 'Nothing moves unless you move it. You call that peace. Nobody else is allowed to call it anything.'],
    ['master', 'Somewhere, a ship is coming. You already have hold of it.'],
  ] },
  all: { song: 'victory', credits: true, title: 'EVERYTHING', finale: true, shots: [
    ['worlds', 'Every world has had you on it.'],
    ['ark', 'Every item, and one of every living thing, is kept.'],
    ['stats', 'This is how you did it.'],
    ['planets', 'There is nothing left to collect.'],
    ['seal', 'THE END. You finished UNMAPPED. All of it.'],
  ] },
};
const STORE = 'unmapped.endings';
/** The endings seen on this visit, or brought back by a save. */
export function seenEndings() {
  try { return JSON.parse(visit.getItem(STORE)) ?? []; } catch { return []; }
}
function remember(id) {
  if (!FILMS[id].title) return;
  try { visit.setItem(STORE, JSON.stringify([...new Set([...seenEndings(), id])])); } catch { /* no storage here */ }
}

export class Cinema {
  constructor() {
    this.state = null;
    this.reset();
  }

  /** A new or loaded game: only what it asks from now on. */
  reset() {
    this.key = null;
    this.film = null;
    this.queue = [];
    this.n = 0;
  }

  get up() { return this.film !== null; }
  get song() { return this.film?.song ?? null; }

  /** Starts whatever the game has just asked for. `key` stays the same for as long as it is the same game. */
  watch(state, me, key) {
    this.me = me;
    this.state = state;
    if (this.key !== key) {
      this.reset();
      this.key = key;
      this.n = state.story?.show?.n ?? 0;
      return;
    }
    const ask = state.story?.show;
    if (ask && ask.n > this.n) {
      this.n = ask.n;
      this.queue.push(ask.id);
    }
    if (!this.film && this.queue.length) this.play(this.queue.shift());
  }

  play(id) {
    if (!FILMS[id]) return;
    this.film = { id, ...FILMS[id] };
    Object.assign(this, { shot: 0, t: 0, typed: 0, part: 'shots', roll: 0 });
    remember(id);
  }

  next() {
    const film = this.film;
    Object.assign(this, { t: 0, typed: 0 });
    if (this.part === 'shots') {
      if (++this.shot < film.shots.length) return;
      if (film.credits) { this.part = 'credits'; this.roll = 0; return; }
    } else if (this.part === 'credits') {
      this.part = 'end';
      sfx('victory', 90);
      return;
    }
    this.film = null;
  }

  update(input) {
    if (!this.film) return;
    this.t++;
    const go = input.pressed.has('e') || input.pressed.has('enter') || input.pressed.has(' ') || input.clicks.length > 0;
    if (input.pressed.has('backspace')) { // straight to the last card
      if (this.part !== 'end' && this.film.credits) { this.part = 'end'; this.t = 0; }
      else this.film = null;
      return;
    }
    if (this.part === 'shots') {
      const words = this.film.shots[this.shot][1];
      if (this.typed < words.length) {
        this.typed = Math.min(words.length, this.typed + 0.8);
        if (go) this.typed = words.length;
      } else if (go) this.next();
    } else if (this.part === 'credits') {
      this.roll += input.held.has('e') || input.mouse.down ? 6 : 1.25;
      if (this.roll > H + CREDITS.length * 36) this.next();
    } else if (go && this.t > 60) this.film = null;
  }

  draw(ctx) {
    const film = this.film;
    if (!film) return;
    const g = new G(ctx), p = pixelled(g, 0, 0, CELL);
    const scene = { state: this.state, outfit: this.state.players[this.me]?.outfit ?? 0 };
    ctx.imageSmoothingEnabled = false;
    box(g, [10, 8, 20], 0, 0, W, H);
    if (this.part === 'shots') {
      const [art, words] = film.shots[this.shot];
      ART[art](g, p, this.t, scene);
      box(g, [6, 4, 12, 230], 0, H - 132, W, 132);
      box(g, [214, 170, 80], 0, H - 134, W, 3);
      wrap(words.slice(0, Math.floor(this.typed)), 430).forEach((line, i) => g.text(line, 60, H - 112 + i * 22, 2, '#fff'));
      if (this.typed >= words.length && this.t % 50 < 35) g.text('E', W - 40, H - 28, 2, rgb(255, 224, 140));
      g.text('BACKSPACE: SKIP', 12, H - 14, 1, rgb(130, 140, 180));
      if (this.t < 30) box(g, [10, 8, 20, 255 * (1 - this.t / 30)], 0, 0, W, H - 134);
    } else if (this.part === 'credits') {
      stars(p, this.t, 0.1);
      let y = H - this.roll;
      for (const [line, size = 1] of CREDITS) {
        if (line && y > -40 && y < H) g.label(line, MX, y, size, size === 1 ? rgb(160, 175, 220) : '#fff');
        y += 36;
      }
      g.text('HOLD E: FASTER', 12, H - 14, 1, rgb(130, 140, 180));
    } else {
      const done = seenEndings().filter(e => S.CHOICES.includes(e)).length;
      if (film.finale) {
        ART.seal(g, p, this.t, scene);
        g.label('YOU FINISHED EVERYTHING THERE IS', MX, 540, 3, '#fff');
      } else {
        stars(p, this.t, 0.1);
        g.label('THE END', MX, 190, 8, '#fff');
        g.label(film.title, MX, 290, 3, rgb(255, 224, 140));
        g.label(`ENDINGS FOUND: ${done} OF ${S.CHOICES.length}`, MX, 360, 2, rgb(160, 175, 220));
        g.label(done < S.CHOICES.length ? 'AN ENCORE ON THE GREAT STAGE LETS YOU CHOOSE AGAIN' : 'BOTH ENDINGS SEEN. FILL THE ARK TO FINISH IT ALL.', MX, 392, 1, rgb(160, 175, 220));
      }
      if (this.t > 60) g.label('E TO GO BACK', MX, H - 26, 1, rgb(255, 224, 140));
    }
  }
}
