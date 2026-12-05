// The good god's doing, on screen (sim/good.js): the flowers that came up where you flew, the one who is calling,
// the light when they are answered, and an arrow to them. Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { took } from '../sim/worn.js';
import { LASTS } from '../sim/good.js';
import { textWidth } from './pixeltext.js';
import { nativesOf } from './natives.js';
import { floraOf } from './floraart.js';
import { rgb } from './g.js';

const EDGE = [24, 34, 20], STEM = [74, 170, 70], LEAF = [128, 214, 92];
const PETALS = [[255, 255, 255], [255, 232, 52], [255, 140, 190], [130, 190, 255]];

const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(Math.round(x), Math.round(y), w, h); };

/** One flower with its foot at (x, y), `age` ticks old: a shoot, then a bud, then open. */
function flower(g, x, y, kind, age, clock) {
  if (age < 0) return;
  const tall = age < 12 ? 4 : age < 26 ? 8 : 12, sway = age < 26 ? 0 : Math.round(Math.sin(clock * 0.05 + x * 0.1) * 1.5);
  box(g, EDGE, x - 2, y - tall, 5, tall + 1);
  box(g, STEM, x - 1, y - tall, 2, tall);
  box(g, LEAF, x + 1, y - Math.round(tall / 2), 4, 2);
  const hx = x + sway, hy = y - tall - 2, petal = PETALS[kind];
  if (age < 12) box(g, LEAF, hx - 3, hy, 6, 3);
  else if (age < 26) { box(g, EDGE, hx - 3, hy - 3, 6, 7); box(g, petal, hx - 2, hy - 2, 4, 5); }
  else {
    box(g, EDGE, hx - 4, hy - 7, 8, 14); box(g, EDGE, hx - 7, hy - 4, 14, 8);
    for (const [dx, dy] of [[-3, -6], [-6, -3], [2, -3], [-3, 2]]) box(g, petal, hx + dx + 0, hy + dy, 5, 4);
    box(g, kind === 1 ? [226, 130, 30] : [255, 212, 0], hx - 2, hy - 2, 4, 4);
  }
}

const mix = (x, y) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 3;

/**
 * What came up where you flew, as things that stand on the ground: the planet's own plants (floraart.js), a tree here
 * and there among the small ones, or flowers where there is no list.
 */
export function bloomStanding(g, state, cx, cy) {
  const flora = floraOf(state.landed), clock = state.tick, out = [];
  const small = flora?.filter(p => !p.tree) ?? [], trees = flora?.filter(p => p.tree) ?? [];
  for (const [x, y, kind, born] of state.good?.blooms[state.landed] ?? []) {
    const sx = x - cx, sy = y - cy, age = clock - born;
    if (age < 0 || sx < -80 || sx > W + 80 || sy < -4 || sy > H + 140) continue;
    const h = mix(x, y), from = !flora ? null : trees.length && (h % 9 === 0 || !small.length) ? trees : small;
    out.push({ y, id: `bloom ${x},${y}`, draw: () => {
      if (!from) return flower(g, sx, sy, kind, Math.min(age, (LASTS - age) / 4), clock);
      const grown = Math.min(0.25 + 0.75 * Math.min(1, age / 26), Math.max(0.1, (LASTS - age) / 100)), c = g.ctx; // up, and at the end back down
      c.save();
      c.translate(Math.round(sx), Math.round(sy));
      c.scale(grown, grown);
      from[(h >>> 4) % from.length].draw(g, 0, 0, clock, (h & 1) === 1);
      c.restore();
    } });
  }
  return out;
}
/**
 * One animal (natives.js) about its home (x, y) in the world: it potters about, and flyers hang in the air. `age` is
 * how long since it came up (it grows into itself).
 */
export function critter(g, animal, x, y, seed, age, clock, cx, cy) {
  const turn = (clock + seed * 7) * 0.012;
  const px = Math.round(x - cx + Math.sin(turn) * 36), py = Math.round(y - cy + Math.sin((clock + seed * 3) * 0.017) * 18);
  if (px < -60 || px > W + 60 || py < -60 || py > H + 90) return;
  const grown = 0.3 + 0.7 * Math.min(1, Math.max(0, age) / 24), lift = animal.fly ? 30 + Math.round(Math.sin((clock + seed) * 0.08) * 6) : 0;
  box(g, [0, 0, 0, 60], px - Math.round(14 * grown), py - 3, Math.round(28 * grown), 6);
  const c = g.ctx;
  c.save();
  c.translate(px, py - lift);
  c.scale(grown, grown);
  animal.draw(g, 0, 0, clock + seed, Math.cos(turn) < 0);
  c.restore();
}

/** The wildlife that came up where you flew, as things that stand on the ground. */
export function lifeStanding(g, state, cx, cy) {
  const animals = nativesOf(state.landed), clock = state.tick;
  return (state.good?.life?.[state.landed] ?? []).filter(([x, y]) => x - cx > -80 && x - cx < W + 80 && y - cy > -60 && y - cy < H + 80)
    .map(([x, y, which, born]) => ({ y, draw: () => {
      if (clock >= born) critter(g, animals[which % animals.length], x, y, born, clock - born, clock, cx, cy);
    } }));
}
const here = state => (took(state) === 'wings' ? state.good?.calls.find(c => c.planet === state.landed && c.at) : null);

/** The caller here, waving under a column of light, and the light going up from one just answered. */
export function callerStanding(g, state, cx, cy) {
  const out = [], call = here(state), clock = state.tick, last = state.good?.last;
  if (call) {
    const [wx, wy] = call.at;
    out.push({ y: wy, draw: () => {
      const x = wx - cx, y = wy - cy + 28;
      if (x < -80 || x > W + 80 || y < -40 || y > H + 80) return;
      for (let k = 0; k < 40; k++) box(g, [255, 246, 150, Math.max(0, 90 - k * 2)], x - 12 + Math.round(Math.sin(clock * 0.06 + k * 0.7) * 3), y - 52 - k * 9, 24, 7);
      const wave = Math.floor(clock / 12) % 2;
      box(g, [20, 16, 28], x - 11, y - 28, 22, 28); box(g, [92, 150, 190], x - 9, y - 26, 18, 24); box(g, [60, 108, 148], x - 9, y - 10, 18, 8); // robe
      box(g, [20, 16, 28], x - 10, y - 44, 20, 18); box(g, [236, 214, 190], x - 8, y - 42, 16, 14); // head
      box(g, [20, 16, 28], x - 5, y - 37, 3, 4); box(g, [20, 16, 28], x + 3, y - 37, 3, 4);
      box(g, [20, 16, 28], x + 9, y - 36 - wave * 6, 9, 18); box(g, [236, 214, 190], x + 11, y - 34 - wave * 6, 5, 7); // the raised arm
      box(g, [20, 16, 28], x - 8, y, 6, 4); box(g, [20, 16, 28], x + 2, y, 6, 4);
    } });
  }
  if (last && last.planet === state.landed && clock - last.tick < 90) {
    const age = clock - last.tick, [wx, wy] = last.at;
    out.push({ y: wy + 1, draw: () => {
      for (let k = 0; k < 28; k++) {
        const a = k * 0.9 + age * 0.06, far = 8 + age * (0.6 + k % 4 * 0.25);
        box(g, [255, 250, 190, Math.max(0, 255 - age * 3)], wx - cx + Math.cos(a) * far, wy - cy + Math.sin(a) * far * 0.5 - age * (k % 5), 5, 5);
      }
    } });
  }
  return out;
}

/** Which way the caller is, while they are off the screen. */
export function callArrow(g, state, player, cx, cy) {
  const call = here(state);
  if (!call || player.area !== 'planet' || !player.worn) return;
  const x = call.at[0] - cx, y = call.at[1] - cy;
  if (x > 30 && x < W - 30 && y > 30 && y < H - 30) return;
  const a = Math.atan2(y - H / 2, x - W / 2), far = Math.min((W / 2 - 60) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 60) / Math.abs(Math.sin(a) || 1e-6));
  const px = W / 2 + Math.cos(a) * far, py = H / 2 + Math.sin(a) * far;
  for (let k = 0; k < 4; k++) { // an arrowhead of blocks
    const back = k * 7, wide = k * 6;
    for (const side of [-1, 1]) {
      const qx = px - Math.cos(a) * back - Math.sin(a) * wide * side, qy = py - Math.sin(a) * back + Math.cos(a) * wide * side;
      box(g, [30, 20, 10], qx - 5, qy - 5, 10, 10); box(g, [255, 246, 40], qx - 3, qy - 3, 6, 6);
    }
  }
  const words = 'SOMEONE IS CALLING';
  g.shadowed(words, Math.max(8, Math.min(W - textWidth(words) - 8, px - textWidth(words) / 2)), py + (y > H / 2 ? -34 : 28), 1, rgb(255, 246, 150));
}
