// UNMAPPED+ on screen: the little freezing tubes out on the worlds, the arrow to the nearest, and the Ark itself (U).

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as A from '../sim/ark.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { picture } from './inventory.js';
import { pixelled } from './pixelled.js';

const poly = (g, colour, points) => {
  g.color(...colour);
  g.poly(points.map(p => p[0]), points.map(p => p[1]));
};
const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/** A living thing, in chunky shapes, about 24 by 24 units of `s` round (x, y). */
export function creature(g, x, y, s, shape, colour) {
  const dark = colour.map(v => Math.round(v * 0.45));
  const b = (c, dx, dy, w, h) => box(g, c, x + dx * s, y + dy * s, w * s, h * s);
  const body = (dx, dy, w, h) => { b(dark, dx - 1, dy, w + 2, h); b(dark, dx, dy - 1, w, h + 2); b(colour, dx, dy, w, h); };
  const eyes = (dx, dy, gap) => { b([20, 14, 24], dx, dy, 2, 2); b([20, 14, 24], dx + gap, dy, 2, 2); };
  if (shape === 'fly') {
    for (const side of [-1, 1]) poly(g, dark, [[x + side * 2 * s, y], [x + side * 12 * s, y - 9 * s], [x + side * 9 * s, y + 4 * s]]);
    for (const side of [-1, 1]) poly(g, colour, [[x + side * 3 * s, y], [x + side * 10 * s, y - 6 * s], [x + side * 8 * s, y + 2 * s]]);
    body(-3, -4, 6, 10); eyes(-2, -3, 3);
  } else if (shape === 'hop') {
    body(-5, -1, 10, 8); body(-4, -7, 8, 6); b(colour, -4, -11, 2, 5); b(colour, 2, -11, 2, 5); eyes(-3, -5, 4); b(dark, -7, 6, 4, 2); b(dark, 3, 6, 4, 2);
  } else if (shape === 'scuttle' || shape === 'spider') {
    const long = shape === 'spider' ? 11 : 8;
    for (const side of [-1, 1]) for (const dy of [-3, 1, 5]) poly(g, dark, [[x + side * 3 * s, y + dy * s], [x + side * long * s, y + (dy - (shape === 'spider' ? 5 : 0)) * s], [x + side * (long + 1) * s, y + (dy + 3) * s], [x + side * (long - 2) * s, y + (dy - 1) * s]]);
    body(-5, -4, 10, 9); eyes(-3, -2, 4);
  } else if (shape === 'snail') {
    body(-9, 4, 18, 4); body(-5, -7, 11, 11); b(dark, -2, -4, 5, 5); b(colour, 0, -2, 2, 2); b(colour, 7, -1, 2, 6); eyes(6, -3, 2);
  } else if (shape === 'worm') {
    for (let i = 4; i >= 0; i--) body(-10 + i * 4, Math.round(Math.sin(i * 1.4) * 4), 5, 5);
    eyes(7, 0, 2);
  } else if (shape === 'fish') {
    poly(g, dark, [[x - 5 * s, y], [x - 12 * s, y - 7 * s], [x - 12 * s, y + 7 * s]]);
    body(-6, -4, 14, 8); poly(g, colour, [[x - 2 * s, y - 4 * s], [x + 3 * s, y - 9 * s], [x + 4 * s, y - 4 * s]]); eyes(4, -2, 0);
  } else if (shape === 'ghost') {
    body(-6, -8, 12, 13); for (let i = 0; i < 3; i++) b(colour, -6 + i * 5, 5, 2, 4); eyes(-3, -4, 4);
  } else if (shape === 'star') {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4 - Math.PI / 2;
      poly(g, colour, [[x + Math.cos(a) * 11 * s, y + Math.sin(a) * 11 * s], [x + Math.cos(a + 0.8) * 4 * s, y + Math.sin(a + 0.8) * 4 * s], [x + Math.cos(a - 0.8) * 4 * s, y + Math.sin(a - 0.8) * 4 * s]]);
    }
    body(-3, -3, 6, 6); eyes(-2, -2, 3);
  } else if (shape === 'wheel') {
    body(-6, -6, 12, 12); for (const [dx, dy] of [[-1, -10], [-1, 8], [-10, -1], [8, -1]]) b(colour, dx, dy, 2, 2); b(dark, -2, -2, 4, 4); eyes(-3, -5, 4);
  } else if (shape === 'plant') {
    b(dark, -1, -2, 2, 11); body(-5, -9, 10, 8); b(dark, -2, -7, 4, 4); b(colour, -8, 4, 7, 3); b(colour, 1, 2, 7, 3);
  } else { // a four-legged beast
    body(-8, -3, 14, 8); body(3, -8, 7, 7); eyes(5, -6, 3); for (const dx of [-7, -3, 2, 5]) b(dark, dx, 5, 2, 4); b(colour, -11, -4, 4, 2);
  }
}

/** A tube with (or, faintly, without) what it holds, standing on (x, y). `s` is the size of one unit. */
export function tube(g, x, y, s, t, full, clock) {
  const w = 30 * s, h = 40 * s, top = y - h;
  box(g, [16, 22, 36], x - w / 2 - 2 * s, top - 2 * s, w + 4 * s, h + 4 * s);
  box(g, full ? [120, 190, 226] : [40, 52, 72], x - w / 2, top, w, h);
  const cy = top + h / 2 + (full ? 0 : Math.sin(clock * 0.05 + x) * 1.5 * s);
  g.ctx.globalAlpha = full ? 1 : 0.35;
  if (t.kind === 'life') creature(g, x, cy, s * 1.05, t.shape, t.colour);
  else {
    const image = picture(t.id, 'art/items');
    if (image.complete && image.naturalWidth) g.ctx.drawImage(image, Math.round(x - 12 * s), Math.round(cy - 12 * s), Math.round(24 * s), Math.round(24 * s));
  }
  g.ctx.globalAlpha = 1;
  if (full) box(g, [200, 240, 255, 80], x - w / 2, top, w, h); // frozen
  box(g, [255, 255, 255, 120], x - w / 2 + 3 * s, top + 4 * s, 3 * s, h - 12 * s);
  box(g, [150, 160, 180], x - w / 2 - 3 * s, top - 6 * s, w + 6 * s, 6 * s);
  box(g, [150, 160, 180], x - w / 2 - 3 * s, y, w + 6 * s, 6 * s);
}

/** The places to freeze things, as things that stand on the ground. */
export function arkStanding(screen, state, viewer, cx, cy, clock) {
  return A.places(state, viewer).filter(p => p.x > cx - 60 && p.x < cx + W + 60 && p.y > cy - 80 && p.y < cy + H + 80).map(p => ({
    id: `ark ${p.name}`,
    y: p.y,
    draw: () => {
      const x = Math.round(p.x - cx), y = Math.round(p.y - cy), close = Math.hypot(viewer.x - p.x, viewer.y - p.y) <= A.REACH;
      const g = pixelled(screen, x, y, 2);
      box(g, [0, 0, 0, 80], x - 24, y + 2, 48, 8);
      tube(g, x, y, 1.2, p, false, clock);
      g.label(p.name, x, y - 68, 1, rgb(200, 240, 255));
      if (close) g.label('V: FREEZE IT', x, y + 14, 2, rgb(255, 240, 160));
    },
  }));
}

export function arkHud(screen, state, player) {
  const g = pixelled(screen, 0, 0, 3);
  if (!A.open(state)) return;
  const text = `U: THE ARK ${A.count(state)}/${A.tubes().length}`;
  box(g, [10, 14, 26, 210], W / 2 - textWidth(text) / 2 - 6, H - 18, textWidth(text) + 12, 14);
  g.text(text, W / 2 - textWidth(text) / 2, H - 15, 1, rgb(190, 235, 255));
  const near = A.nearest(state, player);
  if (!near || near.d < 340) return;
  const a = Math.atan2(near.y - player.y, near.x - player.x), x = W / 2 + Math.cos(a) * 150, y = H / 2 + Math.sin(a) * 130;
  poly(g, [20, 40, 70], [[x + Math.cos(a) * 20, y + Math.sin(a) * 20], [x + Math.cos(a + 2.4) * 16, y + Math.sin(a + 2.4) * 16], [x + Math.cos(a - 2.4) * 16, y + Math.sin(a - 2.4) * 16]]);
  poly(g, [150, 225, 255], [[x + Math.cos(a) * 15, y + Math.sin(a) * 15], [x + Math.cos(a + 2.4) * 11, y + Math.sin(a + 2.4) * 11], [x + Math.cos(a - 2.4) * 11, y + Math.sin(a - 2.4) * 11]]);
}

// ---- the Ark ----

const COLS = 16, CELL_W = 56, CELL_H = 54, X0 = (W - COLS * CELL_W) / 2, Y0 = 92;
const TABS = [['item', 'ITEMS', [W / 2 - 190, 50, 180, 24]], ['life', 'SPECIES', [W / 2 + 10, 50, 180, 24]]];
const CLOSE = [W - 40, 14, 24, 24];
const within = (p, [x, y, w, h]) => p.x >= x && p.y >= y && p.x < x + w && p.y < y + h;

export class ArkPanel {
  constructor() { this.up = false; this.tab = 'item'; this.over = null; }

  /** True while the Ark has the screen. */
  update(input, state) {
    if (!A.open(state)) { this.up = false; return false; }
    if (input.pressed.has('u')) { this.up = !this.up; return true; }
    if (!this.up) return false;
    if (input.pressed.has('escape')) this.up = false;
    for (const click of input.clicks) {
      if (within(click, CLOSE)) this.up = false;
      for (const [kind, , rect] of TABS) if (within(click, rect)) this.tab = kind;
    }
    const { x, y } = input.mouse, i = Math.floor((x - X0) / CELL_W), j = Math.floor((y - Y0) / CELL_H);
    this.over = i >= 0 && i < COLS && j >= 0 ? A.tubes().filter(t => t.kind === this.tab)[j * COLS + i] ?? null : null;
    return true;
  }

  draw(g, state, clock) {
    if (!this.up) return;
    box(g, [8, 12, 24, 246], 0, 0, W, H);
    const title = state.ark?.done ? 'UNMAPPED+  COMPLETE' : 'UNMAPPED+  THE ARK';
    g.shadowed(title, W / 2 - textWidth(title, 3) / 2, 16, 3, state.ark?.done ? rgb(255, 224, 120) : rgb(190, 235, 255));
    box(g, [150, 50, 70], ...CLOSE);
    g.text('X', CLOSE[0] + 7, CLOSE[1] + 7, 2, '#fff');
    for (const [kind, name, [x, y, w, h]] of TABS) {
      const all = A.tubes().filter(t => t.kind === kind), got = all.filter(t => A.has(state, t.key)).length;
      box(g, this.tab === kind ? [70, 120, 180] : [34, 44, 70], x, y, w, h);
      const text = `${name} ${got}/${all.length}`;
      g.text(text, x + w / 2 - textWidth(text, 2) / 2, y + 7, 2, '#fff');
    }
    A.tubes().filter(t => t.kind === this.tab).forEach((t, n) => {
      const x = X0 + (n % COLS) * CELL_W + CELL_W / 2, y = Y0 + Math.floor(n / COLS) * CELL_H + 46;
      tube(pixelled(g, x, y, 2), x, y, 0.95, t, A.has(state, t.key), clock);
    });
    const t = this.over;
    const line = t ? `${t.name}  -  ${A.has(state, t.key) ? 'FROZEN SAFE' : `FIND IT ON ${t.world.toUpperCase()}`}` : 'POINT AT A TUBE TO SEE WHAT BELONGS IN IT.  U CLOSES.';
    g.shadowed(line, W / 2 - textWidth(line, 2) / 2, H - 28, 2, rgb(255, 236, 170));
  }
}
