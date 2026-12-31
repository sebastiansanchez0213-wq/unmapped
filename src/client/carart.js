// The bubble car's lost parts (sim/skycar.js) and what they do to the things that have them: a boglet with a lamp in its belly,
// a crawler wearing a round window, pods that are dark until a moth moves in, trees of glass that ring. Drawing only.

import * as Car from '../sim/skycar.js';
import { DOCK } from '../sim/aero.js';
import { standPicture } from './stormstands.js';
import { sfx } from './audio.js';

const D = 4, snap = v => Math.round(v / D) * D;
/** Letters on a small grid, four pixels to a dot, with (x, y) in the middle of it. Every part has the car's own white rim and blue ring. */
const INK = { k: '#1c4c88', w: '#f4faff', b: '#30c0f0', y: '#ffd24a', l: '#fff6c8', g: 'rgba(170,236,255,0.6)', s: '#ffffff', o: '#a8761c', d: '#c08a28' };
const ART = {
  lamp: ['...kkk...', '..kwwwk..', '.kbbbbbk.', '.kyyyyyk.', 'kylllyyyk', 'kyllyyyyk', 'kyyyyyyyk', '.kyyyyyk.', '..kkkkk..'],
  glass: ['...kkkkk...', '..kwwwwwk..', '.kwbgggbwk.', 'kwbgssggbwk', 'kwgssggggwk', 'kwgsgggggwk', 'kwgggggggwk', 'kwbgggggbwk', '.kwbgggbwk.', '..kwwwwwk..', '...kkkkk...'],
  wheel: ['...ooooo...', '..oyllyyo..', '.oy.oyo.yo.', 'oy..oyo..yo', 'olooowoooyo', 'oyyywbwyydo', 'oyooowoooyo', 'oy..oyo..do', '.oy.oyo.do.', '..oyyyddo..', '...ooooo...'],
};
export function drawPart(ctx, kind, x, y, d = D) {
  const rows = ART[kind], x0 = snap(x - rows[0].length * d / 2), y0 = snap(y - rows.length * d / 2);
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') { ctx.fillStyle = INK[c]; ctx.fillRect(x0 + i * d, y0 + j * d, d, d); } }));
}
const glow = (ctx, x, y, r, c) => { ctx.fillStyle = c; for (let v = -r; v <= r; v += D) { const w = snap(Math.sqrt(Math.max(0, r * r - v * v)) * 1.3); ctx.fillRect(snap(x) - w, snap(y) + v, w * 2, D); } };

const dark = new Map();
/** A great pod with nobody in it: the same picture with its windows out. */
function darkPod(v) {
  let c = dark.get(v); if (c) return c;
  const from = standPicture('podG', v % 5); c = Object.assign(document.createElement('canvas'), { width: from.width, height: from.height });
  const g = c.getContext('2d'); g.drawImage(from, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), p = im.data;
  for (let i = 0; i < p.length; i += 4) { const lit = p[i] > 190 && p[i + 1] > 90 && p[i + 2] < 150; [p[i], p[i + 1], p[i + 2]] = lit ? [40, 34, 62] : [p[i] * 0.72, p[i + 1] * 0.74, p[i + 2] * 0.86]; }
  g.putImageData(im, 0, 0); dark.set(v, c); return c;
}
/** For standsAround: the picture to use in place of a thing's own, or null. */
export const swapStand = ws => {
  if (Car.runs(ws)) return () => null;
  const c = Car.grow(ws);
  return s => { if (s.k !== 'podG') return null; const n = Car.PODS.findIndex(([x, y]) => x === s.x && y === s.y); return n >= 0 && !c.lit[n] && !c.lamp ? darkPod(s.v) : null; };
};
/** Has the haloworm still got the gold ring? */
export const haloOn = ws => !Car.grow(ws).wheel;

let rang = 0;
export function carThings(g, ws, cx, cy, clock, W, H, flier) {
  const c = Car.grow(ws), ctx = g.ctx, out = [], seen = (x, y) => x > cx - 260 && x < cx + W + 260 && y > cy - 100 && y < cy + H + 460;
  const add = (id, y, draw) => out.push({ id, y, draw });
  // the car at the foot of its cable, with whatever it has so far
  if (seen(DOCK.x, DOCK.y) && !Car.runs(ws)) add('carparts', DOCK.y + 24, () => {
    const x = DOCK.x - cx, y = DOCK.y - cy;
    Car.PARTS.forEach((k, i) => {
      const px = snap(x - 72 + i * 72), py = snap(y + 28);
      ctx.fillStyle = '#1c4c88'; ctx.fillRect(px - 28, py - 28, 56, 56); ctx.fillStyle = c[k] === 2 ? '#a0e8ff' : '#6888a8'; ctx.fillRect(px - 24, py - 24, 48, 48);
      if (c[k] === 2) drawPart(ctx, k, px, py); else { ctx.fillStyle = '#48688c'; ctx.fillRect(px - 12, py - 12, 24, 24); }
    });
  });
  const moths = c.lamp ? [] : [Car.LIT, ...Car.PODS.filter((_, n) => c.lit[n])];
  for (const [x, y] of moths) if (seen(x, y)) add(`podmoth${x}`, y + 4, () => { glow(ctx, x - cx, y - cy - 190, 72, 'rgba(255,220,120,0.16)'); glow(ctx, x - cx, y - cy - 190, 40, 'rgba(255,236,170,0.22)'); flier(ctx, x - cx, y - cy - 40, 21, clock, false, 1); });
  if (c.bog && seen(...c.bog)) add('lampbog', c.bog[1], () => {
    const x = c.bog[0] - cx, y = c.bog[1] - cy;
    if (!c.lamp) glow(ctx, x, y - 28, 60 + snap(Math.sin(clock * 0.06) * 6), 'rgba(255,214,90,0.28)');
    flier(ctx, x, y, 20, clock, false, c.lamp ? 0 : 1);
    if (!c.lamp) { drawPart(ctx, 'lamp', x, y - 26, D); g.label('A BOGLET THAT SHINES', x, y + 26, 1, '#fff0b0'); }
  });
  const [ax, ay] = Car.ARCH;
  if (seen(ax, ay)) add('windowcrawler', ay, () => {
    flier(ctx, ax - cx, ay - cy, 23, clock, false, c.glass ? 0 : 1);
    if (!c.glass) { drawPart(ctx, 'glass', ax - cx, ay - cy - 62 + (Math.sin(clock * 0.05) > 0 ? 4 : 0)); g.label('PANE CRAWLER', ax - cx, ay - cy + 26, 1, '#fff0b0'); }
  });
  const b = c.bell, tree = b && Car.TREES[b.n], age = b ? clock - b.at : 999;
  if (b && b.at !== rang) { if (rang || age < 60) sfx('glass', 45); rang = b.at; }
  if (tree && age >= 0 && age < 70 && seen(tree[0], tree[1])) add('ringing', tree[1] + 30, () => { // the note goes up out of the tree: big when low, small when high
    const [x, y, n] = tree, s = [24, 8, 16][n];
    for (let k = 0; k < 6; k++) { const up = age * (2 + k * 0.5); ctx.fillStyle = k % 2 ? '#fffbe0' : '#a8f0ff'; ctx.fillRect(snap(x - cx + (k - 2.5) * 44 + Math.sin(up * 0.05 + k) * 10), snap(y - cy - 120 - up), s, s); }
  });
  return out;
}
/** The moth that sits on somebody's shoulder. */
export function mothOn(ctx, o, x, y, t, flier) { if (o.moth) flier(ctx, x + 26, y + 4 - (o.lift ?? 0), 21, t, false, 1); }
/** What is written at the top of the screen while the car is not mended. */
export function carBanner(ws) {
  if (Car.runs(ws)) return null;
  const c = Car.grow(ws), have = Car.PARTS.filter(k => c[k] === 1).map(k => (k === 'glass' ? 'WINDOW' : k.toUpperCase()));
  return `CAR PARTS FITTED ${Car.fitted(ws)} / 3` + (have.length ? `   IN HAND: ${have.join(', ')}` : '');
}
const GOSSIP = ['THE BUBBLE CAR? A BOGLET ATE ITS LAMP.', 'A CRAWLER WALKED OFF EAST WITH A WINDOW.', 'THE HALOWORM NEVER USED TO HAVE A HALO.'];
export const gossip = ws => (Car.runs(ws) ? [] : GOSSIP);
