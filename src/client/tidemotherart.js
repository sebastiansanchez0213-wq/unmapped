// CAPTAIN INKBEARD, the pirate squid of Osseon's acid sea (sim/tidemother.js): a drowned captain with glowing eyes, a
// beard of tentacles, a long coat and a red claw for a hand. Also its attacks (arms, cannon shot, the sweep, ink, the
// whirlpool and the ram) and the orb it leaves.
// Square pixels: 3 to a block on the captain and its arms, 5 on the water, over the game's own acid-sea ground.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as T from '../sim/tidemother.js';
import { rgb } from './g.js';
import * as Dots from './dots.js';

const S = 5, F = 4, K = 0.75, W = 160, H = 176; // drawn on a W x H plan, kept at K of that in F px blocks
const INK = '#02050c';
const SKIN = ['#05202c', '#0a3644', '#10525e', '#1a7478', '#3aa8a0'];
const COAT = ['#060a1a', '#0c142e', '#142146', '#223864', '#3a5a8c'];
const CLAW = ['#2c0814', '#551222', '#842230', '#b23a38', '#de6a52'];
const HAT = ['#05081a', '#0c1230', '#18224a', '#2a3a6c'];
const GOLD = '#b88c38', GOLD_L = '#e8c466', GOLD_D = '#6e4e20', BONE = '#c8c8b4', BONE_D = '#7c8078';
const SUCK = '#7cc8bc';
const made = new Map();
/** What he calls his parrot: a knot of red flesh under a thorned ridge of gristle, two torn skins that do not match, and trailing feelers. */
const parrotArt = up => Dots.picture(`tidemother parrot ${up}`, 33, 23, () => {
  const { poly, bar, line, rect, dot, tone } = Dots, skin = (x, y, c) => ((x * 2 + y * 3) % 11 === 0 ? tone(c, -0.34) : Dots.hash(x >> 1, y >> 1, 31) > 0.82 ? tone(c, 0.18) : c), S = { rag: 0.3 };
  const wet = '#356e62';
  poly(up ? [[14, 9], [11, 4], [1, 1], [5, 4], [1, 7], [7, 7], [4, 11], [10, 9], [13, 12]] : [[14, 9], [8, 8], [1, 13], [5, 12], [2, 18], [8, 14], [9, 18], [11, 13], [14, 12]], wet, skin, S);
  poly(up ? [[18, 8], [23, 2], [32, 3], [27, 5], [30, 9], [24, 8], [20, 11]] : [[18, 9], [25, 9], [31, 16], [27, 14], [25, 18], [22, 13], [18, 12]], tone(wet, -0.16), skin, S);
  for (const [x, y] of up ? [[2, 2], [2, 7], [5, 10], [30, 3], [29, 8]] : [[2, 12], [3, 17], [9, 17], [30, 15], [25, 17]]) line(14 + (x > 16 ? 4 : 0), 9, x, y, '#74a08c');
  for (const p of [[[13, 14, 1.3], [11, 18, 0.9], [13, 21, 0.6]], [[16, 15, 1.2], [17, 19, 0.6]], [[19, 13, 1.1], [22, 16, 0.8], [21, 20, 0.6]]]) { bar(p, '#6a62a8', null, { rag: 0 }); const [x, y] = p[p.length - 1]; rect(x - 1, y, 2, 2, '#b8d8c8'); }
  poly([[12, 6], [15, 3], [18, 5], [21, 8], [20, 13], [16, 16], [12, 14], [11, 10]], '#b0404c', (x, y, c) => ((x + y * 2) % 7 === 0 ? tone(c, -0.3) : Dots.hash(x >> 1, y >> 1, 32) > 0.78 ? tone(c, 0.2) : c), S);
  bar([[14, 5, 1.4], [11, 2, 0.8], [8, 3, 0.5]], '#b0404c', null, { rag: 0 }); // one horn of gristle, to one side
  line(20, 7, 16, 10, '#d8706a'); line(16, 10, 15, 13, '#d8706a'); line(15, 13, 12, 13, '#d8706a'); // a raised ridge of gristle winding over it
  for (const [x, y, u, v] of [[21, 6, 1, -1], [17, 8, -1, -1], [17, 12, 1, 1], [12, 14, -1, 1]]) { dot(x, y, '#e0cca8'); dot(x + u, y + v, '#e0cca8'); }
  for (const [x, y] of up ? [[6, 6], [7, 6], [26, 5], [9, 9]] : [[6, 13], [5, 14], [26, 13], [10, 13]]) { dot(x, y, null); dot(x + 1, y, null); } // holes worn in the skins
});

/** Paint a picture on a grid of cells, give it a dark edge, and keep it. The shapes are given in plan units. */
function sheet(key, planW, planH, paint) {
  let c = made.get(key);
  if (c) return c;
  const w = Math.round(planW * K), h = Math.round(planH * K);
  const cells = new Array(w * h).fill(null);
  const dot = (x, y, colour) => { if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = colour; };
  const box = (x, y, bw, bh, colour) => {
    const x0 = Math.round(x * K), y0 = Math.round(y * K), x1 = Math.max(x0 + 1, Math.round((x + bw) * K)), y1 = Math.max(y0 + 1, Math.round((y + bh) * K));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) dot(i, j, colour);
  };
  const oval = (px, py, prx, pry, colour) => {
    const cx = px * K, cy = py * K, rx = prx * K, ry = pry * K;
    for (let j = Math.ceil(cy - ry); j <= cy + ry; j++) {
      const half = rx * Math.sqrt(Math.max(0, 1 - ((j - cy) / ry) ** 2));
      for (let i = Math.round(cx - half); i <= Math.round(cx + half); i++) dot(i, j, colour);
    }
  };
  const poly = (plan, colour) => {
    const points = plan.map(([x, y]) => [x * K, y * K]), ys = points.map(p => p[1]);
    for (let j = Math.floor(Math.min(...ys)); j <= Math.max(...ys); j++) {
      const cross = [];
      points.forEach(([x0, y0], k) => {
        const [x1, y1] = points[(k + 1) % points.length];
        if ((y0 <= j + 0.5) !== (y1 <= j + 0.5)) cross.push(x0 + (j + 0.5 - y0) / (y1 - y0) * (x1 - x0));
      });
      cross.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cross.length; k += 2) for (let i = Math.round(cross[k]); i < Math.round(cross[k + 1]); i++) dot(i, j, colour);
    }
  };
  const line = (x0, y0, x1, y1, colour, thick = 1) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) box(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, thick, thick, colour);
  };
  /** A rounded limb along `at(k)`, from radius r0 to r1, lit from the upper left, with its own dark edge. */
  const tube = (at, r0, r1, shades, suckers = 0) => {
    const steps = 90, each = fn => { for (let n = 0; n <= steps; n++) { const k = n / steps, [x, y] = at(k); fn(x, y, r0 + (r1 - r0) * k, n); } };
    each((x, y, r) => oval(x, y, r + 1, r + 1, INK));
    each((x, y, r) => oval(x, y, r, r, shades[0]));
    each((x, y, r) => oval(x - r * 0.15, y - r * 0.15, r * 0.75, r * 0.75, shades[1]));
    if (!suckers) return;
    each((x, y, r, n) => {
      if (n % 15 !== 7 || r < 3 || n > steps - 10) return;
      box(x + suckers * r * 0.5 - 1, y, 2.7, 2.7, SUCK);
    });
  };
  paint({ box, oval, poly, line, tube });
  c = Object.assign(document.createElement('canvas'), { width: w * F, height: h * F });
  const g = c.getContext('2d');
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const own = cells[j * w + i];
      const edge = !own && ((i > 0 && cells[j * w + i - 1]) || (i < w - 1 && cells[j * w + i + 1]) || (j > 0 && cells[(j - 1) * w + i]) || (j < h - 1 && cells[(j + 1) * w + i]));
      if (!own && !edge) continue;
      g.fillStyle = own || INK;
      g.fillRect(i * F, j * F, F, F);
    }
  }
  made.set(key, c);
  return c;
}

/** The captain. `frame` waves the arms; `glare` 0 the eyes nearly shut, 1 lit, 2 blazing with the beard flaring. */
export function captain(frame, glare) {
  return sheet(`captain${frame}_${glare}`, W, H, ({ box, oval, poly, line, tube }) => {
    const phase = frame * Math.PI / 2;
    const wave = k => Math.sin(k * 6 + phase) * 4 * k;
    const both = points => points.map(([x, y]) => [W - x, y]).reverse();

    // arms of the squid, curling up out of the water behind the coat
    tube(k => [34 - k * 28 + Math.sin(k * 5) * 5 + wave(k), 170 - k * 74], 8, 1.5, SKIN, 1);
    tube(k => [126 + k * 26 - Math.sin(k * 5) * 4 - wave(k), 172 - k * 34 - Math.sin(k * 3) * 10], 8, 1.5, SKIN, -1);

    // the high collar behind the head
    poly([[34, 48], [60, 74], [56, 90], [36, 80]], COAT[2]); line(34, 48, 60, 74, COAT[4], 2); line(34, 48, 36, 80, GOLD_D);
    poly(both([[34, 48], [60, 74], [56, 90], [36, 80]]), COAT[1]); line(126, 48, 100, 74, COAT[3], 2); line(126, 48, 124, 80, GOLD_D);

    // the long coat
    poly([[50, 80], [110, 80], [140, 94], [132, 124], [118, 136], [132, 176], [28, 176], [42, 136], [28, 124], [20, 94]], COAT[1]);
    poly([[50, 80], [20, 94], [28, 124], [42, 136], [28, 176], [44, 176], [54, 134], [44, 104]], COAT[2]);
    poly(both([[50, 80], [20, 94], [28, 124], [42, 136], [28, 176], [44, 176], [54, 134], [44, 104]]), COAT[0]);
    line(50, 80, 20, 94, COAT[4], 2); line(20, 94, 28, 124, COAT[3], 2);
    line(110, 80, 140, 94, COAT[3], 1);
    // the folds, the dark inside, the lapels
    poly([[64, 84], [96, 84], [88, 140], [72, 140]], COAT[0]);
    poly([[56, 82], [68, 84], [74, 134], [62, 128], [52, 100]], COAT[2]); line(56, 82, 52, 100, COAT[4]); line(52, 100, 62, 128, COAT[3]);
    poly(both([[56, 82], [68, 84], [74, 134], [62, 128], [52, 100]]), COAT[1]); line(104, 82, 108, 100, COAT[3]);
    for (const [x0, y0, x1, y1] of [[48, 148, 40, 175], [62, 150, 58, 175], [100, 150, 106, 175], [114, 148, 124, 175]]) {
      line(x0, y0, x1, y1, COAT[0], 2);
    }
    poly([[76, 148], [84, 148], [94, 176], [66, 176]], INK);
    // two rows of brass buttons
    for (let y = 100; y <= 164; y += 12) {
      if (y > 130 && y < 148) continue;
      for (const x of [56 - (y > 140 ? 3 : 0), 101 + (y > 140 ? 3 : 0)]) { oval(x + 1, y + 1, 3, 3, GOLD_D); box(x, y, 2.7, 2.7, GOLD); }
    }
    // fringed shoulder boards
    for (const side of [0, 1]) {
      const m = x => (side ? W - 1 - x : x);
      poly([[m(24), 91], [m(48), 80], [m(52), 86], [m(28), 97]], side ? GOLD_D : GOLD);
      line(m(24), 91, m(48), 80, side ? GOLD : GOLD_L);
      for (let k = 0; k < 4; k++) line(m(26 + k * 6), 96 - k * 3, m(25 + k * 6), 104 - k * 3, GOLD, 2);
    }
    // belt and buckle
    poly([[42, 134], [118, 134], [119, 145], [41, 145]], '#080a14'); line(42, 134, 117, 134, HAT[3]);
    box(69, 130, 22, 19, GOLD_D); box(70, 131, 20, 17, GOLD); box(74, 135, 12, 9, '#080a14'); box(79, 135, 3, 9, GOLD); line(70, 131, 89, 131, GOLD_L);

    // sleeves with deep cuffs
    tube(k => [34 - k * 14, 100 + k * 32], 11, 10, COAT);
    tube(k => [126 + k * 10, 100 + k * 18], 11, 10, COAT);
    poly([[8, 126], [32, 132], [30, 142], [6, 136]], COAT[3]); line(8, 126, 32, 132, GOLD); line(6, 136, 30, 142, GOLD_D);
    poly([[126, 120], [147, 108], [153, 117], [132, 129]], COAT[2]); line(126, 120, 147, 108, GOLD); line(132, 129, 153, 117, GOLD_D);
    // one hand is a bunch of feelers
    for (let k = 0; k < 4; k++) {
      tube(t => [11 + k * 5 + (k - 1.7) * 7 * t + Math.sin(t * 4 + k + phase) * 4 * t, 139 + t * (20 + (k % 2) * 9) - Math.max(0, t - 0.75) * 26], 3.5, 1, SKIN, k < 2 ? 1 : -1);
    }
    // the other a great claw
    tube(k => [141 + k * 6 - Math.max(0, k - 0.55) * 20, 104 - k * 40], 11, 1, CLAW);
    tube(k => [133 - Math.sin(k * 2.7) * 9 + k * 4, 101 - k * 27], 7, 1, CLAW);
    oval(139, 105, 14, 12, CLAW[1]); oval(137, 103, 11, 9, CLAW[2]); oval(134, 100, 6, 5, CLAW[3]); box(131, 97, 3, 2, CLAW[4]);
    line(128, 110, 148, 112, CLAW[0], 2);
    // the head: swollen, wet and wrinkled
    oval(80, 58, 31, 28, INK);
    oval(80, 58, 30, 27, SKIN[1]);
    oval(75, 55, 22, 22, SKIN[2]);
    oval(66, 60, 8, 14, SKIN[3]);
    poly([[52, 66], [108, 66], [98, 88], [62, 88]], SKIN[1]);
    poly([[96, 40], [110, 56], [106, 74], [96, 82], [100, 60]], SKIN[0]);
    line(53, 54, 55, 72, SKIN[3], 2);
    // the hat's shadow over the brow
    oval(80, 48, 30, 12, SKIN[0]);
    // the eyes: two slits glowing out of the dark, slanted down to the middle
    const eye = (m) => {
      const at = points => points.map(([x, y]) => [m < 0 ? x : W - x, y]);
      const mid = m < 0 ? 67 : 93;
      poly(at([[53, 52], [78, 62], [77, 73], [62, 73], [55, 66]]), INK);
      if (glare) {
        poly(at([[56, 56], [76, 64], [74, 70], [64, 69], [58, 63]]), '#d87a08');
        poly(at([[58, 58], [75, 65], [72, 68], [65, 68], [60, 62]]), '#ffd21e');
        poly(at([[63, 61], [73, 65], [71, 67], [66, 66]]), glare > 1 ? '#ffffff' : '#fff7b0');
      } else { // spent: only a dull line each
        poly(at([[58, 62], [76, 66], [75, 68], [60, 65]]), '#7a4a0c');
        line(m < 0 ? 64 : 88, 64, m < 0 ? 72 : 96, m < 0 ? 66 : 64, '#c88818');
      }
      // the heavy lid cutting across the top
      poly(at([[50, 48], [78, 59], [78, 64], [52, 55]]), SKIN[1]);
      poly(at([[50, 48], [78, 59], [78, 60], [50, 50]]), SKIN[m < 0 ? 3 : 2]);
      poly(at([[52, 55], [78, 64], [78, 65], [52, 57]]), INK);
    };
    eye(-1); eye(1);
    poly([[77, 54], [83, 54], [84, 76], [76, 76]], SKIN[1]); line(78, 56, 78, 74, SKIN[3]); line(82, 58, 82, 74, SKIN[0]);

    // the beard: thick tentacles down over the chest, the outer ones curling up
    const flare = glare > 1 ? 1.6 : 1;
    const beard = [[58, -34, 40, 6.5], [102, 34, 40, 6.5], [64, -24, 62, 7], [96, 25, 58, 7], [70, -13, 70, 7], [90, 12, 76, 7], [75, -3, 54, 6], [85, 4, 46, 6]];
    beard.forEach(([x, lean, long, r], n) => {
      const turn = lean < 0 ? -1 : 1;
      tube(t => [x + lean * flare * t * t + Math.sin(t * 5 + phase + n * 1.7) * 4 * t + turn * Math.max(0, t - 0.72) * 38,
        72 + Math.sin(Math.min(1, t * 1.1) * Math.PI / 2) * long - Math.max(0, t - 0.76) * 66], r, 1, SKIN, n < 6 && n % 3 !== 1 ? -turn : 0);
    });
    oval(80, 75, 9, 6, SKIN[1]); oval(78, 73, 6, 3, SKIN[2]); line(74, 79, 86, 79, SKIN[0]);

    // the hat: a wide tricorn, battered, turned up at both sides
    poly([[50, 36], [54, 14], [64, 6], [80, 3], [96, 6], [106, 14], [110, 36]], HAT[1]);
    poly([[54, 14], [64, 6], [80, 3], [80, 10], [66, 14], [58, 28], [52, 34]], HAT[2]);
    line(54, 14, 64, 6, HAT[3]); line(64, 6, 80, 3, HAT[3]);
    const brim = [[8, 16], [28, 30], [52, 34], [80, 28], [108, 34], [132, 30], [152, 16], [146, 36], [128, 48], [108, 52], [80, 45], [52, 52], [32, 48], [14, 36]];
    poly(brim.map(([x, y]) => [x, y + 2]), INK);
    poly(brim, HAT[0]);
    poly([[8, 16], [28, 30], [52, 34], [80, 28], [108, 34], [132, 30], [152, 16], [147, 28], [130, 39], [108, 42], [80, 36], [52, 42], [30, 39], [13, 28]], HAT[1]);
    for (let k = 0; k < 6; k++) {
      const [x0, y0] = brim[k], [x1, y1] = brim[k + 1];
      line(x0, y0, x1, y1, GOLD, 2); line(x0, y0, x1, y1, k < 3 ? GOLD_L : GOLD);
    }
    line(52, 51, 80, 44, GOLD_D); line(80, 44, 108, 51, GOLD_D);
        // skull and bones
    for (let k = 0; k < 2; k++) line(66, 16 + k * 13, 92, 29 - k * 13, BONE_D, 2);
    oval(80, 19, 8, 7, BONE); box(76, 24, 9, 5, BONE); box(75, 18, 4, 4, INK); box(82, 18, 4, 4, INK); box(80, 23, 2, 2, INK);
  });
}

/** An arm come up out of the sea. */
function limb(frame, h) {
  return sheet(`limb${frame}_${h}`, 48, h + 4, ({ tube }) => {
    tube(k => [24 + Math.sin(k * 5 + frame * Math.PI / 2) * 9 * k, h + 2 - k * (h - 4)], 10, 1.5, SKIN, 1);
  });
}
const block = (g, x, y, w, h) => g.fill(Math.round(x / S) * S, Math.round(y / S) * S, w, h);

/** Foam round a thing in the water. */
function foam(g, x, y, rx, clock) {
  for (let i = -rx; i <= rx; i += 10) {
    const lift = (Math.floor(clock / 7) + Math.floor(i / 10)) % 3;
    g.color(222, 255, 214, 210); block(g, x + i, y - lift * 4, 10, 5);
    g.color(120, 230, 160, 160); block(g, x + i + 5, y + 5, 10, 5);
  }
}

/** The top `up` (0 to 1) of a picture standing with its foot at (x, y). */
function rising(g, image, x, y, up) {
  const tall = Math.max(1, Math.round(image.height * up));
  g.ctx.drawImage(image, 0, 0, image.width, tall, Math.round(x - image.width / 2), Math.round(y - tall), image.width, tall);
}

// ---- the attacks ----

const hash = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = v => Math.max(0, Math.min(1, v));
/** A square of `size` with its middle at (x, y), on a 4 px grid, its corners knocked off when it is big enough. */
function knob(g, x, y, size) {
  const n = Math.max(4, Math.round(size / 4) * 4), X = Math.round((x - n / 2) / 4) * 4, Y = Math.round((y - n / 2) / 4) * 4;
  if (n < 12) return g.fill(X, Y, n, n);
  g.fill(X + 4, Y, n - 8, n);
  g.fill(X, Y + 4, n, n - 8);
}

/** A long arm of his along `at(k)`: dark edge, three shades, rings of muscle and a row of suckers. */
function rope(g, at, r0, r1, clock, suckers = 1) {
  const pts = [];
  const steps = 40;
  for (let n = 0; n <= steps; n++) { const k = n / steps, [x, y] = at(k); pts.push([x, y, r0 + (r1 - r0) * k, n]); }
  const pass = (colour, fn) => { g.color(...colour); for (const [x, y, r, n] of pts) fn(x, y, r, n); };
  pass([2, 5, 12], (x, y, r) => knob(g, x, y, r * 2 + 8));
  pass([8, 36, 50], (x, y, r) => knob(g, x, y, r * 2));
  pass([16, 82, 94], (x, y, r) => knob(g, x - r * 0.15, y - r * 0.2, r * 1.45));
  pass([30, 126, 128], (x, y, r, n) => { if (n % 5 < 4) knob(g, x - r * 0.35, y - r * 0.4, r * 0.7); });
  pass([80, 190, 176], (x, y, r, n) => { if (n % 5 === 1 && r > 10) knob(g, x - r * 0.45, y - r * 0.5, 4); });
  if (!suckers) return;
  for (const [x, y, r, n] of pts) {
    if (n % 4 !== 2 || r < 9 || n > steps - 3) continue;
    g.color(10, 40, 50); knob(g, x + r * 0.35, y + r * 0.45, r * 0.75);
    g.color(150, 214, 200); knob(g, x + r * 0.35, y + r * 0.45, r * 0.5);
    g.color(30, 90, 90); knob(g, x + r * 0.35, y + r * 0.45, 4);
  }
}

/** White water thrown up in a ring, `t` ticks after something hit it. */
function splash(g, x, y, t, big) {
  if (t < 0 || t > 24) return;
  const r = 20 + t * big / 16, a = Math.round(230 * (1 - t / 24));
  for (let k = 0; k < 22; k++) {
    const b = k / 22 * Math.PI * 2;
    g.color(214, 255, 236, a); knob(g, x + Math.cos(b) * r, y + Math.sin(b) * r * 0.55, 8);
    const up = Math.sin(t / 24 * Math.PI) * (30 + hash(k, 3) * big * 0.5);
    g.color(130, 220, 200, a); knob(g, x + Math.cos(b) * r * 0.7, y + Math.sin(b) * r * 0.4 - up, 4 + (k % 3) * 4);
  }
}

// Warnings are a turquoise much darker than the water, ringed in white so that they stand out of it.
const WARN = [0, 62, 78], WARN_HOT = [6, 104, 118], EDGE = [255, 255, 255]; // dark turquoise, ringed in white
const alarm = clock => (Math.floor(clock / 5) % 2 ? WARN : WARN_HOT);
/** Solid lines of warning through each run of points: all their white rims first, then the turquoise over. */
function bands(g, runs, colour, size = 8) {
  const path = [];
  for (const run of runs) {
    run.forEach(([x, y], i) => {
      const [px, py] = run[i - 1] ?? [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 4));
      for (let k = 1; k <= n; k++) path.push([px + (x - px) * k / n, py + (y - py) * k / n]);
    });
  }
  g.color(...EDGE); for (const [x, y] of path) knob(g, x, y, size + 6);
  g.color(...colour); for (const [x, y] of path) knob(g, x, y, size);
}
const loop = list => [...list, list[0]];
const circle = (x, y, r, n, turn = 0) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * Math.PI * 2 + turn) * r, y + Math.sin(k / n * Math.PI * 2 + turn) * r]);

/** The line an arm will fall along: hatched, with chevrons running down it, filling up as the time comes. */
function strip(g, x, y, a, f) {
  const ux = Math.cos(a), uy = Math.sin(a), colour = alarm(f * 60), arrows = [];
  const at = (d, side) => [x + ux * d - uy * side, y + uy * d + ux * side];
  g.color(...WARN_HOT, 50 + 70 * f);
  for (let d = 0; d <= T.ARM_LEN * f; d += 12) knob(g, ...at(d, 0), T.ARM_HALF * 2 - 8);
  for (let d = 50; d <= T.ARM_LEN; d += 90) arrows.push([at(d - 16, -16), at(d, 0), at(d - 16, 16)]);
  const H = T.ARM_HALF;
  bands(g, [loop([at(0, -H), at(T.ARM_LEN, -H), at(T.ARM_LEN, H), at(0, H)])], colour);
  bands(g, arrows, WARN);
}
/** One slamming arm: it rears up out of the water, hangs, whips down, lies, and slides back under. */
function slamArm(g, [ax, ay, a, age], ox, oy, hits, clock) {
  const warn = T.armWarn(hits), x = ax - ox, y = ay - oy, ux = Math.cos(a), uy = Math.sin(a);
  const up = clamp(age / 16), down = clamp((age - (warn - 7)) / 7), gone = clamp((age - warn - T.ARM_LIE + 12) / 12);
  const long = T.ARM_LEN * (1 - gone * 0.8);
  const at = k => {
    // reared: up and a little back, curling over at the tip; fallen: flat along the line
    const sway = Math.sin(clock * 0.14 + k * 4) * 14 * k;
    const rx = x - ux * 50 * Math.sin(k * 2.4) + sway, ry = y - k * long * 0.75 * up + Math.max(0, k - 0.75) * 190 - uy * 30 * Math.sin(k * 2.4);
    const fx = x + ux * long * k - uy * Math.sin(k * 7) * 8 * k, fy = y + uy * long * k + ux * Math.sin(k * 7) * 8 * k;
    const q = down * down;
    return [rx + (fx - rx) * q, ry + (fy - ry) * q];
  };
  if (down >= 1 && !gone) { g.color(0, 10, 24, 90); for (let d = 20; d < T.ARM_LEN; d += 24) knob(g, x + ux * d, y + uy * d + 16, T.ARM_HALF * 2); }
  rope(g, at, 30, 6, clock, up);
  foam(g, x, y + 8, 40, clock);
  for (let k = 1; k <= 4; k++) splash(g, x + ux * k * 80, y + uy * k * 80, age - warn, 56);
}

/** An iron shot, with a rivet band and a shine. */
function shot(g, x, y, r) {
  g.color(2, 4, 8); knob(g, x, y, r * 2 + 8);
  g.color(36, 40, 52); knob(g, x, y, r * 2);
  g.color(66, 74, 92); knob(g, x - r * 0.25, y - r * 0.25, r * 1.2);
  g.color(14, 16, 24); g.fill(x - r, y + 2, r * 2, 4);
  g.color(184, 140, 56); for (const k of [-0.6, 0, 0.6]) knob(g, x + k * r, y + 4, 4);
  g.color(226, 236, 255); knob(g, x - r * 0.45, y - r * 0.5, 8);
}

/** The ring where a shot will land, closing in as it comes. */
function target(g, x, y, f) {
  const r = T.BALL_R;
  g.color(...WARN_HOT, 45 + 100 * f); knob(g, x, y, r * 2 * f); g.fill(x - r * f, y - r * 0.3 * f, r * 2 * f, r * 0.6 * f);
  bands(g, [loop(circle(x, y, r, 8, Math.PI / 8))], alarm(f * 60));
  const in_ = r * (1.7 - f);
  bands(g, [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => [[x + i * in_, y + j * in_], [x + i * (in_ + 20), y + j * (in_ + 20)]]), WARN);
  bands(g, [[[x, y]]], WARN, 12);
}
function shotInAir(g, [bx, by, age, flight], gx, gy, ox, oy) {
  const x = bx - ox, y = by - oy;
  if (age < flight) {
    const k = age / flight, px = gx + (x - gx) * k, py = gy + (y - gy) * k - Math.sin(k * Math.PI) * 230;
    for (let n = 3; n > 0; n--) { // smoke behind it
      const j = Math.max(0, k - n * 0.035);
      g.color(150, 160, 176, 120 - n * 30); knob(g, gx + (x - gx) * j, gy + (y - gy) * j - Math.sin(j * Math.PI) * 230, 24 - n * 4);
    }
    shot(g, px, py, 13);
    if (age < 12) { // the muzzle flash on the wreck
      g.color(255, 220, 120, 255 - age * 20); knob(g, gx, gy, 44 - age * 2);
      g.color(255, 255, 230, 255 - age * 20); knob(g, gx, gy, 20);
    }
    if (age < 30) for (let n = 0; n < 5; n++) { g.color(120, 128, 144, 150 - age * 5); knob(g, gx + (hash(n, 5) - 0.5) * (20 + age * 2), gy - age * (1 + hash(n, 6)), 12 + age / 2); }
  } else {
    const t = age - flight;
    splash(g, x, y, t, 84);
    if (t < 14) { // a ragged blast: tongues of fire flung out, white at the heart, smoke after
      for (let k = 0; k < 11; k++) {
        const a = k / 11 * Math.PI * 2 + hash(k, Math.round(by)), long = (28 + hash(k, 31) * 40) * (0.45 + t / 16);
        for (let d = 0.3; d <= 1; d += 0.14) {
          g.color(...(d > 0.8 ? [190, 60, 30] : d > 0.55 ? [240, 130, 40] : [255, 205, 90]), 255 - t * 18);
          knob(g, x + Math.cos(a) * long * d, y - 14 + Math.sin(a) * long * d * 0.7, 16 - d * 11);
        }
      }
      if (t < 7) { g.color(255, 255, 230, 255 - t * 30); knob(g, x, y - 14, 28 - t * 2); }
    }
    for (let k = 0; k < 6; k++) if (t > 5) { g.color(60, 66, 82, 170 - t * 7); knob(g, x + (hash(k, 41) - 0.5) * 60, y - 14 - (t - 5) * (1.5 + hash(k, 42) * 2), 14 + t / 2); }
    for (let k = 0; k < 9; k++) { // splinters of the shot
      const a = hash(k, Math.round(bx)) * Math.PI * 2, d = t * (3 + hash(k, 8) * 4);
      g.color(40, 44, 56, 255 - t * 11); knob(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - Math.sin(t / 22 * Math.PI) * 40, 8);
    }
  }
}

/** A pool of ink: lumpy, black-violet, with an oily shine. While it is still in the air it comes as a gout. */
function pool(g, [px, py, age], mx, my, ox, oy, clock) {
  const x = px - ox, y = py - oy, seed = Math.round(px * 7 + py);
  if (age < T.INK_FLY) {
    const k = age / T.INK_FLY, fx = mx + (x - mx) * k, fy = my + (y - my) * k - Math.sin(k * Math.PI) * 150;
    for (let n = 0; n < 9; n++) {
      g.color(14, 6, 28, 240); knob(g, fx + (hash(n, seed) - 0.5) * 40, fy + (hash(seed, n) - 0.5) * 34, 12 + hash(n, 2) * 18);
    }
    return;
  }
  const a = clamp((T.INK_LIFE - age) / 60), grow = clamp((age - T.INK_FLY) / 10);
  const blob = (colour, cx, cy, size) => { g.color(...colour); knob(g, x + cx * grow, y + cy * grow, size * grow); };
  blob([8, 3, 18, 230 * a], 0, 0, T.INK_R * 1.5);
  for (let n = 0; n < 14; n++) { const b = n / 14 * Math.PI * 2 + hash(n, seed), r = T.INK_R * (0.62 + hash(seed, n) * 0.3); blob([8, 3, 18, 230 * a], Math.cos(b) * r, Math.sin(b) * r, 30 + hash(n, 4) * 26); }
  for (let n = 0; n < 7; n++) blob([30, 12, 58, 210 * a], (hash(n, seed + 1) - 0.5) * T.INK_R * 1.3, (hash(seed + 2, n) - 0.5) * T.INK_R * 1.3, 22 + hash(n, 9) * 20);
  for (let n = 0; n < 5; n++) { // bubbles coming up through it
    const t = (clock + n * 23 + seed) % 70;
    if (t > 40) continue;
    blob([140, 90, 200, (200 - t * 4) * a], (hash(n, seed + 3) - 0.5) * T.INK_R, (hash(seed + 4, n) - 0.5) * T.INK_R - t / 5, 8 + (t > 30 ? 8 : 0));
  }
}

/** The whirlpool: spiral foam running in, wreckage riding round, and his claw waiting in the middle. */
function whirlpool(g, f, x, y, ox, oy, clock) {
  const on = clamp((f.t - 20) / 40);
  for (let arm = 0; arm < 5; arm++) {
    for (let n = 0; n < 34; n++) {
      const k = ((n + clock * 0.55) % 34) / 34, r = T.ARENA * (1 - k) + 40, a = arm / 5 * Math.PI * 2 + k * 3.6 + clock * 0.012;
      g.color(190, 250, 230, (40 + 150 * k) * on); knob(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 8 + k * 8);
    }
  }
  g.color(1, 6, 18, 150 * on); knob(g, x, y, 190); knob(g, x, y, 130);
  for (const [r, a, w, kind] of f.junk) {
    const jx = f.cx - ox + Math.cos(a) * r, jy = f.cy - oy + Math.sin(a) * r + Math.round(Math.sin(clock * 0.1 + r)) * 3;
    for (let n = 1; n <= 5; n++) { g.color(214, 255, 236, 130 - n * 22); knob(g, f.cx - ox + Math.cos(a - w * n * 5) * r, f.cy - oy + Math.sin(a - w * n * 5) * r, 12); }
    wreckage(g, jx, jy, kind, Math.floor(a * 3) % 2);
  }
}

/** A barrel, a snapped spar or a broken crate. */
function wreckage(g, x, y, kind, turn) {
  const box = (dx, dy, w, h, ...c) => { g.color(...c); g.fill(Math.round(x) + dx, Math.round(y) + dy, w, h); };
  if (kind === 0) {
    box(-24, -28, 48, 56, 4, 3, 6); box(-28, -16, 56, 32, 4, 3, 6);
    box(-20, -24, 40, 48, 110, 70, 38); box(-24, -12, 48, 24, 110, 70, 38);
    for (const dx of [-12, 0, 12]) box(dx, -24, 2, 48, 66, 40, 22);
    box(-24, -16, 48, 6, 90, 96, 110); box(-24, 10, 48, 6, 90, 96, 110); box(-16, -22, 6, 44, 150, 104, 60);
  } else if (kind === 1) {
    const [w, h] = turn ? [80, 20] : [20, 80];
    box(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 4, 3, 6); box(-w / 2, -h / 2, w, h, 96, 62, 34);
    box(-w / 2, -h / 2, turn ? w : 6, turn ? 6 : h, 146, 102, 58);
    box(-6, -10, 12, 20, 206, 196, 170); box(-2, -6, 4, 12, 4, 3, 6);
    box(turn ? w / 2 - 6 : -w / 2 - 6, turn ? -h / 2 - 6 : h / 2 - 6, 12, 8, 60, 38, 22);
  } else {
    box(-30, -30, 60, 60, 4, 3, 6); box(-26, -26, 52, 52, 122, 82, 44);
    box(-26, -26, 52, 6, 160, 114, 66); box(-26, 20, 52, 6, 72, 46, 26);
    for (let k = 0; k < 11; k++) { box(-24 + k * 4, -24 + k * 4, 8, 8, 72, 46, 26); box(16 - k * 4, -24 + k * 4, 8, 8, 72, 46, 26); }
    for (const [dx, dy] of [[-24, -24], [18, -24], [-24, 18], [18, 18]]) box(dx, dy, 6, 6, 184, 140, 56);
  }
}

/** His great claw, up out of the middle of the whirl, snapping. */
function snapper(g, x, y, clock) {
  const open = Math.abs(Math.sin(clock * 0.12)) * 46;
  const jaw = (side, colour, grow) => {
    g.color(...colour);
    for (let n = 0; n <= 14; n++) {
      const k = n / 14;
      knob(g, x + side * (14 + open * k + Math.sin(k * 2.7) * 40 - k * k * 34), y - 20 - k * 110, (44 - k * 36) * grow + (grow > 1 ? 4 : 0));
    }
  };
  for (const side of [-1, 1]) { jaw(side, [3, 2, 8], 1.18); jaw(side, [110, 28, 42], 1); jaw(side, [170, 56, 52], 0.55); }
  g.color(3, 2, 8); knob(g, x, y, 100);
  g.color(110, 28, 42); knob(g, x, y, 88);
  g.color(170, 56, 52); knob(g, x - 10, y - 10, 52);
  g.color(222, 106, 82); knob(g, x - 18, y - 18, 20); for (const [dx, dy] of [[20, 8], [4, 24], [26, -18]]) knob(g, x + dx, y + dy, 12);
  for (const side of [-1, 1]) for (let k = 1; k < 5; k++) { g.color(240, 226, 200); knob(g, x + side * (open * k / 6 + 6), y - 30 - k * 18, 8); }
  foam(g, x, y + 34, 90, clock);
}

/** Everything that says where harm is coming, drawn again over the dark. */
function warnings(g, f, ox, oy, clock) {
  const warn = T.armWarn(f.hits);
  for (const [x, y, a, age] of f.arms) if (age < warn) strip(g, x - ox, y - oy, a, age / warn);
  for (const [x, y, age, flight] of f.balls) if (age < flight) target(g, x - ox, y - oy, age / flight);
  for (const [x, y, age] of f.pools) if (age < T.INK_FLY) bands(g, [loop(circle(x - ox, y - oy, T.INK_R, 8, clock * 0.02))], alarm(clock));
  const mx = f.cx - ox, my = f.cy - oy;
  if (f.state === 'whirl') bands(g, [loop(circle(mx, my, T.JAWS, 12, -clock * 0.03))], alarm(clock));
  for (const [x, y, ang, age] of f.chains ?? []) if (age <= T.CHAIN_WARN) { // where it starts, and which way it will drag
    const ux = Math.cos(ang), uy = Math.sin(ang), at = (d, side) => [x + ux * d - uy * side - ox, y + uy * d + ux * side - oy];
    bands(g, [[at(0, -T.CHAIN_HALF), at(0, T.CHAIN_HALF)]], alarm(clock), 10);
    bands(g, [-120, 0, 120].map(s => [at(40, s - 40), at(90, s), at(40, s + 40)]), WARN);
  }
  for (const [x, y, age] of f.kegs ?? []) if (age < T.KEG_FUSE) {
    const X = x - ox, Y = y - oy, R = T.KEG_ARM, w = T.KEG_W;
    bands(g, [loop([[X - w, Y - R], [X + w, Y - R], [X + w, Y - w], [X + R, Y - w], [X + R, Y + w], [X + w, Y + w], [X + w, Y + R], [X - w, Y + R], [X - w, Y + w], [X - R, Y + w], [X - R, Y - w], [X - w, Y - w]])], alarm(clock * (1 + age / 40)), 6);
  }}
/** The captain's roll and bob as he swims: how far he leans at the top, and how high he rides. */
const motion = (f, clock) => ({
  lean: Math.max(-56, Math.min(56, (f.vx ?? 0) * 11)) + Math.sin(clock * 0.045) * 7,
  bob: Math.round(Math.sin(clock * 0.075) * 3) * 4,
});

/** Him, in strips, so that he sways: the top leans the way he is going and trails a ripple down to the water. */
function swaying(g, image, x, y, up, { lean, bob }, clock) {
  const tall = Math.max(1, Math.round(image.height * up)), strip = 16;
  for (let top = 0; top < tall; top += strip) {
    const h = Math.min(strip, tall - top), k = 1 - top / image.height;
    const shift = Math.round((lean * k * k + Math.sin(clock * 0.09 - top * 0.018) * 5 * k) / 4) * 4;
    g.ctx.drawImage(image, 0, top, image.width, h, Math.round(x - image.width / 2) + shift, Math.round(y + bob - tall) + top, image.width, h);
  }
}

/** The water he shoves aside when he is going somewhere. */
function wake(g, x, y, vx, clock) {
  const fast = Math.min(1, Math.abs(vx) / 3);
  if (fast < 0.15) return;
  const back = vx > 0 ? -1 : 1;
  for (let k = 0; k < 12; k++) {
    const t = (clock * 2 + k * 9) % 54;
    g.color(214, 255, 236, Math.round((210 - t * 3.6) * fast));
    for (const lane of [-26, 6, 38]) knob(g, x + back * (150 + t * 3 + k * 6), y + lane + Math.sin(k * 2 + lane) * 8 - (lane === 6 ? t / 4 : 0), 12 - t / 9);
  }
}

/** How much of the captain stands out of the water. */
const risen = f => {
  if (f.state === 'rise') return Math.min(1, f.t / T.RISE);
  if (f.state === 'dive') return Math.max(0, 1 - f.t / 40);
  if (f.state === 'death') return Math.max(0, 1 - f.t / T.DEATH);
  const full = { slam: 0.7, cannon: 0.7, chain: 0.6, parrot: 0.8, ink: 1, whirl: 0, surface: 1 }[f.state] ?? 1;
  return f.state === 'surface' ? 1 : full * Math.min(1, f.t / 20);
};

export function drawTide(g, f, ox, oy, clock) {
  const smooth = g.ctx.imageSmoothingEnabled;
  g.ctx.imageSmoothingEnabled = false;
  // what little light there is goes while it is up
  const gloom = f.state === 'rise' ? Math.min(1, f.t / T.RISE) : f.state === 'death' ? Math.max(0, 1 - f.t / T.DEATH) : 1;
  g.color(2, 6, 24, Math.round(70 * gloom)); g.fill(0, 0, VIEW_W, VIEW_H);
  // the edge of the whirl that holds you in
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * Math.PI * 2 + clock * 0.004;
    g.color(214, 255, 220, i % 3 ? 100 : 220);
    block(g, f.cx - ox + Math.cos(a) * T.ARENA - 5, f.cy - oy + Math.sin(a) * T.ARENA - 5, 10, 10);
  }
  const x = f.x - ox, y = f.y - oy, mx = f.cx - ox, my = f.cy - oy;
  for (const p of f.pools) if (p[2] >= T.INK_FLY) pool(g, p, x, y - 90, ox, oy, clock);
  if (f.state === 'whirl' && f.t > 1) whirlpool(g, f, mx, my, ox, oy, clock);
  warnings(g, f, ox, oy, clock);
  // arm tips round about
  if (f.state !== 'whirl') {
    for (let k = 0; k < 4; k++) {
      const a = clock * 0.006 + k * Math.PI / 2, lx = mx + Math.cos(a) * (T.ARENA - 70), ly = my + Math.sin(a) * (T.ARENA - 70);
      rising(g, limb((Math.floor(clock / 9) + k) % 4, 47), lx, ly, f.state === 'death' ? Math.max(0.02, 1 - f.t / T.DEATH) : 1);
      foam(g, lx, ly, 30, clock + k * 9);
    }
  }
  // the captain
  const up = risen(f);
  if (up > 0.02) {
    const glare = f.state === 'surface' ? 0 : f.state === 'parrot' || f.state === 'death' || f.state === 'ink' ? 2 : 1;
    const shake = f.state === 'death' ? (clock % 4 < 2 ? 10 : -10) : 0;
    // a darkness pooled under it
    g.color(1, 3, 14, 90);
    for (const [rx, ry] of [[270, 80], [220, 60], [170, 40]]) block(g, x - rx, y + 80 - ry / 2, rx * 2, ry);
    wake(g, x, y + 80, f.vx ?? 0, clock);
    swaying(g, captain(Math.floor(clock / 7) % 4, glare), x + shake, y + 90, up, motion(f, clock), clock);
  }
  foam(g, x, y + 80, 200, clock);
  if (f.state === 'whirl' && f.t > 20) snapper(g, mx, my + 80, clock);
  for (const arm of [...f.arms].sort((a, b) => a[1] - b[1])) slamArm(g, arm, ox, oy, f.hits, clock);
  const [gx, gy] = f.gun ? [f.gun[0] - ox, f.gun[1] - oy - 30] : [mx, my - 400];
  if (f.fired && f.t < 16 && (f.state === 'dive' || f.state === 'death')) shot(g, gx + (x - gx) * f.t / 16, gy + (y - gy) * f.t / 16, 26); // his own, coming back
  for (const b of f.balls) shotInAir(g, b, gx, gy, ox, oy);
  for (const p of f.pools) if (p[2] < T.INK_FLY) pool(g, p, x, y - 90, ox, oy, clock);
  for (const [cx0, cy0, ang, age] of f.chains ?? []) { // the chain, iron link by iron link, an anchor at each end
    const ux = Math.cos(ang), uy = Math.sin(ang), x0 = cx0 - ox, y0 = cy0 - oy, up = Math.min(1, age / T.CHAIN_WARN);
    for (let s = -T.CHAIN_HALF; s <= T.CHAIN_HALF; s += 22) {
      const lx = x0 - uy * s, ly = y0 + ux * s - (1 - up) * 90 + Math.sin(s / 40 + clock * 0.2) * 3, odd = Math.round(s / 22) % 2;
      g.color(10, 10, 16); block(g, lx - 14, ly - 12, 28, 24); g.color(122, 134, 150); block(g, lx - 10, ly - 8, 20, 16); g.color(220, 228, 236); block(g, lx - 8, ly - 8, 12, 4); g.color(10, 10, 16); block(g, lx - 4, ly - (odd ? 2 : 4), 8, odd ? 4 : 8);
    }
    for (const side of [-1, 1]) {
      const ax = x0 - uy * (T.CHAIN_HALF + 26) * side, ay = y0 + ux * (T.CHAIN_HALF + 26) * side - (1 - up) * 90;
      g.color(10, 10, 16); block(g, ax - 12, ay - 38, 24, 70); block(g, ax - 36, ay + 12, 72, 24);
      g.color(86, 96, 116); block(g, ax - 8, ay - 34, 16, 62); block(g, ax - 32, ay + 16, 64, 14); block(g, ax - 24, ay - 24, 48, 10); block(g, ax - 36, ay + 4, 12, 14); block(g, ax + 24, ay + 4, 12, 14);
      g.color(190, 200, 214); block(g, ax - 8, ay - 34, 6, 60);
    }
    foam(g, x0, y0 + 24, 90, clock);
  }
  for (const [kx, ky, age] of f.kegs ?? []) {
    const x0 = kx - ox, y0 = ky - oy;
    if (age < T.KEG_FUSE) {
      g.color(10, 6, 8); block(g, x0 - 22, y0 - 26, 44, 48); g.color(130, 82, 40); block(g, x0 - 18, y0 - 22, 36, 40); g.color(70, 42, 24); block(g, x0 - 18, y0 - 12, 36, 6); block(g, x0 - 18, y0 + 4, 36, 6);
      g.color(...(Math.floor(age / Math.max(2, 10 - age / 8)) % 2 ? [255, 240, 120] : [255, 90, 40])); block(g, x0 - 6, y0 - 40, 12, 14);
    } else {
      const fade = 1 - (age - T.KEG_FUSE) / 22;
      for (const [col, w] of [[[255, 110, 30], T.KEG_W], [[255, 210, 80], T.KEG_W * 0.62], [[255, 255, 220], T.KEG_W * 0.28]]) {
        g.color(...col, Math.round(240 * fade)); block(g, x0 - w, y0 - T.KEG_ARM, w * 2, T.KEG_ARM * 2); block(g, x0 - T.KEG_ARM, y0 - w, T.KEG_ARM * 2, w * 2);
      }
    }
  }
  if (f.state === 'parrot' && f.bird) { // his "parrot": a torn thing from the deep that beats beside him
    const x0 = f.bird.x - ox, y0 = f.bird.y - oy - 90 + Math.sin(clock * 0.2) * 6, up = Math.floor(clock / 6) % 2;
    g.color(0, 0, 0, 90); block(g, x0 - 16, y0 + 84, 28, 4); block(g, x0 - 24, y0 + 88, 44, 4); block(g, x0 - 12, y0 + 92, 28, 4);
    Dots.stamp(g.ctx, parrotArt(up), x0, y0 + 48, 0, 0, 4);
  }
  if (f.state === 'surface') {
    g.color(255, 255, 255, 210); block(g, x - 100, y + 100, 200 * (1 - f.t / T.SURFACE), 5);
    taskArt(g, f, x, y, ox, oy, clock);
  }
  g.ctx.imageSmoothingEnabled = smooth;
}

/** The rope, the powder keg or the cannon: whatever takes his life this time, and how far along it is. */
function taskArt(g, f, x, y, ox, oy, clock) {
  const gold = [255, 214, 90], white = [255, 255, 255];
  const words = { rope: 'CIRCLE HIM!', keg: f.keg?.by === null ? 'E: TAKE THE KEG' : 'TOW IT INTO HIM!', gun: 'HOLD E AT THE CANNON' }[f.task];
  if (words) g.label(words, x, y + 116, 2, rgb(255, 255, 190));
  if (f.task === 'rope') {
    const mid = (T.ROPE_NEAR + T.ROPE_FAR) / 2;
    for (let i = 0; i < 48; i++) { // where to ride
      const a = i / 48 * Math.PI * 2 - clock * 0.01;
      g.color(255, 255, 255, 110); block(g, x + Math.cos(a) * mid - 4, y + Math.sin(a) * mid - 4, 8, 8);
    }
    for (const [angle, round, px, py] of Object.values(f.wound ?? {})) {
      const r = Math.hypot(px - ox - x, py - oy - y), n = Math.ceil(Math.abs(round) * 24);
      for (let i = 0; i <= n; i++) { // the rope paid out behind you
        const a = angle - round * i / Math.max(1, n);
        g.color(60, 36, 16); knob(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 12);
        g.color(...(i % 3 ? [196, 150, 90] : gold)); knob(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 6);
      }
    }
  } else if (f.task === 'keg' && f.keg) {
    const kx = f.keg.x - ox, ky = f.keg.y - oy + Math.round(Math.sin(clock * 0.1) * 3);
    g.color(20, 10, 4); g.fill(kx - 26, ky - 32, 52, 60);
    g.color(150, 96, 48); g.fill(kx - 22, ky - 28, 44, 52);
    g.color(186, 128, 66); g.fill(kx - 14, ky - 28, 10, 52);
    g.color(60, 64, 76); g.fill(kx - 24, ky - 18, 48, 8); g.fill(kx - 24, ky + 8, 48, 8);
    g.color(236, 60, 40); g.fill(kx - 8, ky - 8, 16, 14);
    g.color(...(clock % 8 < 4 ? gold : white)); g.fill(kx + 6, ky - 44, 8, 8);
    g.color(220, 200, 160); g.fill(kx + 2, ky - 38, 6, 10);
    if (f.keg.by === null) { g.color(...white, 200); for (let i = 0; i < 4; i++) g.fill(kx - 5, ky - 78 + i * 6 + (clock % 20 < 10 ? 0 : 4), 10 - i * 2, 6); }
  } else if (f.task === 'gun' && f.gun) {
    const gx = f.gun[0] - ox, gy = f.gun[1] - oy, d = Math.hypot(x - gx, y - gy) || 1, ux = (x - gx) / d, uy = (y - gy) / d;
    g.color(20, 10, 4); g.fill(gx - 46, gy - 14, 92, 40);
    g.color(120, 76, 38); g.fill(gx - 42, gy - 10, 84, 32);
    for (const side of [-1, 1]) { g.color(20, 10, 4); knob(g, gx + side * 40, gy + 22, 32); g.color(150, 112, 60); knob(g, gx + side * 40, gy + 22, 16); }
    for (let k = 0; k <= 9; k++) { g.color(6, 8, 14); knob(g, gx + ux * k * 9, gy - 8 + uy * k * 9, 42 - k); }
    for (let k = 0; k <= 9; k++) { g.color(...(k === 9 || k === 4 ? [184, 140, 56] : [56, 64, 82])); knob(g, gx + ux * k * 9, gy - 8 + uy * k * 9, 32 - k); }
    if (f.fuse > 0) { g.color(...(clock % 6 < 3 ? gold : white)); knob(g, gx - ux * 20 + (clock % 5) - 2, gy - 8 - uy * 20, 10 + clock % 3 * 3); }
    g.color(20, 12, 6, 230); g.fill(gx - 52, gy + 46, 104, 12);
    g.color(...gold); g.fill(gx - 50, gy + 48, Math.round(100 * Math.min(1, f.fuse / T.FUSE)), 8);
    g.label('FIRE', gx, gy + 66, 2, rgb(255, 224, 130));
  }
}

/** Over the dark: the captain's eyes burning, and where the next blow lands. */
export function glowTide(g, f, ox, oy, clock) {
  warnings(g, f, ox, oy, clock);
  const up = risen(f);
  if (up < 0.4 || f.state === 'surface') return;
  const shake = f.state === 'death' ? (clock % 4 < 2 ? 10 : -10) : 0;
  const { lean, bob } = motion(f, clock), k = 1 - 65 / H; // the eyes sway with the rest of him
  const left = f.x - ox + shake - W * K * F / 2 + lean * k * k, top = f.y - oy + 90 + bob - Math.round(H * K * F * up), plan = K * F;
  for (const ex of [67, 93]) {
    const x = Math.round(left + ex * plan), y = Math.round(top + 65 * plan);
    g.color(255, 170, 20, 45); g.fill(x - 28, y - 12, 56, 24);
    g.color(255, 190, 30, 90); g.fill(x - 20, y - 8, 40, 16);
    g.color(255, 226, 90); g.fill(x - 12, y - 4, 24, 8);
    g.color(255, 255, 220); g.fill(x - 4, y - 4, 8, 4);
  }
}

/** Standing in his ink: it is over your eyes. (x, y) is where you are on the screen. */
export function blindTide(g, f, x, y, clock) {
  for (let k = 0; k < 90; k++) {
    const a = hash(k, 21) * Math.PI * 2, r = 70 + hash(k, 22) * 520, wob = Math.sin(clock * 0.05 + k) * 8;
    g.color(8, 2, 18, 235); knob(g, x + Math.cos(a) * r + wob, y + Math.sin(a) * r * 0.75, 60 + hash(k, 23) * 90);
  }
  g.label('INK IN YOUR EYES: GET OUT OF IT', x, y - 60, 1, rgb(200, 170, 255));
}
/** The orb on the water, waiting to be picked up. */
export function drawDrop(g, [dx, dy], ox, oy, clock) {
  const x = dx - ox, y = dy - oy + Math.round(Math.sin(clock * 0.06) * 2) * 3;
  foam(g, x, dy - oy + 25, 30, clock);
  g.color(40, 200, 150, 90); block(g, x - 25, y - 25, 50, 50);
  g.color(8, 40, 36); block(g, x - 10, y - 20, 20, 40); block(g, x - 20, y - 10, 40, 20); block(g, x - 15, y - 15, 30, 30);
  g.color(90, 240, 190); block(g, x - 10, y - 10, 20, 20);
  g.color(40, 170, 140); block(g, x + 5, y + 5, 5, 10); block(g, x - 5, y + 10, 10, 5);
  g.color(235, 255, 245); block(g, x - 10, y - 10, 5, 5);
  g.label('THE TIDE ORB  (E)', x, y - 46, 1, '#fff');
}

export function hudTide(g, f) {
  const left = (VIEW_W - 360) / 2, top = 34;
  g.color(8, 22, 48, 230); g.fill(left, top, 360, 30);
  g.color(240, 190, 70); g.fill(left, top, 360, 2); g.fill(left, top + 28, 360, 2);
  g.text('CAPTAIN INKBEARD', left + 10, top + 9, 2, rgb(200, 255, 240));
  for (let k = 0; k < T.HITS; k++) {
    g.color(...(k >= f.hits ? [64, 226, 208] : [30, 50, 76]));
    g.fill(left + 252 + k * 34, top + 8, 28, 14);
  }
}
