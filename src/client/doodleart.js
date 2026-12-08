// How DOODLUM looks (Doodlum.draw and DoodleArt), plus this player's side of drawing on it: the tool and colour
// in hand, the mouse, and the toolbar. Those choices are the player's own; the strokes go to the simulation.

import { beginWash, thing } from './doodletint.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as D from '../sim/doodlum.js';
import { hash } from '../sim/smallplanet.js';
import { JavaRandom } from '../sim/rng.js';
import { sfx } from './audio.js';
import { textWidth } from './pixeltext.js';
import { apart } from './apart.js';
import { paintDoodleDeep } from './doodledeepart.js';

const INK = [38, 34, 48], PAPER = [252, 250, 244], HATCH = [170, 164, 176], GREY = [206, 202, 210];
const S = 3, BAR_Y = H - 34, BAR_W = 400;
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
export const RGB = D.COL.map(s => s.match(/\d+/g).map(Number));
const lighten = (c, d) => c.map(v => Math.min(255, v + d));
const darken = (c, f) => c.map(v => Math.trunc(v * f));
const stable = (i, j) => Math.floor(hash(i, j, 77) * 1000);

// ---- little drawings, made once ----

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
  }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
  hline(a, b, y, c) { for (let i = a; i <= b; i++) this.set(i, y, c); }
  vline(x, a, b, c) { for (let j = a; j <= b; j++) this.set(x, j, c); }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) this.set(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c);
  }
  /** An ink ring with a filled middle. */
  blob(cx, cy, rx, ry, fill) {
    for (let y = Math.trunc(cy - ry - 1); y <= cy + ry + 1; y++) {
      for (let x = Math.trunc(cx - rx - 1); x <= cx + rx + 1; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d <= 1) this.set(x, y, d > 0.72 ? INK : fill);
      }
    }
  }
  outline() {
    const was = this.px.slice(), at = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? was[y * this.w + x] : null);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (was[y * this.w + x]) continue;
        const near = at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);
        if (near) this.px[y * this.w + x] = darken(near, 0.45);
      }
    }
  }
  done(outline, scale = S) {
    if (outline) this.outline();
    const image = document.createElement('canvas');
    image.width = Math.round(this.w * scale);
    image.height = Math.round(this.h * scale);
    const g = image.getContext('2d');
    this.px.forEach((c, i) => {
      if (!c) return;
      g.fillStyle = css(c);
      const x = i % this.w, y = Math.floor(i / this.w);
      g.fillRect(Math.floor(x * scale), Math.floor(y * scale), Math.ceil(scale), Math.ceil(scale));
    });
    return image;
  }
}

const made = new Map();
const kept = (key, make) => {
  let image = made.get(key);
  if (!image) made.set(key, image = make());
  return image;
};

const tree = (seed, bloom) => kept(`tree${seed % 6}${bloom}`, () => {
  const r = new JavaRandom(seed % 6), c = new Canvas(30, 40), leaf = bloom ? [120, 200, 110] : PAPER;
  c.rect(13, 22, 4, 17, PAPER); c.vline(13, 22, 38, INK); c.vline(16, 22, 38, INK); c.hline(11, 18, 38, INK);
  for (let j = 26; j < 37; j += 3) c.set(14 + (j % 2), j, HATCH);
  for (let q = 0; q < 6; q++) c.blob(8 + r.nextInt(14), 8 + r.nextInt(12), 5 + r.nextInt(3), 4 + r.nextInt(3), leaf);
  for (let q = 0; q < 14; q++) c.set(6 + r.nextInt(18), 5 + r.nextInt(16), bloom ? [80, 160, 80] : HATCH);
  return c.done(false);
});

const pencil = (colour, scale = S) => kept(`pen${colour % 5}:${scale}`, () => {
  const body = [[244, 200, 60], [220, 70, 70], [70, 120, 220], [90, 180, 100], [170, 100, 200]][colour % 5], c = new Canvas(14, 64);
  c.rect(3, 2, 8, 6, [240, 150, 160]); c.rect(3, 8, 8, 4, [190, 190, 200]);
  c.rect(3, 12, 8, 36, body); c.vline(5, 12, 47, lighten(body, 30)); c.vline(9, 12, 47, darken(body, 0.8));
  for (let j = 0; j < 12; j++) { const half = 4 - Math.trunc(j / 3); c.hline(7 - half, 7 + half - 1, 48 + j, j < 8 ? [236, 200, 150] : INK); }
  return c.done(true, scale);
});

const crumple = seed => kept(`cr${seed % 4}`, () => {
  const r = new JavaRandom(seed % 4), c = new Canvas(14, 12);
  c.blob(7, 6, 6, 5, PAPER);
  for (let q = 0; q < 6; q++) { const x = 3 + r.nextInt(8), y = 3 + r.nextInt(6); c.line(x, y, x + r.nextInt(3) - 1, y + r.nextInt(3) - 1, HATCH); }
  return c.done(false);
});

const well = (colour, full) => kept(`well${colour}${full}`, () => {
  const col = RGB[colour], c = new Canvas(28, 30);
  for (let j = 0; j < 6; j++) c.hline(13 - j * 2 - 1, 14 + j * 2, 1 + j, j === 5 ? INK : col);
  c.vline(3, 7, 18, INK); c.vline(24, 7, 18, INK); c.hline(3, 24, 9, INK); c.rect(12, 9, 3, 5, INK);
  c.rect(2, 18, 24, 11, PAPER); c.hline(2, 25, 18, INK); c.hline(2, 25, 28, INK); c.vline(2, 18, 28, INK); c.vline(25, 18, 28, INK);
  for (let x = 6; x < 25; x += 5) c.vline(x, 19, 22, INK);
  for (let x = 4; x < 25; x += 5) c.vline(x, 24, 27, INK);
  c.hline(3, 24, 23, INK);
  c.rect(4, 16, 20, 2, full ? col : GREY);
  if (full) { c.set(8, 16, PAPER); c.set(17, 16, lighten(col, 40)); }
  return c.done(false);
});

const gallery = bloom => kept(`gal${bloom}`, () => {
  const c = new Canvas(128, 60), trim = bloom ? [240, 196, 80] : GREY;
  for (let j = 0; j < 14; j++) c.hline(64 - j * 4 - 4, 63 + j * 4 + 4, 2 + j, j === 13 ? INK : j % 4 === 0 ? trim : PAPER);
  c.line(8, 15, 63, 1, INK); c.line(64, 1, 119, 15, INK);
  c.line(48, 9, 80, 9, INK); c.rect(60, 6, 8, 2, trim);
  c.rect(6, 16, 116, 4, PAPER); c.hline(6, 121, 16, INK); c.hline(6, 121, 19, INK);
  for (let k = 0; k < 7; k++) { const x = 12 + k * 17; c.rect(x, 20, 6, 32, PAPER); c.vline(x, 20, 51, INK); c.vline(x + 5, 20, 51, INK); c.vline(x + 2, 22, 49, HATCH); }
  c.rect(2, 52, 124, 7, PAPER); c.hline(2, 125, 52, INK); c.hline(2, 125, 58, INK); c.vline(2, 52, 58, INK); c.vline(125, 52, 58, INK); c.hline(4, 123, 55, HATCH);
  return c.done(false);
});

const muse = frame => kept(`muse${frame}`, () => {
  const c = new Canvas(26, 30);
  for (let y = 8; y < 29; y++) for (let x = 2; x < 24; x++) if (((x - 12.5) / 10.5) ** 2 + ((y - 19) / 10) ** 2 < 1 + 0.15 * Math.sin(x * 1.7 + y)) c.set(x, y, INK);
  c.rect(4, 27, 4, 2, INK); c.rect(17, 27, 5, 2, INK); c.set(23, 26, INK);
  c.rect(6, 5, 14, 4, [220, 60, 60]); c.rect(8, 3, 9, 2, [220, 60, 60]); c.set(12, 2, INK);
  const blink = frame === 3;
  c.rect(8, 15, 3, blink ? 1 : 4, PAPER); c.rect(15, 15, 3, blink ? 1 : 4, PAPER);
  if (!blink) { c.set(9, 17, INK); c.set(16, 17, INK); }
  c.hline(10, 15, 22, [90, 80, 110]);
  const by = frame % 2 === 0 ? 10 : 12;
  c.line(23, by + 8, 25, by, [160, 110, 60]); c.rect(24, by - 3, 2, 3, [240, 200, 60]);
  return c.done(true);
});

const doodle = (kind, colour, frame) => kept(`dd${kind}:${colour}:${frame}`, () => {
  const col = colour !== 0, fill = col ? RGB[colour] : PAPER, line = col ? INK : HATCH, c = new Canvas(20, 20), f = frame;
  if (kind === 0) { c.blob(10, 13, 6, 5, fill); c.blob(7, 5 - f, 2, 4, fill); c.blob(13, 5 - f, 2, 4, fill); }
  else if (kind === 1) {
    c.blob(10, 12, 7, 6, fill);
    for (let j = 0; j < 4; j++) { c.set(4 + Math.trunc(j / 2), 3 + j, line); c.set(16 - Math.trunc(j / 2), 3 + j, line); }
    c.line(17, 14, 19, 9 + f, line);
  } else if (kind === 2) { c.blob(10, 12, 6, 5, fill); c.line(4, 10 + f, 1, 7 + f * 2, line); c.line(16, 10 + f, 19, 7 + f * 2, line); c.rect(15, 11, 3, 2, [240, 170, 60]); }
  else {
    c.blob(12, 10, 6, 6, fill);
    for (let a = 0; a < 12; a++) c.set(12 + Math.trunc(Math.cos(a * 0.55) * a / 3), 10 + Math.trunc(Math.sin(a * 0.55) * a / 3), line);
    c.rect(2, 15, 16, 3, fill); c.hline(2, 17, 17, line); c.set(3, 13 - f, line);
  }
  c.set(8, 12, INK); c.set(12, 12, INK);
  if (col) { c.set(9, 15, INK); c.set(10, 16, INK); c.set(11, 15, INK); }
  else {
    c.hline(9, 11, 15, line);
    c.px = c.px.map(p => (p === INK ? HATCH : p));
  }
  return c.done(col);
});

// the SCRIBBLE KNOT: a ball of angry pencil lines that rolls. It has no legs or head: a ring of pencil-stub spokes turns round
// it, three eyes open on its own time, and a zipper runs across it that is its mouth.
const hound = frame => kept(`hd${frame}`, () => {
  const r = new JavaRandom(frame * 31 + 7), c = new Canvas(24, 18);
  for (let q = 0; q < 170; q++) { const a = r.nextDouble() * Math.PI * 2, d = Math.sqrt(r.nextDouble()); c.set(12 + Math.trunc(Math.cos(a) * d * 8), 9 + Math.trunc(Math.sin(a) * d * 7), INK); }
  for (let q = 0; q < 7; q++) { const a = r.nextDouble() * Math.PI * 2; c.line(12, 9, 12 + Math.trunc(Math.cos(a) * 10), 9 + Math.trunc(Math.sin(a) * 8), INK); }
  for (let q = 0; q < 8; q++) { // the spokes, turning a little every frame
    const a = (q / 8 + frame / 32) * Math.PI * 2, x0 = 12 + Math.cos(a) * 8, y0 = 9 + Math.sin(a) * 7;
    c.line(x0, y0, 12 + Math.cos(a) * 11, 9 + Math.sin(a) * 8.5, INK);
    c.set(12 + Math.cos(a) * 11, 9 + Math.sin(a) * 8.5, q % 2 ? [220, 90, 70] : PAPER);
  }
  [[8, 6], [14, 5], [12, 11]].forEach(([ex, ey], i) => { if ((frame + i) % 4 !== 3) { c.rect(ex, ey, 3, 3, PAPER); c.set(ex + 1, ey + 1, INK); } }); // the eyes
  for (let i = 6; i < 18; i++) c.set(i, 14 + (i % 2), PAPER); // the zipper
  c.set(11 + frame % 3, 13, INK); c.set(11 + frame % 3, 16, INK);
  return c.done(false);
});

// the KITE EYE: a flat diamond of ink with one great eye, flying on a long looping tail of thread that it never stops writing.
const bat = frame => kept(`bt${frame}`, () => {
  const c = new Canvas(22, 14);
  for (let j = 0; j < 9; j++) { const w = j < 5 ? j + 1 : 9 - j; c.hline(11 - w - frame, 11 + w + frame, j + (frame ? 0 : 1), INK); }
  c.rect(9, 3 + (frame ? 0 : 1), 5, 3, PAPER); c.rect(11, 4 + (frame ? 0 : 1), 2, 1, INK);
  c.set(11, 3 + (frame ? 0 : 1), PAPER);
  for (let i = 0; i < 6; i++) c.set(11 + Math.round(Math.sin(i * 1.3 + frame * 1.5) * 3), 9 + i * 0.8, [90, 80, 120]); // the thread
  c.set(8, 5, [220, 90, 70]); c.set(14, 5, [220, 90, 70]);
  return c.done(false);
});

// the six tools as 12 x 12 letter pictures: k ink, y wood or yellow, r red, g grey
const ICONS = [
  ['.........rr.', '........rrr.', '.......ggr..', '......yyg...', '.....yyy....', '....yyy.....', '...yyy......', '..yyy.......', '.kyy........', '.kk.........', 'k...........', '............'],
  ['..........yy', '.........yyy', '........yyy.', '.......yyy..', '......ggy...', '.....ggg....', '....kkg.....', '...kkkk.....', '..kkkk......', '..kkk.......', '.kk.........', '............'],
  ['.k..k.......', 'k..k..rr....', '..k...rr....', 'k....gggg...', '.....gggg...', '.....gkkg...', '.....gkkg...', '.....gkkg...', '.....gkkg...', '.....gkkg...', '.....gggg...', '............'],
  ['....kkkk....', '...k....k...', '..k......k..', '.kyyyyyyyyk.', '.gyyyyyyyyg.', '.gggggggggg.', '..gggggggg..', '..gggggggg..', '..gggggggg..', '...gggggg...', '...gggggg...', '............'],
  ['............', '......rrr...', '.....rrrrr..', '....rrrrrr..', '...kkrrrr...', '..kkkkrr....', '..kkkkk.....', '...kkk......', '............', '.gggggggggg.', '............', '............'],
  ['.....kk.....', '.....yy.....', '....yyyy....', '....yyyy....', 'kyyyyyyyyyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '..yyyyyyyy..', '..yyyk.yyy..', '.yyk....kyy.', '.k........k.', '............'],
];
const ICON_COLOURS = { k: css(INK), y: 'rgb(232,180,70)', r: 'rgb(230,110,130)', g: 'rgb(150,150,164)' };
function icon(g, k, x, y, px) {
  ICONS[k].forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '.') continue;
      g.ctx.fillStyle = ICON_COLOURS[row[i]];
      g.ctx.fillRect(x + i * px, y + j * px, px, px);
    }
  });
}

// ---- this player's hand ----

const hand = { id: null, tool: 0, colour: 0, given: 0, down: false, x: 0, y: 0 };

function follow(ws) {
  if (hand.id !== ws.logId) Object.assign(hand, { id: ws.logId, tool: 0, colour: 0, given: 0, down: false });
  if (ws.given && ws.given.n !== hand.given) { // a new tool jumps into your hand, with its colour
    hand.given = ws.given.n;
    hand.tool = ws.given.tool;
    hand.colour = { 1: 1, 3: 2, 5: 3 }[ws.given.tool] ?? hand.colour;
    sfx('pickup', 70);
  }
}

/** Keys 1-6, Z and X, the toolbar and the mouse. `ctx` comes from the planet screen. */
export function inputDoodlum({ input, ws, camera, commands, busy, onThing }) {
  follow(ws);
  const { pressed, downs, mouse } = input;
  for (let k = 0; k < 6; k++) if (pressed.has(String(k + 1)) && ws.tools[k]) { hand.tool = k; sfx('tip', 50); }
  for (const [key, d] of [['z', -1], ['x', 1]]) {
    if (!pressed.has(key)) continue;
    for (let k = 1; k <= 7; k++) {
      const c = ((hand.colour + d * k) % 7 + 7) % 7;
      if (D.hasColour(ws, c)) { hand.colour = c; sfx('tip', 50); break; }
    }
  }
  const stroke = (x0, y0, x1, y1) => commands.push({ type: 'draw', tool: hand.tool, colour: hand.colour, x0, y0, x1, y1 });
  for (const m of downs) {
    if (busy) break;
    if (m.y >= BAR_Y && m.x < BAR_W) {
      for (let k = 0; k < 6; k++) if (m.x >= 8 + k * 30 && m.x < 36 + k * 30) { if (ws.tools[k]) hand.tool = k; sfx(ws.tools[k] ? 'select' : 'deny', 50); }
      for (let c = 0; c < 7; c++) if (m.x >= 210 + c * 26 && m.x < 234 + c * 26) { if (D.hasColour(ws, c)) hand.colour = c; sfx(D.hasColour(ws, c) ? 'select' : 'deny', 50); }
      continue;
    }
    if (!ws.tools[hand.tool] || onThing(m)) continue; // yourself and the rocket still open their panels
    const x = Math.round(m.x + camera.x), y = Math.round(m.y + camera.y);
    Object.assign(hand, { down: true, x, y });
    stroke(x, y, x, y);
    if (hand.tool === 3 || hand.tool === 5) { hand.down = false; sfx(hand.tool === 3 ? 'splash' : 'pop', 60); }
  }
  if (busy || !mouse.down) { hand.down = false; return; }
  if (!hand.down || mouse.y >= BAR_Y && mouse.x < BAR_W) return;
  const x = Math.round(mouse.x + camera.x), y = Math.round(mouse.y + camera.y);
  if (x === hand.x && y === hand.y) return;
  stroke(hand.x, hand.y, x, y);
  Object.assign(hand, { x, y });
}

/** The toolbar: your crew's tools (keys 1-6) and colours (Z / X). */
export function hudDoodlum(g, ws) {
  follow(ws);
  g.color(250, 246, 236, 235); g.fill(0, BAR_Y, BAR_W, 34);
  g.color(...INK); g.fill(0, BAR_Y, BAR_W, 2); g.fill(BAR_W - 2, BAR_Y, 2, 34);
  for (let k = 0; k < 6; k++) {
    const x = 8 + k * 30, y = BAR_Y + 4;
    g.color(...(k === hand.tool && ws.tools[k] ? [255, 224, 120] : [230, 224, 210])); g.fill(x, y, 28, 26);
    if (k === hand.tool && ws.tools[k]) { g.color(...INK); g.fill(x, y, 28, 2); g.fill(x, y + 24, 28, 2); g.fill(x, y, 2, 26); g.fill(x + 26, y, 2, 26); }
    if (ws.tools[k]) icon(g, k, x + 2, y + 1, 2);
    else { g.color(190, 184, 170); g.fill(x + 10, y + 9, 8, 8); }
    g.text(String(k + 1), x + 2, y + 2, 1, css([120, 110, 100]));
  }
  for (let c = 0; c < 7; c++) {
    const x = 210 + c * 26, y = BAR_Y + 6;
    if (D.hasColour(ws, c)) { g.color(D.COL[c]); g.fill(x, y, 22, 22); }
    else { g.color(220, 214, 200); g.fill(x, y, 22, 22); g.color(190, 184, 170); g.fill(x + 4, y + 10, 14, 2); }
    if (c === hand.colour) { g.color(...INK); g.fill(x - 2, y - 2, 26, 2); g.fill(x - 2, y + 22, 26, 2); g.fill(x - 2, y - 2, 2, 26); g.fill(x + 22, y - 2, 2, 26); }
  }
}

// ---- the paper ----

function paper(g, ws, cx, cy) {
  const bloom = ws.bloomed;
  g.color(244, 238, 222); g.fill(0, 0, W, H);
  const step = 40;
  for (let y = Math.floor(cy / step) * step; y < cy + H + step; y += step) {
    for (let x = Math.floor(cx / step) * step; x < cx + W + step; x += step) {
      const sx = Math.round(x - cx), sy = Math.round(y - cy), page = D.pageOf(x + 20, D.Y(ws, y + 20));
      const i = x / step, j = y / step;
      if (page === 1) {
        g.color(180, 210, 200); g.fill(sx, sy, step, 1); g.fill(sx, sy, 1, step);
        g.color(200, 222, 214); g.fill(sx + 20, sy, 1, step); g.fill(sx, sy + 20, step, 1);
      } else if (page === 0) { g.color(150, 190, 230); g.fill(sx, sy, step, 1); }
      else if (page === 4) { g.color(190, 190, 210); g.fill(sx + 20, sy + 20, 2, 2); }
      else if (page === 5) {
        const h = stable(i, j);
        if (h % 4 === 0) {
          const r = 10 + h % 14;
          g.color(...(bloom ? RGB[1 + h % 6] : [184, 180, 192]), 110);
          g.oval(sx + 20 - r, sy + 20 - r, r * 2, r * 2);
          g.oval(sx + 20 + r, sy + 20 - r / 2, r / 2 + 2, r / 2 + 2);
          g.oval(sx + 20 - r - 4, sy + 20 + r / 2, r / 3 + 2, r / 3 + 2);
        }
      } else if (page === 6) {
        g.color(214, 210, 222);
        const back = stable(i, j) % 2 !== 0;
        for (let q = 0; q < step; q += 2) g.fill(back ? sx + step - q : sx + q, sy + q, 1, 1);
      } else if (page === 7) {
        const band = Math.trunc(((j + Math.sin(x / 300) * 2) % 4 + 4) % 4);
        const c = bloom ? RGB[1 + band].map(v => Math.trunc(v / 3) + 160) : [[232, 222, 206], [216, 204, 190], [226, 214, 206], [208, 198, 188]][band];
        g.color(...c); g.fill(sx, sy, step, step);
        g.color(...c.map(v => v - 20)); g.fill(sx, sy + step - 2, step, 2);
      } else if (page === 2 && (i + j) % 3 === 0) {
        const wash = [[180, 220, 240], [240, 200, 220], [210, 240, 200], [250, 230, 180]][stable(Math.floor(x / 120), Math.floor(y / 120)) % 4];
        g.color(...wash, 50); g.oval(sx - step, sy - 20, step * 3, step * 2);
      }
    }
  }
  const margin = Math.round(1340 - cx);
  if (margin > -4 && margin < W) { g.color(230, 120, 120); g.fill(margin, 0, 2, H); }
  if (!bloom) return;
  for (let k = 0; k < 40; k++) {
    const sx = (k * 977) % D.MW - cx, sy = (k * 1453) % D.MH - cy, r = 260;
    if (sx < -r || sy < -r || sx > W + r || sy > H + r) continue;
    g.color(...RGB[1 + k % 6], 26);
    for (let q = 0; q < 3; q++) g.oval(sx - r + q * r / 4, sy - r / 2 + q * r / 6, 2 * r - q * r / 2, r - q * r / 4);
  }
}

function river(g, ws, cx, cy, clock) {
  for (let x = Math.floor(cx / 4) * 4; x < cx + W + 4; x += 4) {
    const mid = D.Y(ws, D.riverAt(x)), sx = Math.round(x - cx);
    const top = Math.round(mid - D.RIVER_HALF - cy), bottom = Math.round(mid + D.RIVER_HALF - cy);
    if (bottom < -8 || top > H + 8) continue;
    g.color(200, 196, 210); g.fill(sx, top - 8, 4, 8); g.fill(sx, bottom, 4, 8);
    g.color(...INK); g.fill(sx, top, 4, bottom - top);
    if (stable(x / 4, Math.floor(clock / 20)) % 23 === 0) { g.color(90, 80, 120); g.fill(sx, Math.round(mid - 10 + (x % 40) / 2 - cy), 12, 4); }
    if ((x / 4 + Math.floor(clock / 6)) % 37 === 0) { g.color(140, 130, 170); g.fill(sx, top + 8, 8, 4); }
  }
}

function puzzles(g, ws, cx, cy, clock) {
  const hx = D.SPOT.heart[0], hy = D.Y(ws, D.SPOT.heart[1]);
  D.HEART.forEach(([a, b], k) => {
    g.color(...(ws.red ? [224, 64, 60] : ws.heart[k] ? [200, 120, 120] : [110, 104, 118]));
    g.fill(Math.round(hx + a - cx) - 2, Math.round(hy + b - cy) - 2, 5, 5);
  });
  const sx = D.SPOT.star[0], sy = D.Y(ws, D.SPOT.star[1]);
  D.DOTS.forEach(([a, b], k) => {
    const done = ws.yellow || k < ws.dot, next = !ws.yellow && k === ws.dot % 8;
    const x = Math.round(sx + a - cx), y = Math.round(sy + b - cy);
    g.color(...(done ? [244, 200, 48] : next && Math.floor(clock / 12) % 2 === 0 ? [240, 120, 60] : INK));
    g.fill(x - 4, y - 4, 8, 8);
    g.text(String(k + 1), x + 8, y - 12, 1, css(INK));
  });
  const x0 = Math.round(D.SPOT.blank[0] - D.BLANK_W / 2 - cx), y0 = Math.round(D.Y(ws, D.SPOT.blank[1]) - D.BLANK_H / 2 - cy), f = 10;
  g.color(150, 110, 60); g.fill(x0 - f, y0 - f, D.BLANK_W + 2 * f, D.BLANK_H + 2 * f);
  g.color(220, 180, 90); g.fill(x0 - f, y0 - f, D.BLANK_W + 2 * f, f / 2); g.fill(x0 - f, y0 - f, f / 2, D.BLANK_H + 2 * f);
  g.color(252, 250, 246); g.fill(x0, y0, D.BLANK_W, D.BLANK_H);
  for (const [bx, by, r, seed] of D.SCENERY.blots) { // spilt ink, flat on the paper
    const x = Math.round(bx - cx), y = Math.round(D.Y(ws, by) - cy);
    if (x < -r || y < -r || x > W + r || y > H + r) continue;
    g.color(...INK);
    for (let j = -r; j <= r; j += 4) for (let i = -r; i <= r; i += 4) if (i * i + j * j < r * r * (0.7 + 0.3 * hash(i, j, seed))) g.fill(x + i, y + Math.trunc(j / 2), 4, 4);
  }
}

/** The strokes: the visible part of the grid as a little picture, blown up crisp. */
let layer = null;
function paintLayer(g, ws, cx, cy) {
  const cells = D.paintOf(ws), wide = Math.ceil(W / D.PC) + 2, high = Math.ceil(H / D.PC) + 2;
  if (!layer) {
    const canvas = document.createElement('canvas');
    canvas.width = wide;
    canvas.height = high;
    const ctx = canvas.getContext('2d');
    layer = { canvas, ctx, data: ctx.createImageData(wide, high) };
  }
  const i0 = Math.floor(cx / D.PC), j0 = Math.floor(cy / D.PC), px = layer.data.data;
  px.fill(0);
  for (let j = 0; j < high; j++) {
    const row = j0 + j;
    if (row < 0 || row >= D.PH) continue;
    for (let i = 0; i < wide; i++) {
      const column = i0 + i;
      if (column < 0 || column >= D.PW) continue;
      const v = cells[row * D.PW + column];
      if (!v) continue;
      const c = RGB[(v & 127) - 1], at = (j * wide + i) * 4;
      px[at] = c[0]; px[at + 1] = c[1]; px[at + 2] = c[2]; px[at + 3] = 255;
    }
  }
  layer.ctx.putImageData(layer.data, 0, 0);
  g.ctx.drawImage(layer.canvas, i0 * D.PC - cx, j0 * D.PC - cy, wide * D.PC, high * D.PC);
  beginWash(layer.canvas, i0 * D.PC - cx, j0 * D.PC - cy, wide * D.PC, high * D.PC);
}

export function paintDoodlum(g, ws, cx, cy, clock) {
  paper(g, ws, cx, cy);
  river(g, ws, cx, cy, clock);
  puzzles(g, ws, cx, cy, clock);
  paintDoodleDeep(g, ws, cx, cy, clock);
  paintLayer(g, ws, cx, cy);
  const standing = [];
  let named = null;
  const add = (image, x, y, key) => {
    const sx = x - cx - image.width / 2, sy = y + 4 - cy - image.height;
    if (sx < W && sy < H && sx + image.width > 0 && sy + image.height > 0) standing.push([y, image, Math.round(sx), Math.round(sy), key, key ?? named ?? `drawing ${x},${y}`]);
  };
  const at = y => D.Y(ws, y), bloom = ws.bloomed;
  for (const [x, y, seed] of D.SCENERY.trees) add(tree(seed, bloom), x, at(y));
  for (const [x, y, c] of D.SCENERY.pencils) add(pencil(c), x, at(y));
  for (const [x, y, seed] of D.SCENERY.crumples) add(crumple(seed), x, at(y));
  for (const [x, y, c] of D.SCENERY.spires) add(pencil(c, S * 1.4), x, at(y));
  add(well(1, ws.red), D.SPOT.red[0], at(D.SPOT.red[1]));
  add(well(2, ws.yellow), D.SPOT.yellow[0], at(D.SPOT.yellow[1]));
  add(well(3, ws.blue), D.SPOT.blue[0], at(D.SPOT.blue[1]));
  add(gallery(bloom), D.SPOT.gallery[0], at(D.SPOT.gallery[1]));
  add(muse(Math.floor(clock / 8) % 4), D.SPOT.muse[0], at(D.SPOT.muse[1]));
  ws.doodles.forEach((d, k) => { named = `doodle ${k}`; add(doodle(k % 4, d.col, Math.floor(d.t / 8) % 2), d.x, d.y); named = null; });
  ws.hounds.forEach((h, k) => add(hound(Math.floor(h.t / 4) % 4), h.x, h.y, `hound${k}`));
  standing.sort((a, b) => a[0] - b[0]).forEach(([, image, x, y, key, name]) => apart(name, () => thing(g, ws, image, x, y, cx, cy, RGB, key)));
  D.TOOL_SPOT.forEach((s, k) => {
    if (s && !ws.tools[k]) apart(`tool ${k}`, () => icon(g, k, Math.round(s[0] - cx) - 18, Math.round(at(s[1]) - cy - 32 - Math.abs(Math.sin(clock * 0.08)) * 6), 3));
  });
  ws.bats.forEach((b, k) => {
    const image = bat(Math.floor(clock / 5) % 2);
    apart(`bat ${k}`, () => thing(g, ws, image, Math.round(b.x - cx - image.width / 2), Math.round(b.y - 30 - cy - image.height / 2), cx, cy, RGB, `bat${k}`));
  });
}

export function shadeDoodlum(g, ws, x, y, clock) {
  const since = clock - ws.bloomAt;
  if (since >= 0 && since < 50) { g.color(255, 255, 255, (50 - since) * 5); g.fill(0, 0, W, H); }
}

export function bannerDoodlum(ws) {
  const text = D.stageText(ws);
  return D.stage(ws) < 7 && textWidth(text) < W - 40 ? text : null;
}
