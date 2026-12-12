// The good god's doing, on screen (sim/good.js): what came up where you flew, and the animals that came out.
// Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { LASTS } from '../sim/good.js';
import { nativesOf, allOf } from './natives.js';
import { floraOf } from './floraart.js';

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

/** The wildlife that came up where you flew, and what hovermode spawned, as things that stand on the ground. */
export function lifeStanding(g, state, cx, cy) {
  const clock = state.tick, seen = ([x, y]) => x - cx > -80 && x - cx < W + 80 && y - cy > -60 && y - cy < H + 80;
  const stand = (planet, x, y, which, born, list = nativesOf) => ({ y, draw: () => {
    const animals = list(planet);
    if (clock >= born) critter(g, animals[which % animals.length], x, y, born, clock - born, clock, cx, cy);
  } });
  return [
    ...(state.good?.life?.[state.landed] ?? []).filter(seen).map(([x, y, which, born]) => stand(state.landed, x, y, which, born)),
    ...(state.spawned?.[state.landed] ?? []).filter(seen).map(([x, y, from, which, born]) => stand(from, x, y, which, born, allOf)),
    ...(state.pets ?? []).filter(seen).map(([x, y, from, which, born]) => stand(from, x, y, which, born, allOf)), // tamed: they come with you
  ];
}
