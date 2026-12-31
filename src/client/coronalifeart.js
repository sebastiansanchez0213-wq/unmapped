// Corona's small life (CoronaLife.java): the animals that live round you, the blood cells, the ground plants and the
// platelet swarm. Each player sees their own; none of it is part of the shared state.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as M from '../sim/coronamap.js';
import * as C from '../sim/corona.js';
import { frame, centred, standing } from './gameart.js';
import { apart } from './apart.js';
import { plant, shade } from './coronaplants.js';
import { picture, stamp, tone, dot, line, poly, lump, bar } from './dots.js';
import { beast, WIDE as WIDEST } from './coronabeasts.js';

// ---- what each country grows for itself, in groups with open ground between (the same in the same place every time)

const CELL = 170;
function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 0x7fffffff;
}
const WIDE = [[24, 18, 32, 14], [22, 24, 26, 14], [34, 24, 22, 32], [18, 18, 24, 28]]; // their shadows, in dots
export const plantsIn = (camX, camY) => C.sceneryIn(camX - 120, camY - 20, camX + VIEW_W + 120, camY + VIEW_H + 200).map(p => ({ x: p.x, y: p.y, image: plant(p.b, p.kind, p.v), wide: WIDE[p.b][p.kind] }));
const cellsIn = (camX, camY, each) => {
  for (let cj = Math.floor((camY - 40) / CELL) - 1; cj <= Math.floor((camY + VIEW_H + 160) / CELL); cj++) {
    for (let ci = Math.floor((camX - 120) / CELL); ci <= Math.floor((camX + VIEW_W + 120) / CELL); ci++) each(ci, cj);
  }
};
/** Clots drifting in the blood. */
export function deepPlants(g, camX, camY) {
  cellsIn(camX, camY - C.DY, (ci, cj) => {
    const h = hash(ci, cj, 91), x = ci * CELL + 25 + (h % 120), y = cj * CELL + 30 + ((h >>> 8) % 115);
    if (h % 100 < 3 && M.blood(x, y)) apart(`deep ${ci},${cj}`, () => centred(g, frame(`corona/plant6_${(h >>> 3) & 1}_5`, 1), x - camX, y + C.DY - camY));
  });
}

// ---- the animals ----

export function animals(g, camX, camY, herd, put, clock) {
  herd.forEach((c, i) => {
    if (c.x < camX - 90 || c.x > camX + VIEW_W + 90 || c.y < camY - 40 || c.y > camY + VIEW_H + 190) return;
    if (WIDEST[c.sp]) shade(g.ctx, c.x + 4, c.y + 4, WIDEST[c.sp], camX, camY);
    put(c.y, c.x, 72, 150, `herd ${i}`, () => stamp(g.ctx, beast(c, clock), c.x, c.y + 9, camX, camY, 3, !!c.left));
  });
}
/** A heartsnail, in or out of its beat: a knotted red organ with a leaning spout, dragged along by one long hook over a row of stumps. */
let snailPictures = null;
const creeper = n => picture(`corona creeper ${n}`, 24, 17, () => {
  const beat = n === 1, cut = n === 2, stump = (q, r, k) => ((q + 400) % 3 === 0 ? tone(k, -0.22) : k);
  // the stumps it creeps on, no two alike, and the one long hook in front
  for (const [x, len, lean] of [[3, 3, -2], [7, 2, 0], [10, 3, 1], [14, 2, -1]]) bar([[x, 12, 1.2], [x + lean + (beat && x % 2 ? 1 : 0), 12 + len, 0.6]], '#b88474', null, { rag: 0 });
  bar([[13, 12, 1.8], [18, 9, 1.4], [21.5 + (beat ? 0.5 : 0), 10, 1], [21, 14, 0.5]], '#f4dcc8', null, { rag: 0 });
  poly([[1, 13], [3, 10], [9, 11], [15, 10], [17, 12], [13, 14], [6, 13]], '#e2b49c', stump, { rag: 0 });
  if (cut) { // only the raw cradle is left
    poly([[4, 11], [5, 8], [7, 10], [9, 9], [11, 11], [13, 8], [14, 11]], '#8c2238', null, { rag: 0 }); dot(7, 10, '#ff9a98'); dot(11, 10, '#c83a48'); return;
  }
  const g = beat ? 1 : 0;
  bar([[7, 6, 2], [5, 3 - g, 1.5], [2, 3 - g, 1.2]], '#7a64c0', stump, { rag: 0 }); dot(1, 2 - g, '#2a1040'); dot(1, 3 - g, '#2a1040');
  lump(9, 8 - g * 0.5, 5.4 + g * 0.6, 3.6 + g * 0.7, '#c83a48', null, { rag: 0, n: 2.3, k: 0.16, ph: 2 });
  lump(13, 6 - g, 2.8 + g * 0.4, 2.8 + g * 0.4, '#a82a40', null, { rag: 0, n: 2.4, k: 0.12, ph: 4 });
  line(6, 7, 9, 9, '#8c2238'); line(9, 9, 12, 9, '#8c2238'); line(10, 6, 9, 9, '#8c2238');
  dot(7, 6 - g, '#ff9a98'); dot(8, 6 - g, '#ff9a98'); dot(12, 5 - g, '#ff9a98');
});
export function snail(ctx, x, y, cx, cy, beat, left, cut) {
  snailPictures ??= [creeper(0), creeper(1), creeper(2)];
  shade(ctx, x, y + 2, 12, cx, cy);
  stamp(ctx, snailPictures[cut ? 2 : beat ? 1 : 0], x, y + 4, cx, cy, 3, left);
}
/** Daylight coming down a cave mouth, in flat steps. */
export function wayUp(ctx, x, y, cx, cy, big = 1, light = '255,216,190') {
  for (const [r, k] of [[92 * big, 0.12], [60 * big, 0.18], [32 * big, 0.3]]) {
    for (let j = -Math.round(r / 10) * 8; j < r * 0.8; j += 8) {
      const w = Math.round(Math.sqrt(Math.max(0, 1 - ((j + 4) / r / 0.8) ** 2)) * r * 1.35 / 8) * 8;
      ctx.fillStyle = `rgba(${light},${k})`;
      ctx.fillRect(Math.round((x - w) / 4) * 4 - cx, Math.round((y + j) / 4) * 4 - cy, w * 2, 8);
    }
  }
}

/** A few blood cells carried by the current, so you can see it. */
let drift = [], flowed = 0;
export function cells(g, camX, camY, clock) {
  const mid = camX + VIEW_W / 2, midY = camY - C.DY + VIEW_H / 2, ticks = Math.max(0, Math.min(5, clock - flowed));
  flowed = clock;
  drift = drift.filter(c => Math.hypot(c[0] - mid, c[1] - midY) < 800);
  for (let tries = 0; drift.length < 8 && tries < 12; tries++) {
    const x = mid + Math.random() * 1200 - 600, y = midY + Math.random() * 900 - 450;
    if (M.blood(x, y)) drift.push([x, y]);
  }
  for (let k = drift.length - 1; k >= 0; k--) {
    const c = drift[k];
    const [fx, fy] = M.current(c[0], c[1]);
    c[0] += fx * 1.1 * ticks;
    c[1] += fy * 1.1 * ticks;
    if (!M.blood(c[0], c[1])) { drift.splice(k, 1); continue; }
    const turned = Math.floor((clock + c[0] * 0.1) / 40) % 5 === 4 ? 1 : 0;
    apart(`cell ${k}`, () => standing(g, frame('corona/blood5', 2, turned, { flip: fx < 0 }), c[0] - camX, c[1] + C.DY - camY));
  }
}

// ---- the platelet swarm ----

const swarms = new Map();
export function swarm(g, o, x, y, clock) {
  const deep = !!o.coronaDeep, want = deep ? 24 : 14;
  let s = swarms.get(o.id);
  if (!s || clock < s.at || clock - s.at > 100) swarms.set(o.id, s = { at: clock, bits: [] });
  while (s.bits.length < want) {
    const k = s.bits.length, h = hash(k, 7919, 3);
    s.bits.push({ x: o.x, y: o.y, ang: (h % 628) / 100, rad: 26 + h % 30, spin: ((h >>> 9) & 1 ? 1 : -1) * (0.02 + ((h >>> 12) % 100) / 3300) });
  }
  s.bits.length = want;
  const ticks = Math.min(5, clock - s.at);
  s.at = clock;
  s.bits.forEach((q, k) => {
    for (let n = 0; n < ticks; n++) {
      q.ang += q.spin * (deep ? 1.6 : 1);
      const r = (deep ? 0.7 : 1) * q.rad + Math.sin(clock * 0.05 + k) * 6;
      q.x += (o.x + Math.cos(q.ang) * r - q.x) * 0.12;
      q.y += (o.y - 14 + Math.sin(q.ang) * r * 0.7 - q.y) * 0.12;
    }
    centred(g, frame('corona/platelet', 2, (Math.floor(clock / 9) + k) % 2), x + q.x - o.x, y + q.y - o.y);
  });
}
